using System.Collections.ObjectModel;
using YZI.Inspector.Application.Services;
using YZI.Inspector.Data.Sqlite;
using YZI.Inspector.Domain;
using YZI.Inspector.Presentation.Helpers;

namespace YZI.Inspector.Presentation.ViewModels;

/// <summary>
/// Evidence Center: every finding with filters, search and manual review
/// status (persisted to the local history).
/// </summary>
public sealed class EvidenceCenterViewModel : ViewModelBase
{
    private readonly ScanStateStore _state;
    private readonly IHistoryStore _history;

    private string _search = "";
    private string _verdictFilter = "All";
    private string _severityFilter = "All";
    private string _emptyText = "";
    private string _summaryText = "";

    private IReadOnlyList<Finding> _all = Array.Empty<Finding>();

    public EvidenceCenterViewModel(ScanStateStore state, IHistoryStore history)
    {
        _state = state;
        _history = history;
        _state.Changed += () => Ui.Begin(Load);
        SaveReviewCommand = new AsyncRelayCommand(SaveReviewAsync);
    }

    public ObservableCollection<Finding> Findings { get; } = new();

    public AsyncRelayCommand SaveReviewCommand { get; }

    public IReadOnlyList<string> VerdictFilters { get; } =
        new[] { "All", "Confirmed", "Suspicious", "Informational", "Inconclusive" };

    public IReadOnlyList<string> SeverityFilters { get; } =
        new[] { "All", "Critical", "High", "Medium", "Low", "Info" };

    public string Search { get => _search; set { if (SetProperty(ref _search, value)) ApplyFilter(); } }

    public string VerdictFilter
    {
        get => _verdictFilter;
        set { if (SetProperty(ref _verdictFilter, value)) ApplyFilter(); }
    }

    public string SeverityFilter
    {
        get => _severityFilter;
        set { if (SetProperty(ref _severityFilter, value)) ApplyFilter(); }
    }

    public string EmptyText { get => _emptyText; private set => SetProperty(ref _emptyText, value); }
    public string SummaryText { get => _summaryText; private set => SetProperty(ref _summaryText, value); }

    private string _statusText = "";
    public string StatusText { get => _statusText; private set => SetProperty(ref _statusText, value); }

    public override Task OnNavigatedAsync()
    {
        Load();
        return Task.CompletedTask;
    }

    private void Load()
    {
        StatusText = "";
        var scan = _state.Latest;
        if (scan == null)
        {
            _all = Array.Empty<Finding>();
            EmptyText = "No scan yet — there is no evidence to review.";
            SummaryText = "";
            ApplyFilter();
            return;
        }

        _all = scan.Findings;
        SummaryText = $"{_all.Count} finding(s) from scan {scan.Record.Id:N} · mode {scan.Record.Mode} · " +
                      $"{scan.Record.StartedUtc.ToLocalTime():dd MMM yyyy HH:mm}";
        ApplyFilter();
    }

    private void ApplyFilter()
    {
        Findings.Clear();

        IEnumerable<Finding> query = _all;

        if (Enum.TryParse<Verdict>(_verdictFilter, out var verdict))
            query = query.Where(f => f.Verdict == verdict);

        if (Enum.TryParse<FindingSeverity>(_severityFilter, out var severity))
            query = query.Where(f => f.Severity == severity);

        var q = _search.Trim();
        if (q.Length > 0)
        {
            query = query.Where(f =>
                (f.Title?.Contains(q, StringComparison.OrdinalIgnoreCase) ?? false) ||
                (f.Path?.Contains(q, StringComparison.OrdinalIgnoreCase) ?? false) ||
                (f.Sha256?.Contains(q, StringComparison.OrdinalIgnoreCase) ?? false) ||
                (f.RuleId?.Contains(q, StringComparison.OrdinalIgnoreCase) ?? false) ||
                (f.Explanation?.Contains(q, StringComparison.OrdinalIgnoreCase) ?? false));
        }

        foreach (var f in query.OrderByDescending(f => f.Severity).ThenByDescending(f => f.DetectedUtc))
            Findings.Add(f);

        EmptyText = _all.Count == 0
            ? "The last scan produced no findings. This is not a guarantee of cleanliness — see Windows History and the scan limitations."
            : Findings.Count == 0
                ? "No findings match the current filters."
                : "";
    }

    private async Task SaveReviewAsync()
    {
        try
        {
            var saved = 0;
            foreach (var finding in Findings)
            {
                await _history.SetReviewStatusAsync(finding.Id, finding.ReviewStatus);
                saved++;
            }
            StatusText = $"Saved review status for {saved} finding(s) to the local history.";
        }
        catch (Exception ex)
        {
            StatusText = $"Could not save review status: {ex.Message}";
        }
    }
}
