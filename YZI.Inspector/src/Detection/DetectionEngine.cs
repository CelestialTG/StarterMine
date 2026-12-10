using System.Text.RegularExpressions;
using YZI.Inspector.Core;
using YZI.Inspector.Domain;

namespace YZI.Inspector.Detection;

/// <summary>Result of evaluating one rule against one target.</summary>
public sealed record MatchResult(
    Rule Rule,
    IReadOnlyList<RuleCondition> MatchedConditions,
    int MatchedGroups,
    int TotalGroups);

/// <summary>
/// Central matching engine. Pure evaluation — no file access happens here;
/// callers supply an already-collected <see cref="IMatchTarget"/>.
/// </summary>
public sealed class DetectionEngine
{
    private static readonly TimeSpan RegexTimeout = TimeSpan.FromMilliseconds(250);

    public DetectionEngine(RuleDatabase database, IAppLogger? logger = null)
    {
        Database = database ?? RuleDatabase.Empty;
        _logger = logger;
    }

    private readonly IAppLogger? _logger;

    public RuleDatabase Database { get; }

    public IReadOnlyList<Rule> RulesFor(RuleCategory category) =>
        Database.Rules.Where(r => r.Category == category).ToList();

    /// <summary>Evaluates a single rule. Returns null when the rule does not fire.</summary>
    public MatchResult? Evaluate(Rule rule, IMatchTarget target)
    {
        if (!PathScopeMatches(rule, target)) return null;

        var matchedGroups = new HashSet<string>(StringComparer.OrdinalIgnoreCase);
        var matchedConditions = new List<RuleCondition>();
        var totalGroups = new HashSet<string>(StringComparer.OrdinalIgnoreCase);

        foreach (var condition in rule.Conditions)
        {
            var group = condition.SignalGroup ?? rule.SignalGroup ?? "default";
            totalGroups.Add(group);

            bool ok;
            try
            {
                ok = EvaluateCondition(condition, target, out var rawValue);
                if (ok)
                {
                    matchedGroups.Add(group);
                    matchedConditions.Add(condition);
                    _logger?.Debug("DetectionEngine", $"{rule.Id}: condition {condition.Field} {condition.Operator} '{condition.Value}' matched (group '{group}', value '{rawValue}')");
                }
            }
            catch (Exception ex)
            {
                _logger?.Warn("DetectionEngine", $"Condition error in rule {rule.Id}", ex);
                ok = false;
            }
        }

        var required = rule.Indicator == IndicatorType.Composite
            ? Math.Max(1, rule.MinIndependentMatches)
            : 1;

        if (matchedGroups.Count < required) return null;

        return new MatchResult(rule, matchedConditions, matchedGroups.Count, totalGroups.Count);
    }

    /// <summary>Evaluates all rules (optionally filtered) and returns every match.</summary>
    public IReadOnlyList<MatchResult> EvaluateAll(IMatchTarget target, RuleCategory? category = null, IEnumerable<Rule>? rules = null)
    {
        var source = rules ?? Database.Rules;
        var results = new List<MatchResult>();
        foreach (var rule in source)
        {
            if (category.HasValue && rule.Category != category.Value) continue;
            var m = Evaluate(rule, target);
            if (m != null) results.Add(m);
        }
        return results;
    }

    /// <summary>Builds a full finding (with evidence) from a match.</summary>
    public Finding CreateFinding(MatchResult match, Guid scanId, string sourceModule, DateTimeOffset detectedUtc, FileObservation? file = null)
    {
        var rule = match.Rule;
        var finding = new Finding
        {
            Id = Guid.NewGuid(),
            ScanId = scanId,
            RuleId = rule.Id,
            Title = rule.Name,
            Category = rule.Category,
            Severity = rule.Severity,
            Confidence = rule.Confidence,
            Verdict = rule.DefaultVerdict,
            Path = file?.Path,
            Sha256 = file?.Sha256,
            Signer = file?.Signature?.Subject,
            Indicator = rule.Indicator,
            DetectedUtc = detectedUtc,
            Source = $"{sourceModule} · rule {rule.Id} (db v{rule.DatabaseVersion})",
            Explanation = BuildExplanation(rule, match),
            FalsePositiveNotes = rule.FalsePositiveNotes,
            Recommendation = rule.Recommendation ?? "Verify manually before drawing any conclusion.",
            ReviewStatus = ReviewStatus.Unreviewed
        };

        foreach (var c in match.MatchedConditions)
        {
            var (kind, value, limitations) = DescribeCondition(c, file);
            finding.AddEvidence(kind, value, $"rule {rule.Id}", limitations);
        }

        if (file?.Sha256 != null)
            finding.AddEvidence(EvidenceKind.FileHash, file.Sha256, sourceModule, "SHA-256 identifies file content, not intent.");
        if (file?.Signature != null && file.Signature.Status == Availability.Available)
            finding.AddEvidence(EvidenceKind.FileSignature, file.Signature.Subject ?? "signed", sourceModule,
                "A valid signature identifies the publisher; it does not prove the software is benign.");

        return finding;
    }

    private static string BuildExplanation(Rule rule, MatchResult match)
    {
        var matched = string.Join("; ", match.MatchedConditions.Select(c => $"{c.Field} {c.Operator} '{c.Value}'"));
        var independence = match.TotalGroups > 1
            ? $" ({match.MatchedGroups} of {match.TotalGroups} independent signal groups matched, required: {rule.MinIndependentMatches})"
            : "";
        return $"{rule.Description} Matched: {matched}.{independence}";
    }

    private static (EvidenceKind Kind, string Value, string? Limitations) DescribeCondition(RuleCondition c, FileObservation? file)
    {
        var value = $"{c.Field} {c.Operator} {c.Value}";
        return c.Field.ToLowerInvariant() switch
        {
            "sha256" => (EvidenceKind.FileHash, c.Value, "Hash identifies content only; verify against a trusted catalogue."),
            "filename" or "pathcontains" or "pathstartswith" or "pathendswith" => (EvidenceKind.FilePath, value, null),
            "signercontains" or "signaturestatus" => (EvidenceKind.FileSignature, value, "Signature data is best effort; unsigned does not mean malicious."),
            "servicename" => (EvidenceKind.ServiceEntry, value, null),
            "displayname" => (EvidenceKind.RegistryValue, value, "Uninstall entries are vendor-declared metadata."),
            "processname" => (EvidenceKind.ProcessEntry, value, "Process presence at scan time only."),
            _ => (EvidenceKind.Observation, value, null)
        };
    }

    private static bool PathScopeMatches(Rule rule, IMatchTarget target)
    {
        if (rule.PathScopes.Count == 0) return true;
        var path = target.Path;
        if (string.IsNullOrEmpty(path)) return false;
        foreach (var scope in rule.PathScopes)
        {
            if (path.Contains(scope, StringComparison.OrdinalIgnoreCase)) return true;
        }
        return false;
    }

    private static bool EvaluateCondition(RuleCondition condition, IMatchTarget target, out string actualValue)
    {
        actualValue = "";
        var field = condition.Field.ToLowerInvariant();

        // exists / notExists on file-backed targets
        if (field == "exists" || field == "notexists")
        {
            var exists = target.Path != null && File.Exists(target.Path);
            var expected = condition.Operator.Equals("exists", StringComparison.OrdinalIgnoreCase);
            var result = exists == expected;
            actualValue = exists ? "exists" : "missing";
            return condition.Negate ? !result : result;
        }

        if (!target.TryGet(LookupField(condition.Field), out actualValue))
        {
            // Missing field: condition cannot be satisfied (never treated as match).
            return false;
        }

        var op = condition.Operator.ToLowerInvariant();
        bool raw = op switch
        {
            "equals" => string.Equals(actualValue, condition.Value, StringComparison.OrdinalIgnoreCase),
            "contains" => actualValue.Contains(condition.Value, StringComparison.OrdinalIgnoreCase),
            "startswith" => actualValue.StartsWith(condition.Value, StringComparison.OrdinalIgnoreCase),
            "endswith" => actualValue.EndsWith(condition.Value, StringComparison.OrdinalIgnoreCase),
            "regex" => RegexMatch(actualValue, condition.Value),
            "istrue" => actualValue is "true" or "1" or "yes",
            "isfalse" => actualValue is "false" or "0" or "no",
            "atmost" => long.TryParse(actualValue, out var a) && long.TryParse(condition.Value, out var b) && a <= b,
            "atleast" => long.TryParse(actualValue, out var a2) && long.TryParse(condition.Value, out var b2) && a2 >= b2,
            _ => false
        };

        return condition.Negate ? !raw : raw;
    }

    private static bool RegexMatch(string input, string pattern)
    {
        try
        {
            return Regex.IsMatch(input, pattern, RegexOptions.CultureInvariant, RegexTimeout);
        }
        catch (ArgumentException)
        {
            return false;
        }
        catch (RegexMatchTimeoutException)
        {
            return false;
        }
    }

    /// <summary>
    /// Maps compound condition fields (pathContains, signerContains, ...) onto
    /// the plain field names that <see cref="IMatchTarget"/> exposes.
    /// </summary>
    private static string LookupField(string field) => field.ToLowerInvariant() switch
    {
        "pathcontains" or "pathstartswith" or "pathendswith" => "path",
        "signercontains" => "signer",
        _ => field
    };
}
