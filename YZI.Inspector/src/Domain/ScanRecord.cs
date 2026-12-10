namespace YZI.Inspector.Domain;

/// <summary>Full record of a single scan run.</summary>
public sealed class ScanRecord
{
    public Guid Id { get; set; }
    public DateTimeOffset StartedUtc { get; set; }
    public DateTimeOffset? FinishedUtc { get; set; }
    public ScanMode Mode { get; set; }
    public ScanStatus Status { get; set; }

    /// <summary>Names of modules that were scheduled for this scan.</summary>
    public List<string> ModulesRun { get; set; } = new();

    public long ObjectsChecked { get; set; }
    public long ObjectsSkipped { get; set; }
    public long Errors { get; set; }

    /// <summary>Explicit consent of the machine owner, recorded before scanning.</summary>
    public bool ConsentObtained { get; set; }
    public DateTimeOffset? ConsentUtc { get; set; }
    public string? OperatorNote { get; set; }

    public string AppVersion { get; set; } = "";
    public string RulesetVersion { get; set; } = "";

    /// <summary>Errors and limitations collected from individual modules.</summary>
    public List<string> Limitations { get; set; } = new();
}
