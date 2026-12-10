namespace YZI.Inspector.Domain;

/// <summary>One detection result attached to a scan.</summary>
public sealed class Finding
{
    public Guid Id { get; set; }
    public Guid ScanId { get; set; }
    public string? RuleId { get; set; }

    public string Title { get; set; } = "";
    public RuleCategory Category { get; set; }
    public FindingSeverity Severity { get; set; }
    public ConfidenceLevel Confidence { get; set; }
    public Verdict Verdict { get; set; }

    public string? Path { get; set; }
    public string? Sha256 { get; set; }
    public string? Signer { get; set; }
    public IndicatorType Indicator { get; set; }

    public DateTimeOffset DetectedUtc { get; set; }

    /// <summary>Where the evidence came from (module name / data source).</summary>
    public string Source { get; set; } = "";

    /// <summary>Why this finding fired, in plain language.</summary>
    public string Explanation { get; set; } = "";

    /// <summary>Known false-positive scenarios for this rule.</summary>
    public string? FalsePositiveNotes { get; set; }

    /// <summary>What the reviewer should do next.</summary>
    public string Recommendation { get; set; } = "";

    public ReviewStatus ReviewStatus { get; set; }

    public List<Evidence> Evidence { get; set; } = new();

    public void AddEvidence(EvidenceKind kind, string value, string source, string? limitations = null)
    {
        Evidence.Add(new Evidence
        {
            Id = Guid.NewGuid(),
            FindingId = Id,
            Kind = kind,
            Value = value,
            Source = source,
            CollectedUtc = DateTimeOffset.UtcNow,
            Limitations = limitations
        });
    }
}
