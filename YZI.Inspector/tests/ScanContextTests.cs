using YZI.Inspector.Core;
using YZI.Inspector.Detection;
using YZI.Inspector.Domain;
using YZI.Inspector.Scanning;

namespace YZI.Inspector.Tests;

public class ScanContextTests
{
    private static ScanContext CreateContext()
    {
        var db = TestData.ShippedRules().GetAwaiter().GetResult();
        var engine = new DetectionEngine(db);
        return new ScanContext(
            Guid.NewGuid(), ScanMode.Quick, engine, new FakeClock(),
            new CollectingLogger(), new Hashing.NoopHasher(), new ScanControl());
    }

    private static Finding NewFinding(Guid scanId, string ruleId, string path) => new()
    {
        Id = Guid.NewGuid(),
        ScanId = scanId,
        RuleId = ruleId,
        Title = "t " + ruleId,
        Path = path,
        Severity = FindingSeverity.Medium,
        Verdict = Verdict.Suspicious
    };

    [Fact]
    public void Duplicate_findings_are_deduplicated_by_rule_and_path()
    {
        var ctx = CreateContext();
        var f = NewFinding(ctx.ScanId, "R-1", @"C:\x\y.exe");

        Assert.True(ctx.AddFinding(f));
        Assert.False(ctx.AddFinding(NewFinding(Guid.NewGuid(), "R-1", @"C:\x\y.exe")));
        Assert.Single(ctx.Findings);
    }

    [Fact]
    public void Different_rule_or_path_is_a_separate_finding()
    {
        var ctx = CreateContext();
        Assert.True(ctx.AddFinding(NewFinding(ctx.ScanId, "R-1", @"C:\x\y.exe")));
        Assert.True(ctx.AddFinding(NewFinding(ctx.ScanId, "R-2", @"C:\x\y.exe")));
        Assert.True(ctx.AddFinding(NewFinding(ctx.ScanId, "R-1", @"C:\x\z.exe")));
        Assert.Equal(3, ctx.Findings.Count);
    }

    [Fact]
    public void Counters_accumulate_and_limitations_are_recorded()
    {
        var ctx = CreateContext();
        ctx.CountChecked(5);
        ctx.CountChecked(2);
        ctx.CountSkipped();
        ctx.CountError();
        ctx.AddLimitation("source unavailable");

        Assert.Equal(7, ctx.ObjectsChecked);
        Assert.Equal(1, ctx.ObjectsSkipped);
        Assert.Equal(1, ctx.Errors);
        Assert.Contains("source unavailable", ctx.Limitations);
    }
}
