using System.Diagnostics;
using System.Globalization;
using System.Runtime.InteropServices;
using System.Text;
using Microsoft.Win32;
using YZI.Inspector.Core;
using YZI.Inspector.Domain;

namespace YZI.Inspector.Infrastructure.Forensics;

/// <summary>
/// Transparent, read-only readers for common Windows activity artifacts.
/// Every entry records its acquisition method and interpretation limits;
/// unavailable sources are reported as Unavailable, never as "clean".
/// </summary>
public sealed class ForensicsReader : IForensicsReader
{
    private readonly IAppLogger? _logger;
    private readonly IInstalledAppsEnumerator _installedApps;

    public ForensicsReader(IInstalledAppsEnumerator installedApps, IAppLogger? logger = null)
    {
        _installedApps = installedApps;
        _logger = logger;
    }

    // ---------------------------------------------------------------- Prefetch

    public IReadOnlyList<ForensicArtifact> ReadPrefetch(CancellationToken ct)
    {
        var result = new List<ForensicArtifact>();
        var dir = Path.Combine(
            Environment.GetFolderPath(Environment.SpecialFolder.Windows),
            "Prefetch");

        if (!Directory.Exists(dir))
        {
            result.Add(new ForensicArtifact
            {
                Source = "Prefetch",
                Availability = Availability.Unavailable,
                AcquisitionMethod = "Directory listing",
                InterpretationLimits = "Prefetch is disabled, not present, or not readable without elevation. Unavailable must not be read as 'clean'."
            });
            return result;
        }

        string[] files;
        try
        {
            files = Directory.GetFiles(dir, "*.pf");
        }
        catch (Exception ex)
        {
            result.Add(new ForensicArtifact
            {
                Source = "Prefetch",
                Availability = Availability.Unavailable,
                AcquisitionMethod = "Directory listing",
                InterpretationLimits = $"Cannot list prefetch files: {ex.Message}"
            });
            return result;
        }

        var processed = 0;
        foreach (var file in files.OrderBy(f => f, StringComparer.OrdinalIgnoreCase))
        {
            ct.ThrowIfCancellationRequested();
            if (++processed > 500) break;

            try
            {
                using var fs = new FileStream(file, FileMode.Open, FileAccess.Read, FileShare.ReadWrite);
                var header = new byte[4];
                var read = fs.Read(header, 0, 4);
                var lastWrite = File.GetLastWriteTimeUtc(file);

                if (read == 4 && header[0] == (byte)'M' && header[1] == (byte)'A' && header[2] == (byte)'M')
                {
                    result.Add(new ForensicArtifact
                    {
                        Source = "Prefetch",
                        Path = file,
                        EventTime = lastWrite,
                        Availability = Availability.Unavailable,
                        AcquisitionMethod = "File header inspection (MAM-compressed)",
                        InterpretationLimits = "Modern Windows stores prefetch files Xpress-compressed (MAM header). Deep decompression is NOT IMPLEMENTED in this version — only file metadata is reported.",
                        Detail = Path.GetFileName(file)
                    });
                    continue;
                }

                fs.Seek(0, SeekOrigin.Begin);
                var buffer = new byte[0x40];
                fs.Read(buffer, 0, buffer.Length);

                var version = BitConverter.ToInt32(buffer, 0);
                var exeName = ExtractAscii(buffer, 0x10, 60);

                result.Add(new ForensicArtifact
                {
                    Source = "Prefetch",
                    Path = file,
                    EventTime = lastWrite,
                    Availability = Availability.Available,
                    AcquisitionMethod = "Direct file read of C:\\Windows\\Prefetch\\*.pf (uncompressed header)",
                    InterpretationLimits = "Prefetch proves the executable ran on this machine at least once before the timestamp; it does not say when exactly, by whom, or whether it ran during play. Absence proves nothing (prefetch can be disabled or cleaned).",
                    Detail = string.IsNullOrEmpty(exeName)
                        ? $"prefetch v{version}; executable name not decoded"
                        : $"executable: {exeName}; format version {version}; last write (approx. run window): {lastWrite:u}"
                });
            }
            catch (OperationCanceledException) { throw; }
            catch (Exception ex)
            {
                _logger?.Debug("Prefetch", $"Skip {file}: {ex.Message}");
            }
        }

        if (result.Count == 0)
        {
            result.Add(new ForensicArtifact
            {
                Source = "Prefetch",
                Availability = Availability.Unavailable,
                AcquisitionMethod = "Directory listing",
                InterpretationLimits = "No readable prefetch entries were found."
            });
        }

        return result;
    }

    private static string ExtractAscii(byte[] buffer, int offset, int maxLen)
    {
        if (offset >= buffer.Length) return "";
        var end = offset;
        var limit = Math.Min(buffer.Length, offset + maxLen);
        while (end < limit && buffer[end] != 0) end++;
        try
        {
            return Encoding.ASCII.GetString(buffer, offset, end - offset).Trim();
        }
        catch
        {
            return "";
        }
    }

    // -------------------------------------------------------------- UserAssist

    public IReadOnlyList<ForensicArtifact> ReadUserAssist(CancellationToken ct)
    {
        var result = new List<ForensicArtifact>();
        if (!OperatingSystem.IsWindows())
        {
            return new[]
            {
                new ForensicArtifact
                {
                    Source = "UserAssist (recent program launches)",
                    Availability = Availability.NotApplicable,
                    AcquisitionMethod = "Registry HKCU",
                    InterpretationLimits = "Windows-only data source."
                }
            };
        }

        const string basePath = @"Software\Microsoft\Windows\CurrentVersion\Explorer\UserAssist";
        try
        {
            using var root = Registry.CurrentUser.OpenSubKey(basePath);
            if (root == null)
            {
                result.Add(Unavailable("UserAssist (recent program launches)",
                    "UserAssist key not present for this user."));
                return result;
            }

            foreach (var subName in root.GetSubKeyNames())
            {
                ct.ThrowIfCancellationRequested();
                using var sub = root.OpenSubKey(subName);
                using var count = sub?.OpenSubKey("Count");
                if (count == null) continue;

                foreach (var valueName in count.GetValueNames())
                {
                    ct.ThrowIfCancellationRequested();
                    if (result.Count >= 400) break;

                    var data = count.GetValue(valueName) as byte[];
                    var decodedName = Rot13(valueName);
                    if (string.IsNullOrWhiteSpace(decodedName)) continue;

                    DateTimeOffset? when = null;
                    long runs = 0;
                    if (data != null && data.Length >= 16)
                    {
                        try
                        {
                            var fileTime = BitConverter.ToInt64(data, 4);
                            if (fileTime > 0x01C0000000000000L && fileTime < 0x0200000000000000L)
                                when = DateTimeOffset.FromFileTimeUtc(fileTime);
                            runs = BitConverter.ToInt32(data, 12);
                            if (runs < 0 || runs > 10_000_000) runs = 0;
                        }
                        catch
                        {
                            // Layout differs or data truncated — report what we know.
                        }
                    }

                    result.Add(new ForensicArtifact
                    {
                        Source = "UserAssist (recent program launches)",
                        EventTime = when,
                        Path = decodedName,
                        Availability = Availability.Available,
                        AcquisitionMethod = "HKCU registry values, ROT13-encoded value names, run count from binary payload",
                        InterpretationLimits = "Shows that an entry was activated on this user account; it does not prove when it ran relative to gameplay or by whom. Counts can be reset by cleaners.",
                        Detail = runs > 0 ? $"run count: {runs}" : "run count unavailable"
                    });
                }
            }
        }
        catch (OperationCanceledException) { throw; }
        catch (Exception ex)
        {
            _logger?.Warn("UserAssist", "Read failed", ex);
            result.Add(Unavailable("UserAssist (recent program launches)", ex.Message));
        }

        if (result.Count == 0)
            result.Add(Unavailable("UserAssist (recent program launches)", "No entries found for this user."));

        return result;
    }

    private static ForensicArtifact Unavailable(string source, string why) => new()
    {
        Source = source,
        Availability = Availability.Unavailable,
        AcquisitionMethod = "Registry / filesystem read",
        InterpretationLimits = why + " Unavailable data must never be reported as 'clean'."
    };

    internal static string Rot13(string input)
    {
        var chars = input.ToCharArray();
        for (var i = 0; i < chars.Length; i++)
        {
            var c = chars[i];
            if (c >= 'a' && c <= 'z')
                chars[i] = (char)('a' + (c - 'a' + 13) % 26);
            else if (c >= 'A' && c <= 'Z')
                chars[i] = (char)('A' + (c - 'A' + 13) % 26);
        }
        return new string(chars);
    }

    // -------------------------------------------------------------- Event logs

    public IReadOnlyList<ForensicArtifact> ReadRecentEventLogs(CancellationToken ct)
    {
        var result = new List<ForensicArtifact>();
        if (!OperatingSystem.IsWindows())
        {
            return new[]
            {
                new ForensicArtifact
                {
                    Source = "Windows Event Logs",
                    Availability = Availability.NotApplicable,
                    AcquisitionMethod = "wevtutil.exe",
                    InterpretationLimits = "Windows-only data source."
                }
            };
        }

        foreach (var log in new[] { "Application", "System", "Security" })
        {
            ct.ThrowIfCancellationRequested();
            try
            {
                var (exitCode, output, error) = RunWevtutil(log, ct);
                if (exitCode != 0)
                {
                    var denied = error.Contains("denied", StringComparison.OrdinalIgnoreCase)
                                 || error.Contains("privilege", StringComparison.OrdinalIgnoreCase);
                    result.Add(new ForensicArtifact
                    {
                        Source = $"Windows Event Log: {log}",
                        Availability = denied ? Availability.Restricted : Availability.Unavailable,
                        AcquisitionMethod = "wevtutil.exe qe (read-only query)",
                        InterpretationLimits = denied
                            ? "Reading this log requires privileges the scanner does not have. Restricted ≠ clean."
                            : $"Query failed: {error.Trim()}",
                        Detail = error.Trim()
                    });
                    continue;
                }

                var events = ParseWevtutilXml(output);
                if (events.Count == 0)
                {
                    result.Add(new ForensicArtifact
                    {
                        Source = $"Windows Event Log: {log}",
                        Availability = Availability.Unavailable,
                        AcquisitionMethod = "wevtutil.exe qe (read-only query)",
                        InterpretationLimits = "Query succeeded but returned no events in the last 7 days."
                    });
                    continue;
                }

                foreach (var e in events)
                    result.Add(e);
            }
            catch (OperationCanceledException) { throw; }
            catch (Exception ex)
            {
                _logger?.Warn("EventLogs", $"{log}: {ex.Message}");
                result.Add(new ForensicArtifact
                {
                    Source = $"Windows Event Log: {log}",
                    Availability = Availability.Unavailable,
                    AcquisitionMethod = "wevtutil.exe qe (read-only query)",
                    InterpretationLimits = $"Query error: {ex.Message}"
                });
            }
        }

        return result;
    }

    private (int ExitCode, string Output, string Error) RunWevtutil(string log, CancellationToken ct)
    {
        var psi = new ProcessStartInfo
        {
            FileName = "wevtutil.exe",
            UseShellExecute = false,
            RedirectStandardOutput = true,
            RedirectStandardError = true,
            CreateNoWindow = true
        };
        psi.ArgumentList.Add("qe");
        psi.ArgumentList.Add(log);
        psi.ArgumentList.Add("/q:*[System[TimeCreated[timediff(@SystemTime) <= 604800000]]]");
        psi.ArgumentList.Add("/c:100");
        psi.ArgumentList.Add("/rd:true");
        psi.ArgumentList.Add("/f:xml");

        using var proc = Process.Start(psi)
            ?? throw new InvalidOperationException("Failed to start wevtutil.exe.");

        using var linked = CancellationTokenSource.CreateLinkedTokenSource(ct);
        linked.CancelAfter(TimeSpan.FromSeconds(20));
        try
        {
            if (linked.Token.WaitHandle.WaitOne(TimeSpan.FromSeconds(20)))
                linked.Token.ThrowIfCancellationRequested();
        }
        catch (OperationCanceledException)
        {
            try { proc.Kill(entireProcessTree: true); } catch { /* already exited */ }
            ct.ThrowIfCancellationRequested();
            return (-1, "", "query timed out after 20s");
        }

        var output = proc.StandardOutput.ReadToEnd();
        var error = proc.StandardError.ReadToEnd();
        proc.WaitForExit(5000);
        return (proc.ExitCode, output, error);
    }

    private static List<ForensicArtifact> ParseWevtutilXml(string xmlOutput)
    {
        var list = new List<ForensicArtifact>();
        if (string.IsNullOrWhiteSpace(xmlOutput)) return list;

        try
        {
            var wrapped = "<Events>" + xmlOutput + "</Events>";
            var doc = new System.Xml.XmlDocument();
            doc.LoadXml(wrapped);

            foreach (System.Xml.XmlNode node in doc.DocumentElement!.ChildNodes)
            {
                if (list.Count >= 100) break;
                if (node.Name != "Event") continue;

                var system = node["System"];
                var timeText = system?["TimeCreated"]?.Attributes?["SystemTime"]?.Value;
                var provider = system?["Provider"]?.Attributes?["Name"]?.Value;
                var idText = system?["EventID"]?.InnerText;
                var level = system?["Level"]?.InnerText;

                DateTimeOffset? when = null;
                if (DateTimeOffset.TryParse(timeText, CultureInfo.InvariantCulture,
                        DateTimeStyles.AssumeUniversal | DateTimeStyles.AdjustToUniversal, out var parsed))
                    when = parsed;

                list.Add(new ForensicArtifact
                {
                    Source = "Windows Event Logs",
                    EventTime = when,
                    Availability = Availability.Available,
                    AcquisitionMethod = "wevtutil.exe qe (read-only, last 7 days, max 100 events per log)",
                    InterpretationLimits = "Event presence shows the system logged it; full meaning requires context and may involve unrelated activity.",
                    Detail = $"{provider} · ID {idText} · level {level}"
                });
            }
        }
        catch (System.Xml.XmlException ex)
        {
            throw new InvalidOperationException($"wevtutil output could not be parsed: {ex.Message}");
        }

        return list;
    }

    // ----------------------------------------------------------------- Amcache

    public IReadOnlyList<ForensicArtifact> ReadAmcacheMetadata(CancellationToken ct)
    {
        var path = Path.Combine(
            Environment.GetFolderPath(Environment.SpecialFolder.Windows),
            "AppCompat", "Amcache.hve");

        if (!File.Exists(path))
        {
            return new[]
            {
                new ForensicArtifact
                {
                    Source = "Amcache",
                    Availability = Availability.Unavailable,
                    AcquisitionMethod = "File existence check",
                    InterpretationLimits = "Amcache.hve not found or not readable without elevation. Unavailable ≠ clean."
                }
            };
        }

        try
        {
            var info = new FileInfo(path);
            return new[]
            {
                new ForensicArtifact
                {
                    Source = "Amcache",
                    Path = path,
                    EventTime = info.LastWriteTimeUtc,
                    Availability = Availability.Available,
                    AcquisitionMethod = "File metadata only (read-only stat)",
                    InterpretationLimits = "Deep hive parsing is NOT IMPLEMENTED in this version: only presence, size and last-write time are reported. A modified Amcache does not by itself indicate anything malicious.",
                    Detail = $"size: {info.Length} bytes"
                }
            };
        }
        catch (Exception ex)
        {
            return new[]
            {
                new ForensicArtifact
                {
                    Source = "Amcache",
                    Availability = Availability.Unavailable,
                    AcquisitionMethod = "File metadata only",
                    InterpretationLimits = ex.Message
                }
            };
        }
    }

    // ---------------------------------------------------------- Install history

    public IReadOnlyList<ForensicArtifact> ReadInstallHistory(CancellationToken ct)
    {
        var result = new List<ForensicArtifact>();
        var apps = _installedApps.GetInstalledApps();

        if (apps.Count == 0)
        {
            return new[]
            {
                new ForensicArtifact
                {
                    Source = "Installed programs (uninstall registry)",
                    Availability = OperatingSystem.IsWindows() ? Availability.Unavailable : Availability.NotApplicable,
                    AcquisitionMethod = "Uninstall registry keys",
                    InterpretationLimits = "No installed-program entries were readable."
                }
            };
        }

        foreach (var app in apps.Take(300))
        {
            ct.ThrowIfCancellationRequested();

            DateTimeOffset? when = null;
            if (!string.IsNullOrWhiteSpace(app.InstallDate) &&
                app.InstallDate!.Length == 8 &&
                DateTime.TryParseExact(app.InstallDate, "yyyyMMdd", CultureInfo.InvariantCulture,
                    DateTimeStyles.None, out var installed))
            {
                when = new DateTimeOffset(DateTime.SpecifyKind(installed, DateTimeKind.Utc));
            }

            result.Add(new ForensicArtifact
            {
                Source = "Installed programs (uninstall registry)",
                EventTime = when,
                Path = app.InstallLocation,
                Availability = Availability.Available,
                AcquisitionMethod = $"Uninstall keys ({app.Hive})",
                InterpretationLimits = "Vendor-declared metadata. Entries disappear when programs are removed; InstallDate is frequently missing — its absence proves nothing.",
                Detail = $"{app.Name} {app.Version} — {app.Publisher}"
            });
        }

        return result;
    }
}
