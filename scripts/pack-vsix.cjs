const { spawnSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const { randomUUID } = require('node:crypto');

const projectRoot = path.resolve(__dirname, '..');
const vsce = path.join(projectRoot, 'node_modules', '@vscode', 'vsce', 'vsce');
const output = process.argv[2];
const sourcePaths = [
    '.vscodeignore', 'package.json', 'package-lock.json', 'readme.md', 'LICENSE.md',
    'mydefrag-syntax.ini', 'src', 'resources', 'snippets', 'syntaxes', 'language',
    'docs/MyDefrag Help', 'build/language/catalogs', 'build/language/keyword-maps'
];

function run(command, args, options) {
    const result = spawnSync(command, args, { stdio: 'inherit', ...options });
    if (result.error) throw result.error;
    if (result.status !== 0) {
        throw new Error(command + ' failed (' + (result.signal || 'exit ' + result.status) + ').');
    }
}

function includeSource(source) {
    const name = path.basename(source);
    if (/\.sync-conflict-|^~syncthing~|\.test\.[cm]?js$/i.test(name)) return false;
    const entry = fs.lstatSync(source);
    return entry.isDirectory() || entry.isFile();
}

if (!output || !path.isAbsolute(output) || path.extname(output).toLowerCase() !== '.vsix') {
    throw new Error('Specify an absolute .vsix output path.');
}
if (!fs.existsSync(vsce)) throw new Error('The local @vscode/vsce package is missing. Run npm ci first.');

const outputDirectory = path.dirname(output);
fs.mkdirSync(outputDirectory, { recursive: true });
const pending = path.join(outputDirectory, '.mydefrag-' + randomUUID() + '.vsix');
const staging = fs.mkdtempSync(path.join(os.tmpdir(), 'mydefrag-vsix-'));
try {
    for (const sourcePath of sourcePaths) {
        fs.cpSync(path.join(projectRoot, sourcePath), path.join(staging, sourcePath), {
            recursive: true,
            filter: includeSource
        });
    }

    // VSCE can include extraneous packages from an existing node_modules tree.
    const env = { ...process.env };
    // npm exports the original project prefix and package paths to lifecycle scripts.
    for (const name of Object.keys(env)) {
        if (/^npm_(?:config_(?:local_prefix|global|prefix|include)|package_)/i.test(name)) delete env[name];
    }
    run('npm ci --omit=dev --ignore-scripts --no-audit --no-fund --prefer-offline',
        [], { cwd: staging, env, shell: true });
    run(process.execPath, [vsce, 'package', '--out', pending], { cwd: staging, env });
    fs.renameSync(pending, output);
    console.log('VSIX: ' + output);
} finally {
    fs.rmSync(pending, { force: true });
    // The only recursive removal is the temporary directory created by mkdtempSync above.
    fs.rmSync(staging, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 });
}
