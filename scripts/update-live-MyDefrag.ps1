[CmdletBinding()]
param(
    [ValidatePattern('^[A-Za-z0-9][A-Za-z0-9-]{0,63}$')]
    [string]$ProfileName
)

$ErrorActionPreference = 'Stop'
$projectRoot = Split-Path $PSScriptRoot -Parent
$vsixPath = Join-Path $projectRoot "artifacts\mydefrag-live-$([guid]::NewGuid()).vsix"

try {
    & (Join-Path $PSScriptRoot 'pack-vsix.ps1') -VsixPath $vsixPath
    $profileArgs = @{ DefaultProfile = $true }
    if ($ProfileName) {
        $profileArgs = @{ ProfileName = $ProfileName }
    }
    & (Join-Path $PSScriptRoot 'install-local.ps1') -VsixPath $vsixPath @profileArgs
} finally {
    if (Test-Path -LiteralPath $vsixPath) {
        Remove-Item -LiteralPath $vsixPath -Force
    }
}
