using YZI.Inspector.Core.Text;

namespace YZI.Inspector.Tests;

public class VdfParserTests
{
    [Fact]
    public void Parses_loginusers_style_document()
    {
        const string text = """
            "users"
            {
                "76561197960265728"
                {
                    "AccountName"       "player_one"
                    "PersonaName"       "Player One"
                    "RememberPassword"  "1"
                    "MostRecent"        "1"
                    "Timestamp"         "1700000000"
                }
            }
            """;

        var root = VdfParser.Parse(text);
        var users = root.Child("users");
        Assert.NotNull(users);
        var account = users!.ChildrenNamed("76561197960265728").FirstOrDefault();
        Assert.NotNull(account);
        Assert.Equal("player_one", account!.ChildValue("AccountName"));
        Assert.Equal("1", account.ChildValue("MostRecent"));
    }

    [Fact]
    public void Handles_escaped_quotes_and_truncated_input()
    {
        var root = VdfParser.Parse("\"key\" \"va\"lue with \\\"quotes\\\" { \"child\" \"x\"");
        Assert.Equal("root", root.Name);
        // Tolerant parse: never throws, returns whatever was readable.
        Assert.True(root.Children.Count > 0);
    }

    [Fact]
    public void Empty_input_returns_root_without_children()
    {
        var root = VdfParser.Parse("");
        Assert.Empty(root.Children);
    }
}
