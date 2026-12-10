namespace YZI.Inspector.Application.Navigation;

public enum PageKey
{
    Dashboard,
    NewScan,
    ScanProgress,
    CheatDetection,
    SteamAccounts,
    RemoteAccess,
    ProcessesDrivers,
    WindowsHistory,
    EvidenceCenter,
    Reports,
    Settings,
    About
}

public interface INavigationService
{
    PageKey Current { get; }
    event Action<PageKey>? Navigated;
    void Navigate(PageKey key);
}

public sealed class NavigationService : INavigationService
{
    public PageKey Current { get; private set; } = PageKey.Dashboard;
    public event Action<PageKey>? Navigated;

    public void Navigate(PageKey key)
    {
        if (Current == key)
        {
            Navigated?.Invoke(key); // allow re-navigation (refresh)
            return;
        }
        Current = key;
        Navigated?.Invoke(key);
    }
}
