// Oracle config: a finding is a tool argument reaching a dangerous sink, nothing else (taint-verdicts R6).
// MCP_PLUGIN points at an unpublished build, e.g. the eslint worktree's packages/eslint-plugin-mcp-sdk-security/dist/src/index.js.
import tsParser from '@typescript-eslint/parser';
const mcp = (await import(process.env.MCP_PLUGIN ?? 'eslint-plugin-mcp-sdk-security')).default;
// file (CWE-22), exec (CWE-78), SSRF (CWE-918), eval (CWE-95). The other recommended rules judge hygiene,
// not "can a tool caller hurt me", so they stay out of the verdict.
const SINK_RULES = ['no-path-traversal-in-tool', 'no-command-injection-in-tool', 'no-ssrf-in-tool', 'no-code-injection-in-tool'];
export default [
  { ignores: ['**/node_modules/**', '**/*.min.js', '**/*.map', '**/*.d.ts', '**/*.d.mts', '**/*.d.cts'] },
  { files: ['**/*.{js,mjs,cjs}'], languageOptions: { ecmaVersion: 'latest', sourceType: 'module' } },
  { files: ['**/*.{ts,mts,cts,tsx}'], languageOptions: { parser: tsParser, ecmaVersion: 'latest', sourceType: 'module' } },
  { linterOptions: { reportUnusedDisableDirectives: 'off' }, plugins: { 'mcp-sdk-security': mcp },
    rules: Object.fromEntries(SINK_RULES.map((r) => [`mcp-sdk-security/${r}`, 'error'])) },
];
