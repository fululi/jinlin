/* jl_idx_mpt.js v1 — 首页指数周期共振；算法口径取自 jl_zp_war.html mptMiniJL/zpRsoMultiJL。
   日/15分定主结论，5分/1分看回调与入场；EMA13/26定方向，RSO/MACD只展示不计票。
   纯计算与渲染模块：不自行联网、不写localStorage、不依赖个股STK/JLSx/JLDk/JLZd/JLHuo。 */
(function (w) {
  "use strict";
  if (w.JLIdxMpt) return;
  var stats = { computes: 0, renders: 0, lastError: "" }, lastSig = "", lastR = null;
  function bars(a) { return (a || []).filter(function (b) { return b && +b.c > 0; }); }
  function closes(a) { return a.map(function (b) { return +b.c; }); }
  function ema(cs, n) { if (!cs || cs.length < 2) return null; var k = 2 / (n + 1), v = cs[0]; for (var i = 1; i < cs.length; i++) v = cs[i] * k + v * (1 - k); return v; }
  function dirOf(cs) {
    if (!cs || cs.length < 27) return { d: 0, t: false };
    var last = cs[cs.length - 1], e13 = ema(cs, 13), e26 = ema(cs, 26);
    if (!(e13 > 0 && e26 > 0)) return { d: 0, t: false };
    var d = last > e13 && e13 > e26 ? 1 : last < e13 && e13 < e26 ? -1 : 0;
    var t = d !== 0 && (Math.abs(last - e13) / e13 < .001 || Math.abs(e13 - e26) / e26 < .001);
    return { d: d, t: t };
  }
  function macdOf(cs) {
    if (!cs || cs.length < 27) return 0;
    var k12 = 2 / 13, k26 = 2 / 27, k9 = 2 / 10, e12 = cs[0], e26 = cs[0], dea = 0, hist = 0;
    for (var i = 1; i < cs.length; i++) { e12 = cs[i] * k12 + e12 * (1 - k12); e26 = cs[i] * k26 + e26 * (1 - k26); var dif = e12 - e26; dea = dif * k9 + dea * (1 - k9); hist = (dif - dea) * 2; }
    return hist > 0 ? 1 : hist < 0 ? -1 : 0;
  }
  /* 与作战屏DEF/EFF/slopeAvg一致：min10 step5 n6 al=1；此处只算RSO当前值及近120根分位。 */
  function eff(pr) { var m = pr > 0 ? pr : 1, k = 5 / m; return { m: m, min: Math.max(m >= 15 ? 4 : 2, Math.round(10 * k)), step: Math.max(m >= 15 ? 2 : 1, Math.round(5 * k)), n: 6 }; }
  function slopeAvg(ln, i, E) {
    var tot = 0, cnt = 0;
    for (var s = 0; s < E.n; s++) {
      var L = E.min + E.step * s; if (i - L + 1 < 0) continue;
      var sx = 0, sy = 0, sxx = 0, sxy = 0;
      for (var j = 0; j < L; j++) { var v = ln[i - j], p = j + 1; if (v == null) return null; sx += p; sy += v; sxx += p * p; sxy += v * p; }
      var d = L * sxx - sx * sx; if (!d) continue;
      tot += -((L * sxy - sx * sy) / d); cnt++;
    }
    return cnt === E.n ? tot / cnt : null;
  }
  function rsoOne(src, pr) {
    if (!src || src.length < 60) return null;
    var E = eff(pr), ln = src.map(function (b) { return +b.c > 0 ? Math.log(+b.c) : null; }), osc = [];
    for (var i = 0; i < src.length; i++) osc[i] = slopeAvg(ln, i, E);
    var n = osc.length - 1; if (osc[n] == null) return null;
    var win = osc.slice(Math.max(0, n - 119)).filter(function (v) { return v != null; }); if (win.length < 30) return null;
    var r = win.filter(function (v) { return v < osc[n]; }).length / win.length;
    return r >= .8 ? "hi" : r <= .2 ? "lo" : "mid";
  }
  function rsoMulti(K) {
    return { day: rsoOne(K.day.slice(-300), 101), m15: rsoOne(K.m15.slice(-400), 15), m5: rsoOne(K.m5.slice(-500), 5), m1: rsoOne(K.m1.slice(-400), 1) };
  }
  function compute(input) {
    var K = { day: bars(input && input.day), m15: bars(input && input.m15), m5: bars(input && input.m5), m1: bars(input && input.m1) };
    var sig = ["day", "m15", "m5", "m1"].map(function (k) { var a = K[k], b = a[a.length - 1]; return a.length + "|" + (b && b.t || "") + "|" + (b && b.c || ""); }).join(";");
    if (lastR && sig === lastSig) return lastR;
    stats.computes++;
    var DD = { day: dirOf(closes(K.day)), m15: dirOf(closes(K.m15)), m5: dirOf(closes(K.m5)), m1: dirOf(closes(K.m1)) };
    var D = { day: DD.day.d, m15: DD.m15.d, m5: DD.m5.d, m1: DD.m1.d }, TH = { day: DD.day.t, m15: DD.m15.t, m5: DD.m5.t, m1: DD.m1.t };
    var MD = { day: macdOf(closes(K.day)), m15: macdOf(closes(K.m15)), m5: macdOf(closes(K.m5)), m1: macdOf(closes(K.m1)) }, rso = rsoMulti(K);
    var aligned = (D.day !== 0 && D.day === D.m15) ? 2 : (D.day !== 0 && D.m15 !== 0 ? 1 : 0), all = [D.day, D.m15, D.m5, D.m1], ref = all.filter(function (d) { return d !== 0 && d === D.day; }).length;
    var status, word, hint, color;
    if (D.day === 0 && D.m15 === 0 && D.m5 === 0 && D.m1 === 0 && [K.day, K.m15, K.m5, K.m1].some(function (a) { return a.length < 27; })) { status = "nodata"; word = "数据不足"; hint = "各周期K线不足27根 · 等数据"; color = "#ffe14d"; }
    else if (D.day === 0) { status = "warn"; word = "日线无趋势"; hint = "日线EMA13/26还没排顺 · 先观望"; color = "#ffe14d"; }
    else if (D.m15 === 0) { status = "warn"; word = "等15分同向"; hint = "日线" + icon(D.day, TH.day) + " · 15分盘整 · 不硬做"; color = "#ffe14d"; }
    else if (D.day > 0 && D.m15 > 0) { status = "hold"; word = "顺势持有"; color = "#ff5263"; hint = D.m5 === -D.day ? "小周期回调中 · 持有不动" : D.m5 === D.day ? "5分同向 · 持有不动" : "5分盘整 · 持有不动"; }
    else if (D.day < 0 && D.m15 < 0) { status = "exit"; word = "同空回避"; color = "#35e0c2"; hint = "日+15分趋势同空" + (D.m5 === -D.day ? " · 5分反弹不抄底" : " · 不硬做"); }
    else { status = "warn"; word = "分歧观望"; hint = "日线" + icon(D.day, TH.day) + " 与15分" + icon(D.m15, TH.m15) + " 相反 · 不硬做"; color = "#ffe14d"; }
    var chandStop = null, chandStopS = null, res20 = null, sup20 = null;
    try {
      var dk = K.day.slice(-23);
      if (dk.length >= 2) {
        var hi22 = Math.max.apply(null, dk.map(function (b) { return +b.h; })), lo22 = Math.min.apply(null, dk.map(function (b) { return +b.l; })), atrs = [], prev = dk[0];
        for (var i = 1; i < dk.length; i++) { var d = dk[i]; atrs.push(Math.max(+d.h - +d.l, Math.abs(+d.h - +prev.c), Math.abs(+d.l - +prev.c))); prev = d; }
        var atr = atrs.slice(-14).reduce(function (a, b) { return a + b; }, 0) / Math.min(14, atrs.length);
        chandStop = Math.round((hi22 - 3 * atr) * 100) / 100; chandStopS = Math.round((lo22 + 3 * atr) * 100) / 100;
      }
    } catch (e) {}
    try { var dk20 = K.day.slice(-20); if (dk20.length >= 3) { res20 = Math.round(Math.max.apply(null, dk20.map(function (b) { return +b.h; })) * 100) / 100; sup20 = Math.round(Math.min.apply(null, dk20.map(function (b) { return +b.l; })) * 100) / 100; } } catch (e2) {}
    lastSig = sig; lastR = { K: K, D: D, TH: TH, MD: MD, rso: rso, aligned: aligned, ref: ref, status: status, word: word, hint: hint, color: color, cur: K.day.length ? +K.day[K.day.length - 1].c : 0, chandStop: chandStop, chandStopS: chandStopS, res20: res20, sup20: sup20 };
    return lastR;
  }
  function icon(d, t) { return d > 0 ? (t ? "△" : "▲") : d < 0 ? (t ? "▽" : "▼") : "—"; }
  function cls(d) { return d > 0 ? "up" : d < 0 ? "dn" : "flat"; }
  function subCls(d) { return d > 0 ? "r" : d < 0 ? "g" : ""; }
  function rName(v) { return v === "hi" ? "高" : v === "lo" ? "低" : v === "mid" ? "中" : "—"; }
  function whyOf(R, k, nm) {
    var cs = closes(R.K[k]); if (!cs || cs.length < 27) return nm + " K线不足27根";
    var l = cs[cs.length - 1], a = ema(cs, 13), b = ema(cs, 26);
    return nm + " 收 " + l.toFixed(2) + (R.TH[k] ? " ≈ " : " " + (l > a ? ">" : "<") + " ") + "EMA13 " + a.toFixed(2) + "，EMA13 " + (a > b ? ">" : "<") + " EMA26 " + b.toFixed(2);
  }
  function ensureCss() {
    if (document.getElementById("idxMptCssJL")) return;
    var st = document.createElement("style"); st.id = "idxMptCssJL";
    st.textContent = "#idxTrendBarJL{display:block;margin:0 0 6px;padding:7px 8px;border:1px solid rgba(255,255,255,.10);border-top:0;border-radius:0 0 10px 10px;background:linear-gradient(135deg,#142337,#0a1624);font-family:-apple-system,'PingFang SC',sans-serif}#idxTrendBarJL[hidden]{display:none!important}" +
      "#idxTrendBarJL .imh{display:flex;align-items:center;gap:7px;margin-bottom:5px;font-size:10.5px;color:#fff}#idxTrendBarJL .imh b{font-size:11px;color:#fff}#idxTrendBarJL .imh span:last-child{margin-left:auto;font-weight:800}" +
      "#idxTrendBarJL .imt{display:flex;gap:4px}#idxTrendBarJL .imtier{flex:1;min-width:0;padding:5px 4px;border:1px solid rgba(255,255,255,.09);border-radius:8px;background:rgba(255,255,255,.07);text-align:center}#idxTrendBarJL .imrole{font-size:9.5px;color:#fff;white-space:nowrap}#idxTrendBarJL .imdir{font-size:16px;font-weight:800;line-height:1.15;color:#fff}#idxTrendBarJL .up .imdir,#idxTrendBarJL .r{color:#ff7b86}#idxTrendBarJL .dn .imdir,#idxTrendBarJL .g{color:#5ff2d3}" +
      "#idxTrendBarJL .imsub{display:block;font-size:9.5px;line-height:1.45;color:#fff;white-space:nowrap}#idxTrendBarJL .imrso{display:grid;grid-template-columns:repeat(4,1fr);gap:3px;margin:5px 0}#idxTrendBarJL .imcell{text-align:center;padding:2px 1px;border-radius:5px;background:rgba(255,255,255,.035);font-size:9.5px;color:#fff}#idxTrendBarJL .imcell.hi{background:rgba(242,54,69,.12);color:#ff929b}#idxTrendBarJL .imcell.lo{background:rgba(34,171,148,.12);color:#70f5d8}#idxTrendBarJL .imcell b{display:block;font-size:9.5px;color:#fff}" +
      "#idxTrendBarJL .imv{padding:5px 6px;border-radius:7px;background:rgba(255,210,31,.09);font-size:10px;line-height:1.5}#idxTrendBarJL .imv>b{display:block;font-size:12px}#idxTrendBarJL .imwhy{display:block;margin-top:2px;font-size:9.5px;color:#fff;word-break:break-all}#idxTrendBarJL .imlv{display:grid;grid-template-columns:1fr 1fr;gap:4px;margin-top:5px}#idxTrendBarJL .imlv span{display:flex;justify-content:space-between;padding:3px 6px;border-radius:5px;background:rgba(255,255,255,.035);font-size:9px;color:#fff}#idxTrendBarJL .imlv b{color:#fff;font-size:10px}#idxTrendBarJL .imturn{display:grid;grid-template-columns:1fr 1fr;gap:5px;margin-top:5px;font-size:9.5px;line-height:1.45;color:#fff}#idxTrendBarJL .imturn b{display:block;color:#fff;font-size:9.5px}#idxTrendBarJL .imnote{margin-top:4px;font-size:9.5px;color:#fff}";
    document.head.appendChild(st);
  }
  function render(host, input) {
    if (!host) return;
    try {
      ensureCss(); var R = compute(input || {}); host.hidden = false; if (host.__idxMptR === R) return R; host.__idxMptR = R; stats.renders++; host.className = R.status;
      function tier(role, per, k) { var d = R.D[k], subs = '<span class="imsub">EMA' + (d > 0 ? "顺" : d < 0 ? "空" : "盘") + (R.TH[k] ? "≈" : "") + ' · RSO' + rName(R.rso[k]) + '</span><span class="imsub ' + subCls(R.MD[k]) + '">MACD ' + icon(R.MD[k]) + '</span>'; return '<div class="imtier ' + cls(d) + '"><div class="imrole">' + role + '</div><div class="imdir" title="' + (R.TH[k] ? "贴线：差距不到0.1%，随时可能翻向" : "EMA13/26方向") + '">' + icon(d, R.TH[k]) + '</div><div class="imrole">' + per + '</div>' + subs + '</div>'; }
      var entry = '<div class="imtier ' + cls(R.D.m5) + '"><div class="imrole">入场时机</div><div class="imdir">' + icon(R.D.m5, R.TH.m5) + '</div><div class="imrole">5分 / 1分 ' + icon(R.D.m1, R.TH.m1) + '</div><span class="imsub">RSO 5' + rName(R.rso.m5) + ' / 1' + rName(R.rso.m1) + '</span><span class="imsub">MACD 5' + icon(R.MD.m5) + ' / 1' + icon(R.MD.m1) + '</span></div>';
      var cells = [["日线", "day"], ["15分", "m15"], ["5分", "m5"], ["1分", "m1"]].map(function (x) { var v = R.rso[x[1]]; return '<div class="imcell ' + (v || "") + '">' + x[0] + '<b>' + rName(v) + '</b></div>'; }).join("");
      var weak = [], strong = [], rn = { day: "日线", m15: "15分", m5: "5分" };
      ["day", "m15", "m5"].forEach(function (k) { if (R.rso[k] === "hi") weak.push("RSO " + rn[k] + "高位"); else if (R.rso[k] === "lo") strong.push("RSO " + rn[k] + "低位"); });
      if (R.D.m15 > 0 && R.MD.m15 < 0) weak.push("15分MACD绿柱"); if (R.D.m15 < 0 && R.MD.m15 > 0) strong.push("15分MACD红柱");
      if (R.res20 > 0 && R.cur / R.res20 - 1 >= -.03) weak.push("贴近20日高 " + R.res20.toFixed(2));
      var why = [whyOf(R, "day", "日线"), whyOf(R, "m15", "15分")]; if (R.status === "hold" || R.status === "exit") why.push("5分 " + icon(R.D.m5, R.TH.m5));
      var lv = R.D.day < 0 ? [["空头止损", R.chandStopS], ["支撑", R.sup20]] : [["多头止损", R.chandStop], ["压力", R.res20]];
      host.innerHTML = '<div class="imh"><b>周期共振</b><span>日+15分 ' + R.aligned + '/2 · 全周期 ' + (R.D.day === 0 ? "—" : R.ref + "/4") + '</span><span style="color:' + R.color + '">' + R.word + '</span></div>' +
        '<div class="imt">' + tier("护城河", "日线", "day") + tier("波段节奏", "15分", "m15") + entry + '</div>' +
        '<div class="imrso">' + cells + '</div><div class="imv"><b style="color:' + R.color + '">' + R.word + '</b><span>' + R.hint + '</span><span class="imwhy">依据：' + why.join("；") + '</span></div>' +
        '<div class="imturn"><span><b>转弱</b>' + (weak.join("；") || "当前无") + '</span><span><b>转强</b>' + (strong.join("；") || "当前无") + '</span></div>' +
        '<div class="imlv">' + lv.map(function (x) { return '<span>' + x[0] + '<b>' + (x[1] == null ? "—" : x[1]) + '</b></span>'; }).join("") + '</div><div class="imnote">EMA趋势轴定结论 · RSO近120根分位 / MACD只展示不计票</div>';
      return R;
    } catch (e) { stats.lastError = String(e && e.message || e); host.hidden = false; host.className = "nodata"; host.innerHTML = '<div class="imh"><b>周期共振</b><span>数据暂缺</span></div>'; return null; }
  }
  w.JLIdxMpt = { compute: compute, render: render, rsoMulti: function (input) { var K = { day: bars(input && input.day), m15: bars(input && input.m15), m5: bars(input && input.m5), m1: bars(input && input.m1) }; return rsoMulti(K); }, stats: function () { return { computes: stats.computes, renders: stats.renders, lastError: stats.lastError }; } };
})(window);
