import { basename } from 'node:path';
import { createHash } from 'node:crypto';
import { attestationValidityWindow, createAttestation, inspectAttestationStatus,
  resolveProtectedStandardsPaths } from '../attestations.mjs';
import { normalizeApprovalRefPolicy } from '../approval-resolvers.mjs';
import { loadAuthoritySettings } from '../load.mjs';
import { rejectNonHumanActor } from './approval.mjs';

export const fields = {
  actor: { type: 'string', maxLength: 128 },
  approvalRef: { type: 'string', maxLength: 1024 },
  message: { type: 'string', maxLength: 1024 },
  days: { type: 'integer', minimum: 1 },
};

export class ReviewError extends Error {}

// Allowlist every field crossing into the host. Status also contains the prior
// approval, actor, identity evidence and notes, none of which belong in a form.
export function reviewState(rootDir) {
  const status = inspectAttestationStatus(rootDir);
  const { hashes, paths, error } = status.protectedStandards;
  if (error || !hashes || !['missing', 'pending', 'current', 'drifted'].includes(status.state)) {
    throw new ReviewError('Cannot review this configuration. Check the repository with npx --no @kontourai/veritas attest status.');
  }
  const settings = loadAuthoritySettings(resolveProtectedStandardsPaths(rootDir).authoritySettingsPath);
  const policy = normalizeApprovalRefPolicy(settings.review_preferences?.attestation_approval_ref_policy);
  const review = {
    repository: basename(rootDir),
    kind: status.currentAttestationId ? 'policy-change' : 'bootstrap',
    state: status.state,
    expired: status.expired,
    validUntil: status.validUntil,
    days: status.validityWindowError ? 90 : status.attestation?.validUntilDays ?? 90,
    changed: status.drift.map(entry => entry.field),
    hashes, paths, mode: policy.mode, prefixes: policy.allowedPrefixes,
    requiresResolution: policy.requiresResolution,
  };
  const reviewId = createHash('sha256')
    .update(JSON.stringify([rootDir, status.currentAttestationId, review])).digest('hex');
  return { ...review, reviewId };
}

export function validateFields(review, input, draft = false) {
  if (!input || typeof input !== 'object' || Array.isArray(input) || Object.keys(input).some(key => !Object.hasOwn(fields, key))) {
    throw new ReviewError('Unexpected form fields.');
  }
  for (const [name, field] of Object.entries(fields)) {
    if (draft && !Object.hasOwn(input, name)) continue;
    const value = input[name];
    if (name === 'days') {
      if (attestationValidityWindow(new Date().toISOString(), value).error) {
        throw new ReviewError('Choose a valid whole number of days.');
      }
    } else if (typeof value !== 'string' || value.length > field.maxLength ||
      /[\x00-\x1f\x7f\u2028\u2029\u202a-\u202e\u2066-\u2069]/u.test(value) ||
      value !== value.trim() || (!value && (name !== 'message' || review.kind === 'policy-change'))) {
      throw new ReviewError('Check the ' + name + ' field.');
    }
  }
  if (input.actor) {
    try { rejectNonHumanActor(input.actor); } catch { throw new ReviewError('Enter a human actor ID.'); }
  }
  if (input.approvalRef && review.prefixes.length && !review.prefixes.some(prefix => input.approvalRef.startsWith(prefix))) {
    throw new ReviewError('Use an allowed approval reference prefix.');
  }
}

export function recordReview(rootDir, review, input) {
  validateFields(review, input);
  if (reviewState(rootDir).reviewId !== review.reviewId) {
    throw new ReviewError('The review changed. Check the latest files and request a new review.');
  }
  const { actor, approvalRef, message: notes, days: validUntilDays } = input;
  const { path, attestation } = createAttestation({
    rootDir, kind: review.kind, actor, approvalRef, notes, validUntilDays,
  });
  return { path, validUntil: attestationValidityWindow(attestation.attestedAt, validUntilDays).end.toISOString() };
}

export function safeMessage(error) {
  return error instanceof ReviewError ? error.message :
    'Unable to complete the review. Check the approval reference, policy and repository status before retrying.';
}
