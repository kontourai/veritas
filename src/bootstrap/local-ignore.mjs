import { spawnSync } from 'node:child_process';
import { appendFileSync, existsSync, lstatSync, mkdirSync, readdirSync, readFileSync, realpathSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { projectGitEnv } from './git-env.mjs';

const OUTPUT_DIR = '.kontourai/';

function runGit(rootDir, args) {
  const result = spawnSync('git', ['-c', 'core.fsmonitor=false', ...args], {
    cwd: rootDir,
    encoding: 'utf8',
    env: { ...projectGitEnv(), LC_ALL: 'C' },
    windowsHide: true,
  });
  if (result.error) throw refusal(rootDir, `Git could not run: ${result.error.message}`);
  return result;
}

function refusal(rootDir, reason) {
  return new Error(`veritas init --ignore-locally cannot use the repository of ${rootDir}, and wrote nothing. ${reason}`);
}

/** One path from `git rev-parse`, without the newline Git ends it with. */
function gitPath(rootDir, ...args) {
  const { status, stdout, stderr } = runGit(rootDir, ['rev-parse', ...args]);
  if (status !== 0) throw refusal(rootDir, stderr.trim());
  return stdout.replace(/\r?\n$/, '');
}

function isInsideWorkTree(rootDir) {
  const { status, stdout, stderr } = runGit(rootDir, ['rev-parse', '--is-inside-work-tree']);
  if (status === 0) {
    if (stdout.trim() === 'true') return true;
    throw refusal(rootDir, 'It has no working tree here: this is a bare repository or a Git folder.');
  }
  // Git's words when there is no repository at all. A broken one is named by its path instead.
  if (/not a git repository \(or any /.test(stderr)) return false;
  throw refusal(rootDir, stderr.trim());
}

function isOutputIgnored(rootDir) {
  const { status, stderr } = runGit(rootDir, ['check-ignore', '-q', '--no-index', '--', `${OUTPUT_DIR}veritas`]);
  if (status === 0) return true;
  if (status === 1) return false;
  throw refusal(rootDir, stderr.trim());
}

/** Every folder from `rootDir` up that holds a `.git`, whether Git can use it or not. */
function markedDirs(rootDir) {
  const found = [];
  for (let dir = rootDir; ; dir = dirname(dir)) {
    if (lstatSync(join(dir, '.git'), { throwIfNoEntry: false })) found.push(dir);
    if (dirname(dir) === dir) return found;
  }
}

function isEmptyDir(path) {
  return lstatSync(path).isDirectory() && readdirSync(path).length === 0;
}

/**
 * Git walks past a damaged `.git` and answers for a repository further up, or for none. In the
 * first case the entry would land in the wrong place, so the nearest `.git` has to be the one Git
 * answers for. In the second, only an empty `.git` above the project is no repository at all.
 */
function assertNoSkippedRepository(rootDir, insideWorkTree) {
  const realRoot = realpathSync(rootDir);
  const marked = markedDirs(realRoot);
  let skipped;
  if (insideWorkTree) {
    const used = resolve(realRoot, gitPath(rootDir, '--show-cdup'));
    skipped = marked[0] === used ? undefined : marked[0];
  } else {
    skipped = marked.find((dir) => dir === realRoot || !isEmptyDir(join(dir, '.git')));
  }
  if (skipped !== undefined) {
    throw refusal(rootDir, `Git does not use ${join(skipped, '.git')}, so it is probably damaged. Repair or remove it first.`);
  }
}

function isLink(path) {
  return lstatSync(path, { throwIfNoEntry: false })?.isSymbolicLink() === true;
}

/** `path/` as a pattern that matches only this folder, seen from the root of the worktree. */
function anchoredPattern(prefix) {
  return `/${`${prefix}${OUTPUT_DIR}`.replace(/[\\*?[\]]/g, '\\$&')}`;
}

/**
 * Hides the generated output of the project at `rootDir` in the clone's own `info/exclude`. Git
 * never commits that file, and all worktrees of the clone share it. Nothing is added where the
 * output is ignored already. `ignored` is false when another rule shows it regardless.
 *
 * Null outside a Git repository. Throws before it changes anything when it cannot tell where the
 * entry belongs or cannot write it.
 */
export function ignoreOutputLocally(rootDir) {
  const insideWorkTree = isInsideWorkTree(rootDir);
  assertNoSkippedRepository(rootDir, insideWorkTree);
  if (!insideWorkTree) return null;
  const path = resolve(rootDir, gitPath(rootDir, '--git-path', 'info/exclude'));
  if (isOutputIgnored(rootDir)) return { path, addedEntries: [], ignored: true };

  const entry = anchoredPattern(gitPath(rootDir, '--show-prefix'));
  if (/[\r\n]/.test(entry)) throw refusal(rootDir, 'The path of the project contains a line break.');
  const existing = existsSync(path) ? readFileSync(path, 'utf8') : '';
  if (existing.split(/\r?\n/).includes(entry)) return { path, addedEntries: [], ignored: false };

  if (isLink(path) || isLink(dirname(path))) {
    throw refusal(rootDir, `Its private ignore list ${path} is a link, so other repositories may use it too.`);
  }
  const newline = existing.includes('\r\n') ? '\r\n' : '\n';
  const gap = existing === '' || existing.endsWith('\n') ? '' : newline;
  try {
    mkdirSync(dirname(path), { recursive: true });
    appendFileSync(path, `${gap}${entry}${newline}`, 'utf8');
  } catch (error) {
    throw refusal(rootDir, `Its private ignore list could not be written: ${error.message}`);
  }
  return { path, addedEntries: [entry], ignored: isOutputIgnored(rootDir) };
}
