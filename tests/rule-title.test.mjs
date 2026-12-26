import assert from 'node:assert/strict';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import test from 'node:test';
import Ajv from 'ajv/dist/2020.js';
import addFormats from 'ajv-formats';

import { runMergeReadiness, writeBootstrapStarterKit } from '../src/index.mjs';
import { listShippedSchemaFiles } from '../src/schema-validation.mjs';
import { commitAll, initCommittedRepo, readJson } from './helpers.mjs';

const RULE = 'required-veritas-artifacts';

/** Every place that describes a `title` in the two schemas it was added to. */
function schemas({ withTitle }) {
  const ajv = new Ajv({ strict: false, allErrors: true });
  addFormats(ajv);
  let removed = 0;
  for (const file of listShippedSchemaFiles()) {
    const schema = readJson(`../schemas/${file}`);
    const visit = (node) => {
      if (!node || typeof node !== 'object') return;
      if (node.properties?.title?.description?.startsWith('A short name for people')) {
        delete node.properties.title;
        removed += 1;
      }
      Object.values(node).forEach(visit);
    };
    // 1.12.5 and older know no title, and refuse what they don't know.
    if (!withTitle) visit(schema);
    ajv.addSchema(schema, file);
  }
  if (!withTitle) assert.equal(removed, 2);
  return (file, value) => {
    const validate = ajv.getSchema(file);
    return validate(value) ? [] : validate.errors.map(({ instancePath, message, params }) => `${instancePath} ${message} ${JSON.stringify(params)}`);
  };
}
const NOW = schemas({ withTitle: true });
const BEFORE = schemas({ withTitle: false });
const STANDARDS = 'veritas-repo-standards.schema.json';
const EVIDENCE = 'veritas-evidence.schema.json';

/** The standards and the record of a new project whose rules are changed by `edit`. */
async function project(t, edit = () => {}) {
  const rootDir = initCommittedRepo(t, 'veritas-rule-title-');
  writeFileSync(join(rootDir, 'package.json'), JSON.stringify({ scripts: { test: 'node -e "process.exit(0)"' } }));
  writeBootstrapStarterKit({ rootDir, projectName: 'rule-title', evidenceCheck: 'npm test', force: true });
  const path = join(rootDir, '.veritas/repo-standards/default.repo-standards.json');
  const standards = JSON.parse(readFileSync(path, 'utf8'));
  edit(standards.rules.find(({ id }) => id === RULE));
  writeFileSync(path, `${JSON.stringify(standards, null, 2)}\n`);
  commitAll(rootDir, 'Set up');
  mkdirSync(join(rootDir, 'src'), { recursive: true });
  writeFileSync(join(rootDir, 'src/a.mjs'), 'export const a = 1;\n');
  const { reportResult } = await runMergeReadiness({ rootDir, runId: 'rule-title', force: true }, { rootDir }, ['src/a.mjs'], { appendHistory: false });
  const record = JSON.parse(JSON.stringify(reportResult.record));
  const result = record.policy_results.find(({ rule_id: id }) => id === RULE);
  assert.ok(result, 'the rule has a result');
  return { standards, record, result };
}

test('nobody gets a title they did not write, so an older Veritas reads everything', async (t) => {
  const { standards, record } = await project(t);
  assert.ok(record.policy_results.some(({ rule_id: id }) => id === 'policy-changes-require-attestation'));
  assert.deepEqual([...standards.rules, ...record.policy_results].filter((entry) => 'title' in entry), []);
  assert.deepEqual(BEFORE(STANDARDS, standards), []);
  assert.deepEqual(BEFORE(EVIDENCE, record), []);
  assert.deepEqual(NOW(EVIDENCE, record), []);
});

test('a title somebody wrote is carried into the record', async (t) => {
  const { standards, record, result } = await project(t, (rule) => { rule.title = 'Files for the checks'; });
  assert.equal(result.title, 'Files for the checks');
  assert.deepEqual(NOW(STANDARDS, standards), []);
  assert.deepEqual(NOW(EVIDENCE, record), []);
  assert.notDeepEqual(BEFORE(STANDARDS, standards), []);
});

for (const title of [17, '', '  ', null]) {
  test(`a title that is no name (${JSON.stringify(title)}) never reaches the record`, async (t) => {
    const { record, result } = await project(t, (rule) => { rule.title = title; });
    assert.equal('title' in result, false);
    assert.deepEqual(NOW(EVIDENCE, record), []);
  });
}
