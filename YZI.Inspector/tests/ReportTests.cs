using System.Text;
using System.Text.Json;
using YZI.Inspector.Core;
using YZI.Inspector.Domain;
using YZI.Inspector.Reporting;

namespace YZI.Inspector.Tests;

public class ReportTests
{
    private static ScanRunSnapshotLike SampleScan() => new()
    {
        Record = new ScanRecord
        {
            Id = Guid.NewGuid(),
            StartedUtc = new DateTimeOffset(2026, 1, 1, 12, 0, 0, TimeSpan.Zero),
            FinishedUtc = new DateTimeOffset(2026, 1, 1, 12, 5, 0, TimeSpan.Zero),
            Mode = ScanMode.Quick,
            Status = ScanStatus.Completed,
            ConsentObtained = true,
            ConsentUtc = new DateTimeOffset(2026, 1, 1, 11, 59, 0, TimeSpan.Zero),
            AppVersion = "1.0.0-test",
            RulesetVersion = "2026.12.0",
            ObjectsChecked = 42
        },
        Modules =
        {
            new ModuleRecord
            {
                ScanId = Guid.NewGuid(),
                ModuleName = "ProcessesAndDrivers",
                Status = ModuleStatus.Completed,
                ObjectsChecked = 42
            }
        },
        Findings =
        {
            new Finding
            {
                Id = Guid.NewGuid(),
                ScanId = Guid.NewGuid(),
                RuleId = "RA-ANYDESK-001",
                Title = "AnyDesk remote access software",
                Category = RuleCategory.RemoteAccess,
                Severity = FindingSeverity.Medium,
                Confidence = ConfidenceLevel.High,
                Verdict = Verdict.Informational,
                Path = @"C:\Program Files\AnyDesk\AnyDesk.exe",
                Explanation = "Presence indicates remote-access capability only.",
                Source = "test",
                DetectedUtc = new DateTimeOffset(2026, 1, 1, 12, 1, 0, TimeSpan.Zero)
            }
        },
        Limitations = { "Windows history source unavailable — not evidence of cleanliness." }
    };

    private static ReportService Service() => new(new FakeClock(), new CollectingLogger());

    [Fact]
    public void Json_report_round_trips()
    {
        var service = Service();
        var doc = service.BuildDocument(SampleScan(), "1.0.0-test", "2026.12.0");

        var json = new JsonReportWriter().Write(doc);
        var back = new JsonReportWriter().Read(json);

        Assert.NotNull(back);
        Assert.Equal(doc.Scan.Id, back!.Scan.Id);
        Assert.Single(back.Findings);
        Assert.Single(back.Modules);
        Assert.Single(back.Limitations);
        Assert.Equal("2026.12.0", back.RulesetVersion);
    }

    [Fact]
    public void Html_report_encodes_untrusted_text()
    {
        var scan = SampleScan();
        scan.Record.OperatorNote = "<script>alert('xss')</script>";
        var doc = Service().BuildDocument(scan, "1.0.0-test", "2026.12.0");

        var html = new HtmlReportWriter().Write(doc);

        Assert.DoesNotContain("<script>alert", html);
        Assert.Contains("&lt;script&gt;", html);
        Assert.Contains("AnyDesk", html);
    }

    [Fact]
    public void Preview_describes_content_before_any_file_is_written()
    {
        var service = Service();
        var doc = service.BuildDocument(SampleScan(), "1.0.0-test", "2026.12.0");

        var preview = service.Preview(doc, ReportFormat.Json);

        Assert.EndsWith(".json", preview.FileName);
        Assert.True(preview.EstimatedBytes > 0);
        Assert.NotEmpty(preview.CategoryLines);
        Assert.NotEmpty(preview.Limitations);
    }

    [Fact]
    public async Task Export_writes_report_plus_manifest_and_tampering_is_detected()
    {
        var service = Service();
        var doc = service.BuildDocument(SampleScan(), "1.0.0-test", "2026.12.0");

        var path = await service.ExportAsync(doc, ReportFormat.Json);
        var manifest = path + ".manifest.json";

        try
        {
            Assert.True(File.Exists(path));
            Assert.True(File.Exists(manifest));

            Assert.True(ReportService.TryVerifyIntegrity(path, out var hash, out var message), message);
            Assert.Equal(64, hash.Length);

            // Tamper with the report — integrity check must fail.
            var original = await File.ReadAllTextAsync(path);
            await File.WriteAllTextAsync(path, original + " ");

            Assert.False(ReportService.TryVerifyIntegrity(path, out _, out var msg2));
            Assert.False(string.IsNullOrWhiteSpace(msg2));
        }
        finally
        {
            try { File.Delete(path); } catch { }
            try { File.Delete(manifest); } catch { }
        }
    }

    [Fact]
    public async Task Missing_manifest_fails_verification_honestly()
    {
        using var tmp = new TempDir();
        var report = tmp.WriteFile("lonely.json", "{}");

        Assert.False(ReportService.TryVerifyIntegrity(report, out _, out var message));
        Assert.False(string.IsNullOrWhiteSpace(message));
    }
}
