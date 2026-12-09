import mcp from 'eslint-plugin-mcp-sdk-security';
import node from 'eslint-plugin-node-security';
import sc from 'eslint-plugin-secure-coding';
const rec = (p) => p.configs?.recommended ?? p.configs?.['flat/recommended'] ?? {};
export default [
  { ignores: ['**/node_modules/**', '**/*.min.js', '**/*.map'] },
  { files: ['**/*.{js,mjs,cjs}'], languageOptions: { ecmaVersion: 'latest', sourceType: 'module' },
    linterOptions: { reportUnusedDisableDirectives: 'off' } },
  rec(mcp), rec(node), rec(sc),
];
