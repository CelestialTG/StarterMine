using System.Text;
using System.Xml.Linq;
using Microsoft.Win32;
using YZI.Inspector.Core;
using YZI.Inspector.Domain;

namespace YZI.Inspector.Infrastructure.SystemInfo;

/// <summary>
/// Enumerates autorun locations: Run/RunOnce registry keys (HKLM + HKCU, 32/64
/// views), per-user and common Startup folders, and readable Task Scheduler
/// task files. Strictly read-only.
/// </summary>
public sealed class StartupEnumerator : IStartupEnumerator
{
    private static readonly (RegistryHive Hive, RegistryView View, string Key)[] RunKeys =
    {
        (RegistryHive.LocalMachine, RegistryView.Registry64, @"SOFTWARE\Microsoft\Windows\CurrentVersion\Run"),
        (RegistryHive.LocalMachine, RegistryView.Registry64, @"SOFTWARE\Microsoft\Windows\CurrentVersion\RunOnce"),
        (RegistryHive.LocalMachine, RegistryView.Registry32, @"SOFTWARE\Microsoft\Windows\CurrentVersion\Run"),
        (RegistryHive.CurrentUser, RegistryView.Default, @"SOFTWARE\Microsoft\Windows\CurrentVersion\Run"),
        (RegistryHive.CurrentUser, RegistryView.Default, @"SOFTWARE\Microsoft\Windows\CurrentVersion\RunOnce"),
    };

    private readonly IAppLogger? _logger;

    public StartupEnumerator(IAppLogger? logger = null) => _logger = logger;

    public IReadOnlyList<StartupRecord> GetStartupEntries()
    {
        var result = new List<StartupRecord>();
        if (OperatingSystem.IsWindows())
        {
            CollectRunKeys(result);
            CollectStartupFolders(result);
            CollectScheduledTasks(result);
        }
        return result;
    }

    private void CollectRunKeys(List<StartupRecord> result)
    {
        foreach (var (hive, view, keyPath) in RunKeys)
        {
            try
            {
                using var baseKey = RegistryKey.OpenBaseKey(hive, view);
                using var key = baseKey.OpenSubKey(keyPath);
                if (key == null) continue;

                foreach (var valueName in key.GetValueNames())
                {
                    var value = key.GetValue(valueName) as string;
                    if (string.IsNullOrWhiteSpace(value)) continue;
                    result.Add(new StartupRecord
                    {
                        Name = valueName,
                        Location = $"{(hive == RegistryHive.CurrentUser ? "HKCU" : "HKLM")}\\{keyPath}",
                        Source = "Registry Run key",
                        Command = value
                    });
                }
            }
            catch (Exception ex)
            {
                _logger?.Debug("StartupEnumerator", $"Cannot read {keyPath}: {ex.Message}");
            }
        }
    }

    private void CollectStartupFolders(List<StartupRecord> result)
    {
        var folders = new List<string>();
        try
        {
            var userStartup = Environment.GetFolderPath(Environment.SpecialFolder.Startup);
            if (!string.IsNullOrEmpty(userStartup)) folders.Add(userStartup);
        }
        catch { /* ignore */ }

        try
        {
            var common = Environment.GetFolderPath(Environment.SpecialFolder.CommonStartup);
            if (!string.IsNullOrEmpty(common)) folders.Add(common);
        }
        catch { /* ignore */ }

        foreach (var folder in folders)
        {
            try
            {
                if (!Directory.Exists(folder)) continue;
                foreach (var file in Directory.GetFiles(folder))
                {
                    result.Add(new StartupRecord
                    {
                        Name = Path.GetFileName(file),
                        Location = folder,
                        Source = "Startup folder",
                        Command = file
                    });
                }
            }
            catch (Exception ex)
            {
                _logger?.Debug("StartupEnumerator", $"Cannot read startup folder {folder}: {ex.Message}");
            }
        }
    }

    private void CollectScheduledTasks(List<StartupRecord> result)
    {
        var tasksDir = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.Windows), "System32", "Tasks");
        if (!Directory.Exists(tasksDir)) return;

        foreach (var file in Directory.GetFiles(tasksDir))
        {
            try
            {
                var bytes = File.ReadAllBytes(file);
                if (bytes.Length == 0) continue;

                // XML task files start with '<'; binary task format is skipped honestly.
                if (bytes[0] != (byte)'<')
                {
                    result.Add(new StartupRecord
                    {
                        Name = file[(tasksDir.Length + 1)..],
                        Location = tasksDir,
                        Source = "Task Scheduler (binary format — content not parsed)",
                        Command = null
                    });
                    continue;
                }

                var doc = XDocument.Parse(Encoding.UTF8.GetString(bytes));
                XNamespace ns = "";
                var uri = doc.Root?.Element(ns + "RegistrationInfo")?.Element(ns + "URI")?.Value
                          ?? file[(tasksDir.Length + 1)..];
                var exec = doc.Root?.Element(ns + "Actions")?.Element(ns + "Exec");
                var command = exec?.Element(ns + "Command")?.Value;
                var args = exec?.Element(ns + "Arguments")?.Value;
                var description = doc.Root?.Element(ns + "RegistrationInfo")?.Element(ns + "Description")?.Value;

                result.Add(new StartupRecord
                {
                    Name = uri,
                    Location = file,
                    Source = "Task Scheduler",
                    Command = command == null
                        ? description
                        : (string.IsNullOrEmpty(args) ? command : $"{command} {args}")
                });
            }
            catch (Exception ex)
            {
                _logger?.Debug("StartupEnumerator", $"Cannot parse task {file}: {ex.Message}");
            }
        }
    }
}
