using YZI.Inspector.Core;
using YZI.Inspector.Domain;

namespace YZI.Inspector.Detection;

/// <summary>Anything the detection engine can match a rule against.</summary>
public interface IMatchTarget
{
    /// <summary>Full path when the target is file-backed; otherwise null.</summary>
    string? Path { get; }

    /// <summary>Returns the value of a logical field (fileName, sha256, displayName, serviceName, ...).</summary>
    bool TryGet(string field, out string value);
}

/// <summary>File-backed target built from a <see cref="FileObservation"/>.</summary>
public sealed class FileMatchTarget : IMatchTarget
{
    private readonly FileObservation _obs;

    public FileMatchTarget(FileObservation observation) => _obs = observation;

    public string? Path => _obs.Path;

    public bool TryGet(string field, out string value)
    {
        switch (field.ToLowerInvariant())
        {
            case "path":
                value = _obs.Path;
                return true;
            case "filename":
                value = string.IsNullOrEmpty(_obs.FileName) ? Path2.GetFileName(_obs.Path) : _obs.FileName;
                return true;
            case "sha256":
                if (_obs.Sha256 != null) { value = _obs.Sha256; return true; }
                break;
            case "fileextension":
            {
                var ext = System.IO.Path.GetExtension(string.IsNullOrEmpty(_obs.FileName) ? _obs.Path : _obs.FileName);
                value = ext;
                return true;
            }
            case "filesizeatmost":
                value = _obs.Length.ToString();
                return true;
            case "signaturestatus":
                value = _obs.Signature?.Status switch
                {
                    Availability.Available => "signed",
                    Availability.Unavailable => "unsigned",
                    _ => "unknown"
                };
                return true;
            case "signercontains":
                if (!string.IsNullOrEmpty(_obs.Signature?.Subject)) { value = _obs.Signature!.Subject!; return true; }
                break;
            case "peisdotnet":
                if (_obs.IsDotNetAssembly.HasValue) { value = _obs.IsDotNetAssembly.Value ? "true" : "false"; return true; }
                break;
            case "pemachine":
                if (_obs.Machine != null) { value = _obs.Machine; return true; }
                break;
            case "fileversion":
                if (_obs.FileVersion != null) { value = _obs.FileVersion; return true; }
                break;
            case "company":
                if (_obs.Company != null) { value = _obs.Company; return true; }
                break;
        }

        value = "";
        return false;
    }

    private static class Path2
    {
        public static string GetFileName(string p) => System.IO.Path.GetFileName(p);
    }
}

/// <summary>Key/value target for registry, service, process and uninstall records.</summary>
public sealed class KeyValueMatchTarget : IMatchTarget
{
    private readonly Dictionary<string, string> _values;

    public KeyValueMatchTarget(string? path, IEnumerable<KeyValuePair<string, string>> values)
    {
        Path = path;
        _values = new Dictionary<string, string>(StringComparer.OrdinalIgnoreCase);
        foreach (var kv in values) _values[kv.Key] = kv.Value;
    }

    public static KeyValueMatchTarget FromPairs(params (string Key, string Value)[] pairs) =>
        new(null, pairs.Select(p => new KeyValuePair<string, string>(p.Key, p.Value)));

    public string? Path { get; }

    public bool TryGet(string field, out string value)
    {
        if (field.Equals("path", StringComparison.OrdinalIgnoreCase) && !string.IsNullOrEmpty(Path))
        {
            value = Path!;
            return true;
        }
        if (_values.TryGetValue(field, out value!)) return true;
        value = "";
        return false;
    }
}
