// Package names come from data files and the registry: check them before they become an address or a folder.
const name = (pkg) => {
  const parts = typeof pkg === 'string' && pkg.match(/^(?:(@[\w.~-]+)\/)?([\w.~-]+)$/);
  if (!parts || /^\.{1,2}$/.test(parts[2])) throw new Error(`not an npm package name: ${pkg}`);
  return parts;
};

export const registryUrl = (pkg, version) => {
  const [full] = name(pkg);
  // npm keeps the @ and escapes the slash
  const path = encodeURIComponent(full).replace(/^%40/, '@');
  return `https://registry.npmjs.org/${path}${version === undefined ? '' : `/${encodeURIComponent(version)}`}`;
};

export const folderName = (pkg) => {
  const [, scope, base] = name(pkg);
  return scope ? `${scope}__${base}` : base;
};

export const tarballUrl = (url) => {
  const u = new URL(url);
  if (u.protocol !== 'https:' || u.host !== 'registry.npmjs.org') throw new Error(`tarball is not on the npm registry: ${u.host}`);
  return u.href;
};

// Open the file and handle "missing", instead of checking first: it may change in between.
export const readIfExists = (read) => {
  try { return read(); } catch (e) { if (e.code === 'ENOENT') return undefined; throw e; }
};
