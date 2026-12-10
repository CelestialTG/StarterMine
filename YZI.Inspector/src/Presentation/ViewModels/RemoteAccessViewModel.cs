using System.Collections.ObjectModel;
using YZI.Inspector.Application.Services;
using YZI.Inspector.Domain;
using YZI.Inspector.Presentation.Helpers;

namespace YZI.Inspector.Presentation.ViewModels;

/// <summary>Known remote-control software found on this machine.</summary>
public sealed class RemoteAccessViewModel : ViewModelBase
{
    private readonly ScanStateStore _state;
    private string _emptyText = "";

    public RemoteAccessViewModel(ScanStateStore state)
    {
        _state = state;
        _state.Changed += () => Ui.Begin(Load);
    }

    public ObservableCollection<RemoteAccessRecord> Tools { get; } = new();

    public string EmptyText { get => _emptyText; private set => SetProperty(ref _emptyText, value); }

    public override Task OnNavigatedAsync()
    {
        Load();
        return Task.CompletedTask;
    }

    private void Load()
    {
        Tools.Clear();
        var scan = _state.Latest;

        if (scan == null)
        {
            EmptyText = "No scan yet. Remote-access inspection runs in Quick and Extended modes.";
            return;
        }

        foreach (var t in scan.RemoteAccess) Tools.Add(t);

        EmptyText = Tools.Count == 0
            ? "No known remote-access software was detected in this scan. " +
              "(Detection covers installed apps, services, running processes and standard install directories.)"
            : "";
    }
}
