[CmdletBinding()]
param([string]$VsixPath)

$ErrorActionPreference = 'Stop'
$ProjectRoot = Split-Path $PSScriptRoot -Parent
if (-not $VsixPath) {
    $VsixPath = Join-Path $ProjectRoot 'artifacts\mydefrag-syntax-Release.vsix'
}
$VsixPath = $ExecutionContext.SessionState.Path.GetUnresolvedProviderPathFromPSPath($VsixPath)
if ([IO.Path]::GetExtension($VsixPath) -ine '.vsix') {
    throw 'The output file must have a .vsix extension.'
}

& node (Join-Path $PSScriptRoot 'pack-vsix.cjs') $VsixPath
if ($LASTEXITCODE -ne 0) {
    throw "VSIX packaging failed with exit code $LASTEXITCODE."
}
