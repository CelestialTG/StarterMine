using Microsoft.Data.Sqlite;

namespace YZI.Inspector.Data.Sqlite;

/// <summary>Creates and upgrades the local history schema.</summary>
internal static class HistorySchema
{
    public const int SchemaVersion = 1;

    public static async Task EnsureCreatedAsync(SqliteConnection connection, CancellationToken ct = default)
    {
        await connection.OpenAsync(ct);
        await using var cmd = connection.CreateCommand();
        cmd.CommandText = @"
PRAGMA journal_mode=WAL;
PRAGMA foreign_keys=ON;

CREATE TABLE IF NOT EXISTS schema_info (
    key   TEXT PRIMARY KEY,
    value TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS scans (
    id               TEXT PRIMARY KEY,
    started_utc      TEXT NOT NULL,
    finished_utc     TEXT NULL,
    mode             INTEGER NOT NULL,
    status           INTEGER NOT NULL,
    consent_obtained  INTEGER NOT NULL,
    consent_utc      TEXT NULL,
    operator_note    TEXT NULL,
    app_version      TEXT NOT NULL,
    ruleset_version  TEXT NOT NULL,
    objects_checked  INTEGER NOT NULL DEFAULT 0,
    objects_skipped  INTEGER NOT NULL DEFAULT 0,
    errors           INTEGER NOT NULL DEFAULT 0,
    modules_json     TEXT NOT NULL DEFAULT '[]',
    limitations_json TEXT NOT NULL DEFAULT '[]'
);

CREATE TABLE IF NOT EXISTS findings (
    id             TEXT PRIMARY KEY,
    scan_id        TEXT NOT NULL REFERENCES scans(id) ON DELETE CASCADE,
    rule_id        TEXT NULL,
    title          TEXT NOT NULL,
    category       INTEGER NOT NULL,
    severity       INTEGER NOT NULL,
    confidence     INTEGER NOT NULL,
    verdict        INTEGER NOT NULL,
    path           TEXT NULL,
    sha256         TEXT NULL,
    signer         TEXT NULL,
    indicator      INTEGER NOT NULL,
    detected_utc   TEXT NOT NULL,
    source         TEXT NOT NULL,
    explanation    TEXT NOT NULL,
    fp_notes       TEXT NULL,
    recommendation TEXT NOT NULL,
    review_status  INTEGER NOT NULL DEFAULT 0,
    evidence_json  TEXT NOT NULL DEFAULT '[]'
);

CREATE TABLE IF NOT EXISTS rules_update_log (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    occurred_utc TEXT NOT NULL,
    version_from TEXT NULL,
    version_to   TEXT NULL,
    source       TEXT NOT NULL,
    verified     INTEGER NOT NULL,
    message      TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_findings_scan ON findings(scan_id);
CREATE INDEX IF NOT EXISTS idx_scans_started ON scans(started_utc DESC);
";
        await cmd.ExecuteNonQueryAsync(ct);

        await using var ver = connection.CreateCommand();
        ver.CommandText = "INSERT OR IGNORE INTO schema_info(key, value) VALUES('schema_version', $v);";
        ver.Parameters.AddWithValue("$v", SchemaVersion.ToString());
        await ver.ExecuteNonQueryAsync(ct);
    }
}
