using System.Security.Cryptography;
using System.Text.Json;
using YZI.Inspector.Core;
using YZI.Inspector.Data.Sqlite;
using YZI.Inspector.Detection;

namespace YZI.Inspector.Application.Services;

public sealed record RuleUpdateResult(bool Success, string Message, string? NewVersion);

/// <summary>
/// Imports rule databases from local files. When a trusted source URL and a
/// public key are configured, updates can also be downloaded and verified.
/// Corrupt or unverifiable data is rejected — never silently accepted.
/// </summary>
public sealed class RuleUpdateService
{
    private static readonly JsonSerializerOptions JsonOptions = new(JsonSerializerDefaults.Web)
    {
        // Rule files encode enums as strings (e.g. "RemoteAccess") — without
        // this converter every import would fail JSON parsing.
        Converters = { new System.Text.Json.Serialization.JsonStringEnumConverter(JsonNamingPolicy.CamelCase) }
    };

    private readonly SettingsService _settings;
    private readonly IHistoryStore _history;
    private readonly RuleEngineHost _host;
    private readonly IAppLogger _logger;

    public RuleUpdateService(SettingsService settings, IHistoryStore history, RuleEngineHost host, IAppLogger logger)
    {
        _settings = settings;
        _history = history;
        _host = host;
        _logger = logger;
    }

    /// <summary>Imports a local rule file. Optional detached signature: &lt;file&gt;.sig (RSA-PSS/SHA-256).</summary>
    public async Task<RuleUpdateResult> ImportFromFileAsync(string filePath, CancellationToken ct = default)
    {
        try
        {
            if (!File.Exists(filePath))
                return new RuleUpdateResult(false, "File not found.", null);

            var bytes = await File.ReadAllBytesAsync(filePath, ct);

            // Validate by deserializing + schema checks BEFORE touching the live database.
            RuleDatabase db;
            try
            {
                db = JsonSerializer.Deserialize<RuleDatabase>(bytes, JsonOptions)
                     ?? throw new RuleDatabaseException("Rule file deserialized to null.");
                JsonRuleStore.Validate(db, filePath);
            }
            catch (JsonException ex)
            {
                return new RuleUpdateResult(false, $"Rule file is not valid JSON: {ex.Message}", null);
            }
            catch (RuleDatabaseException ex)
            {
                return new RuleUpdateResult(false, $"Rule file failed validation: {ex.Message}", null);
            }

            var settings = _settings.Load();
            var verified = false;
            var sigPath = filePath + ".sig";
            if (!string.IsNullOrWhiteSpace(settings.RuleUpdatePublicKeyPem))
            {
                if (!File.Exists(sigPath))
                    return new RuleUpdateResult(false,
                        "A trusted public key is configured but the detached signature file (.sig) is missing. Update rejected.", null);

                var signature = await File.ReadAllBytesAsync(sigPath, ct);
                verified = RuleFileSignature.TryVerify(bytes, signature, settings.RuleUpdatePublicKeyPem);
                if (!verified)
                    return new RuleUpdateResult(false, "Signature verification FAILED — the update was rejected.", null);
            }
            else
            {
                _logger.Warn("RuleUpdate", "Imported a rule file without signature verification (no public key configured).");
            }

            AppPaths.EnsureDirectories();

            // Backup the current external database once.
            if (File.Exists(AppPaths.ExternalRulesPath) && !File.Exists(AppPaths.ExternalRulesPath + ".bak"))
                File.Copy(AppPaths.ExternalRulesPath, AppPaths.ExternalRulesPath + ".bak");

            await File.WriteAllBytesAsync(AppPaths.ExternalRulesPath, bytes, ct);
            await _history.AppendRuleUpdateLogAsync(
                source: filePath,
                from: _host.Current.Database.DatabaseVersion,
                to: db.DatabaseVersion,
                verified: verified,
                message: verified ? "Imported and signature verified." : "Imported without signature (no trusted key configured).",
                ct);

            await _host.ReloadAsync(ct);

            var msg = verified
                ? $"Rule database v{db.DatabaseVersion} imported and signature verified ({db.Rules.Count} rules)."
                : $"Rule database v{db.DatabaseVersion} imported WITHOUT signature verification ({db.Rules.Count} rules).";
            return new RuleUpdateResult(true, msg, db.DatabaseVersion);
        }
        catch (Exception ex)
        {
            _logger.Error("RuleUpdate", "Import failed", ex);
            return new RuleUpdateResult(false, $"Import failed: {ex.Message}", null);
        }
    }

    /// <summary>
    /// Downloads an update from the configured trusted source. Requires both a
    /// source URL and a public key — otherwise it refuses to run.
    /// </summary>
    public async Task<RuleUpdateResult> UpdateFromSourceAsync(CancellationToken ct = default)
    {
        var settings = _settings.Load();
        if (string.IsNullOrWhiteSpace(settings.RuleUpdateSourceUrl))
            return new RuleUpdateResult(false, "No trusted update source configured (Settings → Rule update source URL).", null);
        if (string.IsNullOrWhiteSpace(settings.RuleUpdatePublicKeyPem))
            return new RuleUpdateResult(false, "No verification public key configured — remote updates are disabled until a key is set.", null);
        if (!settings.RuleUpdateSourceUrl.StartsWith("https://", StringComparison.OrdinalIgnoreCase))
            return new RuleUpdateResult(false, "Update source must use HTTPS.", null);

        try
        {
            using var http = new HttpClient { Timeout = TimeSpan.FromSeconds(30) };
            var bytes = await http.GetByteArrayAsync(settings.RuleUpdateSourceUrl, ct);

            // The signature is expected at <url>.sig
            var sigBytes = await http.GetByteArrayAsync(settings.RuleUpdateSourceUrl + ".sig", ct);
            if (!RuleFileSignature.TryVerify(bytes, sigBytes, settings.RuleUpdatePublicKeyPem))
                return new RuleUpdateResult(false, "Downloaded update failed signature verification — rejected.", null);

            var temp = Path.Combine(Path.GetTempPath(), $"yzii-rules-{Guid.NewGuid():N}.json");
            await File.WriteAllBytesAsync(temp, bytes, ct);
            try
            {
                return await ImportFromFileAsync(temp, ct);
            }
            finally
            {
                try { File.Delete(temp); } catch { /* best effort */ }
            }
        }
        catch (Exception ex)
        {
            return new RuleUpdateResult(false, $"Update download failed: {ex.Message}", null);
        }
    }
}
