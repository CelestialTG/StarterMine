using YZI.Inspector.Core;
using YZI.Inspector.Domain;

namespace YZI.Inspector.Scanning.Modules;

/// <summary>
/// Collects Windows history artifacts (prefetch, UserAssist, event logs,
/// Amcache metadata, install history). Every source reports availability
/// honestly — "unavailable" is never converted into "clean".
/// </summary>
public sealed class WindowsForensicsModule : IScanModule
{
    private readonly IForensicsReader _forensics;

    public WindowsForensicsModule(IForensicsReader forensics) => _forensics = forensics;

    public string Name => "Windows History";

    public IReadOnlyCollection<ScanMode> Modes { get; } = new[] { ScanMode.Extended };

    public async Task RunAsync(ScanContext context, CancellationToken ct)
    {
        var sources = new (string Label, Func<CancellationToken, IReadOnlyList<ForensicArtifact>> Read)[]
        {
            ("prefetch", _forensics.ReadPrefetch),
            ("userassist", _forensics.ReadUserAssist),
            ("event-logs", _forensics.ReadRecentEventLogs),
            ("amcache", _forensics.ReadAmcacheMetadata),
            ("install-history", _forensics.ReadInstallHistory),
        };

        foreach (var (label, read) in sources)
        {
            ct.ThrowIfCancellationRequested();
            await context.Control.WaitWhilePausedAsync(ct);
            context.Report(label, $"Collecting {label}...");

            try
            {
                var artifacts = await Task.Run(() => read(ct), ct);
                foreach (var artifact in artifacts)
                {
                    ct.ThrowIfCancellationRequested();
                    context.CountChecked();
                    context.Artifacts.Add(artifact);
                }
            }
            catch (OperationCanceledException) { throw; }
            catch (Exception ex)
            {
                context.CountError();
                context.AddLimitation($"Windows History: source '{label}' failed — {ex.Message}. Treated as unavailable, not clean.");
                context.Logger.Warn(Name, $"Source '{label}' failed", ex);
            }
        }

        var available = context.Artifacts.Count(a => a.Availability == Availability.Available);
        var unavailable = context.Artifacts.Count - available;
        context.Report("done", $"Artifacts: {context.Artifacts.Count} ({available} available, {unavailable} unavailable/restricted)");
    }
}
