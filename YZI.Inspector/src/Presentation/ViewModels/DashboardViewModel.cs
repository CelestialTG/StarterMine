using System.Collections.ObjectModel;
using YZI.Inspector.Application.Navigation;
using YZI.Inspector.Application.Services;
using YZI.Inspector.Core;
using YZI.Inspector.Data.Sqlite;
using YZI.Inspector.Domain;
using YZI.Inspector.Presentation.Helpers;

namespace YZI.Inspector.Presentation.ViewModels;

public sealed class ReportFileItemViewModel
{
    public string Name { get; init; } = "";
    public string Path { get; init; } = "";
    public string Format { get; init; } = "";
    public string DateText { get; init; } = "";
    public string SizeText { get; init; } = "";
}

/// <summary>Dashboard: real state from history, ruleset and report folder.</summary>
public sealed class DashboardViewModel : ViewModelBase
{
    private readonly DashboardService _dashboard;
    private readonly INavigationService _nav;
    private readonly ScanStateStore _state;

    private string _systemStatus = "Loading…";
    private string _appVersion = "";
    private string _lastScanText = "No scan yet";
    private string _lastScanDetails = "Run a scan to see results here.";
    private string _rulesetStatus = "—";
    private string _checkedText = "0";
    private string _confirmedText = "0";
    private string _suspiciousText = "0";
    private string _informationalText = "0";
    private string _reportsMeta = "0 reports";
    private string _noReportsText = "";
    private bool _hasLastScan;

    public DashboardViewModel(DashboardService dashboard, INavigationService nav, ScanStateStore state)
    {
        _dashboard = dashboard;
        _nav = nav;
        _state = state;
        StartNewScanCommand = new RelayCommand(() => _nav.Navigate(PageKey.NewScan));
        OpenReportsCommand = new RelayCommand(() => _nav.Navigate(PageKey.Reports));
        _state.Changed += () => Ui.Begin(() => _ = LoadAsync());
    }

    public RelayCommand StartNewScanCommand { get; }
    public RelayCommand OpenReportsCommand { get; }

    public ObservableCollection<ReportFileItemViewModel> RecentReports { get; } = new();
    public ObservableCollection<ScanSummary> RecentScans { get; } = new();

    public string SystemStatus { get => _systemStatus; private set => SetProperty(ref _systemStatus, value); }
    public string AppVersion { get => _appVersion; private set => SetProperty(ref _appVersion, value); }
    public string LastScanText { get => _lastScanText; private set => SetProperty(ref _lastScanText, value); }
    public string LastScanDetails { get => _lastScanDetails; private set => SetProperty(ref _lastScanDetails, value); }
    public string RulesetStatus { get => _rulesetStatus; private set => SetProperty(ref _rulesetStatus, value); }
    public string CheckedText { get => _checkedText; private set => SetProperty(ref _checkedText, value); }
    public string ConfirmedText { get => _confirmedText; private set => SetProperty(ref _confirmedText, value); }
    public string SuspiciousText { get => _suspiciousText; private set => SetProperty(ref _suspiciousText, value); }
    public string InformationalText { get => _informationalText; private set => SetProperty(ref _informationalText, value); }
    public string ReportsMeta { get => _reportsMeta; private set => SetProperty(ref _reportsMeta, value); }
    public string NoReportsText { get => _noReportsText; private set => SetProperty(ref _noReportsText, value); }
    public bool HasLastScan { get => _hasLastScan; private set => SetProperty(ref _hasLastScan, value); }

    public override async Task OnNavigatedAsync() => await LoadAsync();

    private async Task LoadAsync()
    {
        try
        {
            var data = await _dashboard.LoadAsync();

            SystemStatus = data.SystemStatus;
            AppVersion = data.AppVersion;
            RulesetStatus = $"{data.RulesetStatus} · v{data.RulesetVersion}";

            if (data.LastScan != null)
            {
                HasLastScan = true;
                LastScanText = data.LastScan.StartedUtc.ToLocalTime().ToString("dd MMM yyyy HH:mm");
                LastScanDetails =
                    $"Mode: {data.LastScan.Mode} · status: {data.LastScan.Status} · " +
                    $"{data.LastScan.ObjectsChecked} objects checked";
                CheckedText = data.LastScan.ObjectsChecked.ToString();
                ConfirmedText = data.LastScan.FindingsConfirmed.ToString();
                SuspiciousText = data.LastScan.FindingsSuspicious.ToString();
                InformationalText = data.LastScan.FindingsInformational.ToString();
            }
            else
            {
                HasLastScan = false;
                LastScanText = "No scan yet";
                LastScanDetails = "This machine has not been inspected in this installation yet.";
                CheckedText = ConfirmedText = SuspiciousText = InformationalText = "0";
            }

            ReportsMeta = data.ReportsCount == 0
                ? "No local reports yet"
                : $"{data.ReportsCount} local report(s)" +
                  (data.LastReportUtc.HasValue ? $" · last {data.LastReportUtc.Value.ToLocalTime():dd MMM HH:mm}" : "");

            RecentScans.Clear();
            foreach (var s in data.RecentScans) RecentScans.Add(s);

            RecentReports.Clear();
            if (Directory.Exists(AppPaths.ReportsDirectory))
            {
                var files = new DirectoryInfo(AppPaths.ReportsDirectory)
                    .GetFiles()
                    .Where(f => f.Extension.Equals(".json", StringComparison.OrdinalIgnoreCase) ||
                                f.Extension.Equals(".html", StringComparison.OrdinalIgnoreCase))
                    .OrderByDescending(f => f.LastWriteTimeUtc)
                    .Take(6);
                foreach (var f in files)
                {
                    RecentReports.Add(new ReportFileItemViewModel
                    {
                        Name = f.Name,
                        Path = f.FullName,
                        Format = f.Extension.Trim('.').ToUpperInvariant(),
                        DateText = f.LastWriteTimeLocal.ToString("dd MMM yyyy HH:mm"),
                        SizeText = f.Length < 1024 ? $"{f.Length} B" : $"{f.Length / 1024.0:F1} KB"
                    });
                }
            }

            NoReportsText = RecentReports.Count == 0
                ? "No local reports yet — they appear after you export from the Reports page."
                : "";
        }
        catch (Exception ex)
        {
            SystemStatus = $"Dashboard data unavailable: {ex.Message}";
        }
    }
}
