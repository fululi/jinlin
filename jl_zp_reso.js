/* 周期共振 · 已收线确认。作战屏在原有全部脚本之后、首次轮询之前以普通 script 加载本文件一次。
 * 复用原 zpZzCalc、hmMin、zzBucketJL 和三屏样式；实时行情为北京时间、K线标签为结束时间。
 * 15分优先用已收原生K，缺时以三根完整5分K合成。趋势和紫柱提供行情观察。
 * 1205 方向口径改为 EMA13/EMA26 上下关系（12-04 回测验证的口径）；「贴线」只做提示，不再把方向判成待确认。
 * 1205b v4 接入: 结论词对齐五档(多/空/分歧——板块未验证不升「强」); 共振条5格=日/15分/5分亮方向色, 板块/资金画虚线不计分(非概率);
 *   板块/资金两行只读首页 jlLinkInputJL / jlFlowLightsJL(零新增请求); 资金按 12-05 吸筹检验定为展示路(相对优势稳定、绝对收益≈0、非反转信号); 新增风险/动作行。
 * 1205c 视觉重做(只改皮): 指标徽章化(RSO/MACD/紫柱/20日/波段=灰标签+带色值)、共振条加日/15分/5分/板块/资金刻度、
 * 1205d 提亮版: 1205c 结构原样保留, 只修灰色小字——全部字号>=10px、白字透明度>=.78, 次级文字亮白(.8+), 明亮清晰。
 * 1205e 清新版: 按用户定调撤大撤粗——结论词/共振位数值回 13px、方向箭头回 24px、非概率行去粗, 次级文字统一 10px 常规亮白(基准=「今日共振位」行)。
 * 1205f 终版: 整体再提亮(.88~.96); 删「做T参考·不入中波段结论」行; 「已测:相对优势·非反转」改蓝色信息框+ⓘ悬停说明;
 * 1205g 去重复: 市场灯补「两市主力 占成交%」(同源 jlLinkInputJL().mf.ratio)——顶部「市场/板块」格随后撤掉, 信息不丢。
 * 1205h 紧凑版: 保留 1205g 数据项, 删共振位说明行; 板块/资金各一行、风险+动作一行; 说明移入折叠依据。
 * 1205i 苹果字体版: 1205h 结构不动; 全卡 Apple 无衬线栈, 数字/箭头取消等宽字体, 13px 档收至 11–12px, 字重只用 500/600。
 *   「刚转弱/刚转强」等说明行加方向色三角(弱=绿▼/强=红▲)。今日/明日共振位行(用户点名基准)保留。
 *   结论区/三周期卡/板块资金/风险动作分区配色、风险动作独立横条; 全部文案、数据入口、方向口径、转向提醒不动。
 */
function zzClockJL(ms) {
  return new Date(ms + 8 * 3600000).toISOString().slice(0, 16).replace(/\D/g, '');
}
function zzQuoteJL() {
  var stamp = String(LIVE.ts || '').slice(0, 12), wall = zzClockJL(Date.now());
  var age = hmMin(+wall.slice(8)) - hmMin(+stamp.slice(8));
  var same = /^\d{8}(?:[01]\d|2[0-3])[0-5]\d$/.test(stamp) && stamp.slice(0, 8) === LIVE.sessDate;
  return { stamp: stamp, wall: wall, same: same, fresh: same && stamp.slice(0, 8) === wall.slice(0, 8) && age >= 0 && age <= 3 };
}

// 原生15分末根在收线前取得时，即使墙钟此后越过收线，也要等新的一批数据。
var zzReceivedJL = new WeakMap();
if (typeof liveSlowApply === 'function' && !liveSlowApply.zzStamped) {
  var zzApplySlowJL = liveSlowApply;
  liveSlowApply = function (got, sym) {
    if (got) ['m15', 'day'].forEach(function (key) {
      if (Array.isArray(got[key])) zzReceivedJL.set(got[key], Date.now());
    });
    return zzApplySlowJL.apply(this, arguments);
  };
  liveSlowApply.zzStamped = true;
}

function zzClosedJL(rows, per, cutoff, received) {
  var map = new Map(), receipt = received ? zzClockJL(received) : '';
  if (!cutoff || !rows) return [];
  rows.forEach(function (b) {
    if (!b || ![b.o,b.h,b.l,b.c].every(function (v) { return Number.isFinite(v) && v > 0; }) ||
        b.h < Math.max(b.o,b.c) || b.l > Math.min(b.o,b.c)) return;
    var digits = dg(b.t), t = per === 0 ? digits.slice(0,8) + '1500' : digits.slice(0,12);
    if (t.length !== 12 || t > cutoff || (receipt && t > receipt)) return;
    var hm = +t.slice(8), minute = hmMin(hm);
    if (per && (hm % 100 >= 60 || minute % per || !((hm > 930 && hm <= 1130) || (hm > 1300 && hm <= 1500)))) return;
    map.set(t, { t:t, o:b.o, h:b.h, l:b.l, c:b.c });
  });
  var lastInFeed = rows.length && rows[rows.length-1];
  if (lastInFeed) {
    var last = dg(lastInFeed.t);
    var end = per === 0 ? last.slice(0,8)+'1500' : last.slice(0,12);
    if (end.slice(0,8) === cutoff.slice(0,8) && (!receipt || receipt < end)) map.delete(end);
  }
  return Array.from(map.values()).sort(function (a,b) { return a.t.localeCompare(b.t); });
}
function zzBarsJL(per, cutoff) {
  var q = zzQuoteJL(), hist = LIVE.hist || {};
  cutoff = cutoff || (q.same && q.stamp <= q.wall ? q.stamp : '');
  var m5 = zzClosedJL(hist.m5,5,cutoff,LIVE.m5At);
  if (per === 5) return m5;
  var nativeBars = zzClosedJL(hist.m15,15,cutoff,zzReceivedJL.get(hist.m15));
  var merged = new Map(nativeBars.map(function (b) { return [b.t,b]; }));
  for (var i=2; i<m5.length; i++) {
    var last = m5[i], mid=m5[i-1], first=m5[i-2], hm=+last.t.slice(8);
    if (last.t.slice(0,8)!==first.t.slice(0,8) || zzBucketJL(hm)!==hm || merged.has(last.t)) continue;
    if (hmMin(hm)-hmMin(+mid.t.slice(8))!==5 || hmMin(hm)-hmMin(+first.t.slice(8))!==10) continue;
    merged.set(last.t,{t:last.t,o:first.o,c:last.c,h:Math.max(first.h,mid.h,last.h),l:Math.min(first.l,mid.l,last.l)});
  }
  return Array.from(merged.values()).sort(function (a,b) { return a.t.localeCompare(b.t); });
}

// 方向 = EMA13 在 EMA26 之上为多、之下为空（12-04 回测口径：日+15分同向 夏普 1.00/0.28）。
// 1205 实测(600105+603986, 2020-02~2026-12)：再加「收盘位置 / EMA13斜率 / 差≥0.2ATR / 两根确认」任一层，
// 待确认占比升到 19%~44%、日15同向从 53% 掉到 18~38%，同向开关的夏普都下降，所以不再叠加。
// spread = (EMA13-EMA26)/ATR14 只用于展示；thin = 贴线（两线间距或收盘离EMA13不到0.1%），方向照给，卡上用空心三角提醒。
function zzTrendJL(bars) {
  if (bars.length < 27) return {ready:false,dir:0,spread:null,thin:false};
  var fast=bars[0].c, slow=fast, atr=0, prev=bars[0];
  for (var i=1;i<bars.length;i++) {
    var b=bars[i], tr=Math.max(b.h-b.l,Math.abs(b.h-prev.c),Math.abs(b.l-prev.c));
    atr=i<=14?atr+tr/14:(13*atr+tr)/14;
    fast+=(b.c-fast)*2/14; slow+=(b.c-slow)*2/27;
    prev=b;
  }
  var spread=atr>0?(fast-slow)/atr:0, last=prev.c;
  var thin=Math.min(Math.abs(fast-slow)/slow,Math.abs(last-fast)/fast)<0.001;
  return {ready:true,dir:fast>slow?1:fast<slow?-1:0,spread:spread,thin:thin};
}
function zzResoStateJL(day,m15,m5) {
  if (![day,m15,m5].every(function(x){return x.ready;})) return '等待周期数据';
  if (!day.dir || !m15.dir) return '趋势待确认';
  if (day.dir!==m15.dir) return '日线与15分分歧';
  if (day.dir===m5.dir) return day.dir>0?'三周期上行确认':'三周期下行确认';
  if (!m5.dir) return '日线与15分同向 · 等5分确认';
  return day.dir>0?'上行趋势 · 5分回调':'下行趋势 · 5分反弹';
}
function zzReadMapJL(key) {
  try { var o=JSON.parse(localStorage.getItem(key)||'{}'); return o && typeof o==='object' && !Array.isArray(o)?o:{}; }
  catch(e) { return {}; }
}
function zzArchiveJL(event) {
  var key = STK.code + '|' + LIVE.sessDate, all = zzReadMapJL('jl_reso_live_v1');
  var rows = new Map(), mem = window.__resoLiveJL;
  [Array.isArray(all[key]) ? all[key] : [], mem && mem.k === key ? mem : []].forEach(function (list) {
    list.forEach(function (row) { if (row && row.id) rows.set(row.id, row); });
  });
  // 已经响过时保留当时的行情与触发价，只补充同一时刻迟到的一档。
  var old = rows.get(event.id);
  [5, 15].forEach(function (per) {
    var previousId = 'zz' + per + '|' + STK.code + '|' + event.barAt;
    if (!old) old = rows.get(previousId);
    rows.delete(previousId);
  });
  if (old) {
    rows.set(event.id, Object.assign({}, event, {
      hm: old.hm, p: old.p, barPrice: old.barPrice || event.barPrice
    }));
  } else {
    rows.set(event.id, event);
  }
  var keep = Array.from(rows.values()).sort(function (a, b) { return +a.hm - +b.hm; }).slice(-24);
  keep.k = key;
  window.__resoLiveJL = keep;
  all[key] = keep;
  try { localStorage.setItem('jl_reso_live_v1', JSON.stringify(all)); } catch (e) {}
}

function zzHHMMJL(stamp) {
  return stamp.slice(8, 10) + ':' + stamp.slice(10, 12);
}
function zzExpectedJL(per, stamp, sameSession) {
  var minute = Math.min(900, hmMin(+stamp.slice(8)));
  if (minute < 570) return '';
  var open = minute >= 780 ? 780 : 570;
  if (minute >= 690 && minute < 780) minute = 690;
  var end = open + Math.floor((minute - open) / per) * per;
  if (end === open) {
    if (sameSession || open === 570) return '';
    end = 690;
  }
  return stamp.slice(0, 8) + String(minHm(end)).padStart(4, '0');
}
function zzPurpleJL(per, at, bars) {
  var expected = zzExpectedJL(per, at, true);
  var history = bars.filter(function (b) { return b.t <= at; });
  var n = history.length - 1, last = history[n];
  if (!window.zpZzCalc || !expected || n < 130 || last.t !== expected) return null;
  var purple = zpZzCalc(history).purple;
  return { bar: last, on: purple[n] === 2, entered: purple[n] === 2 && purple[n-1] !== 2 };
}
function zzPeerJL(per, at, bars) {
  var peer = per === 5 ? 15 : 5;
  var state = zzPurpleJL(peer, at, bars || zzBarsJL(peer, at));
  if (!state) return peer + '分待确认';
  return state.on ? '5/15分双紫' : peer + '分未同紫';
}

var zzSeenDayJL = '', zzSeenIdsJL = new Set();
function zzAlertJL() {
  if (RPL || !STK.code || LIVE.idx || !(LIVE.last > 0) || !window.zpZzCalc) return;
  var q = zzQuoteJL(), hm = +q.wall.slice(8), wallMinute = hmMin(hm);
  if (!q.fresh || !((hm >= 930 && hm <= 1135) || (hm >= 1300 && hm <= 1505))) return;
  if (zzSeenDayJL !== LIVE.sessDate) {
    zzSeenDayJL = LIVE.sessDate;
    zzSeenIdsJL.clear();
  }
  var seen = zzReadMapJL('jl_zz_seen_v1'), bars = {}, byTime = new Map();
  var prefix = 'zz|' + STK.code + '|';
  [5, 15].forEach(function (per) { bars[per] = zzBarsJL(per, q.stamp); });
  [5, 15].forEach(function (per) {
    var expected = zzExpectedJL(per, q.stamp, true);
    var id = 'zz' + per + '|' + STK.code + '|' + expected;
    if (!expected || zzSeenIdsJL.has(id) || seen[id]) return;
    var age = wallMinute - hmMin(+expected.slice(8));
    if (age < 0 || age > per + 3) return;
    var state = zzPurpleJL(per, q.stamp, bars[per]);
    if (!state || !state.entered) return;
    zzSeenIdsJL.add(id);
    seen[id] = LIVE.sessDate;
    if (!byTime.has(expected)) byTime.set(expected, {});
    byTime.get(expected)[per] = state;
  });
  /* 1205 转向提醒: 只认「刚收线那根」, 当天同一事件只报一次(与紫柱共用 jl_zz_seen_v1). 5分只在卡上显示不提醒. */
  try {
    var turn = function (kind, at, txt) {
      var id = prefix + kind + '|' + at; if (zzSeenIdsJL.has(id) || seen[id]) return;
      zzSeenIdsJL.add(id); seen[id] = LIVE.sessDate;
      Object.keys(seen).forEach(function (k) { if (seen[k] !== LIVE.sessDate) delete seen[k]; });
      try { localStorage.setItem('jl_zz_seen_v1', JSON.stringify(seen)); } catch (eS) { }
      (window.__jlSigKeys = window.__jlSigKeys || []).push({ id: id, lbl: '转向', txt: txt, sub: '转向信号' });
      if (window.JLAlertCore) { try { JLAlertCore.adapter(id, '转向', txt); } catch (eA) { } }
    };
    var B15 = bars[15], n15 = B15.length, exp15 = zzExpectedJL(15, q.stamp, true), age15 = exp15 ? wallMinute - hmMin(+exp15.slice(8)) : -1;
    if (n15 > 27 && exp15 && B15[n15 - 1].t === exp15 && age15 >= 0 && age15 <= 18) {
      var dNow = zzTrendJL(B15).dir, dPrev = zzTrendJL(B15.slice(0, n15 - 1)).dir;
      if (dNow && dPrev === -dNow) turn('d15', exp15, '15分' + (dNow > 0 ? '转多' : '转空') + ' · ' + zzHHMMJL(exp15) + ' 收 ' + B15[n15 - 1].c.toFixed(2));
      if (typeof zpZzCalc === 'function' && typeof zzDown === 'function' && typeof zzUp === 'function') {
        var Z15 = zpZzCalc(B15), zi = n15 - 1;
        if (zzDown(Z15, zi)) turn('zd', exp15, '共振到顶回落 · ' + zzHHMMJL(exp15) + '（紫区后 M1 下穿 M2）');
        if (zzUp(Z15, zi)) turn('zu', exp15, '共振见底回升 · ' + zzHHMMJL(exp15) + '（M1 低位上穿 M2）');
      }
    }
    if (wallMinute >= 900 && wallMinute <= 905) {   /* 日线翻向只在收盘后5分钟内报 */
      var BD = zzClosedJL(LIVE.hist.day, 0, q.stamp, zzReceivedJL.get(LIVE.hist.day)), nD = BD.length;
      if (nD > 27 && BD[nD - 1].t.slice(0, 8) === LIVE.sessDate) {
        var dD = zzTrendJL(BD).dir, dDP = zzTrendJL(BD.slice(0, nD - 1)).dir;
        if (dD && dDP === -dD) turn('dD', BD[nD - 1].t, '日线' + (dD > 0 ? '转多' : '转空') + ' · 收 ' + BD[nD - 1].c.toFixed(2));
      }
    }
  } catch (eTurn) { }
  Array.from(byTime.keys()).sort().forEach(function (at) {
    var group = byTime.get(at);
    var id = prefix + at, sent = zzSeenIdsJL.has(id) || !!seen[id];
    var per = group[5] ? 5 : 15, otherPer = per === 5 ? 15 : 5;
    var otherId = 'zz' + otherPer + '|' + STK.code + '|' + at;
    var both = (group[5] && group[15]) || zzSeenIdsJL.has(otherId) || !!seen[otherId];
    var context = both ? '5/15分双紫' : zzPeerJL(per, at, bars[otherPer]);
    var label = both ? '5/15分共振紫' : per + '分共振紫';
    var bar = group[per].bar, time = zzHHMMJL(at);
    zzArchiveJL({id:id, hm:+q.stamp.slice(8), p:LIVE.last, lbl:'共振紫', src:both ? '5/15分同步收线' : per + '分 · ' + context,
      barAt:at, barPrice:bar.c, dir:1});
    if (sent || (both && !(group[5] && group[15]))) return;
    zzSeenIdsJL.add(id);
    seen[id] = LIVE.sessDate;
    var txt = label + ' ' + time + ' ' + bar.c.toFixed(2) + ' · ' + (both ? '同步收线' : context);
    (window.__jlSigKeys = window.__jlSigKeys || []).push({id:id, lbl:'共振', txt:txt, sub:'共振信号'});
    if (window.JLAlertCore) { try { JLAlertCore.adapter(id, '共振', txt); } catch (e) {} }
  });
  if (byTime.size) {
    Object.keys(seen).forEach(function (id) { if (seen[id] !== LIVE.sessDate) delete seen[id]; });
    try { localStorage.setItem('jl_zz_seen_v1', JSON.stringify(seen)); } catch (e) {}
  }
}

/* WAVE_VIEW_HELPERS */
function zzDirGlyphJL(d) { return d > 0 ? '↑' : d < 0 ? '↓' : '—'; }
function zzDirClassJL(d) { return d > 0 ? 'up' : d < 0 ? 'dn' : 'flat'; }
function zzRsoTextJL(v) { return v === 'hi' ? '高' : v === 'lo' ? '低' : v === 'mid' ? '中' : '—'; }
function zzMacdTextJL(v, ready) { return !ready ? '—' : v > 0 ? '红柱' : v < 0 ? '绿柱' : '零轴'; }
function zzMoneyJL(v) {
  if (!Number.isFinite(v)) return '—';
  return (v > 0 ? '+' : v < 0 ? '−' : '') + (Math.abs(v) >= 1e8 ? (Math.abs(v) / 1e8).toFixed(2) + '亿' : Math.round(Math.abs(v) / 1e4) + '万');
}
function zzWaveSummaryJL(D, TH) {
  var day = +D.day || 0, m15 = +D.m15 || 0, m5 = +D.m5 || 0; TH = TH || {};
  function g(k, d) { return TH[k] && d ? (d > 0 ? '△' : '▽') : zzDirGlyphJL(d); }   // 贴线用空心三角
  var out = {
    glyphs: '日' + g('day', day) + ' · 15' + g('m15', m15) + ' · 5' + g('m5', m5),
    /* 12-13 用户「5↑ 是否箭头还是显示红的」: 每个箭头按自己方向上色(↑红 ↓绿 待定白), 右边结论字仍按结论色 */
    glyphsHtml: [['日', 'day', day], ['15', 'm15', m15], ['5', 'm5', m5]].map(function (x) { return '<span style="color:' + (x[2] > 0 ? '#ff4757' : x[2] < 0 ? '#1ee3a0' : '#fff') + '">' + x[0] + g(x[1], x[2]) + '</span>'; }).join(' · '),
    word: '趋势待确认', status: 'warn', color: '#ffd21f'
  };
  if (!day) out.word = '日线待确认';
  else if (!m15) out.word = '15分待确认';
  else if (day !== m15) out.word = '日与15分分歧';
  else {
    out.status = day > 0 ? 'up' : 'dn';
    out.color = day > 0 ? '#ff4757' : '#1ee3a0';
    var base = day > 0 ? '多' : '空';   /* 板块路未验证通过, 不到「强」; 五档=强多/多/分歧/空/强空 */
    out.word = !m5 ? base + ' · 等5分确认' : m5 === day ? base + ' · 三周期同向' : day > 0 ? base + ' · 5分回调' : base + ' · 5分反弹';
    if (TH.day || TH.m15) out.word += ' · 贴线';
  }
  return out;
}
function zzDayPositionJL(bars, cur) {
  var a = (bars || []).slice(-20).filter(function (b) { return b && +b.h > 0 && +b.l > 0; });
  if (!a.length || !(cur > 0)) return { ok: false };
  var hi = Math.max.apply(null, a.map(function (b) { return +b.h; })), lo = Math.min.apply(null, a.map(function (b) { return +b.l; }));
  if (!(hi > lo)) return { ok: false };
  var raw = (cur - lo) / (hi - lo) * 100, pos = Math.round(Math.max(0, Math.min(100, raw)));
  return { ok: true, hi: hi, lo: lo, pos: pos, zone: pos >= 80 ? '高位' : pos <= 20 ? '低位' : '中位' };
}
function zzMptStyleJL() {
  if (document.getElementById('mptWaveStyleJL')) return;
  var st = document.createElement('style'); st.id = 'mptWaveStyleJL';
  st.textContent = [
    /* 1205c 视觉重做：只改皮不动内容。方向色涨红跌绿不变；指标全部徽章化（标签灰·值带色），结论/共振条/板块资金/风险动作分区。 */
    /* 1205i: 卡片自行管理字体、颜色与不透明度；作战屏旧灰字扫描必须跳过此卡。 */
    '#mptCardJL{font-family:-apple-system,BlinkMacSystemFont,"SF Pro Text","SF Pro Display","PingFang SC","Helvetica Neue",Arial,sans-serif}',
    '#mptCardJL .mpb-wave-verdict{position:relative;margin-top:6px;padding:6px 10px 6px 12px;border:1px solid rgba(255,210,31,.28);border-radius:12px;background:linear-gradient(150deg,rgba(255,210,31,.07),rgba(255,255,255,.03) 45%,rgba(255,255,255,.015));overflow:hidden}',
    '#mptCardJL .mpb-wave-verdict:before{content:\'\';position:absolute;left:0;top:0;bottom:0;width:3px;background:#ffd21f}',
    '#mptCardJL .mpb-wave-verdict.up{border-color:rgba(255,71,87,.45);background:linear-gradient(150deg,rgba(255,71,87,.1),rgba(255,255,255,.02) 55%)}#mptCardJL .mpb-wave-verdict.up:before{background:#ff4757}',
    '#mptCardJL .mpb-wave-verdict.dn{border-color:rgba(30,227,160,.4);background:linear-gradient(150deg,rgba(30,227,160,.09),rgba(255,255,255,.02) 55%)}#mptCardJL .mpb-wave-verdict.dn:before{background:#1ee3a0}',
    '#mptCardJL .mpb-wave-top{display:flex;align-items:center;justify-content:space-between;gap:10px}',
    '#mptCardJL .mpb-wave-top b{font:500 11px/1.2 -apple-system,BlinkMacSystemFont,"SF Pro Text","PingFang SC","Helvetica Neue",Arial,sans-serif;letter-spacing:.5px;white-space:nowrap;opacity:.95}',
    '#mptCardJL .mpb-wave-top strong{font-size:12px;font-weight:500;line-height:1.25;text-align:right;letter-spacing:.5px}',
    '#mptCardJL .mpb-meter-row{display:flex;align-items:center;gap:10px;margin-top:6px}',
    '#mptCardJL .mpb-wave-meter{display:flex;gap:4px;flex:none}',
    '#mptCardJL .mpb-wave-meter .cell{display:flex;flex-direction:column;align-items:center;gap:3px;width:26px}',
    '#mptCardJL .mpb-wave-meter .cell u{text-decoration:none;font-size:10px;line-height:1;color:rgba(255,255,255,.92);letter-spacing:.5px}',
    '#mptCardJL .mpb-wave-meter i{display:block;width:26px;height:5px;border-radius:3px;background:rgba(255,255,255,.14)}',
    '#mptCardJL .mpb-wave-meter i.up{background:#ff4757;box-shadow:0 0 8px rgba(255,71,87,.7)}',
    '#mptCardJL .mpb-wave-meter i.dn{background:#1ee3a0;box-shadow:0 0 8px rgba(30,227,160,.55)}',
    '#mptCardJL .mpb-wave-meter i.pend{background:transparent;border:1px dashed rgba(255,255,255,.35);height:3px}',
    '#mptCardJL .mpb-meter-txt{font-size:10px;line-height:1.5;color:rgba(255,255,255,.92)}',
    '#mptCardJL .mpb-wave-hint{margin-top:4px;font-size:10px;color:rgba(255,255,255,.9);letter-spacing:.3px}',
    /* 三周期卡 */
    '#mptCardJL .mpb-wave-cards{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px;margin-top:6px}',
    '#mptCardJL .mpb-wave-card{position:relative;min-width:0;padding:5px 7px 4px;border:1px solid rgba(255,255,255,.12);border-radius:11px;background:rgba(255,255,255,.03);overflow:hidden}',
    '#mptCardJL .mpb-wave-card:before{content:\'\';position:absolute;left:9px;right:9px;top:0;height:2px;background:rgba(255,255,255,.16);border-radius:0 0 2px 2px}',
    '#mptCardJL .mpb-wave-card.up{border-color:rgba(255,71,87,.4);background:linear-gradient(180deg,rgba(255,71,87,.06),rgba(255,255,255,.02) 60%)}#mptCardJL .mpb-wave-card.up:before{background:#ff4757}',
    '#mptCardJL .mpb-wave-card.dn{border-color:rgba(30,227,160,.36);background:linear-gradient(180deg,rgba(30,227,160,.05),rgba(255,255,255,.02) 60%)}#mptCardJL .mpb-wave-card.dn:before{background:#1ee3a0}',
    '#mptCardJL .mpb-wave-head{display:flex;flex-wrap:wrap;align-items:baseline;gap:1px 5px}#mptCardJL .mpb-wave-head span{flex:none;font-size:10px;letter-spacing:.3px;color:rgba(255,255,255,.92);white-space:nowrap}',
    '#mptCardJL .mpb-wave-head b{display:inline;font:600 12px/1 -apple-system,BlinkMacSystemFont,"SF Pro Text","PingFang SC","Helvetica Neue",Arial,sans-serif;color:#ffd21f}',
    '#mptCardJL .mpb-wave-card.up .mpb-wave-head b{color:#ff4757;text-shadow:0 0 14px rgba(255,71,87,.45)}#mptCardJL .mpb-wave-card.dn .mpb-wave-head b{color:#1ee3a0;text-shadow:0 0 14px rgba(30,227,160,.4)}',
    '#mptCardJL .mpb-wave-head small{flex:none;margin-left:auto;font-size:10px;color:rgba(255,255,255,.88);white-space:nowrap}',
    '#mptCardJL .mpb-wave-body{min-width:0;margin-top:4px}',
    '#mptCardJL .mpb-wave-line{display:flex;flex-wrap:wrap;align-items:center;gap:3px 5px;margin-top:4px;font-size:10px;line-height:1.5;color:rgba(255,255,255,.92)}',
    '#mptCardJL .mpb-wave-line:first-child{margin-top:0}#mptCardJL .mpb-wave-line b{font-weight:500;color:#fff}',
    '#mptCardJL .mpb-wave-line .up{color:#ff4757}#mptCardJL .mpb-wave-line .dn{color:#1ee3a0}#mptCardJL .mpb-wave-line .purple{color:#d98cff}',
    '#mptCardJL .mpb-wave-line .dn,#mptCardJL .mpb-wave-line .up{font-weight:500}',
    /* 指标徽章：灰标签 + 带色值，不再一团白字 */
    '#mptCardJL .chip{display:inline-flex;align-items:center;gap:4px;padding:1px 6px 1px 5px;border-radius:5px;background:rgba(255,255,255,.055);border:1px solid rgba(255,255,255,.09);font-size:10px;line-height:1.6;white-space:nowrap}',
    '#mptCardJL .chip em{font-style:normal;font-size:10px;letter-spacing:.4px;color:rgba(255,255,255,.88)}',
    '#mptCardJL .chip i{font-style:normal;font-weight:500;color:rgba(255,255,255,.96)}',
    '#mptCardJL .chip i.up{color:#ff4757}#mptCardJL .chip i.dn{color:#1ee3a0}#mptCardJL .chip i.purple{color:#d98cff}',
    '#mptCardJL .chip i.hi{color:#ffb020}#mptCardJL .chip i.lo{color:#5ac8fa}',
    '#mptCardJL .chip.on{background:rgba(217,140,255,.1);border-color:rgba(217,140,255,.35)}',
    '#mptCardJL .mpb-wave-agree{font-size:10px;color:rgba(255,255,255,.92)}',
    '#mptCardJL .mpb-wave-agree .up{color:#ff4757;font-weight:500;font-style:normal}#mptCardJL .mpb-wave-agree .dn{color:#1ee3a0;font-weight:500;font-style:normal}',
    /* 共振位 */
    '#mptCardJL .mpb-tref{margin-top:4px;font-size:10px;line-height:1.5;color:rgba(255,255,255,.88)}',
    /* 板块 / 资金 两路 */
    '#mptCardJL .mpb-roads{margin-top:5px;border-top:1px solid rgba(255,255,255,.09);padding:3px 0 0}',
    '#mptCardJL .mpb-road{display:flex;flex-wrap:wrap;align-items:center;gap:2px 7px;font-size:10px;line-height:1.5;color:rgba(255,255,255,.92)}',
    '#mptCardJL .mpb-road+.mpb-road{margin-top:3px}',
    '#mptCardJL .mpb-road>b{flex:none;font-size:10px;font-weight:500;letter-spacing:1px;color:#ffd21f}',
    '#mptCardJL .mpb-road .u{color:#ff4757;font-weight:500;font-style:normal}#mptCardJL .mpb-road .d{color:#1ee3a0;font-weight:500;font-style:normal}',
    '#mptCardJL .mpb-road .tag{flex:none;padding:0 4px;border:1px solid rgba(255,210,31,.4);border-radius:8px;font-size:10px;line-height:1.3;letter-spacing:.2px;color:#ffd21f;white-space:nowrap}',
    '#mptCardJL .mpb-road .tag.g{border-color:rgba(30,227,160,.35);color:#1ee3a0}',
    /* 风险 / 动作 */
    '#mptCardJL .mpb-risk{margin-top:3px;padding:0 0 2px}',
    '#mptCardJL .mpb-risk-row{display:flex;flex-wrap:wrap;align-items:center;gap:2px 7px;font-size:10px;line-height:1.5;color:rgba(255,255,255,.92)}',
    '#mptCardJL .mpb-risk-row>b{flex:none;font-size:10px;font-weight:500;letter-spacing:1px;color:#ffb020}',
    '#mptCardJL .mpb-risk .u{color:#ff4757;font-weight:500;font-style:normal}#mptCardJL .mpb-risk .d{color:#1ee3a0;font-weight:500;font-style:normal}',
    /* 依据折叠 */
    '#mptCardJL .mpb-evidence{margin-top:8px;border-top:1px solid rgba(255,255,255,.09);padding-top:6px}',
    '#mptCardJL .mpb-evidence summary{cursor:pointer;font-size:10px;letter-spacing:.5px;color:rgba(255,255,255,.85);outline:none}',
    '#mptCardJL .mpb-evidence-body{padding-top:6px;font-size:10px;line-height:1.65;color:rgba(255,255,255,.9)}',
    '#mptCardJL .mpb-evidence-body .up{color:#ff4757}#mptCardJL .mpb-evidence-body .dn{color:#1ee3a0}#mptCardJL .mpb-evidence-body b{font-weight:500;color:#fff}#mptCardJL .mpb-evidence-body .mpb-tr{font-size:10px;line-height:1.55;margin-top:5px}',
    '@media(max-width:520px){#mptCardJL .mpb-wave-cards{grid-template-columns:1fr;gap:6px}#mptCardJL .mpb-wave-card{display:grid;grid-template-columns:78px minmax(0,1fr);padding:8px 9px}#mptCardJL .mpb-wave-head{display:block;padding-right:9px;border-right:1px solid rgba(255,255,255,.09)}#mptCardJL .mpb-wave-head b{font-size:12px}#mptCardJL .mpb-wave-body{margin-top:0;padding-left:10px}#mptCardJL .mpb-wave-line{margin-top:3px}#mptCardJL .mpb-wave-top strong{font-size:12px}'
  ].join('\n');
  document.head.appendChild(st);
}
/* WAVE_VIEW_RENDER */
function mptMiniJL() {
  var h = $('mptMiniJL'), tt = $('mptTJL'); if (!h) return;
  try {
    zzMptStyleJL();
    var q = zzQuoteJL(), cur = LIVE.last, hist = LIVE.hist || {};
    if (RPL || !cur || !q.same || q.stamp > q.wall) {
      h.textContent = RPL ? '回放中 · 暂停实盘周期确认' : '等本票行情…';
      if (tt) tt.textContent = ''; return;
    }
    var cutoff = q.stamp, sd = LIVE.sessDate;
    var K = {
      day: zzClosedJL(hist.day, 0, cutoff, zzReceivedJL.get(hist.day)),
      m15: zzBarsJL(15, cutoff), m5: zzBarsJL(5, cutoff),
      m1: zzClosedJL(hist.m1, 1, cutoff, 0)
    };
    function closes(a) { return a.map(function (b) { return +b.c; }); }
    function ema(cs, n) { if (!cs || cs.length < 2) return null; var k = 2 / (n + 1), v = cs[0]; for (var i = 1; i < cs.length; i++) v = cs[i] * k + v * (1 - k); return v; }
    function dirOf(cs) {
      if (!cs || cs.length < 27) return { d: 0, t: false };
      var last = cs[cs.length - 1], e13 = ema(cs, 13), e26 = ema(cs, 26);
      if (!(e13 > 0 && e26 > 0)) return { d: 0, t: false };
      var d = last > e13 && e13 > e26 ? 1 : last < e13 && e13 < e26 ? -1 : 0;
      return { d: d, t: d !== 0 && (Math.abs(last - e13) / e13 < .001 || Math.abs(e13 - e26) / e26 < .001) };
    }
    function macdOf(cs) {
      if (!cs || cs.length < 27) return 0;
      var k12 = 2 / 13, k26 = 2 / 27, k9 = 2 / 10, e12 = cs[0], e26 = cs[0], dea = 0, hist = 0;
      for (var i = 1; i < cs.length; i++) { e12 = cs[i] * k12 + e12 * (1 - k12); e26 = cs[i] * k26 + e26 * (1 - k26); var dif = e12 - e26; dea = dif * k9 + dea * (1 - k9); hist = (dif - dea) * 2; }
      return hist > 0 ? 1 : hist < 0 ? -1 : 0;
    }
    function esc(v) { return String(v == null ? '' : v).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
    function endOf(bars) { return bars.length ? bars[bars.length - 1].t : ''; }
    function barTime(k) { var t = endOf(K[k]); return t ? k === 'day' ? t.slice(4, 6) + '-' + t.slice(6, 8) + ' 收' : zzHHMMJL(t) + ' 收' : '—'; }
    function tag(text, cls) { return '<span class="' + (cls || '') + '">' + esc(text) + '</span>'; }
    function line() { return '<div class="mpb-wave-line">' + Array.prototype.slice.call(arguments).join('') + '</div>'; }
    function chip(label, value, cls, on) { return '<span class="chip' + (on ? ' on' : '') + '"><em>' + esc(label) + '</em><i class="' + (cls || '') + '">' + esc(value) + '</i></span>'; }
    function rsoTag(k) { var v = rso[k]; return chip('RSO', zzRsoTextJL(v), v === 'hi' ? 'hi' : v === 'lo' ? 'lo' : ''); }
    function macdTag(k) { var v = MD[k], ready = K[k].length >= 27; return chip('MACD', zzMacdTextJL(v, ready), !ready ? '' : v > 0 ? 'up' : v < 0 ? 'dn' : ''); }
    function purpleTag(per) {
      var state = null;
      try { state = zzPurpleJL(per, cutoff, K['m' + per]); }
      catch (eP) { window.__mptPurpleError1205i = eP && (eP.stack || eP.message) || String(eP); }
      return chip('紫柱', state ? (state.on ? '在 ' : '无 ') + zzHHMMJL(state.bar.t) : '—', state && state.on ? 'purple' : '', !!(state && state.on));
    }
    function card(k, role, body) {
      var glyph = TH[k] && D[k] ? (D[k] > 0 ? '△' : '▽') : zzDirGlyphJL(D[k]);   // 贴线空心三角：方向成立，但差距不到0.1%
      var thinLine = TH[k] && D[k] ? '<div class="mpb-wave-line"><span class="purple">贴线 · 差不到0.1%，随时翻向</span></div>' : '';
      return '<div class="mpb-wave-card ' + zzDirClassJL(D[k]) + '"><div class="mpb-wave-head"><span>' + role + '</span><b>' + glyph + '</b><small>' + barTime(k) + '</small></div><div class="mpb-wave-body">' + thinLine + body + '</div></div>';
    }

    var states = { day: zzTrendJL(K.day), m15: zzTrendJL(K.m15), m5: zzTrendJL(K.m5), m1: zzTrendJL(K.m1) };
    var D = { day: states.day.dir, m15: states.m15.dir, m5: states.m5.dir, m1: states.m1.dir };
    var TH = { day: states.day.thin, m15: states.m15.thin, m5: states.m5.thin, m1: states.m1.thin };
    var MD = { day: macdOf(closes(K.day)), m15: macdOf(closes(K.m15)), m5: macdOf(closes(K.m5)), m1: macdOf(closes(K.m1)) };
    var RM = null; try { RM = window.zpRsoMultiJL ? window.zpRsoMultiJL() : null; } catch (eRso) { }
    var rso = { day: RM && RM[101], m15: RM && RM[15], m5: RM && RM[5], m1: RM && RM[1] };
    var summary = zzWaveSummaryJL(D, TH);

    var clockMinute = hmMin(+cutoff.slice(8));
    var cal = null; try { cal = window.parent && window.parent.JLReso; } catch (eCal) { }
    var prior = cal && cal.previousSession && cal.previousSession(sd.slice(0, 4) + '-' + sd.slice(4, 6) + '-' + sd.slice(6));
    var expectedDay = clockMinute >= 900 ? sd : String(prior || '').replace(/-/g, '');
    var complete = expectedDay && endOf(K.day).slice(0, 8) === expectedDay && endOf(K.m15) === zzExpectedJL(15, cutoff, false) && endOf(K.m5) === zzExpectedJL(5, cutoff, false);
    var session = +q.wall.slice(8), historical = sd < q.wall.slice(0, 8);
    var closed = clockMinute >= 900 || (clockMinute === 690 && session >= 1130 && session < 1300);
    var usable = complete && (q.fresh || closed) && !(historical && clockMinute < 900);
    if (!usable) {
      summary.word = historical && clockMinute < 900 ? '历史快照不完整' : !q.fresh && !closed ? '行情停更 · 等待确认' : '等待对应周期收线';
      summary.status = 'warn'; summary.color = '#ffd21f';
    }
    var hint = '快照 ' + sd.slice(4, 6) + '-' + sd.slice(6) + ' ' + zzHHMMJL(cutoff) + (closed ? ' · 收线复盘' : ' · 方向按已收线K');

    /* 1205 用户「▼ 却配红字很矛盾」: 方向只看 EMA13/26; MACD/RSO 只描述不投票, 对不上时写清原因 */
    function agreeText(k) {   /* 1205f: 方向三角上色(弱=绿▼ 强=红▲), 返回HTML */
      var tri = function (d) { return d > 0 ? '<i class="up">▲</i>' : d < 0 ? '<i class="dn">▼</i>' : ''; };
      var d = D[k]; if (K[k].length < 27) return 'K线不足27根'; if (!d) return '方向待定';
      var miss = d > 0 && MD[k] <= 0 ? 'MACD还是绿柱' : d < 0 && MD[k] >= 0 ? 'MACD还是红柱' : '';
      if (miss) return tri(d) + ' 刚转' + (d > 0 ? '强' : '弱') + ' · ' + miss;
      if (d > 0 && rso[k] === 'lo') return tri(d) + ' 向上 · RSO低位，属回调位';
      if (d < 0 && rso[k] === 'hi') return tri(d) + ' 向下 · RSO高位，属反抽位';
      return tri(d) + ' 指标一致';
    }
    /* 共振副图的转向点: 到顶回落 = 紫区后 M1 下穿 M2; 见底回升 = M1 在 0 下上穿 M2. 只看最近4根已收K */
    function turnTag() {
      try {
        if (!window.zpZzCalc || K.m15.length < 45 || typeof zzDown !== 'function' || typeof zzUp !== 'function') return '';
        var Z = window.zpZzCalc(K.m15);
        for (var i = K.m15.length - 1; i >= K.m15.length - 4 && i > 0; i--) {
          if (zzDown(Z, i)) return tag('到顶回落 ' + zzHHMMJL(K.m15[i].t), 'dn');
          if (zzUp(Z, i)) return tag('见底回升 ' + zzHHMMJL(K.m15[i].t), 'up');
        }
        return '';
      } catch (eTurn) {
        window.__mptTurnError1205i = eTurn && (eTurn.stack || eTurn.message) || String(eTurn);
        return '';
      }
    }
    var pos = zzDayPositionJL(K.day, cur), Wv = window.__JLWV, okW = !!(Wv && Wv.code === STK.code);
    var dayBody = line(pos.ok ? chip('20日', pos.zone + ' ' + pos.pos + '%', pos.pos >= 80 ? 'hi' : pos.pos <= 20 ? 'lo' : '') : tag('20日位置 —')) +
      line(chip('波段', okW ? Wv.pos ? '持有' : '空仓' : '—'), rsoTag('day'), macdTag('day')) + cockLine('day') + line('<span class="mpb-wave-agree">' + agreeText('day') + '</span>');
    var F = window.__FFCUMJL, okF = !!(F && F.code === STK.code && F.date === sd && Number.isFinite(F.v));
    var fundDir = okF ? F.d > 0 ? 1 : F.d < 0 ? -1 : F.v > 0 ? 1 : F.v < 0 ? -1 : 0 : 0;
    var fundText = okF ? '累计 ' + zzMoneyJL(F.v) + ' · 15分 ' + zzMoneyJL(F.d) : '资金 —';
    /* 12-12 用户「颜色肯定是红涨绿跌」: 累计和15分各自上色(原来整格跟15分走, 累计−8117万显示成红) */
    var fundHtml = okF ? '<span>累计 <span class="' + zzDirClassJL(F.v) + '">' + esc(zzMoneyJL(F.v)) + '</span> · 15分 <span class="' + zzDirClassJL(F.d) + '">' + esc(zzMoneyJL(F.d)) + '</span></span>' : tag('资金 —');
    /* 12-12 用户「连接驾驶舱 15 5 日给的多空」: 每个周期一行, 只显示不计分·没回测, 不进3路确认; 口径见 jl_cock5.js dirs() */
    function cockLine(k) {
      var J = window.JLC5, bars = K[k], r = null, key;
      if (!J || !J.dirs) return line(tag('驾驶舱 没加载上'));
      key = k + '|' + bars.length + '|' + endOf(bars) + '|' + (bars.length ? bars[bars.length - 1].c : '');
      window.__zzCockJL = window.__zzCockJL || {};
      if (window.__zzCockJL[k] && window.__zzCockJL[k].key === key) r = window.__zzCockJL[k].r;
      else { try { r = J.dirs(bars, 20); } catch (eC) { r = null; } window.__zzCockJL[k] = { key: key, r: r }; }
      if (!r) return line(tag('驾驶舱 K线不足'));
      var up = 0, dn = 0, dots = r.map(function (x) { if (x.d > 0) up++; else if (x.d < 0) dn++;
        return '<span title="' + esc(x.m + (x.d > 0 ? ' 多' : x.d < 0 ? ' 空' : ' 近20根没信号')) + '" style="display:inline-block;width:7px;height:7px;border-radius:50%;margin:0 1px;background:' + (x.d > 0 ? '#ff4757' : x.d < 0 ? '#1ee3a0' : 'rgba(255,255,255,.25)') + '"></span>'; }).join('');
      var cnt = (dn ? '<span class="dn">' + dn + '空</span> ' : '') + (up ? '<span class="up">' + up + '多</span> ' : '') + (!up && !dn ? '<span>都没信号</span> ' : '');
      return line('<span>驾驶舱 ' + cnt + '</span><span>' + dots + '</span><span style="opacity:.6">· 没回测</span>');
    }
    var m15Body = line(purpleTag(15)) + line(fundHtml) + line(rsoTag('m15'), macdTag('m15')) + cockLine('m15') + line(turnTag()) + line('<span class="mpb-wave-agree">' + agreeText('m15') + '</span>');
    var m5Body = line(purpleTag(5)) + line(rsoTag('m5'), macdTag('m5')) + cockLine('m5') + line(tag(D.m5 === D.m15 && D.m5 ? '与15分同向' : !D.m5 ? '节奏待确认' : D.m15 > 0 ? '相对15分回调' : D.m15 < 0 ? '相对15分反弹' : '15分待确认')) + line('<span class="mpb-wave-agree">' + agreeText('m5') + '</span>');
    var tiers = card('day', '日线 · 中波段背景', dayBody) + card('m15', '15分 · 波段方向', m15Body) + card('m5', '5分 · 短线节奏', m5Body);

    try {
      var nx = cal && cal.next && cal.next(STK.code), e = nx || (cal && cal.ensure && cal.ensure(STK.code));
      if (e && Array.isArray(e.levels)) {
        var above = e.levels.filter(function (x) { return x && x.p > cur; }).sort(function (a, b) { return a.p - b.p; })[0];
        var below = e.levels.filter(function (x) { return x && x.p <= cur; }).sort(function (a, b) { return b.p - a.p; })[0];
      }
    } catch (eR) { }

    function spreadText(t) { return t.spread == null ? '—' : (t.spread > 0 ? '+' : '') + t.spread.toFixed(2); }
    function whyOf(k, nm) {
      var cs = closes(K[k]); if (!cs || cs.length < 27) return nm + ' K线不足27根';
      var l = cs[cs.length - 1], a = ema(cs, 13), b = ema(cs, 26);
      /* 12-12 用户「这段话帮我优化一下」: 改白话+结论, 比较口径不变(收 vs EMA13, EMA13 vs EMA26) */
      var v = l > a && a > b ? ['多头排列', 'up'] : l < a && a < b ? ['空头排列', 'dn'] : l >= a ? ['反弹中，还没转多', 'up'] : ['回调中，还没转空', 'dn'];
      return '<b>' + esc(nm) + '</b>　收 ' + l.toFixed(2) + '，' + (l >= a ? '站上' : '压在') + ' 13线 ' + a.toFixed(2) + (l >= a ? ' 上' : ' 下') + '，13线在 26线 ' + b.toFixed(2) + (a >= b ? ' 上' : ' 下') + ' → <span class="' + v[1] + '">' + v[0] + '</span>';
    }
    function spreadHtml(t) { return '<span class="' + (t.spread == null ? '' : zzDirClassJL(t.spread)) + '">' + spreadText(t) + '</span>'; }
    var evidence = '<div>' + whyOf('day', '日线') + '</div><div>' + whyOf('m15', '15分') + '</div><div>' + whyOf('m5', '5分') + '</div>' +
      '<div><b>两线拉开多少</b>（13线减26线，按 ATR14 算，正=多 负=空）　日 ' + spreadHtml(states.day) + ' · 15分 ' + spreadHtml(states.m15) + ' · 5分 ' + spreadHtml(states.m5) + '</div>' +
      (pos.ok ? '<div><b>20日区间</b>　' + pos.lo.toFixed(2) + ' ~ ' + pos.hi.toFixed(2) + '，现价在 ' + pos.pos + '% 位置</div>' : '') +
      '<div style="opacity:.75"><b>板块、资金不计分</b>：板块还没回测；资金 12-05 测过，只能看出比同行强弱，看不出要反转，单靠它不赚钱，所以只看不投票。</div>';

    /* 其他日线副图状态仍保留，但默认折叠；它们不投票改变日/15/5的收线方向。 */
    var w = [], sg = [], cp = null;
    try { var _cp = JSON.parse(localStorage.getItem('jl_cockpit_state_v1') || 'null'), _de = endOf(K.day).slice(0, 8); if (_cp && _cp.code === STK.code && _cp.lv === '日' && String(_cp.end).replace(/\D/g, '').slice(0, 8) === _de && Date.now() - _cp.at >= 0 && Date.now() - _cp.at < 864e5) cp = _cp; } catch (eCp) { }
    if (cp) w.push('驾驶舱 ' + cp.state + (cp.why && cp.why.length ? '：' + cp.why[0] : ''));
    try { ['jl_sx.js', 'jl_dk.js', 'jl_zd.js'].forEach(function (f) { if (!document.querySelector('script[data-mpt][src^="' + f + '"]')) { var sc = document.createElement('script'); sc.src = f + '?v=1'; sc.setAttribute('data-mpt', '1'); sc.onload = function () { this.setAttribute('data-ok', '1'); try { mptMiniJL(); } catch (e1) { } }; sc.onerror = function () { this.setAttribute('data-err', '1'); try { mptMiniJL(); } catch (e1) { } }; document.head.appendChild(sc); } }); } catch (eL) { }
    var cap = null; try { var co = JSON.parse(localStorage.getItem('zp_sx_cap_' + STK.code) || 'null'); if (co && Date.now() - co.at < 432e5) cap = co.v || co.cap || null; } catch (eC) { }
    try { if (window.JLSx && K.day.length >= 55) { var rS = JLSx.calc(K.day, cap), j = rS.n - 1; if (rS.ding && rS.ding[j]) w.push('日线三线看顶区'); if (rS.keng && rS.keng[j]) sg.push('日线三线黄金坑'); } } catch (eS) { }
    try { if (window.JLDk && K.day.length >= 30) { var rK = JLDk.calc(K.day), j2 = rK.n - 1; if (rK.xk && rK.xk[j2]) w.push('日线DK空↓'); if (rK.xd && rK.xd[j2]) sg.push('日线DK多↑'); } } catch (eD) { }
    try { if (window.JLZd && K.day.length >= 120) { var rZ = JLZd.calc(K.day, cap), j3 = rZ.n - 1, zk = rZ.庄控 || []; if (rZ.顶柱 && rZ.顶柱[j3]) w.push('日线趋势顶柱'); if (rZ.入场柱 && rZ.入场柱[j3]) sg.push('日线趋势入场'); if (j3 > 0 && zk[j3] < 0 && zk[j3 - 1] >= 0) w.push('日线庄控转绿'); if (j3 > 0 && zk[j3] > 0 && zk[j3 - 1] <= 0) sg.push('日线庄控转红'); } } catch (eZ) { }
    try { if (window.JLHuo && K.day.length >= 30) { var rH = JLHuo.calc(K.day), j4 = rH.n - 1, h1 = rH.H1 || []; if (j4 > 0 && h1[j4] >= 5 && h1[j4] < h1[j4 - 1]) w.push('日线乖离H1涨多回落 ' + h1[j4].toFixed(1) + '%'); if (j4 > 0 && h1[j4] <= -5 && h1[j4] > h1[j4 - 1]) sg.push('日线乖离H1超跌反弹 ' + h1[j4].toFixed(1) + '%'); } } catch (eH) { }
    var trRow = function (c, nm, a) { return '<div class="mpb-tr ' + c + '"><b>' + nm + '</b><span>' + (a.length ? a.map(esc).join('；') : '当前无') + '</span></div>'; };
    if (usable) evidence += '<div class="mpb-turn">' + trRow('w', '转弱', w) + trRow('s', '转强', sg) + '</div>';


    /* 1205b 共振条 + 板块/资金两行 + 风险/动作行。板块/资金只读首页现成数据(jlLinkInputJL / jlFlowLightsJL), 零新增请求;
       定位: 板块=验证中·不计分(未回测); 资金=展示路·不计分(12-05 吸筹检验: 「价跌资金进」相对抗跌、绝对收益≈0, 非反转信号)。 */
    function zzCellJL(d, lb) { return '<span class="cell"><i class="' + (d > 0 ? 'up' : d < 0 ? 'dn' : '') + '"></i><u>' + lb + '</u></span>'; }
    var meterHtml = zzCellJL(D.day, '日') + zzCellJL(D.m15, '15分') + zzCellJL(D.m5, '5分') + '<span class="cell"><i class="pend"></i><u>板块</u></span><span class="cell"><i class="pend"></i><u>资金</u></span>';
    var confN = (D.day ? 1 : 0) + (D.m15 ? 1 : 0) + (D.m5 ? 1 : 0);
    var meterTxt = confN + '路确认' + (confN < 3 ? ' · ' + (3 - confN) + '路待确认' : '') + ' · 板块资金2路不计分 · 非概率';
    var home = null;
    try { var PP = window.parent; if (PP && PP !== window && (PP.jlLinkInputJL || PP.jlFlowLightsJL)) home = PP; } catch (eP) { }
    if (!home && (window.jlLinkInputJL || window.jlFlowLightsJL)) home = window;   /* 沙箱/单页模拟兜底; 线上作战屏自身没有这两个函数 */
    var hold = null, lights = null, mfR = null;
    try {
      if (home && home.jlLinkInputJL) {
        var dd = home.jlLinkInputJL();
        hold = dd && (dd.holds || []).filter(function (x) { return String(x.code || '').replace(/\D/g, '') === STK.code; })[0] || null;
        mfR = dd && dd.mf && Number.isFinite(+dd.mf.ratio) ? +dd.mf.ratio : null;   /* 1205g: 两市主力占成交, 顶部格撤掉后并入这里 */
      }
    } catch (eL) { }
    try { if (home && home.jlFlowLightsJL) lights = home.jlFlowLightsJL(STK.rc || STK.code); } catch (eFl) { }
    function pctJL(v, n) { return Number.isFinite(+v) ? (v >= 0 ? '+' : '') + (+v).toFixed(n == null ? 2 : n) + '%' : '—'; }
    var secHtml;
    if (hold && (hold.sec || Number.isFinite(+hold.secPct))) {
      var spc = Number.isFinite(+hold.secPct) ? (hold.secPct >= 0 ? 'u' : 'd') : '';
      var rpc = Number.isFinite(+hold.ratio) ? (hold.ratio >= 0 ? 'u' : 'd') : '';
      secHtml = '<b>板块</b><span>' + esc(hold.sec || '板块') + (spc ? ' <i class="' + spc + '">' + pctJL(hold.secPct) + '</i>' : '') + '</span>' +
        (Number.isFinite(+hold.ratio) ? '<span>占成交 <i class="' + rpc + '">' + pctJL(hold.ratio, 1) + '</i></span>' : '') +
        (hold.streak ? '<span>连' + (hold.streak > 0 ? '进' : '出') + Math.abs(hold.streak) + '天</span>' : '') +
        '<span class="tag">不计分</span>';
    } else {
      secHtml = '<b>板块</b><span>—（首页未开）</span><span class="tag">不计分</span>';
    }
    var ffDir = lights && Number.isFinite(lights.dO) ? (lights.dO > 0 ? 1 : lights.dO < 0 ? -1 : 0) : 0;
    var ffHtml;
    if (lights) {
      var ftxt = lights.short && String(lights.short).indexOf('暂缺') < 0 ? lights.short : '';
      ffHtml = '<b>资金</b><span>个股 <i class="' + (ffDir > 0 ? 'u' : 'd') + '">' + (ftxt || (ffDir > 0 ? '流入' : ffDir < 0 ? '流出' : '—')) + (lights.ffStale ? ' · 旧' : '') + '</i></span>' +
        '<span>板块 <i class="' + (lights.dS > 0 ? 'u' : 'd') + '">' + (lights.dS > 0 ? '进' : lights.dS < 0 ? '出' : '—') + (lights.secStale ? ' · 旧' : '') + '</i></span>' +
        '<span>市场 <i class="' + (lights.dM > 0 ? 'u' : 'd') + '">' + (lights.dM > 0 ? '进' : lights.dM < 0 ? '出' : '—') + (mfR != null ? ' · 两市主力 ' + (mfR >= 0 ? '+' : '') + mfR.toFixed(2) + '%' : '') + '</i></span>' +
        '<span class="tag g">不计分</span>';
    } else {
      ffHtml = '<b>资金</b><span>—（首页未开）</span><span class="tag g">不计分</span>';
    }
    /* 风险/动作: 对了/错了价位用上下共振位, 没有就用20日高低; 分歧=做T区间 */
    var riskAbove = above && Number.isFinite(+above.p) ? above.p : (pos.ok ? pos.hi : null);
    var riskBelow = below && Number.isFinite(+below.p) ? below.p : (pos.ok ? pos.lo : null);
    var fp = function (v) { return v == null ? '—' : (+v).toFixed(2); };
    var dirMain = D.day && D.day === D.m15 ? D.day : 0;
    var riskHtml = '', actTxt = '';
    if (dirMain > 0) {
      riskHtml = '<b>风险</b><span>突破 <i class="u">' + fp(riskAbove) + '</i> 延续</span><span>跌破 <i class="d">' + fp(riskBelow) + '</i> 存疑</span>';
      actTxt = '持有为主 · 回踩不破再接 · 不追高';
    } else if (dirMain < 0) {
      riskHtml = '<b>风险</b><span>跌破 <i class="d">' + fp(riskBelow) + '</i> 不接飞刀</span><span>收复 <i class="u">' + fp(riskAbove) + '</i> 存疑 · 15分转多再反手</span>';
      actTxt = '持仓反弹减 · 破位不接 · 空仓观望';
    } else if (D.day === -D.m15) {
      riskHtml = '<b>风险</b><span>做T区间 <i class="d">' + fp(riskBelow) + '</i> ~ <i class="u">' + fp(riskAbove) + '</i></span><span>日收破 <i class="d">' + fp(riskBelow) + '</i> 证伪停T</span>';
      actTxt = '只做T · 不加仓（日+15分同向才当持仓开关）';
    } else {
      riskHtml = '<b>风险</b><span>待确认 · 先看 ' + fp(riskAbove) + ' / ' + fp(riskBelow) + ' 谁先到</span>';
      actTxt = '观望等确认';
    }
    h.innerHTML = '<div class="mpb-wave-verdict ' + summary.status + '"><div class="mpb-wave-top"><b>' + summary.glyphsHtml + '</b><strong style="color:' + summary.color + '">' + summary.word + '</strong></div>' +
      '<div class="mpb-meter-row"><span class="mpb-wave-meter">' + meterHtml + '</span><span class="mpb-meter-txt">' + meterTxt + '</span></div>' +
      '<div class="mpb-wave-hint">' + hint + '</div></div>' +
      '<div class="mpb-wave-cards">' + tiers + '</div>' +
      '<div class="mpb-roads"><div class="mpb-road">' + secHtml + '</div><div class="mpb-road">' + ffHtml + '</div></div>' +
      '<div class="mpb-risk"><div class="mpb-risk-row">' + riskHtml + '<b>动作</b><span>' + actTxt + '</span></div></div>' +
      '<details class="mpb-evidence"><summary>依据与数值</summary><div class="mpb-evidence-body">' + evidence + '</div></details>';
    window.__mptError1205i = null;
    if (tt) tt.textContent = usable ? '已收线' : '待收线';
  } catch (eM) {
    window.__mptError1205i = eM && (eM.stack || eM.message) || String(eM);
    var msg = String(eM && eM.message || eM).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    if (tt) tt.textContent = '渲染异常';
    h.innerHTML = '<div class="dr"><span class="t" style="color:#ff8a8e">新卡渲染异常 · ' + msg + '</span></div>';
  }
}
function zzMptTakeoverJL() {
  try {
    if (LIVE && LIVE.hist && LIVE.sessDate < zzClockJL(Date.now()).slice(0, 8)) {
      ['day', 'm15'].forEach(function (k) { if (Array.isArray(LIVE.hist[k])) zzReceivedJL.set(LIVE.hist[k], Date.now()); });
    }
  } catch (eT) { }
  mptMiniJL();
}
