using YZI.Inspector.Application.Navigation;
using YZI.Inspector.Application.Services;
using YZI.Inspector.Core.DependencyInjection;
using YZI.Inspector.Presentation.Helpers;

namespace YZI.Inspector.Presentation.ViewModels;

public sealed class NavItemViewModel
{
    public PageKey Key { get; init; }
    public string Label { get; init; } = "";
    public string Glyph { get; init; } = "";
}

/// <summary>Shell VM: navigation, page cache, status bar.</summary>
public sealed class MainViewModel : ViewModelBase
{
    private readonly INavigationService _nav;
    private readonly ScanCoordinator _coordinator;
    private readonly ScanStateStore _state;
    private readonly ServiceRegistry _registry;
    private readonly Dictionary<PageKey, ViewModelBase> _cache = new();

    private NavItemViewModel? _selectedNavItem;
    private ViewModelBase? _currentViewModel;
    private string _currentTitle = "Dashboard";
    private string _currentSubtitle = "";
    private string _statusText = "Ready — no scan has been run on this session yet.";
    private string _rulesetStatus = "";
    private string _appVersionText = "";

    public MainViewModel(INavigationService nav, ScanCoordinator coordinator, ScanStateStore state, ServiceRegistry registry)
    {
        _nav = nav;
        _coordinator = coordinator;
        _state = state;
        _registry = registry;

        NavItems = new List<NavItemViewModel>
        {
            new() { Key = PageKey.Dashboard, Label = "Dashboard", Glyph = "\uE80F" },
            new() { Key = PageKey.NewScan, Label = "New Scan", Glyph = "\uE710" },
            new() { Key = PageKey.ScanProgress, Label = "Scan Progress", Glyph = "\uE72C" },
            new() { Key = PageKey.CheatDetection, Label = "Cheat Detection", Glyph = "\uE7BA" },
            new() { Key = PageKey.SteamAccounts, Label = "Steam Accounts", Glyph = "\uE77B" },
            new() { Key = PageKey.RemoteAccess, Label = "Remote Access", Glyph = "\uE839" },
            new() { Key = PageKey.ProcessesDrivers, Label = "Processes & Drivers", Glyph = "\uE9F9" },
            new() { Key = PageKey.WindowsHistory, Label = "Windows History", Glyph = "\uE81C" },
            new() { Key = PageKey.EvidenceCenter, Label = "Evidence Center", Glyph = "\uE7B3" },
            new() { Key = PageKey.Reports, Label = "Reports", Glyph = "\uE7B9" },
            new() { Key = PageKey.Settings, Label = "Settings", Glyph = "\uE713" },
            new() { Key = PageKey.About, Label = "About", Glyph = "\uE946" },
        };

        StartNewScanCommand = new RelayCommand(() => _nav.Navigate(PageKey.NewScan));

        _nav.Navigated += key => Ui.Begin(() => SelectFromNavigation(key));
        _coordinator.Progress += p => Ui.Begin(() =>
            StatusText = $"Scanning · {p.Module} · {p.Stage} · {p.ObjectsChecked} objects checked — {p.Message}");
        _coordinator.Completed += r => Ui.Begin(() =>
            StatusText = $"Last scan {r.Record.Status}: {r.Record.ObjectsChecked} objects checked, " +
                         $"{r.Findings.Count} findings, {r.Record.Errors} errors.");
        _coordinator.Failed += msg => Ui.Begin(() =>
            StatusText = $"Scan failed to start: {msg}");
        _state.Changed += () => Ui.Begin(() => Raise(nameof(HasNoScan)));
    }

    public IReadOnlyList<NavItemViewModel> NavItems { get; }

    public event Action? CurrentViewModelChanged;

    public NavItemViewModel? SelectedNavItem
    {
        get => _selectedNavItem;
        set
        {
            if (!SetProperty(ref _selectedNavItem, value) || value == null) return;
            _nav.Navigate(value.Key); // navigation event drives everything else
        }
    }

    public ViewModelBase? CurrentViewModel
    {
        get => _currentViewModel;
        private set => SetProperty(ref _currentViewModel, value);
    }

    public string CurrentTitle { get => _currentTitle; private set => SetProperty(ref _currentTitle, value); }
    public string CurrentSubtitle { get => _currentSubtitle; private set => SetProperty(ref _currentSubtitle, value); }
    public string StatusText { get => _statusText; set => SetProperty(ref _statusText, value); }
    public string RulesetStatus { get => _rulesetStatus; set => SetProperty(ref _rulesetStatus, value); }
    public string AppVersionText { get => _appVersionText; set => SetProperty(ref _appVersionText, value); }

    public bool HasNoScan => _state.Latest == null;

    public RelayCommand StartNewScanCommand { get; }

    public async Task InitializeAsync()
    {
        RulesetStatus = "Loading rule database…";
        AppVersionText = $"v{AppInfo.VersionString}";

        try
        {
            var host = _registry.Resolve<RuleEngineHost>();
            RulesetStatus = host.Current.Database.Rules.Count == 0
                ? "Rule database: not loaded"
                : $"Rules: {host.Current.Database.Rules.Count} (v{host.Current.Database.DatabaseVersion})";
        }
        catch
        {
            RulesetStatus = "Rule database: unavailable";
        }

        _nav.Navigate(PageKey.Dashboard);
    }

    private void SelectFromNavigation(PageKey key)
    {
        if (!_cache.TryGetValue(key, out var vm))
        {
            vm = (ViewModelBase)_registry.Resolve(ViewModelType(key));
            _cache[key] = vm;
        }

        CurrentViewModel = vm;
        var (title, subtitle) = Titles(key);
        CurrentTitle = title;
        CurrentSubtitle = subtitle;

        // Keep sidebar selection in sync without re-triggering navigation.
        var item = NavItems.FirstOrDefault(n => n.Key == key);
        if (!ReferenceEquals(_selectedNavItem, item))
        {
            _selectedNavItem = item;
            Raise(nameof(SelectedNavItem));
        }

        CurrentViewModelChanged?.Invoke();

        // Load real data every time the page is shown.
        _ = LoadPageAsync(vm);
    }

    private async Task LoadPageAsync(ViewModelBase vm)
    {
        try
        {
            await vm.OnNavigatedAsync();
        }
        catch (Exception ex)
        {
            StatusText = $"Page error: {ex.Message}";
        }
    }

    private static Type ViewModelType(PageKey key) => key switch
    {
        PageKey.Dashboard => typeof(DashboardViewModel),
        PageKey.NewScan => typeof(NewScanViewModel),
        PageKey.ScanProgress => typeof(ScanProgressViewModel),
        PageKey.CheatDetection => typeof(CheatDetectionViewModel),
        PageKey.SteamAccounts => typeof(SteamAccountsViewModel),
        PageKey.RemoteAccess => typeof(RemoteAccessViewModel),
        PageKey.ProcessesDrivers => typeof(ProcessesDriversViewModel),
        PageKey.WindowsHistory => typeof(WindowsHistoryViewModel),
        PageKey.EvidenceCenter => typeof(EvidenceCenterViewModel),
        PageKey.Reports => typeof(ReportsViewModel),
        PageKey.Settings => typeof(SettingsViewModel),
        PageKey.About => typeof(AboutViewModel),
        _ => typeof(DashboardViewModel)
    };

    private static (string Title, string Subtitle) Titles(PageKey key) => key switch
    {
        PageKey.Dashboard => ("Dashboard", "System state, scan history and database status at a glance."),
        PageKey.NewScan => ("New Scan", "Start a voluntary, read-only inspection of this computer."),
        PageKey.ScanProgress => ("Scan Progress", "Live progress, module status and log of the running scan."),
        PageKey.CheatDetection => ("Cheat Detection", "Rule-based indicators. Signatures are only shown when verified — no guesses."),
        PageKey.SteamAccounts => ("Steam Accounts", "Locally available Steam profile data. No passwords, tokens or cookies are read."),
        PageKey.RemoteAccess => ("Remote Access", "Known remote-control software. Presence is capability, not proof of cheating."),
        PageKey.ProcessesDrivers => ("Processes & Drivers", "Running processes, services, drivers and autoruns with evidence."),
        PageKey.WindowsHistory => ("Windows History", "Prefetch, UserAssist, event logs and install history — with explicit limits."),
        PageKey.EvidenceCenter => ("Evidence Center", "Every finding with path, hash, signature, explanation and review status."),
        PageKey.Reports => ("Reports", "Local JSON/HTML exports, integrity verification and scan history."),
        PageKey.Settings => ("Settings", "Scan behaviour, rule updates and privacy controls."),
        PageKey.About => ("About", "What this tool does, what it does not do, and how it was built."),
        _ => ("YZI Inspector", "")
    };
}
