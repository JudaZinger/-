// Smoke test of the edited cloud bundle: auth, boot, rum, gzip, quote cache.
import zlib from 'node:zlib';
const rows = { users: null, rum: [] };
let yahooCalls = 0;
globalThis.fetch = async (url, opts = {}) => {
  const u = String(url); if (process.env.TRACE) console.log('FETCH', opts.method||'GET', u.slice(0,90));
  const json = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: { 'Content-Type': 'application/json' } });
  if (u.includes('/auth/v1/user')) return json({ id: 'u1', email: 'a@b.c' });
  if (u.includes('/rest/v1/sp_users?user_id=eq.u1&select=db,rev')) return json(rows.users ? [rows.users] : []);
  if (u.includes('/rest/v1/sp_users') && opts.method === 'POST') { rows.users = { db: JSON.parse(opts.body).db, rev: 1 }; return json([{ rev: 1 }]); }
  if (u.includes('/rest/v1/sp_users') && opts.method === 'PATCH') { const b = JSON.parse(opts.body); if (b.db) rows.users = { db: b.db, rev: b.rev }; return json([{ rev: b.rev }]); }
  if (u.includes('/rest/v1/sp_usage')) return json([]);
  if (u.includes('/rest/v1/sp_config') && opts.method === 'POST') { const b = JSON.parse(opts.body); rows.cfg = rows.cfg || {}; rows.cfg[b.key] = b.value; return new Response('', { status: 201 }); }
  if (u.includes('/rest/v1/sp_config')) { const k = decodeURIComponent((u.match(/key=eq\.([^&]+)/) || [])[1] || ''); return json(rows.cfg && rows.cfg[k] ? [{ value: rows.cfg[k] }] : []); }
  if (u.includes('/rest/v1/rpc/')) return json(1);
  if (u.includes('/rest/v1/sp_rum') && opts.method === 'POST') { rows.rum.unshift({ at: new Date().toISOString(), data: JSON.parse(opts.body).data }); return new Response('', { status: 201 }); }
  if (u.includes('/rest/v1/sp_rum')) return json(rows.rum);
  if (u.includes('finance/chart')) { yahooCalls++; const ts = [...Array(30).keys()].map(i => 1.7e9 + i * 86400); return json({ chart: { result: [{ meta: { regularMarketPrice: 100, currency: u.includes('ILS') ? 'ILS' : 'USD', chartPreviousClose: 99 }, timestamp: ts, indicators: { quote: [{ close: ts.map(() => 100), high: ts.map(() => 101), low: ts.map(() => 99), open: ts.map(() => 100), volume: ts.map(() => 1) }] } }] } }); }
  return json({}, 404);
};
let handler;
globalThis.Deno = { env: { toObject: () => ({ SUPABASE_URL: 'https://x.supabase.co', SUPABASE_SERVICE_ROLE_KEY: 'k', ALLOWED_ORIGINS: 'https://judazinger.github.io' }) }, serve: h => { handler = h; } };
await import('/tmp/sp.min.mjs?' + Date.now()).catch(async e => { throw e; });
const call = async (fn, args = [], gzip = false) => {
  const r = await handler(new Request('https://x/functions/v1/sp', { method: 'POST', headers: { authorization: 'Bearer tok', origin: 'https://judazinger.github.io', ...(gzip ? { 'accept-encoding': 'gzip, br' } : {}) }, body: JSON.stringify({ fn, args }) }));
  const buf = Buffer.from(await r.arrayBuffer());
  const enc = r.headers.get('content-encoding');
  return { enc, size: buf.length, j: JSON.parse((enc === 'gzip' ? zlib.gunzipSync(buf) : buf).toString()) };
};
const boot = await call('boot', ['live'], true);
console.log(JSON.stringify(boot.j).slice(0,300)); console.log('boot ok:', boot.j.ok, 'health:', !!boot.j.result?.health, 'state keys:', Object.keys(boot.j.result?.state || {}).length, 'enc:', boot.enc, boot.size);
const demo = await call('boot', ['demo']);
console.log('boot demo:', demo.j.ok, 'demo:', !!demo.j.result?.demo, 'enc:', demo.enc);
await call('rum', [{ v: '6.11.0', ttfb: 120, fcp: 800, lcp: 1500, cls: 0.02, rpc: [{ fn: 'boot', ms: 900 }] }]);
await call('rum', [{ v: '6.11.0', ttfb: 200, fcp: 1200, lcp: 2500, cls: 0, rpc: [{ fn: 'boot', ms: 1500 }] }]);
const sum = await call('rumSummary');
console.log('rum:', JSON.stringify(sum.j.result));
const q1 = await call('quotes', [['NVDA', 'AAPL']]); const before = yahooCalls;
const q2 = await call('quotes', [['NVDA', 'AAPL']]);
console.log('quotes ok:', q1.j.ok, Object.keys(q1.j.result.quotes), 'yahoo calls 1st/2nd:', before, yahooCalls - before);
const bad = await call('nope');
console.log('unknown fn:', bad.j.error?.code);
await call('putState', [{ portfolio: { currency: 'USD', cashBalance: 1, positions: [...Array(40).keys()].map(i => ({ ticker: 'T' + i, shares: 1, avgPrice: 10, currentPrice: 11, companyName: 'Company number ' + i })) } }]);
const big = await call('boot', ['live'], true);
console.log('gzip boot:', big.enc, big.size, 'bytes; positions', big.j.result.state.portfolio.positions.length, 'raw', JSON.stringify(big.j).length);
const imp = await call('importData', [{ state: { portfolio: { currency: 'USD', cashBalance: 5, positions: [{ ticker: 'NVDA', shares: 2, avgPrice: 1, currentPrice: 2 }] }, plan: { capital: 100 }, track: [{ t: 'NVDA' }], settings: { strategy: 'trend' } }, demo: { zero: { at: 'x' }, history: [] } }]);
const after = await call('boot', ['demo']);
console.log('import:', JSON.stringify(imp.j.result), 'plan:', !!after.j.result.state.plan, 'track:', (after.j.result.state.track || []).length, 'strategy:', after.j.result.state.settings.strategy, 'demo zero:', !!after.j.result.demo.zero, 'backup kept:', !!rows.users.db.backup);
