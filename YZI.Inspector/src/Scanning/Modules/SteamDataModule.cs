using YZI.Inspector.Core;
using YZI.Inspector.Domain;
using YZI.Inspector.Core.Text;

namespace YZI.Inspector.Scanning.Modules;

/// <summary>
/// Reads local Steam data: installed libraries, login users (SteamID64 +
/// account names), installed Steam apps and Rust play evidence in userdata.
/// Never reads passwords, tokens, cookies or Steam Guard data.
/// </summary>
public sealed class SteamDataModule : IScanModule
{
    private readonly ISteamLocator _steam;

    public SteamDataModule(ISteamLocator steam) => _steam = steam;

    public string Name => "Steam Data";

    public IReadOnlyCollection<ScanMode> Modes { get; } =
        new[] { ScanMode.Quick, ScanMode.Extended, ScanMode.RustGameDirectories };

    public async Task RunAsync(ScanContext context, CancellationToken ct)
    {
        context.Report("locate", "Locating Steam installation...");
        var root = await Task.Run(() => _steam.FindSteamRoot(), ct);
        if (root == null)
        {
            context.AddLimitation("Steam: installation not found — Steam account analysis was not performed. This is not evidence of anything by itself.");
            context.Report("done", "Steam not found");
            return;
        }

        context.CountChecked();
        context.Report("loginusers", $"Steam root: {root}");

        // --- loginusers.vdf: accounts that logged into this machine ---------
        var loginUsers = Path.Combine(root, "config", "loginusers.vdf");
        if (File.Exists(loginUsers))
        {
            try
            {
                var text = await File.ReadAllTextAsync(loginUsers, ct);
                var doc = VdfParser.Parse(text);

                foreach (var node in AccountNodes(doc))
                {
                    ct.ThrowIfCancellationRequested();
                    context.CountChecked();

                    var steamId = node.Name.Length == 17 && node.Name.All(char.IsDigit)
                        ? node.Name
                        : node.ChildValue("SteamID") ?? node.ChildValue("SteamId") ?? "";

                    var accountName = node.ChildValue("AccountName") ?? node.ChildValue("PersonaName");

                    if (string.IsNullOrEmpty(steamId) && string.IsNullOrEmpty(accountName)) continue;

                    context.SteamAccounts.Add(new SteamAccountRecord
                    {
                        SteamId64 = steamId,
                        AccountName = accountName,
                        Source = "Steam config\\loginusers.vdf",
                        DetectedUtc = context.Clock.UtcNow,
                        Availability = Availability.Available,
                        LibraryPath = root
                    });
                }
            }
            catch (OperationCanceledException) { throw; }
            catch (Exception ex)
            {
                context.CountError();
                context.AddLimitation($"Steam: cannot read loginusers.vdf — {ex.Message}");
            }
        }
        else
        {
            context.AddLimitation("Steam: config\\loginusers.vdf not found (no local login history for this user).");
        }

        context.AddLimitation("Steam accounts listed here show which profiles logged into THIS machine. They do not prove simultaneous use, shared ownership or cheating.");

        // --- libraries, app manifests, Rust userdata ------------------------
        context.Report("libraries", "Reading Steam library folders...");
        var libraries = await Task.Run(() => _steam.GetLibraryRoots(), ct);

        foreach (var lib in libraries)
        {
            ct.ThrowIfCancellationRequested();

            var steamApps = Path.Combine(lib, "steamapps");
            if (!Directory.Exists(steamApps)) continue;

            // Installed Steam apps (appmanifest_*.acf)
            string[] manifests;
            try { manifests = Directory.GetFiles(steamApps, "appmanifest_*.acf"); }
            catch { manifests = Array.Empty<string>(); }

            foreach (var manifest in manifests)
            {
                ct.ThrowIfCancellationRequested();
                context.CountChecked();
                try
                {
                    var doc = VdfParser.Parse(await File.ReadAllTextAsync(manifest, ct));
                    var state = doc.Child("AppState");
                    var name = state?.ChildValue("name");
                    var appId = state?.ChildValue("appid");
                    var installDir = state?.ChildValue("installdir");
                    if (string.IsNullOrWhiteSpace(name)) continue;

                    context.InstalledApps.Add(new InstalledApp
                    {
                        Name = name!,
                        Version = state?.ChildValue("buildid"),
                        Publisher = "Steam",
                        InstallLocation = string.IsNullOrEmpty(installDir) ? null : Path.Combine(steamApps, "common", installDir!),
                        Hive = $"Steam (appid {appId})"
                    });
                }
                catch (Exception ex)
                {
                    context.CountError();
                    context.Logger.Debug(Name, $"Cannot parse {manifest}: {ex.Message}");
                }
            }

            // Rust play evidence: steamapps/../userdata/<accountId>/252490
            var userdata = Path.Combine(lib, "userdata");
            if (Directory.Exists(userdata))
            {
                string[] accounts;
                try { accounts = Directory.GetDirectories(userdata); }
                catch { accounts = Array.Empty<string>(); }

                foreach (var accountDir in accounts)
                {
                    ct.ThrowIfCancellationRequested();
                    var accountId = Path.GetFileName(accountDir);
                    if (!long.TryParse(accountId, out var accountIdNum)) continue;

                    var rustDir = Path.Combine(accountDir, "252490");
                    if (!Directory.Exists(rustDir)) continue;

                    context.CountChecked();
                    // SteamID64 = 76561197960265728 + account id (public Steam formula).
                    var steamId64 = (76561197960265728UL + (ulong)accountIdNum).ToString();

                    if (context.SteamAccounts.Any(a => a.SteamId64 == steamId64)) continue;

                    context.SteamAccounts.Add(new SteamAccountRecord
                    {
                        SteamId64 = steamId64,
                        AccountName = null,
                        Source = "Steam userdata — Rust (app 252490) local files present",
                        DetectedUtc = context.Clock.UtcNow,
                        Availability = Availability.Available,
                        LibraryPath = lib
                    });
                }
            }
        }

        context.Report("done", $"Steam libraries: {libraries.Count}, local accounts: {context.SteamAccounts.Count}");
    }

    private static IEnumerable<VdfNode> AccountNodes(VdfNode doc)
    {
        foreach (var child in doc.Children)
        {
            if (child.ChildValue("AccountName") != null || child.ChildValue("PersonaName") != null)
            {
                yield return child;
                continue;
            }
            foreach (var grand in child.Children)
            {
                if (grand.ChildValue("AccountName") != null || grand.ChildValue("PersonaName") != null)
                    yield return grand;
            }
        }
    }
}
