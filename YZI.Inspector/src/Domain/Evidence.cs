namespace YZI.Inspector.Domain;

/// <summary>A single piece of evidence supporting a finding.</summary>
public sealed class Evidence
{
    public Guid Id { get; set; }
    public Guid FindingId { get; set; }
    public EvidenceKind Kind { get; set; }
    public string Value { get; set; } = "";
    public string Source { get; set; } = "";
    public DateTimeOffset CollectedUtc { get; set; }

    /// <summary>Explicit limits on how this evidence may be interpreted.</summary>
    public string? Limitations { get; set; }
}
