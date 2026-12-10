using YZI.Inspector.Core;

namespace YZI.Inspector.Infrastructure.Pe;

/// <summary>
/// Minimal PE (DOS/COFF/optional header) reader. Pure BCL — no assembly is
/// loaded or executed. Returns null for non-PE files.
/// </summary>
public sealed class PeInspector : IPeInspector
{
    public PeInfo? Read(string path)
    {
        try
        {
            using var fs = new FileStream(path, FileMode.Open, FileAccess.Read, FileShare.ReadWrite | FileShare.Delete,
                bufferSize: 4096, FileOptions.RandomAccess);
            using var br = new BinaryReader(fs);

            if (fs.Length < 64) return null;

            // DOS header
            if (br.ReadUInt16() != 0x5A4D) return null; // "MZ"
            fs.Seek(0x3C, SeekOrigin.Begin);
            var lfanew = br.ReadUInt32();
            if (lfanew == 0 || lfanew + 24 > fs.Length) return null;

            fs.Seek(lfanew, SeekOrigin.Begin);
            if (br.ReadUInt32() != 0x00004550) return null; // "PE\0\0"

            // COFF header
            var machine = br.ReadUInt16();
            var numberOfSections = br.ReadUInt16();
            var timeDateStamp = br.ReadUInt32();
            _ = br.ReadUInt32(); // pointer to symbol table
            _ = br.ReadUInt32(); // number of symbols
            var sizeOfOptionalHeader = br.ReadUInt16();
            var characteristics = br.ReadUInt16();

            var info = new PeInfo
            {
                Machine = MachineName(machine),
                SectionCount = numberOfSections,
                IsDll = (characteristics & 0x2000) != 0,
                IsExecutable = (characteristics & 0x0002) != 0, // IMAGE_FILE_EXECUTABLE_IMAGE
                TimeDateStampUtc = DateTimeOffset.FromUnixTimeSeconds(timeDateStamp)
            };

            if (sizeOfOptionalHeader >= 2 && fs.Position + sizeOfOptionalHeader <= fs.Length)
            {
                var optStart = fs.Position;
                var magic = br.ReadUInt16(); // 0x10B PE32, 0x20B PE32+
                _ = magic;

                // Data directories: PE32 -> 96 bytes to dirs, PE32+ -> 112 bytes.
                var dirOffset = magic == 0x20B ? 112 : 96;
                if (sizeOfOptionalHeader >= dirOffset + 16)
                {
                    fs.Seek(optStart + dirOffset + 14 * 8, SeekOrigin.Begin); // COM descriptor = index 14
                    var comRva = br.ReadUInt32();
                    var comSize = br.ReadUInt32();
                    info.IsDotNet = comRva != 0 && comSize != 0;
                }
                else
                {
                    info.IsDotNet = null;
                }
            }

            return info;
        }
        catch (OperationCanceledException) { throw; }
        catch
        {
            return null;
        }
    }

    private static string MachineName(ushort machine) => machine switch
    {
        0x014c => "x86",
        0x8664 => "x64",
        0xAA64 => "ARM64",
        0x01c4 => "ARM",
        _ => $"0x{machine:X4}"
    };
}
