using YZI.Inspector.Domain;

namespace YZI.Inspector.Core;

/// <summary>Enumerates running processes. Read-only.</summary>
public interface IProcessEnumerator
{
    IReadOnlyList<ProcessRecord> GetProcesses();
}

/// <summary>Enumerates Windows services and drivers from the services registry key. Read-only.</summary>
public interface IServiceEnumerator
{
    IReadOnlyList<ServiceRecord> GetServices();
}

/// <summary>Enumerates installed applications from uninstall registry keys. Read-only.</summary>
public interface IInstalledAppsEnumerator
{
    IReadOnlyList<InstalledApp> GetInstalledApps();
}

public sealed class InstalledApp
{
    public string Name { get; set; } = "";
    public string? Version { get; set; }
    public string? Publisher { get; set; }
    public string? InstallLocation { get; set; }
    public string? UninstallString { get; set; }
    /// <summary>Vendor-provided yyyyMMdd install date when present.</summary>
    public string? InstallDate { get; set; }
    public string Hive { get; set; } = "";
}

/// <summary>Enumerates autorun entries (Run keys, Startup folders, scheduled tasks). Read-only.</summary>
public interface IStartupEnumerator
{
    IReadOnlyList<StartupRecord> GetStartupEntries();
}

/// <summary>Locates Steam installation and its library folders. Read-only.</summary>
public interface ISteamLocator
{
    /// <summary>Returns the Steam root path or null when Steam is not installed.</summary>
    string? FindSteamRoot();

    /// <summary>Returns steam library roots (containing steamapps).</summary>
    IReadOnlyList<string> GetLibraryRoots();
}

/// <summary>Reads forensic artifacts (prefetch, userassist, event logs, amcache metadata). Read-only.</summary>
public interface IForensicsReader
{
    IReadOnlyList<ForensicArtifact> ReadPrefetch(CancellationToken ct);
    IReadOnlyList<ForensicArtifact> ReadUserAssist(CancellationToken ct);
    IReadOnlyList<ForensicArtifact> ReadRecentEventLogs(CancellationToken ct);
    IReadOnlyList<ForensicArtifact> ReadAmcacheMetadata(CancellationToken ct);
    IReadOnlyList<ForensicArtifact> ReadInstallHistory(CancellationToken ct);
}

/// <summary>Safely enumerates files with cancellation, symlink protection and access-error tolerance.</summary>
public interface IFileSystemScanner
{
    IAsyncEnumerable<string> EnumerateFilesAsync(
        string root,
        bool recursive,
        IEnumerable<string>? extensionsFilter,
        CancellationToken ct);
}
