import { spawnSync } from 'node:child_process';
import { appendFileSync, existsSync, mkdirSync, readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';

const OUTPUT_DIR = '.kontourai/';

// Set by a Git hook or a wrapper, these name a repository other than the one around `rootDir`.
const REPOSITORY_SELECTION = [
  'GIT_DIR',
  'GIT_WORK_TREE',
  'GIT_IMPLICIT_WORK_TREE',
  'GIT_COMMON_DIR',
  'GIT_INDEX_FILE',
  'GIT_OBJECT_DIRECTORY',
  'GIT_NAMESPACE',
  'GIT_PREFIX',
];

function runGit(rootDir, args) {
  const env = { ...process.env, LC_ALL: 'C' };
  for (const name of REPOSITORY_SELECTION) delete env[name];
  const result = spawnSync('git', ['-c', 'core.fsmonitor=false', ...args], {
    cwd: rootDir,
    encoding: 'utf8',
    env,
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

/** `path/` as a pattern that matches only this folder, seen from the root of the worktree. */
function anchoredPattern(prefix) {
  return `/${`${prefix}${OUTPUT_DIR}`.replace(/[\\*?[\]]/g, '\\$&')}`;
}

/**
 * Hides the generated output of the project at `rootDir` in the clone's own `info/exclude`. Git
 * never commits that file, and all worktrees of the clone share it. Nothing is added where the
 * output is ignored already. `ignored` is false when a rule in `.gitignore` shows it regardless.
 *
 * Null outside a Git repository. Throws before it changes anything when it cannot tell where the
 * entry belongs or cannot write it.
 */
export function ignoreOutputLocally(rootDir) {
  if (!isInsideWorkTree(rootDir)) return null;
  const path = resolve(rootDir, gitPath(rootDir, '--git-path', 'info/exclude'));
  if (isOutputIgnored(rootDir)) return { path, addedEntries: [], ignored: true };

  const entry = anchoredPattern(gitPath(rootDir, '--show-prefix'));
  if (/[\r\n]/.test(entry)) throw refusal(rootDir, 'The path of the project contains a line break.');
  const existing = existsSync(path) ? readFileSync(path, 'utf8') : '';
  if (existing.split(/\r?\n/).includes(entry)) return { path, addedEntries: [], ignored: false };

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
