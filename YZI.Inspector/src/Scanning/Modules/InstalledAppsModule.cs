using YZI.Inspector.Core;
using YZI.Inspector.Domain;

namespace YZI.Inspector.Scanning.Modules;

/// <summary>Collects installed applications from uninstall registry keys and matches rules.</summary>
public sealed class InstalledAppsModule : IScanModule
{
    private readonly IInstalledAppsEnumerator _apps;

    public InstalledAppsModule(IInstalledAppsEnumerator apps) => _apps = apps;

    public string Name => "Installed Applications";

    public IReadOnlyCollection<ScanMode> Modes { get; } = new[] { ScanMode.Quick, ScanMode.Extended };

    public Task RunAsync(ScanContext context, CancellationToken ct)
    {
        context.Report("uninstall-keys", "Reading installed program registry keys...");
        var apps = _apps.GetInstalledApps();

        foreach (var app in apps)
        {
            ct.ThrowIfCancellationRequested();
            context.CountChecked();
            context.InstalledApps.Add(app);

            context.EvaluateKeyValue(Name, app.InstallLocation,
                ("displayName", app.Name),
                ("publisher", app.Publisher ?? ""),
                ("version", app.Version ?? ""),
                ("path", app.InstallLocation ?? ""),
                ("uninstallString", app.UninstallString ?? ""));
        }

        context.Report("done", $"Installed applications: {apps.Count}");
        return Task.CompletedTask;
    }
}
