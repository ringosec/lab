// Which exports of a package differ between its vulnerable and fixed version, following what each
// export calls inside the package. Both versions are parsed; neither is ever loaded or run.
// Anything this cannot attribute comes back as `known: false`, which reach.mjs reports as unsure.
import { dirname, posix } from 'node:path';
import { isNode, isReference, isRequire, isType, keyName, parse, patternNames, str, walk } from './reach-ast.mjs';
import { resolveLocal } from './reach-code.mjs';

const RUNTIME = /\.(c|m)?js$/;
const MODULE = '*module*';
const isLocal = (spec) => spec.startsWith('.');

const isModuleExports = (n) => n?.type === 'MemberExpression' && n.object.type === 'Identifier' && n.object.name === 'module' && keyName(n.property, n.computed) === 'exports';
const isExports = (n) => (n?.type === 'Identifier' && n.name === 'exports') || isModuleExports(n);
const memberBase = (n) => (n.type === 'MemberExpression' ? memberBase(n.object) : n);
const sig = (node, versions) => JSON.stringify(node, (k, v) => {
  if (k === 'start' || k === 'end' || k === 'range' || k === 'loc' || k === 'raw') return undefined;
  // A version constant differs in every release and says nothing about behaviour.
  if (typeof v === 'string' && versions.includes(v)) return '<version>';
  return typeof v === 'bigint' ? String(v) : v;
});

/** Units (top-level names and their code), what each export points at, and what cannot be followed. */
function describe(file, program, paths, versions) {
  const info = { program, units: new Map(), exports: new Map(), stars: [], open: null };
  const unit = (name, node) => {
    if (!info.units.has(name)) info.units.set(name, { sigs: [], nodes: [], deps: [] });
    const u = info.units.get(name);
    if (node) { u.sigs.push(sig(node, versions)); u.nodes.push(node); }
    return u;
  };
  unit(MODULE);
  const opened = (why) => { info.open ??= `${why} in ${file}`; };
  const target = (spec) => {
    const t = resolveLocal(paths, file, spec);
    if (!t && !/\.json$/.test(spec)) opened(`unresolved require(${spec})`);
    return t;
  };
  const dep = (name, spec, imported) => {
    if (!isLocal(spec)) return;
    const t = target(spec);
    if (t) unit(name).deps.push(imported === '*' ? ['file', t] : ['export', t, imported]);
  };
  const exportAs = (name, node, local) => {
    const id = `§${name}`;
    unit(id, node);
    if (local) unit(id).deps.push(['unit', file, local]);
    info.exports.set(name, id);
    return id;
  };

  const declared = new Set();
  for (const s of program.body) {
    const d = s.type.startsWith('Export') ? s.declaration : s;
    if (d?.type === 'VariableDeclaration') for (const v of d.declarations) patternNames(v.id).forEach((n) => declared.add(n));
    else if ((d?.type === 'FunctionDeclaration' || d?.type === 'ClassDeclaration') && d.id) declared.add(d.id.name);
    if (s.type === 'ImportDeclaration') for (const sp of s.specifiers) declared.add(sp.local.name);
  }
  const statics = (name) => {
    const out = [];
    for (const s of program.body) {
      const left = s.type === 'ExpressionStatement' && s.expression.type === 'AssignmentExpression' ? s.expression.left : null;
      if (left?.type === 'MemberExpression' && left.object.type === 'Identifier' && left.object.name === name) out.push(keyName(left.property, left.computed));
      if (s.type === 'ClassDeclaration' && s.id.name === name) for (const m of s.body.body) if (m.static) out.push(keyName(m.key, m.computed));
    }
    return out.filter((n) => n !== null && n !== 'prototype');
  };

  /** `module.exports = value` */
  const exportWhole = (value, node) => {
    if (value.type === 'ObjectExpression') {
      for (const p of value.properties) {
        if (p.type === 'SpreadElement') {
          const spec = isRequire(p.argument) ? str(p.argument.arguments[0]) : null;
          const t = spec !== null && isLocal(spec) ? target(spec) : null;
          if (t) info.stars.push(t), unit(MODULE, p); else opened('spread into module.exports');
          continue;
        }
        const name = keyName(p.key, p.computed);
        if (name === null) { opened('computed key in module.exports'); continue; }
        const id = exportAs(name, p, p.value.type === 'Identifier' && declared.has(p.value.name) ? p.value.name : null);
        refs(id, p.value);
      }
    } else if (isRequire(value) && str(value.arguments[0]) !== null) {
      const t = isLocal(str(value.arguments[0])) ? target(str(value.arguments[0])) : null;
      if (t) info.stars.push(t), info.forward = t, unit(MODULE, node); else opened('module.exports re-exports another package');
    } else {
      const local = value.type === 'Identifier' && declared.has(value.name) ? value.name : null;
      const id = exportAs('default', node, local);
      if (!local) refs(id, value);
      for (const name of local ? statics(local) : []) if (!info.exports.has(name)) exportAs(name, null, local);
    }
  };

  const statement = (s) => {
    switch (s.type) {
      case 'ImportDeclaration': {
        const spec = s.source.value;
        if (!s.specifiers.length) return dep(MODULE, spec, '*');
        for (const sp of s.specifiers) {
          unit(sp.local.name, sp).sigs.push(spec);
          dep(sp.local.name, spec, sp.type === 'ImportNamespaceSpecifier' ? '*' : sp.type === 'ImportDefaultSpecifier' ? 'default' : keyName(sp.imported));
        }
        return;
      }
      case 'ExportNamedDeclaration': {
        if (s.declaration) {
          statement(s.declaration);
          const names = s.declaration.type === 'VariableDeclaration' ? s.declaration.declarations.flatMap((d) => patternNames(d.id)) : [s.declaration.id?.name];
          for (const name of names.filter(Boolean)) exportAs(name, null, name);
          return;
        }
        for (const sp of s.specifiers) {
          const name = keyName(sp.exported), local = keyName(sp.local);
          const id = exportAs(name, sp, s.source ? null : local);
          if (s.source) { unit(id).sigs.push(s.source.value); if (isLocal(s.source.value)) dep(id, s.source.value, local); else opened('re-export of another package'); }
        }
        return;
      }
      case 'ExportDefaultDeclaration': {
        const d = s.declaration;
        if ((d.type === 'FunctionDeclaration' || d.type === 'ClassDeclaration') && d.id) { declared.add(d.id.name); statement(d); exportWhole(d.id, s); return; }
        if (d.type === 'ObjectExpression') {
          exportAs('default', s); refs('§default', d);
          for (const p of d.properties) {
            const name = p.type === 'Property' ? keyName(p.key, p.computed) : null;
            if (name !== null && !info.exports.has(name)) { const id = exportAs(name, p); refs(id, p.value); if (p.value.type === 'Identifier') unit(id).deps.push(['unit', file, p.value.name]); }
          }
          return;
        }
        return exportWhole(d, s);
      }
      case 'ExportAllDeclaration': {
        const t = isLocal(s.source.value) ? target(s.source.value) : null;
        if (!t) return opened('export * of another package');
        if (s.exported) dep(exportAs(keyName(s.exported), s), s.source.value, '*');
        else info.stars.push(t), unit(MODULE, s);
        return;
      }
      case 'FunctionDeclaration': case 'ClassDeclaration':
        if (s.id) { unit(s.id.name, s); refs(s.id.name, s); }
        return;
      case 'VariableDeclaration':
        for (const d of s.declarations) {
          let init = d.init;
          // `var lib = module.exports = value`
          while (init?.type === 'AssignmentExpression' && isExports(init.left)) { if (isModuleExports(init.left) && d.id.type === 'Identifier') exportAs('default', init.left, d.id.name); init = init.right; }
          for (const name of patternNames(d.id)) {
            unit(name, d);
            const spec = isRequire(init) ? str(init.arguments[0]) : null;
            const member = isRequire(init?.object) ? str(init.object.arguments[0]) : null;
            if (spec !== null) {
              const prop = d.id.type === 'ObjectPattern' ? d.id.properties.find((p) => p.type === 'Property' && patternNames(p.value).includes(name)) : null;
              dep(name, spec, prop ? keyName(prop.key, prop.computed) : '*');
            } else if (member !== null) dep(name, member, keyName(init.property, init.computed) ?? '*');
            else if (init) refs(name, init);
          }
        }
        return;
      case 'ExpressionStatement': {
        let e = s.expression;
        if (e.type === 'CallExpression' && e.callee.type === 'MemberExpression' && e.callee.object.name === 'Object' && e.callee.property.name === 'defineProperty' && str(e.arguments[1]) === '__esModule') return;
        if (e.type !== 'AssignmentExpression') break;
        const targets = [];
        while (e.type === 'AssignmentExpression') { targets.push(e.left); e = e.right; }
        const value = e;
        // `exports.a = exports.b = void 0`, emitted by compilers before the real assignments.
        if (value.type === 'UnaryExpression' && value.operator === 'void') return;
        let handled = false;
        for (const t of targets) {
          if (isModuleExports(t)) { exportWhole(value, s); handled = true; }
          else if (t.type === 'MemberExpression' && isExports(t.object)) {
            const name = keyName(t.property, t.computed);
            if (name === null) opened('computed export name');
            else {
              const id = exportAs(name, s, value.type === 'Identifier' && declared.has(value.name) ? value.name : null);
              refs(id, value);
            }
            handled = true;
          }
        }
        if (handled) return;
        const base = memberBase(targets[0]);
        if (base.type === 'Identifier' && declared.has(base.name)) { unit(base.name, s); refs(base.name, s.expression); return; }
        break;
      }
      case 'EmptyStatement': return;
    }
    unit(MODULE, s);
    refs(MODULE, s);
  };

  /** What a piece of code uses, and whether it loads or exports in ways we cannot follow. */
  function refs(owner, root) {
    walk(root, (n, parent, key, ancestors) => {
      if (isType(n)) return false;
      if (isRequire(n)) {
        const spec = str(n.arguments[0]);
        if (spec === null) opened('require(<expression>)');
        else if (isLocal(spec)) dep(owner, spec, parent?.type === 'MemberExpression' && key === 'object' ? keyName(parent.property, parent.computed) ?? '*' : '*');
        return false;
      }
      if (n.type === 'ImportExpression') { const spec = str(n.source); if (spec === null) opened('import(<expression>)'); else dep(owner, spec, '*'); }
      if (n.type === 'AssignmentExpression' && n.left.type === 'MemberExpression' && (isExports(n.left.object) || isModuleExports(n.left))) opened('export assigned inside other code');
      if (n.type === 'CallExpression' && n.arguments.some((a) => isExports(a) || (a.type === 'Identifier' && a.name === 'module'))) opened('exports passed to a function');
      if (n.type === 'MemberExpression' && (isExports(n.object) || n.object.type === 'ThisExpression')) {
        const name = keyName(n.property, n.computed);
        if (name !== null) unit(owner).deps.push(['member', file, name]);
      }
      if (isReference(n, parent, key, ancestors) && declared.has(n.name) && n.name !== owner) unit(owner).deps.push(['unit', file, n.name]);
      if (n.type === 'JSXIdentifier' && declared.has(n.name)) unit(owner).deps.push(['unit', file, n.name]);
    });
  }

  for (const s of program.body) if (!isType(s)) statement(s);
  return info;
}

/** A package's files and a lazy description of each. */
function graph(files, versions) {
  const paths = new Set(files.keys());
  const cache = new Map();
  const get = (file) => {
    if (!cache.has(file)) {
      const code = files.get(file);
      const program = code === undefined || code.length > 5 * 2 ** 20 ? null : parse(file, code);
      cache.set(file, program ? describe(file, program, paths, versions) : null);
    }
    return cache.get(file);
  };

  /** Export names a file offers, following `export *` and `module.exports = require()`. */
  const names = (file, seen = new Set()) => {
    const info = get(file);
    if (!info || seen.has(file)) return [];
    seen.add(file);
    return [...info.exports.keys(), ...info.stars.flatMap((s) => names(s, seen).filter((n) => n !== 'default' || info.forward === s))];
  };

  /** Every [file, unit] an export runs through, plus the reasons the walk is incomplete. */
  const closure = (start) => {
    const units = new Set(), open = new Set(), seen = new Set(), queue = [start];
    while (queue.length) {
      const [kind, file, name] = queue.pop();
      const id = `${kind}\0${file}\0${name}`;
      if (seen.has(id)) continue;
      seen.add(id);
      const info = get(file);
      if (!info) { open.add(`${file} does not parse`); units.add(`${file}#${MODULE}`); continue; }
      if (info.open) open.add(info.open);
      if (kind === 'file') {
        for (const u of info.units.keys()) queue.push(['unit', file, u]);
        for (const s of info.stars) queue.push(['file', s]);
      } else if (kind === 'export' || kind === 'member') {
        if (info.exports.has(name)) queue.push(['unit', file, info.exports.get(name)]);
        else if (kind === 'export') {
          const star = info.stars.find((s) => names(s).includes(name));
          queue.push(star ? ['export', star, name] : ['file', file]);
        }
      } else {
        units.add(`${file}#${name}`);
        // Module-level code runs before anything else in the file.
        if (name !== MODULE) queue.push(['unit', file, MODULE]);
        units.add(`${file}#${MODULE}`);
        for (const d of info.units.get(name)?.deps ?? []) queue.push(d);
      }
    }
    return { units, open };
  };
  /** Every [file, unit] that loading a file calls into, outside any function body it does not call at once. */
  const loadTime = (root) => {
    const units = new Set(), open = new Set(), seen = new Set(), queue = [root];
    while (queue.length) {
      const file = queue.pop();
      if (seen.has(file)) continue;
      seen.add(file);
      const info = get(file);
      if (!info) continue;
      walk(info.program, (n, parent, key, ancestors) => {
        if (isType(n)) return false;
        if (/Function(Declaration|Expression)$/.test(n.type) && !(parent?.type === 'CallExpression' && key === 'callee')) return false;
        if (n.type === 'MethodDefinition') return false;
        if (isRequire(n) || n.type === 'ImportDeclaration') {
          const spec = str(isRequire(n) ? n.arguments[0] : n.source);
          const t = spec !== null && isLocal(spec) ? resolveLocal(paths, file, spec) : null;
          if (t) queue.push(t);
          return false;
        }
        if (n.type !== 'CallExpression' && n.type !== 'NewExpression') return;
        for (const part of [n.callee, ...n.arguments]) {
          const base = memberBase(part);
          if (base.type === 'Identifier' && info.units.has(base.name)) {
            const c = closure(['unit', file, base.name]);
            for (const u of c.units) units.add(u);
            for (const o of c.open) open.add(o);
          }
        }
      });
    }
    return { units, open };
  };
  return { get, names, closure, loadTime, paths };
}

/** The files a specifier's subpath can load: every `exports` condition, `main`, `module`, `browser`. */
export function entries(pkg, files, subpath, mode) {
  const paths = new Set(files.keys());
  const found = new Set();
  const add = (p) => { const t = typeof p === 'string' && resolveLocal(paths, 'package.json', `./${posix.normalize(p)}`); if (t) found.add(t); return Boolean(t); };
  if (pkg.exports !== undefined && pkg.exports !== null) {
    const map = typeof pkg.exports === 'object' && Object.keys(pkg.exports).some((k) => k.startsWith('.')) ? pkg.exports : { '.': pkg.exports };
    const key = subpath ? `./${subpath}` : '.';
    let target = map[key], star = '';
    for (const [pattern, t] of target === undefined ? Object.entries(map) : []) {
      const [head, tail] = pattern.split('*');
      if (tail !== undefined && key.startsWith(head) && key.endsWith(tail)) { target = t; star = key.slice(head.length, key.length - tail.length); break; }
    }
    const pick = (t, conditions) => {
      if (typeof t === 'string') return t.replaceAll('*', star);
      if (Array.isArray(t)) return t.map((x) => pick(x, conditions)).find(Boolean);
      for (const [k, v] of Object.entries(t ?? {})) if (conditions.includes(k)) { const r = pick(v, conditions); if (r) return r; }
      return undefined;
    };
    for (const conditions of [['node', mode, 'default'], ['browser', 'module', mode, 'default']]) add(pick(target, conditions));
  } else if (subpath) add(subpath);
  else {
    add(pkg.main ?? 'index.js') || add('index.js');
    add(pkg.module);
    add(pkg.browser);
  }
  return [...found];
}

/**
 * @param old files of the vulnerable version (path -> text), `next` of the fixed one (may be null)
 * @param listed function names the advisory gives; when present they replace the version diff
 * @returns (subpath, mode) => { known, why, symbols: Set, exports: Set }
 */
export function compare(old, next, { versions = [], listed = [] } = {}) {
  const json = (files) => { try { return JSON.parse(files.get('package.json')); } catch { return {}; } };
  const pkg = json(old);
  const a = graph(old, versions), b = next && graph(next, versions);
  const changed = new Set(), changedFiles = [];
  let diffProblem = null;
  if (!listed.length) {
    if (!b) diffProblem = 'no fixed version to compare against';
    else {
      for (const file of new Set([...old.keys(), ...next.keys()])) {
        if (!RUNTIME.test(file) || old.get(file) === next.get(file)) continue;
        const x = old.has(file) ? a.get(file) : null, y = next.has(file) ? b.get(file) : null;
        if (old.has(file) && !x) { changed.add(`${file}#${MODULE}`); changedFiles.push(file); continue; }
        if (next.has(file) && !y) { diffProblem = `the fixed ${file} does not parse`; continue; }
        const before = changed.size;
        for (const name of new Set([...(x?.units.keys() ?? []), ...(y?.units.keys() ?? [])])) {
          const sigs = (i) => [...(i?.units.get(name)?.sigs ?? [])].sort().join('\n');
          if (sigs(x) !== sigs(y)) changed.add(`${file}#${name}`);
        }
        if (changed.size > before) changedFiles.push(file);
      }
      const deps = (p) => JSON.stringify(Object.entries(p.dependencies ?? {}).sort());
      if (deps(pkg) !== deps(json(next))) diffProblem = 'the fix also changes runtime dependencies';
      else if (!changed.size) diffProblem = 'the fixed version changes no JavaScript code';
    }
  }

  return (subpath, mode) => {
    const symbols = new Set(listed), exports = new Set(listed);
    const unsure = (why) => ({ known: false, why, symbols, exports, changedFiles });
    const roots = entries(pkg, old, subpath, mode);
    if (!roots.length) return unsure(diffProblem ?? 'no entry file found for this import');
    let why = diffProblem;
    const seeds = new Set(listed), found = new Set(), real = new Set(), reached = new Set();
    for (const root of roots) {
      const info = a.get(root);
      if (!info) { why ??= `${root} does not parse`; continue; }
      if (info.open) why ??= info.open;
      const names = a.names(root);
      if (!names.length) why ??= `no exports recognised in ${root}`;
      // A changed function that runs on load matters whatever the importer references.
      if (!listed.length) {
        const load = a.loadTime(root);
        for (const u of load.units) reached.add(u);
        for (const u of load.units) if (changed.has(u)) why ??= `changed code runs when the package is loaded (${u.replace('#', ': ')})`;
        for (const o of load.open) why ??= o;
      }
      for (const name of names) {
        exports.add(name);
        real.add(name);
        const c = a.closure(['export', root, name]);
        for (const o of c.open) why ??= o;
        for (const u of c.units) {
          reached.add(u);
          const [file, unit] = u.split('#');
          if (listed.length) {
            if (seeds.has(unit) || seeds.has(unit.replace('§', ''))) symbols.add(name), found.add(unit.replace('§', ''));
          } else if (changed.has(u)) {
            // Module-level code is not owned by any one export.
            if (unit === MODULE) why ??= `module-level code changed in ${file}`;
            else symbols.add(name);
          }
        }
      }
    }
    if (listed.length) {
      const missing = listed.filter((l) => !found.has(l) && !real.has(l));
      if (missing.length) why ??= `advisory function not found in the package: ${missing.join(', ')}`;
    }
    // Old code that changed, sits in a file we walk through, and that no walk reached: something calls it
    // in a way we do not see (a table filled at run time), so no export can be cleared.
    const walked = new Set([...reached].map((u) => u.split('#')[0]));
    for (const u of changed) {
      const [file, unit] = u.split('#');
      if (walked.has(file) && !reached.has(u) && a.get(file)?.units.has(unit)) why ??= `changed code that no export visibly reaches (${unit} in ${file})`;
    }
    if (!listed.length && !symbols.size && !subpath) why ??= 'the changed code could not be tied to any export';
    return why ? unsure(why) : { known: true, why: null, symbols, exports, changedFiles };
  };
}
