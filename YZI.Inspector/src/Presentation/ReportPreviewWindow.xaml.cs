using System.Windows;
using YZI.Inspector.Reporting;

namespace YZI.Inspector.Presentation;

/// <summary>
/// Confirmation dialog shown before writing a report: file name, size,
/// categories and the honest limitation list. "Export" returns true.
/// </summary>
public partial class ReportPreviewWindow : Window
{
    public ReportPreviewWindow(ReportExportPreview preview)
    {
        InitializeComponent();
        DataContext = new ReportPreviewViewModel(preview);
        ExportButton.Click += (_, _) => DialogResult = true;
    }
}

internal sealed class ReportPreviewViewModel
{
    public ReportPreviewViewModel(ReportExportPreview preview)
    {
        Header = $"Export {preview.Format} report";
        Description = preview.FileName;
        Summary = $"{preview.SizeBytes / 1024.0:F1} KB · {preview.CategoryCounts}";
        Categories = string.Join("\n", preview.CategoryLines);
        Limitations = preview.Limitations.Count > 0
            ? preview.Limitations
            : new[] { "No limitations were recorded for this scan." };
    }

    public string Header { get; }
    public string Description { get; }
    public string Summary { get; }
    public string Categories { get; }
    public IReadOnlyList<string> Limitations { get; }
}
