---
title: VSCodium Extension Source Best Practices - Top Ten
reportType: comparative-extension-source-research
researchDate: 2026-11-26
comparisonBaseline: MyDefrag-Syntax-Design-and-Code-Criticism.md
tags:
  - project/mdm-mydefrag-syntax
  - component/extension
  - component/server
  - component/package
  - component/tooling
  - area/testing
  - workflow/validation
  - status/completed
  - phase/reporting
---

# VSCodium Extension Source Best Practices - Top Ten

## Table of Contents

- [Executive Result](#executive-result)
- [Scope and Method](#scope-and-method)
- [Reference Standard](#reference-standard)
- [Verified Installed and Source Snapshot](#verified-installed-and-source-snapshot)
- [Ranked Top Ten](#ranked-top-ten)
  - [1. rust-analyzer](#1-rust-analyzer)
  - [2. YAML](#2-yaml)
  - [3. markdownlint](#3-markdownlint)
  - [4. PowerShell](#4-powershell)
  - [5. GitLens](#5-gitlens)
  - [6. Python](#6-python)
  - [7. ESLint](#7-eslint)
  - [8. CodeLLDB](#8-codelldb)
  - [9. Typos LSP](#9-typos-lsp)
  - [10. Even Better TOML and Taplo](#10-even-better-toml-and-taplo)
- [Comparison Against Every Named Criticism Finding](#comparison-against-every-named-criticism-finding)
- [Patterns Worth Adopting](#patterns-worth-adopting)
- [Patterns Not to Copy Blindly](#patterns-not-to-copy-blindly)
- [Recommended MyDefrag Syntax Application Order](#recommended-mydefrag-syntax-application-order)
- [Evidence and Reproduction Commands](#evidence-and-reproduction-commands)
- [Limitations](#limitations)
- [Conclusion](#conclusion)

## Executive Result

Ten locally installed VSCodium extensions have public source repositories and provide
useful, concrete alternatives to the problems cataloged in
[MyDefrag Syntax Design and Code Criticism](MyDefrag-Syntax-Design-and-Code-Criticism.md).
The best direct peers are **rust-analyzer**, **Red Hat YAML**, **markdownlint**, and
**PowerShell**. Together they demonstrate the most transferable combination of:

- explicit architecture boundaries and semantic ownership;
- activation and cleanup through the editor lifecycle;
- asynchronous or isolated heavy work;
- separate build, test, package, and publish operations;
- Extension Host, UI, smoke, web, integration, or multi-platform tests;
- continuous quality gates; and
- logging that is off or quiet until requested.

This is a comparative engineering ranking, not a popularity chart or blanket security
endorsement. An extension is included because its source shows multiple relevant
controls. Each profile also records contrary evidence. In particular, broad
`onStartupFinished` activation remains in several otherwise mature projects, and no
repository was assumed vulnerability-free merely because it uses lockfiles, CodeQL, or
dependency checks.

## Scope and Method

The research used four evidence layers:

1. `codium --list-extensions --show-versions` established what is installed in the
   active VSCodium profile.
2. Each installed package's `package.json` confirmed its source repository, activation
   events, entry points, scripts, and declared license.
3. Each upstream repository was inspected at an exact commit on 2026-11-26. All code
   links below are immutable commit links with line references.
4. The 17 named findings in the criticism report were used as the comparison matrix:
   C-01, H-01 through H-08, and M-01 through M-08.

Ranking favored direct relevance to a language-oriented VSCodium extension. Installed
status was a preference, not proof of quality. Every selected extension was installed,
so no uninstalled candidate displaced a locally verifiable one. Evaluation dimensions
were source availability, lifecycle discipline, responsiveness, architecture, tests,
packaging, dependency controls, CI, documentation, and how directly the project offers
an answer to the criticism findings.

The upstream snapshot can be newer than the locally installed package. The **Installed**
column is local runtime evidence; the **Source snapshot** column is the code reviewed for
best-practice evidence. Claims about current source do not imply that every cited line is
present in the installed version.

## Reference Standard

The comparison treats the platform contract as the baseline, not merely conventions
observed in other repositories:

- VS Code recommends specific activation events and says startup-wide activation should
  be used only when no narrower combination works: [Activation Events](https://code.visualstudio.com/api/references/activation-events).
- `ExtensionContext` provides `globalStorageUri`, workspace/global state, subscriptions,
  and encrypted secret storage instead of requiring state beneath the installed
  extension: [Common Capabilities](https://code.visualstudio.com/api/extension-capabilities/common-capabilities).
- Extension Host tests can run in CI on Windows, macOS, and Linux:
  [Continuous Integration](https://code.visualstudio.com/api/working-with-extensions/continuous-integration).

These sources support the lifecycle, state, and test criteria used below. They do not
make Visual Studio Code Marketplace availability a requirement; local installation in
VSCodium is the compatibility evidence for this report.

## Verified Installed and Source Snapshot

| Rank | Extension ID | Installed | Source repository and exact snapshot | Source terms |
| --- | --- | --- | --- | --- |
| 1 | `rust-lang.rust-analyzer` | `0.3.3113` | [`rust-lang/rust-analyzer@9c74e78`](https://github.com/rust-lang/rust-analyzer/tree/9c74e78e01d7cd31663f4ecf71e65b1cc4b9ccb8) | MIT or Apache-2.0 |
| 2 | `redhat.vscode-yaml` | `2.0.0` | [`redhat-developer/vscode-yaml@f34239f`](https://github.com/redhat-developer/vscode-yaml/tree/f34239fbe26c5f6f07b0af058c0f483b5fe10b3f) | MIT |
| 3 | `davidanson.vscode-markdownlint` | `0.62.0` | [`DavidAnson/vscode-markdownlint@37ac132`](https://github.com/DavidAnson/vscode-markdownlint/tree/37ac132931794e179f40e956bbe9f27c49d02955) | MIT |
| 4 | `ms-vscode.powershell` | `2025.4.0` | [`PowerShell/vscode-powershell@03cf548`](https://github.com/PowerShell/vscode-powershell/tree/03cf548e9ad04209e03e6153cc0443ac7120eac0) | MIT |
| 5 | `eamodio.gitlens` | `19.6.1` | [`gitkraken/vscode-gitlens@195975d`](https://github.com/gitkraken/vscode-gitlens/tree/195975d423d9a12f31d5badfe9db620ea0c13f38) | MIT outside `plus`; separate Pro license under `plus` |
| 6 | `ms-python.python` | `2026.10.0` | [`microsoft/vscode-python@280bd57`](https://github.com/microsoft/vscode-python/tree/280bd57d9c767b40a845696fe30ff8205dfdc7b8) | MIT |
| 7 | `dbaeumer.vscode-eslint` | `3.0.34` | [`microsoft/vscode-eslint@c999730`](https://github.com/microsoft/vscode-eslint/tree/c999730b195bd8dc3eaf58435de71b185cb35138) | MIT |
| 8 | `vadimcn.vscode-lldb` | `1.12.3` | [`vadimcn/codelldb@62def43`](https://github.com/vadimcn/codelldb/tree/62def434dc22c1d77d4837c4d99cddef7ac3338f) | MIT |
| 9 | `tekumara.typos-vscode` | `0.1.58` | [`tekumara/typos-lsp@8b5d662`](https://github.com/tekumara/typos-lsp/tree/8b5d662364ec25c4d7281923137c9020d31da031) | MIT |
| 10 | `tamasfe.even-better-toml` | `0.21.2` | [`tamasfe/taplo@08f343b`](https://github.com/tamasfe/taplo/tree/08f343be02ce1b20296470396a42f0fa47820449) | MIT |

GitLens requires a licensing distinction. Its root
[`LICENSE`](https://github.com/gitkraken/vscode-gitlens/blob/195975d423d9a12f31d5badfe9db620ea0c13f38/LICENSE#L1-L12)
applies MIT terms outside directories named `plus`; code in `plus` is governed by
[`LICENSE.plus`](https://github.com/gitkraken/vscode-gitlens/blob/195975d423d9a12f31d5badfe9db620ea0c13f38/LICENSE.plus#L1-L12).
It qualifies as source-available for inspection, but it is not uniformly MIT-licensed.

## Ranked Top Ten

### 1. rust-analyzer

**Why it ranks first:** rust-analyzer provides the strongest architectural answer to
H-03, H-04, M-01, M-03, and M-04. The core analyzer keeps its input in memory, performs
incremental updates, and explicitly separates parser, syntax, semantic, IDE, and LSP
boundaries. Its architecture document states that the analyzer itself performs no I/O
and accepts small deltas rather than rescanning and rewriting global snapshots
([`architecture.md:28-35`](https://github.com/rust-lang/rust-analyzer/blob/9c74e78e01d7cd31663f4ecf71e65b1cc4b9ccb8/docs/book/src/contributing/architecture.md#L28-L35)).

**Different handling:** parser recovery returns a tree plus errors instead of turning a
parse defect into a second exception, grammar data generates syntax types, and core
invariants are isolated from LSP and filesystem concerns
([`architecture.md:81-138`](https://github.com/rust-lang/rust-analyzer/blob/9c74e78e01d7cd31663f4ecf71e65b1cc4b9ccb8/docs/book/src/contributing/architecture.md#L81-L138)).
The extension registers work through its context, awaits server start, and has an
explicit stop-and-dispose path
([`main.ts:24-131`](https://github.com/rust-lang/rust-analyzer/blob/9c74e78e01d7cd31663f4ecf71e65b1cc4b9ccb8/editors/code/src/main.ts#L24-L131)).
Logging and server tracing default off
([`package.json:678-700`](https://github.com/rust-lang/rust-analyzer/blob/9c74e78e01d7cd31663f4ecf71e65b1cc4b9ccb8/editors/code/package.json#L678-L700)),
directly contrasting with M-07.

**Quality gate:** the extension runs type checking and linting before its VS Code tests
([`package.json:37-49`](https://github.com/rust-lang/rust-analyzer/blob/9c74e78e01d7cd31663f4ecf71e65b1cc4b9ccb8/editors/code/package.json#L37-L49));
CI covers Rust tests, formatting, Clippy, and multi-platform Extension Host tests
([`ci.yaml:89-218`](https://github.com/rust-lang/rust-analyzer/blob/9c74e78e01d7cd31663f4ecf71e65b1cc4b9ccb8/.github/workflows/ci.yaml#L89-L218),
[`ci.yaml:284-337`](https://github.com/rust-lang/rust-analyzer/blob/9c74e78e01d7cd31663f4ecf71e65b1cc4b9ccb8/.github/workflows/ci.yaml#L284-L337)).

**Caveat:** its architecture is much larger than MyDefrag Syntax needs. The lesson is
the explicit boundaries and incremental state model, not copying its crate count.

### 2. YAML

**Why it ranks second:** Red Hat's YAML extension is the closest direct structural peer:
a TypeScript extension client, a language server, desktop and web entry points, and
multiple layers of editor-host testing.

**Different handling:** activation is restricted to YAML-related languages, with
separate desktop and browser bundles
([`package.json:42-61`](https://github.com/redhat-developer/vscode-yaml/blob/f34239fbe26c5f6f07b0af058c0f483b5fe10b3f/package.json#L42-L61)).
Its extension uses asynchronous `workspace.fs.readFile`, awaits client startup, registers
disposables, and stops the client during deactivation
([`extension.ts:150-255`](https://github.com/redhat-developer/vscode-yaml/blob/f34239fbe26c5f6f07b0af058c0f483b5fe10b3f/src/extension.ts#L150-L255)).
That is a direct alternative to module-load side effects, installation-directory state,
untracked listeners, synchronous reads, and unawaited startup in H-02 and H-04.

**Quality gate:** its build performs clean, lint, and production bundling without local
installation; separate commands run unit, UI, desktop smoke, and web smoke tests
([`package.json:319-334`](https://github.com/redhat-developer/vscode-yaml/blob/f34239fbe26c5f6f07b0af058c0f483b5fe10b3f/package.json#L319-L334)).
CI executes those categories and builds a VSIX artifact
([`CI.yaml:14-115`](https://github.com/redhat-developer/vscode-yaml/blob/f34239fbe26c5f6f07b0af058c0f483b5fe10b3f/.github/workflows/CI.yaml#L14-L115)).

**Caveat:** an established test matrix does not itself prove dependency or package
contents are clean. Those still require audit and archive inspection.

### 3. markdownlint

**Why it ranks third:** markdownlint is the clearest test and single-source-of-truth
example for H-08, M-04, and M-08. Its extension and CLI use the same engine, so editor
behavior and CI behavior can share configuration
([`README.md:485-491`](https://github.com/DavidAnson/vscode-markdownlint/blob/37ac132931794e179f40e956bbe9f27c49d02955/README.md#L485-L491)).

**Different handling:** activation is language-scoped
([`package.json:74-79`](https://github.com/DavidAnson/vscode-markdownlint/blob/37ac132931794e179f40e956bbe9f27c49d02955/package.json#L74-L79)).
The entry point registers its output channel, event handlers, diagnostics, and cleanup
with `context.subscriptions`, including cancellation and file-watcher disposal
([`extension.mjs:912-1016`](https://github.com/DavidAnson/vscode-markdownlint/blob/37ac132931794e179f40e956bbe9f27c49d02955/extension.mjs#L912-L1016)).
Workspace Trust blocks executable configuration in untrusted workspaces rather than
silently running arbitrary project JavaScript.

**Quality gate:** the unit command requires 100% branch, function, and line coverage,
then runs lint, production bundling, generated-schema updates, and a clean-diff check.
UI and web tests are separate
([`package.json:22-32`](https://github.com/DavidAnson/vscode-markdownlint/blob/37ac132931794e179f40e956bbe9f27c49d02955/package.json#L22-L32));
CI runs unit and UI tests across its matrix
([`ci.yml:8-24`](https://github.com/DavidAnson/vscode-markdownlint/blob/37ac132931794e179f40e956bbe9f27c49d02955/.github/workflows/ci.yml#L8-L24)).

**Caveat:** `extension.mjs` is still a large file, and the web-test command installs a
temporary dependency at execution time. The useful lesson is its narrow ownership,
shared engine, generated-output check, and unusually strong measured tests.

### 4. PowerShell

**Why it ranks fourth:** PowerShell demonstrates a mature division between the editor
client and a reusable language/debug server. The repository explicitly identifies
`vscode-powershell` as the LSP client and `PowerShellEditorServices` as the server used by
multiple editors
([`README.md:12-19`](https://github.com/PowerShell/vscode-powershell/blob/03cf548e9ad04209e03e6153cc0443ac7120eac0/README.md#L12-L19)).

**Different handling:** activation is restricted to PowerShell language, debugger, and
specific command events
([`package.json:50-55`](https://github.com/PowerShell/vscode-powershell/blob/03cf548e9ad04209e03e6153cc0443ac7120eac0/package.json#L50-L55)).
The extension awaits session start, uses `context.globalStorageUri`, registers watchers,
and explicitly disposes command registrations, the session, logger, telemetry, and
language configuration
([`extension.ts:206-293`](https://github.com/PowerShell/vscode-powershell/blob/03cf548e9ad04209e03e6153cc0443ac7120eac0/src/extension.ts#L206-L293)).
Those choices directly answer H-02 and provide a useful model for separating MyDefrag's
case-insensitive language semantics from editor wiring in H-05.

**Quality gate:** compile, lint, formatting, packaging, publishing, and Extension Host
testing are separate scripts
([`package.json:108-116`](https://github.com/PowerShell/vscode-powershell/blob/03cf548e9ad04209e03e6153cc0443ac7120eac0/package.json#L108-L116));
CI builds, tests, packages, uploads per-OS VSIX artifacts, and retains test results
([`ci-test.yml:14-90`](https://github.com/PowerShell/vscode-powershell/blob/03cf548e9ad04209e03e6153cc0443ac7120eac0/.github/workflows/ci-test.yml#L14-L90)).

**Caveat:** the client-server split moves complexity; it does not eliminate it. Server
tests and semantics remain part of the release gate.

### 5. GitLens

**Why it ranks fifth:** GitLens is the strongest example of deliberate modularization,
generated sources of truth, performance checks, and layered CI. Its documented design
separates domain packages, CLI providers, orchestration, Node/browser implementations,
webview RPC, and caching
([`architecture.md:11-78`](https://github.com/gitkraken/vscode-gitlens/blob/195975d423d9a12f31d5badfe9db620ea0c13f38/docs/architecture.md#L11-L78),
[`architecture.md:117-140`](https://github.com/gitkraken/vscode-gitlens/blob/195975d423d9a12f31d5badfe9db620ea0c13f38/docs/architecture.md#L117-L140)).

**Different handling:** instead of manually duplicating thousands of contribution and
command identifiers, it generates `package.json` contributions and typed command data
from dedicated sources
([`package.json:31408-31413`](https://github.com/gitkraken/vscode-gitlens/blob/195975d423d9a12f31d5badfe9db620ea0c13f38/package.json#L31408-L31413)).
That is a strong answer to M-04. Activation registers channels, commands, and resources
with the context and delegates lifecycle ownership to a container
([`extension.ts:53-311`](https://github.com/gitkraken/vscode-gitlens/blob/195975d423d9a12f31d5badfe9db620ea0c13f38/src/extension.ts#L53-L311)).

**Quality gate:** CI checks formatting, generated files, bundle size, unit tests,
integration tests against real temporary repositories, packed-package consumption,
multi-editor E2E tests, browser performance, and secret leakage
([`ci.yml:21-187`](https://github.com/gitkraken/vscode-gitlens/blob/195975d423d9a12f31d5badfe9db620ea0c13f38/.github/workflows/ci.yml#L21-L187),
[`ci.yml:228-380`](https://github.com/gitkraken/vscode-gitlens/blob/195975d423d9a12f31d5badfe9db620ea0c13f38/.github/workflows/ci.yml#L228-L380)).

**Caveat:** it activates on `onStartupFinished`, is far larger than this project, and
contains separately licensed `plus` code. Copy its generator, package-boundary, and test
ideas—not its product scale or licensing structure.

### 6. Python

**Why it ranks sixth:** Python demonstrates layered testing and controlled component
activation in a very large extension. It is especially useful for H-08 and M-01 because
it makes unit, functional, debugger, multi-workspace, performance, and smoke tests
separate observable categories
([`package.json:1671-1705`](https://github.com/microsoft/vscode-python/blob/280bd57d9c767b40a845696fe30ff8205dfdc7b8/package.json#L1671-L1705)).

**Different handling:** its entry point catches activation errors, supports restart,
registers log resources, activates components, waits for readiness, and disposes a
central registry during deactivation
([`extension.ts:62-143`](https://github.com/microsoft/vscode-python/blob/280bd57d9c767b40a845696fe30ff8205dfdc7b8/src/client/extension.ts#L62-L143)).
Its activation manager coordinates services concurrently and owns their disposal
([`activationManager.ts:66-85`](https://github.com/microsoft/vscode-python/blob/280bd57d9c767b40a845696fe30ff8205dfdc7b8/src/client/activation/activationManager.ts#L66-L85)).

**Quality gate:** CI creates target-specific VSIX artifacts and runs unit, single- and
multi-workspace, debugger, functional, and packaged smoke tests
([`build.yml:49-110`](https://github.com/microsoft/vscode-python/blob/280bd57d9c767b40a845696fe30ff8205dfdc7b8/.github/workflows/build.yml#L49-L110),
[`build.yml:207-473`](https://github.com/microsoft/vscode-python/blob/280bd57d9c767b40a845696fe30ff8205dfdc7b8/.github/workflows/build.yml#L207-L473)).

**Caveat:** this repository also demonstrates the costs of scale: many dependencies,
legacy infrastructure, and dependency-injection complexity. It is evidence for layered
gates, not a recommendation to introduce an IoC framework into MyDefrag Syntax.

### 7. ESLint

**Why it ranks seventh:** ESLint shows a pragmatic client/server split, staged real
activation, document-scoped synchronization, configuration listeners, and concurrency
control.

**Different handling:** although the manifest uses broad `onStartupFinished`, the entry
point delays full activation until applicable documents or workspace conditions exist,
disposes provisional listeners, and registers later resources with the context
([`extension.ts:70-158`](https://github.com/microsoft/vscode-eslint/blob/c999730b195bd8dc3eaf58435de71b185cb35138/client/src/extension.ts#L70-L158)).
The client owns a map of synchronized documents, refreshes only that set for relevant
workspace/configuration events, and uses a semaphore for migration work
([`client.ts:134-185`](https://github.com/microsoft/vscode-eslint/blob/c999730b195bd8dc3eaf58435de71b185cb35138/client/src/client.ts#L134-L185),
[`client.ts:640-646`](https://github.com/microsoft/vscode-eslint/blob/c999730b195bd8dc3eaf58435de71b185cb35138/client/src/client.ts#L640-L646)).
This is materially different from a configuration change causing an unconditional whole
workspace rescan in M-02.

**Quality gate:** the repository separates clean, compile, lint, unit tests, and client
and server bundles
([`package.json:695-707`](https://github.com/microsoft/vscode-eslint/blob/c999730b195bd8dc3eaf58435de71b185cb35138/package.json#L695-L707)).
CI runs locked installation, lint, compile, and CodeQL across Windows and Linux
([`ci.yml:15-57`](https://github.com/microsoft/vscode-eslint/blob/c999730b195bd8dc3eaf58435de71b185cb35138/.github/workflows/ci.yml#L15-L57)).

**Caveat:** the inspected CI workflow does not run the declared `npm test` command, so it
is weaker than the top six as a complete merge gate. Broad startup activation is also a
compromise, even with staged activation.

### 8. CodeLLDB

**Why it ranks eighth:** CodeLLDB shows explicit disposable ownership, extension-owned
storage, asynchronous filesystem operations, real debugger launch tests, and a
multi-platform native build matrix.

**Different handling:** providers, commands, views, handlers, and managers are all added
to `context.subscriptions`. RPC state uses `context.storageUri`, and filesystem work is
awaited through asynchronous helpers
([`main.ts:64-181`](https://github.com/vadimcn/codelldb/blob/62def434dc22c1d77d4837c4d99cddef7ac3338f/extension/main.ts#L64-L181)).
This directly contrasts with H-02 and H-04. Extension tests launch Cargo build, Cargo
run, and RPC debugging through the editor API
([`extension.test.ts:9-66`](https://github.com/vadimcn/codelldb/blob/62def434dc22c1d77d4837c4d99cddef7ac3338f/tests/extension.test.ts#L9-L66)).

**Quality gate:** CI builds a target matrix, creates platform packages, runs tests, and
assembles release artifacts
([`build.yml:31-188`](https://github.com/vadimcn/codelldb/blob/62def434dc22c1d77d4837c4d99cddef7ac3338f/.github/workflows/build.yml#L31-L188)).

**Caveat:** `onStartupFinished` remains in its activation list
([`package.json:67-71`](https://github.com/vadimcn/codelldb/blob/62def434dc22c1d77d4837c4d99cddef7ac3338f/package.json#L67-L71)).
Its platform-package complexity is justified by native LLDB payloads and should not be
copied into a JavaScript-only extension.

### 9. Typos LSP

**Why it ranks ninth:** Typos LSP is a small, readable example of explicit client restart,
configuration filtering, cleanup, lint/type checks, Extension Host tests, package
creation, and Rust core tests.

**Different handling:** all disposables go into the context; configuration events are
filtered with `affectsConfiguration`; a restart stops the existing client before creating
and awaiting the new one; deactivation stops it again
([`extension.ts:13-58`](https://github.com/tekumara/typos-lsp/blob/8b5d662364ec25c4d7281923137c9020d31da031/src/extension.ts#L13-L58),
[`extension.ts:162-166`](https://github.com/tekumara/typos-lsp/blob/8b5d662364ec25c4d7281923137c9020d31da031/src/extension.ts#L162-L166)).
That provides a compact alternative to H-02 and H-03.

**Quality gate:** pretest runs TypeScript and a production build; CI runs Cargo tests,
formatting, Clippy, locked npm installation, lint, Extension Host tests, and VSIX
packaging
([`package.json:105-114`](https://github.com/tekumara/typos-lsp/blob/8b5d662364ec25c4d7281923137c9020d31da031/package.json#L105-L114),
[`ci.yml:14-42`](https://github.com/tekumara/typos-lsp/blob/8b5d662364ec25c4d7281923137c9020d31da031/.github/workflows/ci.yml#L14-L42)).

**Caveat:** it activates on `onStartupFinished`, and any watched Typos setting triggers a
whole client restart. MyDefrag should copy the ownership and stop/start discipline, but
classify settings more finely as required by M-02.

### 10. Even Better TOML and Taplo

**Why it ranks tenth:** Taplo offers clean separation between the TOML core, LSP, CLI,
JavaScript packages, and VSCodium client. It supports both browser and Node language
clients and keeps cache data under extension-provided storage.

**Different handling:** the extension creates the appropriate browser or Node client,
awaits start, and registers commands through the activation context
([`extension.ts:7-27`](https://github.com/tamasfe/taplo/blob/08f343be02ce1b20296470396a42f0fa47820449/editors/vscode/src/extension.ts#L7-L27)).
Client creation uses `globalStorageUri` and `workspace.fs` instead of an installation
directory
([`client.ts:10-121`](https://github.com/tamasfe/taplo/blob/08f343be02ce1b20296470396a42f0fa47820449/editors/vscode/src/client.ts#L10-L121)).

**Quality gate:** the monorepo CI checks formatting and tests stable, minimum-supported,
WASM, CLI, and core/LSP configurations
([`ci.yaml:35-132`](https://github.com/tamasfe/taplo/blob/08f343be02ce1b20296470396a42f0fa47820449/.github/workflows/ci.yaml#L35-L132)).

**Caveat:** the inspected editor package exposes build scripts but no editor test script
([`package.json:397-406`](https://github.com/tamasfe/taplo/blob/08f343be02ce1b20296470396a42f0fa47820449/editors/vscode/package.json#L397-L406)).
Its core validation is strong, but it is the weakest of the ten for demonstrated
Extension Host coverage.

## Comparison Against Every Named Criticism Finding

| Finding | How the researched extensions handle it differently | Strongest code evidence | MyDefrag Syntax implication |
| --- | --- | --- | --- |
| [C-01: destructive build](MyDefrag-Syntax-Design-and-Code-Criticism.md#critical-finding-c-01-the-build-command-is-a-destructive-deployment-command) | The strongest examples expose build, test, package, publish, and local runtime tests as separate commands. Their inspected manifest build paths do not declare installed-extension deletion or VSCodium registry edits. | [YAML scripts](https://github.com/redhat-developer/vscode-yaml/blob/f34239fbe26c5f6f07b0af058c0f483b5fe10b3f/package.json#L319-L334), [PowerShell scripts](https://github.com/PowerShell/vscode-powershell/blob/03cf548e9ad04209e03e6153cc0443ac7120eac0/package.json#L108-L116) | Make `build` output-only; make installation an explicit, separately named command; remove deployment from `prepare`. |
| [H-01: certain provider failure](MyDefrag-Syntax-Design-and-Code-Criticism.md#high-finding-h-01-batch-document-links-contain-a-certain-runtime-failure) | Static lint/type checks and real editor-host/UI tests make undefined identifiers and API-constructor misuse more likely to fail before release. | [markdownlint coverage and UI gates](https://github.com/DavidAnson/vscode-markdownlint/blob/37ac132931794e179f40e956bbe9f27c49d02955/package.json#L22-L32), [YAML UI and smoke tests](https://github.com/redhat-developer/vscode-yaml/blob/f34239fbe26c5f6f07b0af058c0f483b5fe10b3f/package.json#L319-L334) | Add ESLint/type checking and Extension Host tests that invoke the batch-link provider with spaced, quoted, missing, and malformed paths. |
| [H-02: lifecycle and state](MyDefrag-Syntax-Design-and-Code-Criticism.md#high-finding-h-02-extension-lifecycle-and-state-ownership-are-poorly-designed) | Work starts in `activate`; disposables are context-owned; clients stop in `deactivate`; durable files use `globalStorageUri` or `storageUri`. | [PowerShell lifecycle](https://github.com/PowerShell/vscode-powershell/blob/03cf548e9ad04209e03e6153cc0443ac7120eac0/src/extension.ts#L206-L293), [CodeLLDB storage and disposal](https://github.com/vadimcn/codelldb/blob/62def434dc22c1d77d4837c4d99cddef7ac3338f/extension/main.ts#L64-L181) | Remove module-load I/O/listeners, use platform storage, key state by resource/workspace, and make UI lazy. |
| [H-03: recovery throws again](MyDefrag-Syntax-Design-and-Code-Criticism.md#high-finding-h-03-server-error-recovery-can-throw-a-second-exception) | Recovery owns explicit states: rust-analyzer can stop and dispose after startup failure; Typos stops an old client before creating a replacement. Parser contracts return errors with partial trees. | [rust-analyzer startup recovery](https://github.com/rust-lang/rust-analyzer/blob/9c74e78e01d7cd31663f4ecf71e65b1cc4b9ccb8/editors/code/src/main.ts#L116-L131), [parser invariant](https://github.com/rust-lang/rust-analyzer/blob/9c74e78e01d7cd31663f4ecf71e65b1cc4b9ccb8/docs/book/src/contributing/architecture.md#L81-L88), [Typos restart](https://github.com/tekumara/typos-lsp/blob/8b5d662364ec25c4d7281923137c9020d31da031/src/extension.ts#L41-L58) | Return immediately after a failed parse result and test each fault boundary; never dereference an object whose creation failed. |
| [H-04: synchronous host I/O](MyDefrag-Syntax-Design-and-Code-Criticism.md#high-finding-h-04-synchronous-i-o-blocks-both-extension-and-language-server-hosts) | Editor clients use async workspace/storage APIs, while rust-analyzer isolates an incremental in-memory semantic core from I/O. | [YAML async reads](https://github.com/redhat-developer/vscode-yaml/blob/f34239fbe26c5f6f07b0af058c0f483b5fe10b3f/src/extension.ts#L176-L187), [rust-analyzer incremental core](https://github.com/rust-lang/rust-analyzer/blob/9c74e78e01d7cd31663f4ecf71e65b1cc4b9ccb8/docs/book/src/contributing/architecture.md#L28-L35), [CodeLLDB async storage](https://github.com/vadimcn/codelldb/blob/62def434dc22c1d77d4837c4d99cddef7ac3338f/extension/main.ts#L142-L181) | Replace `spawnSync` and synchronous tree/file/snapshot operations with cancellable async work, limits, debouncing, and incremental state. |
| [H-05: case-insensitive navigation](MyDefrag-Syntax-Design-and-Code-Criticism.md#high-finding-h-05-navigation-is-incorrect-for-a-case-insensitive-language) | Mature language extensions put semantic resolution in one server/analyzer rather than duplicating regular expressions in the client. PowerShell's editor client delegates language semantics to PowerShellEditorServices; rust-analyzer keeps parser and semantic boundaries explicit. | [PowerShell client/server boundary](https://github.com/PowerShell/vscode-powershell/blob/03cf548e9ad04209e03e6153cc0443ac7120eac0/README.md#L12-L19), [rust-analyzer boundaries](https://github.com/rust-lang/rust-analyzer/blob/9c74e78e01d7cd31663f4ecf71e65b1cc4b9ccb8/docs/book/src/contributing/architecture.md#L208-L241) | Put definition/reference semantics in the language server, define one canonical case-folding rule, derive file coverage from registration, and add mixed-case tests. |
| [H-06: non-reproducible packaging](MyDefrag-Syntax-Design-and-Code-Criticism.md#high-finding-h-06-packaging-and-publishing-are-not-reproducible-or-fail-safe) | Repositories pin packaging tools, use locked installs, create named VSIX artifacts in CI, and keep package/publish separate from build. GitLens additionally packages without dependency traversal. | [YAML CI VSIX](https://github.com/redhat-developer/vscode-yaml/blob/f34239fbe26c5f6f07b0af058c0f483b5fe10b3f/.github/workflows/CI.yaml#L35-L78), [Python named artifacts](https://github.com/microsoft/vscode-python/blob/280bd57d9c767b40a845696fe30ff8205dfdc7b8/.github/workflows/build.yml#L33-L110), [GitLens package command](https://github.com/gitkraken/vscode-gitlens/blob/195975d423d9a12f31d5badfe9db620ea0c13f38/package.json#L31430-L31438) | Use a clean allowlisted staging tree, exact versioned artifact path and hash, locally pinned tools, checked exit codes, and an archive-manifest test. |
| [H-07: dependency advisories](MyDefrag-Syntax-Design-and-Code-Criticism.md#high-finding-h-07-production-dependencies-contain-unresolved-high-severity-advisories) | Locked installs, CodeQL, dependency checks, minimal bundles, and unused-dependency checks make dependency drift observable. They do not prove zero vulnerabilities. | [ESLint CodeQL and locked install](https://github.com/microsoft/vscode-eslint/blob/c999730b195bd8dc3eaf58435de71b185cb35138/.github/workflows/ci.yml#L15-L57), [rust-analyzer `cargo-machete`](https://github.com/rust-lang/rust-analyzer/blob/9c74e78e01d7cd31663f4ecf71e65b1cc4b9ccb8/.github/workflows/ci.yaml#L131-L143), [YAML dependency check script](https://github.com/redhat-developer/vscode-yaml/blob/f34239fbe26c5f6f07b0af058c0f483b5fe10b3f/package.json#L319-L337) | Remove build-only runtime dependencies, audit the staged VSIX dependency graph, and document reachability for any accepted advisory. |
| [H-08: false confidence from tests](MyDefrag-Syntax-Design-and-Code-Criticism.md#high-finding-h-08-the-tests-create-false-confidence-around-the-riskiest-code) | The strongest peers distinguish unit, integration, UI, Extension Host, packaged smoke, web, performance, and platform tests instead of presenting one aggregate count. | [Python test categories](https://github.com/microsoft/vscode-python/blob/280bd57d9c767b40a845696fe30ff8205dfdc7b8/package.json#L1679-L1705), [GitLens layered CI](https://github.com/gitkraken/vscode-gitlens/blob/195975d423d9a12f31d5badfe9db620ea0c13f38/.github/workflows/ci.yml#L82-L187), [markdownlint coverage threshold](https://github.com/DavidAnson/vscode-markdownlint/blob/37ac132931794e179f40e956bbe9f27c49d02955/package.json#L22-L32) | Add lint/type gates, Extension Host provider tests, server fault tests, disposable-profile VSIX smoke, and per-category coverage/reporting. |
| [M-01: oversized modules](MyDefrag-Syntax-Design-and-Code-Criticism.md#medium-finding-m-01-the-architecture-is-dominated-by-oversized-modules) | Rust analyzer uses explicit crate/API boundaries; YAML separates desktop/browser clients and the server; GitLens uses domain and environment packages. | [rust-analyzer code map](https://github.com/rust-lang/rust-analyzer/blob/9c74e78e01d7cd31663f4ecf71e65b1cc4b9ccb8/docs/book/src/contributing/architecture.md#L51-L138), [GitLens architecture](https://github.com/gitkraken/vscode-gitlens/blob/195975d423d9a12f31d5badfe9db620ea0c13f38/docs/architecture.md#L11-L78) | Split by capability and ownership: activation, commands/providers, storage, process execution, diagnostics, scanning, and semantic engine. |
| [M-02: broad configuration work](MyDefrag-Syntax-Design-and-Code-Criticism.md#medium-finding-m-02-configuration-changes-trigger-disproportionate-work) | ESLint maintains a synchronized-document set; Typos filters changes with `affectsConfiguration`; GitLens documents caches, lazy loading, and debouncing. | [ESLint synchronized documents](https://github.com/microsoft/vscode-eslint/blob/c999730b195bd8dc3eaf58435de71b185cb35138/client/src/client.ts#L134-L185), [Typos filter](https://github.com/tekumara/typos-lsp/blob/8b5d662364ec25c4d7281923137c9020d31da031/src/extension.ts#L20-L35), [GitLens cache strategy](https://github.com/gitkraken/vscode-gitlens/blob/195975d423d9a12f31d5badfe9db620ea0c13f38/docs/architecture.md#L69-L76) | Classify settings as UI-only, logger-only, document revalidation, workspace rescan, or restart-required and test each class. |
| [M-03: diagnostic persistence conflict](MyDefrag-Syntax-Design-and-Code-Criticism.md#medium-finding-m-03-diagnostic-persistence-conflicts-with-workspace-wide-validation) | Language servers own diagnostics in their live document/workspace model; rust-analyzer maintains incremental in-memory state instead of a client-written global JSON snapshot. | [rust-analyzer ground state](https://github.com/rust-lang/rust-analyzer/blob/9c74e78e01d7cd31663f4ecf71e65b1cc4b9ccb8/docs/book/src/contributing/architecture.md#L22-L35), [ESLint synchronized lifecycle](https://github.com/microsoft/vscode-eslint/blob/c999730b195bd8dc3eaf58435de71b185cb35138/client/src/client.ts#L482-L540) | Make the server's resource-keyed diagnostic model authoritative; closing an editor must not erase a workspace diagnostic. Persist only if a proven product requirement exists. |
| [M-04: partial sources of truth](MyDefrag-Syntax-Design-and-Code-Criticism.md#medium-finding-m-04-multiple-partial-sources-of-truth-invite-semantic-drift) | Generated grammar/types, generated contributions/command IDs, and a shared editor/CLI validation engine reduce manual duplication. | [rust-analyzer generated grammar](https://github.com/rust-lang/rust-analyzer/blob/9c74e78e01d7cd31663f4ecf71e65b1cc4b9ccb8/docs/book/src/contributing/architecture.md#L91-L118), [GitLens generators](https://github.com/gitkraken/vscode-gitlens/blob/195975d423d9a12f31d5badfe9db620ea0c13f38/package.json#L31408-L31413), [markdownlint shared engine](https://github.com/DavidAnson/vscode-markdownlint/blob/37ac132931794e179f40e956bbe9f27c49d02955/README.md#L485-L491) | Establish one declarative language model or automated equivalence checks for grammar, parser, completion, hover, highlighting, case rules, and translations. |
| [M-05: repository hygiene](MyDefrag-Syntax-Design-and-Code-Criticism.md#medium-finding-m-05-repository-hygiene-is-poor) | Mature repositories separate source, tests, docs, packages, generated outputs, and CI artifacts; generated-file checks detect accidental drift. | [GitLens generated-file CI](https://github.com/gitkraken/vscode-gitlens/blob/195975d423d9a12f31d5badfe9db620ea0c13f38/.github/workflows/ci.yml#L21-L78), [markdownlint clean-diff test](https://github.com/DavidAnson/vscode-markdownlint/blob/37ac132931794e179f40e956bbe9f27c49d02955/package.json#L22-L32) | Define a content taxonomy, migrate tracked evidence and binaries deliberately, and reject unexpected package roots. Do not solve already-tracked clutter with ignore entries alone. |
| [M-06: documentation liability](MyDefrag-Syntax-Design-and-Code-Criticism.md#medium-finding-m-06-documentation-volume-has-become-a-liability) | Strong peers provide a navigable architecture or contributor guide and derive repetitive reference material from source. | [rust-analyzer architecture](https://github.com/rust-lang/rust-analyzer/blob/9c74e78e01d7cd31663f4ecf71e65b1cc4b9ccb8/docs/book/src/contributing/architecture.md), [GitLens architecture](https://github.com/gitkraken/vscode-gitlens/blob/195975d423d9a12f31d5badfe9db620ea0c13f38/docs/architecture.md), [PowerShell development guide](https://github.com/PowerShell/vscode-powershell/blob/03cf548e9ad04209e03e6153cc0443ac7120eac0/docs/development.md) | Create a short documentation map, designate canonical documents, generate reference data, and remove byte-identical copies after a reviewed migration. |
| [M-07: intrusive logging](MyDefrag-Syntax-Design-and-Code-Criticism.md#medium-finding-m-07-logging-defaults-are-intrusive-and-expensive) | rust-analyzer defaults both server trace and extension logging off and uses the editor's log-level control. Other peers register output channels for lifecycle cleanup without automatically forcing them visible. | [rust-analyzer logging defaults](https://github.com/rust-lang/rust-analyzer/blob/9c74e78e01d7cd31663f4ecf71e65b1cc4b9ccb8/editors/code/package.json#L678-L700), [markdownlint channel ownership](https://github.com/DavidAnson/vscode-markdownlint/blob/37ac132931794e179f40e956bbe9f27c49d02955/extension.mjs#L912-L930) | Default debug off, log asynchronously, redact paths where appropriate, define retention, and show output only on user request or actionable failure. |
| [M-08: no continuous gate](MyDefrag-Syntax-Design-and-Code-Criticism.md#medium-finding-m-08-the-project-has-no-continuous-quality-gate) | Every selected repository has a CI workflow. The strongest run cross-platform tests, package creation, generated-diff checks, E2E tests, performance limits, static analysis, and artifact upload. | [rust-analyzer CI](https://github.com/rust-lang/rust-analyzer/blob/9c74e78e01d7cd31663f4ecf71e65b1cc4b9ccb8/.github/workflows/ci.yaml), [YAML CI](https://github.com/redhat-developer/vscode-yaml/blob/f34239fbe26c5f6f07b0af058c0f483b5fe10b3f/.github/workflows/CI.yaml), [GitLens CI](https://github.com/gitkraken/vscode-gitlens/blob/195975d423d9a12f31d5badfe9db620ea0c13f38/.github/workflows/ci.yml) | Add a required clean-environment workflow for lint/type, tests by category, production audit, package manifest, VSIX smoke, and documentation/link checks. |

The lower-severity list in the criticism report has no individual IDs, so it is not
expanded into additional matrix rows. Its issues are covered by the same controls:
linting for unused imports and inconsistent identifiers, explicit startup ordering,
controlled activation failure, parser-mode invariants, generated manifest checks, and
package/dependency gates.

## Patterns Worth Adopting

The highest-value patterns are smaller than the exemplar repositories:

1. **Use Red Hat YAML's extension shape.** Keep the editor client thin, use one semantic
   server, await startup, dispose it explicitly, and test desktop, web, UI, and smoke
   paths separately.
2. **Use markdownlint's test contract.** Establish real branch thresholds for the
   critical modules and require generated artifacts to leave `git diff` clean.
3. **Use rust-analyzer's state boundary.** Keep parsing and semantic analysis independent
   of filesystem I/O, accept incremental changes, and return structured partial results
   plus errors.
4. **Use PowerShell's lifecycle and storage ownership.** Put all resources under the
   activation context and all durable state under platform-provided storage.
5. **Use GitLens's generation pattern selectively.** Generate repeated contribution,
   command, and semantic metadata from one source and verify generated files in CI.
6. **Use Python and GitLens test-category reporting.** Report unit, parser/server,
   Extension Host, package, smoke, and performance results separately.

## Patterns Not to Copy Blindly

- Do not copy `onStartupFinished` from ESLint, GitLens, CodeLLDB, or Typos unless a
  documented feature cannot use language, command, debugger, or workspace activation.
- Do not introduce Python's dependency-injection and service scale into a smaller
  extension. Straightforward capability modules are sufficient.
- Do not treat GitLens's source visibility as uniform MIT licensing; `plus` has separate
  terms.
- Do not copy markdownlint's runtime `npm install --no-save` web-test setup into an
  offline or reproducible release gate. Pin and install all test tools during the locked
  dependency step.
- Do not treat Taplo's strong Rust tests as proof of editor integration. MyDefrag needs a
  real Extension Host and packaged-VSIX gate.
- Do not treat CodeQL, lockfiles, or a clean audit on one day as proof that dependency
  risk is permanently resolved.

## Recommended MyDefrag Syntax Application Order

1. **Safety boundary:** replace the destructive `build`/`prepare` path and establish
   separate build, package, install-local, smoke, and publish commands.
2. **Static and runtime correctness:** add ESLint/type checking; fix H-01 and H-03; run
   providers and activation inside an Extension Host.
3. **Lifecycle and state:** move module-load work into `activate`, register every
   disposable, use platform storage, make output/logging lazy, and await client start.
4. **Semantic ownership:** move definition/reference behavior to the server, define the
   case-insensitive identifier invariant once, and cross-check all language artifacts.
5. **Responsiveness:** remove synchronous process and filesystem work, add cancellation
   and bounded concurrency, and replace global snapshot rewrites with incremental state.
6. **Release integrity:** package from a clean allowlisted staging tree, inspect exact
   contents, audit production reachability, hash the artifact, and smoke the exact VSIX
   in an isolated VSCodium profile.
7. **Continuous governance:** make those checks required CI jobs and present results by
   test category rather than one aggregate count.

This order follows the criticism report's P0/P1/P2 sequence. Architecture cleanup is not
allowed to postpone the build-safety, runtime-failure, and release-integrity fixes.

## Evidence and Reproduction Commands

Installed-state evidence was collected with:

```powershell
codium --version
codium --list-extensions --show-versions
```

The verified VSCodium version was `1.143.17232` on `x64`. The ten installed versions are
listed in the snapshot table above.

Exact upstream source identifiers can be refreshed without checking out files:

```powershell
$researchRoot = 'C:\Users\david\AppData\Local\Temp\codex-vscodium-extension-research-f89ff614'
git clone --filter=blob:none --depth 1 --no-checkout `
  https://github.com/rust-lang/rust-analyzer.git `
  "$researchRoot\rust-analyzer"
git -C "$researchRoot\rust-analyzer" rev-parse HEAD
git -C "$researchRoot\rust-analyzer" show HEAD:editors/code/src/main.ts
```

The comparison baseline is the 766-line local report:

```text
D:\Script\MyDefrag-syntax\docs\MyDefrag-Syntax-Design-and-Code-Criticism.md
```

The current project commit observed during research was
`64fe9db180638ea4681ee1e8c8d676a422b8c453`, matching the criticism report's reviewed
commit. The criticism report was an existing untracked file and was not modified by this
research.

## Limitations

- The source review was static. It did not build or execute the ten upstream projects.
- Local installation proves that these extension IDs are installed in this VSCodium
  profile; it does not prove current Open VSX availability on another machine.
- Upstream commits can be newer than installed packages. Immutable links preserve exactly
  what was inspected, but installed behavior may differ.
- CI configuration shows intended gates, not that every current upstream run is green.
  No GitHub status API result was used as a release assertion.
- Dependency-control patterns were inspected, but fresh dependency audits were not run
  for the ten third-party repositories. No extension is labeled vulnerability-free.
- Best practice is contextual. Native debugger packaging in CodeLLDB and the scale of
  Python or GitLens are not proportionate templates for MyDefrag Syntax.
- This report compares how other projects structure controls. It does not cancel or
  downgrade any finding in the criticism report.

## Conclusion

The top ten show that the criticism items are neither unavoidable consequences of a
feature-rich extension nor problems that require a wholesale rewrite. The strongest
alternatives are concrete and incremental: safe script separation, narrow activation,
context-owned resources, platform storage, async boundaries, one semantic owner,
generated equivalence, layered Extension Host/package tests, and required CI.

For MyDefrag Syntax, the most appropriate composite model is Red Hat YAML's thin
client/server and test structure, markdownlint's coverage and shared-engine discipline,
rust-analyzer's semantic and incremental-state boundaries, and PowerShell's lifecycle
and storage ownership. GitLens supplies useful generator and CI ideas, but its scale and
licensing model should remain outside the target architecture.
