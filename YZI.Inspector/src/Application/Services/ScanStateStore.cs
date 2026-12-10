using YZI.Inspector.Domain;
using YZI.Inspector.Scanning;

namespace YZI.Inspector.Application.Services;

/// <summary>Holds the latest scan result so every page shows real data.</summary>
public sealed class ScanStateStore
{
    private ScanRunResult? _latest;

    public ScanRunResult? Latest
    {
        get => _latest;
        set
        {
            _latest = value;
            Changed?.Invoke();
        }
    }

    public event Action? Changed;
}
