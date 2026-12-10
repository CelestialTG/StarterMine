<#
.SYNOPSIS
  YZI Inspector — restore, build, test and publish (run on Windows).

.DESCRIPTION
  Requires: .NET 8 SDK, internet access for the first NuGet restore.
  Usage:
    .\scripts\build.ps1                # Release build
    .\scripts\build.ps1 -Tests         # Release build + xUnit tests
    .\scripts\build.ps1 -Publish       # Release build + self-contained win-x64 publish to dist\
    .\scripts\build.ps1 -Tests -Publish
#>
[CmdletBinding()]
param(
    [ValidateSet('Debug', 'Release')]
    [string]$Configuration = 'Release',
    [switch]$Tests,
    [switch]$Publish
)

$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
Set-Location $root

Write-Host "== YZI Inspector build ($Configuration) ==" -ForegroundColor Cyan

$sdks = dotnet --list-sdks
if (-not $sdks) {
    Write-Error ".NET SDK not found. Install .NET 8 SDK first: https://dotnet.microsoft.com/download/dotnet/8.0"
    exit 1
}
Write-Host $sdks

Write-Host "`n[1/4] restore" -ForegroundColor Cyan
dotnet restore YZI.Inspector.sln
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }

Write-Host "`n[2/4] build" -ForegroundColor Cyan
dotnet build YZI.Inspector.sln -c $Configuration --no-restore
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }

if ($Tests) {
    Write-Host "`n[3/4] test" -ForegroundColor Cyan
    dotnet test tests/YZI.Inspector.Tests.csproj -c $Configuration --no-build --logger "console;verbosity=normal"
    if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
} else {
    Write-Host "`n[3/4] test — skipped (pass -Tests to run)" -ForegroundColor DarkYellow
}

if ($Publish) {
    Write-Host "`n[4/4] publish (win-x64, self-contained, single file)" -ForegroundColor Cyan
    $dist = Join-Path $root 'dist'
    dotnet publish src/Presentation/YZI.Inspector.Presentation.csproj `
        -c Release -r win-x64 --self-contained true `
        -p:PublishSingleFile=true `
        -p:IncludeNativeLibrariesForSelfExtract=true `
        -p:DebugType=embedded `
        -o $dist
    if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }

    $exe = Join-Path $dist 'YZI.Inspector.exe'
    if (Test-Path $exe) {
        $v = (Get-Item $exe).VersionInfo
        Write-Host "`nPublished: $exe" -ForegroundColor Green
        Write-Host "Version:  $($v.FileVersion)   Product: $($v.ProductName)"
        Write-Host "Copy dist\YZI.Inspector.exe (plus this folder's data dirs are created at first run in %LocalAppData%\YZI Inspector)."
    } else {
        Write-Error "Expected output $exe not found."
        exit 1
    }
} else {
    Write-Host "`n[4/4] publish — skipped (pass -Publish to produce dist\)" -ForegroundColor DarkYellow
}

Write-Host "`nDone." -ForegroundColor Green
