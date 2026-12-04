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

function mptMiniJL() {
  var h = $('mptMiniJL'), tt = $('mptTJL'); if (!h) return;
  try {
    var q=zzQuoteJL(), cur=LIVE.last, hist=LIVE.hist || {};
    if (RPL || !cur || !q.same || q.stamp>q.wall) {
      h.textContent=RPL?'回放中 · 暂停实盘周期确认':'等待本票带时间戳的行情';
      if(tt)tt.textContent=''; return;
    }
    var cutoff=q.stamp, sd=LIVE.sessDate;
    var K={day:zzClosedJL(hist.day,0,cutoff,zzReceivedJL.get(hist.day)),
      m15:zzBarsJL(15,cutoff),m5:zzBarsJL(5,cutoff),
      m1:zzClosedJL(hist.m1,1,cutoff,0)};
    function closes(a){return a.map(function(b){return +b.c;});}
    function ema(cs,n){if(!cs || cs.length<2)return null;var k=2/(n+1),v=cs[0];for(var i=1;i<cs.length;i++)v=cs[i]*k+v*(1-k);return v;}
        /* 12-04 用户「15分/1分的▲很勉强」: 收盘价离EMA13、或EMA13离EMA26 不到0.1% → 记为贴线, 卡上用空心三角, 提醒随时翻向 */
    function dirOf(cs){
      if(!cs || cs.length<27)return {d:0,t:false};var last=cs[cs.length-1],e13=ema(cs,13),e26=ema(cs,26);
      if(!(e13>0&&e26>0))return {d:0,t:false};var d=last>e13&&e13>e26?1:last<e13&&e13<e26?-1:0;
      var t=d!==0&&(Math.abs(last-e13)/e13<.001||Math.abs(e13-e26)/e26<.001);return {d:d,t:t};
    }
    function macdOf(cs){
      if(!cs || cs.length<27)return 0;var k12=2/13,k26=2/27,k9=2/10,e12=cs[0],e26=cs[0],dea=0,hist=0;
      for(var i=1;i<cs.length;i++){e12=cs[i]*k12+e12*(1-k12);e26=cs[i]*k26+e26*(1-k26);var dif=e12-e26;dea=dif*k9+dea*(1-k9);hist=(dif-dea)*2;}
      return hist>0?1:hist<0?-1:0;
    }
        var states = {day:zzTrendJL(K.day), m15:zzTrendJL(K.m15), m5:zzTrendJL(K.m5)};
    var minuteDirection = dirOf(closes(K.m1));
    var D = {day:states.day.dir, m15:states.m15.dir, m5:states.m5.dir, m1:minuteDirection.d};
    var TH = {day:false, m15:false, m5:false, m1:minuteDirection.t};
    var MD={day:macdOf(closes(K.day)),m15:macdOf(closes(K.m15)),m5:macdOf(closes(K.m5)),m1:macdOf(closes(K.m1))};
    var RM=window.zpRsoMultiJL?window.zpRsoMultiJL():null, rso={day:RM&&RM[101],m15:RM&&RM[15],m5:RM&&RM[5],m1:RM&&RM[1]};
        function icon(d,t){return d>0?(t?'△':'▲'):d<0?(t?'▽':'▼'):'—';}
    function iconT(k){return icon(D[k],TH[k]);}
    function cls(d){return d>0?'up':d<0?'dn':'flat';}
    function subCls(d){return d>0?'r':d<0?'g':'';}
    function rName(v){return v==='hi'?'高':v==='lo'?'低':v==='mid'?'中':'—';}
        function tier(role,per,d,subs,t){
            return '<div class="mpb-tier '+cls(d)+'"><div class="mpb-role">'+role+'</div><div class="mpb-per">'+per+'</div><div class="mpb-dir" title="'+(t?'贴线：差距不到0.1%，随时可能翻向':'EMA13/26 方向')+'">'+icon(d,t)+'</div>'+subs+'</div>';
    }
    function subs3(k){
      return '<span class="mpb-sub '+subCls(D[k])+'" title="'+(TH[k]?'贴线，差距不到0.1%':'')+'">EMA'+(D[k]>0?'顺':D[k]<0?'空':'盘')+(TH[k]?'≈':'')+'</span>'+
        '<span class="mpb-sub '+(rso[k]==='hi'?'r':rso[k]==='lo'?'g':'')+'">RSO '+rName(rso[k])+'</span>'+
        '<span class="mpb-sub '+subCls(MD[k])+'">MACD '+icon(MD[k])+'</span>';
    }
    var entrySubs=['m5','m1'].map(function(k){return '<span class="mpb-sub '+subCls(D[k])+'">'+(k==='m5'?'5分':'1分')+iconT(k)+' · RSO'+rName(rso[k])+'</span>';}).join('')+
      '<span class="mpb-sub">MACD 5'+icon(MD.m5)+' / 1'+icon(MD.m1)+'</span>';
    var tiers=tier('趋势背景','日线',D.day,subs3('day'),TH.day)+
      tier('盘中方向','15分',D.m15,subs3('m15'),TH.m15)+
      tier('短线方向','5分 / 1分参考',D.m5,entrySubs,TH.m5);
    var cells=[['日线','day'],['15分','m15'],['5分','m5'],['1分','m1']].map(function(x){var v=rso[x[1]];return '<div class="mpb-cell '+(v||'')+'">'+x[0]+'<b>'+rName(v)+'</b></div>';}).join('');
        /* 12-04 用户：原来日线“盘”、没数据、真分歧都写「分歧观望」，分不清 → 分四种写；「小周期回调中」原来写死，现在看5分实际方向 */
    var aligned = D.day ? [D.day, D.m15, D.m5].filter(function(d){return d === D.day;}).length : 0;
    var cp=null;try{var _cp=JSON.parse(localStorage.getItem('jl_cockpit_state_v1')||'null'),_de=K.day.length?String(K.day[K.day.length-1].t).replace(/\D/g,'').slice(0,8):'';
      if(_cp&&_cp.code===STK.code&&_cp.lv==='日'&&String(_cp.end).replace(/\D/g,'').slice(0,8)===_de&&Date.now()-_cp.at>=0&&Date.now()-_cp.at<864e5)cp=_cp;}catch(eCp){}
    var td=states.day, t15=states.m15, t5=states.m5;
    var word=zzResoStateJL(td,t15,t5), status='warn', color='#ffd21f';
    var endOf=function(bars){return bars.length?bars[bars.length-1].t:'';};
    var clockMinute=hmMin(+cutoff.slice(8));
    var cal=window.parent && window.parent.JLReso, prior=cal && cal.previousSession && cal.previousSession(sd.slice(0,4)+'-'+sd.slice(4,6)+'-'+sd.slice(6));
    var expectedDay=clockMinute>=900?sd:String(prior||'').replace(/-/g,'');
    var complete=expectedDay && endOf(K.day).slice(0,8)===expectedDay &&
      endOf(K.m15)===zzExpectedJL(15,cutoff,false) && endOf(K.m5)===zzExpectedJL(5,cutoff,false);
    var session=+q.wall.slice(8), historical=sd<q.wall.slice(0,8);
    var closed=clockMinute>=900 || (clockMinute===690 && session>=1130 && session<1300);
    var usable = complete && (q.fresh || closed) && !(historical && clockMinute < 900);
    if(historical && clockMinute < 900)word='历史快照不完整';
    else if(!q.fresh && !closed)word='行情停更 · 等待确认';
    else if(!complete)word='等待对应周期收线';
    else if(word==='三周期上行确认'){status='hold';color='#f23645';}
    else if(word==='三周期下行确认'){status='exit';color='#22ab94';}
    if (usable && cp && cp.state==='共振空') {
      word='驾驶舱提示风险 · '+word; status='warn'; color='#ffd21f';
    }
    var hint='快照 '+sd.slice(4,6)+'-'+sd.slice(6)+' '+zzHHMMJL(cutoff);
    if (closed) hint+=' · 收线复盘';
    function observation(per, bars) {
      var state = zzPurpleJL(per, cutoff, bars);
      return state ? zzHHMMJL(state.bar.t) + (state.on ? ' 紫' : ' 未同紫') : '待确认';
    }
    var purpleLine = usable ?
      '紫柱观察　5分 '+observation(5,K.m5)+'　15分 '+observation(15,K.m15) : '紫柱观察 · 等待完整行情';
    function spreadText(t){return t.spread==null?'—':(t.spread>0?'+':'')+t.spread.toFixed(2);}
    var strength='均线差 / ATR14　日 '+spreadText(td)+'　15分 '+spreadText(t15)+'　5分 '+spreadText(t5);
        /* 12-04 用户：止损原来只算多头、也不管结论方向 → 多头=22日高−3ATR / 压力=20日高；日线向下时换成空头=22日低+3ATR / 支撑=20日低 */
    var chandStop=null,chandStopS=null,res20=null,sup20=null;
    if(K.day.length>=23){
      var dk=K.day.slice(-22), prev=K.day[K.day.length-23].c, tr=[];
      dk.forEach(function(b){tr.push(Math.max(b.h-b.l,Math.abs(b.h-prev),Math.abs(b.l-prev)));prev=b.c;});
      var atr=tr.slice(-14).reduce(function(a,b){return a+b;},0)/14;
      chandStop=+(Math.max.apply(null,dk.map(function(b){return b.h;}))-3*atr).toFixed(2);
      chandStopS=+(Math.min.apply(null,dk.map(function(b){return b.l;}))+3*atr).toFixed(2);
    }
    if(K.day.length>=20){
      var dk20=K.day.slice(-20);
      res20=+Math.max.apply(null,dk20.map(function(b){return b.h;})).toFixed(2);
      sup20=+Math.min.apply(null,dk20.map(function(b){return b.l;})).toFixed(2);
    }
    var lv = D.day < 0 ? [['空头跟踪线',chandStopS],['20日低点',sup20]] :
      D.day > 0 ? [['多头跟踪线',chandStop],['20日高点',res20]] : [['20日低点',sup20],['20日高点',res20]];
        /* 12-04 用户「EMA顺啥意思/依据要说清楚」(借鉴流光驾驶舱 recentAnalysis 的 why)：结论后面写清 收盘价 与 EMA13/26 的关系 */
    function whyOf(k,nm){var cs=closes(K[k]);if(!cs||cs.length<27)return nm+' K线不足27根';var l=cs[cs.length-1],a=ema(cs,13),b=ema(cs,26);return nm+' 收 '+l.toFixed(2)+(TH[k]?' ≈ ':' '+(l===a?'=':l>a?'>':'<')+' ')+'EMA13 '+a.toFixed(2)+'，EMA13 '+(a===b?'=':a>b?'>':'<')+' EMA26 '+b.toFixed(2);}
    var why=[whyOf('day','日线'),whyOf('m15','15分'),whyOf('m5','5分')];
    var whyHtml=usable?'<span class="mpb-why">收线依据 · '+why.join('；')+'</span>':'';
    /* 12-04 用户「该不该抛哪里看」(借鉴流光驾驶舱 turnAlerts)：转弱/转强 只列此刻的状态，不是历史提醒；RSO 不看1分(太频繁) */
    var w=[],sg=[],F=window.__FFCUMJL,Wv=window.__JLWV,okW=!!(Wv&&Wv.code===STK.code),rn={day:'日线',m15:'15分',m5:'5分'};
    if(cp){w.push('驾驶舱 '+cp.state+(cp.why&&cp.why.length?'：'+cp.why[0]:''));}
    ['day','m15','m5'].forEach(function(k){if(rso[k]==='hi')w.push('RSO '+rn[k]+'在高位');else if(rso[k]==='lo')sg.push('RSO '+rn[k]+'在低位');});
    if(D.m15>0&&MD.m15<0)w.push('15分MACD绿柱');if(D.m15<0&&MD.m15>0)sg.push('15分MACD红柱');
    /* 12-04 用户「参考的那几项为什么只体现RSO」: 驾驶舱的 三线顶/DK空↓/庄控转绿/趋势顶柱/乖离H1高位回落 —— 作战屏里都有同口径副图(jl_sx/jl_dk/jl_zd/jl_huo), 都按日线最新一根算; 这三个脚本原是点副图才加载, 这里没加载就先加载, 下次刷新补上 */
    try{['jl_sx.js','jl_dk.js','jl_zd.js'].forEach(function(f){if(!document.querySelector('script[data-mpt][src^="'+f+'"]')){var sc=document.createElement('script');sc.src=f+'?v=1';sc.setAttribute('data-mpt','1');sc.onload=function(){this.setAttribute('data-ok','1');try{mptMiniJL();}catch(e1){ }};sc.onerror=function(){this.setAttribute('data-err','1');try{mptMiniJL();}catch(e1){ }};document.head.appendChild(sc);}});}catch(eL){ }
    var db=K.day,cap=null;try{var co=JSON.parse(localStorage.getItem('zp_sx_cap_'+STK.code)||'null');if(co&&Date.now()-co.at<432e5)cap=co.v||co.cap||null;}catch(eC){ }
    try{if(window.JLSx&&db.length>=55){var rS=JLSx.calc(db,cap),j=rS.n-1;if(rS.ding&&rS.ding[j])w.push('日线三线看顶区');if(rS.keng&&rS.keng[j])sg.push('日线三线黄金坑');}}catch(eS){ }
    try{if(window.JLDk&&db.length>=30){var rK=JLDk.calc(db),j2=rK.n-1;if(rK.xk&&rK.xk[j2])w.push('日线DK空↓');if(rK.xd&&rK.xd[j2])sg.push('日线DK多↑');}}catch(eD){ }
    try{if(window.JLZd&&db.length>=120){var rZ=JLZd.calc(db,cap),j3=rZ.n-1,zk=rZ.庄控||[];if(rZ.顶柱&&rZ.顶柱[j3])w.push('日线趋势顶柱');if(rZ.入场柱&&rZ.入场柱[j3])sg.push('日线趋势入场');if(j3>0&&zk[j3]<0&&zk[j3-1]>=0)w.push('日线庄控转绿');if(j3>0&&zk[j3]>0&&zk[j3-1]<=0)sg.push('日线庄控转红');}}catch(eZ){ }    try{if(window.JLHuo&&db.length>=30){var rH=JLHuo.calc(db),j4=rH.n-1,h1=rH.H1||[];if(j4>0&&h1[j4]>=5&&h1[j4]<h1[j4-1])w.push('日线乖离H1涨多回落 '+h1[j4].toFixed(1)+'%');if(j4>0&&h1[j4]<=-5&&h1[j4]>h1[j4-1])sg.push('日线乖离H1超跌反弹 '+h1[j4].toFixed(1)+'%');}}catch(eH){ }try{if(F&&F.code===STK.code&&F.rows&&F.rows.length>=6&&window.ffTurnPtsJL){var T=ffTurnPtsJL(F.rows),e=T[T.length-1];if(e){var hm=e.hm.slice(0,2)+':'+e.hm.slice(2);if(e.tp<0)w.push('主力 '+hm+' 起流出');else sg.push('主力 '+hm+' 起流入');}}}catch(eF){ }
    if(okW){if(Wv.pos){if(Wv.cl>0&&cur<=Wv.cl)w.push('到清仓线 '+Wv.cl.toFixed(2));if(Wv.Z1>0&&cur>=Wv.Z1&&!Wv.s1)w.push('到+15%减仓位 '+Wv.Z1.toFixed(2));if(Wv.Z2>0&&cur>=Wv.Z2&&!Wv.s2)w.push('到+35%减仓位 '+Wv.Z2.toFixed(2));if(Wv.s1===1&&Wv.b1>0)sg.push('①减仓后接回价 '+Wv.b1.toFixed(2));}else if(Wv.bk>0&&cur<=Wv.bk)sg.push('到买回线 '+Wv.bk.toFixed(2));}
    if(res20>0&&cur<=res20&&cur/res20-1>=-.03)w.push('贴近20日高 '+res20.toFixed(2));
    var trRow=function(c,nm,a){return '<div class="mpb-tr '+c+'" title="只看现在这一刻的状态，不是历史提醒；RSO 不看1分"><b>'+nm+'</b><span>'+(a.length?a.map(function(v){return String(v).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');}).join('；'):'当前无')+'</span></div>';};
    var turns=(document.querySelector('script[data-mpt][data-err]')?'<div class="mpb-tr n"><b>没接上</b><span>三线、DK、庄控、趋势、乖离的脚本没加载到（index.html 要和 jl_ 开头的 js 放在同一个文件夹）</span></div>':'')+'<div class="mpb-turn">'+trRow('w','转弱',w)+trRow('s','转强',sg)+'</div>';
    var levels='<div class="mpb-levels">'+lv.map(function(x){return '<div class="mpb-level">'+x[0]+'<b>'+(x[1]||'—')+'</b></div>';}).join('')+'</div>';
        if(word==='数据不足')status='nodata';
    h.innerHTML='<div class="mpb-verdict '+status+'"><b style="color:'+color+'">'+word+'</b><span>'+hint+'</span>'+whyHtml+'</div>'+
      '<div class="mpb-note">'+purpleLine+'</div>'+
      (usable?'<div class="mpb-align"><span>与日线同向</span><div class="mpb-track"><div class="mpb-fill" style="width:'+
      (aligned/3*100)+'%;background:'+color+'"></div></div><b>'+(D.day?aligned+'/3':'日线待确认')+'</b></div>':'')+
      '<div class="mpb-tiers">'+tiers+'</div>'+
      '<div class="mpb-note">'+strength+'</div>'+
      '<div class="mpb-note">RSO 实时参考 · 近120根</div><div class="mpb-rso">'+cells+'</div>'+
      (usable?turns+levels:'');
    if(tt)tt.innerHTML='<b style="color:'+color+'">'+word+'</b>';
  } catch(eM) { if(tt)tt.textContent=''; h.innerHTML='<div class="dr"><span class="t" style="color:#cfd8e6">—</span></div>'; }
}
