/* jl_atr_band.js v1(文件内容; 引用 ?v=1) — 日级 S2/S1/B1/B2 共享算法 (12-04 Z2)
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
