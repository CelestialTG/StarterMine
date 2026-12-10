using System.Reflection;
using System.Text.Json;
using System.Text.Json.Serialization;
using YZI.Inspector.Core;
using YZI.Inspector.Domain;

namespace YZI.Inspector.Detection;

/// <summary>
/// Loads the rule database from an external file (preferred, updatable) or from
/// the embedded built-in ruleset. Rejects corrupt data with an explicit error
/// instead of silently returning an empty database.
/// </summary>
public sealed class JsonRuleStore : IRuleStore
{
    public const string EmbeddedResourceName = "YZI.Inspector.Detection.rules.detection-rules.json";

    private static readonly JsonSerializerOptions Options = new()
    {
        PropertyNameCaseInsensitive = true,
        PropertyNamingPolicy = JsonNamingPolicy.CamelCase,
        ReadCommentHandling = JsonCommentHandling.Skip,
        AllowTrailingCommas = true,
        Converters = { new JsonStringEnumConverter(JsonNamingPolicy.CamelCase) }
    };

    private readonly string? _externalPath;
    private readonly IAppLogger? _logger;

    public JsonRuleStore(string? externalPath = null, IAppLogger? logger = null)
    {
        _externalPath = externalPath;
        _logger = logger;
    }

    public async Task<RuleDatabase> LoadAsync(CancellationToken ct = default)
    {
        // 1) External (user-updated) file wins when present and valid.
        if (!string.IsNullOrEmpty(_externalPath) && File.Exists(_externalPath))
        {
            try
            {
                await using var fs = File.OpenRead(_externalPath);
                var db = await JsonSerializer.DeserializeAsync<RuleDatabase>(fs, Options, ct)
                         ?? throw new RuleDatabaseException("Rule file deserialized to null.");
                Validate(db, _externalPath);
                db.SignatureFingerprint ??= await Sha256OfFileAsync(_externalPath, ct);
                _logger?.Info("JsonRuleStore", $"Loaded external rule database v{db.DatabaseVersion} ({db.Rules.Count} rules) from {_externalPath}");
                return db;
            }
            catch (RuleDatabaseException)
            {
                throw;
            }
            catch (Exception ex) when (ex is JsonException or IOException or UnauthorizedAccessException)
            {
                throw new RuleDatabaseException(
                    $"The rule database file '{_externalPath}' is corrupt or unreadable ({ex.GetType().Name}: {ex.Message}). " +
                    "Refusing to fall back silently — restore the file or delete it to use the built-in ruleset.", ex);
            }
        }

        // 2) Embedded built-in ruleset.
        var asm = Assembly.GetExecutingAssembly();
        await using var stream = asm.GetManifestResourceStream(EmbeddedResourceName)
            ?? throw new RuleDatabaseException($"Embedded rule resource '{EmbeddedResourceName}' is missing.");
        var db2 = await JsonSerializer.DeserializeAsync<RuleDatabase>(stream, Options, ct)
            ?? throw new RuleDatabaseException("Embedded rule database deserialized to null.");
        Validate(db2, EmbeddedResourceName);
        _logger?.Info("JsonRuleStore", $"Loaded built-in rule database v{db2.DatabaseVersion} ({db2.Rules.Count} rules)");
        return db2;
    }

    public static void Validate(RuleDatabase db, string origin)
    {
        if (string.IsNullOrWhiteSpace(db.DatabaseVersion))
            throw new RuleDatabaseException($"Rule database '{origin}' has no databaseVersion.");
        if (db.Rules == null)
            throw new RuleDatabaseException($"Rule database '{origin}' has a null rules list.");

        var ids = new HashSet<string>(StringComparer.OrdinalIgnoreCase);
        foreach (var rule in db.Rules)
        {
            if (string.IsNullOrWhiteSpace(rule.Id))
                throw new RuleDatabaseException($"Rule database '{origin}' contains a rule without an id.");
            if (!ids.Add(rule.Id))
                throw new RuleDatabaseException($"Rule database '{origin}' contains a duplicate rule id '{rule.Id}'.");
            if (string.IsNullOrWhiteSpace(rule.Name))
                throw new RuleDatabaseException($"Rule '{rule.Id}' has no name.");
            if (rule.Conditions == null || rule.Conditions.Count == 0)
                throw new RuleDatabaseException($"Rule '{rule.Id}' has no conditions.");
            foreach (var c in rule.Conditions)
            {
                if (string.IsNullOrWhiteSpace(c.Field) || string.IsNullOrWhiteSpace(c.Operator))
                    throw new RuleDatabaseException($"Rule '{rule.Id}' contains a condition without field/operator.");
            }
            if (rule.Indicator == IndicatorType.Composite && rule.MinIndependentMatches < 1)
                throw new RuleDatabaseException($"Rule '{rule.Id}' is composite but minIndependentMatches < 1.");
        }
    }

    private static async Task<string> Sha256OfFileAsync(string path, CancellationToken ct)
    {
        await using var fs = File.OpenRead(path);
        var hash = await System.Security.Cryptography.SHA256.HashDataAsync(fs, ct);
        return Convert.ToHexString(hash).ToLowerInvariant();
    }
}

/// <summary>Abstraction over rule database loading (implemented by <see cref="JsonRuleStore"/>).</summary>
public interface IRuleStore
{
    Task<RuleDatabase> LoadAsync(CancellationToken ct = default);
}
