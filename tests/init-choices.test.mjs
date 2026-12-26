import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import test from 'node:test';

import { cleanGitEnv, commitAll, execGitFixture, initCommittedRepo, parseCliJson, repoRootDir } from './helpers.mjs';
import { tempDir } from './temp-dir.mjs';

// `init` runs inside repositories that people already have. These choices leave the files they
// share with others, and the instructions their agents follow, exactly as they are.

const read = (rootDir, path) => readFileSync(join(rootDir, path), 'utf8');

function veritas(rootDir, ...args) {
  return spawnSync(process.execPath, [join(repoRootDir, 'bin/veritas.mjs'), ...args, '--root', rootDir], {
    cwd: rootDir, encoding: 'utf8', env: cleanGitEnv(), windowsHide: true,
  });
}

function repoWithInstructions(t) {
  const rootDir = initCommittedRepo(t, 'veritas-init-choices-');
  writeFileSync(join(rootDir, 'AGENTS.md'), '# Rules\nKeep it short.\n');
  writeFileSync(join(rootDir, 'CLAUDE.md'), '@AGENTS.md\n');
  commitAll(rootDir, 'instructions');
  return rootDir;
}

const status = (rootDir) =>
  execGitFixture(['status', '--porcelain', '--untracked-files=all'], { cwd: rootDir, encoding: 'utf8' })
    .split('\n').filter(Boolean).map((line) => line.slice(3));

test('init leaves instructions and .gitignore alone when asked, and still hides its output', (t) => {
  const rootDir = repoWithInstructions(t);
  const ignored = existsSync(join(rootDir, '.gitignore')) ? read(rootDir, '.gitignore') : null;
  const result = veritas(rootDir, 'init', '--non-interactive', '--no-agent-instructions', '--ignore-locally');
  assert.equal(result.status, 0, result.stderr);

  assert.equal(read(rootDir, 'AGENTS.md'), '# Rules\nKeep it short.\n');
  assert.equal(read(rootDir, 'CLAUDE.md'), '@AGENTS.md\n');
  assert.equal(existsSync(join(rootDir, '.gitignore')) ? read(rootDir, '.gitignore') : null, ignored);
  assert.match(read(rootDir, '.git/info/exclude'), /^\.kontourai\/$/m);

  writeFileSync(join(rootDir, '.kontourai/veritas/evidence/run.json'), '{}');
  const changed = status(rootDir);
  assert.ok(changed.length > 0);
  assert.deepEqual(changed.filter((path) => !path.startsWith('.veritas/') && path !== 'veritas.claims.json'), []);
  assert.deepEqual(JSON.parse(read(rootDir, '.veritas/repo-map.json')).activation.aiInstructionFiles, []);
});

test('a repository without instructions for agents is not failed for that', (t) => {
  const rootDir = repoWithInstructions(t);
  assert.equal(veritas(rootDir, 'init', '--non-interactive', '--no-agent-instructions', '--ignore-locally').status, 0);
  const readiness = veritas(rootDir, 'readiness', '--working-tree', '--skip-evidence-check', '--format', 'json');
  const { reportArtifactPath } = parseCliJson(readiness.stdout);
  const record = JSON.parse(read(rootDir, reportArtifactPath));
  const failed = record.policy_results.filter(({ passed }) => passed === false).map(({ rule_id: id }) => id);
  assert.deepEqual(failed.filter((id) => /instruction|governance-block/.test(id)), []);
});

test('the local entry is written once, and not at all where .gitignore already has it', (t) => {
  const twice = repoWithInstructions(t);
  veritas(twice, 'init', '--non-interactive', '--ignore-locally');
  veritas(twice, 'init', '--non-interactive', '--ignore-locally', '--force');
  assert.equal(read(twice, '.git/info/exclude').match(/^\.kontourai\/$/gm).length, 1);

  const shared = repoWithInstructions(t);
  writeFileSync(join(shared, '.gitignore'), '.kontourai/\n');
  veritas(shared, 'init', '--non-interactive', '--ignore-locally');
  assert.doesNotMatch(read(shared, '.git/info/exclude'), /kontourai/);
});

test('a second run without --force is refused and changes nothing', (t) => {
  const rootDir = repoWithInstructions(t);
  const choices = ['init', '--non-interactive', '--no-agent-instructions', '--ignore-locally'];
  assert.equal(veritas(rootDir, ...choices).status, 0);
  writeFileSync(join(rootDir, '.veritas/README.md'), 'Ours now.\n');
  const exclude = read(rootDir, '.git/info/exclude');
  const again = veritas(rootDir, ...choices);
  assert.notEqual(again.status, 0);
  assert.match(again.stderr, /Refusing to overwrite existing file/);
  assert.equal(read(rootDir, '.veritas/README.md'), 'Ours now.\n');
  assert.equal(read(rootDir, '.git/info/exclude'), exclude);
  assert.equal(read(rootDir, 'AGENTS.md'), '# Rules\nKeep it short.\n');
});

test('a linked worktree uses the list all worktrees of the clone share', (t) => {
  const rootDir = repoWithInstructions(t);
  const linked = join(tempDir(t, 'veritas-init-linked-'), 'linked');
  execGitFixture(['worktree', 'add', '-q', '--detach', linked], { cwd: rootDir });
  const result = veritas(linked, 'init', '--non-interactive', '--no-agent-instructions', '--ignore-locally');
  assert.equal(result.status, 0, result.stderr);
  assert.match(read(rootDir, '.git/info/exclude'), /^\.kontourai\/$/m);
  assert.deepEqual(status(linked).filter((path) => path === '.gitignore'), []);
  writeFileSync(join(linked, '.kontourai/veritas/evidence/run.json'), '{}');
  assert.deepEqual(status(linked).filter((path) => path.startsWith('.kontourai')), []);
});

test('outside a Git repository init writes no ignore file at all', (t) => {
  const rootDir = tempDir(t, 'veritas-init-no-git-');
  writeFileSync(join(rootDir, 'package.json'), '{}');
  const result = veritas(rootDir, 'init', '--non-interactive', '--ignore-locally');
  assert.equal(result.status, 0, result.stderr);
  assert.equal(existsSync(join(rootDir, '.gitignore')), false);
  assert.equal(existsSync(join(rootDir, '.git')), false);
});

test('the choices are refused where a reviewed plan already decides them', (t) => {
  const rootDir = repoWithInstructions(t);
  const result = veritas(rootDir, 'init', '--explore', '--no-agent-instructions');
  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /only supported on the direct init path/);
  assert.equal(existsSync(join(rootDir, '.veritas')), false);
});
