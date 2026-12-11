using System.Drawing;
using System.Drawing.Drawing2D;
using System.Drawing.Imaging;
using System.Windows.Forms;
using System.Globalization;
using System.Text;
using System.Text.Json;

namespace RustPrinter;

internal sealed class MainForm : Form
{
    private static readonly Color BackgroundColor = Color.FromArgb(17, 18, 19);
    private static readonly Color PanelColor = Color.FromArgb(24, 26, 27);
    private static readonly Color PanelLight = Color.FromArgb(32, 34, 35);
    private static readonly Color BorderColor = Color.FromArgb(54, 57, 58);
    private static readonly Color TextColor = Color.FromArgb(235, 234, 230);
    private static readonly Color MutedColor = Color.FromArgb(148, 150, 145);
    private static readonly Color AccentColor = Color.FromArgb(233, 107, 75);
    private static readonly int[] GridSizes = [32, 64, 96, 128];
    private static readonly Color[] Palette =
    [
        Color.FromArgb(233, 107, 75), Color.FromArgb(244, 185, 66),
        Color.FromArgb(135, 197, 181), Color.FromArgb(108, 145, 194),
        Color.FromArgb(200, 135, 181), Color.FromArgb(241, 233, 216),
        Color.FromArgb(37, 41, 43), Color.FromArgb(243, 244, 242)
    ];

    private int _gridSize = 128;
    private Color?[] _pixels = new Color?[128 * 128];
    private Color _activeColor = Color.FromArgb(233, 107, 75);
    private int _brushSize = 1;
    private bool _showGrid = true;
    private bool _singleColorMode;
    private bool _coverImage;
    private bool _dither = true;
    private bool _syncingMode;
    private bool _updatingHex;
    private bool _strokeActive;
    private bool _strokeChanged;
    private Point _lastStrokeCell;
    private Point? _selectedCell;
    private DrawingTool _activeTool = DrawingTool.Brush;
    private HashSet<int> _strokeTouched = [];
    private readonly List<CanvasSnapshot> _history = [];
    private int _historyIndex = -1;
    private readonly List<string> _activity = [];
    private string _sourceName = "";
    private string? _sourcePath;
    private Bitmap? _sourceImage;
    private bool _isClosing;

    private DrawingSurface? _surface;
    private ComboBox? _gridSizeCombo;
    private ComboBox? _fitCombo;
    private NumericUpDown? _brushSizeInput;
    private CheckBox? _gridCheck;
    private CheckBox? _ditherCheck;
    private RadioButton? _colorModeRadio;
    private RadioButton? _monoModeRadio;
    private Panel? _hexPanel;
    private Panel? _colorPreview;
    private TextBox? _hexInput;
    private Label? _hexError;
    private Label? _monoInfo;
    private Label? _sourceLabel;
    private Label? _statsLabel;
    private Label? _coordinateLabel;
    private Label? _statusLabel;
    private Label? _boardTitle;
    private Button? _placeButton;
    private Button? _undoButton;
    private Button? _redoButton;
    private Button? _clearButton;
    private readonly List<Button> _toolButtons = [];
    private readonly List<Button> _paletteButtons = [];

    private string AutosavePath => Path.Combine(
        Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),
        "RustPrinter", "autosave.json");

    public MainForm()
    {
        Text = "RUST PRINT — пиксельная мастерская";
        StartPosition = FormStartPosition.CenterScreen;
        MinimumSize = new Size(980, 680);
        Size = new Size(1320, 860);
        BackColor = BackgroundColor;
        ForeColor = TextColor;
        Font = new Font("Segoe UI", 9f, FontStyle.Regular, GraphicsUnit.Point);
        KeyPreview = true;

        LoadAutosave();
        BuildInterface();
        SetTool(_activeTool);
        PushHistory();
        RefreshCanvas();
        UpdateDashboard();

        FormClosing += (_, _) =>
        {
            _isClosing = true;
            SaveAutosave();
            _sourceImage?.Dispose();
            _sourceImage = null;
        };
    }

    private void BuildInterface()
    {
        var root = new TableLayoutPanel
        {
            Dock = DockStyle.Fill,
            BackColor = BackgroundColor,
            ColumnCount = 1,
            RowCount = 2,
            Margin = Padding.Empty,
            Padding = Padding.Empty
        };
        root.RowStyles.Add(new RowStyle(SizeType.Absolute, 64));
        root.RowStyles.Add(new RowStyle(SizeType.Percent, 100));
        root.Controls.Add(BuildHeader(), 0, 0);
        root.Controls.Add(BuildWorkspace(), 0, 1);
        Controls.Add(root);
    }

    private Control BuildHeader()
    {
        var header = new Panel { Dock = DockStyle.Fill, BackColor = Color.FromArgb(21, 22, 23), Padding = new Padding(20, 0, 18, 0) };
        var brand = new Label
        {
            Text = "RUST  PRINT",
            AutoSize = true,
            Font = new Font("Segoe UI", 14f, FontStyle.Bold),
            ForeColor = TextColor,
            Location = new Point(20, 18)
        };
        var subtitle = new Label
        {
            Text = "C#  ·  PIXEL WORKSHOP",
            AutoSize = true,
            Font = new Font("Consolas", 8f),
            ForeColor = MutedColor,
            Location = new Point(144, 25)
        };
        _statusLabel = new Label
        {
            Text = "●  Локально · автосохранение",
            AutoSize = true,
            ForeColor = Color.FromArgb(145, 184, 151),
            Font = new Font("Segoe UI", 8.5f),
            Anchor = AnchorStyles.Top | AnchorStyles.Right,
            Location = new Point(Math.Max(250, ClientSize.Width - 410), 25)
        };
        var reportButton = MakeButton("Отчёт", 88, PanelLight, TextColor);
        reportButton.Anchor = AnchorStyles.Top | AnchorStyles.Right;
        reportButton.Location = new Point(Math.Max(350, ClientSize.Width - 250), 15);
        reportButton.Click += (_, _) => ExportReport();
        var exportButton = MakeButton("Скачать PNG", 118, AccentColor, Color.FromArgb(28, 19, 16));
        exportButton.Anchor = AnchorStyles.Top | AnchorStyles.Right;
        exportButton.Location = new Point(Math.Max(450, ClientSize.Width - 150), 15);
        exportButton.Click += (_, _) => ExportPng();

        header.Controls.Add(brand);
        header.Controls.Add(subtitle);
        header.Controls.Add(_statusLabel);
        header.Controls.Add(reportButton);
        header.Controls.Add(exportButton);
        header.Resize += (_, _) =>
        {
            exportButton.Location = new Point(header.ClientSize.Width - exportButton.Width - 18, 15);
            reportButton.Location = new Point(exportButton.Left - reportButton.Width - 8, 15);
            _statusLabel.Location = new Point(reportButton.Left - _statusLabel.Width - 18, 25);
        };
        return header;
    }

    private Control BuildWorkspace()
    {
        var workspace = new TableLayoutPanel
        {
            Dock = DockStyle.Fill,
            ColumnCount = 2,
            RowCount = 1,
            BackColor = BackgroundColor,
            Margin = Padding.Empty,
            Padding = Padding.Empty
        };
        workspace.ColumnStyles.Add(new ColumnStyle(SizeType.Absolute, 320));
        workspace.ColumnStyles.Add(new ColumnStyle(SizeType.Percent, 100));
        workspace.Controls.Add(BuildSidebar(), 0, 0);
        workspace.Controls.Add(BuildBoard(), 1, 0);
        return workspace;
    }

    private Control BuildSidebar()
    {
        var sidebar = new Panel { Dock = DockStyle.Fill, BackColor = PanelColor, Padding = Padding.Empty, AutoScroll = true };
        var flow = new FlowLayoutPanel
        {
            Dock = DockStyle.Fill,
            AutoScroll = true,
            WrapContents = false,
            FlowDirection = FlowDirection.TopDown,
            BackColor = PanelColor,
            Padding = new Padding(14, 12, 14, 18),
            Margin = Padding.Empty
        };
        const int width = 270;

        flow.Controls.Add(SectionLabel("A  /  ИЗОБРАЖЕНИЕ", width));
        var importButton = MakeButton("＋   Загрузить картинку   ·   Ctrl+V", width, Color.FromArgb(42, 34, 31), Color.FromArgb(240, 160, 129));
        importButton.Height = 42;
        importButton.Click += (_, _) => OpenImageFile();
        flow.Controls.Add(importButton);
        _sourceLabel = MakeHintLabel(_sourceName.Length > 0 ? $"Источник: {_sourceName}" : "PNG, JPG, WEBP · перетащите на поле", width, 31);
        flow.Controls.Add(_sourceLabel);

        flow.Controls.Add(SectionLabel("B  /  КВАДРАТНОЕ ПОЛЕ", width));
        _gridSizeCombo = MakeCombo(width);
        _gridSizeCombo.Items.AddRange(["32 × 32  ·  быстро", "64 × 64  ·  обычно", "96 × 96  ·  детально", "128 × 128  ·  максимум"]);
        _gridSizeCombo.SelectedIndex = Array.IndexOf(GridSizes, _gridSize);
        _gridSizeCombo.SelectedIndexChanged += (_, _) => OnGridSizeChanged();
        flow.Controls.Add(_gridSizeCombo);
        _fitCombo = MakeCombo(width);
        _fitCombo.Items.AddRange(["Вписать целиком", "Заполнить и обрезать"]);
        _fitCombo.SelectedIndex = _coverImage ? 1 : 0;
        _fitCombo.SelectedIndexChanged += (_, _) => OnFitModeChanged();
        flow.Controls.Add(_fitCombo);
        _ditherCheck = new CheckBox
        {
            Text = "Сохранить полутона (моно)",
            Checked = _dither,
            AutoSize = true,
            ForeColor = MutedColor,
            BackColor = PanelColor,
            Font = new Font("Segoe UI", 8f),
            Margin = new Padding(0, 2, 0, 5)
        };
        _ditherCheck.CheckedChanged += (_, _) =>
        {
            _dither = _ditherCheck.Checked;
            if (_singleColorMode && _sourceImage is not null) ProcessSourceImage();
            SaveAutosave();
        };
        flow.Controls.Add(_ditherCheck);

        flow.Controls.Add(SectionLabel("C  /  ИНСТРУМЕНТЫ", width));
        var toolPanel = new FlowLayoutPanel
        {
            Width = width,
            Height = 54,
            WrapContents = false,
            FlowDirection = FlowDirection.LeftToRight,
            BackColor = PanelColor,
            Margin = new Padding(0, 0, 0, 6)
        };
        AddToolButton(toolPanel, "Кисть", DrawingTool.Brush);
        AddToolButton(toolPanel, "Точка", DrawingTool.Pick);
        AddToolButton(toolPanel, "Заливка", DrawingTool.Fill);
        AddToolButton(toolPanel, "Ластик", DrawingTool.Eraser);
        flow.Controls.Add(toolPanel);

        var brushRow = new FlowLayoutPanel
        {
            Width = width,
            Height = 35,
            WrapContents = false,
            FlowDirection = FlowDirection.LeftToRight,
            BackColor = PanelColor,
            Margin = new Padding(0, 2, 0, 5)
        };
        brushRow.Controls.Add(MakeSmallLabel("Квадратная кисть", 136, 30));
        _brushSizeInput = new NumericUpDown
        {
            Minimum = 1,
            Maximum = 12,
            Value = _brushSize,
            Width = 72,
            Height = 28,
            BackColor = PanelLight,
            ForeColor = TextColor,
            BorderStyle = BorderStyle.FixedSingle,
            Font = new Font("Consolas", 9f),
            Margin = new Padding(4, 0, 0, 0)
        };
        _brushSizeInput.ValueChanged += (_, _) =>
        {
            _brushSize = (int)_brushSizeInput.Value;
            RefreshCanvas();
            SaveAutosave();
        };
        brushRow.Controls.Add(_brushSizeInput);
        flow.Controls.Add(brushRow);

        flow.Controls.Add(SectionLabel("D  /  ЦВЕТ", width));
        var modePanel = new FlowLayoutPanel
        {
            Width = width,
            Height = 32,
            WrapContents = false,
            FlowDirection = FlowDirection.LeftToRight,
            BackColor = PanelColor,
            Margin = new Padding(0, 0, 0, 6)
        };
        _colorModeRadio = MakeRadio("Цветной", !_singleColorMode);
        _monoModeRadio = MakeRadio("Один цвет · без HEX", _singleColorMode);
        _colorModeRadio.CheckedChanged += (_, _) => { if (_colorModeRadio.Checked && !_syncingMode) SwitchColorMode(false); };
        _monoModeRadio.CheckedChanged += (_, _) => { if (_monoModeRadio.Checked && !_syncingMode) SwitchColorMode(true); };
        modePanel.Controls.Add(_colorModeRadio);
        modePanel.Controls.Add(_monoModeRadio);
        flow.Controls.Add(modePanel);

        _hexPanel = new Panel { Width = width, Height = 72, BackColor = PanelColor, Margin = new Padding(0, 0, 0, 2), Visible = !_singleColorMode };
        var hexLabel = MakeSmallLabel("HEX-КОД  ·  ВВОД БЕЗ #", 190, 17);
        hexLabel.Location = new Point(0, 0);
        _hexInput = new TextBox
        {
            Location = new Point(0, 20),
            Width = 142,
            Height = 27,
            MaxLength = 6,
            Text = RgbHex(_activeColor),
            BackColor = Color.FromArgb(32, 34, 35),
            ForeColor = TextColor,
            BorderStyle = BorderStyle.FixedSingle,
            Font = new Font("Consolas", 10f),
            CharacterCasing = CharacterCasing.Upper
        };
        _hexInput.TextChanged += (_, _) => OnHexChanged();
        _hexInput.KeyDown += (_, e) =>
        {
            if (e.KeyCode == Keys.Enter)
            {
                ApplyHex();
                e.SuppressKeyPress = true;
            }
        };
        var applyHexButton = MakeButton("OK", 48, Color.FromArgb(55, 38, 31), Color.FromArgb(240, 160, 129));
        applyHexButton.Location = new Point(150, 19);
        applyHexButton.Height = 28;
        applyHexButton.Click += (_, _) => ApplyHex();
        _colorPreview = new Panel { Location = new Point(211, 20), Size = new Size(34, 26), BackColor = _activeColor, BorderStyle = BorderStyle.FixedSingle };
        _hexError = MakeHintLabel("", width, 18);
        _hexError.Location = new Point(0, 51);
        _hexPanel.Controls.Add(hexLabel);
        _hexPanel.Controls.Add(_hexInput);
        _hexPanel.Controls.Add(applyHexButton);
        _hexPanel.Controls.Add(_colorPreview);
        _hexPanel.Controls.Add(_hexError);
        flow.Controls.Add(_hexPanel);

        _monoInfo = new Label
        {
            Text = "●  ОДИН ЦВЕТ\nВыбери оттенок ниже — HEX не нужен",
            Width = width,
            Height = 42,
            ForeColor = Color.FromArgb(235, 160, 128),
            BackColor = Color.FromArgb(43, 32, 28),
            Padding = new Padding(8, 6, 6, 4),
            Font = new Font("Segoe UI", 8.2f),
            Margin = new Padding(0, 0, 0, 5),
            Visible = _singleColorMode
        };
        flow.Controls.Add(_monoInfo);

        flow.Controls.Add(SectionLabel("ГОТОВЫЕ ЦВЕТА", width));
        var palettePanel = new FlowLayoutPanel
        {
            Width = width,
            Height = 64,
            WrapContents = true,
            FlowDirection = FlowDirection.LeftToRight,
            BackColor = PanelColor,
            Margin = new Padding(0, 0, 0, 4)
        };
        foreach (Color color in Palette)
        {
            var swatch = new Button
            {
                Width = 25,
                Height = 25,
                BackColor = color,
                Tag = color,
                FlatStyle = FlatStyle.Flat,
                Margin = new Padding(3),
                Cursor = Cursors.Hand,
                TabStop = true
            };
            swatch.FlatAppearance.BorderSize = 1;
            swatch.FlatAppearance.BorderColor = BorderColor;
            swatch.Click += (_, _) => SetActiveColor((Color)swatch.Tag, true);
            _paletteButtons.Add(swatch);
            palettePanel.Controls.Add(swatch);
        }
        flow.Controls.Add(palettePanel);

        _gridCheck = new CheckBox
        {
            Text = "Показывать сетку",
            Checked = _showGrid,
            AutoSize = true,
            ForeColor = MutedColor,
            BackColor = PanelColor,
            Font = new Font("Segoe UI", 8.5f),
            Margin = new Padding(0, 3, 0, 7)
        };
        _gridCheck.CheckedChanged += (_, _) => { _showGrid = _gridCheck.Checked; RefreshCanvas(); SaveAutosave(); };
        flow.Controls.Add(_gridCheck);

        var actions = new FlowLayoutPanel
        {
            Width = width,
            Height = 36,
            WrapContents = false,
            FlowDirection = FlowDirection.LeftToRight,
            BackColor = PanelColor,
            Margin = new Padding(0, 4, 0, 5)
        };
        _undoButton = MakeButton("← Назад", 78, PanelLight, TextColor);
        _redoButton = MakeButton("Вперёд →", 78, PanelLight, TextColor);
        _clearButton = MakeButton("Очистить", 83, Color.FromArgb(45, 34, 32), Color.FromArgb(225, 145, 126));
        _undoButton.Click += (_, _) => Undo();
        _redoButton.Click += (_, _) => Redo();
        _clearButton.Click += (_, _) => ClearCanvas();
        actions.Controls.Add(_undoButton);
        actions.Controls.Add(_redoButton);
        actions.Controls.Add(_clearButton);
        flow.Controls.Add(actions);

        _statsLabel = MakeHintLabel("0 пикселей  ·  0 цветов  ·  0%", width, 24);
        flow.Controls.Add(_statsLabel);
        sidebar.Controls.Add(flow);
        return sidebar;
    }

    private Control BuildBoard()
    {
        var board = new TableLayoutPanel
        {
            Dock = DockStyle.Fill,
            ColumnCount = 1,
            RowCount = 3,
            BackColor = BackgroundColor,
            Margin = Padding.Empty,
            Padding = Padding.Empty
        };
        board.RowStyles.Add(new RowStyle(SizeType.Absolute, 54));
        board.RowStyles.Add(new RowStyle(SizeType.Percent, 100));
        board.RowStyles.Add(new RowStyle(SizeType.Absolute, 46));

        var top = new Panel { Dock = DockStyle.Fill, BackColor = Color.FromArgb(21, 22, 23), Padding = new Padding(18, 0, 16, 0) };
        _boardTitle = new Label
        {
            Text = $"ПИКСЕЛЬНОЕ ПОЛЕ     {_gridSize} × {_gridSize}",
            AutoSize = true,
            ForeColor = TextColor,
            Font = new Font("Segoe UI", 10f, FontStyle.Bold),
            Location = new Point(18, 18)
        };
        var gridCheck = new CheckBox
        {
            Text = "Сетка",
            Checked = _showGrid,
            AutoSize = true,
            ForeColor = MutedColor,
            Font = new Font("Segoe UI", 8.5f),
            Anchor = AnchorStyles.Top | AnchorStyles.Right,
            Location = new Point(500, 19)
        };
        gridCheck.CheckedChanged += (_, _) =>
        {
            _showGrid = gridCheck.Checked;
            if (_gridCheck is not null) _gridCheck.Checked = _showGrid;
            RefreshCanvas();
            SaveAutosave();
        };
        if (_gridCheck is not null)
            _gridCheck.CheckedChanged += (_, _) => { if (gridCheck.Checked != _gridCheck.Checked) gridCheck.Checked = _gridCheck.Checked; };
        top.Controls.Add(_boardTitle);
        top.Controls.Add(gridCheck);
        top.Resize += (_, _) => gridCheck.Location = new Point(top.ClientSize.Width - gridCheck.Width - 18, 19);

        _surface = new DrawingSurface
        {
            Dock = DockStyle.Fill,
            Margin = Padding.Empty,
            GridSize = _gridSize,
            ShowGrid = _showGrid,
            BrushSize = _brushSize,
            ActiveColor = _activeColor,
            ActiveTool = _activeTool,
            PixelAt = GetPixel
        };
        _surface.CellPointerDown += OnCanvasPointerDown;
        _surface.CellPointerDrag += OnCanvasPointerDrag;
        _surface.StrokeFinished += OnCanvasStrokeFinished;
        _surface.CellHovered += OnCellHovered;
        _surface.PointerLeftSurface += OnCanvasPointerLeft;
        _surface.AllowDrop = true;
        _surface.DragEnter += OnCanvasDragEnter;
        _surface.DragDrop += OnCanvasDragDrop;

        var footer = new Panel { Dock = DockStyle.Fill, BackColor = Color.FromArgb(21, 22, 23), Padding = new Padding(16, 0, 16, 0) };
        _coordinateLabel = new Label
        {
            Text = "Выбери точку или начни рисовать",
            AutoSize = true,
            ForeColor = Color.FromArgb(177, 178, 173),
            Font = new Font("Consolas", 8.5f),
            Location = new Point(16, 16)
        };
        _placeButton = MakeButton("Поставить квадрат", 142, Color.FromArgb(48, 34, 28), Color.FromArgb(235, 160, 129));
        _placeButton.Enabled = _selectedCell.HasValue;
        _placeButton.Anchor = AnchorStyles.Top | AnchorStyles.Right;
        _placeButton.Location = new Point(500, 7);
        _placeButton.Height = 31;
        _placeButton.Click += (_, _) => PlaceSquareAtSelectedPoint();
        footer.Controls.Add(_coordinateLabel);
        footer.Controls.Add(_placeButton);
        footer.Resize += (_, _) => _placeButton.Location = new Point(footer.ClientSize.Width - _placeButton.Width - 14, 7);

        board.Controls.Add(top, 0, 0);
        board.Controls.Add(_surface, 0, 1);
        board.Controls.Add(footer, 0, 2);
        return board;
    }

    private void AddToolButton(FlowLayoutPanel panel, string text, DrawingTool tool)
    {
        var button = MakeButton(text, 62, PanelLight, MutedColor);
        button.Height = 43;
        button.Margin = new Padding(0, 0, 5, 0);
        button.Tag = tool;
        button.Click += (_, _) => SetTool(tool);
        _toolButtons.Add(button);
        panel.Controls.Add(button);
    }

    private static Label SectionLabel(string text, int width) => new()
    {
        Text = text,
        Width = width,
        Height = 22,
        ForeColor = Color.FromArgb(228, 144, 113),
        Font = new Font("Consolas", 8.5f, FontStyle.Bold),
        TextAlign = ContentAlignment.MiddleLeft,
        Margin = new Padding(0, 8, 0, 4)
    };

    private static Label MakeSmallLabel(string text, int width, int height) => new()
    {
        Text = text,
        Width = width,
        Height = height,
        ForeColor = MutedColor,
        Font = new Font("Segoe UI", 8f),
        TextAlign = ContentAlignment.MiddleLeft,
        Margin = Padding.Empty
    };

    private static Label MakeHintLabel(string text, int width, int height) => new()
    {
        Text = text,
        Width = width,
        Height = height,
        ForeColor = MutedColor,
        Font = new Font("Segoe UI", 7.8f),
        TextAlign = ContentAlignment.MiddleLeft,
        Margin = new Padding(0, 0, 0, 5)
    };

    private static Button MakeButton(string text, int width, Color backColor, Color foreColor)
    {
        var button = new Button
        {
            Text = text,
            Width = width,
            Height = 34,
            BackColor = backColor,
            ForeColor = foreColor,
            FlatStyle = FlatStyle.Flat,
            Font = new Font("Segoe UI", 8.5f, FontStyle.Bold),
            Cursor = Cursors.Hand,
            UseVisualStyleBackColor = false,
            Margin = new Padding(0, 0, 6, 0)
        };
        button.FlatAppearance.BorderColor = BorderColor;
        button.FlatAppearance.BorderSize = 1;
        button.FlatAppearance.MouseOverBackColor = Color.FromArgb(Math.Min(255, backColor.R + 12), Math.Min(255, backColor.G + 12), Math.Min(255, backColor.B + 12));
        return button;
    }

    private static ComboBox MakeCombo(int width)
    {
        return new ComboBox
        {
            Width = width,
            Height = 31,
            DropDownStyle = ComboBoxStyle.DropDownList,
            BackColor = PanelLight,
            ForeColor = TextColor,
            FlatStyle = FlatStyle.Flat,
            Font = new Font("Segoe UI", 8.5f),
            Margin = new Padding(0, 0, 0, 5)
        };
    }

    private static RadioButton MakeRadio(string text, bool isChecked) => new()
    {
        Text = text,
        Checked = isChecked,
        AutoSize = true,
        ForeColor = TextColor,
        BackColor = PanelColor,
        Font = new Font("Segoe UI", 8f),
        Margin = new Padding(0, 4, 12, 0),
        Cursor = Cursors.Hand
    };

    private Color? GetPixel(int x, int y)
    {
        int index = y * _gridSize + x;
        return index >= 0 && index < _pixels.Length ? _pixels[index] : null;
    }

    private void RefreshCanvas()
    {
        if (_surface is null) return;
        _surface.GridSize = _gridSize;
        _surface.BrushSize = _brushSize;
        _surface.ShowGrid = _showGrid;
        _surface.ActiveColor = _activeColor;
        _surface.ActiveTool = _activeTool;
        _surface.SelectedCell = _selectedCell;
        _surface.Invalidate();
        if (_boardTitle is not null) _boardTitle.Text = $"ПИКСЕЛЬНОЕ ПОЛЕ     {_gridSize} × {_gridSize}";
    }

    private void UpdateDashboard()
    {
        int filled = 0;
        var colors = new HashSet<int>();
        foreach (Color? pixel in _pixels)
        {
            if (pixel is not Color color || color.A == 0) continue;
            filled++;
            colors.Add(color.ToArgb());
        }
        int total = _gridSize * _gridSize;
        int percent = total == 0 ? 0 : (int)Math.Round(filled * 100d / total);
        if (_statsLabel is not null) _statsLabel.Text = $"{filled:N0} пикс.  ·  {colors.Count} цветов  ·  {percent}%";
        if (_statusLabel is not null) _statusLabel.Text = "●  Локально · автосохранение";
        if (_undoButton is not null) _undoButton.Enabled = _historyIndex > 0;
        if (_redoButton is not null) _redoButton.Enabled = _historyIndex >= 0 && _historyIndex < _history.Count - 1;
        if (_placeButton is not null) _placeButton.Enabled = _selectedCell.HasValue;
        RefreshCanvas();
    }

    private void SetTool(DrawingTool tool)
    {
        _activeTool = tool;
        for (int i = 0; i < _toolButtons.Count; i++)
        {
            bool active = (DrawingTool)_toolButtons[i].Tag! == tool;
            _toolButtons[i].BackColor = active ? Color.FromArgb(55, 37, 31) : PanelLight;
            _toolButtons[i].ForeColor = active ? Color.FromArgb(240, 157, 126) : MutedColor;
            _toolButtons[i].FlatAppearance.BorderColor = active ? Color.FromArgb(128, 77, 58) : BorderColor;
        }
        if (_coordinateLabel is not null && !_selectedCell.HasValue)
            _coordinateLabel.Text = tool == DrawingTool.Pick ? "Нажми на поле, чтобы выбрать точку" : "Выбери точку или начни рисовать";
        RefreshCanvas();
    }

    private void SetColorMode(bool mono)
    {
        if (_singleColorMode == mono) return;
        _singleColorMode = mono;
        _syncingMode = true;
        if (_colorModeRadio is not null) _colorModeRadio.Checked = !mono;
        if (_monoModeRadio is not null) _monoModeRadio.Checked = mono;
        _syncingMode = false;
        if (_hexPanel is not null) _hexPanel.Visible = !mono;
        if (_monoInfo is not null) _monoInfo.Visible = mono;
        RecordActivity(mono ? "Включён режим одного цвета" : "Включён цветной режим");
        if (_sourceImage is not null)
            ProcessSourceImage();
        else if (mono)
            RecolorExistingPixels(_activeColor);
        UpdateDashboard();
        SaveAutosave();
    }

    private void SetActiveColor(Color color, bool updateHex)
    {
        _activeColor = Color.FromArgb(255, color.R, color.G, color.B);
        if (updateHex && _hexInput is not null)
        {
            _updatingHex = true;
            _hexInput.Text = RgbHex(_activeColor);
            _updatingHex = false;
        }
        if (_colorPreview is not null) _colorPreview.BackColor = _activeColor;
        UpdatePaletteSelection();
        if (_singleColorMode) RecolorExistingPixels(_activeColor);
        RefreshCanvas();
        SaveAutosave();
    }

    private void UpdatePaletteSelection()
    {
        foreach (Button button in _paletteButtons)
        {
            Color color = (Color)button.Tag!;
            bool selected = color.ToArgb() == _activeColor.ToArgb();
            button.FlatAppearance.BorderColor = selected ? Color.FromArgb(246, 139, 105) : BorderColor;
            button.FlatAppearance.BorderSize = selected ? 2 : 1;
        }
    }

    private void OnHexChanged()
    {
        if (_updatingHex || _hexInput is null) return;
        string cleaned = new(_hexInput.Text.Where(Uri.IsHexDigit).Take(6).ToArray());
        if (!string.Equals(cleaned, _hexInput.Text, StringComparison.Ordinal))
        {
            int caret = _hexInput.SelectionStart;
            _updatingHex = true;
            _hexInput.Text = cleaned.ToUpperInvariant();
            _hexInput.SelectionStart = Math.Min(caret, _hexInput.TextLength);
            _updatingHex = false;
        }
        if (_hexError is not null) _hexError.Text = "";
        if (cleaned.Length == 6 && TryParseHex(cleaned, out Color color)) SetActiveColor(color, false);
    }

    private void ApplyHex()
    {
        if (_hexInput is not null && TryParseHex(_hexInput.Text, out Color color))
        {
            if (_hexError is not null) _hexError.Text = "";
            SetActiveColor(color, true);
        }
        else
        {
            if (_hexError is not null) _hexError.Text = "Нужно 3 или 6 символов: 0–9, A–F.";
            _hexInput?.Focus();
        }
    }

    private static bool TryParseHex(string value, out Color color)
    {
        string hex = value.Trim().TrimStart('#');
        if (hex.Length == 3) hex = string.Concat(hex.Select(c => new string(c, 2)));
        if (hex.Length == 6 && hex.All(Uri.IsHexDigit))
        {
            color = Color.FromArgb(
                int.Parse(hex[..2], NumberStyles.HexNumber, CultureInfo.InvariantCulture),
                int.Parse(hex.Substring(2, 2), NumberStyles.HexNumber, CultureInfo.InvariantCulture),
                int.Parse(hex.Substring(4, 2), NumberStyles.HexNumber, CultureInfo.InvariantCulture));
            return true;
        }
        color = Color.Empty;
        return false;
    }

    private static string RgbHex(Color color) => $"{color.R:X2}{color.G:X2}{color.B:X2}";

    private void OpenImageFile()
    {
        using var dialog = new OpenFileDialog
        {
            Title = "Выберите картинку для переноса на пиксельное поле",
            Filter = "Изображения|*.png;*.jpg;*.jpeg;*.bmp;*.gif;*.tif;*.tiff|Все файлы|*.*",
            Multiselect = false
        };
        if (dialog.ShowDialog(this) != DialogResult.OK) return;
        try
        {
            using var loaded = new Bitmap(dialog.FileName);
            ReplaceSourceImage(new Bitmap(loaded), dialog.FileName, Path.GetFileName(dialog.FileName));
            ProcessSourceImage();
        }
        catch (Exception ex)
        {
            MessageBox.Show(this, $"Не удалось открыть изображение.\n\n{ex.Message}", "RUST PRINT", MessageBoxButtons.OK, MessageBoxIcon.Error);
        }
    }

    private void ReplaceSourceImage(Bitmap image, string? path, string name)
    {
        _sourceImage?.Dispose();
        _sourceImage = image;
        _sourcePath = path;
        _sourceName = name;
        if (_sourceLabel is not null) _sourceLabel.Text = $"Источник: {name}";
    }

    private void ProcessSourceImage()
    {
        if (_sourceImage is null) return;
        using var sampled = new Bitmap(_gridSize, _gridSize, PixelFormat.Format32bppArgb);
        using (Graphics graphics = Graphics.FromImage(sampled))
        {
            graphics.Clear(Color.Transparent);
            graphics.CompositingMode = CompositingMode.SourceCopy;
            graphics.CompositingQuality = CompositingQuality.HighQuality;
            graphics.InterpolationMode = InterpolationMode.HighQualityBicubic;
            graphics.PixelOffsetMode = PixelOffsetMode.HighQuality;

            float sourceWidth = _sourceImage.Width;
            float sourceHeight = _sourceImage.Height;
            if (_coverImage)
            {
                float scale = Math.Max(_gridSize / sourceWidth, _gridSize / sourceHeight);
                float cropWidth = _gridSize / scale;
                float cropHeight = _gridSize / scale;
                float cropX = (sourceWidth - cropWidth) / 2f;
                float cropY = (sourceHeight - cropHeight) / 2f;
                graphics.DrawImage(_sourceImage, new Rectangle(0, 0, _gridSize, _gridSize), cropX, cropY, cropWidth, cropHeight, GraphicsUnit.Pixel);
            }
            else
            {
                float scale = Math.Min(_gridSize / sourceWidth, _gridSize / sourceHeight);
                float width = sourceWidth * scale;
                float height = sourceHeight * scale;
                var destination = new RectangleF((_gridSize - width) / 2f, (_gridSize - height) / 2f, width, height);
                graphics.DrawImage(_sourceImage, destination);
            }
        }

        var samples = new Color[_gridSize * _gridSize];
        for (int y = 0; y < _gridSize; y++)
            for (int x = 0; x < _gridSize; x++)
                samples[y * _gridSize + x] = sampled.GetPixel(x, y);

        _pixels = _singleColorMode ? ConvertToSingleColor(samples) : ConvertToColorPixels(samples);
        _selectedCell = null;
        PushHistory();
        string fit = _coverImage ? "обрезка" : "вписано целиком";
        string mode = _singleColorMode ? $"1 цвет · {RgbHex(_activeColor)} · {( _dither ? "дизеринг" : "порог" )}" : "полноцветный перенос";
        RecordActivity($"Картинка «{_sourceName}» · {_sourceImage.Width}×{_sourceImage.Height} → {_gridSize}×{_gridSize} · {fit} · {mode}");
        UpdateDashboard();
        SaveAutosave();
    }

    private Color?[] ConvertToColorPixels(Color[] samples)
    {
        var result = new Color?[samples.Length];
        for (int i = 0; i < samples.Length; i++)
            if (samples[i].A >= 8) result[i] = samples[i];
        return result;
    }

    private Color?[] ConvertToSingleColor(Color[] samples)
    {
        int total = samples.Length;
        var grayscale = new float[total];
        var output = new Color?[total];
        for (int i = 0; i < total; i++)
        {
            Color color = samples[i];
            if (color.A < 8)
            {
                grayscale[i] = 255;
                continue;
            }
            float luminance = color.R * 0.2126f + color.G * 0.7152f + color.B * 0.0722f;
            float opacity = color.A / 255f;
            grayscale[i] = luminance * opacity + 255f * (1f - opacity);
        }

        for (int y = 0; y < _gridSize; y++)
        {
            for (int x = 0; x < _gridSize; x++)
            {
                int index = y * _gridSize + x;
                if (samples[index].A < 8) continue;
                float value = Math.Clamp(grayscale[index], 0f, 255f);
                bool ink = value < 128f;
                if (ink) output[index] = _activeColor;
                if (!_dither) continue;
                float error = value - (ink ? 0f : 255f);
                void Spread(int next, float factor)
                {
                    if (next >= 0 && next < total && samples[next].A >= 8)
                        grayscale[next] += error * factor;
                }
                if (x + 1 < _gridSize) Spread(index + 1, 7f / 16f);
                if (y + 1 < _gridSize)
                {
                    if (x > 0) Spread(index + _gridSize - 1, 3f / 16f);
                    Spread(index + _gridSize, 5f / 16f);
                    if (x + 1 < _gridSize) Spread(index + _gridSize + 1, 1f / 16f);
                }
            }
        }
        return output;
    }

    private void OnGridSizeChanged()
    {
        if (_gridSizeCombo is null || _gridSizeCombo.SelectedIndex < 0) return;
        int next = GridSizes[_gridSizeCombo.SelectedIndex];
        if (next == _gridSize) return;
        int previous = _gridSize;
        if (_sourceImage is not null)
        {
            _gridSize = next;
            ProcessSourceImage();
        }
        else
        {
            var resized = new Color?[next * next];
            for (int y = 0; y < next; y++)
            {
                int oldY = Math.Min(previous - 1, (int)((y + 0.5) * previous / next));
                for (int x = 0; x < next; x++)
                {
                    int oldX = Math.Min(previous - 1, (int)((x + 0.5) * previous / next));
                    resized[y * next + x] = _pixels[oldY * previous + oldX];
                }
            }
            _gridSize = next;
            _pixels = resized;
            if (_selectedCell is Point point)
                _selectedCell = new Point(Math.Min(next - 1, (int)((point.X + 0.5) * next / previous)), Math.Min(next - 1, (int)((point.Y + 0.5) * next / previous)));
            PushHistory();
            RecordActivity($"Размер сетки изменён: {previous}×{previous} → {next}×{next}");
            UpdateDashboard();
            SaveAutosave();
        }
    }

    private void OnFitModeChanged()
    {
        _coverImage = _fitCombo?.SelectedIndex == 1;
        if (_sourceImage is not null) ProcessSourceImage();
        else SaveAutosave();
    }

    private void OnCanvasPointerDown(int x, int y)
    {
        if (_activeTool == DrawingTool.Pick)
        {
            _selectedCell = new Point(x, y);
            RecordActivity($"Выбрана точка X {x + 1}, Y {y + 1}");
            UpdateCoordinateLabel(x, y);
            RefreshCanvas();
            return;
        }
        if (_activeTool == DrawingTool.Fill)
        {
            FloodFill(x, y);
            return;
        }
        _strokeActive = true;
        _strokeChanged = false;
        _strokeTouched = [];
        _lastStrokeCell = new Point(x, y);
        DrawSquare(x, y, _activeTool == DrawingTool.Eraser ? null : _activeColor);
    }

    private void OnCanvasPointerDrag(int x, int y)
    {
        if (!_strokeActive) return;
        var next = new Point(x, y);
        DrawLine(_lastStrokeCell, next, _activeTool == DrawingTool.Eraser ? null : _activeColor);
        _lastStrokeCell = next;
        RefreshCanvas();
    }

    private void OnCanvasStrokeFinished()
    {
        if (!_strokeActive) return;
        _strokeActive = false;
        if (_strokeChanged)
        {
            PushHistory();
            string action = _activeTool == DrawingTool.Eraser
                ? $"Стерто {_strokeTouched.Count} пикс."
                : $"Нарисовано {_strokeTouched.Count} пикс. · {RgbHex(_activeColor)}";
            RecordActivity(action);
            UpdateDashboard();
            SaveAutosave();
        }
        _strokeChanged = false;
        _strokeTouched.Clear();
    }

    private void OnCellHovered(int x, int y) => UpdateCoordinateLabel(x, y);

    private void OnCanvasPointerLeft()
    {
        if (_coordinateLabel is not null)
        {
            if (_selectedCell is Point selected) UpdateCoordinateLabel(selected.X, selected.Y);
            else _coordinateLabel.Text = _activeTool == DrawingTool.Pick ? "Нажми на поле, чтобы выбрать точку" : "Выбери точку или начни рисовать";
        }
    }

    private void UpdateCoordinateLabel(int x, int y)
    {
        if (_coordinateLabel is not null) _coordinateLabel.Text = $"X {x + 1:00}  ·  Y {y + 1:00}";
    }

    private void DrawSquare(int centerX, int centerY, Color? color)
    {
        int offset = (_brushSize - 1) / 2;
        for (int y = centerY - offset; y < centerY - offset + _brushSize; y++)
            for (int x = centerX - offset; x < centerX - offset + _brushSize; x++)
                SetPixel(x, y, color);
        RefreshCanvas();
    }

    private void DrawLine(Point from, Point to, Color? color)
    {
        int x0 = from.X, y0 = from.Y;
        int dx = Math.Abs(to.X - x0), sx = x0 < to.X ? 1 : -1;
        int dy = -Math.Abs(to.Y - y0), sy = y0 < to.Y ? 1 : -1;
        int error = dx + dy;
        while (true)
        {
            DrawSquare(x0, y0, color);
            if (x0 == to.X && y0 == to.Y) break;
            int twice = 2 * error;
            if (twice >= dy) { error += dy; x0 += sx; }
            if (twice <= dx) { error += dx; y0 += sy; }
        }
    }

    private bool SetPixel(int x, int y, Color? color)
    {
        if (x < 0 || y < 0 || x >= _gridSize || y >= _gridSize) return false;
        int index = y * _gridSize + x;
        if (SamePixel(_pixels[index], color)) return false;
        _pixels[index] = color;
        _strokeTouched.Add(index);
        _strokeChanged = true;
        return true;
    }

    private void FloodFill(int startX, int startY)
    {
        int start = startY * _gridSize + startX;
        Color? target = _pixels[start];
        Color? replacement = _activeColor;
        if (SamePixel(target, replacement)) return;
        var queue = new Queue<int>();
        queue.Enqueue(start);
        _pixels[start] = replacement;
        int changed = 0;
        while (queue.Count > 0)
        {
            int index = queue.Dequeue();
            changed++;
            int x = index % _gridSize;
            int y = index / _gridSize;
            Check(index - 1, x > 0);
            Check(index + 1, x + 1 < _gridSize);
            Check(index - _gridSize, y > 0);
            Check(index + _gridSize, y + 1 < _gridSize);
        }

        void Check(int neighbor, bool inside)
        {
            if (!inside || neighbor < 0 || neighbor >= _pixels.Length || !SamePixel(_pixels[neighbor], target)) return;
            _pixels[neighbor] = replacement;
            queue.Enqueue(neighbor);
        }

        PushHistory();
        RecordActivity($"Залито {changed} пикс. · {RgbHex(_activeColor)}");
        UpdateDashboard();
        SaveAutosave();
    }

    private void PlaceSquareAtSelectedPoint()
    {
        if (_selectedCell is not Point point) return;
        _strokeTouched = [];
        _strokeChanged = false;
        DrawSquare(point.X, point.Y, _activeColor);
        if (!_strokeChanged) return;
        PushHistory();
        RecordActivity($"Поставлен квадрат {_brushSize}×{_brushSize} в X {point.X + 1}, Y {point.Y + 1}");
        UpdateDashboard();
        SaveAutosave();
    }

    private void RecolorExistingPixels(Color color)
    {
        int changed = 0;
        for (int i = 0; i < _pixels.Length; i++)
        {
            if (_pixels[i] is not Color existing || existing.A == 0 || existing.ToArgb() == color.ToArgb()) continue;
            _pixels[i] = color;
            changed++;
        }
        if (changed == 0) return;
        PushHistory();
        RecordActivity($"Все пиксели объединены в один цвет · {changed} шт.");
        UpdateDashboard();
        SaveAutosave();
    }

    private static bool SamePixel(Color? first, Color? second)
    {
        if (!first.HasValue || !second.HasValue) return first.HasValue == second.HasValue;
        return first.Value.ToArgb() == second.Value.ToArgb();
    }

    private void ClearCanvas()
    {
        if (_pixels.All(pixel => pixel is null || pixel.Value.A == 0))
        {
            SetStatus("Поле уже пустое");
            return;
        }
        _pixels = new Color?[_gridSize * _gridSize];
        _selectedCell = null;
        PushHistory();
        RecordActivity($"Поле {_gridSize}×{_gridSize} очищено");
        UpdateDashboard();
        SaveAutosave();
    }

    private void PushHistory()
    {
        if (_historyIndex < _history.Count - 1 && _historyIndex >= 0)
            _history.RemoveRange(_historyIndex + 1, _history.Count - _historyIndex - 1);
        _history.Add(new CanvasSnapshot(_gridSize, _pixels.ToArray()));
        if (_history.Count > 24) _history.RemoveAt(0);
        _historyIndex = _history.Count - 1;
        UpdateDashboard();
    }

    private void Undo()
    {
        if (_historyIndex <= 0) return;
        _historyIndex--;
        RestoreHistory();
        RecordActivity("Отменено последнее действие");
        SaveAutosave();
    }

    private void Redo()
    {
        if (_historyIndex >= _history.Count - 1) return;
        _historyIndex++;
        RestoreHistory();
        RecordActivity("Повторено действие");
        SaveAutosave();
    }

    private void RestoreHistory()
    {
        CanvasSnapshot snapshot = _history[_historyIndex];
        _gridSize = snapshot.GridSize;
        _pixels = snapshot.Pixels.ToArray();
        if (_gridSizeCombo is not null)
            _gridSizeCombo.SelectedIndex = Array.IndexOf(GridSizes, _gridSize);
        if (_singleColorMode)
        {
            for (int i = 0; i < _pixels.Length; i++)
                if (_pixels[i].HasValue) _pixels[i] = _activeColor;
        }
        UpdateDashboard();
    }

    private void RecordActivity(string message)
    {
        _activity.Insert(0, $"{DateTime.Now:yyyy-MM-dd HH:mm:ss} — {message}");
        if (_activity.Count > 40) _activity.RemoveRange(40, _activity.Count - 40);
        if (!_isClosing) SaveAutosave();
    }

    private void ExportPng()
    {
        using var dialog = new SaveFileDialog
        {
            Title = "Сохранить пиксельный принт",
            Filter = "PNG изображение|*.png",
            DefaultExt = "png",
            AddExtension = true,
            FileName = $"{SafeFileName(Path.GetFileNameWithoutExtension(_sourceName))}-pixel.png"
        };
        if (dialog.ShowDialog(this) != DialogResult.OK) return;

        int scale = Math.Max(1, 2048 / _gridSize);
        int outputSize = _gridSize * scale;
        using var output = new Bitmap(outputSize, outputSize, PixelFormat.Format32bppArgb);
        using (Graphics graphics = Graphics.FromImage(output))
        {
            graphics.Clear(Color.Transparent);
            graphics.CompositingMode = CompositingMode.SourceCopy;
            graphics.SmoothingMode = SmoothingMode.None;
            var brushes = new Dictionary<int, SolidBrush>();
            try
            {
                for (int y = 0; y < _gridSize; y++)
                {
                    for (int x = 0; x < _gridSize; x++)
                    {
                        Color? pixel = _pixels[y * _gridSize + x];
                        if (pixel is not Color color || color.A == 0) continue;
                        int key = color.ToArgb();
                        if (!brushes.TryGetValue(key, out SolidBrush? brush))
                        {
                            brush = new SolidBrush(color);
                            brushes.Add(key, brush);
                        }
                        graphics.FillRectangle(brush, x * scale, y * scale, scale, scale);
                    }
                }
            }
            finally
            {
                foreach (SolidBrush brush in brushes.Values) brush.Dispose();
            }
        }
        output.Save(dialog.FileName, ImageFormat.Png);
        RecordActivity($"Экспортирован PNG · {outputSize}×{outputSize} · прозрачный фон");
        SetStatus("PNG сохранён");
    }

    private void ExportReport()
    {
        string report = BuildReport();
        using var dialog = new SaveFileDialog
        {
            Title = "Сохранить рабочий отчёт",
            Filter = "Текстовый отчёт|*.txt",
            DefaultExt = "txt",
            AddExtension = true,
            FileName = $"rust-print-report-{DateTime.Now:yyyy-MM-dd}.txt"
        };
        if (dialog.ShowDialog(this) != DialogResult.OK) return;
        File.WriteAllText(dialog.FileName, report, new UTF8Encoding(true));
        RecordActivity("Скачан рабочий отчёт");
        SetStatus("Отчёт сохранён");
    }

    private string BuildReport()
    {
        int filled = 0;
        var colors = new HashSet<int>();
        foreach (Color? pixel in _pixels)
        {
            if (pixel is not Color color || color.A == 0) continue;
            filled++;
            colors.Add(color.ToArgb());
        }
        int total = _gridSize * _gridSize;
        int outputSize = _gridSize * Math.Max(1, 2048 / _gridSize);
        var report = new StringBuilder();
        report.AppendLine("RUST PRINT — ОТЧЁТ ПО РАБОТЕ");
        report.AppendLine($"Сформирован: {DateTime.Now:yyyy-MM-dd HH:mm:ss}");
        report.AppendLine();
        report.AppendLine($"Поле: {_gridSize} × {_gridSize} ({total:N0} ячеек)");
        report.AppendLine($"Заполнено: {filled:N0} пикс. ({(total == 0 ? 0 : (int)Math.Round(filled * 100d / total))}%)");
        report.AppendLine($"Цветов: {colors.Count}");
        report.AppendLine($"Режим: {(_singleColorMode ? "один цвет" : "цветной")}");
        report.AppendLine($"Цвет кисти: #{RgbHex(_activeColor)}");
        report.AppendLine($"Источник: {(_sourceName.Length > 0 ? _sourceName : "ручной рисунок")}");
        report.AppendLine($"PNG экспорт: {outputSize} × {outputSize}, прозрачный фон");
        report.AppendLine();
        report.AppendLine("ХОД РАБОТЫ — последние 20 действий");
        if (_activity.Count == 0) report.AppendLine("Действий пока нет.");
        else foreach (string entry in _activity.Take(20)) report.AppendLine($"• {entry}");
        return report.ToString();
    }

    private void OnCanvasDragEnter(object? sender, DragEventArgs e)
    {
        e.Effect = e.Data?.GetDataPresent(DataFormats.FileDrop) == true ? DragDropEffects.Copy : DragDropEffects.None;
    }

    private void OnCanvasDragDrop(object? sender, DragEventArgs e)
    {
        if (e.Data?.GetData(DataFormats.FileDrop) is not string[] files || files.Length == 0) return;
        string path = files.FirstOrDefault(file => IsImageFile(file)) ?? "";
        if (path.Length == 0) return;
        try
        {
            using var loaded = new Bitmap(path);
            ReplaceSourceImage(new Bitmap(loaded), path, Path.GetFileName(path));
            ProcessSourceImage();
        }
        catch (Exception ex)
        {
            MessageBox.Show(this, $"Не удалось открыть изображение.\n\n{ex.Message}", "RUST PRINT", MessageBoxButtons.OK, MessageBoxIcon.Error);
        }
    }

    private static bool IsImageFile(string path) => new[] { ".png", ".jpg", ".jpeg", ".bmp", ".gif", ".tif", ".tiff" }
        .Contains(Path.GetExtension(path), StringComparer.OrdinalIgnoreCase);

    private void PasteImageFromClipboard()
    {
        try
        {
            if (!Clipboard.ContainsImage()) return;
            using Image? image = Clipboard.GetImage();
            if (image is null) return;
            ReplaceSourceImage(new Bitmap(image), null, "Вставлено из буфера");
            ProcessSourceImage();
        }
        catch (Exception ex)
        {
            MessageBox.Show(this, $"Не удалось вставить изображение из буфера.\n\n{ex.Message}", "RUST PRINT", MessageBoxButtons.OK, MessageBoxIcon.Warning);
        }
    }

    protected override bool ProcessCmdKey(ref Message msg, Keys keyData)
    {
        if (ActiveControl is TextBoxBase) return base.ProcessCmdKey(ref msg, keyData);
        if (keyData == (Keys.Control | Keys.Z)) { Undo(); return true; }
        if (keyData == (Keys.Control | Keys.Y) || keyData == (Keys.Control | Keys.Shift | Keys.Z)) { Redo(); return true; }
        if (keyData == (Keys.Control | Keys.V))
        {
            PasteImageFromClipboard();
            return true;
        }
        return base.ProcessCmdKey(ref msg, keyData);
    }

    private void LoadAutosave()
    {
        try
        {
            if (!File.Exists(AutosavePath)) return;
            AppData? data = JsonSerializer.Deserialize<AppData>(File.ReadAllText(AutosavePath));
            if (data is null) return;
            _gridSize = GridSizes.Contains(data.GridSize) ? data.GridSize : 128;
            _pixels = new Color?[_gridSize * _gridSize];
            string[] savedPixels = data.Pixels ?? Array.Empty<string>();
            for (int i = 0; i < Math.Min(_pixels.Length, savedPixels.Length); i++)
            {
                if (TryParseArgb(savedPixels[i], out Color color)) _pixels[i] = color;
            }
            if (TryParseArgb(data.ActiveColor, out Color active)) _activeColor = Color.FromArgb(255, active.R, active.G, active.B);
            _brushSize = Math.Clamp(data.BrushSize, 1, 12);
            _showGrid = data.ShowGrid;
            _singleColorMode = data.SingleColorMode;
            _coverImage = data.CoverImage;
            _dither = data.Dither;
            _sourceName = data.SourceName ?? "";
            _sourcePath = data.SourcePath;
            _activity.AddRange((data.Activity ?? new List<string>()).Take(40));
            if (_singleColorMode)
                for (int i = 0; i < _pixels.Length; i++) if (_pixels[i].HasValue) _pixels[i] = _activeColor;
            if (!string.IsNullOrWhiteSpace(_sourcePath) && File.Exists(_sourcePath))
                _sourceImage = new Bitmap(_sourcePath);
        }
        catch
        {
            _pixels = new Color?[_gridSize * _gridSize];
            _sourceImage?.Dispose();
            _sourceImage = null;
        }
    }

    private void SaveAutosave()
    {
        try
        {
            string directory = Path.GetDirectoryName(AutosavePath)!;
            Directory.CreateDirectory(directory);
            var data = new AppData
            {
                GridSize = _gridSize,
                Pixels = _pixels.Select(pixel => pixel.HasValue ? pixel.Value.ToArgb().ToString("X8", CultureInfo.InvariantCulture) : "").ToArray(),
                ActiveColor = _activeColor.ToArgb().ToString("X8", CultureInfo.InvariantCulture),
                BrushSize = _brushSize,
                ShowGrid = _showGrid,
                SingleColorMode = _singleColorMode,
                CoverImage = _coverImage,
                Dither = _dither,
                SourceName = _sourceName,
                SourcePath = _sourcePath,
                Activity = _activity.Take(40).ToList()
            };
            File.WriteAllText(AutosavePath, JsonSerializer.Serialize(data));
            if (_statusLabel is not null) _statusLabel.Text = "●  Локально · сохранено";
        }
        catch
        {
            if (_statusLabel is not null) _statusLabel.Text = "●  Не удалось сохранить";
        }
    }

    private static bool TryParseArgb(string value, out Color color)
    {
        if (int.TryParse(value, NumberStyles.HexNumber, CultureInfo.InvariantCulture, out int argb))
        {
            color = Color.FromArgb(argb);
            return true;
        }
        color = Color.Empty;
        return false;
    }

    private static string SafeFileName(string value)
    {
        string name = value.Length == 0 ? "rust-print" : value;
        foreach (char invalid in Path.GetInvalidFileNameChars()) name = name.Replace(invalid, '-');
        return name.Length == 0 ? "rust-print" : name;
    }

    private void SetStatus(string text)
    {
        if (_statusLabel is not null) _statusLabel.Text = $"●  {text}";
    }

    private sealed record CanvasSnapshot(int GridSize, Color?[] Pixels);

    private sealed class AppData
    {
        public AppData() { }

        public int GridSize { get; set; } = 128;
        public string[] Pixels { get; set; } = [];
        public string ActiveColor { get; set; } = "FFE96B4B";
        public int BrushSize { get; set; } = 1;
        public bool ShowGrid { get; set; } = true;
        public bool SingleColorMode { get; set; }
        public bool CoverImage { get; set; }
        public bool Dither { get; set; } = true;
        public string? SourceName { get; set; }
        public string? SourcePath { get; set; }
        public List<string>? Activity { get; set; }
    }
}
