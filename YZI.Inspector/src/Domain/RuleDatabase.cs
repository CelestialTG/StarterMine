namespace YZI.Inspector.Domain;

/// <summary>Loaded rule database with version and provenance metadata.</summary>
public sealed class RuleDatabase
{
    public string DatabaseVersion { get; set; } = "0.0.0";
    public DateTimeOffset CreatedUtc { get; set; }
    public DateTimeOffset UpdatedUtc { get; set; }
    public string Source { get; set; } = "";
    public string? SignatureFingerprint { get; set; }

    /// <summary>Honest note about what this database does and does not contain.</summary>
    public string Notes { get; set; } = "";

    public List<Rule> Rules { get; set; } = new();

    public int CountByCategory(RuleCategory category) => Rules.Count(r => r.Category == category);

    public static RuleDatabase Empty { get; } = new()
    {
        DatabaseVersion = "0.0.0",
        Source = "none",
        Notes = "No rule database has been loaded."
    };
}
