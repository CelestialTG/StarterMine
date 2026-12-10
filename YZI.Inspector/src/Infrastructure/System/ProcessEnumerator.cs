using System.Diagnostics;
using YZI.Inspector.Core;
using YZI.Inspector.Domain;

namespace YZI.Inspector.Infrastructure.SystemInfo;

/// <summary>Snapshot of running processes. Read-only, no injection, no memory access.</summary>
public sealed class ProcessEnumerator : IProcessEnumerator
{
    private readonly ISignatureVerifier _signatures;
    private readonly IFileVersionReader _fileVersions;
    private readonly IAppLogger? _logger;

    public ProcessEnumerator(ISignatureVerifier signatures, IFileVersionReader fileVersions, IAppLogger? logger = null)
    {
        _signatures = signatures;
        _fileVersions = fileVersions;
        _logger = logger;
    }

    public IReadOnlyList<ProcessRecord> GetProcesses()
    {
        var result = new List<ProcessRecord>();
        Process[] processes;
        try
        {
            processes = Process.GetProcesses();
        }
        catch (Exception ex)
        {
            _logger?.Warn("ProcessEnumerator", "Cannot enumerate processes", ex);
            return result;
        }

        foreach (var p in processes)
        {
            using (p)
            {
                var rec = new ProcessRecord { Pid = p.Id };
                try { rec.Name = p.ProcessName; } catch { rec.Name = "?"; }

                string? path = null;
                try
                {
                    path = p.MainModule?.FileName;
                }
                catch
                {
                    // Access denied for protected/system processes — normal.
                    rec.PathAvailability = Availability.Unavailable;
                }

                if (!string.IsNullOrEmpty(path))
                {
                    rec.Path = path;
                    var (fv, company) = _fileVersions.Read(path);
                    rec.FileVersion = fv;
                    rec.Company = company;
                    var sig = _signatures.Verify(path);
                    if (sig.Status == Availability.Available) rec.Signer = sig.Subject;
                }

                result.Add(rec);
            }
        }

        return result;
    }
}
