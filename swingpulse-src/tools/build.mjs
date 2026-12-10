// Full site build: split → bundle (local React, minified, code-split) → CSS ahead of time → index.html.
// Output: /home/claude/sp/dist (copied into the Pages repo by the deploy step).
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { execFileSync } from 'node:child_process';

const ROOT = '/home/claude/sp', DIST = `${ROOT}/dist`, ESB = '/opt/npm-tools/node_modules/.bin/esbuild';
const SITE = '/home/claude/-/swingpulse';
const ver = (fs.readFileSync(`${ROOT}/app/SwingPulse.src.js`, 'utf8').match(/APP_VERSION = "([^"]+)"/) || [])[1];
const run = (cmd, args, opts = {}) => execFileSync(cmd, args, { stdio: ['ignore', 'pipe', 'inherit'], ...opts });

execFileSync('node', [`${ROOT}/tools/split.mjs`], { stdio: 'inherit' });
fs.rmSync(DIST, { recursive: true, force: true });
fs.mkdirSync(`${DIST}/app`, { recursive: true });
run(ESB, [`${ROOT}/src/entry.js`, '--bundle', '--splitting', '--format=esm', '--minify', '--target=es2020', '--legal-comments=none',
  '--define:process.env.NODE_ENV="production"', '--entry-names=[name]-[hash]', '--chunk-names=c-[hash]', `--outdir=${DIST}/app`,
  `--metafile=${ROOT}/build/meta.json`, '--charset=utf8', '--log-level=warning'], { env: { ...process.env, NODE_PATH: '/opt/npm-tools/node_modules' } });

const raw = run('node', [`${ROOT}/tools/css.mjs`, ...fs.readdirSync(`${ROOT}/src`).map(f => `${ROOT}/src/${f}`)]);
fs.writeFileSync(`${ROOT}/build/app.raw.css`, raw);
const css = run(ESB, [`${ROOT}/build/app.raw.css`, '--minify', '--loader:.css=css', '--log-level=warning']);
const cssName = `app-${crypto.createHash('sha256').update(css).digest('hex').slice(0, 8)}.css`;
fs.writeFileSync(`${DIST}/app/${cssName}`, css);

// entry and the chunk it imports statically go in <link rel=modulepreload> so they download in parallel
const meta = JSON.parse(fs.readFileSync(`${ROOT}/build/meta.json`, 'utf8'));
const outs = Object.entries(meta.outputs).filter(([k]) => k.endsWith('.js'));
const [entryPath, entryInfo] = outs.find(([, v]) => v.entryPoint);
const rel = p => `app/${path.basename(p)}`;
const preload = [entryPath, ...entryInfo.imports.filter(i => i.kind === 'import-statement').map(i => i.path)].map(rel);

const tpl = fs.readFileSync(`${ROOT}/site/index.template.html`, 'utf8');
const html = tpl
  .replaceAll('{{VERSION}}', ver)
  .replace('{{CSS}}', `app/${cssName}`)
  .replace('{{PRELOAD}}', preload.map(p => `<link rel="modulepreload" href="${p}">`).join('\n'))
  .replace('{{ENTRY}}', rel(entryPath));
fs.writeFileSync(`${DIST}/index.html`, html);
fs.copyFileSync(`${ROOT}/site-sw.js`, `${DIST}/sw.js`);

const gz = f => require_gzip(fs.readFileSync(f));
function require_gzip(buf) { return execFileSync('gzip', ['-9c'], { input: buf }).length; }
let first = 0, firstGz = 0;
for (const p of [...preload, `app/${cssName}`]) { const f = `${DIST}/${p}`; first += fs.statSync(f).size; firstGz += gz(f); }
console.log(`v${ver}: first load ${Math.round(first / 1024)} KB (${Math.round(firstGz / 1024)} KB gzip), lazy chunks:`,
  outs.filter(([k]) => !preload.includes(rel(k))).map(([k, v]) => `${path.basename(k)} ${Math.round(v.bytes / 1024)}KB`).join(', '));
