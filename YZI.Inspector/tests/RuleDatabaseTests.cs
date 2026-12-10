using YZI.Inspector.Detection;
using YZI.Inspector.Domain;

namespace YZI.Inspector.Tests;

public class RuleDatabaseTests
{
    [Fact]
    public async Task Shipped_ruleset_is_valid_and_unique()
    {
        var db = await TestData.ShippedRules();

        Assert.False(string.IsNullOrWhiteSpace(db.DatabaseVersion));
        Assert.True(db.Rules.Count >= 10, $"expected a populated ruleset, got {db.Rules.Count}");

        var ids = db.Rules.Select(r => r.Id).ToList();
        Assert.Equal(ids.Count, ids.Distinct(StringComparer.OrdinalIgnoreCase).Count());

        foreach (var rule in db.Rules)
        {
            Assert.False(string.IsNullOrWhiteSpace(rule.Id));
            Assert.False(string.IsNullOrWhiteSpace(rule.Name));
            Assert.NotEmpty(rule.Conditions);
            Assert.False(string.IsNullOrWhiteSpace(rule.Source), $"rule {rule.Id} has no source");
        }

        // Honesty: no Rust cheat signatures ship with the app.
        Assert.Equal(0, db.CountByCategory(RuleCategory.RustCheat));
    }

    [Fact]
    public void Validate_rejects_duplicate_ids()
    {
        var db = new RuleDatabase
        {
            DatabaseVersion = "1.0.0",
            Rules =
            {
                NewRule("X-1"), NewRule("X-1")
            }
        };
        Assert.Throws<RuleDatabaseException>(() => JsonRuleStore.Validate(db, "test"));
    }

    [Fact]
    public void Validate_rejects_rule_without_conditions()
    {
        var rule = NewRule("X-2");
        rule.Conditions.Clear();
        var db = new RuleDatabase { DatabaseVersion = "1.0.0", Rules = { rule } };
        Assert.Throws<RuleDatabaseException>(() => JsonRuleStore.Validate(db, "test"));
    }

    [Fact]
    public async Task External_corrupt_file_is_rejected_without_silent_fallback()
    {
        using var tmp = new TempDir();
        var path = tmp.WriteFile("broken.json", "{ this is not json");

        var store = new JsonRuleStore(path);
        await Assert.ThrowsAsync<RuleDatabaseException>(() => store.LoadAsync());
    }

    [Fact]
    public async Task External_valid_file_is_loaded_instead_of_embedded()
    {
        using var tmp = new TempDir();
        var json = """
            {
              "databaseVersion": "9.9.9-test",
              "source": "unit test",
              "rules": [
                {
                  "id": "T-001", "name": "Test rule", "category": "RemoteAccess",
                  "indicator": "FileName", "severity": "Info", "confidence": "Low",
                  "defaultVerdict": "Informational",
                  "conditions": [ { "field": "fileName", "operator": "equals", "value": "x.exe" } ],
                  "source": "test"
                }
              ]
            }
            """;
        var path = tmp.WriteFile("rules.json", json);

        var db = await new JsonRuleStore(path).LoadAsync();
        Assert.Equal("9.9.9-test", db.DatabaseVersion);
        Assert.Single(db.Rules);
    }

    private static Rule NewRule(string id) => new()
    {
        Id = id,
        Name = "rule " + id,
        Conditions = { new RuleCondition { Field = "fileName", Operator = "equals", Value = "a.exe" } }
    };
}
