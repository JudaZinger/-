// Splits the single app module into a main module and lazily loaded modules (code splitting by screen).
// Input: app/SwingPulse.src.js (ESM, React externals). Output: src/main.js + src/lazy-*.js.
import fs from 'node:fs';
import * as acorn from '/opt/npm-tools/node_modules/acorn/dist/acorn.mjs';
import * as walk from '/opt/npm-tools/node_modules/acorn-walk/dist/walk.mjs';

const SRC = '/home/claude/sp/app/SwingPulse.src.js';
const OUT = '/home/claude/sp/src';
const code = fs.readFileSync(SRC, 'utf8');
const ast = acorn.parse(code, { ecmaVersion: 'latest', sourceType: 'module' });

// screens that are not needed for the first paint
const GROUPS = {
  strategies: ['StrategiesTab'],
  settings: ['SettingsTab'],
  import: ['ImportModal'],
  stock: ['StockSheet'],
  login: ['LoginScreen'],
  alerts: ['AlertsTab'],
  table: ['TableTab'],
};

// top-level declarations: name -> { node, start, end, names }
const decls = [];
for (const n of ast.body) {
  if (n.type === 'FunctionDeclaration' || n.type === 'ClassDeclaration') decls.push({ node: n, names: [n.id.name] });
  else if (n.type === 'VariableDeclaration') decls.push({ node: n, names: n.declarations.flatMap(d => d.id.type === 'Identifier' ? [d.id.name] : []) });
  else decls.push({ node: n, names: [] });
}
const byName = new Map();
decls.forEach((d, i) => d.names.forEach(nm => byName.set(nm, i)));

// identifiers each declaration references (top-level ones only)
function refsOf(node) {
  const out = new Set();
  walk.full(node, x => { if (x.type === 'Identifier' && byName.has(x.name)) out.add(x.name); });
  return out;
}
const refs = decls.map(d => refsOf(d.node));
// names in the module's export list count as used by main (acorn-walk does not visit export specifiers)
decls.forEach((d, i) => { if (d.node.type === 'ExportNamedDeclaration' && !d.node.declaration) d.node.specifiers.forEach(sp => byName.has(sp.local.name) && refs[i].add(sp.local.name)); });
const users = new Map();               // name -> set of decl indexes that reference it
decls.forEach((d, i) => refs[i].forEach(nm => { if (!d.names.includes(nm)) { if (!users.has(nm)) users.set(nm, new Set()); users.get(nm).add(i); } }));

// grow each group: a declaration moves with the group when every user of it is in that group
const groupOf = new Map();             // decl index -> group
for (const [g, roots] of Object.entries(GROUPS)) for (const r of roots) groupOf.set(byName.get(r), g);
let changed = true;
while (changed) {
  changed = false;
  decls.forEach((d, i) => {
    if (groupOf.has(i) || !d.names.length || d.node.type === 'ExportNamedDeclaration') return;
    if (d.node.type !== 'FunctionDeclaration' && !(d.node.type === 'VariableDeclaration')) return;
    const us = new Set(); d.names.forEach(nm => (users.get(nm) || []).forEach(u => us.add(u)));
    if (!us.size) return;
    const gs = new Set([...us].map(u => groupOf.get(u)));
    if (gs.size === 1 && !gs.has(undefined)) { groupOf.set(i, [...gs][0]); changed = true; }
  });
}

// imports at the top of the original module (react, jsx runtime)
const importNodes = ast.body.filter(n => n.type === 'ImportDeclaration');
const exportNode = ast.body.find(n => n.type === 'ExportNamedDeclaration' && !n.declaration);
const importText = importNodes.map(n => code.slice(n.start, n.end)).join('\n');

// what each lazy group needs from main
const mainExports = new Set();
const groupFiles = {};
for (const g of Object.keys(GROUPS)) {
  const idx = decls.map((d, i) => i).filter(i => groupOf.get(i) === g);
  const need = new Set();
  idx.forEach(i => refs[i].forEach(nm => { const j = byName.get(nm); if (groupOf.get(j) !== g) { need.add(nm); } }));
  need.forEach(nm => { const j = byName.get(nm); if (groupOf.has(j)) throw new Error(`${g} needs ${nm} from group ${groupOf.get(j)}`); mainExports.add(nm); });
  const body = idx.map(i => code.slice(decls[i].node.start, decls[i].node.end)).join('\n');
  const names = GROUPS[g];
  groupFiles[g] = `${importText}\nimport { ${[...need].sort().join(', ')} } from "./main.js";\n${body}\nexport { ${names.join(', ')} };\n`;
}

// main: everything else, lazy wrappers for the moved screens, and the shared exports
let main = '';
let last = 0;
const moved = decls.map((d, i) => i).filter(i => groupOf.has(i)).map(i => decls[i].node).sort((a, b) => a.start - b.start);
for (const n of moved) { main += code.slice(last, n.start); last = n.end; }
main += code.slice(last);
const already = new Set((exportNode ? exportNode.specifiers : []).map(sp => sp.exported.name));
[...mainExports].forEach(nm => already.has(nm) && mainExports.delete(nm));
const lazyDefs = Object.entries(GROUPS).flatMap(([g, names]) => names.map(nm =>
  `var ${nm} = lazyScreen(() => import("./lazy-${g}.js"), "${nm}"${['ImportModal', 'StockSheet'].includes(nm) ? ', SHEET_FALLBACK' : ''});`)).join('\n');
main = main.replace(/\nexport \{/, `\n/* ---------- screens loaded on demand (code splitting) ---------- */\n${lazyDefs}\nexport {\n  ${[...mainExports].sort().join(',\n  ')},`);
fs.mkdirSync(OUT, { recursive: true });
fs.writeFileSync(`${OUT}/main.js`, main);
for (const [g, txt] of Object.entries(groupFiles)) fs.writeFileSync(`${OUT}/lazy-${g}.js`, txt);
const sizes = Object.fromEntries([['main', main.length], ...Object.entries(groupFiles).map(([g, t]) => [g, t.length])]);
console.log(JSON.stringify(sizes), 'exports from main:', mainExports.size);
