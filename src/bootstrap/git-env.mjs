// Set by a Git hook or a wrapper, these name a repository other than the one around `cwd`.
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

/** The environment for Git commands about the project itself, whatever repository the caller is in. */
export function projectGitEnv() {
  const env = { ...process.env };
  for (const name of REPOSITORY_SELECTION) delete env[name];
  return env;
}
