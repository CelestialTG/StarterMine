using YZI.Inspector.Core;
using YZI.Inspector.Detection;
using YZI.Inspector.Domain;

namespace YZI.Inspector.Tests;

/// <summary>Deterministic clock for tests.</summary>
internal sealed class FakeClock : IClock
{
    public DateTimeOffset UtcNow { get; set; } = new(2026, 1, 1, 12, 0, 0, TimeSpan.Zero);
}

/// <summary>Self-deleting temporary directory.</summary>
internal sealed class TempDir : IDisposable
{
    public string Root { get; } =
        System.IO.Path.Combine(System.IO.Path.GetTempPath(), "yzii-tests-" + Guid.NewGuid().ToString("N"));

    public TempDir() => Directory.CreateDirectory(Root);

    public string WriteFile(string name, string content)
    {
        var p = Path.Combine(Root, name);
        var dir = Path.GetDirectoryName(p);
        if (!string.IsNullOrEmpty(dir)) Directory.CreateDirectory(dir);
        System.IO.File.WriteAllText(p, content);
        return p;
    }

    public string WriteBytes(string name, byte[] bytes)
    {
        var p = Path.Combine(Root, name);
        System.IO.File.WriteAllBytes(p, bytes);
        return p;
    }

    public void Dispose()
    {
        try { Directory.Delete(Root, true); }
        catch { /* best effort */ }
    }
}

internal static class TestData
{
    public static Task<RuleDatabase> ShippedRules() => new JsonRuleStore().LoadAsync();

    public static FileObservation File(string path, string? sha256 = null, long length = 1024) => new()
    {
        Path = path,
        FileName = Path.GetFileName(path),
        Length = length,
        LastWriteUtc = new DateTimeOffset(2026, 1, 1, 0, 0, 0, TimeSpan.Zero),
        Sha256 = sha256
    };
}

/// <summary>Minimal synthetic PE (DOS + COFF + optional header) for PeInspector tests.</summary>
internal static class FakePe
{
    public static byte[] Build(ushort machine = 0x8664, ushort sections = 3, ushort optSize = 0xF0, bool dotNet = false)
    {
        using var ms = new MemoryStream();
        using var bw = new BinaryWriter(ms);

        const int lfanew = 0x80;
        bw.Write(new byte[lfanew]);
        ms.Position = 0;
        bw.Write((ushort)0x5A4D);          // MZ
        ms.Position = 0x3C;
        bw.Write((uint)lfanew);

        ms.Position = lfanew;
        bw.Write((uint)0x00004550);        // PE\0\0
        bw.Write(machine);
        bw.Write(sections);
        bw.Write(1_700_000_000u);          // timeDateStamp
        bw.Write(0u);                      // pointerToSymbolTable
        bw.Write(0u);                      // numberOfSymbols
        bw.Write(optSize);
        bw.Write((ushort)0x0002);          // IMAGE_FILE_EXECUTABLE_IMAGE

        var optStart = ms.Position;
        bw.Write((ushort)0x010B);          // PE32 magic
        ms.Position = optStart + 96;       // start of data directories
        ms.Position = optStart + 96 + 14 * 8; // COM descriptor dir (index 14)
        bw.Write(dotNet ? 1u : 0u);
        bw.Write(dotNet ? 8u : 0u);

        ms.Position = optStart + optSize;
        bw.Write(new byte[32]);
        bw.Flush();
        return ms.ToArray();
    }
}
