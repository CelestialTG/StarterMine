using YZI.Inspector.Application.Navigation;
using YZI.Inspector.Application.Services;
using YZI.Inspector.Core;
using YZI.Inspector.Core.DependencyInjection;
using YZI.Inspector.Core.Logging;
using YZI.Inspector.Data.Sqlite;
using YZI.Inspector.Detection;
using YZI.Inspector.Domain;
using YZI.Inspector.Infrastructure.FileSystem;
using YZI.Inspector.Infrastructure.Forensics;
using YZI.Inspector.Infrastructure.Hashing;
using YZI.Inspector.Infrastructure.Pe;
using YZI.Inspector.Infrastructure.Signatures;
using YZI.Inspector.Infrastructure.Steam;
using YZI.Inspector.Infrastructure.SystemInfo;
using YZI.Inspector.Reporting;
using YZI.Inspector.Scanning;
using YZI.Inspector.Scanning.Modules;

namespace YZI.Inspector.Application.Composition;

/// <summary>
/// Composition root: wires every service with constructor injection.
/// All data sources are local; nothing here performs network I/O
/// except explicit, user-initiated rule updates.
/// </summary>
public static class AppComposition
{
    public static ServiceRegistry CreateRegistry(string? historyDbPath = null, string? externalRulesPath = null)
    {
        var registry = new ServiceRegistry();

        // --- core -----------------------------------------------------------
        registry.AddSingleton<IClock, SystemClock>();
        registry.AddSingleton<IAppLogger>(_ => new FileAppLogger());
        registry.AddSingleton<IFileHasher, StreamingFileHasher>();
        registry.AddSingleton<ISignatureVerifier, AuthenticodeSignatureVerifier>();
        registry.AddSingleton<IPeInspector, PeInspector>();
        registry.AddSingleton<IFileVersionReader, BasicFileVersionReader>();
        registry.AddSingleton<IFileSystemScanner, FileSystemScanner>();

        // --- system data sources (read-only) --------------------------------
        registry.AddSingleton<IProcessEnumerator, ProcessEnumerator>();
        registry.AddSingleton<IServiceEnumerator, ServiceEnumerator>();
        registry.AddSingleton<IInstalledAppsEnumerator, InstalledAppsEnumerator>();
        registry.AddSingleton<IStartupEnumerator, StartupEnumerator>();
        registry.AddSingleton<ISteamLocator, SteamLocator>();
        registry.AddSingleton<IForensicsReader, ForensicsReader>();

        // --- detection / rules ---------------------------------------------
        registry.AddSingleton<IRuleStore>(_ =>
            new JsonRuleStore(externalRulesPath ?? AppPaths.ExternalRulesPath, _.Resolve<IAppLogger>()));
        registry.AddSingleton<RuleEngineHost>();
        registry.AddSingleton<RuleUpdateService>();

        // --- data / reporting ----------------------------------------------
        registry.AddSingleton<IHistoryStore>(_ =>
            new SqliteHistoryStore(historyDbPath, _.Resolve<IAppLogger>()));
        registry.AddSingleton<ReportService>();
        registry.AddSingleton<SettingsService>(_ => new SettingsService(_.Resolve<IAppLogger>()));

        // --- scanning --------------------------------------------------------
        registry.AddSingleton<ProcessesAndDriversModule>();
        registry.AddSingleton<InstalledAppsModule>();
        registry.AddSingleton<RemoteAccessModule>();
        registry.AddSingleton<SteamDataModule>();
        registry.AddSingleton<RustGameDirectoriesModule>();
        registry.AddSingleton<WindowsForensicsModule>();

        registry.AddSingleton<ScanEngine>(r =>
        {
            var modules = new List<IScanModule>
            {
                r.Resolve<ProcessesAndDriversModule>(),
                r.Resolve<InstalledAppsModule>(),
                r.Resolve<RemoteAccessModule>(),
                r.Resolve<SteamDataModule>(),
                r.Resolve<RustGameDirectoriesModule>(),
                r.Resolve<WindowsForensicsModule>()
            };
            return new ScanEngine(
                modules,
                () => r.Resolve<RuleEngineHost>().Current,
                r.Resolve<IFileHasher>(),
                r.Resolve<IClock>(),
                r.Resolve<IAppLogger>());
        });

        // --- application services -------------------------------------------
        registry.AddSingleton<ScanStateStore>();
        registry.AddSingleton<ScanCoordinator>();
        registry.AddSingleton<DashboardService>();
        registry.AddSingleton<INavigationService, NavigationService>();

        return registry;
    }
}
