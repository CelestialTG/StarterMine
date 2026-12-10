using System.Security.Cryptography;
using System.Text;
using YZI.Inspector.Core;
using YZI.Inspector.Domain;
using YZI.Inspector.Reporting.Writers;

namespace YZI.Inspector.Reporting;

public sealed record ReportPreview(
    ReportFormat Format,
    string FileName,
    long EstimatedBytes,
    ReportDocument.Summary Summary,
    IReadOnlyList<string> DataCategories,
    IReadOnlyList<string> Limitations);

/// <summary>
/// Builds reports, shows a preview of exactly what will be exported, writes
/// JSON/HTML files locally and produces a SHA-256 integrity manifest.
/// Sending a report is always a separate, explicit user action.
/// </summary>
public sealed class ReportService
{
    private readonly JsonReportWriter _json = new();
    private readonly HtmlReportWriter _html = new();
    private readonly IClock _clock;
    private readonly IAppLogger _logger;

    public ReportService(IClock clock, IAppLogger logger)
    {
        _clock = clock;
        _logger = logger;
    }

    public ReportDocument BuildDocument(
        ScanRunSnapshotLike scan,
        string appVersion,
        string rulesetVersion)
    {
        return new ReportDocument
        {
            AppVersion = appVersion,
            RulesetVersion = rulesetVersion,
            GeneratedUtc = _clock.UtcNow,
            Scan = scan.Record,
            Modules = scan.Modules,
            Findings = scan.Findings,
            Limitations = scan.Limitations.ToList()
        };
    }

    /// <summary>Exactly what will be exported — shown to the user before any file is written.</summary>
    public ReportPreview Preview(ReportDocument document, ReportFormat format)
    {
        var summary = document.BuildSummary();
        var categories = new List<string>
        {
            $"Scan metadata (id, mode, times, consent, versions)",
            $"Module outcomes ({document.Modules.Count})",
            $"Findings with evidence ({document.Findings.Count})",
            $"Limitations and errors ({document.Limitations.Count})"
        };

        var content = format == ReportFormat.Json ? _json.Write(document) : _html.Write(document);
        var fileName = $"yzii-report-{document.Scan.Id:N}-{_clock.UtcNow:yyyyMMdd-HHmmss}.{(format == ReportFormat.Json ? "json" : "html")}";

        return new ReportPreview(format, fileName, Encoding.UTF8.GetByteCount(content), summary, categories, document.Limitations);
    }

    /// <summary>Writes the report + integrity manifest to the local Reports directory.</summary>
    public async Task<string> ExportAsync(ReportDocument document, ReportFormat format, CancellationToken ct = default)
    {
        AppPaths.EnsureDirectories();
        var preview = Preview(document, format);
        var path = Path.Combine(AppPaths.ReportsDirectory, preview.FileName);

        var content = format == ReportFormat.Json ? _json.Write(document) : _html.Write(document);
        await File.WriteAllTextAsync(path, content, new UTF8Encoding(false), ct);

        var hash = Convert.ToHexString(SHA256.HashData(Encoding.UTF8.GetBytes(content))).ToLowerInvariant();
        var manifest = new ReportManifest
        {
            ReportFile = preview.FileName,
            Hash = hash,
            GeneratedUtc = _clock.UtcNow,
            AppVersion = document.AppVersion
        };

        var manifestPath = path + ".manifest.json";
        await File.WriteAllTextAsync(manifestPath,
            System.Text.Json.JsonSerializer.Serialize(manifest, new System.Text.Json.JsonSerializerOptions { WriteIndented = true }),
            new UTF8Encoding(false), ct);

        _logger.Info("ReportService", $"Exported {preview.FileName} ({preview.EstimatedBytes} bytes, manifest written)");
        return path;
    }

    /// <summary>
    /// Verifies a report against its manifest. Returns false when the file was
    /// modified after export, the manifest is missing, or it is corrupt.
    /// </summary>
    public static bool TryVerifyIntegrity(string reportPath, out string hash, out string message)
    {
        hash = "";
        try
        {
            var manifestPath = reportPath + ".manifest.json";
            if (!File.Exists(manifestPath))
            {
                message = "Integrity manifest not found — the report cannot be verified.";
                return false;
            }

            var manifest = System.Text.Json.JsonSerializer.Deserialize<ReportManifest>(File.ReadAllText(manifestPath));
            if (manifest == null || string.IsNullOrWhiteSpace(manifest.Hash))
            {
                message = "Integrity manifest is corrupt.";
                return false;
            }

            var bytes = File.ReadAllBytes(reportPath);
            hash = Convert.ToHexString(SHA256.HashData(bytes)).ToLowerInvariant();

            if (!string.Equals(hash, manifest.Hash, StringComparison.OrdinalIgnoreCase))
            {
                message = $"Hash mismatch: the report was modified after export (expected {manifest.Hash}, got {hash}).";
                return false;
            }

            message = "Report matches its integrity manifest. This detects post-export edits; it does not prove the scan itself was trustworthy.";
            return true;
        }
        catch (Exception ex)
        {
            message = $"Verification failed: {ex.Message}";
            return false;
        }
    }
}

/// <summary>Structural input for building a report (keeps Reporting free of Data dependencies).</summary>
public sealed class ScanRunSnapshotLike
{
    public required ScanRecord Record { get; init; }
    public List<ModuleRecord> Modules { get; init; } = new();
    public List<Finding> Findings { get; init; } = new();
    public List<string> Limitations { get; init; } = new();
}
