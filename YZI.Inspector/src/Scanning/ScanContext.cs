using System.Collections.Concurrent;
using YZI.Inspector.Core;
using YZI.Inspector.Detection;
using YZI.Inspector.Domain;

namespace YZI.Inspector.Scanning;

/// <summary>Shared state for one scan run. All collections are safe for sequential module execution.</summary>
public sealed class ScanContext
{
    private long _checked;
    private long _skipped;
    private long _errors;
    private readonly HashSet<string> _findingKeys = new(StringComparer.OrdinalIgnoreCase);
    private readonly object _findingGate = new();

    public ScanContext(
        Guid scanId,
        ScanMode mode,
        DetectionEngine engine,
        IClock clock,
        IAppLogger logger,
        IFileHasher hasher,
        ScanControl control,
        IProgress<ScanProgress>? progress = null)
    {
        ScanId = scanId;
        Mode = mode;
        Engine = engine;
        Clock = clock;
        Logger = logger;
        Hasher = hasher;
        Control = control;
        Progress = progress;
    }

    public Guid ScanId { get; }
    public ScanMode Mode { get; }
    public DetectionEngine Engine { get; }
    public IClock Clock { get; }
    public IAppLogger Logger { get; }
    public IFileHasher Hasher { get; }
    public ScanControl Control { get; }
    public IProgress<ScanProgress>? Progress { get; }

    /// <summary>Module currently running (set by the engine).</summary>
    public string CurrentModule { get; set; } = "";

    // Result collections
    public List<Finding> Findings { get; } = new();
    public List<ForensicArtifact> Artifacts { get; } = new();
    public List<SteamAccountRecord> SteamAccounts { get; } = new();
    public List<RemoteAccessRecord> RemoteAccess { get; } = new();
    public List<ProcessRecord> Processes { get; } = new();
    public List<ServiceRecord> Services { get; } = new();
    public List<StartupRecord> StartupEntries { get; } = new();
    public List<InstalledApp> InstalledApps { get; } = new();
    public List<string> Limitations { get; } = new();

    public long ObjectsChecked => Interlocked.Read(ref _checked);
    public long ObjectsSkipped => Interlocked.Read(ref _skipped);
    public long Errors => Interlocked.Read(ref _errors);

    public void ResetCounters()
    {
        Interlocked.Exchange(ref _checked, 0);
        Interlocked.Exchange(ref _skipped, 0);
        Interlocked.Exchange(ref _errors, 0);
    }

    public void CountChecked(long n = 1) => Interlocked.Add(ref _checked, n);
    public void CountSkipped(long n = 1) => Interlocked.Add(ref _skipped, n);
    public void CountError(long n = 1) => Interlocked.Add(ref _errors, n);

    public void Report(string stage, string message, double? fraction = null) =>
        Progress?.Report(new ScanProgress(ScanId, CurrentModule, stage, ObjectsChecked, message, fraction));

    public void AddLimitation(string text)
    {
        lock (Findings) Limitations.Add(text);
    }

    /// <summary>Adds a finding unless the same rule+target was already recorded (cross-module dedupe).</summary>
    public bool AddFinding(Finding finding)
    {
        var key = $"{finding.RuleId}|{finding.Path ?? finding.Title}";
        lock (_findingGate)
        {
            if (!_findingKeys.Add(key)) return false;
            Findings.Add(finding);
            return true;
        }
    }

    public bool HasFinding(string ruleId, string target)
    {
        lock (_findingGate) return _findingKeys.Contains($"{ruleId}|{target}");
    }

    /// <summary>
    /// Evaluates all applicable rules against a file observation and records
    /// findings with SHA-256 enrichment for matches.
    /// </summary>
    public async Task EvaluateFileAsync(FileObservation obs, string sourceModule, CancellationToken ct)
    {
        var target = new FileMatchTarget(obs);
        var matches = Engine.EvaluateAll(target);
        if (matches.Count == 0) return;

        if (obs.Sha256 == null)
            obs.Sha256 = await Hasher.ComputeSha256Async(obs.Path, ct);

        foreach (var match in matches)
        {
            var finding = Engine.CreateFinding(match, ScanId, sourceModule, Clock.UtcNow, obs);
            AddFinding(finding);
        }
    }

    /// <summary>Evaluates rules against a key/value record (service, uninstall entry, process...).</summary>
    public void EvaluateKeyValue(string sourceModule, string? path, params (string Key, string Value)[] values)
    {
        var target = new KeyValueMatchTarget(path, values.Select(v => new KeyValuePair<string, string>(v.Key, v.Value)));
        foreach (var match in Engine.EvaluateAll(target))
        {
            var finding = Engine.CreateFinding(match, ScanId, sourceModule, Clock.UtcNow);
            AddFinding(finding);
        }
    }
}

/// <summary>Cancellation + pause control shared by the engine and modules.</summary>
public sealed class ScanControl
{
    private volatile bool _paused;

    public void Pause() => _paused = true;
    public void Resume() => _paused = false;
    public bool IsPaused => _paused;

    public async Task WaitWhilePausedAsync(CancellationToken ct)
    {
        while (_paused)
        {
            ct.ThrowIfCancellationRequested();
            await Task.Delay(120, ct);
        }
    }
}
