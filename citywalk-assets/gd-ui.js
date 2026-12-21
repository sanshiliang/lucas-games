(function(){
'use strict';
function $(id){return document.getElementById(id)}
function esc(s){return String(s==null?'':s).replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}

var V='?v=4';
var INDEX=null, idxLoading=false, idxCbs=[];
var CITIES_CACHE=window.CWGD_CITY=window.CWGD_CITY||{};
var DIST_MAP={}; // districtId -> { city, district }
var gdMap=null, gdPolys=null, gdLabs=null, gdCampPins=null, gdRegion='all';
var campSub='all'; // 'all' | 'free' | 'paid'
var campArea='all'; // 'all' | 'sz' | 'sz_near' | 'gd_more' | 'west_gd' | 'hn_gx'
var cityMap=null, cityPolys=null, cityLabs=null, cityCampPins=null, activeCity=null, cityCampMode='all'; // 'off' | 'all' | 'free' | 'paid'
var PAL=['#f7ead0','#f4dcc6','#ece3c4','#e2ebd2','#f2d9d9','#e6dfcd','#f1e3b8','#dcebe8'];
var REG_LABEL={all:'全部',camp:'⛺ 过夜露营',prd:'珠三角',hkmo:'港澳',hainan:'海南岛',guangxi:'广西',west:'粤西',east:'粤东',north:'粤北',far:'远途收藏'};

function szSpotCount(){
  if(!window.CW||!CW.SZ)return 312;
  return CW.SZ.reduce(function(a,d){return a+(d.spots||[]).length},0);
}
function getAllCamps(){
  return (window.CWCAMP&&window.CWCAMP.SPOTS)||[];
}
function distKm(lat,lng,fallback){
  if(window.CWLOC&&lat!=null&&lng!=null){
    var c=window.CWLOC.calc(lat,lng);
    if(c)return Math.round(c.km);
  }
  return fallback||0;
}


/* v6: 记录初始全览视图 + 「⟲ 复位」按钮，允许缩小回到初始大小 */
var gdInit=null, cityInit=null;
function rememberInit(map, which){
  var z=map.getZoom();
  map.setMinZoom(Math.min(map.getMinZoom(), Math.floor((z-0.5)*4)/4));
  var v={c:map.getCenter(), z:z};
  if(which==='gd')gdInit=v; else cityInit=v;
  var id=which==='gd'?'gdmapReset':'citymapReset';
  if(!document.getElementById(id)){
    var b=document.createElement('button'); b.id=id; b.type='button'; b.className='cw-reset-btn cw-map-reset';
    b.textContent='⟲ 复位'; b.setAttribute('aria-label','回到初始大小');
    L.DomEvent.disableClickPropagation(b); L.DomEvent.disableScrollPropagation(b);
    b.onclick=function(e){L.DomEvent.stop(e);var iv=which==='gd'?gdInit:cityInit; if(iv)map.setView(iv.c, iv.z, {animate:true})};
    map.getContainer().appendChild(b);
  }
}

function ensureIndex(cb){
  if(window.CWGD_INDEX){INDEX=window.CWGD_INDEX;return cb(INDEX)}
  idxCbs.push(cb);
  if(idxLoading)return;
  idxLoading=true;
  var sc=document.createElement('script');
  sc.src='citywalk-assets/gd/index.js'+V;
  sc.onload=function(){
    INDEX=window.CWGD_INDEX;
    idxLoading=false;
    var q=idxCbs.slice(); idxCbs=[];
    q.forEach(function(fn){fn(INDEX)});
  };
  sc.onerror=function(){idxLoading=false;idxCbs=[]};
  document.head.appendChild(sc);
}

function loadCity(cid, cb){
  if(CITIES_CACHE[cid]){registerCity(CITIES_CACHE[cid]);return cb(CITIES_CACHE[cid])}
  var ld=$('cityLoading'); if(ld)ld.classList.add('on');
  var sc=document.createElement('script');
  sc.src='citywalk-assets/gd/cities/'+cid+'.js'+V;
  sc.onload=function(){
    if(ld)ld.classList.remove('on');
    var c=window.CWGD_CITY&&window.CWGD_CITY[cid];
    if(c){registerCity(c);cb(c)}
  };
  sc.onerror=function(){if(ld)ld.classList.remove('on')};
  document.head.appendChild(sc);
}

function registerCity(c){
  (c.districts||[]).forEach(function(d){
    DIST_MAP[d.id]={city:c, district:d};
  });
}

function multi(rs){return (rs||[]).map(function(r){return [r]})}

function initGdMap(){
  if(gdMap)return;
  gdMap=L.map('gdmap',{zoomControl:false,attributionControl:false,zoomSnap:.25,zoomDelta:.75,minZoom:3,maxZoom:12,bounceAtZoomLimits:false});
  gdPolys=L.layerGroup().addTo(gdMap);
  gdLabs=L.layerGroup().addTo(gdMap);
  gdCampPins=L.layerGroup().addTo(gdMap);
  L.control.zoom({position:'bottomright',zoomInText:'＋',zoomOutText:'－'}).addTo(gdMap);
}


/* ===== v7: 露营详情弹层（原地弹出，不离开当前露营页） + 新手贴士折叠 + 手机端收起地图 ===== */
var gdFitSeq=0, gdLastFitKey='';
var tipsOpen=false;
function findCamp(id){var a=getAllCamps();for(var i=0;i<a.length;i++){if(a[i].id===id)return a[i]}return null}

var TIPS=[
  ['⛺ 先选配套齐全的营地','第一次带娃过夜，优先选有冲水卫生间、热水淋浴、车能开到营位旁的营地，省心很多。'],
  ['🌤️ 看天气和风','出发前看未来两天天气；下雨、大风或雷暴天不建议帐篷过夜，可改木屋/房车或延期。'],
  ['🦟 防蚊防晒防潮','带驱蚊液、长袖长裤、防晒霜；地面铺防潮垫，海边夜里湿气重，多备一条毯子。'],
  ['🔦 照明与安全','头灯/营地灯人手一个，孩子天黑后不离开视线；远离水边和陡坡扎营。'],
  ['🔥 用火规定','很多公园禁止明火，用卡式炉前先确认营地规定；离开前带走所有垃圾。'],
  ['🆓 免费·小众营地','多为公园或海滩，设施简单，建议先白天去踩点，确认能否过夜和是否需要预约。']
];
function tipsHtml(){
  return '<div class="gd-tips'+(tipsOpen?' open':'')+'">'+
    '<button type="button" class="gd-tips-tog" aria-expanded="'+(tipsOpen?'true':'false')+'">📖 新手过夜贴士 <span class="gd-tips-arr">'+(tipsOpen?'▴':'▾')+'</span></button>'+
    '<div class="gd-tips-body">'+TIPS.map(function(t){return '<div class="gd-tips-item"><b>'+esc(t[0])+'</b><span>'+esc(t[1])+'</span></div>'}).join('')+'</div></div>';
}
function bindTips(grid){
  var t=grid.querySelector('.gd-tips-tog'); if(!t)return;
  t.onclick=function(e){
    e.stopPropagation();
    tipsOpen=!tipsOpen;
    var box=t.parentNode; box.classList.toggle('open',tipsOpen);
    t.setAttribute('aria-expanded',tipsOpen?'true':'false');
    t.querySelector('.gd-tips-arr').textContent=tipsOpen?'▴':'▾';
  };
}
function bindCampCards(grid){
  [].forEach.call(grid.querySelectorAll('.camp-card'),function(card){
    card.onclick=function(e){
      if(e.target.closest&&(e.target.closest('button[data-plancamp]')||e.target.closest('a.camp-call')))return;
      openCampDetail(card.getAttribute('data-campid'));
    };
  });
  [].forEach.call(grid.querySelectorAll('button[data-detailcamp]'),function(b){
    b.onclick=function(e){e.stopPropagation();openCampDetail(b.getAttribute('data-detailcamp'))};
  });
}

function campAreaLabel(c){
  return {sz_near:'深圳及1.5h周边',gd_more:'广清佛周边',west_gd:'粤西湛茂',hn_gx:'海南·广西'}[c.area]||'';
}
function ensureCampSheet(){
  var sh=$('campSheet'); if(sh)return sh;
  sh=document.createElement('div'); sh.id='campSheet'; sh.className='camp-sheet';
  sh.setAttribute('role','dialog'); sh.setAttribute('aria-modal','true');
  sh.innerHTML='<div class="cs-mask"></div><div class="cs-panel"><button type="button" class="cs-close" aria-label="关闭">✕</button><div class="cs-body"></div></div>';
  document.body.appendChild(sh);
  sh.querySelector('.cs-mask').onclick=closeCampDetail;
  sh.querySelector('.cs-close').onclick=closeCampDetail;
  document.addEventListener('keydown',function(e){if(e.key==='Escape'&&sh.classList.contains('on'))closeCampDetail()});
  return sh;
}

/* ===== v8: 营地联系与预约 / 小红书查看 ===== */
function campImgSrc(c){return c.img?('citywalk-assets/img/'+c.img+'?v=3'):('citywalk-assets/img/gd/'+c.id+'.webp?v=4')}
function campInfo(id){var c=findCamp(id);return c||null}
function telHref(p){return 'tel:'+String(p||'').replace(/[^\d+]/g,'')}
function xhsUrl(c){return 'https://www.xiaohongshu.com/search_result?keyword='+encodeURIComponent(c.xhsQuery||c.name)}
function campIsFree(c){return c.priceType==='free'||c.priceType==='low'}
function campToast(msg){
  var t=document.getElementById('campToast');
  if(!t){t=document.createElement('div');t.id='campToast';t.className='camp-toast';document.body.appendChild(t)}
  t.textContent=msg;t.classList.add('on');
  clearTimeout(t._tm);t._tm=setTimeout(function(){t.classList.remove('on')},2200);
}
function campCopy(text,msg){
  function fallback(){
    try{var ta=document.createElement('textarea');ta.value=text;ta.setAttribute('readonly','');ta.style.position='fixed';ta.style.opacity='0';document.body.appendChild(ta);ta.select();document.execCommand('copy');document.body.removeChild(ta);campToast(msg)}
    catch(e){campToast('请手动复制：'+text)}
  }
  if(navigator.clipboard&&navigator.clipboard.writeText){navigator.clipboard.writeText(text).then(function(){campToast(msg)},fallback)}else fallback();
}
function campContactHtml(c, compact){
  if(!c)return '';
  var free=campIsFree(c), h='';
  h+='<div class="camp-contact'+(compact?' compact':'')+(free?' free':'')+'">';
  h+='<div class="cc-title">📞 联系与预约 · 查看实测</div>';
  if(c.phone){
    h+='<a class="cc-btn cc-tel" href="'+telHref(c.phone)+'">📞 一键拨打电话（'+esc(c.phone)+'）</a>';
    if(c.phoneLabel)h+='<div class="cc-note">'+esc(c.phoneLabel)+(c.phoneSrc?' · 来源：'+esc(c.phoneSrc):'')+'</div>';
  } else {
    h+='<div class="cc-note cc-nophone">暂未查到公开的官方电话，建议通过下方小红书查看最新联系方式</div>';
  }
  if(c.miniProgram){
    h+='<button type="button" class="cc-btn cc-mini" data-cc-copy="'+esc(c.miniProgram)+'">💬 预约小程序：'+esc(c.miniProgram)+'（点此复制）</button>';
  }
  if(c.bookTip)h+='<div class="cc-tip">💬 预约方式：'+esc(c.bookTip)+'</div>';
  h+='<a class="cc-btn cc-xhs'+(free?' main':'')+'" href="'+xhsUrl(c)+'" target="_blank" rel="noopener noreferrer">📕 去小红书查看更多信息</a>';
  h+='<div class="cc-note">在小红书搜索「'+esc(c.xhsQuery||c.name)+'」，看最新实拍、评价与避坑帖</div>';
  h+='</div>';
  return h;
}
function bindCampContact(root){
  if(!root)return;
  [].forEach.call(root.querySelectorAll('[data-cc-copy]'),function(b){
    b.onclick=function(e){e.stopPropagation();campCopy(b.getAttribute('data-cc-copy'),'已复制小程序名，打开微信搜索即可预约')};
  });
  [].forEach.call(root.querySelectorAll('a.cc-tel, a.cc-xhs'),function(a){a.onclick=function(e){e.stopPropagation()}});
}
window.CWCampContact={html:campContactHtml,bind:bindCampContact,info:campInfo,toast:campToast};

function openCampDetail(id){
  var c=findCamp(id); if(!c)return;
  var sh=ensureCampSheet();
  var bCls=c.priceType==='free'?'free':(c.priceType==='low'?'low':'paid');
  var dist=window.CWLOC&&CWLOC.format?CWLOC.format(c):('📍 距你约 '+distKm(c.lat,c.lng,0)+' 公里');
  var area=campAreaLabel(c);
  var fac=[
    ['🚻 卫生间',c.toilet],['🚿 水源/淋浴',c.water],['🚗 车到营位',c.carAccess],['🔥 明火/卡式炉',c.fireRule],
    ['💰 费用',c.cost],['🌱 地面',c.surface]
  ].filter(function(x){return !!x[1]}).map(function(x){return '<div class="cs-fac"><b>'+x[0]+'</b><span>'+esc(x[1])+'</span></div>'}).join('');
  sh.querySelector('.cs-body').innerHTML=
    '<div class="cs-img"><img src="'+campImgSrc(c)+'" alt="'+esc(c.name)+'" onerror="this.parentNode.classList.add(\'noimg\');this.remove()"><span class="cw-camp-badge '+bCls+' ov">⛺ '+esc(c.priceLabel||c.level)+'</span></div>'+
    '<h3 class="cs-name">'+esc(c.name)+'</h3>'+
    '<div class="cs-meta"><span class="cs-chip">📍 '+esc(c.city)+(area?' · '+esc(area):'')+'</span>'+(c.level?'<span class="cs-chip">'+esc(c.level)+'</span>':'')+'</div>'+
    '<div class="cs-dist">'+esc(dist)+'</div>'+
    (c.play?'<p class="cs-play">'+esc(c.play)+'</p>':'')+
    '<div class="cs-facs">'+fac+'</div>'+
    ((c.facilities&&c.facilities.length)?'<div class="cs-tags">'+c.facilities.map(function(f){return '<span>'+esc(f)+'</span>'}).join('')+'</div>':'')+
    (c.beginnerReason?'<div class="cs-why">✨ <b>适合新手过夜：</b>'+esc(c.beginnerReason)+'</div>':'')+
    (c.tips?'<div class="cs-tip">💡 <b>避坑贴士：</b>'+esc(c.tips)+'</div>':'')+
    campContactHtml(c,false)+
    '<div class="cs-actions">'+
      '<button type="button" class="cs-btn pri" data-cs-plan="'+esc(c.id)+'">✨ 生成 2天1夜露营攻略</button>'+
      '<button type="button" class="cs-btn" data-cs-go="'+esc(c.id)+'">🗺️ 去该区街道地图看周边</button>'+
    '</div>';
  sh.querySelector('.cs-panel').scrollTop=0;
  bindCampContact(sh.querySelector('.cs-body'));
  sh.querySelector('[data-cs-plan]').onclick=function(){
    closeCampDetail();
    if(window.CWTP&&window.CWTP.planForCamp)window.CWTP.planForCamp(c.id);
  };
  sh.querySelector('[data-cs-go]').onclick=function(){
    closeCampDetail();
    jumpToCampSpot(c);
  };
  sh.classList.add('on');
  document.body.classList.add('camp-sheet-open');
}

/* ===== v9: 深圳首页「⛺ 露营」→ 留在深圳，弹出「深圳各区露营总览」 ===== */
var szCampSub='all', szCampDist='all';
function szCampList(){
  var C=window.CWCAMP; if(!C)return [];
  if(C.szCamps)return C.szCamps();
  return C.SPOTS.filter(function(c){return c.cid==='sz'});
}
function szIsDay(c){return c.stayType==='day'}
function szMatch(c){
  if(szCampDist!=='all' && c.szDistrict!==szCampDist)return false;
  if(szCampSub==='overnight')return !szIsDay(c);
  if(szCampSub==='day')return szIsDay(c);
  if(szCampSub==='free')return c.priceType==='free'||c.priceType==='low';
  if(szCampSub==='paid')return c.priceType==='paid'&&!szIsDay(c);
  return true;
}
function szCampBadge(c){
  if(szIsDay(c))return '<span class="szc-badge day">🌳 公园帐篷区·日间</span><span class="szc-badge free">免费</span>';
  var free=c.priceType==='free'||c.priceType==='low';
  return '<span class="szc-badge night">🌙 可过夜</span><span class="szc-badge '+(free?'free':'paid')+'">'+(free?'免费·小众':'付费·拎包')+'</span>';
}
function ensureSzCampPanel(){
  var p=$('szCampPanel'); if(p)return p;
  p=document.createElement('div'); p.id='szCampPanel'; p.className='szcamp-panel';
  p.setAttribute('role','dialog'); p.setAttribute('aria-modal','true');
  p.innerHTML='<div class="szc-mask"></div><div class="szc-sheet"><div class="szc-head"><div><h3>⛺ 深圳各区露营总览</h3><p class="szc-sub">按深圳 10 个区查看露营点：🌙 可过夜营地 + 🌳 公园帐篷区（日间）</p></div><button type="button" class="szc-close" aria-label="关闭">✕</button></div><div class="szc-filters"></div><div class="szc-body"></div><div class="szc-foot"><button type="button" class="szc-more">查看广东·海南·广西更多营地 →</button></div></div>';
  document.body.appendChild(p);
  p.querySelector('.szc-mask').onclick=closeSzCamps;
  p.querySelector('.szc-close').onclick=closeSzCamps;
  p.querySelector('.szc-more').onclick=function(){closeSzCamps();openCamps('all')};
  return p;
}
function renderSzCamps(){
  var p=ensureSzCampPanel();
  var all=szCampList();
  var dists=(window.CWCAMP&&CWCAMP.SZ_DISTRICTS)||[];
  var order=['baoan','dapeng','guangming','pingshan','nanshan','futian','yantian','longgang','longhua','luohu'];
  dists=dists.slice().sort(function(a,b){return order.indexOf(a.id)-order.indexOf(b.id)});
  var base=all.filter(function(c){return szCampDist==='all'||c.szDistrict===szCampDist});
  var n=function(f){return base.filter(f).length};
  var fh='<div class="szc-subs">'+
    '<button type="button" data-szsub="all" class="'+(szCampSub==='all'?'on':'')+'">全部 ('+base.length+')</button>'+
    '<button type="button" data-szsub="overnight" class="'+(szCampSub==='overnight'?'on':'')+'">🌙 可过夜 ('+n(function(c){return !szIsDay(c)})+')</button>'+
    '<button type="button" data-szsub="day" class="'+(szCampSub==='day'?'on':'')+'">🌳 公园帐篷区·日间 ('+n(szIsDay)+')</button>'+
    '<button type="button" data-szsub="free" class="'+(szCampSub==='free'?'on':'')+'">🆓 免费·小众 ('+n(function(c){return c.priceType==='free'||c.priceType==='low'})+')</button>'+
    '<button type="button" data-szsub="paid" class="'+(szCampSub==='paid'?'on':'')+'">🏕️ 付费·拎包 ('+n(function(c){return c.priceType==='paid'&&!szIsDay(c)})+')</button>'+
    '</div><div class="szc-dists"><button type="button" data-szdist="all" class="'+(szCampDist==='all'?'on':'')+'">深圳全部</button>'+
    dists.map(function(d){var k=all.filter(function(c){return c.szDistrict===d.id}).length;return '<button type="button" data-szdist="'+esc(d.id)+'" class="'+(szCampDist===d.id?'on':'')+'">'+esc(d.name)+' ('+k+')</button>'}).join('')+'</div>';
  p.querySelector('.szc-filters').innerHTML=fh;
  var body='';
  dists.forEach(function(d){
    if(szCampDist!=='all'&&szCampDist!==d.id)return;
    var list=all.filter(function(c){return c.szDistrict===d.id&&szMatch(c)});
    if(!list.length&&szCampSub!=='all')return;
    body+='<section class="szc-group" data-dist="'+esc(d.id)+'"><div class="szc-gtitle"><b>📍 '+esc(d.name)+'</b><span>'+list.length+' 处</span><button type="button" class="szc-godist" data-godist="'+esc(d.id)+'">⛺ 进'+esc(d.name)+'地图看本区露营 ›</button></div>'+
      '<div class="szc-cards">'+list.map(function(c){
        return '<div class="szc-card" data-szcamp="'+esc(c.id)+'">'+
          '<div class="szc-cimg"><img src="'+campImgSrc(c)+'" loading="lazy" decoding="async" alt="'+esc(c.name)+'" onerror="this.parentNode.classList.add(\'noimg\');this.remove()"><span>⛺</span></div>'+
          '<div class="szc-ctext"><b>'+esc(c.name)+'</b><div class="szc-badges">'+szCampBadge(c)+'</div>'+(c.st?'<small>📍 '+esc(c.st)+'街道</small>':'')+'</div>'+
          (c.phone?'<a class="szc-call" href="'+telHref(c.phone)+'" aria-label="拨打 '+esc(c.phone)+'">📞</a>':'')+
        '</div>';
      }).join('')+'</div></section>';
  });
  p.querySelector('.szc-body').innerHTML=body||'<div class="gd-empty">该条件下暂无营地，换个筛选试试</div>';
  [].forEach.call(p.querySelectorAll('[data-szsub]'),function(b){b.onclick=function(){szCampSub=b.getAttribute('data-szsub');renderSzCamps()}});
  [].forEach.call(p.querySelectorAll('[data-szdist]'),function(b){b.onclick=function(){szCampDist=b.getAttribute('data-szdist');renderSzCamps();p.querySelector('.szc-body').scrollTop=0}});
  [].forEach.call(p.querySelectorAll('.szc-godist'),function(b){b.onclick=function(e){e.stopPropagation();goSzDistrictCamp(b.getAttribute('data-godist'))}});
  [].forEach.call(p.querySelectorAll('.szc-card'),function(card){card.onclick=function(e){if(e.target.closest&&e.target.closest('a.szc-call'))return;openCampDetail(card.getAttribute('data-szcamp'))}});
}
function goSzDistrictCamp(did){
  closeSzCamps();
  if(window.__cw&&window.__cw.go)window.__cw.go(did,null);
  var tries=0;(function wait(){
    if(window.CWMAP&&CWMAP.setCampFilter&&$('scene').classList.contains('on')&&CWMAP.dbg().map){
      if(CWMAP.mode()!=='map')CWMAP.setMode('map');
      CWMAP.setCampFilter('camp');return;
    }
    if(++tries<40)setTimeout(wait,160);
  })();
}
function openSzCamps(){
  szCampSub='all'; szCampDist='all';
  var p=ensureSzCampPanel();
  renderSzCamps();
  p.classList.add('on');
  document.body.classList.add('szcamp-open');
  p.querySelector('.szc-body').scrollTop=0;
}
function closeSzCamps(){
  var p=$('szCampPanel'); if(p)p.classList.remove('on');
  document.body.classList.remove('szcamp-open');
}

function closeCampDetail(){
  var sh=$('campSheet'); if(sh)sh.classList.remove('on');
  document.body.classList.remove('camp-sheet-open');
}

function ensureMapToggle(wrapSel, layerId, getMap){
  var wrap=document.querySelector(wrapSel); if(!wrap||wrap.querySelector('.gd-map-toggle'))return;
  var b=document.createElement('button'); b.type='button'; b.className='gd-map-toggle';
  var layer=$(layerId);
  function sync(){var col=layer.classList.contains('map-collapsed');b.textContent=col?'🗺️ 展开地图 ▾':'🗺️ 收起地图 ▴';b.setAttribute('aria-expanded',col?'false':'true')}
  sync();
  if(window.L){L.DomEvent.disableClickPropagation(b);L.DomEvent.disableScrollPropagation(b)}
  b.onclick=function(e){
    e.stopPropagation();
    layer.classList.toggle('map-collapsed');
    sync();
    var m=getMap();
    setTimeout(function(){ if(m&&!layer.classList.contains('map-collapsed')){m.invalidateSize();var iv=layerId==='gdlayer'?gdInit:cityInit; if(iv)m.setView(iv.c,iv.z,{animate:false});} },60);
  };
  wrap.appendChild(b);
}
function gdMapHint(){
  ensureMapToggle('#gdlayer .gd-mapwrap','gdlayer',function(){return gdMap});
  var h=document.querySelector('#gdlayer .gd-map-hint');
  if(h)h.textContent=gdRegion==='camp'?'点 ⛺ 营地标记看详情，不会离开露营页':'点地图上的城市或下方卡片看分区与街道地图';
}
function cityMapHint(){
  ensureMapToggle('#citylayer .gd-mapwrap','citylayer',function(){return cityMap});
  var h=document.querySelector('#citylayer .gd-map-hint');
  if(h)h.textContent=cityCampMode!=='off'?'点 ⛺ 营地标记看详情，不会离开露营页':'点任意分区，进入和深圳一样的街道小地图';
}

function jumpToCampSpot(c){
  if(c.cid==='sz'){
    $('gdlayer').classList.remove('on');
    $('citylayer').classList.remove('on');
    if(window.__cw&&window.__cw.go)window.__cw.go(c.did||'dapeng',null);
    var tries=0;(function wait(){
      var m=window.CWMAP&&CWMAP.mode();
      if(window.CWMAP&&(m==='map'||m==='list')&&CWMAP.dbg().map){if(m==='list')CWMAP.setMode('map');CWMAP.select(c.id);return}
      if(++tries<40)setTimeout(wait,160);
    })();
    return;
  }
  openCity(c.cid,function(){
    $('citylayer').classList.remove('on');
    if(window.__cw&&window.__cw.go)window.__cw.go(c.did,null);
    var tries=0;(function wait(){
      var m=window.CWMAP&&CWMAP.mode();
      if(window.CWMAP&&(m==='map'||m==='list')&&CWMAP.dbg().map){if(m==='list')CWMAP.setMode('map');CWMAP.select(c.id);return}
      if(++tries<40)setTimeout(wait,160);
    })();
  });
}

function filterCamps(list, sub, area){
  return list.filter(function(c){
    if(sub==='free' && c.priceType!=='free' && c.priceType!=='low') return false;
    if(sub==='paid' && c.priceType!=='paid') return false;
    if(area==='sz' && c.cid!=='sz') return false;
    if(area && area!=='all' && area!=='sz' && c.area!==area) return false;
    return true;
  }).sort(function(a,b){
    return distKm(a.lat,a.lng,9999) - distKm(b.lat,b.lng,9999);
  });
}

function campCardHtml(c){
  var km=distKm(c.lat,c.lng,0);
  var bCls=c.priceType==='free'?'free':(c.priceType==='low'?'low':'paid');
  return '<div class="gd-card camp-card" data-campid="'+esc(c.id)+'">'+
    '<div class="gd-cimg"><img src="'+campImgSrc(c)+'" loading="lazy" decoding="async" alt="'+esc(c.name)+'" onerror="this.parentNode.remove()">'+
    '<span class="cw-camp-badge '+bCls+' ov">⛺ '+esc(c.priceLabel||c.level)+'</span></div>'+
    '<div class="gd-cbody">'+
      '<div class="gd-ctop"><div class="gd-cname">'+esc(c.name)+'</div><span class="gd-badge">'+esc(c.city)+'</span></div>'+
      '<div class="gd-csub">'+esc(c.play)+'</div>'+
      '<div class="gd-cchips">'+
        '<span>💰 '+esc(c.cost)+'</span>'+
        '<span>🚻 '+esc(c.toilet||'')+'</span>'+
        '<span>🚗 '+esc(c.carAccess||'')+'</span>'+
      '</div>'+
      '<div class="gd-ctip">💡 '+esc(c.tips)+'</div>'+
      '<div class="gd-cmeta">'+
        '<span>📍 距你约 '+km+' km</span>'+
        '<div class="gd-cbtns">'+
          '<button class="gd-mini" data-detailcamp="'+esc(c.id)+'">⛺ 营地详情</button>'+
          (c.phone?'<a class="gd-mini camp-call" href="'+telHref(c.phone)+'" aria-label="拨打'+esc(c.name)+'电话 '+esc(c.phone)+'" title="拨打 '+esc(c.phone)+'">📞</a>':'')+
          '<button class="gd-mini pri" data-plancamp="'+esc(c.id)+'">📕 2天1夜攻略</button>'+
        '</div>'+
      '</div>'+
    '</div></div>';
}

function renderGdLayer(){
  if(!INDEX)return;
  initGdMap();
  gdPolys.clearLayers(); gdLabs.clearLayers(); gdCampPins.clearLayers();
  var cities=INDEX.cities||[];
  var allCamps=getAllCamps();
  var isCampView=(gdRegion==='camp');
  var filtered=isCampView?cities:(gdRegion==='all'?cities:(gdRegion==='far'?[]:cities.filter(function(c){return c.region===gdRegion})));
  var showSet={}; filtered.forEach(function(c){showSet[c.id]=1});
  if(gdRegion==='all'||gdRegion==='prd'||isCampView) showSet['sz']=1;

  var bounds=L.latLngBounds([]);
  var allIds=Object.keys(INDEX.geo||{});
  allIds.forEach(function(cid, idx){
    var g=INDEX.geo[cid]; if(!g||!g.r||!g.r.length)return;
    var isBG=(cid.indexOf('_')===0);
    var isSZ=(cid==='sz');
    var active=(!isBG)&&!!showSet[cid];
    var ci=cities.filter(function(x){return x.id===cid})[0];
    var fill=isCampView?'#efe5cf':(isSZ?'#f3c6bd':(active?PAL[idx%PAL.length]:'#eae0ca'));
    var p=L.polygon(multi(g.r),{
      color:isSZ?'#9e1b2c':(active?'#b89552':'#d4c5a3'),
      weight:isSZ?2.0:(active?1.2:.8),
      fillColor:fill,
      fillOpacity:isCampView?.78:(active?.95:.55),
      interactive:active&&!isCampView
    }).addTo(gdPolys);
    if(active&&!isCampView){
      p.on('mouseover',function(){this.setStyle({fillColor:'#f3b6b0',color:'#9e1b2c',weight:2})});
      p.on('mouseout',function(){this.setStyle({fillColor:fill,color:isSZ?'#9e1b2c':'#b89552',weight:isSZ?2.0:1.2})});
      p.on('click',function(){if(isSZ){closeGdToSZ()}else{openCity(cid)}});
      g.r.forEach(function(ring){ring.forEach(function(pt){bounds.extend(pt)})});
      var labelTxt=isSZ?'深圳':(ci?ci.short:cid);
      var cnt=isSZ?szSpotCount():(ci?ci.sCount:0);
      L.marker(g.c,{
        icon:L.divIcon({
          className:'gdcity-lab'+(isSZ?' sz':''),
          html:'<span>'+esc(labelTxt)+(cnt?'<small>'+cnt+'</small>':'')+'</span>',
          iconSize:[0,0]
        }),
        interactive:false
      }).addTo(gdLabs);
    }
  });

  // Render region filter pills
  var szCnt=szSpotCount();
  var totSpots=szCnt+cities.reduce(function(a,c){return a+c.sCount},0);
  var sub=$('gdSub');
  if(sub){
    sub.textContent=isCampView
      ? ('共 '+allCamps.length+' 处新手友好过夜露营地（含免费/小众与付费拎包，点击地图标记或卡片查看）')
      : ('广东 21 市 + 港澳 + 海南岛 + 广西，共 '+totSpots+' 处精选亲子去处（含 '+allCamps.length+' 处过夜露营）');
  }

  var pills=$('gdPills');
  var keys=['all','camp','prd','hkmo','hainan','guangxi','west','east','north','far'];
  pills.innerHTML=keys.map(function(k){
    var n=k==='all'?(cities.length+1):(k==='camp'?allCamps.length:(k==='far'?(INDEX.far||[]).length:(k==='prd'?cities.filter(function(c){return c.region==='prd'}).length+1:cities.filter(function(c){return c.region===k}).length)));
    return '<button data-reg="'+k+'" class="'+(gdRegion===k?'on':'')+(k==='camp'?' camp-pill':'')+'">'+REG_LABEL[k]+' ('+n+')</button>';
  }).join('');
  [].forEach.call(pills.querySelectorAll('button'),function(b){
    b.onclick=function(){gdRegion=b.getAttribute('data-reg');renderGdLayer()};
  });

  var grid=$('gdGrid');
  if(isCampView){
    var shown=filterCamps(allCamps, campSub, campArea);
    var freeTotal=allCamps.filter(function(c){return c.priceType==='free'||c.priceType==='low'}).length;
    var paidTotal=allCamps.length-freeTotal;
    // Plot camp pins on map
    shown.forEach(function(c){
      var cls=c.priceType==='free'?'free':(c.priceType==='low'?'low':'paid');
      var m=L.marker([c.lat,c.lng],{
        icon:L.divIcon({
          className:'gdcamp-pin '+cls,
          html:'<div>⛺</div>',
          iconSize:[30,30],iconAnchor:[15,15]
        })
      }).addTo(gdCampPins);
      m.bindTooltip(esc(c.name)+' · '+esc(c.priceLabel),{direction:'top',offset:[0,-10]});
      m.on('click',function(e){if(e&&e.originalEvent)L.DomEvent.stop(e.originalEvent);openCampDetail(c.id)});
      bounds.extend([c.lat,c.lng]);
    });
    var subBar='<div class="gd-camp-bar">'+
      '<div class="gd-camp-row">'+
        '<button data-csub="all" class="'+(campSub==='all'?'on':'')+'">全部露营 ('+allCamps.length+')</button>'+
        '<button data-csub="free" class="free'+(campSub==='free'?' on':'')+'">🆓 免费·小众 ('+freeTotal+')</button>'+
        '<button data-csub="paid" class="paid'+(campSub==='paid'?' on':'')+'">🏕️ 付费·拎包 ('+paidTotal+')</button>'+
      '</div>'+
      '<div class="gd-camp-row sm">'+
        '<button data-carea="all" class="'+(campArea==='all'?'on':'')+'">全部区域</button>'+
        '<button data-carea="sz" class="'+(campArea==='sz'?'on':'')+'">深圳本市</button>'+
        '<button data-carea="sz_near" class="'+(campArea==='sz_near'?'on':'')+'">深圳1.5h周边</button>'+
        '<button data-carea="gd_more" class="'+(campArea==='gd_more'?'on':'')+'">广清佛周边</button>'+
        '<button data-carea="west_gd" class="'+(campArea==='west_gd'?'on':'')+'">粤西湛茂</button>'+
        '<button data-carea="hn_gx" class="'+(campArea==='hn_gx'?'on':'')+'">海南·广西</button>'+
      '</div>'+
    '</div>';
    grid.innerHTML=tipsHtml()+subBar+(shown.length?shown.map(campCardHtml).join(''):'<div class="gd-empty">该条件下暂无营地，切换其他筛选试试</div>');
    bindTips(grid);
    [].forEach.call(grid.querySelectorAll('button[data-csub]'),function(b){b.onclick=function(){campSub=b.getAttribute('data-csub');renderGdLayer()}});
    [].forEach.call(grid.querySelectorAll('button[data-carea]'),function(b){b.onclick=function(e){e.stopPropagation();campArea=b.getAttribute('data-carea');gdFitSeq++;renderGdLayer()}});
    bindCampCards(grid);
    [].forEach.call(grid.querySelectorAll('button[data-plancamp]'),function(b){
      b.onclick=function(e){e.stopPropagation();if(window.CWTP&&window.CWTP.planForCamp)window.CWTP.planForCamp(b.getAttribute('data-plancamp'))};
    });
  } else if(gdRegion==='far'){
    grid.innerHTML=(INDEX.far||[]).map(function(f){
      return '<div class="gd-card" data-far="'+esc(f.id)+'">'+
        '<div class="gd-ctop"><div class="gd-cname">✈️ '+esc(f.name)+'</div><span class="gd-badge">'+f.sCount+' 处收藏</span></div>'+
        '<div class="gd-csub">省外远途亲子露营与自驾收藏笔记</div>'+
        '<div class="gd-cmeta"><span>小红书收藏保留</span><b>看攻略 ›</b></div></div>';
    }).join('');
  } else {
    var html='';
    if(gdRegion==='all'||gdRegion==='prd'){
      html+='<div class="gd-card szcard" data-cid="sz">'+
        '<div class="gd-ctop"><div class="gd-cname">📍 深圳市</div><span class="gd-badge">10区 · '+szCnt+'处</span></div>'+
        '<div class="gd-csub">3D 手绘十区地图 · 实时天气推荐 · 含 10 处过夜露营地</div>'+
        '<div class="gd-cmeta"><span>点击回深圳十区地图</span><b>回深圳图 ›</b></div></div>';
    }
    html+=filtered.map(function(c){
      var g=INDEX.geo&&INDEX.geo[c.id];
      var km=g&&g.c?distKm(g.c[0],g.c[1],c.minKm):c.minKm;
      var campTag=c.campCount?' · ⛺'+c.campCount+'露营':'';
      return '<div class="gd-card" data-cid="'+esc(c.id)+'">'+
        '<div class="gd-ctop"><div class="gd-cname">'+esc(c.emo)+' '+esc(c.name)+'</div><span class="gd-badge">'+c.dCount+'区 · '+c.sCount+'处</span></div>'+
        '<div class="gd-csub">'+esc(c.sub)+'</div>'+
        '<div class="gd-cmeta"><span>📍 距你约 '+km+' 公里'+campTag+'</span><b>选分区 ›</b></div></div>';
    }).join('');
    grid.innerHTML=html;
    [].forEach.call(grid.querySelectorAll('.gd-card'),function(card){
      card.onclick=function(){
        var farId=card.getAttribute('data-far');
        if(farId){$('gdlayer').classList.remove('on');window.__cw.go(farId,null);return}
        var cid=card.getAttribute('data-cid');
        if(cid==='sz'){closeGdToSZ()}else{openCity(cid)}
      };
    });
  }

  if(!bounds.isValid()){
    allIds.forEach(function(cid){var g=INDEX.geo[cid];if(g&&g.r)g.r.forEach(function(r){r.forEach(function(pt){bounds.extend(pt)})})});
  }
  var fitSeq=++gdFitSeq;
  var fitKey=[gdRegion,isCampView?campSub:'',isCampView?campArea:''].join('|');
  setTimeout(function(){
    if(fitSeq!==gdFitSeq)return; // 已被更新的筛选取代，丢弃旧的缩放
    gdMap.invalidateSize();
    if(bounds.isValid()) gdMap.fitBounds(bounds,{padding:[18,18],animate:fitKey!==gdLastFitKey,duration:0.4});
    gdLastFitKey=fitKey;
    rememberInit(gdMap,'gd');
  },50);
  gdMapHint();
}

function openGdLayer(){
  $('world').classList.remove('on');
  $('citylayer').classList.remove('on');
  $('scene').classList.remove('on');
  $('gdlayer').classList.add('on');
  ensureIndex(function(){renderGdLayer()});
}

function openCamps(sub){
  gdRegion='camp';
  campSub=sub||'all';
  campArea='all';
  openGdLayer();
}

function closeGdToSZ(){
  $('gdlayer').classList.remove('on');
  $('citylayer').classList.remove('on');
  $('world').classList.add('on');
  try{if(/^#(camp|gd|near|reg-|city-|gd-)/.test(location.hash||''))history.replaceState(null,'',location.pathname+location.search)}catch(e){}
  if(window.__cw&&window.__cw.setView) window.__cw.setView('sz');
}

function initCityMap(){
  if(cityMap)return;
  cityMap=L.map('citymap',{zoomControl:false,attributionControl:false,zoomSnap:.25,zoomDelta:.75,minZoom:5,maxZoom:14,bounceAtZoomLimits:false});
  cityPolys=L.layerGroup().addTo(cityMap);
  cityLabs=L.layerGroup().addTo(cityMap);
  cityCampPins=L.layerGroup().addTo(cityMap);
  L.control.zoom({position:'bottomright',zoomInText:'＋',zoomOutText:'－'}).addTo(cityMap);
}

function openCity(cid, afterCb){
  $('gdlayer').classList.remove('on');
  $('world').classList.remove('on');
  $('scene').classList.remove('on');
  $('citylayer').classList.add('on');
  cityCampMode='off';
  loadCity(cid, function(c){
    activeCity=c;
    renderCityLayer(c);
    try{history.replaceState(null,'','#city-'+cid)}catch(e){}
    if(afterCb)afterCb(c);
  });
}

function renderCityLayer(c){
  initCityMap();
  cityPolys.clearLayers(); cityLabs.clearLayers(); cityCampPins.clearLayers();
  var ds=c.districts||[];
  var tot=ds.reduce(function(a,d){return a+(d.spots||[]).length},0);
  var cityCamps=getAllCamps().filter(function(x){return x.cid===c.id});
  $('cityTitle').textContent=c.emo+' '+c.name+' · '+ds.length+' 个分区 · '+tot+' 处';
  $('citySub').textContent=(c.intro||c.sub||'')+(cityCamps.length?'（含 '+cityCamps.length+' 处过夜露营地）':'');

  // City-level camp toggle pills
  var cp=$('cityCampPills');
  if(!cp){
    cp=document.createElement('div');
    cp.id='cityCampPills';
    cp.className='gd-pills';
    $('citylayer').querySelector('.gd-top').appendChild(cp);
  }
  if(cityCamps.length){
    var freeN=cityCamps.filter(function(x){return x.priceType==='free'||x.priceType==='low'}).length;
    var paidN=cityCamps.length-freeN;
    cp.style.display='flex';
    cp.innerHTML='<button data-ccm="off" class="'+(cityCampMode==='off'?'on':'')+'">全部区分 ('+ds.length+')</button>'+
      '<button data-ccm="all" class="camp-pill'+(cityCampMode==='all'?' on':'')+'">⛺ 本市过夜露营 ('+cityCamps.length+')</button>'+
      (cityCampMode!=='off'
        ? '<button data-ccm="free" class="'+(cityCampMode==='free'?'on':'')+'">🆓 免费·小众 ('+freeN+')</button>'+
          '<button data-ccm="paid" class="'+(cityCampMode==='paid'?'on':'')+'">🏕️ 付费·拎包 ('+paidN+')</button>'
        : '');
    [].forEach.call(cp.querySelectorAll('button'),function(b){
      b.onclick=function(){cityCampMode=b.getAttribute('data-ccm');renderCityLayer(c)};
    });
  } else {
    cp.style.display='none';
    cp.innerHTML='';
  }

  var bounds=L.latLngBounds([]);
  ds.forEach(function(d, i){
    var st=c.st&&c.st[d.id];
    if(!st||!st.o||!st.o.length)return;
    var fill=cityCampMode!=='off'?'#efe5cf':PAL[i%PAL.length];
    var p=L.polygon(multi(st.o),{
      color:'#b89552',weight:1.4,fillColor:fill,fillOpacity:cityCampMode!=='off'?.78:.95
    }).addTo(cityPolys);
    p.on('mouseover',function(){this.setStyle({fillColor:'#f3b6b0',color:'#9e1b2c',weight:2.2});this.bringToFront()});
    p.on('mouseout',function(){this.setStyle({fillColor:fill,color:'#b89552',weight:1.4})});
    p.on('click',function(e){if(cityCampMode!=='off'){if(e&&e.originalEvent)L.DomEvent.stopPropagation(e.originalEvent);return}enterGdDistrict(c.id, d.id)});
    st.o.forEach(function(ring){ring.forEach(function(pt){bounds.extend(pt)})});
    L.marker(st.c||d.c,{
      icon:L.divIcon({
        className:'gddist-lab',
        html:'<span>'+esc(d.name.replace(/（.*?）/g,''))+'<em>'+(d.spots||[]).length+'</em></span>',
        iconSize:[0,0]
      }),
      interactive:false
    }).addTo(cityLabs);
  });

  var grid=$('cityGrid');
  if(cityCampMode!=='off'){
    var shown=filterCamps(cityCamps, cityCampMode==='all'?'all':cityCampMode, 'all');
    shown.forEach(function(cm){
      var cls=cm.priceType==='free'?'free':(cm.priceType==='low'?'low':'paid');
      var m=L.marker([cm.lat,cm.lng],{
        icon:L.divIcon({className:'gdcamp-pin '+cls,html:'<div>⛺</div>',iconSize:[30,30],iconAnchor:[15,15]})
      }).addTo(cityCampPins);
      m.bindTooltip(esc(cm.name)+' · '+esc(cm.priceLabel),{direction:'top',offset:[0,-10]});
      m.on('click',function(e){if(e&&e.originalEvent)L.DomEvent.stop(e.originalEvent);openCampDetail(cm.id)});
    });
    grid.innerHTML=tipsHtml()+(shown.length?shown.map(campCardHtml).join(''):'<div class="gd-empty">该筛选下暂无露营地</div>');
    bindTips(grid);
    bindCampCards(grid);
    [].forEach.call(grid.querySelectorAll('button[data-plancamp]'),function(b){
      b.onclick=function(e){e.stopPropagation();if(window.CWTP&&window.CWTP.planForCamp)window.CWTP.planForCamp(b.getAttribute('data-plancamp'))};
    });
  } else {
    grid.innerHTML=ds.map(function(d){
      var sts=(c.st&&c.st[d.id]&&c.st[d.id].s||[]).map(function(x){return x.n}).slice(0,4).join(' · ');
      var himg=d.heroImg?'<div class="gd-cimg"><img src="citywalk-assets/img/'+esc(d.heroImg)+'?v=4" loading="lazy" decoding="async" alt="'+esc(d.name)+'" onerror="this.parentNode.remove()"></div>':'';
      var dCamps=(d.spots||[]).filter(function(s){return s.isCamp||s.cat==='campsite'}).length;
      return '<div class="gd-card" data-did="'+esc(d.id)+'">'+himg+
        '<div class="gd-cbody"><div class="gd-ctop"><div class="gd-cname">'+esc(d.name)+'</div><span class="gd-badge">'+(d.spots||[]).length+' 处'+(dCamps?' · ⛺'+dCamps:'')+'</span></div>'+
        '<div class="gd-csub">'+esc(d.sub||d.intro||'')+'</div>'+
        '<div class="gd-cmeta"><span>📍 '+esc(sts)+'</span><b>进街道图 ›</b></div></div></div>';
    }).join('');
    [].forEach.call(grid.querySelectorAll('.gd-card'),function(card){
      card.onclick=function(){enterGdDistrict(c.id, card.getAttribute('data-did'))};
    });
  }

  setTimeout(function(){
    cityMap.invalidateSize();
    if(bounds.isValid()) cityMap.fitBounds(bounds,{padding:[22,22],animate:false});
    rememberInit(cityMap,'city');
  },50);
  cityMapHint();
}

function enterGdDistrict(cid, did){
  $('citylayer').classList.remove('on');
  if(window.__cw&&window.__cw.go) window.__cw.go(did, null);
}

function bind(){
  var gb=$('gdBackBtn'); if(gb) gb.onclick=closeGdToSZ;
  var cb=$('cityBackBtn'); if(cb) cb.onclick=function(){
    $('citylayer').classList.remove('on');
    openGdLayer();
  };
  window.addEventListener('cw:locchange',function(){
    if($('gdlayer').classList.contains('on')) renderGdLayer();
    if($('citylayer').classList.contains('on')&&activeCity) renderCityLayer(activeCity);
  });
}
document.addEventListener('DOMContentLoaded',bind);
if(document.readyState!=='loading')bind();

function checkHash(){
  var h=(location.hash||'').replace('#','');
  if(h==='gd'||h==='near'){openGdLayer();return true}
  if(h==='camp'){openCamps('all');return true}
  if(h.indexOf('reg-')===0){gdRegion=h.slice(4);openGdLayer();return true}
  if(h.indexOf('city-')===0){openCity(h.slice(5));return true}
  if(h.indexOf('gd-')===0){
    var parts=h.split('-');
    if(parts.length>=3){
      var cid=parts[1], did=parts.slice(2).join('-');
      openCity(cid, function(){enterGdDistrict(cid, did)});
      return true;
    }
  }
  return false;
}
setTimeout(checkHash, 120);

window.CWGD={
  openProvince:openGdLayer,
  openCity:openCity,
  openCamps:openCamps,
  openSzCamps:openSzCamps,
  closeSzCamps:closeSzCamps,
  jumpToCampSpot:jumpToCampSpot,
  openCampDetail:openCampDetail,
  closeCampDetail:closeCampDetail,
  state:function(){return {gdRegion:gdRegion,campSub:campSub,campArea:campArea,cityCampMode:cityCampMode}},
  getDistrict:function(did){return DIST_MAP[did]||null},
  activeCity:function(){return activeCity},
  backFromDistrict:function(did){
    var info=DIST_MAP[did];
    if(info&&info.city){
      $('scene').classList.remove('on');
      openCity(info.city.id);
      return true;
    }
    return false;
  },
  ensureIndex:ensureIndex
};
})();
