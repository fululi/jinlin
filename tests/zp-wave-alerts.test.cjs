const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const read = name => fs.readFileSync(require.resolve('../' + name), 'utf8');
const war = read('jl_zp_war.html');
function section(start, end) {
  const i = war.indexOf(start), j = war.indexOf(end, i);
  assert.ok(i >= 0 && j > i);
  return war.slice(i, j);
}
function setup() {
  const notices = [], store = new Map();
  const c = { STK: { code: '600105', name: '永鼎股份' }, LIVE: { ts: '20261204100000' },
    RPL: false, liveToday: () => true, phaseNow: () => 'am',
    localStorage: { getItem: k => store.get(k), setItem: (k, v) => store.set(k, v) },
    document: { getElementById: () => null, createElement: () => ({
      setAttribute() {}, appendChild(n) { notices.push(n.textContent); }
    }), body: { appendChild() {} } }, setTimeout() {} };
  c.window = c;
  vm.createContext(c);
  vm.runInContext(read('jl_huo.js') + read('jl_bw.js') +
    section('function zpLinePopupJL', 'function jlSigLines') +
    section('function jlSigOnceJL', 'function jlSigLatch'), c);
  return { c, notices };
}

test('97.3 line uses latest data while panned, accepts exact touches and deduplicates the popup', () => {
  const { c, notices } = setup();
  const bars = [{ t: '202612040959' }, { t: '202612041000' }];
  const host = { __ind: '波段位置', __lv: '1分', __CB: bars, __args: { sess: '20261204' } };
  const el = { className: 'ssx', classList: { contains: () => false } };
  const lines = [{ id: '波段位置|ssx', lv: '1分', v: 97.315 }];
  const values = [99, 96];
  const g = { i0: 0, N: 2, pv: i => values[i] };
  const check = () => c.JLHuo._checkHL(host, el, g, lines);
  check(); g.N = 1; check();
  assert.deepEqual(notices, []);
  values[1] = 97.3; check(); check();
  assert.equal(notices.length, 1);
  assert.equal(notices[0], '永鼎股份 · 1分上穿上方高位97.3');
  values[1] = 99; check(); values[1] = 96; check(); values[1] = 99; check();
  assert.equal(notices.length, 2); assert.match(notices[1], /跌破/);
  bars[1].t = '202612041001'; values[1] = null; check(); values[1] = undefined; check();
  assert.equal(notices.length, 2);
  values[1] = 97; check(); assert.equal(notices.length, 3);
  bars[1].t = '202612041000'; values[1] = 99; check(); assert.equal(notices.length, 3);
  host.__lv = '5分'; check(); assert.equal(notices.length, 3);
});

test('wave popup names only the touched line and uses the actual direction', () => {
  const { c, notices } = setup();
  const host = { __ind: '波段位置', __lv: '1分', __CB: [{ t: '202612041000' }] };
  const lines = [93, 7].map(v => ({ id: '波段位置|ssx', lv: '1分', v }));
  const el = { className: 'ssx', classList: { contains: () => false } };
  for (const v of [95, 93, 9, 7, 5, 8]) c.JLHuo._checkHL(host, el, { pv: () => v }, lines);
  assert.deepEqual(notices, ['永鼎股份 · 1分跌破上方高位93', '永鼎股份 · 1分跌破下方低位7', '永鼎股份 · 1分上穿下方低位7']);
});

test('wave data arriving after first paint restores overlays and evaluates the new curve', async () => {
  const { c } = setup();
  let resolveData, paints = 0;
  c.JLHL = { fetchAll: () => new Promise(r => { resolveData = r; }), compute: () => ({ lv: {} }),
    posOf: () => [undefined, 97.3], NAME: { m1: '分时' } };
  const st = { s1: {}, node: { isConnected: true, style: {} }, afterDraw() { paints++; } };
  const bars = [{ t: '202612040959' }, { t: '202612041000' }];
  c.__zpSubAx = { bars, N: 2, i0: 0, x: i => i * 10, cw: 10, PL: 6, PR: 336, H: 100 };
  c.JLBw.feed(st, bars, '1分', '波段位置', '600105');
  assert.match(st.s1.innerHTML, /加载中/);
  resolveData({}); await new Promise(r => setImmediate(r));
  assert.equal(paints, 1); assert.equal(st.s1.__ax.pv(0), undefined);
  assert.equal(st.s1.__ax.pv(1), 97.3);
});

test('vertical wheel is consumed on plots even in intraday and drawing modes, left scroll strip passes it', () => {
  let wheel;
  const c = { window: { addEventListener: (_, fn) => { wheel = fn; } }, zsvg: () => null };
  vm.runInNewContext(section("  window.addEventListener('wheel'", '  var zpSpacePan'), c);
  for (const [selector, expected] of [['#ch', true], ['#zpHuoJL .sxbox svg', true], ['#zpScr', false]]) {
    let prevented = false;
    wheel({ deltaX: 0, deltaY: 50, target: { closest: s => s.split(',').includes(selector) },
      preventDefault() { prevented = true; } });
    assert.equal(prevented, expected);
  }
  assert.match(war, /#zpHuoJL \.sxbox svg\{touch-action:none!important\}/);
});
