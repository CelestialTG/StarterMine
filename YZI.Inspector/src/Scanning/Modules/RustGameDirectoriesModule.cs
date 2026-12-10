using YZI.Inspector.Core;
using YZI.Inspector.Domain;

namespace YZI.Inspector.Scanning.Modules;

/// <summary>
/// Locates the Rust installation through Steam libraries and scans its
/// executables and libraries: signature, PE metadata, file version and
/// SHA-256 for anything that matches a rule. Read-only.
/// </summary>
public sealed class RustGameDirectoriesModule : IScanModule
{
    private static readonly string[] Extensions = { ".exe", ".dll" };

    private readonly ISteamLocator _steam;
    private readonly ISignatureVerifier _signatures;
    private readonly IPeInspector _pe;
    private readonly IFileVersionReader _fileVersions;

    public RustGameDirectoriesModule(
        ISteamLocator steam,
        ISignatureVerifier signatures,
        IPeInspector pe,
        IFileVersionReader fileVersions)
    {
        _steam = steam;
        _signatures = signatures;
        _pe = pe;
        _fileVersions = fileVersions;
    }

    public string Name => "Rust Game Directories";

    public IReadOnlyCollection<ScanMode> Modes { get; } =
        new[] { ScanMode.Extended, ScanMode.RustGameDirectories };

    public async Task RunAsync(ScanContext context, CancellationToken ct)
    {
        context.Report("locate", "Locating Rust installation via Steam libraries...");
        var libraries = await Task.Run(() => _steam.GetLibraryRoots(), ct);

        var rustDirs = libraries
            .Select(lib => Path.Combine(lib, "steamapps", "common", "Rust"))
            .Where(Directory.Exists)
            .ToList();

        if (rustDirs.Count == 0)
        {
            context.AddLimitation(
                "Rust game directory was not found in any Steam library — game-directory checks were NOT performed. " +
                "This is not evidence of cleanliness.");
            context.Report("done", "Rust installation not found");
            return;
        }

        long totalFiles = 0;
        long matched = 0;

        foreach (var rustDir in rustDirs)
        {
            context.Report("enumerate", $"Scanning {rustDir} ...");

            await foreach (var file in EnumerateAsync(rustDir, ct))
            {
                ct.ThrowIfCancellationRequested();
                await context.Control.WaitWhilePausedAsync(ct);

                context.CountChecked();
                totalFiles++;

                var obs = await BuildObservationAsync(file, ct);
                var before = context.Findings.Count;
                await context.EvaluateFileAsync(obs, Name, ct);
                if (context.Findings.Count > before) matched++;

                if (totalFiles % 25 == 0)
                    context.Report("scan", $"Scanned {totalFiles} files in Rust directories ({matched} matched rules)...");
            }
        }

        context.Report("done", $"Rust directories: {rustDirs.Count}, files scanned: {totalFiles}, rule matches: {matched}");
    }

    private async IAsyncEnumerable<string> EnumerateAsync(string root, [System.Runtime.CompilerServices.EnumeratorCancellation] CancellationToken ct)
    {
        // Uses the shared cancellation-aware scanner through a local BFS to keep
        // this module independent of infrastructure wiring.
        var pending = new Queue<string>();
        pending.Enqueue(root);
        while (pending.Count > 0)
        {
            ct.ThrowIfCancellationRequested();
            var dir = pending.Dequeue();

            string[] files;
            try { files = Directory.GetFiles(dir); }
            catch { files = Array.Empty<string>(); }

            foreach (var f in files)
            {
                if (!Extensions.Contains(Path.GetExtension(f), StringComparer.OrdinalIgnoreCase)) continue;
                yield return f;
            }

            string[] subDirs;
            try { subDirs = Directory.GetDirectories(dir); }
            catch { subDirs = Array.Empty<string>(); }

            foreach (var sub in subDirs)
            {
                try
                {
                    var attrs = File.GetAttributes(sub);
                    if ((attrs & FileAttributes.ReparsePoint) != 0) continue;
                }
                catch { continue; }
                pending.Enqueue(sub);
            }

            await Task.Yield();
        }
    }

    private async Task<FileObservation> BuildObservationAsync(string file, CancellationToken ct)
    {
        var info = new FileInfo(file);
        var obs = new FileObservation
        {
            Path = file,
            FileName = info.Name,
            Length = info.Length,
            LastWriteUtc = info.LastWriteTimeUtc
        };

        var sig = await Task.Run(() => _signatures.Verify(file), ct);
        obs.Signature = sig;

        var pe = await Task.Run(() => _pe.Read(file), ct);
        if (pe != null)
        {
            obs.IsDotNetAssembly = pe.IsDotNet;
            obs.Machine = pe.Machine;
        }

        var (fv, company) = await Task.Run(() => _fileVersions.Read(file), ct);
        obs.FileVersion = fv;
        obs.Company = company;

        return obs;
    }
}
