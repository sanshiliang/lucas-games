(function(){
'use strict';

/* ---------- v6: 防止 iOS Safari 整页被双指放大后无法缩回（Leaflet 地图内部双指缩放不受影响） ---------- */
(function(){
  function inMap(t){return !!(t&&t.closest&&t.closest('.leaflet-container'))}
  ['gesturestart','gesturechange','gestureend'].forEach(function(ev){
    document.addEventListener(ev,function(e){if(!inMap(e.target))e.preventDefault()},{passive:false});
  });
  function unzoomPage(){
    try{
      var vv=window.visualViewport;
      if(vv&&vv.scale&&vv.scale>1.01){
        var m=document.querySelector('meta[name="viewport"]');
        if(m){var c=m.getAttribute('content');m.setAttribute('content',c+', maximum-scale=1.0');setTimeout(function(){m.setAttribute('content',c)},300);}
      }
      if(window.scrollX||window.scrollY)window.scrollTo(0,0);
    }catch(e){}
  }
  document.addEventListener('focusout',function(e){if(/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName||''))setTimeout(unzoomPage,120)});
  window.addEventListener('pageshow',unzoomPage);
})();


/* ---------- 实时地理位置（替换固定默认起点，仅本地计算距离，不上传） ---------- */
window.CWLOC = (function(){
  var DEFAULT_POS = { lat: 22.69, lng: 113.82, label: '默认起点（深圳宝安）', isGeo: false };
  var pos = { lat: DEFAULT_POS.lat, lng: DEFAULT_POS.lng, label: DEFAULT_POS.label, isGeo: false };
  try {
    var saved = JSON.parse(localStorage.getItem('cw_user_pos_v1') || 'null');
    if (saved && typeof saved.lat === 'number' && typeof saved.lng === 'number') {
      pos = { lat: saved.lat, lng: saved.lng, label: saved.label || '当前位置', isGeo: !!saved.isGeo };
    }
  } catch (e) {}
  function hav(la1, ln1, la2, ln2) {
    var R = 6371, r = Math.PI / 180;
    var dp = (la2 - la1) * r, dl = (ln2 - ln1) * r;
    var a = Math.sin(dp/2)*Math.sin(dp/2) + Math.cos(la1*r)*Math.cos(la2*r)*Math.sin(dl/2)*Math.sin(dl/2);
    return 2 * R * Math.asin(Math.sqrt(a));
  }
  function calc(lat, lng, fallbackH) {
    if (lat != null && lng != null) {
      var km = Math.round(hav(pos.lat, pos.lng, lat, lng) * 1.28 * 10) / 10;
      var min = km < 25 ? Math.max(10, Math.round(km / 40 * 60)) : (km < 80 ? Math.round(km / 58 * 60) : Math.round(km / 72 * 60));
      return { km: km, min: min, isGeo: pos.isGeo };
    }
    if (fallbackH && fallbackH.km != null) return { km: fallbackH.km, min: fallbackH.min || 30, isGeo: false };
    return null;
  }
  function format(s) {
    var c = calc(s && s.lat, s && s.lng, s && s.h);
    if (!c) return '';
    var kmTxt = c.km >= 100 ? Math.round(c.km) : c.km;
    var t;
    if (c.km > 400) t = '路程较远，建议高铁/飞机';
    else {
      var m = c.min;
      t = '车程约 ' + (m >= 60 ? Math.floor(m/60) + ' 小时' + (m%60 ? (m%60) + ' 分钟' : '') : m + ' 分钟');
    }
    return '📍 距你约 ' + kmTxt + ' 公里 · ' + t + (c.isGeo ? '' : '（默认起点）');
  }
  function emit() {
    try { window.dispatchEvent(new CustomEvent('cw:locchange', { detail: pos })); } catch (e) {}
  }
  function locate(cb) {
    if (!navigator.geolocation) { if (cb) cb(pos, false); return; }
    navigator.geolocation.getCurrentPosition(function(p) {
      pos = { lat: p.coords.latitude, lng: p.coords.longitude, label: '当前位置', isGeo: true };
      try { localStorage.setItem('cw_user_pos_v1', JSON.stringify(pos)); } catch (e) {}
      emit();
      if (cb) cb(pos, true);
    }, function() {
      if (cb) cb(pos, false);
    }, { enableHighAccuracy: false, timeout: 8000, maximumAge: 300000 });
  }
  setTimeout(function(){ locate(); }, 350);
  return {
    get: function(){ return pos; },
    calc: calc,
    km: function(s){ var c = calc(s && s.lat, s && s.lng, s && s.h); return c ? c.km : 9999; },
    format: format,
    locate: locate
  };
})();

var D=window.CW, IMG={}; D.IMG.forEach(function(k){IMG[k]=1});
function $(id){return document.getElementById(id)}
function esc(s){return String(s==null?'':s).replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
var isWide=function(){return window.innerWidth>=768};
var V='?v=8';
var SZ={};D.SZ.forEach(function(a){SZ[a.id]=a});
var REG={};D.OTHER.forEach(function(r){REG[r.id]=r});
function areaOf(id){if(SZ[id])return {kind:'sz',a:SZ[id]};var g=window.CWGD&&CWGD.getDistrict(id);if(g)return {kind:'gd',a:g.district,city:g.city};return REG[id]?{kind:'reg',a:REG[id]}:null}
/* world tag positions (% of image), placed by the district's real compass direction */
var WPOS={baoan:[11,40],guangming:[15,21],longhua:[36,22],nanshan:[22,64],futian:[52,36],luohu:[69,38],longgang:[79,13],pingshan:[92,28],yantian:[57,68],dapeng:[85,69]};
var NPOS={sg:[24,24],gz:[28,32],hy:[62,33],mz:[87,27],dg:[40,52],zs:[17,55],jm:[9,69],yx:[13,88],hz:[79,58],sz:[52,63]};
var FAR=['gx','xj','gz2'];
var TAG1={futian:'市中心',luohu:'老城',nanshan:'看海',baoan:'摩天轮',longgang:'客家',longhua:'古墟',guangming:'科学',pingshan:'恐龙',yantian:'沙滩',dapeng:'古城'};
var SUB={futian:'莲花山顶 · 放风筝看高楼',luohu:'洪湖公园 · 满池荷花',nanshan:'深圳湾 · 日落红树林',baoan:'欢乐港湾 · 海边摩天轮',longgang:'甘坑客家小镇 · 灯笼小河',longhua:'观澜古墟 · 百年老街',guangming:'深圳科技馆 · 火箭滑梯',pingshan:'自然博物馆 · 恐龙大厅',yantian:'大梅沙 · 堆沙堡',dapeng:'大鹏所城 · 六百年古城',dg:'黄牛埔 · 林荫环湖骑行',hz:'巽寮湾 · 白沙碧海',gz:'增城 · 溪边露营',zs:'顺德水乡 · 早茶',jm:'开平碉楼 · 稻田',yx:'粤西海边 · 赶海',mz:'梅州 · 客家围屋温泉',sg:'丹霞山 · 红石河畔露营',hy:'万绿湖 · 绿水千岛',gx:'广西 · 喀斯特河畔营地',xj:'伊犁那拉提 · 草原骏马',gz2:'贵州 · 云海避暑'};
var FOCUS={luohu:28,hz:30,xj:28,dg:30,zs:48,gx:45,yantian:38,futian:50,guangming:52};
var SLOTS=[[62,31],[86,40],[58,52],[80,62],[90,76],[66,84]];

/* ---------- pannable stage ---------- */
function Stage(el,opts){this.el=el;this.x=0;this.y=0;this.s=1;this.w=0;this.h=0;this.fx=opts&&opts.fx||50;this.moved=false;var me=this;
  var sx,sy,ox,oy,down=false;
  el.addEventListener('pointerdown',function(e){down=true;me.moved=false;sx=e.clientX;sy=e.clientY;ox=me.x;oy=me.y;});
  window.addEventListener('pointermove',function(e){if(!down)return;var dx=e.clientX-sx,dy=e.clientY-sy;if(Math.abs(dx)+Math.abs(dy)>8)me.moved=true;if(me.moved){me.x=ox+dx;me.y=oy+dy;me.clamp();me.apply();}});
  window.addEventListener('pointerup',function(){down=false;setTimeout(function(){me.moved=false},30)});
  window.addEventListener('pointercancel',function(){down=false;me.moved=false});
}
Stage.prototype.layout=function(){var vw=window.innerWidth,vh=window.innerHeight;this.s=Math.max(vw/1280,vh/720);this.w=1280*this.s;this.h=720*this.s;this.el.style.width=this.w+'px';this.el.style.height=this.h+'px';this.x=vw/2-this.w*this.fx/100;this.y=(vh-this.h)/2;this.clamp();this.apply();};
Stage.prototype.clamp=function(){var vw=window.innerWidth,vh=window.innerHeight;this.x=Math.min(0,Math.max(vw-this.w,this.x));this.y=Math.min(0,Math.max(vh-this.h,this.y));};
Stage.prototype.apply=function(z,px,py){this.el.style.transform='translate('+this.x+'px,'+this.y+'px)'+(z?' translate('+px+'px,'+py+'px) scale('+z+') translate('+(-px)+'px,'+(-py)+'px)':'');};
Stage.prototype.zoomTo=function(pxPct,pyPct,z){var px=this.w*pxPct/100,py=this.h*pyPct/100;this.el.classList.add('zoom');/* bring point to center while scaling */var vw=window.innerWidth,vh=window.innerHeight;var cx=vw/2-(this.x+px),cy=vh/2-(this.y+py);this.el.style.transform='translate('+(this.x+cx)+'px,'+(this.y+cy)+'px) translate('+px+'px,'+py+'px) scale('+z+') translate('+(-px)+'px,'+(-py)+'px)';};
Stage.prototype.reset=function(){var me=this;me.el.classList.add('zoom');me.apply();setTimeout(function(){me.el.classList.remove('zoom')},1100)};
Stage.prototype.show=function(pxPct){var vw=window.innerWidth;this.x=vw/2-this.w*pxPct/100;this.clamp();this.apply();};

var ws=new Stage($('wstage'),{fx:50}), ss=new Stage($('sstage'),{fx:40});
function relayout(){ws.layout();ss.layout();fitWorld();fitTags($('stags'),ss,true);}

/* keep every world tag inside the free band between the title banner and the bottom panel */
function fitWorld(){fitTags($('wtags'),ws);fitY()}
function fitY(){var box=$('wtags'),tags=[].slice.call(box.querySelectorAll('.tag'));if(!tags.length)return;
  var vh=window.innerHeight,world=$('world');if(!world||!world.classList.contains('on'))return;
  var lo0=120,hi=vh-24,seen=0;
  [].forEach.call(world.querySelectorAll('.ribbon span,#wsub,.dock,#wx,.farrow,.switch'),function(e){if(e.hidden||!e.offsetParent)return;var r=e.getBoundingClientRect();if(!r.height)return;seen++;if((r.top+r.bottom)/2<vh*.5)lo0=Math.max(seen===1?0:lo0,r.bottom+26);else hi=Math.min(hi,r.top-4)});
  var oy=tags.map(function(t){return parseFloat(t.getAttribute('data-y'))*ws.h/100+ws.y});
  var th=tags.map(function(t){var h=(t.offsetHeight||70)+10;return h+(t.querySelector('.wpin')?58:0)});
  var mn=Math.min.apply(null,oy.map(function(y,i){return y-th[i]})),mx=Math.max.apply(null,oy);
  var lo=lo0,ok=(mn>=lo0&&mx<=hi);
  tags.forEach(function(t,i){var y=oy[i];if(!ok){var a=Math.min.apply(null,oy.map(function(v,j){return v-th[j]})),top=lo0+Math.max.apply(null,th);var f=(y-Math.min.apply(null,oy))/((mx-Math.min.apply(null,oy))||1);var base=Math.min.apply(null,oy);y=lo0+th[i]+f*(hi-lo0-th[i]);}
    y=Math.max(y,lo0+th[i]);y=Math.min(y,hi);t.style.top=((y-ws.y)/ws.h*100)+'%'});
}
function declutter(){var box=$('stags'),tags=[].slice.call(box.querySelectorAll('.tag'));if(!tags.length)return;
  tags.forEach(function(t){t.style.marginTop='';t.style.marginLeft='';t.style.visibility=''});
  var obs=[].slice.call(document.querySelectorAll('.spola .pola')).map(function(e){return e.getBoundingClientRect()});
  var mini=document.getElementById('minimap');if(mini&&mini.offsetParent)obs.push(mini.getBoundingClientRect());
  var W=window.innerWidth,H=window.innerHeight,placed=[];
  function hit(a,b,m){return !(a.right+m<b.left||b.right+m<a.left||a.bottom+m<b.top||b.bottom+m<a.top)}
  var dys=[0,-44,44,-88,88,-132,132,-176,176,-220,220],dxs=[0,-40,40,-80,80,-120,120,-160,160];
  tags.forEach(function(t){var best=null;
    outer: for(var j=0;j<dxs.length;j++)for(var k=0;k<dys.length;k++){
      t.style.marginTop=dys[k]+'px';t.style.marginLeft=dxs[j]+'px';var r=t.getBoundingClientRect();
      if(r.top<70||r.bottom>H-96||r.left<4||r.right>W-4)continue;
      if(placed.some(function(p){return hit(r,p,6)}))continue;
      if(obs.some(function(p){return hit(r,p,4)}))continue;
      best=[dys[k],dxs[j]];break outer}
    if(best){t.style.marginTop=best[0]+'px';t.style.marginLeft=best[1]+'px';placed.push(t.getBoundingClientRect())}
    else{t.style.marginTop='';t.style.marginLeft='';t.style.visibility='hidden'}});
}
window.addEventListener('resize',relayout);
window.addEventListener('orientationchange',function(){setTimeout(relayout,300)});

function fitTags(box,st,always){var vw=window.innerWidth,a=-st.x/st.w*100,b=(vw-st.x)/st.w*100,span=b-a;[].forEach.call(box.querySelectorAll('.tag'),function(t){var x=parseFloat(t.getAttribute('data-x'));if(isNaN(x))return;var nx=x;if(always){var n=span<35,lo=a+span*(n?.40:.54),hi=b-span*(n?.24:.10);nx=lo+((x-56)/34)*(hi-lo);}else if(span>=35){var m=Math.min(8,span*.12);nx=a+m+(x/100)*(span-2*m);}t.style.left=nx+'%';});}
function tagHtml(id,name,small,sub){return '<div class="tag'+(small?' sm':'')+'" data-id="'+id+'"><div class="lb">'+esc(name)+(sub?'<small>'+esc(sub)+'</small>':'')+'</div><div class="pin"></div><div class="dot"></div></div>'}

/* ---------- world ---------- */
var view='sz';
function buildWorld(){
  var h='';
  if(view==='sz'){ Object.keys(WPOS).forEach(function(id){var a=SZ[id];h+=tagHtml(id,a.name,false,TAG1[id]).replace('class="tag','data-y="'+WPOS[id][1]+'" data-x="'+WPOS[id][0]+'" style="left:'+WPOS[id][0]+'%;top:'+WPOS[id][1]+'%" class="tag')}); }
  else { Object.keys(NPOS).forEach(function(id){var nm=id==='sz'?'深圳':REG[id].name.replace(/（.*?）|\(.*?\)/g,'');h+=tagHtml(id,nm,true,id==='sz'?'返回':null).replace('class="tag','data-y="'+NPOS[id][1]+'" data-x="'+NPOS[id][0]+'" style="left:'+NPOS[id][0]+'%;top:'+NPOS[id][1]+'%" class="tag')}); }
  $('wtags').innerHTML=h; worldPins();
  [].forEach.call($('wtags').querySelectorAll('.tag'),function(t){t.addEventListener('click',function(e){if(ws.moved)return;var id=t.getAttribute('data-id');if(id==='sz'){setView('sz');return}goScene(id,t)})});
  var far=$('far'); far.innerHTML='<span class="lbl">更远的旅行</span>'+FAR.map(function(id){return tagHtml(id,REG[id].name,true)}).join('');
  [].forEach.call(far.querySelectorAll('.tag'),function(t){t.onclick=function(){goScene(t.getAttribute('data-id'),null)}});
  far.classList.toggle('on',view==='near');
}
function setView(v){
  if(v==='near'&&window.CWGD){CWGD.openProvince();return}
  if(v===view)return; view=v;
  [].forEach.call(document.querySelectorAll('#sw button'),function(b){b.classList.toggle('on',b.getAttribute('data-v')===v)});
  $('fade').style.opacity=.9;
  setTimeout(function(){
    $('wimg').src='citywalk-assets/scenes/'+(v==='sz'?'world-sz':'world-near')+'.webp'+V;
    $('wtitle').textContent=v==='sz'?'深圳亲子漫游记':'周边漫游记';
    $('wsub').textContent=v==='sz'?'点一个地方，带 Lucas 出发':'华南亲子漫游 · 周末去更远的地方';
    buildWorld(); ws.layout(); fitWorld(); setTimeout(fitWorld,350); setTimeout(fitWorld,1200);
    var done=function(){$('fade').style.opacity=0};
    if($('wimg').decode)$('wimg').decode().then(done,done);else setTimeout(done,300);
  },380);
}
[].forEach.call(document.querySelectorAll('#sw button'),function(b){b.onclick=function(){setView(b.getAttribute('data-v'))}});

/* ---------- scene ---------- */
var cur=null, routeIdx=0;
function preload(src){return new Promise(function(res){var i=new Image();i.onload=i.onerror=function(){res()};i.src=src;})}
function goScene(id,tagEl){
  var o=areaOf(id); if(!o)return;
  cur=id; routeIdx=0;
  if(o.kind==='gd'){
    $('stitle').textContent=o.city.short+' · '+o.a.name.replace(/（.*?）/g,'');
    $('ssub').textContent=o.a.sub||'';
    $('backBtn').textContent='‹ 分区';
    $('stags').innerHTML='';
    buildPolaroids(id);
    minimap(id);
    $('scene').classList.add('on'); $('world').classList.remove('on');
    if(window.CWMAP)CWMAP.enter(id);
    renderGuide(id);
    try{history.replaceState(null,'','#gd-'+o.city.id+'-'+id)}catch(e){}
    return;
  }
  $('backBtn').textContent='‹ 地图';
  var src='citywalk-assets/scenes/'+id+'.webp'+V;
  var p=preload(src);
  if(tagEl){ tagEl.classList.add('hot'); var l=parseFloat(tagEl.style.left),t=parseFloat(tagEl.style.top); ws.zoomTo(l,t,2.8); }
  setTimeout(function(){
    p.then(function(){
      $('simg').src=src;
      var kb=$('sstage').querySelector('.kb'); kb.style.animation='none'; void kb.offsetWidth; kb.style.animation='';
      $('stitle').textContent=o.a.name.replace(/（.*?）/g,'');
      $('ssub').textContent=SUB[id]||'';
      buildSceneTags(id);
      buildPolaroids(id);
      ss.fx=FOCUS[id]||40; ss.layout(); fitTags($('stags'),ss,window.innerWidth<1000); setTimeout(declutter,60);
      minimap(id);
      $('scene').classList.add('on'); $('world').classList.remove('on'); if(window.CWMAP)CWMAP.enter(id);
      setTimeout(function(){ ws.el.classList.remove('zoom'); ws.apply(); if(tagEl)tagEl.classList.remove('hot'); },800);
      renderGuide(id);
      try{history.replaceState(null,'','#'+id)}catch(e){}
    });
  },tagEl?900:50);
}
function buildSceneTags(id){
  var o=areaOf(id), a=o.a, spots=a.spots||[];
  var order=[]; var r=(a.routes||[])[0];
  if(r)r.stops.forEach(function(s){if(s.spot&&order.indexOf(s.spot)<0&&spots.some(function(x){return x.id===s.spot}))order.push(s.spot)});
  spots.forEach(function(s){if(order.indexOf(s.id)<0)order.push(s.id)});
  var base=order.filter(function(sid){var s=spots.filter(function(x){return x.id===sid})[0];return s&&!s.more});
  var extra=spots.filter(function(s){return s.more}).map(function(s){return s.id});
  var lim=window.innerWidth>=1000?10:(isWide()?8:7);
  order=base.slice(0,isWide()?6:4).concat(extra).slice(0,lim);
  var SL=window.innerWidth>=1000?[[70,22],[84,30],[62,36],[76,44],[90,48],[66,54],[82,60],[72,68],[88,74],[78,84]]:(isWide()?SLOTS.concat([[58,26],[90,50],[72,40],[84,86]]):[[62,28],[86,37],[58,47],[82,56],[64,66],[86,75],[62,84]]);
  var h=order.map(function(sid,i){var s=spots.filter(function(x){return x.id===sid})[0];var nm=s.name.split(/[（(·]/)[0].trim();if(nm.length>9)nm=nm.slice(0,8)+'…';return tagHtml(sid,nm,true).replace('class="tag','data-x="'+SL[i][0]+'" style="left:'+SL[i][0]+'%;top:'+SL[i][1]+'%" class="tag')}).join('');
  $('stags').innerHTML=h;
  [].forEach.call($('stags').querySelectorAll('.tag'),function(t){t.addEventListener('click',function(){if(ss.moved)return;openGuide(t.getAttribute('data-id'))})});
}
function minimap(id){
  var el=$('minimap'), o=areaOf(id);
  if(o&&o.kind==='gd'&&o.city&&o.city.st){
    el.style.display='';
    var st=o.city.st, x0=999,x1=-999,y0=999,y1=-999;
    Object.keys(st).forEach(function(k){(st[k].o||[]).forEach(function(ring){ring.forEach(function(p){if(p[1]<x0)x0=p[1];if(p[1]>x1)x1=p[1];if(p[0]<y0)y0=p[0];if(p[0]>y1)y1=p[0]})})});
    var dx=(x1-x0)||.1, dy=(y1-y0)||.1, sc=Math.min(90/dx, 90/(dy*1.08)), ox=(100-dx*sc)/2, oy=(100-dy*1.08*sc)/2;
    function PG(c){return ((c[1]-x0)*sc+ox).toFixed(1)+','+((y1-c[0])*1.08*sc+oy).toFixed(1)}
    var svg='<svg viewBox="0 0 100 100">';
    Object.keys(st).forEach(function(k){(st[k].o||[]).forEach(function(ring){svg+='<path d="M'+ring.filter(function(_,i){return i%2===0}).map(PG).join('L')+'Z" fill="'+(k===id?'#9e1b2c':'#f3e6c9')+'" stroke="#8a6a3a" stroke-width=".6" opacity="'+(k===id?1:.85)+'"/>'})});
    var lp=st[id]&&st[id].c; if(lp){var cp=PG(lp).split(','); svg+='<circle cx="'+cp[0]+'" cy="'+cp[1]+'" r="3" fill="#e7cf93" stroke="#fff" stroke-width="1"/>';}
    el.innerHTML=svg+'</svg>';
    return;
  }
  if(!SZ[id]){el.style.display='none';return} el.style.display='';
  var x0=113.75,x1=114.63,y0=22.43,y1=22.86, W=100,H=100, sx=W/(x1-x0)*.92, oy=(H-(y1-y0)*sx*1.08)/2;
  function P(c){return ((c[1]-x0)*sx+4).toFixed(1)+','+((y1-c[0])*sx*1.08+oy).toFixed(1)}
  var svg='<svg viewBox="0 0 100 100">';
  Object.keys(D.GEO).forEach(function(k){D.GEO[k].forEach(function(poly){svg+='<path d="M'+poly[0].filter(function(_,i){return i%2===0}).map(P).join('L')+'Z" fill="'+(k===id?'#9e1b2c':'#f3e6c9')+'" stroke="#8a6a3a" stroke-width=".5" opacity="'+(k===id?1:.85)+'"/>'})});
  var lp=D.LABEL[id]; svg+='<circle cx="'+P(lp).split(',')[0]+'" cy="'+P(lp).split(',')[1]+'" r="3" fill="#e7cf93" stroke="#fff" stroke-width="1"/></svg>';
  el.innerHTML=svg;
}
$('backBtn').onclick=function(){closeGuide();if(cur&&window.CWGD&&CWGD.backFromDistrict(cur)){cur=null;return}$('scene').classList.remove('on');$('world').classList.add('on');setTimeout(fitWorld,30);cur=null;try{history.replaceState(null,'',location.pathname)}catch(e){}};
$('guideBtn').onclick=function(){openGuide()};

/* ---------- guide ---------- */
var BRING=[[/水/,'💧'],[/防晒|帽/,'👒'],[/风筝/,'🪁'],[/野餐垫/,'🧺'],[/驱蚊|蚊/,'🦟'],[/铲|沙具|挖沙/,'⛱️'],[/泳衣/,'🩱'],[/换洗|衣服/,'👕'],[/零食|面包|食物/,'🍙'],[/鞋/,'👟'],[/毛巾|湿巾/,'🧻'],[/滑板车/,'🛴'],[/望远镜/,'🔭'],[/头盔/,'⛑️'],[/手套/,'🧤'],[/桶/,'🪣'],[/炉/,'🔥'],[/垃圾袋/,'♻️'],[/雨/,'☂️']];
function bIcon(t){for(var i=0;i<BRING.length;i++)if(BRING[i][0].test(t))return BRING[i][1];return '🎒'}
function emo(s){var n=s.name;if(/沙滩|海|湾|赶海/.test(n))return '🏖️';if(/营地|露营/.test(n))return '⛺';if(/温泉/.test(n))return '♨️';if(/馆|天文台/.test(n))return '🏛️';if(/古城|所城|世居|新居|古墟|老街|村/.test(n))return '🏯';if(/山/.test(n))return '⛰️';if(/湖|河|水库|湿地|溪/.test(n))return '🛶';return '🌳'}
var CATI={park:'🌳',playground:'🛝',country_park:'⛰️',greenway:'🚴',beach:'🏖️',museum:'🏛️',science:'🔬',library:'📚',bookstore:'📖',farm:'🍓',creek:'🏞️',wetland:'🦩',heritage:'🏯',theme_park:'🎠',water_park:'💦',zoo:'🐾',indoor_play:'🧸',square:'⛲',campsite:'⛺'};

function amap(s){if(!s.lat||!s.lng)return '';var r=s.rating?' <span class="rt">⭐'+s.rating+'</span>':'';var n=s.name.split(/[（(]/)[0],a=' data-n="'+esc(n)+'" data-lat="'+s.lat+'" data-lng="'+s.lng+'"';return '<span class="amrow"><a class="amapbtn" data-am="view"'+a+' href="https://uri.amap.com/marker?position='+s.lng+','+s.lat+'&name='+encodeURIComponent(n)+'&callnative=1" target="_blank" rel="noopener">📍 高德查看'+r+'</a><a class="amapbtn nav" data-am="nav"'+a+' href="https://uri.amap.com/navigation?to='+s.lng+','+s.lat+','+encodeURIComponent(n)+'&mode=car&callnative=1" target="_blank" rel="noopener">🧭 导航去</a></span>'}
document.addEventListener('click',function(e){var a=e.target.closest&&e.target.closest('a.amapbtn[data-am]');if(!a)return;var ua=navigator.userAgent||'',ios=/iPhone|iPad|iPod/.test(ua)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1),and=/Android/.test(ua);if(!ios&&!and)return;e.preventDefault();var n=encodeURIComponent(a.dataset.n),la=a.dataset.lat,lo=a.dataset.lng,nav=a.dataset.am==='nav',sc;if(ios)sc=nav?'iosamap://path?sourceApplication=lucas&dname='+n+'&dlat='+la+'&dlon='+lo+'&dev=0&t=0':'iosamap://viewMap?sourceApplication=lucas&poiname='+n+'&lat='+la+'&lon='+lo+'&dev=0';else sc=nav?'androidamap://route?sourceApplication=lucas&dname='+n+'&dlat='+la+'&dlon='+lo+'&dev=0&t=0':'androidamap://viewMap?sourceApplication=lucas&poiname='+n+'&lat='+la+'&lon='+lo+'&dev=0';var left=false,web=a.href;function h(){if(document.visibilityState==='hidden')left=true}document.addEventListener('visibilitychange',h);window.addEventListener('pagehide',function(){left=true},{once:true});window.addEventListener('blur',function(){left=true},{once:true});window.__amapLast=sc;location.href=sc;setTimeout(function(){document.removeEventListener('visibilitychange',h);if(!left&&document.visibilityState==='visible')location.href=web},1500)},true);
function gal(s,lazy){var n=((D.EX||{})[s.id])||0;if(!n)return photo(s.id,s,lazy);var h='<div class="gal">'+'<div class="gi">'+photo(s.id,s,lazy)+'</div>';for(var i=2;i<=n+1;i++)h+='<div class="gi"><img src="citywalk-assets/img/'+s.id+'_'+i+'.webp?v=2" loading="lazy" decoding="async" alt="'+esc(s.name)+'" onerror="this.parentNode.remove()"></div>';return h+'</div><span class="gcnt">1/'+(n+1)+' · 左右滑动</span>'}

function isCampSpot(s){return !!(s && (s.isCamp || s.cat==='campsite'))}
function campIsDay(s){return !!s && (s.stayType==='day' || (s.camp && s.camp.stayType==='day'))}
function campPT(s){return s.campType || (s.camp && s.camp.priceType) || 'paid'}
function campLive(s){
  /* v8: 街道地图里的营地按 id 关联 window.CWCAMP.SPOTS，拿到电话/小红书搜索词等最新字段 */
  var live=null, arr=(window.CWCAMP&&window.CWCAMP.SPOTS)||[];
  for(var i=0;i<arr.length;i++){if(arr[i].id===s.id){live=arr[i];break}}
  var base=s.camp||{};
  if(!live)return base;
  var o={};for(var k in base)o[k]=base[k];for(var k2 in live)o[k2]=live[k2];
  return o;
}
function campContactStreet(s,c){
  var free=c.priceType==='free'||c.priceType==='low';
  var q=c.xhsQuery||String(s.name||'').replace(/[（(][^）)]*[）)]/g,'');
  var h='<div class="camp-contact street'+(free?' free':'')+'"><div class="cc-title">📞 联系与预约 · 查看实测</div>';
  if(c.phone){
    h+='<a class="cc-btn cc-tel" href="tel:'+String(c.phone).replace(/[^\d+]/g,'')+'">📞 一键拨打电话（'+esc(c.phone)+'）</a>';
    if(c.phoneLabel)h+='<div class="cc-note">'+esc(c.phoneLabel)+'</div>';
  }else{
    h+='<div class="cc-note cc-nophone">暂未查到公开的官方电话，建议通过下方小红书查看最新联系方式</div>';
  }
  if(c.miniProgram)h+='<button type="button" class="cc-btn cc-mini" data-cc-copy="'+esc(c.miniProgram)+'">💬 预约小程序：'+esc(c.miniProgram)+'（点此复制）</button>';
  if(c.bookTip)h+='<div class="cc-tip">💬 预约方式：'+esc(c.bookTip)+'</div>';
  h+='<a class="cc-btn cc-xhs'+(free?' main':'')+'" href="https://www.xiaohongshu.com/search_result?keyword='+encodeURIComponent(q)+'" target="_blank" rel="noopener noreferrer">📕 去小红书查看更多信息</a>';
  h+='</div>';
  return h;
}
function campBlock(s){
  if(!(s && (s.camp || s.isCamp))) return '';
  var c = campLive(s);
  if(!c || !c.priceType && !s.camp) return '';
  var badgeCls = c.priceType==='free' ? 'free' : (c.priceType==='low' ? 'low' : 'paid');
  return '<div class="cw-camp-box">'+
    '<div class="cw-camp-head"><span class="cw-camp-badge '+badgeCls+'">⛺ '+esc(c.priceLabel||c.level||'过夜露营')+'</span>'+(c.source?'<span class="cw-camp-src">'+esc(c.source)+'</span>':'')+'</div>'+
    '<div class="cw-camp-grid">'+
      '<div><b>💰 费用：</b>'+esc(c.cost||'')+'</div>'+
      '<div><b>🚻 卫生间：</b>'+esc(c.toilet||'')+'</div>'+
      '<div><b>🚿 水源/淋浴：</b>'+esc(c.water||'')+'</div>'+
      '<div><b>🚗 车到营位：</b>'+esc(c.carAccess||'')+'</div>'+
      '<div><b>🔥 明火/卡式炉：</b>'+esc(c.fireRule||'')+'</div>'+
    '</div>'+
    (c.beginnerReason?'<div class="cw-camp-why">✨ <b>适合新手过夜：</b>'+esc(c.beginnerReason)+'</div>':'')+
    (c.tips?'<div class="cw-camp-tip">💡 <b>避坑贴士：</b>'+esc(c.tips)+'</div>':'')+
    '<button class="cw-camp-planbtn" data-campplan="'+esc(s.id)+'">📕 一键生成 2天1夜露营攻略</button>'+
    campContactStreet(s,c)+
  '</div>';
}
document.addEventListener('click',function(e){
  var b=e.target.closest&&e.target.closest('button[data-campplan]');
  if(!b)return;
  if(window.CWTP&&window.CWTP.planForCamp) window.CWTP.planForCamp(b.getAttribute('data-campplan'));
});

function hline(s){return window.CWLOC?window.CWLOC.format(s):''}
function hshort(s){var h=s.h;if(!h)return '';return '🏠 约 '+(h.km>=100?Math.round(h.km):h.km)+' 公里'+(h.km>400?'':' · '+(h.min>=60?Math.floor(h.min/60)+'小时'+(h.min%60?h.min%60+'分':''):h.min+'分钟'))}
function photo(id,s,lazy){var rel=(s&&s.img)?s.img:(IMG[id]?(((D.AL||{})[id]||id)+'.webp'):'');if(!rel){var c=(window.catOf?window.catOf(s):(s.cat||'park'));return '<div class="ph gdcat gdcat-'+c+'"><span class="e">'+(CATI[c]||emo(s))+'</span><span class="t">'+esc(s.name.split(/[（(]/)[0])+'</span>'+(s.catL?'<span class="c">'+esc(s.catL)+'</span>':'')+'</div>'}var fb='<div class=ph><span class=e>📷</span></div>';return '<img src="citywalk-assets/img/'+rel+'?v=3" alt="'+esc(s.name)+'"'+(lazy?' loading="lazy"':'')+' decoding="async" onerror="this.parentNode.innerHTML=\''+fb+'\'">'+((D.PH||{})[id]==='sim'?'<span class="simtag">示意图</span>':'')}
function pcredit(id){var W=(D.WEB||{})[id];if(W&&W.length){var ss=[],o=[];W.forEach(function(w){if(ss.indexOf(w.s)<0){ss.push(w.s);o.push(w.p?'<a href="'+esc(w.p)+'" target="_blank" rel="noopener">'+esc(w.s)+'</a>':esc(w.s))}});return '<div class="phc">📷 图源：'+o.slice(0,3).join(' · ')+'</div>'}var fid=(D.AL||{})[id]||id;var c=D.CREDITS[fid];if(!c)return '';var sim=(D.PH||{})[id]==='sim';return '<div class="phc">'+(sim?'<b>示意图</b>：同类场所/附近的实景，不是这个地方本身 · ':'')+'📷 '+esc((c.artist||'佚名').slice(0,40))+' · '+esc(c.license)+' · <a href="'+esc(c.page)+'" target="_blank" rel="noopener">原图</a></div>'}
function vblock(s){
  var v=s.v;
  if(v&&v.ok){return '<div class="vinfo"><div class="row"><span class="k">开放时间</span><span>'+esc(v.h)+'</span></div><div class="row"><span class="k">门票</span><span>'+esc(v.t)+'</span></div>'+(v.b&&v.b!=='—'?'<div class="row"><span class="k">预约</span><span>'+esc(v.b)+'</span></div>':'')+'<div class="vsrc">✔ 核实于'+esc(v.d)+' · <a href="'+esc(v.src)+'" target="_blank" rel="noopener">来源</a>'+(v.off===false?'<span class="vwarn"> · 来源非官方，出发前查官方公众号</span>':'')+'</div></div>'}
  if(v&&(v.h||v.t)){return '<div class="vinfo"><div class="row"><span class="k">开放时间</span><span>'+esc(v.h||'以官方/现场为准')+'</span></div><div class="row"><span class="k">门票</span><span>'+esc(v.t||'以官方/现场为准')+'</span></div>'+(v.b&&v.b!=='—'?'<div class="row"><span class="k">预约</span><span>'+esc(v.b)+'</span></div>':'')+'<div class="vsrc">出行前建议以官方公众号或现场公告为准</div></div>'}
  return '<div class="vinfo unv"><div class="row"><span class="k">门票/预约</span><span>'+(s.fee?esc(s.fee)+'（未核实）':'开放时间、门票暂未核实')+'</span></div><div class="vsrc">未核实 · 出发前查官方公众号</div></div>';
}
function lsrc(k){return 'citywalk-assets/lucas/'+k+'.webp'+V}
function polaroid(k,set,cls){var S=D.LUCAS.sets[set];return '<figure class="pola '+(cls||'')+'" data-k="'+k+'" data-cap="'+esc(S.title)+' · '+esc(S.date)+'"><img src="'+lsrc(k,true)+'" alt="Lucas 在'+esc(S.title)+'" loading="lazy"><figcaption><b>Lucas 来过</b> · '+esc(S.date)+'<small>'+esc(S.title)+'</small></figcaption></figure>'}
function setSpot(st){var m=D.LUCAS.spot||{};for(var k in m)if(m[k]===st)return k;return null}
function NAMEOF(sid){var n=null;D.SZ.concat(D.OTHER).forEach(function(r){(r.spots||[]).forEach(function(s){if(s.id===sid)n=s.name})});return n}
function gallery(sets){var L=D.LUCAS,h='<div class="sec lgal"><h3>Lucas 的足迹 <small>点地点名称，看这个地方的详情</small></h3>';sets.forEach(function(st){var S=L.sets[st],sid=setSpot(st);var hd=sid?'<button class="lgh lgo" data-goto="'+esc(sid)+'">👣 '+esc(NAMEOF(sid)||S.title)+' <small>'+esc(S.title)+' · '+esc(S.date)+' · '+S.photos.length+' 张 ›</small></button>':'<div class="lgh">'+esc(S.title)+' <small>'+esc(S.date)+'</small></div>';h+=hd+'<div class="lgrow">'+S.photos.map(function(k){return polaroid(k,st,'g')}).join('')+'</div>'});return h+'</div>'}
function bindPola(root){[].forEach.call(root.querySelectorAll('.pola'),function(f){f.onclick=function(e){e.stopPropagation();$('lbimg').src=lsrc(f.getAttribute('data-k'));$('lbcap').textContent=f.getAttribute('data-cap');$('lightbox').classList.add('on')}})}
function buildPolaroids(id){var box=$('spola');if(!box){box=document.createElement('div');box.id='spola';box.className='spola';$('scene').appendChild(box)}var L=D.LUCAS.scene[id];box.innerHTML=L?L.map(function(p,i){return polaroid(p[0],p[1],'s'+i)}).join(''):'';bindPola(box)}
function worldPins(){var W=(D.LUCAS.world||{})[view]||{};var box=$('wtags');Object.keys(W).forEach(function(id){var t=box.querySelector('.tag[data-id="'+id+'"]');if(!t)return;var p=document.createElement('div');p.className='wpin';p.innerHTML='<img src="'+lsrc(W[id],true)+'" alt="Lucas 来过"><span>Lucas 来过</span>';p.onclick=function(e){e.stopPropagation();if(ws.moved)return;goScene(id,t)};t.appendChild(p)})}
function renderGuide(id){
  var o=areaOf(id),a=o.a,sz=o.kind==='sz',spots=a.spots||[],routes=a.routes||[];
  var by={};spots.forEach(function(s){by[s.id]=s});
  var hid=D.HERO[id],hs=hid&&by[hid],cap=hid?(D.HEROCAP[hid]||(hs&&hs.name)||''):'';
  var h='';
  var hSrc=(hid&&IMG[hid])?(hid+'.webp?v=2'):(a.heroImg?(a.heroImg+'?v=3'):'');
  var hCap=cap||(a.heroImg?(a.heroCap||a.name):'');
  h+='<div class="ghero">'+(hSrc?'<img src="citywalk-assets/img/'+hSrc+'" alt="" decoding="async" onerror="this.parentNode.innerHTML=\'<div class=ph><span class=e>🗺️</span></div>\'">':'<div class="ph gdcat gdcat-park"><span class="e">'+(o.city?o.city.emo:'🗺️')+'</span><span class="t">'+esc((o.city?o.city.short+' · ':'')+a.name)+'</span></div>')+(hCap?'<div class="cap">📷 '+esc(hCap)+' · 实景照片</div>':'')+'</div>';
  h+='<div class="gt"><h2>'+esc((o.city?o.city.short+' · ':'')+a.name.replace(/（.*?）/g,''))+'</h2><div class="tl">'+esc(SUB[id]||a.sub||'')+'</div></div>';
  var nn=spots.filter(function(s){return s.note&&s.note.length}).length, tc={};spots.forEach(function(s){(s.tags||[]).forEach(function(t){tc[t]=(tc[t]||0)+1})});
  h+='<div class="chips"><span class="chip">'+spots.length+' 个好玩的地方</span>'+(routes.length?'<span class="chip">'+routes.length+' 条一日路线</span>':'')+(nn?'<span class="chip">💗 '+nn+' 处小红书收藏</span>':'')+Object.keys(tc).map(function(t){return '<span class="chip t">'+t+' '+tc[t]+'</span>'}).join('')+'</div>';
  h+='<div class="sec"><div class="info" style="text-align:center;font-family:var(--serif);font-size:15.5px">'+esc(a.intro)+'</div></div>';
  if(D.LUCAS.area[id])h+=gallery(D.LUCAS.area[id]);
  if(routes.length){
    var r=routes[Math.min(routeIdx,routes.length-1)];
    h+='<div class="sec"><h3>一日路线</h3>';
    if(routes.length>1)h+='<div class="tabs">'+routes.map(function(x,i){return '<button data-r="'+i+'" class="'+(i===routeIdx?'on':'')+'">'+esc(x.name.replace(/^路线\s*/,''))+'</button>'}).join('')+'</div>';
    else h+='<div style="font-family:var(--serif);font-size:16px;margin-bottom:6px">'+esc(r.name)+'</div>';
    h+='<div class="rmeta"><span>⏱ '+esc(r.total)+'</span><button class="mapbtn" id="openMap">🗺 路线地图</button></div><div class="tline">';
    r.stops.forEach(function(st){var s=st.spot&&by[st.spot];h+='<div class="st'+(s?'':' meal')+'" data-spot="'+(s?s.id:'')+'"><div class="tm">'+esc(st.lead)+'</div><div class="dt"></div><div><b>'+(s?esc(s.name):'休息 · 吃饭')+'</b><p>'+esc(st.how)+'</p></div></div>'});
    h+='</div></div>';
    h+='<div class="sec"><h3>带什么 <small>点一下打勾</small></h3><div class="bring">'+String(r.bring||'').split(/、|，/).map(function(t){return t.trim()}).filter(Boolean).map(function(t){var k='cw2-'+id+'-'+routeIdx+'-'+t,on=false;try{on=localStorage.getItem(k)==='1'}catch(e){}return '<div class="bi'+(on?' on':'')+'" data-k="'+esc(k)+'"><span class="ic">'+bIcon(t)+'</span>'+esc(t)+'</div>'}).join('')+'</div></div>';
    var firstM=spots.filter(function(s){return s.mission})[0];
    if(firstM)h+='<div class="sec"><div class="mribbon"><b>战队任务</b>　'+esc(firstM.mission)+'</div></div>';
    h+='<div class="sec"><h3>怎么去</h3><div class="info">'+esc(r.go)+'</div></div>';
    var story=r.story||a.story; if(story)h+='<div class="sec"><h3>历史小故事 <small>讲给 Lucas 听</small></h3><div class="story">'+esc(story)+'</div></div>';
  }
  h+='<div class="sec"><h3>每个地方怎么玩 <small>'+spots.length+' 处</small></h3><button class="mapbtn allbtn2" id="allBtn2">📍 全部景点列表（可按类别筛选）</button>';
  spots.forEach(function(s){
    var tg=(s.tags||[]).map(function(t){return '<span>'+esc(t)+'</span>'}).join('');
    h+='<div class="spot" id="sp-'+s.id+'"><div class="im">'+photo(s.id,s,true)+'<div class="tg">'+tg+'</div>'+(window.CWJ&&CWJ.badge?CWJ.badge(s.id):'')+'</div>'+pcredit(s.id)+'<div class="bx"><h4>'+esc(s.name)+(s.more?' <span class="nb">新</span>':'')+'</h4>'+((s.st||s.h)?'<div class="hline">'+(s.st&&!s.isCamp?'📍 '+esc(s.st)+'街道':'')+(s.st&&s.h?'<br>':'')+(s.h?hline(s):'')+'</div>':'')+(window.CWJ?CWJ.section(s):'')+'<div class="arow">'+amap(s)+'</div>'+(s.more?'<div class="sbadges">'+(s.catL?'<span>'+(CATI[s.cat]||'')+' '+esc(s.catL)+'</span>':'')+(s.indoor?'<span>🏠 室内</span>':'')+(s.age?'<span>👶 '+esc(s.age)+'</span>':'')+(s.approx?'<span class="ap">≈ 位置为约</span>':'')+'</div>':'')+
      '<div class="row"><span class="k">怎么玩</span><span>'+esc(s.play)+'</span></div>'+
      vblock(s)+
      (s.mission?'<div class="mribbon"><b>战队任务</b>　'+esc(s.mission)+'</div>':'')+
      (s.note&&s.note.length?'<div class="quote"><div class="qh">来自你的小红书收藏</div>'+s.note.map(function(n){return '<p>'+esc(n)+'</p>'}).join('')+'</div>':'')+'</div></div>';
  });
  h+='</div>';
  if(a.extra&&a.extra.length)h+='<div class="sec"><h3>小贴士</h3><div class="info"><ul style="margin:0;padding-left:18px">'+a.extra.map(function(x){return '<li>'+esc(x)+'</li>'}).join('')+'</ul></div></div>';
  if(sz){var mine=a.name;h+='<div class="sec"><h3>下雨天 <small>室内去处</small></h3><div class="rain">'+D.RAIN.slice().sort(function(x,y){return (y[1]===mine)-(x[1]===mine)}).map(function(x){return '<div class="'+(x[1]===mine?'mine':'')+'"><span style="font-size:20px">🏛️</span><span>'+esc(x[0])+'<small>'+esc(x[1])+' · '+esc(x[2])+'</small></span></div>'}).join('')+'</div></div>'}
  else h+='<div class="sec"><h3>下雨天</h3><div class="info">这里大多在户外。下雨就改期，或者留在深圳去博物馆、图书馆（回到深圳地图，任一区攻略里都有雨天清单）。</div></div>';
  h+='<div class="gfoot">开放时间、门票和预约规则会变，出发前查官方公众号。“来自你的小红书收藏”只摘录帖子原文写到的内容。攻略里的实景照片来自 Wikimedia Commons；标「示意图」的是同类场所或附近的实景，不是该地点本身；场景插画为 AI 生成的示意图；📍 距离和时间按当前实时位置估算（仅本地计算，不上传，不含堵车）；“Lucas 来过”的照片是 Lucas 的真实照片。<br><button id="crBtn">📷 照片来源与授权</button></div>';
  $('gscroll').innerHTML=h;$('gscroll').scrollTop=0;
  [].forEach.call($('gscroll').querySelectorAll('.tabs button'),function(b){b.onclick=function(){routeIdx=+b.getAttribute('data-r');var st=$('gscroll').scrollTop;renderGuide(id);$('gscroll').scrollTop=st}});
  [].forEach.call($('gscroll').querySelectorAll('.bi'),function(el){el.onclick=function(){el.classList.toggle('on');try{localStorage.setItem(el.getAttribute('data-k'),el.classList.contains('on')?'1':'0')}catch(e){}}});
  [].forEach.call($('gscroll').querySelectorAll('.st[data-spot]'),function(el){var sid=el.getAttribute('data-spot');if(sid)el.onclick=function(){scrollSpot(sid)}});
  var mb=$('openMap');if(mb)mb.onclick=function(){openRouteMap(id)};
  $('crBtn').onclick=showCredits;
  var ab=$('allBtn2');if(ab)ab.onclick=function(){openDrawer(id)};
  bindPola($('gscroll'));
}
function scrollSpot(sid){var el=$('sp-'+sid);if(!el)return;var g=$('gscroll');g.scrollTo({top:g.scrollTop+el.getBoundingClientRect().top-g.getBoundingClientRect().top-12,behavior:'smooth'});el.style.boxShadow='0 0 0 3px #9e1b2c';setTimeout(function(){el.style.boxShadow=''},1500)}
function openGuide(sid){document.body.classList.add('gopen');$('guide').setAttribute('aria-hidden','false');if(sid)setTimeout(function(){scrollSpot(sid)},450)}
function closeGuide(){document.body.classList.remove('gopen');$('guide').setAttribute('aria-hidden','true')}
$('gclose').onclick=closeGuide;
(function(){var y0=null,g=$('guide');g.addEventListener('touchstart',function(e){if($('gscroll').scrollTop>0)return;y0=e.touches[0].clientY},{passive:true});
 g.addEventListener('touchmove',function(e){if(y0==null||isWide())return;var dy=e.touches[0].clientY-y0;if(dy>0){g.style.transition='none';g.style.transform='translateY('+dy+'px)'}},{passive:true});
 g.addEventListener('touchend',function(e){if(y0==null)return;var dy=e.changedTouches[0].clientY-y0;g.style.transition='';g.style.transform='';y0=null;if(!isWide()&&dy>110)closeGuide()})})();

/* ---------- open a spot detail (from 足迹) ---------- */
function spotAreaId(sid){var hit=null;D.SZ.concat(D.OTHER).forEach(function(r){(r.spots||[]).forEach(function(s){if(s.id===sid)hit=r.id})});return hit}
function showSpot(aid,sid){
  var o=areaOf(aid);if(!o)return;
  var s=(o.a.spots||[]).filter(function(x){return x.id===sid})[0];if(!s)return;
  closeGuide();$('drawer').classList.remove('on');
  if((o.kind==='sz'||o.kind==='gd')&&s.lat!=null&&window.CWMAP){
    var tries=0;(function wait(){var m=CWMAP.mode();if((m==='map'||m==='list')&&CWMAP.dbg().map){if(m==='list')CWMAP.setMode('map');CWMAP.select(sid);$('pcard').scrollTop=0;return}if(++tries<40)setTimeout(wait,150);else openGuide(sid)})();
  }else openGuide(sid);
}
window.CWOPEN=function(sid){var aid=spotAreaId(sid);if(!aid)return;
  if(cur===aid&&$('scene').classList.contains('on')){showSpot(aid,sid);return}
  goScene(aid,null);setTimeout(function(){showSpot(aid,sid)},900)};
window.CWLIST={refresh:function(){if($('drawer').classList.contains('on')&&cur)renderDrawer(cur)}};

/* ---------- all spots drawer ---------- */
var dcat='all',dsort='def';
function openDrawer(id){var o=areaOf(id||cur);if(!o)return;dcat='all';renderDrawer(id||cur);$('drawer').classList.add('on')}
function renderDrawer(id){var o=areaOf(id),a=o.a,spots=a.spots||[];
  $('dtitle').textContent=a.name.replace(/（.*?）/g,'')+' · 全部景点 '+spots.length+' 处';
  var cats=[];spots.forEach(function(s){var c=s.catL||(s.more?'其他':'精选');if(cats.indexOf(c)<0)cats.push(c)});
  var dcamps=spots.filter(isCampSpot);
  $('dcats').innerHTML='<button data-c="__near" class="near'+(dsort==='near'?' on':'')+'">📍 离我近</button><button data-c="all" class="'+(dcat==='all'?'on':'')+'">全部</button>'+(dcamps.length?'<button data-c="__camp" class="dcamp'+(dcat==='__camp'?' on':'')+'">⛺ 本区露营 ('+dcamps.length+')</button>':'')+cats.map(function(c){return '<button data-c="'+esc(c)+'" class="'+(dcat===c?'on':'')+'">'+esc(c)+'</button>'}).join('');
  [].forEach.call($('dcats').querySelectorAll('button'),function(b){b.onclick=function(){var c=b.getAttribute('data-c');if(c==='__near'){dsort=dsort==='near'?'def':'near'}else dcat=c;renderDrawer(id)}});
  var list=spots.filter(function(s){return dcat==='all'||(dcat==='__camp'?isCampSpot(s):(s.catL||(s.more?'其他':'精选'))===dcat)});
  if(dsort==='near')list=list.slice().sort(function(a,b){return (a.h?a.h.km:9999)-(b.h?b.h.km:9999)});
  $('dlist').innerHTML=list.map(function(s){var v=s.v||{};return '<div class="ditem" data-s="'+s.id+'"><div class="dth">'+photo(s.id,s,true)+(window.CWJ&&CWJ.badge?CWJ.badge(s.id):'')+'</div><div class="dtx"><b>'+esc(s.name)+(s.approx?' <small class="ap">≈ 约</small>':'')+'</b><small>'+esc(v.ok?(v.h+' · '+v.t):'出发前查官方公众号')+'</small>'+(s.st||s.h?'<small class="hs">'+(s.st?'📍'+esc(s.st)+' ':'')+hshort(s)+'</small>':'')+(s.more&&!s.official?'<small class="vwarn">来源非官方，出发前查官方公众号</small>':'')+'</div></div>'}).join('');
  [].forEach.call($('dlist').querySelectorAll('.ditem'),function(el){el.onclick=function(){var sid=el.getAttribute('data-s');$('drawer').classList.remove('on');if(window.CWMAP&&CWMAP.mode()==='list')CWMAP.setMode('map');if(cur!==id){goScene(id,null);setTimeout(function(){openGuide(sid)},1200)}else openGuide(sid)}});
}
$('allBtn').onclick=function(){openDrawer(cur)};
$('dx').onclick=function(){$('drawer').classList.remove('on');if(window.CWMAP&&CWMAP.mode()==='list')CWMAP.setMode('map')};

/* ---------- route map (Leaflet) ---------- */
var rmap=null,rl=null;
function openRouteMap(id){
  var o=areaOf(id),a=o.a,r=(a.routes||[])[routeIdx],spots=a.spots||[];
  $('rtitle').textContent=a.name.replace(/（.*?）/g,'')+' · '+(r?r.name:'地图');
  $('routemodal').classList.add('on');
  if(!rmap){rmap=L.map('rmap',{zoomControl:true,attributionControl:true});L.tileLayer('https://webrd0{s}.is.autonavi.com/appmaptile?lang=zh_cn&size=1&scale=1&style=8&x={x}&y={y}&z={z}',{subdomains:'1234',maxZoom:18,attribution:'地图 © 高德'}).addTo(rmap);rmap.attributionControl.setPrefix(false);rl=L.layerGroup().addTo(rmap)}
  rl.clearLayers();
  var ord={},k=0,pts=[];
  if(r)r.stops.forEach(function(st){var s=spots.filter(function(x){return x.id===st.spot})[0];if(s&&s.lat!=null){if(!ord[s.id])ord[s.id]=++k;var p=[s.lat,s.lng],l=pts[pts.length-1];if(!l||l[0]!==p[0]||l[1]!==p[1])pts.push(p)}});
  var all=[];
  spots.forEach(function(s){if(s.lat==null)return;all.push([s.lat,s.lng]);var n=ord[s.id];L.marker([s.lat,s.lng],{icon:L.divIcon({className:'rpin'+(n?'':' o'),html:'<div><b>'+(n||'·')+'</b><s>'+esc(s.name.split(/[（(·]/)[0])+'</s></div>',iconSize:[0,0]}),zIndexOffset:n?900:500}).addTo(rl)});
  if(D.GEO[id])L.polygon(D.GEO[id],{color:'#9e1b2c',weight:2,fillColor:'#f6ecd8',fillOpacity:.25,interactive:false}).addTo(rl);
  if(pts.length>1){L.polyline(pts,{color:'#fff',weight:8,opacity:.9}).addTo(rl);L.polyline(pts,{color:'#9e1b2c',weight:4,dashArray:'2 9',lineCap:'round'}).addTo(rl)}
  setTimeout(function(){rmap.invalidateSize();var b=pts.length>1?L.latLngBounds(pts):(all.length?L.latLngBounds(all):null);if(b)rmap.fitBounds(b,{padding:[50,50],maxZoom:14});else if(D.REGPOS[id])rmap.setView(D.REGPOS[id],8)},80);
}
$('rx').onclick=function(){$('routemodal').classList.remove('on')};
$('routemodal').addEventListener('click',function(e){if(e.target===$('routemodal'))$('routemodal').classList.remove('on')});

/* ---------- modal ---------- */
function modal(h){$('mbody').innerHTML=h;$('modal').classList.add('on')}
$('mx').onclick=function(){$('modal').classList.remove('on')};
$('modal').addEventListener('click',function(e){if(e.target===$('modal'))$('modal').classList.remove('on')});
function showCredits(){modal('<h3>照片来源与授权</h3><p class="cr">攻略里的实景照片来自 Wikimedia Commons，按各自授权使用，已压缩尺寸。场景大图是 AI 生成的示意插画。标题字体：站酷小薇 ZCOOL XiaoWei（SIL Open Font License）。</p>'+Object.keys(D.CREDITS).sort().map(function(k){var c=D.CREDITS[k];return '<div class="cr">'+esc(c.file.replace(/^File:/,''))+' — '+esc(c.artist||'佚名')+' · '+esc(c.license)+' · <a href="'+esc(c.page)+'" target="_blank" rel="noopener">来源</a></div>'}).join(''))}
$('infoBtn').onclick=function(){modal('<h3>出发前须知</h3><p><b>要预约：</b>深圳自然博物馆（坪山，6 岁及以下免费，也要在小程序实名预约 0 元票）；深圳科学技术馆（光明，实名预约）；前海博物馆、华侨城湿地要预约。深圳博物馆 2026 年 8 月 30 日起免预约。东部华侨城大侠谷 2025 年 4 月起闭园改造，没有列入。</p><p><b>什么时候去：</b>10 月到 3 月最舒服；11 月下旬到 12 月上旬看落羽杉。7–9 月台风季，去海边和爬山先看预警。户外带驱蚊液；赶海先查潮汐表。</p><p><b>怎么玩这张地图：</b>点地图上的地名牌进入场景，再点“打开攻略”。切到“周边”看深圳外面的地方。“随机启程”帮你决定这周末去哪儿。</p>')};

/* ---------- dice ---------- */
var rolling=false;
$('dice').onclick=function(){
  if(rolling)return;rolling=true;var btn=$('dice');btn.classList.add('rolling');
  var tags=[].slice.call($('wtags').querySelectorAll('.tag')).filter(function(t){return t.getAttribute('data-id')!=='sz'});
  var target=tags[Math.floor(Math.random()*tags.length)],n=0,steps=12+Math.floor(Math.random()*4),last=null;
  (function tick(){if(last)last.classList.remove('hot');var t=n>=steps?target:tags[Math.floor(Math.random()*tags.length)];t.classList.add('hot');last=t;
    if(isWide()===false){ws.show(parseFloat(t.style.left))}
    n++;if(n<=steps)setTimeout(tick,90+n*15);else{btn.classList.remove('rolling');var id=t.getAttribute('data-id'),o=areaOf(id);$('flash').innerHTML='<span>去'+esc(o.a.name.replace(/（.*?）/g,''))+'！</span>';$('flash').classList.add('on');setTimeout(function(){$('flash').classList.remove('on');rolling=false;goScene(id,t)},950)}})();
};

$('lbx').onclick=function(){$('lightbox').classList.remove('on')};$('lightbox').onclick=function(e){if(e.target===$('lightbox'))$('lightbox').classList.remove('on')};

/* ---------- weather (Open-Meteo + weatherRules) ---------- */
(function(){
  var box=$('wx');
  var URL_='https://api.open-meteo.com/v1/forecast?latitude=22.54&longitude=114.06&current=temperature_2m,precipitation,weather_code,wind_speed_10m,wind_gusts_10m&daily=precipitation_probability_max,temperature_2m_max,temperature_2m_min,wind_speed_10m_max&timezone=Asia/Shanghai';
  var RULE={};((D.WR&&D.WR.rules)||[]).forEach(function(r){RULE[r.id]=r});
  var DEF=(D.WR&&D.WR.categoryDefaults)||{};
  function guessCat(s){var n=s.name;if(/沙滩|海滩|海滨|泳/.test(n))return 'beach';if(/溪|潭/.test(n))return 'creek';if(/图书馆/.test(n))return 'library';if(/博物馆|美术馆|纪念馆|陈列|世居|新居/.test(n))return 'museum';if(/科技|天文台/.test(n))return 'science';if(/郊野|森林|山/.test(n))return 'country_park';if(/栈道|绿道|碧道|长廊/.test(n))return 'greenway';if(/湿地|红树林/.test(n))return 'wetland';if(/农场|田园/.test(n))return 'farm';if(/古城|古墟|老街|所城|村|小镇/.test(n))return 'heritage';if(/露营|营地/.test(n))return 'campsite';if(/儿童公园|乐园/.test(n))return 'playground';return 'park'}
  function cands(){var out=[];D.SZ.forEach(function(a){(a.spots||[]).forEach(function(s){var cat=s.cat||guessCat(s);var tags=s.wt||DEF[cat]||[];var indoor=s.indoor!=null?s.indoor:/^(museum|science|library|bookstore|indoor_play)$/.test(cat);out.push({km:s.h?s.h.km:999,a:a.id,s:s.id,name:s.name.split(/[（(]/)[0],cat:cat,tags:tags,indoor:indoor,more:!!s.more})})});return out}
  function pick(j){
    var c=j.current||{},d=j.daily||{},code=c.weather_code,t=c.temperature_2m,w=c.wind_speed_10m,g=c.wind_gusts_10m||0,pp=(d.precipitation_probability_max||[])[0]||0,tmax=(d.temperature_2m_max||[])[0],tmin=(d.temperature_2m_min||[])[0],wmax=(d.wind_speed_10m_max||[])[0]||w;
    var icon='☀️',line='',ids=[];
    var storm=(code>=95)||(code>=65&&code<70)||code===82, rain=(code>=51&&code<70)||(code>=80&&code<=82);
    if(storm){icon='⛈️';line='今天有大雨或雷雨，只去室内，水边和山上别去';ids=['heavy_rain']}
    else if(rain){icon=code>=80?'🌧️':'🌦️';line=(code>=80?'今天有阵雨':'今天有雨')+'，适合去博物馆、图书馆';ids=['light_rain']}
    if(w>=38||wmax>=38||g>=62){ if(!ids.length){icon='💨';line='今天风很大，别去海边和山顶';} ids.push('windy'); }
    if(!rain&&!storm){
      if((tmax!=null?tmax:t)>32){ if(!ids.length){icon='🥵';line='今天很热，去室内或有水、有树荫的地方';} ids.push('hot'); }
      else if((tmin!=null?tmin:t)<15 && t<18){ if(!ids.length){icon='🧥';line='今天比较凉，适合爬山、走绿道、逛馆';} ids.push('cool'); }
    }
    if(!ids.length){
      if(pp>=60){icon='🌦️';line='今天可能下雨（'+pp+'%），带上伞，博物馆也不错';ids=['cloudy','light_rain']}
      else if(code<=1){icon='☀️';line='今天晴，适合去海边或爬山';ids=['sunny']}
      else if(code>=45&&code<=48){icon='🌫️';line='今天有雾，适合室内慢慢逛';ids=['cloudy']}
      else {icon=code==2?'⛅':'☁️';line='今天多云，出门走走刚刚好';ids=['cloudy']}
    }
    return {icon:icon,line:line,ids:ids,t:t};
  }
  function match(x,cond){ if(!cond)return false; if(cond.indoor&&x.indoor)return true; if(cond.categories&&cond.categories.indexOf(x.cat)>=0)return true; if(cond.tags&&cond.tags.some(function(tg){return x.tags.indexOf(tg)>=0}))return true; return false }
  function recommend(ids){
    var rules=ids.map(function(i){return RULE[i]}).filter(Boolean); var all=cands();
    if(!rules.length)return [];
    var strict=rules.some(function(r){return r.id==='light_rain'||r.id==='heavy_rain'});
    var list=all.filter(function(x){ if(!strict&&x.indoor&&!rules.some(function(r){return r.id==='hot'||r.id==='windy'}))return false; if(!rules.every(function(r){return match(x,r.prefer)}))return false; if(rules.some(function(r){return match(x,r.avoid)}))return false; return true });
    // spread across districts, prefer curated spots first
    list.sort(function(a,b){return a.km-b.km});
    var seen={},out=[]; list.forEach(function(x){ if(out.length<5&&!seen[x.a]){seen[x.a]=1;out.push(x)} });
    list.forEach(function(x){ if(out.length<5&&out.indexOf(x)<0)out.push(x) });
    return out;
  }
  function render(j){var p=pick(j);var rec=recommend(p.ids);
    box.hidden=false;box.innerHTML='<div class="wxmain"><span class="wxi">'+p.icon+'</span><span class="wxt">'+Math.round(p.t)+'°</span><span class="wxl">'+esc(p.line)+'</span></div>'+(rec.length?'<div class="wxchips">'+rec.map(function(x){return '<button data-a="'+x.a+'" data-s="'+x.s+'">'+(CATI[x.cat]||'')+' '+esc(x.name)+(x.km<999?' · '+(x.km>=100?Math.round(x.km):Math.round(x.km))+'公里':'')+'</button>'}).join('')+'</div>':'');
    setTimeout(fitWorld,30);[].forEach.call(box.querySelectorAll('button'),function(b){b.onclick=function(){var a=b.getAttribute('data-a');if(view!=='sz')setView('sz');goScene(a,null);setTimeout(function(){openGuide(b.getAttribute('data-s'))},1100)}});}
  setTimeout(fitWorld,50);window.__wx={pick:pick,recommend:recommend,render:render};
  box.hidden=true;return; if(!window.fetch){box.hidden=true;return}
  var ctl=window.AbortController?new AbortController():null;var to=setTimeout(function(){if(ctl)ctl.abort()},8000);
  fetch(URL_,ctl?{signal:ctl.signal}:{}).then(function(r){if(!r.ok)throw 0;return r.json()}).then(function(j){clearTimeout(to);if(j&&j.current)render(j)}).catch(function(){clearTimeout(to);box.hidden=true});
})();

/* district mini-map: street polygons + category pins (Leaflet, no tiles) */
window.CWMAP=(function(){
  var map=null,gStreets,gPins,gLabels,gCtx,ST=null,stLoading=false,curId=null,filter=null,campFilter='all',selId=null,streetPoly={},spots=[],mode='map';
  var COL={park:'#5fa35b',playground:'#f08a3c',country_park:'#3f8a5a',greenway:'#7ab07a',beach:'#3fa7c9',museum:'#8a6bb8',science:'#4f7fd0',library:'#4f86c6',bookstore:'#6d8ec9',farm:'#e06a6a',creek:'#37a0b5',wetland:'#58a89a',heritage:'#b2813f',theme_park:'#e0509a',water_park:'#2fb5d9',zoo:'#d99a2b',indoor_play:'#e8789a',square:'#9a9a6a',campsite:'#7a8f3a'};
  var PAL=['#f7ead0','#f4dcc6','#ece3c4','#e2ebd2','#f2d9d9','#e6dfcd','#f1e3b8'];
  var GUESS=[['沙滩|海滩|海滨|泳|海岸','beach'],['溪|潭','creek'],['图书馆|书房','library'],['书城','bookstore'],['博物馆|美术馆|纪念馆|陈列|世居|新居|展览馆|当代艺术','museum'],['科技|科学|天文台','science'],['郊野|森林|山','country_park'],['栈道|绿道|碧道|长廊|步道','greenway'],['湿地|红树林','wetland'],['农场|田园|草莓|采摘','farm'],['古城|古墟|老街|所城|村|小镇|文创','heritage'],['露营|营地','campsite'],['儿童|乐园|游乐','playground'],['欢乐谷|世界之窗','theme_park']];
  function catOf(s){if(s.cat)return s.cat;for(var i=0;i<GUESS.length;i++)if(new RegExp(GUESS[i][0]).test(s.name))return GUESS[i][1];return 'park'}
  window.catOf=catOf;
  function el(id){return document.getElementById(id)}
  function ensureST(cb){if(window.CWST){ST=window.CWST;return cb()}if(stLoading)return;stLoading=true;var sc=document.createElement('script');sc.src='citywalk-assets/streets.js'+V;sc.onload=function(){ST=window.CWST;cb()};sc.onerror=function(){stLoading=false;setMode('illu')};document.head.appendChild(sc)}
  function mk(){
    map=L.map('dmap',{zoomControl:false,attributionControl:false,zoomSnap:.25,zoomDelta:.75,minZoom:6,maxZoom:17,bounceAtZoomLimits:false,preferCanvas:false});
    gCtx=L.layerGroup().addTo(map);gStreets=L.layerGroup().addTo(map);gLabels=L.layerGroup().addTo(map);gPins=L.layerGroup().addTo(map);
    map.on('zoomend',renderPins);
    map.on('click',function(){closeCard()});
    var zc=L.control.zoom({position:'bottomright',zoomInText:'＋',zoomOutText:'－'});zc.addTo(map);
  }
  function multi(rs){return rs.map(function(r){return [r]})}
  var curIsGD=false;
  function build(id, stSrc, dList){
    curId=id;filter=null;campFilter='all';selId=null;streetPoly={};
    var src=stSrc||ST; curIsGD=!!stSrc;
    gCtx.clearLayers();gStreets.clearLayers();gLabels.clearLayers();gPins.clearLayers();
    var d=src&&src[id];if(!d)return false;
    Object.keys(src).forEach(function(k){if(k===id)return;var o=src[k];if(!o.o||!o.o.length)return;L.polygon(multi(o.o),{color:'#cdbb94',weight:1,fillColor:'#ece1c8',fillOpacity:.75,interactive:false}).addTo(gCtx);
      var a=(dList||D.SZ).filter(function(x){return x.id===k})[0],lp=o.c||(D.LABEL&&D.LABEL[k]);if(a&&lp)L.marker(lp,{icon:L.divIcon({className:'dlab',html:'<span>'+esc(a.name.replace(/（.*?）/g,''))+'</span>',iconSize:[0,0]}),interactive:false}).addTo(gCtx)});
    d.s.forEach(function(s,i){
      var p=L.polygon(multi(s.r),{color:'#c4a566',weight:1.4,fillColor:PAL[i%PAL.length],fillOpacity:.95,className:'stpoly'}).addTo(gStreets);
      p._st=s.n;p._base=PAL[i%PAL.length];streetPoly[s.n]=p;
      p.on('click',function(e){L.DomEvent.stopPropagation(e);setFilter(filter===s.n?null:s.n)});
      L.marker(s.c,{icon:L.divIcon({className:'stlab',html:'<span>'+esc(s.n)+'</span>',iconSize:[0,0]}),interactive:false}).addTo(gLabels);
    });
    L.polygon(multi(d.o),{color:'#9e1b2c',weight:6,opacity:.16,fill:false,interactive:false}).addTo(gStreets);
    L.polygon(multi(d.o),{color:'#9e1b2c',weight:2.2,opacity:.9,fill:false,interactive:false}).addTo(gStreets);
    var o=areaOf(id);spots=(o.a.spots||[]).filter(function(s){return s.lat!=null});renderCampBar();
    var b=L.latLngBounds([]);d.o.forEach(function(r){r.forEach(function(p){b.extend(p)})});
    map.setMaxBounds(b.pad(.5));
    return b;
  }
  var dInit=null;
  function fit(b){var w=window.innerWidth;map.invalidateSize();map.fitBounds(b,{paddingTopLeft:[8,w<768?172:150],paddingBottomRight:[8,w<768?30:30],animate:false});
    var z=map.getZoom(); if(z<map.getMinZoom()+0.01){} map.setMinZoom(Math.min(map.getMinZoom(), z-0.5));
    dInit={c:map.getCenter(),z:z};
    if(!document.getElementById('dmapReset')){var rb=document.createElement('button');rb.id='dmapReset';rb.type='button';rb.className='cw-reset-btn cw-map-reset';rb.textContent='⟲ 复位';rb.setAttribute('aria-label','回到初始大小');
      L.DomEvent.disableClickPropagation(rb);L.DomEvent.disableScrollPropagation(rb);
      rb.onclick=function(e){L.DomEvent.stop(e);if(dInit)map.setView(dInit.c,dInit.z,{animate:true})};
      map.getContainer().appendChild(rb);}
  }
  function matchCamp(s){
    if(campFilter==='all') return true;
    if(!isCampSpot(s)) return false;
    if(campFilter==='camp') return true;
    var day=campIsDay(s), pt=campPT(s);
    if(campFilter==='overnight') return !day;
    if(campFilter==='day') return day;
    if(campFilter==='free') return pt==='free' || pt==='low';
    if(campFilter==='paid') return pt==='paid' && !day;
    return true;
  }
  function visible(){return spots.filter(function(s){return (!filter||s.st===filter)&&matchCamp(s)})}
  function renderCampBar(){
    var bar=el('cwSceneCampBar');
    if(!bar){
      bar=document.createElement('div');
      bar.id='cwSceneCampBar';
      bar.className='cw-scene-campbar';
      var sc=el('scene');
      if(sc) sc.appendChild(bar);
    }
    var camps=spots.filter(isCampSpot);
    if(!camps.length){ bar.innerHTML=''; bar.classList.remove('on'); return; }
    bar.classList.add('on');
    var inStreet=camps.filter(function(s){return !filter||s.st===filter});
    var dayN=inStreet.filter(campIsDay).length;
    var overN=inStreet.length-dayN;
    var freeN=inStreet.filter(function(s){var pt=campPT(s);return pt==='free'||pt==='low'}).length;
    var paidN=inStreet.filter(function(s){return campPT(s)==='paid'&&!campIsDay(s)}).length;
    var h='<button class="cw-cf-btn'+(campFilter==='all'?' on':'')+'" data-cf="all">全部 ('+(filter?spots.filter(function(s){return s.st===filter}).length:spots.length)+')</button>'+
      '<button class="cw-cf-btn camp'+(campFilter!=='all'?' on':'')+'" data-cf="camp">⛺ 本区露营 ('+inStreet.length+')</button>';
    if(campFilter!=='all'){
      h+='<button class="cw-cf-sub'+(campFilter==='camp'?' on':'')+'" data-cf="camp">全部露营</button>'+
        '<button class="cw-cf-sub'+(campFilter==='overnight'?' on':'')+'" data-cf="overnight">🌙 可过夜 ('+overN+')</button>'+
        (dayN?'<button class="cw-cf-sub'+(campFilter==='day'?' on':'')+'" data-cf="day">🌳 公园帐篷区·日间 ('+dayN+')</button>':'')+
        '<button class="cw-cf-sub'+(campFilter==='free'?' on':'')+'" data-cf="free">🆓 免费·小众 ('+freeN+')</button>'+
        '<button class="cw-cf-sub'+(campFilter==='paid'?' on':'')+'" data-cf="paid">🏕️ 付费·拎包 ('+paidN+')</button>';
    }
    bar.innerHTML=h;
    [].forEach.call(bar.querySelectorAll('button'),function(b){
      b.onclick=function(){
        campFilter=b.getAttribute('data-cf');
        closeCard();
        renderCampBar();
        renderPins();
        var vis=visible();
        if(vis.length&&map){
          map.fitBounds(L.latLngBounds(vis.map(function(s){return [s.lat,s.lng]})),{paddingTopLeft:[40,210],paddingBottomRight:[40,120],maxZoom:13});
        }
      };
    });
  }
  function pinIcon(s,sel){var c=catOf(s),col=COL[c]||'#9e1b2c';return L.divIcon({className:'pinw'+(sel?' sel':''),html:'<div class="pn" style="background:'+col+'"><i>'+(CATI[c]||'📍')+'</i>'+(window.CWJ&&CWJ.count&&CWJ.count(s.id)?'<b class="vs">👣<em>'+CWJ.count(s.id)+'</em></b>':'')+'</div>',iconSize:[44,44],iconAnchor:[22,22]})}
  function renderPins(){
    if(!map||!curId)return;gPins.clearLayers();var z=map.getZoom(),cell=54,groups={};
    visible().forEach(function(s){var p=map.project([s.lat,s.lng],z),k=Math.floor(p.x/cell)+'_'+Math.floor(p.y/cell);(groups[k]=groups[k]||[]).push(s)});
    Object.keys(groups).forEach(function(k){var g=groups[k];
      if(g.length===1||z>=map.getMaxZoom()-.1){g.forEach(function(s,i){var ll=L.latLng(s.lat,s.lng);if(g.length>1){var ang=i/g.length*6.283;var q=map.project(ll,z);q=q.add([Math.cos(ang)*20,Math.sin(ang)*20]);ll=map.unproject(q,z)}
        var m=L.marker(ll,{icon:pinIcon(s,s.id===selId),riseOnHover:true,zIndexOffset:s.id===selId?1000:0}).addTo(gPins);m.on('click',function(e){L.DomEvent.stopPropagation(e);select(s.id)})})}
      else{var la=0,ln=0;g.forEach(function(s){la+=s.lat;ln+=s.lng});la/=g.length;ln/=g.length;
        var m=L.marker([la,ln],{icon:L.divIcon({className:'pinw',html:'<div class="pn cl">'+g.length+(window.CWJ&&CWJ.count&&g.some(function(s){return CWJ.count(s.id)>0})?'<b class="vs">👣</b>':'')+'</div>',iconSize:[44,44],iconAnchor:[22,22]}),zIndexOffset:500}).addTo(gPins);
        m.on('click',function(e){L.DomEvent.stopPropagation(e);var b=L.latLngBounds(g.map(function(s){return [s.lat,s.lng]}));map.fitBounds(b,{paddingTopLeft:[40,190],paddingBottomRight:[40,120],maxZoom:Math.min(map.getMaxZoom(),map.getZoom()+3)})})}
    });
  }
  function setFilter(n){filter=n;Object.keys(streetPoly).forEach(function(k){var p=streetPoly[k];p.setStyle({fillColor:(n&&k===n)?'#f3b6b0':p._base,fillOpacity:(n&&k!==n)?.55:.95,weight:(n&&k===n)?2.6:1.4,color:(n&&k===n)?'#9e1b2c':'#c4a566'});if(n&&k===n)p.bringToFront()});
    closeCard();renderPins();renderCampBar();var bar=el('mfilter');
    if(n){var c=visible().length;bar.innerHTML='<span>📍 '+esc(n)+(curIsGD?'':'街道')+' · '+c+' 处</span><button id="mfx" aria-label="清除">✕</button>';bar.classList.add('on');el('mfx').onclick=function(){setFilter(null)};
      if(c){map.fitBounds(L.latLngBounds(visible().map(function(s){return [s.lat,s.lng]})),{paddingTopLeft:[50,200],paddingBottomRight:[50,150],maxZoom:14})}}
    else bar.classList.remove('on')}
  function card(s){var sd=s.st?'<span class="cst">📍 '+esc(s.st)+(curIsGD?'':'街道')+'</span>':'';var c=catOf(s);
    return '<button class="pcx" id="pcx" aria-label="关闭">✕</button><div class="pcim">'+gal(s,false)+'</div><div class="pcbx"><h4>'+esc(s.name)+'</h4><div class="pcm">'+sd+'<span class="cst" style="border-color:'+(COL[c]||'#c9a45c')+'">'+(CATI[c]||'')+' '+esc(s.catL||CATN[c]||'')+'</span></div>'+(window.CWJ?CWJ.section(s):'')+
      (hline(s)?'<div class="hline">'+hline(s)+'</div>':'')+campBlock(s)+vblock(s)+(pcredit(s.id)||'')+'<div class="phc">📍 距离和时间按你的当前位置估算（仅本地计算，不上传），仅供参考</div>'+amap(s)+'<button class="mapbtn" id="pcgo">📜 看完整攻略</button></div>'}
  function select(id){var s=spots.filter(function(x){return x.id===id})[0];if(!s)return;selId=id;renderPins();var c=el('pcard');c.innerHTML=card(s);c.classList.add('on');c.scrollTop=0;el('scene').classList.add('pc');var af=el('cwAskFloat');if(af)af.classList.add('collapsed');
    el('pcx').onclick=function(){closeCard()};el('pcgo').onclick=function(){openGuide(id)};
    var z=map.getZoom();map.panTo([s.lat,s.lng],{animate:true}); if(window.innerWidth<768){var off=Math.round(window.innerHeight*.18);setTimeout(function(){map.panBy([0,off],{animate:true})},260)}}
  function closeCard(){selId=null;var c=el('pcard');if(c&&c.classList.contains('on')){c.classList.remove('on');el('scene').classList.remove('pc');renderPins()}}
  var CATN={park:'公园',playground:'游乐场',country_park:'郊野公园',greenway:'绿道',beach:'海滩',museum:'博物馆',science:'科普馆',library:'图书馆',bookstore:'书城',farm:'农场',creek:'溪流',wetland:'湿地',heritage:'古迹',theme_park:'主题乐园',water_park:'水上乐园',zoo:'动物园',indoor_play:'室内乐园',square:'广场',campsite:'露营'};
  function setMode(m){mode=m;var sc=el('scene');sc.classList.remove('m-map','m-list','m-illu');sc.classList.add('m-'+m);
    [].forEach.call(el('mtog').querySelectorAll('button[data-m]'),function(b){b.classList.toggle('on',b.getAttribute('data-m')===m)});
    if(m==='list'){openDrawer(curId)}else{el('drawer').classList.remove('on')}
    if(m!=='map'&&m!=='list')closeCard();
    if(m==='illu'){setTimeout(function(){ss.layout();fitTags(el('stags'),ss,window.innerWidth<1000);declutter()},60)}
    else if(map){setTimeout(function(){map.invalidateSize()},60)}}
  function enter(id){
    var ao=areaOf(id), isSZ=ao&&ao.kind==='sz', isGD=ao&&ao.kind==='gd';
    el('mtog').classList.toggle('szonly',!!(isSZ||isGD));
    el('mtog').classList.toggle('gdonly',!!isGD);
    if(!isSZ&&!isGD){setMode('illu');return}
    setMode('map');
    if(isGD){
      if(!map)mk();
      var b=build(id, ao.city.st, ao.city.districts);
      if(!b)return;
      setMode('map');
      setTimeout(function(){fit(b);renderPins()},80);
      setTimeout(function(){map.invalidateSize();fit(b);renderPins()},500);
      return;
    }
    ensureST(function(){if(!map)mk();var b=build(id);if(!b)return;setMode('map');setTimeout(function(){fit(b);renderPins()},80);setTimeout(function(){map.invalidateSize();fit(b);renderPins()},700)})}
  function bind(){
    [].forEach.call(el('mtog').querySelectorAll('button[data-m]'),function(b){b.onclick=function(){setMode(b.getAttribute('data-m'))}});
  }
  document.addEventListener('DOMContentLoaded',bind);if(document.readyState!=='loading')bind();
  return {setCampFilter:function(f){campFilter=f||'all';closeCard();renderCampBar();renderPins();var vis=visible();if(vis.length&&map){map.fitBounds(L.latLngBounds(vis.map(function(s){return [s.lat,s.lng]})),{paddingTopLeft:[40,210],paddingBottomRight:[40,120],maxZoom:13})}},campFilter:function(){return campFilter},enter:enter,setMode:setMode,select:select,refresh:function(){renderPins()},mode:function(){return mode},dbg:function(){return {map:map,filter:filter}}};
})();

/* ---------- init ---------- */
buildWorld(); relayout(); setTimeout(relayout,60);
if(!isWide()){ $('panhint').classList.add('on'); setTimeout(function(){$('panhint').classList.remove('on')},2600); }
var hh=location.hash.replace('#','');if(hh&&areaOf(hh))setTimeout(function(){goScene(hh,null)},300);
var cdb=$('campDockBtn');if(cdb)cdb.onclick=function(){if(window.CWGD&&window.CWGD.openSzCamps)window.CWGD.openSzCamps();else if(window.CWGD&&window.CWGD.openCamps)window.CWGD.openCamps('all')};

/* ---------- v6: 地图「⟲ 复位」与双击复位 ---------- */
(function(){
  function mkBtn(id, host, label){
    if(!host||document.getElementById(id))return document.getElementById(id);
    var b=document.createElement('button'); b.id=id; b.className='cw-reset-btn'; b.type='button';
    b.textContent=label||'⟲ 复位'; b.setAttribute('aria-label','回到初始大小');
    host.appendChild(b); return b;
  }
  function resetWorld(){ ws.layout(); fitWorld(); ws.reset(); }
  var wb=mkBtn('worldReset',$('world'));
  if(wb)wb.onclick=function(e){e.stopPropagation();resetWorld()};
  var sb=mkBtn('sceneReset',$('scene'));
  if(sb)sb.onclick=function(e){e.stopPropagation();ss.layout();fitTags($('stags'),ss,window.innerWidth<1000);declutter();ss.reset()};
  // 双击空白处复位（不拦截标签点击）
  [['wstage',resetWorld],['sstage',function(){if(sb)sb.onclick({stopPropagation:function(){}})}]].forEach(function(pair){
    var el=$(pair[0]); if(!el)return; var last=0;
    el.addEventListener('click',function(e){
      if(e.target.closest&&e.target.closest('.tag'))return;
      var now=Date.now(); if(now-last<320){pair[1]();last=0}else last=now;
    });
    el.addEventListener('dblclick',function(e){if(!(e.target.closest&&e.target.closest('.tag')))pair[1]()});
  });
  window.CWRESET={world:resetWorld};
})();

window.__cw={go:goScene,openGuide:openGuide,closeGuide:closeGuide,setView:setView,route:function(){return rl?rl.getLayers().length:0},cur:function(){return cur}};
})();
document.addEventListener('click',function(e){
  var b=e.target.closest&&e.target.closest('[data-cc-copy]');
  if(!b||b.closest('#campSheet'))return;
  e.stopPropagation();
  var text=b.getAttribute('data-cc-copy'), msg='已复制小程序名，打开微信搜索即可预约';
  if(window.CWCampContact&&window.CWCampContact.toast){
    var t=window.CWCampContact;
    if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(text).then(function(){t.toast(msg)},function(){t.toast('请手动复制：'+text)});else t.toast('请手动复制：'+text);
    return;
  }
  try{navigator.clipboard.writeText(text)}catch(err){}
});
