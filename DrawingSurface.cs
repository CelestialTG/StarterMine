using System.Drawing;
using System.Drawing.Drawing2D;
using System.Windows.Forms;

namespace RustPrinter;

internal enum DrawingTool
{
    Brush,
    Pick,
    Fill,
    Eraser
}

internal sealed class DrawingSurface : Control
{
    public int GridSize { get; set; } = 128;
    public int BrushSize { get; set; } = 1;
    public bool ShowGrid { get; set; } = true;
    public DrawingTool ActiveTool { get; set; } = DrawingTool.Brush;
    public Color ActiveColor { get; set; } = Color.FromArgb(233, 107, 75);
    public Point? SelectedCell { get; set; }
    public Func<int, int, Color?> PixelAt { get; set; } = (_, _) => null;

    private Point? _hoverCell;

    public event Action<int, int>? CellPointerDown;
    public event Action<int, int>? CellPointerDrag;
    public event Action? StrokeFinished;
    public event Action<int, int>? CellHovered;
    public event Action? PointerLeftSurface;

    public DrawingSurface()
    {
        BackColor = Color.FromArgb(20, 21, 22);
        TabStop = true;
        Cursor = Cursors.Cross;
        SetStyle(ControlStyles.UserPaint | ControlStyles.AllPaintingInWmPaint |
                 ControlStyles.OptimizedDoubleBuffer | ControlStyles.ResizeRedraw, true);
    }

    public RectangleF BoardBounds
    {
        get
        {
            float side = Math.Max(1f, Math.Min(ClientSize.Width, ClientSize.Height) - 44f);
            return new RectangleF((ClientSize.Width - side) / 2f, (ClientSize.Height - side) / 2f, side, side);
        }
    }

    protected override void OnPaint(PaintEventArgs e)
    {
        base.OnPaint(e);
        e.Graphics.Clear(BackColor);
        e.Graphics.SmoothingMode = SmoothingMode.None;

        RectangleF board = BoardBounds;
        float cellWidth = board.Width / Math.Max(1, GridSize);
        float cellHeight = board.Height / Math.Max(1, GridSize);
        using var checkerA = new SolidBrush(Color.FromArgb(43, 45, 46));
        using var checkerB = new SolidBrush(Color.FromArgb(34, 36, 37));
        var brushCache = new Dictionary<int, SolidBrush>();

        try
        {
            for (int y = 0; y < GridSize; y++)
            {
                for (int x = 0; x < GridSize; x++)
                {
                    RectangleF cell = new(board.Left + x * cellWidth, board.Top + y * cellHeight, cellWidth + 0.35f, cellHeight + 0.35f);
                    Color? pixel = PixelAt(x, y);
                    if (pixel is null)
                    {
                        e.Graphics.FillRectangle(((x + y) & 1) == 0 ? checkerA : checkerB, cell);
                        continue;
                    }

                    int key = pixel.Value.ToArgb();
                    if (!brushCache.TryGetValue(key, out SolidBrush? pixelBrush))
                    {
                        pixelBrush = new SolidBrush(pixel.Value);
                        brushCache.Add(key, pixelBrush);
                    }
                    e.Graphics.FillRectangle(pixelBrush, cell);
                }
            }
        }
        finally
        {
            foreach (SolidBrush brush in brushCache.Values) brush.Dispose();
        }

        if (ShowGrid)
        {
            using var gridPen = new Pen(Color.FromArgb(GridSize > 96 ? 70 : 105, 5, 6, 7), 1f);
            for (int i = 0; i <= GridSize; i++)
            {
                float x = board.Left + i * cellWidth;
                float y = board.Top + i * cellHeight;
                e.Graphics.DrawLine(gridPen, x, board.Top, x, board.Bottom);
                e.Graphics.DrawLine(gridPen, board.Left, y, board.Right, y);
            }
        }

        using (var framePen = new Pen(Color.FromArgb(120, 160, 160, 160), 1f))
            e.Graphics.DrawRectangle(framePen, board.X, board.Y, board.Width, board.Height);

        if (SelectedCell is Point selected)
            DrawMarker(e.Graphics, board, cellWidth, cellHeight, selected, 1, Color.FromArgb(245, 193, 91), true);
        if (_hoverCell is Point hover)
        {
            int size = ActiveTool is DrawingTool.Pick or DrawingTool.Fill ? 1 : Math.Max(1, BrushSize);
            Color markerColor = ActiveTool == DrawingTool.Pick ? Color.FromArgb(245, 193, 91) : ActiveTool == DrawingTool.Eraser ? Color.Gainsboro : ActiveColor;
            DrawMarker(e.Graphics, board, cellWidth, cellHeight, hover, size, markerColor, false);
        }
    }

    private void DrawMarker(Graphics graphics, RectangleF board, float cellWidth, float cellHeight, Point point, int size, Color color, bool selected)
    {
        int offset = (size - 1) / 2;
        int left = Math.Clamp(point.X - offset, 0, GridSize - 1);
        int top = Math.Clamp(point.Y - offset, 0, GridSize - 1);
        int right = Math.Min(GridSize, left + size);
        int bottom = Math.Min(GridSize, top + size);
        RectangleF rect = new(board.Left + left * cellWidth, board.Top + top * cellHeight,
            Math.Max(1f, (right - left) * cellWidth), Math.Max(1f, (bottom - top) * cellHeight));
        using var fill = new SolidBrush(Color.FromArgb(selected ? 35 : 22, color));
        using var outline = new Pen(color, selected ? 2f : 1.5f);
        graphics.FillRectangle(fill, rect);
        graphics.DrawRectangle(outline, rect.X + 0.5f, rect.Y + 0.5f, Math.Max(1f, rect.Width - 1f), Math.Max(1f, rect.Height - 1f));
    }

    private Point? CellAt(Point location)
    {
        RectangleF board = BoardBounds;
        if (!board.Contains(location.X, location.Y)) return null;
        int x = (int)((location.X - board.Left) / board.Width * GridSize);
        int y = (int)((location.Y - board.Top) / board.Height * GridSize);
        if (x < 0 || y < 0 || x >= GridSize || y >= GridSize) return null;
        return new Point(x, y);
    }

    protected override void OnMouseDown(MouseEventArgs e)
    {
        base.OnMouseDown(e);
        if (e.Button != MouseButtons.Left) return;
        Focus();
        Point? cell = CellAt(e.Location);
        if (cell is not Point point) return;
        Capture = true;
        CellPointerDown?.Invoke(point.X, point.Y);
    }

    protected override void OnMouseMove(MouseEventArgs e)
    {
        base.OnMouseMove(e);
        Point? cell = CellAt(e.Location);
        if (cell != _hoverCell)
        {
            _hoverCell = cell;
            if (cell is Point point) CellHovered?.Invoke(point.X, point.Y);
            else PointerLeftSurface?.Invoke();
            Invalidate();
        }
        if (Capture && e.Button == MouseButtons.Left && cell is Point dragPoint)
            CellPointerDrag?.Invoke(dragPoint.X, dragPoint.Y);
    }

    protected override void OnMouseUp(MouseEventArgs e)
    {
        base.OnMouseUp(e);
        if (e.Button != MouseButtons.Left) return;
        Capture = false;
        StrokeFinished?.Invoke();
    }

    protected override void OnMouseLeave(EventArgs e)
    {
        base.OnMouseLeave(e);
        if (Capture) return;
        if (_hoverCell is not null)
        {
            _hoverCell = null;
            PointerLeftSurface?.Invoke();
            Invalidate();
        }
    }
}
