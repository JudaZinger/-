// UI test of the built site in local-demo (sandbox) mode, on a throttled "slow phone": 4x CPU slowdown + slow 4G.
// Usage: node test/ui.mjs [dir] [--fast]
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from '/opt/npm-tools/node_modules/playwright/index.mjs';

const DIR = process.argv[2] || '/home/claude/sp/dist';
const FAST = process.argv.includes('--fast');
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.webmanifest': 'application/manifest+json', '.json': 'application/json' };
const server = http.createServer((req, res) => {
  let p = decodeURIComponent(new URL(req.url, 'http://x').pathname).replace(/^\/swingpulse\/?/, '/');
  if (p === '/' || p === '') p = '/index.html';
  const f = path.join(DIR, p);
  if (!f.startsWith(DIR) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); return res.end('nf'); }
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream', 'Cache-Control': p.startsWith('/app/') ? 'max-age=31536000' : 'no-cache' });
  fs.createReadStream(f).pipe(res);
}).listen(0);
const port = server.address().port;
const base = `http://127.0.0.1:${port}/swingpulse/`;

const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale: 'he-IL' });
await ctx.route(/fonts\.(googleapis|gstatic)\.com|tradingview/, r => r.abort());
const page = await ctx.newPage();
const errors = [];
page.on('pageerror', e => errors.push('pageerror: ' + e.message));
page.on('console', m => { if (m.type() === 'error' && !/fonts|ERR_FAILED|tradingview|net::/.test(m.text())) errors.push('console: ' + m.text()); });
const cdp = await ctx.newCDPSession(page);
if (!FAST) {
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
  await cdp.send('Network.enable');
  // "slow 4G" style: 150ms RTT, 1.6 Mbps down, 750 Kbps up
  await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 150, downloadThroughput: 1.6e6 / 8, uploadThroughput: 750e3 / 8 });
}
await page.addInitScript(() => { try { localStorage.setItem('swingpulse.sandbox', '1'); localStorage.setItem('swingpulse.legal', JSON.stringify({ v: 1, at: new Date().toISOString() })); } catch (e) {} });
const t0 = Date.now();
await page.goto(base, { waitUntil: 'commit' });
await page.waitForSelector('.boot, nav button', { timeout: 20000 }).catch(() => {});
const skeletonAt = Date.now() - t0;
await page.waitForSelector('nav button', { timeout: 60000 });
const appAt = Date.now() - t0;
const perf = await page.evaluate(() => {
  const nav = performance.getEntriesByType('navigation')[0];
  const fcp = performance.getEntriesByName('first-contentful-paint')[0];
  const res = performance.getEntriesByType('resource');
  const t = res.map(r => r.name.split('/').pop().slice(0, 18) + '@' + Math.round(r.startTime) + '-' + Math.round(r.responseEnd)).join(' ');
  return { t, ttfb: Math.round(nav.responseStart), fcp: fcp && Math.round(fcp.startTime), dcl: Math.round(nav.domContentLoadedEventEnd), requests: res.length + 1,
    bytes: Math.round(res.reduce((s, r) => s + (r.transferSize || 0), 0) / 1024) };
});
console.log(`${FAST ? 'fast' : 'slow phone + slow 4G'}: skeleton ${skeletonAt}ms, app usable ${appAt}ms`, JSON.stringify(perf));
await page.screenshot({ path: '/tmp/ui-dash.png' });

// walk every tab (each loads its own code chunk) and open a stock sheet and the import sheet
const tabs = ['טבלת תיק', 'אסטרטגיות', 'הגדרות סוכנים', 'התראות', 'לוח בקרה'];
for (const t of tabs) {
  const s = Date.now();
  await page.locator('nav button', { hasText: t }).first().click();
  await page.waitForTimeout(300);
  await page.waitForFunction(() => !document.querySelector('[aria-label="טוען"][aria-busy="true"]'), null, { timeout: 20000 }).catch(() => errors.push('tab stuck loading: ' + t));
  console.log(`tab ${t}: ${Date.now() - s}ms`, (await page.locator('main, #root').first().innerText()).replace(/\s+/g, ' ').slice(0, 90));
  await page.screenshot({ path: `/tmp/ui-tab-${tabs.indexOf(t)}.png` });
}
// table search
await page.locator('nav button', { hasText: 'טבלת תיק' }).first().click();
await page.waitForTimeout(400);
const search = page.locator('input[type=search]');
if (await search.count()) {
  await search.fill('NV');
  await page.waitForTimeout(500);
  console.log('table search NV → rows:', await page.locator('tbody tr').count());
  await search.fill('');
}
await page.locator('nav button', { hasText: 'לוח בקרה' }).first().click();
await page.waitForTimeout(500);
await page.locator('article[role=button]').first().click().catch(e => errors.push('open card: ' + e.message));
await page.waitForTimeout(2500);
console.log('stock sheet open:', await page.locator('[role=dialog]').count());
await page.screenshot({ path: '/tmp/ui-stock.png' });
await page.keyboard.press('Escape'); await page.waitForTimeout(600);
const fab = page.locator('button[aria-label*="פעולה"], button[aria-label*="הוספה"], button[aria-label="+"]').first();
if (await fab.count()) {
  await fab.click(); await page.waitForTimeout(600);
  const imp = page.locator('button', { hasText: 'ייבוא' }).first();
  if (await imp.count()) { await imp.click(); await page.waitForTimeout(2500); console.log('import sheet:', await page.locator('text=צילומי').count() > 0 ? 'open' : 'missing'); await page.screenshot({ path: '/tmp/ui-import.png' }); }
  else console.log('no import option', (await page.locator('[role=dialog]').innerText().catch(() => '')).slice(0, 120));
} else console.log('no fab', await page.locator('button[aria-label]').evaluateAll(a => a.map(b => b.getAttribute('aria-label')).slice(0, 20)));
console.log('errors:', errors.length ? errors : 'none');
await browser.close(); server.close();
