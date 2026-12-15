[CmdletBinding()]
param(
    [string]$VsixPath,
    [switch]$ValidateOnly
)

$ErrorActionPreference = 'Stop'
$projectRoot = Split-Path $PSScriptRoot -Parent
if (-not $VsixPath) {
    $VsixPath = Join-Path $projectRoot 'artifacts\mydefrag-syntax-Release.vsix'
}
if (-not (Test-Path -LiteralPath $VsixPath -PathType Leaf) -or [IO.Path]::GetExtension($VsixPath) -ine '.vsix') {
    throw "Expected a VSIX file at '$VsixPath'. Run npm run pack:vsix or provide -VsixPath."
}

$vsix = Get-Item -LiteralPath $VsixPath
$expected = Get-Content -LiteralPath (Join-Path $projectRoot 'package.json') -Raw | ConvertFrom-Json
Add-Type -AssemblyName System.IO.Compression.FileSystem
$archive = [IO.Compression.ZipFile]::OpenRead($vsix.FullName)
try {
    $entry = $archive.GetEntry('extension/package.json')
    if (-not $entry -or -not $archive.GetEntry('extension.vsixmanifest')) {
        throw "Invalid VSIX: '$($vsix.FullName)' is missing its extension manifests."
    }
    $reader = [IO.StreamReader]::new($entry.Open())
    try {
        $packaged = $reader.ReadToEnd() | ConvertFrom-Json
    } finally {
        $reader.Dispose()
    }
} finally {
    $archive.Dispose()
}

$expectedId = "$($expected.publisher).$($expected.name)@$($expected.version)"
$packagedId = "$($packaged.publisher).$($packaged.name)@$($packaged.version)"
if ($packagedId -cne $expectedId) {
    throw "Package identity '$packagedId' differs from '$expectedId'. Rebuild the VSIX before publishing."
}
Write-Host "Validated $packagedId in $($vsix.FullName)."
if ($ValidateOnly) { return }

if ([string]::IsNullOrWhiteSpace($env:OVSX_PAT)) {
    throw 'Set OVSX_PAT in the environment that launches the publish task.'
}
$ovsx = Join-Path $projectRoot 'node_modules\ovsx\bin\ovsx'
if (-not (Test-Path -LiteralPath $ovsx -PathType Leaf)) {
    throw 'The local Open VSX CLI is missing. Run npm ci first.'
}

& node $ovsx publish $vsix.FullName
if ($LASTEXITCODE -ne 0) {
    throw "Open VSX publish failed with exit code $LASTEXITCODE."
}
Write-Host "Published $packagedId."
