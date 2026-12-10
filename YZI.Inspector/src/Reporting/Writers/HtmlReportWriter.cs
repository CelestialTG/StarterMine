using System.Net;
using System.Text;
using YZI.Inspector.Domain;

namespace YZI.Inspector.Reporting.Writers;

/// <summary>
/// Renders a self-contained dark HTML report. All dynamic values are
/// HTML-encoded; the file has no external dependencies and never phones home.
/// </summary>
public sealed class HtmlReportWriter
{
    public string Write(ReportDocument document)
    {
        var s = document.BuildSummary();
        var sb = new StringBuilder(64 * 1024);

        sb.AppendLine("<!DOCTYPE html>");
        sb.AppendLine("<html lang=\"en\"><head><meta charset=\"utf-8\">");
        sb.AppendLine("<meta name=\"viewport\" content=\"width=device-width, initial-scale=1\">");
        sb.AppendLine($"<title>{E($"YZI Inspector report — {document.Scan.Id}")}</title>");
        sb.AppendLine("<style>");
        sb.AppendLine(Css);
        sb.AppendLine("</style></head><body>");

        // Header
        sb.AppendLine("<header>");
        sb.AppendLine("<h1>YZI Inspector — Scan Report</h1>");
        sb.AppendLine($"<div class='meta'>Scan <b>{E(document.Scan.Id.ToString())}</b> · " +
                      $"mode <b>{E(document.Scan.Mode.ToString())}</b> · " +
                      $"status <b class='{StatusClass(document.Scan.Status)}'>{E(document.Scan.Status.ToString())}</b></div>");
        sb.AppendLine($"<div class='meta'>Started {E(document.Scan.StartedUtc.ToString("u"))} · " +
                      $"finished {(document.Scan.FinishedUtc.HasValue ? E(document.Scan.FinishedUtc.Value.ToString("u")) : "—")} · " +
                      $"app v{E(document.AppVersion)} · ruleset v{E(document.RulesetVersion)}</div>");
        sb.AppendLine("</header>");

        // Summary cards
        sb.AppendLine("<section class='cards'>");
        Card(sb, "Objects checked", document.Scan.ObjectsChecked.ToString(), "");
        Card(sb, "Total findings", s.Total.ToString(), "");
        Card(sb, "Confirmed", s.Confirmed.ToString(), "red");
        Card(sb, "Suspicious", s.Suspicious.ToString(), "yellow");
        Card(sb, "Informational", s.Informational.ToString(), "blue");
        Card(sb, "Errors / skips", $"{document.Scan.Errors} / {document.Scan.ObjectsSkipped}", "");
        sb.AppendLine("</section>");

        // Consent + honesty
        sb.AppendLine("<section class='note'>");
        sb.AppendLine($"<p><b>Consent:</b> {(document.Scan.ConsentObtained ? "recorded" : "NOT RECORDED")}" +
                      (document.Scan.ConsentUtc.HasValue ? $" at {E(document.Scan.ConsentUtc.Value.ToString("u"))}" : "") + ".</p>");
        sb.AppendLine("<p>This report contains only what the scanner actually observed. " +
                      "Absence of findings is not proof of innocence; unavailable data sources are listed under Limitations.</p>");
        if (!string.IsNullOrWhiteSpace(document.Scan.OperatorNote))
            sb.AppendLine($"<p><b>Operator note:</b> {E(document.Scan.OperatorNote)}</p>");
        sb.AppendLine("</section>");

        // Modules
        sb.AppendLine("<h2>Modules</h2><table><thead><tr><th>Module</th><th>Status</th><th>Checked</th><th>Skipped</th><th>Errors</th><th>Notes</th></tr></thead><tbody>");
        foreach (var m in document.Modules)
        {
            sb.AppendLine($"<tr><td>{E(m.ModuleName)}</td><td class='{StatusClass(m.Status)}'>{E(m.Status.ToString())}</td>" +
                          $"<td>{m.ObjectsChecked}</td><td>{m.ObjectsSkipped}</td><td>{m.Errors}</td>" +
                          $"<td>{E(m.ErrorSummary ?? "")}</td></tr>");
        }
        sb.AppendLine("</tbody></table>");

        // Findings
        sb.AppendLine("<h2>Findings</h2>");
        if (document.Findings.Count == 0)
        {
            sb.AppendLine("<p class='empty'>No findings were recorded. This is not a guarantee of cleanliness — see limitations.</p>");
        }
        else
        {
            sb.AppendLine("<table><thead><tr><th>Title</th><th>Verdict</th><th>Severity</th><th>Confidence</th><th>Path</th><th>Rule</th></tr></thead><tbody>");
            foreach (var f in document.Findings.OrderByDescending(f => f.Severity))
            {
                sb.AppendLine($"<tr><td><a href='#f-{f.Id}'>{E(f.Title)}</a></td>" +
                              $"<td class='{VerdictClass(f.Verdict)}'>{E(f.Verdict.ToString())}</td>" +
                              $"<td class='{SeverityClass(f.Severity)}'>{E(f.Severity.ToString())}</td>" +
                              $"<td>{E(f.Confidence.ToString())}</td>" +
                              $"<td class='path'>{E(f.Path ?? "—")}</td>" +
                              $"<td>{E(f.RuleId ?? "—")}</td></tr>");
            }
            sb.AppendLine("</tbody></table>");

            sb.AppendLine("<h2>Finding details</h2>");
            foreach (var f in document.Findings.OrderByDescending(f => f.Severity))
            {
                sb.AppendLine($"<article class='finding' id='f-{f.Id}'>");
                sb.AppendLine($"<h3>{E(f.Title)} <span class='tag {VerdictClass(f.Verdict)}'>{E(f.Verdict.ToString())}</span></h3>");
                sb.AppendLine($"<p><b>Category:</b> {E(f.Category.ToString())} · <b>Severity:</b> <span class='{SeverityClass(f.Severity)}'>{E(f.Severity.ToString())}</span>" +
                              $" · <b>Confidence:</b> {E(f.Confidence.ToString())} · <b>Detected:</b> {E(f.DetectedUtc.ToString("u"))}</p>");
                if (!string.IsNullOrEmpty(f.Path)) sb.AppendLine($"<p><b>Path:</b> <code>{E(f.Path)}</code></p>");
                if (!string.IsNullOrEmpty(f.Sha256)) sb.AppendLine($"<p><b>SHA-256:</b> <code>{E(f.Sha256)}</code></p>");
                if (!string.IsNullOrEmpty(f.Signer)) sb.AppendLine($"<p><b>Signer:</b> {E(f.Signer)}</p>");
                sb.AppendLine($"<p><b>Why it fired:</b> {E(f.Explanation)}</p>");
                if (!string.IsNullOrEmpty(f.FalsePositiveNotes))
                    sb.AppendLine($"<p><b>Known false positives:</b> {E(f.FalsePositiveNotes)}</p>");
                sb.AppendLine($"<p><b>Recommendation:</b> {E(f.Recommendation)}</p>");
                sb.AppendLine($"<p><b>Source:</b> {E(f.Source)} · <b>Review status:</b> {E(f.ReviewStatus.ToString())}</p>");

                if (f.Evidence.Count > 0)
                {
                    sb.AppendLine("<details open><summary>Evidence</summary><ul>");
                    foreach (var ev in f.Evidence)
                    {
                        sb.AppendLine($"<li><b>{E(ev.Kind.ToString())}:</b> {E(ev.Value)} <span class='dim'>({E(ev.Source)})</span>" +
                                      (string.IsNullOrEmpty(ev.Limitations) ? "" : $"<br><span class='dim'>Limitation: {E(ev.Limitations)}</span>") + "</li>");
                    }
                    sb.AppendLine("</ul></details>");
                }
                sb.AppendLine("</article>");
            }
        }

        // Limitations
        if (document.Limitations.Count > 0)
        {
            sb.AppendLine("<h2>Limitations &amp; errors</h2><ul>");
            foreach (var l in document.Limitations) sb.AppendLine($"<li>{E(l)}</li>");
            sb.AppendLine("</ul>");
        }

        // Integrity explanation
        sb.AppendLine("<h2>Report integrity</h2>");
        sb.AppendLine("<p>The exported report is accompanied by a SHA-256 manifest file. It detects later modification of this file. " +
                      "It does <b>not</b> prove that the scanned computer or the scanner were trustworthy at scan time.</p>");

        sb.AppendLine($"<footer>Generated by YZI Inspector v{E(document.AppVersion)} · ruleset v{E(document.RulesetVersion)} · {E(document.GeneratedUtc.ToString("u"))} · local-only report, never uploaded automatically</footer>");
        sb.AppendLine("</body></html>");

        return sb.ToString();
    }

    private static void Card(StringBuilder sb, string label, string value, string cls) =>
        sb.AppendLine($"<div class='card'><div class='value {cls}'>{E(value)}</div><div class='label'>{E(label)}</div></div>");

    private static string E(string? text) => WebUtility.HtmlEncode(text ?? "");

    private static string StatusClass(ScanStatus s) => s switch
    {
        ScanStatus.Completed => "green",
        ScanStatus.Cancelled => "yellow",
        ScanStatus.Failed => "red",
        _ => "blue"
    };

    private static string StatusClass(ModuleStatus s) => s switch
    {
        ModuleStatus.Completed => "green",
        ModuleStatus.Failed => "red",
        ModuleStatus.Skipped => "yellow",
        _ => "blue"
    };

    private static string VerdictClass(Verdict v) => v switch
    {
        Verdict.Confirmed => "red",
        Verdict.Suspicious => "yellow",
        Verdict.Informational => "blue",
        _ => "gray"
    };

    private static string SeverityClass(FindingSeverity s) => s switch
    {
        FindingSeverity.Critical or FindingSeverity.High => "red",
        FindingSeverity.Medium => "yellow",
        FindingSeverity.Low => "blue",
        _ => "gray"
    };

    private const string Css = """
:root { --bg:#0f141b; --surface:#161d27; --surface2:#1d2632; --border:#2a3543; --text:#e6edf3; --dim:#8b98a9; --blue:#3b82f6; --green:#22c55e; --yellow:#eab308; --red:#ef4444; --gray:#64748b; }
* { box-sizing:border-box; }
body { margin:0; padding:32px; background:var(--bg); color:var(--text); font:14px/1.55 'Segoe UI',system-ui,sans-serif; }
header { border-bottom:1px solid var(--border); padding-bottom:16px; margin-bottom:24px; }
h1 { font-size:22px; font-weight:600; margin:0 0 8px; }
h2 { font-size:16px; font-weight:600; margin:28px 0 10px; color:var(--text); }
h3 { font-size:14px; margin:0 0 6px; }
.meta { color:var(--dim); font-size:13px; }
.cards { display:flex; flex-wrap:wrap; gap:12px; margin:16px 0; }
.card { background:var(--surface); border:1px solid var(--border); border-radius:10px; padding:14px 18px; min-width:140px; }
.card .value { font-size:24px; font-weight:600; }
.card .label { color:var(--dim); font-size:12px; margin-top:2px; }
table { width:100%; border-collapse:collapse; background:var(--surface); border:1px solid var(--border); border-radius:10px; overflow:hidden; }
th,td { text-align:left; padding:8px 12px; border-bottom:1px solid var(--border); font-size:13px; vertical-align:top; }
th { background:var(--surface2); color:var(--dim); font-weight:600; }
tr:last-child td { border-bottom:none; }
.path { max-width:380px; word-break:break-all; color:var(--dim); font-size:12px; }
code { background:var(--surface2); padding:1px 6px; border-radius:4px; font-size:12px; word-break:break-all; }
.finding { background:var(--surface); border:1px solid var(--border); border-radius:10px; padding:16px; margin:12px 0; }
.tag { font-size:11px; padding:2px 8px; border-radius:999px; vertical-align:middle; }
.note { background:var(--surface); border:1px solid var(--border); border-left:3px solid var(--blue); border-radius:8px; padding:12px 16px; margin:16px 0; }
.note p { margin:4px 0; }
.red { color:var(--red); } .yellow { color:var(--yellow); } .green { color:var(--green); } .blue { color:var(--blue); } .gray { color:var(--gray); }
.dim { color:var(--dim); } .empty { color:var(--dim); font-style:italic; }
details summary { cursor:pointer; color:var(--dim); margin-top:6px; }
footer { margin-top:36px; padding-top:12px; border-top:1px solid var(--border); color:var(--dim); font-size:12px; }
a { color:var(--blue); text-decoration:none; } a:hover { text-decoration:underline; }
""";
}
