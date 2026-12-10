using System.Text.Json;
using YZI.Inspector.Core;

namespace YZI.Inspector.Application.Services;

/// <summary>User-visible settings, stored locally as JSON.</summary>
public sealed class AppSettings
{
    public int ScanHistoryRetentionDays { get; set; } = 90;
    public bool CollectEventLogs { get; set; } = true;
    public bool ConfirmBeforeExport { get; set; } = true;
    public int MaxHashFileSizeMb { get; set; } = 512;

    /// <summary>PEM public key used to verify imported rule databases (optional).</summary>
    public string RuleUpdatePublicKeyPem { get; set; } = "";

    /// <summary>Trusted HTTPS source for rule updates. Empty = no remote source configured.</summary>
    public string RuleUpdateSourceUrl { get; set; } = "";
}

public sealed class SettingsService
{
    private static readonly JsonSerializerOptions Options = new(JsonSerializerDefaults.Web) { WriteIndented = true };
    private readonly IAppLogger? _logger;
    private readonly object _gate = new();

    public SettingsService(IAppLogger? logger = null) => _logger = logger;

    public AppSettings Load()
    {
        lock (_gate)
        {
            try
            {
                if (File.Exists(AppPaths.SettingsPath))
                {
                    var settings = JsonSerializer.Deserialize<AppSettings>(File.ReadAllText(AppPaths.SettingsPath), Options);
                    if (settings != null) return settings;
                }
            }
            catch (Exception ex)
            {
                _logger?.Warn("Settings", $"Cannot load settings, using defaults: {ex.Message}");
            }
            return new AppSettings();
        }
    }

    public void Save(AppSettings settings)
    {
        lock (_gate)
        {
            try
            {
                AppPaths.EnsureDirectories();
                File.WriteAllText(AppPaths.SettingsPath, JsonSerializer.Serialize(settings, Options));
            }
            catch (Exception ex)
            {
                _logger?.Error("Settings", "Cannot save settings", ex);
                throw;
            }
        }
    }
}
