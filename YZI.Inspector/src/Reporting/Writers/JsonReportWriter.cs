using System.Text.Json;
using System.Text.Json.Serialization;

namespace YZI.Inspector.Reporting.Writers;

/// <summary>Serializes a report document to indented JSON.</summary>
public sealed class JsonReportWriter
{
    private static readonly JsonSerializerOptions Options = new()
    {
        WriteIndented = true,
        PropertyNamingPolicy = JsonNamingPolicy.CamelCase,
        DefaultIgnoreCondition = JsonIgnoreCondition.WhenWritingNull,
        Converters = { new JsonStringEnumConverter(JsonNamingPolicy.CamelCase) }
    };

    public string Write(ReportDocument document) =>
        JsonSerializer.Serialize(document, Options);

    public ReportDocument? Read(string json) =>
        JsonSerializer.Deserialize<ReportDocument>(json, Options);
}
