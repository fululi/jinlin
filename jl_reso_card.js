/* 作战屏共振卡显示层。保留原页面 DOM；HTML/CSS 字符串供嵌入复用。
 * 原页面脚本加载完成后、首次初始化前以普通 script 加载。周期确认配套 zp patch.js。
 */
var DUO_HTML = `<div id="duoJL"><div class="card duo" id="resoCard"><div class="duoH"><b>今日共振</b><span class="duoT" id="resoTJL"></span><button type="button" class="duoF" aria-label="折叠">▴</button></div><div class="duoC" id="resoMiniJL"></div><div class="duoW" id="jlResoMountJL"></div></div><div class="card duo" id="waveCardJL"><div class="duoH"><b>日线波段</b><span class="duoT" id="waveTJL"></span><button type="button" class="duoF" aria-label="折叠">▴</button></div><div class="duoC" id="waveMiniJL"></div></div><div class="card duo" id="mptCardJL"><div class="duoH"><b>周期共振</b><span class="duoT" id="mptTJL"></span><button type="button" class="duoF" aria-label="折叠">▴</button></div><div class="duoC" id="mptMiniJL"></div></div></div>
`;

/* 卡片布局与折叠样式 */
var DUO_CSS = `#duoJL{display:flex;flex-wrap:wrap;gap:6px;margin:0 10px 6px}
#duoJL>.card.duo{flex:1 1 0;min-width:0;margin:0!important;padding:6px 7px!important;zoom:1!important;cursor:pointer}
#duoJL>.card.duo.wide{flex:1 1 100%;order:-1}
#duoJL .duoH{display:flex;align-items:center;gap:5px;font-size:10px;color:#fff;margin-bottom:2px}
#duoJL .duoH b{font-size:10px;font-weight:400;color:#fff}#duoJL .duoT{margin-left:auto;font-size:10px;white-space:nowrap}#duoJL .duoT b.u{color:#f23645}#duoJL .duoT b.d{color:#22ab94}
#duoJL .duoF{flex:none;width:20px;height:18px;padding:0;border:0;background:transparent;color:rgba(255,255,255,.75);font-size:11px;line-height:18px;transition:transform .2s}
#duoJL .duo.fold .duoF{transform:rotate(180deg)}#duoJL .duo.fold .duoC,#duoJL .duo.fold .duoW{display:none!important}
#duoJL .duoW{display:none}#duoJL #resoCard.wide .duoW{display:block;zoom:.85}#duoJL #resoCard.wide .duoC{display:none}
#duoJL .duoC{min-width:0;overflow:visible}
#duoJL .dr{display:flex;align-items:center;gap:2px;height:18px;min-height:18px;box-sizing:border-box;font-size:9.5px;line-height:1;color:#fff;font-variant-numeric:tabular-nums;white-space:nowrap;overflow:visible}
#duoJL .dr .t{color:var(--c);font-weight:600;flex:0 0 24px;min-width:0}#duoJL .dr .ln{flex:1;min-width:2px;border-top:1px solid var(--c);opacity:.45}
#duoJL .dr .x{color:#ffe968;font-weight:600;font-size:8.5px;flex:none}#duoJL .dr b{color:var(--c);font-weight:700;font-size:10px;line-height:1;flex:none;font-variant-numeric:tabular-nums}#duoJL .dr .pc{flex:0 0 31px;min-width:0;text-align:right;font-size:8.5px;color:#fff}
#duoJL .dr .d1{flex:none;font-size:8px;line-height:10px;color:#ffd66e;border:1px solid rgba(255,214,110,.75);border-radius:6px;padding:0 3px;margin-left:2px}   /* 11-17 口径表 Z3 */
#duoJL .dr .tg{font-size:8.5px;color:#fff;opacity:1;overflow:hidden;text-overflow:ellipsis;max-width:62px}
#duoJL .duo:not(.wide) .dr .tg{display:none}#duoJL .duo.wide .dr{font-size:11px;height:20px;min-height:20px}#duoJL .duo.wide .dr .tg{max-width:none;font-size:9.5px}
#duoJL .dr.hz{opacity:.5}#duoJL .dr.hz b{text-decoration:line-through}#duoJL .dr.hz .pc{flex-basis:34px;color:#fff}
#duoJL .dr.on{outline:1px solid var(--c);border-radius:4px;padding:0 2px;margin:0 -3px}#duoJL .dr.now .ln{opacity:1;border-top-width:1px}#duoJL .dr.now b{background:#fff;color:#0d1730;border-radius:3px;padding:2px 3px;line-height:1}
#duoJL .df{font-size:8.5px;line-height:1.35;margin-top:2px;color:#fff;opacity:1}
`;

function duoBindJL() {
  var w = $('duoJL'); if (!w || w.__b) return; w.__b = 1;
  var fd = {}; try { fd = JSON.parse(localStorage.getItem('zp_duo_v1') || '{}') || {}; } catch (e) { }
  ['resoCard', 'waveCardJL', 'mptCardJL'].forEach(function (id) { var c = $(id); if (c && fd[id]) c.classList.add('fold'); });
  w.addEventListener('click', function (e) {
    var c = e.target.closest && e.target.closest('.duo'); if (!c) return;
    if (e.target.closest('[data-rl]')) { e.stopPropagation(); window.__resoLiveOpenJL = !window.__resoLiveOpenJL; c.querySelectorAll('[data-rlold]').forEach(function (x) { x.style.display = window.__resoLiveOpenJL ? 'inline' : 'none'; }); e.target.closest('[data-rl]').textContent = window.__resoLiveOpenJL ? '收起 ↑' : '回看全部 ›'; return; }
    if (e.target.closest('.duoF')) { e.stopPropagation(); var f = c.classList.toggle('fold'); fd[c.id] = f ? 1 : 0; try { localStorage.setItem('zp_duo_v1', JSON.stringify(fd)); } catch (e2) { } return; }
    if (c.classList.contains('fold')) return;
    var on = !c.classList.contains('wide'); w.querySelectorAll('.duo').forEach(function (x) { x.classList.remove('wide'); }); if (on) c.classList.add('wide');
  });
}
function dmdJL(t) { var g = dg(t || ''); return g.length >= 8 ? g.slice(4, 6) + '-' + g.slice(6, 8) : ''; }
function duoRowJL(t, p, c, x, pc, tag, on) {
  return '<div class="dr' + (on ? ' on' : '') + '" style="--c:' + c + '"><span class="t">' + t + '</span><span class="ln"></span>' + (x ? '<span class="x">' + x + '</span>' : '') + '<b>' + p + '</b><span class="pc">' + (pc || '') + '</span>' + (tag ? '<span class="tg">' + tag + '</span>' : '') + '</div>';
}
function duoPcJL(p) { var cur = LIVE.last || 0; if (!(cur > 0) || !(p > 0)) return ''; var d = (p / cur - 1) * 100; return (d >= 0 ? '+' : '−') + Math.abs(d).toFixed(1) + '%'; }
function resoTextJL(value) {
  return String(value == null ? '' : value).replace(/[&<>"]/g,function(c){
    return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c];
  });
}
function resoArchiveHtmlJL() {
  if (!STK.code || !LIVE.sessDate || RPL) return '';
  var key=STK.code+'|'+LIVE.sessDate, items=new Map(), mem=window.__resoLiveJL;
  function collect(rows){
    if(Array.isArray(rows)) rows.forEach(function(q){
      if(q && Number.isFinite(q.p) && q.p>0) items.set(q.id || [q.hm,q.p,q.lbl].join('|'),q);
    });
  }
  try {collect(JSON.parse(localStorage.getItem('jl_reso_live_v1')||'{}')[key]);}catch(e){}
  if(mem && mem.k===key)collect(mem);
  var rows=Array.from(items.values()).sort(function(a,b){return +a.hm- +b.hm;}).slice(-24).reverse();
  if(!rows.length)return '';
  var open=!!window.__resoLiveOpenJL;
  var html=rows.map(function(q,i){
    var hm=String(q.hm).padStart(4,'0').replace(/^(\d\d)(\d\d)$/,'$1:$2');
    var barDate=String(q.barAt||'');
    var barNote=/^\d{12}$/.test(barDate) && Number.isFinite(q.barPrice)?
      '（'+barDate.slice(8,10)+':'+barDate.slice(10,12)+' 收线 '+q.barPrice.toFixed(2)+'）':'';
    return '<span '+(i>=4?'data-rlold ':'')+'style="display:'+(i<4||open?'inline':'none')+';color:'+
      (q.dir<0?'#6fe6ff':'#ff9a4e')+'">'+(i?' · ':'')+resoTextJL(hm)+' '+q.p.toFixed(2)+' '+resoTextJL(q.lbl)+' '+resoTextJL(q.src)+barNote+'</span>';
  }).join('');
  var button=rows.length>4?' <button type="button" data-rl="1">'+(open?'收起 ↑':'回看全部 ›')+'</button>':'';
  return '<div class="df" style="white-space:normal"><b>盘中共振 · 已留档'+rows.length+'条</b> '+html+button+'</div>';
}
function resoCodeJL() { return STK.rc || (STK.idx ? LIVE.sym : STK.code); }
function resoMountJL() {
  var host=$('jlResoMountJL'), p=window.parent;
  if (!INJL || !host) return;
  try {
    if (!RPL && p.JLReso && resoCodeJL()) {
      p.JLReso.render(host,resoCodeJL());
      var css=p.document.getElementById('jlResoCss');
      if(css && !document.getElementById('jlResoCss')){
        var style=document.createElement('style'); style.id='jlResoCss';
        style.textContent=css.textContent; document.head.appendChild(style);
      }
    } else host.textContent=RPL?'回放中 · 实盘共振暂停':'共振数据暂缺';
  } catch(error){host.textContent='共振数据暂缺';}
  resoMiniJL(p);
}
function resoMiniJL(P) {
  duoBindJL();
  var h=$('resoMiniJL'), tt=$('resoTJL');
  if(!h)return;
  var parentCard=h.closest('.duo'), title=parentCard && parentCard.querySelector('.duoH b');
  var e=null, nx=null, code=resoCodeJL(), archive=resoArchiveHtmlJL();
  if(!RPL && P && P.JLReso && code){
    var engine=P.JLReso;
    try {
      e=engine.ensure(code);
      if(e && engine.settle)e=engine.settle(code)||e;
      nx=engine.next && engine.next(code);
      if(nx)e=nx;
    } catch(error){e=null;nx=null;}
  }
  if(title)title.textContent=nx?'明日共振':'今日共振';
  if(tt)tt.textContent=e?((nx?'按'+String(e.pd).slice(5)+'收盘 ':'')+(e.at||'')+(e.stale?' ⚠过时':'')):'';
  if(!e || !Array.isArray(e.levels) || !e.levels.length){
    var reason=RPL?'回放中 · 实盘共振暂停':e?'本期无两种来源重合的价位':'等待本票日K与行情';
    h.innerHTML='<div class="df">'+reason+'</div>'+archive;
    return;
  }
  var cur=LIVE.last || 0, band=null, ab={atr:'ATR',prevHL:'昨',hl5:'五日',gap:'iv',fib:'斐'};
  try {band=atrBandJL();}catch(error){}
  if(band && (e.stale || !!band.next!==!!nx || !band.d || dg(band.d)!==dg(e.pd)))band=null;
  function tag(p){
    if(!band)return '';
    var sides=['S2','S1','B1','B2'];
    var candidates=sides.filter(function(k){return band[k]>0 && Math.abs(band[k]-p)<=0.003*p+1e-10;});
    candidates.sort(function(a,b){return Math.abs(band[a]-p)-Math.abs(band[b]-p);});
    return candidates.length?'<span class="d1">＋'+(nx?'明':'日')+candidates[0]+'</span>':'';
  }
  var hi=!nx && liveToday()?dayHiJL():0, lo=!nx && liveToday()?dayLoJL():0;
  function row(x,i,side){
    var tol=0.05*(+e.atr||0), hit=!nx && (x.hit || (hi>0 && lo>0 && hi>=lo && lo<=x.p+tol && hi>=x.p-tol));
    var r=duoRowJL(side+(i+1),x.p.toFixed(2),side==='S'?'#f23645':'#22ab94','×'+x.n,hit?'✓到过':duoPcJL(x.p),
      (x.srcs||[]).map(function(s){return resoTextJL(ab[s]||s);}).join('·'),x.n>=3&&!hit);
    if(hit)r=r.replace('class="dr','class="dr hz');
    return r.replace(/<\/div>$/,tag(x.p)+'</div>');
  }
  if(!(cur>0)){h.innerHTML='<div class="df">等待本票现价</div>'+archive;return;}
  var up=e.levels.filter(function(x){return x.p>cur;}).slice(0,3);
  var dn=e.levels.filter(function(x){return x.p<=cur;}).slice(-3).reverse();
  h.innerHTML=up.map(function(x,i){return row(x,i,'S');}).reverse().join('')+
    duoRowJL('现价',cur.toFixed(2),'#fff','','','',false).replace('class="dr','class="dr now')+
    dn.map(function(x,i){return row(x,i,'B');}).join('')+
    '<div class="df">ATR5 '+Number(e.atr).toFixed(2)+' · 基准收盘 '+Number(e.pc).toFixed(2)+'</div>'+archive;
}
