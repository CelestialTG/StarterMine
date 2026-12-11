@echo off
setlocal
cd /d "%~dp0"
dotnet publish RustPrinter.csproj -c Release -r win-x64 --self-contained true -p:PublishSingleFile=true -p:IncludeNativeLibrariesForSelfExtract=true
if errorlevel 1 (
  echo Build failed. Check that the .NET 8 SDK is installed.
  pause
  exit /b 1
)
echo.
echo Build complete: bin\Release\net8.0-windows\win-x64\publish\RustPrinter.exe
explorer "%~dp0bin\Release\net8.0-windows\win-x64\publish"
endlocal
