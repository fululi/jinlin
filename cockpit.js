(function(){
'use strict';
var $=function(id){return document.getElementById(id)}, canvas=$('stageCanvas'),ctx=canvas.getContext('2d');
var reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
var S={view:'2d',cursor:0,viewStart:0,zoom:1,playing:false,speed:1,rot:-.58,tilt:.46,drag:false,hover:false,last:0,stepAt:0,sig:'',C:null,flowClass:'main',flowMode:'bar'};
var W=0,H=0,DPR=1,raf=0,dragX=0,dragY=0,moved=false;
var palette={bg:'#19191d',panel:'#1e1e24',line:'#45454f',text:'#ffffff',muted:'#f2f2f2',aqua:'#68ead5',up:'#ff4a52',down:'#22e08a',blue:'#69bfff',amber:'#ffca34'};
function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})}
function fmt(v,d){return isFinite(v)?Number(v).toFixed(d==null?2:d):'—'}
function money(v){if(!isFinite(v))return'—';var a=Math.abs(v);return(v<0?'−':'+')+(a>=1e8?(a/1e8).toFixed(2)+'亿':a>=1e4?(a/1e4).toFixed(0)+'万':a.toFixed(0))}
function shortT(t){t=String(t||'');return t.length>=12?t.slice(4,6)+'-'+t.slice(6,8)+' '+t.slice(8,10)+':'+t.slice(10,12):t.slice(0,4)+'-'+t.slice(4,6)+'-'+t.slice(6,8)}
function toast(msg,err){var d=document.createElement('div');d.className='toast'+(err?' err':'');d.textContent=msg;$('toasts').appendChild(d);setTimeout(function(){d.style.opacity='0';d.style.transform='translateY(6px)';setTimeout(function(){d.remove()},220)},3600)}
var dialogPlaces=new WeakMap();
function showDialogStable(d){if(!d||d.open)return;dialogPlaces.set(d,{x:window.scrollX,y:window.scrollY});d.showModal();var p=dialogPlaces.get(d);window.scrollTo(p.x,p.y);requestAnimationFrame(function(){window.scrollTo(p.x,p.y)});}
function restoreDialogPlace(d){var p=dialogPlaces.get(d);if(!p)return;dialogPlaces.delete(d);window.scrollTo(p.x,p.y);requestAnimationFrame(function(){window.scrollTo(p.x,p.y)});}
var dailyMemo = new WeakMap(), minuteMemo = null, waveDetail = null;
function waveColor(v) {
  return v == null ? palette.muted : v >= 80 ? palette.amber : v <= 20 ? palette.down : palette.aqua;
}
function waveLabel(v) {
  return v == null ? '—' : Math.round(v) + ' / 100 · ' + (v >= 80 ? '高位' : v <= 20 ? '低位' : '中段');
}
function lastIndexAt(rows, key, time) {
  var lo = 0, hi = rows.length;
  while (lo < hi) {
    var mid = (lo + hi) >>> 1;
    if (rows[mid][key] <= time) lo = mid + 1;
    else hi = mid;
  }
  return lo - 1;
}
function dailySnapshot(C) {
  if (!C) return null;
  var memo = dailyMemo.get(C);
  if (memo) return memo;
  var dailyFunds = new Map((FTJ.data().ffRaw || []).filter(function(f){return String(f.t).length===8;}).map(function(f){return [f.t,f];}));
  var funds = [], pos = C.B.map(function(b,i) {
    var hi = b.h, lo = b.l;
    for (var j = Math.max(0,i-19); j < i; j++) { hi = Math.max(hi,C.B[j].h); lo = Math.min(lo,C.B[j].l); }
    if (C.R.ff && C.R.ff[i] != null) funds.push(Object.assign({},dailyFunds.get(b.t),{d:b.t,main:C.R.ff[i]}));
    return hi > lo ? Math.min(100,Math.max(0,100*(b.c-lo)/(hi-lo))) : 50;
  });
  var bars = C.B.map(function(b){ return {d:b.t,o:b.o,h:b.h,l:b.l,c:b.c,v:b.v,a:b.amt}; });
  memo = {pos:pos, rules:window.JLAbsorb && JLAbsorb.compute(bars,funds)};
  dailyMemo.set(C,memo);
  return memo;
}
function getMinuteData(D) {
  var code = String(D.code || '').replace(/^(sh|sz|bj)/i,'');
  var one = D.sets['1分'], five = D.sets['5分'], day = D.sets['日'];
  var demo = (D.files || []).length>0 && D.files.every(function(f){return /演示/.test(f);});
  var offline = !!(window.FTJNet && FTJNet.offline) || navigator.onLine === false;
  if (!minuteMemo || minuteMemo.owner !== D || minuteMemo.one !== one || minuteMemo.five !== five ||
      minuteMemo.day !== day || minuteMemo.offline !== offline || minuteMemo.demo !== demo) {
    minuteMemo = {owner:D,one:one,five:five,day:day,offline:offline,demo:demo,res:null,note:'分钟样本暂缺',at:0};
    var demoOnly=demo && !one && !five && day && day.length;
    if ((one || five) && day && window.JLHL) {
      var minutes = one && five ? five.filter(function(b){return b.t < one[0].t;}).concat(one) : one || five;
      var toDay = function(t){return t.slice(0,4)+'-'+t.slice(4,6)+'-'+t.slice(6,8);};
      var mb = minutes.map(function(b){return Object.assign({},b,{d:toDay(b.t)});});
      var db = day.map(function(b){return Object.assign({},b,{d:toDay(b.t)});});
      var atr = JLHL.atrMap(db);
      var localPos = function(k){return JLHL.dc(mb,mb.map(function(b){return atr[b.d]*JLHL.LV[k];}));};
      minuteMemo.res = {bars:mb,lv:{m1:localPos('m1'),m5:localPos('m5'),m15:localPos('m15')}};
      minuteMemo.m1From=one&&one.length?one[0].t:null;
      minuteMemo.local = true;
      minuteMemo.note = '导入分钟行情';
    } else if (offline) minuteMemo.note = '离线 · 需日线及1或5分K';
    else if (demo) minuteMemo.note = '演示仅含日线';
  }
  var cache = minuteMemo;
  if (!cache.local && !offline && !demo && /^\d{6}$/.test(code) && window.JLHL && !cache.busy && Date.now()-cache.at >= 60000) {
    cache.busy = true; cache.at = Date.now(); cache.note = '分钟行情加载中';
    JLHL.fetchAll(code).then(function(raw){
      if (cache !== minuteMemo || FTJ.data() !== D) return;
      cache.res = JLHL.compute(raw.code,raw.bars,raw.days);
      cache.m1From=raw.m1&&raw.m1.length?raw.m1[0].t:null;
      cache.note = '腾讯分钟行情';
    }).catch(function(){ cache.note = cache.res ? '更新失败 · 缓存' : '分钟行情未取到'; })
      .finally(function(){ cache.busy = false; if (cache === minuteMemo && FTJ.data() === D && S.C) {updatePanel();requestDraw();} });
  }
  return cache;
}
function minuteAt(cache,t) {
  if (!cache || !cache.res) return -1;
  var rb = cache.res.bars, j = lastIndexAt(rb,'t',t);
  return j >= 0 && rb[j].t.slice(0,8) === t.slice(0,8) ? j : -1;
}
function chartWave(C,i) {
  if (C.lv === '日') return dailySnapshot(C).pos[i];
  var j = minuteAt(minuteMemo,C.B[i].t);
  if (j < 0) return null;
  return minuteMemo.res.lv[C.lv === '5分' ? 'm5' : C.lv === '1分' ? 'm1' : 'm15'].pos[j];
}
function miniWaveSVG(values, end, bars, intraday, count) {
  if (end < 0 || values[end] == null) return '';
  var start = Math.max(0,end-(count||48)+1);
  if (intraday) while (start < end && bars[start].t.slice(0,8) !== bars[end].t.slice(0,8)) start++;
  var x = function(i){return end === start ? 118 : 2+116*(i-start)/(end-start);};
  var y = function(v){return 34-.30*v;}, path = '', next = 'M';
  for (var j=start;j<=end;j++) {
    if (values[j] == null) {next='M'; continue;}
    path+=next+x(j).toFixed(1)+' '+y(values[j]).toFixed(1)+' '; next='L';
  }
  return '<svg viewBox="0 0 120 38" preserveAspectRatio="none" aria-hidden="true"><path class="guide" d="M2 10H118 M2 28H118"/><path class="trace" d="'+path+'"/><path class="guide" d="M118 2V36"/><circle cx="'+x(end)+'" cy="'+y(values[end])+'" r="2" fill="'+waveColor(values[end])+'"/></svg>';
}
function checkBars(D){var out=[],lvs=Object.keys(D.sets);
  lvs.forEach(function(lv){var B=D.sets[lv],m=/(\d+)分/.exec(lv),step=m?+m[1]:0,days={},dup=0,uns=0,i;
    for(i=0;i<B.length;i++){if(i&&B[i].t===B[i-1].t)dup++;if(i&&B[i].t<B[i-1].t)uns++;if(step){var d=B[i].t.slice(0,8);(days[d]=days[d]||[]).push(B[i].t.slice(8,12))}}
    if(dup)out.push(lv+'：有 '+dup+' 根时间重复');if(uns)out.push(lv+'：时间顺序错乱 '+uns+' 处');
    if(step){var ds=Object.keys(days).sort(),exp=240/step,bad=ds.slice(0,-1).filter(function(d){return days[d].length!==exp});
      if(bad.length)out.push(lv+'：'+bad.length+' 个交易日根数不是 '+exp+'（如 '+bad[0].slice(4,6)+'-'+bad[0].slice(6)+' 有 '+days[bad[0]].length+' 根），可能缺K线');
      if(ds.some(function(d){return days[d].indexOf('0930')>=0}))out.push(lv+'：出现 09:30 的K线，疑似标的是开始时间；多周期合成需要「结束时间」')}});
  var day=D.sets['日'],mns=lvs.filter(function(l){return/分/.test(l)&&D.sets[l].length});
  if(day&&mns.length){var dm={},md={};day.forEach(function(b){dm[b.t.slice(0,8)]=b.c});
    /* 12-05b: 每个分钟周期都和日线比同日 15:00 收盘(原来只比第一个) */
    mns.forEach(function(mn){var last={},bad=0,n=0;D.sets[mn].forEach(function(b){if(b.t.slice(8,12)==='1500')last[b.t.slice(0,8)]=b.c;md[b.t.slice(0,8)]=1});
      Object.keys(last).forEach(function(d){if(dm[d]){n++;if(Math.abs(last[d]/dm[d]-1)>.005)bad++}});
      if(bad)out.push('日线与'+mn+'有 '+bad+'/'+n+' 天收盘价相差超 0.5%，可能前复权与不复权混用')});
    var stray=Object.keys(md).filter(function(d){return!dm[d]});
    if(stray.length)out.push('分钟线有 '+stray.length+' 个交易日不在日线里（如 '+stray[0]+'），两边时间或复权口径可能不同')}
  return out}
var divergenceCache=new WeakMap(), qualityCache=new WeakMap();
function divergenceEvents(C,k) {
  var byType=divergenceCache.get(C);
  if (!byType) {byType={};divergenceCache.set(C,byType);}
  if (byType[k]) return byType[k];
  var f=C.R.ffx && C.R.ffx[k];
  if (!f || C.n<26) return null;
  var roll=[],count=[],events=[],last={top:-9,bottom:-9};
  for (var i=0;i<C.n;i++) {
    var sum=0,n=0;
    for(var j=Math.max(0,i-4);j<=i;j++) if(f[j]!=null){sum+=f[j];n++;}
    roll.push(n>=3?sum:null);count.push(n);
    if(i<20 || roll[i]==null)continue;
    var hi=-Infinity,lo=Infinity,high=i-19,low=high;
    for(j=i-19;j<=i;j++){
      var c=C.B[j].c;hi=Math.max(hi,c);lo=Math.min(lo,c);
      if(j<=i-3 && c>=C.B[high].c)high=j;
      if(j<=i-3 && c<=C.B[low].c)low=j;
    }
    function add(kind,ref){
      events.push({i:i,t:C.B[i].t,k:kind==='top'?'顶背离':'底背离',prevT:C.B[ref].t,
        prev:roll[ref],now:roll[i],beforeCount:count[ref],nowCount:count[i],close:C.B[i].c,prevClose:C.B[ref].c});
      last[kind]=i;
    }
    if(C.B[i].c>=hi && roll[high]!=null && roll[i]<roll[high] && i-last.top>=5)add('top',high);
    if(C.B[i].c<=lo && roll[low]!=null && roll[i]>roll[low] && i-last.bottom>=5)add('bottom',low);
  }
  byType[k]=events;return events;
}
function magnitude(v){
  var a=Math.abs(v);
  return new Intl.NumberFormat('zh-CN',{maximumFractionDigits:a>=1e4?1:0}).format(a>=1e8?a/1e8:a>=1e4?a/1e4:a)+(a>=1e8?'亿':a>=1e4?'万':'元');
}
function flowWords(v){return v===0?'收支持平':(v>0?'净流入 ':'净流出 ')+magnitude(v);}
function flowDifference(e){
  var delta=magnitude(e.now-e.prev),top=e.k==='顶背离';
  return e.now>=0 && e.prev>=0 ? (top?'少流入 ':'多流入 ')+delta :
    e.now<=0 && e.prev<=0 ? (top?'多流出 ':'少流出 ')+delta :
    e.now>0?'从净流出转为净流入':'从净流入转为净流出';
}
function divergenceCard(e,lv){
  var top=e.k==='顶背离', delta=flowDifference(e);
  var phrase=e.prev>0 && e.now>0?(top?'流入变少':'流入变多'):
    e.prev<0 && e.now<0?(top?'流出变多':'流出变少'):delta;
  var point=top?'高点':'低点',max=Math.max(Math.abs(e.prev),Math.abs(e.now),1);
  function row(label,v){
    var width=(Math.abs(v)*100/max).toFixed(2);
    return '<div class="cmpRow"><span>'+label+'</span><div class="cmpTrack" aria-hidden="true"><i class="'+(v<0?'out':'into')+'" style="width:'+width+'%"></i></div><b class="'+(v<0?'downText':'upText')+'">'+flowWords(v)+'</b></div>';
  }
  return '<article class="divEvent"><small>'+shortT(e.t)+' · '+(lv==='日'?'日线':lv)+' · <b class="'+(top?'downText':'upText')+'">'+e.k+'</b></small><h3 class="'+(top?'downText':'upText')+'">股价到'+point+'，'+phrase+'</h3>'+
    row('上次'+point,e.prev)+row('这次'+point,e.now)+
    '<details class="cmpMath"><summary>看差额</summary><p>'+shortT(e.prevT)+' 至 '+shortT(e.t)+'　'+delta+'。'+
    (e.beforeCount<5||e.nowCount<5?'有记录的根数：上次 '+e.beforeCount+'，这次 '+e.nowCount+'。':'')+'</p></details></article>';
}
function renderComparisons(host,events,lv,key,empty){
  var signature=key+'|'+lv+'|'+events.map(function(e){return [e.t,e.k,e.prevT,e.prev,e.now,e.beforeCount,e.nowCount].join('/')}).join('|')+'|'+empty;
  if(host.dataset.signature===signature)return;
  host.dataset.signature=signature;
  if(!events.length){host.textContent=empty;return;}
  host.innerHTML='<div class="cmpCards">'+events.map(function(e){return divergenceCard(e,lv);}).join('')+'</div>';
}
function priceFlowSummary(C,i){
  var k=S.flowClass||'main',name={main:'主力',xl:'超大单',lge:'大单',mid:'中单',sm:'小单'}[k];
  var list=divergenceEvents(C,k),rows=list?list.filter(function(e){return e.i<=i;}).slice(-3).reverse():[];
  var D=FTJ.data(),cached=qualityCache.get(C);
  if(!cached){cached=checkBars(D);qualityCache.set(C,cached);}
  /* 12-05b: 体检三态 —— 发现异常 > 数据不足 > 确认正常 */
  var lack=[];(function(){var lvs=Object.keys(D.sets),day=D.sets['日'],mns=lvs.filter(function(l){return/分/.test(l)&&D.sets[l].length});
    if(C.n<60)lack.push('当前'+C.lv+'只有 '+C.n+' 根（多数副图要 60 根以上才稳）');
    if(!mns.length)lack.push('没有分钟线，分钟级副图和分时位置看不了');
    else if(day){var dd=day[day.length-1].t.slice(0,8),ds={};mns.forEach(function(mn){D.sets[mn].forEach(function(b){ds[b.t.slice(0,8)]=1})});var ms=Object.keys(ds).sort();if(ms.length&&ms[ms.length-1]<dd)lack.push('分钟线只到 '+ms[ms.length-1]+'，日线到 '+dd)}
    if(!day)lack.push('没有日线，波段位置和日线资金看不了')})();
  var qState=cached.length?'bad':lack.length?'lack':'ok';
  $('qualityTitle').innerHTML='<span>数据体检</span><b class="'+(qState==='bad'?'warnText':qState==='ok'?'okText':'lackText')+'">'+(qState==='bad'?'发现异常 · '+cached.length+' 项需核对':qState==='lack'?'已查项目正常 · '+lack.length+' 项数据不足':'确认正常')+'</b>';
  $('qualityBody').textContent=(cached.length?'发现异常：'+cached.join('。'):'确认正常：已查K线重复、时间顺序、每个交易日根数、跨周期同日收盘价。')+(lack.length?'　数据不足（不算错，但对应副图不可信）：'+lack.join('；')+'。':'');
  var latest=rows[0];
  $('divTitle').innerHTML='<span>量价背离 · '+esc(name)+'</span>'+(latest?'<b class="'+(latest.k==='顶背离'?'downText':'upText')+'">'+shortT(latest.t)+' · '+latest.k+'</b><span class="'+(latest.k==='顶背离'?'downText':'upText')+'">'+esc(flowDifference(latest))+'</span>':'<b>暂无记录</b>');
  var empty=!C.R.ffx||!C.R.ffx[k]?'该周期缺'+name+'净额。':i<25?'至少需要 26 根行情。':'截至所选时间没有符合条件的背离。';
  renderComparisons($('divRows'),rows,C.lv,D.code+'|'+k,empty);
}
window.FTJRead={health:checkBars,events:divergenceEvents,card:divergenceCard,renderComparisons:renderComparisons};
function intradaySVG(d,period) {
  var end=d.end,bars=d.bars,day=bars[end].t.slice(0,8),start=end;
  while(start>0 && bars[start-1].t.slice(0,8)===day)start--;
  var left=12,right=462,top=12,bottom=128;
  function x(t){var n=+t.slice(8,10)*60+(+t.slice(10,12));return left+(right-left)*Math.max(0,Math.min(240,n<=690?n-570:n-660))/240;}
  function y(v){return bottom-(bottom-top)*v/100;}
  var path='',dots='',shade='',cmd='M';
  for(var j=start;j<=end;j++){
    var v=d.values[j],t=bars[j].t;
    if(v==null || (period==='m1' && t<d.from)){cmd='M';continue;}
    var xx=x(t).toFixed(2);
    path+=cmd+xx+' '+y(v).toFixed(2)+' ';cmd='L';
    if(v<=20 || v>=80){var edge=v<=20?20:80;shade+='<path stroke="'+(v<=20?'#48c99c':'#f48479')+'" opacity=".35" stroke-width="2" d="M'+xx+' '+y(edge)+'V'+y(v)+'"/>';}
  }
  function point(t,high,candidate){
    if(!t || t.slice(0,8)!==day || t>bars[end].t || (period==='m1'&&t<d.from))return;
    var col=high?'#ff666e':'#45d99f';
    dots+='<circle cx="'+x(t)+'" cy="'+y(high?100:0)+'" r="3.1" stroke="'+col+'" fill="'+(candidate?'#202127':col)+'"/>';
  }
  d.level.piv.forEach(function(p){
    var confirmed=p.tc || (bars[p.ic]||{}).t;
    if(confirmed && confirmed<=bars[end].t)point(p.t||(bars[p.i]||{}).t,p.k==='H',false);
  });
  var candidate=d.level.cand;
  if(end===bars.length-1 && candidate)point(candidate.t||(bars[candidate.i]||{}).t,candidate.k==='H',true);
  var guides='',labels='';
  [80,20].forEach(function(v){guides+='<path class="guide" style="stroke:'+(v===80?'#ce626a':'#56ab88')+'" d="M12 '+y(v)+'H462"/>';labels+='<text x="469" y="'+(y(v)+3)+'">'+v+'</text>';});
  var code=String(FTJ.data().code||'').replace(/^(sh|sz|bj)/i,'');
  try{
    var saved=JSON.parse(localStorage.getItem('zp_huo_hl_v1')||'{}'),sym=window.JLHL?JLHL.pfx(code):code;
    (saved[code]||saved[sym]||[]).forEach(function(line){
      var v=line.v,lv=period==='m1'?'1分':'15分';
      if(!String(line.id).startsWith('波段位置|') || String(line.lv)!==lv || !Number.isFinite(v) || v<0 || v>100)return;
      guides+='<path style="stroke:#8cbbff;stroke-dasharray:6 4" d="M12 '+y(v)+'H462"/>';
      labels+='<rect x="489" y="'+(y(v)-7)+'" width="36" height="14" rx="3" fill="#161c29" stroke="#97bbed" stroke-width=".7"/><text x="507" text-anchor="middle" y="'+(y(v)+3.5)+'">'+v.toFixed(1)+'</text>';
    });
  }catch(e){}
  var times=['09:30','10:30','11:30/13:00','14:00','15:00'].map(function(t,i){return '<text x="'+(left+i*(right-left)/4)+'" text-anchor="'+(i===0?'start':i===4?'end':'middle')+'" y="148">'+t+'</text>';}).join('');
  return '<svg class="sessionWave" viewBox="0 0 528 154" role="img" aria-label="交易时段波段位置与已确认高低点">'+guides+shade+'<path class="trace" d="'+path+'"/>'+dots+labels+times+'</svg>';
}
function flowPreview(C,i) {
  var f = C.R.ff, roll = C.R.roll;
  if (!f || !roll) return '<small>当前周期缺主力净额</small>';
  var start = Math.max(0,i-35), max = 1, bars = '', line = '', next = 'M';
  for (var j=start;j<=i;j++) max=Math.max(max,Math.abs(f[j]||0),Math.abs(roll[j]||0));
  for (j=start;j<=i;j++) {
    var x = 2+116*(j-start)/Math.max(1,i-start), v = f[j];
    if (v == null) {next='M'; continue;}
    var y = 19-16*v/max;
    bars+='<path stroke="'+(v>=0?palette.up:palette.down)+'" stroke-width="2" d="M'+x+' 19V'+y+'"/>';
    if (roll[j]!=null) {line+=next+x+' '+(19-16*roll[j]/max)+' '; next='L';}
    else next='M';
  }
  return '<svg viewBox="0 0 120 38" preserveAspectRatio="none" aria-hidden="true"><path class="guide" d="M0 19H120"/>'+bars+'<path class="trace" style="stroke:#ffd23f" d="'+line+'"/></svg><small>黄线 · '+(C.lv==='日'?'近5日合计':'日内累计')+' '+(roll[i]==null?'—':money(roll[i]))+'</small>';
}
function renderWaveOverview(C,i) {
  var D=FTJ.data(), t=C.B[i].t, date=t.slice(0,8), time=t.length===8?t+'1500':t;
  var daily=D.sets['日']?FTJ.compute('日'):null, snap=dailySnapshot(daily);
  var di=daily?lastIndexAt(daily.B,'t',date):-1;
  if (di>=0 && t.length>8 && daily.B[di].t===date && t.slice(8,12)<'1500') di--;
  var dv=di<0?null:snap.pos[di], cache=getMinuteData(D), mi=minuteAt(cache,time);
  var first=mi>=0 && cache.m1From && cache.res.bars[mi].t>=cache.m1From?mi:-1;
  var mv=mi<0?null:cache.res.lv.m15.pos[mi], rule=null;
  if (di>=0 && snap.rules) {
    var rows=snap.rules.rows, rd=daily.B[di].t, iso=rd.slice(0,4)+'-'+rd.slice(4,6)+'-'+rd.slice(6,8);
    var ri=lastIndexAt(rows,'d',iso);
    if(ri>=0 && rows[ri].d===iso) rule=JLAbsorb.at(snap.rules,ri);
  }
  var av=di>=0?maAt(daily.B,di,20):null;
  var atr=di>=0 && daily.R.atr?daily.R.atr[di]:null;
  var band=av>0 && atr>0 ? fmt(av-atr*.5)+'–'+fmt(av+atr*.5) : '—';
  var html='<button type="button" class="glanceMetric" data-wave-open="day"><small>日线位置 · 近20日 · 查看</small><strong style="color:'+waveColor(dv)+'">'+waveLabel(dv)+'</strong>'+
    (di<0?'':miniWaveSVG(snap.pos,di,daily.B,false))+'<small>'+(di<0?'日线暂缺':shortT(daily.B[di].t)+' · '+Math.min(di+1,20)+'日区间')+'</small></button>';
  html+='<button type="button" class="glanceMetric" data-wave-open="minute"><small>15分级别 · 波段位置</small><strong style="color:'+waveColor(mv)+'">'+waveLabel(mv)+'</strong>'+
    (mi<0?'':miniWaveSVG(cache.res.lv.m15.pos,mi,cache.res.bars,true))+'<small>'+esc(mi<0?(cache.res?'该时点无分钟行情':cache.note):shortT(cache.res.bars[mi].t)+' · '+(mv==null?'波段预热':cache.note))+'</small></button>';
  var oneValue=first<0?null:cache.res.lv.m1.pos[first];
  html+='<button type="button" class="glanceMetric" data-wave-open="m1"><small>分时 · 1分钟波段</small><strong style="color:'+waveColor(oneValue)+'">'+waveLabel(oneValue)+'</strong>'+
    (first<0?'':miniWaveSVG(cache.res.lv.m1.pos,first,cache.res.bars,true))+'<small>'+(first<0?'该时点缺1分行情':shortT(cache.res.bars[first].t))+'</small></button>';
  var flow=C.R.ff && C.R.ff[i];
  html+='<button type="button" class="glanceMetric" data-inspect="主力资金"><small>'+esc(C.lv==='日'?'当日':C.lv)+'主力净额</small><strong class="'+(flow==null?'':flow>=0?'upText':'downText')+'">'+(flow==null?'—':money(flow))+'</strong>'+flowPreview(C,i)+'</button>';
  var detail=rule&&rule.reason?rule.reason:'日线资料不足';
  var pct=rule&&rule.row&&rule.row.flow5;
  S.wave={dv:dv,band:band,svg:di<0?'':miniWaveSVG(snap.pos,di,daily.B,false),rule:rule,daily:daily,di:di};
  $('waveOverviewBody').innerHTML='';
  $('waveRule').innerHTML='<span>日线波段</span><b style="color:'+(rule?rule.color:palette.amber)+'">'+esc(rule?rule.label:'资料不足')+'</b><span>MA20 回踩观察区 '+esc(band)+'</span>';
  $('waveRuleDetail').textContent=detail+'　'+(pct==null?'近5日资金占比暂缺。':'近5日主力占比之和 '+pct.toFixed(2)+' 个百分点'+(rule.row.flowEstimated?'（含折算）':'')+'。')+' 观察区按 MA20 ± 0.5 ATR；位置 80 / 20 标记高低区。';
  $('waveOverview').hidden=false;
  waveDetail={
    day:{title:'日线波段位置',values:snap?snap.pos:[],bars:daily?daily.B:[],end:di,note:'收盘在近20个交易日高低区间的位置'},
    m1:{title:'分时波段位置 · 1分钟',values:cache.res?cache.res.lv.m1.pos:[],bars:cache.res?cache.res.bars:[],level:cache.res&&cache.res.lv.m1,from:cache.m1From,end:first,note:first<0?(cache.res?'所选时点无1分行情':cache.note):cache.note},
    minute:{level:cache.res&&cache.res.lv.m15,title:'15分级别波段位置',values:cache.res?cache.res.lv.m15.pos:[],bars:cache.res?cache.res.bars:[],end:mi,note:cache.note}
  };
  renderInlineWave();
  if ($('waveDialog').open) drawWaveDetail($('waveDialog').dataset.period);
}
function wavePaneHTML(d) {
  var available=d && d.end>=0 && Number.isFinite(d.values[d.end]);
  var status=d && d.note || '等待分钟行情';
  var asof=d && d.end>=0?shortT(d.bars[d.end].t):'';
  var chart=available?intradaySVG(d,'m1'):'<div class="waveEmpty">'+esc(status)+(d && d.end>=0?' · 指标预热中':' · 需要所选交易日的1分钟K线及日线ATR历史')+'</div>';
  return {value:available?'波段位置 · 分时　'+d.values[d.end].toFixed(1):'波段位置 · 分时　—',chart:chart,source:[asof,status].filter(Boolean).join(' · ')};
}
function renderInlineWave() {
  if(!waveDetail)return;
  var data=wavePaneHTML(waveDetail.m1),panel=$('inlineWave'),work=$('waveTabMount');
  panel.hidden=false;
  panel.querySelector('.waveValue').textContent=data.value;
  panel.querySelector('.waveGraph').innerHTML=data.chart;
  panel.querySelector('.waveSource').textContent=data.source;
  if(work)work.innerHTML='<section class="wavePane" aria-label="波段位置副图">'+panel.innerHTML+'</section>';
}
window.FTJRenderWavePane=renderInlineWave;
document.addEventListener('click',function(e){
  if(!e.target.closest('[data-expand-wave]')||!waveDetail)return;
  drawWaveDetail('m1');showDialogStable($('waveDialog'));
});
function drawWaveDetail(period) {
  var d=waveDetail && waveDetail[period];
  if (!d) return;
  var dialog=$('waveDialog'), available=d.end>=0 && (period==='day'?d.values[d.end]!=null:d.values.some(function(v,i){return i<=d.end && d.bars[i].t.slice(0,8)===d.bars[d.end].t.slice(0,8) && (period!=='m1'||d.bars[i].t>=d.from) && Number.isFinite(v);}));
  dialog.querySelectorAll('[data-wave-period]').forEach(function(b){b.setAttribute('aria-pressed',String(b.dataset.wavePeriod===period))});
  dialog.dataset.period=period;
  $('waveDialogTitle').textContent=d.title;
  $('waveDialogChart').innerHTML=available?(period==='day'?miniWaveSVG(d.values,d.end,d.bars,false,180):intradaySVG(d,period)):'该时点没有可绘制的波段位置。';
  $('waveDialogNote').textContent=(d.end<0?'':shortT(d.bars[d.end].t)+' · '+waveLabel(d.values[d.end])+'　')+d.note+(period==='day'?'':' · 红点为确认高点，绿点为确认低点，空心为候选。');
}
$('waveDialog').addEventListener('click',function(e){var b=e.target.closest('[data-wave-period]');if(b)drawWaveDetail(b.dataset.wavePeriod);});
$('recentRead').addEventListener('click',function(e){var b=e.target.closest('[data-wave-open]');if(!b||!waveDetail)return;drawWaveDetail(b.dataset.waveOpen);showDialogStable($('waveDialog'));});
$('waveOverview').addEventListener('click',function(e){
  var b=e.target.closest('[data-wave-open]');if(!b)return;
  drawWaveDetail(b.dataset.waveOpen);showDialogStable($('waveDialog'));
});
var flowHistoryCache = new WeakMap();
var drawnTurns = [];
function signalAt(C,i) {
  var layer=$('turnLayer').value;
  if(layer==='量价背离')return flowHistory(C).labels[i]||'';
  return (C.sig[layer]||[])[i]||'';
}
function isUpperMark(label){return label==='底背离'||(label!=='顶背离'&&sigDir(label)>0);}
function flowHistory(C) {
  var layer=$('turnLayer').value,byLayer=flowHistoryCache.get(C);
  if(!byLayer){byLayer={};flowHistoryCache.set(C,byLayer);}
  if(byLayer[layer])return byLayer[layer];
  var labels=C.sig[layer]||[],amounts=C.R.ff||[],history={indices:[],covered:0,labels:labels};
  if(layer==='量价背离'){
    labels=[];(divergenceEvents(C,'main')||[]).forEach(function(x){labels[x.i]=x.k;});
    history.labels=labels;
  }
  history.covered=(layer==='主力资金'||layer==='量价背离')?amounts.filter(Number.isFinite).length:(C.sig[layer]?C.n:0);
  labels.forEach(function(label,i){if(label && (layer!=='主力资金'||Number.isFinite(amounts[i])))history.indices.push(i);});
  byLayer[layer]=history;
  return history;
}
function renderFlowHistory(C,i) {
  if (S.view !== '3d') return;
  var history=flowHistory(C), indices=history.indices, next=0;
  while (next<indices.length && indices[next]<i) next++;
  var selected=indices[next]===i, prev=next-1, after=selected?next+1:next;
  var origin=selected?i:indices[prev], label=origin==null?'':signalAt(C,origin);
  var b=C.B[i], amount=C.R.ff && C.R.ff[i], roll=C.R.roll && C.R.roll[i], wave=chartWave(C,i);
  var name=C.lv==='日'?'近5日合计':'当日累计';
  var layer=$('turnLayer').value;
  $('turnUp').textContent=layer==='主力资金'?'净流入':layer==='量价背离'?'底背离':'向上信号';
  $('turnDown').textContent=layer==='主力资金'?'净流出':layer==='量价背离'?'顶背离':'向下信号';
  $('turnRule').textContent=layer+' · '+(layer==='主力资金'?name+'穿越零线 · ':'')+'历史 '+indices.length+' 次';
  $('turnStatus').textContent=!history.covered?'当前周期缺'+layer+'数据':origin==null?'截至此时无触发':
    (selected?'本根':'上次')+' '+label+(selected?'':' · '+shortT(C.B[origin].t));
  $('turnStatus').dataset.side=label?(isUpperMark(label)?'up':'down'):'';
  $('turnValues').textContent=shortT(b.t)+'　收 '+fmt(b.c)+'　波段 '+(wave==null?'—':Math.round(wave)+'/100')+
    '　主力单根 '+(amount==null?'—':money(amount))+'　'+name+' '+(amount==null||roll==null?'—':money(roll));
  $('turnOHLC').textContent='开 '+fmt(b.o)+'　高 '+fmt(b.h)+'　低 '+fmt(b.l);
  $('turnPrev').disabled=prev<0;
  $('turnNext').disabled=after>=indices.length;
  $('turnPrev').value=prev<0?'':indices[prev];
  $('turnNext').value=after>=indices.length?'':indices[after];
}
function selectTurn(i) {
  S.playing=false;
  $('playBtn').textContent='回放';
  setCursor(i);
}
$('turnLayer').addEventListener('change',function(){if(S.C){renderFlowHistory(S.C,S.cursor);requestDraw();}});
$('turnHistory').addEventListener('click',function(e){
  var button=e.target.closest('button');
  if (button && !button.disabled && button.value!=='') selectTurn(Number(button.value));
});
function drawFlowTurns(C,d,xAt,priceY) {
  drawnTurns=[];
  var indices=flowHistory(C).indices, end=d.i0+d.N;
  indices.forEach(function(i){
    if (i<d.i0 || i>=end || (S.playing && i>S.cursor)) return;
    var incoming=isUpperMark(signalAt(C,i)), direction=incoming?1:-1;
    var b=C.B[i], p=proj(xAt(i-d.i0),priceY(incoming?b.l:b.h),0);
    var y=p.y+direction*12, x=p.x, size=i===S.cursor?5:3.5;
    var color=incoming?palette.up:palette.down;
    ctx.strokeStyle=color;ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(x,p.y);ctx.lineTo(x,y);ctx.stroke();
    ctx.beginPath();ctx.arc(x,y,size,0,Math.PI*2);ctx.fillStyle=color;ctx.fill();
    ctx.strokeStyle='#171820';ctx.lineWidth=1.4;ctx.stroke();
    if(i===S.cursor){ctx.beginPath();ctx.arc(x,y,size+3,0,Math.PI*2);ctx.strokeStyle=color;ctx.lineWidth=1;ctx.stroke();}
    drawnTurns.push({x:x,y:y,index:i});
  });
}
function hitTurn(x,y) {
  var best=-1, dist=10;
  drawnTurns.forEach(function(p){
    var gap=Math.hypot(x-p.x,y-p.y);
    if (gap<dist) {dist=gap;best=p.index;}
  });
  return best;
}
function paintWaveRing(C,i,point) {
  var v=chartWave(C,i);
  if (v==null) return;
  ctx.beginPath();ctx.arc(point.x,point.y,8,0,Math.PI*2);ctx.strokeStyle=waveColor(v);ctx.lineWidth=2;ctx.stroke();
}
function getC(){try{var D=FTJ.data();if(!D||!D.sets||!D.sets[FTJ.ui.lv])return null;return FTJ.compute(FTJ.ui.lv)}catch(e){return null}}
function visibleCount(C){return Math.min(C.n,S.view==='3d'?(C.lv==='日'?54:96):90)}
function ensureWindow(C){var N=visibleCount(C),start=Math.max(0,Math.min(C.n-N,S.viewStart||0));if(S.cursor<start)start=S.cursor;else if(S.cursor>=start+N)start=S.cursor-N+1;S.viewStart=Math.max(0,Math.min(C.n-N,start));}
function dateSpan(a,b){a=String(a||'');b=String(b||'');return a.slice(0,4)+'-'+a.slice(4,6)+'-'+a.slice(6,8)+' ~ '+b.slice(0,4)+'-'+b.slice(4,6)+'-'+b.slice(6,8)}
function refresh(force){var C=getC(),D=FTJ.data();if(!C){if(FTJ.pool().length>=2)showPool();else{S.C=null;$('recentRead').replaceChildren();$('waveOverview').hidden=true;drawEmpty()}return}document.body.classList.remove('poolMode');$('stage').classList.toggle('t3d',S.view==='3d');S.playing=false;$('playBtn').disabled=false;$('cursorRange').disabled=false;var b=C.B[C.n-1],sig=[D.code,C.lv,C.n,b.c,C.R.res[C.n-1]].join('|');if(!force&&sig===S.sig&&S.C===C)return;var goLatest=force||!S.C||S.C.lv!==C.lv||S.dataset!==D||S.cursor===S.C.n-1;S.sig=sig;S.C=C;S.dataset=D;if(goLatest||S.cursor<0||S.cursor>=C.n)S.cursor=C.n-1;if(goLatest)S.viewStart=Math.max(0,C.n-visibleCount(C));else ensureWindow(C);
 $('cursorRange').max=C.n-1;$('cursorRange').value=S.cursor;$('dataMode').textContent=D.files&&D.files.length&&D.files.every(function(x){return/演示/.test(x)})?'DEMO / 演示数据':D.barsSource&&/腾讯/.test(D.barsSource)?'TENCENT / 前复权日线':D.files&&D.files.some(function(x){return/金粼自动/.test(x)})?'JINLIN / 自动日线':'LOCAL / 本地数据';
 $('mRange').textContent=dateSpan(C.B[0].t,b.t);$('mRange').title=shortT(C.B[0].t)+' ~ '+shortT(b.t);$('mBars').textContent=C.n+' 根';$('mPeriod').textContent=C.lv==='日'?'日线':C.lv;
 var covered=C.R.ff?C.R.ff.filter(function(v){return v!=null}).length:0;$('mFlow').textContent=covered?Math.round(covered/C.n*100)+'%':'无数据';
 $('filePill').textContent=D.barsSource?(D.barsSource+(D.ffSrc?' · '+D.ffSrc:'')):(D.files||[]).slice(-2).join(' · ')||'原公式保留 · 本地存储仅当前浏览器';updatePanel();syncWaveCursor();requestDraw()}
function current(){var C=S.C;if(!C)return null;var i=Math.max(0,Math.min(C.n-1,S.cursor));return{C:C,b:C.B[i],i:i}}
function maAt(B,i,n){if(i+1<n)return null;var s=0;for(var j=i-n+1;j<=i;j++)s+=B[j].c;return s/n}
function sigDir(lab){return/顶|转绿|跌停|空↓|下穿|转出|补缺|低开/.test(lab)?-1:1}
function resAt(C,i){var up=[],dn=[];Object.keys(C.sig).forEach(function(k){if(k==='缺口'||!C.sig[k])return;var lab=C.sig[k][i];if(!lab)return;(sigDir(lab)>0?up:dn).push({k:k,lab:lab,i:i})});return{up:up,dn:dn,net:up.length-dn.length}}
function recentRes(C,i){var win=C.lv==='日'?5:30,up=[],dn=[];Object.keys(C.sig).forEach(function(k){if(k==='缺口'||!C.sig[k])return;for(var j=i;j>=Math.max(0,i-win+1);j--){var lab=C.sig[k][j];if(!lab)continue;var x={k:k,lab:lab,i:j};(sigDir(lab)>0?up:dn).push(x);break}});return{up:up,dn:dn,win:win}}
function markDate(C,j,i){return j===i?'当前':shortT(C.B[j].t).slice(C.lv==='日'?5:0)}
function turnAlerts(C,i){var out=[],watch={'三线':['顶'],'RSO':['下穿'],'DK':['空↓'],'庄控':['转绿'],'主力资金':['转出']};Object.keys(watch).forEach(function(k){var a=C.sig[k],lab=a&&a[i];if(lab&&watch[k].indexOf(lab)>=0)out.push(k+'「'+lab+'」')});if(C.R.zd&&C.R.zd.顶柱&&C.R.zd.顶柱[i])out.push('趋势「顶柱」');if(i>0&&C.R.huo&&C.R.huo.H1){var h=C.R.huo.H1;if(h[i]>=5&&h[i]<h[i-1])out.push('乖离H1高位回落 '+fmt(h[i],1)+'%')}return out}
function recentAnalysis(C,i){
 var B=C.B,b=B[i],unit=C.lv==='日'?'日':'根',rets=[5,10,20,60].map(function(n){return{n:n,v:i>=n?(b.c/B[i-n].c-1)*100:null}}),ma5=maAt(B,i,5),ma10=maAt(B,i,10),ma20=maAt(B,i,20);
 var hi=-Infinity,lo=Infinity;for(var j=Math.max(0,i-19);j<=i;j++){hi=Math.max(hi,B[j].h);lo=Math.min(lo,B[j].l);}var dd=isFinite(hi)?(b.c/hi-1)*100:null,near=dd!=null&&dd>=-3,r20=rets[2].v,res=resAt(C,i).net,score=0,why=[];
 var recentFlow=C.R.ff&&C.R.ff.slice(Math.max(0,i-4),i+1);var flow5=recentFlow&&recentFlow.length===5&&recentFlow.every(function(v){return v!=null})?recentFlow.reduce(function(a,b){return a+b},0):null
 var top5=!!(C.sig['三线']&&C.sig['三线'][i]==='顶'),trendTop=!!(C.R.zd&&C.R.zd.顶柱&&C.R.zd.顶柱[i]);
 if(ma5!=null&&ma10!=null){if(b.c<ma5){score--;why.push('收盘在MA5下')}else{score++;why.push('收盘在MA5上')}if(ma5<ma10){score--;why.push('MA5低于MA10')}else{score++;why.push('MA5高于MA10')}}
 if(ma10!=null&&ma20!=null){if(ma10<ma20)score--;else score++}
 if(r20!=null){if(r20<=-5)score--;else if(r20>=5)score++}
 if(res<=-3){score-=2;why.push('当前共振空 '+Math.abs(res))}else if(res>=3){score+=2;why.push('当前共振多 '+res)}
 if(flow5!=null&&flow5<0){score--;why.push('近5'+unit+'主力净流出 '+money(flow5))}else if(flow5!=null&&flow5>0){score++;why.push('近5'+unit+'主力净流入 '+money(flow5))}
 if(top5)why.unshift('当前三线「顶」');if(trendTop)why.unshift('当前趋势「顶柱」');
 var weak=b.c<ma5||res<=-2||(flow5!=null&&flow5<0),risk=i>=20&&(((top5||trendTop)&&(near||weak))||(near&&r20!=null&&r20>=12&&weak));
 var state=i<20?'样本不足':res<=-3?'副图共振空':res>=3?'副图共振多':risk?'有到顶风险，非副图共振空':score<=-2?'偏弱，不是共振空':score>=2?'偏强，不是共振多':'震荡，无共振',cl=i<20?'':res<=-3?'bear':res>=3?'bull':risk?'risk':score<=-2?'bear':score>=2?'bull':'';
 if(!why.length)why.push('均线与副图尚未形成同向信号');return{state:state,cl:cl,rets:rets,why:why.slice(0,3),flow5:flow5,unit:unit,dd:dd,ma20:ma20,hi20:hi,lo20:lo}
}
function tradeHTML(C,i){
 var w=S.wave||{},rule=w.rule,daily=w.daily,R=rule&&daily&&dailySnapshot(daily).rules?dailySnapshot(daily).rules.rows:null;
 if(!rule||!R||!R.length)return '';
 if(rule.bi==null)return '<section class="tradeRead"><div class="tradeHead"><b>规则进出 · 尚未形成进场参考</b><span>历史规则复盘，非实盘成交</span></div><p>截至 '+esc(rule.row.d)+'，原规则没有可复核的进场开盘价；未触发不等于没有涨跌。</p></section>';
 var end=rule.ei!=null?rule.ei:Math.min(w.di,R.length-1),seg=R.slice(rule.bi,end+1),last=rule.exit!=null?rule.exit:R[end].c,pnl=(last/rule.entry-1)*100;
 var hi=Math.max.apply(null,seg.map(function(x){return x.h;})),lo=Math.min.apply(null,seg.map(function(x){return x.l;})),status=rule.ei!=null?(rule.expired?'已到期':'已退出'):'跟踪中';
 function cell(label,value,cls){return '<div><small>'+label+'</small><b'+(cls?' class="'+cls+'"':'')+'>'+esc(value)+'</b></div>';}
 return '<section class="tradeRead"><div class="tradeHead"><b>规则进出 · '+status+'</b><span>历史规则复盘，非实盘成交 · 未计费用</span></div><div class="tradeGrid">'+
   cell('进 · 下一交易日开盘',R[rule.bi].d+' · '+fmt(rule.entry))+cell(rule.ei!=null?(rule.expired?'到期 · 收盘':'出 · 下一交易日开盘'):'最新收盘',R[end].d+' · '+fmt(last))+cell('期间最高',fmt(hi))+cell('期间最低',fmt(lo))+cell('参考涨跌',(pnl>=0?'+':'')+fmt(pnl,1)+'%',pnl>=0?'upText':'downText')+'</div></section>';
}
function renderRecent(C,i){
 var a=recentAnalysis(C,i),alerts=turnAlerts(C,i);
 var returns='<div class="recentReturns">'+a.rets.map(function(r){return'<div><small>近'+r.n+a.unit+'</small><b class="'+(r.v==null?'':r.v>=0?'upText':'downText')+'">'+(r.v==null?'—':(r.v>=0?'+':'')+fmt(r.v,1)+'%')+'</b></div>'}).join('')+'</div>';
 var basis='<p class="recentWhy"><b>依据：</b>'+esc(a.why.join('；'))+'。距近20'+a.unit+'高点 '+fmt(a.dd,1)+'%。</p>',warn='',missing='';
 if(alerts.length)warn='<div class="turnAlerts"><b>当前转弱依据（不是历史提醒）</b><span>'+alerts.map(function(x){var name=x.split(/[「H]/)[0];return ['三线','趋势','DK','庄控','RSO','主力资金','乖离'].includes(name)?'<button type="button" data-inspect="'+name+'">'+esc(x)+'</button>':esc(x)}).join(' ')+'</span></div>';
 if(a.flow5==null)missing='<div class="recentMissing">'+(FTJ.data()&&FTJ.data().ffPending?'正在自动补日线主力资金，拉到后按日期对齐。':'近5根主力净额不完整，资金项未计入。')+'</div>';
 try{var D=FTJ.data();if(D&&D.code)localStorage.setItem('jl_cockpit_state_v1',JSON.stringify({code:D.code,lv:C.lv,end:String(C.B[i].t),at:Date.now(),latest:i===C.n-1,state:a.state,why:a.why,alerts:alerts}))}catch(eShare){}
 $('recentRead').innerHTML=returns+verdictHTML(C,i,a)+tradeHTML(C,i)+warn+'<details class="vWhy"><summary>看依据</summary>'+basis+missing+'</details>'
}
function verdictHTML(C,i,a){
  var big=a.cl==='bull'?'偏强':a.cl==='bear'?'偏弱':a.cl==='risk'?'防顶':i<20?'—':'震荡';
  var next=a.ma20==null?'接下来 · 均线样本不足':'接下来 · MA20 '+fmt(a.ma20)+' · 近20'+a.unit+'高 '+fmt(a.hi20)+' / 低 '+fmt(a.lo20);
  var trend='<div class="vCell"><small>趋势 · '+esc(shortT(C.B[i].t))+'</small><b class="recentState '+a.cl+'">'+big+'</b><span>'+esc(a.state)+'</span><span class="trendNext">'+esc(next)+'</span></div>';
  var w=S.wave||{},dv=w.dv,wl=dv==null?'—':Math.round(dv)+' '+(dv>=80?'高位':dv<=20?'低位':'中段');
  var wave='<button type="button" class="vCell" data-wave-open="day"><small>波段位置 · 日线</small><b style="color:'+waveColor(dv)+'">'+wl+'</b>'+(w.svg||'')+'<span>MA20 观察区 '+esc(w.band||'—')+'</span></button>';
  var k=S.flowClass||'main',list=divergenceEvents(C,k),ev=list&&list.filter(function(e){return e.i<=i;}).pop(),fresh=ev&&i-ev.i<=(C.lv==='日'?5:30),fund,D=FTJ.data(),source=D&&D.ffSrc||'资金';
  if(fresh){var mx=Math.max(Math.abs(ev.prev),Math.abs(ev.now),1),bar=function(lab,v){return'<div class="vBar"><em>'+lab+'</em><i class="'+(v<0?'out':'into')+'" style="width:'+(Math.abs(v)*100/mx).toFixed(1)+'%"></i><em class="'+(v<0?'downText':'upText')+'">'+money(v)+'</em></div>'};
    fund='<button type="button" class="vCell" data-inspect="主力资金"><small>资金 · '+esc(shortT(ev.t))+'</small><b class="'+(ev.k==='顶背离'?'downText':'upText')+'">'+ev.k+'</b>'+bar('上次',ev.prev)+bar('这次',ev.now)+'<span>'+esc(flowDifference(ev))+'</span></button>';}
  else{var f5=a.flow5;fund='<button type="button" class="vCell" data-inspect="主力资金"><small>资金 · 近5'+a.unit+'主力</small><b class="'+(f5==null?'':f5>=0?'upText':'downText')+'">'+(f5==null?'—':f5>=0?'流入':'流出')+'</b><span>'+(f5==null?'近5根资金不完整':money(f5))+'</span><span>'+esc(source)+' · 金额非估算</span></button>';}
  return '<div class="verdict">'+trend+wave+fund+'</div>';
}
function updatePanel(){var q=current();if(!q)return;var C=q.C,b=q.b,i=q.i,p=i?C.B[i-1].c:b.o,ch=(b.c/p-1)*100;
 $('qPrice').textContent=fmt(b.c);$('qPrice').className='quotePrice '+(ch>=0?'upText':'downText');$('qChange').innerHTML='<span class="'+(ch>=0?'upText':'downText')+'">'+(ch>=0?'+':'')+fmt(ch)+'%</span><small>'+esc(shortT(b.t))+'</small>';
 $('stageReadout').innerHTML=esc(shortT(b.t))+'<b>开 '+fmt(b.o)+' · 高 '+fmt(b.h)+'</b><b>低 '+fmt(b.l)+' · 收 '+fmt(b.c)+'</b>';$('timeLabel').textContent=shortT(b.t);renderWaveOverview(C,i);priceFlowSummary(C,i);renderRecent(C,i);renderFlowHistory(C,i);   /* 12-05b: 概览/体检/近期分析/规则进出全部按当前光标(原来固定按最新一根) */
 var cur=resAt(C,i),near=recentRes(C,i),r=cur.net,unit=C.lv==='日'?'日':'根',gap=C.sig['缺口']&&C.sig['缺口'][i]?{k:'缺口',lab:C.sig['缺口'][i],i:i}:null,allUp=cur.up.concat(gap&&sigDir(gap.lab)>0?[gap]:[]),allDn=cur.dn.concat(gap&&sigDir(gap.lab)<0?[gap]:[]),title,tc=palette.text;if(cur.net>=3){title='当前共振多 · '+cur.up.length;tc=palette.up}else if(cur.net<=-3){title='当前共振空 · '+cur.dn.length;tc=palette.down}else if(allUp.length>=3||allDn.length>=3){title='当前信号 · 多'+allUp.length+' / 空'+allDn.length;tc=allUp.length>allDn.length?palette.up:palette.down}else if(near.up.length>=3||near.dn.length>=3){title='近'+near.win+unit+' · 多'+near.up.length+' / 空'+near.dn.length;tc=palette.aqua}else{var nearN=near.up.length+near.dn.length;title='当前 '+allUp.length+'多 · '+allDn.length+'空'+(nearN?' · 近'+near.win+unit+' '+nearN+'个':'')}$('resTitle').textContent=title;$('resTitle').style.color=tc;
 var names=function(a){return a.length?a.map(function(x){return x.k+x.lab}).join('、'):'无'};$('resText').textContent='本根K线（'+shortT(C.B[i].t).slice(C.lv==='日'?5:0)+'）'+(gap?'含缺口，':'')+'看多：'+names(allUp)+'；看空：'+names(allDn)+'。共振只数副图、不算缺口：多 '+cur.up.length+'／空 '+cur.dn.length+'。近'+near.win+unit+'另有 '+(near.up.length+near.dn.length)+' 个旧信号，在下面单独标日期，不计入本根。';
 $('resBars').innerHTML=Array.from({length:Math.min(10,i+1)},function(_,z){return resAt(C,i-Math.min(10,i+1)+1+z).net}).map(function(v){return'<i class="'+(v>=3?'pos':v<=-3?'neg':'')+'" style="transform:scaleY('+Math.max(1,Math.min(3,Math.abs(v)/2))+')" title="实际多空差 '+v+'"></i>'}).join('');
 var keys=['波段位置','穿越','三线','乖离','趋势','庄控','阴阳','DK','RSO','主力资金','缺口'];$('signalList').innerHTML=keys.map(function(k){var a=C.sig[k],v='',cl='',state='noSignal';if(k==='波段位置'){var wd=waveDetail&&waveDetail.day,wv=wd&&wd.end>=0?wd.values[wd.end]:null;v=wv==null?'日线暂缺':waveLabel(wv).replace(' / 100 · ',' · ');cl=wv==null?'':wv>=80?'neg':wv<=20?'pos':'';state=wv==null?'missing':'currentSignal';return'<button class="signalItem '+state+'" data-signal="'+k+'"><span class="sName">'+k+'</span><span class="sVal '+cl+'">'+esc(v)+'</span></button>'}if(a){for(var j=i;j>=Math.max(0,i-(C.lv==='日'?5:30));j--)if(a[j]){v=a[j]+' · '+markDate(C,j,i);cl=sigDir(a[j])<0?'neg':'pos';state=j===i?'currentSignal':'recentSignal';break}if(!v)v='近期无信号'}else{v=C.miss[k]==='缺股本'?'缺股本·点此填':C.miss[k]==='缺资金'?'缺资金·点此看':C.miss[k]==='日线暂缺'?'日线暂缺·点此看':C.miss[k]||'未计算';state='missing'}return'<button class="signalItem '+state+'" data-signal="'+k+'"><span class="sName">'+k+'</span><span class="sVal '+cl+'">'+esc(v)+'</span></button>'}).join('')}
function drawEmpty(){$('inlineWave').hidden=true;$('stage').classList.remove('t3d');drawnTurns=[];ctx.fillStyle=palette.bg;ctx.fillRect(0,0,W,H);ctx.fillStyle=palette.muted;ctx.font='14px -apple-system,BlinkMacSystemFont,"PingFang SC",sans-serif';ctx.textAlign='center';ctx.fillText('导入 CSV 后开始计算',W/2,H/2)}
function drawPool(){var pool=FTJ.pool();ctx.fillStyle=palette.bg;ctx.fillRect(0,0,W,H);if(pool.length<2)return drawEmpty();var rows=pool.map(function(s){return{s:s,sc:FTJ.calc.score(s)}}).filter(function(x){return x.sc}).sort(function(a,b){return b.sc.pts-a.sc.pts||b.sc.r20-a.sc.r20}).slice(0,6),max=Math.max.apply(null,rows.map(function(x){return Math.abs(x.sc.r20)}).concat([10])),rowH=Math.min(42,(H-54)/rows.length);ctx.textAlign='left';ctx.font='11px -apple-system,BlinkMacSystemFont,"PingFang SC",sans-serif';rows.forEach(function(x,i){var y=28+i*rowH,w=(W-230)*Math.abs(x.sc.r20)/max;ctx.fillStyle=palette.text;ctx.fillText((x.s.name||x.s.code)+' · '+x.s.code,16,y+10);ctx.fillStyle=x.sc.r20>=0?palette.up:palette.down;ctx.fillRect(190,y,Math.max(2,w),12);ctx.fillStyle=palette.text;ctx.textAlign='right';ctx.fillText((x.sc.r20>=0?'+':'')+fmt(x.sc.r20,1)+'%  ·  '+x.sc.pts+'/6',W-18,y+10);ctx.textAlign='left'});ctx.fillStyle=palette.muted;ctx.font='10px -apple-system,BlinkMacSystemFont,"PingFang SC",sans-serif';ctx.fillText('近20根涨跌 · 点击右侧股票进入单股驾驶舱',16,H-12)}
function showPool(){$('stage').classList.remove('t3d');drawnTurns=[];var pool=FTJ.pool();document.body.classList.add('poolMode');S.C=null;S.sig='';S.playing=false;$('playBtn').disabled=true;$('cursorRange').disabled=true;$('playBtn').textContent='回放';$('dataMode').textContent='LOCAL / 多股排行';$('tName').textContent='多股龙池';$('tRng').textContent='已识别 '+pool.length+' 只股票';$('qPrice').textContent=pool.length+' 只';$('qPrice').className='quotePrice';$('qChange').innerHTML='排行已生成<small>点击股票名称进入单股</small>';$('resTitle').textContent='龙池已生成';$('resTitle').style.color=palette.aqua;$('resText').textContent='真实文件已替换演示数据。点下面任意一只股票的「打开」，直接进入单股指标。';$('resBars').innerHTML='';$('recentRead').innerHTML='';$('signalList').innerHTML=pool.map(function(s){return'<button class="signalItem" data-pool-code="'+s.code+'"><span class="sName">'+esc(s.name||s.code)+'</span><span class="sVal">'+s.bars.length+' 根 · 打开</span></button>'}).join('');$('mRange').textContent='多股数据';$('mBars').textContent=pool.reduce(function(n,s){return n+s.bars.length},0)+' 根';$('mFlow').textContent=pool.filter(function(s){return s.ffRaw&&s.ffRaw.length}).length+' / '+pool.length+' 有资金';$('mPeriod').textContent='龙池';$('filePill').textContent='上传成功 · 已生成 '+pool.length+' 只股票排行';$('stageBadge').innerHTML='<b>STOCK POOL</b> / RANKING';$('stageReadout').innerHTML='排行结果<b>见下方龙池</b>';$('timeLabel').textContent='多股排行';drawPool()}
function revealPool(){if(!FTJ.data()&&FTJ.pool().length>=2){showPool();document.querySelector('.workbench').scrollIntoView({behavior:reduced?'auto':'smooth',block:'start'})}}
function resize(){var r=canvas.getBoundingClientRect();DPR=Math.min(2,devicePixelRatio||1);W=Math.max(1,r.width);H=Math.max(1,r.height);canvas.width=Math.round(W*DPR);canvas.height=Math.round(H*DPR);ctx.setTransform(DPR,0,0,DPR,0,0);requestDraw()}
function base(){ctx.fillStyle=palette.bg;ctx.fillRect(0,0,W,H);ctx.lineWidth=1;ctx.strokeStyle=palette.line;ctx.globalAlpha=.55;for(var j=1;j<5;j++){ctx.beginPath();ctx.moveTo(44,H*j/5);ctx.lineTo(W-22,H*j/5);ctx.stroke()}ctx.globalAlpha=1}
function series(C){var N=visibleCount(C),i0=Math.max(0,Math.min(C.n-N,S.viewStart||0)),B=C.B.slice(i0,i0+N),price=B.map(function(b){return b.c}),flow=[],raw=[],cum=0,F=C.R.ffx,has=!!(F&&F[S.flowClass]);for(var i=0;i<N;i++){var v=has?F[S.flowClass][i0+i]:B[i].v;v=isFinite(v)?v:0;raw.push(v);cum+=v;flow.push(has?(S.flowMode==='cum'?cum:v):cum)}return{N:N,i0:i0,B:B,price:price,flow:flow,raw:raw,has:has}}
function scaleVals(a){var lo=Math.min.apply(null,a),hi=Math.max.apply(null,a);return{lo:lo,hi:hi,n:function(v){return(v-lo)/((hi-lo)||1)}}}
function draw2D(now){var C=S.C;if(!C)return drawEmpty();var d=series(C),lo=Math.min.apply(null,d.B.map(function(b){return b.l})),hi=Math.max.apply(null,d.B.map(function(b){return b.h})),pad=(hi-lo)*.06||hi*.01,ps=scaleVals([lo-pad,hi+pad]),L=14,R=W-54,T=W<520?82:64,B=H-82,step=(R-L)/Math.max(1,d.N),Y=function(v){return T+(1-ps.n(v))*(B-T)};ctx.fillStyle=palette.bg;ctx.fillRect(0,0,W,H);
 ctx.font='10px -apple-system,BlinkMacSystemFont,"PingFang SC",sans-serif';ctx.lineWidth=1;[0,.25,.5,.75,1].forEach(function(p){var y=T+(B-T)*p,v=ps.hi-(ps.hi-ps.lo)*p;ctx.strokeStyle=palette.line;ctx.globalAlpha=.7;ctx.beginPath();ctx.moveTo(L,y);ctx.lineTo(R,y);ctx.stroke();ctx.globalAlpha=1;ctx.fillStyle=palette.muted;ctx.textAlign='left';ctx.fillText(fmt(v),R+6,y+3)});
 /* 12-05: 首尾标签贴边；中间标签和两边放不下就只留竖线不写字 */
 var lab=[0,.5,1].map(function(p){return shortT(d.B[Math.round((d.N-1)*p)].t).slice(C.lv==='日'?5:0)}),labW=lab.map(function(t){return ctx.measureText(t).width});
 [0,.5,1].forEach(function(p,q){var i=Math.round((d.N-1)*p),x=L+(i+.5)*step,lx=q===0?L:q===2?R:x;ctx.strokeStyle=palette.line;ctx.globalAlpha=.35;ctx.beginPath();ctx.moveTo(x,T);ctx.lineTo(x,H-24);ctx.stroke();ctx.globalAlpha=1;if(q===1&&(x-labW[1]/2<L+labW[0]+10||x+labW[1]/2>R-labW[2]-10))return;ctx.textAlign=q===0?'left':q===2?'right':'center';ctx.fillStyle=palette.muted;ctx.fillText(lab[q],lx,H-12)});
 d.B.forEach(function(b,i){var x=L+(i+.5)*step,col=b.c>=b.o?palette.up:palette.down,yO=Y(b.o),yC=Y(b.c);ctx.strokeStyle=col;ctx.fillStyle=col;ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(x,Y(b.h));ctx.lineTo(x,Y(b.l));ctx.stroke();var bw=Math.max(1,Math.min(7,step*.62));ctx.fillRect(x-bw/2,Math.min(yO,yC),bw,Math.max(1,Math.abs(yC-yO)))});
 function maLine(n,col){ctx.beginPath();var started=false;for(var k=0;k<d.N;k++){var gi=d.i0+k,m=maAt(C.B,gi,n);if(m==null)continue;var x=L+(k+.5)*step,y=Y(m);if(started)ctx.lineTo(x,y);else{ctx.moveTo(x,y);started=true}}ctx.strokeStyle=col;ctx.lineWidth=1.1;ctx.stroke()}maLine(5,palette.text);maLine(10,palette.amber);maLine(20,palette.aqua);
 ctx.textAlign='left';ctx.font='9px -apple-system,BlinkMacSystemFont,"PingFang SC",sans-serif';ctx.fillStyle=palette.text;ctx.fillText('MA5',L,T-10);ctx.fillStyle=palette.amber;ctx.fillText('MA10',L+35,T-10);ctx.fillStyle=palette.aqua;ctx.fillText('MA20',L+78,T-10);
 var zero=H-42,fh=26,vals=d.B.map(function(b,i){return d.has?(C.R.ff[d.i0+i]||0):(b.v||0)}),maxV=Math.max.apply(null,vals.map(function(v){return Math.abs(v)}).concat([1]));ctx.fillStyle=palette.muted;ctx.textAlign='left';ctx.fillText(d.has?'DDX / 主力净额':'成交量（未传DDX）',L,zero-fh-6);vals.forEach(function(v,i){var x=L+(i+.5)*step,h=Math.abs(v)/maxV*fh,col=d.has?(v>=0?palette.up:palette.down):palette.muted;ctx.globalAlpha=d.has?.8:.35;ctx.fillStyle=col;ctx.fillRect(x-Math.max(1,step*.3),v>=0?zero-h:zero,Math.max(1,step*.6),Math.max(1,h))});ctx.globalAlpha=1;ctx.strokeStyle=palette.line;ctx.beginPath();ctx.moveTo(L,zero);ctx.lineTo(R,zero);ctx.stroke();
 var ci=Math.max(d.i0,Math.min(C.n-1,S.cursor)),k=ci-d.i0;if(k>=0){var b=d.B[k],x=L+(k+.5)*step,y=Y(b.c);ctx.setLineDash([3,4]);ctx.strokeStyle='#ffffff99';ctx.beginPath();ctx.moveTo(x,T);ctx.lineTo(x,zero+fh);ctx.moveTo(L,y);ctx.lineTo(R,y);ctx.stroke();ctx.setLineDash([]);ctx.fillStyle=palette.text;ctx.fillRect(R,y-8,W-R-2,16);ctx.fillStyle=palette.bg;ctx.textAlign='left';ctx.fillText(fmt(b.c),R+5,y+3);var pulse=reduced?0:(Math.sin(now/280)+1)*1.5;ctx.beginPath();ctx.arc(x,y,3+pulse,0,Math.PI*2);ctx.fillStyle='rgba(104,234,213,.25)';ctx.fill()}}
function proj(x,y,z){var cs=Math.cos(S.rot),sn=Math.sin(S.rot),xx=x*cs-z*sn,zz=x*sn+z*cs,sc=Math.min(W*.36,H*.62)*S.zoom;return{x:W*.5+xx*sc,y:H*.61+zz*sc*S.tilt-y*sc*.86}}
function draw3D(now){
 var C=S.C;if(!C)return drawEmpty();
 var d=series(C),N=d.N,Bars=d.B,low=Math.min.apply(null,Bars.map(function(b){return b.l})),high=Math.max.apply(null,Bars.map(function(b){return b.h})),pad=(high-low)*.06||high*.01;
 var priceScale=scaleVals([low-pad,high+pad]),flowValues=d.has&&S.flowMode==='cum'?d.flow:d.raw,flowMax=Math.max.apply(null,flowValues.map(function(v){return Math.abs(v)}).concat([1]));
 ctx.save();var priceY=function(v){return priceScale.n(v)},flowZAt=function(v){return d.has?Math.max(-.78,Math.min(.78,v/flowMax*.78)):Math.max(0,Math.min(.62,v/flowMax*.62))};
 var xAt=function(i){return -1+2*i/Math.max(1,N-1)},step=2/Math.max(1,N-1),barWidth=Math.min(.018,step*.68);
 base();ctx.save();
 /* Price grid and flow zero plane */
 ctx.globalAlpha=.55;ctx.strokeStyle=palette.line;ctx.lineWidth=1;
 for(var g=0;g<=6;g++){
  var u=-1+2*g/6,a=proj(u,0,-.82),b=proj(u,0,.82);ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.stroke();
  a=proj(-1,0,u*.82);b=proj(1,0,u*.82);ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.stroke();
  var py=g/6;a=proj(-1,py,-.82);b=proj(1,py,-.82);ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.stroke();
 }
 ctx.restore();
 var zeroA=proj(-1,0,0),zeroB=proj(1,0,0);ctx.strokeStyle='#ffffff88';ctx.lineWidth=1.4;ctx.beginPath();ctx.moveTo(zeroA.x,zeroA.y);ctx.lineTo(zeroB.x,zeroB.y);ctx.stroke();
 /* Signed flow prisms rise from the zero plane along the depth axis. */
 for(var i=0;i<N;i++){
  var xv=xAt(i),zv=flowZAt(flowValues[i]),x0=proj(xv-barWidth,0,0),x1=proj(xv+barWidth,0,0),x2=proj(xv+barWidth,0,zv),x3=proj(xv-barWidth,0,zv),color=d.has?(flowValues[i]>=0?palette.up:palette.down):palette.muted;
  ctx.beginPath();ctx.moveTo(x0.x,x0.y);ctx.lineTo(x1.x,x1.y);ctx.lineTo(x2.x,x2.y);ctx.lineTo(x3.x,x3.y);ctx.closePath();ctx.fillStyle=color;ctx.globalAlpha=d.has?.7:.24;ctx.fill();ctx.globalAlpha=.9;ctx.strokeStyle=color;ctx.lineWidth=.7;ctx.stroke();ctx.globalAlpha=1;
 }
 /* OHLC candles use the same time coordinate and a separate price axis. */
 for(i=0;i<N;i++){
  var candle=Bars[i],cx=xAt(i),up=candle.c>=candle.o,cc=up?palette.up:palette.down,yo=priceY(candle.o),yc=priceY(candle.c),yh=priceY(candle.h),yl=priceY(candle.l);
  var wickTop=proj(cx,(yh),0),wickBottom=proj(cx,yl,0);ctx.strokeStyle=cc;ctx.lineWidth=1.1;ctx.beginPath();ctx.moveTo(wickTop.x,wickTop.y);ctx.lineTo(wickBottom.x,wickBottom.y);ctx.stroke();
  var bodyTop=Math.max(yo,yc),bodyBottom=Math.min(yo,yc),left=proj(cx-barWidth,bodyBottom,0),right=proj(cx+barWidth,bodyBottom,0),topRight=proj(cx+barWidth,bodyTop,0),topLeft=proj(cx-barWidth,bodyTop,0);
  ctx.beginPath();ctx.moveTo(left.x,left.y);ctx.lineTo(right.x,right.y);ctx.lineTo(topRight.x,topRight.y);ctx.lineTo(topLeft.x,topLeft.y);ctx.closePath();ctx.fillStyle=cc;ctx.globalAlpha=up?.82:.64;ctx.fill();ctx.globalAlpha=1;ctx.strokeStyle=cc;ctx.lineWidth=.8;ctx.stroke();
 }
 drawFlowTurns(C,d,xAt,priceY);
 var ci=Math.max(d.i0,Math.min(C.n-1,S.cursor)),k=ci-d.i0;
 if(k>=0){var selected=Bars[k],sx=xAt(k),sf=flowZAt(flowValues[k]),sp=proj(sx,priceY(selected.c),0),sfPoint=proj(sx,0,sf);ctx.setLineDash([3,4]);ctx.strokeStyle='#ffffff99';ctx.beginPath();ctx.moveTo(sfPoint.x,sfPoint.y);ctx.lineTo(sp.x,sp.y);ctx.stroke();ctx.setLineDash([]);ctx.beginPath();ctx.arc(sp.x,sp.y,reduced?5:5+Math.sin(now/280)*1.1,0,Math.PI*2);ctx.fillStyle=palette.aqua;ctx.fill();ctx.strokeStyle=palette.bg;ctx.lineWidth=1.5;ctx.stroke();paintWaveRing(C,ci,sp)}
 /* Axis values remain readable in screen space while the plot rotates. */
 ctx.font='11px system-ui,sans-serif';ctx.textAlign='left';
 function axisText(text,x,y){ctx.lineWidth=4;ctx.lineJoin='round';ctx.strokeStyle=palette.bg;ctx.strokeText(text,x,y);ctx.fillStyle='#f2f2f2';ctx.fillText(text,x,y)}
 for(g=0;g<=4;g++){var v=priceScale.hi-(priceScale.hi-priceScale.lo)*g/4,pt=proj(-1,1-g/4,-.82);ctx.fillStyle=palette.muted;axisText(fmt(v),8,Math.max(14,Math.min(H-34,pt.y+3)))}
 var flowName={main:'主力',xl:'超大单',lge:'大单',mid:'中单',sm:'小单'}[S.flowClass];
 ctx.textAlign='left';axisText(d.has?'深度 · '+flowName+(S.flowMode==='cum'?'累计':'单根')+' ±'+money(flowMax).replace(/^\+/,''):'深度 · 成交量',8,H-8);
 ctx.textAlign='right';axisText(shortT(Bars[0].t)+' ~ '+shortT(Bars[N-1].t),W-8,H-8);
 ctx.restore();
}
function requestDraw(){if(!raf)raf=requestAnimationFrame(frame)}
function frame(now){raf=0;if(!S.C){drawPool();return}if(S.playing&&now-S.stepAt>700/S.speed){S.stepAt=now;setCursor((S.cursor+1)%S.C.n)}S.view==='3d'?draw3D(now):draw2D(now);if(S.playing||S.drag)requestDraw()}
function syncWaveCursor(){document.querySelectorAll('[data-wave-i]').forEach(function(x){var on=+x.dataset.waveI===S.cursor;x.classList.toggle('on',on);x.setAttribute('aria-pressed',on?'true':'false')})}
function setCursor(i){if(!S.C)return;var next=Math.max(0,Math.min(S.C.n-1,Math.round(i))),before=S.viewStart,changed=next!==S.cursor;S.cursor=next;ensureWindow(S.C);if(!changed&&before===S.viewStart)return;$('cursorRange').value=S.cursor;updatePanel();syncWaveCursor();requestDraw()}
function pointerIndex(e){var C=S.C;if(!C)return 0;var d=series(C),r=canvas.getBoundingClientRect(),x=e.clientX-r.left,L=14,R=r.width-54,step=(R-L)/Math.max(1,d.N);return d.i0+Math.max(0,Math.min(d.N-1,Math.floor((x-L)/step)))}
function nearest3DIndex(e){var C=S.C;if(!C)return-1;var d=series(C),r=canvas.getBoundingClientRect(),mx=e.clientX-r.left,my=e.clientY-r.top,best=-1,dist=1e9,lo=Math.min.apply(null,d.B.map(function(x){return x.l})),hi=Math.max.apply(null,d.B.map(function(x){return x.h})),pad=(hi-lo)*.06||hi*.01,ps=scaleVals([lo-pad,hi+pad]);var hit=hitTurn(mx,my);if(hit>=0)return hit;for(var i=0;i<d.N;i++){var b=d.B[i],xx=-1+2*i/Math.max(1,d.N-1),p=proj(xx,ps.n(b.c),0),q=proj(xx,0,flowZAtPointer(d,i));var d1=Math.hypot(mx-p.x,my-p.y),d2=Math.hypot(mx-q.x,my-q.y);if(Math.min(d1,d2)<dist){dist=Math.min(d1,d2);best=i}}return dist<36?d.i0+best:-1}
function flowZAtPointer(d,i){var vals=d.has&&S.flowMode==='cum'?d.flow:d.raw,max=Math.max.apply(null,vals.map(function(v){return Math.abs(v)}).concat([1]));return d.has?Math.max(-.78,Math.min(.78,vals[i]/max*.78)):Math.max(0,Math.min(.62,vals[i]/max*.62))}
canvas.addEventListener('pointerdown',function(e){S.drag=true;moved=false;S.touch=e.pointerType==='touch';S.prev=S.touch?S.cursor:null;dragX=e.clientX;dragY=e.clientY;canvas.setPointerCapture(e.pointerId);if(S.view==='2d'&&!S.touch)setCursor(pointerIndex(e));requestDraw()});   /* v3.1: 手指按下不先跳K线, 等确认是点/横拖才动, 竖滑被系统接管(pointercancel)时还原光标 */
canvas.addEventListener('pointermove',function(e){S.hover=true;if(S.view==='2d'){if(S.touch&&!moved&&Math.abs(e.clientX-dragX)<8&&Math.abs(e.clientY-dragY)<8)return;moved=true;setCursor(pointerIndex(e));return}if(!S.drag){var idx=nearest3DIndex(e);if(idx>=0&&idx!==S.cursor)setCursor(idx);return}var dx=e.clientX-dragX,dy=e.clientY-dragY;if(Math.abs(dx)+Math.abs(dy)>2)moved=true;S.rot+=dx*.008;S.tilt=Math.max(.2,Math.min(.8,S.tilt+dy*.003));dragX=e.clientX;dragY=e.clientY;requestDraw()});
function pointerUp(e){if(S.view==='2d'&&S.touch){if(e.type==='pointercancel'){if(S.prev!=null)setCursor(S.prev)}else if(!moved)setCursor(pointerIndex(e))}else if(S.view==='3d'&&!moved&&e.type==='pointerup'){var ix=nearest3DIndex(e);if(ix>=0)selectTurn(ix)}S.drag=false;S.touch=false;requestDraw()}canvas.addEventListener('pointerup',pointerUp);canvas.addEventListener('pointercancel',pointerUp);canvas.addEventListener('pointerleave',function(){S.hover=false});
$('viewSeg').addEventListener('click',function(e){var b=e.target.closest('[data-view]');if(!b)return;S.view=b.dataset.view;S.playing=false;if(S.C){ensureWindow(S.C);renderFlowHistory(S.C,S.cursor);}$('playBtn').textContent='回放';$('stage').classList.toggle('t3d',S.view==='3d');this.querySelectorAll('button').forEach(function(x){x.classList.toggle('on',x===b)});$('stageHint').textContent=S.view==='3d'?'拖动旋转 · 滚轮或按钮缩放':'移动指针查看 · 空格播放 / 暂停';$('stageBadge').innerHTML=S.view==='3d'?'<b>3D FLOW</b> / INTERACTIVE':'<b>KLINE</b> × DDX / MAIN FORCE';requestDraw()});
function setZoom(v){S.zoom=Math.max(.65,Math.min(2.2,v));$('zoomResetBtn').setAttribute('aria-label','复位3D缩放，当前 '+Math.round(S.zoom*100)+'%');requestDraw();}
$('zoomInBtn').addEventListener('click',function(){setZoom(S.zoom*1.18)});
$('zoomOutBtn').addEventListener('click',function(){setZoom(S.zoom/1.18)});
$('zoomResetBtn').addEventListener('click',function(){setZoom(1)});
canvas.addEventListener('wheel',function(e){if(S.view!=='3d')return;e.preventDefault();setZoom(S.zoom*(e.deltaY<0?1.08:.925));},{passive:false});
canvas.addEventListener('dblclick',function(){if(S.view==='3d')setZoom(1)});
$('cursorRange').addEventListener('input',function(){S.playing=false;$('playBtn').textContent='回放';setCursor(+this.value)});
function togglePlay(){if(!S.C)return;S.playing=!S.playing;if(S.playing&&S.cursor>=S.C.n-1)setCursor(0);$('playBtn').textContent=S.playing?'暂停':'回放';requestDraw()}$('playBtn').addEventListener('click',togglePlay);
$('speedBtn').addEventListener('click',function(){var a=[1,2,4,.5],i=(a.indexOf(S.speed)+1)%a.length;S.speed=a[i];this.textContent=S.speed+'×';toast('回放速度 '+S.speed+'×')});
/* 12-05b: 把当前周期全部信号导出成 CSV(时间,副图,信号,方向); K线全列在「K线表」页导出 */
$('sigCsvBtn').addEventListener('click',function(){var C=getC();if(!C){toast('先导入或加载行情',true);return}
  var rows=[];Object.keys(C.sig).forEach(function(k){var a=C.sig[k];if(!a)return;for(var i=0;i<C.n;i++)if(a[i])rows.push([C.B[i].t,k,'"'+String(a[i]).replace(/"/g,'""')+'"',sigDir(a[i])<0?'空':'多'].join(','))});
  if(!rows.length){toast('当前周期没有信号可导出',true);return}
  rows.sort(function(a,b){return a.slice(0,12)>b.slice(0,12)?1:a.slice(0,12)<b.slice(0,12)?-1:0});
  var d=FTJ.data()||{},name=(d.name||d.code||'信号')+'_'+C.lv+'_信号.csv',blob=new Blob(['\ufeff时间,副图,信号,方向\n'+rows.join('\n')],{type:'text/csv'});
  var a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;document.body.appendChild(a);a.click();setTimeout(function(){URL.revokeObjectURL(a.href);a.remove()},4000);toast('已导出 '+rows.length+' 条信号')});
$('signalList').addEventListener('click',function(e){var p=e.target.closest('[data-pool-code]');if(p){FTJ.loadStock(p.dataset.poolCode);S.cursor=0;refresh(true);document.querySelector('.command').scrollIntoView({behavior:reduced?'auto':'smooth'});return}var b=e.target.closest('[data-signal]');if(!b)return;var tb=b.classList.contains('missing')&&document.querySelector('#tabs [data-tab="'+b.dataset.signal+'"]');if(tb){tb.click();document.querySelector('.workbench').scrollIntoView({behavior:reduced?'auto':'smooth',block:'start'});return}openIndicator(b.dataset.signal);});
function openIndicator(name){
  var q=current();if(!q)return;
  S.playing=false;$('playBtn').textContent='回放';
  if(name==='波段位置'){if(!waveDetail)return;var m1=waveDetail.m1;drawWaveDetail(m1&&m1.end>=0&&Number.isFinite(m1.values[m1.end])?'m1':'day');if(!$('waveDialog').open)showDialogStable($('waveDialog'));return;}
  $('inspectTitle').textContent=name+' · '+(q.C.lv==='日'?'日线':q.C.lv)+' · '+shortT(q.b.t);
  var plot=$('inspectPlot');
  plot.replaceChildren();delete plot.dataset.signature;
  if(name==='量价背离'){
    var events=(divergenceEvents(q.C,'main')||[]).filter(function(e){return e.i<=q.i;}).slice(-3).reverse();
    renderComparisons(plot,events,q.C.lv,'main','截至所选时间没有可展示的背离。');
  }else FTJ.previewIndicator(plot,q.C,q.i,name);
  if(!$('inspectDlg').open)showDialogStable($('inspectDlg'));
}
document.querySelector('.stageWrap').addEventListener('click',function(e){
  var button=e.target.closest('[data-inspect]');if(button)openIndicator(button.dataset.inspect);
});
$('inspectDlg').addEventListener('close',function(){$('inspectPlot').replaceChildren();restoreDialogPlace(this);});$('waveDialog').addEventListener('close',function(){restoreDialogPlace(this);});
$('fullBtn').addEventListener('click',function(){var el=$('stage');if(document.fullscreenElement)document.exitFullscreen();else if(el.requestFullscreen)el.requestFullscreen().catch(function(){toast('当前浏览器不支持全屏',true)});else toast('当前浏览器不支持全屏',true)});
document.addEventListener('fullscreenchange',function(){setTimeout(resize,50)});
$('pngBtn').addEventListener('click',function(){requestDraw();canvas.toBlob(function(blob){if(!blob)return toast('导出失败',true);var a=document.createElement('a'),u=URL.createObjectURL(blob);a.href=u;a.download='副图驾驶舱_'+(S.view==='3d'?'资金地形':'联动图')+'.png';a.click();setTimeout(function(){URL.revokeObjectURL(u)},1000);toast('当前图像已导出')},'image/png')});
function csvDownload(name,text){var blob=new Blob(['\ufeff'+text],{type:'text/csv;charset=utf-8'}),a=document.createElement('a'),u=URL.createObjectURL(blob);a.href=u;a.download=name;a.click();setTimeout(function(){URL.revokeObjectURL(u)},1000)}
var tpl='日期,开盘,最高,最低,收盘,成交量,成交额,主力净额\n2026-01-05 09:31,18.20,18.28,18.16,18.25,12600,22995000,1260000\n2026-01-05 09:32,18.25,18.31,18.22,18.29,9800,17930000,860000\n2026-01-05 09:33,18.29,18.35,18.26,18.32,11300,20710000,-320000';
function downloadTpl(){csvDownload('行情资金_标准模板.csv',tpl);toast('CSV 模板已下载')}$('tplBtn').addEventListener('click',downloadTpl);$('helpTpl').addEventListener('click',downloadTpl);
var dlg=$('helpDlg');$('helpBtn').addEventListener('click',function(){showDialogStable(dlg)});dlg.addEventListener('close',function(){restoreDialogPlace(this)});$('helpClose').addEventListener('click',function(){dlg.close()});dlg.addEventListener('click',function(e){if(e.target===dlg)dlg.close()});
function demo(silent){var rows=['日期,开盘,最高,最低,收盘,成交量,成交额,主力净额'],dates=[],d=new Date(2026,10,27);while(dates.length<160){if(d.getDay()!=0&&d.getDay()!=6)dates.push(d.getFullYear()+String(d.getMonth()+1).padStart(2,'0')+String(d.getDate()).padStart(2,'0'));d.setDate(d.getDate()-1)}dates.reverse();var c=16.8,seed=31;function rnd(){seed=(seed*16807)%2147483647;return(seed-1)/2147483646}for(var i=0;i<160;i++){var o=c,wave=Math.sin(i/11)*.16+Math.sin(i/27)*.12,change=wave+(rnd()-.48)*.52;c=Math.max(8,o+change);var h=Math.max(o,c)+rnd()*.28,l=Math.min(o,c)-rnd()*.25,v=Math.round(45000+rnd()*42000+Math.abs(change)*50000),flow=Math.round((change*720000+(rnd()-.48)*1800000));rows.push([dates[i],o.toFixed(2),h.toFixed(2),l.toFixed(2),c.toFixed(2),v,Math.round(v*100*c),flow].join(','))}FTJ.ingest([FTJ.parseFile('演示数据_600000.csv',rows.join('\n'))]);S.cursor=0;refresh(true);if(!silent)toast('演示数据已载入，可直接上传你的 CSV 替换')}
$('demoBtn').addEventListener('click',function(){autoTicket++;demo()});
var veil=$('dropVeil'),depth=0;window.addEventListener('dragenter',function(e){if(e.dataTransfer&&Array.from(e.dataTransfer.types).includes('Files')){e.preventDefault();depth++;veil.classList.add('on')}});window.addEventListener('dragover',function(e){if(veil.classList.contains('on'))e.preventDefault()});window.addEventListener('dragleave',function(){depth=Math.max(0,depth-1);if(!depth)veil.classList.remove('on')});
window.addEventListener('drop',function(e){if(!e.dataTransfer||!e.dataTransfer.files.length)return;e.preventDefault();depth=0;veil.classList.remove('on');readFiles(Array.from(e.dataTransfer.files))});
function readOne(f){return new Promise(function(resolve){var rd=new FileReader();rd.onload=function(){var txt=String(rd.result||'');if(/\uFFFD/.test(txt.slice(0,2000))){var r2=new FileReader();r2.onload=function(){resolve(FTJ.parseFile(f.name,String(r2.result||'')))};r2.onerror=function(){resolve(FTJ.parseFile(f.name,txt))};try{r2.readAsText(f,'gbk')}catch(e){resolve(FTJ.parseFile(f.name,txt))}}else resolve(FTJ.parseFile(f.name,txt))};rd.onerror=function(){resolve(null)};rd.readAsText(f,'utf-8')})}
function readFiles(fs){autoTicket++;toast('正在读取 '+fs.length+' 个文件…');Promise.all(fs.map(readOne)).then(function(list){list=list.filter(Boolean);if(!list.length)return toast('文件读取失败',true);FTJ.ingest(list);S.cursor=0;refresh(true);var k=list.reduce(function(s,p){return s+p.k.length},0),ff=list.reduce(function(s,p){return s+p.ff.length},0);toast('识别完成：K线 '+k+' 根'+(ff?' · 资金 '+ff+' 条':''));revealPool()}).catch(function(){toast('无法识别，请查看格式说明',true)})}
$('fIn').addEventListener('change',function(){autoTicket++;var n=this.files?this.files.length:0;if(!n)return;var t0=Date.now();
  /* 12-05b: 原来固定等 500ms 就提示"已处理", 文件没读完也会说; 改为等「读取中」消失再刷新 */
  (function wait(){if(/读取中/.test($('main').textContent)&&Date.now()-t0<60000){setTimeout(wait,250);return}
    S.cursor=0;refresh(true);var pn=FTJ.pool().length;
    toast(!FTJ.data()&&pn>=2?'已识别 '+pn+' 只股票，龙池排行已生成':FTJ.data()?'已读入 '+n+' 个文件':'文件没识别出行情，看下方提示');revealPool()})()},true);
document.addEventListener('keydown',function(e){if(dlg.open||$('inspectDlg').open||/INPUT|TEXTAREA|SELECT|BUTTON/.test(document.activeElement.tagName))return;if(e.code==='Space'){e.preventDefault();togglePlay()}else if(e.key==='ArrowLeft'){e.preventDefault();setCursor(S.cursor-1)}else if(e.key==='ArrowRight'){e.preventDefault();setCursor(S.cursor+1)}});
var mo=new MutationObserver(function(){clearTimeout(mo.t);mo.t=setTimeout(function(){refresh(false)},30)});mo.observe($('main'),{childList:true});new ResizeObserver(resize).observe(canvas);document.addEventListener('visibilitychange',function(){if(!document.hidden)requestDraw()});
var query=new URLSearchParams(location.search),fileDefault=location.protocol==='file:'?'600105':'',autoRaw=String(query.get('code')||fileDefault).toLowerCase(),autoCode=/^(?:sh|sz|bj)\d{6}$/.test(autoRaw)?autoRaw:autoRaw.replace(/\D/g,''),autoName=query.get('name')||(fileDefault&&autoCode==='600105'?'永鼎股份':''),autoTicket=0;
var fromJL=query.get('from');if(fromJL==='watch'||fromJL==='home'){var back=document.createElement('button');back.type='button';back.id='jlBackWatch';back.className='iconBtn';back.setAttribute('aria-label',fromJL==='home'?'返回首页':'返回自选');back.innerHTML='<svg viewBox="0 0 24 24"><path d="m14 5-7 7 7 7M7 12h13"/></svg>';back.addEventListener('click',function(){if(history.length>1)history.back();else location.href=fromJL==='home'?'./#home':'./#watch'});document.querySelector('.headActions').prepend(back)}
function autoStatus(msg,err){var el=$('jlAutoStatus');if(!el)return;el.textContent=msg;el.classList.toggle('on',!!msg);el.classList.toggle('err',!!err)}
function autoFailure(msg){msg=String(msg||'').replace(/Failed to fetch/gi,'网络被拦截，接口连不上');var D=FTJ.data();$('dataMode').textContent='OFFLINE / 无更新';if(D&&D.code===autoCode&&D.sets&&D.sets['日']){S.cursor=(getC()||{n:1}).n-1;refresh(true);autoStatus(msg+' 已保留本机旧数据，截至 '+D.sets['日'][D.sets['日'].length-1].t+'；可重进更新或上传 CSV。',true);return}S.C=null;drawEmpty();$('main').innerHTML='<div class="card empty waveError"><b>当前股票数据加载失败</b><br>'+esc(msg)+'<br>没有旧缓存时不使用演示数据冒充。请联网重进，或点上方“导入数据”上传行情 CSV；资金会按股票代码和日期对齐。</div>';autoStatus(msg,true)}
function absorbPayload(d){return{code:autoCode.slice(-6),name:autoName||autoCode,file:'金粼自动日线',barsSource:'腾讯前复权日线',fundSource:d.fundSource||'东财',fundsAsOf:d.fundsAsOf||'',fundNote:d.fundNote||'',k:(d.bars||[]).map(function(b){return{t:String(b.d).replace(/\D/g,''),o:+b.o,h:+b.h,l:+b.l,c:+b.c,v:+b.v,amt:+b.a||0}}).filter(function(b){return b.t.length===8&&b.o>0&&b.h>0&&b.l>0&&b.c>0}),ff:(d.funds||[]).map(function(f){return{t:String(f.d).replace(/\D/g,''),main:f.main==null?NaN:+f.main,mainPct:f.mainPct,estimated:!!f.estimated,source:f.source||d.fundSource||'东财'}}).filter(function(f){return f.t.length===8&&isFinite(f.main)})}}
/* 12-05b: 自动加载后一并拉腾讯 15分/5分/1分(各最多800根), 图下出现周期按钮; 任一失败不影响日线 */
function loadAutoMinutes(ticket){
  if(ticket!==autoTicket||!window.JLHL||!JLHL.getJ||navigator.onLine===false)return;
  var p=JLHL.pfx(autoCode);
  [['15分','m15'],['5分','m5'],['1分','m1']].forEach(function(w){
    JLHL.getJ('/appstock/app/kline/mkline?param='+p+','+w[1]+',,800').then(function(j){
      if(ticket!==autoTicket)return;
      var k=JLHL.rowsM(j,p,w[1]).map(JLHL.toBar).filter(function(b){return /^\d{12}$/.test(b.t)&&b.o>0});
      if(!k.length)return;
      var keep=FTJ.ui.lv;   /* merge 会把当前周期切到新并入的周期, 这里保持用户原来看的周期 */
      FTJ.merge([{code:autoCode.slice(-6),name:autoName||autoCode,file:'腾讯'+w[0]+'线(自动)',barsSource:'腾讯分钟线',k:k,ff:[]}]);
      if(keep&&FTJ.data()&&FTJ.data().sets[keep]){FTJ.ui.lv=keep;FTJ.draw()}   /* draw() 重画周期按钮、标题和当前页签 */
      if(S.C)refresh(true);
    }).catch(function(){});
  });
}
function startAuto(){var ticket=++autoTicket,D=FTJ.data();document.body.classList.add('jlAutoEntry');$('dataMode').textContent='JINLIN / 加载中';FTJ.ui.tab='波段';FTJ.ui.lv='日';if(D&&D.code===autoCode&&D.sets&&D.sets['日']){S.cursor=(getC()||{n:1}).n-1;refresh(true);autoStatus('正在后台更新 '+autoName+' '+autoCode+'；当前先显示本机数据，截至 '+D.sets['日'][D.sets['日'].length-1].t+'。')}else{S.C=null;drawEmpty();$('main').innerHTML='<div class="card empty">正在加载 '+esc(autoName||autoCode)+' '+esc(autoCode)+' 的日 K 与日级资金…<br>不会载入演示数据，也可随时上传 CSV 接管。</div>';autoStatus('正在加载完整历史日线与资金，请稍候。')}
 if(navigator.onLine===false){autoFailure('设备离线，已跳过联网。');return}
 if(!window.JLAbsorb||typeof window.JLAbsorb.load!=='function'){autoFailure('波段数据模块未加载。');return}
 window.JLAbsorb.load(autoCode).then(function(d){if(ticket!==autoTicket)return;var p=absorbPayload(d||{});if(!p.k.length){autoFailure((d&&d.error)||'日 K 与资金接口暂不可用。');return}FTJ.replace(p);S.cursor=(getC()||{n:1}).n-1;refresh(true);loadAutoMinutes(ticket);var end=p.k[p.k.length-1].t,endISO=end.slice(0,4)+'-'+end.slice(4,6)+'-'+end.slice(6,8),fundEnd=d.fundsAsOf||(p.ff.length?p.ff[p.ff.length-1].t:''),fundISO=fundEnd&&fundEnd.length===8?fundEnd.slice(0,4)+'-'+fundEnd.slice(4,6)+'-'+fundEnd.slice(6,8):fundEnd,note=p.fundSource==='Wind 历史资金'?'金额为原始值；占比仅作估算':'金额为原始值；估算项单独标注',msg='行情 '+(p.barsSource||'腾讯前复权日线')+' · '+p.k.length+' 根 · 截至 '+endISO+'；资金 '+(p.fundSource||'未取到')+(fundISO?' · 截至 '+fundISO:'')+'。'+note;if(d&&d.error&&d.error!=='数据接口未连接')autoStatus(msg+'。部分接口未更新：'+String(d.error).replace(/Failed to fetch/gi,'网络被拦截，接口连不上')+'；旧数据已保留。',true);else autoStatus(msg)}).catch(function(e){if(ticket===autoTicket)autoFailure(e&&e.message||'网络连接失败。')})}
$('main').addEventListener('click',function(e){var b=e.target.closest('[data-wave-i]');if(b)setCursor(+b.dataset.waveI)});
resize();if(/^(?:(?:sh|sz|bj)?\d{6})$/.test(autoCode))startAuto();else if(!FTJ.data())demo(true);else{S.cursor=(getC()||{n:1}).n-1;refresh(true)}
})();

/* 12-05: 手机上把桌面提示换成手指操作提示 */
try{if(window.matchMedia&&matchMedia('(max-width:760px)').matches){var hintEl=document.getElementById('stageHint');if(hintEl)hintEl.textContent='横拖看历史 · 点K线选中'}}
catch(e){}
