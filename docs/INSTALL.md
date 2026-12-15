# Install MyDefrag Syntax

MyDefrag Syntax supports VSCodium and Visual Studio Code versions compatible
with the extension engine requirement `^1.82.0`.

## Table of Contents

- [Install a VSIX](#install-a-vsix)
- [Run from Source](#run-from-source)
- [Test a Local Build in VSCodium](#test-a-local-build-in-vscodium)
- [Update the Installed Extension](#update-the-installed-extension)
- [Publish to Open VSX](#publish-to-open-vsx)
- [Verify Activation](#verify-activation)

## Install A VSIX

From the editor:

1. Open the Extensions view.
2. Open the view's **More Actions** menu.
3. Select **Install from VSIX**.
4. Choose the MyDefrag Syntax `.vsix` file.
5. Reload the editor when prompted.

From a terminal, use the launcher for your editor:

```text
codium --install-extension <path-to-vsix> --force
code --install-extension <path-to-vsix> --force
```

## Run From Source

1. Install a current Node.js and npm toolchain.
2. Clone or open this repository.
3. Install dependencies:

   ```text
   npm ci
   ```

4. Open the repository in VSCodium or Visual Studio Code.
5. Run the **Run Extension** debug configuration, or press F5.

The Extension Development Host opens with this repository supplied as
`--extensionDevelopmentPath`.

## Test a Local Build in VSCodium

Install dependencies with `npm ci` and use a standard Windows VSCodium
installation. From the project root, run these commands in order:

```powershell
npm run build
npm run pack:vsix
npm run install-local -- -ProfileName mydefrag-smoke
npm run restart-extension-host -- -ProfileName mydefrag-smoke
```

- Build checks the extension's JavaScript and writes
  `artifacts\build\runtime-checks.json`. The extension runs directly from
  JavaScript source.
- Packaging stages the extension files and lockfile dependencies, then uses the
  local VSCE dependency. It writes
  `artifacts\mydefrag-syntax-Release.vsix` by default. Use
  `npm run pack:vsix -- -VsixPath .\artifacts\test.vsix` for a separate file.
- Installation uses that default artifact. Pass
  `-VsixPath .\artifacts\test.vsix` after the profile name to install a
  different artifact. Both the VSCodium user data and extensions are scoped to
  `artifacts\vscodium-profiles\mydefrag-smoke`.
- Restart closes the named test instance gracefully and reopens it with a fresh
  extension host. It opens the instance if it is closed. Save work in the test
  instance first. If a prompt or another test window prevents it from exiting,
  quit that instance and rerun the command.

Confirm the expected version before following the activation checks below:

```powershell
$profile = Join-Path (Get-Location) 'artifacts\vscodium-profiles\mydefrag-smoke'
codium --user-data-dir "$profile\user-data" `
  --extensions-dir "$profile\extensions" --list-extensions --show-versions
```

Expect `macrodm.mydefrag-syntax@<version>`, where the version matches
`package.json`. The profile name accepts up to 64 letters, digits, or hyphens
and must start with a letter or digit.

## Update the Installed Extension

Run `npm run liveUpdate:local` to build a fresh VSIX and install it into your
normal VSCodium profile. Reload the editor after installation. To verify an
update in an isolated profile, run:

```powershell
npm run liveUpdate:local -- -ProfileName mydefrag-smoke
```

## Publish to Open VSX

Use an up-to-date Node.js 22 or later, then run `npm ci` to install the locked
Open VSX CLI.
Build and validate the exact VSIX before uploading it:

```powershell
npm run pack:vsix
npm run publish:vsx -- -ValidateOnly
```

The preflight checks that the VSIX publisher, extension name, and version match
`package.json`. Both steps use `artifacts\mydefrag-syntax-Release.vsix` by
default and accept `-VsixPath` to select a different file. To upload the
validated package, provide `OVSX_PAT` in the terminal environment and run
`npm run publish:vsx` from that terminal. The token must have permission to
publish under the extension's Open VSX namespace.

## Verify Activation

1. Open a `.MyD` or `.MyDc` file.
2. Confirm the language mode is **MyDefrag Script**.
3. Run **MyDefrag: Open Settings**.
4. Confirm **MyDefrag Diagnostics** appears in the Explorer.
5. Run **MyDefrag: Open Preview** on a script.

If activation fails, inspect the editor's Extension Host log and the directory
selected by `mydfrg.logDir`.
