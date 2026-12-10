using Microsoft.Win32;
using YZI.Inspector.Core;
using YZI.Inspector.Core.Text;
using YZI.Inspector.Domain;

namespace YZI.Inspector.Infrastructure.Steam;

/// <summary>
/// Finds the Steam installation from the standard registry value and default
/// locations, then resolves library folders from libraryfolders.vdf.
/// Read-only; never modifies Steam data.
/// </summary>
public sealed class SteamLocator : ISteamLocator
{
    private readonly IAppLogger? _logger;

    public SteamLocator(IAppLogger? logger = null) => _logger = logger;

    public string? FindSteamRoot()
    {
        if (OperatingSystem.IsWindows())
        {
            try
            {
                using var key = Registry.CurrentUser.OpenSubKey(@"Software\Valve\Steam");
                var steamPath = key?.GetValue("SteamPath") as string;
                if (!string.IsNullOrWhiteSpace(steamPath))
                {
                    var normalized = steamPath.Replace('/', Path.DirectorySeparatorChar);
                    if (Directory.Exists(normalized)) return normalized;
                }
            }
            catch (Exception ex)
            {
                _logger?.Debug("SteamLocator", $"Registry read failed: {ex.Message}");
            }
        }

        foreach (var candidate in DefaultSteamRoots())
        {
            if (Directory.Exists(candidate)) return candidate;
        }

        return null;
    }

    private static IEnumerable<string> DefaultSteamRoots()
    {
        if (OperatingSystem.IsWindows())
        {
            yield return @"C:\Program Files (x86)\Steam";
            yield return @"C:\Program Files\Steam";
            yield return Path.Combine(
                Environment.GetFolderPath(Environment.SpecialFolder.ProgramFilesX86), "Steam");
        }
        else
        {
            yield return Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.UserProfile), ".steam", "steam");
        }
    }

    public IReadOnlyList<string> GetLibraryRoots()
    {
        var roots = new List<string>();
        var steamRoot = FindSteamRoot();
        if (steamRoot == null) return roots;

        roots.Add(steamRoot);

        var vdfPath = Path.Combine(steamRoot, "steamapps", "libraryfolders.vdf");
        if (!File.Exists(vdfPath))
        {
            // Older Steam versions used "config/libraryfolders.vdf".
            var legacy = Path.Combine(steamRoot, "config", "libraryfolders.vdf");
            if (File.Exists(legacy)) vdfPath = legacy;
            else return roots;
        }

        try
        {
            var text = File.ReadAllText(vdfPath);
            var doc = VdfParser.Parse(text);
            var libraryFolders = doc.Child("libraryfolders") ?? doc.Child("LibraryFolders");
            if (libraryFolders == null) return roots;

            foreach (var child in libraryFolders.Children)
            {
                // New format: "0" { "path" "D:\\SteamLibrary" ... }
                var path = child.ChildValue("path");
                if (string.IsNullOrWhiteSpace(path)) path = child.Value; // old format: "1" "D:\\SteamLibrary"

                if (string.IsNullOrWhiteSpace(path)) continue;
                path = path.Replace("\\\\", "\\").Replace('/', Path.DirectorySeparatorChar);
                if (Directory.Exists(path) && !roots.Contains(path, StringComparer.OrdinalIgnoreCase))
                    roots.Add(path);
            }
        }
        catch (Exception ex)
        {
            _logger?.Warn("SteamLocator", $"Cannot parse libraryfolders.vdf: {ex.Message}");
        }

        return roots;
    }
}
