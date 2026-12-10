using System.Collections.ObjectModel;
using YZI.Inspector.Application.Services;
using YZI.Inspector.Domain;
using YZI.Inspector.Presentation.Helpers;

namespace YZI.Inspector.Presentation.ViewModels;

/// <summary>
/// Cheat-detection page: honest ruleset status (including "no cheat
/// signatures shipped") plus any cheat-related findings from the last scan.
/// </summary>
public sealed class CheatDetectionViewModel : ViewModelBase
{
    private readonly RuleEngineHost _rules;
    private readonly ScanStateStore _state;

    private string _rulesetSummary = "";
    private string _honestyNote = "";
    private string _emptyText = "";

    public CheatDetectionViewModel(RuleEngineHost rules, ScanStateStore state)
    {
        _rules = rules;
        _state = state;
        _state.Changed += () => Ui.Begin(Load);
    }

    public ObservableCollection<Finding> Findings { get; } = new();

    public string RulesetSummary { get => _rulesetSummary; private set => SetProperty(ref _rulesetSummary, value); }
    public string HonestyNote { get => _honestyNote; private set => SetProperty(ref _honestyNote, value); }
    public string EmptyText { get => _emptyText; private set => SetProperty(ref _emptyText, value); }

    public override Task OnNavigatedAsync()
    {
        Load();
        return Task.CompletedTask;
    }

    private void Load()
    {
        var db = _rules.Current.Database;
        var cheatRules = db.CountByCategory(RuleCategory.RustCheat);
        var suspicious = db.CountByCategory(RuleCategory.SuspiciousComponent);
        var dualUse = db.CountByCategory(RuleCategory.DualUseTool);

        RulesetSummary = $"Rule database v{db.DatabaseVersion} — {db.Rules.Count} rules total: " +
                         $"{cheatRules} Rust-cheat · {suspicious} suspicious-component · {dualUse} dual-use tool";

        HonestyNote = cheatRules == 0
            ? "NO verified Rust cheat signatures are shipped with this build. The engine is ready, but the database " +
              "deliberately contains zero cheat hashes/names — inventing signatures would produce false accusations. " +
              "Add verified rules via Settings → Import rule database."
            : db.Notes;

        var scan = _state.Latest;
        Findings.Clear();

        if (scan == null)
        {
            EmptyText = "No scan has been run yet. Start a New Scan to collect real detection data.";
            return;
        }

        foreach (var f in scan.Findings
                     .Where(f => f.Category is RuleCategory.RustCheat
                         or RuleCategory.SuspiciousComponent
                         or RuleCategory.DualUseTool)
                     .OrderByDescending(f => f.Severity))
        {
            Findings.Add(f);
        }

        EmptyText = Findings.Count == 0
            ? $"Scan completed — no cheat-related indicators matched in this scan ({scan.Record.ObjectsChecked} objects checked). " +
              "This is not a guarantee of cleanliness."
            : "";
    }
}
