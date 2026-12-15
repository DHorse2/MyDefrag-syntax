const { spawnSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');
const { randomUUID } = require('node:crypto');

const projectRoot = path.resolve(__dirname, '..');
const sourceRoot = path.join(projectRoot, 'src');
const manifest = require('../package.json');

function runtimeScripts(directory) {
    return fs.readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
        if (entry.name.includes('.sync-conflict-')) return [];
        const entryPath = path.join(directory, entry.name);
        if (entry.isDirectory()) return runtimeScripts(entryPath);
        return entry.isFile() && /\.[cm]?js$/i.test(entry.name) && !entry.name.endsWith('.test.js')
            ? [entryPath] : [];
    });
}

function ensureOutputDirectory(directory) {
    fs.mkdirSync(directory, { recursive: true });
    if (!fs.lstatSync(directory).isDirectory()) {
        throw new Error(`Expected a regular build output directory: ${directory}`);
    }
    return directory;
}

const scripts = runtimeScripts(sourceRoot).sort();
if (!scripts.includes(path.resolve(projectRoot, manifest.main))) {
    throw new Error(`Extension entry point is missing from src: ${manifest.main}`);
}

for (const script of scripts) {
    const result = spawnSync(process.execPath, ['--check', script], { stdio: 'inherit' });
    if (result.error) throw result.error;
    if (result.status !== 0) process.exit(result.status ?? 1);
}

const artifacts = ensureOutputDirectory(path.join(projectRoot, 'artifacts'));
const output = ensureOutputDirectory(path.join(artifacts, 'build'));
const reportPath = path.join(output, 'runtime-checks.json');
const pending = path.join(output, `runtime-checks-${randomUUID()}.tmp`);
try {
    fs.writeFileSync(pending, JSON.stringify({
        extension: `${manifest.publisher}.${manifest.name}@${manifest.version}`,
        checkedFiles: scripts.map((file) => path.relative(projectRoot, file).split(path.sep).join('/'))
    }, null, 2) + '\n', { flag: 'wx' });
    fs.renameSync(pending, reportPath);
} finally {
    fs.rmSync(pending, { force: true });
}
console.log(`Checked ${scripts.length} JavaScript files. Report: ${reportPath}`);
