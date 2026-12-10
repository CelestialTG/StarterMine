using YZI.Inspector.Domain;

namespace YZI.Inspector.Core;

/// <summary>Abstraction over the current time so tests stay deterministic.</summary>
public interface IClock
{
    DateTimeOffset UtcNow { get; }
}

public sealed class SystemClock : IClock
{
    public DateTimeOffset UtcNow => DateTimeOffset.UtcNow;
}

/// <summary>Result of verifying a file's Authenticode signature.</summary>
public sealed record SignatureInfo(Availability Status, string? Subject, string? Issuer, DateTimeOffset? ValidFrom, DateTimeOffset? ValidTo)
{
    public static SignatureInfo Unknown { get; } = new(Availability.NotApplicable, null, null, null, null);
}

/// <summary>Lightweight file metadata used by the detection engine.</summary>
public sealed class FileObservation
{
    public string Path { get; set; } = "";
    public string FileName { get; set; } = "";
    public long Length { get; set; }
    public DateTimeOffset LastWriteUtc { get; set; }
    public string? Sha256 { get; set; }
    public SignatureInfo? Signature { get; set; }
    public bool? IsDotNetAssembly { get; set; }
    public string? Machine { get; set; }
    public string? FileVersion { get; set; }
    public string? Company { get; set; }
}

/// <summary>Computes SHA-256 for files with streaming and cancellation.</summary>
public interface IFileHasher
{
    /// <summary>Returns lowercase hex SHA-256 or null when the file could not be read.</summary>
    Task<string?> ComputeSha256Async(string path, CancellationToken ct);
}

/// <summary>Verifies Authenticode signatures without elevating or modifying anything.</summary>
public interface ISignatureVerifier
{
    SignatureInfo Verify(string path);
}

/// <summary>Reads PE headers (DOS/COFF/optional) without loading the assembly.</summary>
public interface IPeInspector
{
    /// <summary>Returns null when the file is not a valid PE image.</summary>
    PeInfo? Read(string path);
}

public sealed class PeInfo
{
    public string Machine { get; set; } = "";
    public int SectionCount { get; set; }
    public bool IsDll { get; set; }
    public bool IsExecutable { get; set; }
    public bool? IsDotNet { get; set; }
    public DateTimeOffset? TimeDateStampUtc { get; set; }
}

/// <summary>File version metadata (best effort, never throws).</summary>
public interface IFileVersionReader
{
    (string? FileVersion, string? Company) Read(string path);
}

/// <summary>Append-only application log.</summary>
public enum LogLevel { Debug = 0, Info = 1, Warn = 2, Error = 3 }

public interface IAppLogger
{
    void Log(LogLevel level, string source, string message, Exception? exception = null);
}

public static class LoggerExtensions
{
    public static void Debug(this IAppLogger logger, string source, string message) => logger.Log(LogLevel.Debug, source, message);
    public static void Info(this IAppLogger logger, string source, string message) => logger.Log(LogLevel.Info, source, message);
    public static void Warn(this IAppLogger logger, string source, string message, Exception? ex = null) => logger.Log(LogLevel.Warn, source, message, ex);
    public static void Error(this IAppLogger logger, string source, string message, Exception? ex = null) => logger.Log(LogLevel.Error, source, message, ex);
}
