using Microsoft.Win32;
using YZI.Inspector.Core;
using YZI.Inspector.Domain;

namespace YZI.Inspector.Infrastructure.SystemInfo;

/// <summary>
/// Reads Windows services and kernel/filesystem drivers from
/// HKLM\SYSTEM\CurrentControlSet\Services. Read-only.
/// </summary>
public sealed class ServiceEnumerator : IServiceEnumerator
{
    private readonly IAppLogger? _logger;

    public ServiceEnumerator(IAppLogger? logger = null) => _logger = logger;

    public IReadOnlyList<ServiceRecord> GetServices()
    {
        var result = new List<ServiceRecord>();
        if (!OperatingSystem.IsWindows()) return result;

        try
        {
            using var baseKey = RegistryKey.OpenBaseKey(RegistryHive.LocalMachine, RegistryView.Registry64);
            using var services = baseKey.OpenSubKey(@"SYSTEM\CurrentControlSet\Services");
            if (services == null)
            {
                _logger?.Warn("ServiceEnumerator", "Services key not readable");
                return result;
            }

            foreach (var name in services.GetSubKeyNames())
            {
                try
                {
                    using var key = services.OpenSubKey(name);
                    if (key == null) continue;

                    var type = key.GetValue("Type") as int? ?? 0;
                    var start = key.GetValue("Start") as int? ?? -1;
                    var imagePath = key.GetValue("ImagePath") as string;
                    var display = key.GetValue("DisplayName") as string;

                    // Only services (win32) and drivers (kernel/fs) are relevant.
                    if (type == 0) continue;

                    result.Add(new ServiceRecord
                    {
                        Name = name,
                        DisplayName = display,
                        ImagePath = Expand(imagePath),
                        Start = start,
                        Type = type,
                        Access = Availability.Available
                    });
                }
                catch (Exception ex)
                {
                    _logger?.Debug("ServiceEnumerator", $"Skip service '{name}': {ex.Message}");
                }
            }
        }
        catch (Exception ex)
        {
            _logger?.Warn("ServiceEnumerator", "Cannot read services", ex);
        }

        return result;
    }

    private static string? Expand(string? path)
    {
        if (string.IsNullOrEmpty(path)) return null;
        try
        {
            return Environment.ExpandEnvironmentVariables(path)
                .Trim('"')
                .Replace(@"\??\", "");
        }
        catch
        {
            return path;
        }
    }
}
