using YZI.Inspector.Core;
using YZI.Inspector.Detection;
using YZI.Inspector.Domain;

namespace YZI.Inspector.Scanning.Modules;

/// <summary>
/// Builds the Remote Access picture from three independent sources —
/// installed applications, Windows services and running processes — plus
/// existence probes of standard installation directories. Presence of remote
/// access software is reported as capability, never as proof of cheating.
/// </summary>
public sealed class RemoteAccessModule : IScanModule
{
    private readonly ISignatureVerifier _signatures;
    private readonly IAppLogger _logger;

    public RemoteAccessModule(ISignatureVerifier signatures, IAppLogger logger)
    {
        _signatures = signatures;
        _logger = logger;
    }

    public string Name => "Remote Access";

    public IReadOnlyCollection<ScanMode> Modes { get; } = new[] { ScanMode.Quick, ScanMode.Extended };

    public Task RunAsync(ScanContext context, CancellationToken ct)
    {
        context.Report("rules", "Evaluating remote-access rules against system inventory...");

        var raRules = context.Engine.RulesFor(RuleCategory.RemoteAccess);
        if (raRules.Count == 0)
        {
            context.AddLimitation("Remote-access rule database is empty — no conclusions can be drawn.");
            return Task.CompletedTask;
        }

        // Inventory may be empty when upstream modules failed — note it honestly.
        if (context.InstalledApps.Count == 0 && context.Services.Count == 0 && context.Processes.Count == 0)
        {
            context.AddLimitation("Remote Access: upstream inventory (apps/services/processes) was unavailable; only directory probes were performed.");
        }

        foreach (var rule in raRules)
        {
            ct.ThrowIfCancellationRequested();
            context.CountChecked();

            var record = new RemoteAccessRecord { Name = rule.Name, Source = rule.Source };
            MatchResult? firstMatch = null;
            string? firstPath = null;

            // 1) Installed applications (displayName / path).
            foreach (var app in context.InstalledApps)
            {
                var target = new KeyValueMatchTarget(app.InstallLocation, new Dictionary<string, string>(StringComparer.OrdinalIgnoreCase)
                {
                    ["displayName"] = app.Name,
                    ["publisher"] = app.Publisher ?? "",
                    ["path"] = app.InstallLocation ?? "",
                    ["fileName"] = Path.GetFileName(app.UninstallString?.Split('"').FirstOrDefault() ?? "")
                });
                var match = context.Engine.Evaluate(rule, target);
                if (match == null) continue;
                firstMatch ??= match;
                record.Installed = true;
                record.Version ??= app.Version;
                record.Evidence.Add(new Evidence
                {
                    Id = Guid.NewGuid(),
                    Kind = EvidenceKind.RegistryValue,
                    Value = $"Installed program: {app.Name} {app.Version} ({app.Hive})",
                    Source = "Uninstall registry keys",
                    CollectedUtc = context.Clock.UtcNow
                });
            }

            // 2) Services.
            foreach (var svc in context.Services)
            {
                var target = KeyValueMatchTarget.FromPairs(
                    ("serviceName", svc.Name),
                    ("displayName", svc.DisplayName ?? ""),
                    ("path", svc.ImagePath ?? ""));
                var match = context.Engine.Evaluate(rule, target);
                if (match == null) continue;
                firstMatch ??= match;
                record.ServiceName ??= svc.Name;
                record.Evidence.Add(new Evidence
                {
                    Id = Guid.NewGuid(),
                    Kind = EvidenceKind.ServiceEntry,
                    Value = $"Service: {svc.Name} ({(svc.IsDriver ? "driver" : "service")}), start={svc.Start}",
                    Source = "HKLM\\SYSTEM\\CurrentControlSet\\Services",
                    CollectedUtc = context.Clock.UtcNow
                });
            }

            // 3) Running processes.
            foreach (var proc in context.Processes)
            {
                var exeName = proc.Name.EndsWith(".exe", StringComparison.OrdinalIgnoreCase) ? proc.Name : proc.Name + ".exe";
                var target = new KeyValueMatchTarget(proc.Path, new Dictionary<string, string>(StringComparer.OrdinalIgnoreCase)
                {
                    ["fileName"] = exeName,
                    ["path"] = proc.Path ?? "",
                    ["processName"] = proc.Name
                });
                var match = context.Engine.Evaluate(rule, target);
                if (match == null) continue;
                firstMatch ??= match;
                record.Running = true;
                firstPath ??= proc.Path;
                record.Evidence.Add(new Evidence
                {
                    Id = Guid.NewGuid(),
                    Kind = EvidenceKind.ProcessEntry,
                    Value = $"Running process: {proc.Name} (PID {proc.Pid})",
                    Source = "Process list",
                    CollectedUtc = context.Clock.UtcNow
                });
            }

            // 4) Existence probes of well-known install directories (fileName conditions only).
            foreach (var probe in ProbeKnownLocations(rule, context))
            {
                if (ct.IsCancellationRequested) ct.ThrowIfCancellationRequested();
                record.Installed = true;
                firstPath ??= probe;
                var sig = _signatures.Verify(probe);
                record.SignatureStatus = sig.Status;
                record.Signer = sig.Subject;
                record.Evidence.Add(new Evidence
                {
                    Id = Guid.NewGuid(),
                    Kind = EvidenceKind.FilePath,
                    Value = probe,
                    Source = "Standard installation directory probe",
                    CollectedUtc = context.Clock.UtcNow,
                    Limitations = "Existence check only; the file was not executed."
                });
            }

            if (firstMatch == null && !record.Installed && !record.Running && record.ServiceName == null)
                continue;

            record.Installed |= record.Running || record.ServiceName != null;
            context.RemoteAccess.Add(record);

            // Emit a finding (deduplicated across modules).
            if (firstMatch != null)
            {
                var finding = context.Engine.CreateFinding(firstMatch, context.ScanId, Name, context.Clock.UtcNow);
                if (firstPath != null) finding.Path = firstPath;
                foreach (var ev in record.Evidence)
                {
                    finding.Evidence.Add(new Evidence
                    {
                        Id = Guid.NewGuid(),
                        FindingId = finding.Id,
                        Kind = ev.Kind,
                        Value = ev.Value,
                        Source = ev.Source,
                        CollectedUtc = ev.CollectedUtc,
                        Limitations = ev.Limitations
                    });
                }
                context.AddFinding(finding);
            }
        }

        context.Report("done", $"Remote-access tools detected: {context.RemoteAccess.Count}");
        return Task.CompletedTask;
    }

    private IEnumerable<string> ProbeKnownLocations(Rule rule, ScanContext context)
    {
        var fileNames = rule.Conditions
            .Where(c => c.Field.Equals("fileName", StringComparison.OrdinalIgnoreCase) &&
                        c.Operator.Equals("equals", StringComparison.OrdinalIgnoreCase) &&
                        !string.IsNullOrWhiteSpace(c.Value))
            .Select(c => c.Value.Trim())
            .Distinct(StringComparer.OrdinalIgnoreCase)
            .ToList();

        if (fileNames.Count == 0) yield break;

        var roots = new List<string>();
        try
        {
            roots.Add(Environment.GetFolderPath(Environment.SpecialFolder.ProgramFiles));
            roots.Add(Environment.GetFolderPath(Environment.SpecialFolder.ProgramFilesX86));
            roots.Add(Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "Programs"));
            roots.Add(Environment.GetFolderPath(Environment.SpecialFolder.ApplicationData));
            roots.Add(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData));
            roots.Add(Environment.GetFolderPath(Environment.SpecialFolder.System));
        }
        catch (Exception ex)
        {
            _logger.Debug(Name, $"Cannot build probe roots: {ex.Message}");
        }

        foreach (var root in roots.Where(r => !string.IsNullOrEmpty(r)))
        {
            foreach (var fileName in fileNames)
            {
                string nameOnly;
                try { nameOnly = Path.GetFileNameWithoutExtension(fileName); }
                catch { continue; }

                var candidates = new[]
                {
                    Path.Combine(root, fileName),
                    Path.Combine(root, nameOnly, fileName)
                };

                foreach (var candidate in candidates)
                {
                    if (!File.Exists(candidate)) continue;
                    yield return candidate;
                }
            }
        }
    }
}
