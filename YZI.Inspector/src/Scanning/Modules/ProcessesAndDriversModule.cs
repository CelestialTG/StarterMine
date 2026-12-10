using YZI.Inspector.Core;
using YZI.Inspector.Domain;

namespace YZI.Inspector.Scanning.Modules;

/// <summary>
/// Snapshots running processes, Windows services/drivers and autorun entries,
/// then matches detection rules against them. Read-only.
/// </summary>
public sealed class ProcessesAndDriversModule : IScanModule
{
    private readonly IProcessEnumerator _processes;
    private readonly IServiceEnumerator _services;
    private readonly IStartupEnumerator _startup;

    public ProcessesAndDriversModule(IProcessEnumerator processes, IServiceEnumerator services, IStartupEnumerator startup)
    {
        _processes = processes;
        _services = services;
        _startup = startup;
    }

    public string Name => "Processes & Drivers";

    public IReadOnlyCollection<ScanMode> Modes { get; } = new[] { ScanMode.Quick, ScanMode.Extended };

    public async Task RunAsync(ScanContext context, CancellationToken ct)
    {
        context.Report("processes", "Enumerating running processes...");
        var processList = await Task.Run(() => _processes.GetProcesses(), ct);
        foreach (var p in processList)
        {
            ct.ThrowIfCancellationRequested();
            await context.Control.WaitWhilePausedAsync(ct);
            context.CountChecked();
            context.Processes.Add(p);

            var exeName = p.Name.EndsWith(".exe", StringComparison.OrdinalIgnoreCase) ? p.Name : p.Name + ".exe";
            context.EvaluateKeyValue(Name, p.Path,
                ("processName", p.Name),
                ("fileName", exeName),
                ("path", p.Path ?? ""),
                ("company", p.Company ?? ""),
                ("signer", p.Signer ?? ""));
        }

        context.Report("services", $"Enumerating services and drivers ({processList.Count} processes seen)...");
        var serviceList = await Task.Run(() => _services.GetServices(), ct);
        foreach (var s in serviceList)
        {
            ct.ThrowIfCancellationRequested();
            context.CountChecked();
            context.Services.Add(s);

            context.EvaluateKeyValue(Name, s.ImagePath,
                ("serviceName", s.Name),
                ("displayName", s.DisplayName ?? ""),
                ("path", s.ImagePath ?? ""),
                ("serviceType", s.IsDriver ? "driver" : "service"));
        }

        context.Report("startup", "Enumerating autorun locations...");
        var startupList = await Task.Run(() => _startup.GetStartupEntries(), ct);
        foreach (var entry in startupList)
        {
            ct.ThrowIfCancellationRequested();
            context.CountChecked();
            context.StartupEntries.Add(entry);

            var fileName = "";
            try { fileName = Path.GetFileName(entry.Command?.Split(' ').FirstOrDefault() ?? ""); } catch { /* best effort */ }
            if (!string.IsNullOrEmpty(fileName))
            {
                context.EvaluateKeyValue(Name, entry.Command,
                    ("fileName", fileName),
                    ("path", entry.Command ?? ""),
                    ("startupLocation", entry.Location));
            }
        }

        context.Report("done", $"Processes: {processList.Count}, services/drivers: {serviceList.Count}, autoruns: {startupList.Count}");
    }
}
