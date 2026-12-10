namespace YZI.Inspector.Domain;

/// <summary>Outcome of one scan module inside a scan.</summary>
public sealed class ModuleRecord
{
    public Guid ScanId { get; set; }
    public string ModuleName { get; set; } = "";
    public ModuleStatus Status { get; set; }
    public DateTimeOffset StartedUtc { get; set; }
    public DateTimeOffset? FinishedUtc { get; set; }
    public long ObjectsChecked { get; set; }
    public long ObjectsSkipped { get; set; }
    public long Errors { get; set; }
    public string? ErrorSummary { get; set; }
}
