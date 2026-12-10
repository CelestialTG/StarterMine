namespace YZI.Inspector.Domain;

/// <summary>A single matching condition inside a rule.</summary>
public sealed class RuleCondition
{
    /// <summary>Field to test: sha256 | fileName | pathContains | pathStartsWith | pathEndsWith | signerContains | fileExtension | peIsDotNet | peMachine | fileSizeAtMost | exists.</summary>
    public string Field { get; set; } = "";

    /// <summary>Operator: equals | contains | startsWith | endsWith | regex | isTrue | isFalse | atMost | exists | notExists.</summary>
    public string Operator { get; set; } = "";

    public string Value { get; set; } = "";

    /// <summary>Inverts the condition result.</summary>
    public bool Negate { get; set; }

    /// <summary>
    /// Independent-signal group for composite rules. Conditions that share a
    /// group are ANDed together; the rule fires when enough distinct groups match.
    /// Falls back to <see cref="Rule.SignalGroup"/>, then to "default".
    /// </summary>
    public string? SignalGroup { get; set; }
}

/// <summary>A detection rule loaded from the rule database.</summary>
public sealed class Rule
{
    public string Id { get; set; } = "";
    public string Name { get; set; } = "";
    public RuleCategory Category { get; set; }
    public string Description { get; set; } = "";
    public IndicatorType Indicator { get; set; }
    public FindingSeverity Severity { get; set; }
    public ConfidenceLevel Confidence { get; set; }
    public Verdict DefaultVerdict { get; set; }

    public List<RuleCondition> Conditions { get; set; } = new();

    /// <summary>
    /// For <see cref="IndicatorType.Composite"/> rules: how many independent
    /// condition groups must match before the rule fires.
    /// </summary>
    public int MinIndependentMatches { get; set; } = 1;

    /// <summary>
    /// Optional grouping key used by composite rules. Conditions that share a
    /// group count as one independent signal.
    /// </summary>
    public string? SignalGroup { get; set; }

    public string Source { get; set; } = "";
    public string DatabaseVersion { get; set; } = "";
    public DateTimeOffset CreatedUtc { get; set; }
    public DateTimeOffset UpdatedUtc { get; set; }

    /// <summary>How reliable this rule is considered to be (verified | community | unverified).</summary>
    public string Reliability { get; set; } = "unverified";

    public string? FalsePositiveNotes { get; set; }
    public string? Recommendation { get; set; }

    /// <summary>Optional path scopes (substrings). When set, the rule only applies to matching paths.</summary>
    public List<string> PathScopes { get; set; } = new();
}
