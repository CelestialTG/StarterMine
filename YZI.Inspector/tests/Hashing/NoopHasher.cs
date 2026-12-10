using YZI.Inspector.Core;

namespace YZI.Inspector.Tests.Hashing;

/// <summary>Hasher that returns a fixed value — used where hashing is irrelevant.</summary>
internal sealed class NoopHasher : IFileHasher
{
    public Task<string?> ComputeSha256Async(string path, CancellationToken ct) =>
        Task.FromResult<string?>("0".PadRight(64, '0'));
}
