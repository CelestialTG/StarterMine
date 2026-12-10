using YZI.Inspector.Application.Navigation;
using YZI.Inspector.Domain;
using YZI.Inspector.Presentation.Helpers;

namespace YZI.Inspector.Presentation.ViewModels;

/// <summary>New scan setup: explicit consent, mode selection, start.</summary>
public sealed class NewScanViewModel : ViewModelBase
{
    private readonly ScanCoordinator _coordinator;
    private readonly INavigationService _nav;

    private bool _consentGiven;
    private string _operatorNote = "";
    private ScanMode _mode = ScanMode.Quick;
    private string _errorText = "";
    private bool _isStarting;

    public NewScanViewModel(ScanCoordinator coordinator, INavigationService nav)
    {
        _coordinator = coordinator;
        _nav = nav;
        StartCommand = new AsyncRelayCommand(StartAsync, () => ConsentGiven && !_isStarting && !_coordinator.IsRunning);
    }

    public AsyncRelayCommand StartCommand { get; }

    public bool ConsentGiven
    {
        get => _consentGiven;
        set
        {
            if (SetProperty(ref _consentGiven, value))
                StartCommand.RaiseCanExecuteChanged();
        }
    }

    public string OperatorNote { get => _operatorNote; set => SetProperty(ref _operatorNote, value); }

    public ScanMode Mode
    {
        get => _mode;
        set
        {
            if (SetProperty(ref _mode, value))
            {
                Raise(nameof(IsQuick));
                Raise(nameof(IsExtended));
                Raise(nameof(IsRustOnly));
            }
        }
    }

    public string ErrorText { get => _errorText; private set => SetProperty(ref _errorText, value); }

    public bool IsStarting { get => _isStarting; private set => SetProperty(ref _isStarting, value); }

    public bool IsQuick { get => Mode == ScanMode.Quick; set { if (value) Mode = ScanMode.Quick; Raise(); } }
    public bool IsExtended { get => Mode == ScanMode.Extended; set { if (value) Mode = ScanMode.Extended; Raise(); } }
    public bool IsRustOnly { get => Mode == ScanMode.RustGameDirectories; set { if (value) Mode = ScanMode.RustGameDirectories; Raise(); } }

    private async Task StartAsync()
    {
        ErrorText = "";

        if (!ConsentGiven)
        {
            ErrorText = "Explicit consent of the machine owner is required before scanning.";
            return;
        }

        if (_coordinator.IsRunning)
        {
            ErrorText = "A scan is already running — open Scan Progress or wait for it to finish.";
            return;
        }

        IsStarting = true;
        try
        {
            // Show the progress page first so the user sees the scan happening.
            _nav.Navigate(PageKey.ScanProgress);

            await _coordinator.StartAsync(
                Mode,
                consentObtained: true,
                operatorNote: string.IsNullOrWhiteSpace(OperatorNote) ? null : OperatorNote.Trim(),
                progress: null,
                CancellationToken.None);
        }
        catch (OperationCanceledException)
        {
            // User cancelled — progress page reflects it.
        }
        catch (Exception ex)
        {
            ErrorText = ex.Message;
            _nav.Navigate(PageKey.NewScan);
        }
        finally
        {
            IsStarting = false;
        }
    }
}
