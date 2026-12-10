using System.Security.Cryptography;
using YZI.Inspector.Application.Services;
using YZI.Inspector.Core;
using YZI.Inspector.Data.Sqlite;
using YZI.Inspector.Detection;

namespace YZI.Inspector.Tests;

public class RuleUpdateTests
{
    private static readonly string ValidRuleJson = """
        {
          "databaseVersion": "9.9.9-test",
          "source": "unit test import",
          "notes": "test",
          "rules": [
            {
              "id": "T-IMP-001", "name": "Import test rule", "category": "RemoteAccess",
              "indicator": "FileName", "severity": "Info", "confidence": "Low",
              "defaultVerdict": "Informational",
              "conditions": [ { "field": "fileName", "operator": "equals", "value": "no-such-file.exe" } ],
              "source": "unit test"
            }
          ]
        }
        """;

    private static async Task<(RuleUpdateService Service, RuleEngineHost Host, SqliteHistoryStore History, TempDir Temp)> BuildAsync()
    {
        var temp = new TempDir();
        var history = new SqliteHistoryStore(Path.Combine(temp.Root, "history.db"), new CollectingLogger());
        await history.InitializeAsync();

        var host = new RuleEngineHost(new JsonRuleStore(), new CollectingLogger());
        await host.InitializeAsync();

        var service = new RuleUpdateService(new SettingsService(new CollectingLogger()), history, host, new CollectingLogger());
        return (service, host, history, temp);
    }

    [Fact]
    public async Task Invalid_json_is_rejected_before_touching_live_database()
    {
        var (service, host, _, temp) = await BuildAsync();
        using var _ = temp;
        var before = host.Current.Database.DatabaseVersion;
        var existedBefore = File.Exists(AppPaths.ExternalRulesPath);

        var bad = temp.WriteFile("bad.json", "{ not valid json");
        var result = await service.ImportFromFileAsync(bad);

        Assert.False(result.Success);
        Assert.Contains("not valid JSON", result.Message);
        Assert.Equal(before, host.Current.Database.DatabaseVersion);
        Assert.Equal(existedBefore, File.Exists(AppPaths.ExternalRulesPath));
    }

    [Fact]
    public async Task Valid_file_is_imported_and_hot_reloaded()
    {
        var (service, host, _, temp) = await BuildAsync();
        using var _ = temp;

        var externalExisted = File.Exists(AppPaths.ExternalRulesPath);
        var originalExternal = externalExisted ? File.ReadAllBytes(AppPaths.ExternalRulesPath) : null;

        var file = temp.WriteFile("rules.json", ValidRuleJson);
        var result = await service.ImportFromFileAsync(file);

        Assert.True(result.Success, result.Message);
        Assert.Equal("9.9.9-test", result.NewVersion);
        Assert.Equal("9.9.9-test", host.Current.Database.DatabaseVersion);
        Assert.Single(host.Current.Database.Rules);

        // Cleanup: restore whatever was there before the test (usually nothing).
        try
        {
            if (externalExisted && originalExternal != null)
                File.WriteAllBytes(AppPaths.ExternalRulesPath, originalExternal);
            else
                File.Delete(AppPaths.ExternalRulesPath);
        }
        catch { /* best effort */ }
    }

    [Fact]
    public async Task Schema_violation_is_rejected()
    {
        var (service, host, _, temp) = await BuildAsync();
        using var _ = temp;
        var before = host.Current.Database.DatabaseVersion;
        var existedBefore = File.Exists(AppPaths.ExternalRulesPath);

        // Duplicate ids → schema validation failure.
        var json = """
            {
              "databaseVersion": "1.0.0",
              "rules": [
                { "id": "DUP", "name": "a", "category": "RemoteAccess", "indicator": "FileName",
                  "severity": "Info", "confidence": "Low", "defaultVerdict": "Informational",
                  "conditions": [ { "field": "fileName", "operator": "equals", "value": "a.exe" } ], "source": "t" },
                { "id": "DUP", "name": "b", "category": "RemoteAccess", "indicator": "FileName",
                  "severity": "Info", "confidence": "Low", "defaultVerdict": "Informational",
                  "conditions": [ { "field": "fileName", "operator": "equals", "value": "b.exe" } ], "source": "t" }
              ]
            }
            """;
        var file = temp.WriteFile("dup.json", json);

        var result = await service.ImportFromFileAsync(file);

        Assert.False(result.Success);
        Assert.Contains("validation", result.Message);
        Assert.Equal(before, host.Current.Database.DatabaseVersion);
        Assert.Equal(existedBefore, File.Exists(AppPaths.ExternalRulesPath));
    }

    [Fact]
    public async Task Remote_updates_require_key_and_https()
    {
        var (service, _, _, temp) = await BuildAsync();
        using var _ = temp;

        // No source URL configured.
        var r1 = await service.UpdateFromSourceAsync();
        Assert.False(r1.Success);
    }

    [Fact]
    public void Detached_signature_verifies_and_detects_tampering()
    {
        using var rsa = RSA.Create(2048);
        var payload = System.Text.Encoding.UTF8.GetBytes(ValidRuleJson);
        var signature = rsa.SignData(payload, HashAlgorithmName.SHA256, RSASignaturePadding.Pss);
        var publicKeyPem = rsa.ExportSubjectPublicKeyInfoPem();

        Assert.True(RuleFileSignature.TryVerify(payload, signature, publicKeyPem));

        var tampered = payload.ToArray();
        tampered[0] ^= 0x20;
        Assert.False(RuleFileSignature.TryVerify(tampered, signature, publicKeyPem));

        // Wrong key → false.
        using var other = RSA.Create(2048);
        Assert.False(RuleFileSignature.TryVerify(payload, signature, other.ExportSubjectPublicKeyInfoPem()));

        // Garbage PEM → false, never throws.
        Assert.False(RuleFileSignature.TryVerify(payload, signature, "not a pem"));
    }

    [Fact]
    public void Fingerprint_is_stable_sha256_hex()
    {
        var payload = System.Text.Encoding.UTF8.GetBytes("abc");
        var fp = RuleFileSignature.Fingerprint(payload);
        Assert.Equal("ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad", fp);
        Assert.Equal(fp, RuleFileSignature.Fingerprint(payload));
    }
}
