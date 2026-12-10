using YZI.Inspector.Core;
using YZI.Inspector.Data.Sqlite;
using YZI.Inspector.Domain;
using YZI.Inspector.Scanning;

namespace YZI.Inspector.Application.Services;

/// <summary>
/// Runs scans in the background with cancel/pause support, persists results to
/// the local history and exposes live progress to the UI.
/// </summary>
public sealed class ScanCoordinator
{
    private readonly ScanEngine _engine;
    private readonly IHistoryStore _history;
    private readonly RuleEngineHost _rules;
    private readonly IClock _clock;
    private readonly IAppLogger _logger;
    private readonly ScanControl _control = new();
    private readonly object _gate = new();

    private CancellationTokenSource? _cts;
    private Task<ScanRunResult>? _running;

    public ScanCoordinator(ScanEngine engine, IHistoryStore history, RuleEngineHost rules, IClock clock, IAppLogger logger)
    {
        _engine = engine;
        _history = history;
        _rules = rules;
        _clock = clock;
        _logger = logger;
    }

    public bool IsRunning { get { lock (_gate) return _running != null && !_running.IsCompleted; } }
    public bool IsPaused => _control.IsPaused;

    /// <summary>Mode of the most recently started scan (for progress UI).</summary>
    public ScanMode? LastRequestedMode { get; private set; }

    public event Action<ScanProgress>? Progress;
    public event Action<ScanRunResult>? Completed;
    /// <summary>Raised when a scan could not even start (never silent).</summary>
    public event Action<string>? Failed;

    public async Task<ScanRunResult> StartAsync(
        ScanMode mode,
        bool consentObtained,
        string? operatorNote,
        IProgress<ScanProgress>? progress,
        CancellationToken externalCt)
    {
        lock (_gate)
        {
            if (_running != null && !_running.IsCompleted)
                throw new InvalidOperationException("A scan is already running.");
            _cts = CancellationTokenSource.CreateLinkedTokenSource(externalCt);
        }

        _control.Resume();
        LastRequestedMode = mode;

        var options = new ScanOptions
        {
            Mode = mode,
            ConsentObtained = consentObtained,
            ConsentUtc = consentObtained ? _clock.UtcNow : null,
            OperatorNote = operatorNote,
            AppVersion = AppInfo.VersionString
        };

        var linkedProgress = new ForwardingProgress(progress);

        var task = Task.Run(async () =>
        {
            try
            {
                var result = await _engine.RunAsync(options, _control, linkedProgress, _cts.Token);

                try
                {
                    await _history.SaveScanAsync(new ScanRunSnapshot
                    {
                        Record = result.Record,
                        Modules = result.Modules,
                        Findings = result.Findings
                    }, CancellationToken.None);
                }
                catch (Exception ex)
                {
                    _logger.Error("ScanCoordinator", "Cannot persist scan result", ex);
                    result.Record.Limitations.Add($"Local history save failed: {ex.Message}");
                }

                return result;
            }
            finally
            {
                lock (_gate) { _cts = null; }
            }
        }, CancellationToken.None);

        lock (_gate) _running = task;

        ScanRunResult result2;
        try
        {
            result2 = await task;
        }
        catch (Exception ex)
        {
            _logger.Error("ScanCoordinator", "Scan failed to run", ex);
            Failed?.Invoke(ex.Message);
            throw;
        }
        Completed?.Invoke(result2);
        return result2;
    }

    /// <summary>Module names scheduled for the given mode (for the progress page).</summary>
    public IReadOnlyList<string> ModuleNamesFor(ScanMode mode) =>
        _engine.Modules.Where(m => m.Modes.Contains(mode)).Select(m => m.Name).ToList();

    public void Pause() => _control.Pause();
    public void Resume() => _control.Resume();

    public void Cancel()
    {
        lock (_gate)
        {
            try { _cts?.Cancel(); }
            catch (ObjectDisposedException) { /* already finished */ }
        }
        _logger.Info("ScanCoordinator", "Cancel requested by user");
    }

    /// <summary>Forwards progress both to the raw event and to the UI-provided reporter.</summary>
    private sealed class ForwardingProgress : IProgress<ScanProgress>
    {
        private readonly IProgress<ScanProgress>? _ui;

        public ForwardingProgress(IProgress<ScanProgress>? ui) => _ui = ui;

        public void Report(ScanProgress value)
        {
            Progress?.Invoke(value);
            _ui?.Report(value);
        }
    }
}
