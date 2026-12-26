import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';

export const GENERATED_OUTPUT_IGNORE_ENTRIES = ['.kontourai/'];

function hasRootKontouraiIgnore(lines) {
  return lines.some((line) => /^\/?\.kontourai\/?$/.test(line.trim()));
}

function readIgnoreLines(path) {
  const existing = existsSync(path) ? readFileSync(path, 'utf8') : '';
  const lines = existing === '' ? [] : existing.split(/\r?\n/);
  if (lines.at(-1) === '') lines.pop();
  return lines;
}

/** The clone's own exclude file, which a linked worktree shares. Null outside a repository. */
function localExcludePath(rootDir) {
  try {
    const path = execFileSync('git', ['rev-parse', '--git-path', 'info/exclude'], {
      cwd: rootDir,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
      windowsHide: true,
    }).trim();
    return path === '' ? null : resolve(rootDir, path);
  } catch {
    return null;
  }
}

/**
 * Keep Veritas runtime output local without obscuring durable `.veritas` standards.
 * The merge is intentionally narrow: it preserves user content and adds only the
 * root-local `.kontourai/` entry needed for generated Veritas output.
 * With `locally`, the entry goes into the clone's own `info/exclude`, which Git never commits,
 * and `.gitignore` stays as it is. Outside a Git repository there is nothing to ignore then.
 */
export function mergeGeneratedOutputIgnores(rootDir, { locally = false } = {}) {
  const sharedPath = resolve(rootDir, '.gitignore');
  const shared = readIgnoreLines(sharedPath);
  if (hasRootKontouraiIgnore(shared)) return { path: '.gitignore', changed: false, addedEntries: [] };
  const ignorePath = locally ? localExcludePath(rootDir) : sharedPath;
  if (ignorePath === null) return { path: null, changed: false, addedEntries: [] };
  const shownPath = locally ? '.git/info/exclude' : '.gitignore';
  const lines = locally ? readIgnoreLines(ignorePath) : shared;

  const missingEntries = hasRootKontouraiIgnore(lines) ? [] : GENERATED_OUTPUT_IGNORE_ENTRIES;
  if (missingEntries.length === 0) {
    return { path: shownPath, changed: false, addedEntries: [] };
  }

  const nextLines = [...lines];
  if (nextLines.length > 0 && nextLines.at(-1) !== '') nextLines.push('');
  nextLines.push(...missingEntries);
  mkdirSync(dirname(ignorePath), { recursive: true });
  writeFileSync(ignorePath, `${nextLines.join('\n')}\n`, 'utf8');
  return { path: shownPath, changed: true, addedEntries: missingEntries };
}
