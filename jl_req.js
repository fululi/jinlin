/* jl_req.js v4(文件内容; 引用 ?v=4) — 统一请求层 (jl-req1c)
 * 必须是页面第一个脚本: 在入口处拦截所有发往 东财/腾讯 的 JSONP(<script src>) 与 fetch, 现有调用点一行不改:
 *   ① 按主机限速排队(最小间隔+并发上限)
 *   ② 熔断: 同主机连续失败 FAILN 次 → 打开 COOL 毫秒, 期间有备口就改走备口(池轮转, 见 altOf), 没备口就立刻判失败(调用方马上走自己的兜底, 不再干等超时/不再狂打)
 *      冷却到点放 1 个探路请求(半开), 成功即恢复
 *   ③ 排队期间调用方已放弃(JSONP 回调函数已删) → 不再发
 *   ④ 统计: window.jlReq.stats(), 每日汇总落 jl_req_day_v1(留30天)
 * 新代码用 jlReq.jsonp(url,{ttl,timeout}) / jlReq.json(url,{ttl}): 带同 URL 并发去重 + 短缓存
 * jl-req1c 11-12: 当日东财 push2 边缘大面积抖动(push2/push2delay/push2his 时通时断, trafficmanager 轮换出口),
 *   原备口只有 push2↔push2delay 一条, 两头一起挂就全天拉不到数据 → 板块资金/急拉/出逃/退潮提醒全哑。
 *   实测 1.push2 / 2.push2 / 1.push2his / 2.push2his 与主站同服务同数据(数字前缀口), 故备口改为按池轮转(每次取下一个, 备口自身熔断照记)。
 *   上线: index.html 引用本文件 ?v=2→3 (v1 备口逻辑还原 = 本文件 altOf 还原成 v1 的 push2↔push2delay 互换)。
 * 回滚: 删 index.html <head> 里引用本文件的一行即可(拦截全部失效, 行为回到原样)
 * v4 12-03 用户「板块强度链接更准时不被封 / 不能拖累作战屏」: 作战屏/K线表/做T面板是首页里的 iframe, 原来不走这里,
 *   东财按整台手机限流, 首页这边看不到它们在报错还照打 → 一起被封. 现在子页面在 <head> 第一行引本文件并带 data-src:
 *   子页面的请求「只登记不排队」: 立刻原样发出(不等队、不快速判失败、不换备口——push2delay 是延时口, 作战屏不能用),
 *   只把 在途数/成败 记进首页这一份 → 首页/板块强度排队时给它们让名额, 它们连错就让首页这边熔断停打.
 *   子页面单独打开(没有首页)或首页还是旧版 v3 → 什么都不拦, 和原来一样. 统计 jl_req_day_v1 每主机多记 hi / n_zp·n_ks·n_zt.
 * v6 12-04: __jlLate 迟到响应标记——卡死保护(12s)还名额后才回来的响应不再记成败(迟到失败曾冤判熔断), 只 window.__jlLate 计数 + 每接口 st.late + 每日 late。
 */
(function () {
  /* v4 子页面模式(见文件头) */
  var ME = document.currentScript, SRC = ME && ME.getAttribute ? ME.getAttribute('data-src') : '';
  if (SRC) {
    var P = null;
    try { var w = window; while (w.parent && w.parent !== w) { w = w.parent; if (w.jlReq && w.jlReq._hi) { P = w.jlReq; break; } } } catch (e) { }
    if (!P || window.__jlReqChild) return;
    window.__jlReqChild = SRC;
    var cA = Node.prototype.appendChild, cI = Node.prototype.insertBefore, cF = window.fetch && window.fetch.bind(window);
    var tag = function (el) {
      if (!el || el.tagName !== 'SCRIPT' || el._jlq || !el.src || !P._want(el.src)) return;
      el._jlq = 1;
      var t = P._hi(el.src, SRC), fin = function (ok, why) { el.removeEventListener('load', onL); el.removeEventListener('error', onE); P._done(t, ok, why); };
      var onL = function () { fin(true); }, onE = function () { fin(false, 'script error'); };
      el.addEventListener('load', onL); el.addEventListener('error', onE);
    };
    Node.prototype.appendChild = function (el) { try { tag(el); } catch (e) { } return cA.call(this, el); };
    Node.prototype.insertBefore = function (el, ref) { try { tag(el); } catch (e) { } return cI.call(this, el, ref); };
    if (cF) window.fetch = function (input, init) {
      var url = typeof input === 'string' ? input : input && input.url, t = null, t0 = Date.now();
      try { if (url && P._want(url)) t = P._hi(url, SRC); } catch (e) { }
      var p = cF(input, init);
      if (t) p.then(function (r) { P._done(t, r.ok, r.ok ? '' : 'HTTP ' + r.status); },
        function (e) { var ab = e && (e.name === 'AbortError' || e.name === 'TimeoutError'); P._done(t, ab && Date.now() - t0 < 6000 ? null : false, String(e && e.message || e)); });   /* 自己取消的不算主机失败(同 jl-req1b) */
      return p;
    };
    return;
  }
  if (window.jlReq) return;
  var FAILN = 4, COOL = 60000, STALL = 12000, DAYK = 'jl_req_day_v1';
  var RULES = [
    { re: /(^|\.)eastmoney\.com$/, gap: 100, conc: 4 },
    { re: /(^|\.)(gtimg\.cn|qq\.com)$/, gap: 40, conc: 6 }
  ];
  var H = {}; /* host → 限速队列 {gap,conc,act,last,q:[]} */
  var B = {}; /* 主机+接口路径 → 熔断 {fail,openUntil,probe,lastErr,st:{ok,err,fast,alt,drop}} —— 同主机不同接口分开熔断(腾讯 fqkline 坏不连累 mkline) */
  function hostOf(u) { try { return new URL(u, location.href).hostname; } catch (e) { return ''; } }
  function ruleOf(h) { for (var i = 0; i < RULES.length; i++) if (RULES[i].re.test(h)) return RULES[i]; return null; }
  function S(h) {
    var r = ruleOf(h); if (!r) return null;
    return H[h] || (H[h] = { h: h, gap: r.gap, conc: r.conc, act: 0, last: 0, q: [] });
  }
  function keyOf(u) { try { var x = new URL(u, location.href); return x.hostname + x.pathname; } catch (e) { return ''; } }
  function K(u) {
    var k = keyOf(u); if (!k || !ruleOf(k.split('/')[0])) return null;
    return B[k] || (B[k] = { k: k, h: k.split('/')[0], fail: 0, openUntil: 0, probe: false, lastErr: '', st: { ok: 0, err: 0, fast: 0, alt: 0, drop: 0 } });
  }
  var ALTQ = 0; /* 11-12 备口轮转指针: 每次取池中下一个, 避免反复撞同一个坏口 */
  function altOf(u) {
    var x, h, pool; try { x = new URL(u, location.href); } catch (e) { return null; }
    h = x.hostname;
    /* 11-12 jl-req1c: 数字前缀口(1./2.push2, 1./2.push2his)与主站同服务同数据, push2delay 是延时口放最后 */
    if (h === 'push2.eastmoney.com') pool = ['1.push2.eastmoney.com', '2.push2.eastmoney.com', 'push2delay.eastmoney.com'];
    else if (h === 'push2delay.eastmoney.com') pool = ['push2.eastmoney.com', '1.push2.eastmoney.com', '2.push2.eastmoney.com'];
    else if (h === '1.push2.eastmoney.com' || h === '2.push2.eastmoney.com') pool = ['push2.eastmoney.com', 'push2delay.eastmoney.com'];
    else if (h === 'push2his.eastmoney.com') pool = ['1.push2his.eastmoney.com', '2.push2his.eastmoney.com', 'push2delay.eastmoney.com'];
    else if (h === '1.push2his.eastmoney.com' || h === '2.push2his.eastmoney.com') pool = ['push2his.eastmoney.com', 'push2delay.eastmoney.com'];
    else return null;
    x.hostname = pool[ALTQ++ % pool.length];
    return x.href;
  }
  function isOpen(s) { return s.openUntil > Date.now(); }
  function result(s, ok, why) {
    if (!s) return;
    if (ok) { s.st.ok++; s.fail = 0; s.openUntil = 0; s.probe = false; }
    else {
      s.st.err++; s.fail++; s.lastErr = why || 'err';
      if (s.fail >= FAILN || s.probe || s.openUntil) { s.openUntil = Date.now() + COOL; s.fail = 0; s.probe = false; } /* 探路失败或熔断期间(备口/放行前已在途)失败 → 重新冷却 */
    }
    bump(s.h, ok ? 'ok' : 'err');
  }
  /* 决定一个请求怎么走: {go:url} 放行(可能是备口) / {fail:true} 熔断无备口 */
  function route(url) {
    var s = K(url);
    if (!s) return { go: url, s: null };
    if (!s.openUntil) return { go: url, s: s };
    if (!isOpen(s) && !s.probe) { s.probe = true; return { go: url, s: s }; } /* 冷却到点: 只放这一个探路, 其余照熔断处理直到它回来 */
    var a = altOf(url), sa = a && K(a);
    if (sa && !isOpen(sa)) { s.st.alt++; bump(s.h, 'alt'); return { go: a, s: sa }; }
    s.st.fast++; bump(s.h, 'fast');
    return { fail: true, s: s };
  }
  /* 按主机排队 */
  function enqueue(host, job) {
    var s = S(host);
    if (!s) { job(function () { }); return; }
    s.q.push(job); pump(s);
  }
  function pump(s) {
    while (s.q.length && s.act < s.conc) {
      var wait = s.last + s.gap - Date.now();
      if (wait > 0) { if (!s.tm) s.tm = setTimeout(function () { s.tm = 0; pump(s); }, wait); return; }
      var job = s.q.shift(); s.act++; s.last = Date.now();
      var done = false, rel = function () { if (done) return; done = true; s.act--; pump(s); };
      setTimeout(rel, STALL); /* 卡死保护 */
      try { job(rel); } catch (e) { rel(); }
    }
  }

  /* ---------- 拦截 <script src> ---------- */
  var oAppend = Node.prototype.appendChild, oInsert = Node.prototype.insertBefore;
  function cbName(src) { var m = /[?&](?:cb|callback|jsonp)=([A-Za-z_$][\w$]*)/.exec(src); return m ? m[1] : ''; }
  function fireErr(el) { setTimeout(function () { try { el.dispatchEvent(new Event('error')); } catch (e) { } }, 0); }
  function manage(parent, el, ref) {
    var src = el.src, host = hostOf(src);
    el._jlq = 1;
    enqueue(host, function (rel) {
      var cb = cbName(src);
      if (cb && typeof window[cb] !== 'function') { var s0 = K(src); s0.st.drop++; bump(host, 'drop'); rel(); return; } /* 调用方已放弃 */
      var r = route(src);
      if (r.fail) { rel(); fireErr(el); return; }
      if (r.go !== src) el.src = r.go;
      var t0 = Date.now();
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
      try { ref ? oInsert.call(parent, el, ref) : oAppend.call(parent, el); } catch (e) { fin(false, 'append'); }
    });
    return el;
  }
  function want(el) { return el && el.tagName === 'SCRIPT' && !el._jlq && el.src && S(hostOf(el.src)); }
  Node.prototype.appendChild = function (el) { return want(el) ? manage(this, el, null) : oAppend.call(this, el); };
  Node.prototype.insertBefore = function (el, ref) { return want(el) ? manage(this, el, ref || null) : oInsert.call(this, el, ref); };

  /* ---------- 拦截 fetch ---------- */
  var oFetch = window.fetch && window.fetch.bind(window);
  if (oFetch) window.fetch = function (input, init) {
    var url = typeof input === 'string' ? input : input && input.url;
    if (!url || !S(hostOf(url))) return oFetch(input, init);
    return new Promise(function (res, rej) {
      enqueue(hostOf(url), function (rel) {
        var r = route(url);
        if (r.fail) { rel(); rej(new TypeError('jlReq熔断: ' + hostOf(url) + ' 暂停到 ' + new Date(r.s.openUntil).toTimeString().slice(0, 8))); return; }
        var arg = r.go !== url ? r.go : input;
        /* 11-09 jl-req1b: 调用方自己的超时(AbortSignal)在排队时就到点了 → 不发、不算主机失败。原来排队一挤, 腾讯 mkline 被自己的超时记成"连败4次"→整条路径熔断60秒, 首页大盘IV显示"jlReq熔断" */
        var sig = init && init.signal, t0 = Date.now();
        if (sig && sig.aborted) { if (r.s && r.s.probe) r.s.probe = false; rel(); rej(sig.reason || new DOMException('aborted', 'AbortError')); return; }
        oFetch(arg, init).then(function (resp) { result(r.s, resp.ok, resp.ok ? '' : 'HTTP ' + resp.status); rel(); res(resp); },
          function (e) { var ab = e && (e.name === 'AbortError' || e.name === 'TimeoutError') || sig && sig.aborted; if (ab && Date.now() - t0 < 6000) { if (r.s && r.s.probe) r.s.probe = false; rel(); rej(e); return; } /* 真发出去后挂满6秒以上才算主机慢 */ result(r.s, false, String(e && e.message || e)); rel(); rej(e); });
      });
    });
  };

  /* ---------- v4 子页面请求: 只登记不排队 ---------- */
  function hiStart(url, src) {
    var s = S(hostOf(url)); if (!s) return null;
    var t = { s: s, b: K(url), done: false };
    s.act++; s.last = Date.now(); bump(s.h, 'hi'); if (src) bump(s.h, 'n_' + src);
    t.tm = setTimeout(function () { hiDone(t, null); }, STALL);   /* 卡死保护: 只还名额, 不记成败 */
    return t;
  }
  function hiDone(t, ok, why) {
    if (!t || t.done) return; t.done = true; clearTimeout(t.tm); t.s.act--;
    if (ok === true || ok === false) result(t.b, ok, why);
    pump(t.s);
  }

  /* ---------- 每日统计 ---------- */
  var day = null, dirty = false;
  function td() { return new Date().toLocaleDateString('sv-SE'); }
  function bump(h, k) {
    try {
      if (!day) { day = JSON.parse(localStorage.getItem(DAYK) || '{}') || {}; }
      var d = day[td()] = day[td()] || {}, x = d[h] = d[h] || {};
      x[k] = (x[k] || 0) + 1; dirty = true;
    } catch (e) { }
  }
  setInterval(function () {
    try {
      var now = Date.now();
      Object.keys(cache || {}).forEach(function (k) { var c = cache[k]; if (!c || now - c.t > Math.max(15 * 60e3, c.ttl || 0)) delete cache[k]; }); /* 12-04: 缓存只留有效期内/最长15分钟 */
    } catch (eC) {}
    if (!dirty) return; dirty = false;
    try { var ks = Object.keys(day).sort(); while (ks.length > 30) delete day[ks.shift()]; localStorage.setItem(DAYK, JSON.stringify(day)); } catch (e) { }
  }, 30000);

  /* ---------- 给新代码用的接口 ---------- */
  var cache = {}, inflight = {}, seq = 0;
  function cached(key, ttl) { var c = cache[key]; return c && Date.now() - c.t < ttl ? c.v : undefined; }
  function jsonp(url, o) {
    o = o || {};
    var ttl = o.ttl || 0, key = url, hit = ttl ? cached(key, ttl) : undefined;
    if (hit !== undefined) return Promise.resolve(hit);
    if (inflight[key]) return inflight[key];
    var p = new Promise(function (res, rej) {
      var cb = 'jlq' + Date.now().toString(36) + (++seq), el = document.createElement('script'), t;
      function clean(keepLate) { clearTimeout(t); try { if (keepLate) { window[cb] = function () {}; setTimeout(function () { try { delete window[cb]; } catch (eLate) { window[cb] = undefined; } }, 6e4); } else delete window[cb]; } catch (e) { window[cb] = undefined; } if (el.parentNode) el.parentNode.removeChild(el); }
      window[cb] = function (d) { clean(false); res(d); };
      el.onerror = function () { clean(true); rej(new Error('neterr')); };
      t = setTimeout(function () { clean(true); rej(new Error('timeout')); }, o.timeout || 9000);
      el.src = url + (url.indexOf('?') >= 0 ? '&' : '?') + (o.cbKey || 'cb') + '=' + cb;
      document.head.appendChild(el);
    }).then(function (v) { delete inflight[key]; if (ttl) cache[key] = { t: Date.now(), v: v, ttl: ttl }; return v; }, function (e) { delete inflight[key]; throw e; });
    return (inflight[key] = p);
  }
  function json(url, o) {
    o = o || {};
    var ttl = o.ttl || 0, hit = ttl ? cached(url, ttl) : undefined;
    if (hit !== undefined) return Promise.resolve(hit);
    if (inflight[url]) return inflight[url];
    var p = window.fetch(url, { cache: 'no-store' }).then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
      .then(function (v) { delete inflight[url]; if (ttl) cache[url] = { t: Date.now(), v: v, ttl: ttl }; return v; }, function (e) { delete inflight[url]; throw e; });
    return (inflight[url] = p);
  }
  function stats() { /* 按主机汇总; open=该主机下正在熔断的接口数, opened=[接口路径] */
    var o = {};
    Object.keys(H).forEach(function (h) { o[h] = { queue: H[h].q.length, act: H[h].act, ok: 0, err: 0, fast: 0, alt: 0, drop: 0, open: 0, opened: [], lastErr: '' }; });
    Object.keys(B).forEach(function (k) {
      var b = B[k], x = o[b.h] = o[b.h] || { queue: 0, act: 0, ok: 0, err: 0, fast: 0, alt: 0, drop: 0, open: 0, opened: [], lastErr: '' };
      ['ok', 'err', 'fast', 'alt', 'drop'].forEach(function (n) { x[n] += b.st[n]; });
      if (isOpen(b)) { x.open++; x.opened.push(k.slice(b.h.length)); }
      if (b.lastErr) x.lastErr = b.lastErr;
    });
    return o;
  }
  /* isOpen(主机) = 该主机下有任一接口在熔断; isOpen(完整URL) = 这个接口在熔断 */
  function anyOpen(q) { if (/^https?:/.test(q)) { var b = B[keyOf(q)]; return !!(b && isOpen(b)); } return Object.keys(B).some(function (k) { return B[k].h === q && isOpen(B[k]); }); }
  window.jlReq = { jsonp: jsonp, json: json, stats: stats, isOpen: anyOpen, _cfg: { FAILN: FAILN, COOL: COOL }, _hi: hiStart, _done: hiDone, _want: function (u) { return !!S(hostOf(u)); } };
})();
