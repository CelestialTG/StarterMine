using System.Collections.ObjectModel;
using YZI.Inspector.Application.Services;
using YZI.Inspector.Domain;
using YZI.Inspector.Presentation.Helpers;

namespace YZI.Inspector.Presentation.ViewModels;

/// <summary>Local Steam accounts discovered in Steam config/userdata.</summary>
public sealed class SteamAccountsViewModel : ViewModelBase
{
    private readonly ScanStateStore _state;
    private string _emptyText = "";
    private string _limitationsText = "";

    public SteamAccountsViewModel(ScanStateStore state)
    {
        _state = state;
        _state.Changed += () => Ui.Begin(Load);
    }

    public ObservableCollection<SteamAccountRecord> Accounts { get; } = new();

    public string EmptyText { get => _emptyText; private set => SetProperty(ref _emptyText, value); }
    public string LimitationsText { get => _limitationsText; private set => SetProperty(ref _limitationsText, value); }

    public override Task OnNavigatedAsync()
    {
        Load();
        return Task.CompletedTask;
    }

    private void Load()
    {
        Accounts.Clear();
        var scan = _state.Latest;

        if (scan == null)
        {
            EmptyText = "No scan yet. Steam analysis runs as part of every scan mode.";
            LimitationsText = "";
            return;
        }

        foreach (var a in scan.SteamAccounts.OrderBy(a => a.AccountName ?? a.SteamId64))
            Accounts.Add(a);

        EmptyText = Accounts.Count == 0
            ? "No local Steam account data was found (Steam not installed, or no login data for this user). " +
              "This does not prove anything about the machine owner."
            : "";

        LimitationsText =
            "Source: local Steam files only (config\\loginusers.vdf, steamapps userdata). Passwords, cookies, tokens " +
            "and Steam Guard data are NOT read. Local profiles do not prove simultaneous use or common ownership of accounts.";
    }
}
