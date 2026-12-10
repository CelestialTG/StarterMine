using Microsoft.Win32;
using YZI.Inspector.Application.Services;
using YZI.Inspector.Presentation.Helpers;

namespace YZI.Inspector.Presentation.ViewModels;

/// <summary>Settings: behaviour, privacy toggles and rule database management.</summary>
public sealed class SettingsViewModel : ViewModelBase
{
    private readonly SettingsService _settingsService;
    private readonly RuleUpdateService _ruleUpdate;
    private readonly RuleEngineHost _rules;

    private AppSettings _settings = new();
    private string _statusText = "";
    private string _rulesetInfo = "";

    public SettingsViewModel(SettingsService settingsService, RuleUpdateService ruleUpdate, RuleEngineHost rules)
    {
        _settingsService = settingsService;
        _ruleUpdate = ruleUpdate;
        _rules = rules;

        SaveCommand = new RelayCommand(Save);
        ImportRulesCommand = new AsyncRelayCommand(ImportRulesAsync);
        UpdateFromSourceCommand = new AsyncRelayCommand(UpdateFromSourceAsync);
    }

    public RelayCommand SaveCommand { get; }
    public AsyncRelayCommand ImportRulesCommand { get; }
    public AsyncRelayCommand UpdateFromSourceCommand { get; }

    public int ScanHistoryRetentionDays
    {
        get => _settings.ScanHistoryRetentionDays;
        set { _settings.ScanHistoryRetentionDays = value; Raise(); }
    }

    public bool CollectEventLogs
    {
        get => _settings.CollectEventLogs;
        set { _settings.CollectEventLogs = value; Raise(); }
    }

    public bool ConfirmBeforeExport
    {
        get => _settings.ConfirmBeforeExport;
        set { _settings.ConfirmBeforeExport = value; Raise(); }
    }

    public string RuleUpdateSourceUrl
    {
        get => _settings.RuleUpdateSourceUrl;
        set { _settings.RuleUpdateSourceUrl = value; Raise(); }
    }

    public string RuleUpdatePublicKeyPem
    {
        get => _settings.RuleUpdatePublicKeyPem;
        set { _settings.RuleUpdatePublicKeyPem = value; Raise(); }
    }

    public string StatusText { get => _statusText; private set => SetProperty(ref _statusText, value); }
    public string RulesetInfo { get => _rulesetInfo; private set => SetProperty(ref _rulesetInfo, value); }

    public override Task OnNavigatedAsync()
    {
        _settings = _settingsService.Load();
        Raise(nameof(ScanHistoryRetentionDays));
        Raise(nameof(CollectEventLogs));
        Raise(nameof(ConfirmBeforeExport));
        Raise(nameof(RuleUpdateSourceUrl));
        Raise(nameof(RuleUpdatePublicKeyPem));

        var db = _rules.Current.Database;
        RulesetInfo = $"Loaded: v{db.DatabaseVersion} · {db.Rules.Count} rules · source: {db.Source}";
        StatusText = "";
        return Task.CompletedTask;
    }

    private void Save()
    {
        try
        {
            _settingsService.Save(_settings);
            StatusText = "Settings saved locally.";
        }
        catch (Exception ex)
        {
            StatusText = $"Save failed: {ex.Message}";
        }
    }

    private async Task ImportRulesAsync()
    {
        var dialog = new OpenFileDialog
        {
            Title = "Select rule database (JSON)",
            Filter = "Rule databases (*.json)|*.json|All files (*.*)|*.*"
        };
        if (dialog.ShowDialog() != true) return;

        StatusText = "Validating and importing…";
        var result = await _ruleUpdate.ImportFromFileAsync(dialog.FileName);
        StatusText = result.Success ? result.Message : $"Rejected: {result.Message}";

        var db = _rules.Current.Database;
        RulesetInfo = $"Loaded: v{db.DatabaseVersion} · {db.Rules.Count} rules · source: {db.Source}";
    }

    private async Task UpdateFromSourceAsync()
    {
        StatusText = "Checking configured source…";
        var result = await _ruleUpdate.UpdateFromSourceAsync();
        StatusText = result.Success ? result.Message : $"Not updated: {result.Message}";

        var db = _rules.Current.Database;
        RulesetInfo = $"Loaded: v{db.DatabaseVersion} · {db.Rules.Count} rules · source: {db.Source}";
    }
}
