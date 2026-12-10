using YZI.Inspector.Core;
using YZI.Inspector.Detection;
using YZI.Inspector.Domain;

namespace YZI.Inspector.Scanning;

public sealed class ScanOptions
{
    public ScanMode Mode { get; init; } = ScanMode.Quick;
    public bool ConsentObtained { get; init; }
    public DateTimeOffset? ConsentUtc { get; init; }
    public string? OperatorNote { get; init; }
    public string AppVersion { get; init; } = "";
}

public sealed class ScanRunResult
{
    public required ScanRecord Record { get; init; }
    public List<ModuleRecord> Modules { get; } = new();
    public List<Finding> Findings { get; } = new();
    public List<ForensicArtifact> Artifacts { get; } = new();
    public List<SteamAccountRecord> SteamAccounts { get; } = new();
    public List<RemoteAccessRecord> RemoteAccess { get; } = new();
    public List<ProcessRecord> Processes { get; } = new();
    public List<ServiceRecord> Services { get; } = new();
    public List<StartupRecord> StartupEntries { get; } = new();
    public List<InstalledApp> InstalledApps { get; } = new();
    public List<string> Limitations { get; } = new();
}

/// <summary>
/// Runs scan modules sequentially with per-module error isolation, pause and
/// cancellation support, and live progress reporting. A failing module is
/// recorded and the remaining modules continue when safe.
/// </summary>
public sealed class ScanEngine
{
    private readonly IReadOnlyList<IScanModule> _modules;
    private readonly Func<DetectionEngine> _detectionFactory;
    private readonly IFileHasher _hasher;
    private readonly IClock _clock;
    private readonly IAppLogger _logger;

    public ScanEngine(
        IEnumerable<IScanModule> modules,
        Func<DetectionEngine> detectionFactory,
        IFileHasher hasher,
        IClock clock,
        IAppLogger logger)
    {
        _modules = modules.ToList();
        _detectionFactory = detectionFactory;
        _hasher = hasher;
        _clock = clock;
        _logger = logger;
    }

    public IReadOnlyList<IScanModule> Modules => _modules;

    public async Task<ScanRunResult> RunAsync(
        ScanOptions options,
        ScanControl control,
        IProgress<ScanProgress>? progress,
        CancellationToken ct)
    {
        if (!options.ConsentObtained)
            throw new InvalidOperationException("Scanning requires the machine owner's explicit consent.");

        // Resolve the CURRENT engine so rule-database reloads take effect immediately.
        var detection = _detectionFactory();

        var scanId = Guid.NewGuid();
        var record = new ScanRecord
        {
            Id = scanId,
            StartedUtc = _clock.UtcNow,
            Mode = options.Mode,
            Status = ScanStatus.Running,
            ConsentObtained = true,
            ConsentUtc = options.ConsentUtc ?? _clock.UtcNow,
            OperatorNote = options.OperatorNote,
            AppVersion = options.AppVersion,
            RulesetVersion = detection.Database.DatabaseVersion
        };

        var context = new ScanContext(scanId, options.Mode, detection, _clock, _logger, _hasher, control, progress);
        var result = new ScanRunResult { Record = record };

        var modulesForMode = _modules.Where(m => m.Modes.Contains(options.Mode)).ToList();
        record.ModulesRun = modulesForMode.Select(m => m.Name).ToList();

        var cancelled = false;

        foreach (var module in modulesForMode)
        {
            if (ct.IsCancellationRequested) { cancelled = true; break; }

            // Honour pause between modules as well as inside them.
            try
            {
                await control.WaitWhilePausedAsync(ct);
            }
            catch (OperationCanceledException)
            {
                cancelled = true;
                break;
            }

            var moduleRecord = new ModuleRecord
            {
                ScanId = scanId,
                ModuleName = module.Name,
                Status = ModuleStatus.Running,
                StartedUtc = _clock.UtcNow
            };

            context.CurrentModule = module.Name;
            context.ResetCounters();
            progress?.Report(new ScanProgress(scanId, module.Name, "starting", 0, $"Starting {module.Name}..."));

            try
            {
                await module.RunAsync(context, ct);

                moduleRecord.Status = ModuleStatus.Completed;
                _logger.Info("ScanEngine", $"Module '{module.Name}' completed (checked={context.ObjectsChecked}, skipped={context.ObjectsSkipped}, errors={context.Errors})");
            }
            catch (OperationCanceledException)
            {
                moduleRecord.Status = ModuleStatus.Skipped;
                moduleRecord.ErrorSummary = "Cancelled by user.";
                cancelled = true;
                _logger.Info("ScanEngine", $"Module '{module.Name}' cancelled");
            }
            catch (Exception ex)
            {
                // Error isolation: record the failure, keep the scan alive.
                moduleRecord.Status = ModuleStatus.Failed;
                moduleRecord.ErrorSummary = $"{ex.GetType().Name}: {ex.Message}";
                record.Limitations.Add($"Module '{module.Name}' failed: {ex.Message} — remaining modules continued.");
                context.CountError();
                _logger.Error("ScanEngine", $"Module '{module.Name}' failed", ex);
                progress?.Report(new ScanProgress(scanId, module.Name, "module-failed", context.ObjectsChecked, $"Module failed: {ex.Message}"));
            }
            finally
            {
                moduleRecord.FinishedUtc = _clock.UtcNow;
                moduleRecord.ObjectsChecked = context.ObjectsChecked;
                moduleRecord.ObjectsSkipped = context.ObjectsSkipped;
                moduleRecord.Errors = context.Errors;
                result.Modules.Add(moduleRecord);
                record.ModulesRun ??= new List<string>();
            }
        }

        record.FinishedUtc = _clock.UtcNow;
        record.Status = cancelled ? ScanStatus.Cancelled : ScanStatus.Completed;
        record.ObjectsChecked = result.Modules.Sum(m => m.ObjectsChecked);
        record.ObjectsSkipped = result.Modules.Sum(m => m.ObjectsSkipped);
        record.Errors = result.Modules.Sum(m => m.Errors);
        record.Limitations.AddRange(context.Limitations);

        result.Findings.AddRange(context.Findings);
        result.Artifacts.AddRange(context.Artifacts);
        result.SteamAccounts.AddRange(context.SteamAccounts);
        result.RemoteAccess.AddRange(context.RemoteAccess);
        result.Processes.AddRange(context.Processes);
        result.Services.AddRange(context.Services);
        result.StartupEntries.AddRange(context.StartupEntries);
        result.InstalledApps.AddRange(context.InstalledApps);
        result.Limitations.AddRange(context.Limitations);

        _logger.Info("ScanEngine", $"Scan {scanId} finished: {record.Status}, checked={record.ObjectsChecked}, findings={result.Findings.Count}, errors={record.Errors}");
        return result;
    }
}
