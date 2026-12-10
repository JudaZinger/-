// Builds the app's CSS ahead of time (instead of the Tailwind Play CDN compiling it in the phone on every load).
// Tailwind v4, with the v3 defaults this app was designed with.
import fs from 'node:fs';
import path from 'node:path';
import { compile } from '/opt/npm-tools/node_modules/tailwindcss/dist/lib.mjs';

const TW = '/opt/npm-tools/node_modules/tailwindcss';
const files = process.argv.slice(2);
const input = `
@import "tailwindcss";
/* v3 sizes this app was designed with (v4 renamed the scales one step) */
@theme {
  --shadow-sm: 0 1px 2px 0 rgb(0 0 0 / 0.05);
  --radius-sm: 0.125rem;
  --blur-sm: 4px;
}
@utility shadow { box-shadow: 0 1px 3px 0 rgb(0 0 0 / 0.1), 0 1px 2px -1px rgb(0 0 0 / 0.1); }
@utility rounded { border-radius: 0.25rem; }
@utility blur { filter: blur(8px); }
@utility outline-none { outline: 2px solid transparent; outline-offset: 2px; }
@layer base {
  /* v3: borders default to gray-200, buttons keep the normal cursor, placeholders gray-400 */
  *, ::after, ::before, ::backdrop, ::file-selector-button { border-color: var(--color-gray-200, currentColor); }
  input::placeholder, textarea::placeholder { color: var(--color-gray-400); }
}
`;
const loadStylesheet = async (id, base) => {
  const file = id === 'tailwindcss' ? path.join(TW, 'index.css') : id.startsWith('tailwindcss/') ? path.join(TW, id.slice('tailwindcss/'.length)) : path.resolve(base, id);
  return { path: file, base: path.dirname(file), content: fs.readFileSync(file, 'utf8') };
};
const compiler = await compile(input, { base: TW, loadStylesheet });
// candidates: every token in the source that could be a class name (strings, template literals)
const cand = new Set();
for (const f of files) {
  const src = fs.readFileSync(f, 'utf8');
  for (const m of src.matchAll(/[^\s"'`]+/g)) {
    const t = m[0];
    if (t.length > 160) continue;
    cand.add(t);
    // the same token without code punctuation around it (commas, braces, template holes)
    for (const v of t.split(/\$\{|\}|[;{]/)) { const w = v.replace(/^[,(]+|[,;]+$/g, ''); if (w) { cand.add(w); cand.add(w.replace(/\)+$/, '')); } }
  }
}
const css = compiler.build([...cand]);
process.stdout.write(css);
console.error(`tailwind: ${cand.size} candidates → ${css.length} bytes`);
