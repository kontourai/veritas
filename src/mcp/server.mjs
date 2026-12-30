import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { CallToolRequestSchema, ListToolsRequestSchema } from '@modelcontextprotocol/sdk/types.js';
import { attestationTools } from '../attestations/mcp.mjs';
import { governanceTools } from './governance.mjs';

export async function serveVeritas({ rootDir, version, attestationOnly, allowRecord = false, allowRun = false }) {
  const name = attestationOnly ? 'veritas-attestation' : 'veritas';
  const server = new Server({ name, version }, { capabilities: { tools: {} } });
  const groups = [attestationTools(server, rootDir, allowRecord)];
  if (!attestationOnly) groups.push(governanceTools(rootDir, allowRun));
  server.setRequestHandler(ListToolsRequestSchema, () => ({ tools: groups.flatMap(group => group.list()) }));
  server.setRequestHandler(CallToolRequestSchema, ({ params }, context) => {
    const group = groups.find(group => group.list().some(tool => tool.name === params.name));
    if (!group) return { isError: true, content: [{ type: 'text', text: 'Tool unavailable for this connection.' }] };
    return group.call(params, context);
  });
  await server.connect(new StdioServerTransport());
}
