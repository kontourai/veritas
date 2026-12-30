import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { CallToolRequestSchema, ListToolsRequestSchema } from '@modelcontextprotocol/sdk/types.js';
import { fields, reviewState, recordReview, safeMessage, validateFields } from './review.mjs';

const statusTool = {
  name: 'veritas_review_attestation',
  description: 'Check whether the configured repository needs human review. Returns protected policy hashes and expiry.',
  inputSchema: { type: 'object', properties: {}, additionalProperties: false },
  annotations: { readOnlyHint: true, openWorldHint: false },
};
const requestTool = {
  name: 'veritas_request_attestation',
  title: 'Request human attestation',
  description: 'Open an editable approval form in chat for a missing, changed or expired policy. Supply only known draft values. Never invent an actor or approval reference. Only the human can submit. Do not retry a declined request.',
  inputSchema: { type: 'object', properties: fields, additionalProperties: false },
  annotations: { readOnlyHint: false, openWorldHint: false },
};
const text = value => [{ type: 'text', text: value }];
const needsReview = review => review.state !== 'current' || review.expired;

function approvalForm(review, draft) {
  const first = review.kind === 'bootstrap';
  const changed = review.changed.length > 0;
  const action = first ? 'Approve the first baseline for' : changed ? 'Approve policy changes in' : 'Renew approval for';
  const description = review.requiresResolution ? 'Use a matching offline approval record.' :
    'Use a durable approval reference. Veritas will record it without verifying the approval.';
  const labels = { repoMapHash: 'Repo Map', repoStandardsHash: 'Repo Standards', authoritySettingsHash: 'Authority Settings' };
  const scope = Object.entries(labels).map(([key, label]) =>
    label + (review.changed.includes(key) ? ' (changed)' : '') + ' · ' + review.hashes[key]);
  const defaults = { days: review.days, ...draft };
  if (!first && !changed) defaults.message ??= 'Renew approval for unchanged protected standards';
  const field = (key, title, description) => ({
    ...fields[key], title, description, ...(defaults[key] !== undefined ? { default: defaults[key] } : {}),
  });
  return {
    mode: 'form',
    message: [
      action + ' ' + JSON.stringify(review.repository) + '?',
      ...(!first ? [review.validUntil ? (review.expired ? 'Expired ' : 'Expires ') + review.validUntil :
        'The prior validity window is invalid.'] : []),
      ...scope,
      'Review these files in the repository. Submitting records your approval locally. Leave out secrets.',
    ].join('\n'),
    requestedSchema: {
      type: 'object',
      properties: {
        actor: field('actor', 'Your actor ID', 'Use your own account ID.'),
        approvalRef: field('approvalRef', 'Approval reference', description +
          (review.prefixes.length ? ' Allowed prefixes include ' + review.prefixes.join(', ') + '.' : '')),
        message: field('message', first ? 'Note (optional)' : 'Reason', 'What did you review?'),
        days: field('days', 'Valid for (days)', 'Choose a whole number of days.'),
        // No default. A client that only echoes defaults cannot approve.
        confirm: { type: 'boolean', title: 'I reviewed these files and authorize this attestation.' },
      },
      required: ['actor', 'approvalRef', ...(first ? [] : ['message']), 'days', 'confirm'],
    },
  };
}

export async function serveAttestation(rootDir, version, allowRecord = false) {
  const server = new Server({ name: 'veritas-attestation', version }, { capabilities: { tools: {} } });
  const canRequest = () => allowRecord && Boolean(server.getClientCapabilities()?.elicitation?.form);
  server.setRequestHandler(ListToolsRequestSchema, () => ({
    tools: canRequest() ? [statusTool, requestTool] : [statusTool],
  }));
  server.setRequestHandler(CallToolRequestSchema, async ({ params }, { signal, requestId }) => {
    try {
      const draft = params.arguments ?? {};
      const { reviewId, ...data } = reviewState(rootDir);
      const needed = needsReview(data);
      const status = needed ? (data.expired ? 'expired' : data.state) : 'current';
      if (params.name === statusTool.name && !Object.keys(draft).length) {
        return {
          content: text('Attestation for ' + data.repository + ' is ' + status + '.'),
          structuredContent: { ...data, needsReview: needed, canRequest: canRequest() },
        };
      }
      if (params.name === requestTool.name && canRequest()) {
        if (!needed) return { content: text('Approval is current. No review requested or recorded.') };
        validateFields(data, draft, true);
        const answer = await server.elicitInput(approvalForm(data, draft), {
          signal, relatedRequestId: requestId, timeout: 300_000,
        });
        if (signal.aborted || answer.action !== 'accept' || answer.content?.confirm !== true) {
          return { content: text('Approval not given. Nothing recorded. Do not retry without a new request.') };
        }
        const { confirm, ...values } = answer.content;
        if (data.kind === 'bootstrap') values.message ??= '';
        const result = recordReview(rootDir, { ...data, reviewId }, values);
        return { content: text('Recorded ' + result.path + '. Review and commit the record and attestation HEAD together.'),
          structuredContent: result };
      }
    } catch (error) {
      return { isError: true, content: text(safeMessage(error)) };
    }
    return { isError: true, content: text('Unknown tool, invalid arguments or human confirmation unavailable.') };
  });
  await server.connect(new StdioServerTransport());
}
