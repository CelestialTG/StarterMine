using System.Reflection;
using System.Runtime.InteropServices;
using YZI.Inspector.Core;
using YZI.Inspector.Data.Sqlite;
using YZI.Inspector.Domain;

namespace YZI.Inspector.Application.Services;

public sealed class DashboardData
{
    public string AppVersion { get; init; } = "";
    public string RuntimeDescription { get; init; } = "";
    public string SystemStatus { get; init; } = "";

    public string RulesetVersion { get; init; } = "";
    public int RulesTotal { get; init; }
    public int RulesRustCheat { get; init; }
    public string RulesetStatus { get; init; } = "";

    public ScanSummary? LastScan { get; init; }
    public IReadOnlyList<ScanSummary> RecentScans { get; init; } = Array.Empty<ScanSummary>();

    public int ReportsCount { get; init; }
    public DateTimeOffset? LastReportUtc { get; init; }
}

/// <summary>Assembles real dashboard data from history, rules and the file system.</summary>
public sealed class DashboardService
{
    private readonly IHistoryStore _history;
    private readonly RuleEngineHost _rules;
    private readonly IAppLogger _logger;

    public DashboardService(IHistoryStore history, RuleEngineHost rules, IAppLogger logger)
    {
        _history = history;
        _rules = rules;
        _logger = logger;
    }

    public async Task<DashboardData> LoadAsync(CancellationToken ct = default)
    {
        var scans = await _history.GetRecentScansAsync(10, ct);
        var db = _rules.Current.Database;

        var reportsCount = 0;
        DateTimeOffset? lastReport = null;
        try
        {
            if (Directory.Exists(AppPaths.ReportsDirectory))
            {
                var files = Directory.GetFiles(AppPaths.ReportsDirectory)
                    .Where(f => f.EndsWith(".json", StringComparison.OrdinalIgnoreCase) ||
                                f.EndsWith(".html", StringComparison.OrdinalIgnoreCase))
                    .ToList();
                reportsCount = files.Count;
                if (files.Count > 0)
                    lastReport = files.Max(File.GetLastWriteTimeUtc);
            }
        }
        catch (Exception ex)
        {
            _logger.Debug("Dashboard", $"Cannot enumerate reports: {ex.Message}");
        }

        var rustCheatRules = db.CountByCategory(RuleCategory.RustCheat);
        var rulesetStatus = db.Rules.Count == 0
            ? "No rule database loaded"
            : rustCheatRules == 0
                ? $"{db.Rules.Count} rules loaded · 0 cheat signatures (none shipped — honest default)"
                : $"{db.Rules.Count} rules loaded";

        return new DashboardData
        {
            AppVersion = AppInfo.VersionString,
            RuntimeDescription = $"{RuntimeInformation.OSDescription} · {RuntimeInformation.OSArchitecture} · .NET {Environment.Version}",
            SystemStatus = $"{Environment.OSVersion.VersionString} · {(OperatingSystem.IsWindows() ? "Windows APIs available" : "Windows-only checks will be skipped")}",
            RulesetVersion = db.DatabaseVersion,
            RulesTotal = db.Rules.Count,
            RulesRustCheat = rustCheatRules,
            RulesetStatus = rulesetStatus,
            LastScan = scans.FirstOrDefault(),
            RecentScans = scans,
            ReportsCount = reportsCount,
            LastReportUtc = lastReport
        };
    }
}
