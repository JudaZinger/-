// UI test against a fake personal server (Apps Script API shape): boot call, optimistic trade, lazy import sheet, RUM, speed panel.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from '/opt/npm-tools/node_modules/playwright/index.mjs';

const DIR = process.argv[2] || '/home/claude/sp/dist';
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };
const server = http.createServer((req, res) => {
  let p = decodeURIComponent(new URL(req.url, 'http://x').pathname).replace(/^\/swingpulse\/?/, '/');
  if (p === '/' || p === '') p = '/index.html';
  const f = path.join(DIR, p);
  if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' });
  fs.createReadStream(f).pipe(res);
}).listen(0);
const base = `http://127.0.0.1:${server.address().port}/swingpulse/`;

const now = () => new Date().toISOString();
const pos = (ticker, shares, avg, px) => ({ ticker, companyName: ticker, shares, avgPrice: avg, currentPrice: px, marketValue: shares * px });
let state = { portfolio: { currency: 'USD', cashBalance: 1000, totalPortfolioValue: 0, positions: Array.from({ length: 12 }, (_, i) => pos(['NVDA', 'AAPL', 'AMD', 'GOOG', 'MSFT', 'META', 'TSLA', 'AMZN', 'INTC', 'ORCL', 'PLTR', 'SPY'][i], 3 + i, 100, 110 + i)) },
  portfolioIL: null, digest: null, settings: {}, alerts: [], meta: {}, orders: [], updatedAt: now() };
const calls = [];
let rum = null;
const health = { ok: true, auth: true, authed: true, storage: true, keySet: true, platform: 'gas', version: '6.11.0', model: 'gemini-flash-latest', maxFiles: 20 };
function api(fn, args) {
  calls.push(fn);
  switch (fn) {
    case 'boot': return { health, state, demo: null };
    case 'health': return health;
    case 'getState': return state;
    case 'putState': state = { ...state, ...args[0], updatedAt: now() }; return state;
    case 'quotes': return { quotes: {}, failed: [], fx: { rate: 3.3, live: true }, at: now() };
    case 'rum': rum = args[0]; return true;
    case 'rumSummary': return { n: 1, ttfb: { p50: 120, p75: 150 }, fcp: { p50: 900, p75: 1200 }, lcp: { p50: 1500, p75: 1800 }, firstData: { p50: 1700, p75: 2100 }, inp: { p50: 80, p75: 120 }, rpc: [{ fn: 'boot', n: 1, p50: 700, p75: 700 }] };
    case 'parseTrade': return { mode: 'live', trades: [{ type: 'BUY', ticker: 'NVDA', shares: 2, price: 120 }], previews: [{ ok: true, trade: { type: 'BUY', ticker: 'NVDA', shares: 2, price: 120 }, before: { shares: 3, avgPrice: 100 }, after: { shares: 5, avgPrice: 108 }, amount: 240, cashBefore: 1000, cashAfter: 760, realized: 0, isNew: false, closes: false }], reply: 'קנייה של 2 NVDA', model: 'local' };
    case 'applyTrades': {
      // slow on purpose: the screen should change before this answers
      const p = state.portfolio.positions.find(x => x.ticker === 'NVDA'); p.shares += 2;
      state = { ...state, portfolio: { ...state.portfolio, cashBalance: state.portfolio.cashBalance - 240 }, updatedAt: now() };
      return { mode: 'live', results: [], log: [], portfolio: state.portfolio, updatedAt: state.updatedAt };
    }
    default: return {};
  }
}

const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale: 'he-IL' });
await ctx.route(/fonts\.(googleapis|gstatic)\.com|tradingview|supabase\.co/, r => r.abort());
await ctx.route(/script\.google(usercontent)?\.com/, async r => {
  const body = JSON.parse(r.request().postData() || '{}');
  const delay = body.fn === 'applyTrades' ? 2500 : 250;
  await new Promise(res => setTimeout(res, delay));
  let out;
  try { out = { ok: true, result: api(body.fn, body.args || []) }; } catch (e) { out = { ok: false, error: { code: 'server_error', message: e.message } }; }
  await r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(out) });
});
const page = await ctx.newPage();
const errors = [];
page.on('pageerror', e => errors.push('pageerror: ' + e.message));
page.on('console', m => { if (m.type() === 'error' && !/fonts|ERR_FAILED|tradingview|net::|supabase/.test(m.text())) errors.push('console: ' + m.text()); });
await page.addInitScript(() => { try { localStorage.setItem('swingpulse.token', 'test-token'); localStorage.setItem('swingpulse.legal', JSON.stringify({ v: 1, at: new Date().toISOString() })); } catch (e) {} });
const t0 = Date.now();
await page.goto(base);
await page.waitForSelector('article[role=button]', { timeout: 30000 });
console.log('portfolio on screen after', Date.now() - t0, 'ms; first calls:', calls.slice(0, 4).join(', '));
// open the import sheet from "+" (its code loads now)
const fab = page.locator('button[aria-label="פעולות"], button[aria-label*="פעולה חדשה"], button[aria-label*="הוספה"]').first();
const labels = await page.locator('button[aria-label]').evaluateAll(a => a.map(b => b.getAttribute('aria-label')));
const plus = labels.find(l => /פעול|הוספ|\+|חדש/.test(l));
if (plus) {
  await page.locator(`button[aria-label="${plus}"]`).first().click(); await page.waitForTimeout(500);
  await page.screenshot({ path: '/tmp/remote-sheet.png' });
  const imp = page.locator('button:visible', { hasText: 'ייבוא מצילום' }).first();
  if (await imp.count()) { await imp.click(); await page.waitForTimeout(1500); console.log('import sheet open:', await page.locator('[role=dialog]').count(), (await page.locator('[role=dialog]').last().innerText()).replace(/\s+/g, ' ').slice(0, 80)); await page.screenshot({ path: '/tmp/remote-import.png' }); await page.keyboard.press('Escape'); await page.waitForTimeout(600); }
  else console.log('no import in sheet');
} else console.log('labels:', labels);
// command bar: optimistic update
await page.locator(`button[aria-label="${plus}"]`).first().click().catch(() => {}); await page.waitForTimeout(400);
const cmd = page.locator('button:visible', { hasText: 'רישום עסקה' }).first();
if (await cmd.count()) { await cmd.click(); await page.waitForTimeout(400); }
const ta = page.locator('textarea').first();
if (await ta.count()) {
  const before = await page.locator('article', { hasText: 'NVDA' }).first().textContent();
  await ta.fill('קניתי 2 NVDA ב-120'); await ta.press('Enter');
  await page.waitForTimeout(1200);
  await page.screenshot({ path: '/tmp/remote-review.png' }); console.log('errs-now:', JSON.stringify(errors).slice(0, 900)); console.log('review buttons:', await page.locator('button:visible').evaluateAll(a => a.map(b => b.innerText.trim()).filter(Boolean).slice(-8)));
  const ok = page.locator('button:visible', { hasText: /אישור|לאשר|לעדכן|לבצע/ }).last();
  await ok.click(); const tc = Date.now();
  await page.waitForTimeout(400);
  const mid = await page.locator('article', { hasText: 'NVDA' }).first().textContent();
  console.log('before:', before.replace(/\s+/g,' ').slice(0,120)); console.log('mid:', mid.replace(/\s+/g,' ').slice(0,120));
  await page.waitForTimeout(2600); console.log('after:', (await page.locator('article', { hasText: 'NVDA' }).first().textContent()).replace(/\s+/g,' ').slice(0,120));
  console.log('optimistic: changed before server answered:', mid !== before, `(${Date.now() - tc}ms after confirm, server takes 2500ms)`);
  await page.waitForTimeout(3000);
} else console.log('no command bar textarea');
// speed panel + RUM
await page.locator('nav button', { hasText: 'הגדרות' }).first().click(); await page.waitForTimeout(800);
await page.locator('button', { hasText: 'להציג' }).first().click().catch(() => errors.push('no speed panel')); await page.waitForTimeout(800);
console.log('move card:', await page.locator('text=מעבר לשרת המהיר').count()); console.log('speed panel:', (await page.locator('section', { hasText: 'מהירות האפליקציה' }).innerText().catch(() => '')).replace(/\s+/g, ' ').slice(0, 160));
await page.evaluate(() => { Object.defineProperty(document, 'visibilityState', { value: 'hidden', configurable: true }); document.dispatchEvent(new Event('visibilitychange')); });
await page.waitForTimeout(800);
console.log('rum sample sent:', JSON.stringify(rum).slice(0, 260));
console.log('calls:', calls.join(','));
console.log('errors:', errors.length ? errors : 'none');
await browser.close(); server.close();
