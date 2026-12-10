using System.Collections.ObjectModel;
using YZI.Inspector.Application.Services;
using YZI.Inspector.Domain;
using YZI.Inspector.Presentation.Helpers;

namespace YZI.Inspector.Presentation.ViewModels;

/// <summary>Forensic artifacts grouped by source, with availability honesty.</summary>
public sealed class WindowsHistoryViewModel : ViewModelBase
{
    private readonly ScanStateStore _state;
    private string _filter = "";
    private string _emptyText = "";
    private string _summaryText = "";

    private IReadOnlyList<ForensicArtifact> _all = Array.Empty<ForensicArtifact>();

    public WindowsHistoryViewModel(ScanStateStore state)
    {
        _state = state;
        _state.Changed += () => Ui.Begin(Load);
    }

    public ObservableCollection<ForensicArtifact> Artifacts { get; } = new();

    public string Filter
    {
        get => _filter;
        set { if (SetProperty(ref _filter, value)) ApplyFilter(); }
    }

    public string EmptyText { get => _emptyText; private set => SetProperty(ref _emptyText, value); }
    public string SummaryText { get => _summaryText; private set => SetProperty(ref _summaryText, value); }

    public override Task OnNavigatedAsync()
    {
        Load();
        return Task.CompletedTask;
    }

    private void Load()
    {
        var scan = _state.Latest;
        if (scan == null)
        {
            EmptyText = "No scan yet. Windows History collection runs in Extended mode.";
            SummaryText = "";
            return;
        }

        _all = scan.Artifacts;

        if (scan.Record.Mode != ScanMode.Extended)
        {
            EmptyText = "The last scan used mode '" + scan.Record.Mode + "'. Windows history sources are only " +
                        "collected in Extended mode — run an Extended scan to populate this page.";
        }
        else
        {
            EmptyText = _all.Count == 0
                ? "No artifacts were collected. See the scan log for details."
                : "";
        }

        var available = _all.Count(a => a.Availability == Availability.Available);
        SummaryText = $"{_all.Count} artifact records · {available} available · {_all.Count - available} unavailable/restricted " +
                      "(unavailable is never shown as clean)";

        ApplyFilter();
    }

    private void ApplyFilter()
    {
        Artifacts.Clear();
        var q = _filter.Trim();
        foreach (var a in _all
                     .Where(a => q.Length == 0 ||
                                 (a.Source?.Contains(q, StringComparison.OrdinalIgnoreCase) ?? false) ||
                                 (a.Path?.Contains(q, StringComparison.OrdinalIgnoreCase) ?? false) ||
                                 (a.Detail?.Contains(q, StringComparison.OrdinalIgnoreCase) ?? false))
                     .OrderByDescending(a => a.EventTime ?? DateTimeOffset.MinValue)
                     .Take(500))
            Artifacts.Add(a);
    }
}
