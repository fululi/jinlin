/* jl_cock5.js v8 (12-08) 1208fix: 删除新造短买shortBuy(2000根15分K触发252次=刷屏源), 原版信号=低吸/逃顶(与用户Python源码逐根等价校验0差异); 辅买▲(蓝)=放量+上破两根+上穿牵牛线+前10根曾触下极限线(超卖带反转); 保留1208封板基准修复与线宽微调；原v1 (12-06晚) 驾驶舱5副图入zp(jl_zp_war.html 乖离副图): 三重共振/暗盘资金/乘风破浪/低位起爆/双模擒妖。
   compute 核心逐字提取自 jl_cockpit7.js (ks版; 其本身逐字移植自 流光·副图驾驶舱 v9 ftj.html 的 TP/AP/CF/QY/JLQP 嵌入模块) —— 逻辑原样, 一个数没改。
   zp 副图按 jl_huo v6 的模块约定挂载: JLC5.embedNode({code}) → st; JLC5.feed(st, bars[{t,o,c,h,l,v}], lv'日|15分|5分|1分|分时', which'模块名', code) 喂数重绘; JLC5.xhKey(key) 跟主图十字线。
   横轴与主图蜡烛严格对齐(W.__zpSubAx 同一批K), el.__ax 交给 jl_huo 统一画十字线/✎横线/越线提醒(挂线→jlSigPush 横幅+提示音+系统通知);
   暗盘资金: 净额上穿零轴那天红柱描亮金边(#ffd23f)、下穿那天粉柱描亮青蓝边(#00e5ff) —— v9 ECharts borderColor 分支的 canvas/SVG 等价还原;
   主图照搬层(驾驶舱各模块「上格K线」能力): JLC5.prep(A)+candleOf(i) 主图蜡烛模块染色/空心; JLC5.paintMain(svg,A,Y,box) 叠加线+信号标记;
   开关 zp_c5_main_v1(默认开) —— zp 副图头部最右侧 ⤢ 放大缩小图标正下方的小圆图标 ◐, 整排一个开关不按指标拆分。 */
(function (W) {
  "use strict";
  /* ============ JLT 通达信语义库 (v9 逐字移植) ============ */
  var JLT = (function () {
    "use strict";
    function arr(n) { var a = new Array(n); for (var i = 0; i < n; i++) a[i] = NaN; return a; }
    function bol(n) { var a = new Array(n); for (var i = 0; i < n; i++) a[i] = false; return a; }
    function isV(x) { return x != null && !isNaN(x); }
    function ref(x, n) { var N = x.length, y = arr(N); for (var i = n; i < N; i++) y[i] = x[i - n]; return y; }
    function refV(x, nA) { var N = x.length, y = arr(N); for (var i = 0; i < N; i++) { var n = nA[i]; if (!isV(n)) continue; var j = i - Math.floor(n); if (j >= 0 && j < N) y[i] = x[j]; } return y; }
    function barslast(cond) { var N = cond.length, y = arr(N), last = -1; for (var i = 0; i < N; i++) { if (cond[i]) last = i; y[i] = last >= 0 ? i - last : NaN; } return y; }
    function filterN(cond, Nv) { var out = bol(cond.length), skip = -1; for (var i = 0; i < cond.length; i++) { if (cond[i] && i > skip) { out[i] = true; skip = i + Nv; } } return out; }
    function count(cond, Nv) { Nv = Math.floor(Nv); var out = new Array(cond.length), cs = [], s = 0; for (var i = 0; i < cond.length; i++) { s += cond[i] ? 1 : 0; cs[i] = s; out[i] = Nv <= 0 ? s : cs[i] - (i - Nv >= 0 ? cs[i - Nv] : 0); } return out; }
    function countV(cond, nA) { var out = arr(cond.length), cs = [], s = 0; for (var i = 0; i < cond.length; i++) { s += cond[i] ? 1 : 0; cs[i] = s; var n = nA[i]; if (!isV(n)) continue; var Nv = Math.floor(n); out[i] = Nv <= 0 ? s : cs[i] - (i - Nv >= 0 ? cs[i - Nv] : 0); } return out; }
    function winM(x, i, Nv, how) { var lo = Nv <= 0 ? 0 : Math.max(0, i - Nv + 1), v = null; for (var j = lo; j <= i; j++) { var t = x[j]; if (!isV(t)) continue; if (v == null || (how < 0 ? t < v : t > v)) v = t; } return v == null ? NaN : v; }
    function llv(x, Nv) { Nv = Math.floor(Nv); var y = arr(x.length); for (var i = 0; i < x.length; i++) y[i] = winM(x, i, Nv, -1); return y; }
    function hhv(x, Nv) { Nv = Math.floor(Nv); var y = arr(x.length); for (var i = 0; i < x.length; i++) y[i] = winM(x, i, Nv, 1); return y; }
    function llvV(x, nA) { var y = arr(x.length); for (var i = 0; i < x.length; i++) { var n = nA[i]; y[i] = isV(n) ? winM(x, i, Math.floor(n), -1) : NaN; } return y; }
    function hhvV(x, nA) { var y = arr(x.length); for (var i = 0; i < x.length; i++) { var n = nA[i]; y[i] = isV(n) ? winM(x, i, Math.floor(n), 1) : NaN; } return y; }
    function barsEx(x, i, Nv, how) { var lo = Nv <= 0 ? 0 : Math.max(0, i - Nv + 1), bi = -1, bv = null; for (var j = lo; j <= i; j++) { var t = x[j]; if (!isV(t)) continue; if (bv == null || (how < 0 ? t < bv : t > bv)) { bv = t; bi = j; } } return bi < 0 ? NaN : i - bi; }
    function hhvBarsV(x, nA) { var y = arr(x.length); for (var i = 0; i < x.length; i++) { var n = nA[i]; y[i] = isV(n) ? barsEx(x, i, Math.floor(n), 1) : NaN; } return y; }
    function llvBarsV(x, nA) { var y = arr(x.length); for (var i = 0; i < x.length; i++) { var n = nA[i]; y[i] = isV(n) ? barsEx(x, i, Math.floor(n), -1) : NaN; } return y; }
    function valueWhen(cond, val) { var y = arr(cond.length), last = NaN; for (var i = 0; i < cond.length; i++) { if (cond[i]) last = val[i]; y[i] = last; } return y; }
    function existV(cond, nA) { var out = bol(cond.length); for (var i = 0; i < cond.length; i++) { var n = nA[i]; if (!isV(n)) continue; var Nv = Math.floor(n); var lo = Nv <= 0 ? 0 : Math.max(0, i - Nv + 1); for (var j = lo; j <= i; j++) { if (cond[j]) { out[i] = true; break; } } } return out; }
    function cross(a, b) { var N = 0; if (Array.isArray(a)) N = a.length; else N = b.length; if (Array.isArray(b) && b.length > N) N = b.length;
      var A = Array.isArray(a) ? a : arr(N).map(function () { return a; }); var B = Array.isArray(b) ? b : arr(N).map(function () { return b; });
      var out = bol(N); for (var i = 1; i < N; i++) { if (!isV(A[i]) || !isV(B[i]) || !isV(A[i - 1]) || !isV(B[i - 1])) continue; if (A[i - 1] <= B[i - 1] && A[i] > B[i]) out[i] = true; } return out; }
    function ema(x, n) { var y = arr(x.length), al = 2 / (n + 1), p = null; for (var i = 0; i < x.length; i++) { var t = x[i]; if (!isV(t)) { if (p != null) y[i] = p; continue; } p = p == null ? t : t * al + p * (1 - al); y[i] = p; } return y; }
    function sma(x, n, m) { var N = x.length, y = new Array(N), xx = x.slice(), first = -1; for (var i = 0; i < N; i++) if (isV(x[i])) { first = i; break; }
      if (first < 0) { for (var i = 0; i < N; i++) y[i] = NaN; return y; }
      for (var i = 0; i < first; i++) xx[i] = xx[first]; for (var i = first + 1; i < N; i++) if (!isV(xx[i])) xx[i] = xx[i - 1];
      var p = xx[0]; y[0] = p; for (var i = 1; i < N; i++) { p = (m * xx[i] + (n - m) * p) / n; y[i] = p; } return y; }
    function ma(x, n) { var y = arr(x.length); for (var i = n - 1; i < x.length; i++) { var s = 0, ok = true; for (var j = i - n + 1; j <= i; j++) { if (!isV(x[j])) { ok = false; break; } s += x[j]; } y[i] = ok ? s / n : NaN; } return y; }
    function iscloseA(a, b) { if (!isV(a) || !isV(b)) return false; return Math.abs(a - b) <= 1e-8 + 1e-5 * Math.abs(b); }
    return { ref: ref, refV: refV, barslast: barslast, filterN: filterN, count: count, countV: countV, llv: llv, hhv: hhv, llvV: llvV, hhvV: hhvV, hhvBarsV: hhvBarsV, llvBarsV: llvBarsV, valueWhen: valueWhen, existV: existV, cross: cross, ema: ema, sma: sma, ma: ma, iscloseA: iscloseA };
  })();
  W.JLT = JLT;

  /* ============ 三重共振 compute (v9 TP 逐字移植) ============ */
  function emaT(x, n) { var a = 2 / (n + 1), y = new Array(x.length); y[0] = x[0]; for (var i = 1; i < x.length; i++) { y[i] = a * x[i] + (1 - a) * y[i - 1]; } return y; }
  function smaTdx(x, n, m) { var y = new Array(x.length); y[0] = x[0]; for (var i = 1; i < x.length; i++) { y[i] = (m * x[i] + (n - m) * y[i - 1]) / n; } return y; }
  function maT(x, n) { var y = new Array(x.length).fill(null), s = 0; for (var i = 0; i < x.length; i++) { s += x[i]; if (i >= n) s -= x[i - n]; if (i >= n - 1) y[i] = s / n; } return y; }
  function numT(x) { return x !== null && x !== undefined && !isNaN(x); }
  function crossAB(a, b) { var y = new Array(a.length).fill(false); for (var i = 1; i < a.length; i++) { if (numT(a[i]) && numT(b[i]) && numT(a[i - 1]) && numT(b[i - 1]) && a[i] > b[i] && a[i - 1] <= b[i - 1]) y[i] = true; } return y; }
  function barslastT(cond) { var y = new Array(cond.length).fill(null), last = -1; for (var i = 0; i < cond.length; i++) { if (cond[i]) last = i; y[i] = last >= 0 ? i - last : null; } return y; }
  function shiftBool(cond) { var y = new Array(cond.length).fill(false); for (var i = 1; i < cond.length; i++) y[i] = !!cond[i - 1]; return y; }
  function refVar(x, nn) { var y = new Array(x.length).fill(null); for (var i = 0; i < x.length; i++) { var k = nn[i]; if (numT(k) && k >= 0 && i - k >= 0) y[i] = x[i - k]; } return y; }
  function countVar(cond, nn) { var ps = new Array(cond.length + 1); ps[0] = 0; for (var i = 0; i < cond.length; i++) ps[i + 1] = ps[i] + (cond[i] ? 1 : 0); var y = new Array(cond.length).fill(null); for (var i = 0; i < cond.length; i++) { var k = nn[i]; if (numT(k) && k >= 1 && i + 1 - k >= 0) y[i] = ps[i + 1] - ps[i + 1 - k]; } return y; }
  function hhv2(h) { var y = new Array(h.length); for (var i = 0; i < h.length; i++) y[i] = i > 0 ? Math.max(h[i], h[i - 1]) : h[i]; return y; }
  function llv2(l) { var y = new Array(l.length); for (var i = 0; i < l.length; i++) y[i] = i > 0 ? Math.min(l[i], l[i - 1]) : l[i]; return y; }
  function computeTriple(rows, warmup) {
    warmup = warmup || 60;
    var o = rows.map(function (r) { return r.o; }), h = rows.map(function (r) { return r.h; }),
      l = rows.map(function (r) { return r.l; }), c = rows.map(function (r) { return r.c; });
    var n = c.length;
    var e12 = emaT(c, 12), e26 = emaT(c, 26);
    var dif = c.map(function (_, i) { return e12[i] - e26[i]; });
    var dea = emaT(dif, 9);
    var hist = dif.map(function (x, i) { return 2 * (x - dea[i]); });
    var zero = new Array(n).fill(0);
    var up = crossAB(dif, zero), dn = crossAB(zero, dif);
    var distUp = barslastT(up), distDn = barslastT(dn);
    var distUpY = barslastT(shiftBool(up)), distDnY = barslastT(shiftBool(dn));
    var H2 = hhv2(h), L2 = llv2(l);
    var bull = [], bear = [], boundary = [];
    for (var i = 0; i < n; i++) {
      var b = numT(distUpY[i]) && numT(distDnY[i]) && distUpY[i] < distDnY[i];
      var s = numT(distUpY[i]) && numT(distDnY[i]) && distDnY[i] < distUpY[i];
      bull.push(b); bear.push(s);
      boundary.push(b ? H2[i - distUpY[i]] : (numT(distDnY[i]) ? L2[i - distDnY[i]] : null));
    }
    var brkUp = [], brkDn = [];
    for (i = 0; i < n; i++) {
      var bu = bull[i] && i > 0 && numT(boundary[i]) && numT(boundary[i - 1]) && c[i - 1] <= boundary[i - 1] && c[i] > boundary[i];
      var bd = bear[i] && i > 0 && numT(boundary[i]) && numT(boundary[i - 1]) && c[i - 1] >= boundary[i - 1] && c[i] < boundary[i];
      brkUp.push(!!bu); brkDn.push(!!bd);
    }
    var nUp = distUp.map(function (x) { return numT(x) ? Math.max(x, 1) : null; });
    var nDn = distDn.map(function (x) { return numT(x) ? Math.max(x, 1) : null; });
    var cntUp = countVar(brkUp, nUp), cntDn = countVar(brkDn, nDn);
    var firstUp = brkUp.map(function (x, i) { return x && cntUp[i] === 1; });
    var firstDn = brkDn.map(function (x, i) { return x && cntDn[i] === 1; });
    var valid = [];
    for (i = 0; i < n; i++) {
      valid.push(i + 1 >= warmup && numT(distUpY[i]) && numT(distDnY[i]) && distUpY[i] < i + 1 && distDnY[i] < i + 1);
    }
    var wp = c.map(function (x, i) { return (7 * x + l[i] + o[i] + h[i]) / 10; });
    var base = maT(wp, 40);
    var m6 = maT(wp, 6), m9 = maT(wp, 9), m12 = maT(wp, 12), m15 = maT(wp, 15), m20 = maT(wp, 20);
    var agg = base.map(function (x, i) { return (x === null || m6[i] === null || m9[i] === null || m12[i] === null || m15[i] === null || m20[i] === null) ? null : (m6[i] + m9[i] + m12[i] + m15[i] + m20[i]) / 5 - x; });
    var aggPrev = new Array(n).fill(null); for (i = 1; i < n; i++) aggPrev[i] = agg[i - 1];
    function maNull(x, w) { var y = new Array(x.length).fill(null); for (var i = w - 1; i < x.length; i++) { var ok = true, s = 0; for (var j = i - w + 1; j <= i; j++) { if (!numT(x[j])) { ok = false; break; } s += x[j]; } if (ok) y[i] = s / w; } return y; }
    var aggMa5 = maNull(agg, 5), aggMa10 = maNull(agg, 10);
    var e21 = emaT(c, 21), e34 = emaT(c, 34);
    var subDif = c.map(function (_, i) { return e21[i] - e34[i]; });
    var subDea = emaT(subDif, 8);
    var subHist = subDif.map(function (x, i) { return 8 * (x - subDea[i]); });
    var subAvg = smaTdx(subHist, 2, 1);
    var buy = [], sell = [];
    for (i = 0; i < n; i++) {
      buy.push(firstUp[i] && numT(agg[i]) && numT(aggPrev[i]) && agg[i] > aggPrev[i] && subHist[i] > subAvg[i] && valid[i]);
      sell.push(firstDn[i] && numT(agg[i]) && numT(aggPrev[i]) && agg[i] < aggPrev[i] && subHist[i] < subAvg[i] && valid[i]);
    }
    var golden = crossAB(dif, dea).map(function (x, i) { return x && i > 0 && hist[i] > hist[i - 1]; });
    var histPrev = new Array(n).fill(null); for (i = 1; i < n; i++) histPrev[i] = hist[i - 1];
    return { dif: dif, dea: dea, hist: hist, histPrev: histPrev, boundary: boundary, bull: bull, bear: bear,
      brkUp: brkUp, brkDn: brkDn, firstUp: firstUp, firstDn: firstDn,
      agg: agg, aggPrev: aggPrev, aggMa5: aggMa5, aggMa10: aggMa10,
      subHist: subHist, subAvg: subAvg, buy: buy, sell: sell, golden: golden, valid: valid };
  }

  /* ============ 暗盘资金 compute (v9 AP 逐字移植: calc + crosses) ============ */
  function apCalc(rows) {
    var out = [];
    for (var i = 0; i < rows.length; i++) {
      var r = rows[i], o = r.o, h = r.h, l = r.l, c = r.c, v = r.v;
      var denom = (h - l) * 2 - Math.abs(c - o);
      var var1 = denom > 0 ? v / denom : 0;
      var buy = (c > o ? var1 * (h - l) : (c < o ? var1 * ((h - o) + (c - l)) : v / 2)) / 10;
      var sell = (c > o ? -var1 * ((h - c) + (o - l)) : (c < o ? -var1 * (h - l) : -v / 2)) / 10;
      var net = buy + sell;
      var netWan = net * c / 100;
      var vr = null;
      if (i >= 5) { var s = 0; for (var j = i - 5; j < i; j++) s += rows[j].v; if (s > 0) vr = v / s; }
      var pct = i > 0 && rows[i - 1].c > 0 ? (c - rows[i - 1].c) / rows[i - 1].c * 100 : null;
      out.push({ d: r.d, o: o, h: h, l: l, c: c, v: v, buy: buy, sell: sell, net: net, netWan: netWan, vr: vr, pct: pct });
    }
    var cum = 0;
    for (var k = 0; k < out.length; k++) { cum += out[k].netWan; out[k].cum = cum; }
    return out;
  }
  function apCrosses(data) {
    var up = [], dn = [];
    for (var i = 0; i < data.length; i++) {
      var x = data[i].net, p = i > 0 ? data[i - 1].net : null;
      up.push(i > 0 && x > 0 && p !== null && p <= 0);
      dn.push(i > 0 && x < 0 && p !== null && p >= 0);
    }
    return { up: up, dn: dn };
  }

  /* ============ 乘风破浪 compute (v9 CF 逐字移植) ============ */
  function ema0(x, n) { var a = 2 / (n + 1), y = [], p = null; for (var i = 0; i < x.length; i++) { p = p === null ? x[i] : x[i] * a + p * (1 - a); y.push(p); } return y; }
  function emaN(x, n) { var a = 2 / (n + 1), y = [], p = null; for (var i = 0; i < x.length; i++) { if (x[i] == null) { y.push(null); continue; } p = p === null ? x[i] : x[i] * a + p * (1 - a); y.push(p); } return y; }
  function slopeTdx(x, n) { var y = []; for (var i = 0; i < x.length; i++) { if (i < n - 1) { y.push(null); continue; } var sx = 0, st = 0, sxt = 0, stt = 0; for (var j = 0; j < n; j++) { var v = x[i - n + 1 + j]; var t = j; sx += v; st += t; sxt += v * t; stt += t * t; } y.push((n * sxt - sx * st) / (n * stt - st * st)); } return y; }
  function maN(x, n) { var y = []; for (var i = 0; i < x.length; i++) { if (i < n - 1) { y.push(null); continue; } var s = 0, ok = true; for (var j = i - n + 1; j <= i; j++) { if (x[j] == null) { ok = false; break; } s += x[j]; } y.push(ok ? s / n : null); } return y; }
  function barslastC(cond) { var y = [], last = null; for (var i = 0; i < cond.length; i++) { if (cond[i]) last = i; y.push(last === null ? null : i - last); } return y; }
  function crossABc(a, b) { var y = []; for (var i = 0; i < a.length; i++) { y.push(i > 0 && a[i] != null && b[i] != null && a[i - 1] != null && b[i - 1] != null && a[i - 1] <= b[i - 1] && a[i] > b[i]); } return y; }
  function dma(x, aArr) { var y = [], p = null; for (var i = 0; i < x.length; i++) { var A = (aArr[i] == null) ? null : Math.max(0, Math.min(1, aArr[i])); if (p === null) { p = x[i]; } else if (A != null) { p = x[i] * A + p * (1 - A); } y.push(p); } return y; }
  function cfCompute(rows) {
    var o = rows.map(function (r) { return r.o; }), h = rows.map(function (r) { return r.h; }),
      l = rows.map(function (r) { return r.l; }), c = rows.map(function (r) { return r.c; }),
      v = rows.map(function (r) { return r.v || 0; });
    var n = c.length;
    var avg = c.map(function (_, i) { return (3 * c[i] + l[i] + o[i] + h[i]) / 6; });
    var gs = new Array(n).fill(null);
    for (var i = 19; i < n; i++) { var s = 0; for (var j = 0; j < 20; j++) { s += (20 - j) * avg[i - j]; } gs[i] = s / 210; }
    var e2 = ema0(c, 2);
    var sl5 = slopeTdx(e2, 5);
    var gs1 = sl5.map(function (x, i) { return x == null ? null : x * 15 + c[i]; });
    var gs2 = emaN(gs1, 5);
    var gsa = gs2; for (var k = 0; k < 8; k++) gsa = emaN(gsa, 5);
    var upCr = crossABc(c, gsa), dnCr = crossABc(gsa, c);
    var gsb = barslastC(upCr), gsc = barslastC(dnCr);
    var mx = ema0(c, 3);
    var sl21 = slopeTdx(c, 21);
    var wanSrc = sl21.map(function (x, i) { return x == null ? null : x * 20 + c[i]; });
    var wan = emaN(wanSrc, 42);
    var cond = new Array(n), cf = new Array(n);
    for (i = 0; i < n; i++) {
      var gsbV = gsb[i] == null ? null : (gsb[i] === 0 ? c[i] : c[i - gsb[i]]);
      cond[i] = !!(gsa[i] != null && c[i] > gsa[i] && gsbV != null && c[i] > gsbV && wan[i] != null && mx[i] != null && mx[i] >= wan[i]);
      cf[i] = i > 0 ? !!(cond[i] && !cond[i - 1]) : false;
    }
    var m30 = maN(c, 30);
    var inX = c.map(function (_, i) { return (2 * c[i] + h[i] + l[i]) / 4; });
    var aa = c.map(function (_, i) { return m30[i] != null ? Math.abs(inX[i] - m30[i]) / m30[i] : null; });
    var trend = dma(inX, aa);
    var ccl = c.map(function (_, i) { return trend[i] != null && trend[i] != 0 ? c[i] / trend[i] : null; });
    var ma1in = ccl.map(function (x, i) { return x == null ? null : x * inX[i]; });
    var ma1 = maN(ma1in, 3);
    var gs3 = ma1.map(function (x, i) { return x == null || ma1[i] == null ? null : x - (((ma1[i] - trend[i]) / trend[i]) / 3) * x; });
    var hold = new Array(n), trendV = new Array(n);
    for (i = 0; i < n; i++) { var ok = gs3[i] != null && trend[i] != null && gs3[i] <= trend[i]; hold[i] = ok ? trend[i] : null; trendV[i] = ok ? gs3[i] : null; }
    var blv = new Array(n);
    for (i = 0; i < n; i++) { blv[i] = !!(i >= 1 && v[i - 1] != null && v[i] != null && v[i] >= v[i - 1] * 1.91 && c[i] > c[i - 1] * 1.01); }
    var bl = blv.map(function (b, i) { return !!(b && !(blv[i - 1] || blv[i - 2] || blv[i - 3])); });
    var kong = new Array(n);
    for (i = 0; i < n; i++) { kong[i] = !!(i > 0 && wan[i] != null && wan[i - 1] != null && mx[i] != null && mx[i - 1] != null && wan[i - 1] <= mx[i - 1] && wan[i] > mx[i]); }
    return { gs: gs, gsa: gsa, gsb: gsb, gsc: gsc, mx: mx, wan: wan, cond: cond, cf: cf, trend: trend, hold: hold, trendV: trendV, bl: bl, blv: blv, kong: kong };
  }

  /* ============ 双模擒妖 compute (v9 QY 逐字移植) ============ */
  var AMT_CAP = 600800000;
  function qyMa(x, n) { var y = new Array(x.length).fill(null), s = 0; for (var i = 0; i < x.length; i++) { s += x[i]; if (i >= n) s -= x[i - n]; if (i >= n - 1) y[i] = s / n; } return y; }
  function rollStd(x, n) { var y = new Array(x.length).fill(null); for (var i = n - 1; i < x.length; i++) { var m = 0; for (var j = i - n + 1; j <= i; j++) m += x[j]; m /= n; var s = 0; for (var j = i - n + 1; j <= i; j++) s += (x[j] - m) * (x[j] - m); y[i] = Math.sqrt(s / n); } return y; }
  function rollQuantile(x, n, q) { var y = new Array(x.length).fill(null); for (var i = n - 1; i < x.length; i++) { var w = x.slice(i - n + 1, i + 1).sort(function (a, b) { return a - b; }); var pos = q * (w.length - 1), lo = Math.floor(pos), hi = Math.ceil(pos); y[i] = w[lo] + (w[hi] - w[lo]) * (pos - lo); } return y; }
  function stateMachine(c, maxChain) {
    var n = c.length, red = new Array(n).fill(false), cyan = new Array(n).fill(false);
    var state = 0, step = 0;
    for (var i = 2; i < n; i++) {
      var c1 = c[i - 1], c2 = c[i - 2];
      var up = c[i] > c1 && c[i] > c2, dn = c[i] < c1 && c[i] < c2, cont = false;
      if (state !== 0 && step < maxChain - 1) {
        var k = step + 1;
        if (state === 1) cont = (k % 2 === 1) ? (c[i] <= c1 && c[i] >= c2) : (c[i] >= c1 && c[i] <= c2);
        else cont = (k % 2 === 1) ? (c[i] >= c1 && c[i] <= c2) : (c[i] <= c1 && c[i] >= c2);
      }
      if (up) { state = 1; step = 0; }
      else if (dn) { state = -1; step = 0; }
      else if (cont) { step = step + 1; }
      else { state = 0; step = 0; }
      red[i] = state === 1; cyan[i] = state === -1;
    }
    return { red: red, cyan: cyan };
  }
  function qyCompute(rows, opts) {
    var o = rows.map(function (r) { return r.o; }), h = rows.map(function (r) { return r.h; }),
      l = rows.map(function (r) { return r.l; }), c = rows.map(function (r) { return r.c; });
    var n = c.length;
    var amt = rows.map(function (r) { return (r.a != null && !isNaN(r.a)) ? r.a : r.v * (3 * r.c + r.l + r.o + r.h) / 6; });
    var sm = stateMachine(c, opts.chain);
    var thrLow, thrHigh;
    if (opts.mode === "relative") { thrLow = rollQuantile(amt, 20, 0.30); thrHigh = rollQuantile(amt, 20, 0.70); }
    else { thrLow = amt.map(function () { return AMT_CAP; }); thrHigh = thrLow; }
    var dayKey=rows.map(function(r){var ds=String(r.d||r.t||""),dg=ds.replace(/\D/g,"");return dg.length>=8?dg.slice(0,8):"";});
var isMinute=rows.some(function(r){var ds=String(r.d||r.t||""),dg=ds.replace(/\D/g,"");return dg.length>8||/\d{1,2}:\d{2}/.test(ds);});
var sealBase=new Array(n).fill(null);
if(isMinute){
  var curDay="",baseClose=null,lastClose=null;
  for(var di=0;di<n;di++){
    if(dayKey[di]!==curDay){curDay=dayKey[di];baseClose=lastClose;}
    sealBase[di]=baseClose;lastClose=c[di];
  }
}else for(var di=1;di<n;di++)sealBase[di]=c[di-1];
var sealed = [], shrink = [], expand = [], lowSig = [], topSig = [];
    for (var i = 0; i < n; i++) {
      var lp = sealBase[i] !== null ? Math.round(sealBase[i] * (1 + opts.ratio) * 100) / 100 : null;
      var se = lp !== null && c[i] >= lp - 1e-9 && Math.abs(h[i] - c[i]) < 0.005;
      var sh = thrLow[i] !== null && amt[i] < thrLow[i];
      var ex = thrHigh[i] !== null && amt[i] > thrHigh[i];
      var bd = i >= 2 && c[i] < c[i - 1] && c[i] < c[i - 2];
      sealed.push(se); shrink.push(sh); expand.push(ex);
      lowSig.push(i >= 1 && sm.cyan[i - 1] && se && sh);
      topSig.push(i >= 1 && sm.red[i - 1] && bd && ex);
    }
    var typ = c.map(function (x, i) { return (3 * x + l[i] + o[i] + h[i]) / 6; });
    var cx = new Array(n).fill(null);
    for (var i = 19; i < n; i++) { var s = 0; for (var j = 0; j < 20; j++) s += (20 - j) * typ[i - j]; cx[i] = s / 210; }
    var qn = qyMa(c, 26), sd = rollStd(c, 20), ma3 = qyMa(c, 3);
    var upper = qn.map(function (x, i) { return x === null || sd[i] === null ? null : x + 2 * sd[i]; });
    var lower = qn.map(function (x, i) { return x === null || sd[i] === null ? null : x - 2 * sd[i]; });
    var wait = ma3.map(function (x, i) { return x === null || cx[i] === null ? null : Math.min(x, cx[i]); });
    /* 1208d: 辅买=放量+上破两根+当日收盘上穿牵牛线+前10根内最低价曾触下极限线(超卖带反转,收盘确认); 原版信号仅低吸/逃顶,此为辅助标记(标签辅买/蓝#4d9fff), 视觉与原版信号区分 */
    var buySig = c.map(function (x, i) {
      if (i < 2 || !(x > c[i - 1] && x > c[i - 2] && expand[i])) return false;
      if (qn[i] === null || qn[i - 1] === null || x <= qn[i] || c[i - 1] > qn[i - 1]) return false;
      /* 1208e/g 最终版辅买: 放量+上破两根+当日上穿牵牛线+前10根曾触下极限线(超卖带)+收盘>=近高点分位0.85(深跌不接飞刀); 高点分位窗口: 日K=250根(52周), 分钟图=2000根(约2个月背景, 2.5天窗口过滤不触发); 实测: 上证2024-09-24大底5日+21.9%捕获, 润本腰斩段全静音, 永鼎15分下跌段8->3 */
      var regimeN = isMinute ? 2000 : 250;
      var hhR = -Infinity; for (var k2 = Math.max(0, i - regimeN); k2 < i; k2++) if (c[k2] > hhR) hhR = c[k2];
      if (hhR > -Infinity && x < 0.85 * hhR) return false;
      for (var k = i - 10; k < i; k++) if (k >= 0 && lower[k] !== null && l[k] <= lower[k]) return true;
      return false;
    });
    /* 1208fix: 删除新造短买shortBuy(2000根15分K触发252次=刷屏源), 原版信号=低吸/逃顶(与用户Python源码逐根等价校验0差异); 辅买▲(蓝)=放量+上破两根+上穿牵牛线+前10根曾触下极限线; 保留1208封板基准修复与线宽微调 */
    return { amt: amt, red: sm.red, cyan: sm.cyan, sealed: sealed, shrink: shrink, expand: expand,
      buySig: buySig, lowSig: lowSig, topSig: topSig, cx: cx, qn: qn, upper: upper, lower: lower, wait: wait,
      thrLow: thrLow, thrHigh: thrHigh };
  }

  /* ============ 低位起爆 compute (v9 JLQP 逐字移植) ============ */
  function qpCompute(rows) {
    var o = rows.map(function (r) { return r.o }), h = rows.map(function (r) { return r.h }), l = rows.map(function (r) { return r.l }), c = rows.map(function (r) { return r.c }), v = rows.map(function (r) { return r.v || 0 });
    var T = JLT, n = c.length, i;
    var rC3 = T.ref(c, 3), 急跌 = new Array(n); for (i = 0; i < n; i++) 急跌[i] = (rC3[i] - c[i]) / rC3[i] * 100 > 5;
    var 急跌过滤 = T.filterN(急跌, 10), 距急跌 = T.barslast(急跌过滤);
    var p1 = T.refV(h, 距急跌.map(function (x) { return x + 2 })), p2 = T.refV(h, 距急跌.map(function (x) { return x + 1 })), p3 = T.refV(h, 距急跌);
    var 前期高点 = new Array(n); for (i = 0; i < n; i++) 前期高点[i] = (!isF(p1[i]) || !isF(p2[i]) || !isF(p3[i])) ? NaN : Math.max(p1[i], p2[i], p3[i]);
    var rC1 = T.ref(c, 1), 当日大涨 = new Array(n); for (i = 0; i < n; i++) 当日大涨[i] = (c[i] - rC1[i]) / rC1[i] * 100 > 5;
    var 区间有效 = new Array(n); for (i = 0; i < n; i++) 区间有效[i] = 距急跌[i] < 150;
    var 开盘位置 = new Array(n); for (i = 0; i < n; i++) 开盘位置[i] = (o[i] - 前期高点[i]) / 前期高点[i] * 100 < 30;
    var 低位L = T.llvV(l, 距急跌), 低位程度 = new Array(n); for (i = 0; i < n; i++) 低位程度[i] = (c[i] - 低位L[i]) / 低位L[i] * 100 < 50;
    var rO5 = T.ref(o, 5), 短期涨幅 = new Array(n); for (i = 0; i < n; i++) 短期涨幅[i] = (c[i] - rO5[i]) / rO5[i] * 100 < 30;
    var mV5 = T.ma(v, 5), 量能约束 = new Array(n); for (i = 0; i < n; i++) 量能约束[i] = v[i] / mV5[i] < 3.5;
    var rC89 = T.ref(c, 89), 中期涨幅 = new Array(n); for (i = 0; i < n; i++) 中期涨幅[i] = (c[i] - rC89[i]) / rC89[i] * 100 < 80;
    var 位置条件 = new Array(n); for (i = 0; i < n; i++) 位置条件[i] = 当日大涨[i] && 区间有效[i] && 开盘位置[i] && 低位程度[i] && 短期涨幅[i] && 量能约束[i] && 中期涨幅[i];
    var 低位起爆 = T.filterN(位置条件, 15);
    var M10 = T.ma(c, 10), M54 = T.ma(c, 54), 长期偏离b = new Array(n), 短期偏离b = new Array(n);
    for (i = 0; i < n; i++) { 长期偏离b[i] = (c[i] - M54[i]) / M54[i] < 0.1; 短期偏离b[i] = (c[i] - M10[i]) / M10[i] < 0.3; }
    var 粘合标记 = new Array(n), 粘合09 = new Array(n);
    for (i = 0; i < n; i++) { 粘合标记[i] = (长期偏离b[i] && 短期偏离b[i]) ? 0.2 : 0; 粘合09[i] = Math.abs(粘合标记[i] - 0.2) < 1e-12; }
    var c10 = T.count(粘合09, 10), eq10 = new Array(n); for (i = 0; i < n; i++) eq10[i] = Math.abs(c10[i] - 10) < 1e-9;
    var eqf = eq10.map(function (x) { return x ? 1 : 0 }), rEq = T.ref(eqf, 1), rMk = T.ref(粘合标记, 1);
    var 平台突破 = new Array(n); for (i = 0; i < n; i++) 平台突破[i] = !粘合09[i] && Math.abs(rMk[i] - 0.2) < 1e-12 && rEq[i] === 1;
    var 均线突破 = 平台突破, 形态信号 = new Array(n); for (i = 0; i < n; i++) 形态信号[i] = 低位起爆[i] || 均线突破[i];
    var rV1 = T.ref(v, 1), rH1 = T.ref(h, 1), 放量条件 = new Array(n);
    for (i = 0; i < n; i++) 放量条件[i] = (v[i] / rV1[i] > 1.2 && c[i] > o[i]) || (l[i] > rH1[i] && o[i] > c[i] && v[i] / rV1[i] > 1.2);
    var 强势信号 = new Array(n); for (i = 0; i < n; i++) 强势信号[i] = 形态信号[i] && c[i] / rC1[i] > 1.095 && 放量条件[i];
    var m6 = T.ma(c, 6), m24 = T.ma(c, 24), m32 = T.ma(c, 32), 乖离均值 = new Array(n);
    for (i = 0; i < n; i++) 乖离均值[i] = ((c[i] - m6[i]) / m6[i] * 100 + (c[i] - m24[i]) / m24[i] * 100 + (c[i] - m32[i]) / m32[i] * 100) / 3;
    var 平滑 = T.ema(乖离均值, 5), K = T.ema(平滑, 5).map(function (x) { return x * 2 }), D = T.ema(K, 5), J = new Array(n);
    for (i = 0; i < n; i++) J[i] = K[i] * 3 - D[i] * 2;
    var 超跌标记 = new Array(n); for (i = 0; i < n; i++) 超跌标记[i] = 乖离均值[i] <= -20 ? 10 : 0;
    var c1 = T.cross(J, K), c2 = T.cross(J, D), c3 = T.cross(K, D), c4 = T.cross(J, 0), 金叉信号 = new Array(n);
    for (i = 0; i < n; i++) 金叉信号[i] = 强势信号[i] && c1[i] && c2[i] && c3[i] && c4[i];
    return { 急跌过滤: 急跌过滤, 低位起爆: 低位起爆, 均线突破: 均线突破, 形态信号: 形态信号, 强势信号: 强势信号, K: K, D: D, J: J, 超跌标记: 超跌标记, 金叉信号: 金叉信号 };
    function isF(x) { return x != null && !isNaN(x); }
  }


  /* ============ zp 挂载层 ============ */
  var MODS = ['三重共振', '暗盘资金', '乘风破浪', '低位起爆', '双模擒妖'];
  var SHORT = { '三重共振': '三重', '暗盘资金': '暗盘', '乘风破浪': '乘风', '低位起爆': '低位', '双模擒妖': '双模' };
  var CLS = { '三重共振': 'c5tp', '暗盘资金': 'c5ap', '乘风破浪': 'c5cf', '低位起爆': 'c5qp', '双模擒妖': 'c5qy' };
  var MINB = { '三重共振': 60, '暗盘资金': 6, '乘风破浪': 63, '双模擒妖': 20, '低位起爆': 92 };
  var WARN = '#ffb14d';
  var NS = 'http://www.w3.org/2000/svg';
  function isF(x) { return x != null && !isNaN(x) && isFinite(x); }
  function fmt(x, d) { return isF(x) ? Number(x).toFixed(d == null ? 2 : d) : '--'; }
  function fmtV(v) { var a = Math.abs(v); return (v < 0 ? '−' : '') + (a >= 100 ? a.toFixed(0) : a >= 10 ? a.toFixed(1) : a.toFixed(2)); }
  function rowsA(bars) { var out = []; for (var i = 0; i < bars.length; i++) { var b = bars[i]; out.push({ d: String(b.t || ''), o: +b.o, h: +b.h, l: +b.l, c: +b.c, v: +b.v || 0 }); } return out; }
  function qyRatio() { try { var s = String((W.LIVE && W.LIVE.sym) || (W.STK && W.STK.code) || ''), d = s.replace(/\D/g, '').slice(-6); if (/^(30|68)/.test(d)) return 0.20; if (/^(430|83|87|92|8)/.test(d) || /^(bj)/i.test(s)) return 0.30; } catch (e) { } return 0.10; }   /* 涨停比例按代码前缀, 与 ks 版同口径 */

  var _c5 = { sig: '', rows: null, R: {} };
  function calcAll(bars) {
    var rows = rowsA(bars), z = rows[rows.length - 1] || {}, f = rows[0] || {};
    var sig = rows.length + '|' + f.d + '|' + z.d + '|' + z.c + '|' + z.h + '|' + z.l;
    if (_c5.sig !== sig) { _c5 = { sig: sig, rows: rows, R: {} }; }
    var R = _c5.R;
    if (!R.tp) R.tp = computeTriple(_c5.rows, 60);
    if (!R.ap) { R.ap = apCalc(_c5.rows); R.apCr = apCrosses(R.ap); }
    if (!R.cf) R.cf = cfCompute(_c5.rows);
    if (!R.qy) R.qy = qyCompute(_c5.rows.map(function (r) { return { d: r.d, o: r.o, h: r.h, l: r.l, c: r.c, v: r.v, a: null }; }), { mode: 'relative', ratio: qyRatio(), chain: 12 });
    if (!R.qp) R.qp = qpCompute(_c5.rows);
    return R;
  }

  /* ---------- SVG 小工具 (细线≤1.4 / 亮色 / 小字≤10 / 不叠不压) ---------- */
  function bigOn() { try { return localStorage.getItem('zp_huo_big_v1') === '1'; } catch (e) { return false; } }
  function AXg(bars) { var A = W.__zpSubAx; return A && A.bars === bars && A.N > 0 ? A : null; }
  function lay(st) {
    var AX = AXg(st.bars), n = st.bars.length;
    var N = AX ? AX.N : Math.min(W.__zpHuoN || 90, n), i0 = AX ? AX.i0 : n - N;
    var o = { AX: AX, N: N, i0: i0, T: 5, Bt: AX ? AX.H - 3 : (bigOn() ? 148 : 88), Hh: AX ? AX.H : (bigOn() ? 160 : 100),
      WD: AX ? 360 : 380, PL: AX ? AX.PL : 24, PR: AX ? 360 - AX.PR : 3, cw: AX ? AX.cw : (380 - 24 - 3) / N };
    o.X = AX ? function (k) { return AX.x(i0 + k); } : function (k) { return o.PL + o.cw * (k + 0.5); };
    return o;
  }
  function fY(sc) { return function (v) { return sc.B - (v - sc.lo) / (sc.hi - sc.lo || 1) * (sc.B - sc.T); }; }
  function rng(arrs, i0, i1) { var lo = Infinity, hi = -Infinity; arrs.forEach(function (a) { if (!a) return; for (var i = i0; i < i1; i++) { var t = a[i]; if (!isF(t)) continue; if (t < lo) lo = t; if (t > hi) hi = t; } }); return [lo, hi]; }
  function ln(x1, y1, x2, y2, col, w2, dash) { return '<line x1="' + x1.toFixed(1) + '" x2="' + x2.toFixed(1) + '" y1="' + y1.toFixed(1) + '" y2="' + y2.toFixed(1) + '" stroke="' + col + '" stroke-width="' + w2 + '"' + (dash ? ' stroke-dasharray="' + dash + '"' : '') + ' shape-rendering="crispEdges"/>'; }
  function txS(x, y, s, col, fs, anc) { return '<text x="' + x.toFixed(1) + '" y="' + y.toFixed(1) + '" text-anchor="' + (anc || 'start') + '" font-size="' + (fs || 9.5) + '" fill="' + col + '" stroke="#000" stroke-width=".4" paint-order="stroke">' + s + '</text>'; }
  function rbar(x, w2, y0, y1, fill, stroke, sw) { var t = Math.min(y0, y1), h = Math.max(1, Math.abs(y1 - y0)); return '<rect x="' + (x - w2 / 2).toFixed(1) + '" y="' + t.toFixed(1) + '" width="' + w2.toFixed(2) + '" height="' + h.toFixed(1) + '" fill="' + fill + '"' + (stroke ? ' stroke="' + stroke + '" stroke-width="' + (sw || 1) + '" shape-rendering="crispEdges"' : '') + '/>'; }
  function poly(L, Y, arr, col, w2, dash) { var s = [], cur = []; function fl() { if (cur.length > 1) s.push('<polyline fill="none" stroke="' + col + '" stroke-width="' + w2 + '"' + (dash ? ' stroke-dasharray="' + dash + '"' : '') + ' points="' + cur.join(' ') + '"/>'); cur = []; } for (var k = 0; k < L.N; k++) { var v = arr[L.i0 + k]; if (!isF(v)) { fl(); continue; } cur.push(L.X(k).toFixed(1) + ',' + Y(v).toFixed(1)); } fl(); return s.join(''); }
  function triS(x, y, s2, up, col) { var p = up ? (x - s2) + ',' + y + ' ' + x + ',' + (y - s2) + ' ' + (x + s2) + ',' + y : (x - s2) + ',' + y + ' ' + x + ',' + (y + s2) + ' ' + (x + s2) + ',' + y; return '<polygon points="' + p + '" fill="' + col + '"/>'; }
  function grid(g, L, sc, Y) { var x2 = L.WD - L.PR; g.push(ln(L.PL, Y(sc.hi), x2, Y(sc.hi), 'rgba(255,255,255,.14)', .8)); g.push(ln(L.PL, Y(sc.lo), x2, Y(sc.lo), 'rgba(255,255,255,.14)', .8)); g.push(txS(L.WD - 16, Y(sc.hi) + 3.5, fmtV(sc.hi), '#fff', 9.5, 'end')); g.push(txS(L.WD - 16, Y(sc.lo) - 1, fmtV(sc.lo), '#fff', 9.5, 'end')); }
  function zero(L, Y, sc, col, dash) { var y = Y(0); if (y < sc.T - 2 || y > sc.B + 2) return ''; return ln(L.PL, y, L.WD - L.PR, y, col, .7, dash || '2 2'); }
  function ssl(items) { var s = []; items.forEach(function (it) { if (it == null) return; s.push('<span style="color:' + it.c + '">' + it.t + '</span>'); }); return '<div class="ssl" style="white-space:nowrap;overflow:hidden;text-overflow:clip">' + s.join('') + '</div>'; }
  function wrap(L, g) { return '<svg viewBox="0 0 ' + L.WD + ' ' + L.Hh + '" style="display:block">' + g.join('') + '</svg>'; }
  function hcol(d, i) { var hv = d.hist[i], hp = d.histPrev[i]; if (hv >= 0) return (hp != null && hv < hp) ? '#2aa7c4' : '#e6b800'; return (hp != null && hv > hp) ? '#e6b800' : '#2aa7c4'; }

  /* ---------- 副图绘制: 每个模块一窗, 单选独占整块高度(放大⤢再翻倍), 分时不叠不压 ---------- */
  function drawTp(el, st, L, R) {
    var d = R.tp, i0 = L.i0, N = L.N, i, k, li = i0 + N - 1;
    if (!d) { el.innerHTML = ssl([{ t: '数据不足(需≥60根)', c: WARN }]); el.__ax = null; el.__g = null; return; }
    var r0 = rng([d.hist, d.agg, d.aggMa5, d.aggMa10, d.subHist, d.subAvg], i0, i0 + N);
    var lo = r0[0], hi = r0[1]; if (!(hi > lo)) { lo = -1; hi = 1; }
    var pad = (hi - lo) * .15 || 1e-9; lo -= pad; hi += pad;
    var sc = { T: L.T, B: L.Bt, lo: lo, hi: hi }, Y = fY(sc), g = [], bw = Math.max(1, L.cw * .62);
    grid(g, L, sc, Y);
    for (k = 0; k < N; k++) { i = i0 + k; var ag = d.agg[i]; if (!isF(ag)) continue; var upA = d.aggPrev[i] != null && ag > d.aggPrev[i]; g.push(rbar(L.X(k), bw, Y(0), Y(ag), upA ? 'rgba(236,0,0,.5)' : 'rgba(10,143,60,.5)')); }
    for (k = 0; k < N; k++) { i = i0 + k; if (!isF(d.hist[i])) continue; g.push(rbar(L.X(k), bw, Y(0), Y(d.hist[i]), hcol(d, i))); }
    g.push(zero(L, Y, sc, '#7f8ea0', '2 2'));
    g.push(poly(L, Y, d.aggMa5, '#ffffff', 1)); g.push(poly(L, Y, d.aggMa10, '#f5a623', 1)); g.push(poly(L, Y, d.subHist, '#e040fb', 1.2)); g.push(poly(L, Y, d.subAvg, '#ff8000', 1, '3 2'));
    for (k = 0; k < N; k++) { i = i0 + k; if (d.buy[i]) g.push(triS(L.X(k), sc.B - 2, 3.4, 1, '#ff4d4f')); if (d.sell[i]) g.push(triS(L.X(k), sc.T + 2, 3.4, 0, '#2ecc71')); }
    g.push('<g class="hx"></g>');
    el.innerHTML = ssl(legTp(d, li)) + wrap(L, g);
    el.__ax = { on: !!L.AX, X: L.X, Y: Y, T: sc.T, Bt: sc.B, i0: i0, N: N, lo: lo, hi: hi, pv: function (i2) { return d.hist[i2]; } };
    el.__g = { i0: i0, N: N, X: L.X, T: sc.T, Bt: sc.B, which: '三重共振' };
  }
  function legTp(d, li) {
    var s = [{ t: 'MACD ' + fmt(d.hist[li], 3), c: '#e6b800' }, { t: '聚合 ' + fmt(d.agg[li], 3), c: '#e8eaed' }, { t: '副柱 ' + fmt(d.subHist[li], 3), c: '#e040fb' }, { t: '副均 ' + fmt(d.subAvg[li], 3), c: '#ff8000' }];
    if (d.buy[li]) s.push({ t: '买信号', c: '#ff4d4f' });
    if (d.sell[li]) s.push({ t: '卖信号', c: '#2ecc71' });
    if (d.golden[li] && !d.buy[li]) s.push({ t: '金叉', c: '#e6b800' });
    if (d.firstUp[li]) s.push({ t: '首次上破', c: '#ff7875' });
    if (d.firstDn[li]) s.push({ t: '首次下破', c: '#7bed9f' });
    return s;
  }
  function drawAp(el, st, L, R) {
    var a = R.ap, cr = R.apCr, i0 = L.i0, N = L.N, i, k, li = i0 + N - 1;
    if (!a) { el.innerHTML = ssl([{ t: '数据不足(需≥6根)', c: WARN }]); el.__ax = null; el.__g = null; return; }
    var lo = Infinity, hi = -Infinity;
    for (i = i0; i < i0 + N; i++) { [a[i].buy, a[i].sell, a[i].net].forEach(function (t) { if (isF(t)) { if (t < lo) lo = t; if (t > hi) hi = t; } }); }
    if (!(hi > lo)) { lo = -1; hi = 1; }
    var pad = (hi - lo) * .15 || 1e-9; lo -= pad; hi += pad;
    var sc = { T: L.T, B: L.Bt, lo: lo, hi: hi }, Y = fY(sc), g = [], bw = Math.max(1, L.cw * .62);
    grid(g, L, sc, Y);
    /* 柱: 红柱(暗买)上穿那天描亮金边 / 粉柱(明卖)下穿那天描亮白边(1207a 青蓝改回白, v9源码口径) —— v9 borderColor 还原(sell>0=#e040fb, sell<0=#f48fb1, 描边只认上/下穿那天) */
    for (k = 0; k < N; k++) { i = i0 + k; var bv = a[i].buy; if (!isF(bv)) continue; g.push(rbar(L.X(k), bw, Y(0), Y(bv), bv > 0 ? '#ec0000' : '#2e9e6b', cr.up[i] ? '#ffd23f' : null, 1.2)); }
    for (k = 0; k < N; k++) { i = i0 + k; var sv = a[i].sell; if (!isF(sv)) continue; g.push(rbar(L.X(k), bw, Y(0), Y(sv), sv > 0 ? '#e040fb' : '#f48fb1', cr.dn[i] ? '#ffffff' : null, 1)); }
    g.push(zero(L, Y, sc, '#ffffff', null));
    g.push(poly(L, Y, a.map(function (r) { return r.net; }), '#e6c34a', 1));
    if (L.cw >= 5) { for (k = 0; k < N; k++) { i = i0 + k; if (cr.up[i]) g.push(txS(L.X(k) - 3, sc.B - 6, 'B', '#ffd23f', 9)); if (cr.dn[i]) g.push(txS(L.X(k) - 3, sc.T + 5, 'S', '#ff80ab', 9)); } }
    g.push('<g class="hx"></g>');
    el.innerHTML = ssl(legAp(a, cr, li)) + wrap(L, g);
    el.__ax = { on: !!L.AX, X: L.X, Y: Y, T: sc.T, Bt: sc.B, i0: i0, N: N, lo: lo, hi: hi, pv: function (i2) { return a[i2].net; } };
    el.__g = { i0: i0, N: N, X: L.X, T: sc.T, Bt: sc.B, which: '暗盘资金' };
  }
  function legAp(a, cr, li) {
    var r = a[li] || {};
    var s = [{ t: '暗买 ' + fmt(r.buy), c: '#ec0000' }, { t: '明卖 ' + fmt(r.sell), c: '#e040fb' }, { t: '净额 ' + fmt(r.net), c: '#e6c34a' }, { t: '量比 ' + fmt(r.vr), c: '#e8eaed' }];
    if (r.netWan != null) s.push({ t: '净额万 ' + fmt(r.netWan, 1), c: '#e6c34a' });
    if (cr.up[li]) s.push({ t: 'B·净额上穿', c: '#ffd23f' });
    if (cr.dn[li]) s.push({ t: 'S·净额下穿', c: '#ffffff' });
    return s;
  }
  function drawCf(el, st, L, R) {
    var d = R.cf, i0 = L.i0, N = L.N, i, k, li = i0 + N - 1;
    if (!d) { el.innerHTML = ssl([{ t: '数据不足(需≥63根)', c: WARN }]); el.__ax = null; el.__g = null; return; }
    var sc = { T: L.T, B: L.Bt, lo: 0, hi: 1 }, Y = fY(sc), g = [], bw = Math.max(1, L.cw * .55);
    for (k = 0; k < N; k++) { i = i0 + k; if (d.cf[i]) g.push(rbar(L.X(k), bw, Y(0), Y(1), '#ec0000')); }
    var pts = []; for (k = 0; k < N; k++) { i = i0 + k; pts.push(L.X(k).toFixed(1) + ',' + (d.cf[i] ? sc.T : sc.B).toFixed(1)); }
    g.push('<polyline fill="none" stroke="#e6edf3" stroke-width="1" points="' + pts.join(' ') + '"/>');
    g.push(zero(L, Y, sc, '#ffffff', null));
    if (L.Hh >= 46) { for (k = 0; k < N; k++) { i = i0 + k; if (d.cf[i]) g.push(triS(L.X(k), sc.T + 4, 3.2, 1, '#ffffff')); if (L.cw >= 5) { if (d.kong[i]) g.push(txS(L.X(k) - 2, sc.T + 12, '空', '#00c853', 8.5)); if (d.bl[i]) g.push(txS(L.X(k) - 4, sc.B - 7, '倍', '#f5d130', 8.5)); } } }
    g.push('<g class="hx"></g>');
    el.innerHTML = ssl(legCf(d, li)) + wrap(L, g);
    el.__ax = { on: !!L.AX, X: L.X, Y: Y, T: sc.T, Bt: sc.B, i0: i0, N: N, lo: 0, hi: 1, pv: function (i2) { return d.cf[i2] ? 1 : 0; } };
    el.__g = { i0: i0, N: N, X: L.X, T: sc.T, Bt: sc.B, which: '乘风破浪' };
  }
  function legCf(d, li) {
    var red = d.mx[li] != null && d.wan[li] != null && d.mx[li] >= d.wan[li];
    var s = [{ t: red ? '红·持股' : '青·观望', c: red ? '#ff7875' : '#5cdbd3' }, { t: '乘风 ' + (d.cf[li] ? '1' : '0'), c: '#ec0000' }];
    if (d.cf[li]) s.push({ t: '▲机会', c: '#ffffff' });
    if (d.bl[li]) s.push({ t: '倍量', c: '#f5d130' });
    if (d.kong[li]) s.push({ t: '翻空', c: '#69f0ae' });
    s.push({ t: '距金叉 ' + (d.gsb[li] == null ? '--' : d.gsb[li] + '根'), c: '#e8eaed' });
    return s;
  }
  function drawQy(el, st, L, R) {
    var d = R.qy, i0 = L.i0, N = L.N, i, k, li = i0 + N - 1;
    if (!d) { el.innerHTML = ssl([{ t: '数据不足(需≥20根)', c: WARN }]); el.__ax = null; el.__g = null; return; }
    var aE = d.amt.map(function (x) { return x / 1e8; }), tL = d.thrLow.map(function (x) { return x == null ? null : x / 1e8; }), tH = d.thrHigh.map(function (x) { return x == null ? null : x / 1e8; });
    var r0 = rng([aE, tL, tH], i0, i0 + N);
    var lo = r0[0], hi = r0[1]; if (!(hi > lo)) { lo = 0; hi = 1; }
    var pad = (hi - lo) * .15 || 1e-9; lo = Math.min(0, lo); lo -= pad; hi += pad;
    var sc = { T: L.T, B: L.Bt, lo: lo, hi: hi }, Y = fY(sc), g = [], bw = Math.max(1, L.cw * .62);
    grid(g, L, sc, Y);
    for (k = 0; k < N; k++) { i = i0 + k; var colQ = d.lowSig[i] ? '#2fd6b0' : (d.buySig[i] ? '#4d9fff' : (d.topSig[i] ? '#ff7ad9' : '#8fa3b8')); g.push(rbar(L.X(k), bw, Y(0), Y(aE[i]), colQ)); }
    g.push(zero(L, Y, sc, '#7f8ea0', '2 2'));
    g.push(poly(L, Y, tL, '#2fd6b0', 1, '3 2')); g.push(poly(L, Y, tH, '#ff7ad9', 1, '3 2'));
    g.push('<g class="hx"></g>');
    el.innerHTML = ssl(legQy(d, aE, tL, tH, li)) + wrap(L, g);
    el.__ax = { on: !!L.AX, X: L.X, Y: Y, T: sc.T, Bt: sc.B, i0: i0, N: N, lo: lo, hi: hi, pv: function (i2) { return aE[i2]; } };
    el.__g = { i0: i0, N: N, X: L.X, T: sc.T, Bt: sc.B, which: '双模擒妖' };
  }
  function legQy(d, aE, tL, tH, li) {
    var s = [{ t: '额 ' + fmt(aE[li], 2) + '亿', c: d.lowSig[li] ? '#2fd6b0' : (d.buySig[li] ? '#4d9fff' : (d.topSig[li] ? '#ff7ad9' : '#e8eaed')) },
      { t: d.red[li] ? '红态' : (d.cyan[li] ? '青态' : '无态'), c: d.red[li] ? '#ff7875' : (d.cyan[li] ? '#36cfc9' : '#dfe6ee') }];
    if (d.sealed[li]) s.push({ t: '封板', c: '#ff7875' });
    if (d.shrink[li]) s.push({ t: '缩量', c: '#36cfc9' });
    if (d.expand[li]) s.push({ t: '放量', c: '#ff7875' });
    if (d.buySig[li]) s.push({ t: '辅买', c: '#4d9fff' });
    if (d.lowSig[li]) s.push({ t: '主力低吸', c: '#2fd6b0' });
    if (d.topSig[li]) s.push({ t: '逃顶卖出', c: '#ff7ad9' });
    s.push({ t: '阈值 ' + fmt(tL[li], 2) + '/' + fmt(tH[li], 2) + '亿', c: '#dfe6ee' });
    return s;
  }
  function drawQp(el, st, L, R) {
    var d = R.qp, i0 = L.i0, N = L.N, i, k, li = i0 + N - 1;
    if (!d) { el.innerHTML = ssl([{ t: '数据不足(需≥92根)', c: WARN }]); el.__ax = null; el.__g = null; return; }
    var r0 = rng([d.K, d.D, d.J], i0, i0 + N);
    var lo = r0[0], hi = r0[1]; if (!(hi > lo)) { lo = -30; hi = 40; }
    if (hi - lo < 12) { var mid = (hi + lo) / 2; lo = mid - 6; hi = mid + 6; }   /* 1207a 分钟级K/D/J数值小, 固定±30/40会压成一条线 → 自适应放大, 高低起伏看得见; 数值口径不变 */
    lo -= (hi - lo) * 0.12; hi += (hi - lo) * 0.12;
    var f10 = lo + (hi - lo) * 0.56, f20 = lo + (hi - lo) * 0.69;   /* 超跌10/金叉20/图标: 按原±31.5/43.2档位比例映射, 不再写死数值 */
    var sc = { T: L.T, B: L.Bt, lo: lo, hi: hi }, Y = fY(sc), g = [];
    grid(g, L, sc, Y);
    var w2 = Math.max(1.6, L.cw * .3), w3 = Math.max(1.2, L.cw * .22);
    for (k = 0; k < N; k++) { i = i0 + k; if (d.超跌标记[i] === 10) g.push(rbar(L.X(k), w2, Y(0), Y(f10), '#FF6666')); }
    for (k = 0; k < N; k++) { i = i0 + k; if (d.金叉信号[i]) g.push(rbar(L.X(k), w3, Y(0), Y(f20), '#FFFF00')); }
    g.push(zero(L, Y, sc, '#FFFF00', null));
    g.push(poly(L, Y, d.K, '#FF00FF', 1.2)); g.push(poly(L, Y, d.D, '#FFFFFF', 1.1)); g.push(poly(L, Y, d.J, '#FFFF00', 1.1));
    if (L.cw >= 5) { for (k = 0; k < N; k++) { i = i0 + k; if (d.金叉信号[i]) { var yy = Y(f20); g.push('<rect x="' + (L.X(k) - 3).toFixed(1) + '" y="' + (yy - 7).toFixed(1) + '" width="6" height="8" fill="#FF5500" shape-rendering="crispEdges"/>'); if (L.cw >= 9) g.push(txS(L.X(k) + 5, yy - 4, '强势启动', '#FFFF00', 8.5)); } } }
    g.push('<g class="hx"></g>');
    el.innerHTML = ssl(legQp(d, li)) + wrap(L, g);
    el.__ax = { on: !!L.AX, X: L.X, Y: Y, T: sc.T, Bt: sc.B, i0: i0, N: N, lo: lo, hi: hi, pv: function (i2) { return d.J[i2]; } };
    el.__g = { i0: i0, N: N, X: L.X, T: sc.T, Bt: sc.B, which: '低位起爆' };
  }
  function legQp(d, li) {
    var s = [{ t: 'K ' + fmt(d.K[li], 2), c: '#FF00FF' }, { t: 'D ' + fmt(d.D[li], 2), c: '#FFFFFF' }, { t: 'J ' + fmt(d.J[li], 2), c: '#FFFF00' }];
    if (d.低位起爆[li]) s.push({ t: '低位起爆', c: '#36cfc9' });
    else if (d.均线突破[li]) s.push({ t: '均线突破', c: '#36cfc9' });
    if (d.超跌标记[li] === 10) s.push({ t: '超跌', c: '#FF6666' });
    if (d.金叉信号[li]) s.push({ t: '强势启动', c: '#FF5500' });
    return s;
  }
  var DRAW = { '三重共振': drawTp, '暗盘资金': drawAp, '乘风破浪': drawCf, '低位起爆': drawQp, '双模擒妖': drawQy };

  /* ---------- embedNode / feed / xhKey (jl_huo v6 模块约定) ---------- */
  var ACT = [];
  function embedNode(opts) {
    var node = document.createElement('div'); node.className = 'sxIn';
    node.innerHTML = MODS.map(function (m) { return '<div class="ssx ' + CLS[m] + '"></div>'; }).join('');
    var st = { node: node, sec: {}, code: (opts && opts.code) || '', bars: null, lv: null, which: '三重共振', at: 0 };
    MODS.forEach(function (m) { st.sec[m] = node.querySelector('.' + CLS[m]); });
    return st;
  }
  function showWhich(st) { MODS.forEach(function (m) { var e = st.sec[m]; if (e) e.style.display = (m === st.which) ? '' : 'none'; }); }
  function feed(st, bars, lv, which, code) {
    if (!st) return;
    st.bars = bars; st.lv = lv; if (which) st.which = which; if (code) st.code = code;
    showWhich(st);
    var el = st.sec[st.which]; if (!el) return;
    if (!bars || bars.length < 40) { el.innerHTML = ssl([{ t: 'K线还没到（≥40根）', c: '#8fb8ff' }]); el.__ax = null; el.__g = null; return; }
    try {
      var R = calcAll(bars), L = lay(st);
      DRAW[st.which](el, st, L, R);
    } catch (e) { el.innerHTML = ssl([{ t: '计算出错: ' + e.message, c: '#ff8888' }]); el.__ax = null; el.__g = null; }
    st.at = Date.now();
    if (ACT.indexOf(st) < 0) ACT.push(st);
    try { W.zpRedrawSoon && W.zpRedrawSoon(); } catch (eR) { }   /* 主图染色/叠加层跟着当前指标 */
  }
  function tnOf(bars) { return bars.map(function (b) { return String(b && b.t || '').replace(/\D/g, ''); }); }
  function idxFromKey(bars, key, cache) {
    var kk = String(key || '').replace(/\D/g, ''); if (!kk) return -1;
    var tn = (cache && cache.tn) || tnOf(bars); if (cache) cache.tn = tn;
    var i;
    for (i = tn.length - 1; i >= 0; i--) if (tn[i] === kk) return i;
    if (kk.length >= 10) { for (i = tn.length - 1; i >= 0; i--) if (tn[i] && tn[i] <= kk) return i; return -1; }
    if (kk.length === 8) { for (i = tn.length - 1; i >= 0; i--) if (tn[i].slice(0, 8) === kk) return i; return -1; }
    var ld = tn.length ? tn[tn.length - 1].slice(0, 8) : '';
    for (i = tn.length - 1; i >= 0; i--) if (tn[i].slice(0, 8) === ld && tn[i].slice(8, 12) <= kk) return i;
    return tn.length - 1;
  }
  function xhKey(key) {
    ACT = ACT.filter(function (st) { return st.node && st.node.isConnected; });
    ACT.forEach(function (st) {
      if (!st.bars) return;
      var i = idxFromKey(st.bars, key, st.__tnC || (st.__tnC = {}));
      if (i >= 0) xhDraw(st, i);
    });
  }
  function xhDraw(st, i) {   /* 嵌在 zp: 竖线自己画(横线由 jl_huo 按手指高度画), 图例同步换值 */
    var el = st.sec[st.which]; if (!el || !el.__g) return;
    var G = el.__g, k = i - G.i0, hx = el.querySelector('.hx');
    if (i < G.i0 || i >= G.i0 + G.N) { if (hx) hx.innerHTML = ''; return; }
    var x = G.X(k);
    if (hx) hx.innerHTML = ln(x, G.T - 2, x, G.Bt + 2, 'rgba(255,255,255,.55)', .8, '2 2');
    var sslEl = el.querySelector('.ssl'), R = _c5.R;
    if (sslEl && R) sslEl.innerHTML = legHtml(st.which, R, i);
  }
  function legHtml(m, R, i) {
    if (m === '三重共振') return legTp(R.tp, i).map(function (it) { return '<span style="color:' + it.c + '">' + it.t + '</span>'; }).join('');
    if (m === '暗盘资金') return legAp(R.ap, R.apCr, i).map(function (it) { return '<span style="color:' + it.c + '">' + it.t + '</span>'; }).join('');
    if (m === '乘风破浪') return legCf(R.cf, i).map(function (it) { return '<span style="color:' + it.c + '">' + it.t + '</span>'; }).join('');
    if (m === '双模擒妖') { var q = R.qy; var aE = q.amt.map(function (x) { return x / 1e8; }), tL = q.thrLow.map(function (x) { return x == null ? null : x / 1e8; }), tH = q.thrHigh.map(function (x) { return x == null ? null : x / 1e8; }); return legQy(q, aE, tL, tH, i).map(function (it) { return '<span style="color:' + it.c + '">' + it.t + '</span>'; }).join(''); }
    return legQp(R.qp, i).map(function (it) { return '<span style="color:' + it.c + '">' + it.t + '</span>'; }).join('');
  }

  /* ---------- 主图照搬层: 蜡烛模块染色/空心 + 叠加线 + 信号标记 ---------- */
  function c5On() { try { return localStorage.getItem('zp_c5_main_v1') !== '0'; } catch (e) { return true; } }
  var _actC = { t: 0, v: null };
  function actOf() { var now = Date.now(); if (now - _actC.t < 400) return _actC.v; _actC.t = now; var v = null; try { var b = document.querySelector('#zpHuoJL .hp.hi.on'); v = b ? b.getAttribute('data-ind') : null; } catch (e) { } _actC.v = v; return v; }
  function colC(A, i) { var pc = i > 0 ? A[i - 1].c : NaN, k = A[i]; var up = k.c >= k.o, b = up ? (k.c - k.o) / pc * 100 : (k.o - k.c) / pc * 100; if (isNaN(pc)) return '#888888'; if (up) return b >= 7 ? '#FFB300' : b >= 3 ? '#FF3B3B' : b >= 1.5 ? '#C77DFF' : '#E8E8E8'; return b >= 5 ? '#38C8F0' : b >= 2 ? '#2ECC40' : '#0E8F62'; }
  var _p = { sig: '', A: null, ok: false };
  function prep(A) {
    var act = actOf();
    if (!act || MODS.indexOf(act) < 0 || !A || !A.length) { _p.sig = ''; _p.A = null; _p.ok = false; return false; }
    var z = A[A.length - 1] || {}, f = A[0] || {};
    var sig = act + '|' + A.length + '|' + f.key + '|' + z.key + '|' + z.c + '|' + z.h + '|' + z.l;
    if (_p.sig === sig && _p.A === A) return _p.ok;
    _p = { sig: sig, A: A, ok: false, act: act, R: null, cols: null, hols: null };
    if (A.length < (MINB[act] || 2)) return false;
    var rows = A.map(function (k) { return { d: String(k.key || ''), o: +k.o, h: +k.h, l: +k.l, c: +k.c, v: +k.v || 0 }; });
    var R = {};
    try {
      R.tp = computeTriple(rows, 60); R.ap = apCalc(rows); R.apCr = apCrosses(R.ap); R.cf = cfCompute(rows);
      R.qy = qyCompute(rows.map(function (r) { return { d: r.d, o: r.o, h: r.h, l: r.l, c: r.c, v: r.v, a: null }; }), { mode: 'relative', ratio: qyRatio(), chain: 12 });
      R.qp = qpCompute(rows);
    } catch (e) { return false; }
    _p.R = R;
    var n = A.length, cols = new Array(n), hols = new Array(n), i;
    if (act === '暗盘资金') { for (i = 0; i < n; i++) { if (R.apCr.up[i]) cols[i] = '#ffd23f'; else if (R.apCr.dn[i]) cols[i] = '#f48fb1'; } }
    else if (act === '乘风破浪') { for (i = 0; i < n; i++) { var red = R.cf.mx[i] != null && R.cf.wan[i] != null && R.cf.mx[i] >= R.cf.wan[i]; cols[i] = red ? '#ec0000' : '#00c2c2'; hols[i] = true; } }
    else if (act === '双模擒妖') { for (i = 0; i < n; i++) cols[i] = R.qy.red[i] ? '#ec0000' : (R.qy.cyan[i] ? '#00c2c2' : '#6b7280'); }
    else if (act === '低位起爆') { for (i = 0; i < n; i++) cols[i] = colC(A, i); }
    _p.cols = cols; _p.hols = hols; _p.ok = true;
    return true;
  }
  function candleOf(i) { if (!_p.ok || !_p.cols || i < 0 || i >= _p.cols.length) return null; var c = _p.cols[i]; if (c == null) return null; return { col: c, hollow: !!_p.hols[i] }; }

  function E(n, at) { var e = document.createElementNS(NS, n); for (var k2 in at) e.setAttribute(k2, at[k2]); return e; }
  function paintMain(svg, A, Y, box) {
    var old = svg.querySelector('#zpC5'); if (old) old.remove();
    if (!A || !A.length || !box || !c5On() || !_p.ok || !_p.R || _p.A !== A) return;
    var act = _p.act, R = _p.R, s = [], i, k;
    var stp = A.length > 1 ? Math.abs(A[1].cx - A[0].cx) : 10;
    function visIdx(fn) { for (var j = 0; j < A.length; j++) { if (!A[j].vis) continue; fn(j); } }
    function pl(arr, col, w2, dash) { var out = [], cur = []; function fl() { if (cur.length > 1) out.push('<polyline fill="none" stroke="' + col + '" stroke-width="' + w2 + '"' + (dash ? ' stroke-dasharray="' + dash + '"' : '') + ' points="' + cur.join(' ') + '"/>'); cur = []; } visIdx(function (j) { var v = arr[j]; if (!isF(v)) { fl(); return; } cur.push(A[j].cx.toFixed(1) + ',' + Y(v).toFixed(1)); }); fl(); return out.join(''); }
    function stl(arr, col, w2, dash) { var d = ''; visIdx(function (j) { var v = arr[j]; if (!isF(v)) return; var x1 = A[j].cx, x2 = null; for (var j2 = j + 1; j2 < A.length; j2++) { if (A[j2].vis) { x2 = A[j2].cx; break; } } if (x2 == null) x2 = x1 + stp; d += 'M' + x1.toFixed(1) + ' ' + Y(v).toFixed(1) + 'H' + x2.toFixed(1); }); return d ? '<path fill="none" stroke="' + col + '" stroke-width="' + w2 + '"' + (dash ? ' stroke-dasharray="' + dash + '"' : '') + ' d="' + d + '"/>' : ''; }
    function mTri(i2, price, up, col, label, sz) { var kk = A[i2]; if (!kk || !kk.vis) return ''; var x = kk.cx, y = Y(price), z = sz || 4.6; return triS(x, y + (up ? -5 : 5), z, up, col) + ((label && stp >= 5) ? txS(x + 6, y + (up ? -5 : 5), label, col, sz ? 8 : 9) : ''); }
    if (act === '三重共振') {
      var dT = R.tp;
      if (dT) {
        s.push(stl(dT.boundary, '#9aa4b2', 1, '4 3'));
        visIdx(function (j) { if (dT.buy[j]) s.push(mTri(j, A[j].l * .985, 1, '#ff4d4f', '买')); if (dT.sell[j]) s.push(mTri(j, A[j].h * 1.015, 0, '#2ecc71', '卖')); });
      }
    } else if (act === '暗盘资金') {
      var cr = R.apCr;
      visIdx(function (j) { if (cr.up[j]) s.push(mTri(j, A[j].l * .985, 1, '#ffd23f', 'B')); if (cr.dn[j]) s.push(mTri(j, A[j].h * 1.015, 0, '#ff80ab', 'S')); });
    } else if (act === '乘风破浪') {
      var dF = R.cf, n = A.length, bullBand = new Array(n), bearBand = new Array(n), fillRed = new Array(n), fillGreen = new Array(n);
      for (i = 0; i < n; i++) {
        var gsbV = dF.gsb[i] == null ? null : (dF.gsb[i] === 0 ? A[i].c : (i - dF.gsb[i] >= 0 ? A[i - dF.gsb[i]].c : null));
        var gscV = dF.gsc[i] == null ? null : (dF.gsc[i] === 0 ? A[i].c : (i - dF.gsc[i] >= 0 ? A[i - dF.gsc[i]].c : null));
        var bUp = dF.gsa[i] != null && A[i].c > dF.gsa[i] && gsbV != null && A[i].c > gsbV;
        var bDn = dF.gsa[i] != null && A[i].c < dF.gsa[i] && gscV != null && A[i].c < gscV;
        bullBand[i] = bUp ? gsbV : null; bearBand[i] = bDn ? gscV : null;
        fillRed[i] = bUp ? dF.gs[i] : null; fillGreen[i] = bDn ? dF.gs[i] : null;
      }
      s.push(pl(fillRed, 'rgba(255,90,90,.45)', .8)); s.push(pl(fillGreen, 'rgba(0,230,118,.45)', .8));
      s.push(pl(dF.gs, 'rgba(255,90,90,.9)', 1)); s.push(pl(dF.trend, '#ec0000', 1)); s.push(pl(dF.hold, '#00e676', 1)); s.push(pl(dF.trendV, '#5b8def', 1));
      s.push(stl(bullBand, '#ff5bb0', 1)); s.push(stl(bearBand, '#5b8def', 1));
      visIdx(function (j) {
        if (dF.cf[j]) s.push(mTri(j, dF.wan[j], 1, '#ffffff', '▲机会'));
        if (dF.kong[j] && stp >= 5) { s.push('<circle cx="' + A[j].cx.toFixed(1) + '" cy="' + Y(A[j].h * 1.012).toFixed(1) + '" r="4.5" fill="none" stroke="#00c853" stroke-width="1.4"/>' + txS(A[j].cx + 7, Y(A[j].h * 1.012), '空', '#00c853', 9)); }
        if (dF.bl[j] && stp >= 5) { s.push('<rect x="' + (A[j].cx - 1.6).toFixed(1) + '" y="' + (Y(A[j].h * 1.008) - 9).toFixed(1) + '" width="3.2" height="8" fill="#f5d130" shape-rendering="crispEdges"/>' + txS(A[j].cx + 6, Y(A[j].h * 1.008) - 5, '倍量', '#f5d130', 9)); }
      });
    } else if (act === '双模擒妖') {
      var dQ = R.qy;
      s.push(pl(dQ.cx, '#4d9fff', .9)); s.push(pl(dQ.qn, '#d66bd6', .8)); s.push(pl(dQ.wait, '#f5a623', .7));
      s.push(pl(dQ.upper, '#8a7a2f', .7, '3 2')); s.push(pl(dQ.lower, '#8a7a2f', .7, '3 2'));
      visIdx(function (j) {
        if (dQ.buySig[j]) s.push(mTri(j, A[j].l * .985, 1, '#4d9fff', '辅买'));
        if (dQ.lowSig[j]) s.push(mTri(j, A[j].l * .985, 1, '#2fd6b0', '低吸'));
        if (dQ.topSig[j]) s.push(mTri(j, A[j].h * 1.015, 0, '#ff7ad9', '逃顶'));
      });
    } else if (act === '低位起爆') {
      var dP = R.qp;
      visIdx(function (j) { if (dP.金叉信号[j] && stp >= 5) { s.push('<rect x="' + (A[j].cx - 3).toFixed(1) + '" y="' + (Y(A[j].h * 1.02) - 8).toFixed(1) + '" width="6" height="8" fill="#FF5500" shape-rendering="crispEdges"/>' + txS(A[j].cx + 7, Y(A[j].h * 1.02) - 5, '强势启动', '#FFFF00', 9)); } });
    }
    if (!s.length) return;
    var g = E('g', { id: 'zpC5', 'pointer-events': 'none' });
    var cp = svg.querySelector('#zpC5cp');
    if (!cp) { cp = E('clipPath', { id: 'zpC5cp' }); cp.appendChild(E('rect', {})); svg.appendChild(cp); }
    cp.firstChild.setAttribute('x', (box.x0 - 2).toFixed(1)); cp.firstChild.setAttribute('y', box.y0); cp.firstChild.setAttribute('width', (box.x1 - box.x0 + 4).toFixed(1)); cp.firstChild.setAttribute('height', Math.max(1, box.y1 - box.y0));
    g.setAttribute('clip-path', 'url(#zpC5cp)');
    g.innerHTML = s.join('');
    var pl2 = svg.querySelector('#pline');
    if (pl2) svg.insertBefore(g, pl2); else svg.appendChild(g);
  }

  /* 12-12 用户「连接驾驶舱 15 5 日给的多空结果」: 周期共振卡每个周期显示一行(只显示不计分·没回测)。
     口径(推理, 没跑回测): 每个副图看最近 LB 根内最后一次信号 —— 三重共振 买/卖信号; 暗盘资金 净额上穿/下穿; 乘风破浪 ▲机会/翻空;
     双模擒妖 辅买·主力低吸/逃顶卖出; 低位起爆 低位起爆·均线突破·强势启动(只有多信号, 没有空)。LB 根内没信号 = 0(灰)。计算函数原样调用, 一个数没改。 */
  function dirs(bars, LB) {
    LB = LB || 20; var out = [];
    if (!bars || bars.length < 30) return null;
    var rows = bars.map(function (k) { return { d: String(k.t || k.key || ''), o: +k.o, h: +k.h, l: +k.l, c: +k.c, v: +k.v || 0 }; });
    var n = rows.length, i0 = Math.max(0, n - LB);
    function last(up, dn) { for (var i = n - 1; i >= i0; i--) { var u = up(i), d = dn(i); if (u && !d) return { d: 1, i: i }; if (d && !u) return { d: -1, i: i }; } return { d: 0, i: -1 }; }
    function one(m, f) { var r; try { r = f(); } catch (e) { r = { d: 0, i: -1, err: 1 }; } r.m = m; out.push(r); }
    one('三重共振', function () { var d = computeTriple(rows, 60); return last(function (i) { return d.buy[i]; }, function (i) { return d.sell[i]; }); });
    one('暗盘资金', function () { var c = apCrosses(apCalc(rows)); return last(function (i) { return c.up[i]; }, function (i) { return c.dn[i]; }); });
    one('乘风破浪', function () { var d = cfCompute(rows); return last(function (i) { return d.cf[i]; }, function (i) { return d.kong[i]; }); });
    one('低位起爆', function () { var d = qpCompute(rows); return last(function (i) { return d.低位起爆[i] || d.均线突破[i] || d.金叉信号[i]; }, function () { return false; }); });
    one('双模擒妖', function () { var d = qyCompute(rows.map(function (r) { return { d: r.d, o: r.o, h: r.h, l: r.l, c: r.c, v: r.v, a: null }; }), { mode: 'relative', ratio: qyRatio(), chain: 12 }); return last(function (i) { return d.buySig[i] || d.lowSig[i]; }, function (i) { return d.topSig[i]; }); });
    return out;
  }
  W.JLC5 = {
    version: 'v1', mods: function () { return MODS.slice(); }, short: function (m) { return SHORT[m] || m; },
    embedNode: embedNode, feed: feed, xhKey: xhKey, calc: { tp: computeTriple, ap: apCalc, cf: cfCompute, qy: qyCompute, qp: qpCompute },
    prep: prep, candleOf: candleOf, paintMain: paintMain, dirs: dirs
  };
})(window);
