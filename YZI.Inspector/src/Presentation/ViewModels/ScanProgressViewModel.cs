using System.Collections.ObjectModel;
using YZI.Inspector.Application.Navigation;
using YZI.Inspector.Application.Services;
using YZI.Inspector.Domain;
using YZI.Inspector.Presentation.Helpers;
using YZI.Inspector.Scanning;

namespace YZI.Inspector.Presentation.ViewModels;

public sealed class ModuleStatusItemViewModel : System.ComponentModel.INotifyPropertyChanged
{
    private string _status = "scheduled";
    private string _detail = "";

    public string Name { get; init; } = "";

    public string Status
    {
        get => _status;
        set { _status = value; PropertyChanged?.Invoke(this, new(nameof(Status))); }
    }

    public string Detail
    {
        get => _detail;
        set { _detail = value; PropertyChanged?.Invoke(this, new(nameof(Detail))); }
    }

    public event System.ComponentModel.PropertyChangedEventHandler? PropertyChanged;
}

/// <summary>Live scan progress: counters, module states, log, pause/cancel.</summary>
public sealed class ScanProgressViewModel : ViewModelBase
{
    private readonly ScanCoordinator _coordinator;
    private readonly ScanStateStore _state;
    private readonly INavigationService _nav;

    private string _phaseText = "Idle";
    private string _checkedText = "0";
    private string _errorsText = "0";
    private string _elapsedText = "";
    private bool _isRunning;
    private bool _isPaused;
    private bool _isFinished;
    private string _finishedText = "";
    private DateTimeOffset _startedLocal;

    public ScanProgressViewModel(ScanCoordinator coordinator, ScanStateStore state, INavigationService nav)
    {
        _coordinator = coordinator;
        _state = state;
        _nav = nav;

        PauseCommand = new RelayCommand(() => { _coordinator.Pause(); IsPaused = true; }, () => IsRunning);
        ResumeCommand = new RelayCommand(() => { _coordinator.Resume(); IsPaused = false; }, () => IsRunning && IsPaused);
        CancelCommand = new RelayCommand(() => _coordinator.Cancel(), () => IsRunning);
        OpenEvidenceCommand = new RelayCommand(() => _nav.Navigate(PageKey.EvidenceCenter), () => IsFinished);
        NewScanCommand = new RelayCommand(() => _nav.Navigate(PageKey.NewScan));

        _coordinator.Progress += OnProgress;
        _coordinator.Completed += OnCompleted;
        _coordinator.Failed += OnFailed;
    }

    public RelayCommand PauseCommand { get; }
    public RelayCommand ResumeCommand { get; }
    public RelayCommand CancelCommand { get; }
    public RelayCommand OpenEvidenceCommand { get; }
    public RelayCommand NewScanCommand { get; }

    public ObservableCollection<ModuleStatusItemViewModel> Modules { get; } = new();
    public ObservableCollection<string> Log { get; } = new();

    public string PhaseText { get => _phaseText; private set => SetProperty(ref _phaseText, value); }
    public string CheckedText { get => _checkedText; private set => SetProperty(ref _checkedText, value); }
    public string ErrorsText { get => _errorsText; private set => SetProperty(ref _errorsText, value); }
    public string ElapsedText { get => _elapsedText; private set => SetProperty(ref _elapsedText, value); }
    public bool IsRunning { get => _isRunning; private set { if (SetProperty(ref _isRunning, value)) { RaiseCommandStates(); Raise(nameof(ShowIdleHint)); } } }
    public bool IsPaused { get => _isPaused; private set { if (SetProperty(ref _isPaused, value)) RaiseCommandStates(); } }
    public bool IsFinished { get => _isFinished; private set { if (SetProperty(ref _isFinished, value)) { RaiseCommandStates(); Raise(nameof(ShowIdleHint)); } } }

    public bool ShowIdleHint => !IsRunning && !IsFinished;
    public string FinishedText { get => _finishedText; private set => SetProperty(ref _finishedText, value); }

    public override Task OnNavigatedAsync()
    {
        // If a scan is running (or finished in this session), reflect its state.
        if (_coordinator.IsRunning && Modules.Count == 0)
            RebuildModulesForRunningScan();
        return Task.CompletedTask;
    }

    private ScanMode CurrentMode => _coordinator.LastRequestedMode ?? ScanMode.Quick;

    private void RebuildModulesForRunningScan()
    {
        Modules.Clear();
        foreach (var name in _coordinator.ModuleNamesFor(CurrentMode))
            Modules.Add(new ModuleStatusItemViewModel { Name = name });
        IsRunning = true;
        IsFinished = false;
        PhaseText = "Starting…";
        _startedLocal = DateTimeOffset.Now;
        Log.Clear();
        AppendLog("Scan started. Progress is live; you can pause or cancel at any time.");
    }

    private void OnProgress(ScanProgress p)
    {
        Ui.Begin(() =>
        {
            if (Modules.Count == 0)
            {
                foreach (var name in _coordinator.ModuleNamesFor(CurrentMode))
                    Modules.Add(new ModuleStatusItemViewModel { Name = name });
            }

            IsRunning = true;
            IsFinished = false;
            _startedLocal = _startedLocal == default ? DateTimeOffset.Now : _startedLocal;
            PhaseText = $"{p.Module} — {p.Stage}";
            CheckedText = p.ObjectsChecked.ToString();
            ElapsedText = (DateTimeOffset.Now - _startedLocal).ToString(@"mm\:ss");

            var item = Modules.FirstOrDefault(m => m.Name == p.Module);
            if (item != null)
            {
                item.Status = p.Stage switch
                {
                    "module-failed" => "failed",
                    "done" => "completed",
                    _ => "running"
                };
                item.Detail = p.Message;
            }

            AppendLog($"[{p.Module}] {p.Message}");
        });
    }

    private void OnCompleted(ScanRunResult result)
    {
        Ui.Begin(() =>
        {
            IsRunning = false;
            IsPaused = false;
            IsFinished = true;
            PhaseText = result.Record.Status.ToString();
            CheckedText = result.Record.ObjectsChecked.ToString();
            ErrorsText = result.Record.Errors.ToString();
            FinishedText =
                $"Scan {result.Record.Status}: {result.Record.ObjectsChecked} objects checked, " +
                $"{result.Findings.Count} finding(s), {result.Record.Errors} error(s), " +
                $"{result.Record.ObjectsSkipped} skipped.";
            AppendLog(FinishedText);
            foreach (var m in Modules)
            {
                var rec = result.Modules.FirstOrDefault(r => r.ModuleName == m.Name);
                if (rec != null)
                {
                    m.Status = rec.Status.ToString().ToLowerInvariant();
                    m.Detail = rec.ErrorSummary ?? $"{rec.ObjectsChecked} checked";
                }
                else if (m.Status == "scheduled")
                {
                    m.Status = "not-run";
                }
            }
        });
    }

    private void OnFailed(string message)
    {
        Ui.Begin(() =>
        {
            IsRunning = false;
            IsFinished = false;
            PhaseText = "Failed";
            AppendLog($"ERROR: {message}");
        });
    }

    private void AppendLog(string line)
    {
        Log.Add($"{DateTime.Now:HH:mm:ss}  {line}");
        while (Log.Count > 300) Log.RemoveAt(0);
    }

    private void RaiseCommandStates()
    {
        PauseCommand.RaiseCanExecuteChanged();
        ResumeCommand.RaiseCanExecuteChanged();
        CancelCommand.RaiseCanExecuteChanged();
        OpenEvidenceCommand.RaiseCanExecuteChanged();
    }
}
