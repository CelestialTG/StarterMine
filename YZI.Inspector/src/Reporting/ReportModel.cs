using YZI.Inspector.Domain;

namespace YZI.Inspector.Reporting;

/// <summary>Everything a report contains. Shown to the user as a preview before export.</summary>
public sealed class ReportDocument
{
    public string Schema { get; set; } = "yzii-report/1";
    public string AppVersion { get; set; } = "";
    public string RulesetVersion { get; set; } = "";
    public DateTimeOffset GeneratedUtc { get; set; }
    public ScanRecord Scan { get; set; } = new();
    public List<ModuleRecord> Modules { get; set; } = new();
    public List<Finding> Findings { get; set; } = new();
    public List<string> Limitations { get; set; } = new();

    public sealed class Summary
    {
        public int Total { get; set; }
        public int Confirmed { get; set; }
        public int Suspicious { get; set; }
        public int Informational { get; set; }
        public int Inconclusive { get; set; }
        public int Critical { get; set; }
        public int High { get; set; }
        public int Medium { get; set; }
        public int Low { get; set; }
        public int Info { get; set; }
        public long ObjectsChecked { get; set; }
        public long Errors { get; set; }
    }

    public Summary BuildSummary()
    {
        var s = new Summary
        {
            Total = Findings.Count,
            ObjectsChecked = Scan.ObjectsChecked,
            Errors = Scan.Errors,
            Confirmed = Findings.Count(f => f.Verdict == Verdict.Confirmed),
            Suspicious = Findings.Count(f => f.Verdict == Verdict.Suspicious),
            Informational = Findings.Count(f => f.Verdict == Verdict.Informational),
            Inconclusive = Findings.Count(f => f.Verdict == Verdict.Inconclusive),
            Critical = Findings.Count(f => f.Severity == FindingSeverity.Critical),
            High = Findings.Count(f => f.Severity == FindingSeverity.High),
            Medium = Findings.Count(f => f.Severity == FindingSeverity.Medium),
            Low = Findings.Count(f => f.Severity == FindingSeverity.Low),
            Info = Findings.Count(f => f.Severity == FindingSeverity.Info)
        };
        return s;
    }
}

/// <summary>Sidecar integrity manifest written next to an exported report.</summary>
public sealed class ReportManifest
{
    public string Schema { get; set; } = "yzii-report-manifest/1";
    public string ReportFile { get; set; } = "";
    public string Algorithm { get; set; } = "SHA-256";
    public string Hash { get; set; } = "";
    public DateTimeOffset GeneratedUtc { get; set; }
    public string AppVersion { get; set; } = "";
    public string Explanation { get; set; } =
        "This hash protects the report file against undetected modification AFTER it was written. " +
        "It does NOT prove that the computer or the scanner itself were uncompromised BEFORE or DURING the scan.";
}
