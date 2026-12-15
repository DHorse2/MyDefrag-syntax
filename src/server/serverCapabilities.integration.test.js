'use strict';

const assert = require('node:assert/strict');
const { spawn, execFileSync } = require('node:child_process');
const fs = require('node:fs/promises');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const { pathToFileURL } = require('node:url');
const {
    createMessageConnection,
    StreamMessageReader,
    StreamMessageWriter
} = require('vscode-jsonrpc/node');

test('language server does not advertise client-side definition or reference providers', async (t) => {
    const projectRoot = path.resolve(__dirname, '..', '..');
    const server = spawn(process.execPath, [path.join(__dirname, 'server.js'), '--stdio'], {
        cwd: projectRoot,
        stdio: ['pipe', 'pipe', 'pipe'],
        windowsHide: true
    });
    const serverExit = new Promise(resolve => server.once('exit', resolve));
    let stderr = '';
    server.stderr.setEncoding('utf8');
    server.stderr.on('data', chunk => { stderr += chunk; });

    const connection = createMessageConnection(
        new StreamMessageReader(server.stdout),
        new StreamMessageWriter(server.stdin)
    );
    connection.onRequest('workspace/workspaceFolders', () => []);
    connection.onRequest('client/registerCapability', () => null);
    connection.onNotification('window/logMessage', () => {});
    connection.listen();

    t.after(() => {
        connection.dispose();
        if (server.exitCode === null && !server.killed) server.kill();
    });

    const initializeResult = await connection.sendRequest('initialize', {
        processId: process.pid,
        rootUri: null,
        capabilities: {},
        initializationOptions: {
            locale: 'en',
            excludes: {
                mydfrgExcludes: [],
                fileExcludes: {},
                searchExcludes: {}
            },
            config: {
                source: 'Server capability integration test',
                iniData: {},
                isDebugOn: false,
                verboseLevel: 0,
                isLogOn: false,
                referenceRelativePathLevel: 2,
                referenceContainsMacrosLevel: 3,
                referenceFileFoundLevel: 3,
                referenceFileNotFoundLevel: 1,
                fragmentParentLevel: 4,
                iniErrors: []
            }
        }
    });

    assert.equal(initializeResult.capabilities.definitionProvider, undefined, stderr);
    assert.equal(initializeResult.capabilities.referencesProvider, undefined, stderr);

    connection.sendNotification('initialized', {});
    await connection.sendRequest('shutdown');
    connection.sendNotification('exit');
    await serverExit;

    assert.doesNotMatch(
        stderr,
        /server\.js:onInitialize: Error returned from initialization/,
        stderr
    );
});

test('language server validates executable raw preview documents', async (t) => {
    const projectRoot = path.resolve(__dirname, '..', '..');
    const server = spawn(process.execPath, [path.join(__dirname, 'server.js'), '--stdio'], {
        cwd: projectRoot,
        stdio: ['pipe', 'pipe', 'pipe'],
        windowsHide: true
    });
    const serverExit = new Promise(resolve => server.once('exit', resolve));
    let stderr = '';
    server.stderr.setEncoding('utf8');
    server.stderr.on('data', chunk => { stderr += chunk; });

    const connection = createMessageConnection(
        new StreamMessageReader(server.stdout),
        new StreamMessageWriter(server.stdin)
    );
    connection.onRequest('workspace/workspaceFolders', () => []);
    connection.onRequest('client/registerCapability', () => null);
    connection.onNotification('window/logMessage', () => {});
    connection.listen();

    t.after(() => {
        connection.dispose();
        if (server.exitCode === null && !server.killed) server.kill();
    });

    await connection.sendRequest('initialize', {
        processId: process.pid,
        rootUri: null,
        capabilities: {},
        initializationOptions: {
            locale: 'en',
            config: { isLogOn: false },
            excludes: {
                mydfrgExcludes: [],
                fileExcludes: {},
                searchExcludes: {}
            }
        }
    });
    connection.sendNotification('initialized', {});

    const previewUri = 'untitled:/D%3A/Preview/invalid.preview-raw.myd?mode=raw';
    const diagnosticsPromise = new Promise((resolve, reject) => {
        const timeout = setTimeout(
            () => reject(new Error(`Timed out waiting for raw preview diagnostics.\n${stderr}`)),
            5000
        );
        connection.onNotification('textDocument/publishDiagnostics', params => {
            if (params.uri !== previewUri) return;
            clearTimeout(timeout);
            resolve(params.diagnostics);
        });
    });

    connection.sendNotification('textDocument/didOpen', {
        textDocument: {
            uri: previewUri,
            languageId: 'mydfrg',
            version: 1,
            text: 'ThisIsNotAValidMyDefragStatement()'
        }
    });

    const diagnostics = await diagnosticsPromise;
    assert.ok(diagnostics.length > 0, stderr);

    await connection.sendRequest('shutdown');
    connection.sendNotification('exit');
    await serverExit;
});

test('Git ignores generated scripts during scans and editor validation', { timeout: 20000 }, async t => {
    const root = await fs.mkdtemp(path.join(os.tmpdir(), 'mydfrg-git-ignore-'));
    t.after(() => fs.rm(root, { recursive: true, force: true }));
    const git = (...args) => execFileSync('git', args, { cwd: root, stdio: 'pipe', windowsHide: true });
    try {
        git('init', '-q');
    } catch (error) {
        if (error.code !== 'ENOENT') throw error;
        t.skip('Git is unavailable');
        return;
    }

    const invalidScript = 'ThisIsNotAValidMyDefragStatement()';
    const ignored = '.codex/runs/2026/generated script.MyD';
    const tracked = '.codex/runs/2026/tracked.MyD';
    const nestedIgnored = 'nested/generated.MyDc';
    const kept = 'nested/keep.MyDc';
    const localIgnored = 'local.MyD';
    const globalIgnored = 'global.MyD';
    const plain = 'plain.MyD';
    const initialRules = '/.codex/runs/\n';
    for (const file of [ignored, tracked, nestedIgnored, kept, localIgnored, globalIgnored, plain]) {
        await fs.mkdir(path.dirname(path.join(root, file)), { recursive: true });
        await fs.writeFile(path.join(root, file), invalidScript);
    }
    await fs.writeFile(path.join(root, '.gitignore'), initialRules);
    await fs.writeFile(path.join(root, 'nested/.gitignore'), '*.MyDc\n!keep.MyDc\n');
    await fs.mkdir(path.join(root, '.git/info'), { recursive: true });
    await fs.writeFile(path.join(root, '.git/info/exclude'), '/local.MyD\n');
    const globalRules = path.join(root, 'global-ignore');
    await fs.writeFile(globalRules, '/global.MyD\n');
    git('config', 'core.excludesFile', globalRules);
    git('add', '-f', '--', tracked);

    const projectRoot = path.resolve(__dirname, '..', '..');
    const server = spawn(process.execPath, [path.join(__dirname, 'server.js'), '--stdio'], {
        cwd: projectRoot,
        stdio: ['pipe', 'pipe', 'pipe'],
        windowsHide: true
    });
    const serverExit = new Promise(resolve => server.once('exit', resolve));
    let stderr = '';
    server.stderr.setEncoding('utf8');
    server.stderr.on('data', chunk => { stderr += chunk; });
    const connection = createMessageConnection(
        new StreamMessageReader(server.stdout),
        new StreamMessageWriter(server.stdin)
    );
    const uri = file => pathToFileURL(path.join(root, file)).toString();
    const workspaceFolders = [{ uri: uri(''), name: 'Git ignore test' }];
    const shouldStaySilent = new Set([ignored, nestedIgnored, localIgnored, globalIgnored].map(uri));
    const unexpectedDiagnostics = new Set();
    const waiters = new Set();
    connection.onRequest('workspace/workspaceFolders', () => workspaceFolders);
    connection.onRequest('client/registerCapability', () => null);
    connection.onNotification('window/logMessage', () => {});
    connection.onNotification('textDocument/publishDiagnostics', event => {
        if (shouldStaySilent.has(event.uri) && event.diagnostics.length > 0) {
            unexpectedDiagnostics.add(event.uri);
        }
        for (const waiter of waiters) {
            if (waiter.uri === event.uri && waiter.matches(event.diagnostics)) {
                waiter.resolve(event.diagnostics);
            }
        }
    });
    const waitForDiagnostics = (file, matches) => new Promise((resolve, reject) => {
        const timeout = setTimeout(() => reject(new Error('Timed out waiting for diagnostics for ' + file + '\n' + stderr)), 5000);
        timeout.unref();
        const waiter = {
            uri: uri(file),
            matches,
            resolve: result => {
                clearTimeout(timeout);
                waiters.delete(waiter);
                resolve(result);
            }
        };
        waiters.add(waiter);
    });
    const hasErrors = result => result.length > 0;
    const isClear = result => result.length === 0;
    connection.listen();
    t.after(async () => {
        connection.dispose();
        if (server.exitCode === null && !server.killed) server.kill();
        await serverExit;
    });

    await connection.sendRequest('initialize', {
        processId: process.pid,
        rootUri: uri(''),
        workspaceFolders,
        capabilities: { workspace: { workspaceFolders: true } },
        initializationOptions: {
            locale: 'en',
            config: { isLogOn: false },
            excludes: { mydfrgExcludes: [], fileExcludes: {}, searchExcludes: {} }
        }
    });
    connection.sendNotification('initialized', {});

    const scanned = Promise.all([kept, tracked, plain].map(file => waitForDiagnostics(file, hasErrors)));
    connection.sendNotification('workspace/didChangeConfiguration', { settings: {} });
    await scanned;

    const opened = waitForDiagnostics(ignored, isClear);
    connection.sendNotification('textDocument/didOpen', {
        textDocument: { uri: uri(ignored), languageId: 'mydfrg', version: 1, text: invalidScript }
    });
    await opened;

    await fs.writeFile(path.join(root, '.gitignore'), initialRules + '/plain.MyD\n');
    const cleared = waitForDiagnostics(plain, isClear);
    const notifyIgnoreChange = () => connection.sendNotification('workspace/didChangeWatchedFiles', {
        changes: [{ uri: uri('.gitignore'), type: 2 }]
    });
    notifyIgnoreChange();
    await cleared;

    shouldStaySilent.delete(uri(ignored));
    await fs.writeFile(path.join(root, '.gitignore'), '');
    const revalidated = Promise.all([ignored, plain].map(file => waitForDiagnostics(file, hasErrors)));
    notifyIgnoreChange();
    await revalidated;
    assert.deepEqual([...unexpectedDiagnostics], []);

    await connection.sendRequest('shutdown');
    connection.sendNotification('exit');
    await serverExit;
});
