import assert from 'node:assert/strict';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import test from 'node:test';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';
import { commitAll, initCommittedRepo, repoRootDir } from '../helpers.mjs';
import { writeBootstrapStarterKit } from '../../src/index.mjs';
import { writeGeneratedRecommendations } from '../../src/standards-feedback/recommendations.mjs';

function fixture(t, check = 'node -e "console.log(123)"') {
  const rootDir = initCommittedRepo(t, 'governance-mcp-');
  writeBootstrapStarterKit({ rootDir, projectName: 'Example', evidenceCheck: check });
  commitAll(rootDir, 'Initialize policy');
  writeFileSync(join(rootDir, 'sample.js'), 'export const answer = 42;\n');
  return rootDir;
}

async function connect(t, rootDir, flags = []) {
  const client = new Client({ name: 'test', version: '1' }, { capabilities: { elicitation: { form: {} } } });
  await client.connect(new StdioClientTransport({
    command: process.execPath, args: [join(repoRootDir, 'bin/veritas.mjs'), 'mcp', '--root', rootDir, ...flags],
  }));
  t.after(() => client.close());
  const tools = (await client.listTools()).tools;
  const call = (name, args, options) => client.callTool({ name: 'veritas_' + name, arguments: args }, undefined, options);
  async function data(name, args) {
    const result = await call(name, args);
    assert.ok(!result.isError, JSON.stringify(result));
    assert.deepEqual(JSON.parse(result.content[0].text), result.structuredContent);
    return result.structuredContent;
  }
  return { call, data, tools };
}

test('inspection works without execution or recording permission and refuses unknown fields', async t => {
  const root = fixture(t);
  const { tools, call } = await connect(t, root);
  assert.deepEqual(tools.map(tool => tool.name).sort(), [
    'veritas_evidence', 'veritas_findings', 'veritas_readiness', 'veritas_recommendations', 'veritas_review_attestation',
  ]);
  assert.ok(tools.every(tool => tool.annotations.readOnlyHint));
  for (const [name, args] of [['run_readiness'], ['request_attestation'], ['readiness', { rootDir: '/' }],
    ['evidence', { runId: '../outside' }], ['findings', { limit: 0 }], ['recommendations', { status: 'approve' }]]) {
    assert.equal((await call(name, args)).isError, true, name);
  }
  assert.match((await call('readiness')).content[0].text, /No completed run/);
  assert.equal(existsSync(join(root, '.kontourai/veritas/runs/history.jsonl')), false);
  const recording = await connect(t, root, ['--allow-record']);
  assert.ok(recording.tools.some(tool => tool.name === 'veritas_request_attestation'));
  assert.equal((await recording.call('run_readiness')).isError, true);
});

test('fresh runs and saved reports agree, support Git ranges and keep evidence output local', async t => {
  const root = fixture(t, 'node -e "console.log(\'private-output\'); process.exit(4)"');
  const { tools, call, data } = await connect(t, root, ['--allow-run']);
  assert.ok(!tools.some(tool => tool.name === 'veritas_request_attestation'));
  assert.equal(tools.find(tool => tool.name === 'veritas_run_readiness').annotations.readOnlyHint, false);
  for (const args of [{ changedFrom: 'HEAD' }, { skipEvidenceCheck: true }, { evidenceCheckCommand: 'true' }]) {
    assert.equal((await call('run_readiness', args)).isError, true);
  }
  const fresh = await data('run_readiness');
  assert.equal(fresh.source, 'fresh');
  assert.equal(fresh.scope.kind, 'working-tree');
  assert.equal(fresh.status, 'fail');
  assert.equal(fresh.verdict, 'not-ready');
  assert.ok(fresh.failures > 0);
  const saved = await data('readiness');
  assert.deepEqual(saved, { ...fresh, source: 'saved' });
  const evidence = await data('evidence', { runId: fresh.runId });
  const failed = evidence.items.find(item => item.required);
  assert.equal(failed.state, 'failed');
  assert.equal(failed.exitCode, 4);
  const findings = await data('findings', { severity: 'FAIL' });
  assert.ok(findings.items.some(f => f.kind === 'check' && f.id === failed.id));
  const warnings = await data('findings', { severity: 'WARN' });
  assert.ok(warnings.items.some(f => f.id === 'policy-changes-require-attestation' && f.remediation));
  assert.doesNotMatch(JSON.stringify([fresh, saved, evidence, findings, warnings]), /private-output|stdout|stderr/);
  commitAll(root, 'Add source');
  const range = await data('run_readiness', { changedFrom: 'HEAD~1', changedTo: 'HEAD' });
  assert.equal(range.scope.kind, 'branch-diff');
  assert.equal((await data('readiness')).runId, range.runId);
  assert.equal((await data('readiness', { runId: fresh.runId })).runId, fresh.runId);
  const file = join(root, '.kontourai/veritas/evidence', range.runId + '.json');
  const record = JSON.parse(readFileSync(file));
  record.run_id = 'different';
  writeFileSync(file, JSON.stringify(record));
  assert.equal((await call('readiness')).isError, true);
  writeFileSync(file, 'bad-private-json');
  const invalid = await call('readiness');
  assert.equal(invalid.isError, true);
  assert.doesNotMatch(JSON.stringify(invalid), /bad-private-json/);
});

test('recommendations are paginated, linked to evidence and never expose decision records', async t => {
  const rootDir = fixture(t);
  const { data, call } = await connect(t, rootDir);
  assert.equal((await data('recommendations')).total, 0);
  const recommendations = ['proposed', 'proposed', 'accepted'].map((status, i) => ({
    schemaVersion: 1, id: 'rec-' + i, type: 'rule-stage-downgrade', status, target: 'example',
    createdAt: '2026-01-01', updatedAt: '2026-01-01', rationale: 'Repeated feedback', evidenceRunIds: ['run-1'],
    surface: { claimId: 'example', status: 'proposed' }, diff: { changes: { enforcementLevel: 'Observe' } },
    decision: { message: 'private-decision' },
  }));
  writeGeneratedRecommendations({ rootDir, recommendations });
  const first = await data('recommendations', { limit: 1 });
  assert.equal(first.total, 2);
  assert.equal(first.nextOffset, 1);
  assert.equal((await data('recommendations', { offset: first.nextOffset })).items[0].id, 'rec-1');
  const accepted = await data('recommendations', { id: 'rec-2' });
  assert.equal(accepted.items[0].proposedLevel, 'Observe');
  assert.deepEqual(accepted.items[0].evidenceRunIds, ['run-1']);
  assert.doesNotMatch(JSON.stringify(accepted), /private-decision/);
  assert.equal((await call('recommendations', { accept: true })).isError, true);
});

test('configured evidence must stay in the repository', async t => {
  const root = fixture(t);
  const path = join(root, '.veritas/repo-map.json');
  const config = JSON.parse(readFileSync(path));
  config.evidence.artifactDir = '../outside';
  writeFileSync(path, JSON.stringify(config));
  const { call } = await connect(t, root, ['--allow-run']);
  assert.equal((await call('readiness', { runId: 'example' })).isError, true);
  assert.equal((await call('run_readiness')).isError, true);
});

test('empty working trees stay visibly unqualified and check results can be filtered', async t => {
  const root = fixture(t);
  commitAll(root, 'Commit changes before checking the tree');
  const { data } = await connect(t, root, ['--allow-run']);
  const fresh = await data('run_readiness');
  assert.equal(fresh.scope.status, 'empty');
  assert.match(fresh.scope.warning, /not evaluated/);
  const warnings = await data('findings', { severity: 'WARN' });
  assert.equal(fresh.warnings, warnings.total);
  assert.ok(warnings.items.some(item => item.id === 'empty-change-scope'));
  const evidence = await data('evidence');
  assert.ok(evidence.items.some(item => item.required && item.state === 'passed'));
  assert.equal((await data('evidence', { checkId: 'not-selected' })).total, 0);
  assert.equal((await data('evidence', { checkId: evidence.items[0].id })).total, 1);
});
