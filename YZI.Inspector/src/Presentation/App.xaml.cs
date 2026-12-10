using System.Windows;
using System.Windows.Threading;
using YZI.Inspector.Application.Composition;
using YZI.Inspector.Application.Services;
using YZI.Inspector.Core;
using YZI.Inspector.Core.DependencyInjection;
using YZI.Inspector.Core.Logging;
using YZI.Inspector.Presentation.ViewModels;

namespace YZI.Inspector.Presentation;

public partial class App : Application
{
    private ServiceRegistry? _registry;
    private IAppLogger? _logger;

    protected override async void OnStartup(StartupEventArgs e)
    {
        base.OnStartup(e);

        DispatcherUnhandledException += OnDispatcherUnhandledException;
        AppDomain.CurrentDomain.UnhandledException += OnDomainUnhandledException;
        TaskScheduler.UnobservedTaskException += OnUnobservedTaskException;

        try
        {
            Core.AppPaths.EnsureDirectories();

            _registry = AppComposition.CreateRegistry();
            _logger = _registry.Resolve<IAppLogger>();
            _logger.Info("App", $"YZI Inspector {AppInfo.VersionString} starting");

            // Load rule database and open local history before any page shows.
            await _registry.Resolve<RuleEngineHost>().InitializeAsync();
            await _registry.Resolve<YZI.Inspector.Data.Sqlite.IHistoryStore>().InitializeAsync();

            var mainViewModel = _registry.Resolve<MainViewModel>();
            var window = new MainWindow { DataContext = mainViewModel };
            MainWindow = window;
            window.Show();

            await mainViewModel.InitializeAsync();
            _logger.Info("App", "Startup complete");
        }
        catch (Exception ex)
        {
            _logger?.Error("App", "Startup failed", ex);
            MessageBox.Show(
                $"YZI Inspector failed to start:\n\n{ex.Message}\n\nDetails were written to the log folder.",
                "YZI Inspector — startup error",
                MessageBoxButton.OK, MessageBoxImage.Error);
            Shutdown(1);
        }
    }

    private void OnDispatcherUnhandledException(object sender, DispatcherUnhandledExceptionEventArgs e)
    {
        _logger?.Error("App", "Unhandled UI exception", e.Exception);
        MessageBox.Show(
            $"Unexpected error:\n\n{e.Exception.Message}\n\nThe operation was stopped. Details are in the log folder.",
            "YZI Inspector — error",
            MessageBoxButton.OK, MessageBoxImage.Warning);
        e.Handled = true;
    }

    private void OnDomainUnhandledException(object sender, UnhandledExceptionEventArgs e)
    {
        _logger?.Error("App", "Fatal unhandled exception", e.ExceptionObject as Exception);
    }

    private void OnUnobservedTaskException(object? sender, UnobservedTaskExceptionEventArgs e)
    {
        _logger?.Error("App", "Unobserved task exception", e.Exception);
        e.SetObserved();
    }
}
