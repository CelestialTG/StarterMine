using YZI.Inspector.Core;
using YZI.Inspector.Detection;
using YZI.Inspector.Domain;

namespace YZI.Inspector.Application.Services;

/// <summary>
/// Owns the currently loaded rule database and the DetectionEngine built from
/// it. Reloads after a rule update without restarting the application.
/// </summary>
public sealed class RuleEngineHost
{
    private readonly IRuleStore _store;
    private readonly IAppLogger _logger;
    private readonly SemaphoreSlim _gate = new(1, 1);

    public RuleEngineHost(IRuleStore store, IAppLogger logger)
    {
        _store = store;
        _logger = logger;
        Current = new DetectionEngine(RuleDatabase.Empty, logger);
    }

    public DetectionEngine Current { get; private set; }

    public event Action? RulesReloaded;

    public async Task InitializeAsync(CancellationToken ct = default)
    {
        await _gate.WaitAsync(ct);
        try
        {
            var db = await _store.LoadAsync(ct);
            Current = new DetectionEngine(db, _logger);
        }
        finally
        {
            _gate.Release();
        }
        RulesReloaded?.Invoke();
    }

    public async Task ReloadAsync(CancellationToken ct = default) => await InitializeAsync(ct);
}
