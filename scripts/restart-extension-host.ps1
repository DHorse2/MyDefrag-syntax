[CmdletBinding()]
param(
    [ValidatePattern('^[A-Za-z0-9][A-Za-z0-9-]{0,63}$')]
    [string]$ProfileName
)

$ErrorActionPreference = 'Stop'
if (-not $ProfileName) { throw 'Specify -ProfileName, for example -ProfileName mydefrag-smoke.' }
. (Join-Path $PSScriptRoot 'vscodium-test-profile.ps1')

$launcher = Get-VSCodiumTestLauncher
$profile = Get-VSCodiumTestProfile -ProfileName $ProfileName
$userData = [regex]::Escape($profile.UserData)
$extensions = [regex]::Escape($profile.Extensions)
$instances = @(Get-CimInstance Win32_Process -Filter "Name = 'VSCodium.exe'" | Where-Object {
    $_.ExecutablePath -eq $launcher.Exe -and
        $_.CommandLine -notmatch '(?:^|\s)--type(?:=|\s)' -and
        $_.CommandLine -match ('\s--user-data-dir(?:=|\s+)(?:"{0}"|{0})(?=\s|$)' -f $userData) -and
        $_.CommandLine -match ('\s--extensions-dir(?:=|\s+)(?:"{0}"|{0})(?=\s|$)' -f $extensions)
})

if ($instances.Count -gt 1) { throw 'Multiple processes match the test profile. Quit the test instance and retry.' }
if ($instances.Count -eq 1) {
    $instance = $instances[0]
    $process = Get-Process -Id $instance.ProcessId -ErrorAction SilentlyContinue
    if ($process -and -not $process.HasExited) {
        if ([Math]::Abs(($process.StartTime - $instance.CreationDate).TotalSeconds) -gt 1) {
            throw 'The test process changed during lookup. Retry the command.'
        }
        if (-not $process.CloseMainWindow() -or -not $process.WaitForExit(15000)) {
            throw 'VSCodium did not exit. Save your work, quit the test instance, and retry.'
        }
    }
}

# Relaunch the isolated instance to create a fresh extension host.
$profileArgs = @('--user-data-dir', $profile.UserData, '--extensions-dir', $profile.Extensions)
& $launcher.Cli @profileArgs --new-window --sync off
if ($LASTEXITCODE -ne 0) {
    throw "VSCodium launch failed with exit code $LASTEXITCODE."
}
Write-Host "Opened isolated VSCodium profile '$ProfileName'."
