using System.Security.Cryptography;
using YZI.Inspector.Core;

namespace YZI.Inspector.Infrastructure.Hashing;

/// <summary>
/// Streaming SHA-256 with an in-process cache keyed by (path, size, mtime),
/// so unchanged files are never re-hashed during a session.
/// </summary>
public sealed class StreamingFileHasher : IFileHasher
{
    private readonly Dictionary<string, (long Length, long MtimeTicks, string Hash)> _cache = new(StringComparer.OrdinalIgnoreCase);
    private readonly object _gate = new();
    private readonly IAppLogger? _logger;

    public StreamingFileHasher(IAppLogger? logger = null) => _logger = logger;

    public async Task<string?> ComputeSha256Async(string path, CancellationToken ct)
    {
        try
        {
            var info = new FileInfo(path);
            if (!info.Exists) return null;

            lock (_gate)
            {
                if (_cache.TryGetValue(path, out var entry) &&
                    entry.Length == info.Length &&
                    entry.MtimeTicks == info.LastWriteTimeUtc.Ticks)
                {
                    return entry.Hash;
                }
            }

            await using var fs = new FileStream(path, FileMode.Open, FileAccess.Read, FileShare.Read,
                bufferSize: 64 * 1024, FileOptions.Asynchronous | FileOptions.SequentialScan);

            var hash = await SHA256.HashDataAsync(fs, ct);
            var hex = Convert.ToHexString(hash).ToLowerInvariant();

            lock (_gate)
            {
                // Keep the cache bounded (defensive cap for huge scans).
                if (_cache.Count > 20_000) _cache.Clear();
                _cache[path] = (info.Length, info.LastWriteTimeUtc.Ticks, hex);
            }

            return hex;
        }
        catch (OperationCanceledException)
        {
            throw;
        }
        catch (Exception ex)
        {
            _logger?.Debug("StreamingFileHasher", $"Hash failed for {path}: {ex.Message}");
            return null;
        }
    }

    public void ClearCache()
    {
        lock (_gate) _cache.Clear();
    }
}
