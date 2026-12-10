using System.Text;

namespace YZI.Inspector.Core.Logging;

/// <summary>Simple file logger. Never throws to callers.</summary>
public sealed class FileAppLogger : IAppLogger
{
    private readonly object _gate = new();
    private readonly string _directory;
    private readonly LogLevel _minLevel;

    public FileAppLogger(string? directory = null, LogLevel minLevel = LogLevel.Debug)
    {
        _directory = directory ?? AppPaths.LogsDirectory;
        _minLevel = minLevel;
    }

    public void Log(LogLevel level, string source, string message, Exception? exception = null)
    {
        if (level < _minLevel) return;
        try
        {
            var sb = new StringBuilder();
            sb.Append(DateTimeOffset.UtcNow.ToString("yyyy-MM-dd HH:mm:ss.fff"));
            sb.Append(" [").Append(level.ToString().ToUpperInvariant()).Append("] ");
            sb.Append(source).Append(" — ").Append(message);
            if (exception != null)
                sb.Append(" | ").Append(exception.GetType().Name).Append(": ").Append(exception.Message);

            lock (_gate)
            {
                Directory.CreateDirectory(_directory);
                var file = Path.Combine(_directory, $"yzii-{DateTimeOffset.UtcNow:yyyyMMdd}.log");
                File.AppendAllText(file, sb.ToString() + Environment.NewLine, Encoding.UTF8);
            }
        }
        catch
        {
            // Logging must never break scanning.
        }
    }
}

/// <summary>In-memory logger used by tests.</summary>
public sealed class CollectingLogger : IAppLogger
{
    private readonly List<(LogLevel Level, string Source, string Message)> _entries = new();

    public IReadOnlyList<(LogLevel Level, string Source, string Message)> Entries
    {
        get { lock (_entries) return _entries.ToList(); }
    }

    public void Log(LogLevel level, string source, string message, Exception? exception = null)
    {
        lock (_entries) _entries.Add((level, source, message + (exception == null ? "" : " :: " + exception.Message)));
    }
}
