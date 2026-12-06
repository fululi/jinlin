/* jl_cockpit7.js v1 (12-06) 驾驶舱7副图入K线表(ks.html): 三重共振/暗盘资金/乘风破浪/双模擒妖/低位起爆/筹码共振/黑马拉升
   compute 核心逐字移植自 流光·副图驾驶舱 v9 (ftj.html) 的 TP/AP/CF/QY/JLQP/JLCM/JLHM 嵌入模块(逻辑原样, 一个数没改);
   ks 画布副图渲染: x 用 v.X(i) 与蜡烛/VOL 同一根K对齐, 十字线/图例跟 legIdxJL, 当前周期喂什么算什么(1/5/15/30/60/日/周/月/分时);
   副图画线: ks 副图比例锚(pr/pane)通道泛化接入(横线/趋势线等画在副图上, 换周期/调高度不漂移);
   副图提醒: kind "c7:<key>" 指标值域提醒(挂线/挂位置→两次值穿越触发, 走 ALERTS 既有横幅+提示音+系统通知) */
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
    var sealed = [], shrink = [], expand = [], lowSig = [], topSig = [];
    for (var i = 0; i < n; i++) {
      var lp = i >= 1 ? Math.round(c[i - 1] * (1 + opts.ratio) * 100) / 100 : null;
      var se = i >= 1 && lp !== null && c[i] >= lp - 1e-9 && Math.abs(h[i] - c[i]) < 0.005;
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
    return { amt: amt, red: sm.red, cyan: sm.cyan, sealed: sealed, shrink: shrink, expand: expand,
      lowSig: lowSig, topSig: topSig, cx: cx, qn: qn, upper: upper, lower: lower, wait: wait,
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

  /* ============ 筹码与均线共振 compute (v9 JLCM 逐字移植) ============ */
  function cmCompute(rows, cap) {
    if (!cap || !(cap > 0)) return null;
    var o = rows.map(function (r) { return r.o }), h = rows.map(function (r) { return r.h }), l = rows.map(function (r) { return r.l }), c = rows.map(function (r) { return r.c }), v = rows.map(function (r) { return r.v || 0 });
    var T = JLT, n = c.length, i, j;
    var GLO = Math.min.apply(null, l) * 0.9, GHI = Math.max.apply(null, h) * 1.1, NG = 1500;
    var GRID = new Array(NG), D = new Float64Array(NG);
    for (var g = 0; g < NG; g++) { GRID[g] = GLO + (GHI - GLO) * g / (NG - 1); D[g] = 0; }
    var gs = GRID[1] - GRID[0];
    function addTri(lo, hi, peak, w) {
      lo = Math.max(lo, GRID[0]); hi = Math.min(hi, GRID[NG - 1]);
      if (hi <= lo) { var ii = lowB(lo); if (ii >= 0 && ii < NG) D[ii] += w; return; }
      var pk = Math.min(Math.max(peak, lo), hi);
      var i0 = -1, i1 = -1; for (var q = 0; q < NG; q++) { if (GRID[q] >= lo && GRID[q] <= hi) { if (i0 < 0) i0 = q; i1 = q; } }
      if (i0 < 0) return;
      var ws = [], s = 0; for (var q = i0; q <= i1; q++) { var xg = GRID[q], wv; if (xg < pk) wv = (xg - lo) / Math.max(pk - lo, 1e-9); else if (xg > pk) wv = (hi - xg) / Math.max(hi - pk, 1e-9); else wv = 1; ws.push(wv); s += wv; }
      if (s > 0) for (var q = i0; q <= i1; q++) D[q] += ws[q - i0] / s * w;
    }
    function lowB(p) { var a = 0, b = NG - 1; while (a < b) { var m = (a + b) >> 1; if (GRID[m] < p) a = m + 1; else b = m; } return a; }
    var W = new Array(n), W11 = new Array(n), W09 = new Array(n), cums = new Float64Array(NG);
    for (i = 0; i < n; i++) {
      var t = Math.min(Math.max(v[i] * 100 / cap, 1e-6), 0.99);
      for (j = 0; j < NG; j++) D[j] *= (1 - t);
      addTri(l[i], h[i], (c[i] + o[i]) / 2, t);
      var sm = 0; for (j = 0; j < NG; j++) sm += D[j]; for (j = 0; j < NG; j++) D[j] /= sm;
      var cu = 0; for (j = 0; j < NG; j++) { cu += D[j]; cums[j] = cu; }
      function win(p) { return cums[Math.min(lowB(p), NG - 1)]; }
      W[i] = win(c[i]); W11[i] = win(1.1 * c[i]); W09[i] = win(0.9 * c[i]);
    }
    var 散 = T.ema(W11.map(function (x, i) { return (W11[i] - W09[i]) * 70; }), 3),
      主 = T.ema(W.map(function (x) { return x * 70; }), 3),
      差 = new Array(n); for (i = 0; i < n; i++) 差[i] = 散[i] - 主[i];
    var rL1 = T.ref(l, 1), abL = new Array(n), mxL = new Array(n);
    for (i = 0; i < n; i++) { abL[i] = Math.abs(l[i] - rL1[i]); mxL[i] = Math.max(l[i] - rL1[i], 0); }
    var sm1 = T.sma(abL, 99, 1), sm2 = T.sma(mxL, 99, 1), l99 = T.llv(l, 99), 底0 = new Array(n);
    for (i = 0; i < n; i++) 底0[i] = (l[i] <= l99[i] && isF(sm1[i]) && isF(sm2[i])) ? sm1[i] / sm2[i] : 0;
    var 底部信号 = T.ema(底0.map(function (x) { return x * 5; }), 3);
    var 金叉一 = T.cross(主, 差), 金叉二 = T.cross(主, 散);
    var M5 = T.ma(c, 5), M10 = T.ma(c, 10), M20 = T.ma(c, 20), M30 = T.ma(c, 30), cr = T.cross(M20, M30), 多 = new Array(n);
    for (i = 0; i < n; i++) 多[i] = M5[i] > M10[i] && M10[i] > M20[i] && cr[i] && c[i] > o[i];
    return { 散户筹码: 散, 主力筹码: 主, 筹码差值: 差, 底部信号: 底部信号, 金叉一: 金叉一, 金叉二: 金叉二, 多头cond: 多 };
    function isF(x) { return x != null && !isNaN(x); }
  }

  /* ============ 黑马拉升 compute (v9 JLHM 逐字移植) ============ */
  function hmCompute(rows) {
    var o = rows.map(function (r) { return r.o }), h = rows.map(function (r) { return r.h }), l = rows.map(function (r) { return r.l }), c = rows.map(function (r) { return r.c }), v = rows.map(function (r) { return r.v || 0 }), amt = rows.map(function (r) { return r.amt > 0 ? r.amt : 0 });
    var T = JLT, n = c.length, i;
    var AMT = new Array(n); for (i = 0; i < n; i++) AMT[i] = amt[i] > 0 ? amt[i] : v[i] * (o[i] + h[i] + l[i] + c[i]) / 4;
    var hhA = T.hhv(AMT, 180), hhC = T.hhv(c, 180), 资金效率 = new Array(n);
    for (i = 0; i < n; i++) 资金效率[i] = (AMT[i] / c[i]) / (hhA[i] / hhC[i]);
    var 活跃度 = new Array(n); for (i = 0; i < n; i++) 活跃度[i] = (资金效率[i] > 1 ? 1 : 资金效率[i]) * 100 + 50;
    var 平滑度 = T.ema(活跃度, 3), 动能差 = new Array(n); for (i = 0; i < n; i++) 动能差[i] = 平滑度[i] - 90;
    var negD = new Array(n), posD = new Array(n);
    for (i = 0; i < n; i++) { negD[i] = 动能差[i] < 0; posD[i] = 动能差[i] > 0; }
    var 跌破零 = T.cross(0, 动能差), 距跌破 = T.barslast(negD);
    var 高点位 = T.hhvBarsV(动能差, 距跌破.map(function (x) { return x + 1 }));
    var cDb = T.countV(跌破零, 高点位.map(function (x) { return x + 2 })), hhW = T.hhvV(动能差, 高点位.map(function (x) { return x + 2 }));
    var 确认高 = new Array(n); for (i = 0; i < n; i++) 确认高[i] = cDb[i] > 0 && T.iscloseA(动能差[i], hhW[i]);
    var 前高线 = T.valueWhen(确认高, 动能差);
    var 突破零 = T.cross(动能差, 0), 距突破 = T.barslast(posD);
    var 低点位 = T.llvBarsV(动能差, 距突破.map(function (x) { return x + 1 }));
    var cUb = T.countV(突破零, 低点位.map(function (x) { return x + 2 })), llW = T.llvV(动能差, 低点位.map(function (x) { return x + 2 }));
    var 确认低 = new Array(n); for (i = 0; i < n; i++) 确认低[i] = cUb[i] > 0 && T.iscloseA(动能差[i], llW[i]);
    var 前低线 = T.valueWhen(确认低, 动能差);
    var 距跌破极 = T.barslast(posD);   /* 源码此处为BARSLAST(动能差<0)，负值区恒0→触低点逐日刷屏（笔误级缺陷），按渲染脚本同一修正 */
    var 波段最低 = T.llvV(动能差, 距跌破极.map(function (x) { return x + 1 }));
    var 触低点 = new Array(n); for (i = 0; i < n; i++) 触低点[i] = 动能差[i] < 0 && T.iscloseA(动能差[i], 波段最低[i]);
    var 低点天数 = T.barslast(触低点);
    var lt波 = new Array(n); for (i = 0; i < n; i++) lt波[i] = 动能差[i] < 波段最低[i];
    var cLw = T.countV(lt波, 低点天数.map(function (x) { return x + 1 }));
    var 低点有效 = new Array(n); for (i = 0; i < n; i++) 低点有效[i] = Math.abs(cLw[i] - 1) < 1e-9;
    var 本波段低 = 波段最低, cond1 = new Array(n);
    for (i = 0; i < n; i++) cond1[i] = 动能差[i] > 本波段低[i] / 2 && 动能差[i] < 0;
    var cum1 = T.count(cond1, 0.5), crL = T.cross(cum1, 低点天数);
    var 低反弹 = new Array(n); for (i = 0; i < n; i++) 低反弹[i] = crL[i] && 低点天数[i] >= 0;
    var blr = T.barslast(低反弹), 反弹成立 = new Array(n); for (i = 0; i < n; i++) 反弹成立[i] = blr[i] != null && !isNaN(blr[i]);
    var 距高点 = T.barslast(确认高);
    var exG = T.existV(确认高, 距高点.map(function (x) { return x + 2 }));
    var 高将立 = new Array(n); for (i = 0; i < n; i++) 高将立[i] = exG[i] && 动能差[i] > 0;
    var islast = new Array(n); for (i = 0; i < n; i++) islast[i] = (i === n - 1);
    var hhD = T.hhvV(动能差, 距跌破);
    var 确立高 = new Array(n); for (i = 0; i < n; i++) 确立高[i] = 高将立[i] || (islast[i] && 动能差[i] > 0 && T.iscloseA(动能差[i], hhD[i]));
    var cG = T.countV(确立高, 距高点.map(function (x) { return x + 1 }));
    var 过滤高 = new Array(n); for (i = 0; i < n; i++) 过滤高[i] = Math.abs(cG[i] - 1) < 1e-9;
    var 本高线 = T.valueWhen(过滤高, 动能差);
    var 基准压 = T.refV(动能差, T.barslast(过滤高));
    var 突基准 = new Array(n); for (i = 0; i < n; i++) 突基准[i] = 动能差[i] > 基准压[i];
    var 突基准f = 突基准.map(function (x) { return x ? 1 : 0 });
    var r1 = T.ref(突基准f, 1), r2 = T.ref(突基准f, 2), 突起始 = new Array(n);
    for (i = 0; i < n; i++) 突起始[i] = (r1[i] === 1) && !(r2[i] === 1);
    var 突天数 = T.barslast(突起始);
    var 上轨压 = T.valueWhen(突起始, 基准压);
    var 下轨支 = T.valueWhen(低点有效, 波段最低);
    var cond2 = new Array(n); for (i = 0; i < n; i++) cond2[i] = 动能差[i] < 本高线[i] / 2 && 动能差[i] > 0;
    var cum2 = T.count(cond2, 0.5), crT = T.cross(cum2, 过滤高.map(function (x) { return x ? 1 : 0 }));
    var 顶确认 = new Array(n); for (i = 0; i < n; i++) 顶确认[i] = crT[i];/* 过滤高>=0 恒真（源码原义，与python对拍一致） */
    var 中轴分 = new Array(n); for (i = 0; i < n; i++) 中轴分[i] = (动能差[i] > 0 && 本高线[i] != 前高线[i]) ? (前高线[i] + 本高线[i]) / 2 : NaN;
    var lt2 = new Array(n); for (i = 0; i < n; i++) lt2[i] = 动能差[i] < 本高线[i] / 2;
    var cr3 = T.cross(lt2.map(function (x) { return x ? 1 : 0 }), 0.5), blc3 = T.barslast(cr3);
    var 黄芯cond = new Array(n); for (i = 0; i < n; i++) 黄芯cond[i] = 动能差[i] > 前高线[i] && 本高线[i] > 前高线[i] && blc3[i] > 0 && 动能差[i] > (前高线[i] + 本高线[i]) / 2;
    var bl顶 = T.barslast(顶确认);
    var 红芯cond = new Array(n); for (i = 0; i < n; i++) 红芯cond[i] = 动能差[i] > 前高线[i] && 本高线[i] > 前高线[i] && bl顶[i] > 0;
    var 上穿零 = T.cross(动能差, 0);
    return { 动能差: 动能差, 确认高: 确认高, 前高线: 前高线, 前低线: 前低线, 波段最低: 波段最低, 触低点: 触低点, 低反弹: 低反弹, 反弹成立: 反弹成立, 顶确认: 顶确认, 过滤高: 过滤高, 确立高: 确立高, 本高线: 本高线, 上轨压: 上轨压, 下轨支: 下轨支, 中轴分: 中轴分, 低点天数: 低点天数, 突天数: 突天数, 本波段低半: 本波段低.map(function (x) { return x / 2 }), 黄芯cond: 黄芯cond, 红芯cond: 红芯cond, 上穿零: 上穿零 };
  }

  /* ============ ks 数据桥 & 缓存 ============ */
  var KEYS = ["c7tp", "c7ap", "c7cf", "c7qy", "c7qp", "c7cm", "c7hm"];
  var NAME = { c7tp: "三重共振", c7ap: "暗盘资金", c7cf: "乘风破浪", c7qy: "双模擒妖", c7qp: "低位起爆", c7cm: "筹码共振", c7hm: "黑马拉升" };
  var MINB = { c7tp: 60, c7ap: 6, c7cf: 63, c7qy: 20, c7qp: 92, c7cm: 99, c7hm: 30 };
  var WARN = "#ffb14d";
  function isF(x) { return x != null && !isNaN(x) && isFinite(x); }
  function fmt(x, d) { return isF(x) ? Number(x).toFixed(d == null ? 2 : d) : "--"; }
  function rowsA(kl) { var out = []; for (var i = 0; i < kl.length; i++) { var r = kl[i]; out.push({ d: String(r[0]), o: +r[1], h: +r[2], l: +r[3], c: +r[4], v: +r[5] || 0, amt: (r.length > 6 && r[6] > 0) ? +r[6] : 0 }); } return out; }
  function capOf() { /* 流通股本(股): 行情快照优先, 本地缓存兜底(与 DDX 同源) */
    var fs = 0;
    try {
      if (W.S && W.S.quote && W.S.quote.code === W.S.active && W.S.quote.floatShares > 0) fs = W.S.quote.floatShares;
      else { var c = JSON.parse(localStorage.getItem("ks_float_v1") || "{}"); if (c[W.S.active] && c[W.S.active].n > 0) fs = c[W.S.active].n; }
    } catch (e) { }
    return fs;
  }
  function qyRatio() { /* 涨停比例: 按板块前缀推断(主板10%/创业科创20%/北交30%), 与驾驶舱下拉口径一致 */
    var cd = String((W.S && W.S.active) || "");
    if (/^(sz30|sh68)/.test(cd)) return 0.20;
    if (/^(bj|8)/.test(cd) || /_?(430|83|87|92)/.test(cd)) return 0.30;
    return 0.10;
  }
  var _c7 = { kl: null, n: 0, last: null, cap: 0, R: {} };
  function calcAll(kl) {
    var cap = capOf();
    var last = kl.length ? kl[kl.length - 1][4] : null;
    if (_c7.kl !== kl || _c7.n !== kl.length || _c7.last !== last || _c7.cap !== (cap || 0)) { _c7 = { kl: kl, n: kl.length, last: last, cap: cap || 0, R: {} }; }
    var R = _c7.R;
    var rows = null;
    function rs() { return rows || (rows = rowsA(kl)); }
    if (S.ind.c7tp && !R.tp) R.tp = computeTriple(rs(), 60);
    if (S.ind.c7ap && !R.ap) { R.ap = apCalc(rs()); R.apCr = apCrosses(R.ap); }
    if (S.ind.c7cf && !R.cf) R.cf = cfCompute(rs());
    if (S.ind.c7qy && !R.qy) R.qy = qyCompute(rs().map(function (r) { return { o: r.o, h: r.h, l: r.l, c: r.c, v: r.v, a: r.amt > 0 ? r.amt : null }; }), { mode: "relative", ratio: qyRatio(), chain: 12 });
    if (S.ind.c7qp && !R.qp) R.qp = qpCompute(rs());
    if (S.ind.c7cm && !R.cm && cap > 0) R.cm = cmCompute(rs(), cap);
    if (S.ind.c7hm && !R.hm) R.hm = hmCompute(rs());
    return R;
  }

  /* ============ 提醒状态: kind "c7:<key>" 用指标值域(两次值穿越, 同强弱T范式) ============ */
  var PRIM = { c7tp: "hist", c7ap: "net", c7cf: "cf", c7qy: "amt", c7qp: "J", c7cm: "主力筹码", c7hm: "动能差" };
  var ST = {};   /* key → {cur, lo, hi, T, B} 最近一帧渲染时刷新 */
  function primaryOf(k) {
    var R = _c7.R;
    var rk = { c7tp: "tp", c7ap: "ap", c7cf: "cf", c7qy: "qy", c7qp: "qp", c7cm: "cm", c7hm: "hm" }[k];
    var a = R ? R[rk] : null;
    if (!a) return null;
    if (k === "c7ap") { for (var i2 = a.length - 1; i2 >= 0; i2--) { if (a[i2] && isF(a[i2].net)) return +a[i2].net; } return null; }   /* 暗盘资金=逐根对象数组, 主值=净额 */
    if (k === "c7qy") { var q9 = (function () { var arr9 = a[PRIM[k]]; for (var i3 = arr9 ? arr9.length - 1 : -1; i3 >= 0; i3--) if (isF(arr9[i3])) return +arr9[i3]; return null; })(); return q9 == null ? null : q9 / 1e8; }   /* 双模擒妖: 主值=成交额(亿), 与副图值域一致 */
    var m = PRIM[k]; if (!m) return null;
    var arr = a[m]; if (!arr) return null;
    for (var i = arr.length - 1; i >= 0; i--) if (isF(arr[i])) return +arr[i];
    return null;
  }
  function valAtY(k, y) { var st = ST[k]; if (!st) return null; var q = st.lo + (1 - (y - st.T) / (st.B - st.T || 1)) * (st.hi - st.lo); return isFinite(q) ? q : null; }
  function yOfVal(k, val) { var st = ST[k]; if (!st) return null; var y = st.B - (val - st.lo) / (st.hi - st.lo || 1) * (st.B - st.T); return isFinite(y) ? y : null; }

  /* ============ 画布渲染 ============ */
  function gridLine(ctx, v, y2, right) { gridSt(ctx); ctx.beginPath(); ctx.moveTo(v.padL, y2); ctx.lineTo(right, y2); ctx.stroke(); }
  function mkScale(y2, h2, lo, hi) { var T = y2 + 12, B = y2 + h2 - 3; if (!(hi > lo)) { hi = lo + 1; } return { T: T, B: B, lo: lo, hi: hi }; }
  function dLine(ctx, v, arr, sc, i0, i1, color, w, dash) {
    ctx.strokeStyle = color; ctx.lineWidth = w; if (dash) ctx.setLineDash(dash);
    ctx.beginPath(); var on = false;
    for (var i = i0; i < i1; i++) { var q = arr[i]; if (!isF(q)) { on = false; continue; } var x = v.X(i), y = sc.B - (q - sc.lo) / (sc.hi - sc.lo) * (sc.B - sc.T); if (on) ctx.lineTo(x, y); else { ctx.moveTo(x, y); on = true; } }
    ctx.stroke(); ctx.setLineDash([]);
  }
  function dBar(ctx, v, i, sc, val, color, bw, alpha) {
    if (!isF(val)) return;
    var y0 = sc.B - (0 - sc.lo) / (sc.hi - sc.lo) * (sc.B - sc.T);
    var y1 = sc.B - (val - sc.lo) / (sc.hi - sc.lo) * (sc.B - sc.T);
    ctx.fillStyle = color; if (alpha != null) ctx.globalAlpha = alpha;
    ctx.fillRect(v.X(i) - bw / 2, Math.min(y0, y1), bw, Math.max(1, Math.abs(y1 - y0)));
    if (alpha != null) ctx.globalAlpha = 1;
  }
  function barRing(ctx, v, i, sc, val, color, bw) {   /* 1206d 柱体描边圈: 还原v9设计稿 buyData/sellData borderColor 口径 */
    if (!isF(val)) return;
    var y0 = sc.B - (0 - sc.lo) / (sc.hi - sc.lo) * (sc.B - sc.T), y1 = sc.B - (val - sc.lo) / (sc.hi - sc.lo) * (sc.B - sc.T);
    var x = v.X(i) - bw / 2, top = Math.min(y0, y1), hh = Math.max(1, Math.abs(y1 - y0));
    ctx.strokeStyle = color; ctx.lineWidth = 1.4; ctx.strokeRect(x - 0.5, top - 0.5, bw + 1, hh + 1);
  }
  function dStick(ctx, v, i, sc, a, b, color, w, hollow) { /* a→b 区间柱(空心/实心), 黑马/筹码范式 */
    if (!isF(a) || !isF(b)) return;
    var yA = sc.B - (a - sc.lo) / (sc.hi - sc.lo) * (sc.B - sc.T), yB = sc.B - (b - sc.lo) / (sc.hi - sc.lo) * (sc.B - sc.T);
    var top = Math.min(yA, yB), hh = Math.max(1, Math.abs(yB - yA));
    if (hollow) { ctx.strokeStyle = color; ctx.lineWidth = 1; ctx.strokeRect(v.X(i) - w / 2, top, w, hh); }
    else { ctx.fillStyle = color; ctx.fillRect(v.X(i) - w / 2, top, w, hh); }
  }
  function tri(ctx, x, y, s, up, color) { ctx.fillStyle = color; ctx.beginPath(); if (up) { ctx.moveTo(x, y - s); ctx.lineTo(x - s, y); ctx.lineTo(x + s, y); } else { ctx.moveTo(x, y + s); ctx.lineTo(x - s, y); ctx.lineTo(x + s, y); } ctx.closePath(); ctx.fill(); }
  function tx(ctx, x, y, s, color, size) { ctx.fillStyle = color; ctx.font = (size || 8) + "px -apple-system, sans-serif"; ctx.textAlign = "left"; ctx.textBaseline = "middle"; ctx.fillText(s, x, y); }
  function zeroLine(ctx, sc, v, right, color, dash) { var y = sc.B - (0 - sc.lo) / (sc.hi - sc.lo) * (sc.B - sc.T); if (y < sc.T - 2 || y > sc.B + 2) return; ctx.strokeStyle = color || "#5a6270"; ctx.lineWidth = 0.7; ctx.setLineDash(dash || [2, 2]); ctx.beginPath(); ctx.moveTo(v.padL, y); ctx.lineTo(right, y); ctx.stroke(); ctx.setLineDash([]); }
  function rangeOf(arrs, i0, i1) { var lo = Infinity, hi = -Infinity; arrs.forEach(function (a) { if (!a) return; for (var i = i0; i < i1; i++) { var t = a[i]; if (!isF(t)) continue; if (t < lo) lo = t; if (t > hi) hi = t; } }); return [lo, hi]; }
  function lastVal(arr, li) { return arr ? arr[li] : null; }

  /* ---- ① 三重共振 ---- */
  function drawTp(ctx, v, y2, h2, R, li, right, leg) {
    var d = R.tp, i0 = Math.max(0, v.i0), i1 = v.i1, i;
    if (!d) { leg.push({ t: "数据不足(需≥60根)", c: WARN }); return; }
    var r0 = rangeOf([d.hist, d.agg, d.aggMa5, d.aggMa10, d.subHist, d.subAvg], i0, i1);
    var lo = r0[0], hi = r0[1];
    if (!(hi > lo)) { lo = -1; hi = 1; }
    var pad = (hi - lo) * 0.15 || 1e-9; lo -= pad; hi += pad;
    var sc = mkScale(y2, h2, lo, hi); ST.c7tp = { cur: primaryOf("c7tp"), lo: sc.lo, hi: sc.hi, T: sc.T, B: sc.B };
    ctx.save(); ctx.beginPath(); ctx.rect(v.padL - 1, y2, right - v.padL + 2, h2); ctx.clip();
    var bw = Math.max(1, v.step * 0.62);
    for (i = i0; i < i1; i++) { var ag = d.agg[i]; if (!isF(ag)) continue; var up = d.aggPrev[i] != null && ag > d.aggPrev[i]; dBar(ctx, v, i, sc, ag, up ? "rgba(236,0,0,0.5)" : "rgba(10,143,60,0.5)", bw); } /* 聚合柱(z后) */
    function hcol(i2) { var hv = d.hist[i2], hp = d.histPrev[i2]; if (hv >= 0) return (hp != null && hv < hp) ? "#2aa7c4" : "#e6b800"; return (hp != null && hv > hp) ? "#e6b800" : "#2aa7c4"; }
    for (i = i0; i < i1; i++) { if (!isF(d.hist[i])) continue; dBar(ctx, v, i, sc, d.hist[i], hcol(i), bw); } /* MACD柱(前盖聚合) */
    zeroLine(ctx, sc, v, right, "#5a6270", [2, 2]);
    dLine(ctx, v, d.aggMa5, sc, i0, i1, "#ffffff", 1, null);
    dLine(ctx, v, d.aggMa10, sc, i0, i1, "#f5a623", 1, null);
    dLine(ctx, v, d.subHist, sc, i0, i1, "#e040fb", 1.2, null);
    dLine(ctx, v, d.subAvg, sc, i0, i1, "#ff8000", 1, [3, 2]);
    for (i = i0; i < i1; i++) { if (d.buy[i]) tri(ctx, v.X(i), sc.B - 2, 3.4, true, "#ff4d4f"); if (d.sell[i]) tri(ctx, v.X(i), sc.T + 2, 3.4, false, "#2ecc71"); }
    ctx.restore();
    leg.push({ t: "MACD " + fmt(d.hist[li], 3), c: "#e6b800", b: true });
    leg.push({ t: "聚合 " + fmt(d.agg[li], 3), c: "#e8eaed" });
    leg.push({ t: "副柱 " + fmt(d.subHist[li], 3), c: "#e040fb" });
    leg.push({ t: "副均 " + fmt(d.subAvg[li], 3), c: "#ff8000" });
    if (d.buy[li]) leg.push({ t: "买信号", c: "#ff4d4f", b: true });
    if (d.sell[li]) leg.push({ t: "卖信号", c: "#2ecc71", b: true });
    if (d.golden[li] && !d.buy[li]) leg.push({ t: "金叉", c: "#e6b800" });
    if (d.firstUp[li]) leg.push({ t: "首次上破", c: "#ff7875" });
    if (d.firstDn[li]) leg.push({ t: "首次下破", c: "#7bed9f" });
  }

  /* ---- ② 暗盘资金 ---- */
  function drawAp(ctx, v, y2, h2, R, li, right, leg) {
    var a = R.ap, cr = R.apCr, i0 = Math.max(0, v.i0), i1 = v.i1, i;
    if (!a) { leg.push({ t: "数据不足(需≥6根)", c: WARN }); return; }
    var lo = Infinity, hi = -Infinity;
    for (i = i0; i < i1; i++) { [a[i].buy, a[i].sell, a[i].net].forEach(function (t) { if (isF(t)) { if (t < lo) lo = t; if (t > hi) hi = t; } }); }
    if (!(hi > lo)) { lo = -1; hi = 1; }
    var pad = (hi - lo) * 0.15 || 1e-9; lo -= pad; hi += pad;
    var sc = mkScale(y2, h2, lo, hi); ST.c7ap = { cur: primaryOf("c7ap"), lo: sc.lo, hi: sc.hi, T: sc.T, B: sc.B };
    ctx.save(); ctx.beginPath(); ctx.rect(v.padL - 1, y2, right - v.padL + 2, h2); ctx.clip();
    var bw = Math.max(1, v.step * 0.62);
    for (i = i0; i < i1; i++) { dBar(ctx, v, i, sc, a[i].buy, a[i].buy > 0 ? "#ec0000" : "#2e9e6b", bw); }
    for (i = i0; i < i1; i++) { dBar(ctx, v, i, sc, a[i].sell, a[i].sell > 0 ? "#e040fb" : "#f48fb1", bw); }
    for (i = i0; i < i1; i++) { if (cr.up[i]) barRing(ctx, v, i, sc, a[i].buy, "#ffd23f", bw); }   /* 1206d 净额上穿日: 红买柱描亮金圈(v9 L4396同口径) */
    for (i = i0; i < i1; i++) { if (cr.dn[i]) barRing(ctx, v, i, sc, a[i].sell, "#00e5ff", bw); }  /* 1206d 净额下穿日: 粉卖柱描亮青蓝圈(v9源为白,按用户口径改亮青蓝) */
    zeroLine(ctx, sc, v, right, "#ffffff", null);
    dLine(ctx, v, a.map(function (r) { return r.net; }), sc, i0, i1, "#e6c34a", 1, null);
    for (i = i0; i < i1; i++) { if (cr.up[i]) tx(ctx, v.X(i) - 3, sc.B - 6, "B", "#ffd23f", 9); if (cr.dn[i]) tx(ctx, v.X(i) - 3, sc.T + 5, "S", "#ff80ab", 9); }
    ctx.restore();
    var r = a[li] || {};
    leg.push({ t: "暗买 " + fmt(r.buy), c: "#ec0000", b: true });
    leg.push({ t: "明卖 " + fmt(r.sell), c: "#e040fb" });
    leg.push({ t: "净额 " + fmt(r.net), c: "#e6c34a" });
    leg.push({ t: "量比 " + fmt(r.vr), c: "#e8eaed" });
    leg.push({ t: "柱圈 金=上穿·青蓝=下穿", c: "#00e5ff" });
    if (r.netWan != null) leg.push({ t: "净额万 " + fmt(r.netWan, 1), c: "#e6c34a" });
    if (cr.up[li]) leg.push({ t: "B·净额上穿", c: "#ffd23f", b: true });
    if (cr.dn[li]) leg.push({ t: "S·净额下穿", c: "#ff80ab", b: true });
  }

  /* ---- ③ 乘风破浪 ---- */
  function drawCf(ctx, v, y2, h2, R, li, right, leg) {
    var d = R.cf, i0 = Math.max(0, v.i0), i1 = v.i1, i;
    if (!d) { leg.push({ t: "数据不足(需≥63根)", c: WARN }); return; }
    var sc = mkScale(y2, h2, 0, 1); ST.c7cf = { cur: primaryOf("c7cf"), lo: sc.lo, hi: sc.hi, T: sc.T, B: sc.B };
    ctx.save(); ctx.beginPath(); ctx.rect(v.padL - 1, y2, right - v.padL + 2, h2); ctx.clip();
    var bw = Math.max(1, v.step * 0.55);
    ctx.globalAlpha = 0.8;
    for (i = i0; i < i1; i++) { if (d.cf[i]) dBar(ctx, v, i, sc, 1, "#ec0000", bw, 0.8); }
    ctx.globalAlpha = 1;
    ctx.strokeStyle = "#e6edf3"; ctx.lineWidth = 1; ctx.setLineDash([]); ctx.beginPath(); var on = false;   /* 乘风阶梯线 */
    for (i = i0; i < i1; i++) { var q = d.cf[i] ? 1 : 0; var x = v.X(i), y = sc.B - q * (sc.B - sc.T); if (on) ctx.lineTo(x, y); else { ctx.moveTo(x, y); on = true; } }
    ctx.lineTo(v.X(Math.max(i0, i1 - 1)), sc.B - (d.cf[Math.max(i0, i1 - 1)] ? 1 : 0) * (sc.B - sc.T)); ctx.stroke();
    zeroLine(ctx, sc, v, right, "#ffffff", null);
    if (h2 >= 46) { for (i = i0; i < i1; i++) { if (d.cf[i]) tri(ctx, v.X(i), sc.T + 4, 3.2, true, "#ffffff"); if (d.kong[i]) tx(ctx, v.X(i) - 2, sc.T + 4, "空", "#00c853", 8); if (d.bl[i]) tx(ctx, v.X(i) - 4, sc.B - 7, "倍", "#f5d130", 8); } }
    ctx.restore();
    var red = d.mx[li] != null && d.wan[li] != null && d.mx[li] >= d.wan[li];
    leg.push({ t: red ? "红·持股" : "青·观望", c: red ? "#ff7875" : "#5cdbd3", b: true });
    leg.push({ t: "乘风 " + (d.cf[li] ? "1" : "0"), c: "#ec0000" });
    if (d.cf[li]) leg.push({ t: "▲机会", c: "#ffffff", b: true });
    if (d.bl[li]) leg.push({ t: "倍量", c: "#f5d130" });
    if (d.kong[li]) leg.push({ t: "翻空", c: "#69f0ae" });
    leg.push({ t: "距金叉 " + (d.gsb[li] == null ? "--" : d.gsb[li] + "根"), c: "#e8eaed" });
  }

  /* ---- ④ 双模擒妖 ---- */
  function drawQy(ctx, v, y2, h2, R, li, right, leg) {
    var d = R.qy, i0 = Math.max(0, v.i0), i1 = v.i1, i;
    if (!d) { leg.push({ t: "数据不足(需≥20根)", c: WARN }); return; }
    var aE = d.amt.map(function (x) { return x / 1e8; }), tL = d.thrLow.map(function (x) { return x == null ? null : x / 1e8; }), tH = d.thrHigh.map(function (x) { return x == null ? null : x / 1e8; });
    var r0 = rangeOf([aE, tL, tH], i0, i1);
    var lo = r0[0], hi = r0[1]; if (!(hi > lo)) { lo = 0; hi = 1; }
    var pad = (hi - lo) * 0.15 || 1e-9; lo = Math.min(0, lo); lo -= pad; hi += pad;
    var sc = mkScale(y2, h2, lo, hi); ST.c7qy = { cur: primaryOf("c7qy"), lo: sc.lo, hi: sc.hi, T: sc.T, B: sc.B };   /* primaryOf 已返回亿域 */
    ctx.save(); ctx.beginPath(); ctx.rect(v.padL - 1, y2, right - v.padL + 2, h2); ctx.clip();
    var bw = Math.max(1, v.step * 0.62);
    for (i = i0; i < i1; i++) { var col = d.lowSig[i] ? "#2fd6b0" : (d.topSig[i] ? "#ff7ad9" : "#5a6270"); dBar(ctx, v, i, sc, aE[i], col, bw); }
    zeroLine(ctx, sc, v, right, "#5a6270", [2, 2]);
    dLine(ctx, v, tL, sc, i0, i1, "#2fd6b0", 1.4, [3, 2]);
    dLine(ctx, v, tH, sc, i0, i1, "#ff7ad9", 1.4, [3, 2]);
    ctx.restore();
    leg.push({ t: "额 " + fmt(aE[li], 2) + "亿", c: d.lowSig[li] ? "#2fd6b0" : (d.topSig[li] ? "#ff7ad9" : "#e8eaed"), b: true });
    leg.push({ t: d.red[li] ? "红态" : (d.cyan[li] ? "青态" : "无态"), c: d.red[li] ? "#ff7875" : (d.cyan[li] ? "#36cfc9" : "#8b93a3") });
    if (d.sealed[li]) leg.push({ t: "封板", c: "#ff7875" });
    if (d.shrink[li]) leg.push({ t: "缩量", c: "#36cfc9" });
    if (d.expand[li]) leg.push({ t: "放量", c: "#ff7875" });
    if (d.lowSig[li]) leg.push({ t: "主力低吸", c: "#2fd6b0", b: true });
    if (d.topSig[li]) leg.push({ t: "逃顶卖出", c: "#ff7ad9", b: true });
    leg.push({ t: "阈值 " + fmt(tL[li], 2) + "/" + fmt(tH[li], 2) + "亿", c: "#8b93a3" });
  }

  /* ---- ⑤ 低位起爆 ---- */
  function drawQp(ctx, v, y2, h2, R, li, right, leg) {
    var d = R.qp, i0 = Math.max(0, v.i0), i1 = v.i1, i;
    if (!d) { leg.push({ t: "数据不足(需≥92根)", c: WARN }); return; }
    var r0 = rangeOf([d.K, d.D, d.J], i0, i1);
    var lo = r0[0], hi = r0[1];
    if (!(hi > lo)) { lo = -30; hi = 40; }
    lo = Math.min(lo, -30) * 1.05; hi = Math.max(hi, 40, 25) * 1.08;   /* 与驾驶舱同款固定扩边: 超跌柱10/金叉20/图标有空间 */
    var sc = mkScale(y2, h2, lo, hi); ST.c7qp = { cur: primaryOf("c7qp"), lo: sc.lo, hi: sc.hi, T: sc.T, B: sc.B };
    ctx.save(); ctx.beginPath(); ctx.rect(v.padL - 1, y2, right - v.padL + 2, h2); ctx.clip();
    var i0v = i0;
    for (i = i0v; i < i1; i++) { if (d.超跌标记[i] === 10) dStick(ctx, v, i, sc, 0, 10, "#FF6666", Math.max(1.6, v.step * 0.3), false); }
    for (i = i0v; i < i1; i++) { if (d.金叉信号[i]) dStick(ctx, v, i, sc, 0, 20, "#FFFF00", Math.max(1.2, v.step * 0.22), false); }
    zeroLine(ctx, sc, v, right, "#FFFF00", null);
    dLine(ctx, v, d.K, sc, i0v, i1, "#FF00FF", 1.4, null);
    dLine(ctx, v, d.D, sc, i0v, i1, "#FFFFFF", 1.2, null);
    dLine(ctx, v, d.J, sc, i0v, i1, "#FFFF00", 1.2, null);
    if (h2 >= 64 && v.step >= 5) { for (i = i0v; i < i1; i++) { if (d.金叉信号[i]) { var yy = sc.B - (20 - sc.lo) / (sc.hi - sc.lo) * (sc.B - sc.T); ctx.fillStyle = "#FF5500"; ctx.fillRect(v.X(i) - 3, yy - 7, 6, 8); tx(ctx, v.X(i) + 5, yy - 4, "强势启动", "#FFFF00", 8.5); } } }
    ctx.restore();
    leg.push({ t: "K " + fmt(d.K[li], 2), c: "#FF00FF", b: true });
    leg.push({ t: "D " + fmt(d.D[li], 2), c: "#FFFFFF" });
    leg.push({ t: "J " + fmt(d.J[li], 2), c: "#FFFF00" });
    if (d.低位起爆[li]) leg.push({ t: "低位起爆", c: "#36cfc9", b: true });
    else if (d.均线突破[li]) leg.push({ t: "均线突破", c: "#36cfc9" });
    if (d.超跌标记[li] === 10) leg.push({ t: "超跌", c: "#FF6666" });
    if (d.金叉信号[li]) leg.push({ t: "强势启动", c: "#FF5500", b: true });
  }

  /* ---- ⑥ 筹码与均线共振 ---- */
  function drawCm(ctx, v, y2, h2, R, li, right, leg) {
    var d = R.cm, i0 = Math.max(0, v.i0), i1 = v.i1, i;
    var cap = _c7.cap;
    if (!d) { leg.push({ t: cap > 0 ? "数据不足(需≥99根)" : "缺流通股本(联网重进自动获取)", c: WARN }); return; }
    var sc = mkScale(y2, h2, -75, 80); ST.c7cm = { cur: primaryOf("c7cm"), lo: sc.lo, hi: sc.hi, T: sc.T, B: sc.B };
    ctx.save(); ctx.beginPath(); ctx.rect(v.padL - 1, y2, right - v.padL + 2, h2); ctx.clip();
    var 散 = d.散户筹码, 主 = d.主力筹码, 差 = d.筹码差值, 底 = d.底部信号, 多 = d.多头cond;
    for (i = i0; i < i1; i++) {
      if (isF(差[i]) && 差[i] > 0) dStick(ctx, v, i, sc, 差[i], 散[i], "#009900", Math.max(1.2, v.step * 0.24), true);
      if (isF(差[i]) && 差[i] <= 0 && isF(散[i])) dStick(ctx, v, i, sc, 0, 散[i], "#009900", Math.max(0.7, v.step * 0.14), true);
      if (isF(差[i]) && 差[i] > 0) dStick(ctx, v, i, sc, 0, 差[i], "#00BBFF", Math.max(0.7, v.step * 0.14), true);
      if (isF(差[i]) && 差[i] < 0) dStick(ctx, v, i, sc, 0, 差[i], "#00BBFF", Math.max(0.7, v.step * 0.14), true);
      if (isF(差[i]) && 差[i] < -50) dStick(ctx, v, i, sc, -50, 差[i], "#FF0000", Math.max(0.7, v.step * 0.14), true);
      if (isF(底[i]) && 底[i] > 0) dStick(ctx, v, i, sc, 0, 底[i], "#FFFF00", Math.max(0.7, v.step * 0.14), true);
      if (d.金叉一[i]) dStick(ctx, v, i, sc, 0, 差[i], "#FFFFFF", Math.max(1.1, v.step * 0.2), false);
      if (d.金叉二[i]) dStick(ctx, v, i, sc, 0, 散[i], "#FFFF00", Math.max(1.1, v.step * 0.2), false);
      if (多[i]) dStick(ctx, v, i, sc, 0, 18, "#FFBB00", Math.max(0.9, v.step * 0.16), false);
    }
    zeroLine(ctx, sc, v, right, "#5a6270", [2, 2]);
    dLine(ctx, v, 散, sc, i0, i1, "#00E5FF", 3.2, null);   /* 1206e 对齐设计稿"散户青粗": 线宽拉开差距 */
    dLine(ctx, v, 主, sc, i0, i1, "#FF3B3B", 1.8, null);
    dLine(ctx, v, 差, sc, i0, i1, "#00BBFF", 1.1, null);
    if (h2 >= 64 && v.step >= 5) { for (i = i0; i < i1; i++) { if (多[i]) tx(ctx, v.X(i) - 6, sc.B - (35 - sc.lo) / (sc.hi - sc.lo) * (sc.B - sc.T), "多头", "#FFE066", 8.5); } }
    ctx.restore();
    leg.push({ t: "散 " + fmt(散[li]), c: "#00FFFF", b: true });
    leg.push({ t: "主 " + fmt(主[li]), c: "#FF0000" });
    leg.push({ t: "差 " + fmt(差[li]), c: "#00BBFF" });
    leg.push({ t: "底 " + fmt(底[li]), c: "#FFFF00" });
    if (d.金叉二[li]) leg.push({ t: "金叉二", c: "#ff9f43", b: true });
    if (d.金叉一[li]) leg.push({ t: "金叉一", c: "#ffffff" });
    if (多[li]) leg.push({ t: "均线多头", c: "#ffe066" });
  }

  /* ---- ⑦ 黑马拉升 ---- */
  function drawHm(ctx, v, y2, h2, R, li, right, leg) {
    var d = R.hm, i0 = Math.max(0, v.i0), i1 = v.i1, i;
    if (!d) { leg.push({ t: "数据不足(需≥30根)", c: WARN }); return; }
    var dw = d.动能差, 前高 = d.前高线, 前低 = d.前低线, 本高 = d.本高线, 上轨 = d.上轨压, 下轨 = d.下轨支, 中轴 = d.中轴分, 波半 = d.本波段低半;
    var r0 = rangeOf([dw, 前高, 前低, 本高], i0, i1);
    var lo = r0[0], hi = r0[1];
    if (!(hi > lo)) { lo = -40; hi = 60; }
    lo = Math.min(lo * 1.1, -48); hi = Math.max(hi * 1.1, 60, 25);   /* 与驾驶舱同款固定扩边 */
    var sc = mkScale(y2, h2, lo, hi); ST.c7hm = { cur: primaryOf("c7hm"), lo: sc.lo, hi: sc.hi, T: sc.T, B: sc.B };
    ctx.save(); ctx.beginPath(); ctx.rect(v.padL - 1, y2, right - v.padL + 2, h2); ctx.clip();
    for (i = i0; i < i1; i++) { if (isF(dw[i]) && dw[i] > 0) dBar(ctx, v, i, sc, dw[i], "#FF0000", Math.max(1.2, v.step * 0.22), 0.85); }
    for (i = i0; i < i1; i++) { if (isF(dw[i]) && dw[i] < 0) dBar(ctx, v, i, sc, dw[i], "#00FFFF", Math.max(1.2, v.step * 0.22), 0.85); }
    for (i = i0; i < i1; i++) {   /* 特殊色柱: 蓝破前低/绿反弹/白低反弹/绿顶确认/黄超前高/黄芯/红芯 */
      if (dw[i] < 0 && dw[i] < 前低[i] && 前低[i] < 0) dStick(ctx, v, i, sc, dw[i], 前低[i], "#0000FF", Math.max(0.55, v.step * 0.11), false);
      if (d.反弹成立[i] && dw[i] < 0 && dw[i] < 前低[i]) dStick(ctx, v, i, sc, dw[i], 前低[i], "#008000", Math.max(0.55, v.step * 0.11), false);
      if (d.低反弹[i]) dStick(ctx, v, i, sc, 0, dw[i], "#FFFFFF", Math.max(0.55, v.step * 0.11), false);
      if (d.顶确认[i]) dStick(ctx, v, i, sc, 0, dw[i], "#008000", Math.max(1.0, v.step * 0.18), false);
      if (dw[i] > 前高[i]) dStick(ctx, v, i, sc, 前高[i], dw[i], "#FFFF00", Math.max(0.55, v.step * 0.11), false);
      if (d.黄芯cond[i]) dStick(ctx, v, i, sc, 前高[i], dw[i], "#FFDD00", Math.max(0.9, v.step * 0.16), false);
      if (d.红芯cond[i]) dStick(ctx, v, i, sc, 前高[i], dw[i], "#FF0000", Math.max(0.9, v.step * 0.16), false);
    }
    zeroLine(ctx, sc, v, right, "#5a6270", [2, 2]);
    dLine(ctx, v, 前高, sc, i0, i1, "#FF00FF", 1.3, null);
    dLine(ctx, v, 前低, sc, i0, i1, "#FFFFFF", 1.2, null);
    dLine(ctx, v, 本高, sc, i0, i1, "rgba(255,255,255,0.65)", 1, null);
    dLine(ctx, v, 上轨, sc, i0, i1, "#008000", 1, [2, 2]);
    dLine(ctx, v, 下轨, sc, i0, i1, "#FF8080", 1, [2, 2]);
    dLine(ctx, v, 中轴, sc, i0, i1, "#00C0C0", 1, [2, 2]);
    dLine(ctx, v, 波半, sc, i0, i1, "#FF0000", 1, [2, 2]);
    for (i = i0; i < i1; i++) { if (d.上穿零[i]) { ctx.fillStyle = "#FFD700"; ctx.save(); ctx.translate(v.X(i), sc.B - (0 - sc.lo) / (sc.hi - sc.lo) * (sc.B - sc.T)); ctx.rotate(Math.PI / 4); ctx.fillRect(-2.6, -2.6, 5.2, 5.2); ctx.restore(); } }
    if (h2 >= 70 && v.step >= 5.5) {   /* 文字标注: 前高/本高/触低(带天数)/本高成立/本低成立 —— 图够大才画, 防小图糊成一团 */
      for (i = i0; i < i1; i++) {
        if (d.确认高[i] && !d.确立高[i]) { tx(ctx, v.X(i) - 3, sc.B - (dw[i] * 0.9 - sc.lo) / (sc.hi - sc.lo) * (sc.B - sc.T), "前", "#FFD966", 8); tx(ctx, v.X(i) - 3, sc.B - (dw[i] * 0.1 - sc.lo) / (sc.hi - sc.lo) * (sc.B - sc.T), "高", "#FFD966", 8); }
        if (d.过滤高[i]) { tx(ctx, v.X(i) - 3, sc.B - (dw[i] * 0.9 - sc.lo) / (sc.hi - sc.lo) * (sc.B - sc.T), "本", "#FFFFFF", 8); tx(ctx, v.X(i) - 3, sc.B - (dw[i] * 0.1 - sc.lo) / (sc.hi - sc.lo) * (sc.B - sc.T), "高", "#FFFFFF", 8); if (isF(d.突天数[i])) { var yv = isF(上轨[i]) ? 上轨[i] * 1.1 : dw[i]; tx(ctx, v.X(i) + 6, sc.B - (yv - sc.lo) / (sc.hi - sc.lo) * (sc.B - sc.T), String(Math.round(d.突天数[i])), "#FFFFFF", 8); } }
        if (d.触低点[i]) { tx(ctx, v.X(i) - 3, sc.B - (dw[i] * 0.9 - sc.lo) / (sc.hi - sc.lo) * (sc.B - sc.T), "低", "#FF5459", 7.5); tx(ctx, v.X(i) - 3, sc.B - (dw[i] * 0.1 - sc.lo) / (sc.hi - sc.lo) * (sc.B - sc.T), "本", "#FF5459", 7.5); if (isF(d.低点天数[i])) tx(ctx, v.X(i) + 6, sc.B - (dw[i] * 0.55 - sc.lo) / (sc.hi - sc.lo) * (sc.B - sc.T), String(Math.round(d.低点天数[i])), "#FF5459", 7.5); }
        if (d.顶确认[i]) tx(ctx, v.X(i) - 8, sc.B - ((dw[i] * 1.1 + 2) - sc.lo) / (sc.hi - sc.lo) * (sc.B - sc.T), "本高成立", "#FFFFFF", 8);
        if (d.低反弹[i]) tx(ctx, v.X(i) - 8, sc.B - ((dw[i] * 1.1 - 6) - sc.lo) / (sc.hi - sc.lo) * (sc.B - sc.T), "本低成立", "#FFFFFF", 8);
      }
    }
    ctx.restore();
    leg.push({ t: "动能差 " + fmt(dw[li]), c: dw[li] > 0 ? "#ff6b6b" : "#5cdbd3", b: true });
    leg.push({ t: "前高 " + fmt(前高[li]), c: "#FF00FF" });
    leg.push({ t: "前低 " + fmt(前低[li]), c: "#FFFFFF" });
    leg.push({ t: "本高 " + fmt(本高[li]), c: "#e8eaed" });
    if (d.确认高[li]) leg.push({ t: "前高", c: "#FFD966" });
    if (d.过滤高[li]) leg.push({ t: "本高", c: "#FFFFFF" });
    if (d.触低点[li]) leg.push({ t: "触低", c: "#FF5459" });
    if (d.低反弹[li]) leg.push({ t: "本低成立", c: "#ffffff" });
    if (d.顶确认[li]) leg.push({ t: "本高成立", c: "#ffffff" });
  }

  var RENDER = { c7tp: drawTp, c7ap: drawAp, c7cf: drawCf, c7qy: drawQy, c7qp: drawQp, c7cm: drawCm, c7hm: drawHm };

  function render(ctx, v) {
    if (!v || !S || !S.kl || S.kl.length < 2) return;
    var R = calcAll(S.kl);
    var right = v.ts ? v.padL + 240 * v.step : v.padL + v.plotW;
    var li = legIdxJL(v);
    KEYS.forEach(function (k) {
      if (!S.ind[k]) return;
      var y2 = (v.c7Y || {})[k], h2 = (v.c7H || {})[k];
      if (!(h2 > 0) || y2 == null) return;
      gridLine(ctx, v, y2, right);
      var leg = [];
      if (h2 < 26) leg.push({ t: "高度不足 · 右侧+/−或⤢调高", c: WARN });
      else { try { RENDER[k](ctx, v, y2, h2, R, li, right, leg); } catch (e) { leg.push({ t: "计算异常", c: WARN }); if (window.console) console.warn("[c7." + k + "]", e); } }
      paneLegendJL(ctx, v, y2, NAME[k], leg);
    });
    sigStrip(R);
  }

  /* ============ 1206e 顶部信号条: 7模块最新一根触发 + 近期(20/60/120/全部根)触发提醒 ============ */
  var RF = { c7tp: "tp", c7ap: "apCr", c7cf: "cf", c7qy: "qy", c7qp: "qp", c7cm: "cm", c7hm: "hm" };
  var C7SIG = {
    c7tp: [["buy", "买", 1], ["sell", "卖", -1]],
    c7ap: [["up", "偏多", 1], ["dn", "偏空", -1]],
    c7cf: [["cf", "▲机会", 1]],
    c7qy: [["lowSig", "低吸", 1], ["topSig", "逃顶", -1]],
    c7qp: [["金叉信号", "强势启动", 1]],
    c7cm: [["金叉二", "金叉二", 1], ["多头cond", "均线多头", 1], ["金叉一", "金叉一", 1]],
    c7hm: [["顶确认", "本高成立", -1], ["低反弹", "本低成立", 1], ["确认高", "前高", 1], ["触低点", "触低", 1]]
  };
  var C7WIN = (function () { try { var x = +(localStorage.getItem("jl_c7win_v1") || "60"); return [20, 60, 120, 0].indexOf(x) >= 0 ? x : 60; } catch (e) { return 60; } })();
  function _d8(t) { var s = String(t); return s.length >= 12 ? s.slice(4, 6) + "-" + s.slice(6, 8) + " " + s.slice(8, 10) + ":" + s.slice(10, 12) : s.slice(4, 6) + "-" + s.slice(6, 8); }
  function sigStrip(R) {
    var host = document.getElementById("jlC7Strip");
    var on = KEYS.filter(function (k) { return S.ind[k]; });
    if (!on.length || !S.kl || S.kl.length < 2) { if (host) host.style.display = "none"; return; }
    if (!host) {
      var ref = document.querySelector("[data-inds]");
      host = document.createElement("div"); host.id = "jlC7Strip";
      host.style.cssText = "display:flex;align-items:center;gap:0;flex-wrap:nowrap;overflow-x:auto;overflow-y:hidden;padding:3px 6px;font-size:11px;line-height:1.4;background:rgba(16,20,15,.92);border-bottom:1px solid rgba(120,140,125,.18);-webkit-overflow-scrolling:touch;white-space:nowrap;color:#c9d3c9";
      if (ref && ref.parentNode) ref.parentNode.insertBefore(host, ref.nextSibling); else document.body.insertBefore(host, document.body.firstChild);
      host.addEventListener("click", function (e) {
        var b = e.target.closest("[data-c7w]"); if (!b) return;
        C7WIN = +b.dataset.c7w; try { localStorage.setItem("jl_c7win_v1", String(C7WIN)); } catch (e2) { }
        host._sigKey = ""; sigStrip(_c7.R);
      });
    }
    host.style.display = "flex";
    var kl = S.kl, n = kl.length, i = n - 1;
    var key = [S.active, S.klt, n, String(kl[i][0]), C7WIN, on.join(",")].join("|");
    if (host._sigKey === key) return;
    host._sigKey = key;
    var w = C7WIN > 0 ? C7WIN : Math.min(n, 480), from = Math.max(0, i - w + 1), cur = [], rec = [];
    on.forEach(function (k) {
      var d = R[RF[k]];
      (C7SIG[k] || []).forEach(function (sd) {
        var arr = d ? d[sd[0]] : null; if (!arr) return;
        for (var j = i; j >= from; j--) {
          if (!arr[j]) continue;
          var it = { h: '<span style="color:' + (sd[2] > 0 ? "#47d185" : "#ff6b6b") + ';font-weight:600">' + NAME[k] + "「" + sd[1] + "」</span>", j: j };
          if (j === i) cur.push(it); else rec.push(it);
          break;
        }
      });
    });
    rec.sort(function (a, b) { return b.j - a.j; }); rec = rec.slice(0, 10);
    var h = '<span style="color:#8b93a3;margin-right:4px">🔔信号</span>'
      + [[20, "近20根"], [60, "近60根"], [120, "近120根"], [0, "全部"]].map(function (o) {
        return '<button data-c7w="' + o[0] + '" style="margin:0 2px 0 0;padding:1px 7px;font-size:10px;border:1px solid ' + (C7WIN === o[0] ? "#47d185" : "rgba(140,160,145,.35)") + ';border-radius:8px;background:' + (C7WIN === o[0] ? "rgba(71,209,133,.14)" : "transparent") + ';color:' + (C7WIN === o[0] ? "#47d185" : "#9aa79d") + '">' + o[1] + '</button>';
      }).join("");
    if (cur.length) h += '<span style="margin-left:4px">● ' + cur.map(function (x) { return x.h; }).join(" · ") + "</span>";
    else h += '<span style="margin-left:4px;color:#8b93a3">最新一根无触发</span>';
    if (rec.length) h += '<span style="color:#8b93a3;margin:0 4px">|近' + (C7WIN > 0 ? C7WIN : Math.min(n, 480)) + "根: </span>" + rec.map(function (x) { return x.h + '<span style="color:#8b93a3;font-size:10px">' + _d8(kl[x.j][0]) + "</span>"; }).join(" · ");
    host.innerHTML = h;
  }

  /* ============ 主图 K 线照搬层: 驾驶舱各模块「上格K线」的能力原样搬到 ks 主图 ============ */
  function paintCandle(ctx, v, kl, i, color, hollow) {   /* 与 ks 蜡烛同几何(bw/影线/空心规则), 颜色按模块源码 */
    var k = kl[i]; if (!k) return;
    var x = v.X(i), bw = Math.max(1.5, v.step * 0.62);
    var yo = v.Y(k[1]), yc = v.Y(k[4]);
    var bt = Math.min(yo, yc), bh = Math.max(1, Math.abs(yc - yo));
    ctx.strokeStyle = color; ctx.lineWidth = 1;
    if (hollow) { /* 空心: 影线不穿实体(与 ks 空心K同款) */
      ctx.beginPath(); ctx.moveTo(x, v.Y(k[2])); ctx.lineTo(x, bt); ctx.moveTo(x, bt + bh); ctx.lineTo(x, v.Y(k[3])); ctx.stroke();
      ctx.strokeRect(Math.round(x - bw / 2) + 0.5, bt + 0.5, Math.max(1, Math.round(bw) - 1), Math.max(1, bh - 1));
    } else {
      ctx.beginPath(); ctx.moveTo(x, v.Y(k[2])); ctx.lineTo(x, v.Y(k[3])); ctx.stroke();
      ctx.fillStyle = color; ctx.fillRect(x - bw / 2, bt, bw, bh);
    }
  }
  function pLine(ctx, v, arr, i0, i1, color, w, dash, broken) {   /* 价格域线(主图 Y(p)) */
    ctx.strokeStyle = color; ctx.lineWidth = w; if (dash) ctx.setLineDash(dash);
    ctx.beginPath(); var on = false;
    for (var i = i0; i < i1; i++) { var q = arr[i]; if (!isF(q)) { on = false; continue; } var x = v.X(i), y = v.Y(q); if (on) ctx.lineTo(x, y); else { ctx.moveTo(x, y); on = true; } }
    if (!broken && on) { ctx.lineTo(v.X(Math.max(i0, i1 - 1)), v.Y(arr[Math.max(i0, i1 - 1)] || arr[i1 - 1])); }
    ctx.stroke(); ctx.setLineDash([]);
  }
  function stepLine(ctx, v, arr, i0, i1, color, w) {   /* 阶梯线(ECharts step:'end' 同义) */
    ctx.strokeStyle = color; ctx.lineWidth = w; ctx.beginPath();
    for (var i = i0; i < i1; i++) { var q = arr[i]; if (!isF(q)) continue; var y = v.Y(q); ctx.moveTo(v.X(i), y); ctx.lineTo(v.X(i + 1), y); }
    ctx.stroke();
  }
  function mTri(ctx, v, kl, i, price, up, color, label) {   /* 主图信号三角(+可选小字) */
    var x = v.X(i), y = v.Y(price);
    tri(ctx, x, y + (up ? -5 : 5), 4.6, up, color);
    if (label && v.step >= 5) tx(ctx, x + 6, y + (up ? -5 : 5), label, color, 9);
  }
  function colC(kl, i) {   /* 多彩K(低位起爆/筹码共振源码同款: 按实体涨幅分档) */
    var pc = i > 0 ? kl[i - 1][4] : NaN, k = kl[i];
    var up = k[4] >= k[1], b = up ? (k[4] - k[1]) / pc * 100 : (k[1] - k[4]) / pc * 100;
    if (isNaN(pc)) return "#888888";
    if (up) return b >= 7 ? "#FFB300" : b >= 3 ? "#FF3B3B" : b >= 1.5 ? "#C77DFF" : "#E8E8E8";
    return b >= 5 ? "#38C8F0" : b >= 2 ? "#2ECC40" : "#0E8F62";
  }
  /* ① 三重共振: 分界线(阶梯虚线) + 买/卖信号(红▲绿▼+字) */
  function mainTp(ctx, v, R, i0, i1, kl) {
    var d = R.tp; if (!d) return;
    stepLineDash(ctx, v, d.boundary, i0, i1, "#9aa4b2", 1);
    for (var i = i0; i < i1; i++) { if (d.buy[i]) mTri(ctx, v, kl, i, kl[i][3] * 0.985, true, "#ff4d4f", "买"); if (d.sell[i]) mTri(ctx, v, kl, i, kl[i][2] * 1.015, false, "#2ecc71", "卖"); }
  }
  function stepLineDash(ctx, v, arr, i0, i1, color, w) { ctx.setLineDash([4, 3]); stepLine(ctx, v, arr, i0, i1, color, w); ctx.setLineDash([]); }
  /* ② 暗盘资金: 净额上穿=黄K/下穿=粉K(整根重染) + B/S 信号 */
  function mainAp(ctx, v, R, i0, i1, kl) {
    var a = R.ap, cr = R.apCr; if (!a) return;
    for (var i = i0; i < i1; i++) { if (cr.up[i]) paintCandle(ctx, v, kl, i, "#ffd23f", false); else if (cr.dn[i]) paintCandle(ctx, v, kl, i, "#f48fb1", false); }
    for (i = i0; i < i1; i++) { if (cr.up[i]) mTri(ctx, v, kl, i, kl[i][3] * 0.985, true, "#ffd23f", "B"); if (cr.dn[i]) mTri(ctx, v, kl, i, kl[i][2] * 1.015, false, "#ff80ab", "S"); }
  }
  /* ③ 乘风破浪: 红青空心K(MX≥WANGU) + GS/趋势/持币/趋势值/上下穿带/GS多空段 + ▲机会/空/倍量 */
  function mainCf(ctx, v, R, i0, i1, kl) {
    var d = R.cf; if (!d) return;
    var n = kl.length;
    var bullBand = new Array(n), bearBand = new Array(n), fillRed = new Array(n), fillGreen = new Array(n);
    for (var i = i0; i < i1; i++) {
      var gsbV = d.gsb[i] == null ? null : (d.gsb[i] === 0 ? kl[i][4] : (i - d.gsb[i] >= 0 ? kl[i - d.gsb[i]][4] : null));
      var gscV = d.gsc[i] == null ? null : (d.gsc[i] === 0 ? kl[i][4] : (i - d.gsc[i] >= 0 ? kl[i - d.gsc[i]][4] : null));
      var bUp = d.gsa[i] != null && kl[i][4] > d.gsa[i] && gsbV != null && kl[i][4] > gsbV;
      var bDn = d.gsa[i] != null && kl[i][4] < d.gsa[i] && gscV != null && kl[i][4] < gscV;
      bullBand[i] = bUp ? gsbV : null; bearBand[i] = bDn ? gscV : null;
      fillRed[i] = bUp ? d.gs[i] : null; fillGreen[i] = bDn ? d.gs[i] : null;
    }
    pLine(ctx, v, fillRed, i0, i1, "rgba(255,90,90,0.45)", 0.8, null, true);
    pLine(ctx, v, fillGreen, i0, i1, "rgba(0,230,118,0.45)", 0.8, null, true);
    pLine(ctx, v, d.gs, i0, i1, "rgba(255,90,90,0.9)", 1, null, true);
    pLine(ctx, v, d.trend, i0, i1, "#ec0000", 1, null, true);
    pLine(ctx, v, d.hold, i0, i1, "#00e676", 1, null, true);
    pLine(ctx, v, d.trendV, i0, i1, "#5b8def", 1, null, true);
    stepLine(ctx, v, bullBand, i0, i1, "#ff5bb0", 1);
    stepLine(ctx, v, bearBand, i0, i1, "#5b8def", 1);
    for (i = i0; i < i1; i++) {
      var red = d.mx[i] != null && d.wan[i] != null && d.mx[i] >= d.wan[i];
      paintCandle(ctx, v, kl, i, red ? "#ec0000" : "#00c2c2", true);   /* 源码: 填充透明+描边色 → 全空心描边 */
    }
    for (i = i0; i < i1; i++) {
      if (d.cf[i]) mTri(ctx, v, kl, i, d.wan[i], true, "#ffffff", "▲机会");
      if (d.kong[i]) { ctx.strokeStyle = "#00c853"; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.arc(v.X(i), v.Y(kl[i][2] * 1.012), 4.5, 0, 6.2832); ctx.stroke(); tx(ctx, v.X(i) + 7, v.Y(kl[i][2] * 1.012), "空", "#00c853", 9); }
      if (d.bl[i]) { ctx.fillStyle = "#f5d130"; ctx.fillRect(v.X(i) - 1.6, v.Y(kl[i][2] * 1.008) - 9, 3.2, 8); tx(ctx, v.X(i) + 6, v.Y(kl[i][2] * 1.008) - 5, "倍量", "#f5d130", 9); }
    }
  }
  /* ④ 双模擒妖: 红态红K/青态青K/无态灰K(实心同色) + 辰星/牵牛/等待/上下极限 + 低吸/逃顶 */
  function mainQy(ctx, v, R, i0, i1, kl) {
    var d = R.qy; if (!d) return;
    pLine(ctx, v, d.cx, i0, i1, "#4d9fff", 1.4, null, true);
    pLine(ctx, v, d.qn, i0, i1, "#d66bd6", 1.2, null, true);
    pLine(ctx, v, d.wait, i0, i1, "#f5a623", 1, null, true);
    pLine(ctx, v, d.upper, i0, i1, "#8a7a2f", 1, [3, 2], true);
    pLine(ctx, v, d.lower, i0, i1, "#8a7a2f", 1, [3, 2], true);
    for (var i = i0; i < i1; i++) { var col = d.red[i] ? "#ec0000" : (d.cyan[i] ? "#00c2c2" : "#6b7280"); paintCandle(ctx, v, kl, i, col, false); }
    for (i = i0; i < i1; i++) { if (d.lowSig[i]) mTri(ctx, v, kl, i, kl[i][3] * 0.985, true, "#2fd6b0", "低吸"); if (d.topSig[i]) mTri(ctx, v, kl, i, kl[i][2] * 1.015, false, "#ff7ad9", "逃顶"); }
  }
  /* ⑤ 低位起爆: 多彩K(大阳橙/中阳红/小阳紫白/大阴天蓝/中阴绿) */
  function mainQp(ctx, v, R, i0, i1, kl) {
    var d = R.qp; if (!d) return;
    for (var i = i0; i < i1; i++) paintCandle(ctx, v, kl, i, colC(kl, i), false);
    for (i = i0; i < i1; i++) { if (d.金叉信号[i] && v.step >= 5) { ctx.fillStyle = "#FF5500"; ctx.fillRect(v.X(i) - 3, v.Y(kl[i][2] * 1.02) - 8, 6, 8); tx(ctx, v.X(i) + 7, v.Y(kl[i][2] * 1.02) - 5, "强势启动", "#FFFF00", 9); } }
  }
  /* ⑥ 筹码共振: 多彩K(同低位起爆源码) */
  function mainCm(ctx, v, R, i0, i1, kl) {
    var d = R.cm; if (!d) return;
    for (var i = i0; i < i1; i++) paintCandle(ctx, v, kl, i, colC(kl, i), false);
  }
  /* ⑦ 黑马拉升: 通达信蜡烛 阳空心红/阴实心青 */
  function mainHm(ctx, v, R, i0, i1, kl) {
    var d = R.hm; if (!d) return;
    for (var i = i0; i < i1; i++) { var up = kl[i][4] >= kl[i][1]; paintCandle(ctx, v, kl, i, up ? "#FF3B3B" : "#00E4E4", up); }
  }
  var MAINR = { c7tp: mainTp, c7ap: mainAp, c7cf: mainCf, c7qy: mainQy, c7qp: mainQp, c7cm: mainCm, c7hm: mainHm };
  function renderMain(ctx, v) {
    if (!v || !S || !S.kl || S.kl.length < 2) return;
    var R = calcAll(S.kl);
    var i0 = Math.max(0, v.i0), i1 = v.i1, kl = S.kl;
    var any = false; KEYS.forEach(function (k) { if (S.ind[k]) any = true; });
    if (!any) return;
    ctx.save();
    ctx.beginPath(); ctx.rect(v.padL - 1, v.pTop - 2, (v.ts ? 240 * v.step : v.plotW) + 2, v.priceH + 4); ctx.clip();
    KEYS.forEach(function (k) {
      if (!S.ind[k]) return;
      try { MAINR[k](ctx, v, R, i0, i1, kl); } catch (e) { if (window.console) console.warn("[c7m." + k + "]", e); }
    });
    ctx.restore();
  }

  W.JLC7 = {
    keys: function () { return KEYS.slice(); },
    name: function (k) { return NAME[k] || k; },
    minBars: function (k) { return MINB[k] || 2; },
    render: render,
    renderMain: renderMain,
    /* 提醒支持: kind "c7:<key>" —— 当前值/值域换算(最近一帧渲染时刷新) */
    primary: function (k) { return primaryOf(k); },
    state: function (k) { return ST[k] || null; },
    valAtY: valAtY,
    yOfVal: yOfVal,
    /* 对拍/复用入口 */
    calc: { tp: computeTriple, ap: apCalc, cf: cfCompute, qy: qyCompute, qp: qpCompute, cm: cmCompute, hm: hmCompute }
  };
})(window);
