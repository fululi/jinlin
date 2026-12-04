# -*- coding: utf-8 -*-
# _b23.py — v0.91.18 / 壳 v515: 交接七项修复重打(基线 bd5de75 = v0.91.17)
# ①jlv2 m1空值守卫 ②新增jl_atr_band.js共享ATR ③gapiv白标改共享源 ④st.add→st.put
# ⑤jl_req __jlLate迟到标记 ⑥war分钟并集+收盘冻结 ⑦strength竞价口径注释
import io, os, sys

D = os.path.dirname(os.path.abspath(__file__))

def patch(fn, pairs):
    p = os.path.join(D, fn)
    s = io.open(p, encoding='utf-8').read()
    for old, new in pairs:
        c = s.count(old)
        assert c == 1, '%s: count=%d for %r' % (fn, c, old[:60])
        s = s.replace(old, new)
    io.open(p, 'w', encoding='utf-8').write(s)
    print('OK', fn, len(pairs))

# ---------- 1. jlv2.js: m1/m5 空值守卫 ----------
patch('jlv2.js', [
    ("""        var amp = last.m5 != null ? "5分钟" + (last.m5 >= 0 ? "+" : "") + last.m5.toFixed(2) + "%" : "1分钟" + (last.m1 >= 0 ? "+" : "") + last.m1.toFixed(2) + "%";
        var sub = "自 " + hhmm(fromMin(last.start)) + " 起" + (last.m5 != null ? " · 近1分钟" + (last.m1 >= 0 ? "+" : "") + last.m1.toFixed(2) + "%" : "") + " · 1分" + cf.idx1m + "%/5分" + cf.idx5m + "%触发";""",
     """        var m1n = last.m1 != null && isFinite(last.m1), m5n = last.m5 != null && isFinite(last.m5);   /* v27: 缺分钟不崩(TypeError 裸 toFixed), 空值显"—" */
        var amp = m5n ? "5分钟" + (last.m5 >= 0 ? "+" : "") + last.m5.toFixed(2) + "%" : (m1n ? "1分钟" + (last.m1 >= 0 ? "+" : "") + last.m1.toFixed(2) + "%" : "分钟 —");
        var sub = "自 " + hhmm(fromMin(last.start)) + " 起" + (m5n ? " · 近1分钟" + (m1n ? (last.m1 >= 0 ? "+" : "") + last.m1.toFixed(2) + "%" : "—") : "") + " · 1分" + cf.idx1m + "%/5分" + cf.idx5m + "%触发";"""),
])

# ---------- 2. 新增 jl_atr_band.js ----------
atr_mod = u"""/* jl_atr_band.js v1(文件内容; 引用 ?v=1) — 日级 S2/S1/B1/B2 共享算法 (12-04 Z2)
 * 作战屏 jl_zp_war.html 的 atrBandJL 与缺口白标 jl_gapiv.js 的 tierTag 同源, 杜绝一边改口径一边不知道。
 * 口径(11-16 口径表 D1): 中心=基准日收盘; ATR14=Wilder RMA(TR 含跳空); S2=+1ATR S1=+0.5ATR B1=-0.5ATR B2=-1ATR;
 *   上方档进位/下方档舍位到分(价<1 到 0.001); 不足30根返回 null。
 * 用法: window.jlAtrBandD(D)  D=[{t,o,h,l,c}] 旧→新(已按需要裁到基准日), 返回 {pc,atr,S2,S1,B1,B2} 或 null。
 * 回滚: 删引用即可, 作战屏留有内联兜底。
 */
(function () {
  if (window.jlAtrBandD) return;
  window.jlAtrBandD = function (D) {
    try {
      D = (D || []).filter(function (b) { return b && b.c > 0 && b.h > 0 && b.l > 0; });
      if (D.length < 30) return null;
      var tr = [], i, atr = 0;
      for (i = 1; i < D.length; i++) { var p0 = D[i - 1].c; tr.push(Math.max(D[i].h - D[i].l, Math.abs(D[i].h - p0), Math.abs(D[i].l - p0))); }
      for (i = 0; i < 14; i++) atr += tr[i]; atr /= 14;
      for (i = 14; i < tr.length; i++) atr = (atr * 13 + tr[i]) / 14;
      var pc = D[D.length - 1].c;
      var tk = pc >= 1 ? 100 : 1000, up = function (v) { return Math.ceil(Math.round(v * tk * 1e4) / 1e4) / tk; }, dn = function (v) { return Math.floor(Math.round(v * tk * 1e4) / 1e4) / tk; };
      return atr > 0 ? { pc: pc, atr: atr, S2: up(pc + atr), S1: up(pc + 0.5 * atr), B1: dn(pc - 0.5 * atr), B2: dn(pc - atr) } : null;
    } catch (e) { return null; }
  };
})();
"""
io.open(os.path.join(D, 'jl_atr_band.js'), 'w', encoding='utf-8').write(atr_mod)
print('OK jl_atr_band.js (new)')

# ---------- 3. jl_gapiv.js: 白标改共享源 ----------
patch('jl_gapiv.js', [
    ("""   =S2/=S1/=B1/=B2 白标: 链作战屏 jl_zp_war.html 的固定价位表 ATRB_TAB(台账口径: 中心=当日收盘, S2=带上沿, S1=中心与上沿中间, B1=中心与下沿中间, B2=带下沿);
   取法=同源 fetch 作战屏页抽出 var ATRB_TAB={...}, localStorage jl_atrb_v1 缓存12h, 失败静默不标(不影响主功能); 作战屏表一更新这里自动跟。原 v2 的 jlTierPxJL(持仓卡动态档)口径不再使用(11-14 用户指正: 必须链作战屏真值)。""",
     """   =S2/=S1/=B1/=B2 白标: 12-04 v18 起改共享算法 jl_atr_band.js(与作战屏 atrBandJL 同口径: 中心=基准日收盘, ±0.5/±1×ATR14 Wilder);
   取法=①作战屏算完写的 localStorage jl_atrb_v2(同源真值, 优先) ②没有就用本卡日K就地算(tierTag 内); 旧 ATRB_TAB 已从作战屏删除(11-16), 旧 jl_atrb_v1 缓存作废防错标。原 jlTierPxJL(持仓卡动态档)口径不再使用(11-14 用户指正: 必须链作战屏真值)。"""),
    ("""  /* ===== =S2/=S1/=B1/=B2 白标数据源: 作战屏固定价位表 ATRB_TAB (11-14 用户定: 必须链作战屏真值, 不再用持仓卡动态档) =====
     同源 fetch jl_zp_war.html 抽出 var ATRB_TAB={...}; localStorage jl_atrb_v1 缓存12h; 失败静默(不标, 不影响缺口主功能); 拿到后重刷已画的卡。
     撞标规则(沿用 v2 的0.15%容差): 档价落在缺口区间[lo,hi]±0.15%内 → 档价压在缺口沿上、或补缺口途中必过档价, 都算撞上。 */
  let ATRB = null, ATRBfly = 0;
  function atrbKick() {
    if (ATRB || ATRBfly) return;
    try { const c = JSON.parse(localStorage.getItem("jl_atrb_v1") || "null"); if (c && c.at && Date.now() - c.at < 43200000 && c.t) { ATRB = c.t; return; } } catch (e) { }
    ATRBfly = 1;
    fetch("jl_zp_war.html", { cache: "no-store" }).then((r) => (r.ok ? r.text() : Promise.reject())).then((txt) => {
      let t = null;
      const m = txt.match(/var\\s+ATRB_TAB\\s*=\\s*\\{[\\s\\S]*?\\};/);
      if (m) { try { t = (new Function("return (" + m[0].replace(/^var\\s+ATRB_TAB\\s*=\\s*/, "").replace(/;\\s*$/, "") + ")"))(); } catch (e) { } }
      ATRB = t || {}; ATRBfly = 0;
      try { if (t && Object.keys(t).length) localStorage.setItem("jl_atrb_v1", JSON.stringify({ at: Date.now(), t: t })); } catch (e) { }
      document.querySelectorAll(".hldGapRowJL[data-gv]").forEach((h) => paint(h, h.getAttribute("data-gv")));
    }).catch(() => { ATRBfly = 0; });
  }
  function tierTag(code, lo, hi) {
    const T = ATRB && ATRB[String(code).replace(/\\D/g, "")]; if (!T) return "";""",
     """  /* ===== =S2/=S1/=B1/=B2 白标数据源: 12-04 v18 共享算法 jl_atr_band.js(作战屏同口径) =====
     ①作战屏 atrBandJL 算完会写 localStorage jl_atrb_v2(同源真值, 优先读) ②缓存没有就在 tierTag 里用本卡日K(_dk)就地算;
     不再 fetch 作战屏页抽 ATRB_TAB——该表 11-16 已从作战屏删除, 旧抓法静默空转、旧 jl_atrb_v1 缓存还可能错标, 一并作废。
     撞标规则(沿用 v2 的0.15%容差): 档价落在缺口区间[lo,hi]±0.15%内 → 档价压在缺口沿上、或补缺口途中必过档价, 都算撞上。 */
  let ATRB = null;
  function atrbKick() {
    if (ATRB) return;
    try { localStorage.removeItem("jl_atrb_v1"); } catch (e) { }   /* v18: 旧 ATRB_TAB 缓存作废(作战屏表已删, 防错标) */
    try { const c = JSON.parse(localStorage.getItem("jl_atrb_v2") || "null"); if (c && typeof c === "object") { ATRB = c; return; } } catch (e) { }
    ATRB = {};
  }
  function tierTag(code, lo, hi) {
    const k6 = String(code).replace(/\\D/g, "");
    let T = ATRB && ATRB[k6];
    if (!T) {   /* v18: 缓存没有就用本卡日K就地算(共享算法, 与作战屏同口径); 基准=今天之前的日K, 不足30根不标 */
      try {
        const s = ST[k6], D0 = s && s._dk;
        if (D0 && D0.length && window.jlAtrBandD) {
          const td8 = new Date().toLocaleDateString("sv-SE").replace(/\\D/g, "");
          const dd = D0.filter(function (b) { return String(b.t).replace(/\\D/g, "").slice(0, 8) < td8; });
          const r = window.jlAtrBandD(dd);
          if (r) { T = { S2: r.S2, S1: r.S1, B1: r.B1, B2: r.B2 }; (ATRB = ATRB || {})[k6] = T; }
        }
      } catch (e) { }
    }
    if (!T) return "";"""),
    ("""      s.R = compute(code, ...g.r); s.src = g.src; s.stale = null; s.err = ""; s.at = Date.now(); s.fly = 0;""",
     """      s.R = compute(code, ...g.r); s.src = g.src; s.stale = null; s.err = ""; s.at = Date.now(); s.fly = 0; s._dk = g.r[0];   /* v18: 日K留底, tierTag 就地算 ATR 白标用 */"""),
])

# ---------- 4. jl_sector_strength.js: st.put + 竞价口径注释 ----------
patch('jl_sector_strength.js', [
    ("""      fresh.forEach(function (r) { try { st.add(r); } catch (e) {} });""",
     """      fresh.forEach(function (r) { try { st.put(r); } catch (e) {} });   /* v43: add→put, 多标签同键幂等覆盖, 不再 ConstraintError 整桶 abort(12-04 交接④) */"""),
    ("""    tradeMin: function (at) { var d = new Date(+at), m = d.getHours() * 60 + d.getMinutes(); return m < 570 ? 0 : (m <= 690 ? m - 570 : Math.max(120, m - 660)); }, /* 9:30=0, 11:30=120, 13:00=120; 12-04: 盘前钳0, 竞价样本不得当30分钟前基准 */""",
     """    tradeMin: function (at) { var d = new Date(+at), m = d.getHours() * 60 + d.getMinutes(); return m < 570 ? 0 : (m <= 690 ? m - 570 : Math.max(120, m - 660)); }, /* 9:30=0, 11:30=120, 13:00=120; 12-04: 盘前钳0, 竞价样本不得当30分钟前基准。竞价口径澄清: 09:15起样本只采集留档(first/last/n 元信息)不参与任何基准比较; 09:25 竞价撮合价出来后资金方向可参考但仍不进窗; 09:35 后样本按 tradeMin 正常计时、年龄够 MIN_AGE 才进急拉比较(12-04 交接⑦) */"""),
])

# ---------- 5. jl_req.js: __jlLate 迟到标记 ----------
patch('jl_req.js', [
    ("""      var fin = function (ok, why) { el.removeEventListener('load', onL); el.removeEventListener('error', onE); result(r.s, ok, why); rel(); };
      var onL = function () { fin(true); }, onE = function () { fin(false, 'script error'); };
      el.addEventListener('load', onL); el.addEventListener('error', onE);
      try { ref ? oInsert.call(parent, el, ref) : oAppend.call(parent, el); } catch (e) { fin(false, 'append'); }""",
     """      var t0 = Date.now();
      var fin = function (ok, why) {
        el.removeEventListener('load', onL); el.removeEventListener('error', onE);
        if (Date.now() - t0 > STALL) {   /* v6 __jlLate(12-04 交接⑤): 卡死保护已还名额后才回来的迟到响应——不记成败不冤熔断, 只计数标记 */
          try { window.__jlLate = (window.__jlLate || 0) + 1; } catch (eL) { }
          if (r.s) r.s.st.late = (r.s.st.late || 0) + 1;
          bump(host, 'late'); rel(); return;
        }
        result(r.s, ok, why); rel();
      };
      var onL = function () { fin(true); }, onE = function () { fin(false, 'script error'); };
      el.addEventListener('load', onL); el.addEventListener('error', onE);
      try { ref ? oInsert.call(parent, el, ref) : oAppend.call(parent, el); } catch (e) { fin(false, 'append'); }"""),
    (""" *   子页面单独打开(没有首页)或首页还是旧版 v3 → 什么都不拦, 和原来一样. 统计 jl_req_day_v1 每主机多记 hi / n_zp·n_ks·n_zt.
 */""",
     """ *   子页面单独打开(没有首页)或首页还是旧版 v3 → 什么都不拦, 和原来一样. 统计 jl_req_day_v1 每主机多记 hi / n_zp·n_ks·n_zt.
 * v6 12-04: __jlLate 迟到响应标记——卡死保护(12s)还名额后才回来的响应不再记成败(迟到失败曾冤判熔断), 只 window.__jlLate 计数 + 每接口 st.late + 每日 late。
 */"""),
])

# ---------- 6. jl_zp_war.html: 共享ATR + 收盘冻结 + 分钟并集 ----------
patch('jl_zp_war.html', [
    ("""<script src="jl_req.js?v=4" data-src="zp"></script>""",
     """<script src="jl_req.js?v=6" data-src="zp"></script>"""),
    ("""<script src="jl_huo.js?v=7"></script>""",
     """<script src="jl_huo.js?v=7"></script><script src="jl_atr_band.js?v=1"></script>   /* 12-04 Z2: 日级S/B共享算法, 缺口白标同源 */"""),
    ("""    var C = window.__ATRBJL; if (C && C.key === key) return C.v;
    var tr = [], i, atr = 0;
    for (i = 1; i < D.length; i++) { var p0 = D[i - 1].c; tr.push(Math.max(D[i].h - D[i].l, Math.abs(D[i].h - p0), Math.abs(D[i].l - p0))); }
    for (i = 0; i < 14; i++) atr += tr[i]; atr /= 14;
    for (i = 14; i < tr.length; i++) atr = (atr * 13 + tr[i]) / 14;
    var tk = pc >= 1 ? 100 : 1000, up = function (v) { return Math.ceil(Math.round(v * tk * 1e4) / 1e4) / tk; }, dn = function (v) { return Math.floor(Math.round(v * tk * 1e4) / 1e4) / tk; };
    var v = atr > 0 ? { next: done ? 1 : 0, d: dg(D[D.length - 1].t).slice(0, 8), pc: pc, atr: atr, S2: up(pc + atr), S1: up(pc + 0.5 * atr), B1: dn(pc - 0.5 * atr), B2: dn(pc - atr) } : null;
    window.__ATRBJL = { key: key, v: v };
    return v;""",
     """    var C = window.__ATRBJL; if (C && C.key === key) return C.v;
    var v = null;
    if (window.jlAtrBandD) {   /* 12-04 Z2: 共享算法 jl_atr_band.js(与缺口白标同源), 无模块时走内联兜底 */
      var r0 = window.jlAtrBandD(D);
      if (r0) v = { next: done ? 1 : 0, d: dg(D[D.length - 1].t).slice(0, 8), pc: r0.pc, atr: r0.atr, S2: r0.S2, S1: r0.S1, B1: r0.B1, B2: r0.B2 };
    } else {
      var tr = [], i, atr = 0;
      for (i = 1; i < D.length; i++) { var p0 = D[i - 1].c; tr.push(Math.max(D[i].h - D[i].l, Math.abs(D[i].h - p0), Math.abs(D[i].l - p0))); }
      for (i = 0; i < 14; i++) atr += tr[i]; atr /= 14;
      for (i = 14; i < tr.length; i++) atr = (atr * 13 + tr[i]) / 14;
      var tk = pc >= 1 ? 100 : 1000, up = function (x) { return Math.ceil(Math.round(x * tk * 1e4) / 1e4) / tk; }, dn = function (x) { return Math.floor(Math.round(x * tk * 1e4) / 1e4) / tk; };
      v = atr > 0 ? { next: done ? 1 : 0, d: dg(D[D.length - 1].t).slice(0, 8), pc: pc, atr: atr, S2: up(pc + atr), S1: up(pc + 0.5 * atr), B1: dn(pc - 0.5 * atr), B2: dn(pc - atr) } : null;
    }
    window.__ATRBJL = { key: key, v: v };
    if (v) try {   /* 12-04 Z2: 写共享缓存 jl_atrb_v2, 缺口白标(jl_gapiv v18)直接读同源真值, 不再抓本页抽表; 只留40只 */
      var M = JSON.parse(localStorage.getItem('jl_atrb_v2') || '{}') || {};
      M[STK.code] = { d: v.d, pc: v.pc, atr: +v.atr.toFixed(4), S2: v.S2, S1: v.S1, B1: v.B1, B2: v.B2, at: Date.now() };
      var ks2 = Object.keys(M); while (ks2.length > 40) delete M[ks2.shift()];
      localStorage.setItem('jl_atrb_v2', JSON.stringify(M));
    } catch (eW) { }
    return v;"""),
    ("""  function src() {   /* 当天1分K优先, 否则分时点当1分K用 */
    var m1 = (LIVE.m1sess || []).map(function (b) { return { hm: String(hmOf(b.t)).padStart(4, '0'), o: b.o, h: b.h, l: b.l, c: b.c, v: b.v || 0 }; }).filter(function (b) { return +b.hm >= 931 && b.c > 0; });
    if (!m1.length) {
      var P = LIVE.pts || [];
      P.forEach(function (q, i) { if (+q.hm < 931 || !(q.p > 0)) return; var op = i ? P[i - 1].p : q.p; m1.push({ hm: String(q.hm).padStart(4, '0'), o: op, h: Math.max(q.h || q.p, op), l: Math.min(q.l || q.p, op), c: q.p, v: q.v || 0 }); });
    }""",
     """  function src() {   /* 12-04 N-new: 当天1分K与分时点按分钟并集(同分钟真1分K优先; 分时点只补空缺分钟、标 pt=1 不冒充真1分K), 不再二选一 */
    var m1 = [], seen = {};
    (LIVE.m1sess || []).forEach(function (b) { var hm = String(hmOf(b.t)).padStart(4, '0'); if (+hm < 931 || !(b.c > 0)) return; seen[hm] = 1; m1.push({ hm: hm, o: b.o, h: b.h, l: b.l, c: b.c, v: b.v || 0 }); });
    (function () { var P = LIVE.pts || []; P.forEach(function (q, i) { var hm = String(q.hm).padStart(4, '0'); if (+hm < 931 || !(q.p > 0) || seen[hm]) return; var op = i ? P[i - 1].p : q.p; seen[hm] = 1; m1.push({ hm: hm, o: op, h: Math.max(q.h || q.p, op), l: Math.min(q.l || q.p, op), c: q.p, v: q.v || 0, pt: 1 }); }); })();
    m1.sort(function (a, b) { return +a.hm - +b.hm; });"""),
    ("""      if (RPL || !liveToday()) return m1;
      var ph = phaseNow(), hm = clockHmJL(), op = LIVE.open > 0 ? LIVE.open : (LIVE.auc && LIVE.auc.last) || 0, c = LIVE.last > 0 ? LIVE.last : op;""",
     """      if (RPL || !liveToday()) return m1;
      var ph = phaseNow(), hm = clockHmJL(), op = LIVE.open > 0 ? LIVE.open : (LIVE.auc && LIVE.auc.last) || 0, c = LIVE.last > 0 ? LIVE.last : op;
      /* 12-04 A3 收盘冻结: 15:05 后正式日K已含今天这根且收盘≈现价(≤0.3%, 验货通过) → 今日分钟K冻结不再补尾;
         未验货(日K没出/对不上) → LIVE.closedPending=1 + 亮「收盘补数中」角标, 继续按现价补 */
      if (hm >= 1505) {
        var dkA = (LIVE.hist && LIVE.hist.day) || [], lbD = dkA[dkA.length - 1], sdD = LIVE.sessDate || '';
        var okD = !!(lbD && dg(lbD.t).slice(0, 8) === sdD && LIVE.last > 0 && Math.abs(lbD.c / LIVE.last - 1) <= 0.003);
        LIVE.dayClosed = okD ? 1 : 0; LIVE.closedPending = okD ? 0 : 1;
        try { var od = document.getElementById('zpClosedPd'); if (okD && od) od.remove(); } catch (eR) { }
        if (okD) return m1;
        try { if (!document.getElementById('zpClosedPd')) { var dv = document.createElement('div'); dv.id = 'zpClosedPd'; dv.textContent = '收盘补数中'; dv.style.cssText = 'position:fixed;right:8px;top:8px;z-index:9999;background:#4a3800;color:#ffd66e;font:600 11px/1 sans-serif;padding:4px 8px;border-radius:8px;opacity:.9'; (document.body || document.documentElement).appendChild(dv); } } catch (eB) { }
      } else { LIVE.dayClosed = 0; LIVE.closedPending = 0; try { var od2 = document.getElementById('zpClosedPd'); if (od2) od2.remove(); } catch (eR2) { } }"""),
])

# ---------- 7. index.html: 版本号 + 戳 + jl_atr_band 引用 ----------
patch('index.html', [
    ('<title>金粼 · 联动工作台 v0.91.17</title>', '<title>金粼 · 联动工作台 v0.91.18</title>'),
    ('data-ver="0.91.17" data-sw="jinlin-shell-v514"', 'data-ver="0.91.18" data-sw="jinlin-shell-v515"'),
    ('<script src="jl_req.js?v=5"></script>', '<script src="jl_req.js?v=6"></script>'),
    ('<script src="jl_gapiv.js?v=17"></script>', '<script src="jl_atr_band.js?v=1"></script><script src="jl_gapiv.js?v=18"></script>'),
    ('<script src="jlv2.js?v=26" defer></script>', '<script src="jlv2.js?v=27" defer></script>'),
    ('<script src="jl_sector_strength.js?v=42" defer></script>', '<script src="jl_sector_strength.js?v=43" defer></script>'),
])

# ---------- 8. ks.html / zuot.html: jl_req 戳 ----------
patch('ks.html', [('<script src="jl_req.js?v=4" data-src="ks"></script>', '<script src="jl_req.js?v=6" data-src="ks"></script>')])
patch('zuot.html', [('<script src="jl_req.js?v=4" data-src="zt"></script>', '<script src="jl_req.js?v=6" data-src="zt"></script>')])

# ---------- 9. sw.js: 壳 v515 + KEEP 补缺口 ----------
patch('sw.js', [
    ("""const C = 'jinlin-shell-v514'; /* v514: 乖离/三线/波段位置手画线越线提醒，1/5/15分/日；jl_huo v7/jl_bw v2 */""",
     """const C = 'jinlin-shell-v515'; /* v515: 交接七项修复重打——jlv2 v27 m1空值守卫/jl_atr_band v1共享ATR/gapiv v18白标同源/sector v43 st.put+竞价注释/jl_req v6迟到标记/作战屏分钟并集+收盘冻结；v0.91.18 */ /* v514: 乖离/三线/波段位置手画线越线提醒，1/5/15分/日；jl_huo v7/jl_bw v2 */"""),
    ("""const KEEP = ['jinlin-shell-v514','jinlin-shell-v513','jinlin-shell-v509',""",
     """const KEEP = ['jinlin-shell-v515','jinlin-shell-v514','jinlin-shell-v513','jinlin-shell-v512','jinlin-shell-v511','jinlin-shell-v510','jinlin-shell-v509',"""),
])

print('ALL DONE')
