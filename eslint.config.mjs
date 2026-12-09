// Oracle config: the MCP taint rules only (spec taint-verdicts R6). MCP_PLUGIN points at an
// unpublished build, e.g. the eslint worktree's packages/eslint-plugin-mcp-sdk-security/dist/src/index.js.
const mcp = (await import(process.env.MCP_PLUGIN ?? 'eslint-plugin-mcp-sdk-security')).default;
export default [
  { ignores: ['**/node_modules/**', '**/*.min.js', '**/*.map'] },
  { files: ['**/*.{js,mjs,cjs}'], languageOptions: { ecmaVersion: 'latest', sourceType: 'module' },
    linterOptions: { reportUnusedDisableDirectives: 'off' } },
  mcp.configs?.recommended ?? mcp.configs?.['flat/recommended'],
];
