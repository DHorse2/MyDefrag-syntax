[CmdletBinding(DefaultParameterSetName = 'NamedProfile')]
param(
    [Parameter(ParameterSetName = 'NamedProfile')]
    [ValidatePattern('^[A-Za-z0-9][A-Za-z0-9-]{0,63}$')]
    [string]$ProfileName,
    [Parameter(ParameterSetName = 'DefaultProfile', Mandatory)]
    [switch]$DefaultProfile,
    [string]$VsixPath
)

$ErrorActionPreference = 'Stop'
if (-not $DefaultProfile -and -not $ProfileName) {
    throw 'Specify -ProfileName, for example -ProfileName mydefrag-smoke.'
}
. (Join-Path $PSScriptRoot 'vscodium-test-profile.ps1')

if (-not $VsixPath) {
    $VsixPath = Join-Path (Split-Path $PSScriptRoot -Parent) 'artifacts\mydefrag-syntax-Release.vsix'
}
$vsix = Get-Item -LiteralPath $VsixPath
if ($vsix.PSIsContainer -or $vsix.Extension -ine '.vsix') {
    throw "Expected a VSIX file: $VsixPath"
}

$launcher = Get-VSCodiumTestLauncher -AllowPortable:$DefaultProfile
$profileArgs = @()
if ($ProfileName) {
    $profile = Get-VSCodiumTestProfile -ProfileName $ProfileName -Create
    $profileArgs = @('--user-data-dir', $profile.UserData, '--extensions-dir', $profile.Extensions)
}
& $launcher.Cli @profileArgs --install-extension $vsix.FullName --force
if ($LASTEXITCODE -ne 0) {
    throw "VSCodium installation failed with exit code $LASTEXITCODE."
}
if ($ProfileName) {
    Write-Host "Test profile: $($profile.UserData)"
    Write-Host "Installed extension directory: $($profile.Extensions)"
}
