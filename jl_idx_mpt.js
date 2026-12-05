/* jl_idx_mpt.js v2 — 首页指数周期共振，1205i 口径与卡片。
   日/15分/5分只按各自已收线K计算；EMA13/26定方向，RSO/MACD/紫柱只展示。
   输入由首页按当前指数提供；不读个股STK/LIVE，不自行联网，不把个股板块套到指数。 */
(function (w) {
  "use strict";
  if (w.JLIdxMpt) return;
  var stats = { computes: 0, renders: 0, lastError: "" }, lastSig = "", lastR = null;
  function digits(v) { return String(v == null ? "" : v).replace(/\D/g, ""); }
  function hmMin(hm) { return Math.floor(hm / 100) * 60 + hm % 100; }
  function minHm(m) { return Math.floor(m / 60) * 100 + m % 60; }
  function hhmm(t) { return t.slice(8, 10) + ":" + t.slice(10, 12); }
  function wall() { return new Date(Date.now() + 8 * 3600000).toISOString().replace(/\D/g, ""); }
  function closed(rows, per, day) {
    var nw = wall(), today = nw.slice(0, 8), stamp = nw.slice(0, 12), map = new Map();
    (rows || []).forEach(function (b) {
      if (!b || ![b.o, b.h, b.l, b.c].every(function (v) { return Number.isFinite(+v) && +v > 0; })) return;
      var d = digits(b.t), t = day ? d.slice(0, 8) + "1500" : d.slice(0, 12);
      if (t.length !== 12 || +b.h < Math.max(+b.o, +b.c) || +b.l > Math.min(+b.o, +b.c)) return;
      if (t.slice(0, 8) === today && t > stamp) return;
      if (!day) {
        var hm = +t.slice(8), minute = hmMin(hm);
        if (hm % 100 >= 60 || minute % per || !((hm > 930 && hm <= 1130) || (hm > 1300 && hm <= 1500))) return;
      }
      map.set(t, { t: t, o: +b.o, h: +b.h, l: +b.l, c: +b.c, v: +b.v || 0 });
    });
    return Array.from(map.values()).sort(function (a, b) { return a.t.localeCompare(b.t); });
  }
  function bucket(hm) {
    var m = hmMin(hm), ix = m <= 690 ? Math.ceil((m - 570) / 15) : 8 + Math.ceil((m - 780) / 15), e = ix <= 8 ? 570 + 15 * ix : 780 + 15 * (ix - 8);
    return minHm(e);
  }
  function withM15(native, m5) {
    var merged = new Map(native.map(function (b) { return [b.t, b]; }));
    for (var i = 2; i < m5.length; i++) {
      var a = m5[i - 2], b = m5[i - 1], c = m5[i], hm = +c.t.slice(8);
      if (c.t.slice(0, 8) !== a.t.slice(0, 8) || bucket(hm) !== hm || merged.has(c.t)) continue;
      if (hmMin(hm) - hmMin(+b.t.slice(8)) !== 5 || hmMin(hm) - hmMin(+a.t.slice(8)) !== 10) continue;
      merged.set(c.t, { t: c.t, o: a.o, c: c.c, h: Math.max(a.h, b.h, c.h), l: Math.min(a.l, b.l, c.l), v: a.v + b.v + c.v });
    }
    return Array.from(merged.values()).sort(function (a, b) { return a.t.localeCompare(b.t); });
  }
  function closes(a) { return a.map(function (b) { return +b.c; }); }
  function ema(cs, n) { if (!cs || cs.length < 2) return null; var k = 2 / (n + 1), v = cs[0]; for (var i = 1; i < cs.length; i++) v = cs[i] * k + v * (1 - k); return v; }
  function trend(a) {
    if (a.length < 27) return { ready: false, dir: 0, spread: null, thin: false };
    var fast = a[0].c, slow = fast, atr = 0, prev = a[0];
    for (var i = 1; i < a.length; i++) {
      var b = a[i], tr = Math.max(b.h - b.l, Math.abs(b.h - prev.c), Math.abs(b.l - prev.c));
      atr = i <= 14 ? atr + tr / 14 : (13 * atr + tr) / 14;
      fast += (b.c - fast) * 2 / 14; slow += (b.c - slow) * 2 / 27; prev = b;
    }
    var spread = atr > 0 ? (fast - slow) / atr : 0, last = prev.c;
    return { ready: true, dir: fast > slow ? 1 : fast < slow ? -1 : 0, spread: spread, thin: Math.min(Math.abs(fast - slow) / slow, Math.abs(last - fast) / fast) < .001 };
  }
  function macd(cs) {
    if (!cs || cs.length < 27) return 0;
    var k12 = 2 / 13, k26 = 2 / 27, k9 = 2 / 10, e12 = cs[0], e26 = cs[0], dea = 0, hist = 0;
    for (var i = 1; i < cs.length; i++) { e12 = cs[i] * k12 + e12 * (1 - k12); e26 = cs[i] * k26 + e26 * (1 - k26); var dif = e12 - e26; dea = dif * k9 + dea * (1 - k9); hist = (dif - dea) * 2; }
    return hist > 0 ? 1 : hist < 0 ? -1 : 0;
  }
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
  function rsoMulti(K) { return { day: rsoOne(K.day.slice(-300), 101), m15: rsoOne(K.m15.slice(-400), 15), m5: rsoOne(K.m5.slice(-500), 5), m1: rsoOne(K.m1.slice(-400), 1) }; }
  function zzCalc(B) {
    var n = B.length, i, C = [], O = [], H = [], L = [];
    for (i = 0; i < n; i++) { var b = B[i], c = b.c; C.push(c); O.push(b.o != null ? b.o : (i ? B[i - 1].c : c)); H.push(b.h != null ? b.h : c); L.push(b.l != null ? b.l : c); }
    var ema2 = function (a, m) { var k = 2 / (m + 1), o = new Array(a.length), e = a[0]; for (var q = 0; q < a.length; q++) { e = q === 0 ? a[0] : k * a[q] + (1 - k) * e; o[q] = e; } return o; };
    var llv = function (a, m, q) { var r = a[Math.max(0, q - m + 1)]; for (var j = Math.max(0, q - m + 1); j <= q; j++) if (a[j] < r) r = a[j]; return r; };
    var V1 = [], V4 = [], V6 = [], M1 = [], bg = [], pu = [];
    for (i = 0; i < n; i++) V1.push((3 * C[i] + H[i] + L[i] + O[i]) / 6);
    var V2 = ema2(V1, 35);
    for (i = 0; i < n; i++) V4.push((llv(V2, 10, i) + llv(V2, 30, i) + llv(V2, 90, i)) / 3);
    for (i = 0; i < n; i++) V6.push((llv(V4, 5, i) + llv(V4, 15, i) + llv(V4, 30, i)) / 3);
    var V7 = ema2(C, 6), V8 = ema2(C, 18);
    for (i = 0; i < n; i++) M1.push(500 * (V7[i] - V8[i]) / V8[i] + 2);
    var M2 = ema2(M1, 3), DE = ema2(ema2(V1, 2), 2);
    for (i = 0; i < n; i++) { bg.push(DE[i] > V6[i] ? 1 : 0); pu.push(M1[i] > 2 ? (bg[i] ? 2 : 1) : 0); }
    return { M1: M1, M2: M2, bg: bg, purple: pu };
  }
  function purple(a) { if (a.length < 131) return null; var n = a.length - 1, p = zzCalc(a).purple; return { bar: a[n], on: p[n] === 2, entered: p[n] === 2 && p[n - 1] !== 2 }; }
  function dayPos(a, cur) {
    var z = (a || []).slice(-20); if (!z.length || !(cur > 0)) return { ok: false };
    var hi = Math.max.apply(null, z.map(function (b) { return b.h; })), lo = Math.min.apply(null, z.map(function (b) { return b.l; })); if (!(hi > lo)) return { ok: false };
    var pos = Math.round(Math.max(0, Math.min(100, (cur - lo) / (hi - lo) * 100)));
    return { ok: true, hi: hi, lo: lo, pos: pos, zone: pos >= 80 ? "高位" : pos <= 20 ? "低位" : "中位" };
  }
  function glyph(d) { return d > 0 ? "↑" : d < 0 ? "↓" : "—"; }
  function dirCls(d) { return d > 0 ? "up" : d < 0 ? "dn" : "flat"; }
  function rsoText(v) { return v === "hi" ? "高" : v === "lo" ? "低" : v === "mid" ? "中" : "—"; }
  function macdText(v, ready) { return !ready ? "—" : v > 0 ? "红柱" : v < 0 ? "绿柱" : "零轴"; }
  function money(v) { if (!Number.isFinite(v)) return "—"; return (v > 0 ? "+" : v < 0 ? "−" : "") + (Math.abs(v) >= 1e8 ? (Math.abs(v) / 1e8).toFixed(2) + "亿" : Math.round(Math.abs(v) / 1e4) + "万"); }
  function summary(D, TH) {
    var day = D.day, m15 = D.m15, m5 = D.m5;
    function g(k, d) { return TH[k] && d ? (d > 0 ? "△" : "▽") : glyph(d); }
    var out = { glyphs: "日" + g("day", day) + " · 15" + g("m15", m15) + " · 5" + g("m5", m5), word: "趋势待确认", status: "warn", color: "#ffd21f" };
    if (!day) out.word = "日线待确认"; else if (!m15) out.word = "15分待确认"; else if (day !== m15) out.word = "日与15分分歧";
    else { out.status = day > 0 ? "up" : "dn"; out.color = day > 0 ? "#ff4757" : "#1ee3a0"; var base = day > 0 ? "多" : "空"; out.word = !m5 ? base + " · 等5分确认" : m5 === day ? base + " · 三周期同向" : day > 0 ? base + " · 5分回调" : base + " · 5分反弹"; if (TH.day || TH.m15) out.word += " · 贴线"; }
    return out;
  }
  function fundOf(rows) {
    if (!rows || rows.length < 2) return null;
    var last = rows[rows.length - 1], prev = rows[Math.max(0, rows.length - 16)];
    if (!last || !Number.isFinite(+last[1])) return null;
    return { v: +last[1] * 1e8, d: (+last[1] - +(prev && prev[1] || 0)) * 1e8, hm: last[0] };
  }
  function compute(input) {
    input = input || {};
    var m5 = closed(input.m5, 5, false), K = { day: closed(input.day, 0, true), m15: withM15(closed(input.m15, 15, false), m5), m5: m5, m1: closed(input.m1, 1, false) };
    var fund = fundOf(input.fund), sig = input.code + "|" + ["day", "m15", "m5", "m1"].map(function (k) { var a = K[k], b = a[a.length - 1]; return a.length + "|" + (b && b.t || "") + "|" + (b && b.c || ""); }).join(";") + "|" + (fund && fund.v || "") + "|" + (input.quote && input.quote.base || "");
    if (lastR && sig === lastSig) return lastR;
    stats.computes++;
    var states = { day: trend(K.day), m15: trend(K.m15), m5: trend(K.m5), m1: trend(K.m1) }, D = {}, TH = {}, MD = {};
    ["day", "m15", "m5", "m1"].forEach(function (k) { D[k] = states[k].dir; TH[k] = states[k].thin; MD[k] = macd(closes(K[k])); });
    var lastDay = K.day[K.day.length - 1], cur = input.quote && input.quote.quoteReady === true && +input.quote.base > 0 ? +input.quote.base : lastDay ? lastDay.c : 0;
    lastSig = sig; lastR = { code: input.code || "", name: input.name || input.code || "指数", K: K, states: states, D: D, TH: TH, MD: MD, rso: rsoMulti(K), summary: summary(D, TH), pos: dayPos(K.day, cur), cur: cur, purple15: purple(K.m15), purple5: purple(K.m5), fund: fund };
    return lastR;
  }
  function ensureCss() {
    if (document.getElementById("idxMptWaveStyleJL")) return;
    var st = document.createElement("style"); st.id = "idxMptWaveStyleJL";
    st.textContent = [
    '#idxTrendBarJL{display:block;width:100%;min-width:0;box-sizing:border-box;font-family:-apple-system,BlinkMacSystemFont,"SF Pro Text","SF Pro Display","PingFang SC","Helvetica Neue",Arial,sans-serif}',
    '#idxTrendBarJL .mpb-wave-verdict{position:relative;margin-top:6px;padding:6px 10px 6px 12px;border:1px solid rgba(255,210,31,.28);border-radius:12px;background:linear-gradient(150deg,rgba(255,210,31,.07),rgba(255,255,255,.03) 45%,rgba(255,255,255,.015));overflow:hidden}',
    '#idxTrendBarJL .mpb-wave-verdict:before{content:\'\';position:absolute;left:0;top:0;bottom:0;width:3px;background:#ffd21f}',
    '#idxTrendBarJL .mpb-wave-verdict.up{border-color:rgba(255,71,87,.45);background:linear-gradient(150deg,rgba(255,71,87,.1),rgba(255,255,255,.02) 55%)}#idxTrendBarJL .mpb-wave-verdict.up:before{background:#ff4757}',
    '#idxTrendBarJL .mpb-wave-verdict.dn{border-color:rgba(30,227,160,.4);background:linear-gradient(150deg,rgba(30,227,160,.09),rgba(255,255,255,.02) 55%)}#idxTrendBarJL .mpb-wave-verdict.dn:before{background:#1ee3a0}',
    '#idxTrendBarJL .mpb-wave-top{display:flex;align-items:center;justify-content:space-between;gap:10px}',
    '#idxTrendBarJL .mpb-wave-top b{font:500 11px/1.2 -apple-system,BlinkMacSystemFont,"SF Pro Text","PingFang SC","Helvetica Neue",Arial,sans-serif;letter-spacing:.5px;white-space:nowrap;opacity:.95}',
    '#idxTrendBarJL .mpb-wave-top strong{font-size:12px;font-weight:500;line-height:1.25;text-align:right;letter-spacing:.5px}',
    '#idxTrendBarJL .mpb-meter-row{display:flex;align-items:center;gap:10px;margin-top:6px}',
    '#idxTrendBarJL .mpb-wave-meter{display:flex;gap:4px;flex:none}',
    '#idxTrendBarJL .mpb-wave-meter .cell{display:flex;flex-direction:column;align-items:center;gap:3px;width:26px}',
    '#idxTrendBarJL .mpb-wave-meter .cell u{text-decoration:none;font-size:10px;line-height:1;color:rgba(255,255,255,.92);letter-spacing:.5px}',
    '#idxTrendBarJL .mpb-wave-meter i{display:block;width:26px;height:5px;border-radius:3px;background:rgba(255,255,255,.14)}',
    '#idxTrendBarJL .mpb-wave-meter i.up{background:#ff4757;box-shadow:0 0 8px rgba(255,71,87,.7)}',
    '#idxTrendBarJL .mpb-wave-meter i.dn{background:#1ee3a0;box-shadow:0 0 8px rgba(30,227,160,.55)}',
    '#idxTrendBarJL .mpb-wave-meter i.pend{background:transparent;border:1px dashed rgba(255,255,255,.35);height:3px}',
    '#idxTrendBarJL .mpb-meter-txt{font-size:10px;line-height:1.5;color:rgba(255,255,255,.92)}',
    '#idxTrendBarJL .mpb-wave-hint{margin-top:4px;font-size:10px;color:rgba(255,255,255,.9);letter-spacing:.3px}',
    /* 三周期卡 */
    '#idxTrendBarJL .mpb-wave-cards{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px;margin-top:6px}',
    '#idxTrendBarJL .mpb-wave-card{position:relative;min-width:0;padding:5px 7px 4px;border:1px solid rgba(255,255,255,.12);border-radius:11px;background:rgba(255,255,255,.03);overflow:hidden}',
    '#idxTrendBarJL .mpb-wave-card:before{content:\'\';position:absolute;left:9px;right:9px;top:0;height:2px;background:rgba(255,255,255,.16);border-radius:0 0 2px 2px}',
    '#idxTrendBarJL .mpb-wave-card.up{border-color:rgba(255,71,87,.4);background:linear-gradient(180deg,rgba(255,71,87,.06),rgba(255,255,255,.02) 60%)}#idxTrendBarJL .mpb-wave-card.up:before{background:#ff4757}',
    '#idxTrendBarJL .mpb-wave-card.dn{border-color:rgba(30,227,160,.36);background:linear-gradient(180deg,rgba(30,227,160,.05),rgba(255,255,255,.02) 60%)}#idxTrendBarJL .mpb-wave-card.dn:before{background:#1ee3a0}',
    '#idxTrendBarJL .mpb-wave-head{display:flex;flex-wrap:wrap;align-items:baseline;gap:1px 5px}#idxTrendBarJL .mpb-wave-head span{flex:none;font-size:10px;letter-spacing:.3px;color:rgba(255,255,255,.92);white-space:nowrap}',
    '#idxTrendBarJL .mpb-wave-head b{display:inline;font:600 12px/1 -apple-system,BlinkMacSystemFont,"SF Pro Text","PingFang SC","Helvetica Neue",Arial,sans-serif;color:#ffd21f}',
    '#idxTrendBarJL .mpb-wave-card.up .mpb-wave-head b{color:#ff4757;text-shadow:0 0 14px rgba(255,71,87,.45)}#idxTrendBarJL .mpb-wave-card.dn .mpb-wave-head b{color:#1ee3a0;text-shadow:0 0 14px rgba(30,227,160,.4)}',
    '#idxTrendBarJL .mpb-wave-head small{flex:none;margin-left:auto;font-size:10px;color:rgba(255,255,255,.88);white-space:nowrap}',
    '#idxTrendBarJL .mpb-wave-body{min-width:0;margin-top:4px}',
    '#idxTrendBarJL .mpb-wave-line{display:flex;flex-wrap:wrap;align-items:center;gap:3px 5px;margin-top:4px;font-size:10px;line-height:1.5;color:rgba(255,255,255,.92)}',
    '#idxTrendBarJL .mpb-wave-line:first-child{margin-top:0}#idxTrendBarJL .mpb-wave-line b{font-weight:500;color:#fff}',
    '#idxTrendBarJL .mpb-wave-line .up{color:#ff4757}#idxTrendBarJL .mpb-wave-line .dn{color:#1ee3a0}#idxTrendBarJL .mpb-wave-line .purple{color:#d98cff}',
    '#idxTrendBarJL .mpb-wave-line .dn,#idxTrendBarJL .mpb-wave-line .up{font-weight:500}',
    /* 指标徽章：灰标签 + 带色值，不再一团白字 */
    '#idxTrendBarJL .chip{display:inline-flex;align-items:center;gap:4px;padding:1px 6px 1px 5px;border-radius:5px;background:rgba(255,255,255,.055);border:1px solid rgba(255,255,255,.09);font-size:10px;line-height:1.6;white-space:nowrap}',
    '#idxTrendBarJL .chip em{font-style:normal;font-size:10px;letter-spacing:.4px;color:rgba(255,255,255,.88)}',
    '#idxTrendBarJL .chip i{font-style:normal;font-weight:500;color:rgba(255,255,255,.96)}',
    '#idxTrendBarJL .chip i.up{color:#ff4757}#idxTrendBarJL .chip i.dn{color:#1ee3a0}#idxTrendBarJL .chip i.purple{color:#d98cff}',
    '#idxTrendBarJL .chip i.hi{color:#ffb020}#idxTrendBarJL .chip i.lo{color:#5ac8fa}',
    '#idxTrendBarJL .chip.on{background:rgba(217,140,255,.1);border-color:rgba(217,140,255,.35)}',
    '#idxTrendBarJL .mpb-wave-agree{font-size:10px;color:rgba(255,255,255,.92)}',
    '#idxTrendBarJL .mpb-wave-agree .up{color:#ff4757;font-weight:500;font-style:normal}#idxTrendBarJL .mpb-wave-agree .dn{color:#1ee3a0;font-weight:500;font-style:normal}',
    /* 共振位 */
    '#idxTrendBarJL .mpb-tref{margin-top:4px;font-size:10px;line-height:1.5;color:rgba(255,255,255,.88)}',
    /* 板块 / 资金 两路 */
    '#idxTrendBarJL .mpb-roads{margin-top:5px;border-top:1px solid rgba(255,255,255,.09);padding:3px 0 0}',
    '#idxTrendBarJL .mpb-road{display:flex;flex-wrap:wrap;align-items:center;gap:2px 7px;font-size:10px;line-height:1.5;color:rgba(255,255,255,.92)}',
    '#idxTrendBarJL .mpb-road+.mpb-road{margin-top:3px}',
    '#idxTrendBarJL .mpb-road>b{flex:none;font-size:10px;font-weight:500;letter-spacing:1px;color:#ffd21f}',
    '#idxTrendBarJL .mpb-road .u{color:#ff4757;font-weight:500;font-style:normal}#idxTrendBarJL .mpb-road .d{color:#1ee3a0;font-weight:500;font-style:normal}',
    '#idxTrendBarJL .mpb-road .tag{flex:none;padding:0 4px;border:1px solid rgba(255,210,31,.4);border-radius:8px;font-size:10px;line-height:1.3;letter-spacing:.2px;color:#ffd21f;white-space:nowrap}',
    '#idxTrendBarJL .mpb-road .tag.g{border-color:rgba(30,227,160,.35);color:#1ee3a0}',
    /* 风险 / 动作 */
    '#idxTrendBarJL .mpb-risk{margin-top:3px;padding:0 0 2px}',
    '#idxTrendBarJL .mpb-risk-row{display:flex;flex-wrap:wrap;align-items:center;gap:2px 7px;font-size:10px;line-height:1.5;color:rgba(255,255,255,.92)}',
    '#idxTrendBarJL .mpb-risk-row>b{flex:none;font-size:10px;font-weight:500;letter-spacing:1px;color:#ffb020}',
    '#idxTrendBarJL .mpb-risk .u{color:#ff4757;font-weight:500;font-style:normal}#idxTrendBarJL .mpb-risk .d{color:#1ee3a0;font-weight:500;font-style:normal}',
    /* 依据折叠 */
    '#idxTrendBarJL .mpb-evidence{margin-top:8px;border-top:1px solid rgba(255,255,255,.09);padding-top:6px}',
    '#idxTrendBarJL .mpb-evidence summary{cursor:pointer;font-size:10px;letter-spacing:.5px;color:rgba(255,255,255,.85);outline:none}',
    '#idxTrendBarJL .mpb-evidence-body{padding-top:6px;font-size:10px;line-height:1.65;color:rgba(255,255,255,.9)}',
    '#idxTrendBarJL .mpb-evidence-body .mpb-tr{font-size:10px;line-height:1.55;margin-top:5px}',
    '@media(max-width:520px){#idxTrendBarJL .mpb-wave-cards{grid-template-columns:1fr;gap:6px}#idxTrendBarJL .mpb-wave-card{display:grid;grid-template-columns:78px minmax(0,1fr);padding:8px 9px}#idxTrendBarJL .mpb-wave-head{display:block;padding-right:9px;border-right:1px solid rgba(255,255,255,.09)}#idxTrendBarJL .mpb-wave-head b{font-size:12px}#idxTrendBarJL .mpb-wave-body{margin-top:0;padding-left:10px}#idxTrendBarJL .mpb-wave-line{margin-top:3px}#idxTrendBarJL .mpb-wave-top strong{font-size:12px}}}'
  ].join("\n");
    document.head.appendChild(st);
  }
  function esc(v) { return String(v == null ? "" : v).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;"); }
  function render(host, input) {
    if (!host) return null;
    try {
      ensureCss(); var R = compute(input); host.hidden = false; if (host.__idxMptR === R) return R; host.__idxMptR = R; stats.renders++;
      var K = R.K, D = R.D, TH = R.TH, MD = R.MD, rso = R.rso, states = R.states, pos = R.pos, F = R.fund, S = R.summary;
      function endOf(a) { return a.length ? a[a.length - 1].t : ""; }
      function barTime(k) { var t = endOf(K[k]); return t ? k === "day" ? t.slice(4, 6) + "-" + t.slice(6, 8) + " 收" : hhmm(t) + " 收" : "—"; }
      function tag(text, cls) { return '<span class="' + (cls || "") + '">' + esc(text) + "</span>"; }
      function line() { return '<div class="mpb-wave-line">' + Array.prototype.slice.call(arguments).join("") + "</div>"; }
      function chip(label, value, cls, on) { return '<span class="chip' + (on ? " on" : "") + '"><em>' + esc(label) + '</em><i class="' + (cls || "") + '">' + esc(value) + "</i></span>"; }
      function rsoTag(k) { var v = rso[k]; return chip("RSO", rsoText(v), v === "hi" ? "hi" : v === "lo" ? "lo" : ""); }
      function macdTag(k) { var v = MD[k], ready = K[k].length >= 27; return chip("MACD", macdText(v, ready), !ready ? "" : v > 0 ? "up" : v < 0 ? "dn" : ""); }
      function purpleTag(state) { return chip("紫柱", state ? (state.on ? "在 " : "无 ") + hhmm(state.bar.t) : "—", state && state.on ? "purple" : "", !!(state && state.on)); }
      function agreeText(k) {
        var tri = function (d) { return d > 0 ? '<i class="up">▲</i>' : d < 0 ? '<i class="dn">▼</i>' : ""; }, d = D[k];
        if (K[k].length < 27) return "K线不足27根"; if (!d) return "方向待定";
        var miss = d > 0 && MD[k] <= 0 ? "MACD还是绿柱" : d < 0 && MD[k] >= 0 ? "MACD还是红柱" : "";
        if (miss) return tri(d) + " 刚转" + (d > 0 ? "强" : "弱") + " · " + miss;
        if (d > 0 && rso[k] === "lo") return tri(d) + " 向上 · RSO低位，属回调位";
        if (d < 0 && rso[k] === "hi") return tri(d) + " 向下 · RSO高位，属反抽位";
        return tri(d) + " 指标一致";
      }
      function turnTag() {
        if (K.m15.length < 45) return "";
        var Z = zzCalc(K.m15);
        for (var i = K.m15.length - 1; i >= K.m15.length - 4 && i > 0; i--) {
          if (Z.purple[i - 1] > 0 && Z.M1[i - 1] >= Z.M2[i - 1] && Z.M1[i] < Z.M2[i]) return tag("到顶回落 " + hhmm(K.m15[i].t), "dn");
          if (Z.M1[i] < 0 && Z.M1[i - 1] <= Z.M2[i - 1] && Z.M1[i] > Z.M2[i]) return tag("见底回升 " + hhmm(K.m15[i].t), "up");
        }
        return "";
      }
      function card(k, role, body) {
        var g = TH[k] && D[k] ? (D[k] > 0 ? "△" : "▽") : glyph(D[k]), thin = TH[k] && D[k] ? '<div class="mpb-wave-line"><span class="purple">贴线 · 差不到0.1%，随时翻向</span></div>' : "";
        return '<div class="mpb-wave-card ' + dirCls(D[k]) + '"><div class="mpb-wave-head"><span>' + role + "</span><b>" + g + "</b><small>" + barTime(k) + '</small></div><div class="mpb-wave-body">' + thin + body + "</div></div>";
      }
      var dayBody = line(pos.ok ? chip("20日", pos.zone + " " + pos.pos + "%", pos.pos >= 80 ? "hi" : pos.pos <= 20 ? "lo" : "") : tag("20日位置 —")) +
        line(chip("波段", pos.ok ? pos.pos + "%" : "—", pos.ok && pos.pos >= 80 ? "hi" : pos.ok && pos.pos <= 20 ? "lo" : ""), rsoTag("day"), macdTag("day")) + line('<span class="mpb-wave-agree">' + agreeText("day") + "</span>");
      var fundDir = F ? F.d > 0 ? 1 : F.d < 0 ? -1 : F.v > 0 ? 1 : F.v < 0 ? -1 : 0 : 0, fundText = F ? "累计 " + money(F.v) + " · 15分 " + money(F.d) : "大盘资金 —";
      var m15Body = line(purpleTag(R.purple15)) + line(tag(fundText, dirCls(fundDir))) + line(rsoTag("m15"), macdTag("m15")) + line(turnTag()) + line('<span class="mpb-wave-agree">' + agreeText("m15") + "</span>");
      var m5Body = line(purpleTag(R.purple5)) + line(rsoTag("m5"), macdTag("m5")) + line(tag(D.m5 === D.m15 && D.m5 ? "与15分同向" : !D.m5 ? "节奏待确认" : D.m15 > 0 ? "相对15分回调" : D.m15 < 0 ? "相对15分反弹" : "15分待确认")) + line('<span class="mpb-wave-agree">' + agreeText("m5") + "</span>");
      var tiers = card("day", "日线 · 中波段背景", dayBody) + card("m15", "15分 · 波段方向", m15Body) + card("m5", "5分 · 短线节奏", m5Body);
      var above = null, below = null;
      try {
        var cal = w.JLReso, nx = cal && cal.next && cal.next(R.code), e = nx || (cal && cal.ensure && cal.ensure(R.code));
        if (e && Array.isArray(e.levels)) {
          above = e.levels.filter(function (x) { return x && x.p > R.cur; }).sort(function (a, b) { return a.p - b.p; })[0];
          below = e.levels.filter(function (x) { return x && x.p <= R.cur; }).sort(function (a, b) { return b.p - a.p; })[0];
        }
      } catch (eR) { }
      function spreadText(t) { return t.spread == null ? "—" : (t.spread > 0 ? "+" : "") + t.spread.toFixed(2); }
      function whyOf(k, nm) {
        var cs = closes(K[k]); if (!cs || cs.length < 27) return nm + " K线不足27根";
        var l = cs[cs.length - 1], a = ema(cs, 13), b = ema(cs, 26);
        return nm + " 收 " + l.toFixed(2) + (l === a ? " = " : l > a ? " > " : " < ") + "EMA13 " + a.toFixed(2) + "，EMA13 " + (a === b ? "= " : a > b ? "> " : "< ") + "EMA26 " + b.toFixed(2);
      }
      var weak = [], strong = [];
      ["day", "m15", "m5"].forEach(function (k) { var nm = k === "day" ? "日线" : k === "m15" ? "15分" : "5分"; if (D[k] > 0 && MD[k] < 0) weak.push(nm + "MACD仍绿柱"); if (D[k] < 0 && MD[k] > 0) strong.push(nm + "MACD仍红柱"); });
      var evidence = "<div>" + esc(whyOf("day", "日线")) + "</div><div>" + esc(whyOf("m15", "15分")) + "</div><div>" + esc(whyOf("m5", "5分")) + "</div>" +
        "<div>均线差 / ATR14　日 " + spreadText(states.day) + "　15分 " + spreadText(states.m15) + "　5分 " + spreadText(states.m5) + "</div>" +
        (pos.ok ? "<div>20日高 " + pos.hi.toFixed(2) + " / 低 " + pos.lo.toFixed(2) + "；位置按现价在此区间计算</div>" : "") +
        '<div class="mpb-turn"><div class="mpb-tr w"><b>转弱</b><span>' + esc(weak.join("；") || "当前无") + '</span></div><div class="mpb-tr s"><b>转强</b><span>' + esc(strong.join("；") || "当前无") + "</span></div></div>" +
        "<div>板块/资金路不计分：指数不套个股板块；资金只展示真实大盘主力净额，不投票改变周期方向。</div>";
      function cell(d, lb) { return '<span class="cell"><i class="' + (d > 0 ? "up" : d < 0 ? "dn" : "") + '"></i><u>' + lb + "</u></span>"; }
      var meterHtml = cell(D.day, "日") + cell(D.m15, "15分") + cell(D.m5, "5分") + '<span class="cell"><i class="pend"></i><u>板块</u></span><span class="cell"><i class="pend"></i><u>资金</u></span>';
      var confN = (D.day ? 1 : 0) + (D.m15 ? 1 : 0) + (D.m5 ? 1 : 0), meterTxt = confN + "路确认" + (confN < 3 ? " · " + (3 - confN) + "路待确认" : "") + " · 板块资金2路不计分 · 非概率";
      var lastStamp = endOf(K.m5) || endOf(K.m15) || endOf(K.day), hint = (lastStamp ? "数据 " + lastStamp.slice(4, 6) + "-" + lastStamp.slice(6, 8) + (lastStamp.length >= 12 && K.day !== K.m5 ? " " + hhmm(lastStamp) : "") + " · " : "") + "方向按已收线K";
      var secHtml = '<b>板块</b><span>' + esc(R.name) + " · 指数不套个股板块</span><span class=\"tag\">不计分</span>";
      var ffHtml = '<b>资金</b><span>大盘 <i class="' + (fundDir > 0 ? "u" : fundDir < 0 ? "d" : "") + '">' + (F ? "累计 " + money(F.v) + " · 15分 " + money(F.d) : "暂缺") + '</i></span><span class="tag g">不计分</span>';
      var riskAbove = above && Number.isFinite(+above.p) ? above.p : pos.ok ? pos.hi : null, riskBelow = below && Number.isFinite(+below.p) ? below.p : pos.ok ? pos.lo : null;
      var fp = function (v) { return v == null ? "—" : (+v).toFixed(2); }, dirMain = D.day && D.day === D.m15 ? D.day : 0, riskHtml = "", actTxt = "";
      if (dirMain > 0) { riskHtml = '<b>风险</b><span>突破 <i class="u">' + fp(riskAbove) + '</i> 延续</span><span>跌破 <i class="d">' + fp(riskBelow) + '</i> 存疑</span>'; actTxt = "持有为主 · 回踩不破再接 · 不追高"; }
      else if (dirMain < 0) { riskHtml = '<b>风险</b><span>跌破 <i class="d">' + fp(riskBelow) + '</i> 不接飞刀</span><span>收复 <i class="u">' + fp(riskAbove) + '</i> 存疑 · 15分转多再反手</span>'; actTxt = "持仓反弹减 · 破位不接 · 空仓观望"; }
      else if (D.day === -D.m15) { riskHtml = '<b>风险</b><span>做T区间 <i class="d">' + fp(riskBelow) + '</i> ~ <i class="u">' + fp(riskAbove) + '</i></span><span>日收破 <i class="d">' + fp(riskBelow) + '</i> 证伪停T</span>'; actTxt = "只做T · 不加仓（日+15分同向才当持仓开关）"; }
      else { riskHtml = '<b>风险</b><span>待确认 · 先看 ' + fp(riskAbove) + " / " + fp(riskBelow) + " 谁先到</span>"; actTxt = "观望等确认"; }
      host.innerHTML = '<div class="mpb-wave-verdict ' + S.status + '"><div class="mpb-wave-top"><b style="color:' + S.color + '">' + S.glyphs + '</b><strong style="color:' + S.color + '">' + S.word + '</strong></div>' +
        '<div class="mpb-meter-row"><span class="mpb-wave-meter">' + meterHtml + '</span><span class="mpb-meter-txt">' + meterTxt + '</span></div><div class="mpb-wave-hint">' + hint + "</div></div>" +
        '<div class="mpb-wave-cards">' + tiers + '</div><div class="mpb-roads"><div class="mpb-road">' + secHtml + '</div><div class="mpb-road">' + ffHtml + '</div></div>' +
        '<div class="mpb-risk"><div class="mpb-risk-row">' + riskHtml + "<b>动作</b><span>" + actTxt + '</span></div></div><details class="mpb-evidence"><summary>依据与数值</summary><div class="mpb-evidence-body">' + evidence + "</div></details>";
      stats.lastError = ""; return R;
    } catch (e) {
      stats.lastError = String(e && e.stack || e); host.hidden = false; host.innerHTML = '<div class="mpb-wave-hint">周期共振数据暂缺 · ' + esc(e && e.message || e) + "</div>"; return null;
    }
  }
  w.JLIdxMpt = { compute: compute, render: render, rsoMulti: function (input) { var m5 = closed(input && input.m5, 5, false), K = { day: closed(input && input.day, 0, true), m15: withM15(closed(input && input.m15, 15, false), m5), m5: m5, m1: closed(input && input.m1, 1, false) }; return rsoMulti(K); }, stats: function () { return { computes: stats.computes, renders: stats.renders, lastError: stats.lastError }; } };
})(window);
