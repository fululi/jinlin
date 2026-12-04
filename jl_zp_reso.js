/* 周期共振 · 已收线确认。作战屏在原有全部脚本之后、首次轮询之前以普通 script 加载本文件一次。
 * 复用原 zpZzCalc、hmMin、zzBucketJL 和三屏样式；实时行情为北京时间、K线标签为结束时间。
 * 15分优先用已收原生K，缺时以三根完整5分K合成。趋势和紫柱提供行情观察。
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

// 两根收线确认，并以ATR14衡量均线间距。阈值是显示规则，不是胜率估计。
function zzTrendJL(bars) {
  if (bars.length < 27) return {ready:false,dir:0,spread:null};
  var fast=bars[0].c, slow=fast, atr=0, prevDir=0, dir=0, spread=0;
  for (var i=1;i<bars.length;i++) {
    var b=bars[i], prev=bars[i-1], tr=Math.max(b.h-b.l,Math.abs(b.h-prev.c),Math.abs(b.l-prev.c));
    atr=i<=14 ? atr+tr/14 : (13*atr+tr)/14;
    var priorFast=fast;
    fast+=(b.c-fast)*2/14; slow+=(b.c-slow)*2/27;
    spread=atr>0 ? (fast-slow)/atr : 0;
    prevDir=dir;
    dir=b.c>fast && fast>priorFast && spread>=0.2 ? 1 :
        b.c<fast && fast<priorFast && spread<=-0.2 ? -1 : 0;
  }
  return {ready:true,dir:dir===prevDir?dir:0,spread:spread};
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
function zzWaveSummaryJL(D) {
  var day = +D.day || 0, m15 = +D.m15 || 0, m5 = +D.m5 || 0;
  var out = {
    glyphs: '日' + zzDirGlyphJL(day) + ' · 15' + zzDirGlyphJL(m15) + ' · 5' + zzDirGlyphJL(m5),
    word: '趋势待确认', status: 'warn', color: '#ffd21f'
  };
  if (!day) out.word = '日线待确认';
  else if (!m15) out.word = '15分待确认';
  else if (day !== m15) out.word = '日与15分分歧';
  else {
    out.status = day > 0 ? 'up' : 'dn';
    out.color = day > 0 ? '#ff4757' : '#1ee3a0';
    out.word = !m5 ? '5分节奏待确认' : m5 === day ? '中波段同向' : day > 0 ? '5分回调' : '5分反弹';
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
    '#mptCardJL .mpb-wave-verdict{display:grid;grid-template-columns:auto 1fr;align-items:center;gap:3px 8px;margin-top:5px;padding:7px 9px;border:1px solid rgba(255,210,31,.28);border-radius:8px;background:rgba(255,210,31,.07)}',
    '#mptCardJL .mpb-wave-verdict.up{border-color:rgba(255,71,87,.42);background:rgba(255,71,87,.09)}',
    '#mptCardJL .mpb-wave-verdict.dn{border-color:rgba(30,227,160,.4);background:rgba(30,227,160,.08)}',
    '#mptCardJL .mpb-wave-verdict b{font-size:13px;line-height:1.25;white-space:nowrap}',
    '#mptCardJL .mpb-wave-verdict strong{font-size:12px;line-height:1.25;text-align:right}',
    '#mptCardJL .mpb-wave-verdict small{grid-column:1/-1;font-size:8px;color:#aebdce}',
    '#mptCardJL .mpb-wave-cards{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:5px;margin-top:6px}',
    '#mptCardJL .mpb-wave-card{min-width:0;padding:7px;border:1px solid rgba(255,255,255,.12);border-radius:8px;background:rgba(255,255,255,.035);overflow:hidden}',
    '#mptCardJL .mpb-wave-card.up{border-color:rgba(255,71,87,.42)}#mptCardJL .mpb-wave-card.dn{border-color:rgba(30,227,160,.4)}',
    '#mptCardJL .mpb-wave-head span{display:block;font-size:9px;color:#d5dee9;white-space:nowrap}',
    '#mptCardJL .mpb-wave-head b{display:block;margin:2px 0 0;font-size:22px;line-height:1;color:#ffd21f}',
    '#mptCardJL .mpb-wave-card.up .mpb-wave-head b{color:#ff4757}#mptCardJL .mpb-wave-card.dn .mpb-wave-head b{color:#1ee3a0}',
    '#mptCardJL .mpb-wave-head small{display:block;margin-top:3px;font-size:7.5px;color:#8fa1b5;white-space:nowrap}',
    '#mptCardJL .mpb-wave-body{min-width:0;margin-top:5px}',
    '#mptCardJL .mpb-wave-line{display:flex;flex-wrap:wrap;gap:2px 5px;margin-top:3px;font-size:8px;line-height:1.35;color:#c6d0dc}',
    '#mptCardJL .mpb-wave-line:first-child{margin-top:0}#mptCardJL .mpb-wave-line b{font-weight:600;color:#edf3fa}',
    '#mptCardJL .mpb-wave-line .up{color:#ff4757}#mptCardJL .mpb-wave-line .dn{color:#1ee3a0}#mptCardJL .mpb-wave-line .purple{color:#d98cff}',
    '#mptCardJL .mpb-reso-levels{display:grid;grid-template-columns:1fr 1fr;gap:5px;margin-top:5px}',
    '#mptCardJL .mpb-reso-level{min-width:0;padding:5px 7px;border-radius:6px;background:rgba(255,255,255,.04);font-size:8px;line-height:1.45;color:#aebdce}',
    '#mptCardJL .mpb-reso-level b{display:block;font-size:11px;color:#fff}#mptCardJL .mpb-reso-level span{display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
    '#mptCardJL .mpb-tref{margin-top:5px;font-size:8px;line-height:1.45;color:#9fb0c2}',
    '#mptCardJL .mpb-evidence{margin-top:5px;border-top:1px solid rgba(255,255,255,.08);padding-top:4px}',
    '#mptCardJL .mpb-evidence summary{cursor:pointer;font-size:8.5px;color:#aebdce;outline:none}',
    '#mptCardJL .mpb-evidence-body{padding-top:4px;font-size:8px;line-height:1.55;color:#b9c6d4}',
    '#mptCardJL .mpb-evidence-body .mpb-tr{font-size:8px;line-height:1.45;margin-top:4px}',
    '@media(max-width:520px){#mptCardJL .mpb-wave-cards{grid-template-columns:1fr;gap:4px}#mptCardJL .mpb-wave-card{display:grid;grid-template-columns:72px minmax(0,1fr);padding:6px 7px}#mptCardJL .mpb-wave-head{padding-right:6px;border-right:1px solid rgba(255,255,255,.08)}#mptCardJL .mpb-wave-head b{font-size:19px}#mptCardJL .mpb-wave-body{margin-top:0;padding-left:7px}#mptCardJL .mpb-wave-line{font-size:8.5px;margin-top:2px}}'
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
      h.textContent = RPL ? '回放中 · 暂停实盘周期确认' : '等待本票带时间戳的行情';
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
    function rsoTag(k) { var v = rso[k]; return tag('RSO ' + zzRsoTextJL(v), v === 'hi' ? 'up' : v === 'lo' ? 'dn' : ''); }
    function macdTag(k) { return tag('MACD ' + zzMacdTextJL(MD[k], K[k].length >= 27), zzDirClassJL(MD[k])); }
    function purpleTag(per) {
      var state = zzPurpleJL(per, cutoff, K['m' + per]);
      return tag(state ? (state.on ? '紫柱 ' : '未同紫 ') + zzHHMMJL(state.bar.t) : '紫柱 —', state && state.on ? 'purple' : '');
    }
    function card(k, role, body) {
      return '<div class="mpb-wave-card ' + zzDirClassJL(D[k]) + '"><div class="mpb-wave-head"><span>' + role + '</span><b>' + zzDirGlyphJL(D[k]) + '</b><small>' + barTime(k) + '</small></div><div class="mpb-wave-body">' + body + '</div></div>';
    }

    var states = { day: zzTrendJL(K.day), m15: zzTrendJL(K.m15), m5: zzTrendJL(K.m5) };
    var minuteDirection = dirOf(closes(K.m1));
    var D = { day: states.day.dir, m15: states.m15.dir, m5: states.m5.dir, m1: minuteDirection.d };
    var MD = { day: macdOf(closes(K.day)), m15: macdOf(closes(K.m15)), m5: macdOf(closes(K.m5)), m1: macdOf(closes(K.m1)) };
    var RM = window.zpRsoMultiJL ? window.zpRsoMultiJL() : null;
    var rso = { day: RM && RM[101], m15: RM && RM[15], m5: RM && RM[5], m1: RM && RM[1] };
    var summary = zzWaveSummaryJL(D);

    var clockMinute = hmMin(+cutoff.slice(8));
    var cal = window.parent && window.parent.JLReso;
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

    var pos = zzDayPositionJL(K.day, cur), Wv = window.__JLWV, okW = !!(Wv && Wv.code === STK.code);
    var dayBody = line(tag(pos.ok ? '20日' + pos.zone + ' ' + pos.pos + '%' : '20日位置 —')) +
      line(tag('波段 ' + (okW ? Wv.pos ? '持有' : '空仓' : '—')), rsoTag('day'), macdTag('day'));
    var F = window.__FFCUMJL, okF = !!(F && F.code === STK.code && F.date === sd && Number.isFinite(F.v));
    var fundDir = okF ? F.d > 0 ? 1 : F.d < 0 ? -1 : F.v > 0 ? 1 : F.v < 0 ? -1 : 0 : 0;
    var fundText = okF ? '累计 ' + zzMoneyJL(F.v) + ' · 15分 ' + zzMoneyJL(F.d) : '资金 —';
    var m15Body = line(purpleTag(15)) + line(tag(fundText, zzDirClassJL(fundDir))) + line(rsoTag('m15'), macdTag('m15'));
    var m5Body = line(purpleTag(5)) + line(rsoTag('m5'), macdTag('m5')) + line(tag(D.m5 === D.m15 && D.m5 ? '与15分同向' : !D.m5 ? '节奏待确认' : D.m15 > 0 ? '相对15分回调' : D.m15 < 0 ? '相对15分反弹' : '15分待确认'));
    var tiers = card('day', '日线 · 中波段背景', dayBody) + card('m15', '15分 · 波段方向', m15Body) + card('m5', '5分 · 短线节奏', m5Body);

    var resoHtml = '';
    try {
      var nx = cal && cal.next && cal.next(STK.code), e = nx || (cal && cal.ensure && cal.ensure(STK.code));
      if (e && Array.isArray(e.levels)) {
        var sourceName = { atr: 'ATR', prevHL: '昨高低', hl5: '五日高低', gap: '缺口', fib: '斐波' };
        var above = e.levels.filter(function (x) { return x && x.p > cur; }).sort(function (a, b) { return a.p - b.p; })[0];
        var below = e.levels.filter(function (x) { return x && x.p <= cur; }).sort(function (a, b) { return b.p - a.p; })[0];
        var level = function (name, x) {
          var src = x && Array.isArray(x.srcs) ? x.srcs.map(function (s) { return sourceName[s] || s; }).join('·') : '';
          return '<div class="mpb-reso-level">' + name + '<b>' + (x ? Number(x.p).toFixed(2) : '—') + '</b><span>' + esc(src + (x && x.hit ? ' · 已碰' : '')) + '</span></div>';
        };
        resoHtml = '<div class="mpb-reso-levels">' + level('上方共振', above) + level('下方共振', below) + '</div><div class="mpb-tref">' + (nx ? '明日' : '今日') + '共振位 · 原引擎只读' + (e.stale ? ' · 日K待核对' : '') + '</div>';
      }
    } catch (eR) { }

    function spreadText(t) { return t.spread == null ? '—' : (t.spread > 0 ? '+' : '') + t.spread.toFixed(2); }
    function whyOf(k, nm) {
      var cs = closes(K[k]); if (!cs || cs.length < 27) return nm + ' K线不足27根';
      var l = cs[cs.length - 1], a = ema(cs, 13), b = ema(cs, 26);
      return nm + ' 收 ' + l.toFixed(2) + (l === a ? ' = ' : l > a ? ' > ' : ' < ') + 'EMA13 ' + a.toFixed(2) + '，EMA13 ' + (a === b ? '= ' : a > b ? '> ' : '< ') + 'EMA26 ' + b.toFixed(2);
    }
    var evidence = '<div>' + esc(whyOf('day', '日线')) + '</div><div>' + esc(whyOf('m15', '15分')) + '</div><div>' + esc(whyOf('m5', '5分')) + '</div>' +
      '<div>均线差 / ATR14　日 ' + spreadText(states.day) + '　15分 ' + spreadText(states.m15) + '　5分 ' + spreadText(states.m5) + '</div>' +
      (pos.ok ? '<div>20日高 ' + pos.hi.toFixed(2) + ' / 低 ' + pos.lo.toFixed(2) + '；位置按现价在此区间计算</div>' : '');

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

    var oneMinute = '做T参考 · 不入中波段结论　1分' + zzDirGlyphJL(D.m1) + ' · MACD ' + zzMacdTextJL(MD.m1, K.m1.length >= 27) + ' · RSO ' + zzRsoTextJL(rso.m1);
    h.innerHTML = '<div class="mpb-wave-verdict ' + summary.status + '"><b style="color:' + summary.color + '">' + summary.glyphs + '</b><strong style="color:' + summary.color + '">' + summary.word + '</strong><small>' + hint + '</small></div>' +
      '<div class="mpb-wave-cards">' + tiers + '</div>' + resoHtml +
      '<div class="mpb-tref">' + oneMinute + '</div>' +
      '<details class="mpb-evidence"><summary>依据与数值</summary><div class="mpb-evidence-body">' + evidence + '</div></details>';
    if (tt) tt.textContent = usable ? '已收线' : '待收线';
  } catch (eM) { if (tt) tt.textContent = ''; h.innerHTML = '<div class="dr"><span class="t" style="color:#cfd8e6">—</span></div>'; }
}
