using System.Drawing;
using System.Runtime.InteropServices;
using System.Windows.Forms;

namespace RustPrinter;

// Uses only normal Windows keyboard/mouse input APIs. It does not interact with
// Rust memory, inject code, or attempt to bypass Easy Anti-Cheat.
internal static class GameInput
{
    internal const int HotkeyMessage = 0x0312;
    internal const int HotkeyCaptureFirst = 0x5201;
    internal const int HotkeyCaptureSecond = 0x5202;
    internal const int HotkeyStopPrint = 0x5203;
    internal const uint ModControl = 0x0002;
    internal const uint ModShift = 0x0004;
    internal const uint ModNoRepeat = 0x4000;

    private const uint InputMouse = 0;
    private const uint MouseLeftDown = 0x0002;
    private const uint MouseLeftUp = 0x0004;

    [StructLayout(LayoutKind.Sequential)]
    private struct MouseInput
    {
        public int Dx;
        public int Dy;
        public uint MouseData;
        public uint Flags;
        public uint Time;
        public UIntPtr ExtraInfo;
    }

    [StructLayout(LayoutKind.Explicit)]
    private struct InputUnion
    {
        [FieldOffset(0)]
        public MouseInput Mouse;
    }

    [StructLayout(LayoutKind.Sequential)]
    private struct Input
    {
        public uint Type;
        public InputUnion Data;
    }

    [StructLayout(LayoutKind.Sequential)]
    private struct NativePoint
    {
        public int X;
        public int Y;
    }

    [StructLayout(LayoutKind.Sequential)]
    private struct NativeRectangle
    {
        public int Left;
        public int Top;
        public int Right;
        public int Bottom;
    }

    [DllImport("user32.dll", SetLastError = true)]
    private static extern bool SetCursorPos(int x, int y);

    [DllImport("user32.dll", SetLastError = true)]
    private static extern uint SendInput(uint inputCount, [In] Input[] inputs, int inputSize);

    [DllImport("user32.dll", SetLastError = true)]
    private static extern bool GetCursorPos(out NativePoint point);

    [DllImport("user32.dll", SetLastError = true)]
    private static extern bool GetWindowRect(IntPtr windowHandle, out NativeRectangle rectangle);

    [DllImport("user32.dll")]
    internal static extern bool SetForegroundWindow(IntPtr windowHandle);

    [DllImport("user32.dll")]
    internal static extern IntPtr GetForegroundWindow();

    [DllImport("user32.dll")]
    internal static extern bool IsWindow(IntPtr windowHandle);

    [DllImport("user32.dll")]
    internal static extern bool IsIconic(IntPtr windowHandle);

    [DllImport("user32.dll")]
    internal static extern bool ShowWindow(IntPtr windowHandle, int command);

    [DllImport("user32.dll")]
    internal static extern uint GetWindowThreadProcessId(IntPtr windowHandle, out uint processId);

    [DllImport("user32.dll", SetLastError = true)]
    internal static extern bool RegisterHotKey(IntPtr windowHandle, int id, uint modifiers, uint virtualKey);

    [DllImport("user32.dll", SetLastError = true)]
    internal static extern bool UnregisterHotKey(IntPtr windowHandle, int id);

    internal static int LastError => Marshal.GetLastWin32Error();

    internal static bool TryGetCursorPosition(out Point point)
    {
        if (GetCursorPos(out NativePoint nativePoint))
        {
            point = new Point(nativePoint.X, nativePoint.Y);
            return true;
        }
        point = Point.Empty;
        return false;
    }

    internal static bool TryGetWindowBounds(IntPtr windowHandle, out Rectangle bounds)
    {
        if (GetWindowRect(windowHandle, out NativeRectangle nativeRectangle))
        {
            bounds = Rectangle.FromLTRB(nativeRectangle.Left, nativeRectangle.Top, nativeRectangle.Right, nativeRectangle.Bottom);
            return true;
        }
        bounds = Rectangle.Empty;
        return false;
    }

    internal static bool MovePointer(Point point) => SetCursorPos(point.X, point.Y);

    internal static bool PressLeftMouse() => SendMouseButton(MouseLeftDown);

    internal static bool ReleaseLeftMouse() => SendMouseButton(MouseLeftUp);

    internal static bool RegisterControlShiftHotkey(IntPtr windowHandle, int id, Keys key)
    {
        return RegisterHotKey(windowHandle, id, ModControl | ModShift | ModNoRepeat, (uint)key);
    }

    private static bool SendMouseButton(uint flags)
    {
        var input = new Input
        {
            Type = InputMouse,
            Data = new InputUnion
            {
                Mouse = new MouseInput { Flags = flags }
            }
        };
        return SendInput(1, [input], Marshal.SizeOf<Input>()) == 1;
    }
}
