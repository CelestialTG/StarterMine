using System.Diagnostics;
using YZI.Inspector.Core;

namespace YZI.Inspector.Infrastructure.Pe;

/// <summary>Best-effort Win32 version-info reader. Never throws.</summary>
public sealed class BasicFileVersionReader : IFileVersionReader
{
    public (string? FileVersion, string? Company) Read(string path)
    {
        try
        {
            if (!File.Exists(path)) return (null, null);
            var vi = FileVersionInfo.GetVersionInfo(path);
            return (vi.FileVersion, vi.CompanyName);
        }
        catch
        {
            return (null, null);
        }
    }
}
