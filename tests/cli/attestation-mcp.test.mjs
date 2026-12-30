import assert from 'node:assert/strict';
import test from 'node:test';
import { appendFileSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';
import { ElicitRequestSchema } from '@modelcontextprotocol/sdk/types.js';
import { initCommittedRepo, repoRootDir } from '../helpers.mjs';
import { inspectAttestationStatus, writeBootstrapStarterKit, createAttestation } from '../../src/index.mjs';

const cli = join(repoRootDir, 'bin/veritas.mjs');
const show = 'veritas_review_attestation';
const request = 'veritas_request_attestation';
function fixture(t) {
  const rootDir = initCommittedRepo(t, 'attestation-app-');
  writeBootstrapStarterKit({ rootDir, projectName: 'Example', evidenceCheck: 'npm test' });
  return rootDir;
}
function values() {
  return { actor: 'fixture-owner', days: 30, approvalRef: 'review:test-only', message: 'Reviewed example' };
}
async function connect(t, rootDir, flags, respond) {
  const client = new Client({ name: 'test', version: '1' }, {
    capabilities: respond ? { elicitation: { form: {} } } : {},
  });
  if (respond) client.setRequestHandler(ElicitRequestSchema, respond);
  await client.connect(new StdioClientTransport({
    command: process.execPath, args: [cli, 'attest', 'mcp', '--root', rootDir, ...flags],
  }));
  t.after(() => client.close());
  return client;
}

function expired(rootDir) {
  return createAttestation({ rootDir, kind: 'bootstrap', actor: 'old-owner', approvalRef: 'private-prior',
    attestedAt: '2020-01-01T00:00:00.000Z', validUntilDays: 12 }).attestation;
}

test('read-only by default and without form support, even for direct calls', async t => {
  const root = fixture(t);
  expired(root);
  for (const client of [await connect(t, root, [], () => assert.fail()), await connect(t, root, ['--allow-record'])]) {
    assert.deepEqual((await client.listTools()).tools.map(t => t.name), [show]);
    const { structuredContent: data } = await client.callTool({ name: show });
    assert.equal(data.canRequest, false);
    assert.equal(data.days, 12);
    assert.equal(data.expired, true);
    assert.equal(data.kind, 'policy-change');
    assert.doesNotMatch(JSON.stringify(data), /private-prior|old-owner/);
    assert.equal((await client.callTool({ name: request, arguments: values() })).isError, true);
    assert.equal((await client.callTool({ name: show, arguments: { root: '/' } })).isError, true);
    assert.equal(inspectAttestationStatus(root).expired, true);
  }
});

test('one editable chat form renews the reviewed scope using only the human response', async t => {
  const root = fixture(t);
  const before = expired(root);
  let calls = 0;
  const client = await connect(t, root, ['--allow-record'], ({ params }) => {
    calls++;
    assert.match(params.message, /Renew approval/);
    assert.match(params.message, /Repo Map · sha256:/);
    const fields = params.requestedSchema.properties;
    assert.equal(fields.days.default, 12);
    assert.equal(fields.actor.default, 'draft-owner');
    assert.equal(fields.approvalRef.default, 'review:draft');
    assert.match(fields.message.default, /unchanged/);
    assert.equal(Object.hasOwn(fields.confirm, 'default'), false);
    assert.ok(params.requestedSchema.required.includes('confirm'));
    return { action: 'accept', content: { ...values(), confirm: true } };
  });
  assert.deepEqual((await client.listTools()).tools.map(t => t.name), [show, request]);
  const submit = () => client.callTool({ name: request, arguments: { actor: 'draft-owner', approvalRef: 'review:draft' } });
  const saved = await submit();
  assert.ok(saved.structuredContent?.path, JSON.stringify(saved));
  const status = inspectAttestationStatus(root);
  assert.equal(saved.structuredContent.validUntil, status.validUntil);
  assert.equal(status.recordIntegrity.status, 'verified');
  assert.equal(status.attestation.priorAttestationId, before.id);
  assert.equal(status.attestation.actor.id, values().actor);
  assert.equal(status.attestation.validUntilDays, 30);
  assert.equal(status.attestation.metadata.approvalRef, values().approvalRef);
  assert.match((await submit()).content[0].text, /current/);
  assert.equal(calls, 1);
});

test('no tool argument, default, cancellation or implicit acceptance can approve a baseline', async t => {
  const root = fixture(t);
  let answer = { action: 'cancel' };
  let requests = 0;
  const client = await connect(t, root, ['--allow-record'], ({ params }) => {
    requests++;
    assert.match(params.message, /first baseline/);
    assert.equal(params.requestedSchema.properties.days.default, 90);
    return answer;
  });
  const submit = (args = {}) => client.callTool({ name: request, arguments: args });
  for (const invalid of [{ confirm: true }, { days: -1 }, { days: 1.5 }, { actor: 'github-actions' }, { approvalRef: ' ' }, { rootDir: '/' }]) {
    assert.equal((await submit(invalid)).isError, true);
  }
  assert.equal(requests, 0);
  await submit();
  answer = { action: 'decline' };
  await submit();
  answer = { action: 'accept', content: values() };
  await submit(values());
  answer = { action: 'accept', content: { ...values(), confirm: false } };
  await submit();
  answer = { action: 'accept', content: { ...values(), actor: 'github-actions', confirm: true } };
  assert.equal((await submit()).isError, true);
  assert.equal(requests, 5);
  assert.equal(inspectAttestationStatus(root).currentAttestationId, null);
  answer = { action: 'accept', content: { actor: 'owner', approvalRef: 'review:test', days: 15, confirm: true } };
  assert.ok((await submit()).structuredContent?.path);
});

test('rechecks changed files after confirmation and enforces the configured resolver', async t => {
  const root = fixture(t);
  const before = expired(root);
  const path = join(root, '.veritas/authority/default.authority-settings.json');
  appendFileSync(path, '\n');
  let calls = 0;
  const client = await connect(t, root, ['--allow-record'], ({ params }) => {
    assert.match(params.message, /Authority Settings \(changed\)/);
    if (++calls === 1) appendFileSync(path, '\n');
    return { action: 'accept', content: { ...values(), confirm: true } };
  });
  const submit = () => client.callTool({ name: request });
  assert.match((await submit()).content[0].text, /review changed/i);
  const settings = JSON.parse(readFileSync(path));
  settings.review_preferences.attestation_approval_ref_policy = { mode: 'resolved' };
  writeFileSync(path, JSON.stringify(settings));
  assert.equal((await submit()).isError, true);
  assert.equal(calls, 2);
  assert.equal(inspectAttestationStatus(root).currentAttestationId, before.id);
});
