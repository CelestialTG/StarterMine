using System.Text;

namespace YZI.Inspector.Core.Text;

/// <summary>Node of a parsed KeyValues (VDF) document.</summary>
public sealed class VdfNode
{
    public string Name { get; set; } = "";
    public string? Value { get; set; }
    public List<VdfNode> Children { get; } = new();

    public VdfNode? Child(string name) =>
        Children.FirstOrDefault(c => c.Name.Equals(name, StringComparison.OrdinalIgnoreCase));

    public string? ChildValue(string name) => Child(name)?.Value;

    /// <summary>Child lookup that also accepts a trailing '"'-quoted value written as key only (platform format).</summary>
    public IEnumerable<VdfNode> ChildrenNamed(string name) =>
        Children.Where(c => c.Name.Equals(name, StringComparison.OrdinalIgnoreCase));
}

/// <summary>
/// Minimal parser for Valve KeyValues text format (plain and escaped quotes).
/// Tolerant: returns what it could parse, never throws on truncated input.
/// </summary>
public static class VdfParser
{
    public static VdfNode Parse(string text)
    {
        var root = new VdfNode { Name = "root" };
        var pos = 0;
        ParseBlock(text, ref pos, root, expectName: true);
        return root;
    }

    private static void ParseBlock(string s, ref int pos, VdfNode parent, bool expectName)
    {
        string? pendingName = null;
        while (pos < s.Length)
        {
            SkipWhitespaceAndComments(s, ref pos);
            if (pos >= s.Length) break;

            var c = s[pos];
            if (c == '}')
            {
                pos++;
                return;
            }

            if (c == '{')
            {
                pos++;
                var node = new VdfNode { Name = pendingName ?? "" };
                parent.Children.Add(node);
                ParseBlock(s, ref pos, node, expectName: false);
                pendingName = null;
                continue;
            }

            if (c == '"')
            {
                var token = ReadQuoted(s, ref pos);
                SkipWhitespaceAndComments(s, ref pos);

                if (pos < s.Length && (s[pos] == '{'))
                {
                    pos++;
                    var node = new VdfNode { Name = token };
                    parent.Children.Add(node);
                    ParseBlock(s, ref pos, node, expectName: false);
                    pendingName = null;
                }
                else if (pos < s.Length && s[pos] == '"')
                {
                    var value = ReadQuoted(s, ref pos);
                    parent.Children.Add(new VdfNode { Name = token, Value = value });
                    pendingName = null;
                }
                else
                {
                    // Platform-style "value" without a key — attach to pending or as anonymous.
                    if (pendingName != null)
                    {
                        parent.Children.Add(new VdfNode { Name = pendingName, Value = token });
                        pendingName = null;
                    }
                    else
                    {
                        parent.Children.Add(new VdfNode { Name = token, Value = "" });
                    }
                }
                continue;
            }

            // Unquoted token
            var start = pos;
            while (pos < s.Length && !char.IsWhiteSpace(s[pos]) && s[pos] != '{' && s[pos] != '}' && s[pos] != '"') pos++;
            var word = s[start..pos];
            if (word.Length == 0) { pos++; continue; }
            if (expectName || pendingName == null) pendingName = word;
            else
            {
                parent.Children.Add(new VdfNode { Name = pendingName, Value = word });
                pendingName = null;
            }
        }
    }

    private static string ReadQuoted(string s, ref int pos)
    {
        pos++; // opening quote
        var sb = new StringBuilder();
        while (pos < s.Length)
        {
            var c = s[pos];
            if (c == '\\' && pos + 1 < s.Length)
            {
                var next = s[pos + 1];
                sb.Append(next switch
                {
                    'n' => '\n',
                    't' => '\t',
                    '"' => '"',
                    '\\' => '\\',
                    _ => next
                });
                pos += 2;
                continue;
            }
            if (c == '"') { pos++; break; }
            sb.Append(c);
            pos++;
        }
        return sb.ToString();
    }

    private static void SkipWhitespaceAndComments(string s, ref int pos)
    {
        while (pos < s.Length)
        {
            var c = s[pos];
            if (char.IsWhiteSpace(c)) { pos++; continue; }
            if (c == '/' && pos + 1 < s.Length && s[pos + 1] == '/')
            {
                while (pos < s.Length && s[pos] != '\n') pos++;
                continue;
            }
            break;
        }
    }
}
