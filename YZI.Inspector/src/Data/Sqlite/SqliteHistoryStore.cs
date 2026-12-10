using System.Text.Json;
using Microsoft.Data.Sqlite;
using YZI.Inspector.Core;
using YZI.Inspector.Domain;

namespace YZI.Inspector.Data.Sqlite;

/// <summary>Interface for the local scan history store.</summary>
public interface IHistoryStore
{
    Task InitializeAsync(CancellationToken ct = default);
    Task SaveScanAsync(ScanRunSnapshot snapshot, CancellationToken ct = default);
    Task<IReadOnlyList<ScanSummary>> GetRecentScansAsync(int limit, CancellationToken ct = default);
    Task<ScanRunSnapshot?> GetScanAsync(Guid scanId, CancellationToken ct = default);
    Task<IReadOnlyList<Finding>> GetFindingsAsync(Guid scanId, CancellationToken ct = default);
    Task SetReviewStatusAsync(Guid findingId, ReviewStatus status, CancellationToken ct = default);
    Task AppendRuleUpdateLogAsync(string source, string? from, string to, bool verified, string message, CancellationToken ct = default);
}

/// <summary>Persisted shape of a finished scan (owned by the Application layer).</summary>
public sealed class ScanRunSnapshot
{
    public required ScanRecord Record { get; init; }
    public List<ModuleRecord> Modules { get; init; } = new();
    public List<Finding> Findings { get; init; } = new();
}

public sealed class ScanSummary
{
    public Guid Id { get; init; }
    public DateTimeOffset StartedUtc { get; init; }
    public DateTimeOffset? FinishedUtc { get; init; }
    public ScanMode Mode { get; init; }
    public ScanStatus Status { get; init; }
    public int FindingsTotal { get; init; }
    public int FindingsConfirmed { get; init; }
    public int FindingsSuspicious { get; init; }
    public int FindingsInformational { get; init; }
    public long ObjectsChecked { get; init; }
    public string AppVersion { get; init; } = "";
    public string RulesetVersion { get; init; } = "";
}

/// <summary>
/// SQLite-backed local history. All data stays on this machine; nothing is
/// ever uploaded. Uses Microsoft.Data.Sqlite (WAL mode).
/// </summary>
public sealed class SqliteHistoryStore : IHistoryStore
{
    private static readonly JsonSerializerOptions JsonOptions = new(JsonSerializerDefaults.Web);

    private readonly string _connectionString;
    private readonly IAppLogger? _logger;
    private readonly SemaphoreSlim _initLock = new(1, 1);
    private bool _initialized;

    public SqliteHistoryStore(string? databasePath = null, IAppLogger? logger = null)
    {
        var path = databasePath ?? AppPaths.HistoryDbPath;
        var dir = Path.GetDirectoryName(path);
        if (!string.IsNullOrEmpty(dir)) Directory.CreateDirectory(dir);
        _connectionString = new SqliteConnectionStringBuilder
        {
            DataSource = path,
            Mode = SqliteOpenMode.ReadWriteCreate,
            Cache = SqliteCacheMode.Shared
        }.ToString();
        _logger = logger;
    }

    private async Task<SqliteConnection> OpenAsync(CancellationToken ct)
    {
        var connection = new SqliteConnection(_connectionString);
        if (!_initialized)
        {
            await _initLock.WaitAsync(ct);
            try
            {
                if (!_initialized)
                {
                    await HistorySchema.EnsureCreatedAsync(connection, ct);
                    _initialized = true;
                }
            }
            finally
            {
                _initLock.Release();
            }
        }
        else
        {
            await connection.OpenAsync(ct);
        }
        return connection;
    }

    public async Task InitializeAsync(CancellationToken ct = default)
    {
        await using var conn = await OpenAsync(ct);
        _ = conn;
    }

    public async Task SaveScanAsync(ScanRunSnapshot snapshot, CancellationToken ct = default)
    {
        await using var conn = await OpenAsync(ct);
        await using var tx = (SqliteTransaction)await conn.BeginTransactionAsync(ct);

        var r = snapshot.Record;

        await using (var cmd = conn.CreateCommand())
        {
            cmd.Transaction = tx;
            cmd.CommandText = @"
INSERT OR REPLACE INTO scans
(id, started_utc, finished_utc, mode, status, consent_obtained, consent_utc, operator_note,
 app_version, ruleset_version, objects_checked, objects_skipped, errors, modules_json, limitations_json)
VALUES
($id, $started, $finished, $mode, $status, $consent, $consentUtc, $note,
 $app, $rules, $checked, $skipped, $errors, $modules, $limitations);";
            cmd.Parameters.AddWithValue("$id", r.Id.ToString());
            cmd.Parameters.AddWithValue("$started", r.StartedUtc.ToString("O"));
            cmd.Parameters.AddWithValue("$finished", (object?)r.FinishedUtc?.ToString("O") ?? DBNull.Value);
            cmd.Parameters.AddWithValue("$mode", (int)r.Mode);
            cmd.Parameters.AddWithValue("$status", (int)r.Status);
            cmd.Parameters.AddWithValue("$consent", r.ConsentObtained ? 1 : 0);
            cmd.Parameters.AddWithValue("$consentUtc", (object?)r.ConsentUtc?.ToString("O") ?? DBNull.Value);
            cmd.Parameters.AddWithValue("$note", (object?)r.OperatorNote ?? DBNull.Value);
            cmd.Parameters.AddWithValue("$app", r.AppVersion);
            cmd.Parameters.AddWithValue("$rules", r.RulesetVersion);
            cmd.Parameters.AddWithValue("$checked", r.ObjectsChecked);
            cmd.Parameters.AddWithValue("$skipped", r.ObjectsSkipped);
            cmd.Parameters.AddWithValue("$errors", r.Errors);
            cmd.Parameters.AddWithValue("$modules", JsonSerializer.Serialize(snapshot.Modules, JsonOptions));
            cmd.Parameters.AddWithValue("$limitations", JsonSerializer.Serialize(r.Limitations, JsonOptions));
            await cmd.ExecuteNonQueryAsync(ct);
        }

        foreach (var finding in snapshot.Findings)
        {
            await using var cmd = conn.CreateCommand();
            cmd.Transaction = tx;
            cmd.CommandText = @"
INSERT OR REPLACE INTO findings
(id, scan_id, rule_id, title, category, severity, confidence, verdict, path, sha256, signer,
 indicator, detected_utc, source, explanation, fp_notes, recommendation, review_status, evidence_json)
VALUES
($id, $scan, $rule, $title, $cat, $sev, $conf, $verdict, $path, $hash, $signer,
 $indicator, $detected, $source, $explanation, $fp, $rec, $review, $evidence);";
            cmd.Parameters.AddWithValue("$id", finding.Id.ToString());
            cmd.Parameters.AddWithValue("$scan", finding.ScanId.ToString());
            cmd.Parameters.AddWithValue("$rule", (object?)finding.RuleId ?? DBNull.Value);
            cmd.Parameters.AddWithValue("$title", finding.Title);
            cmd.Parameters.AddWithValue("$cat", (int)finding.Category);
            cmd.Parameters.AddWithValue("$sev", (int)finding.Severity);
            cmd.Parameters.AddWithValue("$conf", (int)finding.Confidence);
            cmd.Parameters.AddWithValue("$verdict", (int)finding.Verdict);
            cmd.Parameters.AddWithValue("$path", (object?)finding.Path ?? DBNull.Value);
            cmd.Parameters.AddWithValue("$hash", (object?)finding.Sha256 ?? DBNull.Value);
            cmd.Parameters.AddWithValue("$signer", (object?)finding.Signer ?? DBNull.Value);
            cmd.Parameters.AddWithValue("$indicator", (int)finding.Indicator);
            cmd.Parameters.AddWithValue("$detected", finding.DetectedUtc.ToString("O"));
            cmd.Parameters.AddWithValue("$source", finding.Source);
            cmd.Parameters.AddWithValue("$explanation", finding.Explanation);
            cmd.Parameters.AddWithValue("$fp", (object?)finding.FalsePositiveNotes ?? DBNull.Value);
            cmd.Parameters.AddWithValue("$rec", finding.Recommendation);
            cmd.Parameters.AddWithValue("$review", (int)finding.ReviewStatus);
            cmd.Parameters.AddWithValue("$evidence", JsonSerializer.Serialize(finding.Evidence, JsonOptions));
            await cmd.ExecuteNonQueryAsync(ct);
        }

        await tx.CommitAsync(ct);
        _logger?.Info("HistoryStore", $"Saved scan {r.Id} with {snapshot.Findings.Count} findings");
    }

    public async Task<IReadOnlyList<ScanSummary>> GetRecentScansAsync(int limit, CancellationToken ct = default)
    {
        await using var conn = await OpenAsync(ct);
        await using var cmd = conn.CreateCommand();
        cmd.CommandText = @"
SELECT s.id, s.started_utc, s.finished_utc, s.mode, s.status, s.objects_checked,
       s.app_version, s.ruleset_version,
       COALESCE(f.total,0), COALESCE(f.confirmed,0), COALESCE(f.suspicious,0), COALESCE(f.informational,0)
FROM scans s
LEFT JOIN (
    SELECT scan_id,
           COUNT(*) total,
           SUM(CASE WHEN verdict=0 THEN 1 ELSE 0 END) confirmed,
           SUM(CASE WHEN verdict=1 THEN 1 ELSE 0 END) suspicious,
           SUM(CASE WHEN verdict=2 THEN 1 ELSE 0 END) informational
    FROM findings GROUP BY scan_id
) f ON f.scan_id = s.id
ORDER BY s.started_utc DESC
LIMIT $limit;";
        cmd.Parameters.AddWithValue("$limit", limit);

        var list = new List<ScanSummary>();
        await using var reader = await cmd.ExecuteReaderAsync(ct);
        while (await reader.ReadAsync(ct))
        {
            list.Add(new ScanSummary
            {
                Id = Guid.Parse(reader.GetString(0)),
                StartedUtc = DateTimeOffset.Parse(reader.GetString(1)),
                FinishedUtc = reader.IsDBNull(2) ? null : DateTimeOffset.Parse(reader.GetString(2)),
                Mode = (ScanMode)reader.GetInt32(3),
                Status = (ScanStatus)reader.GetInt32(4),
                ObjectsChecked = reader.GetInt32(5),
                AppVersion = reader.GetString(6),
                RulesetVersion = reader.GetString(7),
                FindingsTotal = reader.GetInt32(8),
                FindingsConfirmed = reader.GetInt32(9),
                FindingsSuspicious = reader.GetInt32(10),
                FindingsInformational = reader.GetInt32(11)
            });
        }
        return list;
    }

    public async Task<ScanRunSnapshot?> GetScanAsync(Guid scanId, CancellationToken ct = default)
    {
        await using var conn = await OpenAsync(ct);
        await using var cmd = conn.CreateCommand();
        cmd.CommandText = "SELECT id, started_utc, finished_utc, mode, status, consent_obtained, consent_utc, operator_note, app_version, ruleset_version, objects_checked, objects_skipped, errors, modules_json, limitations_json FROM scans WHERE id=$id;";
        cmd.Parameters.AddWithValue("$id", scanId.ToString());

        await using var reader = await cmd.ExecuteReaderAsync(ct);
        if (!await reader.ReadAsync(ct)) return null;

        var record = new ScanRecord
        {
            Id = Guid.Parse(reader.GetString(0)),
            StartedUtc = DateTimeOffset.Parse(reader.GetString(1)),
            FinishedUtc = reader.IsDBNull(2) ? null : DateTimeOffset.Parse(reader.GetString(2)),
            Mode = (ScanMode)reader.GetInt32(3),
            Status = (ScanStatus)reader.GetInt32(4),
            ConsentObtained = reader.GetInt32(5) == 1,
            ConsentUtc = reader.IsDBNull(6) ? null : DateTimeOffset.Parse(reader.GetString(6)),
            OperatorNote = reader.IsDBNull(7) ? null : reader.GetString(7),
            AppVersion = reader.GetString(8),
            RulesetVersion = reader.GetString(9),
            ObjectsChecked = reader.GetInt64(10),
            ObjectsSkipped = reader.GetInt64(11),
            Errors = reader.GetInt64(12),
            ModulesRun = new List<string>(),
            Limitations = JsonSerializer.Deserialize<List<string>>(reader.GetString(14), JsonOptions) ?? new()
        };
        var modules = JsonSerializer.Deserialize<List<ModuleRecord>>(reader.GetString(13), JsonOptions) ?? new();
        record.ModulesRun = modules.Select(m => m.ModuleName).ToList();

        await reader.CloseAsync();

        var findings = await GetFindingsAsync(scanId, ct);
        return new ScanRunSnapshot { Record = record, Modules = modules, Findings = findings.ToList() };
    }

    public async Task<IReadOnlyList<Finding>> GetFindingsAsync(Guid scanId, CancellationToken ct = default)
    {
        await using var conn = await OpenAsync(ct);
        await using var cmd = conn.CreateCommand();
        cmd.CommandText = "SELECT id, scan_id, rule_id, title, category, severity, confidence, verdict, path, sha256, signer, indicator, detected_utc, source, explanation, fp_notes, recommendation, review_status, evidence_json FROM findings WHERE scan_id=$scan ORDER BY severity DESC, detected_utc DESC;";
        cmd.Parameters.AddWithValue("$scan", scanId.ToString());

        var list = new List<Finding>();
        await using var reader = await cmd.ExecuteReaderAsync(ct);
        while (await reader.ReadAsync(ct))
        {
            var finding = new Finding
            {
                Id = Guid.Parse(reader.GetString(0)),
                ScanId = Guid.Parse(reader.GetString(1)),
                RuleId = reader.IsDBNull(2) ? null : reader.GetString(2),
                Title = reader.GetString(3),
                Category = (RuleCategory)reader.GetInt32(4),
                Severity = (FindingSeverity)reader.GetInt32(5),
                Confidence = (ConfidenceLevel)reader.GetInt32(6),
                Verdict = (Verdict)reader.GetInt32(7),
                Path = reader.IsDBNull(8) ? null : reader.GetString(8),
                Sha256 = reader.IsDBNull(9) ? null : reader.GetString(9),
                Signer = reader.IsDBNull(10) ? null : reader.GetString(10),
                Indicator = (IndicatorType)reader.GetInt32(11),
                DetectedUtc = DateTimeOffset.Parse(reader.GetString(12)),
                Source = reader.GetString(13),
                Explanation = reader.GetString(14),
                FalsePositiveNotes = reader.IsDBNull(15) ? null : reader.GetString(15),
                Recommendation = reader.GetString(16),
                ReviewStatus = (ReviewStatus)reader.GetInt32(17),
                Evidence = JsonSerializer.Deserialize<List<Evidence>>(reader.GetString(18), JsonOptions) ?? new()
            };
            list.Add(finding);
        }
        return list;
    }

    public async Task SetReviewStatusAsync(Guid findingId, ReviewStatus status, CancellationToken ct = default)
    {
        await using var conn = await OpenAsync(ct);
        await using var cmd = conn.CreateCommand();
        cmd.CommandText = "UPDATE findings SET review_status=$status WHERE id=$id;";
        cmd.Parameters.AddWithValue("$status", (int)status);
        cmd.Parameters.AddWithValue("$id", findingId.ToString());
        await cmd.ExecuteNonQueryAsync(ct);
    }

    public async Task AppendRuleUpdateLogAsync(string source, string? from, string to, bool verified, string message, CancellationToken ct = default)
    {
        await using var conn = await OpenAsync(ct);
        await using var cmd = conn.CreateCommand();
        cmd.CommandText = "INSERT INTO rules_update_log(occurred_utc, version_from, version_to, source, verified, message) VALUES($t,$from,$to,$src,$ok,$msg);";
        cmd.Parameters.AddWithValue("$t", DateTimeOffset.UtcNow.ToString("O"));
        cmd.Parameters.AddWithValue("$from", (object?)from ?? DBNull.Value);
        cmd.Parameters.AddWithValue("$to", to);
        cmd.Parameters.AddWithValue("$src", source);
        cmd.Parameters.AddWithValue("$ok", verified ? 1 : 0);
        cmd.Parameters.AddWithValue("$msg", message);
        await cmd.ExecuteNonQueryAsync(ct);
    }
}
