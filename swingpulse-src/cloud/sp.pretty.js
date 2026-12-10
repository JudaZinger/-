import * as uo from "node:crypto";
var M = (e) => {
  if (e == null || e === "") return null;
  if (typeof e == "number") return Number.isFinite(e) ? e : null;
  let t = String(e).replace(/[^\d.\-]/g, ""), r = parseFloat(t);
  return Number.isFinite(r) ? r : null;
}, ee = (e, t = 4) => e == null ? null : Math.round(e * 10 ** t) / 10 ** t, yr = (e) => String(e || "").toUpperCase().trim().replace(/^\$/, "").replace(/[\s\-\/]+/g, ".").replace(/\.+$/, "");
function Sr(e) {
  let t = yr(e.ticker), r = M(e.shares), i = M(e.avgPrice), s = M(e.currentPrice), l = M(e.marketValue), u = M(e.unrealizedPnl), a = M(e.unrealizedPnlPct), c = [];
  return l == null && r && s != null && (l = r * s, c.push("marketValue")), s == null && l != null && r && (s = l / r, c.push("currentPrice")), i == null && l != null && u != null && r && (i = (l - u) / r, c.push("avgPrice")), i == null && s != null && a != null && a > -100 && (i = s / (1 + a / 100), c.push("avgPrice")), a == null && i && s != null && (a = (s / i - 1) * 100, c.push("unrealizedPnlPct")), { ticker: t, companyName: String(e.companyName || e.name || t), shares: r, avgPrice: ee(i), currentPrice: ee(s), marketValue: ee(l, 2), unrealizedPnlPct: ee(a, 2), allocationPct: null, _derived: c };
}
var Ar = /[\u0590-\u05FF]/, wr = [/not (explicitly )?(displayed|shown|stated|visible|provided|available)/i, /(is|are) (missing|absent|not present)/i, /(company names?|current (share )?price|cash balance|total (portfolio )?value).{0,40}(not|n't)/i, /(לא|אינו|אינם|אינה)\s+(מוצג|מופיע|נראה|מצוין|זמין)\S*.{0,30}(מחיר נוכחי|שער נוכחי|יתרה|מזומן|שם החברה|שמות החברות|שווי כולל)/, /(מחיר נוכחי|שער נוכחי|יתרה|מזומן|שם החברה|שמות החברות|שווי כולל).{0,40}(לא|אינו|אינם|אינה)\s+(מוצג|מופיע|נראה|מצוין|זמין)/], br = "Gemini \u05D3\u05D9\u05D5\u05D5\u05D7 \u05E2\u05DC \u05E4\u05E8\u05D8 \u05DC\u05D0 \u05D1\u05E8\u05D5\u05E8 \u05D1\u05D0\u05D7\u05D3 \u05D4\u05E6\u05D9\u05DC\u05D5\u05DE\u05D9\u05DD. \u05DB\u05D3\u05D0\u05D9 \u05DC\u05D4\u05E9\u05D5\u05D5\u05EA \u05D0\u05EA \u05D4\u05DE\u05E1\u05E4\u05E8\u05D9\u05DD \u05DC\u05D1\u05DC\u05D9\u05E0\u05E7.";
function kr(e) {
  let t = [], r = /* @__PURE__ */ new Set();
  for (let i of Array.isArray(e) ? e : []) {
    let s = String(i || "").replace(/\s+/g, " ").trim();
    if (!s || wr.some((u) => u.test(s))) continue;
    Ar.test(s) || (s = br), /[.!?:)]$/.test(s) || (s += ".");
    let l = s.replace(/[.!\s]+$/, "").toLowerCase();
    r.has(l) || (r.add(l), t.push(s));
  }
  return t;
}
function Nt(e) {
  let t = /* @__PURE__ */ new Map(), r = [], i = [], s = null, l = null, u = null;
  for (let w of e) if (!(!w || typeof w != "object")) {
    s == null && M(w.totalPortfolioValue) != null && (s = M(w.totalPortfolioValue)), l == null && M(w.cashBalance) != null && (l = M(w.cashBalance)), !u && (w.currency === "USD" || w.currency === "ILS") && (u = w.currency);
    for (let k of Array.isArray(w.warnings) ? w.warnings : []) k && !r.includes(String(k)) && r.push(String(k));
    for (let k of Array.isArray(w.positions) ? w.positions : []) {
      let L = Sr(k);
      if (!L.ticker || L.shares === 0) continue;
      let P = t.get(L.ticker);
      if (!P) {
        t.set(L.ticker, L);
        continue;
      }
      for (let _ of ["shares", "avgPrice"]) {
        let N = P[_], O = L[_];
        if (N != null && O != null && Math.abs(N - O) > Math.max(1e-6, Math.abs(N) * 1e-3)) {
          let R = `${L.ticker}: ${_ === "shares" ? "\u05D4\u05DB\u05DE\u05D5\u05EA" : "\u05E9\u05E2\u05E8 \u05D4\u05E7\u05E0\u05D9\u05D9\u05D4"} \u05E9\u05D5\u05E0\u05D4 \u05D1\u05D9\u05DF \u05D4\u05E6\u05D9\u05DC\u05D5\u05DE\u05D9\u05DD (${N} \u05DE\u05D5\u05DC ${O}). \u05E0\u05E9\u05DE\u05E8 \u05D4\u05E2\u05E8\u05DA \u05D4\u05E8\u05D0\u05E9\u05D5\u05DF.`;
          i.includes(R) || i.push(R);
        }
      }
      for (let _ of Object.keys(L)) (P[_] == null || P[_] === "") && L[_] != null && L[_] !== "" && (P[_] = L[_]);
      P._derived = [.../* @__PURE__ */ new Set([...P._derived || [], ...L._derived || []])];
    }
  }
  let a = [...t.values()], c = a.reduce((w, k) => w + (k.marketValue || 0), 0), d = c + (l || 0), h = s || d || 0;
  for (let w of a) w.allocationPct = h && w.marketValue != null ? ee(w.marketValue / h * 100, 2) : null;
  a.sort((w, k) => (k.marketValue || 0) - (w.marketValue || 0));
  let m = a.filter((w) => w._derived?.length).map((w) => `${w.ticker}: computed ${w._derived.join(", ")}`);
  a.forEach((w) => delete w._derived);
  let b = null;
  return s != null && l != null && (b = ee(s - d, 2), Math.abs(b) > Math.max(1, s * 0.01) && r.push(`\u05E1\u05DA \u05D4\u05EA\u05D9\u05E7 \u05D1\u05D1\u05DC\u05D9\u05E0\u05E7 (${s}) \u05E9\u05D5\u05E0\u05D4 \u05DE\u05E1\u05DB\u05D5\u05DD \u05D4\u05E4\u05D5\u05D6\u05D9\u05E6\u05D9\u05D5\u05EA \u05D5\u05D4\u05DE\u05D6\u05D5\u05DE\u05DF (${ee(d, 2)}), \u05E4\u05E2\u05E8 \u05E9\u05DC ${b}. \u05D9\u05D9\u05EA\u05DB\u05DF \u05E9\u05E4\u05D5\u05D6\u05D9\u05E6\u05D9\u05D4 \u05D7\u05E1\u05E8\u05D4 \u05D0\u05D5 \u05E0\u05E7\u05E8\u05D0\u05D4 \u05DC\u05D0 \u05E0\u05DB\u05D5\u05DF.`)), { totalPortfolioValue: s, cashBalance: l, currency: u || "USD", positions: a, meta: { equity: ee(c, 2), computedTotal: ee(d, 2), gap: b, warnings: kr(r), conflicts: i, derived: m } };
}
var Mt = { type: "object", properties: { totalPortfolioValue: { type: ["number", "null"], description: "Total portfolio value if shown (\u05E1\u05DA \u05E9\u05D5\u05D5\u05D9 \u05D4\u05EA\u05D9\u05E7 / \u05E9\u05D5\u05D5\u05D9 \u05DB\u05D5\u05DC\u05DC), else null" }, cashBalance: { type: ["number", "null"], description: "Available cash (\u05D9\u05EA\u05E8\u05D4 \u05DB\u05E1\u05E4\u05D9\u05EA / \u05D9\u05EA\u05E8\u05D4 \u05DC\u05DE\u05E1\u05D7\u05E8 / \u05DE\u05D6\u05D5\u05DE\u05DF) if shown, else null" }, currency: { type: "string", enum: ["USD", "ILS"] }, positions: { type: "array", items: { type: "object", properties: { ticker: { type: "string", description: "Symbol in uppercase as shown" }, companyName: { type: "string" }, shares: { type: ["number", "null"], description: "Quantity / \u05DB\u05DE\u05D5\u05EA" }, avgPrice: { type: ["number", "null"], description: "Average buy price / \u05E9\u05E2\u05E8 \u05DE\u05DE\u05D5\u05E6\u05E2" }, currentPrice: { type: ["number", "null"], description: "Current price / \u05E9\u05E2\u05E8 \u05E0\u05D5\u05DB\u05D7\u05D9" }, marketValue: { type: ["number", "null"], description: "Current market value / \u05E9\u05D5\u05D5\u05D9 \u05E0\u05D5\u05DB\u05D7\u05D9" }, unrealizedPnl: { type: ["number", "null"], description: "Unrealized P&L amount, negative for a loss" }, unrealizedPnlPct: { type: ["number", "null"], description: "Unrealized P&L in percent, 8.5 means 8.5%" } }, required: ["ticker", "companyName", "shares", "avgPrice", "currentPrice", "marketValue", "unrealizedPnl", "unrealizedPnlPct"] } }, warnings: { type: "array", items: { type: "string" }, description: "Real problems only, each once, written in natural Hebrew" } }, required: ["totalPortfolioValue", "cashBalance", "currency", "positions", "warnings"] }, $t = `You are reading screenshots from the Israeli trading app Blink (\u05D1\u05DC\u05D9\u05E0\u05E7). They show one person's investment portfolio, split across several screens, mostly in Hebrew.
Extract every OPEN position, the cash balance and the total portfolio value. Report each position once even if it appears on more than one of these screenshots (adjacent screenshots overlap). Ignore watchlists, orders, news and ads.
Rules:
- Plain numbers only: no currency signs, no thousands separators. A loss is negative. Percentages as percent numbers.
- Use null for anything not visible. Never guess a number. Do not compute values yourself; the server computes missing ones.
- "ticker": the symbol in uppercase exactly as shown (US or TASE). If only a company name is visible, give the well-known symbol and add a warning.
- "currency": USD if values are shown with $, ILS if with \u20AA.
- "warnings": real problems only (a row cut off, a number you could not read, two screenshots that disagree). Write every warning in natural, short Hebrew, never in English. Report each problem once for all screenshots together. Do NOT warn that a current price, cash balance, total value or company name is not shown: that is normal on Blink's screens and the server fills it in. If there is nothing wrong, return an empty list.`;
var Ct = ["ADD", "HOLD", "TRIM", "TAKE_PROFIT", "CUT_LOSS"], Rt = { type: "object", properties: { marketSummary: { type: "object", properties: { tone: { type: "string", enum: ["green", "yellow", "red"] }, title: { type: "string", description: 'Short Hebrew label, e.g. "\u05E9\u05D5\u05D5\u05E8\u05D9 \u05DE\u05EA\u05D5\u05DF"' }, text: { type: "string", description: "One Hebrew sentence: what it means for open swing positions" } }, required: ["tone", "title", "text"] }, positions: { type: "array", items: { type: "object", properties: { ticker: { type: "string" }, action: { type: "string", enum: Ct }, verdict: { type: "string", description: "One Hebrew line: what to do and why" }, bullets: { type: "array", items: { type: "string" }, description: "1-3 short Hebrew risk/reward points" }, trailingStop: { type: ["number", "null"], description: "Suggested trailing stop price, below current price for a long position" }, target: { type: ["number", "null"], description: "Swing target price for the next 2-4 weeks" }, confidence: { type: "string", enum: ["low", "medium", "high"] }, dataNote: { type: "string", description: "Hebrew: what live data this verdict is based on, or that it is based only on the portfolio numbers" } }, required: ["ticker", "action", "verdict", "bullets", "trailingStop", "target", "confidence", "dataNote"] } }, portfolioNotes: { type: "array", items: { type: "string" }, description: "Up to 4 Hebrew notes: concentration, cash, total risk to stops" } }, required: ["marketSummary", "positions", "portfolioNotes"] }, Xe = { swing: { name: "\u05E1\u05D5\u05D5\u05D9\u05E0\u05D2 \u05DE\u05D0\u05D5\u05D6\u05DF", style: "" }, grok: { name: "\u05D1\u05E1\u05D2\u05E0\u05D5\u05DF Grok: \u05DE\u05D5\u05DE\u05E0\u05D8\u05D5\u05DD \u05D0\u05D2\u05E8\u05E1\u05D9\u05D1\u05D9", style: "STYLE: aggressive momentum, the way Grok 4.20 traded when it won Alpha Arena 1.5. Favor the strongest trends (price above rising 20/50-day averages, near 20-day highs), ADD to leaders on strength, CUT_LOSS quickly on laggards below the 50-day average. Tight trailing stops (about 6-8% below price). Concentration in the strongest themes is acceptable, but never suggest leverage or margin." }, claude: { name: "\u05D1\u05E1\u05D2\u05E0\u05D5\u05DF Claude: \u05EA\u05E8\u05D7\u05D9\u05E9\u05D9\u05DD \u05D5\u05D9\u05E6\u05D9\u05D0\u05D4 \u05DE\u05D5\u05D2\u05D3\u05E8\u05EA", style: "STYLE: scenario-based and defensive, the way Claude traded in public AI trading arenas. For each position think of a bull and a bear case and state in bullets the exact exit condition (a price or an event) that would prove the bear case. Prefer TRIM over full exits, keep winners with a clear catalyst, cut positions whose thesis broke. Wider stops (about 10-12%), fewer changes." }, trend: { name: "\u05DB\u05DC\u05DC \u05DE\u05D2\u05DE\u05D4: \u05DE\u05DE\u05D5\u05E6\u05E2 200 \u05D9\u05D5\u05DD", style: "STYLE: simple trend rule. HOLD or ADD only positions trading above their long-term trend (use sma50 as the proxy when no 200-day average is given); TAKE_PROFIT or CUT_LOSS positions that closed clearly below it. Ignore short-term noise and news. Few changes." }, monthly: { name: "\u05D1\u05D3\u05D9\u05E7\u05D4 \u05D7\u05D5\u05D3\u05E9\u05D9\u05EA \u05E8\u05D2\u05D5\u05E2\u05D4", style: "STYLE: calm monthly review. Change a position only on a big move: CUT_LOSS a position more than 7% below its recent high and below its 50-day average; otherwise HOLD. No TRIM for small moves, no daily trading." } };
function Ut(e, { search: t, strategy: r } = {}) {
  let i = { currency: e.currency || "USD", cashBalance: M(e.cashBalance), totalPortfolioValue: M(e.totalPortfolioValue), positions: (e.positions || []).map((s) => ({ ticker: s.ticker, ...s.currency && s.currency !== (e.currency || "USD") ? { currency: s.currency } : {}, shares: M(s.shares), avgPrice: M(s.avgPrice), currentPrice: M(s.currentPrice), marketValue: M(s.marketValue), unrealizedPnlPct: M(s.unrealizedPnlPct), allocationPct: M(s.allocationPct), ...s.live ? { dayChangePct: M(s.live.dayChangePct), sma20: M(s.live.sma20), sma50: M(s.live.sma50), high20: M(s.live.high20), low20: M(s.live.low20), priceAsOf: s.live.marketTime } : {} })) };
  return `You are a swing-trading assistant for a trader holding positions 2-4 weeks (not day trading, not buy-and-hold). Write every text field in Hebrew, short and concrete.
Portfolio (JSON): ${JSON.stringify(i)}
${e.fxRate ? `Positions with currency ILS trade in Tel Aviv (symbol .TA), their prices are in shekels; cash and totals are in ${e.currency || "USD"} (1 USD = ${e.fxRate} ILS). Give stops and targets in each position's own currency.
` : ""}Positions that include sma20/sma50/high20/low20/dayChangePct carry LIVE market data fetched just now: base trend and stop levels on those numbers (price above/below each moving average, distance from the 20-day high/low). Do not invent other prices.

For EVERY position return exactly one entry with:
- action: ADD (add on strength), HOLD, TRIM (reduce part), TAKE_PROFIT (exit most/all at a gain), CUT_LOSS (exit at a loss).
- verdict: one line \u2014 the action and the main reason.
- bullets: 1-3 points on trend/momentum/risk-reward.
- trailingStop: a price below the current price that protects the swing (null if exiting now). target: a realistic 2-4 week target (null if exiting).
- confidence and dataNote.
${t ? "- Use Google Search for each ticker's recent price action, trend vs. 20/50-day moving averages, and any catalyst in the next 2-4 weeks (earnings, guidance). In dataNote say what you found and how recent it is." : "- You have NO live market data. Base everything only on the numbers above, and say so in dataNote. Do not invent prices, moving averages or news."}
Also: marketSummary (overall ${e.fxRate ? "US and Tel Aviv (TA-35 / TA-125)" : "US"} market stance for swing traders${t ? ", from current data" : ", or say it is unknown without live data"}), and portfolioNotes about concentration (any position over 25% of the portfolio), cash level and total risk to stops.
${Xe[r] && Xe[r].style ? Xe[r].style + `
` : ""}Rules: never invent numbers you did not see or look up. This is decision support, not a guarantee \u2014 no promises of returns.`;
}
function Bt(e, t) {
  let r = [], i = new Map((t.positions || []).map((a) => [String(a.ticker).toUpperCase(), a])), s = /* @__PURE__ */ new Set(), l = [];
  for (let a of Array.isArray(e?.positions) ? e.positions : []) {
    let c = String(a.ticker || "").toUpperCase().trim(), d = i.get(c);
    if (!d || s.has(c)) continue;
    s.add(c);
    let h = M(d.currentPrice), m = M(a.trailingStop), b = M(a.target), w = Ct.includes(a.action) ? a.action : "HOLD";
    m != null && h != null && m >= h && !["TAKE_PROFIT", "CUT_LOSS"].includes(w) && (r.push(`${c}: \u05D4\u05E1\u05D8\u05D5\u05E4 \u05E9\u05D4\u05D5\u05E6\u05E2 (${m}) \u05DC\u05D0 \u05DE\u05EA\u05D7\u05EA \u05DC\u05DE\u05D7\u05D9\u05E8 (${h}), \u05D5\u05DC\u05DB\u05DF \u05D4\u05D5\u05E1\u05E8.`), m = null), b != null && h != null && b <= h && ["ADD", "HOLD"].includes(w) && (r.push(`${c}: \u05D4\u05D9\u05E2\u05D3 \u05E9\u05D4\u05D5\u05E6\u05E2 (${b}) \u05DC\u05D0 \u05DE\u05E2\u05DC \u05D4\u05DE\u05D7\u05D9\u05E8 (${h}), \u05D5\u05DC\u05DB\u05DF \u05D4\u05D5\u05E1\u05E8.`), b = null), l.push({ ticker: c, action: w, verdict: String(a.verdict || ""), bullets: (Array.isArray(a.bullets) ? a.bullets : []).map(String).slice(0, 3), trailingStop: m, target: b, confidence: ["low", "medium", "high"].includes(a.confidence) ? a.confidence : "low", dataNote: String(a.dataNote || "") });
  }
  for (let a of i.keys()) s.has(a) || r.push(`${a}: Gemini \u05DC\u05D0 \u05D4\u05D7\u05D6\u05D9\u05E8 \u05D4\u05DE\u05DC\u05E6\u05D4 \u05DC\u05DE\u05E0\u05D9\u05D4 \u05D4\u05D6\u05D5.`);
  let u = e?.marketSummary || {};
  return { marketSummary: { tone: ["green", "yellow", "red"].includes(u.tone) ? u.tone : "yellow", title: String(u.title || "\u05DC\u05D0 \u05D9\u05D3\u05D5\u05E2"), text: String(u.text || "") }, positions: l, portfolioNotes: (Array.isArray(e?.portfolioNotes) ? e.portfolioNotes : []).map(String).slice(0, 4), warnings: r };
}
var xt = /* @__PURE__ */ new Map(), Vt = ["https://query1.finance.yahoo.com", "https://query2.finance.yahoo.com"], Yt = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130 Safari/537.36";
function jt(e) {
  let t = String(e || "").trim().toUpperCase();
  return !t || /\.CVR$|^CVR/.test(t) || /[^\x20-\x7E]/.test(t) ? null : Tr.test(t) ? t : /^\d{5,9}$/.test(t) ? `${t}.TA` : t.replace(/\./g, "-");
}
var Tr = /\.(TA|L|TO|V|DE|F|PA|AS|BR|MI|MC|SW|ST|OL|CO|HE|HK|T|KS|SS|SZ|AX|NZ|SA|MX|NS|BO)$/;
function qt(e, t) {
  return !e || !t ? true : String(e).toUpperCase() === String(t).toUpperCase();
}
var Ft = (e, t) => e.length >= t ? e.slice(-t).reduce((r, i) => r + i, 0) / t : null, X = (e, t = 4) => e == null || !Number.isFinite(e) ? null : Math.round(e * 10 ** t) / 10 ** t;
function Lr(e) {
  let t = e?.chart?.result?.[0];
  if (!t) throw new Error(e?.chart?.error?.description || "no data");
  let r = t.meta || {}, i = t.timestamp || [], s = t.indicators?.quote?.[0]?.close || [], l = i.map((P, _) => [P, s[_]]).filter(([, P]) => Number.isFinite(P)), u = l.map(([, P]) => P), a = Number.isFinite(r.regularMarketPrice) ? r.regularMarketPrice : u.at(-1);
  if (!Number.isFinite(a)) throw new Error("no price");
  let c = r.gmtoffset || 0, d = (P) => Math.floor((P + c) / 86400), m = l.length && r.regularMarketTime && d(l.at(-1)[0]) === d(r.regularMarketTime) ? u.at(-2) : u.at(-1), b = u.slice(-20), w = r.currency === "ILA" || /\.TA$/i.test(r.symbol || "") && !r.currency, k = w ? 0.01 : 1, L = (P) => Number.isFinite(P) ? P * k : P;
  return { price: X(L(a)), prevClose: X(L(m)), dayChangePct: Number.isFinite(m) && m ? X((a / m - 1) * 100, 2) : null, sma20: X(L(Ft(u, 20))), sma50: X(L(Ft(u, 50))), high20: b.length ? X(L(Math.max(...b))) : null, low20: b.length ? X(L(Math.min(...b))) : null, currency: w ? "ILS" : r.currency || null, exchange: r.exchangeName || null, marketTime: r.regularMarketTime ? new Date(r.regularMarketTime * 1e3).toISOString() : null };
}
function Er(e) {
  let t = e?.chart?.result?.[0];
  if (!t) throw new Error(e?.chart?.error?.description || "no data");
  let r = t.indicators?.quote?.[0] || {}, i = t.meta?.currency === "ILA" ? 0.01 : 1, s = [];
  return (t.timestamp || []).forEach((l, u) => {
    let a = r.open?.[u], c = r.high?.[u], d = r.low?.[u], h = r.close?.[u];
    [a, c, d, h].every(Number.isFinite) && s.push({ t: l, o: X(a * i), h: X(c * i), l: X(d * i), c: X(h * i), v: r.volume?.[u] ?? null });
  }), { candles: s, exchange: t.meta?.exchangeName || null, currency: t.meta?.currency === "ILA" ? "ILS" : t.meta?.currency || null, gmtoffset: t.meta?.gmtoffset || 0 };
}
var Ht = { "3mo": "1d", "6mo": "1d", "1y": "1d", "2y": "1wk", "5y": "1wk" };
async function be(e, t = "1y", r = null) {
  let i = jt(e);
  if (!i) throw new Error("not tradable");
  let s = r || Ht[t] || "1d", l = `${Vt[0]}/v8/finance/chart/${encodeURIComponent(i)}?range=${t in Ht ? t : "1y"}&interval=${s}&includePrePost=false`, u = await fetch(l, { headers: { "User-Agent": Yt, Accept: "application/json" }, signal: AbortSignal.timeout(1e4) });
  if (!u.ok) throw new Error(`HTTP ${u.status}`);
  return { symbol: i, range: t, interval: s, ...Er(await u.json()) };
}
async function Pr(e) {
  let t = xt.get(e);
  if (t && Date.now() - t.at < 6e4) return t.data;
  let r;
  for (let i of Vt) try {
    let s = `${i}/v8/finance/chart/${encodeURIComponent(e)}?range=6mo&interval=1d&includePrePost=false`, l = await fetch(s, { headers: { "User-Agent": Yt, Accept: "application/json" }, signal: AbortSignal.timeout(1e4) });
    if (l.status === 404) throw Object.assign(new Error("symbol not found"), { final: true });
    if (!l.ok) throw new Error(`HTTP ${l.status}`);
    let u = Lr(await l.json());
    return xt.set(e, { at: Date.now(), data: u }), u;
  } catch (s) {
    if (r = s, s.final) break;
  }
  throw r;
}
async function zt(e, { concurrency: t = 6 } = {}) {
  let r = [...new Set(e.map((a) => String(a).trim().toUpperCase()).filter(Boolean))], i = {}, s = [], l = 0, u = async () => {
    for (; l < r.length; ) {
      let a = r[l++], c = jt(a);
      if (!c) {
        s.push({ ticker: a, reason: "\u05DC\u05D0 \u05E0\u05E1\u05D7\u05E8 (\u05D6\u05DB\u05D5\u05EA/CVR)" });
        continue;
      }
      try {
        i[a] = { symbol: c, ...await Pr(c) };
      } catch (d) {
        s.push({ ticker: a, reason: d.message });
      }
    }
  };
  return await Promise.all(Array.from({ length: Math.min(t, r.length) }, u)), { quotes: i, failed: s };
}
var Zt = ["TRIM", "TAKE_PROFIT", "CUT_LOSS"];
var ae = (e) => Math.round(e * 100) / 100, vr = (e) => /\.TA$/i.test(String(e));
function Xt(e, t, r, i, s = (/* @__PURE__ */ new Date()).toISOString()) {
  let l = Array.isArray(e) ? e.slice() : [];
  if (!t || !Array.isArray(t.positions) || !(i > 0)) return l;
  let u = /* @__PURE__ */ new Map();
  for (let a of l) u.set(a.t, a);
  for (let a of t.positions) {
    let c = String(a.ticker || "").toUpperCase(), d = Number(r && r[c]);
    if (!c || vr(c) || !(d > 0)) continue;
    let h = u.get(c);
    if (h && h.a === a.action && Date.parse(s) - Date.parse(h.at) < 7 * 864e5) continue;
    let m = { at: s, t: c, a: a.action, p: d, b: i, s: t.meta && t.meta.strategy || "swing" };
    l.push(m), u.set(c, m);
  }
  return l.slice(-400);
}
function Ir(e, t, r) {
  let i = t / e.p - 1, s = r / e.b - 1;
  return { r: i, br: s, edge: Zt.includes(e.a) ? s - i : i - s };
}
function Qe(e, t, r, i = Date.now()) {
  let s = [], l = [];
  for (let u of Array.isArray(e) ? e : []) {
    let a = { ...u }, c = (i - Date.parse(a.at)) / 864e5;
    if (!a.o && c >= 1 && t[a.t] > 0 && r > 0) {
      let d = Ir(a, t[a.t], r);
      c >= 28 && (a.o = { r: +d.r.toFixed(4), br: +d.br.toFixed(4) }), l.push({ ...a, ...d, age: c, done: c >= 28 });
    } else if (a.o) {
      let d = Zt.includes(a.a) ? a.o.br - a.o.r : a.o.r - a.o.br;
      l.push({ ...a, r: a.o.r, br: a.o.br, edge: d, age: c, done: true });
    }
    s.push(a);
  }
  return { log: s, summary: _r(l, e) };
}
function _r(e, t) {
  let r = (m) => m.length ? { n: m.length, hit: ae(100 * m.filter((b) => b.edge > 0).length / m.length), edge: ae(100 * m.reduce((b, w) => b + w.edge, 0) / m.length) } : { n: 0, hit: null, edge: null }, i = e.filter((m) => m.a !== "HOLD"), s = {};
  for (let m of ["ADD", "HOLD", "TRIM", "TAKE_PROFIT", "CUT_LOSS"]) s[m] = r(e.filter((b) => b.a === m));
  let l = r(i), u = r(i.filter((m) => m.done)), a = Array.isArray(t) && t.length ? t[0].at : null, c;
  l.n < 10 ? c = "\u05E2\u05D3\u05D9\u05D9\u05DF \u05DE\u05E2\u05D8 \u05DE\u05D3\u05D9 \u05E0\u05EA\u05D5\u05E0\u05D9\u05DD. \u05E6\u05E8\u05D9\u05DA \u05DC\u05E4\u05D7\u05D5\u05EA 10 \u05D4\u05DE\u05DC\u05E6\u05D5\u05EA \u05E7\u05E0\u05D9\u05D9\u05D4/\u05DE\u05DB\u05D9\u05E8\u05D4 \u05E9\u05E2\u05D1\u05E8\u05D5 \u05E9\u05D1\u05D5\u05E2." : l.edge > 1 && l.hit >= 55 ? c = `\u05D4\u05D4\u05DE\u05DC\u05E6\u05D5\u05EA \u05DE\u05E0\u05E6\u05D7\u05D5\u05EA \u05D0\u05EA \u05D4-S&P \u05D1\u05DE\u05DE\u05D5\u05E6\u05E2 \u05E9\u05DC ${l.edge}% \u05DC\u05D4\u05DE\u05DC\u05E6\u05D4.` : l.edge < -1 ? c = `\u05D4\u05D4\u05DE\u05DC\u05E6\u05D5\u05EA \u05DE\u05E4\u05E1\u05D9\u05D3\u05D5\u05EA \u05DC-S&P \u05D1\u05DE\u05DE\u05D5\u05E6\u05E2 \u05E9\u05DC ${Math.abs(l.edge)}% \u05DC\u05D4\u05DE\u05DC\u05E6\u05D4. \u05E2\u05D3\u05D9\u05E3 \u05DE\u05D3\u05D3.` : c = "\u05D1\u05E2\u05E8\u05DA \u05EA\u05D9\u05E7\u05D5 \u05DE\u05D5\u05DC \u05D4-S&P. \u05D0\u05D9\u05DF \u05D9\u05EA\u05E8\u05D5\u05DF \u05D1\u05E8\u05D5\u05E8 \u05E2\u05D3\u05D9\u05D9\u05DF.";
  let d = e.filter((m) => m.a !== "HOLD").sort((m, b) => Date.parse(b.at) - Date.parse(m.at)).slice(0, 12).map((m) => ({ at: m.at, t: m.t, a: m.a, r: ae(100 * m.r), br: ae(100 * m.br), edge: ae(100 * m.edge), done: m.done })), h = {};
  for (let m of i) (h[m.s || "swing"] = h[m.s || "swing"] || []).push(m);
  for (let m in h) h[m] = r(h[m]);
  return { since: a, all: l, done: u, byAction: s, byStrategy: h, verdict: c, recent: d, horizon: 28, bench: "SPY" };
}
function Gt(e, t, r) {
  let i = [], s = e[r].c, l = true, u = 1, a = 1 / s, c = s, d = s, h = 0, m = null, b = (w, k) => {
    let L = 0;
    for (let P = w - k; P < w; P++) L += e[P].c;
    return L / k;
  };
  for (let w = r; w < e.length; w++) {
    let k = e[w].c, L = w - r;
    if (!l && m != null && (m = Math.min(m, k)), t === "monthly" && L > 0 && L % 21 === 0 && (l && k < c * 0.93 ? (u = a * k, a = 0, l = false, m = k, h++) : !l && k > m * 1.1 ? (a = u / k, u = 0, l = true, c = k, h++) : l && (c = Math.max(c, k))), t === "trend" && L % 5 === 0 && w >= 200) {
      let P = b(w, 200);
      l && k < P ? (u = a * k, a = 0, l = false, h++) : !l && k > P && (a = u / k, u = 0, l = true, h++);
    }
    t === "trail" && (l ? (d = Math.max(d, k), k < d * 0.9 && (u = a * k, a = 0, l = false, h++)) : w >= 20 && k >= Math.max(...e.slice(w - 20, w).map((P) => P.c)) && (a = u / k, u = 0, l = true, d = k, h++)), i.push(l ? a * k : u);
  }
  return { eq: i, trades: h };
}
function Kt(e) {
  let t = e[0], r = 0;
  for (let i of e) t = Math.max(t, i), r = Math.min(r, i / t - 1);
  return { ret: ae(100 * (e[e.length - 1] / e[0] - 1)), maxDD: ae(100 * r) };
}
var Jt = { hold: "\u05E7\u05E0\u05D4 \u05D5\u05D4\u05D7\u05D6\u05E7", monthly: "\u05D1\u05D3\u05D9\u05E7\u05D4 \u05D7\u05D5\u05D3\u05E9\u05D9\u05EA: \u05D9\u05E6\u05D9\u05D0\u05D4 \u05D1-7%-, \u05D7\u05D6\u05E8\u05D4 \u05D1-10%+ \u05DE\u05D4\u05E9\u05E4\u05DC", trend: "\u05DE\u05D2\u05DE\u05D4: \u05DE\u05D7\u05D6\u05D9\u05E7\u05D9\u05DD \u05E8\u05E7 \u05DE\u05E2\u05DC \u05DE\u05DE\u05D5\u05E6\u05E2 200 \u05D9\u05D5\u05DD", trail: "\u05E1\u05D8\u05D5\u05E4 \u05E0\u05D2\u05E8\u05E8 10%, \u05D7\u05D6\u05E8\u05D4 \u05D1\u05E9\u05D9\u05D0 20 \u05D9\u05D5\u05DD" }, Or = 252;
function Qt(e, t, r = Or) {
  let i = Object.keys(e || {}).filter((c) => (e[c] || []).length >= r), s = Object.keys(e || {}).filter((c) => !i.includes(c));
  if (!i.length || !t || t.length < r) return { error: "\u05D0\u05D9\u05DF \u05DE\u05E1\u05E4\u05D9\u05E7 \u05E0\u05EA\u05D5\u05E0\u05D9 \u05DE\u05D7\u05D9\u05E8\u05D9\u05DD \u05DC\u05D1\u05D3\u05D9\u05E7\u05D4.", skipped: s };
  let l = {};
  for (let c of Object.keys(Jt)) {
    let d = 0, h = i.map((b) => {
      let w = Gt(e[b], c, e[b].length - r);
      return d += w.trades, w.eq;
    }), m = Array.from({ length: r }, (b, w) => h.reduce((k, L) => k + L[w], 0) / h.length);
    l[c] = { name: Jt[c], ...Kt(m), trades: d };
  }
  let u = t.slice(t.length - r), a = {};
  for (let c of ["hold", "trend"]) {
    let d = Gt(t, c, t.length - r);
    a[c] = { ...Kt(d.eq), trades: d.trades };
  }
  return { from: new Date(u[0].t * 1e3).toISOString().slice(0, 10), days: r, stocks: i.length, skipped: s, rules: l, bench: { name: "S&P 500 (SPY)", ...a.hold, trades: 0 }, benchTrend: { name: "SPY \u05E2\u05DD \u05DE\u05DE\u05D5\u05E6\u05E2 200 \u05D9\u05D5\u05DD", ...a.trend } };
}
function Wt(...e) {
  let t = {};
  for (let r of e) for (let i of r && r.positions || []) i.currentPrice > 0 && (t[String(i.ticker).toUpperCase()] = i.currentPrice);
  return t;
}
function en(...e) {
  let t = /* @__PURE__ */ new Set();
  for (let r of e) for (let i of r && r.positions || []) {
    let s = String(i.ticker).toUpperCase();
    /\.TA$|\.CVR$|^\d+$/.test(s) || t.add(s);
  }
  return [...t].slice(0, 30);
}
var et = ["SPY", "QQQ", "RSP", "MTUM", "USMV"], me = [{ id: "core", name: "\u05DC\u05D9\u05D1\u05D4: \u05DE\u05D3\u05D3", pct: 50, how: "S&P 500, \u05E7\u05D5\u05E0\u05D9\u05DD \u05D5\u05DC\u05D0 \u05E0\u05D5\u05D2\u05E2\u05D9\u05DD." }, { id: "trend", name: "\u05DB\u05DC\u05DC \u05DE\u05D2\u05DE\u05D4", pct: 20, how: "S&P 500 \u05D5-Nasdaq-100, \u05DB\u05DC \u05D0\u05D7\u05D3 \u05E8\u05E7 \u05DB\u05E9\u05D4\u05D5\u05D0 \u05DE\u05E2\u05DC \u05DE\u05DE\u05D5\u05E6\u05E2 200 \u05D9\u05D5\u05DD. \u05DE\u05EA\u05D7\u05EA: \u05DE\u05D6\u05D5\u05DE\u05DF." }, { id: "rotation", name: "\u05E8\u05D5\u05D8\u05E6\u05D9\u05D4 \u05D7\u05D5\u05D3\u05E9\u05D9\u05EA", pct: 15, how: "\u05E4\u05E2\u05DD \u05D1\u05D7\u05D5\u05D3\u05E9: \u05DE\u05D4 \u05E9\u05E2\u05DC\u05D4 \u05D4\u05DB\u05D9 \u05D4\u05E8\u05D1\u05D4 \u05D1\u05D7\u05E6\u05D9 \u05E9\u05E0\u05D4 \u05DE\u05D1\u05D9\u05DF RSP (\u05DE\u05E9\u05E7\u05DC \u05E9\u05D5\u05D5\u05D4), MTUM (\u05DE\u05D5\u05DE\u05E0\u05D8\u05D5\u05DD), USMV (\u05EA\u05E0\u05D5\u05D3\u05EA\u05D9\u05D5\u05EA \u05E0\u05DE\u05D5\u05DB\u05D4)." }, { id: "ai", name: "\u05DE\u05E0\u05D9\u05D5\u05EA \u05D1\u05D7\u05D9\u05E8\u05D4 (AI)", pct: 15, how: "\u05E2\u05D3 5 \u05DE\u05E0\u05D9\u05D5\u05EA \u05E9\u05D4\u05E1\u05E8\u05D9\u05E7\u05D4 \u05D4\u05D0\u05D7\u05E8\u05D5\u05E0\u05D4 \u05DE\u05DE\u05DC\u05D9\u05E6\u05D4 \u05DC\u05D7\u05D6\u05E7, \u05DE\u05E9\u05E7\u05DC \u05E9\u05D5\u05D5\u05D4. \u05E0\u05D9\u05E1\u05D5\u05D9, \u05E0\u05DE\u05D3\u05D3 \u05DE\u05D5\u05DC S&P." }], tn = 20, Y = (e) => Math.round(e * 100) / 100, We = (e) => Math.round(e * 1e4) / 1e4, nn = (e) => Math.floor(e * 1e4) / 1e4;
function rn(e) {
  if (!Array.isArray(e) || e.length < 130) return null;
  let t = e.map((l) => l.c), r = t[t.length - 1], i = Math.min(200, t.length), s = t.slice(-i).reduce((l, u) => l + u, 0) / i;
  return { price: r, ma200: Y(s), above: r > s, ret6m: Y(100 * (r / t[t.length - 127] - 1)), full: t.length >= 200 };
}
function on(e, t, r) {
  let i = e || {}, s = {};
  for (let h of ["SPY", "QQQ"]) s[i[h] && i[h].above ? h : "CASH"] = (s[i[h] && i[h].above ? h : "CASH"] || 0) + 0.5;
  let l = ["RSP", "MTUM", "USMV"].filter((h) => i[h]).sort((h, m) => i[m].ret6m - i[h].ret6m)[0], u = new Set((r && r.positions || []).map((h) => String(h.ticker).toUpperCase())), a = { high: 3, medium: 2, low: 1 }, c = (t && t.positions || []).filter((h) => h.action === "ADD" && !/\.TA$|\.CVR$/.test(h.ticker)).sort((h, m) => (a[m.confidence] || 0) - (a[h.confidence] || 0) || u.has(m.ticker) - u.has(h.ticker)).slice(0, 5).map((h) => h.ticker), d = {};
  for (let h of c) d[h] = 1 / c.length;
  return c.length || (d.SPY = 1), { core: { SPY: 1 }, trend: s, rotation: l && i[l].ret6m > 0 ? { [l]: 1 } : { CASH: 1 }, ai: d };
}
function sn(e, t, r = (/* @__PURE__ */ new Date()).toISOString(), i = null) {
  let s = me.reduce((l, u) => l + (Number(t && t[u.id]) >= 0 ? Number(t[u.id]) : u.pct), 0);
  if (!(e > 0)) throw new Error("\u05E1\u05DB\u05D5\u05DD \u05D4\u05EA\u05D7\u05DC\u05D4 \u05D7\u05E1\u05E8");
  if (Math.abs(s - 100) > 0.5) throw new Error("\u05D4\u05D0\u05D7\u05D5\u05D6\u05D9\u05DD \u05E6\u05E8\u05D9\u05DB\u05D9\u05DD \u05DC\u05D4\u05E1\u05EA\u05DB\u05DD \u05DC-100");
  return { startAt: r, capital: Y(e), spyStart: i, sleeves: me.map((l) => {
    let u = Number(t && t[l.id]) >= 0 ? Number(t[l.id]) : l.pct;
    return { id: l.id, pct: u, start: Y(e * u / 100), cash: Y(e * u / 100), holdings: {} };
  }), log: [] };
}
var an = (e, t) => e.cash + Object.entries(e.holdings).reduce((r, [i, s]) => r + s * (t[i] || 0), 0);
function tt(e, t, r) {
  let i = [];
  for (let s of e.sleeves) {
    let l = t[s.id] || {}, u = an(s, r), a = new Set([...Object.keys(s.holdings), ...Object.keys(l)].filter((c) => c !== "CASH"));
    for (let c of a) {
      if (!(r[c] > 0)) continue;
      let d = u * (l[c] || 0), h = (s.holdings[c] || 0) * r[c], m = d - h;
      if (Math.abs(m) < tn) continue;
      let b = m < 0 && !l[c] ? s.holdings[c] : m > 0 ? nn(m / r[c]) : We(-m / r[c]);
      i.push({ sleeve: s.id, ticker: c, side: m > 0 ? "BUY" : "SELL", shares: b, price: r[c], amount: Y(b * r[c]) });
    }
  }
  return i.sort((s, l) => (s.side === "SELL" ? 0 : 1) - (l.side === "SELL" ? 0 : 1));
}
function cn(e, t, r, i = (/* @__PURE__ */ new Date()).toISOString()) {
  let s = JSON.parse(JSON.stringify(e)), l = new Set((t || []).map((a) => `${a.sleeve}|${a.ticker}|${a.side}`)), u = [];
  for (let a of r) {
    if (!l.has(`${a.sleeve}|${a.ticker}|${a.side}`)) continue;
    let c = s.sleeves.find((d) => d.id === a.sleeve);
    if (c) if (a.side === "SELL") {
      let d = Math.min(a.shares, c.holdings[a.ticker] || 0);
      c.holdings[a.ticker] = We((c.holdings[a.ticker] || 0) - d), c.holdings[a.ticker] <= 1e-4 && delete c.holdings[a.ticker], c.cash = Y(c.cash + d * a.price), u.push({ ...a, shares: d, at: i });
    } else {
      let d = nn(Math.min(a.shares, c.cash / a.price));
      if (d <= 0) continue;
      c.holdings[a.ticker] = We((c.holdings[a.ticker] || 0) + d), c.cash = Y(c.cash - d * a.price), u.push({ ...a, shares: d, amount: Y(d * a.price), at: i });
    }
  }
  return s.log = u.concat(s.log || []).slice(0, 200), { plan: s, done: u };
}
function ln(e, t) {
  let r = e.sleeves.map((l) => {
    let u = an(l, t), a = me.find((c) => c.id === l.id) || {};
    return { id: l.id, name: a.name, how: a.how, pct: l.pct, start: l.start, cash: l.cash, holdings: l.holdings, value: Y(u), ret: Y(100 * (u / l.start - 1)) };
  }), i = r.reduce((l, u) => l + u.value, 0), s = e.spyStart && t.SPY ? Y(100 * (t.SPY / e.spyStart - 1)) : null;
  return { startAt: e.startAt, capital: e.capital, value: Y(i), ret: Y(100 * (i / e.capital - 1)), spyRet: s, sleeves: r, log: (e.log || []).slice(0, 30) };
}
function un(e, t, r, i, s) {
  let l = {};
  for (let d of me) {
    let h = (t && t[d.id] != null ? t[d.id] : d.pct) / 100;
    for (let [m, b] of Object.entries(e[d.id] || {})) m !== "CASH" && (l[m] = (l[m] || 0) + r * h * b);
  }
  let u = {};
  for (let d of i || []) {
    let h = String(d.ticker).toUpperCase();
    /\.TA$/.test(h) || (u[h] = (u[h] || 0) + Number(d.shares) * (s[h] || Number(d.currentPrice) || 0));
  }
  let a = [], c = [];
  for (let d of /* @__PURE__ */ new Set([...Object.keys(l), ...Object.keys(u)])) {
    let h = (l[d] || 0) - (u[d] || 0);
    Math.abs(h) < tn || (h > 0 ? c : a).push({ ticker: d, amount: Y(Math.abs(h)), all: !l[d] });
  }
  return { sell: a.sort((d, h) => h.amount - d.amount), buy: c.sort((d, h) => h.amount - d.amount) };
}
var pn = (e) => e ? (e.positions || []).reduce((t, r) => t + (Number(r.shares) || 0) * (Number(r.currentPrice) || 0), 0) + (Number(e.cashBalance) || 0) : 0;
var dn = "https://ndcdyn.interactivebrokers.com/AccountManagement/FlexWebService", fn = (e, t) => `${dn}/SendRequest?t=${encodeURIComponent(e)}&q=${encodeURIComponent(t)}&v=3`, hn = (e, t) => `${dn}/GetStatement?t=${encodeURIComponent(e)}&q=${encodeURIComponent(t)}&v=3`, ke = (e, t) => {
  let r = String(e).match(new RegExp(`<${t}>([\\s\\S]*?)</${t}>`));
  return r ? r[1].trim() : null;
}, Dr = (e) => {
  let t = {};
  for (let r of String(e).matchAll(/([A-Za-z_][\w]*)="([^"]*)"/g)) t[r[1]] = r[2].replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&lt;/g, "<").replace(/&gt;/g, ">");
  return t;
}, nt = (e, t) => [...String(e).matchAll(new RegExp(`<${t}\\s([^>]*?)/?>`, "g"))].map((r) => Dr(r[1])), ce = (e) => e === "" || e == null || !Number.isFinite(+e) ? null : +e;
function mn(e) {
  return ke(e, "Status") === "Success" ? { ok: true, ref: ke(e, "ReferenceCode") } : { ok: false, code: ke(e, "ErrorCode"), message: ke(e, "ErrorMessage") || "Flex: \u05D1\u05E7\u05E9\u05D4 \u05E0\u05DB\u05E9\u05DC\u05D4" };
}
var gn = (e) => /<ErrorCode>1019<\/ErrorCode>|generation in progress/i.test(String(e));
function yn(e) {
  let t = String(e);
  if (!/<FlexQueryResponse|<FlexStatements?[\s>]/.test(t)) {
    let m = ke(t, "ErrorMessage");
    throw new Error(m ? `Flex: ${m}` : "Flex: \u05EA\u05E9\u05D5\u05D1\u05D4 \u05DC\u05D0 \u05DE\u05D5\u05DB\u05E8\u05EA");
  }
  let r = nt(t, "FlexStatement")[0] || {}, i = [], s = [], l = [];
  for (let m of nt(t, "OpenPosition")) {
    if (m.levelOfDetail && m.levelOfDetail !== "SUMMARY") continue;
    if (m.assetCategory && !["STK", "ETF", "FUND"].includes(m.assetCategory)) {
      l.push(m.symbol);
      continue;
    }
    let b = ce(m.position);
    if (!b) continue;
    let w = m.listingExchange === "TASE" || m.currency === "ILS" || m.currency === "ILA", k = m.currency === "ILA" ? 0.01 : 1, L = ce(m.markPrice), P = ce(m.costBasisPrice), _ = ce(m.positionValue), N = { ticker: w ? `${String(m.symbol).replace(/\.TA$/, "")}.TA` : String(m.symbol).trim().replace(/ /g, "."), companyName: m.description || m.symbol, shares: b, avgPrice: P != null ? P * k : null, currentPrice: L != null ? L * k : null, marketValue: _ != null ? _ * k : null, currency: w ? "ILS" : "USD" };
    (w ? s : i).push(N);
  }
  let u = nt(t, "CashReportCurrency"), a = (m) => u.find((b) => b.currency === m), c = ce((a("USD") || {}).endingCash), d = ce((a("ILS") || {}).endingCash), h = ce((a("BASE_SUMMARY") || {}).endingCash);
  return { accountId: r.accountId || null, from: r.fromDate || null, to: r.toDate || null, generatedAt: r.whenGenerated || null, us: { currency: "USD", cashBalance: c ?? (h != null && !s.length ? h : 0), positions: i }, il: { currency: "ILS", cashBalance: d || 0, positions: s }, skipped: l };
}
var Nr = { ADD: "buy", HOLD: "hold", TRIM: "trim", TAKE_PROFIT: "sell", CUT_LOSS: "sell" }, Sn = { ADD: "\u05E7\u05E0\u05D4", HOLD: "\u05D4\u05D7\u05D6\u05E7", TRIM: "\u05DE\u05DB\u05D9\u05E8\u05D4 \u05D7\u05DC\u05E7\u05D9\u05EA", TAKE_PROFIT: "\u05DE\u05D9\u05DE\u05D5\u05E9 \u05E8\u05D5\u05D5\u05D7", CUT_LOSS: "\u05E7\u05D9\u05D8\u05D5\u05E2 \u05D4\u05E4\u05E1\u05D3" }, Mr = { "15m": 15 * 6e4, "30m": 30 * 6e4, "1h": 60 * 6e4 };
function ge(e) {
  let t = {};
  return new Intl.DateTimeFormat("en-US", { timeZone: "America/New_York", weekday: "short", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hour12: false }).formatToParts(e).forEach((r) => {
    t[r.type] = r.value;
  }), { weekday: t.weekday, date: `${t.year}-${t.month}-${t.day}`, mins: +t.hour % 24 * 60 + +t.minute };
}
var $r = (e) => !["Sat", "Sun"].includes(ge(e).weekday), Cr = /* @__PURE__ */ new Set(["2025-12-25", "2026-01-01", "2026-01-19", "2026-02-16", "2026-04-03", "2026-05-25", "2026-06-19", "2026-07-03", "2026-09-07", "2026-11-26", "2026-12-25", "2027-01-01", "2027-01-18", "2027-02-15", "2027-03-26", "2027-05-31", "2027-06-18", "2027-07-05", "2027-09-06", "2027-11-25", "2027-12-24"]), Rr = /* @__PURE__ */ new Set(["2025-12-24", "2026-11-27", "2026-12-24", "2027-11-26"]), An = (e) => $r(e) && !Cr.has(ge(e).date);
function ot(e = /* @__PURE__ */ new Date()) {
  let t = ge(e);
  return An(e) && t.mins >= 570 && t.mins < (Rr.has(t.date) ? 780 : 960);
}
var rt = (e) => ge(e).date;
function wn(e, t, r = /* @__PURE__ */ new Date()) {
  let i = e?.frequency || "off";
  if (i === "off") return false;
  let s = t ? new Date(t) : null;
  if (i === "eod") {
    let l = ge(r);
    return !An(r) || l.mins < 975 ? false : !s || rt(s) !== l.date || ge(s).mins < 975;
  }
  return e.marketHoursOnly && !ot(r) ? false : !s || r - s >= Mr[i] - 3 * 6e4;
}
function st(e, t, r, i, s) {
  let l = new Map((e?.positions || []).map((d) => [d.ticker, d.action])), u = new Map((r?.positions || []).map((d) => [d.ticker, d.allocationPct ?? 0])), a = (/* @__PURE__ */ new Date()).toISOString(), c = [];
  for (let d of t?.positions || []) {
    let h = Nr[d.action];
    if (!h || (u.get(d.ticker) ?? 0) < (i.minAllocationPct || 0)) continue;
    let m = l.get(d.ticker), b = m != null && m !== d.action, w = i.alertTypes?.[h] === true, k = i.alertTypes?.change && b;
    (w || k) && (e && !b && h !== "sell" || c.push({ id: `${a}-${d.ticker}`, at: a, ticker: d.ticker, action: d.action, from: b ? m : null, text: d.verdict, stop: d.trailingStop ?? null, trigger: s }));
  }
  return c;
}
function bn(e, t, r, i = /* @__PURE__ */ new Date()) {
  let s = rt(i), l = new Set((r || []).filter((h) => h.kind === "stop" && rt(new Date(h.at)) === s).map((h) => h.ticker)), u = (h) => !h.live?.marketTime || i - new Date(h.live.marketTime) < 30 * 6e4, a = new Map((e?.positions || []).filter((h) => h.live?.price > 0 && u(h)).map((h) => [h.ticker, h.live.price])), c = i.toISOString(), d = [];
  for (let h of t?.positions || []) {
    let m = Number(h.trailingStop), b = a.get(h.ticker);
    !(m > 0) || !(b > 0) || b > m || l.has(h.ticker) || d.push({ id: `${c}-${h.ticker}-stop`, at: c, kind: "stop", ticker: h.ticker, action: "CUT_LOSS", from: null, text: `\u05D4\u05DE\u05D7\u05D9\u05E8 ${b} \u05D9\u05E8\u05D3 \u05DE\u05EA\u05D7\u05EA \u05DC\u05E1\u05D8\u05D5\u05E4 ${m}`, stop: m, trigger: "stop" });
  }
  return d;
}
function it(e) {
  return e.kind === "stop" ? `${e.ticker} \xB7 \u05E0\u05E4\u05E8\u05E5 \u05E1\u05D8\u05D5\u05E4
${e.text}` : e.kind === "order" ? `${e.ticker} \xB7 \u05E4\u05E7\u05D5\u05D3\u05EA \u05DC\u05D9\u05DE\u05D9\u05D8
${e.text}` : `${`${e.ticker} \xB7 ${Sn[e.action] || e.action}` + (e.from ? ` (\u05D4\u05D9\u05D4: ${Sn[e.from] || e.from})` : "")}
${e.text || ""}${e.stop ? `
\u05E1\u05D8\u05D5\u05E4: ${e.stop}` : ""}`;
}
var $ = 0xffffffff00000001000000000000000000000000ffffffffffffffffffffffffn, ye = 0xffffffff00000000ffffffffffffffffbce6faada7179e84f3b9cac2fc632551n, Ur = $ - 3n, kn = 0x6b17d1f2e12c4247f8bce6e563a440f277037d812deb33a0f4a13945d898c296n, Tn = 0x4fe342e2fe1a7f9b8ee7eb4a7c0f9e162bce33576b315ececbb6406837bf51f5n, D = (e, t) => {
  let r = e % t;
  return r < 0n ? r + t : r;
};
function Ln(e, t) {
  let [r, i, s, l] = [D(e, t), t, 1n, 0n];
  for (; i !== 0n; ) {
    let u = r / i;
    [r, i] = [i, r - u * i], [s, l] = [l, s - u * l];
  }
  return D(s, t);
}
function En([e, t, r]) {
  if (t === 0n || r === 0n) return [0n, 1n, 0n];
  let i = D(t * t, $), s = D(4n * e * i, $), l = D(r * r, $), u = D(3n * e * e + Ur * l * l, $), a = D(u * u - 2n * s, $), c = D(u * (s - a) - 8n * i * i, $), d = D(2n * t * r, $);
  return [a, c, d];
}
function Br(e, t) {
  if (e[2] === 0n) return t;
  if (t[2] === 0n) return e;
  let [r, i, s] = e, [l, u, a] = t, c = D(s * s, $), d = D(a * a, $), h = D(r * d, $), m = D(l * c, $), b = D(i * a * d, $), w = D(u * s * c, $);
  if (h === m) return b === w ? En(e) : [0n, 1n, 0n];
  let k = D(m - h, $), L = D(w - b, $), P = D(k * k, $), _ = D(k * P, $), N = D(h * P, $), O = D(L * L - _ - 2n * N, $), R = D(L * (N - O) - b * _, $), F = D(k * s * a, $);
  return [O, R, F];
}
function Pn(e, [t, r]) {
  let i = [0n, 1n, 0n], s = [t, r, 1n];
  for (; e > 0n; ) e & 1n && (i = Br(i, s)), s = En(s), e >>= 1n;
  if (i[2] === 0n) throw new Error("point at infinity");
  let l = Ln(i[2], $), u = D(l * l, $);
  return [D(i[0] * u, $), D(i[1] * u * l, $)];
}
var Te = (e, t = 32) => {
  let r = new Array(t).fill(0);
  for (let i = t - 1; i >= 0; i--) r[i] = Number(e & 0xffn), e >>= 8n;
  return r;
}, Be = (e) => e.reduce((t, r) => t << 8n | BigInt(r & 255), 0n), oe = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_";
function Le(e) {
  let t = "", r = 0;
  for (; r + 2 < e.length; r += 3) {
    let i = (e[r] & 255) << 16 | (e[r + 1] & 255) << 8 | e[r + 2] & 255;
    t += oe[i >> 18] + oe[i >> 12 & 63] + oe[i >> 6 & 63] + oe[i & 63];
  }
  if (r < e.length) {
    let i = (e[r] & 255) << 16 | (r + 1 < e.length ? (e[r + 1] & 255) << 8 : 0);
    t += oe[i >> 18] + oe[i >> 12 & 63] + (r + 1 < e.length ? oe[i >> 6 & 63] : "");
  }
  return t;
}
function xr(e) {
  let t = [], r = 0, i = 0;
  for (let s of e.replace(/=+$/, "")) r = r << 6 | oe.indexOf(s), i += 6, i >= 8 && (i -= 8, t.push(r >> i & 255));
  return t;
}
var at = (e) => Array.from(unescape(encodeURIComponent(e)), (t) => t.charCodeAt(0));
function vn(e) {
  let t = 0n;
  for (; t === 0n || t >= ye; ) t = Be(e(32));
  let [r, i] = Pn(t, [kn, Tn]);
  return { privateKey: Le(Te(t)), publicKey: Le([4, ...Te(r), ...Te(i)]) };
}
function Fr({ audience: e, subject: t, privateKey: r, expSeconds: i = 12 * 3600 }, s, l) {
  let u = Le(at(JSON.stringify({ typ: "JWT", alg: "ES256" }))), a = Le(at(JSON.stringify({ aud: e, exp: Math.floor(Date.now() / 1e3) + i, sub: t }))), c = u + "." + a, d = D(Be(s(at(c))), ye), h = Be(xr(r));
  for (; ; ) {
    let m = D(Be(l(32)), ye);
    if (m === 0n) continue;
    let b = D(Pn(m, [kn, Tn])[0], ye);
    if (b === 0n) continue;
    let w = D(Ln(m, ye) * (d + b * h), ye);
    if (w !== 0n) return c + "." + Le([...Te(b), ...Te(w)]);
  }
}
function In(e, t, r, i, s) {
  let l = e.match(/^(https:\/\/[^/]+)/)[1];
  return { TTL: "86400", Urgency: "high", Authorization: `vapid t=${Fr({ audience: l, subject: r, privateKey: t.privateKey }, i, s)}, k=${t.publicKey}` };
}
import To from "node:fs";
import Eo from "node:path";
var ct = { frequency: "eod", strategy: "swing", tradeApproval: "manual", maxOrderUsd: 1e3, maxDailyUsd: 3e3, marketHoursOnly: true, alertTypes: { sell: true, trim: true, buy: true, change: true, stop: true }, minAllocationPct: 0, browserNotifications: false, telegram: true, push: true }, lt = 150;
var Ee = ["BUY", "SELL_PARTIAL", "SELL_ALL"], _n = { BUY: "\u05E7\u05E0\u05D9\u05D9\u05D4", SELL_PARTIAL: "\u05DE\u05DB\u05D9\u05E8\u05D4 \u05D7\u05DC\u05E7\u05D9\u05EA", SELL_ALL: "\u05DE\u05DB\u05D9\u05E8\u05EA \u05DB\u05DC \u05D4\u05E4\u05D5\u05D6\u05D9\u05E6\u05D9\u05D4" }, q = (e) => Math.round(e * 100) / 100, se = (e) => Math.round(e * 1e4) / 1e4, B = (e) => e == null || e === "" || !Number.isFinite(Number(e)) ? null : Number(e), xe = (e) => String(e || "").trim().toUpperCase();
function On(e, t) {
  return (e && e.positions || []).find((r) => xe(r.ticker) === xe(t)) || null;
}
function Se(e) {
  let t = B(e.cashBalance) || 0, r = (e.positions || []).filter((l) => (B(l.shares) || 0) > 1e-9).map((l) => {
    let u = B(l.shares) || 0, a = B(l.avgPrice), c = B(l.currentPrice) ?? a, d = c != null ? q(u * c) : B(l.marketValue);
    return { ...l, shares: se(u), currentPrice: c, marketValue: d, unrealizedPnl: c != null && a != null ? q(u * (c - a)) : B(l.unrealizedPnl), unrealizedPnlPct: c != null && a ? q((c / a - 1) * 100) : B(l.unrealizedPnlPct) };
  }), s = r.reduce((l, u) => l + (u.marketValue || 0), 0) + t;
  return r.forEach((l) => {
    l.allocationPct = s ? q((l.marketValue || 0) / s * 100) : null;
  }), r.sort((l, u) => (u.marketValue || 0) - (l.marketValue || 0)), { ...e, positions: r, cashBalance: q(t), totalPortfolioValue: q(s) };
}
function ut(e, t) {
  let r = Ee.includes(t && t.type) ? t.type : null, i = xe(t && t.ticker), s = B(t && t.price), l = On(e, i), u = B(e && e.cashBalance) || 0, a = (w) => ({ ok: false, error: w, trade: { type: r, ticker: i, shares: B(t && t.shares), price: s } });
  if (!r) return a("\u05E1\u05D5\u05D2 \u05D4\u05E4\u05E2\u05D5\u05DC\u05D4 \u05DC\u05D0 \u05D1\u05E8\u05D5\u05E8 (\u05E7\u05E0\u05D9\u05D9\u05D4 \u05D0\u05D5 \u05DE\u05DB\u05D9\u05E8\u05D4).");
  if (!i) return a("\u05DC\u05D0 \u05D1\u05E8\u05D5\u05E8 \u05E2\u05DC \u05D0\u05D9\u05D6\u05D5 \u05DE\u05E0\u05D9\u05D4 \u05DE\u05D3\u05D5\u05D1\u05E8.");
  if (!(s > 0)) return a(`\u05D7\u05E1\u05E8 \u05DE\u05D7\u05D9\u05E8 \u05E2\u05D1\u05D5\u05E8 ${i}.`);
  if (r === "BUY") {
    let w = B(t.shares);
    if (!(w > 0)) return a(`\u05D7\u05E1\u05E8\u05D4 \u05DB\u05DE\u05D5\u05EA \u05DC\u05E7\u05E0\u05D9\u05D9\u05D4 \u05E9\u05DC ${i}.`);
    let k = l && B(l.shares) || 0, L = l ? B(l.avgPrice) : null, P = k + w, _ = k && L != null ? (k * L + w * s) / P : s, N = q(w * s), O = q(u - N);
    return { ok: true, warning: O < 0 ? "\u05D4\u05E7\u05E0\u05D9\u05D9\u05D4 \u05D2\u05D3\u05D5\u05DC\u05D4 \u05DE\u05D4\u05DE\u05D6\u05D5\u05DE\u05DF \u05E9\u05E8\u05E9\u05D5\u05DD \u05D1\u05EA\u05D9\u05E7." : null, trade: { type: r, ticker: i, shares: se(w), price: s }, before: { shares: k, avgPrice: L }, after: { shares: se(P), avgPrice: se(_) }, amount: N, cashBefore: q(u), cashAfter: O, realized: 0, isNew: !l, closes: false };
  }
  if (!l) return a(`${i} \u05DC\u05D0 \u05E0\u05DE\u05E6\u05D0\u05EA \u05D1\u05EA\u05D9\u05E7, \u05D0\u05D6 \u05D0\u05D9\u05DF \u05DE\u05D4 \u05DC\u05DE\u05DB\u05D5\u05E8.`);
  let c = B(l.shares) || 0, d = B(l.avgPrice), h = r === "SELL_ALL" ? c : B(t.shares);
  if (!(h > 0)) return a(`\u05D7\u05E1\u05E8\u05D4 \u05DB\u05DE\u05D5\u05EA \u05DC\u05DE\u05DB\u05D9\u05E8\u05D4 \u05E9\u05DC ${i}.`);
  if (h > c + 1e-9) return a(`\u05D1\u05EA\u05D9\u05E7 \u05D9\u05E9 ${se(c)} \u05DE\u05E0\u05D9\u05D5\u05EA ${i}, \u05D0\u05D9 \u05D0\u05E4\u05E9\u05E8 \u05DC\u05DE\u05DB\u05D5\u05E8 ${se(h)}.`);
  let m = Math.abs(c - h) < 1e-9, b = q(h * s);
  return { ok: true, warning: d == null ? "\u05D0\u05D9\u05DF \u05DE\u05D7\u05D9\u05E8 \u05E7\u05E0\u05D9\u05D9\u05D4 \u05DE\u05DE\u05D5\u05E6\u05E2, \u05D0\u05D6 \u05D4\u05E8\u05D5\u05D5\u05D7 \u05D4\u05DE\u05DE\u05D5\u05DE\u05E9 \u05DC\u05D0 \u05D7\u05D5\u05E9\u05D1." : null, trade: { type: m ? "SELL_ALL" : r, ticker: i, shares: se(h), price: s }, before: { shares: c, avgPrice: d }, after: { shares: m ? 0 : se(c - h), avgPrice: m ? null : d }, amount: b, cashBefore: q(u), cashAfter: q(u + b), realized: d != null ? q(h * (s - d)) : 0, isNew: false, closes: m };
}
function Dn(e, t, { at: r = (/* @__PURE__ */ new Date()).toISOString(), source: i = "chat" } = {}) {
  let s = { ...e, positions: (e.positions || []).map((a) => ({ ...a })) }, l = [], u = [];
  for (let a of t || []) {
    let c = ut(s, a);
    if (l.push(c), !c.ok) continue;
    let d = c.trade, h = On(s, d.ticker);
    d.type === "BUY" ? (h || (h = { ticker: d.ticker, companyName: a.companyName || d.ticker, shares: 0, avgPrice: d.price, currentPrice: d.price }, s.positions.push(h)), h.shares = c.after.shares, h.avgPrice = c.after.avgPrice, B(h.currentPrice) == null && (h.currentPrice = d.price)) : h.shares = c.after.shares, s.cashBalance = c.cashAfter, s.realizedPnl = q((B(s.realizedPnl) || 0) + c.realized), u.push({ at: r, source: i, type: d.type, ticker: d.ticker, shares: d.shares, price: d.price, amount: c.amount, realized: c.realized, note: a.note || "" }), s = Se(s);
  }
  return s.tradedAt = u.length ? r : s.tradedAt || null, { portfolio: Se(s), results: l, log: u };
}
var Nn = { type: "object", properties: { trades: { type: "array", items: { type: "object", properties: { type: { type: "string", enum: Ee }, ticker: { type: "string", description: "Symbol in uppercase, e.g. PLTR" }, shares: { type: ["number", "null"], description: "Number of shares; null if not said" }, price: { type: ["number", "null"], description: "Price per share in USD; null if not said" }, amount: { type: ["number", "null"], description: "Total money amount if the person gave money instead of shares; else null" } }, required: ["type", "ticker", "shares", "price", "amount"] } }, reply: { type: "string", description: "One short sentence in Hebrew: what you understood, or what is missing" } }, required: ["trades", "reply"] };
function Mn(e, t) {
  let r = new Map((t && t.positions || []).map((i) => [String(i.ticker).toUpperCase(), i]));
  return (e && e.positions || []).filter((i) => i && r.has(String(i.ticker).toUpperCase()) && i.action && i.action !== "HOLD").slice(0, 40).map((i) => `${String(i.ticker).toUpperCase()}: ${i.action}`).join("; ");
}
function $n(e, t, r = "") {
  return `You turn a person's message about their own stock trades (written in Hebrew, sometimes with English tickers) into structured trades.
Their portfolio now: ${(t && t.positions || []).map((s) => `${s.ticker} (${s.companyName || s.ticker}, ${s.shares} \u05DE\u05E0\u05D9\u05D5\u05EA, \u05DE\u05DE\u05D5\u05E6\u05E2 ${s.avgPrice}${/\.TA$/.test(s.ticker) ? " \u20AA" : ""})`).join("; ") || "\u05D4\u05EA\u05D9\u05E7 \u05E8\u05D9\u05E7"}.
Types: BUY = bought / added shares; SELL_PARTIAL = sold part of a position; SELL_ALL = sold the whole position ("\u05DE\u05DB\u05E8\u05EA\u05D9 \u05D4\u05DB\u05DC", "\u05D9\u05E6\u05D0\u05EA\u05D9 \u05DE").
Rules:
- One item per stock and action. Use the ticker symbol in uppercase. Two markets: US stocks (plain ticker, USD) and Tel Aviv stocks (symbol ending in .TA, e.g. LUMI.TA, POLI.TA, TEVA.TA, NICE.TA, ENLT.TA, ESLT.TA, prices in \u20AA).
- An Israeli company named in Hebrew, or a trade said to be in Tel Aviv ("\u05D1\u05D1\u05D5\u05E8\u05E1\u05D4 \u05D1\u05EA\u05DC \u05D0\u05D1\u05D9\u05D1", "\u05D1\u05EA"\u05D0", "\u05D1\u05E9\u05E7\u05DC\u05D9\u05DD"), gets its .TA symbol. If the portfolio already holds the stock, use the exact symbol it holds. Otherwise a company name maps to its US ticker.
- shares: the number of shares said. For SELL_ALL put null. If they gave a money amount instead of shares, put it in amount and shares null.
- price: the price per share they said, in the stock's own currency: USD for US stocks, shekels (\u20AA, not agorot) for .TA stocks; if they said agorot (\u05D0\u05D2\u05D5\u05E8\u05D5\u05EA) divide by 100. If they did not say a price, null (the server will use the live price).
${r ? `- The app's latest recommendations (already shown to the person): ${r}.
  When the message confirms them in general, without naming stocks ("\u05E2\u05E9\u05D9\u05EA\u05D9 \u05DC\u05E4\u05D9 \u05D4\u05D4\u05D5\u05E8\u05D0\u05D5\u05EA \u05E9\u05DC\u05DA", "\u05DE\u05DB\u05E8\u05EA\u05D9 \u05DE\u05D4 \u05E9\u05E6\u05E8\u05D9\u05DA", "\u05D1\u05D9\u05E6\u05E2\u05EA\u05D9 \u05D0\u05EA \u05D4\u05D4\u05DE\u05DC\u05E6\u05D5\u05EA"), turn the recommendations into trades from the portfolio above: TAKE_PROFIT or CUT_LOSS = SELL_ALL; TRIM = SELL_PARTIAL with shares = one third of the shares held (round to 4 decimals); ADD = no trade (the amount is unknown: say in reply that the amount bought is needed). "\u05DE\u05DB\u05E8\u05EA\u05D9 \u05DE\u05D4 \u05E9\u05E6\u05E8\u05D9\u05DA" covers only the sell recommendations. If they name some stocks ("\u05DE\u05DB\u05E8\u05EA\u05D9 \u05D0\u05EA AMD \u05DB\u05DE\u05D5 \u05E9\u05D0\u05DE\u05E8\u05EA"), use only those. price stays null. In reply, list what you understood so they can check it.
` : ""}- Never invent numbers. If the message is not about a trade, return an empty trades list.
- reply: one short natural Hebrew sentence that says what you understood or what is missing.
Message: """${String(e || "").slice(0, 600)}"""`;
}
function Cn(e) {
  return { trades: (Array.isArray(e && e.trades) ? e.trades : []).map((r) => ({ type: Ee.includes(r.type) ? r.type : null, ticker: xe(r.ticker), shares: B(r.shares), price: B(r.price), amount: B(r.amount) })).filter((r) => r.type && r.ticker).slice(0, 40), reply: String(e && e.reply || "").slice(0, 300) };
}
var Hr = { \u05D0\u05E0\u05D1\u05D9\u05D3\u05D9\u05D4: "NVDA", \u05E0\u05D1\u05D9\u05D3\u05D9\u05D4: "NVDA", \u05D0\u05D9\u05E0\u05D1\u05D9\u05D3\u05D9\u05D4: "NVDA", \u05D0\u05E4\u05DC: "AAPL", \u05D2\u05D5\u05D2\u05DC: "GOOGL", \u05D0\u05DC\u05E4\u05D1\u05D9\u05EA: "GOOGL", \u05DE\u05D9\u05E7\u05E8\u05D5\u05E1\u05D5\u05E4\u05D8: "MSFT", \u05DE\u05D9\u05D9\u05E7\u05E8\u05D5\u05E1\u05D5\u05E4\u05D8: "MSFT", \u05D0\u05DE\u05D6\u05D5\u05DF: "AMZN", \u05D8\u05E1\u05DC\u05D4: "TSLA", \u05DE\u05D8\u05D0: "META", \u05E4\u05D9\u05D9\u05E1\u05D1\u05D5\u05E7: "META", \u05E0\u05D8\u05E4\u05DC\u05D9\u05E7\u05E1: "NFLX", \u05E4\u05DC\u05E0\u05D8\u05D9\u05E8: "PLTR", \u05E4\u05DC\u05D0\u05E0\u05D8\u05D9\u05E8: "PLTR", \u05D0\u05D9\u05E0\u05D8\u05DC: "INTC", \u05D0\u05D5\u05E8\u05E7\u05DC: "ORCL", \u05D1\u05E8\u05D5\u05D3\u05E7\u05D5\u05DD: "AVGO", \u05DE\u05E8\u05D5\u05D5\u05DC: "MRVL", \u05D0\u05D3\u05D5\u05D1\u05D9: "ADBE", \u05E1\u05D9\u05D9\u05DC\u05E1\u05E4\u05D5\u05E8\u05E1: "CRM", \u05E7\u05D5\u05D5\u05D0\u05DC\u05E7\u05D5\u05DD: "QCOM", \u05DE\u05D9\u05E7\u05E8\u05D5\u05DF: "MU", \u05D3\u05DC: "DELL", \u05D0\u05E7\u05E1\u05D5\u05DF: "XOM", \u05E9\u05D1\u05E8\u05D5\u05DF: "CVX", "\u05E7\u05D5\u05E7\u05D4 \u05E7\u05D5\u05DC\u05D4": "KO", \u05E4\u05D9\u05D9\u05D6\u05E8: "PFE", \u05D3\u05D9\u05E1\u05E0\u05D9: "DIS", \u05D5\u05D9\u05D6\u05D4: "V", \u05DE\u05D0\u05E1\u05D8\u05E8\u05E7\u05D0\u05E8\u05D3: "MA", \u05D0\u05D5\u05D1\u05E8: "UBER", \u05E1\u05D5\u05DC\u05D0\u05E8\u05D0\u05D3\u05D2: "SEDG" }, Vr = /^(?:קניתי|קנינו|קנה|הוספתי|נכנסתי(?:\s+ל)?|רכשתי|bought|buy)$/i, Yr = /^(?:מכרתי|מכרנו|מכר|יצאתי(?:\s+מ)?|מימשתי|סגרתי|sold|sell)$/i, jr = /(?:^|\s|,|ו)(?=(?:קניתי|קנינו|הוספתי|נכנסתי|רכשתי|מכרתי|מכרנו|יצאתי|מימשתי|סגרתי)(?:\s|$))/;
function qr(e) {
  let t = String(e).replace(/,/g, "");
  return /^\d+(?:\.\d+)?$/.test(t) ? Number(t) : { \u05D0\u05D7\u05EA: 1, \u05D0\u05D7\u05D3: 1, \u05E9\u05EA\u05D9\u05D9\u05DD: 2, \u05E9\u05EA\u05D9: 2, \u05E9\u05E0\u05D9\u05D9\u05DD: 2, \u05E9\u05E0\u05D9: 2, \u05E9\u05DC\u05D5\u05E9: 3, \u05E9\u05DC\u05D5\u05E9\u05D4: 3, \u05D0\u05E8\u05D1\u05E2: 4, \u05D0\u05E8\u05D1\u05E2\u05D4: 4, \u05D7\u05DE\u05E9: 5, \u05D7\u05DE\u05D9\u05E9\u05D4: 5, \u05E2\u05E9\u05E8: 10, \u05E2\u05E9\u05E8\u05D4: 10 }[t] ?? null;
}
function Rn(e, t) {
  let r = e.replace(/[.,!?״"']/g, " ").split(/\s+/).filter(Boolean), i = (a) => a.replace(/^(?:ו|ב|ל|מ|ה|ש)(?=[א-ת]{2})/, "");
  for (let a of t) {
    let c = String(a.ticker).toUpperCase(), d = c.replace(/\.TA$/, "");
    if (r.some((h) => [c, d].includes(h.toUpperCase().replace(/^[מבל]-?/, "")))) return c;
  }
  let s = /^(?:בנק|קבוצה|קבוצת|מערכות|תעשיות|החזקות|השקעות|בע"?מ|מ"ר|inc|corp|ltd|holdings|group|technologies|technology|the)$/i;
  for (let a of t) if (String(a.companyName || "").replace(/[.,()"״]/g, " ").split(/\s+/).filter((d) => d.length >= 3 && !s.test(d)).some((d) => r.some((h) => i(h) === d || h.toLowerCase() === d.toLowerCase()))) return String(a.ticker).toUpperCase();
  let l = new Set(t.map((a) => String(a.ticker).toUpperCase())), u = { GOOGL: "GOOG", GOOG: "GOOGL", BRK: "BRK.B" };
  for (let a of r) {
    let c = Hr[i(a)];
    if (c) return !l.has(c) && l.has(u[c]) ? u[c] : c;
  }
  for (let a of r) {
    let c = a.match(/^[מבל]?-?([A-Za-z]{1,5}(?:\.TA)?)$/);
    if (c && /[A-Z]/.test(c[1])) return c[1].toUpperCase();
  }
  return null;
}
function Un(e, t) {
  let r = String(e || "").trim();
  if (!r || r.length > 300) return null;
  let i = t && t.positions || [], s = r.split(jr).map((c) => c.replace(/^\s*(?:,|וגם|ו)\s*/, "").trim()).filter(Boolean);
  if (!s.length || s.length > 6) return null;
  let l = [];
  for (let c of s) {
    let d = c.split(/\s+/)[0], h = Vr.test(d), m = Yr.test(d);
    if (!h && !m) return null;
    let b = Rn(c.slice(d.length), i);
    if (!b || /[א-ת]/.test(b)) return null;
    let k = c.slice(d.length), L = k.match(/(?:\sב-?\s?|במחיר\s|@\s?|בשער\s)(\d+(?:[.,]\d+)?)(?![\d.,])(?!\s*(?:\$|דולר|ש"?ח|שקל|₪|מניות|מניה|יח))/), P = k.match(/(?:ב-?\s?)?(\d[\d,]*(?:\.\d+)?)\s*(?:\$|דולר|ש"?ח|שקלים|שקל|₪)|(?:\$|₪)\s?(\d[\d,]*(?:\.\d+)?)/), _ = L ? Number(L[1].replace(",", ".")) : null, N = P ? Number(String(P[1] || P[2]).replace(/,/g, "")) : null, O = i.find((Ae) => String(Ae.ticker).toUpperCase() === b), R = h ? "BUY" : "SELL_PARTIAL", F = null;
    m && (/את\s+כל|(?:^|\s)(?:הכל|הכול)(?:\s|$)|כל\s+ה(?:מניות|פוזיציה|אחזקה)|את\s+כולן/.test(k) || /^יצאתי|^סגרתי/.test(d)) && (R = "SELL_ALL");
    let Z = k.match(/(חצי|רבע)\s+מני(?:ה|ות)/);
    Z && (F = Z[1] === "\u05D7\u05E6\u05D9" ? 0.5 : 0.25);
    let G = !Z && k.match(/חצי|שליש|רבע/);
    if (m && G && O && (R = "SELL_PARTIAL", F = Math.floor(Number(O.shares) / { \u05D7\u05E6\u05D9: 2, \u05E9\u05DC\u05D9\u05E9: 3, \u05E8\u05D1\u05E2: 4 }[G[0]] * 1e4) / 1e4), F == null && R !== "SELL_ALL") {
      let we = k.replace(L ? L[0] : "\xA7", " ").replace(P ? P[0] : "\xA7", " ").match(/(?:^|\s)(\d+(?:\.\d+)?|אחת|אחד|שתיים|שתי|שניים|שני|שלוש|שלושה|ארבע|ארבעה|חמש|חמישה|עשר|עשרה)(?=\s|$)/);
      if (F = we ? qr(we[1]) : null, F == null && N == null) return null;
    }
    if (R === "SELL_ALL" && !O) return null;
    l.push({ type: R, ticker: b, shares: R === "SELL_ALL" ? null : F, price: _, amount: F == null ? N : null });
  }
  if (!l.length) return null;
  let u = { BUY: "\u05E7\u05E0\u05D9\u05D9\u05D4", SELL_PARTIAL: "\u05DE\u05DB\u05D9\u05E8\u05D4", SELL_ALL: "\u05DE\u05DB\u05D9\u05E8\u05EA \u05D4\u05DB\u05DC" }, a = "\u05D4\u05D1\u05E0\u05EA\u05D9: " + l.map((c) => `${u[c.type]} ${c.shares != null ? c.shares + " " : c.amount != null ? c.amount + " \u05D1-" : ""}${c.ticker}${c.price ? " \u05D1-" + c.price : ""}`).join(", ") + ".";
  return { trades: l, reply: a, local: true };
}
var zr = /(?:עשיתי|ביצעתי|בוצע|ביצענו|עשינו|מכרתי|פעלתי)\s.*(?:המלצ|אמרת|הוראות|הנחי|שהצעת|שצריך|שביקשת)|^(?:בוצע|ביצעתי|עשיתי)(?:\s+(?:הכל|הכול|את\s+הכל|הכל\s+בוצע))?\s*[.!]?$/;
function Bn(e, t, r) {
  let i = String(e || "").trim();
  if (!zr.test(i)) return null;
  let s = new Map((r && r.positions || []).map((w) => [String(w.ticker).toUpperCase(), w]));
  if (Rn(i, [...s.values()])) return null;
  let l = /מכרתי|שצריך/.test(i), u = [], a = [];
  for (let w of t && t.positions || []) {
    let k = w && s.get(String(w.ticker).toUpperCase());
    k && (w.action === "TAKE_PROFIT" || w.action === "CUT_LOSS" ? u.push({ type: "SELL_ALL", ticker: k.ticker, shares: null, price: null, amount: null }) : w.action === "TRIM" ? u.push({ type: "SELL_PARTIAL", ticker: k.ticker, shares: Math.round(Number(k.shares) / 3 * 1e4) / 1e4, price: null, amount: null }) : w.action === "ADD" && !l && a.push(k.ticker));
  }
  if (!u.length && !a.length) return { trades: [], reply: "\u05DC\u05D0 \u05DE\u05E6\u05D0\u05EA\u05D9 \u05D4\u05DE\u05DC\u05E6\u05D5\u05EA \u05E4\u05EA\u05D5\u05D7\u05D5\u05EA \u05DC\u05D1\u05D9\u05E6\u05D5\u05E2. \u05DB\u05EA\u05D1\u05D5 \u05DE\u05D4 \u05E7\u05E0\u05D9\u05EA\u05DD \u05D0\u05D5 \u05DE\u05DB\u05E8\u05EA\u05DD, \u05DC\u05DE\u05E9\u05DC: \u05DE\u05DB\u05E8\u05EA\u05D9 \u05D0\u05EA \u05DB\u05DC AMD.", local: true };
  let c = u.map((w) => `${w.type === "SELL_ALL" ? "\u05DE\u05DB\u05D9\u05E8\u05EA \u05DB\u05DC" : "\u05DE\u05DB\u05D9\u05E8\u05EA \u05E9\u05DC\u05D9\u05E9"} ${w.ticker}`).join(", "), d = a.length ? ` \u05DC\u05D4\u05D5\u05E1\u05E4\u05D4 (${a.join(", ")}) \u05DB\u05EA\u05D1\u05D5 \u05DB\u05DE\u05D4 \u05E7\u05E0\u05D9\u05EA\u05DD.` : "", h = u.filter((w) => w.type === "SELL_ALL").length, m = u.length - h, b = u.length > 6 ? `\u05DC\u05E4\u05D9 \u05D4\u05D4\u05DE\u05DC\u05E6\u05D5\u05EA: ${u.length} \u05DE\u05DB\u05D9\u05E8\u05D5\u05EA (${h} \u05DE\u05DC\u05D0\u05D5\u05EA, ${m} \u05E9\u05DC \u05E9\u05DC\u05D9\u05E9). \u05D1\u05D3\u05E7\u05D5 \u05D0\u05EA \u05D4\u05E8\u05E9\u05D9\u05DE\u05D4 \u05D5\u05D0\u05E9\u05E8\u05D5.` : c ? `\u05DC\u05E4\u05D9 \u05D4\u05D4\u05DE\u05DC\u05E6\u05D5\u05EA: ${c}. \u05D1\u05D3\u05E7\u05D5 \u05D5\u05D0\u05E9\u05E8\u05D5.` : "";
  return { trades: u.slice(0, 40), reply: b + d, local: true };
}
var xn = ["BUY", "ADD", "HOLD", "TRIM", "TAKE_PROFIT", "CUT_LOSS"], He = [{ id: "synthesis", name: "Gemini \xB7 \u05E0\u05D9\u05EA\u05D5\u05D7 \u05DE\u05E9\u05D5\u05DC\u05D1" }, { id: "technical", name: "\u05D0\u05E0\u05DC\u05D9\u05E1\u05D8 \u05D8\u05DB\u05E0\u05D9 \u05D5\u05DE\u05D5\u05DE\u05E0\u05D8\u05D5\u05DD" }, { id: "risk", name: "\u05DE\u05E0\u05D4\u05DC \u05E1\u05D9\u05DB\u05D5\u05E0\u05D9\u05DD" }, { id: "market", name: "\u05E7\u05D5\u05E0\u05E6\u05E0\u05D6\u05D5\u05E1 \u05E9\u05D5\u05E7 \u05D5\u05DE\u05D2\u05DE\u05D4" }], x = (e) => e == null || !Number.isFinite(e) ? null : Math.round(e * 100) / 100;
function Fe(e, t) {
  return e.length < t ? null : e.slice(-t).reduce((i, s) => i + s, 0) / t;
}
function pt(e, t) {
  let r = 2 / (t + 1), i = [], s = null;
  return e.forEach((l, u) => {
    if (u < t - 1) {
      i.push(null);
      return;
    }
    s == null ? s = e.slice(0, t).reduce((a, c) => a + c, 0) / t : s = l * r + s * (1 - r), i.push(s);
  }), i;
}
function Gr(e, t = 14) {
  if (e.length <= t) return null;
  let r = 0, i = 0;
  for (let s = 1; s <= t; s++) {
    let l = e[s] - e[s - 1];
    l >= 0 ? r += l : i -= l;
  }
  r /= t, i /= t;
  for (let s = t + 1; s < e.length; s++) {
    let l = e[s] - e[s - 1];
    r = (r * (t - 1) + Math.max(l, 0)) / t, i = (i * (t - 1) + Math.max(-l, 0)) / t;
  }
  return i === 0 ? 100 : 100 - 100 / (1 + r / i);
}
function Kr(e) {
  if (e.length < 35) return null;
  let t = pt(e, 12), r = pt(e, 26), i = e.map((d, h) => t[h] != null && r[h] != null ? t[h] - r[h] : null).filter((d) => d != null), s = pt(i, 9), l = i[i.length - 1], u = s[s.length - 1], a = i[i.length - 2], c = s[s.length - 2];
  return { line: l, signal: u, hist: l - u, crossUp: a != null && c != null && a <= c && l > u, crossDown: a != null && c != null && a >= c && l < u };
}
function Fn(e) {
  let t = (e || []).filter((d) => Number.isFinite(d.c)), r = t.map((d) => d.c);
  if (!r.length) return null;
  let i = r[r.length - 1], s = (d) => r.length > d ? (i / r[r.length - 1 - d] - 1) * 100 : null, l = t.slice(-20), u = Kr(r), a = t.map((d) => d.v || 0), c = Fe(a, 20);
  return { price: x(i), sma20: x(Fe(r, 20)), sma50: x(Fe(r, 50)), sma200: x(Fe(r, 200)), rsi14: x(Gr(r, 14)), macd: u ? { line: x(u.line), signal: x(u.signal), hist: x(u.hist), crossUp: u.crossUp, crossDown: u.crossDown } : null, high20: x(Math.max(...l.map((d) => d.h))), low20: x(Math.min(...l.map((d) => d.l))), high52: x(Math.max(...t.slice(-252).map((d) => d.h))), low52: x(Math.min(...t.slice(-252).map((d) => d.l))), chg5d: x(s(5)), chg1m: x(s(21)), chg3m: x(s(63)), volRatio: c ? x((a[a.length - 1] || 0) / c) : null };
}
var Jr = { type: "object", properties: { action: { type: "string", enum: xn }, summary: { type: "string", description: "2 to 4 short sentences in natural Hebrew" }, stop: { type: ["number", "null"] }, target: { type: ["number", "null"] }, confidence: { type: "string", enum: ["low", "medium", "high"] } }, required: ["action", "summary", "stop", "target", "confidence"] }, Hn = { type: "object", properties: Object.fromEntries(He.map((e) => [e.id, Jr])), required: He.map((e) => e.id) };
function Vn(e, { search: t = false } = {}) {
  let { ticker: r, position: i, ind: s, portfolioTotal: l, cash: u, verdict: a, market: c } = e, d = i && i.shares > 0, h = a && a.trailingStop && s && s.price ? x((s.price - a.trailingStop) / s.price * 100) : null, m = /\.TA$/.test(r);
  return `You are four swing-trading analysts looking at ${r} for one private investor (holding period: days to a few weeks).
${m ? `This stock trades on the Tel Aviv Stock Exchange (TASE). Prices are in shekels (ILS). Measure it against the TA-35 and TA-125 indexes, the shekel/dollar rate and Israeli news, not the US market.
` : ""}Data (${m ? "ILS" : "USD"}):
- Indicators: ${JSON.stringify(s)}
- Position: ${d ? JSON.stringify({ shares: i.shares, avgPrice: i.avgPrice, value: i.marketValue, pnlPct: i.unrealizedPnlPct, portfolioPct: i.allocationPct }) : "not held"}
- Portfolio: total ${x(l)}, cash ${x(u)}
- Current plan from the daily scan: ${a ? JSON.stringify({ action: a.action, stop: a.trailingStop, target: a.target, verdict: a.verdict }) : "none"}${h != null ? ` (stop is ${h}% below price)` : ""}
- Market stance: ${c ? `${c.title}: ${c.text}` : "unknown"}
Answer as four separate views:
- technical: price vs SMA20/50/200, RSI14, MACD and crossovers, 20-day range and breakouts, volume.
- risk: position size (% of portfolio; over 25% is concentrated), distance to stop, loss so far, cash level. Stricter than the others.
- market: the broader trend and sentiment for this stock and its sector${m ? " on the Tel Aviv exchange (vs TA-35 / TA-125)" : ""}${t ? ", using Google Search for recent news, earnings dates and analyst views" : " (no live news available: say so)"}.
- synthesis: weigh the three and give the final call.
Actions: ${d ? "ADD (buy more), HOLD, TRIM (sell part), TAKE_PROFIT (sell all at a gain), CUT_LOSS (sell all at a loss)" : "BUY (new entry) or HOLD (wait)"}.
For each: action, summary (2-4 short sentences in natural Hebrew, no English except tickers and indicator names), stop and target prices (null if none; a stop must be below the price, a target above it), confidence.
Never invent numbers you were not given or did not look up. Decision support only, not a promise.`;
}
function Yn(e, t, r) {
  let i = {};
  for (let s of He) {
    let l = e && e[s.id] || {}, u = xn.includes(l.action) ? l.action : "HOLD";
    r && u === "BUY" && (u = "ADD"), !r && !["BUY", "HOLD"].includes(u) && (u = "HOLD");
    let a = Number.isFinite(l.stop) ? l.stop : null, c = Number.isFinite(l.target) ? l.target : null;
    t != null && a != null && a >= t && (a = null), t != null && c != null && c <= t && (c = null), i[s.id] = { id: s.id, name: s.name, action: u, summary: String(l.summary || "").slice(0, 600), stop: x(a), target: x(c), confidence: ["low", "medium", "high"].includes(l.confidence) ? l.confidence : "low" };
  }
  return He.map((s) => i[s.id]);
}
var qn = ["US", "IL"], dt = { US: "USD", IL: "ILS" }, Pe = "USDILS=X", Zr = 3.7;
function ve(e) {
  let t = String(e || "").trim().toUpperCase();
  return /\.TA$/.test(t) || /^\d{5,9}$/.test(t) ? "IL" : "US";
}
var Ie = (e) => e === "IL" ? "portfolioIL" : "portfolio", Ve = { \u05DC\u05D0\u05D5\u05DE\u05D9: "LUMI.TA", "\u05D1\u05E0\u05E7 \u05DC\u05D0\u05D5\u05DE\u05D9": "LUMI.TA", LEUMI: "LUMI.TA", \u05E4\u05D5\u05E2\u05DC\u05D9\u05DD: "POLI.TA", "\u05D1\u05E0\u05E7 \u05D4\u05E4\u05D5\u05E2\u05DC\u05D9\u05DD": "POLI.TA", HAPOALIM: "POLI.TA", \u05D3\u05D9\u05E1\u05E7\u05D5\u05E0\u05D8: "DSCT.TA", "\u05D1\u05E0\u05E7 \u05D3\u05D9\u05E1\u05E7\u05D5\u05E0\u05D8": "DSCT.TA", "\u05DE\u05D6\u05E8\u05D7\u05D9 \u05D8\u05E4\u05D7\u05D5\u05EA": "MZTF.TA", \u05DE\u05D6\u05E8\u05D7\u05D9: "MZTF.TA", \u05D4\u05D1\u05D9\u05E0\u05DC\u05D0\u05D5\u05DE\u05D9: "FIBI.TA", \u05D1\u05D9\u05E0\u05DC\u05D0\u05D5\u05DE\u05D9: "FIBI.TA", \u05D8\u05D1\u05E2: "TEVA.TA", TEVA: "TEVA.TA", \u05E0\u05D9\u05D9\u05E1: "NICE.TA", NICE: "NICE.TA", \u05D0\u05E0\u05DC\u05D9\u05D9\u05D8: "ENLT.TA", "\u05D0\u05E0\u05DC\u05D9\u05D9\u05D8 \u05D0\u05E0\u05E8\u05D2\u05D9\u05D4": "ENLT.TA", "\u05D0\u05DC\u05D1\u05D9\u05D8 \u05DE\u05E2\u05E8\u05DB\u05D5\u05EA": "ESLT.TA", \u05D0\u05DC\u05D1\u05D9\u05D8: "ESLT.TA", \u05D1\u05D6\u05E7: "BEZQ.TA", \u05DB\u05D9\u05DC: "ICL.TA", "\u05D0\u05D9\u05D9.\u05E1\u05D9.\u05D0\u05DC": "ICL.TA", ICL: "ICL.TA", \u05E0\u05D5\u05D1\u05D4: "NVMI.TA", '\u05D0\u05DC\u05D1\u05D9\u05D8 \u05DE\u05E2\u05E8\u05DB\u05D5\u05EA \u05D1\u05E2"\u05DE': "ESLT.TA", \u05D8\u05D0\u05D5\u05D0\u05E8: "TSEM.TA", \u05E2\u05D6\u05E8\u05D9\u05D0\u05DC\u05D9: "AZRG.TA", "\u05E2\u05D6\u05E8\u05D9\u05D0\u05DC\u05D9 \u05E7\u05D1\u05D5\u05E6\u05D4": "AZRG.TA", \u05D4\u05E4\u05E0\u05D9\u05E7\u05E1: "PHOE.TA", \u05D4\u05E8\u05D0\u05DC: "HARL.TA", "\u05D4\u05E8\u05D0\u05DC \u05D4\u05E9\u05E7\u05E2\u05D5\u05EA": "HARL.TA", \u05E9\u05D5\u05E4\u05E8\u05E1\u05DC: "SAE.TA", \u05E9\u05D8\u05E8\u05D0\u05D5\u05E1: "STRS.TA", "\u05D3\u05DC\u05E7 \u05E7\u05D1\u05D5\u05E6\u05D4": "DLEKG.TA", \u05D0\u05E8\u05D9\u05EA: "ARYT.TA", "\u05D0\u05E8\u05D9\u05EA \u05EA\u05E2\u05E9\u05D9\u05D5\u05EA": "ARYT.TA", ARIT: "ARYT.TA", ARYT: "ARYT.TA", \u05D0\u05D5\u05E8\u05DE\u05EA: "ORA.TA", "\u05D0\u05D5\u05E8\u05DE\u05EA \u05D8\u05DB\u05E0\u05D5": "ORA.TA", \u05DE\u05DC\u05D9\u05E1\u05E8\u05D5\u05DF: "MLSR.TA", \u05D0\u05DE\u05D5\u05EA: "AMOT.TA", \u05D1\u05D9\u05D2: "BIG.TA", "\u05E9\u05D9\u05DB\u05D5\u05DF \u05D5\u05D1\u05D9\u05E0\u05D5\u05D9": "SKBN.TA", "\u05D0\u05DC\u05D5\u05E0\u05D9 \u05D7\u05E5": "ALHE.TA", "\u05DE\u05E0\u05D5\u05E8\u05D4 \u05DE\u05D1\u05D8\u05D7\u05D9\u05DD": "MMHD.TA", "\u05DB\u05DC\u05DC \u05E2\u05E1\u05E7\u05D9 \u05D1\u05D9\u05D8\u05D5\u05D7": "CLIS.TA", "\u05D0\u05DC \u05E2\u05DC": "ELAL.TA", \u05E4\u05D6: "PZOL.TA", "\u05E4\u05D6 \u05E0\u05E4\u05D8": "PZOL.TA" }, Xr = /מחקה|תכלית|קסם|MTF|ETF|קרן|(?:^|\s)סל(?:\s|$)|\bסל\b/i, zn = /^TA-?\d+(\.TA)?$/;
function Gn({ ticker: e, companyName: t, securityNumber: r } = {}) {
  let i = String(e || "").trim().toUpperCase().replace(/^TASE:/, "");
  if (zn.test(i) && (i = ""), /^[A-Z][A-Z0-9]{0,9}\.TA$/.test(i)) return i;
  if (/^[A-Z][A-Z0-9]{0,9}$/.test(i) && i.length >= 2) return `${i}.TA`;
  let s = String(t || "").replace(/\s+/g, " ").trim(), l = String(r || e || "").replace(/\D/g, "");
  if (Xr.test(s) && l.length >= 5) return l;
  if (Ve[s]) return Ve[s];
  let u = Object.keys(Ve).filter((c) => c.length >= 3 && s.includes(c)).sort((c, d) => d.length - c.length)[0];
  if (u) return Ve[u];
  let a = String(r || e || "").replace(/\D/g, "");
  return a.length >= 5 ? a : i || null;
}
var Q = (e) => e == null || e === "" || !Number.isFinite(Number(e)) ? null : Number(e), J = (e) => Q(e) != null && Q(e) > 0;
function Qr(e) {
  let t = Q(e.shares), r = Q(e.marketValue), i = Q(e.unrealizedPnl), s = Q(e.unrealizedPnlPct), l = Q(e.currentPrice), u = Q(e.avgPrice), a = false, c = false;
  if (J(t) && J(r) && J(l)) {
    let h = t * l / r;
    h > 50 && h < 200 && (l /= 100, a = c = true);
  }
  if (!J(l) && J(t) && J(r) && (l = r / t), J(u) && J(l)) {
    let h = (w) => s != null ? Math.abs((l / w - 1) * 100 - s) : i != null && J(t) ? Math.abs(t * (l - w) - i) / Math.max(1, Math.abs(i)) : null, m = h(u), b = h(u / 100);
    (m != null ? b < m : c || u / l > 20) && (u /= 100, a = true);
  }
  let d = (h) => h == null ? h : Math.round(h * 1e6) / 1e6;
  return { position: { ...e, currentPrice: d(l) ?? e.currentPrice, avgPrice: d(u) ?? e.avgPrice }, fixed: a };
}
function Kn(e) {
  if (!e || !Array.isArray(e.positions)) return { book: e, changed: false };
  let t = false, r = e.positions.map((i) => {
    let s = i;
    if (s.ticker === "ARIT.TA" && (s = { ...s, ticker: "ARYT.TA" }, t = true), /[^\x20-\x7E]/.test(String(s.ticker || ""))) {
      let d = Gn({ companyName: s.companyName || String(s.ticker).replace(/\./g, " ") });
      d && /^[\x20-\x7E]+$/.test(d) && (s = { ...s, ticker: d }, t = true);
    }
    let l = Q(s.currentPrice), u = Q(s.avgPrice), a = Q(s.shares);
    if (!J(l) || !J(u) || u / l <= 20) return s;
    t = true;
    let c = u / 100;
    return { ...s, avgPrice: Math.round(c * 1e6) / 1e6, unrealizedPnl: J(a) ? Math.round(a * (l - c) * 100) / 100 : s.unrealizedPnl, unrealizedPnlPct: Math.round((l / c - 1) * 1e4) / 100 };
  });
  return { book: t ? { ...e, positions: r } : e, changed: t };
}
function ft(e, t) {
  let r = e && e[Pe];
  return r && r.price > 2 && r.price < 6 ? { rate: r.price, at: (/* @__PURE__ */ new Date()).toISOString(), live: true } : t && t.rate > 2 && t.rate < 6 ? { ...t, live: false } : { rate: Zr, at: null, live: false };
}
function jn(e, t, r, i) {
  let s = Number(e);
  return !Number.isFinite(s) || t === r ? s : t === "USD" && r === "ILS" ? s * i : t === "ILS" && r === "USD" ? s / i : s;
}
function Wr(e, t, r, i = "ILS") {
  let s = [[e, "US"], [t, "IL"]].filter(([L]) => L && Array.isArray(L.positions)), l = (L, P) => {
    let _ = L.currency || dt[P], N = L.positions.reduce((Z, G) => Z + (Number(G.marketValue) || 0), 0), O = L.positions.reduce((Z, G) => Z + (Number(G.shares) || 0) * (Number(G.avgPrice) || 0), 0), R = Number(L.cashBalance) || 0, F = (Z) => jn(Z, _, i, r);
    return { invested: F(N), cost: F(O), cash: F(R) };
  }, u = {};
  s.forEach(([L, P]) => {
    u[P] = l(L, P);
  });
  let a = (L) => Object.values(u).reduce((P, _) => P + _[L], 0), c = a("invested"), d = a("cost"), h = a("cash"), m = c + h, b = c - d, w = s.flatMap(([L, P]) => {
    let _ = L.currency || dt[P], N = jn(1, _, i, r);
    return L.positions.map((O) => {
      let R = Number(O.marketValue);
      return { ...O, market: P, nativeCurrency: _, fxMul: N, marketValue: Number.isFinite(R) ? Math.round(R * N * 100) / 100 : O.marketValue, unrealizedPnl: O.unrealizedPnl == null ? O.unrealizedPnl : Math.round(Number(O.unrealizedPnl) * N * 100) / 100, allocationPct: m && Number.isFinite(R) ? Math.round(R * N / m * 1e4) / 100 : null };
    });
  }).sort((L, P) => (P.marketValue || 0) - (L.marketValue || 0)), k = (L) => m ? Math.round(L / m * 1e3) / 10 : 0;
  return { combined: true, currency: i, fxRate: r, positions: w, cashBalance: Math.round(h * 100) / 100, totalPortfolioValue: Math.round(m * 100) / 100, totalPnl: Math.round(b * 100) / 100, totalPnlPct: d ? Math.round(b / d * 1e4) / 100 : null, split: { US: k(u.US ? u.US.invested : 0), IL: k(u.IL ? u.IL.invested : 0), cash: k(h) }, liveAt: [e && e.liveAt, t && t.liveAt].filter(Boolean).sort().pop() || null, liveCount: s.reduce((L, [P]) => L + (P.liveCount || 0), 0) };
}
function Jn(e) {
  let t = { US: [], IL: [] };
  return (e || []).forEach((r) => t[ve(r && r.ticker)].push(r)), t;
}
var Zn = `You are reading screenshots from an Israeli bank or broker app (Bank Leumi, Hapoalim, Discount, Mizrahi, IBI, Meitav, Excellence and similar) showing one person's holdings on the Tel Aviv Stock Exchange (\u05D1\u05D5\u05E8\u05E1\u05EA \u05EA\u05DC \u05D0\u05D1\u05D9\u05D1). The screens are in Hebrew, right to left.
Extract every holding row into "positions":
- ticker: the TASE English symbol if it is shown (e.g. LUMI, POLI, TEVA); otherwise the security number (\u05DE\u05E1\u05E4\u05E8 \u05E0\u05D9\u05D9\u05E8 / \u05DE\u05E1' \u05E0\u05D9"\u05E2, 6-8 digits); otherwise the Hebrew security name exactly as written.
- companyName: the Hebrew security name (\u05E9\u05DD \u05E0\u05D9\u05D9\u05E8), as written.
- shares: quantity (\u05DB\u05DE\u05D5\u05EA / \u05D9\u05EA\u05E8\u05D4 / \u05DB\u05DE\u05D5\u05EA \u05D9\u05D7\u05D9\u05D3\u05D5\u05EA).
- avgPrice: the cost basis per share (\u05E9\u05E2\u05E8 \u05E2\u05DC\u05D5\u05EA / \u05E9\u05E2\u05E8 \u05E7\u05E0\u05D9\u05D9\u05D4 \u05DE\u05DE\u05D5\u05E6\u05E2 / \u05DE\u05D7\u05D9\u05E8 \u05DE\u05DE\u05D5\u05E6\u05E2).
- currentPrice: the last price (\u05E9\u05E2\u05E8 \u05D0\u05D7\u05E8\u05D5\u05DF / \u05E9\u05E2\u05E8 \u05E0\u05D5\u05DB\u05D7\u05D9).
- marketValue: the holding value in shekels (\u05E9\u05D5\u05D5\u05D9 / \u05E9\u05D5\u05D5\u05D9 \u05E0\u05D5\u05DB\u05D7\u05D9 / \u05E9\u05D5\u05D5\u05D9 \u05D1\u05E9"\u05D7).
- unrealizedPnl / unrealizedPnlPct: profit or loss in shekels and in percent (\u05E8\u05D5\u05D5\u05D7/\u05D4\u05E4\u05E1\u05D3, \u05E9\u05D9\u05E0\u05D5\u05D9 \u05DE\u05E2\u05DC\u05D5\u05EA).
IMPORTANT, agorot: Israeli bank apps (Hapoalim, Leumi, Discount, Mizrahi\u2026) show BOTH share prices \u2014 \u05E9\u05E2\u05E8 \u05D0\u05D7\u05E8\u05D5\u05DF (last price) and \u05E9\u05E2\u05E8 \u05E2\u05DC\u05D5\u05EA / \u05E9\u05E2\u05E8 \u05E7\u05E0\u05D9\u05D9\u05D4 \u05DE\u05E9\u05D5\u05E7\u05DC\u05DC (buy price) \u2014 in AGOROT (100 agorot = 1 \u20AA), while \u05E9\u05D5\u05D5\u05D9 \u05D0\u05D7\u05D6\u05E7\u05D4 (value) and \u05E9\u05D9\u05E0\u05D5\u05D9 \u05DE\u05E2\u05DC\u05D5\u05EA \u20AA (P&L) are in SHEKELS. Example: Elbit, quantity 1, value 2,283.60, last price 228,360, buy price 162,610, P&L +657.50 (+40.43%). Copy every number exactly as shown (228360, 162610, 2283.6, 657.5, 40.43). Do NOT convert units yourself: the server checks quantity \xD7 price against the value and the P&L, and divides by 100.
- Always copy unrealizedPnl (\u05E9\u05D9\u05E0\u05D5\u05D9 \u05DE\u05E2\u05DC\u05D5\u05EA \u20AA) and unrealizedPnlPct (% \u05E9\u05D9\u05E0\u05D5\u05D9 \u05DE\u05E2\u05DC\u05D5\u05EA) when shown: the server uses them to check the buy price.
- A fund / ETF without an English symbol (e.g. "\u05E7\u05E1\u05DD ETF (4A) \u05D1\u05D9\u05D8\u05D5\u05D7 1146125"): ticker = its security number (1146125).
- Plain numbers only: no currency signs, no thousands separators. A loss is negative. Percentages as percent numbers.
- totalPortfolioValue: the total holdings value (\u05E1\u05D4"\u05DB \u05E9\u05D5\u05D5\u05D9 \u05EA\u05D9\u05E7) if shown, else null. cashBalance: cash in shekels (\u05D9\u05EA\u05E8\u05D4 \u05DB\u05E1\u05E4\u05D9\u05EA / \u05DE\u05D6\u05D5\u05DE\u05DF / \u05D9\u05EA\u05E8\u05EA \u05E2\u05D5"\u05E9 \u05D1\u05EA\u05D9\u05E7) if shown, else null.
- currency: ILS.
- warnings: real problems only (a cut-off row, an unreadable number, screenshots that disagree), each once, in short natural Hebrew. Do not warn about missing prices, cash or totals. Empty list if nothing is wrong.`;
function Xn(e) {
  if (!e || typeof e != "object") return e;
  let t = [], r = (Array.isArray(e.positions) ? e.positions : []).map((i) => {
    let { position: s, fixed: l } = Qr(i), u = Gn({ ticker: i.ticker, companyName: i.companyName });
    return l && t.push(`${i.companyName || i.ticker}: \u05D4\u05DE\u05D7\u05D9\u05E8\u05D9\u05DD \u05D4\u05D5\u05E4\u05D9\u05E2\u05D5 \u05D1\u05D0\u05D2\u05D5\u05E8\u05D5\u05EA \u05D5\u05D4\u05D5\u05DE\u05E8\u05D5 \u05DC\u05E9\u05E7\u05DC\u05D9\u05DD.`), u && u !== i.ticker && !/\.TA$/.test(u) && !/^\d+$/.test(u) && t.push(`${i.companyName || i.ticker}: \u05DC\u05D0 \u05E0\u05DE\u05E6\u05D0 \u05E1\u05D9\u05DE\u05D5\u05DC \u05D1\u05D5\u05E8\u05E1\u05D4, \u05E0\u05E9\u05DE\u05E8 \u05DC\u05E4\u05D9 \u05D4\u05E9\u05DD.`), { ...s, ticker: u || (zn.test(String(i.ticker || "").toUpperCase()) ? i.companyName : i.ticker), currency: "ILS" };
  });
  return { ...e, currency: "ILS", positions: r, warnings: [...e.warnings || [], ...t] };
}
var ht = (e) => ({ positions: [], cashBalance: 0, currency: dt[e], realizedPnl: 0 });
function Qn(e, t) {
  return { positions: [...e && e.positions || [], ...(t && t.positions || []).map((r) => ({ ...r, currency: "ILS" }))] };
}
function Wn(e, t, r) {
  if (!t || !t.positions || !t.positions.length) return e;
  if (!e || !e.positions || !e.positions.length) return t;
  let i = Wr(e, t, r, "USD"), s = t.positions.map((u) => ({ ...u, currency: "ILS", allocationPct: i.positions.find((a) => a.ticker === u.ticker)?.allocationPct ?? null })), l = e.positions.map((u) => ({ ...u, allocationPct: i.positions.find((a) => a.ticker === u.ticker)?.allocationPct ?? null }));
  return { ...e, currency: "USD", fxRate: r, positions: [...l, ...s], cashBalance: i.cashBalance, totalPortfolioValue: i.totalPortfolioValue };
}
function er(e = /* @__PURE__ */ new Date()) {
  let t = Object.fromEntries(new Intl.DateTimeFormat("en-US", { timeZone: "Asia/Jerusalem", weekday: "short", hour: "2-digit", minute: "2-digit", hour12: false }).formatToParts(e).map((s) => [s.type, s.value])), r = Number(t.hour) % 24 * 60 + Number(t.minute), i = t.weekday;
  return i === "Sat" || i === "Sun" ? false : r >= 599 && r < (i === "Fri" ? 830 : 1045);
}
function tr(e, t) {
  let r = Number(e), i = Number(t);
  if (!(r > 0) || !(i > 0)) return true;
  let s = i / r;
  return s < 4 && s > 0.25;
}
var nr = "6.12.0", mt = "gemini-flash-latest", rr = ["gemini-flash-lite-latest", "gemini-2.5-flash"], eo = "mailto:swingpulse@users.noreply.github.com", to = ["https://judazinger.github.io"], gt = (e = {}) => ({ ...ct, ...e || {}, alertTypes: { ...ct.alertTypes, ...e && e.alertTypes || {} } }), v = (e, t) => Object.assign(new Error(String(t || e).slice(0, 400)), { code: e }), _e = (e) => JSON.parse(JSON.stringify(e)), C = () => (/* @__PURE__ */ new Date()).toISOString(), no = (e) => new Promise((t) => setTimeout(t, e)), ro = 3e6, oo = 14e6, so = ["image/jpeg", "image/png", "image/webp"], io = /^https:\/\/([a-z0-9-]+\.)*(fcm\.googleapis\.com|push\.apple\.com|push\.services\.mozilla\.com|notify\.windows\.com|wns2?-[a-z0-9-]+\.notify\.windows\.com)\//;
function ao(e) {
  let t = String(e).trim().replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/, "");
  return JSON.parse(t);
}
function co() {
  return { state: { portfolio: null, portfolioIL: null, digest: null, settings: gt({}), alerts: [], meta: {}, orders: [], updatedAt: null }, demo: { portfolio: null, portfolioIL: null, zero: null, digest: null, orders: [], history: [], updatedAt: null }, secrets: {}, usage: { day: "", n: 0 }, push: [] };
}
function lo(e) {
  let t = co();
  e = e && typeof e == "object" ? e : {};
  let r = { state: { ...t.state, ...e.state || {} }, demo: { ...t.demo, ...e.demo || {} }, secrets: { ...e.secrets || {} }, usage: { ...t.usage, ...e.usage || {} }, push: Array.isArray(e.push) ? e.push : [] };
  return r.state.settings = gt(r.state.settings), r;
}
function or(e) {
  try {
    let t = JSON.parse(e.SUPABASE_SECRET_KEYS || "{}"), r = t.default || Object.values(t)[0];
    if (r) return String(r);
  } catch {
  }
  return e.SUPABASE_SERVICE_ROLE_KEY || "";
}
function sr(e, t = fetch) {
  let r = String(e.SUPABASE_URL || "").replace(/\/$/, ""), i = or(e), s = !/^sb_secret_/.test(i), l = (a) => ({ apikey: i, ...s ? { Authorization: `Bearer ${i}` } : {}, "Content-Type": "application/json", ...a || {} }), u = async (a, c = {}) => {
    let d = await t(`${r}/rest/v1/${a}`, { ...c, headers: l(c.headers), signal: AbortSignal.timeout(15e3) }), h = await d.text();
    if (!d.ok) throw v("storage", `storage ${d.status}: ${h.slice(0, 200)}`);
    return h ? JSON.parse(h) : null;
  };
  return { async user(a) {
    let c = await t(`${r}/auth/v1/user`, { headers: { apikey: i, Authorization: `Bearer ${a}` }, signal: AbortSignal.timeout(1e4) });
    if (!c.ok) return null;
    let d = await c.json().catch(() => null);
    return d && d.id ? { id: d.id, email: d.email || "" } : null;
  }, async load(a) {
    let c = await u(`sp_users?user_id=eq.${encodeURIComponent(a)}&select=db,rev`);
    return c && c[0] ? { db: c[0].db, rev: c[0].rev } : { db: null, rev: null };
  }, async save(a, c, d, h) {
    if (h == null) {
      let b = await u("sp_users?select=rev", { method: "POST", headers: { Prefer: "resolution=ignore-duplicates,return=representation" }, body: JSON.stringify({ user_id: a, email: c, db: d, rev: 1 }) });
      if (!b || !b.length) throw v("busy", "\u05D4\u05EA\u05D9\u05E7 \u05E2\u05D5\u05D3\u05DB\u05DF \u05D1\u05DE\u05E7\u05D1\u05D9\u05DC \u05DE\u05DE\u05E7\u05D5\u05DD \u05D0\u05D7\u05E8. \u05E0\u05E1\u05D5 \u05E9\u05D5\u05D1.");
      return 1;
    }
    let m = await u(`sp_users?user_id=eq.${encodeURIComponent(a)}&rev=eq.${h}&select=rev`, { method: "PATCH", headers: { Prefer: "return=representation" }, body: JSON.stringify({ db: d, rev: h + 1, email: c, updated_at: C() }) });
    if (!m || !m.length) throw v("busy", "\u05D4\u05EA\u05D9\u05E7 \u05E2\u05D5\u05D3\u05DB\u05DF \u05D1\u05DE\u05E7\u05D1\u05D9\u05DC \u05DE\u05DE\u05E7\u05D5\u05DD \u05D0\u05D7\u05E8. \u05E0\u05E1\u05D5 \u05E9\u05D5\u05D1.");
    return h + 1;
  }, async takeAi(a, c, d) {
    return u("rpc/sp_take_ai", { method: "POST", body: JSON.stringify({ p_user: a, p_limit: c, p_global: d }) });
  }, async aiUsed(a) {
    let c = await u(`sp_usage?user_id=eq.${encodeURIComponent(a)}&day=eq.${C().slice(0, 10)}&select=n`);
    return c && c[0] ? c[0].n : 0;
  }, async dueUsers(a) {
    return await u(`sp_users?select=user_id,email&order=ticked_at.asc.nullsfirst&limit=${a}`) || [];
  }, async markTicked(a) {
    await u(`sp_users?user_id=eq.${encodeURIComponent(a)}`, { method: "PATCH", body: JSON.stringify({ ticked_at: C() }) });
  }, async config(a) {
    let c = await u(`sp_config?key=eq.${encodeURIComponent(a)}&select=value`);
    return c && c[0] ? c[0].value : "";
  }, async setConfig(a, c) {
    await u("sp_config", { method: "POST", headers: { Prefer: "resolution=ignore-duplicates,return=minimal" }, body: JSON.stringify({ key: a, value: c }) });
  }, async pushOwner(a) {
    let c = await u(`sp_push?pk=eq.${encodeURIComponent(a)}&select=user_id`);
    return c && c[0] ? c[0].user_id : null;
  }, async addPush(a, c, d) {
    await u(`sp_push?user_id=eq.${encodeURIComponent(c)}&endpoint=eq.${encodeURIComponent(d)}`, { method: "DELETE" }), await u("sp_push", { method: "POST", headers: { Prefer: "return=minimal" }, body: JSON.stringify({ pk: a, user_id: c, endpoint: d }) });
  }, async deleteUser(a) {
    let c = encodeURIComponent(a);
    await u(`sp_push?user_id=eq.${c}`, { method: "DELETE" }), await u(`sp_usage?user_id=eq.${c}`, { method: "DELETE" }), await u(`sp_users?user_id=eq.${c}`, { method: "DELETE" });
    let d = await t(`${r}/auth/v1/admin/users/${c}`, { method: "DELETE", headers: l(), signal: AbortSignal.timeout(15e3) });
    if (!d.ok && d.status !== 404) throw v("storage", `auth delete ${d.status}`);
  }, async addRum(a, d) {
    await u("sp_rum", { method: "POST", headers: { Prefer: "return=minimal" }, body: JSON.stringify({ user_id: a, data: d }) });
  }, async rumList(a) {
    let c = await u(`sp_rum?user_id=eq.${encodeURIComponent(a)}&select=at,data&order=at.desc&limit=200`);
    return (c || []).map((x) => ({ at: x.at, ...x.data }));
  }, async removePush(a, c) {
    await u(`sp_push?user_id=eq.${encodeURIComponent(a)}${c ? `&endpoint=eq.${encodeURIComponent(c)}` : ""}`, { method: "DELETE" });
  } };
}
function rumClean(sample) {
  let o = sample && typeof sample == "object" ? sample : {}, num = (v) => (v = Number(v), Number.isFinite(v) && v >= 0 && v < 6e5 ? Math.round(v) : null);
  return { v: String(o.v || "").slice(0, 20), net: String(o.net || "").slice(0, 12), mem: num(o.mem), cpu: num(o.cpu), ttfb: num(o.ttfb), fcp: num(o.fcp), lcp: num(o.lcp), inp: num(o.inp),
    cls: Number.isFinite(Number(o.cls)) ? Math.round(Number(o.cls) * 1e3) / 1e3 : null, load: num(o.load), firstData: num(o.firstData),
    rpc: (Array.isArray(o.rpc) ? o.rpc : []).slice(0, 12).map((r) => String(r.fn || "").slice(0, 20) + ":" + num(r.ms)).join(" ") };
}
function rumStats(samples) {
  let pick = (k) => samples.map((s) => Number(s[k])).filter((v) => Number.isFinite(v) && (v > 0 || k === "cls" && v === 0)).sort((a, b) => a - b), q = (a, p) => a.length ? a[Math.min(a.length - 1, Math.floor(a.length * p))] : null, out = { n: samples.length, since: samples.length ? samples[samples.length - 1].at : null };
  for (let k of ["ttfb", "fcp", "lcp", "inp", "cls", "load", "firstData"]) { let a = pick(k); out[k] = { p50: q(a, 0.5), p75: q(a, 0.75) }; }
  let by = {};
  for (let s of samples) for (let x of String(s.rpc || "").split(" ")) { let m = x.match(/^(\w+):(\d+)$/); m && (by[m[1]] = by[m[1]] || []).push(Number(m[2])); }
  return out.rpc = Object.keys(by).map((fn) => { let a = by[fn].sort((x, y) => x - y); return { fn, n: a.length, p50: q(a, 0.5), p75: q(a, 0.75) }; }).sort((a, b) => b.p50 - a.p50).slice(0, 10), out;
}
function ir({ env: e = {}, store: t, fetchImpl: r = fetch, crypto: i }) {
  let s = String(e.ALLOWED_ORIGINS || "").split(",").map((n) => n.trim()).filter(Boolean), l = s.length ? s : to, u = Number(e.AI_DAILY_LIMIT) > 0 ? Number(e.AI_DAILY_LIMIT) : 30, a = Number(e.AI_GLOBAL_DAILY_LIMIT) > 0 ? Number(e.AI_GLOBAL_DAILY_LIMIT) : 800, c = e.ENABLE_SEARCH !== "false", d = /* @__PURE__ */ new Map(), h = /* @__PURE__ */ new Map(), m = (n) => Array.from(i.randomBytes(n)), b = (n) => Array.from(i.createHash("sha256").update(Uint8Array.from(n.map((o) => o & 255))).digest());
  async function w(n) {
    if (!n || n.length > 4096) return null;
    let o = h.get(n);
    if (o && Date.now() - o.at < 6e4) return o.user;
    let p = await t.user(n);
    return p && (h.set(n, { at: Date.now(), user: p }), h.size > 500 && h.delete(h.keys().next().value)), p;
  }
  async function k(n, o = /* @__PURE__ */ new Map(), p = Date.now() + 14e4) {
    let { db: f, rev: S } = await t.load(n.id);
    return { user: n, db: lo(f), rev: S, dirty: S == null, touched: /* @__PURE__ */ new Set(), memo: o, outbox: [], deadline: p };
  }
  async function L(n) {
    if (n.dirty) {
      if (JSON.stringify(n.db).length > ro) throw v("too_big", "\u05D4\u05EA\u05D9\u05E7 \u05D2\u05D3\u05D5\u05DC \u05DE\u05D3\u05D9 \u05DC\u05E9\u05DE\u05D9\u05E8\u05D4.");
      n.rev = await t.save(n.user.id, n.user.email, n.db, n.rev), n.dirty = false, n.touched.clear();
    }
  }
  async function P(n, o, { deadline: p } = {}) {
    let f = /* @__PURE__ */ new Map();
    for (let S = 0; ; S++) {
      let g = await k(n, f, p);
      try {
        let y = await o(g);
        await L(g);
        for (let A of g.outbox) try {
          await A();
        } catch (T) {
          console.warn("notify: " + N(g, String(T.message || T)));
        }
        return y;
      } catch (y) {
        if (y.code === "busy" && S < 3) continue;
        throw y.ctx = g, y;
      }
    }
  }
  let _ = (n, ...o) => {
    o.forEach((p) => n.touched.add(p)), n.dirty = true;
  }, N = (n, o) => ([e.GEMINI_API_KEY, or(e), e.SUPABASE_SERVICE_ROLE_KEY, n && n.db.secrets.GEMINI_API_KEY, n && n.db.secrets.TELEGRAM_BOT_TOKEN].forEach((p) => {
    p && p.length >= 8 && (o = o.split(p).join("***"));
  }), o.replace(/AIza[0-9A-Za-z_\-]{20,}/g, "***").replace(/bot\d{5,}:[A-Za-z0-9_\-]{20,}/g, "bot***")), O = (n, o) => {
    let p = n.db.state;
    for (let f of ["portfolio", "portfolioIL", "digest", "settings", "alerts", "meta", "orders", "track", "plan"]) {
      if (!(f in o)) continue;
      let S = o[f];
      f === "settings" && (S = gt(S)), f === "alerts" && Array.isArray(S) && S.length > lt && (S = S.slice(0, lt)), p[f] = S, _(n, "state." + f);
    }
    return p.updatedAt = C(), _(n, "state.updatedAt"), p;
  }, R = (n, o) => {
    for (let p of ["portfolio", "portfolioIL", "zero", "digest", "orders", "history"]) p in o && (n.db.demo[p] = o[p], _(n, "demo." + p));
    return n.db.demo.updatedAt = C(), _(n, "demo.updatedAt"), n.db.demo;
  }, F = (n) => {
    let o = _e(n.db.demo);
    return o.zero || (o.history = []), o;
  }, Z = (n, o) => {
    let p = o.map((f) => ({ at: f.at, action: _n[f.type] || f.type, ticker: f.ticker || "", shares: f.shares ?? "", price: f.price ?? "", amount: f.amount ?? "", realized: f.realized ?? "", source: f.source || "", note: f.note || "" }));
    n.db.demo.history = p.reverse().concat(n.db.demo.history || []).slice(0, 200), _(n, "demo.history");
  };
  async function G(n, o, { json: p = false, light: f = false, metered: S = false, deadline: g = 0, fast: y = false } = {}) {
    let A = g ? Math.min(n.deadline, g) : n.deadline, T = JSON.stringify(o).length < 2e5 ? JSON.stringify(o) : null;
    if (T && n.memo.has(T)) return n.memo.get(T);
    let I = n.db.secrets.GEMINI_API_KEY, E = I || e.GEMINI_API_KEY;
    if (!E) throw v("gemini_no_key", "\u05D7\u05E1\u05E8 \u05DE\u05E4\u05EA\u05D7 Gemini. \u05D4\u05D5\u05E1\u05D9\u05E4\u05D5 \u05DE\u05E4\u05EA\u05D7 \u05D1\u05D4\u05D2\u05D3\u05E8\u05D5\u05EA.");
    let U = "metered:" + (T || Math.random());
    if (!I && !S && !n.memo.has(U)) {
      let W = await t.takeAi(n.user.id, u, a);
      if (W === -1) throw v("quota", "\u05D4\u05E9\u05D9\u05E8\u05D5\u05EA \u05D4\u05D2\u05D9\u05E2 \u05DC\u05DE\u05DB\u05E1\u05EA \u05D4-AI \u05D4\u05D9\u05D5\u05DE\u05D9\u05EA. \u05DE\u05D7\u05E8 \u05D6\u05D4 \u05DE\u05EA\u05D0\u05E4\u05E1, \u05D0\u05D5 \u05DE\u05D5\u05E1\u05D9\u05E4\u05D9\u05DD \u05DE\u05E4\u05EA\u05D7 Gemini \u05D0\u05D9\u05E9\u05D9 \u05D1\u05D4\u05D2\u05D3\u05E8\u05D5\u05EA.");
      if (W == null) throw v("quota", `\u05D4\u05D2\u05E2\u05EA\u05DD \u05DC\u05DE\u05DB\u05E1\u05D4 \u05D4\u05D9\u05D5\u05DE\u05D9\u05EA (${u} \u05E4\u05E2\u05D5\u05DC\u05D5\u05EA AI). \u05DE\u05D7\u05E8 \u05D6\u05D4 \u05DE\u05EA\u05D0\u05E4\u05E1, \u05D0\u05D5 \u05DE\u05D5\u05E1\u05D9\u05E4\u05D9\u05DD \u05DE\u05E4\u05EA\u05D7 Gemini \u05D0\u05D9\u05E9\u05D9 \u05D1\u05D4\u05D2\u05D3\u05E8\u05D5\u05EA.`);
      n.memo.set(U, true);
    }
    let H = e.GEMINI_MODEL || mt, V = y ? ["gemini-flash-lite-latest", H] : [H, ...rr.filter((W) => W !== H)].slice(0, f ? 2 : 3), de = f || y ? 1 : 3, ne = null;
    for (let W of V) for (let z = 1; z <= de; z++) {
      let Dt = A - Date.now();
      if (Dt < (y ? 6e3 : 8e3)) throw ne || v("timeout", "\u05E0\u05D2\u05DE\u05E8 \u05D4\u05D6\u05DE\u05DF \u05DC\u05E0\u05D9\u05EA\u05D5\u05D7. \u05E0\u05E1\u05D5 \u05E9\u05D5\u05D1.");
      let re = 0, fe = null, Ue = "";
      try {
        let K = await r(`https://generativelanguage.googleapis.com/v1beta/models/${W}:generateContent`, { method: "POST", headers: { "Content-Type": "application/json", "x-goog-api-key": E }, body: JSON.stringify(o), signal: AbortSignal.timeout(Math.min(6e4, Dt - 5e3)) });
        re = K.status, Ue = await K.text();
        try {
          fe = JSON.parse(Ue);
        } catch {
        }
      } catch (K) {
        re = 503, Ue = String(K.message || K);
      }
      if (re === 200 && fe) {
        let K = (fe.candidates || [])[0] || {}, Je = (K.content && K.content.parts || []).map((gr) => gr.text || "").join("");
        if (!Je || K.finishReason && K.finishReason !== "STOP") {
          ne = v("gemini_failed", `\u05EA\u05E9\u05D5\u05D1\u05D4 \u05D7\u05DC\u05E7\u05D9\u05EA \u05DE-Gemini (${K.finishReason || "empty"})`);
          break;
        }
        let Ze = { text: Je, model: W, grounding: K.groundingMetadata || null };
        if (p) try {
          Ze.data = ao(Je);
        } catch {
          ne = v("gemini_failed", "Gemini \u05D4\u05D7\u05D6\u05D9\u05E8 \u05EA\u05E9\u05D5\u05D1\u05D4 \u05DC\u05D0 \u05EA\u05E7\u05D9\u05E0\u05D4");
          break;
        }
        return T && n.memo.set(T, Ze), Ze;
      }
      let he = fe && fe.error && fe.error.message || Ue.slice(0, 300);
      if (re === 401 || re === 403 || /API key/i.test(he)) throw v("gemini_auth", he);
      if (re === 400 || re === 404) {
        ne = v("gemini_failed", he);
        break;
      }
      if (![429, 500, 502, 503, 504].includes(re)) throw v("gemini_failed", he);
      if (ne = v("gemini_busy", he), /per ?day|daily/i.test(he)) break;
      z < de && await no(1200 * 2 ** (z - 1));
    }
    throw ne || v("gemini_failed", "unknown");
  }
  let Ae = (n, o) => {
    let p = /* @__PURE__ */ new Set();
    return (n && n.groundingChunks || []).filter((f) => f.web && f.web.uri && !p.has(f.web.uri) && p.add(f.web.uri)).slice(0, o).map((f) => ({ title: f.web.title || f.web.uri, url: f.web.uri }));
  };
  async function we(n, o, p = {}) {
    try {
      return { r: await G(n, o(c), { json: true, ...p }), used: c };
    } catch (f) {
      if (!c || ["gemini_auth", "gemini_no_key", "quota", "timeout"].includes(f.code)) throw f;
      return { r: await G(n, o(false), { json: true, ...p, metered: true }), used: false };
    }
  }
  // quotes fetched in the last 45 seconds are reused (in-memory cache of this function instance)
  let qCache = /* @__PURE__ */ new Map();
  async function ie(n) {
    let list = [...new Set((n || []).slice(0, 80).map((x) => String(x).trim().toUpperCase()).filter(Boolean))], now = Date.now(), quotes = {}, need = [];
    for (let x of list) { let h = qCache.get(x); h && now - h.at < 45e3 ? quotes[x] = h.q : need.push(x); }
    let o = need.length ? await zt(need) : { quotes: {}, failed: [] };
    for (let x in o.quotes) { quotes[x] = o.quotes[x]; qCache.set(x, { at: now, q: o.quotes[x] }); }
    if (qCache.size > 2e3) qCache = new Map([...qCache].slice(-1e3));
    return { quotes, failed: o.failed, at: C() };
  }
  async function Ye(n, o) {
    let p = await ie([...(n || []).slice(0, 79), Pe]), f = ft(p.quotes, o);
    return delete p.quotes[Pe], { ...p, failed: (p.failed || []).filter((S) => S.ticker !== Pe), fx: f };
  }
  let le = (n) => [...(n.portfolio || {}).positions || [], ...(n.portfolioIL || {}).positions || []].map((o) => o.ticker), je = (n, o) => ({ positions: [...n && n.positions || [], ...o && o.positions || []] }), qe = (n, o) => ({ ...n.portfolio ? { portfolio: ze(n.portfolio, o.quotes, o.at) } : {}, ...n.portfolioIL ? { portfolioIL: ze(n.portfolioIL, o.quotes, o.at) } : {} });
  function ze(n, o, p) {
    let f = 0, S = n.positions.map((y) => {
      let A = o[String(y.ticker).toUpperCase()];
      if (!A || !(A.price > 0) || !qt(y.currency || n.currency, A.currency) || !tr(y.currentPrice, A.price)) return y;
      f++;
      let T = Number(y.shares) || 0, I = Number(y.avgPrice) || 0;
      return { ...y, currentPrice: A.price, marketValue: T ? Math.round(T * A.price * 100) / 100 : y.marketValue, unrealizedPnlPct: I ? Math.round((A.price / I - 1) * 1e4) / 100 : y.unrealizedPnlPct, live: A };
    }), g = S.reduce((y, A) => y + (Number(A.marketValue) || 0), 0) + (Number(n.cashBalance) || 0);
    return S.forEach((y) => {
      y.allocationPct = g ? Math.round((Number(y.marketValue) || 0) / g * 1e4) / 100 : y.allocationPct;
    }), S.sort((y, A) => (A.marketValue || 0) - (y.marketValue || 0)), { ...n, positions: S, totalPortfolioValue: f ? Math.round(g * 100) / 100 : n.totalPortfolioValue, blinkReportedTotal: n.blinkReportedTotal ?? n.totalPortfolioValue ?? null, liveAt: f ? p : n.liveAt, liveCount: f };
  }
  function yt(n, o) {
    let p = {};
    return (o.positions || []).forEach((f) => {
      f.live && (p[String(f.ticker).toUpperCase()] = f.live);
    }), Object.keys(p).length ? ze(n, p, o.liveAt || C()) : n;
  }
  let Oe = (n) => !!(n.db.secrets.TELEGRAM_BOT_TOKEN && n.db.secrets.TELEGRAM_CHAT_ID);
  async function St(n, o) {
    if (!Oe(n) || !/^\d{5,}:[A-Za-z0-9_-]{30,}$/.test(n.db.secrets.TELEGRAM_BOT_TOKEN)) return false;
    try {
      return (await r(`https://api.telegram.org/bot${n.db.secrets.TELEGRAM_BOT_TOKEN}/sendMessage`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ chat_id: n.db.secrets.TELEGRAM_CHAT_ID, text: String(o).slice(0, 4e3), disable_web_page_preview: true }), signal: AbortSignal.timeout(1e4) })).ok;
    } catch (p) {
      return console.warn("telegram: " + N(n, String(p.message || p))), false;
    }
  }
  async function At() {
    let n = await t.config("vapid");
    return n ? JSON.parse(n) : (await t.setConfig("vapid", JSON.stringify(vn(m))), JSON.parse(await t.config("vapid")));
  }
  async function wt(n) {
    let o = n.db.push || [];
    if (!o.length) return { sent: 0, subs: 0 };
    let p = await At(), f = 0, S = [];
    for (let g of o) {
      let y = 0;
      try {
        y = (await r(g.endpoint, { method: "POST", headers: In(g.endpoint, p, eo, b, m), body: "", signal: AbortSignal.timeout(1e4) })).status;
      } catch {
        y = 0;
      }
      y === 404 || y === 410 || (S.push(g), y >= 200 && y < 300 && f++);
    }
    return S.length !== o.length && (n.db.push = S, _(n, "push")), { sent: f, subs: S.length };
  }
  function De(n, o) {
    o.length && n.outbox.push(() => cr(n, o));
  }
  async function cr(n, o) {
    let p = n.db.state.settings;
    if (p.push !== false) try {
      await wt(n);
    } catch (S) {
      console.warn("push: " + S.message);
    }
    if (!Oe(n) || p.telegram === false) return;
    let f = o.slice(0, 10).map(it).join(`

`) + (o.length > 10 ? `

\u2026\u05D5\u05E2\u05D5\u05D3 ${o.length - 10}` : "");
    await St(n, `SwingPulse

` + f);
  }
  async function bt(n, o, p = {}, f = null) {
    let S = Date.now(), g = { portfolio: o, portfolioIL: f }, y = 0, A = ft(null, (n.db.state.meta || {}).fx).rate, T = null;
    try {
      let V = await Ye([...le(g), "SPY"], (n.db.state.meta || {}).fx);
      A = V.fx.rate, T = V.quotes["SPY"] && V.quotes["SPY"].price, le(g).includes("SPY") || delete V.quotes["SPY"], y = Object.keys(V.quotes).length, y && (g = { ...g, ...qe(g, V) });
    } catch (V) {
      console.warn("digest quotes: " + V.message);
    }
    let I = Wn(g.portfolio, g.portfolioIL, A), { r: E, used: U } = await we(n, (V) => ({ contents: [{ role: "user", parts: [{ text: Ut(I, { search: V, strategy: n.db.state.settings.strategy }) }] }], generationConfig: { responseMimeType: "application/json", responseJsonSchema: Rt }, ...V ? { tools: [{ google_search: {} }] } : {} }), p), H = Bt(E.data, I);
    return H.sources = Ae(E.grounding, 12), H.meta = { model: E.model, strategy: n.db.state.settings.strategy || "swing", liveData: U, livePrices: y, ms: Date.now() - S, at: C() }, { digest: H, portfolio: g.portfolio, portfolioIL: g.portfolioIL, bench: T };
  }
  let kt = (n, o) => {
    try {
      return Xt(n.track, o.digest, Wt(o.portfolio, o.portfolioIL), o.bench, o.digest.meta.at);
    } catch (p) {
      return console.warn("track: " + p.message), n.track || [];
    }
  }, ue = (n) => {
    if (n === "live" || n === "demo") return n;
    throw v("bad_mode", "\u05D7\u05E1\u05E8 \u05DE\u05E6\u05D1 (live / demo). \u05E9\u05D5\u05DD \u05D3\u05D1\u05E8 \u05DC\u05D0 \u05E2\u05D5\u05D3\u05DB\u05DF.");
  };
  function Tt(n, o) {
    if (ue(o) === "demo") {
      if (!n.db.demo.zero) throw v("no_demo", "\u05DE\u05E6\u05D1 \u05D4\u05D3\u05DE\u05D5 \u05E2\u05D5\u05D3 \u05DC\u05D0 \u05D4\u05EA\u05D7\u05D9\u05DC.");
      return n.db.demo;
    }
    return n.db.state;
  }
  let lr = (n, o, p = "US") => Tt(n, o)[Ie(p)] || ht(p);
  function Ge(n, o, p) {
    let f = Jn(o), S = {}, g = [], y = [];
    for (let A of qn) {
      if (!f[A].length) continue;
      let T = Dn(n[Ie(A)] || ht(A), f[A], { source: p });
      g = g.concat(T.results), y = y.concat(T.log), T.log.length && (S[Ie(A)] = T.portfolio);
    }
    return { patch: S, results: g, log: y };
  }
  function Ke(n, o, p, f) {
    if (p = ue(p), !Array.isArray(o) || !o.length) throw v("bad_request", "\u05D0\u05D9\u05DF \u05E4\u05E2\u05D5\u05DC\u05D5\u05EA \u05DC\u05D1\u05D9\u05E6\u05D5\u05E2");
    if (p === "demo") {
      if (!n.db.demo.zero) throw v("no_demo", "\u05DE\u05E6\u05D1 \u05D4\u05D3\u05DE\u05D5 \u05E2\u05D5\u05D3 \u05DC\u05D0 \u05D4\u05EA\u05D7\u05D9\u05DC.");
      let A = Ge(n.db.demo, o, f || "chat");
      if (!A.log.length) throw v("trade_failed", A.results.map((T) => T.error).filter(Boolean).join(" "));
      return R(n, A.patch), Z(n, A.log), { mode: "demo", results: A.results, log: A.log, demo: F(n) };
    }
    let S = n.db.state;
    if (!S.portfolio && !S.portfolioIL) throw v("no_positions", "\u05D0\u05D9\u05DF \u05EA\u05D9\u05E7 \u05D0\u05DE\u05D9\u05EA\u05D9. \u05E7\u05D5\u05D3\u05DD \u05DE\u05D9\u05D9\u05D1\u05D0\u05D9\u05DD \u05DE\u05E6\u05D9\u05DC\u05D5\u05DE\u05D9 \u05DE\u05E1\u05DA.");
    let g = Ge(S, o, f || "chat");
    if (!g.log.length) throw v("trade_failed", g.results.map((A) => A.error).filter(Boolean).join(" "));
    let y = O(n, { ...g.patch, meta: { ...S.meta, trades: g.log.concat(S.meta && S.meta.trades || []).slice(0, 100) } });
    return { mode: "live", results: g.results, log: g.log, portfolio: y.portfolio, portfolioIL: y.portfolioIL, updatedAt: y.updatedAt };
  }
  let pe = (n, o) => (o === "demo" ? n.db.demo.orders : n.db.state.orders) || [];
  function Lt(n, o, p) {
    return o = ue(o), p = p.filter((f) => f.status === "open" || f.status === "triggered" || Date.now() - new Date(f.doneAt || f.at).getTime() < 7 * 864e5).slice(-50), o === "demo" ? R(n, { orders: p }) : O(n, { orders: p }), p;
  }
  let Ne = (n, o, p, f) => Lt(n, o, pe(n, o).map((S) => S.id === p ? { ...S, ...f } : S));
  function ur(n) {
    n = n || {};
    let o = { type: String(n.type || ""), ticker: String(n.ticker || "").trim().toUpperCase(), shares: Number(n.shares), price: Number(n.price), orderType: n.orderType === "LIMIT" ? "LIMIT" : "MARKET" };
    if (!Ee.includes(o.type)) throw v("bad_request", "\u05E1\u05D5\u05D2 \u05E4\u05E2\u05D5\u05DC\u05D4 \u05DC\u05D0 \u05DE\u05D5\u05DB\u05E8");
    if (!/^[A-Z0-9.\-]{1,12}$/.test(o.ticker)) throw v("bad_request", "\u05E1\u05D9\u05DE\u05D5\u05DC \u05DE\u05E0\u05D9\u05D4 \u05DC\u05D0 \u05EA\u05E7\u05D9\u05DF");
    if (!(o.price > 0)) throw v("bad_request", "\u05DE\u05D7\u05D9\u05E8 \u05DC\u05D0 \u05EA\u05E7\u05D9\u05DF");
    if (o.type !== "SELL_ALL" && !(o.shares > 0)) throw v("bad_request", "\u05DB\u05DE\u05D5\u05EA \u05DC\u05D0 \u05EA\u05E7\u05D9\u05E0\u05D4");
    return o;
  }
  function Et(n, o, p, f) {
    p = ue(p);
    let S = pe(n, p).find((A) => A.id === String(o));
    if (!S || S.status !== "open" && S.status !== "triggered") throw v("bad_request", "\u05D4\u05E4\u05E7\u05D5\u05D3\u05D4 \u05DC\u05D0 \u05E4\u05EA\u05D5\u05D7\u05D4");
    let g = Number(f) > 0 ? Number(f) : S.limit, y = Ke(n, [{ type: S.type, ticker: S.ticker, shares: S.shares, price: g }], p, "\u05DC\u05D9\u05DE\u05D9\u05D8");
    return y.orders = Ne(n, p, S.id, { status: "filled", price: g, doneAt: C() }), p === "demo" && (y.demo = F(n)), y;
  }
  async function pr(n) {
    let o = { live: pe(n, "live"), demo: pe(n, "demo") }, p = /* @__PURE__ */ new Set();
    if (Object.values(o).forEach((S) => S.forEach((g) => {
      g.status === "open" && p.add(g.ticker);
    })), !p.size) return;
    let f = (await ie([...p])).quotes;
    for (let S of ["live", "demo"]) for (let g of o[S]) {
      let y = f[g.ticker];
      if (g.status !== "open" || !y || !(y.price > 0) || (g.type === "BUY" ? y.price > g.limit : y.price < g.limit)) continue;
      if (S === "demo") {
        try {
          Et(n, g.id, "demo", g.limit);
        } catch (I) {
          Ne(n, "demo", g.id, { status: "failed", error: String(I.message).slice(0, 200), doneAt: C() });
        }
        continue;
      }
      Ne(n, "live", g.id, { status: "triggered", price: y.price, triggeredAt: C() });
      let A = C(), T = { id: `${A}-${g.ticker}-order`, at: A, kind: "order", ticker: g.ticker, action: g.type === "BUY" ? "ADD" : "TRIM", from: null, trigger: "order", text: `\u05E4\u05E7\u05D5\u05D3\u05EA \u05DC\u05D9\u05DE\u05D9\u05D8 \u05D4\u05D2\u05D9\u05E2\u05D4 \u05DC\u05DE\u05D7\u05D9\u05E8 ${g.limit} (\u05E2\u05DB\u05E9\u05D9\u05D5 ${y.price}). \u05D0\u05DD \u05D1\u05D9\u05E6\u05E2\u05EA \u05D0\u05E6\u05DC \u05D4\u05D1\u05E8\u05D5\u05E7\u05E8, \u05D0\u05E9\u05E8 \u05D1\u05D0\u05E4\u05DC\u05D9\u05E7\u05E6\u05D9\u05D4.` };
      O(n, { alerts: [T].concat(n.db.state.alerts || []) }), De(n, [T]);
    }
  }
  function Pt(n, o = 0) {
    let p = !!n.db.secrets.GEMINI_API_KEY;
    return { ok: true, service: "swingpulse-cloud", version: nr, model: e.GEMINI_MODEL || mt, fallbacks: rr, chunkSize: 6, maxFiles: 100, search: c, auth: true, authed: true, agent: true, telegram: Oe(n), storage: true, keySet: p || !!e.GEMINI_API_KEY, ibkr: !!(n.db.secrets.IBKR_FLEX_TOKEN && n.db.secrets.IBKR_FLEX_QUERY), ownKey: p, aiLimit: p ? null : u, aiUsed: p ? 0 : o, platform: "cloud", account: n.user.email, sheet: null, pushSubs: (n.db.push || []).length, vapidPublicKey: null };
  }
  let Me = /* @__PURE__ */ new Map(), $e = null;
  async function dr() {
    if ($e && Date.now() - $e.ms < 36e5) return $e.out;
    let n = {};
    return await Promise.all(et.map((o) => be(o, "1y").then((p) => {
      n[o] = rn(p.candles);
    }, () => {
    }))), $e = { ms: Date.now(), out: n }, n;
  }
  async function vt(n) {
    let o = await dr(), p = on(o, n.digest, n.portfolio), f = new Set(et);
    for (let y in p) for (let A in p[y]) A !== "CASH" && f.add(A);
    for (let y of n.plan && n.plan.sleeves || []) for (let A in y.holdings || {}) f.add(A);
    for (let y of n.portfolio && n.portfolio.positions || []) f.add(String(y.ticker).toUpperCase());
    let S = (await ie([...f])).quotes, g = {};
    for (let y in S) g[y] = S[y].price;
    return { signals: o, targets: p, px: g };
  }
  async function Ce(n) {
    let o = n.db.state, p = await vt(o), f = o.portfolio && o.portfolio.totalPortfolioValue || pn(o.portfolio), S = o.plan ? Object.fromEntries(o.plan.sleeves.map((g) => [g.id, g.pct])) : null;
    return { plan: o.plan ? ln(o.plan, p.px) : null, proposals: o.plan ? tt(o.plan, p.targets, p.px) : [], transition: un(p.targets, S, o.plan ? o.plan.capital : f, (o.portfolio || {}).positions, p.px), signals: p.signals, targets: p.targets, sleeves: me, suggestCapital: Math.round(f) };
  }
  let Re = { planGet: (n) => Ce(n), async planStart(n, o, p) {
    let f = (await ie(["SPY"])).quotes.SPY, S;
    try {
      S = sn(Number(o), p || {}, C(), f ? f.price : null);
    } catch (g) {
      throw v("bad_request", g.message);
    }
    return O(n, { plan: S }), Ce(n);
  }, async planApply(n, o) {
    let p = n.db.state;
    if (!p.plan) throw v("no_plan", "\u05E2\u05D5\u05D3 \u05D0\u05D9\u05DF \u05EA\u05D5\u05DB\u05E0\u05D9\u05EA");
    let f = await vt(p), S = cn(p.plan, o || [], tt(p.plan, f.targets, f.px));
    return O(n, { plan: S.plan }), { ...await Ce(n), done: S.done };
  }, async planReset(n) {
    return O(n, { plan: null }), Ce(n);
  }, async flexSync(n, o) {
    let p = n.db.secrets.IBKR_FLEX_TOKEN, f = n.db.secrets.IBKR_FLEX_QUERY;
    if (!p || !f) throw v("ibkr_off", "\u05D7\u05E1\u05E8 \u05D8\u05D5\u05E7\u05DF Flex \u05D0\u05D5 \u05DE\u05E1\u05E4\u05E8 \u05E9\u05D0\u05D9\u05DC\u05EA\u05D4. \u05DE\u05DB\u05E0\u05D9\u05E1\u05D9\u05DD \u05D0\u05D5\u05EA\u05DD \u05D1\u05DC\u05E9\u05D5\u05E0\u05D9\u05EA \u05D0\u05E1\u05D8\u05E8\u05D8\u05D2\u05D9\u05D5\u05EA.");
    let S = async (E) => (await r(E, { headers: { "User-Agent": "SwingPulse/1.0" }, signal: AbortSignal.timeout(2e4) })).text(), g = mn(await S(fn(p, f)));
    if (!g.ok) throw v("ibkr_failed", "Interactive Brokers: " + g.message);
    let y = null;
    for (let E = 0; E < 6 && !y; E++) {
      await new Promise((H) => setTimeout(H, E ? 4e3 : 2500));
      let U = await S(hn(p, g.ref));
      gn(U) || (y = U);
    }
    if (!y) throw v("ibkr_pending", "Interactive Brokers \u05E2\u05D5\u05D3 \u05DE\u05DB\u05D9\u05DF \u05D0\u05EA \u05D4\u05D3\u05D5\u05D7. \u05E0\u05E1\u05D5 \u05E9\u05D5\u05D1 \u05D1\u05E2\u05D5\u05D3 \u05D3\u05E7\u05D4.");
    let A;
    try {
      A = yn(y);
    } catch (E) {
      throw v("ibkr_failed", E.message);
    }
    let T = Se({ importedAt: C(), meta: { source: "ibkr", accountId: A.accountId }, ...A.us }), I = A.il.positions.length ? Kn(Se({ market: "IL", importedAt: C(), meta: { source: "ibkr" }, ...A.il })).book : null;
    return o && O(n, { portfolio: T, ...I ? { portfolioIL: I } : {} }), { accountId: A.accountId ? String(A.accountId).replace(/.(?=.{3})/g, "\u2022") : null, to: A.to, us: { n: T.positions.length, cash: T.cashBalance, total: T.totalPortfolioValue }, il: I ? { n: I.positions.length, total: I.totalPortfolioValue } : null, skipped: A.skipped, saved: !!o };
  }, async trackRecord(n) {
    let o = n.db.state.track || [], p = [...new Set(o.map((y) => y.t))];
    if (!p.length) return Qe([], {}, 0).summary;
    let f = (await ie([...p, "SPY"])).quotes, S = {};
    for (let y in f) S[y] = f[y].price;
    let g = Qe(o, S, S["SPY"]);
    return g.log.filter((y) => y.o).length > o.filter((y) => y.o).length && O(n, { track: g.log }), g.summary;
  }, async backtest(n, o) {
    let p = o === "demo" ? n.db.demo : n.db.state, f = en(p.portfolio, p.portfolioIL);
    if (!f.length) throw v("no_positions", "\u05D0\u05D9\u05DF \u05DE\u05E0\u05D9\u05D5\u05EA \u05D0\u05DE\u05E8\u05D9\u05E7\u05D0\u05D9\u05D5\u05EA \u05D1\u05EA\u05D9\u05E7");
    let S = "bt2:" + [...f].sort().join(",");
    if (Me.has(S) && Date.now() - Me.get(S).ms < 6 * 36e5) return Me.get(S).out;
    let g = await Promise.all([...f, "SPY"].map((I) => be(I, "2y", "1d").then((E) => [I, E.candles.map((U) => ({ t: U.t, c: U.c }))], () => [I, null]))), y = {}, A = null;
    for (let [I, E] of g) E && (I === "SPY" ? A = E : y[I] = E);
    let T = { ...Qt(y, A), at: C() };
    return Me.set(S, { ms: Date.now(), out: T }), T;
  }, async health(n) {
    let o = Pt(n, await t.aiUsed(n.user.id).catch(() => 0));
    return o.vapidPublicKey = (await At()).publicKey, o;
  }, importData(n, o) {
    // moving from the personal server (Google Sheets): its full export replaces this account's data; the previous state is kept once
    if (!o || typeof o != "object" || !o.state || typeof o.state != "object") throw v("bad_request", "\u05E7\u05D5\u05D1\u05E5 \u05D9\u05D9\u05E6\u05D5\u05D0 \u05DC\u05D0 \u05EA\u05E7\u05D9\u05DF");
    if (JSON.stringify(o).length > 25e5) throw v("too_big", "\u05D4\u05E0\u05EA\u05D5\u05E0\u05D9\u05DD \u05D2\u05D3\u05D5\u05DC\u05D9\u05DD \u05DE\u05D3\u05D9.");
    n.db.backup = { at: C(), state: _e(n.db.state) }, _(n, "backup");
    let st = {};
    for (let f of ["portfolio", "portfolioIL", "digest", "settings", "alerts", "meta", "orders", "track", "plan"]) f in o.state && (st[f] = o.state[f]);
    O(n, st);
    let dm = {};
    if (o.demo && typeof o.demo == "object") for (let f of ["portfolio", "portfolioIL", "zero", "digest", "orders", "history"]) f in o.demo && (dm[f] = o.demo[f]);
    Object.keys(dm).length && R(n, dm);
    return { state: Object.keys(st), demo: Object.keys(dm), positions: ((st.portfolio || {}).positions || []).length + ((st.portfolioIL || {}).positions || []).length };
  }, async boot(n, o) {
    return { health: await Re.health(n), state: _e(n.db.state), demo: o === "demo" ? F(n) : null };
  }, async rum(n, o) {
    return await t.addRum(n.user.id, rumClean(o)).catch(() => {}), true;
  }, async rumSummary(n) {
    return rumStats(await t.rumList(n.user.id).catch(() => []));
  }, getState: (n) => _e(n.db.state), exportData: (n) => {
    let o = _e(n.db), p = { ...o.state.settings || {} };
    for (let f of Object.keys(p)) /key|token|secret/i.test(f) && (p[f] = "(\u05D4\u05D5\u05E1\u05EA\u05E8)");
    return { exportedAt: C(), account: { id: n.user.id, email: n.user.email }, state: { ...o.state, settings: p }, demo: o.demo };
  }, putState: (n, o) => {
    if (JSON.stringify(o || {}).length > 15e5) throw v("too_big", "\u05D4\u05E0\u05EA\u05D5\u05E0\u05D9\u05DD \u05D2\u05D3\u05D5\u05DC\u05D9\u05DD \u05DE\u05D3\u05D9.");
    let p = {};
    for (let f of ["portfolio", "portfolioIL", "digest", "settings", "alerts", "meta", "orders"]) o && f in o && (p[f] = o[f]);
    return _e(O(n, p));
  }, quotes: (n, o) => Ye(Array.isArray(o) ? o : [], (n.db.state.meta || {}).fx), async candles(n, o, p) {
    try {
      return await be(o, p);
    } catch (f) {
      throw v("candles_failed", f.message);
    }
  }, async digest(n, o, p = {}) {
    let f = p && p.il && p.il.positions && p.il.positions.length ? p.il : null, S = o && o.positions && o.positions.length ? o : null;
    if (!S && !f) throw v("no_positions", "\u05D0\u05D9\u05DF \u05E4\u05D5\u05D6\u05D9\u05E6\u05D9\u05D5\u05EA");
    let g = await bt(n, S, {}, f), y = g.digest;
    if (p && p.save) {
      let A = n.db.state, T = p.trigger === "import" ? null : A.digest, I = st(T, y, je(A.portfolio || S, A.portfolioIL || f), A.settings, p.trigger || "manual");
      O(n, { digest: y, alerts: I.concat(A.alerts || []), meta: { ...A.meta, lastDigestAt: y.meta.at }, track: kt(A, g), ...g.portfolio ? { portfolio: A.portfolio ? yt(A.portfolio, g.portfolio) : g.portfolio } : {}, ...g.portfolioIL ? { portfolioIL: A.portfolioIL ? yt(A.portfolioIL, g.portfolioIL) : g.portfolioIL } : {} }), De(n, I), y.newAlerts = I;
    }
    return y;
  }, async extractChunk(n, o, p, f, S) {
    if (!Array.isArray(o) || !o.length || o.length > 8) throw v("bad_request", "images");
    if (o.some((I) => !so.includes(I && I.mimeType || "image/jpeg"))) throw v("bad_request", "\u05E8\u05E7 \u05EA\u05DE\u05D5\u05E0\u05D5\u05EA JPG, PNG \u05D0\u05D5 WebP");
    let g = `
(Screenshots ${p + 1}\u2013${p + o.length} of ${f}.)`, y = S === "IL", A = [{ text: (y ? Zn : $t) + g }].concat(o.map((I) => ({ inlineData: { mimeType: I.mimeType || "image/jpeg", data: String(I.data || "") } }))), T = await G(n, { contents: [{ role: "user", parts: A }], generationConfig: { responseMimeType: "application/json", responseJsonSchema: Mt } }, { json: true });
    return JSON.stringify(y ? Xn(T.data) : T.data);
  }, mergeExtraction(n, o, p) {
    let f = Nt((o || []).map((S) => JSON.parse(S)));
    return p && p.market === "IL" && (f.currency = "ILS", f.market = "IL"), f.meta = { ...f.meta, ...p || {}, model: e.GEMINI_MODEL || mt }, f;
  }, saveSecrets(n, o) {
    for (let p of ["GEMINI_API_KEY", "TELEGRAM_BOT_TOKEN", "TELEGRAM_CHAT_ID", "IBKR_FLEX_TOKEN", "IBKR_FLEX_QUERY"]) o && typeof o[p] == "string" && o[p].trim() && (n.db.secrets[p] = o[p].trim().slice(0, 300));
    return o && o.clearTelegram && (delete n.db.secrets.TELEGRAM_BOT_TOKEN, delete n.db.secrets.TELEGRAM_CHAT_ID), o && o.clearGemini && delete n.db.secrets.GEMINI_API_KEY, o && o.clearIbkr && (delete n.db.secrets.IBKR_FLEX_TOKEN, delete n.db.secrets.IBKR_FLEX_QUERY), _(n, "secrets"), Pt(n);
  }, async testTelegram(n) {
    if (!Oe(n)) throw v("telegram_off", "\u05D8\u05DC\u05D2\u05E8\u05DD \u05DC\u05D0 \u05DE\u05D5\u05D2\u05D3\u05E8");
    if (!await St(n, "SwingPulse \xB7 \u05D1\u05D3\u05D9\u05E7\u05D4: \u05D4\u05D4\u05EA\u05E8\u05D0\u05D5\u05EA \u05DC\u05D8\u05DC\u05D2\u05E8\u05DD \u05E2\u05D5\u05D1\u05D3\u05D5\u05EA.")) throw v("telegram_failed", "\u05D4\u05E9\u05DC\u05D9\u05D7\u05D4 \u05E0\u05DB\u05E9\u05DC\u05D4. \u05D1\u05D3\u05E7\u05D5 \u05D0\u05EA \u05D4\u05D8\u05D5\u05E7\u05DF \u05D5\u05D0\u05EA \u05D4-Chat ID");
    return true;
  }, async savePushSub(n, o) {
    if (!o || !io.test(o.endpoint || "") || String(o.endpoint).length > 1e3) throw v("bad_request", "bad subscription");
    let p = m(18).map((f) => (f & 255).toString(16).padStart(2, "0")).join("");
    return n.db.push = (n.db.push || []).filter((f) => f.endpoint !== o.endpoint).concat([{ endpoint: o.endpoint, device: String(o.device || "").slice(0, 60), at: C() }]).slice(-8), _(n, "push"), await t.addPush(p, n.user.id, o.endpoint), { subs: n.db.push.length, pk: p };
  }, async removePushSub(n, o) {
    return n.db.push = (n.db.push || []).filter((p) => p.endpoint !== o), _(n, "push"), await t.removePush(n.user.id, String(o || "")).catch(() => {
    }), { subs: n.db.push.length };
  }, async testPush(n) {
    O(n, { alerts: [{ id: C() + "-test", at: C(), kind: "test", ticker: "SwingPulse", action: "HOLD", from: null, text: "\u05D1\u05D3\u05D9\u05E7\u05D4: \u05D4\u05EA\u05E8\u05D0\u05D5\u05EA \u05DE\u05D2\u05D9\u05E2\u05D5\u05EA \u05DC\u05D8\u05DC\u05E4\u05D5\u05DF.", stop: null, trigger: "test" }].concat(n.db.state.alerts || []) }), await L(n);
    let o = await wt(n);
    if (!o.subs) throw v("push_off", "\u05D0\u05D9\u05DF \u05DE\u05DB\u05E9\u05D9\u05E8 \u05E8\u05E9\u05D5\u05DD \u05DC\u05D4\u05EA\u05E8\u05D0\u05D5\u05EA");
    return o;
  }, getDemo: (n) => F(n), async demoReset(n) {
    let o = n.db.state;
    if (!le(o).length) throw v("no_positions", "\u05D0\u05D9\u05DF \u05EA\u05D9\u05E7 \u05D0\u05DE\u05D9\u05EA\u05D9 \u05DC\u05D4\u05E2\u05EA\u05D9\u05E7. \u05E7\u05D5\u05D3\u05DD \u05DE\u05D9\u05D9\u05D1\u05D0\u05D9\u05DD \u05DE\u05E6\u05D9\u05DC\u05D5\u05DE\u05D9 \u05DE\u05E1\u05DA.");
    let p = _e({ portfolio: o.portfolio, portfolioIL: o.portfolioIL });
    try {
      let E = await ie(le(p));
      Object.keys(E.quotes).length && (p = { ...p, ...qe(p, E) });
    } catch (E) {
      console.warn("demo quotes: " + E.message);
    }
    let f = C(), S = (E, U) => E ? Se({ positions: E.positions.map((H) => ({ ticker: H.ticker, companyName: H.companyName, shares: H.shares, avgPrice: H.avgPrice, currentPrice: H.currentPrice, live: H.live || null })), cashBalance: Number(E.cashBalance) || 0, currency: E.currency || U, realizedPnl: 0, importedAt: f, liveAt: E.liveAt || null, liveCount: E.liveCount || 0 }) : null, g = S(p.portfolio, "USD"), y = S(p.portfolioIL, "ILS"), A = (E) => E ? E.positions.map((U) => ({ ticker: U.ticker, shares: U.shares, avgPrice: U.avgPrice, price: U.currentPrice })) : [], T = { at: f, total: g ? g.totalPortfolioValue : 0, cash: g ? g.cashBalance : 0, realTotal: g ? g.totalPortfolioValue : 0, totalIL: y ? y.totalPortfolioValue : 0, cashIL: y ? y.cashBalance : 0, positions: [...A(g), ...A(y)] }, I = T.positions.length;
    return R(n, { portfolio: g, portfolioIL: y, zero: T, digest: o.digest || null, orders: [], history: [{ at: f, action: "\u05E0\u05E7\u05D5\u05D3\u05EA \u05D0\u05E4\u05E1", ticker: "", shares: "", price: "", amount: T.total, realized: "", source: "system", note: `${I} \u05DE\u05E0\u05D9\u05D5\u05EA \u05D4\u05D5\u05E2\u05EA\u05E7\u05D5 \u05DE\u05D4\u05EA\u05D9\u05E7 \u05D4\u05D0\u05DE\u05D9\u05EA\u05D9` }] }), F(n);
  }, putDemo(n, o) {
    let p = {};
    return o && o.portfolio && (p.portfolio = o.portfolio), o && o.portfolioIL && (p.portfolioIL = o.portfolioIL), o && "digest" in o && (p.digest = o.digest), R(n, p), F(n);
  }, async parseTrade(n, o, p) {
    if (!String(o || "").trim()) throw v("bad_request", "\u05D4\u05D4\u05D5\u05D3\u05E2\u05D4 \u05E8\u05D9\u05E7\u05D4");
    let f = Tt(n, p), S = Qn(f.portfolio, f.portfolioIL), g = Bn(o, f.digest, S) || Un(o, S), y = { model: "local" };
    g || (y = await G(n, { contents: [{ role: "user", parts: [{ text: $n(String(o).slice(0, 2e3), S, Mn(f.digest, S)) }] }], generationConfig: { responseMimeType: "application/json", responseJsonSchema: Nn } }, { json: true, fast: true, deadline: Date.now() + 35e3 }), g = Cn(y.data));
    let A = g.trades.filter((E) => !(E.price > 0)).map((E) => E.ticker), T = A.length ? (await ie(A)).quotes : {};
    g.trades.forEach((E) => {
      !(E.price > 0) && T[E.ticker] && T[E.ticker].price > 0 && (E.price = T[E.ticker].price, E.priceSource = "live"), !(E.shares > 0) && E.amount > 0 && E.price > 0 && E.type !== "SELL_ALL" && (E.shares = Math.floor(E.amount / E.price * 1e4) / 1e4);
    });
    let I = Ge(f, g.trades, "chat").results;
    return I.forEach((E) => {
      E.trade && (E.trade.market = ve(E.trade.ticker));
    }), { mode: p, reply: g.reply, trades: g.trades, previews: I, model: y.model };
  }, applyTrades: (n, o, p, f) => Ke(n, o, p, f), async analysts(n, o, p, f) {
    if (o = String(o || "").trim().toUpperCase(), !/^[A-Z0-9.\-]{1,12}$/.test(o)) throw v("bad_request", "\u05D7\u05E1\u05E8\u05D4 \u05DE\u05E0\u05D9\u05D4");
    let S = `${n.user.id}:${p === "demo" ? "d" : "r"}:${o}`, g = d.get(S);
    if (!f && g && Date.now() - g.at < 3 * 36e5) return g.out;
    let y = p === "demo" ? n.db.demo : null, A = (y || n.db.state)[Ie(ve(o))] || { positions: [] }, T = y && y.digest || n.db.state.digest, I = (A.positions || []).find((z) => String(z.ticker).toUpperCase() === o) || null, E;
    try {
      E = (await be(o, "1y")).candles;
    } catch (z) {
      throw v("candles_failed", z.message);
    }
    let U = Fn(E);
    if (!U) throw v("candles_failed", `\u05D0\u05D9\u05DF \u05E0\u05EA\u05D5\u05E0\u05D9 \u05DE\u05D7\u05D9\u05E8 \u05DC-${o}`);
    let H = T && T.positions && T.positions.find((z) => z.ticker === o) || null, V = { ticker: o, position: I, ind: U, portfolioTotal: A.totalPortfolioValue, cash: A.cashBalance, verdict: H, market: T && T.marketSummary }, { r: de, used: ne } = await we(n, (z) => ({ contents: [{ role: "user", parts: [{ text: Vn(V, { search: z }) }] }], generationConfig: { responseMimeType: "application/json", responseJsonSchema: Hn }, ...z ? { tools: [{ google_search: {} }] } : {} })), W = { ticker: o, at: C(), model: de.model, liveData: ne, indicators: U, analysts: Yn(de.data, U.price, !!(I && I.shares > 0)), sources: Ae(de.grounding, 6) };
    return d.set(S, { at: Date.now(), out: W }), d.size > 300 && d.delete(d.keys().next().value), W;
  }, async placeOrder(n, o, p) {
    p = ue(p);
    let f = ur(o);
    if (f.orderType === "MARKET") {
      let y = Ke(n, [{ type: f.type, ticker: f.ticker, shares: f.shares, price: f.price }], p, "\u05D9\u05D3\u05E0\u05D9");
      return y.orders = pe(n, p), y;
    }
    let S = ut(lr(n, p, ve(f.ticker)), { type: f.type, ticker: f.ticker, shares: f.shares, price: f.price });
    if (!S.ok) throw v("trade_failed", S.error);
    let g = { id: m(4).map((y) => (y & 255).toString(16).padStart(2, "0")).join(""), type: f.type, ticker: f.ticker, shares: S.trade.shares, limit: f.price, status: "open", at: C() };
    return { mode: p, order: g, orders: Lt(n, p, pe(n, p).concat([g])) };
  }, cancelOrder: (n, o, p) => (p = ue(p), { mode: p, orders: Ne(n, p, String(o), { status: "cancelled", doneAt: C() }) }), fillOrder: (n, o, p, f) => Et(n, o, p, f), latestAlerts: (n) => (n.db.state.alerts || []).slice(0, 5).map((o) => ({ ticker: o.ticker, action: o.action, kind: o.kind || "", text: it(o), at: o.at })) }, fr = (n, o) => {
    if (!n.lastDigestTryAt) return true;
    let p = 30 * 6e4 * 2 ** Math.min(3, Math.max(0, (n.digestFails || 1) - 1));
    return o.getTime() - new Date(n.lastDigestTryAt).getTime() >= p;
  };
  async function It(n, o = /* @__PURE__ */ new Date(), { allowDigest: p = true } = {}) {
    try {
      await pr(n);
    } catch (A) {
      console.warn("orders: " + N(n, String(A.message || A)));
    }
    let f = n.db.state;
    if (!le(f).length) return;
    let S = ot(o) || er(o), g = f.meta || {}, y = g.lastQuotesAt ? new Date(g.lastQuotesAt).getTime() : 0;
    if (S || o.getTime() - y > 60 * 6e4) try {
      let A = await Ye(le(f), g.fx);
      Object.keys(A.quotes).length && (g = { ...g, lastQuotesAt: A.at, ...A.fx.live ? { fx: A.fx } : {} }, f = O(n, { ...qe(f, A), meta: g }));
    } catch (A) {
      console.warn("agent quotes: " + A.message);
    }
    if (S && (f.settings.alertTypes || {}).stop !== false) {
      let A = bn(je(f.portfolio, f.portfolioIL), f.digest, f.alerts, o);
      A.length && (f = O(n, { alerts: A.concat(f.alerts || []) }), De(n, A));
    }
    if (p && wn(f.settings, g.lastDigestAt, o) && fr(g, o) && (n.db.secrets.GEMINI_API_KEY || e.GEMINI_API_KEY)) try {
      let A = await bt(n, f.portfolio, { light: true }, f.portfolioIL), T = n.db.state, I = st(T.digest, A.digest, je(T.portfolio, T.portfolioIL), T.settings, "auto"), E = { ...T.meta, lastDigestAt: A.digest.meta.at };
      delete E.lastDigestTryAt, delete E.digestFails, delete E.lastDigestError, O(n, { digest: A.digest, alerts: I.concat(T.alerts || []), meta: E, track: kt(T, A) }), De(n, I);
    } catch (A) {
      let T = n.db.state.meta || {};
      O(n, { meta: { ...T, lastDigestTryAt: o.toISOString(), digestFails: (T.digestFails || 0) + 1, lastDigestError: N(n, String(A.message)).slice(0, 300) } });
    }
  }
  async function _t(n = 11e4) {
    let o = Date.now(), p = await t.dueUsers(200), f = 0;
    for (let S of p) {
      let g = Date.now() - o;
      if (g > n) break;
      try {
        await t.markTicked(S.user_id);
      } catch {
      }
      try {
        await P({ id: S.user_id, email: S.email || "" }, (y) => It(y, /* @__PURE__ */ new Date(), { allowDigest: g < 7e4 }), { deadline: o + n + 2e4 });
      } catch (y) {
        console.warn("tick " + S.user_id + ": " + String(y.message || y).slice(0, 200));
      }
      f++;
    }
    return { users: f };
  }
  function Ot(n) {
    let o = n.headers.get("origin") || "";
    return { "Access-Control-Allow-Origin": l.includes(o) ? o : l[0], "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info", "Access-Control-Allow-Methods": "POST, OPTIONS", "Access-Control-Max-Age": "86400", Vary: "Origin" };
  }
  let j = (n, o, p = 200) => {
    let body = JSON.stringify(o), h = { "Content-Type": "application/json; charset=utf-8", ...Ot(n) };
    // compress anything bigger than a small reply (the state is tens of KB of JSON; gzip makes it ~5x smaller)
    if (body.length > 1400 && /\bgzip\b/.test(n.headers.get("accept-encoding") || "") && typeof CompressionStream == "function") {
      let stream = new Blob([body]).stream().pipeThrough(new CompressionStream("gzip"));
      return new Response(stream, { status: p, headers: { ...h, "Content-Encoding": "gzip", Vary: "Origin, Accept-Encoding" } });
    }
    return new Response(body, { status: p, headers: h });
  }, hr = (n, o) => {
    if (!n || n.length !== o.length) return false;
    let p = 0;
    for (let f = 0; f < n.length; f++) p |= n.charCodeAt(f) ^ o.charCodeAt(f);
    return p === 0;
  };
  async function mr(n) {
    if (n.method === "OPTIONS") return new Response(null, { status: 204, headers: Ot(n) });
    if (n.method !== "POST") return j(n, { ok: true, service: "swingpulse-cloud", version: nr });
    let o, p = await n.text();
    if (p.length > oo) return j(n, { ok: false, error: { code: "too_big", message: "\u05D4\u05D1\u05E7\u05E9\u05D4 \u05D2\u05D3\u05D5\u05DC\u05D4 \u05DE\u05D3\u05D9" } }, 413);
    try {
      o = JSON.parse(p);
    } catch {
      return j(n, { ok: false, error: { code: "bad_request", message: "invalid JSON" } }, 400);
    }
    o = o && typeof o == "object" ? o : {};
    let f = n.headers.get("x-cron");
    if (f) return hr(f, await t.config("cron")) ? j(n, { ok: true, result: await _t() }) : j(n, { ok: false, error: { code: "login_required", message: "bad cron secret" } }, 401);
    if (o.fn === "latestAlerts" && typeof o.pk == "string" && /^[0-9a-f]{36}$/.test(o.pk)) {
      let A = await t.pushOwner(o.pk);
      if (!A) return j(n, { ok: false, error: { code: "login_required", message: "unknown device" } }, 401);
      let T = await k({ id: A, email: "" });
      return j(n, { ok: true, result: Re.latestAlerts(T) });
    }
    let S = n.headers.get("authorization") || "", g = await w(S.startsWith("Bearer ") ? S.slice(7) : "");
    if (!g) return j(n, { ok: false, error: { code: "login_required", message: "\u05E6\u05E8\u05D9\u05DA \u05DC\u05D4\u05EA\u05D7\u05D1\u05E8 \u05DE\u05D7\u05D3\u05E9" } }, 401);
    if (o.fn === "deleteAccount") {
      if (!o.args || o.args[0] !== "DELETE") return j(n, { ok: false, error: { code: "bad_request", message: "confirmation missing" } }, 400);
      try {
        return await t.deleteUser(g.id), j(n, { ok: true, result: { deleted: true } });
      } catch {
        return j(n, { ok: false, error: { code: "server_error", message: "\u05D4\u05DE\u05D7\u05D9\u05E7\u05D4 \u05E0\u05DB\u05E9\u05DC\u05D4. \u05E0\u05E1\u05D5 \u05E9\u05D5\u05D1." } });
      }
    }
    let y = typeof o.fn == "string" && Object.prototype.hasOwnProperty.call(Re, o.fn) ? Re[o.fn] : null;
    if (!y) return j(n, { ok: false, error: { code: "bad_request", message: "unknown function" } }, 400);
    try {
      let A = await P(g, (T) => y(T, ...Array.isArray(o.args) ? o.args : []));
      return j(n, { ok: true, result: A });
    } catch (A) {
      let T = A && A.ctx, I = N(T, String(A && A.message || A)).slice(0, 400);
      return j(n, { ok: false, error: { code: A.code || "server_error", message: I } });
    }
  }
  return { handle: mr, tick: It, tickAll: _t, RPC: Re };
}
var ar = Deno.env.toObject(), po = ir({ env: ar, store: sr(ar), crypto: uo });
Deno.serve((e) => po.handle(e));
