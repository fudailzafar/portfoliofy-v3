import type { createMcpHandler } from 'mcp-handler';

// The tool list only changes on deploy, so there is nothing to notify apps
// about. An open `subscriptions/listen` stream would just hold a function
// until it times out, and the app would then reconnect.
export const MCP_SERVER_OPTIONS = {
  serverInfo: { name: 'portfoliofy', version: '1.0.0' },
  capabilities: { tools: { listChanged: false } },
  maxSubscriptions: 0,
} satisfies Parameters<typeof createMcpHandler>[1];
