using YZI.Inspector.Domain;

namespace YZI.Inspector.Scanning;

/// <summary>A unit of work inside a scan. Modules never crash the scan.</summary>
public interface IScanModule
{
    string Name { get; }

    /// <summary>Scan modes in which this module participates.</summary>
    IReadOnlyCollection<ScanMode> Modes { get; }

    Task RunAsync(ScanContext context, CancellationToken ct);
}
