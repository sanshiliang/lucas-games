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
    '<div class="gd-cimg"><img src="citywalk-assets/img/gd/'+esc(c.id)+'.webp?v=4" loading="lazy" decoding="async" alt="'+esc(c.name)+'" onerror="this.parentNode.remove()">'+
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
          '<button class="gd-mini" data-jumpcamp="'+esc(c.id)+'">🗺 地图点位</button>'+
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
      m.on('click',function(){jumpToCampSpot(c)});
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
    grid.innerHTML=subBar+(shown.length?shown.map(campCardHtml).join(''):'<div class="gd-empty">该条件下暂无营地，切换其他筛选试试</div>');
    [].forEach.call(grid.querySelectorAll('button[data-csub]'),function(b){b.onclick=function(){campSub=b.getAttribute('data-csub');renderGdLayer()}});
    [].forEach.call(grid.querySelectorAll('button[data-carea]'),function(b){b.onclick=function(){campArea=b.getAttribute('data-carea');renderGdLayer()}});
    [].forEach.call(grid.querySelectorAll('button[data-jumpcamp]'),function(b){
      b.onclick=function(e){e.stopPropagation();var id=b.getAttribute('data-jumpcamp');var c=allCamps.filter(function(x){return x.id===id})[0];if(c)jumpToCampSpot(c)};
    });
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
  setTimeout(function(){
    gdMap.invalidateSize();
    if(bounds.isValid()) gdMap.fitBounds(bounds,{padding:[18,18],animate:true,duration:0.4});
    rememberInit(gdMap,'gd');
  },50);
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
    p.on('click',function(){enterGdDistrict(c.id, d.id)});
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
      m.on('click',function(){jumpToCampSpot(cm)});
    });
    grid.innerHTML=shown.length?shown.map(campCardHtml).join(''):'<div class="gd-empty">该筛选下暂无露营地</div>';
    [].forEach.call(grid.querySelectorAll('button[data-jumpcamp]'),function(b){
      b.onclick=function(e){e.stopPropagation();var id=b.getAttribute('data-jumpcamp');var cm=cityCamps.filter(function(x){return x.id===id})[0];if(cm)jumpToCampSpot(cm)};
    });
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
  jumpToCampSpot:jumpToCampSpot,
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
