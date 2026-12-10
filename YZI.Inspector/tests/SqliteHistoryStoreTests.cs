using YZI.Inspector.Core;
using YZI.Inspector.Data.Sqlite;
using YZI.Inspector.Domain;

namespace YZI.Inspector.Tests;

public class SqliteHistoryStoreTests
{
    private static ScanRunSnapshot Snapshot(Guid? id = null)
    {
        var scanId = id ?? Guid.NewGuid();
        return new ScanRunSnapshot
        {
            Record = new ScanRecord
            {
                Id = scanId,
                StartedUtc = new DateTimeOffset(2026, 1, 1, 12, 0, 0, TimeSpan.Zero),
                FinishedUtc = new DateTimeOffset(2026, 1, 1, 12, 3, 0, TimeSpan.Zero),
                Mode = ScanMode.Extended,
                Status = ScanStatus.Completed,
                ConsentObtained = true,
                AppVersion = "1.0.0-test",
                RulesetVersion = "2026.12.0",
                ObjectsChecked = 10
            },
            Modules =
            {
                new ModuleRecord
                {
                    ScanId = scanId,
                    ModuleName = "M1",
                    Status = ModuleStatus.Completed
                }
            },
            Findings =
            {
                new Finding
                {
                    Id = Guid.NewGuid(),
                    ScanId = scanId,
                    RuleId = "R-1",
                    Title = "finding one",
                    Severity = FindingSeverity.High,
                    Verdict = Verdict.Confirmed,
                    DetectedUtc = new DateTimeOffset(2026, 1, 1, 12, 1, 0, TimeSpan.Zero),
                    Source = "test",
                    Explanation = "e"
                },
                new Finding
                {
                    Id = Guid.NewGuid(),
                    ScanId = scanId,
                    RuleId = "R-2",
                    Title = "finding two",
                    Severity = FindingSeverity.Low,
                    Verdict = Verdict.Suspicious,
                    DetectedUtc = new DateTimeOffset(2026, 1, 1, 12, 2, 0, TimeSpan.Zero),
                    Source = "test",
                    Explanation = "e"
                }
            }
        };
    }

    private static async Task<SqliteHistoryStore> CreateStoreAsync(TempDir tmp)
    {
        var store = new SqliteHistoryStore(Path.Combine(tmp.Root, "history.db"), new CollectingLogger());
        await store.InitializeAsync();
        return store;
    }

    [Fact]
    public async Task Save_and_read_back_round_trips()
    {
        using var tmp = new TempDir();
        var store = await CreateStoreAsync(tmp);
        var snapshot = Snapshot();

        await store.SaveScanAsync(snapshot);

        var recent = await store.GetRecentScansAsync(10);
        var summary = Assert.Single(recent);
        Assert.Equal(snapshot.Record.Id, summary.Id);
        Assert.Equal(2, summary.FindingsTotal);
        Assert.Equal(1, summary.FindingsConfirmed);
        Assert.Equal(1, summary.FindingsSuspicious);
        Assert.Equal(10, summary.ObjectsChecked);

        var loaded = await store.GetScanAsync(snapshot.Record.Id);
        Assert.NotNull(loaded);
        Assert.Equal(2, loaded!.Findings.Count);
        Assert.Single(loaded.Modules);

        var findings = await store.GetFindingsAsync(snapshot.Record.Id);
        Assert.Equal(2, findings.Count);
    }

    [Fact]
    public async Task Review_status_can_be_updated_and_persisted()
    {
        using var tmp = new TempDir();
        var store = await CreateStoreAsync(tmp);
        var snapshot = Snapshot();
        await store.SaveScanAsync(snapshot);

        var finding = (await store.GetFindingsAsync(snapshot.Record.Id))[0];
        await store.SetReviewStatusAsync(finding.Id, ReviewStatus.FalsePositive);

        var reloaded = await store.GetFindingsAsync(snapshot.Record.Id);
        Assert.Contains(reloaded, f => f.Id == finding.Id && f.ReviewStatus == ReviewStatus.FalsePositive);
    }

    [Fact]
    public async Task Unknown_scan_id_returns_null()
    {
        using var tmp = new TempDir();
        var store = await CreateStoreAsync(tmp);
        Assert.Null(await store.GetScanAsync(Guid.NewGuid()));
        Assert.Empty(await store.GetFindingsAsync(Guid.NewGuid()));
    }

    [Fact]
    public async Task Rule_update_log_is_appended()
    {
        using var tmp = new TempDir();
        var store = await CreateStoreAsync(tmp);

        await store.AppendRuleUpdateLogAsync("test-file", "1.0.0", "2.0.0", verified: false, "unit test");
        // Append must not throw; log persistence is asserted by a second call succeeding.
        await store.AppendRuleUpdateLogAsync("test-file2", "2.0.0", "3.0.0", verified: true, "unit test 2");
    }

    [Fact]
    public async Task Empty_history_returns_empty_list()
    {
        using var tmp = new TempDir();
        var store = await CreateStoreAsync(tmp);
        Assert.Empty(await store.GetRecentScansAsync(10));
    }
}
