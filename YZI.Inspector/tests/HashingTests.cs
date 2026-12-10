using System.Security.Cryptography;
using System.Text;
using YZI.Inspector.Core;

namespace YZI.Inspector.Tests;

public class HashingTests
{
    [Fact]
    public async Task Sha256_matches_known_vector()
    {
        using var tmp = new TempDir();
        var path = tmp.WriteFile("abc.txt", "abc");

        var hasher = new Hashing.StreamingFileHasher();
        var hex = await hasher.ComputeSha256Async(path, CancellationToken.None);

        // SHA-256("abc")
        Assert.Equal("ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad", hex);
    }

    [Fact]
    public async Task Missing_file_returns_null_instead_of_throwing()
    {
        using var tmp = new TempDir();
        var hasher = new Hashing.StreamingFileHasher();
        Assert.Null(await hasher.ComputeSha256Async(Path.Combine(tmp.Root, "nope.bin"), CancellationToken.None));
    }

    [Fact]
    public async Task Cancelled_token_throws OperationCanceled()
    {
        using var tmp = new TempDir();
        var path = tmp.WriteFile("big.bin", new string('x', 100_000));
        var hasher = new Hashing.StreamingFileHasher();

        using var cts = new CancellationTokenSource();
        cts.Cancel();
        await Assert.ThrowsAnyAsync<OperationCanceledException>(() =>
            hasher.ComputeSha256Async(path, cts.Token));
    }

    [Fact]
    public async Task Cache_invalidates_when_file_changes()
    {
        using var tmp = new TempDir();
        var path = tmp.WriteFile("v.txt", "version one");
        var hasher = new Hashing.StreamingFileHasher();

        var first = await hasher.ComputeSha256Async(path, CancellationToken.None);
        File.WriteAllText(path, "version two, different length now");
        var second = await hasher.ComputeSha256Async(path, CancellationToken.None);

        Assert.NotNull(first);
        Assert.NotNull(second);
        Assert.NotEqual(first, second);
        Assert.Equal(Convert.ToHexString(SHA256.HashData(Encoding.UTF8.GetBytes("version two, different length now"))).ToLowerInvariant(), second);
    }
}
