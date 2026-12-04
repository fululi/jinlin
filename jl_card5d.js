/* jl_card5d.js —— 持仓页五日分时图 JLCard5D.show(code, name)。本文件就是正本: 原生成脚本 ~/jinlin-accept 已不存在, 直接改这里。
   数据: 腾讯五日分时 day/query(四域名轮询, 5 秒超时) → 拿不到走东财 trends2; 保留原接口竞价/午休点，过滤 15:00 后数据。交易时段每 30 秒刷新, 不在看/正在拖/在画斐波时跳过。
   只读别人的 localStorage(不写): jinlin_tier_memo_v1 = 首页 computeTierJL 梯子 → 画 S1/S2/B1/B2; jl_wave_v1 = 作战屏 dayReduceJL 日线波段 → 画波段低/高/①②(不是当天算的标日期)。
   自己的键: jl5d_fib_<code> 斐波画线 / jl5d_auto 自动尺开关 / jl5d_mk 标注开关 / jl5d_ddx 独立副图开关。15/30分 BOLL 走 ifzq.gtimg.cn mkline(单域名, 没有备份)。
   挂载: 首次调用时插到 #holdingChart 所在 section 前面，原小K线由 index.html 隐藏; 折叠按钮 .c5TogJL 由 index.html 加进 .hd。
   回滚: index.html 删 jl_card5d.js 引用即可。 */
(function () {
  "use strict";
  const CSS = `#c5JL.card{background:transparent;border:1px solid rgba(255,255,255,.22);border-radius:18px;padding:10px 8px;margin-bottom:10px}
#c5JL .hd{display:flex;align-items:baseline;gap:8px;padding:0 3px}
#c5JL .hd b{font-size:14px;font-weight:500;letter-spacing:.3px;color:#fff}
#c5JL .hd .px{font:400 25px -apple-system,"SF Pro Display","PingFang SC",sans-serif;font-variant-numeric:tabular-nums;letter-spacing:.2px;margin-left:auto}
#c5JL .hd .pc{font:400 12px -apple-system,"SF Pro Text",sans-serif;font-variant-numeric:tabular-nums}
#c5JL .up{color:#ff5459}
#c5JL .dn{color:#1fdc93}
#c5JL .hd,#c5JL .info{position:relative;z-index:2;pointer-events:none}
#c5JL .hd{text-shadow:none}
#c5JL .hd .mono{font-weight:400;font-size:12px;color:#fff;opacity:1}
#c5JL .info{text-shadow:none}
#c5JL .info{min-height:18px;margin:6px 3px 2px;flex-wrap:wrap;font:400 11.5px ui-monospace,Menlo,monospace;white-space:normal;display:flex;gap:2px 8px}
#c5JL .info span{opacity:1}
#c5JL .box{margin-top:0;z-index:1;position:relative;touch-action:none;user-select:none;-webkit-user-select:none}
#c5JL .box canvas{position:absolute;left:0;top:0;width:100%}
#c5JL .tools{display:flex;justify-content:space-between;align-items:center;margin:6px 3px 0;font-size:11.5px;gap:6px;flex-wrap:nowrap}
#c5JL .tools .tb{display:flex;gap:3px;flex-wrap:wrap;flex:1;min-width:0}
#c5JL .tools button.on{background:#ffd84a;color:#1a0508;border-color:#ffd84a}
#c5JL .tools button{min-width:30px;min-height:30px;display:inline-flex;align-items:center;justify-content:center;gap:4px;cursor:pointer;background:rgba(255,255,255,.1);border:1px solid rgba(255,255,255,.35);color:#fff;border-radius:12px;padding:2px 8px;font:400 11px/1.3 -apple-system,"PingFang SC",sans-serif;white-space:nowrap}
#c5JL .mono{font-family:ui-monospace,Menlo,monospace}
#c5JL .hd .c5TogJL{pointer-events:auto!important;cursor:pointer}
#c5JL .seq{margin:8px 3px 0;border-top:1px solid rgba(255,255,255,.18);padding-top:6px}
#c5JL .sqh{display:flex;align-items:baseline;gap:8px;cursor:pointer;-webkit-user-select:none;user-select:none}
#c5JL .sqh b{font-size:13px;font-weight:500;color:#fff}
#c5JL .sqh span{margin-left:auto;font-size:11.5px;color:#fff;font-variant-numeric:tabular-nums}
#c5JL .sqh i{font-style:normal;font-size:13px;color:#fff;width:18px;text-align:center}
#c5JL .sqt{display:flex;gap:4px;margin:6px 0 2px}
#c5JL .sqt button{background:rgba(255,255,255,.1);border:1px solid rgba(255,255,255,.35);color:#fff;border-radius:12px;padding:2px 10px;font:400 11px/1.3 -apple-system,"PingFang SC",sans-serif}
#c5JL .sqt button.on{background:#ffd84a;color:#1a0508;border-color:#ffd84a}
#c5JL .sqr{display:grid;grid-template-columns:18px 30px minmax(0,1fr) auto;gap:6px;align-items:center;padding:6px 0;border-top:1px solid rgba(255,255,255,.1);font-variant-numeric:tabular-nums}
#c5JL .sqr .n{font-size:12px;color:#fff;text-align:center}
#c5JL .sqr .a{font-size:12.5px;font-weight:400;border-radius:7px;text-align:center;padding:1px 0}
#c5JL .sqr .a.s{background:rgba(255,84,89,.25);color:#ff7a7e}
#c5JL .sqr .a.b{background:rgba(31,220,147,.22);color:#3fe6ab}
#c5JL .sqr .v{font:400 16px -apple-system,"SF Pro Display",sans-serif;color:#fff;white-space:nowrap;min-width:0}
#c5JL .sqr .v em{font-style:normal;font-size:10.5px;padding:0 5px;border-radius:6px;background:rgba(255,216,74,.22);color:#ffd84a;margin-left:4px}
#c5JL .sqr .v small{display:block;font:400 10.5px/1.55 -apple-system,"PingFang SC",sans-serif;margin:3px 0 0;color:#edf5ff;white-space:normal;overflow-wrap:anywhere}
#c5JL .sqr .p{font-size:11px;text-align:right;white-space:normal;max-width:86px;line-height:1.5}
#c5JL .sqn{font-size:10px;line-height:1.6;color:#edf5ff;margin:4px 0 0}
#c5JL .sqr .v b.ok,#c5JL .sqo b.ok{font-weight:500;font-size:11px;color:#ffd84a;margin-left:3px}
#c5JL .sqo{font-size:11.5px;color:#fff;margin:6px 0 0;line-height:1.6;font-variant-numeric:tabular-nums}
#c5JL .sqo>b{font-weight:500;margin-right:4px}
#c5JL .sqo span.s{color:#ff7a7e}
#c5JL .sqo span.b{color:#3fe6ab}
#c5JL .sqo i{font-style:normal;font-size:10.5px;color:#fff;opacity:.85;margin-left:3px}
#c5JL .tools svg{width:13px;height:13px;stroke:currentColor;stroke-width:1.4;fill:none;stroke-linecap:round;stroke-linejoin:round;flex:none}
#c5JL .tools button:focus-visible{outline:2px solid #81e6d9;outline-offset:2px}
#c5JL .ddx{margin:7px 0 0;border-top:1px solid #ffffff26;padding-top:6px}
#c5JL .ddxHead{padding:0 3px;display:flex;align-items:center;gap:8px;font:400 10px/1.5 -apple-system,"PingFang SC",sans-serif;color:#f4f8ff}
#c5JL .ddxHead span{margin-left:auto;text-align:right;font-variant-numeric:tabular-nums}
#c5JL .ddx canvas{display:block;width:100%;height:86px;touch-action:pan-y}
#c5JL .ddx[hidden]{display:none}
#c5JL .sqh{width:100%;padding:3px 0;background:transparent;border:0;text-align:left;font-family:inherit}
#c5JL .sqn summary{cursor:pointer;color:#f4f8ff}
#c5JL .hd .c5TogJL{font-weight:400;font-size:11px;min-width:24px;min-height:28px}
@media(max-width:370px){#c5JL .hd{gap:5px;flex-wrap:wrap}
#c5JL .hd .mono{font-size:10px}
#c5JL .hd .px{font-size:23px}
#c5JL .sqr{gap:4px;grid-template-columns:15px 25px minmax(0,1fr)}
#c5JL .sqr .p{grid-column:3;max-width:none;text-align:left}}
`;
  let ROOT = null, api = null;
  function card5DdxCalcJL(rows, pts) {
  var am = {}, seen = {}, clean = [];
  (pts || []).forEach(function (p) { var h = String(p.hm).padStart(4, '0'); if (p.a != null && p.a !== '' && isFinite(+p.a) && +p.a >= 0) am[h] = +p.a; });
  (rows || []).forEach(function (r) { if (r.main != null && r.main !== '' && isFinite(+r.main)) seen[String(r.hm).padStart(4, '0')] = r; });
  Object.keys(seen).sort().forEach(function (h) { if (h >= '0930' && h <= '1500') clean.push({hm:h, main:+seen[h].main}); });
  function minute(h) { var n = +h.slice(0,2)*60 + +h.slice(2); return n >= 780 ? n - 90 : n; }
  var prev = null, ca = 0, allOk = true;
  var out = clean.map(function (r) {
    var contiguous = prev ? minute(r.hm) - minute(prev.hm) === 1 : r.hm <= '0931';
    var a = am[r.hm]; if (!prev && r.hm === '0931' && a != null && am['0930'] != null) a += am['0930'];
    var d = contiguous ? r.main - (prev ? prev.main : 0) : null;
    if (a == null || d == null) allOk = false; else ca += a;
    prev = r; return {hm:r.hm, d:d, a:a == null ? null : a, cum:r.main, ca:allOk ? ca : null, v:null, ma:null, n:0};
  });
  out.forEach(function (r,i) {
    var sm=0, sa=0, start=Math.max(0,i-19), ok=true;
    for(var j=start;j<=i;j++){if(out[j].a == null || out[j].d == null){ok=false;break;} sm+=out[j].d;sa+=out[j].a;}
    r.n=i-start+1; r.v=ok && sa>0 ? sm/sa*100 : null;
    if(i>=9 && out.slice(i-9,i+1).every(function(x){return x.v != null;})) r.ma=out.slice(i-9,i+1).reduce(function(a,x){return a+x.v;},0)/10;
  });
  return out;
}
// 仅给副图读取真实累计成交额；原价格、均价、量和跳空的数据准备不变。
function card5DdxAmounts(raw) {
  const out = {}, minute = h => { const n = +h.slice(0,2)*60 + +h.slice(2); return n >= 780 ? n - 90 : n; };
  raw.forEach(d => {
    let prev = null, prevHm = null;
    out[d.date] = d.data.filter(row => { const hm = String(row).split(" ")[0]; return hm >= "0930" && hm <= "1500"; }).map(row => {
      const a = String(row).split(" "), hm = a[0], ca = a[3] != null && a[3] !== "" && Number.isFinite(+a[3]) && +a[3] >= 0 ? +a[3] : null;
      const contiguous = prevHm ? minute(hm) - minute(prevHm) === 1 : hm <= "0931";
      const amount = contiguous && ca != null && (prev != null || !prevHm) && ca >= (prev || 0) ? ca - (prev || 0) : null;
      prev = ca; prevHm = hm;
      return {hm, a:amount};
    });
  });
  return out;
}

  function tool(k, label, path, text) {
    return '<button type="button" data-c5="' + k + '" aria-label="' + label + '" title="' + label + '"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="' + path + '"></path></svg>' + (text || '') + '</button>';
  }
  function mount() {
    if (ROOT) return true;
    const hc = document.getElementById("holdingChart"), sec = hc && hc.closest("section");
    if (!sec) return false;
    if (!document.getElementById("c5CssJL")) { const s = document.createElement("style"); s.id = "c5CssJL"; s.textContent = CSS; document.head.appendChild(s); }
    ROOT = document.createElement("section"); ROOT.id = "c5JL"; ROOT.className = "card";
    ROOT.innerHTML = '<div class="hd"><b data-c5="nm">—</b><span class="mono" data-c5="cd"></span><span class="px" data-c5="px">—</span><span class="pc" data-c5="pc"></span></div><div class="info" data-c5="info"></div><div class="box" data-c5="box"><canvas data-c5="base"></canvas><canvas data-c5="ov"></canvas></div>' +
      '<section class="ddx" data-c5="ddx"><div class="ddxHead"><b style="font-weight:400">DDX20 <i style="color:#ffe16b;font-style:normal">━</i> / MA10 ━</b><span data-c5="ddxRead">等待分时数据</span></div><canvas data-c5="ddxCv" aria-label="DDX20副图，与五日价格图共用时间轴"></canvas></section>' +
      '<div class="tools"><span class="tb">' + tool('auto','切换自动尺','M3 15 15 3l3 3L6 18Zm4-4 2 2m1-5 2 2m1-5 2 2','自动尺') + tool('mk','切换跳空与竞价标注','M3 3h7l7 7-7 7-7-7Zm4 4h.01','标注') + tool('fib','绘制斐波那契','M3 16 16 3M3 6h14M3 10h14M3 14h14') + tool('del','删除选中画线','m4 7 3 9h10l-3-9Zm1-2 2-2h7M10 10l3 3m0-3-3 3') + tool('clr','清空本股票画线','M3 5h14M7 5V3h6v2M5 5l1 12h8l1-12M8 8v6m4-6v6') + tool('ddxTog','显示或收起DDX副图','M3 3v14h14M6 12l3-4 3 3 4-6','DDX') + '</span>' + tool('rst','复位查看全部五日','M7 3H3v4m10-4h4v4M3 13v4h4m10-4v4h-4') + '</div><div class="seq" data-c5="seq"></div>';

    sec.parentNode.insertBefore(ROOT, sec);   /* 插到小K线节点前；小K线是否显示由宿主页面控制。 */
    api = boot(ROOT);
    setInterval(() => {
      try {
        const d = new Date(), m = d.getHours() * 60 + d.getMinutes(), w = d.getDay();
        if (w === 0 || w === 6 || m < 565 || m > 905 || document.hidden || !ROOT.offsetParent) return;
        api.tick();
      } catch (e) { }
    }, 30000);
    return true;
  }
  function boot(ROOT) {
    const $ = (k) => ROOT.querySelector('[data-c5="' + k + '"]');
    /* 数据: 腾讯五日分时 day/query(每天 prec=昨收)。保留原接口竞价/午休点, 15:00 后盘后固定价不画。 */
    let code = "", NAME = "";
    const pf = (c) => (/^[569]/.test(c) ? "sh" : "sz") + c;
    const f2 = (x) => (+x).toFixed(2), sg = (x) => (x >= 0 ? "+" : "") + x.toFixed(2) + "%";
    const WK = "日一二三四五六";
    const idx = (t) => { const mm = +t.slice(0, 2) * 60 + +t.slice(2, 4); return mm <= 690 ? Math.max(0, mm - 570) : Math.min(240, 120 + (mm - 780)); };
    const tOf = (k) => { const mm = k <= 120 ? 570 + k : 780 + (k - 120); return String(Math.floor(mm / 60)).padStart(2, "0") + ":" + String(mm % 60).padStart(2, "0"); };
    /* 11-14 用户「用东财备份」: 腾讯拿不到时走东财(JSONP, 和作战屏 emJ 同法); 换成腾讯同样的数据形状, 下面画图代码一行不改 */
    let EMN = 0;
    function emJP(u) { return new Promise((ok, no) => { const cb = "c5em" + Date.now() + "_" + (EMN++), sc = document.createElement("script"); let done = false; const fin = (d) => { if (done) return; done = true; delete window[cb]; if (sc.parentNode) sc.parentNode.removeChild(sc); d ? ok(d) : no(Error("东财连不上")); }; window[cb] = fin; setTimeout(() => fin(null), 9000); sc.onerror = () => fin(null); sc.src = u + "&cb=" + cb + "&_=" + Date.now(); document.head.appendChild(sc); }); }
    const emSec = (c) => (/^sh/.test(c) ? "1." : "0.") + c.slice(2), EMUT = "&ut=fa5fd1943c7b386f172d6893dbfba10b";
    function emDayK(c, n) {   /* 东财日K(前复权) → 腾讯 qfqday 行 [日期,开,收,高,低,量] */
      return emJP("https://push2his.eastmoney.com/api/qt/stock/kline/get?secid=" + emSec(c) + "&klt=101&fqt=1&lmt=" + n + "&end=20500101&fields1=f1,f2,f3&fields2=f51,f52,f53,f54,f55,f56" + EMUT).then((d) => {
        const k = d && d.data && d.data.klines; if (!k || !k.length) throw Error("东财无日K");
        return { data: { [c]: { qfqday: k.map((r) => r.split(",")).map((a) => [a[0], a[1], a[2], a[3], a[4], a[5]]) } } };
      });
    }
    function em5(c) {   /* 东财五日分时 trends2 ndays=5 → 腾讯 day/query 形状: 每天 {date, prec, data:["HHMM 价 累计量(手) 累计额(元)"]}, 新的在前 */
      return emJP("https://push2his.eastmoney.com/api/qt/stock/trends2/get?secid=" + emSec(c) + "&fields1=f1,f2,f3,f4,f5,f6,f7,f8&fields2=f51,f52,f53,f54,f55,f56,f57,f58&ndays=5&iscr=0&iscca=0" + EMUT).then(async (d) => {
        const t = d && d.data && d.data.trends; if (!t || !t.length) throw Error("东财无五日分时");
        const by = {}, ord = [];
        t.forEach((s) => { const a = s.split(","), dt = a[0].slice(0, 10).replace(/-/g, ""), hm = a[0].slice(11, 16).replace(":", ""); if (hm < "0930" || hm > "1500" || !(+a[2] > 0)) return; if (!by[dt]) { by[dt] = { cv: 0, ca: 0, rows: [], last: 0 }; ord.push(dt); } const o = by[dt]; o.cv += +a[5] || 0; o.ca += +a[6] || 0; o.last = +a[2]; o.rows.push(hm + " " + a[2] + " " + o.cv + " " + o.ca.toFixed(2)); });
        /* 每天昨收 = 前一天最后一分钟收盘; 第一天的昨收要日K里它前一天的收盘, 拿不到这一天就不画(不瞎猜) */
        let p0 = 0; try { const K = (await emDayK(c, 12)).data[c].qfqday, i = K.findIndex((r) => r[0].replace(/-/g, "") === ord[0]); if (i > 0) p0 = +K[i - 1][2]; } catch (e) { }
        const out = []; ord.forEach((dt, i) => { const prec = i ? by[ord[i - 1]].last : p0; if (prec > 0) out.push({ date: dt, prec: String(prec), data: by[dt].rows }); });
        if (!out.length) throw Error("东财五日分时不全");
        return { data: { [c]: { data: out.reverse() } } };
      });
    }
    /* 11-14: 原来 fetch 不设超时 → 手机上腾讯挂住就一直卡, 东财备份轮不到; 改成 5 秒掐断(同作战屏 jget) */
    async function J(u) { const ac = new AbortController(), tm = setTimeout(() => ac.abort(), 5000); try { const r = await fetch(u + (u.includes("?") ? "&" : "?") + "_t=" + Date.now(), { cache: "no-store", signal: ac.signal }); if (!r.ok) throw Error("HTTP " + r.status); return await r.json(); } finally { clearTimeout(tm); } }
    /* 11-14: 腾讯四域名轮询(同作战屏 DAY_HOSTS_JL), 原来"重试"只是同一域名再打一次 */
    const TXH = ["web.ifzq.gtimg.cn", "ifzq.gtimg.cn", "web.sqt.gtimg.cn", "proxy.finance.qq.com/ifzqgtimg"];
    function TX(path) { let i = 0; const nx = () => (i >= TXH.length ? Promise.reject(Error("腾讯各域名都连不上")) : J("https://" + TXH[i++] + path).catch(nx)); return nx(); }

    let S = null;   /* {days:[{date,prec,pts:[{k,p,v,avg}]}], P:[全部点], gaps:[...]} */
    let view = { a: 0, b: 0 };   /* 可见点区间 [a,b) */
    let cross = null;

    let loadTicket = 0, loading = false, retryAt = 0;
    async function load(keep) {
      if (loading) return;
      const ticket = ++loadTicket, c = pf(code);
      loading = true;
      try {
      const d5 = await TX("/appstock/app/day/query?code=" + c).then((j) => { if (!j || !j.data || !j.data[c] || !j.data[c].data || !j.data[c].data.length) throw Error("腾讯无五日分时"); return j; }).catch(() => em5(c));   /* 11-17: 原来并行取的日K(fqkline)全文件没人读, 删掉 */
      if (ticket !== loadTicket || c !== pf(code)) return;
      const raw = d5.data[c].data.slice().reverse();   /* 11-18 退回原样: 靠接口顺序 reverse, 不按日期重排、不截5天 */
      const days = [], P = [];
      raw.forEach((d, di) => {
        let pv = 0; const pts = [];
        d.data.forEach((s) => {
          const a = s.split(" "); if (a[0] > "1500") return;   /* 15:00 后是盘后数据, 不画; 09:25 竞价/午休点照旧保留 */
          const cv = +a[2], ca = +a[3], v = cv - pv; pv = cv;
          pts.push({ di, k: idx(a[0]), t: a[0], p: +a[1], v: Math.max(0, v), avg: cv > 0 ? ca / cv / 100 : +a[1] });
        });
        days.push({ date: d.date, prec: +d.prec, pts, open: pts.length ? pts[0].p : null });
        pts.forEach((p) => { p.g = P.length; P.push(p); });
      });
      if (!P.length) throw Error("没有有效交易时段数据");
      /* 开盘跳空(昨收→今开): 往后找第一次碰到昨收的那一分钟 = 补回; 没碰到 = 未补, 一直往右 */
      const gaps = [];
      days.forEach((d, di) => {
        if (!d.open || Math.abs(d.open / d.prec - 1) < 0.001) return;
        const up = d.open > d.prec, st = d.pts[0].g; let fi = -1;
        for (let g = st; g < P.length; g++) if (up ? P[g].p <= d.prec : P[g].p >= d.prec) { fi = g; break; }
        gaps.push({ di, up, lo: Math.min(d.prec, d.open), hi: Math.max(d.prec, d.open), st, fi, pct: (d.open / d.prec - 1) * 100 });
      });
      const LD = days[days.length - 1]; if (LD) LD._auto = LD.pts.length ? autoCalc(LD.pts.map((p) => p.p)) : null;   /* 自动尺: 首点 09:30 = 开盘竞价价 */
      /* 11-24 口径表 Q2 用户「偶尔还显示不出来图上之前的要买的线」: 刚开盘今天点不够/振幅<0.4% 算不出 → 先用上一交易日整天的尺A/尺B/下拉(标「昨」)，今天走出来自动换 */
      if (LD && !LD._auto && days.length >= 2) { const PD = days[days.length - 2], ra = PD.pts.length ? autoCalc(PD.pts.map((p) => p.p)) : null; if (ra) { ra.prev = 1; ra.g0 = PD.pts[0].g; ra.st = { txt: "昨日尺 " + ra.st.txt, col: ra.st.col }; LD._auto = ra; } }
      bollGet(c);   /* 11-17: 重合价顺序也要 BOLL, 自动尺关着也取(60 秒内不重取) */
      const old = S, oldN = old ? old.P.length : 0;
      S = { days, P, gaps, code: c, ddxPts: typeof card5DdxAmounts === "function" ? card5DdxAmounts(raw) : {} };
      /* 定时刷新: 同一只票保持当前缩放; 原来贴着最右(看最新)就继续贴着最右 */
      if (keep && old && old.code === c && view.b > view.a) { const n = view.b - view.a; view = view.b >= oldN ? { a: Math.max(0, P.length - n), b: P.length } : { a: Math.min(view.a, Math.max(0, P.length - n)), b: Math.min(view.b, P.length) }; }
      else { view = { a: 0, b: P.length }; fibLoad(); }
      fibRemap();   /* 11-14 用户: 过一天斐波锚点左偏一天 → 每次取数按「日期+分钟」找回所在位置 */
      liveApply();   /* 11-24 整份重拉后接回实时价 */
      head._k = "";
      head(); size(); drawBase(); drawOv(); seqRender();
      if (typeof ddxUpdate === "function") ddxUpdate();
      retryAt = 0;
      } catch (e) {
        if (ticket === loadTicket) {
          retryAt = Date.now() + 15000;
          if (!keep) $("info").textContent = "五日分时取不到：" + (e.message || "网络") + " · 稍后可重试";
        }
      } finally { if (ticket === loadTicket) loading = false; }
    }

    /* 11-24 用户「五日图时间晚慢拍」(选A): 首页每次行情更新调 show(code,name,{p,at}) → 今天最后一分钟改成实时价, 新的一分钟先补一个点; 30秒整份重拉照旧核对 */
    let LIVE = null;
    function liveHM(at) { const q = String(at || ""), d = /^\d{13}$/.test(q) ? new Date(+q) : /^\d{10}$/.test(q) ? new Date(+q * 1e3) : null;
      if (d) return { day: d.toLocaleDateString("sv-SE").replace(/-/g, ""), hm: String(d.getHours()).padStart(2, "0") + String(d.getMinutes()).padStart(2, "0") };
      const m = q.replace(/\D/g, ""); return m.length >= 12 ? { day: m.slice(0, 8), hm: m.slice(8, 12) } : null; }
    function liveApply() {
      if (!S || !LIVE || LIVE.code !== S.code || !(LIVE.p > 0)) return false;
      const t = liveHM(LIVE.at); if (!t || !((t.hm >= "0930" && t.hm <= "1130") || (t.hm >= "1300" && t.hm <= "1500"))) return false;
      const L = S.days[S.days.length - 1]; if (!L || String(L.date).replace(/\D/g, "") !== t.day || !L.pts.length) return false;
      const last = L.pts[L.pts.length - 1];
      if (t.hm === last.t) { if (last.p === LIVE.p) return false; last.p = LIVE.p; }
      else if (t.hm > last.t) { const p = { di: last.di, k: idx(t.hm), t: t.hm, p: LIVE.p, v: 0, avg: last.avg, live: 1 }; p.g = S.P.length; L.pts.push(p); S.P.push(p); if (view.b === S.P.length - 1) view.b = S.P.length; }
      else return false;
      return true;
    }
    function head() {
      if (!S) return;
      if (head._k === code + view.a + "|" + (S && S.P.length) && !cross) return; head._k = cross ? "" : code + view.a + "|" + (S && S.P.length);
      const L = S.days[S.days.length - 1], last = L.pts[L.pts.length - 1].p, ch = (last / L.prec - 1) * 100, cl = ch >= 0 ? "up" : "dn";
      $("nm").textContent = NAME; $("cd").textContent = code;
      $("px").textContent = f2(last); $("px").className = "px " + cl; $("pc").textContent = sg(ch); $("pc").className = "pc " + cl;
      $("info").innerHTML = (autoOn && L._auto ? '<span style="color:' + L._auto.st.col + '">' + L._auto.st.txt + "</span>" : "") + "<span style=\"opacity:.55\">左轴%=比昨收" + f2(L.prec) + "</span>";   /* 11-20: 刻度说明单独一句、调暗, 不再跟状态句连成一句 */
    }

    /* 布局: 主图 + 量 + 日期轴; 右价格 左% */
    let G = {};
    function size() {
      BR = null;
      const box = $("box"), W = box.clientWidth || 330, H = 362, dpr = Math.max(2, devicePixelRatio || 1);
      box.style.height = H + "px";
      ["base", "ov"].forEach((id) => { const c = $(id); c.width = W * dpr; c.height = H * dpr; c.style.height = H + "px"; c.getContext("2d").setTransform(dpr, 0, 0, dpr, 0, 0); });
      G = { W, H, l: 2, r: 2, t: 68, mainB: 276, volT: 284, volB: 340, axB: 358 };   /* 顶上 62px 是扩展价位区: 价格数据从 68 开始, 保留原线坐标，报价标题独立放在图外 */   /* 刻度放图内(左%右价, 半透明小底), 不占宽度 */
      G.pw = W - G.l - G.r;
    }
    function scale() {
      const { a, b } = view, vis = S.P.slice(a, b), base = S.days[S.days.length - 1].prec;
      let lo = Infinity, hi = -Infinity, vmax = 1;
      vis.forEach((p) => { lo = Math.min(lo, p.p, p.avg); hi = Math.max(hi, p.p, p.avg); vmax = Math.max(vmax, p.v); });
      S.days.forEach((d, i) => { if (d.pts.length && d.pts[0].g >= a && d.pts[0].g < b) { lo = Math.min(lo, d.prec); hi = Math.max(hi, d.prec); } });
      /* 11-09 用户: 关键位自动放进图里——未补跳空带(标注开着才算)、自己画的斐波各档, 离现价 4% 以内的纳入纵轴范围; 只改纵轴, 跳空/斐波的算法一字没动 */
      { const L = S.P[S.P.length - 1], cur = L ? L.p : 0, keep = (v) => { if (cur > 0 && v > 0 && Math.abs(v / cur - 1) <= 0.04) { lo = Math.min(lo, v); hi = Math.max(hi, v); } };
        if (mkOn) S.gaps.forEach((gp) => { if (gp.fi < 0) { keep(gp.lo); keep(gp.hi); } });
        FIB.forEach((f) => { const d = f.b.v - f.a.v; FL.forEach((r) => keep(f.b.v - d * r)); });
        { const T = tierSB(); if (T) { keep(T.s1); keep(T.b1); keep(T.s2); keep(T.b2); } } }
      const pad = (hi - lo) * 0.06 || 1; lo -= pad; hi += pad;
      const n = b - a;
      return { base, lo, hi, vmax, n,
        X: (g) => G.l + (g - a + 0.5) / n * G.pw,
        Y: (v) => G.t + (hi - v) / (hi - lo) * (G.mainB - G.t),
        V: (v) => G.volB - v / vmax * (G.volB - G.volT) };
    }

    let SC = null, LB = [];   /* SC=当前视图坐标(底图算一次, 十字线直接用); LB=已放置的文字框, 防重叠 */
    /* 放文字: 撞到已放的就上下挪一行, 挪不开就不画 */
    function put(x, t, X, Y, al, col, ly) {   /* 11-14: ly = 这个字所属那条线的 y; 字被挤开 ≥12px 时画一根细引线连回那条线 */
      const w = x.measureText(t).width, h = 11;
      /* jl-1202b: 不加实心底(会挡走势线), 改为文字描黑边; 摆位优先避开白色走势线, 实在避不开才压线 */
      const hitLine = (r) => { const s = SC; if (!s || !S || !S.P) return false; for (let g = view.a; g < view.b; g++) { const P = S.P[g]; if (!P) continue; const X0 = s.X(g); if (X0 < r.L || X0 > r.R) continue; const Y0 = s.Y(P.p); if (Y0 >= r.T && Y0 <= r.B) return true; } return false; };
      let pick = null;
      for (const pass of [0, 1]) {
        for (const d of [0, 12, -12, 24, -24, 36, -36]) {
          const y = Y + d, L = al === "right" ? X - w : al === "center" ? X - w / 2 : X, r = { L: L - 2, R: L + w + 2, T: y - h, B: y + 2 };
          if (r.T < G.t || r.B > G.mainB) continue;
          if (LB.some((q) => r.L < q.R && r.R > q.L && r.T < q.B && r.B > q.T)) continue;
          if (pass === 0 && hitLine(r)) continue;
          pick = { r, L, y, d }; break;
        }
        if (pick) break;
      }
      if (!pick) return false;
      LB.push(pick.r);
      x.save(); x.textAlign = "left"; x.lineJoin = "round"; x.lineWidth = 1.6; x.strokeStyle = "rgba(6,10,24,.9)"; x.strokeText(t, pick.L, pick.y);
      if (ly != null && Math.abs(pick.d) >= 12) {   /* 引线: 从字的左下/左上角竖到线上, 线上一个小点 */
        const lx = pick.L - 2, y0 = pick.d < 0 ? pick.y + 2 : pick.y - 9;
        x.save(); x.strokeStyle = col; x.globalAlpha = 0.7; x.lineWidth = 0.6; x.setLineDash([]); line(x, lx, y0, lx, ly); x.globalAlpha = 1; x.fillStyle = col; x.beginPath(); x.arc(lx, ly, 1.4, 0, 7); x.fill(); x.restore();
      }
      x.fillStyle = col; x.fillText(t, pick.L, pick.y); x.restore(); return true;
    }
    function drawBase() {
      if (!S || !S.P.length) return;
      const x = $("base").getContext("2d"), s = SC = scale(), { a, b } = view;
      LB = [];
      x.clearRect(0, 0, G.W, G.H);
      /* 横线: 只画 昨收(0%) 一条 + 上下各两条淡白点线; 不用灰色 */
      x.lineWidth = 1;
      const step = niceStep((s.hi - s.lo) / 4);
      for (let v = Math.ceil(s.lo / step) * step; v <= s.hi; v += step) { const y = s.Y(v); if (y < G.t + 8 || y > G.mainB - 6) continue; LB.push({ L: G.l + G.pw - 48, R: G.l + G.pw, T: y - 9, B: y + 9 }, { L: G.l, R: G.l + 56, T: y - 9, B: y + 9 }); }
      for (let v = Math.ceil(s.lo / step) * step; v <= s.hi; v += step) { const y = Math.round(s.Y(v)) + 0.5; x.strokeStyle = "rgba(255,255,255,.08)"; x.setLineDash([1, 3]); line(x, G.l, y, G.l + G.pw, y); }
      x.setLineDash([]);
      /* 日界竖线 + 日期 */
      S.days.forEach((d, i) => {
        if (!d.pts.length) return; const g0 = d.pts[0].g, g1 = d.pts[d.pts.length - 1].g;
        if (g1 < a || g0 >= b) return;
        if (i && g0 >= a) { const xx = Math.round(s.X(g0) - 0.5 * G.pw / s.n) + 0.5; x.strokeStyle = "rgba(255,255,255,.35)"; x.setLineDash([3, 3]); line(x, xx, G.t, xx, G.volB); x.setLineDash([]); }
        const xm = (s.X(Math.max(a, g0)) + s.X(Math.min(b - 1, g1))) / 2, dt = new Date(+d.date.slice(0, 4), +d.date.slice(4, 6) - 1, +d.date.slice(6));
        x.font = "400 10.5px -apple-system,PingFang SC"; x.fillStyle = "#fff"; x.textAlign = "center";
        x.fillText(d.date.slice(4, 6) + "-" + d.date.slice(6) + " 周" + WK[dt.getDay()], xm, G.axB - 4);
      });
      /* 跳空带: 未补=延伸到最右, 已补=停在补回那一分钟 + ✓签 */
      if (mkOn) S.gaps.forEach((gp) => {
        const e = gp.fi < 0 ? b - 1 : gp.fi; if (e < a || gp.st >= b) return;
        const c = gp.up ? "0,240,255" : "255,230,0", x0 = s.X(Math.max(a, gp.st)), x1 = s.X(Math.min(b - 1, e)), y1 = s.Y(gp.hi), y2 = s.Y(gp.lo);
        x.fillStyle = "rgba(" + c + "," + (gp.fi < 0 ? 0.14 : 0.07) + ")"; x.fillRect(x0, y1, Math.max(1, x1 - x0), y2 - y1);
        x.strokeStyle = "rgba(" + c + "," + (gp.fi < 0 ? 0.95 : 0.35) + ")"; x.lineWidth = 0.6; if (gp.fi >= 0) x.setLineDash([3, 3]); line(x, x0, y1 + 0.5, x1, y1 + 0.5); line(x, x0, y2 - 0.5, x1, y2 - 0.5); x.setLineDash([]); x.lineWidth = 1;   /* jl-1202: 带底调淡+上下沿线 */
        gp._lab = { c: "rgb(" + c + ")", x1, y1, y2 };
      });
      /* 量: 真实每分钟量, 跟着价格涨跌着色 */
      const bw = Math.max(1, G.pw / s.n * 0.8);
      for (let g = a; g < b; g++) { const p = S.P[g], pp = S.P[g - 1], up = !pp || pp.di !== p.di ? p.p >= S.days[p.di].prec : p.p >= pp.p; x.fillStyle = up ? "rgba(255,84,89,.55)" : "rgba(31,220,147,.55)"; const y = s.V(p.v); x.fillRect(s.X(g) - bw / 2, y, bw, G.volB - y); }
      tag(x, wan(s.vmax) + "手", G.l + 1, G.volT + 6, "left", "#fff", 1);
      /* 每天: 昨收短虚线 + 均价线(黄) + 价格线(白) + 竞价点 + 跳空竖线 */
      S.days.forEach((d) => {
        const vis = d.pts.filter((p) => p.g >= a && p.g < b); if (!vis.length) return;
        const xa = s.X(vis[0].g), xb = s.X(vis[vis.length - 1].g);
        x.strokeStyle = "rgba(255,255,255,.55)"; x.setLineDash([2, 3]); line(x, xa, s.Y(d.prec), xb, s.Y(d.prec)); x.setLineDash([]);
        x.lineWidth = 0.8; x.strokeStyle = "#ffd84a"; path(x, vis, (p) => s.X(p.g), (p) => s.Y(p.avg));
        x.lineWidth = 1; x.strokeStyle = "#fff"; path(x, vis, (p) => s.X(p.g), (p) => s.Y(p.p));
        const p0 = d.pts[0]; if (p0.g >= a && p0.g < b) {
          const xx = s.X(p0.g), up = p0.p >= d.prec, col = up ? "#ff5459" : "#1fdc93";
          x.strokeStyle = col; x.lineWidth = 2; line(x, xx, s.Y(d.prec), xx, s.Y(p0.p)); x.lineWidth = 1;
          x.fillStyle = col; x.beginPath(); x.arc(xx, s.Y(p0.p), 3, 0, 7); x.fill(); x.strokeStyle = "#fff"; x.stroke();
          if (mkOn) d._lab = { t: "竞" + sg((p0.p / d.prec - 1) * 100), x: xx + 5, y: s.Y(p0.p) + (up ? -5 : 12), c: col };
        }
      });
      /* 右价格 / 左%(图内, 半透明底): %颜色跟着正负变 */
      for (let v = Math.ceil(s.lo / step) * step; v <= s.hi; v += step) {
        const y = s.Y(v); if (y < G.t + 8 || y > G.mainB - 6) continue; const pc = (v / s.base - 1) * 100;
        tag(x, f2(v), G.l + G.pw - 1, y, "right", "#fff", 1);
        tag(x, sg(pc), G.l + 1, y, "left", Math.abs(pc) < 0.005 ? "#fff" : pc > 0 ? "#ff5459" : "#1fdc93", 1);
      }
      /* 文字最后统一放, 互相避让: 竞价% → 已补✓ → 未补日期 */
      x.font = "400 9.5px -apple-system";
      S.days.forEach((d) => { if (d._lab && d.pts[0].g >= a && d.pts[0].g < b) put(x, d._lab.t, d._lab.x, d._lab.y, "left", d._lab.c); d._lab = null; });
      S.gaps.forEach((gp) => {
        const L = gp._lab; gp._lab = null; if (!L) return;
        if (gp.fi >= 0 && gp.fi >= a && gp.fi < b) { const P = S.P[gp.fi], d = S.days[P.di]; put(x, "✓" + (P.di !== gp.di ? d.date.slice(4, 6) + "-" + d.date.slice(6) + " " : "") + tOf(P.k) + " " + f2(S.days[gp.di].prec), L.x1 + 3, (gp.up ? L.y2 + 11 : L.y1 - 3), "left", L.c); }
        if (gp.fi < 0) { const d = S.days[gp.di]; put(x, d.date.slice(4, 6) + "-" + d.date.slice(6) + " 未补 " + f2(d.prec), G.l + G.pw - 52, L.y1 - 3, "right", L.c); }
      });
      drawAuto(x, s);
      drawFibs(x, s);
      drawSB(x, s);
      try { drawWave(x, s, G.l, G.l + G.pw); } catch (eW) { }   /* 波段是日线级: 五天整宽画 */
    }
    /* ===== 斐波那契画线: 两点(按下=0, 松开=1), 存在 localStorage, 按分钟序号+价格记, 缩放平移都跟着走 ===== */
    const FL = [0, 0.236, 0.382, 0.5, 0.618, 0.786, 1, 1.272, 1.618, 2.618];   /* 11-13 用户: 加到 2.618 */
    const FC = { 0: "#ffffff", 0.236: "#ff5459", 0.382: "#ffb347", 0.5: "#4dffbf", 0.618: "#00f0ff", 0.786: "#7aa8ff", 1: "#ffffff", 1.272: "#ffd84a", 1.618: "#ff7ad9", 2.618: "#ff8a80" };
    /* 11-13 用户: 持仓页五日图画 S1/S2/B1/B2 细线 —— 只读首页档位记录 jinlin_tier_memo_v1(和持仓卡梯子同一份), 算法不碰 */
    let sbSig = "";
    function tierSB() {
      try {
        const all = JSON.parse(localStorage.getItem("jinlin_tier_memo_v1") || "{}"), m = all[code], L = S && S.days[S.days.length - 1];
        if (!m || !m.r || !L) return null;
        const dk = String(m.dk || all.d || "").replace(/\D/g, ""); if (dk && dk < L.date) return null;   /* 比五日最后一天还旧的梯子不画 */
        const g = (a, i) => (a && +a[i] > 0 ? +a[i] : 0);
        const T = { s1: g(m.r.sells, 0), s2: g(m.r.sells, 1), b1: g(m.r.buys, 0), b2: g(m.r.buys, 1) };
        return T.s1 || T.b1 ? T : null;
      } catch (e) { return null; }
    }
    function drawSB(x, s) {
      const T = tierSB(); sbSig = JSON.stringify(T); if (!T) return;
      const L = S.days[S.days.length - 1], g0 = L.pts.length ? L.pts[0].g : view.a, xL = Math.max(G.l, s.X(g0)), xR = G.l + G.pw;
      if (xR <= xL) return;
      x.save(); x.font = "400 9.5px ui-monospace,Menlo";
      [["S2", T.s2, "#ff8a8e"], ["S1", T.s1, "#ff5459"], ["B1", T.b1, "#1fdc93"], ["B2", T.b2, "#6ee7b7"]].forEach((z) => {
        if (!(z[1] > 0)) return; const y = Math.round(s.Y(z[1])) + 0.5; if (y < G.t || y > G.mainB) return;
        x.strokeStyle = z[2]; x.globalAlpha = 0.85; x.lineWidth = 0.8; if (z[0].endsWith("2")) x.setLineDash([3, 3]); line(x, xL, y, xR, y); x.setLineDash([]); x.globalAlpha = 1;
        put(x, z[0] + " " + f2(z[1]), xR - 2, y - 2, "right", z[2]);
      });
      x.restore(); x.lineWidth = 1;
    }
    let FIB = [], fibMode = false, fibDraft = null, fibSel = -1;   /* 持久画线及当前手势状态。 */
    /* 11-13 用户: 持仓卡五日分时把日线波段高低也画出来 —— 细线、价格清楚; 数据=作战屏日线波段(jl_wave_v1, 打开过作战屏的票才有) */
    function drawWave(x, s, xL, xR) {
      let W = null; try { W = JSON.parse(localStorage.getItem("jl_wave_v1") || "{}")[code]; } catch (e) { }
      if (!W || !(W.lo > 0)) return;
      const LD = S.days[S.days.length - 1], wd = String(W.d || "").replace(/\D/g, ""), dt = !wd ? "(日期不明)" : LD && wd < LD.date ? "(" + wd.slice(4, 6) + "-" + wd.slice(6, 8) + ")" : "";   /* 11-17 用户: 不是当天算的波段照画, 但标上是哪天算的, 不偷偷不画 */
      const Ls = [["波段低", W.lo, "#4ff0ff"], ["波段高", W.hi, "#ffb84d"]];
      if (W.b1 > 0) Ls.push(["①接回", W.b1, "#1fdc93"]); else if (!W.s1 && W.z1 > 0) Ls.push(["①减+15%", W.z1, "#ff9a3c"]);
      if (W.b2 > 0) Ls.push(["②接回", W.b2, "#1fdc93"]); else if (W.s1 && !W.s2 && W.z2 > 0) Ls.push(["②减+35%", W.z2, "#ff9a3c"]);
      x.save(); x.font = "400 9.5px ui-monospace,Menlo"; x.lineWidth = 0.7;
      let upN = 0, dnN = 0;
      Ls.forEach((z) => {
        if (!(z[1] > 0)) return; const y0 = s.Y(z[1]), t = z[0] + dt + " " + f2(z[1]);
        if (y0 < G.t) { put(x, "↑" + t, xL + 4 + (upN++) * (dt ? 132 : 92), G.t + 9, "left", z[2]); return; }      /* 超出视窗: 顶/底边给箭头价签 */
        if (y0 > G.mainB) { put(x, "↓" + t, xL + 4 + (dnN++) * (dt ? 132 : 92), G.mainB - 3, "left", z[2]); return; }
        const y = Math.round(y0) + 0.5;
        x.strokeStyle = z[2]; x.globalAlpha = 0.7; x.setLineDash([1.5, 2.5]); line(x, xL, y, xR, y); x.setLineDash([]); x.globalAlpha = 1;
        put(x, t, xL + 4, y - 2, "left", z[2]);   /* 价签放左边, 不和右边 S1/B1 撞 */
      });
      x.restore(); x.lineWidth = 1;
    }
    const fibKey = () => "jl5d_fib_" + code;
    function fibLoad() { try { FIB = JSON.parse(localStorage.getItem(fibKey()) || "[]"); } catch (e) { FIB = []; } fibSel = -1; }
    function fibStamp(q) { const P = S && S.P && S.P[q.g]; if (P && S.days[P.di]) { q.d = S.days[P.di].date; q.t = P.t; } }
    function fibSave() { try { FIB.forEach((f) => { fibStamp(f.a); fibStamp(f.b); }); localStorage.setItem(fibKey(), JSON.stringify(FIB)); } catch (e) { } }
    function fibRemap() {   /* 有 d/t 的锚点: 在当前五日数据里按日期+分钟找 g; 那天已滚出五日窗口 → 放到最左外面(线照样从左边画进来) */
      if (!S || !FIB.length) return; let stamp = false; const ix = {};
      S.P.forEach((p) => { ix[S.days[p.di].date + "|" + p.t] = p.g; });
      FIB.forEach((f) => [f.a, f.b].forEach((q) => {
        if (q.d && q.t) { const g = ix[q.d + "|" + q.t]; if (g != null) q.g = g; else if (S.days.length && q.d < S.days[0].date) q.g = -1; }
        else stamp = true;   /* 旧画线没有日期: 按现在的位置补记一次, 以后就不再偏 */
      }));
      if (stamp) fibSave();
    }
    function drawFibs(x, s) { FIB.forEach((f, i) => drawFib(x, s, f, i === fibSel)); if (fibDraft && fibDraft.b) drawFib(x, s, fibDraft, true); }
    function drawFib(x, s, f, sel) {
      const xa = s.X(f.a.g), xb = s.X(f.b.g), xL = Math.min(xa, xb), xR = G.l + G.pw, d = f.b.v - f.a.v;
      if (xR < G.l) return;
      x.save(); x.beginPath(); x.rect(G.l, 0, G.pw, G.mainB); x.clip();
      /* 档与档之间淡色带 */
      for (let i = 0; i < FL.length - 1; i++) { const y1 = s.Y(f.b.v - d * FL[i]), y2 = s.Y(f.b.v - d * FL[i + 1]); x.fillStyle = FC[FL[i + 1]]; x.globalAlpha = sel ? 0.10 : 0.06; x.fillRect(xL, Math.min(y1, y2), xR - xL, Math.abs(y2 - y1)); }
      x.globalAlpha = 1;
      /* 两锚点斜虚线 */
      x.strokeStyle = "rgba(255,255,255,.7)"; x.setLineDash([4, 3]); line(x, xa, s.Y(f.a.v), xb, s.Y(f.b.v)); x.setLineDash([]);
      x.font = "400 9.5px ui-monospace,Menlo"; x.textAlign = "left";
      const lxF = fibLabX(f, s);   /* 11-14 用户「斐波太靠右, 能不能左右滑」: 档位字整列可左右拖(f.lx), 放不下自动往左收; 线和价都不动 */
      /* 11-21 用户「左侧 0.618 / 0.5 两行字叠在一起」: 原来每档字直接写在自己线上方, 两档靠近(0.5/0.618 只差 11.8%)就压在一起 → 先画线, 字按上下顺序排, 相邻至少 11px; 线和价都不动 */
      const LL = [];
      FL.forEach((r) => {
        const v = f.b.v - d * r, y = Math.round(s.Y(v)) + 0.5; if (y < 2 || y > G.mainB) return;
        x.strokeStyle = FC[r]; x.lineWidth = sel ? 1.4 : 1; line(x, xL, y, xR, y);
        LL.push({ r, v, y });
      });
      LL.sort((p, q) => p.y - q.y); LL.forEach((o, k) => { o.t = Math.max(o.y - 2, k ? LL[k - 1].t + 11 : -1e9); });   /* 往下排开 */
      for (let k = LL.length - 1; k >= 0; k--) { const cap = k === LL.length - 1 ? G.mainB - 2 : LL[k + 1].t - 11; if (LL[k].t > cap) LL[k].t = cap; }   /* 底下出图了就整列往上收 */
      LL.forEach((o) => { x.fillStyle = FC[o.r]; x.fillText(o.r + " (" + f2(o.v) + ")", lxF, o.t); });
      [f.a, f.b].forEach((p) => { x.fillStyle = "#fff"; x.strokeStyle = "#2962ff"; x.lineWidth = 2; x.beginPath(); x.arc(s.X(p.g), s.Y(p.v), sel ? 4.5 : 3.5, 0, 7); x.fill(); x.stroke(); });
      x.restore(); x.lineWidth = 1;
    }
    /* ===== 自动尺(10-27 用户确认): 分时口径, 规则来自 jl_fibchain.js tsCompute(该文件已不在仓库, 以这里为准), 只给最后一个交易日放 =====
       尺A: 1 = 当天到目前最高(开盘价起算, 冲过开盘 0.4% 以上才换新高); 最高之后的最低比最高之前的低 → 0 = 最高之后的最低(看反弹),
            否则 0 = 最高之前的最低(看回撤); 1、0 相差不到 0.4% 不放。
       尺B: 0 = 当天最低, 1 = 最低之后第一个小高点(高出最低 0.3% 以上、比前后都高、之后回落 0.15% 前没被突破), 往上推 1.272~4.618。
       下拉尺: 尺A 是反弹尺、反弹到过 0.382 以上、现价又跌回 0.236 下方 → 0 = 最高, 1 = 最低, 往下看 1.272/1.618/2.618。
       15/30分 BOLL(20,2) 上下沿一起算: 0.2% 内不同来源 ≥2 = 金色共振带 ×N; 跟今日高/低 0.1% 内的档不画。
       五日数据只有分钟价, 没有影线: 反弹到哪一档按分钟价最高算(tsCompute 用的是影线最高)。 */
    const AR = [0.236, 0.382, 0.5, 0.618, 0.786, 0.886], AB = [1.272, 1.618, 2.618, 3.618, 4.618], AD = [1.272, 1.618, 2.618];
    const ACOL = { 0.786: "#ffd84a", 0.618: "#ffb347", 0.382: "#6fb6ff", 0.5: "#d7a8ff" };
    let autoOn = localStorage.getItem("jl5d_auto") !== "0";
    let mkOn = localStorage.getItem("jl5d_mk") !== "0";   /* jl-1203: 竞价%/跳空带/未补·✓签 一键隐藏显示(用户: 想看再开, 不用来回改) */
    const BC = {};
    function autoCalc(Pr) {
      const N = Pr.length; if (N < 4) return null;
      const op = Pr[0];
      let iH = 0; for (let k = 1; k < N; k++) if (Pr[k] > Pr[iH] && (iH !== 0 || Pr[k] >= op * 1.004)) iH = k;
      let iLa = -1, iLb = -1;
      for (let k = iH + 1; k < N; k++) if (iLa < 0 || Pr[k] < Pr[iLa]) iLa = k;
      for (let k = 0; k < iH; k++) if (iLb < 0 || Pr[k] < Pr[iLb]) iLb = k;
      let i0, kind;
      if (iLa >= 0 && (iLb < 0 || Pr[iLa] < Pr[iLb])) { i0 = iLa; kind = "反弹"; } else if (iLb >= 0) { i0 = iLb; kind = "回撤"; } else return null;
      const H = Pr[iH], L0 = Pr[i0], g = H - L0;
      if (!(g > H * 0.004)) return null;
      const A = { a: { k: i0, p: L0 }, b: { k: iH, p: H }, at: (r) => L0 + g * r };
      let iL = 0; for (let k = 1; k < N; k++) if (Pr[k] < Pr[iL]) iL = k;
      let B = null;
      for (let k = iL + 1; k < N - 1; k++) {
        if (!(Pr[k] > Pr[k - 1] && Pr[k] >= Pr[k + 1])) continue;
        if (Pr[k] < Pr[iL] * 1.003) continue;
        let ok = false;
        for (let j = k + 1; j < N; j++) { if (Pr[j] > Pr[k]) break; if (Pr[j] <= Pr[k] * 0.9985) { ok = true; break; } }
        if (ok) { const lo = Pr[iL], gb = Pr[k] - lo; B = { a: { k: iL, p: lo }, b: { k, p: Pr[k] }, at: (r) => lo + gb * r }; break; }
      }
      const P = Pr[N - 1];
      let reb = -Infinity; if (kind === "反弹") for (let k = Math.max(1, i0); k < N; k++) reb = Math.max(reb, Pr[k]);
      const rebR = kind === "反弹" ? (reb - L0) / g : null;
      let D = null;
      if (kind === "反弹" && rebR >= 0.382 && P < A.at(0.236)) D = { a: { k: iH, p: H }, b: { k: i0, p: L0 }, at: (r) => H - g * r };
      const hitR = rebR == null ? null : [0.886, 0.786, 0.618, 0.5, 0.382].find((r) => rebR >= r - 0.015);
      let st;
      /* 11-20 用户「反弹未到 0.382 %以 11-20 昨收 20.62 为 0 字序乱了，从本质修」: 状态句自带尺子两端价+目标价, 不再靠图上的线去猜"0.382是多少" */
      const q = (v) => v.toFixed(2), seg = kind === "反弹" ? "高" + q(H) + "→低" + q(L0) : "低" + q(L0) + "→高" + q(H);
      if (D) st = { txt: seg + " · 反弹到过" + hitR + "又跌回 → 下拉尺看 1.272(" + q(D.at(1.272)) + ")", col: "#3fe6ab" };
      else if (kind === "反弹") st = hitR ? { txt: seg + " · 反弹到过" + hitR + "(" + q(A.at(hitR)) + ")" + (P < A.at(hitR) ? " · 回落中" : ""), col: hitR >= 0.786 ? "#ffd84a" : "#fff" } : { txt: seg + " · 还没反弹到0.382(" + q(A.at(0.382)) + ")", col: "#fff" };
      else st = { txt: seg + " · 回撤先看0.382(" + q(A.at(0.382)) + ")/0.618(" + q(A.at(0.618)) + ")", col: "#fff" };
      return { P, A, B, D, kind, st };
    }
    function bb(cl) { if (cl.length < 20) return null; const c = cl.slice(-20), m = c.reduce((a, b) => a + b, 0) / 20, sd = Math.sqrt(c.reduce((a, b) => a + (b - m) * (b - m), 0) / 20); return { up: m + 2 * sd, dn: m - 2 * sd }; }
    /* 15/30分K: 腾讯 mkline 行 = [时间, 开, 收, 高, 低, 量]; 每只票 60 秒内不重取 */
    function bollGet(c) {
      const o = BC[c] || (BC[c] = { at: 0, fly: 0 }); if (o.fly || Date.now() - o.at < 6e4) return;
      o.fly = 1;
      Promise.all(["m15", "m30"].map((k) => J("https://ifzq.gtimg.cn/appstock/app/kline/mkline?param=" + c + "," + k + ",,40").then((j) => { o[k] = bb((j.data[c][k] || []).map((r) => +r[2])); }).catch(() => { })))
        .then(() => { o.fly = 0; o.at = Date.now(); if (S && S.code === c) { if (autoOn) reqB(); seqRender(); } });
    }
    function drawAuto(x, s) {
      if (!autoOn || !S) return;
      const d = S.days[S.days.length - 1], r = d && d._auto; if (!r) return;
      const g0 = r.prev ? r.g0 : d.pts[0].g, X = (k) => s.X(g0 + k), xR = G.l + G.pw, bc = BC[S.code] || {}, lv = [], zq = r.prev ? "昨" : "";   /* 11-24 Q2 */
      AR.forEach((q) => lv.push({ v: r.A.at(q), t: zq + String(q), c: ACOL[q] || "#c9dfe8", src: "A", xs: X(Math.min(r.A.a.k, r.A.b.k)) }));
      if (r.B) AB.forEach((q) => lv.push({ v: r.B.at(q), t: zq + "小" + q, c: "#7ff2e0", src: "B", xs: X(r.B.b.k) }));
      if (r.D) AD.forEach((q) => lv.push({ v: r.D.at(q), t: zq + "↓" + q, c: "#3fe6ab", src: "D", xs: X(r.A.a.k), dash: [6, 4] }));
      [["m15", "15分"], ["m30", "30分"]].forEach(([k, nm]) => { const b = bc[k]; if (!b) return; lv.push({ v: b.up, t: nm + "上沿", c: "#ff8f8f", src: k, xs: X(0), dash: [2, 3] }, { v: b.dn, t: nm + "下沿", c: "#8fe9c4", src: k, xs: X(0), dash: [2, 3] }); });
      let dHi = -Infinity, dLo = Infinity; d.pts.forEach((p) => { dHi = Math.max(dHi, p.p); dLo = Math.min(dLo, p.p); });
      const use = lv.filter((l) => l.v > 0 && !(Math.abs(l.v / dHi - 1) < 0.001 || Math.abs(l.v / dLo - 1) < 0.001));
      /* 共振: 0.2% 内不同来源 ≥2 */
      const Z = [];
      use.slice().sort((a, b) => a.v - b.v).forEach((l) => { const z = Z[Z.length - 1]; if (z && l.v <= z.v0 * 1.002) z.m.push(l); else Z.push({ v0: l.v, m: [l] }); });
      const zones = Z.map((z) => ({ lo: Math.min(...z.m.map((m) => m.v)), hi: Math.max(...z.m.map((m) => m.v)), n: new Set(z.m.map((m) => m.src)).size, m: z.m, xs: Math.min(...z.m.map((m) => m.xs)) })).filter((z) => z.n >= 2);
      x.save(); x.beginPath(); x.rect(G.l, 0, G.pw, G.mainB); x.clip();
      zones.forEach((z) => { const ya = s.Y(z.hi) - 3, yb = s.Y(z.lo) + 3; x.save(); x.shadowColor = "rgba(255,216,74,.9)"; x.shadowBlur = 10; x.fillStyle = "rgba(255,216,74,.22)"; x.fillRect(z.xs, ya, xR - z.xs, Math.max(4, yb - ya)); x.restore(); });
      /* 尺A 两个锚点: 虚线连起来, 0 / 1 各一个小圈 */
      x.strokeStyle = "rgba(255,255,255,.5)"; x.setLineDash([2, 3]); line(x, X(r.A.a.k), s.Y(r.A.a.p), X(r.A.b.k), s.Y(r.A.b.p)); x.setLineDash([]);
      [r.A.a, r.A.b].forEach((p) => { x.strokeStyle = "#ffd84a"; x.lineWidth = 1.5; x.beginPath(); x.arc(X(p.k), s.Y(p.p), 3, 0, 7); x.stroke(); });
      x.lineWidth = 1;
      use.forEach((l) => { const y = Math.round(s.Y(l.v)) + 0.5; if (y < 2 || y > G.mainB) return; x.strokeStyle = l.c; x.globalAlpha = l.dash && l.src !== "D" ? 0.75 : 0.85; x.setLineDash(l.dash || []); line(x, Math.max(G.l, l.xs), y, xR, y); x.setLineDash([]); x.globalAlpha = 1; });
      x.restore();
      /* 文字: 共振处只出一个金色「×N 价 来源」, 其余各自一个, 用 put 互相避让 */
      x.font = "400 9.5px ui-monospace,Menlo";
      zones.forEach((z) => { const vm = (z.lo + z.hi) / 2; put(x, "×" + z.n + " " + f2(vm) + " " + z.m.map((m) => m.t).join("+"), Math.max(G.l + 2, z.xs + 3), s.Y(vm) - 4, "left", "#ffd84a", s.Y(vm)); });
      use.forEach((l) => { if (zones.some((z) => l.v >= z.lo - 1e-9 && l.v <= z.hi + 1e-9)) return; put(x, l.t + " " + f2(l.v), Math.max(G.l + 2, l.xs + 3), s.Y(l.v) - 2, "left", l.c, Math.round(s.Y(l.v)) + 0.5); });
    }
    /* 屏幕点 → {g, v}; 靠近价格线 12px 内吸附到当分钟价格 */
    function toPt(p) {
      const s = SC, g = Math.max(view.a, Math.min(view.b - 1, Math.round(view.a + (p.x - G.l) / G.pw * s.n - 0.5)));
      let v = s.hi - (p.y - G.t) / (G.mainB - G.t) * (s.hi - s.lo);   /* p.y 在扩展价位区(<G.t)时照样换算成高于数据范围的价格 */ const pv = S.P[g].p;
      if (Math.abs(s.Y(pv) - p.y) < 12) v = pv;
      return { g, v: +v.toFixed(3) };
    }
    /* 按到画线: 两端圆点 12px 内 = 拖这个点; 线身 8px 内 = 整条平移 */
    const FIB_LW = 78;   /* 档位字一列最宽 ≈「2.618 (24.15)」 */
    function fibLabX(f, s) { const xL = Math.min(s.X(f.a.g), s.X(f.b.g)); return Math.max(G.l + 2, Math.min(G.l + G.pw - FIB_LW - 2, xL + 3 + (f.lx || 0))); }
    function fibGrab(p) {
      const s = SC;
      for (let i = FIB.length - 1; i >= 0; i--) { const f = FIB[i]; for (const k of ["a", "b"]) if (Math.hypot(s.X(f[k].g) - p.x, s.Y(f[k].v) - p.y) < 12) return { i, k }; }
      for (let i = FIB.length - 1; i >= 0; i--) { const f = FIB[i], d = f.b.v - f.a.v, lx = fibLabX(f, s); if (p.x >= lx - 4 && p.x <= lx + FIB_LW && FL.some((r) => { const y = s.Y(f.b.v - d * r); return p.y >= y - 12 && p.y <= y + 2; })) return { i, k: "lab", lx0: f.lx || 0 }; }   /* 按住档位字 = 只左右挪字 */
      const h = fibHit(p); return h >= 0 ? { i: h, k: "all" } : null;
    }
    function fibHit(p) {
      const s = SC;
      for (let i = FIB.length - 1; i >= 0; i--) { const f = FIB[i], d = f.b.v - f.a.v, xL = Math.min(s.X(f.a.g), s.X(f.b.g)); if (p.x < xL - 6) continue; if (FL.some((r) => Math.abs(s.Y(f.b.v - d * r) - p.y) < 8)) return i; }
      return -1;
    }
    function drawOv() {
      if (!S || !SC) return;
      ddxDraw();
      const x = $("ov").getContext("2d"); x.clearRect(0, 0, G.W, G.H);
      if (fibDraft && fibDraft.b) { drawFib(x, SC, fibDraft, true); }
      if (!cross || !SC) { head(); return; }
      head._k = "";
      const s = SC, g = Math.max(view.a, Math.min(view.b - 1, Math.round(view.a + (cross.x - G.l) / G.pw * s.n - 0.5))), p = S.P[g], d = S.days[p.di];
      const xx = Math.round(s.X(g)) + 0.5, cy = Math.max(G.t, Math.min(G.mainB, cross.y)), yy = Math.round(cy) + 0.5, vy = s.hi - (cy - G.t) / (G.mainB - G.t) * (s.hi - s.lo);
      /* 竖线对齐到分钟, 横线跟着手指走(像 TradingView), 价格线上那一分钟打白点 */
      x.strokeStyle = "rgba(255,255,255,.8)"; x.setLineDash([3, 3]); line(x, xx, 0, xx, G.volB); line(x, G.l, yy, G.l + G.pw, yy); x.setLineDash([]);   /* 11-14 用户: 价格那行透出十字线 */
      x.fillStyle = "#fff"; x.beginPath(); x.arc(xx, s.Y(p.p), 3, 0, 7); x.fill();
      { const bw = Math.max(2, G.pw / s.n * 0.8), vy = s.V(p.v); x.fillStyle = "#fff"; x.fillRect(xx - bw / 2, vy, bw, G.volB - vy); tag(x, p.v + "手", Math.min(G.l + G.pw - 30, xx + 4), Math.max(G.volT + 6, vy - 7), "left", "#fff", 1); }
      const pc = (vy / s.base - 1) * 100, pcD = (p.p / d.prec - 1) * 100, col = pc >= 0 ? "#ff5459" : "#1fdc93";
      tag(x, f2(vy), G.l + G.pw - 1, yy, "right", "#fff");
      tag(x, sg(pc), G.l + 1, yy, "left", col);
      tag(x, d.date.slice(4, 6) + "-" + d.date.slice(6) + " " + tOf(p.k), Math.max(G.l + 34, Math.min(G.l + G.pw - 34, xx)), G.axB - 8, "center", "#fff");
      $("info").innerHTML = '<span>' + d.date.slice(4, 6) + "-" + d.date.slice(6) + " " + tOf(p.k) + '</span><span>价 ' + f2(p.p) + '</span><span class="' + (pcD >= 0 ? "up" : "dn") + '">当日' + sg(pcD) + '</span><span style="color:#ffd84a">均 ' + f2(p.avg) + "</span><span>量 " + p.v + "手</span>";
    }
    function tag(x, t, X, Y, al, col, soft) {
      x.font = (soft ? "400 9.5px" : "500 10px") + " ui-monospace,Menlo"; const w = x.measureText(t).width + (soft ? 6 : 8), h = soft ? 13 : 15;
      const L = al === "left" ? X : al === "right" ? X - w : X - w / 2;
      if (LB && x.canvas && x.canvas.getAttribute("data-c5") === "base") LB.push({ L: L - 2, R: L + w + 2, T: Y - h / 2 - 1, B: Y + h / 2 + 1 });   /* jl-1202: 轴价签进避让表 */
      x.fillStyle = soft ? "rgba(30,12,24,.45)" : "rgba(20,10,20,.62)"; rr(x, L, Y - h / 2, w, h, 4); x.fill(); if (!soft) { x.strokeStyle = col; x.lineWidth = 1; x.stroke(); }
      x.fillStyle = col; x.textAlign = "center"; x.textBaseline = "middle"; x.fillText(t, L + w / 2, Y + 0.5); x.textBaseline = "alphabetic";
    }
    function rr(x, a, b, w, h, r) { x.beginPath(); x.moveTo(a + r, b); x.arcTo(a + w, b, a + w, b + h, r); x.arcTo(a + w, b + h, a, b + h, r); x.arcTo(a, b + h, a, b, r); x.arcTo(a, b, a + w, b, r); x.closePath(); }
    function line(x, a, b, c, d) { x.beginPath(); x.moveTo(a, b); x.lineTo(c, d); x.stroke(); }
    function path(x, arr, fx, fy) { x.beginPath(); arr.forEach((p, i) => (i ? x.lineTo(fx(p), fy(p)) : x.moveTo(fx(p), fy(p)))); x.stroke(); }
    function wan(v) { return v >= 1e4 ? (v / 1e4).toFixed(2) + "万" : String(Math.round(v)); }
    function niceStep(r) { const e = Math.pow(10, Math.floor(Math.log10(r))), m = r / e; return (m < 1.5 ? 1 : m < 3.5 ? 2 : m < 7.5 ? 5 : 10) * e; }

    /* 手势(手机): 一指按下十字线立刻跟手; 两指=缩放+平移。电脑: 鼠标悬停=十字线, 按住拖=平移, 滚轮=缩放。
       斐波模式: 按下=0点, 拖到松开=1点。不在斐波模式时轻点画线=选中, 再点「删除」删掉它。十字线只重画上层, 底图不动 */
    const box = $("box"); let pd = null, pts = new Map(), pinch = null, rafO = 0, rafB = 0;
    const reqO = () => { if (!rafO) rafO = requestAnimationFrame(() => { rafO = 0; drawOv(); }); };
    const reqB = () => { if (!rafB) rafB = requestAnimationFrame(() => { rafB = 0; drawBase(); drawOv(); }); };
    let BR = null; const loc = (e) => { const r = BR || box.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
    box.addEventListener("pointerdown", (e) => {
      if (!S || !SC) return;
      BR = box.getBoundingClientRect(); try { box.setPointerCapture(e.pointerId); } catch (er) { } const p = loc(e); pts.set(e.pointerId, p);
      if (pts.size === 2) { const [u, v] = [...pts.values()]; pinch = { d: Math.abs(u.x - v.x) || 1, a: view.a, b: view.b, cx: (u.x + v.x) / 2 }; pd = null; fibDraft = null; cross = null; reqO(); return; }
      const mouse = e.pointerType === "mouse";
      pd = { x: p.x, y: p.y, a: view.a, b: view.b, moved: false, t: performance.now(), mouse };
      if (fibMode) { fibDraft = { a: toPt(p), b: null }; cross = p; reqO(); return; }
      const gr = fibGrab(p);
      if (gr) { const f = FIB[gr.i]; pd.grab = Object.assign(gr, { a0: Object.assign({}, f.a), b0: Object.assign({}, f.b), p0: toPt(p) }); fibSel = gr.i; cross = null; reqB(); return; }
      if (!mouse) { cross = p; reqO(); }
    });
    box.addEventListener("pointermove", (e) => {
      if (!S || !SC) return;
      const evs = e.getCoalescedEvents ? e.getCoalescedEvents() : null, last = evs && evs.length ? evs[evs.length - 1] : e, p = loc(last);
      if (pts.has(e.pointerId)) pts.set(e.pointerId, p);
      if (pinch && pts.size === 2) { const [u, v] = [...pts.values()], k = pinch.d / (Math.abs(u.x - v.x) || 1), cx = (u.x + v.x) / 2, n = pinch.b - pinch.a, sh = Math.round(-(cx - pinch.cx) / G.pw * n); zoomTo(pinch.a + sh, pinch.b + sh, k, pinch.cx); return; }
      if (Math.abs(p.x - (pd ? pd.x : p.x)) > 5 || Math.abs(p.y - (pd ? pd.y : p.y)) > 5) pd && (pd.moved = true);
      if (fibDraft) { fibDraft.b = toPt(p); cross = p; reqO(); return; }
      if (pd && pd.grab) {
        const G2 = pd.grab, f = FIB[G2.i], q = toPt(p);
        if (G2.k === "lab") { f.lx = Math.round(G2.lx0 + (p.x - pd.x)); reqB(); return; }
        if (G2.k === "all") { const dg = q.g - G2.p0.g, dv = q.v - G2.p0.v, cl = (g) => Math.max(0, Math.min(S.P.length - 1, g));
          f.a = { g: cl(G2.a0.g + dg), v: +(G2.a0.v + dv).toFixed(3) }; f.b = { g: cl(G2.b0.g + dg), v: +(G2.b0.v + dv).toFixed(3) }; }
        else f[G2.k] = q;
        reqB(); return;
      }
      if (pd && pd.mouse) { if (pd.moved) { const n = pd.b - pd.a, sh = Math.round(-(p.x - pd.x) / G.pw * n); setView(pd.a + sh, pd.b + sh); } return; }
      cross = p; reqO();
    });
    const up = (e) => {
      if (!S || !SC) { pd = null; return; }
      pts.delete(e.pointerId); if (pts.size < 2) pinch = null;
      if (fibDraft) { if (fibDraft.b && Math.abs(SC.Y(fibDraft.b.v) - SC.Y(fibDraft.a.v)) > 6) { FIB.push(fibDraft); fibSel = FIB.length - 1; fibSave(); setFib(false); } fibDraft = null; reqB(); }
      else if (pd && pd.grab) { fibSave(); reqB(); }
      else if (pd && !pd.moved && performance.now() - pd.t < 300) { const h = fibHit(loc(e)); if (h !== fibSel) { fibSel = h; reqB(); } }
      if (pd && !pd.mouse) { cross = null; reqO(); }
      pd = null;
    };
    box.addEventListener("pointerup", up); box.addEventListener("pointercancel", up);
    box.addEventListener("pointerleave", (e) => { if (e.pointerType === "mouse" && !pd) { cross = null; reqO(); } });
    box.addEventListener("pointerenter", () => { BR = box.getBoundingClientRect(); });
    addEventListener("scroll", () => { BR = null; }, { passive: true, capture: true });
    box.addEventListener("wheel", (e) => {
      if (!S || !SC) return;
      if (!(e.metaKey || e.ctrlKey) && Math.abs(e.deltaX) > Math.abs(e.deltaY) && Math.abs(e.deltaX) > 1) { e.preventDefault(); const n = view.b - view.a, sh = Math.round(e.deltaX / G.pw * n) || (e.deltaX > 0 ? 1 : -1); setView(view.a + sh, view.b + sh); return; }   /* 11-14 用户「电脑左右滑放大不行」: 触控板左右滑=平移 */
      if (!(e.metaKey || e.ctrlKey)) return;   /* 触控板双指捏合浏览器给的是 ctrlKey, 原来只认 metaKey 所以捏不动 */ /* 10-27: 普通滚动放行给页面, 只有 Ctrl/Cmd+滚轮或触控板捏合才缩放 */ e.preventDefault(); zoomTo(view.a, view.b, e.deltaY > 0 ? 1.15 : 1 / 1.15, loc(e).x); }, { passive: false });

    /* ===== 11-17 用户: 五日图下面「重合价顺序」(口径表 Q1, 没回测; 只显示, 不进算法、不提醒) =====
       把屏上已有几套价位(梯子 S/B、日S1/日B1、首页共振、自动尺斐波、15/30分 BOLL)放一起, 相邻 ≤0.2% 连成一簇, 重合分=各来源权重相加(共振按它自己的 ×n);
       先卖: 从现价起, 每步在上一价 ±0.75×ATR 内、离上一价 ≥1.5%(第一步 ≥0.3%) 挑分最高的(同分取近), 分≥2 才出, 卖价逐步抬高; 先接 = 反过来, 接价逐步降低。最多 5 步 */
    let seqMode = localStorage.getItem("jl5d_seq_mode") === "b" ? "b" : "s", seqOpen = localStorage.getItem("jl5d_seq_open") !== "0", seqSig = "";
    function seqLevels(skipZt) {
      if (!S || !S.days.length) return null;
      const L = S.days[S.days.length - 1], P = L.pts.length ? L.pts[L.pts.length - 1].p : 0; if (!(P > 0)) return null;
      const now = new Date(), td = now.getFullYear() + String(now.getMonth() + 1).padStart(2, "0") + String(now.getDate()).padStart(2, "0"), done = L.date < td || now.getHours() * 100 + now.getMinutes() >= 1500;   /* 收完了 → 算明天(中心=收盘) */
      const lv = [], add = (v, t, src, w) => { if (v > 0 && isFinite(v)) lv.push({ v: +v, t, src, w: w || 1 }); };
      let atr = 0;
      try { const all = JSON.parse(localStorage.getItem("jinlin_tier_memo_v1") || "{}"), m = all[code], dk = m ? String(m.dk || all.d || "").replace(/\D/g, "") : "";
        if (m && m.r && !(dk && dk < L.date)) { atr = +m.r.atr || 0; (m.r.sells || []).forEach((v, i) => add(+v, "S" + (i + 1), "梯")); (m.r.buys || []).forEach((v, i) => add(+v, "B" + (i + 1), "梯")); } } catch (e) { }
      if (atr > 0) { const c0 = done ? P : L.prec; [[1, "日S2"], [0.5, "日S1"], [-0.5, "日B1"], [-1, "日B2"]].forEach((z) => add(c0 + z[0] * atr, z[1], "日")); }   /* 口径表 D1: 中心±0.5/1×ATR14 */
      let reso = [];   /* 12-04 用户「标出远档」: 明日共振里超出顺序窗口(0.75×ATR)的档, 单独标在顺序下面, 不进顺序链 */
      try { const J5 = window.JLReso, R = J5 && ((done && J5.next && J5.next(code)) || J5.compute(code)); reso = ((R && R.allLevels) || []).filter((z) => z.n >= 2 && z.p > 0).map((z) => ({ v: +z.p, n: z.n })); ((R && R.allLevels) || []).forEach((z) => add(+z.p, "共振" + (z.n >= 2 ? "×" + z.n : ""), "振", z.n || 1)); } catch (e) { }
      const r = L._auto; if (r) { AR.forEach((q) => add(r.A.at(q), "斐波" + q, "A")); if (r.B) AB.forEach((q) => add(r.B.at(q), "小" + q, "B")); if (r.D) AD.forEach((q) => add(r.D.at(q), "↓" + q, "D")); }
      const bc = BC[S.code] || {}; [["m15", "15分"], ["m30", "30分"]].forEach((z) => { const b = bc[z[0]]; if (b) { add(b.up, z[1] + "上沿", z[0]); add(b.dn, z[1] + "下沿", z[0]); } });
      /* 12-04 做T/五日图漏源修：只收做T面板独有的本段/大腿/日线/三角/波段；
         五日尺、明日共振、梯子仍用本函数原有来源，不从不完全总表回收，避免同源重复计次。 */
      if (!skipZt) {
        try {
          const fr = document.getElementById("zuotJL"), zw = fr && fr.contentWindow;
          const zl = zw && typeof zw.__ztConfluenceSources === "function" ? zw.__ztConfluenceSources(code) : [];
          (zl || []).forEach((z, i) => add(+z.p, z.lab || ((z.c || "做T") + " " + (z.k || i + 1)), "zt:" + (z.c || "其他"), z.w || 1));
        } catch (e) { }
      }
      lv.sort((a, b) => a.v - b.v);
      const Z = []; lv.forEach((l) => { const z = Z[Z.length - 1]; if (z && l.v <= z.last * 1.002 && l.v <= z.v0 * 1.005) { z.m.push(l); z.last = l.v; } else Z.push({ v0: l.v, last: l.v, m: [l] }); });
      const cl = Z.map((z) => { const ws = {}; z.m.forEach((m) => { ws[m.src] = Math.max(ws[m.src] || 0, m.w); }); return { v: z.m.reduce((a, b) => a + b.v, 0) / z.m.length, sc: Object.keys(ws).reduce((a, k) => a + ws[k], 0), lab: z.m.map((m) => m.t).join("·") }; });
      return { P, done, atr: atr || P * 0.05, cl, reso };
    }
    function seqPath(Q, mode) {
      const W = 0.75 * Q.atr, out = []; let ref = Q.P, side = mode, hiS = -Infinity, loB = Infinity;
      for (let k = 0; k < 5; k++) {
        const g = k ? 0.015 : 0.003, c = Q.cl.filter((c) => c.sc >= 2 && (side === "s" ? c.v >= ref * (1 + g) && c.v <= ref + W && (mode !== "s" || c.v > hiS) : c.v <= ref * (1 - g) && c.v >= ref - W && (mode !== "b" || c.v < loB)))
          .sort((a, b) => b.sc - a.sc || Math.abs(a.v - ref) - Math.abs(b.v - ref))[0];
        if (!c) break;
        out.push({ side, v: c.v, sc: c.sc, lab: c.lab, pc: (c.v / ref - 1) * 100 });
        if (side === "s") hiS = c.v; else loB = c.v;
        ref = c.v; side = side === "s" ? "b" : "s";
      }
      return out;
    }
    /* 11-17 用户「出现过的要打对号; 光变没问题, 但你也得知道自己出现了什么」: 盘中路线每次按现价重排会变, 所以把今天屏上出现过的每个卖/接价记下来
       (jl5d_seq_log_v1[code] = {d:日期, L:[{s,v,t0=第一次出现的分钟, hit=到价分钟}]}), 之后分时收盘价到了(卖: ≥价, 接: ≤价)就打 ✓+时刻. 只记今天, 换天清掉. 只显示, 没回测 */
    function seqLog(Q, path) {
      if (!S || !S.days.length) return [];
      const L = S.days[S.days.length - 1], pts = L.pts || []; let all = {}, o = null;
      try { all = JSON.parse(localStorage.getItem("jl5d_seq_log_v1") || "{}"); } catch (e) { }
      o = all[code]; if (!o || o.d !== L.date) o = all[code] = { d: L.date, L: [] };
      const nowT = pts.length ? pts[pts.length - 1].t : "", same = (a, b) => a.s === b.side && Math.abs(a.v - b.v) < 0.005;
      /* 12-03 用户「10.09没出现过却显示✓」: t0为空时全天数据都被扫描导致误判 → 兜底用"0930"，确保只看开盘后 */
      const safeT0 = nowT || "0930";
      if (Q && !Q.done) path.forEach((p) => { if (!o.L.some((x) => same(x, p))) o.L.push({ s: p.side, v: +p.v.toFixed(2), t0: safeT0, hit: "" }); });
      o.L.forEach((x) => { if (x.hit) return; for (const q of pts) { if (q.t < x.t0) continue; if (x.s === "s" ? q.p >= x.v - 1e-9 : q.p <= x.v + 1e-9) { x.hit = q.t; break; } } });
      if (o.L.length > 30) o.L = o.L.slice(-30);
      try { localStorage.setItem("jl5d_seq_log_v1", JSON.stringify(all)); } catch (e) { }
      return o.L;
    }
    const hmT = (t) => t ? t.slice(0, 2) + ":" + t.slice(2, 4) : "";
    function seqRender() {
      const el = $("seq"); if (!el) return;
      let Q = null; try { Q = seqLevels(); } catch (e) { }
      const path = Q ? seqPath(Q, seqMode) : [], NO = "①②③④⑤";
      let LOG = []; try { LOG = seqLog(Q, path); } catch (e) { }
      const hitOf = (p) => { const x = LOG.find((z) => z.s === p.side && Math.abs(z.v - p.v) < 0.005); return x && x.hit ? x.hit : ""; };
      let h = '<button type="button" class="sqh" data-sq="tog" aria-expanded="' + seqOpen + '"><b>' + (Q && Q.done ? "明日" : "今日") + '重合价顺序</b><span>' + (Q ? (Q.done ? "收 " : "现 ") + f2(Q.P) : "") + "</span><i>" + (seqOpen ? "▾" : "▸") + "</i></button>";
      if (seqOpen) {   /* 「先卖/先接」= 路线切换按钮, 依据 口径表 Q1(没回测) */
        h += '<div class="sqt"><button type="button" data-sq="s"' + (seqMode === "s" ? ' class="on"' : "") + '>先卖</button><button type="button" data-sq="b"' + (seqMode === "b" ? ' class="on"' : "") + ">先接</button></div>";
        if (!path.length) h += '<div class="sqn">附近没有 ≥2 重合的价</div>';
        path.forEach((p, i) => { h += '<div class="sqr"><span class="n">' + NO[i] + '</span><span class="a ' + p.side + '">' + (p.side === "s" ? "卖" : "接") + '</span><span class="v">' + f2(p.v) + (hitOf(p) ? ' <b class="ok">✓' + hmT(hitOf(p)) + "</b>" : "") + "<em>×" + p.sc + "</em><small>" + p.lab + '</small></span><span class="p ' + (p.pc >= 0 ? "up" : "dn") + '">' + (i ? "离" + NO[i - 1] + (path[i - 1].side === "s" ? "卖价 " : "接价 ") : "离现价 ") + sg(p.pc) + "</span></div>"; });
        const far = (Q && Q.done ? (Q.reso || []) : []).filter((z) => Q && Q.atr > 0 && !path.some((p) => Math.abs(p.v - z.v) < 0.005) && Math.abs(z.v - Q.P) > 0.75 * Q.atr);
        if (far.length) h += '<div class="sqo"><b>远档</b> ' + far.slice(0, 6).map((z) => '<span class="' + (z.v > Q.P ? 's' : 'b') + '">' + (z.v > Q.P ? '卖' : '接') + f2(z.v) + '<em>×' + z.n + '</em></span><i>' + ((z.v / Q.P - 1) * 100 >= 0 ? '+' : '') + ((z.v / Q.P - 1) * 100).toFixed(1) + '%</i>').join(' · ') + ' <small>明日共振 · 超出顺序窗口，只标不排序</small></div>';
        const OLD = LOG.filter((x) => !path.some((p) => x.s === p.side && Math.abs(x.v - p.v) < 0.005));
        if (OLD.length) h += '<div class="sqo"><b>今天出现过</b> ' + OLD.slice(-8).map((x) => '<span class="' + x.s + '">' + (x.s === "s" ? "卖" : "接") + f2(x.v) + "</span>" + (x.hit ? '<b class="ok">✓' + hmT(x.hit) + "</b>" : '<i>没到</i>')).join(" · ") + "</div>";
        h += '<details class="sqn"><summary>口径与到价记录</summary>✓ = 今天分时收盘价到过这个价(卖≥/接≤)的时刻; ×几 = 几种算法落在同一价(0.2%内), 不是概率, 没回测; 斐波按当天高低画, 出新高/新低会变</details>';
      }
      if (h !== seqSig) { seqSig = h; el.innerHTML = h; }
      /* 五日分时/BOLL晚到时，主动让做T顶部重取一次自身簇；own()不回读做T，不会循环。 */
      try { const fr = document.getElementById("zuotJL"), zw = fr && fr.contentWindow; if (zw && typeof zw.__ztBandRefresh === "function") zw.__ztBandRefresh(); } catch (e) { }
    }
    $("seq").addEventListener("click", (e) => {
      const b = e.target.closest && e.target.closest("[data-sq]"); if (!b) return; const k = b.getAttribute("data-sq");
      try { if (k === "tog") { seqOpen = !seqOpen; localStorage.setItem("jl5d_seq_open", seqOpen ? "1" : "0"); } else { seqMode = k; localStorage.setItem("jl5d_seq_mode", k); } } catch (er) { }
      seqSig = ""; seqRender();
    });
    /* 独立DDX副图：与作战屏的DDX20/MA10同式，仅使用日期匹配的分钟资金。
       五日时间轴保留；接口只给一天，其他日期留空，不拿日级数据补分钟。 */
    let ddxOn = localStorage.getItem("jl5d_ddx") !== "0";
    let DD = {ticket:0, key:"", rows:[], series:[], at:0, busy:false, message:"等待分时数据"};
    function ddxReset() { DD = {ticket:DD.ticket + 1, key:"", rows:[], series:[], at:0, busy:false, message:"等待分时数据"}; ddxDraw(); }
    function ddxPrepare() {
      if (!S) return;
      const L = S.days[S.days.length - 1];
      DD.series = card5DdxCalcJL(DD.rows, S.ddxPts[L.date] || []);
    }
    async function ddxUpdate() {
      if (!ddxOn || !S) return;
      const L = S.days[S.days.length - 1], key = S.code + "|" + L.date;
      if (DD.key !== key) { ddxReset(); DD.key = key; }
      if (DD.busy || Date.now() - DD.at < 30000) { ddxPrepare(); ddxDraw(); return; }
      const ticket = ++DD.ticket;
      DD.busy = true; DD.message = DD.rows.length ? "" : "分钟资金加载中…"; ddxDraw();
      const q = "/api/qt/stock/fflow/kline/get?secid=" + emSec(S.code) + "&lmt=0&klt=1&fields1=f1,f2,f3,f7&fields2=f51,f52,f53,f54,f55,f56" + EMUT;
      const parse = data => {
        const rows = data && data.data && data.data.klines;
        if (!rows || !rows.length) throw Error("分钟资金暂缺");
        const matched = rows.map(row => {
          const a = String(row).split(","), date = a[0].slice(0,10).replace(/-/g,""), hm = a[0].slice(11,16).replace(":","");
          return {date, hm, main:a[1] != null && a[1] !== "" && Number.isFinite(+a[1]) ? +a[1] : null};
        }).filter(r => r.date === L.date);
        if (!matched.length) throw Error("资金日期与主图不匹配");
        return matched;
      };
      try {
        const rows = await emJP("https://push2.eastmoney.com" + q).then(parse).catch(() => emJP("https://push2his.eastmoney.com" + q).then(parse));
        if (ticket !== DD.ticket || DD.key !== key) return;
        DD.rows = rows; DD.message = ""; ddxPrepare();
      } catch(e) { if (ticket === DD.ticket) DD.message = DD.rows.length ? "更新未成功 · 保留上次数据" : e.message || "分钟资金暂缺"; }
      finally { if (ticket === DD.ticket) { DD.busy = false; DD.at = Date.now(); ddxDraw(); } }
    }
    function ddxDraw() {
      const cv = $("ddxCv"), read = $("ddxRead"); if (!cv) return;
      $("ddx").hidden = !ddxOn;
      if (!ddxOn) return;
      const W = $("box").clientWidth || 330, H = 86, ratio = Math.max(2, devicePixelRatio || 1);
      if (cv.width !== Math.round(W * ratio) || cv.height !== Math.round(H * ratio)) { cv.width = Math.round(W * ratio); cv.height = Math.round(H * ratio); }
      const x = cv.getContext("2d"); x.setTransform(ratio,0,0,ratio,0,0); x.clearRect(0,0,W,H);
      read.textContent = DD.message || "暂无可见分钟资金";
      if (!S || !SC) return;
      const L = S.days[S.days.length - 1], by = new Map(DD.series.map(r => [r.hm,r]));
      const vis = S.P.slice(view.a,view.b).map(p => ({p,r:S.days[p.di].date === L.date ? by.get(p.t) : null}));
      let max = 0.1, maxD = 1;
      vis.forEach(({r}) => { if (r) { if (r.v != null) max = Math.max(max,Math.abs(r.v)); if (r.ma != null) max = Math.max(max,Math.abs(r.ma)); if (r.d != null) maxD = Math.max(maxD,Math.abs(r.d)); } });
      const mid = 43, Y = v => mid - v / max * 34, bw = Math.max(0.6, Math.min(6,G.pw / SC.n * .75));
      x.strokeStyle = "#ffffff38"; x.lineWidth = .6; x.setLineDash([2,3]); line(x, G.l, mid, G.l + G.pw, mid); x.setLineDash([]);
      vis.forEach(({p,r}) => { if (!r || r.d == null) return; const h = r.d / maxD * 25; x.fillStyle = r.d >= 0 ? "#ff697055" : "#28e5a455"; x.fillRect(SC.X(p.g)-bw/2,mid-Math.max(0,h),bw,Math.abs(h)); });
      [ ["v","#ffe16b"], ["ma","#f5faff"] ].forEach(([k,col]) => {
        x.beginPath(); x.strokeStyle = col; x.lineWidth = 1; let prev = null;
        vis.forEach(({p,r}) => { if (!r || r[k] == null) { prev = null; return; } const xx = SC.X(p.g), yy = Y(r[k]); if (prev && p.g === prev.g + 1 && idx(p.t) - idx(prev.t) <= 1) x.lineTo(xx,yy); else x.moveTo(xx,yy); prev = p; }); x.stroke();
      });
      x.font = "400 9px -apple-system,sans-serif"; x.fillStyle = "#f4f8ff"; x.textAlign = "right";
      x.fillText("+" + max.toFixed(2) + "%",W-2,10); x.fillText("−" + max.toFixed(2) + "%",W-2,82);
      let active = null;
      if (cross) {
        const g = Math.max(view.a,Math.min(view.b-1,Math.round(view.a+(cross.x-G.l)/G.pw*SC.n-.5)));
        active = vis.find(q => q.p.g === g);
        x.strokeStyle = "#ffffffb0"; x.setLineDash([3,3]); line(x,SC.X(g),0,SC.X(g),H); x.setLineDash([]);
      } else active = vis.slice().reverse().find(q => q.r);
      if (active && active.r) {
        const r = active.r, val = v => v == null ? "—" : (v >= 0 ? "+" : "") + v.toFixed(2) + "%";
        read.textContent = L.date.slice(4,6) + "-" + L.date.slice(6) + " " + hmT(r.hm) + " · " + val(r.v) + " / " + val(r.ma) + (r.n < 20 ? " · " + r.n + "/20预热" : "") + (DD.message ? " · " + DD.message : "");
        if (r.v == null && !DD.message) read.textContent += " · 成交额或分钟资金缺数";
      }
    }
    $("ddxTog").classList.toggle("on",ddxOn); $("ddxTog").setAttribute("aria-pressed",String(ddxOn));
    $("ddxTog").onclick = () => { ddxOn = !ddxOn; try { localStorage.setItem("jl5d_ddx",ddxOn ? "1" : "0"); } catch(e) {} $("ddxTog").classList.toggle("on",ddxOn); $("ddxTog").setAttribute("aria-pressed",String(ddxOn)); ddxDraw(); if (ddxOn) ddxUpdate(); };
    const dc = $("ddxCv");
    dc.addEventListener("pointermove",e => {
      if (!S || !SC || (e.pointerType !== "mouse" && !e.buttons)) return;
      const r = dc.getBoundingClientRect(), px = (e.clientX-r.left) * G.W/r.width;
      const g = Math.max(view.a,Math.min(view.b-1,Math.round(view.a+(px-G.l)/G.pw*SC.n-.5)));
      cross = {x:px,y:SC.Y(S.P[g].p)}; reqO();
    });
    ["pointerleave","pointerup","pointercancel"].forEach(t => dc.addEventListener(t,() => { cross = null; reqO(); }));

    function setFib(on) { fibMode = on; $("fib").classList.toggle("on", on); $("fib").setAttribute("aria-pressed", String(on)); }
    $("fib").onclick = () => setFib(!fibMode);
    $("auto").classList.toggle("on", autoOn);
    $("mk").classList.toggle("on", mkOn);
    function toolStates() { [ ["auto", autoOn], ["mk", mkOn] ].forEach(([k,v]) => $(k).setAttribute("aria-pressed", String(v))); }
    toolStates();
    $("mk").onclick = () => { mkOn = !mkOn; try { localStorage.setItem("jl5d_mk", mkOn ? "1" : "0"); } catch (e) { } $("mk").classList.toggle("on", mkOn); toolStates(); reqB(); };
    $("auto").onclick = () => { autoOn = !autoOn; try { localStorage.setItem("jl5d_auto", autoOn ? "1" : "0"); } catch (e) { } $("auto").classList.toggle("on", autoOn); toolStates(); if (S) { if (autoOn) bollGet(S.code); head._k = ""; head(); reqB(); } };
    $("del").onclick = () => { if (!FIB.length) return; FIB.splice(fibSel >= 0 ? fibSel : FIB.length - 1, 1); fibSel = -1; fibSave(); reqB(); };
    $("clr").onclick = () => { if (!FIB.length || !confirm("清空这只股票的全部斐波画线？")) return; FIB = []; fibSel = -1; fibSave(); reqB(); };
    function zoomTo(a, b, k, cx) { const n = b - a, m = Math.max(60, Math.min(S.P.length, Math.round(n * k))), f = Math.max(0, Math.min(1, (cx - G.l) / G.pw)), c = a + n * f; setView(Math.round(c - m * f), Math.round(c - m * f) + m); }
    function setView(a, b) { const n = b - a; if (a < 0) { a = 0; b = n; } if (b > S.P.length) { b = S.P.length; a = b - n; } if (a === view.a && b === view.b) return; view = { a: Math.max(0, a), b }; reqB(); }
    $("rst").onclick = () => { if (S) { view = { a: 0, b: S.P.length }; reqB(); } };
    const resize = () => { BR = null; if (S && ROOT.offsetParent && $("box").clientWidth !== G.W) { size(); reqB(); } };
    addEventListener("resize", resize);
    if (typeof ResizeObserver !== "undefined") new ResizeObserver(resize).observe(box);
    return {
      set(c, n, live) {
        if (live && live.p > 0) LIVE = { code: pf(c), p: +live.p, at: live.at };   /* 11-24 实时价 */
        if (c === code) {
          if (LIVE && !loading && liveApply()) { head._k = ""; head(); drawBase(); drawOv(); }
          if (n && n !== NAME) { NAME = n; head._k = ""; head(); }
          resize();
          if (!S && !loading && Date.now() >= retryAt) load();
          if (S && JSON.stringify(tierSB()) !== sbSig) reqB();
          if (S) seqRender();   /* 做T独有档也会变；seqSig 保证没变不重排DOM */
          return;
        }
        ++loadTicket; loading = false; retryAt = 0;
        ddxReset();
        code = c; NAME = n || c; S = null; SC = null; cross = null; fibDraft = null; FIB = []; pd = null; pinch = null; pts.clear(); BR = null; setFib(false);
        $("nm").textContent = NAME; $("cd").textContent = code; $("px").textContent = "—"; $("pc").textContent = "";
        ["base", "ov"].forEach((id) => { const cv = $(id); cv.getContext("2d").clearRect(0, 0, cv.width, cv.height); });
        $("seq").innerHTML = ""; seqSig = "";
        $("info").textContent = "五日分时加载中…";
        load();
      },
      tick() { if (!code || loading || pd || fibMode || fibDraft || Date.now() < retryAt) return; load(!!S); },
      own(c) {
        c = String(c || "").replace(/\D/g, "");
        if (c !== code || !S || !S.days.length) return null;
        const q = seqLevels(true); if (!q) return null;
        const L = S.days[S.days.length - 1]; let log = [];
        try {
          const all = JSON.parse(localStorage.getItem("jl5d_seq_log_v1") || "{}"), o = all && all[c];
          if (o && o.d === L.date && Array.isArray(o.L)) log = o.L;
        } catch (e) { }
        const same = (a, b) => a && b && a.s === b.side && Math.abs(+a.v - +b.v) < 0.005;
        const today = log.filter(z => z && +z.v > 0).map(z => ({ v: +z.v, sc: 1, lab: "今日已出现", side: z.s, t0: z.t0 || "", hit: z.hit || "", done: !!z.hit, routeDay: "today" }));
        const raw = seqPath(q, seqMode), routeDay = q.done ? "tomorrow" : "today";
        const path = raw.map(z => {
          const h = q.done ? null : today.find(x => same(x, z));
          return { v: z.v, sc: z.sc, lab: z.lab, side: z.side, t0: h ? h.t0 : "", hit: h ? h.hit : "", done: !!(h && h.hit), routeDay };
        });
        return { code: c, P: q.P, done: q.done, atr: q.atr,
          cl: q.cl.map(z => ({ v: z.v, sc: z.sc, lab: z.lab })), path, today };
      }
    };
  }
  window.JLCard5D = {
    show(code, name, live) { try { code = String(code || "").replace(/\D/g, ""); if (!code || !mount()) return; api.set(code, name, live); } catch (e) { if (window.console) console.warn("[card5d]", e); } },
    /* 给做T面板的只读自身簇：真正的 own 在 boot 闭包内，外层只委托。 */
    own(c) {
      try { return api && typeof api.own === "function" ? api.own(c) : null; }
      catch (e) { return null; }
    }
  };
})();
