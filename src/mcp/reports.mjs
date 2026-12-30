import { existsSync, lstatSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { assertWithinDir, resolveConfiguredArtifactDir, veritasArtifactPath } from '../paths.mjs';
import { loadRepoMap, loadEvidenceArtifact } from '../load.mjs';
import { validateAgainstSchema } from '../schema-validation.mjs';
import { resolveRunArtifactPath } from '../util/run-id.mjs';
import { readRunHistory } from '../standards-feedback/run-history.mjs';
import { listRecommendations } from '../standards-feedback/recommendations.mjs';
import { feedbackHasFailures, feedbackStatusForPolicyResult, readinessChangeScope } from '../report/format.mjs';
import { readinessVerdict, requiredEvidenceChecksFor } from '../surface/readiness.mjs';
import { displayText } from '../util/display.mjs';

export class ToolError extends Error {}

function regular(rootDir, path) {
  assertWithinDir(path, rootDir);
  if (!lstatSync(path).isFile()) throw new ToolError('Expected a regular repository file.');
}

export function evidenceDir(rootDir) {
  const path = join(rootDir, '.veritas/repo-map.json');
  regular(rootDir, path);
  const map = loadRepoMap(path, { strict: true });
  const dir = resolveConfiguredArtifactDir(rootDir, map.evidence.artifactDir, 'evidence');
  assertWithinDir(dir, rootDir);
  return dir;
}

export function savedReport(rootDir, runId) {
  if (runId === undefined) {
    const history = veritasArtifactPath(rootDir, 'runs', 'history.jsonl');
    if (existsSync(history)) {
      regular(rootDir, history);
      runId = readRunHistory(rootDir).at(-1)?.run_id;
    }
    if (!runId) throw new ToolError('No completed run in local history. Supply a runId or run readiness first.');
  }
  const path = resolveRunArtifactPath({ dir: evidenceDir(rootDir), runId, suffix: '.json' });
  if (!existsSync(path)) throw new ToolError('No saved report for that run. Check the runId or run readiness again.');
  regular(rootDir, path);
  const record = loadEvidenceArtifact(path);
  if (record?.run_id !== runId || record.producer?.name !== 'veritas' ||
      !validateAgainstSchema('veritas-evidence.schema.json', record).valid) {
    throw new ToolError('The saved evidence is invalid or belongs to a different run.');
  }
  return record;
}

// Project bounded data, never the underlying report, commands, output, or decision records.
const text = value => typeof value === 'string' ? displayText(value).slice(0, 600) : undefined;
export function summary(record, currentStatus) {
  const scope = readinessChangeScope(record);
  return {
    runId: record.run_id, timestamp: record.timestamp, source: currentStatus ? 'fresh' : 'saved',
    scope: { kind: scope.sourceKind, ref: text(scope.sourceRef), fileCount: scope.fileCount,
      status: scope.status, warning: scope.message },
    status: currentStatus ?? (feedbackHasFailures(record) ? 'fail' : 'pass'),
    verdict: readinessVerdict(record),
  };
}

export function checks(record) {
  const required = new Map(requiredEvidenceChecksFor(record).map(check => [check.id, check.state]));
  const selected = new Map(record.selected_evidence_checks.map(check => [check.id, check.evidence_check_result]));
  return [...new Set([...required.keys(), ...selected.keys()])].map(id => {
    const result = selected.get(id);
    return {
      id: text(id), required: required.has(id),
      state: required.get(id) ?? (result ? (result.passed ? 'passed' : 'failed') : 'missing'),
      exitCode: Number.isInteger(result?.exitCode) ? result.exitCode : null,
      durationMs: Number.isFinite(result?.durationMs) ? result.durationMs : null,
    };
  });
}

export function findings(record) {
  const items = [];
  const scope = readinessChangeScope(record);
  if (scope.message) items.push({ severity: 'WARN', kind: 'scope', id: 'empty-change-scope', summary: scope.message });
  for (const policy of record.policy_results) {
    const severity = feedbackStatusForPolicyResult(policy);
    if (!['FAIL', 'WARN'].includes(severity)) continue;
    for (const finding of policy.findings?.length ? policy.findings : [{}]) {
      items.push({ severity, kind: 'policy', id: text(policy.rule_id), summary: text(policy.summary),
        target: text(finding.artifact ?? finding.path ?? finding.required), remediation: text(finding.remediation) });
    }
  }
  for (const check of checks(record)) {
    if (check.state !== 'passed') items.push({ severity: check.required ? 'FAIL' : 'WARN',
      kind: 'check', id: check.id, summary: check.state });
  }
  for (const item of record.evidence_inventory_results ?? []) {
    if (item.verification_weight === 'blocking' && item.blocking_status === 'failed') {
      items.push({ severity: 'FAIL', kind: 'inventory', id: text(item.id) });
    }
  }
  for (const item of record.external_tool_results ?? []) {
    if (item.verdict !== 'pass') items.push({ severity: item.blocking ? 'FAIL' : 'WARN',
      kind: 'external', id: text(item.tool), summary: text(item.verdict), target: text(item.artifact_path) });
  }
  for (const claim of record.trust.report.claims ?? []) {
    if (['stale', 'disputed'].includes(claim.status)) {
      items.push({ severity: 'WARN', kind: 'claim', id: text(claim.id), summary: claim.status });
    }
  }
  for (const item of record.recommendations) {
    items.push({ severity: item.kind === 'base-map-unavailable' ? 'WARN' : 'INFO',
      kind: 'guidance', id: text(item.kind), summary: text(item.message) });
  }
  return items;
}

export function recommendations(rootDir, { status, id }) {
  const dir = veritasArtifactPath(rootDir, 'recommendations');
  assertWithinDir(dir, rootDir);
  if (existsSync(dir)) {
    for (const file of readdirSync(dir)) {
      if (file.endsWith('.recommendation.json')) regular(dir, join(dir, file));
    }
  }
  const list = listRecommendations({ rootDir, status: status ?? (id ? 'all' : 'proposed') });
  return list.filter(item => !id || item.id === id).map(item => {
    if (!validateAgainstSchema('veritas-recommendation.schema.json', item).valid) {
      throw new ToolError('A saved recommendation is invalid.');
    }
    return { id: text(item.id), type: item.type, status: item.status, target: text(item.target),
      rationale: text(item.rationale), evidenceRunIds: item.evidenceRunIds.slice(0, 10).map(text),
      proposedLevel: text(item.diff.changes?.enforcementLevel), proposedArea: text(item.diff.node?.id) };
  });
}
