using System.Collections.ObjectModel;
using System.Diagnostics;
using System.IO;
using YZI.Inspector.Application.Services;
using YZI.Inspector.Core;
using YZI.Inspector.Data.Sqlite;
using YZI.Inspector.Domain;
using YZI.Inspector.Presentation.Helpers;
using YZI.Inspector.Reporting;

namespace YZI.Inspector.Presentation.ViewModels;

public sealed class ScanHistoryItemViewModel
{
    public Guid Id { get; init; }
    public string DateText { get; init; } = "";
    public string Mode { get; init; } = "";
    public string Status { get; init; } = "";
    public string Counts { get; init; } = "";
}

/// <summary>Reports: local export (with preview), integrity verification, history.</summary>
public sealed class ReportsViewModel : ViewModelBase
{
    private readonly ScanStateStore _state;
    private readonly ReportService _reports;
    private readonly IHistoryStore _history;
    private readonly SettingsService _settings;

    private string _emptyText = "";
    private string _statusText = "";
    private ScanHistoryItemViewModel? _selectedHistoryItem;

    public ReportsViewModel(
        ScanStateStore state,
        ReportService reports,
        IHistoryStore history,
        SettingsService settings)
    {
        _state = state;
        _reports = reports;
        _history = history;
        _settings = settings;

        ExportJsonCommand = new AsyncRelayCommand(() => ExportAsync(ReportFormat.Json));
        ExportHtmlCommand = new AsyncRelayCommand(() => ExportAsync(ReportFormat.Html));
        VerifyIntegrityCommand = new AsyncRelayCommand(VerifyAsync);
        OpenReportCommand = new AsyncRelayCommand(OpenAsync);
        LoadHistoryCommand = new AsyncRelayCommand(LoadHistoryAsync);
    }

    public ObservableCollection<ReportFileItemViewModel> ReportFiles { get; } = new();
    public ObservableCollection<ScanHistoryItemViewModel> ScanHistory { get; } = new();

    public AsyncRelayCommand ExportJsonCommand { get; }
    public AsyncRelayCommand ExportHtmlCommand { get; }
    public AsyncRelayCommand VerifyIntegrityCommand { get; }
    public AsyncRelayCommand OpenReportCommand { get; }
    public AsyncRelayCommand LoadHistoryCommand { get; }

    public ReportFileItemViewModel? SelectedReport { get; set; }

    public ScanHistoryItemViewModel? SelectedHistoryItem
    {
        get => _selectedHistoryItem;
        set => SetProperty(ref _selectedHistoryItem, value);
    }

    public string EmptyText { get => _emptyText; private set => SetProperty(ref _emptyText, value); }
    public string StatusText { get => _statusText; private set => SetProperty(ref _statusText, value); }

    public bool HasCurrentScan => _state.Latest != null;

    public override async Task OnNavigatedAsync()
    {
        RefreshFiles();
        await LoadHistoryAsync();
        EmptyText = _state.Latest == null
            ? "No scan in this session yet — run a New Scan first to create a report."
            : "";
        Raise(nameof(HasCurrentScan));
    }

    private void RefreshFiles()
    {
        ReportFiles.Clear();
        if (!Directory.Exists(AppPaths.ReportsDirectory)) return;

        foreach (var f in new DirectoryInfo(AppPaths.ReportsDirectory).GetFiles()
                     .Where(f => f.Extension.Equals(".json", StringComparison.OrdinalIgnoreCase) ||
                                 f.Extension.Equals(".html", StringComparison.OrdinalIgnoreCase))
                     .OrderByDescending(f => f.LastWriteTimeUtc))
        {
            ReportFiles.Add(new ReportFileItemViewModel
            {
                Name = f.Name,
                Path = f.FullName,
                Format = f.Extension.Trim('.').ToUpperInvariant(),
                DateText = f.LastWriteTimeLocal.ToString("dd MMM yyyy HH:mm:ss"),
                SizeText = f.Length < 1024 ? $"{f.Length} B" : $"{f.Length / 1024.0:F1} KB"
            });
        }
    }

    private async Task LoadHistoryAsync()
    {
        try
        {
            var scans = await _history.GetRecentScansAsync(50);
            ScanHistory.Clear();
            foreach (var s in scans)
            {
                ScanHistory.Add(new ScanHistoryItemViewModel
                {
                    Id = s.Id,
                    DateText = s.StartedUtc.ToLocalTime().ToString("dd MMM yyyy HH:mm"),
                    Mode = s.Mode.ToString(),
                    Status = s.Status.ToString(),
                    Counts = $"{s.FindingsTotal} findings (C:{s.FindingsConfirmed} S:{s.FindingsSuspicious} I:{s.FindingsInformational}) · {s.ObjectsChecked} checked"
                });
            }
        }
        catch (Exception ex)
        {
            StatusText = $"Cannot load scan history: {ex.Message}";
        }
    }

    private async Task ExportAsync(ReportFormat format)
    {
        var scan = _state.Latest;
        if (scan == null)
        {
            StatusText = "Nothing to export — run a scan first.";
            return;
        }

        try
        {
            var document = _reports.BuildDocument(
                new ScanRunSnapshotLike
                {
                    Record = scan.Record,
                    Modules = scan.Modules,
                    Findings = scan.Findings,
                    Limitations = scan.Record.Limitations
                },
                AppInfo.VersionString,
                scan.Record.RulesetVersion);

            var preview = _reports.Preview(document, format);

            if (_settings.Load().ConfirmBeforeExport)
            {
                var dialog = new ReportPreviewWindow(preview) { Owner = System.Windows.Application.Current.MainWindow };
                if (dialog.ShowDialog() != true) return;
            }

            var path = await _reports.ExportAsync(document, format);
            RefreshFiles();
            StatusText = $"Exported: {Path.GetFileName(path)} (+ .manifest.json integrity file)";
        }
        catch (Exception ex)
        {
            StatusText = $"Export failed: {ex.Message}";
        }
    }

    private Task VerifyAsync()
    {
        var selected = SelectedReport;
        if (selected == null)
        {
            StatusText = "Select a report file first.";
            return Task.CompletedTask;
        }

        var ok = ReportService.TryVerifyIntegrity(selected.Path, out var hash, out var message);
        StatusText = (ok ? "OK — " : "FAILED — ") + message + (hash.Length > 0 ? $" (sha256 {hash[..16]}…)" : "");
        return Task.CompletedTask;
    }

    private Task OpenAsync()
    {
        var selected = SelectedReport;
        if (selected == null)
        {
            StatusText = "Select a report file first.";
            return Task.CompletedTask;
        }

        try
        {
            Process.Start(new ProcessStartInfo(selected.Path) { UseShellExecute = true });
        }
        catch (Exception ex)
        {
            StatusText = $"Cannot open file: {ex.Message}";
        }
        return Task.CompletedTask;
    }
}
