// The small amount of AST plumbing reach-code.mjs and reach-symbols.mjs share. Text in, tree out; nothing is executed.
import { parseSync } from 'oxc-parser';

export const JS = /\.(c|m)?(j|t)sx?$/;

/** @returns the Program, or null when the file does not parse cleanly. */
export function parse(file, code) {
  const lang = /\.tsx$/.test(file) ? 'tsx' : /\.(c|m)?ts$/.test(file) ? 'ts' : 'jsx';
  for (const sourceType of ['unambiguous', 'commonjs']) {
    try {
      const r = parseSync(file, code, { lang, sourceType, preserveParens: false });
      if (!r.errors.some((e) => e.severity === 'Error')) return r.program;
    } catch { return null; }
  }
  return null;
}

export const isNode = (v) => v !== null && typeof v === 'object' && typeof v.type === 'string';

/** Depth-first; `visit(node, parent, key, ancestors)`. Returning false skips the children. */
export function walk(root, visit) {
  const ancestors = [];
  const go = (node, parent, key) => {
    if (visit(node, parent, key, ancestors) === false) return;
    ancestors.push(node);
    for (const k in node) {
      const v = node[k];
      if (Array.isArray(v)) { for (const c of v) if (isNode(c)) go(c, node, k); }
      else if (isNode(v)) go(v, node, k);
    }
    ancestors.pop();
  };
  go(root, null, null);
}

export const str = (n) => (n?.type === 'Literal' && typeof n.value === 'string' ? n.value
  : n?.type === 'TemplateLiteral' && !n.expressions.length ? n.quasis[0].value.cooked : null);

/** The static name of a member access or property key, or null when it is computed from a value. */
export const keyName = (node, computed) => (!computed && (node.type === 'Identifier' || node.type === 'PrivateIdentifier') ? node.name : str(node) ?? (node.type === 'Literal' ? String(node.value) : null));

// TypeScript nodes that carry runtime code; every other TS* node is a type and is erased.
const TS_RUNTIME = /^TS(As|NonNull|Satisfies|TypeAssertion|Instantiation|Enum|Module|ExportAssignment|ImportEquals|ParameterProperty|ExternalModuleReference)/;
export const isType = (n) => n.type.startsWith('TS') && !TS_RUNTIME.test(n.type);

export const isRequire = (n) => n?.type === 'CallExpression' && n.callee.type === 'Identifier' && n.callee.name === 'require';

/** True when the identifier reads a binding: not a property name, declaration or assignment target. */
export function isReference(node, parent, key, ancestors) {
  if (node.type !== 'Identifier' || !parent) return false;
  switch (parent.type) {
    case 'MemberExpression': return key !== 'property' || parent.computed;
    case 'Property': {
      if (ancestors.at(-2)?.type === 'ObjectPattern') return key === 'key' && parent.computed;
      return key === 'value' || parent.computed;
    }
    case 'MethodDefinition': case 'PropertyDefinition': case 'AccessorProperty': return key !== 'key' || parent.computed;
    case 'VariableDeclarator': return key === 'init';
    case 'FunctionDeclaration': case 'FunctionExpression': case 'ArrowFunctionExpression': return key === 'body';
    case 'ClassDeclaration': case 'ClassExpression': return key === 'superClass';
    case 'AssignmentExpression': case 'AssignmentPattern': return key === 'right';
    case 'ImportSpecifier': case 'ImportDefaultSpecifier': case 'ImportNamespaceSpecifier': case 'ExportSpecifier':
    case 'ArrayPattern': case 'RestElement': case 'LabeledStatement': case 'BreakStatement': case 'ContinueStatement':
    case 'CatchClause': case 'MetaProperty': return false;
    default: return true;
  }
}

export function patternNames(p, out = []) {
  if (!p) return out;
  if (p.type === 'Identifier') out.push(p.name);
  else if (p.type === 'ObjectPattern') for (const x of p.properties) patternNames(x.type === 'RestElement' ? x.argument : x.value, out);
  else if (p.type === 'ArrayPattern') for (const x of p.elements) patternNames(x, out);
  else if (p.type === 'AssignmentPattern') patternNames(p.left, out);
  else if (p.type === 'RestElement') patternNames(p.argument, out);
  return out;
}
