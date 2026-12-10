namespace YZI.Inspector.Core;

/// <summary>Well-known application directories (all local, never remote).</summary>
public static class AppPaths
{
    /// <summary>%LocalAppData%\YZI Inspector</summary>
    public static string DataRoot
    {
        get
        {
            var root = Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData);
            if (string.IsNullOrWhiteSpace(root))
                root = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.UserProfile), ".local", "share");
            return Path.Combine(root, "YZI Inspector");
        }
    }

    public static string HistoryDbPath => Path.Combine(DataRoot, "history.db");
    public static string RulesDirectory => Path.Combine(DataRoot, "Rules");
    public static string ExternalRulesPath => Path.Combine(RulesDirectory, "detection-rules.json");
    public static string ReportsDirectory => Path.Combine(DataRoot, "Reports");
    public static string LogsDirectory => Path.Combine(DataRoot, "Logs");
    public static string SettingsPath => Path.Combine(DataRoot, "settings.json");
    public static string RulesUpdateLogPath => Path.Combine(RulesDirectory, "update-log.json");

    public static void EnsureDirectories()
    {
        Directory.CreateDirectory(DataRoot);
        Directory.CreateDirectory(RulesDirectory);
        Directory.CreateDirectory(ReportsDirectory);
        Directory.CreateDirectory(LogsDirectory);
    }
}
