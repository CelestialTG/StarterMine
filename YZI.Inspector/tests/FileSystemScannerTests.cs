using YZI.Inspector.Infrastructure.FileSystem;

namespace YZI.Inspector.Tests;

public class FileSystemScannerTests
{
    [Fact]
    public async Task Recursive_enumeration_finds_all_files()
    {
        using var tmp = new TempDir();
        tmp.WriteFile("a.txt", "1");
        tmp.WriteFile("b.exe", "2");
        tmp.WriteFile(Path.Combine("sub", "c.exe"), "3");
        tmp.WriteFile(Path.Combine("sub", "deep", "d.txt"), "4");

        var scanner = new FileSystemScanner();
        var found = new List<string>();
        await foreach (var f in scanner.EnumerateFilesAsync(tmp.Root, true, null, CancellationToken.None))
            found.Add(f);

        Assert.Equal(4, found.Count);
    }

    [Fact]
    public async Task Non_recursive_stays_in_top_directory()
    {
        using var tmp = new TempDir();
        tmp.WriteFile("a.txt", "1");
        tmp.WriteFile(Path.Combine("sub", "c.txt"), "2");

        var scanner = new FileSystemScanner();
        var found = new List<string>();
        await foreach (var f in scanner.EnumerateFilesAsync(tmp.Root, false, null, CancellationToken.None))
            found.Add(f);

        Assert.Single(found);
    }

    [Fact]
    public async Task Extension_filter_is_applied()
    {
        using var tmp = new TempDir();
        tmp.WriteFile("a.txt", "1");
        tmp.WriteFile("b.exe", "2");
        tmp.WriteFile(Path.Combine("sub", "c.exe"), "3");
        tmp.WriteFile(Path.Combine("sub", "d.dll"), "4");

        var scanner = new FileSystemScanner();
        var found = new List<string>();
        await foreach (var f in scanner.EnumerateFilesAsync(tmp.Root, true, new[] { ".exe" }, CancellationToken.None))
            found.Add(f);

        Assert.Equal(2, found.Count);
        Assert.All(found, f => Assert.EndsWith(".exe", f, StringComparison.OrdinalIgnoreCase));
    }

    [Fact]
    public async Task Missing_root_yields_no_files_instead_of_throwing()
    {
        using var tmp = new TempDir();
        var scanner = new FileSystemScanner();
        var found = new List<string>();
        await foreach (var f in scanner.EnumerateFilesAsync(Path.Combine(tmp.Root, "absent"), true, null, CancellationToken.None))
            found.Add(f);
        Assert.Empty(found);
    }

    [Fact]
    public async Task Cancelled_token_aborts_enumeration()
    {
        using var tmp = new TempDir();
        tmp.WriteFile("a.txt", "1");

        var scanner = new FileSystemScanner();
        using var cts = new CancellationTokenSource();
        cts.Cancel();

        await Assert.ThrowsAnyAsync<OperationCanceledException>(async () =>
        {
            await foreach (var _ in scanner.EnumerateFilesAsync(tmp.Root, true, null, cts.Token)) { }
        });
    }
}
