using Microsoft.Win32;
using YZI.Inspector.Core;
using YZI.Inspector.Domain;

namespace YZI.Inspector.Infrastructure.SystemInfo;

/// <summary>Reads installed applications from the standard uninstall registry keys.</summary>
public sealed class InstalledAppsEnumerator : IInstalledAppsEnumerator
{
    private static readonly (RegistryHive Hive, RegistryView View, string Path)[] Roots =
    {
        (RegistryHive.LocalMachine, RegistryView.Registry64, @"SOFTWARE\Microsoft\Windows\CurrentVersion\Uninstall"),
        (RegistryHive.LocalMachine, RegistryView.Registry32, @"SOFTWARE\Microsoft\Windows\CurrentVersion\Uninstall"),
        (RegistryHive.CurrentUser, RegistryView.Default, @"SOFTWARE\Microsoft\Windows\CurrentVersion\Uninstall"),
        (RegistryHive.CurrentUser, RegistryView.Default, @"SOFTWARE\WOW6432Node\Microsoft\Windows\CurrentVersion\Uninstall"),
    };

    private readonly IAppLogger? _logger;

    public InstalledAppsEnumerator(IAppLogger? logger = null) => _logger = logger;

    public IReadOnlyList<InstalledApp> GetInstalledApps()
    {
        var result = new List<InstalledApp>();
        if (!OperatingSystem.IsWindows()) return result;

        var seen = new HashSet<string>(StringComparer.OrdinalIgnoreCase);

        foreach (var (hive, view, path) in Roots)
        {
            try
            {
                using var baseKey = RegistryKey.OpenBaseKey(hive, view);
                using var root = baseKey.OpenSubKey(path);
                if (root == null) continue;

                foreach (var subName in root.GetSubKeyNames())
                {
                    try
                    {
                        using var sub = root.OpenSubKey(subName);
                        if (sub == null) continue;

                        var name = sub.GetValue("DisplayName") as string;
                        if (string.IsNullOrWhiteSpace(name)) continue;

                        var keyId = $"{hive}|{view}|{subName}";
                        if (!seen.Add(keyId)) continue;

                        result.Add(new InstalledApp
                        {
                            Name = name.Trim(),
                            Version = sub.GetValue("DisplayVersion") as string,
                            Publisher = sub.GetValue("Publisher") as string,
                            InstallLocation = sub.GetValue("InstallLocation") as string,
                            UninstallString = sub.GetValue("UninstallString") as string,
                            InstallDate = sub.GetValue("InstallDate") as string,
                            Hive = hive == RegistryHive.CurrentUser ? "HKCU" : "HKLM"
                        });
                    }
                    catch (Exception ex)
                    {
                        _logger?.Debug("InstalledApps", $"Skip key '{subName}': {ex.Message}");
                    }
                }
            }
            catch (Exception ex)
            {
                _logger?.Warn("InstalledApps", $"Cannot read {path} in {hive}", ex);
            }
        }

        return result
            .GroupBy(a => $"{a.Name}|{a.Version}", StringComparer.OrdinalIgnoreCase)
            .Select(g => g.First())
            .OrderBy(a => a.Name, StringComparer.OrdinalIgnoreCase)
            .ToList();
    }
}
