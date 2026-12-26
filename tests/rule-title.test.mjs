import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { runMergeReadiness, writeBootstrapStarterKit } from '../src/index.mjs';
import { commitAll, initCommittedRepo } from './helpers.mjs';

/** The record Veritas keeps for a project whose rules are changed by `edit`. */
async function recordOf(t, edit = () => {}) {
  const rootDir = initCommittedRepo(t, 'veritas-rule-title-');
  writeFileSync(
    join(rootDir, 'package.json'),
    JSON.stringify({ scripts: { test: 'node -e "process.exit(0)"' } }),
  );
  writeBootstrapStarterKit({
    rootDir,
    projectName: 'rule-title',
    evidenceCheck: 'npm test',
    force: true,
  });
  const path = join(rootDir, '.veritas/repo-standards/default.repo-standards.json');
  const standards = JSON.parse(readFileSync(path, 'utf8'));
  edit(standards.rules);
  writeFileSync(path, `${JSON.stringify(standards, null, 2)}\n`);
  commitAll(rootDir, 'Set up');
  mkdirSync(join(rootDir, 'src'), { recursive: true });
  writeFileSync(join(rootDir, 'src/a.mjs'), 'export const a = 1;\n');
  const { reportResult } = await runMergeReadiness(
    { rootDir, runId: 'rule-title', force: true },
    { rootDir },
    ['src/a.mjs'],
    { appendHistory: false },
  );
  const { record } = reportResult;
  return Object.fromEntries(
    record.policy_results.map((result) => [result.rule_id, result.title]),
  );
}

test('a new project gets a short name for every rule, and the record carries it', async (t) => {
  assert.deepEqual(await recordOf(t), {
    'policy-changes-require-attestation': 'Approval of the rules',
    'required-veritas-artifacts': 'Files for the checks',
    'ai-instruction-files-synced': 'Instructions for agents',
    'prefer-veritas-routed-delivery': 'How work is checked',
  });
});

test('a rule written before there were short names stays without one', async (t) => {
  const titles = await recordOf(t, (rules) => {
    for (const rule of rules) delete rule.title;
  });
  assert.equal(titles['required-veritas-artifacts'], undefined);
});
