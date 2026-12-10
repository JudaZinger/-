import fs from 'node:fs';
const src = fs.readFileSync('/home/claude/sp/gas/Code.gs', 'utf8');
let fetches = 0; const store = {};
const ts = [...Array(130).keys()].map(i => 1.7e9 + i * 86400);
const chart = { chart: { result: [{ meta: { regularMarketPrice: 100, currency: 'USD', chartPreviousClose: 99 }, timestamp: ts, indicators: { quote: [{ close: ts.map(() => 100), high: ts.map(() => 101), low: ts.map(() => 99), open: ts.map(() => 100), volume: ts.map(() => 1) }] } }] } };
const g = {
  UrlFetchApp: { fetchAll: reqs => reqs.map(() => { fetches++; return { getResponseCode: () => 200, getContentText: () => JSON.stringify(chart) }; }), fetch: () => ({ getResponseCode: () => 200, getContentText: () => '{}' }) },
  CacheService: { getScriptCache: () => ({ getAll: keys => Object.fromEntries(keys.filter(k => store[k]).map(k => [k, store[k]])), putAll: (o) => Object.assign(store, o), get: k => store[k] || null, put: (k, v) => { store[k] = v; } }) },
  console,
};
const fn = new Function(...Object.keys(g), src + '\nreturn { getQuotes_, rumStats };');
const api = fn(...Object.values(g));
const a = api.getQuotes_(['NVDA', 'AAPL']); const f1 = fetches;
const b = api.getQuotes_(['NVDA', 'AAPL', 'MSFT']);
console.log('quotes:', Object.keys(a.quotes), 'fetches first:', f1, 'second (only MSFT new):', fetches - f1, 'MSFT price', b.quotes.MSFT && b.quotes.MSFT.price);
console.log('rumStats:', JSON.stringify(api.rumStats([{ at: 'x', ttfb: 100, fcp: 900, lcp: 1500, cls: 0, rpc: 'boot:700 quotes:300' }, { at: 'y', ttfb: 200, fcp: 1100, lcp: '', cls: 0.1, rpc: 'boot:900' }])));
