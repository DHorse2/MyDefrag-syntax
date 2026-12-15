'use strict';

const { spawn } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');

function getRepositoryRoot(directory, roots) {
    if (roots.has(directory)) return roots.get(directory);

    const parent = path.dirname(directory);
    let root;
    if (fs.existsSync(path.join(directory, '.git'))) {
        root = directory;
    } else if (parent !== directory) {
        root = getRepositoryRoot(parent, roots);
    }
    roots.set(directory, root);
    return root;
}

function checkIgnore(root, relativePaths) {
    return new Promise(resolve => {
        const git = spawn('git', ['check-ignore', '-z', '--stdin'], {
            cwd: root,
            stdio: ['pipe', 'pipe', 'ignore'],
            windowsHide: true,
            timeout: 5000
        });
        let output = '';
        git.stdout.setEncoding('utf8');
        git.stdout.on('data', chunk => { output += chunk; });
        git.stdin.on('error', () => {});
        git.on('error', () => resolve([]));
        git.on('close', code => resolve(code === 0 ? output.split('\0').filter(Boolean) : []));
        git.stdin.end(relativePaths.join('\0') + '\0');
    });
}

async function getGitIgnoredPaths(filePaths) {
    const repositoryRoots = new Map();
    const filesByRoot = new Map();
    for (const filePath of filePaths) {
        const root = getRepositoryRoot(path.dirname(filePath), repositoryRoots);
        if (!root) continue;

        if (!filesByRoot.has(root)) filesByRoot.set(root, new Map());
        const relativePath = './' + path.relative(root, filePath).split(path.sep).join('/');
        filesByRoot.get(root).set(relativePath, filePath);
    }

    const ignoredPaths = new Set();
    for (const [root, files] of filesByRoot) {
        const ignored = await checkIgnore(root, Array.from(files.keys()));
        for (const relativePath of ignored) {
            const filePath = files.get(relativePath);
            if (filePath) ignoredPaths.add(filePath);
        }
    }
    return ignoredPaths;
}

async function isGitIgnoredFile(filePath) {
    return (await getGitIgnoredPaths([filePath])).has(filePath);
}

module.exports = { getGitIgnoredPaths, isGitIgnoredFile };
