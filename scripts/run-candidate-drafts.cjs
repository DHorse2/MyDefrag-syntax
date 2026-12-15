'use strict';

const { spawnSync } = require('node:child_process');
const { existsSync } = require('node:fs');
const path = require('node:path');

const projectRoot = path.resolve(__dirname, '..');
const toolRoot = path.resolve(projectRoot, '..', '..', 'MdmLocalize');
const generator = path.join(toolRoot, 'scripts', 'generate-migration-candidate-drafts.js');

function run() {
    if (!existsSync(generator)) {
        throw new Error(`MdmLocalize candidate-draft generator not found: ${generator}`);
    }

    const bindings = JSON.parse(process.env.MDM_LOCALIZE_SOURCE_ROOTS || '{}');
    if (!bindings || Array.isArray(bindings) || typeof bindings !== 'object') {
        throw new Error('MDM_LOCALIZE_SOURCE_ROOTS must be a JSON object keyed by source root ID.');
    }
    bindings['mdm-localize'] ??= { path: toolRoot };

    const result = spawnSync(process.execPath, [generator, '--write', ...process.argv.slice(2)], {
        cwd: projectRoot,
        env: { ...process.env, MDM_LOCALIZE_SOURCE_ROOTS: JSON.stringify(bindings) },
        stdio: 'inherit'
    });
    if (result.error) throw result.error;
    return result.status ?? 1;
}

try {
    process.exitCode = run();
} catch (error) {
    console.error(`Candidate drafts: ${error.message}`);
    process.exitCode = 1;
}
