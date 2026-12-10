using YZI.Inspector.Detection;
using YZI.Inspector.Domain;

namespace YZI.Inspector.Tests;

public class DetectionEngineTests
{
    [Fact]
    public async Task FileName_condition_matches_exactly()
    {
        var engine = new DetectionEngine(await TestData.ShippedRules());
        var rule = engine.Database.Rules.First(r => r.Id == "RA-ANYDESK-001");

        var hit = new FileMatchTarget(TestData.File(@"C:\Program Files\AnyDesk\AnyDesk.exe"));
        var match = engine.Evaluate(rule, hit);

        Assert.NotNull(match);
        Assert.True(match!.MatchedConditions.Count >= 1);
        Assert.True(match.MatchedGroups >= 1);
    }

    [Fact]
    public async Task Unrelated_file_does_not_trigger_specific_rule()
    {
        var engine = new DetectionEngine(await TestData.ShippedRules());
        var rule = engine.Database.Rules.First(r => r.Id == "RA-ANYDESK-001");

        var miss = new FileMatchTarget(TestData.File(@"C:\Windows\System32\notepad.exe"));
        Assert.Null(engine.Evaluate(rule, miss));
    }

    [Fact]
    public async Task Key_value_target_supports_service_name_conditions()
    {
        var engine = new DetectionEngine(await TestData.ShippedRules());
        var rule = engine.Database.Rules.First(r => r.Id == "RA-ANYDESK-001");

        var target = KeyValueMatchTarget.FromPairs(("serviceName", "AnyDesk"));
        Assert.NotNull(engine.Evaluate(rule, target));

        var clean = KeyValueMatchTarget.FromPairs(("serviceName", "Spooler"));
        Assert.Null(engine.Evaluate(rule, clean));
    }

    [Fact]
    public async Task CreateFinding_carries_verdict_evidence_and_honest_explanation()
    {
        var engine = new DetectionEngine(await TestData.ShippedRules());
        var rule = engine.Database.Rules.First(r => r.Id == "RA-ANYDESK-001");
        var match = engine.Evaluate(rule, new FileMatchTarget(TestData.File(@"C:\AnyDesk\AnyDesk.exe")));
        Assert.NotNull(match);

        var scanId = Guid.NewGuid();
        var finding = engine.CreateFinding(match!, scanId, "TestModule",
            new DateTimeOffset(2026, 1, 1, 0, 0, 0, TimeSpan.Zero));

        Assert.Equal(scanId, finding.ScanId);
        Assert.Equal("RA-ANYDESK-001", finding.RuleId);
        Assert.Equal(Verdict.Informational, finding.Verdict);
        Assert.False(string.IsNullOrWhiteSpace(finding.Explanation));
        Assert.False(string.IsNullOrWhiteSpace(finding.Source));
    }

    [Fact]
    public async Task EvaluateAll_returns_no_matches_for_clean_target()
    {
        var engine = new DetectionEngine(await TestData.ShippedRules());
        var clean = new FileMatchTarget(TestData.File(@"C:\Users\Public\Documents\holiday-photo.jpg"));
        var matches = engine.EvaluateAll(clean);
        Assert.Empty(matches);
    }
}
