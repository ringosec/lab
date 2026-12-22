// What the repo's own code does with each package: imports, references (with line), ways the value
// escapes our view, dynamic loading, and names mentioned in config. Reads files only.
import { lstatSync, readFileSync, readdirSync } from 'node:fs';
import { builtinModules } from 'node:module';
import { dirname, join, posix } from 'node:path';
import { JS, isNode, isReference, isRequire, isType, keyName, parse, patternNames, str, walk } from './reach-ast.mjs';

const SKIP_DIR = new Set(['node_modules', '.git']);
const TEXT = /(\.(json|json5|jsonc|ya?ml|html?|sh|bash|toml|xml|ejs|pug|jade|hbs|handlebars|mustache|njk|twig|liquid|vue|svelte|astro|mdx|coffee)|(^|\/)(\.[\w.-]*rc|Makefile|Procfile|Dockerfile[\w.-]*)|(^|\/)\.husky\/[^/]+)$/;
const SCRIPTISH = /(\.(ya?ml|sh|bash)|(^|\/)(Makefile|Procfile|Dockerfile[\w.-]*)|(^|\/)\.husky\/[^/]+)$/;
// .env files are never read.
const IGNORE = /(^|\/)(\.env[\w.-]*|package-lock\.json|npm-shrinkwrap\.json|yarn\.lock|pnpm-lock\.yaml)$/;
const SHELLING = /^(node:)?child_process$|^(execa|cross-spawn|shelljs|zx)$/;

/** Every regular file under `root` except node_modules; symlinks are not followed. */
export function listRepo(root, dir = '', out = []) {
  for (const e of readdirSync(join(root, dir), { withFileTypes: true })) {
    const rel = dir ? `${dir}/${e.name}` : e.name;
    if (e.isDirectory()) { if (!SKIP_DIR.has(e.name)) listRepo(root, rel, out); }
    else if (e.isFile()) out.push(rel);
  }
  return out;
}

export const packageOf = (spec) => spec.split('/').slice(0, spec.startsWith('@') ? 2 : 1).join('/');
const isLocal = (spec) => spec.startsWith('.') || spec.startsWith('/');
const lineOf = (code) => {
  const starts = [0];
  for (let i = code.indexOf('\n'); i >= 0; i = code.indexOf('\n', i + 1)) starts.push(i + 1);
  return (offset) => {
    let lo = 0, hi = starts.length - 1;
    while (lo < hi) { const mid = (lo + hi + 1) >> 1; if (starts[mid] <= offset) lo = mid; else hi = mid - 1; }
    return lo + 1;
  };
};

/** A specifier that can only name a file of the repo, never a package. */
function localPrefix(n) {
  if (n?.type === 'TemplateLiteral') {
    const head = n.quasis[0].value.cooked ?? '';
    return head ? /^(\.\.?\/|\/)/.test(head) : localPrefix(n.expressions[0]);
  }
  if (n?.type === 'BinaryExpression' && n.operator === '+') return localPrefix(n.left);
  if (n?.type === 'Identifier') return n.name === '__dirname' || n.name === '__filename';
  if (n?.type === 'CallExpression' && n.callee.type === 'MemberExpression' && ['join', 'resolve'].includes(n.callee.property.name)) return localPrefix(n.arguments[0]);
  return /^(\.\.?\/|\/)/.test(str(n) ?? '');
}

const WRAPPER = new Set(['AwaitExpression', 'ChainExpression', 'TSAsExpression', 'TSNonNullExpression', 'TSSatisfiesExpression', 'TSTypeAssertion', 'TSInstantiationExpression']);
const isExportsTarget = (n) => {
  if (n.type === 'Identifier') return n.name === 'exports' ? '*' : null;
  if (n.type !== 'MemberExpression') return null;
  const name = keyName(n.property, n.computed);
  if (n.object.type === 'Identifier' && n.object.name === 'module' && name === 'exports') return '*';
  return isExportsTarget(n.object) === '*' ? name : null;
};

/** One parsed file: its bindings of other modules, what it does with them, and what it re-exports. */
function analyseFile(file, code, program) {
  const line = lineOf(code);
  const out = { file, imports: [], uses: [], dynamic: [], localDynamic: false, reexports: [], strings: [] };
  const bindings = new Map(); // local name -> [{spec, mode, path}]
  // ponytail: no scope analysis, so `n = n.next; n = n.parent` collects every path combination (one real
  // repo ran out of heap). A name keeps 64 values; past that its packages are reported as not followed.
  const overflow = new Map();
  const bind = (name, values) => {
    const have = bindings.get(name) ?? [];
    let grew = false;
    for (const v of values) {
      if (v.path.length >= 8 || have.some((h) => h.spec === v.spec && h.mode === v.mode && h.path.join() === v.path.join())) continue;
      if (have.length >= 64) overflow.set(`${v.mode} ${v.spec}`, { spec: v.spec, mode: v.mode });
      else { have.push(v); grew = true; }
    }
    if (have.length) bindings.set(name, have);
    return grew;
  };
  const valueOf = (n) => {
    if (!n) return [];
    if (WRAPPER.has(n.type)) return valueOf(n.argument ?? n.expression);
    if (isRequire(n)) { const s = str(n.arguments[0]); return s === null ? [] : [{ spec: s, mode: 'require', path: [] }]; }
    if (n.type === 'ImportExpression') { const s = str(n.source); return s === null ? [] : [{ spec: s, mode: 'import', path: [] }]; }
    if (n.type === 'Identifier') return bindings.get(n.name) ?? [];
    if (n.type === 'MemberExpression') {
      const key = keyName(n.property, n.computed);
      return key === null ? [] : valueOf(n.object).map((v) => ({ ...v, path: [...v.path, key] }));
    }
    return [];
  };
  const imported = (spec, mode, node) => out.imports.push({ spec, mode, line: line(node.start) });
  const use = (kind, values, node, path) => { for (const v of values) out.uses.push({ kind, ...v, path: path ?? v.path, line: line(node.start) }); };
  const reexport = (name, values) => { for (const v of values) out.reexports.push({ name, ...v }); };

  // Static imports and every alias of a module value, repeated until nothing new is bound.
  const aliases = [];
  walk(program, (n) => {
    if (isType(n)) return false;
    if (n.type === 'ImportDeclaration' && n.importKind !== 'type') {
      const spec = n.source.value;
      const specifiers = n.specifiers.filter((s) => s.importKind !== 'type');
      if (n.specifiers.length && !specifiers.length) return false;
      imported(spec, 'import', n);
      for (const s of specifiers) {
        const path = s.type === 'ImportNamespaceSpecifier' ? [] : [s.type === 'ImportDefaultSpecifier' ? 'default' : keyName(s.imported)];
        bind(s.local.name, [{ spec, mode: 'import', path }]);
      }
      return false;
    }
    if (n.type === 'TSImportEqualsDeclaration' && n.moduleReference.type === 'TSExternalModuleReference') {
      const spec = str(n.moduleReference.expression);
      if (spec !== null && n.importKind !== 'type') { imported(spec, 'require', n); bind(n.id.name, [{ spec, mode: 'require', path: [] }]); }
      return false;
    }
    if (n.type === 'VariableDeclarator' && n.init) aliases.push([n.id, n.init]);
    if (n.type === 'AssignmentExpression') aliases.push([n.left, n.right]);
  });
  for (let pass = 0, grew = true; grew && pass < 8; pass++) {
    grew = false;
    for (const [id, init] of aliases) {
      const values = valueOf(init);
      if (!values.length) continue;
      if (id.type === 'Identifier') grew = bind(id.name, values) || grew;
      else if (id.type === 'ObjectPattern') {
        for (const p of id.properties) {
          const key = p.type === 'Property' ? keyName(p.key, p.computed) : null;
          const local = p.value?.type === 'AssignmentPattern' ? p.value.left : p.value;
          if (key !== null && local?.type === 'Identifier') grew = bind(local.name, values.map((v) => ({ ...v, path: [...v.path, key] }))) || grew;
        }
      }
    }
  }

  for (const v of overflow.values()) out.uses.push({ kind: 'overflow', ...v, path: [], line: 1 });

  const exported = new Set(); // expression nodes already accounted for as re-exports
  const exportValue = (name, node) => {
    if (!node) return;
    if (node.type === 'ObjectExpression') {
      for (const p of node.properties) {
        if (p.type === 'SpreadElement') exportValue('*', p.argument);
        else { const key = keyName(p.key, p.computed); if (key !== null) exportValue(name === '*' ? key : name, p.value); }
      }
      return;
    }
    const values = valueOf(node);
    if (!values.length) return;
    exported.add(node);
    reexport(name, values);
    // Re-exporting one member is also a reference to it.
    for (const v of values) if (v.path.length && !isLocal(v.spec) && node.type === 'MemberExpression') use('ref', [v], node);
  };

  walk(program, (n, parent, key, ancestors) => {
    if (isType(n)) return false;
    const L = () => line(n.start);
    if (n.type === 'ImportDeclaration') return false;
    if (n.type === 'ExportNamedDeclaration') {
      if (n.exportKind === 'type') return false;
      if (n.source) {
        imported(n.source.value, 'import', n);
        for (const s of n.specifiers) if (s.exportKind !== 'type') reexport(keyName(s.exported), [{ spec: n.source.value, mode: 'import', path: [keyName(s.local)] }]);
        return false;
      }
      for (const s of n.specifiers) reexport(keyName(s.exported), bindings.get(s.local.name) ?? []);
      for (const d of n.declaration?.declarations ?? []) {
        if (d.id.type === 'Identifier') exportValue(d.id.name, d.init);
        // Also what a later assignment puts in it: `export let api; api = lib;`
        for (const name of patternNames(d.id)) reexport(name, bindings.get(name) ?? []);
      }
    }
    if (n.type === 'ExportAllDeclaration') {
      if (n.exportKind !== 'type') {
        imported(n.source.value, 'import', n);
        reexport(n.exported ? keyName(n.exported) : '*', [{ spec: n.source.value, mode: 'import', path: [] }]);
      }
      return false;
    }
    if (n.type === 'ExportDefaultDeclaration') exportValue('default', n.declaration);
    if (n.type === 'TSExportAssignment') exportValue('*', n.expression);
    if (n.type === 'AssignmentExpression') { const target = isExportsTarget(n.left); if (target !== null) exportValue(target, n.right); }

    if (isRequire(n)) {
      const spec = str(n.arguments[0]);
      if (spec !== null) imported(spec, 'require', n);
      else if (localPrefix(n.arguments[0])) out.localDynamic = true;
      else out.dynamic.push({ line: L(), what: 'require(<expression>)' });
    }
    if (n.type === 'ImportExpression') {
      const spec = str(n.source);
      if (spec !== null) imported(spec, 'import', n);
      else if (localPrefix(n.source)) out.localDynamic = true;
      else out.dynamic.push({ line: L(), what: 'import(<expression>)' });
    }
    if (n.type === 'CallExpression' && n.callee.type === 'Identifier') {
      if (n.callee.name === 'eval' && str(n.arguments[0]) === null) out.dynamic.push({ line: L(), what: 'eval' });
      if (n.callee.name === 'createRequire') out.dynamic.push({ line: L(), what: 'createRequire' });
    }
    if (n.type === 'Identifier' && n.name === 'require' && isReference(n, parent, key, ancestors) && !(parent.type === 'CallExpression' && key === 'callee')) {
      const member = parent.type === 'MemberExpression' && key === 'object' ? keyName(parent.property, parent.computed) : null;
      const typeofCheck = parent.type === 'UnaryExpression' && parent.operator === 'typeof';
      if (!typeofCheck && !['main', 'resolve', 'cache', 'extensions'].includes(member)) out.dynamic.push({ line: L(), what: 'require used as a value' });
    }
    if (n.type === 'MemberExpression' && n.object.type === 'Identifier' && n.object.name === 'module' && keyName(n.property, n.computed) === 'require') out.dynamic.push({ line: L(), what: 'module.require' });

    const s = str(n);
    if (s !== null && !(isRequire(parent) || parent?.type === 'ImportExpression')) out.strings.push(s);

    if (n.type === 'JSXOpeningElement') {
      const path = [];
      let name = n.name;
      while (name.type === 'JSXMemberExpression') { path.unshift(name.property.name); name = name.object; }
      use('ref', (bindings.get(name.name) ?? []).map((v) => ({ ...v, path: [...v.path, ...path] })), n);
    }

    // Classify the outermost expression that still denotes a module value or one of its members.
    if (n.type === 'Identifier' && !isReference(n, parent, key, ancestors)) return;
    const values = valueOf(n);
    if (!values.length) {
      if (n.type === 'MemberExpression' && n.computed && keyName(n.property, true) === null) use('dynamic', valueOf(n.object), n);
      return;
    }
    if (WRAPPER.has(parent?.type) || (parent?.type === 'MemberExpression' && key === 'object' && (!parent.computed || str(parent.property) !== null || parent.property.type === 'Literal'))) return;
    if (exported.has(n)) return;
    // `lib[x]`: reported once, by the member expression itself.
    if (parent?.type === 'MemberExpression' && key === 'object') return;
    const members = values.filter((v) => v.path.length), whole = values.filter((v) => !v.path.length);
    const harmless = () => use('ref', members, n);
    const escape = () => { use('ref', members, n); use('escape', whole, n); };
    switch (parent?.type) {
      case 'CallExpression': case 'NewExpression': if (key === 'callee') return use('ref', values, n); return escape();
      case 'TaggedTemplateExpression': return use('ref', values, n);
      case 'VariableDeclarator':
        if (key !== 'init') return;
        if (parent.id.type === 'Identifier') return harmless();
        if (parent.id.type === 'ObjectPattern' && parent.id.properties.every((p) => p.type === 'Property' && keyName(p.key, p.computed) !== null)) {
          for (const p of parent.id.properties) for (const v of values) use('ref', [v], p, [...v.path, keyName(p.key, p.computed)]);
          return;
        }
        return escape();
      case 'AssignmentExpression': if (key === 'left') return; return parent.left.type === 'Identifier' ? harmless() : escape();
      case 'ExpressionStatement': return harmless();
      case 'UnaryExpression': case 'BinaryExpression': return harmless();
      case 'IfStatement': case 'ConditionalExpression': case 'WhileStatement': return key === 'test' ? harmless() : escape();
      default: return escape();
    }
  });
  return out;
}

const EXT = ['', '.js', '.jsx', '.ts', '.tsx', '.mjs', '.cjs', '.mts', '.cts', '/index.js', '/index.jsx', '/index.ts', '/index.tsx', '/index.mjs', '/index.cjs'];
export function resolveLocal(files, from, spec) {
  const base = posix.normalize(spec.startsWith('/') ? spec.slice(1) : posix.join(dirname(from), spec)).replace(/\/$/, '');
  const candidates = [...EXT.map((e) => (base === '.' ? e.replace(/^\//, '') : base + e))];
  const js = base.match(/^(.*)\.(c|m)?jsx?$/);
  if (js) candidates.push(`${js[1]}.${js[2] ?? ''}ts`, `${js[1]}.tsx`);
  return candidates.find((c) => files.has(c)) ?? null;
}

/**
 * @param root repo directory
 * @param known names of every package in the lockfile, to tell path aliases from packages
 */
export function analyseRepo(root, known) {
  const all = listRepo(root);
  const files = new Map(), texts = [], unparsed = [];
  const dynamic = [], scripts = [], packageTexts = [];
  for (const file of all) {
    if (IGNORE.test(file)) continue;
    const isJs = JS.test(file), isPkg = /(^|\/)package\.json$/.test(file);
    if (!isJs && !isPkg && !TEXT.test(file)) continue;
    const size = lstatSync(join(root, file)).size;
    if (size > 5 * 2 ** 20) { if (isJs) unparsed.push({ file, text: '' }), dynamic.push({ file, line: 0, what: 'source file too large to parse' }); continue; }
    const code = readFileSync(join(root, file), 'utf8');
    if (isPkg) {
      let json = {};
      try { json = JSON.parse(code); } catch { packageTexts.push({ file, text: code }); }
      const { dependencies, devDependencies, peerDependencies, optionalDependencies, peerDependenciesMeta, bundleDependencies, bundledDependencies, overrides, resolutions, name, description, keywords, scripts: s, ...rest } = json;
      packageTexts.push({ file, text: JSON.stringify({ scripts: s, ...rest }) });
      for (const cmd of Object.values(s ?? {})) scripts.push({ file, text: String(cmd) });
      continue;
    }
    if (isJs) {
      if (/\.d\.(c|m)?ts$/.test(file)) continue;
      const program = parse(file, code);
      if (program) files.set(file, analyseFile(file, code, program));
      else {
        unparsed.push({ file, text: code });
        if (/\b(require|import)\s*\(\s*[^'"`)\s]/.test(code)) dynamic.push({ file, line: 0, what: 'dynamic load in a file that does not parse' });
      }
      continue;
    }
    texts.push({ file, text: code });
    if (SCRIPTISH.test(file)) scripts.push({ file, text: code });
    // Single-file components: their script blocks import like any module.
    if (/\.(vue|svelte|astro)$/.test(file)) {
      const blocks = [...code.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/g), ...(file.endsWith('.astro') ? code.matchAll(/^---\n([\s\S]*?)\n---/g) : [])];
      const source = blocks.map((m) => m[1]).join('\n;\n');
      const program = source && parse(`${file}.ts`, source);
      if (program) files.set(file, analyseFile(file, source, program));
      else if (source) unparsed.push({ file, text: source });
    }
  }

  // Which local value is which package, following re-exports through the repo's own modules.
  const paths = new Set(files.keys());
  const imported = new Set(), aliasSpecs = new Set();
  for (const f of files.values()) {
    for (const i of f.imports) {
      if (isLocal(i.spec)) { const t = resolveLocal(paths, f.file, i.spec); if (t) imported.add(t); }
      else if (!known.has(packageOf(i.spec)) && !builtinModules.includes(packageOf(i.spec.replace(/^node:/, ''))) && !i.spec.startsWith('node:')) aliasSpecs.add(i.spec);
    }
  }
  /** Package values behind a local value: [{spec, mode, path, hops}] */
  const resolve = (from, v, seen = new Set(), hops = 0) => {
    if (!isLocal(v.spec)) return [{ ...v, hops }];
    const target = resolveLocal(paths, from, v.spec);
    const id = `${target}:${v.path.join('.')}`;
    if (!target || seen.has(id)) return [];
    seen.add(id);
    const [head, ...rest] = v.path;
    return files.get(target).reexports.flatMap((r) => {
      let path;
      if (head === undefined) path = r.path;
      else if (r.name === head) path = [...r.path, ...rest];
      else if (r.name === '*') path = [...r.path, ...v.path];
      else return [];
      return resolve(target, { spec: r.spec, mode: r.mode, path }, seen, hops + 1);
    });
  };

  const packages = new Map();
  const of = (name) => {
    if (!packages.has(name)) packages.set(name, { imports: [], refs: [], escapes: [] });
    return packages.get(name);
  };
  const strings = [];
  let localDynamic = false, shells = false;
  for (const f of files.values()) {
    localDynamic ||= f.localDynamic;
    shells ||= f.imports.some((i) => SHELLING.test(i.spec));
    for (const d of f.dynamic) dynamic.push({ file: f.file, ...d });
    strings.push(...f.strings.map((s) => ({ file: f.file, s })));
    for (const i of f.imports) if (!isLocal(i.spec)) of(packageOf(i.spec)).imports.push({ file: f.file, line: i.line, spec: i.spec, mode: i.mode });
    for (const u of f.uses) {
      for (const v of resolve(f.file, u)) {
        const name = packageOf(v.spec), at = { file: f.file, line: u.line, spec: v.spec, mode: v.mode };
        // A value re-exported through two modules of the repo is beyond what we follow.
        if (v.hops > 1) of(name).escapes.push({ ...at, why: 're-exported more than one level' });
        else if (u.kind === 'ref') of(name).refs.push({ ...at, path: v.path });
        else if (u.kind === 'overflow') of(name).escapes.push({ ...at, why: 'one name holds too many values of this package to follow' });
        else if (u.kind === 'escape') of(name).escapes.push({ ...at, why: 'the module value is passed to code we do not follow' });
        else of(name).escapes.push({ ...at, why: 'dynamic member access' });
      }
    }
  }
  // Exposure: a re-export nobody in the repo imports, or that could be reached by a path we cannot resolve.
  for (const f of files.values()) {
    for (const r of f.reexports) {
      for (const v of resolve(f.file, r)) {
        const why = !imported.has(f.file) ? 're-exported and not imported by the repo itself'
          : aliasSpecs.size ? 're-exported, and the repo has imports through path aliases we do not resolve'
            : localDynamic ? 're-exported, and the repo loads local modules dynamically' : null;
        if (why) of(packageOf(v.spec)).escapes.push({ file: f.file, line: 0, spec: v.spec, mode: v.mode, why });
      }
    }
  }

  const word = (w) => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  /** Where the package is named outside an import: config, markup, strings, or a command that runs its binary. */
  const mention = (name, bins = []) => {
    // Short forms that tool configs accept: "airbnb" for eslint-config-airbnb.
    const short = name.match(/^(?:@[\w-]+\/)?(?:eslint-config|eslint-plugin|babel-preset|babel-plugin|postcss|stylelint-config)-(.+)$/)?.[1];
    const names = new RegExp(`(?<![\\w@.-])(?:node_modules/)?${word(name)}(?![\\w.-])`);
    for (const t of [...texts, ...packageTexts, ...unparsed]) {
      if (names.test(t.text) || (short && t.text.includes(`"${short}"`))) return `named in ${t.file}`;
    }
    for (const { file, s } of strings) if (s === name || s === short || s.startsWith(`${name}/`) || s.includes(`node_modules/${name}`)) return `named in a string in ${file}`;
    return runs(bins);
  };
  const runs = (bins) => {
    for (const bin of bins) {
      const re = new RegExp(`(?<![\\w@.-])${word(bin)}(?![\\w.-])`);
      const hit = scripts.find((t) => re.test(t.text)) ?? (shells ? strings.find((x) => re.test(x.s)) : null);
      if (hit) return `its command "${bin}" is run from ${hit.file}`;
    }
    return null;
  };

  return { packages, dynamic, mention, runs, sourceFiles: files.size, unparsed: unparsed.map((u) => u.file) };
}
