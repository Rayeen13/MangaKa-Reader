param([Parameter(Mandatory=$true)][string]$Executable)
$ErrorActionPreference = 'Stop'
$exe = (Resolve-Path $Executable).Path
$root = Join-Path ([System.IO.Path]::GetTempPath()) ("mangaka-production-qa-" + [guid]::NewGuid())
New-Item -ItemType Directory $root | Out-Null
$previous = $env:MANGAKA_ROOT
$env:MANGAKA_ROOT = $root
$process = $null
try {
    $process = Start-Process -FilePath $exe -WorkingDirectory $root -PassThru
    $deadline = (Get-Date).AddSeconds(60)
    do {
        Start-Sleep -Milliseconds 500
        $process.Refresh()
        if ($process.HasExited) { throw "Production reader exited: $($process.ExitCode)" }
        if ($process.MainWindowHandle -ne 0 -and $process.MainWindowTitle -like '*MangaKa*') { break }
    } while ((Get-Date) -lt $deadline)
    if ($process.MainWindowHandle -eq 0 -or $process.MainWindowTitle -notlike '*MangaKa*') {
        throw "Production reader did not show a MangaKa window"
    }
    Start-Sleep -Seconds 3
    $process.Refresh()
    if ($process.HasExited) { throw "Production reader exited after startup" }
    Write-Host "PASS: production reader displayed $($process.MainWindowTitle)"
} finally {
    if ($process -and -not $process.HasExited) { Stop-Process -Id $process.Id -Force -ErrorAction SilentlyContinue }
    $env:MANGAKA_ROOT = $previous
    Remove-Item -LiteralPath $root -Recurse -Force -ErrorAction SilentlyContinue
}
