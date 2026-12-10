namespace YZI.Inspector.Domain;

/// <summary>Severity of a finding, from informational to critical.</summary>
public enum FindingSeverity
{
    Info = 0,
    Low = 1,
    Medium = 2,
    High = 3,
    Critical = 4
}

/// <summary>How strongly the collected evidence supports the finding.</summary>
public enum ConfidenceLevel
{
    Low = 0,
    Medium = 1,
    High = 2
}

/// <summary>The four result types produced by the detection engine.</summary>
public enum Verdict
{
    /// <summary>Exact match with a verified rule or hash.</summary>
    Confirmed = 0,
    /// <summary>Several suspicious signals that require human review.</summary>
    Suspicious = 1,
    /// <summary>Neutral information about software that was found.</summary>
    Informational = 2,
    /// <summary>Not enough data for a reliable conclusion.</summary>
    Inconclusive = 3
}

/// <summary>Type of indicator a rule matches on.</summary>
public enum IndicatorType
{
    HashSha256 = 0,
    FileName = 1,
    Path = 2,
    DigitalSignature = 3,
    FileCharacteristic = 4,
    KnownLoader = 5,
    SuspiciousDll = 6,
    InjectorIndicator = 7,
    Composite = 8,
    HistoricalArtifact = 9
}

/// <summary>Scan depth selected by the operator.</summary>
public enum ScanMode
{
    Quick = 0,
    Extended = 1,
    RustGameDirectories = 2
}

public enum ScanStatus
{
    Pending = 0,
    Running = 1,
    Completed = 2,
    Cancelled = 3,
    Failed = 4
}

public enum ModuleStatus
{
    NotRun = 0,
    Running = 1,
    Completed = 2,
    Skipped = 3,
    Failed = 4
}

/// <summary>Manual review status assigned by a human reviewer.</summary>
public enum ReviewStatus
{
    Unreviewed = 0,
    ConfirmedTruePositive = 1,
    ConfirmedFalsePositive = 2,
    NeedsFollowUp = 3
}

/// <summary>Availability of a data source or a collected value.</summary>
public enum Availability
{
    Available = 0,
    /// <summary>The source exists but access was denied or data was missing.</summary>
    Unavailable = 1,
    /// <summary>The source exists but policy prevents reading it.</summary>
    Restricted = 2,
    NotApplicable = 3
}

public enum EvidenceKind
{
    FileHash = 0,
    FilePath = 1,
    FileSignature = 2,
    RegistryValue = 3,
    ServiceEntry = 4,
    ProcessEntry = 5,
    EventLogEntry = 6,
    PrefetchEntry = 7,
    UserAssistEntry = 8,
    VdfEntry = 9,
    Observation = 10,
    ToolMetadata = 11,
    ModuleError = 12
}

/// <summary>Category of a rule / finding.</summary>
public enum RuleCategory
{
    /// <summary>Known Rust cheat products. No signatures are shipped until verified.</summary>
    RustCheat = 0,
    RemoteAccess = 1,
    DualUseTool = 2,
    SuspiciousComponent = 3,
    SystemArtifact = 4
}

public enum ReportFormat
{
    Json = 0,
    Html = 1
}
