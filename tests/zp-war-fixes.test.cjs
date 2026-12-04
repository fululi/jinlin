const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const root = path.join(__dirname, '..');
const read = f => fs.readFileSync(path.join(root, f), 'utf8');
const between = (s, a, b) => {
  const i = s.indexOf(a), j = s.indexOf(b, i);
  assert.ok(i >= 0 && j > i, `missing extraction anchors: ${a} / ${b}`);
  return s.slice(i, j);
};
const index = read('index.html');
const war = read('jl_zp_war.html');
const sector = read('jl_sector_strength.js');
const closeHelper = between(index, '  window.jlResoCloseBarsJL', '  window.jlResoInputJL');
const decision = between(war, 'function mptDecisionJL', 'function mptMiniJL()');
const visibleIV = between(war, '  function zpVisibleIV', '  function paintVI(');
const touchId = between(war, 'function touchIdJL', 'function touchOkJL(');
const gradeWord = between(war, 'function dayGradeWordJL', 'function dayGradeJL()');
const paneCross = between(war, '  function paneCrossJL', '  window.zpDrawTrendAlert');
const recHelpers = between(sector, '  function recStockScoreJL', '  function pickRecHtml()');
const recDaily = between(sector, '  function recDailyAdd', '  function recTrack');
const recWatch = between(sector, '  function recTimeJL', '  /* 11-09 用户: 推荐过的板块');
const swingPosition = between(index, '  window.jlDailySwingPositionFromBarsJL', 'function activeLegJL');

function context(now = '2026-12-04T16:22:00+08:00') {
  const store = {}, RealDate = Date, NOW = new RealDate(now);
  class D extends RealDate { constructor(...a) { super(...(a.length ? a : [NOW])); } static now() { return NOW.getTime(); } }
  const c = {
    Date: D, Math, JSON, Number, String, Object, Array, RegExp, isFinite, console,
    localStorage: { getItem: k => store[k] || null, setItem: (k, v) => { store[k] = String(v); } },
    lsGet: k => { try { return store[k] ? JSON.parse(store[k]) : null; } catch (e) { return null; } },
    document: { getElementById: () => null, addEventListener() {} }, CustomEvent: function () {},
    setInterval: () => 0, setTimeout: () => 0, clearTimeout() {},
    LIVE: { open: 24, pc: 24.23, last: 22.28, dhi: 24.4, dlo: 22.1 }
  };
  c.window = c; c.__store = store;
  vm.createContext(c);
  vm.runInContext([closeHelper, decision, visibleIV, touchId, gradeWord, paneCross, recDaily, recHelpers, recWatch].join('\n'), c);
  return c;
}

const quote = { quoteAt: '20261204150030', open: 24, high: 24.4, low: 22.1, base: 22.28, volume: 12345 };
const oldBars = [{ t: '2026-12-03', o: 24.1, c: 24.23, h: 24.5, l: 23.9 }];

test('after close, complete same-day quote OHLC appends a local daily bar without mutating cache', () => {
  const c = context(), out = c.jlResoCloseBarsJL(oldBars, quote, '20261204', new Date('2026-12-04T16:22:00+08:00'));
  assert.equal(out.length, 2); assert.equal(oldBars.length, 1);
  assert.equal(out[1].t, '2026-12-04'); assert.equal(out[1].c, 22.28); assert.equal(out[1].src, '实时收盘OHLC');
});

test('close compensation rejects pre-close, stale quotes and invalid OHLC', () => {
  const c = context();
  assert.equal(c.jlResoCloseBarsJL(oldBars, quote, '20261204', new Date('2026-12-04T14:59:00+08:00')).length, 1);
  assert.equal(c.jlResoCloseBarsJL(oldBars, { ...quote, quoteAt: '20261203150030' }, '20261204', new Date('2026-12-04T16:22:00+08:00')).length, 1);
  assert.equal(c.jlResoCloseBarsJL(oldBars, { ...quote, high: 22 }, '20261204', new Date('2026-12-04T16:22:00+08:00')).length, 1);
});

test('real JLReso.next switches at Dec 4 16:22 only after trusted close OHLC arrives', () => {
  const c = context(), fixture = JSON.parse(read('jl_test/fixture_reso_600105.json')).data.sh600105.qfqday;
  const bars = fixture.map(r => ({ t: r[0], o: +r[1], c: +r[2], h: +r[3], l: +r[4] }));
  c.__inp = { bars, cur: 22.28, prev: 0, gaps: [] };
  c.jlResoInputJL = () => c.__inp;
  vm.runInContext(read('jl_reso.js'), c);
  assert.equal(c.JLReso.next('600105'), null, 'stale daily bars and a different live close must remain gated');
  c.__inp.bars = c.jlResoCloseBarsJL(bars, quote, '20261204', new Date('2026-12-04T16:22:00+08:00'));
  const e = c.JLReso.next('600105');
  assert.ok(e && e.next === 1 && e.chk === 1); assert.equal(e.pc, 22.28);
});

test('day flat + 15m/5m/1m bearish becomes reduce/avoid with explicit confirmation sequence', () => {
  const c = context(), d = c.mptDecisionJL({ day: 0, m15: -1, m5: -1, m1: -1 }, true, null);
  assert.equal(d.word, '减仓/回避'); assert.match(d.hint, /5分先回多、15分再回多/);
});

test('daily/15m uptrend does not sell early on a 5m pullback; cockpit resonance short overrides', () => {
  const c = context(), D = { day: 1, m15: 1, m5: -1, m1: -1 };
  const hold = c.mptDecisionJL(D, true, null);
  assert.equal(hold.status, 'hold'); assert.match(hold.hint, /15分转空才减仓/);
  const short = c.mptDecisionJL(D, true, { state: '共振空' });
  assert.equal(short.status, 'exit'); assert.equal(short.word, '驾驶舱转空');
});

test('IV drawing keeps only nearest valid upper/lower bands and hides stale cache', () => {
  const c = context(), sh = { stale: false, R: { grp: [
    { bull: false, lo: 23, hi: 23.2, N: 1 }, { bull: false, lo: 25, hi: 25.2, N: 4 },
    { bull: true, lo: 21.8, hi: 22, N: 2 }, { bull: true, lo: 19, hi: 19.2, N: 5 }
  ] } };
  const out = c.zpVisibleIV(sh, 22.28);
  assert.equal(out.length, 2); assert.deepEqual(Array.from(out, x => x.bull), [false, true]);
  assert.equal(out[0].lo, 23); assert.equal(out[1].lo, 21.8);
  assert.deepEqual(Array.from(c.zpVisibleIV({ ...sh, stale: true }, 22.28)), []);
  assert.match(war, /z\.bull \? '#00f0ff' : '#ffe600'/, 'below=cyan and above=yellow must not reverse');
});

test('touch alert identity is stable across rounds/thresholds but separates direction and price', () => {
  const c = context(), m = { t: 'b', p: 3.314, n: '①' };
  const a = c.touchIdJL('002292', '20261204', m), b = c.touchIdJL('002292', '20261204', { ...m, n: '②' });
  assert.equal(a, b); assert.notEqual(a, c.touchIdJL('002292', '20261204', { ...m, t: 's' }));
  assert.notEqual(a, c.touchIdJL('002292', '20261204', { ...m, p: 3.32 }));
  assert.match(war, /shm: P\[i\]\.hm, bhm: phm/); assert.match(war, /跌停失效 · 停止买回/);
});

test('pane horizontal crossing detects both directions and exact touches do not reverse', () => {
  const c = context();
  assert.equal(c.zpPaneCrossJL(49, 50, 50), 'u'); assert.equal(c.zpPaneCrossJL(51, 50, 50), 'd');
  assert.equal(c.zpPaneCrossJL(50, 50, 50), ''); assert.equal(c.zpPaneCrossJL(49, 49.5, 50), '');
  assert.match(war, /loadH\(\)\.forEach\(function \(ln, i\)/); assert.match(war, /副图水平线/);
  assert.match(war, /ln\.sm && ln\.sm !== window\.__zpPaneModeJL/, 'hidden indicators must not alert against another pane scale');
});

test('temperature display calls a locked strong grade strong-after-pullback, not a bullish forecast', () => {
  const c = context(), A = { op: 24, pc: 24.23, avg: 4, hi: 24.4, lo: 23.8 };
  c.LIVE.last = 24.03; // still inside the ±0.1×average-amplitude lock band
  assert.equal(c.dayGradeWordJL(A, 1), '强后回落');
  c.LIVE.last = 24.2; assert.equal(c.dayGradeWordJL(A, 1), '强档');
});

test('recommendations reject already-large rises and prefer lower-position funded candidates', () => {
  const c = context();
  assert.equal(c.jlRecStockOkJL({ p: 6, f: 1e8, zt: false }, false), false);
  assert.equal(c.jlRecStockOkJL({ p: 1, f: 1e8, zt: false }, false), true);
  const list = [
    { c: 'high', p: 3.8, f: 1e8, vr: 2 }, { c: 'low', p: 1, f: 1e8, vr: 1.2 },
    { c: 'fall', p: -4, f: 2e8, vr: 1 }, { c: 'mid', p: 2, f: 5e7, vr: 1 }
  ].filter(x => c.jlRecStockOkJL(x, false)).sort((a, b) => c.jlRecStockScoreJL(b) - c.jlRecStockScoreJL(a));
  assert.equal(list.length, 3); assert.equal(list[0].c, 'low');
  assert.match(sector, /\.slice\(0, 2\)/); assert.match(sector, /hm < 925/);
});


test('daily swing position uses real prior-low/segment-high coordinates and exposes broken-leg risk', () => {
  const c = context();
  c.swingStateJL = () => ({ ok: true, L1: 10, H1: 20, broke: false, brokeMode: 'none', dkLastD: '2026-12-04', dkStale: false });
  c.jlDayClosedJL = () => false;
  vm.runInContext(swingPosition, c);
  let w = c.jlDailySwingPositionFromBarsJL(Array.from({ length: 12 }, (_, i) => ({ t: '2026-12-01', c: 12 + i, h: 13 + i, l: 11 + i })), 12.5);
  assert.equal(w.ok, true); assert.equal(w.pos, 25); assert.equal(w.zone, '低位区');
  c.swingStateJL = () => ({ ok: true, L1: 10, H1: 20, broke: true, brokeMode: 'closed', dkLastD: '2026-12-04', dkStale: false });
  w = c.jlDailySwingPositionFromBarsJL(Array.from({ length: 12 }, () => ({ t: '2026-12-01', c: 9, h: 20, l: 9 })), 9);
  assert.equal(w.broke, true); assert.equal(w.zone, '破前低');
  assert.equal(c.jlDailySwingPositionFromBarsJL([], 10).ok, false);
});

test('daily-wave ranking favors lower position, penalizes high position and rejects confirmed prior-low breaks', () => {
  const c = context(), base = { p: 1.5, f: 1e8, vr: 1.2, zt: false };
  const low = { ...base, wave: { ok: true, pos: 25, broke: false } }, high = { ...base, wave: { ok: true, pos: 95, broke: false } };
  assert.ok(c.jlRecStockScoreJL(low) > c.jlRecStockScoreJL(base));
  assert.ok(c.jlRecStockScoreJL(base) > c.jlRecStockScoreJL(high));
  assert.equal(c.jlRecStockOkJL({ ...base, wave: { ok: true, pos: -5, broke: true } }, false), false);
  const pool = between(sector, '  function memPack', '  function memOf');
  assert.doesNotMatch(pool, /!x\.zt; \}\)\.slice\(0, 5\)\.concat/, 'non-limit-up candidates must not be truncated before wave ranking');
});

test('daily recommendation ledger is idempotent per code/day and keeps date, first time, rise, sector and wave', () => {
  const c = context(), x = { c: '600000', n: '测试银行', pr: 10.2, p: 1.25, wave: { ok: true, pos: 31 } };
  const at = new Date('2026-12-04T10:06:00+08:00').getTime();
  c.jlRecDailyAddJL(x, '银行', '2026-12-04', at);
  c.jlRecDailyAddJL({ ...x, pr: 10.5, p: 3.8 }, '另一板块', '2026-12-04', at + 60000);
  const D = JSON.parse(c.__store.jl_rec_daily_v1).days['2026-12-04'];
  assert.equal(Object.keys(D).length, 1); assert.equal(D['600000'].pr, 10.2); assert.equal(D['600000'].p, 1.25);
  assert.equal(D['600000'].at, at); assert.equal(D['600000'].sec, '银行'); assert.equal(D['600000'].pos, 31);
});

test('watch recommendation view shows complete fields and migrates old records without inventing missing values', () => {
  const c = context();
  c.esc = s => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  c.lsGet = k => c.__store[k] ? JSON.parse(c.__store[k]) : null;
  c.pickStatsJL = (code, e) => ({ g: 2.34, px: e.pr * 1.0234 });
  c.byCode = () => null;
  c.jlRecDailyAddJL({ c: '600000', n: '测试银行', pr: 10.2, p: 1.25, wave: { ok: true, pos: 31 } }, '银行', '2026-12-04', new Date('2026-12-04T10:06:00+08:00').getTime());
  c.__store.jl_rec_v1 = JSON.stringify({ '000001': { day: '2026-12-03', pr: 9.8, n: '旧记录', sec: '旧板块' } });
  const h = c.jlDailyRecWatchHtmlJL();
  assert.match(h, /2026-12-04 · 推荐留档/); assert.match(h, /10:06 入榜/); assert.match(h, /推荐时 10.20 · 涨幅/);
  assert.match(h, /银行/); assert.match(h, /\+1.25%/); assert.match(h, /\+2.3%/);
  assert.match(h, /旧记录/); assert.match(h, /未记录/); assert.doesNotMatch(h, /\+0\.00%/); assert.match(index, /data-watch="recs">推荐/);
});
