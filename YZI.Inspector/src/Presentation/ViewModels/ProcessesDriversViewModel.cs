using System.Collections.ObjectModel;
using System.ComponentModel;
using YZI.Inspector.Application.Services;
using YZI.Inspector.Domain;
using YZI.Inspector.Presentation.Helpers;

namespace YZI.Inspector.Presentation.ViewModels;

/// <summary>Processes, services/drivers and autoruns with client-side filtering.</summary>
public sealed class ProcessesDriversViewModel : ViewModelBase
{
    private readonly ScanStateStore _state;

    private string _filter = "";
    private string _emptyText = "";
    private string _summaryText = "";

    private IReadOnlyList<ProcessRecord> _allProcesses = Array.Empty<ProcessRecord>();
    private IReadOnlyList<ServiceRecord> _allServices = Array.Empty<ServiceRecord>();
    private IReadOnlyList<StartupRecord> _allStartup = Array.Empty<StartupRecord>();

    public ProcessesDriversViewModel(ScanStateStore state)
    {
        _state = state;
        _state.Changed += () => Ui.Begin(Load);
    }

    public ObservableCollection<ProcessRecord> Processes { get; } = new();
    public ObservableCollection<ServiceRecord> Services { get; } = new();
    public ObservableCollection<StartupRecord> StartupEntries { get; } = new();

    public string Filter
    {
        get => _filter;
        set
        {
            if (SetProperty(ref _filter, value)) ApplyFilter();
        }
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
            _allProcesses = Array.Empty<ProcessRecord>();
            _allServices = Array.Empty<ServiceRecord>();
            _allStartup = Array.Empty<StartupRecord>();
            EmptyText = "No scan yet. Process, service and autorun inventory is collected during every scan.";
            SummaryText = "";
            ApplyFilter();
            return;
        }

        _allProcesses = scan.Processes;
        _allServices = scan.Services;
        _allStartup = scan.StartupEntries;
        EmptyText = "";
        SummaryText = $"{scan.Processes.Count} processes · {scan.Services.Count} services/drivers · " +
                      $"{scan.StartupEntries.Count} autorun entries";
        ApplyFilter();
    }

    private void ApplyFilter()
    {
        var q = _filter.Trim();

        Processes.Clear();
        foreach (var p in _allProcesses
                     .Where(p => Matches(p.Name, p.Path, p.Company, p.Signer, q))
                     .OrderBy(p => p.Name, StringComparer.OrdinalIgnoreCase)
                     .Take(500))
            Processes.Add(p);

        Services.Clear();
        foreach (var s in _allServices
                     .Where(s => Matches(s.Name, s.DisplayName, s.ImagePath, q))
                     .OrderBy(s => s.IsDriver ? 0 : 1)
                     .ThenBy(s => s.Name, StringComparer.OrdinalIgnoreCase)
                     .Take(500))
            Services.Add(s);

        StartupEntries.Clear();
        foreach (var a in _allStartup
                     .Where(a => Matches(a.Name, a.Location, a.Command, q))
                     .Take(300))
            StartupEntries.Add(a);
    }

    private static bool Matches(string? a, string? b, string? c, string? d, string q) =>
        Matches(a, b, c, q) || Matches(d, null, null, q);

    private static bool Matches(string? a, string? b, string? c, string q)
    {
        if (q.Length == 0) return true;
        return Contains(a, q) || Contains(b, q) || Contains(c, q);

        static bool Contains(string? value, string q) =>
            value != null && value.Contains(q, StringComparison.OrdinalIgnoreCase);
    }
}
