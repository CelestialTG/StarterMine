using YZI.Inspector.Core;

namespace YZI.Inspector.Infrastructure.FileSystem;

/// <summary>
/// Breadth-first file enumeration that survives permission errors, skips
/// reparse points (junctions/symlinks) to avoid loops, honours cancellation and
/// periodically yields to the thread pool so callers never starve.
/// </summary>
public sealed class FileSystemScanner : IFileSystemScanner
{
    private readonly IAppLogger? _logger;

    public FileSystemScanner(IAppLogger? logger = null) => _logger = logger;

    public async IAsyncEnumerable<string> EnumerateFilesAsync(
        string root,
        bool recursive,
        IEnumerable<string>? extensionsFilter,
        [System.Runtime.CompilerServices.EnumeratorCancellation] CancellationToken ct)
    {
        HashSet<string>? extensions = null;
        if (extensionsFilter != null)
        {
            extensions = new HashSet<string>(extensionsFilter.Select(e => e.StartsWith('.') ? e.ToLowerInvariant() : "." + e.ToLowerInvariant()),
                StringComparer.OrdinalIgnoreCase);
        }

        var pending = new Queue<string>();
        pending.Enqueue(root);
        var yielded = 0;

        while (pending.Count > 0)
        {
            ct.ThrowIfCancellationRequested();
            var dir = pending.Dequeue();

            string[] files;
            try
            {
                files = Directory.GetFiles(dir);
            }
            catch (OperationCanceledException) { throw; }
            catch (Exception ex)
            {
                _logger?.Debug("FileSystemScanner", $"Cannot list files in {dir}: {ex.Message}");
                files = Array.Empty<string>();
            }

            foreach (var file in files)
            {
                ct.ThrowIfCancellationRequested();
                if (extensions != null && !extensions.Contains(Path.GetExtension(file))) continue;
                yield return file;
                if (++yielded % 512 == 0) await Task.Yield();
            }

            if (!recursive) continue;

            string[] subDirs;
            try
            {
                subDirs = Directory.GetDirectories(dir);
            }
            catch (OperationCanceledException) { throw; }
            catch (Exception ex)
            {
                _logger?.Debug("FileSystemScanner", $"Cannot list directories in {dir}: {ex.Message}");
                continue;
            }

            foreach (var sub in subDirs)
            {
                ct.ThrowIfCancellationRequested();
                try
                {
                    var attrs = File.GetAttributes(sub);
                    if ((attrs & FileAttributes.ReparsePoint) != 0) continue; // no junction/symlink loops
                    if ((attrs & FileAttributes.Directory) == 0) continue;
                }
                catch
                {
                    continue; // vanished or inaccessible — skip, do not fail the scan
                }
                pending.Enqueue(sub);
            }

            await Task.Yield();
        }
    }
}
