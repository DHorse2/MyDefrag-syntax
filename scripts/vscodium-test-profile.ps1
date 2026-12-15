function Get-VSCodiumTestProfile {
    param([string]$ProfileName, [switch]$Create)

    $projectRoot = Split-Path $PSScriptRoot -Parent
    $artifacts = Join-Path $projectRoot 'artifacts'
    $profiles = Join-Path $artifacts 'vscodium-profiles'
    $profileRoot = Join-Path $profiles $ProfileName
    $userData = Join-Path $profileRoot 'user-data'
    $extensions = Join-Path $profileRoot 'extensions'

    foreach ($directory in @($artifacts, $profiles, $profileRoot, $userData, $extensions)) {
        $item = Get-Item -LiteralPath $directory -Force -ErrorAction SilentlyContinue
        if ($item -and (-not $item.PSIsContainer -or ($item.Attributes -band [IO.FileAttributes]::ReparsePoint))) {
            throw "Expected a regular directory for the isolated profile: $directory"
        }
        if (-not $item) {
            if (-not $Create) { throw 'Run install-local for this test profile first.' }
            New-Item -ItemType Directory -Path $directory -Force | Out-Null
        }
    }

    [pscustomobject]@{ UserData = $userData; Extensions = $extensions }
}

function Get-VSCodiumTestLauncher {
    param([switch]$AllowPortable)

    $launcher = Get-Command codium.cmd -CommandType Application -ErrorAction SilentlyContinue | Select-Object -First 1
    $candidates = @($launcher.Source) + @(
        "$env:ProgramFiles\VSCodium\bin\codium.cmd",
        "${env:ProgramFiles(x86)}\VSCodium\bin\codium.cmd",
        "$env:LOCALAPPDATA\Programs\VSCodium\bin\codium.cmd"
    )
    foreach ($candidate in $candidates) {
        if (-not $candidate -or -not (Test-Path -LiteralPath $candidate -PathType Leaf)) { continue }
        $root = Split-Path (Split-Path $candidate -Parent) -Parent
        $exe = Join-Path $root 'VSCodium.exe'
        if (-not (Test-Path -LiteralPath $exe -PathType Leaf)) { continue }
        if (-not $AllowPortable -and ($env:VSCODE_PORTABLE -or (Test-Path -LiteralPath (Join-Path $root 'data')))) {
            throw 'VSCodium portable mode can override profile directories. Use a standard VSCodium installation for local tests.'
        }
        return [pscustomobject]@{ Cli = $candidate; Exe = $exe }
    }
    throw 'VSCodium was not found. Install VSCodium or add its bin directory to PATH.'
}
