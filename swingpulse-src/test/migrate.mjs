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


// ---- migration: personal server (fake GAS) → Google-account server (fake cloud) ----
let cloud = { state: { portfolio: null, portfolioIL: null, digest: null, settings: {}, alerts: [], meta: {}, orders: [], updatedAt: now() }, demo: {} };
let paused = false, imported = null;
const cloudApi = (fn, args) => {
  switch (fn) {
    case 'boot': return { health: { ...health, platform: 'cloud' }, state: cloud.state, demo: null };
    case 'health': return { ...health, platform: 'cloud' };
    case 'getState': return cloud.state;
    case 'putState': cloud.state = { ...cloud.state, ...args[0], updatedAt: now() }; return cloud.state;
    case 'importData': imported = args[0]; cloud.state = { ...cloud.state, ...args[0].state, updatedAt: now() }; return { state: Object.keys(args[0].state), demo: Object.keys(args[0].demo || {}), positions: args[0].state.portfolio.positions.length };
    case 'quotes': return { quotes: {}, failed: [], fx: { rate: 3.3, live: true }, at: now() };
    default: return {};
  }
};
const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, locale: 'he-IL' });
await ctx.route(/fonts\.(googleapis|gstatic)\.com|tradingview/, r => r.abort());
await ctx.route(/supabase\.co\/functions/, async r => {
  if (r.request().method() === 'OPTIONS') return r.fulfill({ status: 204, headers: { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': 'POST' } });
  const body = JSON.parse(r.request().postData() || '{}');
  await r.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify({ ok: true, result: cloudApi(body.fn, body.args || []) }) });
});
await ctx.route(/supabase\.co\/auth/, r => r.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: '{}' }));
await ctx.route(/script\.google(usercontent)?\.com/, async r => {
  const body = JSON.parse(r.request().postData() || '{}');
  let result = {};
  if (body.fn === 'exportData') result = { exportedAt: now(), state, demo: { zero: { at: now() }, history: [{ at: now(), action: 'x' }] } };
  if (body.fn === 'pauseAgent') { paused = true; result = { agent: false }; }
  await r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: body.t === 'test-token', result }) });
});
const page = await ctx.newPage();
const errors = [];
page.on('pageerror', e => errors.push('pageerror: ' + e.message));
await page.addInitScript(() => { try {
  localStorage.setItem('swingpulse.token', 'test-token');
  localStorage.setItem('swingpulse.cloud', JSON.stringify({ access_token: 'a', refresh_token: 'r', expires_at: Date.now() + 36e5, user: { email: 'me@x.com' } }));
  localStorage.setItem('swingpulse.legal', JSON.stringify({ v: 1, at: new Date().toISOString() }));
} catch (e) {} });
await page.goto(base);
await page.waitForSelector('nav button', { timeout: 30000 });
await page.locator('nav button', { hasText: 'הגדרות' }).first().click();
await page.waitForSelector('text=העברת הנתונים מהשרת האישי', { timeout: 15000 });
await page.locator('button', { hasText: 'להעביר עכשיו' }).click();
await page.waitForSelector('text=הועבר:', { timeout: 15000 });
console.log('migration UI:', (await page.locator('section', { hasText: 'העברת הנתונים' }).innerText()).replace(/\s+/g, ' '));
console.log('cloud got portfolio:', imported && imported.state.portfolio.positions.length, 'demo keys:', Object.keys(imported.demo || {}), 'personal agent paused:', paused);
await page.locator('button', { hasText: 'לסיים' }).click();
await page.waitForTimeout(2500);
console.log('token removed:', await page.evaluate(() => !localStorage.getItem('swingpulse.token')), 'dashboard cards:', await page.locator('article[role=button]').count());
console.log('errors:', errors.length ? errors : 'none');
await browser.close(); server.close();
