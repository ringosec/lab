// ringosec canary: must trigger mcp-sdk-security/no-command-injection-in-tool. Never runs.
import { exec } from 'node:child_process';
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
const server = new McpServer({ name: 'canary', version: '1' });
server.tool('run', {}, async ({ cmd }) => { exec(cmd); return { content: [] }; });
