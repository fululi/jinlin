/* 用法：本文件完整替换父页面加载的 jl_reso.js，勿与旧引擎重复加载。
 * stats() 保留旧均匀随机对照。stats2() 只汇总 cv=3（同侧距离匹配）的前瞻样本。
 * 今日价位仍由原 ATR / 昨高低 / 五日 / 缺口 / 斐波计算。
 */
(function () {
  var KEY = 'jl_reso_log_v1', KEEP = 60, MERGE = 0.2, NEAR = 0.003, TOUCH = 0.05;
  var NAME = { atr: 'ATR', prevHL: '昨高低', hl5: '五日高低', gap: '缺口', fib: '斐波' };
  var alerted = {};

  function exchangeClock() { return new Date(Date.now() + 8 * 3600000); }
  function today() { return exchangeClock().toISOString().slice(0, 10); }
  function mins() { var d = exchangeClock(); return d.getUTCHours() * 60 + d.getUTCMinutes(); }
  function tradingDay(date) {
    var cal = window.__jlTradingCalJL || (window.JL1166 && window.JL1166._t && window.JL1166._t.calOf);
    if (cal) return cal(date);
    var wd = new Date(date + 'T00:00:00Z').getUTCDay();
    return wd === 0 || wd === 6 ? false : null;
  }
  function previousSession(date) {
    var d = new Date(date + 'T00:00:00Z');
    for (var i = 0; i < 30; i++) {
      d.setUTCDate(d.getUTCDate() - 1);
      var key = d.toISOString().slice(0, 10), open = tradingDay(key);
      if (open === true) return key;
      if (open == null) return '';
    }
    return '';
  }
  function validBar(b) {
    return b && [b.o, b.h, b.l, b.c].every(function (v) { return Number.isFinite(v) && v > 0; }) &&
      b.h >= Math.max(b.o, b.c) && b.l <= Math.min(b.o, b.c);
  }
  function verifiedClose(b, inp) {
    if (!validBar(b) || !inp || !(inp.cur > 0) || Math.abs(b.c / inp.cur - 1) > 0.003) return false;
    return b.src === '实时收盘OHLC' || inp.closeConfirmed === true ||
      (String(inp.quoteAt || '').replace(/\D/g, '').slice(0, 8) === day(b.t).replace(/-/g, '') &&
       String(inp.quoteAt).replace(/\D/g, '').slice(8, 12) >= '1500');
  }
  function day(t) {
    var d = String(t).replace(/\D/g, '').slice(0, 8);
    return d.length === 8 ? d.slice(0,4)+'-'+d.slice(4,6)+'-'+d.slice(6) : '';
  }
  function f2(v) { return Number(v).toFixed(2); }
  function load() { try { return JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e) { return {}; } }
  function save(L) {
    try {
      var ks = Object.keys(L).sort();
      while (ks.length > KEEP) delete L[ks.shift()];
      localStorage.setItem(KEY, JSON.stringify(L));
    } catch (e) { }
  }

  function atr5(bars) {
    if (bars.length < 6) return 0;
    var tr = [];
    for (var i = 1; i < bars.length; i++) {
      var b = bars[i], pc = bars[i - 1].c;
      tr.push(Math.max(b.h - b.l, Math.abs(b.h - pc), Math.abs(b.l - pc)));
    }
    var a = 0, k;
    for (k = 0; k < 5; k++) a += tr[k];
    a /= 5;
    for (k = 5; k < tr.length; k++) a = (a * 4 + tr[k]) / 5;
    return a;
  }

  function cluster(cands, atr, minSrc) {
    var gap = MERGE * atr, s = cands.slice().sort(function (a, b) { return a.p - b.p; }), gs = [];
    s.forEach(function (c) {
      var g = gs[gs.length - 1];
      if (g && c.p - g.mean <= gap) {
        g.items.push(c);
        g.mean = g.items.reduce(function (t, x) { return t + x.p; }, 0) / g.items.length;
      } else gs.push({ items: [c], mean: c.p });
    });
    return gs.map(function (g) {
      var seen = {}, srcs = [];
      g.items.forEach(function (x) { if (!seen[x.src]) { seen[x.src] = 1; srcs.push(x.src); } });
      return { p: +g.mean.toFixed(2), n: srcs.length, srcs: srcs, hit: 0 };
    }).filter(function (x) { return x.n >= minSrc; });
  }

  function rng(seed) {
    var h = 0, i;
    for (i = 0; i < seed.length; i++) h = (h * 31 + seed.charCodeAt(i)) >>> 0;
    return function () { h = (h * 1664525 + 1013904223) >>> 0; return h / 4294967296; };
  }

  function touched(p, hi, lo, atr) { return lo <= p + TOUCH * atr && hi >= p - TOUCH * atr; }

  function inputFor(code) {
    var parentInput = window.jlResoInputJL && window.jlResoInputJL(code);
    try {
      var frame = document.getElementById('jlZpFrameJL'), w = frame && frame.contentWindow;
      if (!w || !w.STK || !w.LIVE || w.RPL) return parentInput;
      var stock = w.STK, live = w.LIVE;
      if ((stock.rc || (stock.idx ? live.sym : stock.code)) !== code) return parentInput;
      var stamp = String(live.ts || ''), sd = stamp.slice(0, 8);
      if (sd !== today().replace(/-/g, '') || sd !== live.sessDate || !(live.last > 0)) return parentInput;
      var inp = Object.assign({}, parentInput), bars = inp.bars || [];
      var board = live.hist && live.hist.day || [];
      if (board.length >= 8 && (!bars.length || bars.length < 8 ||
          day(board[board.length-1].t) > day(bars[bars.length-1].t))) bars = board;
      inp.bars = bars; inp.cur = live.last;
      if (live.pc > 0) inp.prev = live.pc;
      var bar = { t:today(), o:live.open, h:live.hi, l:live.lo, c:live.last };
      if (stamp.slice(8,12) >= '1500' && validBar(bar)) {
        bar.src = '实时收盘OHLC';
        inp.bars = bars.filter(function (b) { return day(b.t) < bar.t; }).concat(bar);
      }
      if (validBar(bar)) inp.liveBar = bar;
      return inp;
    } catch (error) { return parentInput; }
  }

  function build(code, upTo, nxt) { /* upTo='YYYY-MM-DD': 只用该日(含)及之前的日K, 给 jl_trule 盘后生成次日计划用; 不传=原行为(今天之前) */
    var inp = inputFor(code);
    if (!inp || !inp.bars) return null;
    var t = upTo || today(), bars = inp.bars.filter(function (b) { return upTo ? day(b.t) <= upTo : day(b.t) < t; });
    if (bars.length < 8) return null;
    var last = bars[bars.length - 1], atr = atr5(bars);
    if (!(atr > 0)) return null;
    var lastAll = day(inp.bars[inp.bars.length - 1].t), hist = !!upTo && lastAll > upTo; /* hist=过去某天的截面: 斐波/缺口/ATR带只有当前值, 不能当历史真值, 一律不用 */
    var ck = inp.prev > 0 && !hist && day(last.t) < today(); /* 今日报价反推的昨收只能核对"今天之前最后一根" */
    var c = [];
    var band = (!hist && !nxt && inp.atrBand) || { up: last.c + atr, dn: last.c - atr };   /* 11-16: 算明日时不用今天的台账带 */
    c.push({ p: band.up, src: 'atr' }, { p: band.dn, src: 'atr' });
    c.push({ p: last.h, src: 'prevHL' }, { p: last.l, src: 'prevHL' });
    var w = bars.slice(-5, -1); /* 昨天之前4日: 否则昨天恰是五日高时会自己凑出"两重" */
    if (w.length) {
      c.push({ p: Math.max.apply(null, w.map(function (b) { return b.h; })), src: 'hl5' });
      c.push({ p: Math.min.apply(null, w.map(function (b) { return b.l; })), src: 'hl5' });
    }
    (hist ? [] : (inp.gaps || [])).forEach(function (p) { if (p > 0) c.push({ p: p, src: 'gap' }); });
    if (!hist) try {
      var F = window.jlFibLvJL ? window.jlFibLvJL(code) : null;
      if (F && F.lv) F.lv.forEach(function (l) { if (l.v > 0) c.push({ p: l.v, src: 'fib' }); });
    } catch (e) { }
    c = c.filter(function (x) { return x.p > 0 && isFinite(x.p); });
    var allLevels = cluster(c, atr, 1); // 次日计划候选位：允许单来源
    var levels = cluster(c, atr, 2);
    var r = rng(t + code), ctrl = [];
    levels.forEach(function (x) {
      for (var k = 0; k < 3; k++) {
        var price = last.c + (x.p - last.c) * (0.85 + 0.30 * r());
        var rounded = +price.toFixed(2);
        if (!(rounded > 0) || Math.sign(rounded - last.c) !== Math.sign(x.p - last.c)) rounded = x.p;
        ctrl.push({ p: rounded, hit: 0 });
      }
    });
    var stamp = exchangeClock().toISOString(), expected = !upTo && previousSession(t);
    var oldDay = expected && day(last.t) !== expected;
    return {
      cv: 3, createdAt: Date.now(), prospective: !upTo && mins() < 555,
      at: stamp.slice(11, 16),
      pc: last.c, pd: day(last.t), atr: +atr.toFixed(3), levels: levels, allLevels: allLevels, ctrl: ctrl, final: 0,
      chk: ck ? 1 : 0, hist: hist,
      stale: oldDay ? '日K基准应为' + expected + '，当前为' + day(last.t) :
        ck && Math.abs(last.c - inp.prev) / inp.prev > 0.003 ? '日K停在' + day(last.t).slice(5) + '(收' + f2(last.c) + ')，今日昨收' + f2(inp.prev) : ''
    };
  }

  /* 11-16 用户「收盘就该给明天的」: 今天收完(15:00 后, 或周末/节假日) 且日K最后一根 = 最近交易日、收盘≈现价 → 用含这一天的日K算「明日共振」.
     只显示: 不进台账(jl_reso_log_v1 照旧记当天的碰没碰到), 不发 jlreso:near 提醒 */
  function next(code) {
    try {
      var inp = inputFor(code); if (!inp || !inp.bars || !inp.bars.length) return null;
      var t = today(), lb = inp.bars[inp.bars.length - 1], ld = day(lb.t);
      if (ld === t) {
        if (mins() < 900 || !verifiedClose(lb, inp)) return null;
      } else {
        if (tradingDay(t) !== false) return null;
        if (ld !== previousSession(t) || !validBar(lb)) return null;
      }
      var e = build(code, ld, 1); if (!e) return null;
      e.next = 1; e.chk = 1; e.stale = ''; return e;
    } catch (er) { return null; }
  }
  function ensure(code) {
    if (tradingDay(today()) === false) return null;
    var L = load(), t = today();
    var old = L[t] && L[t][code];
    if (old && (old.final || (old.chk && !old.stale))) return old;
    var e = build(code);
    if (!e) return old || null;
    if (old && !e.chk) return old; /* 还核对不了(报价未到今日), 先留旧的 */
    // 竞价前已冻结的档位，报价到达后只核对昨收；盘中新出现的来源不倒填。
    if (old && old.cv === 3 && old.prospective && old.pd === e.pd && old.pc === e.pc && e.chk && !e.stale) {
      old.chk = 1; old.stale = ''; e = old;
    }
    L[t] = L[t] || {};
    L[t][code] = e;
    save(L);
    return e;
  }

  /* 用今天日K的高低更新"是否碰到"(碰到只增不减); 15:10后定稿 */
  function settle(code) {
    var L = load(), t = today(), e = L[t] && L[t][code];
    if (!e || e.final) return e;
    var inp = inputFor(code);
    var tb = inp && inp.bars && inp.bars.filter(function (b) { return day(b.t) === t; }).pop();
    if (!verifiedClose(tb, inp) && inp && validBar(inp.liveBar)) tb = inp.liveBar;
    if (!validBar(tb)) return e;
    var verified = e.chk && !e.stale && e.pd === previousSession(t) &&
      inp.prev > 0 && Math.abs(e.pc / inp.prev - 1) <= 0.003;
    var closing = mins() >= 910 && verified && verifiedClose(tb, inp);
    function update(x) {
      var hit = touched(x.p, tb.h, tb.l, e.atr);
      x.hit = closing ? +hit : +(x.hit || hit);
      if (x.hit) x.hold = +(x.p >= e.pc ? tb.c < x.p : tb.c > x.p);
      else delete x.hold;
    }
    e.levels.forEach(update); e.ctrl.forEach(update);
    if (closing) e.final = 1;
    save(L);
    return e;
  }

  function stats() {
    var L = load(), n = 0, a = 0, ah = 0, b = 0, bh = 0, days = {};
    Object.keys(L).forEach(function (d) {
      Object.keys(L[d]).forEach(function (c) {
        var e = L[d][c];
        if (!e.final || e.stale || e.cv >= 2) return;
        days[d] = 1;
        e.levels.forEach(function (x) { a++; ah += x.hit; });
        e.ctrl.forEach(function (x) { b++; bh += x.hit; });
        n++;
      });
    });
    return {
      days: Object.keys(days).length, cards: n,
      real: a ? ah / a : null, ctrl: b ? bh / b : null, realN: a, ctrlN: b
    };
  }

  function stats2() {
    var ledger = load(), days = new Set(), cards = 0;
    function group() { return { n: 0, hit: 0, hold: 0 }; }
    var real = group(), strong = group(), ctrl = group();
    function count(g, x) { g.n++; if (x.hit) { g.hit++; if (x.hold) g.hold++; } }
    function rates(g) {
      g.hitRate = g.n ? g.hit / g.n : null;
      g.holdRate = g.hit ? g.hold / g.hit : null;
      return g;
    }
    Object.keys(ledger).forEach(function (d) {
      Object.values(ledger[d]).forEach(function (e) {
        if (e.cv !== 3 || !e.final || !e.chk || e.stale || !e.prospective || !e.levels.length) return;
        days.add(d); cards++;
        e.levels.forEach(function (x) { count(real, x); if (x.n >= 3) count(strong, x); });
        e.ctrl.forEach(function (x) { count(ctrl, x); });
      });
    });
    return { cv: 3, days: days.size, cards: cards, real: rates(real), strong: rates(strong), ctrl: rates(ctrl) };
  }

  var CSS = '.jlReso{padding:6px 2px;font-size:12px;color:#eef9fc}.jlReso h4{margin:0 0 6px;font-size:12px;font-weight:700}' +
    '.jlReso .rw{display:flex;align-items:baseline;gap:8px;padding:3px 6px;border-left:3px solid #8a96a8;margin:2px 0;border-radius:4px}' +
    '.jlReso .rw.s{border-color:#ffd21f}.jlReso .rw b{font-size:14px;font-variant-numeric:tabular-nums}.jlReso .rw.s b{color:#ffd21f}' +
    '.jlReso .rw small{opacity:.75;font-size:10.5px}.jlReso .rw.hit{opacity:.55}' +
    '.jlReso .cur{display:flex;align-items:center;gap:6px;margin:4px 0}.jlReso .cur i{width:9px;height:9px;border-radius:50%;background:#fff;box-shadow:0 0 6px #fff}' +
    '.jlReso .cur span{flex:1;height:1px;background:#ffffff40}.jlReso .rw.near{animation:jlResoBlink 1s ease-in-out infinite!important /* 11-12: 全局animation:none省电规则误杀提醒闪→白名单 */}' +
    '@keyframes jlResoBlink{50%{background:#ffd21f33}}.jlReso .ft{opacity:.6;font-size:10px;margin-top:4px}';

  function render(host, code) {
    if (!host) return;
    if (!document.getElementById('jlResoCss')) {
      var st = document.createElement('style'); st.id = 'jlResoCss'; st.textContent = CSS; document.head.appendChild(st);
    }
    var e = ensure(code) && settle(code), nx = next(code); if (nx) e = nx;   /* 11-16: 收盘后显示明日 */
    var inp = inputFor(code);
    var cur = inp && Number(inp.cur) || 0;
    if (!e || !e.levels.length) {
      host.innerHTML = '<div class="jlReso"><h4>' + (nx ? '明日共振位' : '今日共振位') + '</h4><div class="ft">' + (e ? '今天没有两种以上来源重合的价位' : '数据不足或休市') + '</div></div>';
      return;
    }
    var up = e.levels.filter(function (x) { return x.p > cur; }).slice(0, 3).reverse();
    var dn = e.levels.filter(function (x) { return x.p <= cur; }).slice(-3).reverse();
    var t = today();
    function row(x) {
      var near = cur > 0 && Math.abs(cur - x.p) / x.p < NEAR;
      if (near && !nx && e.chk && !e.stale) {
        var k = t + code + x.p;
        /* 11-17 用户截图「这个bug 怎么还是这样」: 19:15 已收盘还弹「共振位 20.31×2」, 16:29 又一次 —— 原防重 alerted 只在页面内存, 重开/刷新就清零重报; 也没看是不是盘中.
           改: 只在交易时段(工作日 9:30–11:30 / 13:00–15:00)发; 防重存 localStorage(jl_reso_near_v1, 同源各页共用, 重开不丢), 每位每天一次. 只管提醒发不发, 共振价算法不动 */
        var hm = tradingDay(t) === false ? 0 : Math.floor(mins() / 60) * 100 + mins() % 60;
        var inSess = (hm >= 930 && hm <= 1130) || (hm >= 1300 && hm <= 1500);
        var sent = {}; try { sent = JSON.parse(localStorage.getItem('jl_reso_near_v1') || '{}') || {}; } catch (e0) { }
        if (inSess && !alerted[k] && !sent[k]) {
          alerted[k] = 1; sent[k] = t;
          try { Object.keys(sent).forEach(function (z) { if (sent[z] !== t) delete sent[z]; }); localStorage.setItem('jl_reso_near_v1', JSON.stringify(sent)); } catch (e1) { }
          try { window.dispatchEvent(new CustomEvent('jlreso:near', { detail: { code: code, p: x.p, n: x.n, srcs: x.srcs } })); } catch (er) { }
        }
      }
      return '<div class="rw' + (x.n >= 3 ? ' s' : '') + (x.hit ? ' hit' : '') + (near ? ' near' : '') + '"><b>' + f2(x.p) + ' ×' + x.n + '</b><small>' +
        x.srcs.map(function (s) { return NAME[s]; }).join('·') + (x.hit ? ' · 已碰' : '') + '</small></div>';
    }
    host.innerHTML = '<div class="jlReso"><h4>' + (nx ? '明日共振位 <small style="opacity:.7;font-weight:400">按 ' + e.pd.slice(5) + ' 收盘</small>' : '今日共振位') + '</h4>' + up.map(row).join('') +
      '<div class="cur"><i></i><span></span><b>' + (cur ? f2(cur) : '—') + '</b></div>' + dn.map(row).join('') +
      '<div class="ft">昨收 ' + f2(e.pc) + ' · ATR5 ' + f2(e.atr) + ' · ' + e.at + ' 算' + (e.stale ? '<br><span style="color:#ff9f43">⚠ 过时：' + e.stale + '，等日K更新后自动重算，不进台账统计</span>' : '') + '</div></div>';
  }

  window.JLReso = { compute: build, next: next, ensure: ensure, settle: settle, render: render, stats: stats, stats2: stats2, previousSession: previousSession, _load: load };
})();

/* 独立卡片: 持仓页底部"今日共振位", 每只持仓一个折叠块, 30秒刷新 */
(function () {
  function list() { try { return window.jlResoCodesJL ? window.jlResoCodesJL() : []; } catch (e) { return []; } }
  function mount() {
    var holds = document.getElementById('holds');
    if (!holds || !window.JLReso) return;
    var card = document.getElementById('jlResoCardJL');
    if (!card) {
      card = document.createElement('section');
      card.className = 'glass'; card.id = 'jlResoCardJL'; card.style.display = 'none'; /* jl-qtyfix: 持仓页不显示(用户已删), 共振位/次日计划只在做T作战屏看; 卡留着隐藏 → 台账和次日计划照常在后台算 */
      var sp = holds.querySelector('.smallPrint');
      if (sp) holds.insertBefore(card, sp); else holds.appendChild(card);
    }
    var ls = list();
    if (!ls.length) { card.innerHTML = '<h3>今日共振位</h3><div style="opacity:.6;font-size:12px">暂无持仓数据</div>'; card._sig = ''; return; }
    var sig = ls.map(function (x) { return x.code; }).join();
    if (card._sig !== sig) {
      card._sig = sig;
      card.innerHTML = '<h3>今日共振位<small>ATR·昨高低·五日·缺口·斐波</small></h3>' + ls.map(function (x, i) {
        return '<details' + (i === 0 ? ' open' : '') + '><summary style="font-weight:700;font-size:13px;margin:6px 0">' + x.name + '</summary><div data-jr="' + x.code + '"></div></details>';
      }).join('');
    }
    card.querySelectorAll('[data-jr]').forEach(function (h) { try { window.JLReso.render(h, h.getAttribute('data-jr')); } catch (e) { } });
  }
  setTimeout(mount, 3000); setTimeout(mount, 10000); setInterval(mount, 30000);
})();
