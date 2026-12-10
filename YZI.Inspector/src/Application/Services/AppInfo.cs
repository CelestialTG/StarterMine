using System.Reflection;

namespace YZI.Inspector.Application.Services;

/// <summary>Application identity used by every layer (no reflection at call sites).</summary>
public static class AppInfo
{
    public static string Name => "YZI Inspector";

    public static string VersionString
    {
        get
        {
            var v = Assembly.GetEntryAssembly()?.GetName().Version
                    ?? Assembly.GetExecutingAssembly().GetName().Version;
            return v == null ? "0.0.0" : $"{v.Major}.{v.Minor}.{v.Build}";
        }
    }

    public static string Description =>
        "Voluntary, read-only inspection of a Windows gaming PC for known indicators " +
        "of cheats, remote-access software and suspicious tools — with evidence, not guesses.";
}
