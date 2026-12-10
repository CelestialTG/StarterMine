namespace YZI.Inspector.Domain;

/// <summary>Progress event raised while a scan is running.</summary>
public sealed record ScanProgress(
    Guid ScanId,
    string Module,
    string Stage,
    long ObjectsChecked,
    string Message,
    double? Fraction = null);

/// <summary>Steam account information discovered from local Steam data.</summary>
public sealed class SteamAccountRecord
{
    public string SteamId64 { get; set; } = "";
    public string? AccountName { get; set; }
    public string Source { get; set; } = "";
    public DateTimeOffset DetectedUtc { get; set; }
    public Availability Availability { get; set; } = Availability.Available;
    public string? LibraryPath { get; set; }
}

/// <summary>A remote access tool discovered on this machine.</summary>
public sealed class RemoteAccessRecord
{
    public string Name { get; set; } = "";
    public string? Version { get; set; }
    public bool Installed { get; set; }
    public bool Running { get; set; }
    public string? ServiceName { get; set; }
    public Availability SignatureStatus { get; set; } = Availability.NotApplicable;
    public string? Signer { get; set; }
    public string Source { get; set; } = "";
    public List<Evidence> Evidence { get; set; } = new();
}

/// <summary>A running process snapshot.</summary>
public sealed class ProcessRecord
{
    public int Pid { get; set; }
    public string Name { get; set; } = "";
    public string? Path { get; set; }
    public string? Company { get; set; }
    public string? FileVersion { get; set; }
    public string? Signer { get; set; }
    public Availability PathAvailability { get; set; } = Availability.Available;
}

/// <summary>A Windows service or kernel/filesystem driver.</summary>
public sealed class ServiceRecord
{
    public string Name { get; set; } = "";
    public string? DisplayName { get; set; }
    public string? ImagePath { get; set; }
    public int Start { get; set; }
    public int Type { get; set; }
    public bool IsDriver => Type is 1 or 2;

    /// <summary>Human-readable kind for the UI ("Driver" or "Service").</summary>
    public string KindLabel => IsDriver ? "Driver" : "Service";
    public Availability Access { get; set; } = Availability.Available;
}

/// <summary>An autorun entry (Run key, Startup folder or scheduled task).</summary>
public sealed class StartupRecord
{
    public string Name { get; set; } = "";
    public string Location { get; set; } = "";
    public string Source { get; set; } = "";
    public string? Command { get; set; }
}

/// <summary>One forensic artifact collected from Windows history sources.</summary>
public sealed class ForensicArtifact
{
    public string Source { get; set; } = "";
    public DateTimeOffset? EventTime { get; set; }
    public string? Path { get; set; }
    public string AcquisitionMethod { get; set; } = "";
    public string InterpretationLimits { get; set; } = "";
    public Availability Availability { get; set; } = Availability.Available;
    public string? Detail { get; set; }
}
