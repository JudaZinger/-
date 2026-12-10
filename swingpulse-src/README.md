# SwingPulse sources

- `app/SwingPulse.src.js`: the app (one ES module, React). Edit this.
- `gas/Code.gs`: the personal server (Google Apps Script), deployed as is.
- `cloud/sp.pretty.js`: the multi-user server (Supabase Edge Function `sp`); `cloud/sp.min.ts` is what gets deployed.
- `tools/build.mjs`: splits the app by screen, bundles React locally, minifies, builds the CSS ahead of time and writes `dist/` (copied to `../swingpulse/`).
- `test/`: `ui.mjs` (slow phone + slow 4G, local demo), `remote.mjs` (fake server: boot, optimistic trade, RUM), `cloud-smoke.mjs`, `gas-smoke.mjs`.
