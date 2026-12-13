(function(){
'use strict';
var D=window.CW, IMG={}; D.IMG.forEach(function(k){IMG[k]=1});
var COL={futian:'#ff5a3c',luohu:'#f59e0b',nanshan:'#0ea5e9',baoan:'#8b5cf6',longgang:'#10b981',longhua:'#ec4899',guangming:'#84cc16',pingshan:'#f97316',yantian:'#06b6d4',dapeng:'#6366f1'};
var EMO={futian:'🏛️',luohu:'🪷',nanshan:'🌊',baoan:'🎡',longgang:'🏯',longhua:'🎨',guangming:'🚀',pingshan:'🦕',yantian:'🏖️',dapeng:'⛵'};
var SZNAME={}; D.SZ.forEach(function(a){SZNAME[a.id]=a.name});
var REG={}; D.OTHER.forEach(function(r){REG[r.id]=r});
var FAR={gx:1,xj:1,gz2:1};
function esc(s){return String(s==null?'':s).replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
function $(id){return document.getElementById(id)}
var isWide=function(){return window.innerWidth>=768};

/* ---------- map ---------- */
var map=L.map('map',{zoomControl:false,attributionControl:true,tap:true,minZoom:4,maxZoom:18,zoomSnap:.25}).setView([22.62,114.1],10);
L.tileLayer('https://webrd0{s}.is.autonavi.com/appmaptile?lang=zh_cn&size=1&scale=1&style=8&x={x}&y={y}&z={z}',{subdomains:'1234',maxZoom:18,attribution:'地图 © 高德 AutoNavi · 照片 Wikimedia Commons'}).addTo(map);
L.control.zoom({position:'bottomleft'}).addTo(map);
map.attributionControl.setPrefix(false);

var SZB=L.latLngBounds([[22.43,113.75],[22.86,114.63]]);
var polys={}, labels={};
Object.keys(D.GEO).forEach(function(id){
  var c=COL[id]||'#0ea5a4';
  var p=L.polygon(D.GEO[id],{color:'#fff',weight:2.5,fillColor:c,fillOpacity:.32,smoothFactor:1}).addTo(map);
  p.on('click',function(){openArea(id)});
  p.on('mouseover',function(){p.setStyle({fillOpacity:.5})}); p.on('mouseout',function(){if(cur!==id)p.setStyle({fillOpacity:.32})});
  polys[id]=p;
  var a=D.SZ.filter(function(x){return x.id===id})[0];
  var n=a?a.spots.length:0;
  var m=L.marker(D.LABEL[id],{icon:L.divIcon({className:'dlabel',html:'<div style="--c:'+c+'">'+(EMO[id]||'')+' '+esc(SZNAME[id]||id)+'<span>'+n+'处</span></div>',iconSize:[0,0]}),keyboard:false,zIndexOffset:500}).addTo(map);
  m.on('click',function(){openArea(id)});
  labels[id]=m;
});
var badges={};
D.OTHER.forEach(function(r){
  if(FAR[r.id])return;
  var pos=D.REGPOS[r.id]; if(!pos)return;
  var n=(r.spots||[]).length;
  var m=L.marker(pos,{icon:L.divIcon({className:'rbadge',html:'<div><i>'+(D.REGEMO[r.id]||'📍')+'</i>'+esc(r.name)+'<span>'+n+'处</span></div>',iconSize:[0,0]}),zIndexOffset:400}).addTo(map);
  m.on('click',function(){openArea(r.id)});
  badges[r.id]=m;
});
var far=$('far'); far.innerHTML='<span class="lbl">更远的旅行</span>';
D.OTHER.forEach(function(r){ if(!FAR[r.id])return; var b=document.createElement('button'); b.className='chipbtn'; b.textContent=(D.REGEMO[r.id]||'')+' '+r.name; b.onclick=function(){openArea(r.id)}; far.appendChild(b); });
function updFar(){ far.style.display = view==='near' ? 'flex':'none'; }

var view='sz';
function setView(v,anim){
  view=v;
  [].forEach.call(document.querySelectorAll('#seg button'),function(b){b.classList.toggle('on',b.getAttribute('data-v')===v)});
  var B=v==='sz'?SZB:L.latLngBounds([[21.5,110.8],[24.6,116.4]]);
  flying=true; setTimeout(function(){flying=false},1100);
  if(anim===false) map.fitBounds(B,{padding:[20,20]}); else map.flyToBounds(B,{padding:[24,24],duration:.8});
  updFar();
}
[].forEach.call(document.querySelectorAll('#seg button'),function(b){b.onclick=function(){closePanel();setView(b.getAttribute('data-v'))}});
var szBadge=L.marker([22.62,114.1],{icon:L.divIcon({className:'rbadge szb',html:'<div><i style="background:linear-gradient(135deg,#ff5a3c,#ffb020)">🏙️</i>深圳<span>10 个区</span></div>',iconSize:[0,0]}),zIndexOffset:300}).addTo(map);
szBadge.on('click',function(){setView('sz')});
function farCls(){map.getContainer().classList.toggle('farz',map.getZoom()<9.3)}
map.on('zoomend',farCls);
map.on('zoomend',function(){
  var z=map.getZoom(); var nv = z<9.2?'near':'sz';
  if(nv!==view && !flying){view=nv;[].forEach.call(document.querySelectorAll('#seg button'),function(b){b.classList.toggle('on',b.getAttribute('data-v')===nv)});updFar();}
});

/* ---------- panel ---------- */
var cur=null, pinLayer=L.layerGroup().addTo(map), routeLayer=L.layerGroup().addTo(map), pins={}, flying=false, routeIdx=0;
function areaOf(id){ var a=D.SZ.filter(function(x){return x.id===id})[0]; if(a)return {kind:'sz',a:a}; var r=REG[id]; return r?{kind:'reg',a:r}:null; }
function emojiFor(s){
  var n=(s.name||'')+(s.play||'');
  var t=s.tags||[];
  if(t.indexOf('赶海')>=0||/沙滩|海边|赶海|海滨|湾/.test(s.name))return '🏖️';
  if(t.indexOf('露营')>=0||/营地|露营/.test(s.name))return '⛺';
  if(/温泉/.test(n))return '♨️';
  if(/博物馆|科学|科技|美术馆|图书馆|天文台|纪念馆|陈列馆/.test(s.name))return '🏛️';
  if(/古城|所城|世居|新居|古墟|老街|村|围/.test(s.name))return '🏯';
  if(/山/.test(s.name))return '⛰️';
  if(/湖|河|水库|湿地|溪/.test(s.name))return '🛶';
  if(/公园|植物|园/.test(s.name))return '🌳';
  if(/草原|伊犁/.test(n))return '🐎';
  return '📍';
}
var GR=[['#38bdf8','#6366f1'],['#34d399','#0ea5a4'],['#fbbf24','#f97316'],['#f472b6','#a855f7'],['#60a5fa','#14b8a6'],['#fb7185','#f59e0b']];
function hash(s){var h=0;for(var i=0;i<s.length;i++)h=(h*31+s.charCodeAt(i))|0;return Math.abs(h)}
function ph(s,big){var g=GR[hash(s.id||s.name)%GR.length];return '<div class="ph" style="--a:'+g[0]+';--b:'+g[1]+'"><span class="e"'+(big?' style="font-size:80px"':'')+'>'+emojiFor(s)+'</span><span class="t">'+esc(s.name)+' · 示意图</span></div>'}
function img(id,s,big,lazy){
  if(!IMG[id])return ph(s,big);
  return '<img src="citywalk-assets/img/'+id+'.webp?v=1" alt="'+esc(s.name)+'"'+(lazy?' loading="lazy"':'')+' decoding="async" onerror="this.outerHTML=window.__ph(this)" data-n="'+esc(s.name)+'">';
}
window.__ph=function(el){return ph({id:el.getAttribute('data-n'),name:el.getAttribute('data-n')})};
var BRING=[[/水/,'💧'],[/防晒|帽/,'🧢'],[/风筝/,'🪁'],[/野餐垫/,'🧺'],[/驱蚊|蚊/,'🦟'],[/铲|沙具|挖沙/,'🪣'],[/换洗|衣服|泳衣/,'👕'],[/零食|面包|食物/,'🍪'],[/鞋/,'👟'],[/毛巾/,'🧻'],[/湿巾/,'🧻'],[/滑板车/,'🛴'],[/望远镜/,'🔭'],[/头盔/,'⛑️'],[/手套/,'🧤'],[/桶/,'🪣'],[/炉/,'🔥'],[/垃圾袋/,'🗑️'],[/雨/,'☂️'],[/相机/,'📷']];
function bringIcon(t){for(var i=0;i<BRING.length;i++)if(BRING[i][0].test(t))return BRING[i][1];return '✅'}
function splitBring(s){return String(s||'').split(/、|，|,/).map(function(x){return x.trim()}).filter(Boolean)}
function feeText(s){return s.fee?esc(s.fee):'帖子和官方资料里没写，<b>出发前查官方公众号</b>'}
function noteQuote(s){
  if(!s.note||!s.note.length)return '';
  return '<div class="quote"><div class="qh">💗 来自你的小红书收藏</div>'+s.note.map(function(n){return '<p>'+esc(n)+'</p>'}).join('')+'</div>';
}
function spotCard(s,idx,color){
  var tags=(s.tags||[]).map(function(t){return '<span>'+({'露营':'⛺ 露营','赶海':'🦀 赶海','过夜':'🌙 过夜'}[t]||t)+'</span>'}).join('');
  var has=s.lat!=null;
  return '<div class="sc" id="sc-'+s.id+'"><div class="im" data-spot="'+s.id+'">'+img(s.id,s,false,true)+'<div class="tg">'+tags+'</div>'+(has?'<div class="loc">📍 在地图上看</div>':'')+'</div><div class="bx"><h4>'+esc(s.name)+'</h4>'+
    '<div class="row"><span class="k">🎈</span><span class="v"><em>怎么玩</em>'+esc(s.play)+'</span></div>'+
    '<div class="row"><span class="k">🎟️</span><span class="v"><em>门票/预约</em>'+feeText(s)+'</span></div>'+
    (s.mission?'<div class="mission"><b>🚗 Lucas 的战队任务：</b>'+esc(s.mission)+'</div>':'')+noteQuote(s)+'</div></div>';
}
function render(id){
  var o=areaOf(id); if(!o)return; var a=o.a, sz=o.kind==='sz';
  var color=COL[id]||'#0ea5a4';
  var spots=a.spots||[], routes=a.routes||[];
  var byId={}; spots.forEach(function(s){byId[s.id]=s});
  var heroId=D.HERO[id]; var heroSpot=heroId&&byId[heroId];
  var cap=heroId?(D.HEROCAP[heroId]||(heroSpot&&heroSpot.name)||''):'';
  var nNote=spots.filter(function(s){return s.note&&s.note.length}).length;
  var tagCount={}; spots.forEach(function(s){(s.tags||[]).forEach(function(t){tagCount[t]=(tagCount[t]||0)+1})});
  var chips=['<span class="chip">📍 '+spots.length+' 个好玩的地方</span>'];
  if(routes.length)chips.push('<span class="chip">🧭 '+routes.length+' 条串玩路线</span>');
  if(nNote)chips.push('<span class="chip">💗 '+nNote+' 处有你收藏的帖子</span>');
  Object.keys(tagCount).forEach(function(t){chips.push('<span class="chip t">'+({'露营':'⛺','赶海':'🦀','过夜':'🌙'}[t])+' '+t+' '+tagCount[t]+'</span>')});
  var h='<div class="hero">'+(heroId&&IMG[heroId]?'<img src="citywalk-assets/img/'+heroId+'.webp?v=1" alt="" decoding="async" onerror="this.style.display=\'none\'">':ph({id:id,name:a.name},true))+(cap?'<div class="cap">📷 '+esc(cap)+'</div>':'')+
    '<div class="ht"><h2>'+(sz?(EMO[id]||''):(D.REGEMO[id]||''))+' '+esc(a.name)+'</h2><p>'+esc(a.intro)+'</p></div></div>';
  h+='<div class="chips">'+chips.join('')+'</div>';
  if(routes.length){
    routeIdx=Math.min(routeIdx,routes.length-1);
    var r=routes[routeIdx];
    h+='<div class="sec"><h3>🧭 一日串玩路线 <span class="n">点站点可在地图上看</span></h3>';
    if(routes.length>1)h+='<div class="tabs">'+routes.map(function(x,i){return '<button data-r="'+i+'" class="'+(i===routeIdx?'on':'')+'">'+esc(x.name.replace(/^路线\s*/,''))+'</button>'}).join('')+'</div>';
    h+='<div class="rcard"><div style="font-weight:800;font-size:16px;margin-bottom:4px">'+esc(r.name)+'</div><div class="rmeta">⏱ '+esc(r.total)+'</div><div class="tl">';
    var k=0;
    r.stops.forEach(function(st){
      var s=st.spot&&byId[st.spot]; if(s)k++;
      h+='<div class="st'+(s?'':' meal')+'" data-spot="'+(s?s.id:'')+'"><div class="tm">'+esc(st.lead)+'</div><div class="dot">'+(s?k:'')+'</div><div class="bd"><b>'+(s?esc(s.name):'☕ 休息 / 吃饭')+'</b><p>'+esc(st.how)+'</p></div></div>';
    });
    h+='</div></div></div>';
    h+='<div class="sec"><h3>🎒 带什么 <span class="n">点一下打勾</span></h3><div class="check">'+splitBring(r.bring).map(function(t){var key='cw-ck-'+id+'-'+routeIdx+'-'+t;var on=false;try{on=localStorage.getItem(key)==='1'}catch(e){}return '<div class="ck'+(on?' on':'')+'" data-k="'+esc(key)+'"><span class="ic">'+bringIcon(t)+'</span>'+esc(t)+'</div>'}).join('')+'</div></div>';
    h+='<div class="sec"><h3>🚇 怎么去</h3><div class="info">'+esc(r.go)+'</div></div>';
    var story=r.story||a.story; if(story)h+='<div class="sec"><h3>📜 历史小故事</h3><div class="info story">'+esc(story)+'</div></div>';
  }
  h+='<div class="sec"><h3>🌟 每个地方怎么玩 <span class="n">'+spots.length+' 处</span></h3><div class="spots">'+spots.map(function(s,i){return spotCard(s,i,color)}).join('')+'</div></div>';
  if(a.extra&&a.extra.length)h+='<div class="sec"><h3>📝 小贴士</h3><div class="info"><ul class="tips" style="margin:0;padding-left:18px">'+a.extra.map(function(x){return '<li>'+esc(x)+'</li>'}).join('')+'</ul></div></div>';
  if(sz){
    var mine=a.name;
    h+='<div class="sec"><h3>☔ 下雨天备选 <span class="n">室内、免淋雨</span></h3><div class="rain">'+D.RAIN.slice().sort(function(x,y){return (y[1]===mine)-(x[1]===mine)}).map(function(x){return '<div class="'+(x[1]===mine?'mine':'')+'"><span style="font-size:22px">🏛️</span><span>'+esc(x[0])+'<small>'+esc(x[1])+' · '+esc(x[2])+'</small></span></div>'}).join('')+'</div></div>';
  } else {
    h+='<div class="sec"><h3>☔ 下雨天备选</h3><div class="info">这里的地方大多在户外。下雨就改天去，或者留在深圳去博物馆、图书馆（打开“深圳”地图看任一区的雨天清单）。</div></div>';
  }
  h+='<div class="foot">⚠️ 开放时间、门票和预约规则会变，出发前查官方公众号。“来自你的小红书收藏”只摘录帖子里写的内容。照片来自 Wikimedia Commons（<a href="#" id="crLink">图片来源</a>），没有照片的地方用示意图。</div>';
  $('pscroll').innerHTML=h; $('pscroll').scrollTop=0;
  // events
  [].forEach.call($('pscroll').querySelectorAll('.tabs button'),function(b){b.onclick=function(){routeIdx=+b.getAttribute('data-r');render(id);drawRoute(id);}});
  [].forEach.call($('pscroll').querySelectorAll('[data-spot]'),function(el){var sid=el.getAttribute('data-spot');if(sid)el.onclick=function(){focusSpot(sid)}});
  [].forEach.call($('pscroll').querySelectorAll('.ck'),function(el){el.onclick=function(){el.classList.toggle('on');try{localStorage.setItem(el.getAttribute('data-k'),el.classList.contains('on')?'1':'0')}catch(e){}}});
  var cl=$('crLink'); if(cl)cl.onclick=function(e){e.preventDefault();showCredits()};
}
function drawPins(id){
  pinLayer.clearLayers(); pins={};
  var o=areaOf(id); var spots=(o.a.spots||[]); var c=COL[id]||'#0ea5a4';
  var r=(o.a.routes||[])[routeIdx]; var order={}; if(r){var k=0;r.stops.forEach(function(st){if(st.spot&&!order[st.spot]){var s=spots.filter(function(x){return x.id===st.spot})[0]; if(s)order[st.spot]=++k;}})}
  spots.forEach(function(s){
    if(s.lat==null)return;
    var lbl=order[s.id]||emojiFor(s);
    var m=L.marker([s.lat,s.lng],{icon:L.divIcon({className:'spin',html:'<div style="--c:'+(order[s.id]?'#ff5a3c':c)+'"><b><em>'+lbl+'</em></b><s>'+esc(s.name.split(/[（(·]/)[0])+'</s></div>',iconSize:[0,0]}),zIndexOffset:order[s.id]?900:700}).addTo(pinLayer);
    m.on('click',function(){scrollToSpot(s.id)});
    pins[s.id]=m;
  });
}
function drawRoute(id){
  routeLayer.clearLayers(); drawPins(id);
  var o=areaOf(id); var r=(o.a.routes||[])[routeIdx]; if(!r)return;
  var pts=[]; r.stops.forEach(function(st){var s=(o.a.spots||[]).filter(function(x){return x.id===st.spot})[0]; if(s&&s.lat!=null){var p=[s.lat,s.lng]; var l=pts[pts.length-1]; if(!l||l[0]!==p[0]||l[1]!==p[1])pts.push(p)}});
  if(pts.length>1){
    L.polyline(pts,{color:'#fff',weight:9,opacity:.9}).addTo(routeLayer);
    L.polyline(pts,{color:'#ff5a3c',weight:5,dashArray:'2 10',lineCap:'round'}).addTo(routeLayer);
  }
}
function pad(){ return isWide()? {tl:[30,90],br:[Math.min(440,window.innerWidth*.52)+30,30]} : {tl:[20,80],br:[20,window.innerHeight*.62]} }
function fitArea(id){
  var o=areaOf(id), b=null;
  if(polys[id]) b=polys[id].getBounds();
  var pts=(o.a.spots||[]).filter(function(s){return s.lat!=null}).map(function(s){return [s.lat,s.lng]});
  if(!b && pts.length) b=L.latLngBounds(pts);
  else if(b && pts.length && o.kind!=='sz') b.extend(L.latLngBounds(pts));
  var P=pad();
  flying=true;
  if(b){ map.flyToBounds(b,{paddingTopLeft:P.tl,paddingBottomRight:P.br,duration:.8,maxZoom:13}); }
  else { var pos=D.REGPOS[id]; if(pos) map.flyTo(pos,8,{duration:.8}); }
  setTimeout(function(){flying=false},1000);
}
function openArea(id){
  if(!areaOf(id))return;
  if(cur&&polys[cur])polys[cur].setStyle({fillOpacity:.32,weight:2.5});
  Object.keys(labels).forEach(function(k){L.DomUtil.removeClass(labels[k].getElement(),'hot')});
  Object.keys(badges).forEach(function(k){L.DomUtil.removeClass(badges[k].getElement(),'hot')});
  cur=id; routeIdx=0;
  if(polys[id])polys[id].setStyle({fillOpacity:.12,weight:4});
  render(id); drawRoute(id);
  document.body.classList.add('open'); $('hint').style.opacity=0;
  fitArea(id);
  try{history.replaceState(null,'','#'+id)}catch(e){}
}
function closePanel(){
  document.body.classList.remove('open');
  if(cur&&polys[cur])polys[cur].setStyle({fillOpacity:.32,weight:2.5});
  cur=null; pinLayer.clearLayers(); routeLayer.clearLayers();
  try{history.replaceState(null,'',location.pathname+location.search)}catch(e){}
}
function scrollToSpot(sid){
  var el=$('sc-'+sid); if(!el)return;
  document.body.classList.add('open');
  $('pscroll').scrollTo({top:el.offsetTop-10,behavior:'smooth'});
  el.style.transition='box-shadow .3s'; el.style.boxShadow='0 0 0 4px #ff5a3c'; setTimeout(function(){el.style.boxShadow=''},1400);
}
function focusSpot(sid){
  var m=pins[sid]; if(!m)return;
  Object.keys(pins).forEach(function(k){L.DomUtil.removeClass(pins[k].getElement(),'sel')});
  L.DomUtil.addClass(m.getElement(),'sel');
  var P=pad(); var ll=m.getLatLng();
  var z=Math.max(map.getZoom(),13);
  var pt=map.project(ll,z); pt=pt.add([(P.br[0]-P.tl[0])/2,(P.br[1]-P.tl[1])/2]);
  map.flyTo(map.unproject(pt,z),z,{duration:.6});
  if(!isWide()){ /* peek map on phone */ document.body.classList.remove('open'); setTimeout(function(){ if(cur) $('hint').textContent='👆 点地图上的点回到攻略'; $('hint').style.opacity=1; setTimeout(function(){$('hint').style.opacity=0},2200)},300); }
}
$('closeBtn').onclick=closePanel; $('scrim').onclick=closePanel;
// swipe down to close (phone)
(function(){var y0=null,p=$('panel');
 p.addEventListener('touchstart',function(e){ if($('pscroll').scrollTop>0)return; y0=e.touches[0].clientY },{passive:true});
 p.addEventListener('touchmove',function(e){ if(y0==null||isWide())return; var dy=e.touches[0].clientY-y0; if(dy>0){p.style.transition='none';p.style.transform='translateY('+dy+'px)'} },{passive:true});
 p.addEventListener('touchend',function(e){ if(y0==null)return; var dy=(e.changedTouches[0].clientY-y0); p.style.transition='';p.style.transform=''; y0=null; if(!isWide()&&dy>120)closePanel(); });
})();

/* ---------- dice ---------- */
var rolling=false;
$('dice').onclick=function(){
  if(rolling)return; rolling=true; closePanel();
  var pool=D.SZ.map(function(a){return a.id}).concat(D.OTHER.filter(function(r){return (r.spots||[]).length}).map(function(r){return r.id}));
  var target=pool[Math.floor(Math.random()*pool.length)];
  var near=!D.GEO[target];
  setView(near?'near':'sz');
  var cands=near?Object.keys(badges):Object.keys(labels);
  var dice=$('dice'); dice.classList.add('roll');
  var n=0, steps=12+Math.floor(Math.random()*4), last=null;
  function tick(){
    if(last){var e=(labels[last]||badges[last]); if(e&&e.getElement())L.DomUtil.removeClass(e.getElement(),'hot'); if(polys[last])polys[last].setStyle({fillOpacity:.32});}
    var id = n>=steps ? target : cands[Math.floor(Math.random()*cands.length)];
    var e2=labels[id]||badges[id]; if(e2&&e2.getElement())L.DomUtil.addClass(e2.getElement(),'hot'); if(polys[id])polys[id].setStyle({fillOpacity:.6});
    last=id; n++;
    if(n<=steps) setTimeout(tick,90+n*14);
    else {
      dice.classList.remove('roll');
      var nm=(SZNAME[id]||(REG[id]&&REG[id].name)); var f=$('flash'); f.textContent='🎉 去'+nm+'！'; f.classList.add('on');
      setTimeout(function(){f.classList.remove('on'); if(e2&&e2.getElement())L.DomUtil.removeClass(e2.getElement(),'hot'); openArea(id); rolling=false;},1000);
    }
  }
  setTimeout(tick,700);
};

/* ---------- info + credits ---------- */
function modal(h){$('mbody').innerHTML=h;$('modal').classList.add('on')}
window.closeModal=function(){$('modal').classList.remove('on')};
$('modal').onclick=function(e){if(e.target===$('modal'))closeModal()};
$('infoBtn').onclick=function(){modal('<h3>🧳 出发前须知</h3>'+
 '<p><b>要预约的地方：</b>深圳自然博物馆（坪山，6 岁及以下免费，也要在小程序实名预约 0 元票）；深圳科学技术馆（光明，实名预约）；前海博物馆、华侨城湿地（要预约）。深圳博物馆 2026 年 8 月 30 日起免预约。东部华侨城大侠谷 2025 年 4 月起闭园改造，没有列入。</p>'+
 '<p><b>什么时候去：</b>10 月到 3 月最舒服；11 月下旬到 12 月上旬看落羽杉变红。7–9 月是台风季，海边和爬山要先看天气预警。户外记得带驱蚊液。赶海要先查潮汐表，退潮时才去。</p>'+
 '<p><b>怎么用这张地图：</b>点任何一个区或地区，就能看到攻略。点“周边”看深圳外面的地方。点右下角“随机去哪儿”，让骰子帮你决定这周末去哪儿。</p>'+
 '<p class="cr">“来自你的小红书收藏”摘自 Obsidian 里收藏的帖子，只写帖子里有的内容。开放时间、价格和预约规则可能变，出发前查官方公众号。</p>')};
function showCredits(){
  var rows=Object.keys(D.CREDITS).sort().map(function(k){var c=D.CREDITS[k];return '<div class="cr">'+esc(k)+'：<a href="'+esc(c.page)+'" target="_blank" rel="noopener">'+esc(c.file.replace(/^File:/,''))+'</a> · '+esc(c.artist||'')+' · '+esc(c.license)+'</div>'}).join('');
  modal('<h3>📷 图片来源</h3><p class="cr">照片来自 Wikimedia Commons，按各自的授权使用（已压缩）。没有照片的地方用示意图。</p>'+rows);
}

/* ---------- init ---------- */
setView('sz',false); farCls();
setTimeout(function(){$('hint').style.opacity=0},5000);
var h=location.hash.replace('#',''); if(h&&areaOf(h))setTimeout(function(){openArea(h)},400);
window.__cw={open:openArea,close:closePanel,setView:setView,state:function(){return {cur:cur,view:view,pins:Object.keys(pins).length,route:routeLayer.getLayers().length}}};
})();