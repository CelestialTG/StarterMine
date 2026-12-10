using YZI.Inspector.Application.Services;
using YZI.Inspector.Presentation.Helpers;

namespace YZI.Inspector.Presentation.ViewModels;

/// <summary>About page: identity, principles and explicit NOT IMPLEMENTED list.</summary>
public sealed class AboutViewModel : ViewModelBase
{
    public string Title => AppInfo.Name;
    public string Version => $"Version {AppInfo.VersionString}";
    public string Description => AppInfo.Description;

    public string Principles =>
        "• Read-only: the scanner never deletes, modifies, blocks or hides anything.\n" +
        "• Consent first: scanning starts only after explicit owner consent, recorded with the scan.\n" +
        "• Visible: progress, log and module states are always on screen; cancel is always available.\n" +
        "• Honest: unavailable data sources are shown as Unavailable — never as “clean”.\n" +
        "• No secrets: no passwords, tokens, cookies, keystrokes or Steam Guard data are ever read.\n" +
        "• No exfiltration: reports stay local; sending is a separate, explicit user action.\n" +
        "• No AV/anticheat bypass, no process injection, no hidden drivers, no UAC bypass.\n" +
        "• No automatic verdicts: findings are evidence for a human reviewer, never a ban decision.";

    public string NotImplemented =>
        "Explicitly NOT IMPLEMENTED in this build:\n" +
        "• Deep Amcache hive parsing (presence/timestamp metadata only).\n" +
        "• Decompression of MAM-compressed prefetch files.\n" +
        "• Remote rule updates without a configured HTTPS source and verification key.\n" +
        "• Rust cheat signature database (kept empty on purpose — no verified signatures are shipped).\n" +
        "• Any form of automatic enforcement, banning or reporting without the user.";

    public string Stack =>
        "C# · .NET 8 (LTS) · WPF · MVVM · constructor DI · SQLite (local history) · " +
        "JSON + HTML reports with SHA-256 integrity manifests · xUnit tests.";
}
