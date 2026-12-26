import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { chmodSync, existsSync, mkdirSync, readdirSync, readFileSync, realpathSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import test from 'node:test';

import { cleanGitEnv, commitAll, execGitFixture, initCommittedRepo, parseCliJson, readJson, repoRootDir } from './helpers.mjs';
import { tempDir } from './temp-dir.mjs';

// `init` runs inside repositories that people already have. These choices leave the files they
// share with others, and the instructions their agents follow, exactly as they are.

const LOCAL = ['init', '--non-interactive', '--ignore-locally'];
const NO_NOTE = '--no-agent-instructions';
const OUTPUT = '.kontourai/veritas/evidence/run.json';

const read = (rootDir, path) => readFileSync(join(rootDir, path), 'utf8');
const git = (rootDir, ...args) => execGitFixture(args, { cwd: rootDir, encoding: 'utf8' });

function veritas(rootDir, args, env = {}) {
  return spawnSync(process.execPath, [join(repoRootDir, 'bin/veritas.mjs'), ...args, '--root', rootDir], {
    cwd: rootDir, encoding: 'utf8', env: { ...cleanGitEnv(), ...env }, windowsHide: true,
  });
}

function succeeds(rootDir, args, env) {
  const result = veritas(rootDir, args, env);
  assert.equal(result.status, 0, result.stderr);
  return { ...result, output: parseCliJson(result.stdout) };
}

/** Refused, with none of the starter files written. */
function refuses(rootDir, args, reason, env) {
  const result = veritas(rootDir, args, env);
  assert.notEqual(result.status, 0, 'the command must fail');
  assert.match(result.stderr, reason);
  assert.equal(existsSync(join(rootDir, '.veritas')), false);
  assert.equal(existsSync(join(rootDir, 'veritas.claims.json')), false);
}

function ignored(rootDir, path) {
  const result = spawnSync('git', ['check-ignore', '-q', '--no-index', '--', path], { cwd: rootDir, env: cleanGitEnv(), windowsHide: true });
  assert.ok(result.status === 0 || result.status === 1, 'git could answer');
  return result.status === 0;
}

const FILES = { 'AGENTS.md': '# Rules\nKeep it short.\n', 'CLAUDE.md': '@AGENTS.md\n', '.cursorrules': 'Short.\n', '.github/copilot-instructions.md': 'Short.\n' };

function repoWithInstructions(t) {
  const rootDir = initCommittedRepo(t, 'veritas-init-choices-');
  mkdirSync(join(rootDir, '.github'));
  for (const [path, text] of Object.entries(FILES)) writeFileSync(join(rootDir, path), text);
  commitAll(rootDir, 'instructions');
  return rootDir;
}

const changed = (rootDir) =>
  git(rootDir, 'status', '--porcelain', '--untracked-files=all').split('\n').filter(Boolean).map((line) => line.slice(3));

function governanceTargets(rootDir) {
  const standards = JSON.parse(read(rootDir, '.veritas/repo-standards/default.repo-standards.json'));
  const rules = standards.rules.filter(({ kind }) => kind === 'governance-block');
  assert.equal(rules.length, 1);
  return rules[0].match['governance-block'];
}

function instructionResult(rootDir) {
  const { stdout } = veritas(rootDir, ['readiness', '--working-tree', '--skip-evidence-check', '--format', 'json']);
  const record = JSON.parse(read(rootDir, parseCliJson(stdout).reportArtifactPath));
  const results = record.policy_results.filter(({ rule_id: id }) => id === 'ai-instruction-files-synced');
  assert.equal(results.length, 1, 'the rule was evaluated');
  return results[0];
}

test('both choices leave every shared file as it is, and hide the output', (t) => {
  const rootDir = repoWithInstructions(t);
  const { output } = succeeds(rootDir, [...LOCAL, NO_NOTE]);
  for (const [path, text] of Object.entries(FILES)) assert.equal(read(rootDir, path), text);
  assert.equal(read(rootDir, '.gitignore'), 'node_modules\n');
  assert.match(read(rootDir, '.git/info/exclude'), /^\/\.kontourai\/$/m);
  assert.equal(output.localIgnore.ignored, true);

  writeFileSync(join(rootDir, OUTPUT), '{}');
  const paths = changed(rootDir);
  assert.ok(paths.includes('veritas.claims.json'));
  assert.deepEqual(paths.filter((path) => !path.startsWith('.veritas/') && path !== 'veritas.claims.json'), []);
});

test('without the choices, init does what it always did', (t) => {
  const rootDir = repoWithInstructions(t);
  const exclude = read(rootDir, '.git/info/exclude');
  const { output } = succeeds(rootDir, ['init', '--non-interactive']);
  assert.equal(read(rootDir, '.gitignore'), 'node_modules\n\n.kontourai/\n');
  assert.equal(read(rootDir, '.git/info/exclude'), exclude);
  assert.match(read(rootDir, 'AGENTS.md'), /veritas:governance-block:start/);
  assert.deepEqual(output.generatedOutputIgnores, ['.kontourai/']);
  assert.equal('localIgnore' in output, false);
});

for (const template of [null, 'nextjs-typescript', 'python-fastapi', 'monorepo-pnpm']) {
  test(`no instructions for agents are demanded afterwards (${template ?? 'no'} template)`, (t) => {
    const rootDir = initCommittedRepo(t, 'veritas-init-no-note-');
    succeeds(rootDir, ['init', '--non-interactive', NO_NOTE, ...(template ? ['--template', template] : [])]);
    assert.deepEqual(governanceTargets(rootDir), []);
    assert.equal(instructionResult(rootDir).passed, true);
    assert.equal(existsSync(join(rootDir, 'AGENTS.md')), false);
    assert.equal(existsSync(join(rootDir, 'CLAUDE.md')), false);
  });
}

test('a template without the choice is written as shipped', (t) => {
  const rootDir = initCommittedRepo(t, 'veritas-init-template-');
  succeeds(rootDir, ['init', '--non-interactive', '--template', 'nextjs-typescript']);
  assert.deepEqual(
    JSON.parse(read(rootDir, '.veritas/repo-standards/default.repo-standards.json')),
    readJson('../examples/repo-standards/nextjs-typescript.repo-standards.json'),
  );
});

test('a project inside a larger repository hides only its own output', (t) => {
  const rootDir = initCommittedRepo(t, 'veritas-init-nested-');
  const project = 'packages/a [new] #1';
  for (const path of [project, 'packages/b', 'other/packages/b']) mkdirSync(join(rootDir, path), { recursive: true });
  // The root's own entry says nothing about the project below it.
  writeFileSync(join(rootDir, '.git/info/exclude'), '/.kontourai/\n');
  succeeds(join(rootDir, project), LOCAL);
  assert.equal(ignored(rootDir, `${project}/${OUTPUT}`), true);
  for (const path of ['packages/b', 'other/packages/b']) assert.equal(ignored(rootDir, `${path}/${OUTPUT}`), false);
});

test('Git variables that name another repository are not followed', (t) => {
  const mine = initCommittedRepo(t, 'veritas-init-mine-');
  mkdirSync(join(mine, 'domain'));
  writeFileSync(join(mine, 'domain/prices.txt'), '12\n');
  commitAll(mine, 'domain');
  git(mine, 'branch', '-m', 'trade');
  const other = initCommittedRepo(t, 'veritas-init-other-');
  git(other, 'branch', '-m', 'elsewhere');
  const before = read(other, '.git/info/exclude');
  const { output } = succeeds(mine, LOCAL, { GIT_DIR: join(other, '.git'), GIT_WORK_TREE: other });
  assert.equal(output.repoInsights.baseRef, 'trade');
  assert.match(read(mine, '.veritas/repo-map.json'), /"domain\//);
  assert.equal(read(other, '.git/info/exclude'), before);
  assert.match(read(mine, '.git/info/exclude'), /^\/\.kontourai\/$/m);
});

test('a linked worktree uses the list all worktrees of the clone share', (t) => {
  const rootDir = repoWithInstructions(t);
  const linked = join(tempDir(t, 'veritas-init-linked-'), 'linked');
  git(rootDir, 'worktree', 'add', '-q', '--detach', linked);
  // Git may check the file out with other line endings here than the first worktree has.
  const before = read(linked, '.gitignore');
  succeeds(linked, [...LOCAL, NO_NOTE]);
  assert.match(read(rootDir, '.git/info/exclude'), /^\/\.kontourai\/$/m);
  assert.equal(read(linked, '.gitignore'), before);
  assert.equal(ignored(linked, OUTPUT), true);
});

test('a bare or broken repository is refused before anything is written', (t) => {
  const bare = tempDir(t, 'veritas-init-bare-');
  git(bare, 'init', '-q', '--bare', '.');
  refuses(bare, LOCAL, /working tree/);
  const broken = tempDir(t, 'veritas-init-broken-');
  writeFileSync(join(broken, '.git'), `gitdir: ${join(broken, 'gone')}\n`);
  refuses(broken, LOCAL, /--ignore-locally/);
});

test('a damaged repository is refused, and the one around it stays as it is', (t) => {
  const alone = initCommittedRepo(t, 'veritas-init-damaged-');
  rmSync(join(alone, '.git/HEAD'));
  refuses(alone, LOCAL, /damaged/);

  const outer = initCommittedRepo(t, 'veritas-init-outer-');
  const before = read(outer, '.git/info/exclude');
  const inner = join(outer, 'inner');
  mkdirSync(join(inner, 'packages/a'), { recursive: true });
  git(inner, 'init', '-q');
  rmSync(join(inner, '.git/HEAD'));
  for (const rootDir of [inner, join(inner, 'packages/a')]) refuses(rootDir, LOCAL, /damaged/);
  assert.equal(read(outer, '.git/info/exclude'), before);
});

/** A folder without Git, two levels below one with the `.git` that `mark` makes. */
function belowMarker(t, mark) {
  const home = tempDir(t, 'veritas-init-below-');
  const rootDir = join(home, 'work/project');
  mkdirSync(rootDir, { recursive: true });
  mkdirSync(join(home, '.git'));
  mark(join(home, '.git'));
  return { home, rootDir };
}

test('an empty .git further up is no repository, so setup goes on without an ignore entry', (t) => {
  const { home, rootDir } = belowMarker(t, () => {});
  const { output } = succeeds(rootDir, LOCAL);
  assert.equal(output.localIgnore, null);
  assert.deepEqual(readdirSync(join(home, '.git')), []);
});

test('a damaged .git further up is refused by its path, also behind an empty one', (t) => {
  const { home, rootDir } = belowMarker(t, (marker) => writeFileSync(join(marker, 'config'), '[core]\n'));
  const named = (result) => assert.ok(result.stderr.includes(join(realpathSync(home), '.git')), result.stderr);
  refuses(rootDir, LOCAL, /damaged/);
  named(veritas(rootDir, LOCAL));
  mkdirSync(join(home, 'work/.git'));
  refuses(rootDir, LOCAL, /damaged/);
  named(veritas(rootDir, LOCAL));
});

test('an empty .git is refused in the project itself, and where Git answers for a repository around it', (t) => {
  const alone = tempDir(t, 'veritas-init-empty-');
  mkdirSync(join(alone, '.git'));
  refuses(alone, LOCAL, /damaged/);

  const outer = initCommittedRepo(t, 'veritas-init-around-');
  const before = read(outer, '.git/info/exclude');
  mkdirSync(join(outer, 'inner/.git'), { recursive: true });
  mkdirSync(join(outer, 'inner/project'));
  for (const path of ['inner', 'inner/project']) refuses(join(outer, path), LOCAL, /damaged/);
  assert.equal(read(outer, '.git/info/exclude'), before);
});

test('a list that is a link to a shared file is left alone', { skip: process.platform === 'win32' }, (t) => {
  const shared = join(tempDir(t, 'veritas-init-list-'), 'shared');
  const link = (name, target, path) => {
    const rootDir = initCommittedRepo(t, `veritas-init-${name}-`);
    rmSync(join(rootDir, path), { recursive: true });
    symlinkSync(target, join(rootDir, path));
    return rootDir;
  };
  writeFileSync(shared, 'theirs\n');
  const rootDir = link('link', shared, '.git/info/exclude');
  refuses(rootDir, LOCAL, /link/);
  assert.equal(readFileSync(shared, 'utf8'), 'theirs\n');
  // Nothing has to be added here, so the link is no obstacle.
  writeFileSync(shared, '.kontourai/\n');
  succeeds(rootDir, LOCAL);
  assert.equal(readFileSync(shared, 'utf8'), '.kontourai/\n');

  const folder = tempDir(t, 'veritas-init-info-');
  refuses(link('info', folder, '.git/info'), LOCAL, /link/);
  assert.equal(existsSync(join(folder, 'exclude')), false);
});

test('outside a Git repository init writes no ignore entry', (t) => {
  const rootDir = tempDir(t, 'veritas-init-no-git-');
  writeFileSync(join(rootDir, 'package.json'), '{}');
  const { output } = succeeds(rootDir, LOCAL);
  assert.equal(output.localIgnore, null);
  assert.equal(existsSync(join(rootDir, '.gitignore')), false);
  assert.equal(existsSync(join(rootDir, '.git')), false);
});

test('a list that cannot be written stops setup before it starts, and a retry works', { skip: process.getuid?.() === 0 }, (t) => {
  const rootDir = initCommittedRepo(t, 'veritas-init-denied-');
  const list = join(rootDir, '.git/info/exclude');
  chmodSync(list, 0o444);
  try {
    refuses(rootDir, LOCAL, /info[\\/]exclude/);
  } finally {
    chmodSync(list, 0o644);
  }
  succeeds(rootDir, LOCAL);
});

test('a second run is refused without --force, and never adds the entry twice', (t) => {
  const rootDir = initCommittedRepo(t, 'veritas-init-twice-');
  succeeds(rootDir, LOCAL);
  const list = read(rootDir, '.git/info/exclude');
  assert.match(list, /^\/\.kontourai\/$/m);
  writeFileSync(join(rootDir, '.veritas/README.md'), 'Ours now.\n');
  const again = veritas(rootDir, LOCAL);
  assert.notEqual(again.status, 0);
  assert.match(again.stderr, /Refusing to overwrite existing file/);
  assert.equal(read(rootDir, '.veritas/README.md'), 'Ours now.\n');
  succeeds(rootDir, [...LOCAL, '--force']);
  assert.equal(read(rootDir, '.git/info/exclude'), list);
});

for (const entry of ['.kontourai/', '.kontourai', '/.kontourai/', '**/.kontourai/']) {
  test(`nothing is added where .gitignore already has ${entry}`, (t) => {
    const rootDir = initCommittedRepo(t, 'veritas-init-shared-');
    writeFileSync(join(rootDir, '.gitignore'), `${entry}\n`);
    const before = read(rootDir, '.git/info/exclude');
    const { output } = succeeds(rootDir, LOCAL);
    assert.equal(read(rootDir, '.git/info/exclude'), before);
    assert.equal(output.localIgnore.ignored, true);
  });
}

test('what the list already holds stays byte for byte', (t) => {
  for (const [before, added] of [['mine\r\nours', '\r\n/.kontourai/\r\n'], ['mine\nours\n', '/.kontourai/\n'], ['', '/.kontourai/\n']]) {
    const rootDir = initCommittedRepo(t, 'veritas-init-bytes-');
    writeFileSync(join(rootDir, '.git/info/exclude'), before);
    succeeds(rootDir, LOCAL);
    assert.equal(read(rootDir, '.git/info/exclude'), before + added);
    assert.equal(ignored(rootDir, OUTPUT), true);
  }
});

for (const place of ['.gitignore', '.git/info/exclude']) test(`init says so when a rule in ${place} keeps the output visible`, (t) => {
  const rootDir = initCommittedRepo(t, 'veritas-init-negated-');
  // In the list itself, only what stands below the entry can undo it.
  writeFileSync(join(rootDir, place), place === '.gitignore' ? '!.kontourai/\n' : '/.kontourai/\n!.kontourai/\n');
  const first = succeeds(rootDir, LOCAL);
  assert.equal(first.output.localIgnore.ignored, false);
  assert.match(first.stderr, /Warning: Git still shows \.kontourai\/\. Generated output can be committed\./);
  succeeds(rootDir, [...LOCAL, '--force']);
  assert.equal(read(rootDir, '.git/info/exclude').match(/^\/\.kontourai\/$/gm).length, 1);
});

test('the choices are refused where a reviewed plan already decides them', (t) => {
  for (const choice of [NO_NOTE, '--ignore-locally'])
    refuses(repoWithInstructions(t), ['init', '--explore', choice], /only supported on the direct init path/);
});
