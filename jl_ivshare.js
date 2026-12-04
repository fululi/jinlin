/* jl_ivshare.js v1 (2026-12-04) —— IV 缺口只读共享：零请求、零写入、不跨票。
   优先读当前窗口/同源 parent 的 JLGapIV 内存；独立页回退同票 localStorage 缓存。 */
(function () {
  "use strict";
  function digits(x) { return String(x == null ? "" : x).replace(/\D/g, ""); }
  function read(code, day) {
    code = digits(code).slice(-6);
    var expect = digits(day).slice(0, 8);
    if (!/^\d{6}$/.test(code) || !expect) return null;
    function valid(R, at, source) {
      if (!R || !Array.isArray(R.grp)) return null;
      var rc = digits(R.code).slice(-6), rd = digits(R.today).slice(0, 8);
      if ((rc && rc !== code) || rd !== expect) return null;
      at = +at || 0;
      return { R: R, at: at, source: source, stale: source === "cache" || !at || Date.now() - at > 120000 };
    }
    try {
      var st = window.JLGapIV && window.JLGapIV._st && window.JLGapIV._st[code];
      var hit = st && valid(st.R, st.at, "memory");
      if (hit) return hit;
    } catch (e) { }
    try {
      if (window.parent && window.parent !== window) {
        var ps = window.parent.JLGapIV && window.parent.JLGapIV._st && window.parent.JLGapIV._st[code];
        var ph = ps && valid(ps.R, ps.at, "parent");
        if (ph) return ph;
      }
    } catch (e2) { }
    try {
      var c = JSON.parse(localStorage.getItem("jl_gapR_" + code) || "null");
      var ch = c && valid(c.R, c.at, "cache");
      if (ch) return ch;
    } catch (e3) { }
    return null;
  }
  window.JLIVShare = { read: read };
})();
