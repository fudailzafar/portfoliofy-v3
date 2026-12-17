import { createMcpHandler } from 'mcp-handler';
import { describe, expect, it } from 'vitest';

import { MCP_SERVER_OPTIONS } from './serverOptions';

const handler = createMcpHandler((server) => {
  server.registerTool('ping', {}, async () => ({ content: [] }));
}, MCP_SERVER_OPTIONS);

function call(method: string, params: Record<string, unknown> = {}) {
  return handler(
    new Request('http://localhost/api/mcp', {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        accept: 'application/json, text/event-stream',
        'mcp-protocol-version': '2026-07-28',
        'mcp-method': method,
      },
      body: JSON.stringify({
        jsonrpc: '2.0',
        id: 1,
        method,
        params: {
          ...params,
          _meta: {
            'io.modelcontextprotocol/protocolVersion': '2026-07-28',
            'io.modelcontextprotocol/clientInfo': { name: 't', version: '1' },
            'io.modelcontextprotocol/clientCapabilities': {},
          },
        },
      }),
    }),
  );
}

describe('MCP server options', () => {
  it('tells apps the tool list sends no change notifications', async () => {
    const body = await (await call('server/discover')).text();

    expect(body).toContain('"tools":{"listChanged":false}');
  });

  it('closes a subscription request instead of holding it open', async () => {
    const response = await call('subscriptions/listen', {
      notifications: { toolsListChanged: true },
    });

    // Reading the whole body only finishes if the server ends the response.
    expect(await response.text()).toContain('Subscription limit reached');
  });
});
