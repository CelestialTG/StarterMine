using YZI.Inspector.Infrastructure.Pe;

namespace YZI.Inspector.Tests;

public class PeInspectorTests
{
    [Fact]
    public void Reads_synthetic_x64_pe()
    {
        using var tmp = new TempDir();
        var path = tmp.WriteBytes("fake.exe", FakePe.Build());

        var info = new PeInspector().Read(path);

        Assert.NotNull(info);
        Assert.Equal("x64", info!.Machine);
        Assert.Equal(3, info.SectionCount);
        Assert.True(info.IsExecutable);
        Assert.False(info.IsDll);
        Assert.False(info.IsDotNet);
    }

    [Fact]
    public void Non_pe_file_returns_null()
    {
        using var tmp = new TempDir();
        var path = tmp.WriteFile("text.txt", "just some plain text, definitely not an executable image");
        Assert.Null(new PeInspector().Read(path));
    }

    [Fact]
    public void Truncated_file_returns_null()
    {
        using var tmp = new TempDir();
        var path = tmp.WriteBytes("tiny.bin", new byte[] { 0x4D, 0x5A, 0x00, 0x01 });
        Assert.Null(new PeInspector().Read(path));
    }

    [Fact]
    public void Missing_file_returns_null()
    {
        using var tmp = new TempDir();
        Assert.Null(new PeInspector().Read(Path.Combine(tmp.Root, "absent.exe")));
    }
}
