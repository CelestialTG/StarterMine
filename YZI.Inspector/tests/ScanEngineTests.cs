using YZI.Inspector.Core;
using YZI.Inspector.Detection;
using YZI.Inspector.Domain;
using YZI.Inspector.Scanning;

namespace YZI.Inspector.Tests;

internal sealed class FakeModule : IScanModule
{
    private readonly Func<ScanContext, CancellationToken, Task>? _body;

    public FakeModule(string name, Func<ScanContext, CancellationToken, Task>? body = null, params ScanMode[] modes)
    {
        Name = name;
        _body = body;
        Modes = modes.Length == 0 ? new[] { ScanMode.Quick, ScanMode.Extended, ScanMode.RustGameDirectories } : modes;
    }

    public string Name { get; }
    public IReadOnlyCollection<ScanMode> Modes { get; }

    public Task RunAsync(ScanContext context, CancellationToken ct) =>
        _body?.Invoke(context, ct) ?? Task.CompletedTask;
}

internal sealed class DirectProgress : IProgress<ScanProgress>
{
    public List<ScanProgress> Items { get; } = new();
    public void Report(ScanProgress value) { lock (Items) Items.Add(value); }
}

public class ScanEngineTests
{
    private static ScanEngine Build(params IScanModule[] modules)
    {
        var db = TestData.ShippedRules().GetAwaiter().GetResult();
        var engine = new DetectionEngine(db);
        return new ScanEngine(modules, () => engine, new Hashing.NoopHasher(), new FakeClock(), new CollectingLogger());
    }

    private static ScanOptions Opt(ScanMode mode = ScanMode.Quick, bool consent = true) => new()
    {
        Mode = mode,
        ConsentObtained = consent,
        ConsentUtc = new DateTimeOffset(2026, 1, 1, 12, 0, 0, TimeSpan.Zero),
        AppVersion = "test"
    };

    [Fact]
    public async Task Scanning_without_consent_is_refused()
    {
        var engine = Build(new FakeModule("A"));
        await Assert.ThrowsAsync<InvalidOperationException>(() =>
            engine.RunAsync(Opt(consent: false), new ScanControl(), null, CancellationToken.None));
    }

    [Fact]
    public async Task Mode_selects_only_matching_modules()
    {
        var quick = new FakeModule("QuickOnly", null, ScanMode.Quick);
        var extended = new FakeModule("ExtendedOnly", null, ScanMode.Extended);
        var rust = new FakeModule("RustOnly", null, ScanMode.RustGameDirectories);
        var engine = Build(quick, extended, rust);

        var r1 = await engine.RunAsync(Opt(ScanMode.Quick), new ScanControl(), null, CancellationToken.None);
        Assert.Equal(new[] { "QuickOnly" }, r1.Record.ModulesRun);

        var r2 = await engine.RunAsync(Opt(ScanMode.Extended), new ScanControl(), null, CancellationToken.None);
        Assert.Equal(new[] { "ExtendedOnly" }, r2.Record.ModulesRun);

        var r3 = await engine.RunAsync(Opt(ScanMode.RustGameDirectories), new ScanControl(), null, CancellationToken.None);
        Assert.Equal(new[] { "RustOnly" }, r3.Record.ModulesRun);
    }

    [Fact]
    public async Task Failing_module_is_isolated_and_scan_continues()
    {
        var bad = new FakeModule("Bad", (_, _) => throw new InvalidOperationException("boom"),
            ScanMode.Quick);
        var good = new FakeModule("Good", (ctx, _) => { ctx.CountChecked(3); return Task.CompletedTask; },
            ScanMode.Quick);
        var engine = Build(bad, good);

        var result = await engine.RunAsync(Opt(), new ScanControl(), null, CancellationToken.None);

        Assert.Equal(ScanStatus.Completed, result.Record.Status);
        Assert.Equal(ModuleStatus.Failed, result.Modules.Single(m => m.ModuleName == "Bad").Status);
        Assert.Equal(ModuleStatus.Completed, result.Modules.Single(m => m.ModuleName == "Good").Status);
        Assert.Contains(result.Record.Limitations, l => l.Contains("Bad") && l.Contains("boom"));
        Assert.Equal(3, result.Record.ObjectsChecked);
    }

    [Fact]
    public async Task Cancelled_token_stops_before_next_module()
    {
        var a = new FakeModule("A", null, ScanMode.Quick);
        var b = new FakeModule("B", null, ScanMode.Quick);
        var engine = Build(a, b);

        using var cts = new CancellationTokenSource();
        cts.Cancel();

        var result = await engine.RunAsync(Opt(), new ScanControl(), null, cts.Token);
        Assert.Equal(ScanStatus.Cancelled, result.Record.Status);
        Assert.Empty(result.Modules);
    }

    [Fact]
    public async Task Cancel_during_module_marks_it_skipped()
    {
        using var cts = new CancellationTokenSource();
        var cancelling = new FakeModule("Canceller", (_, _) =>
        {
            cts.Cancel();
            throw new OperationCanceledException(cts.Token);
        }, ScanMode.Quick);
        var after = new FakeModule("After", null, ScanMode.Quick);
        var engine = Build(cancelling, after);

        var result = await engine.RunAsync(Opt(), new ScanControl(), null, cts.Token);

        Assert.Equal(ScanStatus.Cancelled, result.Record.Status);
        Assert.Equal(ModuleStatus.Skipped, result.Modules.Single(m => m.ModuleName == "Canceller").Status);
        Assert.DoesNotContain(result.Modules, m => m.ModuleName == "After");
    }

    [Fact]
    public async Task Progress_is_reported_per_module()
    {
        var progress = new DirectProgress();
        var a = new FakeModule("A", null, ScanMode.Quick);
        var engine = Build(a);

        await engine.RunAsync(Opt(), new ScanControl(), progress, CancellationToken.None);

        Assert.NotEmpty(progress.Items);
        Assert.All(progress.Items, p => Assert.Equal("A", p.Module));
    }

    [Fact]
    public async Task ScanControl_pause_blocks_until_resume()
    {
        var control = new ScanControl();
        control.Pause();

        var wait = control.WaitWhilePausedAsync(CancellationToken.None);
        Assert.False(wait.IsCompleted);

        control.Resume();
        await wait.WaitAsync(TimeSpan.FromSeconds(2));
        Assert.True(control.IsPaused == false);
    }
}
