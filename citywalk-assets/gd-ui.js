(function(){
'use strict';
function $(id){return document.getElementById(id)}
function esc(s){return String(s==null?'':s).replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}

var V='?v=3';
var INDEX=null, idxLoading=false, idxCbs=[];
var CITIES_CACHE=window.CWGD_CITY=window.CWGD_CITY||{};
var DIST_MAP={}; // districtId -> { city, district }
var gdMap=null, gdPolys=null, gdLabs=null, gdRegion='all';
var cityMap=null, cityPolys=null, cityLabs=null, activeCity=null;
var PAL=['#f7ead0','#f4dcc6','#ece3c4','#e2ebd2','#f2d9d9','#e6dfcd','#f1e3b8','#dcebe8'];
var REG_LABEL={all:'全部',prd:'珠三角',hkmo:'港澳',hainan:'海南岛',guangxi:'广西',west:'粤西',east:'粤东',north:'粤北',far:'远途收藏'};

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
  gdMap=L.map('gdmap',{zoomControl:false,attributionControl:false,zoomSnap:.25,zoomDelta:.75,minZoom:4.5,maxZoom:11,bounceAtZoomLimits:false});
  gdPolys=L.layerGroup().addTo(gdMap);
  gdLabs=L.layerGroup().addTo(gdMap);
  L.control.zoom({position:'bottomright',zoomInText:'＋',zoomOutText:'－'}).addTo(gdMap);
}

function renderGdLayer(){
  if(!INDEX)return;
  initGdMap();
  gdPolys.clearLayers(); gdLabs.clearLayers();
  var cities=INDEX.cities||[];
  var filtered=gdRegion==='all'?cities:(gdRegion==='far'?[]:cities.filter(function(c){return c.region===gdRegion}));
  var showSet={}; filtered.forEach(function(c){showSet[c.id]=1});
  if(gdRegion==='all'||gdRegion==='prd') showSet['sz']=1;

  // Draw all province polygons for geographic context
  var bounds=L.latLngBounds([]);
  var allIds=Object.keys(INDEX.geo||{});
  allIds.forEach(function(cid, idx){
    var g=INDEX.geo[cid]; if(!g||!g.r||!g.r.length)return;
    var isBG=(cid.indexOf('_')===0);
    var isSZ=(cid==='sz');
    var active=(!isBG)&&!!showSet[cid];
    var ci=cities.filter(function(x){return x.id===cid})[0];
    var fill=isSZ?'#f3c6bd':(active?PAL[idx%PAL.length]:'#eae0ca');
    var p=L.polygon(multi(g.r),{
      color:isSZ?'#9e1b2c':(active?'#b89552':'#d4c5a3'),
      weight:isSZ?2.2:(active?1.3:.9),
      fillColor:fill,
      fillOpacity:active?.95:.55,
      interactive:active
    }).addTo(gdPolys);
    if(active){
      p.on('mouseover',function(){this.setStyle({fillColor:'#f3b6b0',color:'#9e1b2c',weight:2})});
      p.on('mouseout',function(){this.setStyle({fillColor:fill,color:isSZ?'#9e1b2c':'#b89552',weight:isSZ?2.2:1.3})});
      p.on('click',function(){
        if(isSZ){closeGdToSZ()}else{openCity(cid)}
      });
      g.r.forEach(function(ring){ring.forEach(function(pt){bounds.extend(pt)})});
      var labelTxt=isSZ?'深圳':(ci?ci.short:cid);
      var cnt=isSZ?302:(ci?ci.sCount:0);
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
  if(!bounds.isValid()){
    allIds.forEach(function(cid){var g=INDEX.geo[cid];if(g&&g.r)g.r.forEach(function(r){r.forEach(function(pt){bounds.extend(pt)})})});
  }
  setTimeout(function(){
    gdMap.invalidateSize();
    if(bounds.isValid()) gdMap.fitBounds(bounds,{padding:[18,18],animate:true,duration:0.45});
  },50);

  // Render region filter pills
  var totSpots=302+cities.reduce(function(a,c){return a+c.sCount},0);
  var sub=$('gdSub');
  if(sub)sub.textContent='广东 21 市 + 港澳 + 海南岛 + 广西，共 '+totSpots+' 处精选亲子去处（点任意城市看分区与街道地图）';

  var pills=$('gdPills');
  var keys=['all','prd','hkmo','hainan','guangxi','west','east','north','far'];
  pills.innerHTML=keys.map(function(k){
    var n=k==='all'?(cities.length+1):(k==='far'?(INDEX.far||[]).length:(k==='prd'?cities.filter(function(c){return c.region==='prd'}).length+1:cities.filter(function(c){return c.region===k}).length));
    return '<button data-reg="'+k+'" class="'+(gdRegion===k?'on':'')+'">'+REG_LABEL[k]+' ('+n+')</button>';
  }).join('');
  [].forEach.call(pills.querySelectorAll('button'),function(b){
    b.onclick=function(){gdRegion=b.getAttribute('data-reg');renderGdLayer()};
  });

  // Render city cards
  var grid=$('gdGrid');
  var html='';
  if(gdRegion==='far'){
    html=(INDEX.far||[]).map(function(f){
      return '<div class="gd-card" data-far="'+esc(f.id)+'">'+
        '<div class="gd-ctop"><div class="gd-cname">✈️ '+esc(f.name)+'</div><span class="gd-badge">'+f.sCount+' 处收藏</span></div>'+
        '<div class="gd-csub">省外远途亲子露营与自驾收藏笔记</div>'+
        '<div class="gd-cmeta"><span>小红书收藏保留</span><b>看攻略 ›</b></div></div>';
    }).join('');
  } else {
    if(gdRegion==='all'||gdRegion==='prd'){
      html+='<div class="gd-card szcard" data-cid="sz">'+
        '<div class="gd-ctop"><div class="gd-cname">🏠 深圳市</div><span class="gd-badge">10区 · 302处</span></div>'+
        '<div class="gd-csub">3D 手绘十区地图 · 实时天气推荐 · 街道小地图</div>'+
        '<div class="gd-cmeta"><span>主城大本营</span><b>回深圳图 ›</b></div></div>';
    }
    html+=filtered.map(function(c){
      return '<div class="gd-card" data-cid="'+esc(c.id)+'">'+
        '<div class="gd-ctop"><div class="gd-cname">'+esc(c.emo)+' '+esc(c.name)+'</div><span class="gd-badge">'+c.dCount+'区 · '+c.sCount+'处</span></div>'+
        '<div class="gd-csub">'+esc(c.sub)+'</div>'+
        '<div class="gd-cmeta"><span>🏠 约 '+c.minKm+' 公里起</span><b>选分区 ›</b></div></div>';
    }).join('');
  }
  grid.innerHTML=html;
  [].forEach.call(grid.querySelectorAll('.gd-card'),function(card){
    card.onclick=function(){
      var farId=card.getAttribute('data-far');
      if(farId){
        $('gdlayer').classList.remove('on');
        window.__cw.go(farId,null);
        return;
      }
      var cid=card.getAttribute('data-cid');
      if(cid==='sz'){closeGdToSZ()}else{openCity(cid)}
    };
  });
}

function openGdLayer(){
  $('world').classList.remove('on');
  $('citylayer').classList.remove('on');
  $('scene').classList.remove('on');
  $('gdlayer').classList.add('on');
  ensureIndex(function(){renderGdLayer()});
}

function closeGdToSZ(){
  $('gdlayer').classList.remove('on');
  $('citylayer').classList.remove('on');
  $('world').classList.add('on');
  if(window.__cw&&window.__cw.setView) window.__cw.setView('sz');
}

function initCityMap(){
  if(cityMap)return;
  cityMap=L.map('citymap',{zoomControl:false,attributionControl:false,zoomSnap:.25,zoomDelta:.75,minZoom:7,maxZoom:14,bounceAtZoomLimits:false});
  cityPolys=L.layerGroup().addTo(cityMap);
  cityLabs=L.layerGroup().addTo(cityMap);
  L.control.zoom({position:'bottomright',zoomInText:'＋',zoomOutText:'－'}).addTo(cityMap);
}

function openCity(cid, afterCb){
  $('gdlayer').classList.remove('on');
  $('world').classList.remove('on');
  $('scene').classList.remove('on');
  $('citylayer').classList.add('on');
  loadCity(cid, function(c){
    activeCity=c;
    renderCityLayer(c);
    try{history.replaceState(null,'','#city-'+cid)}catch(e){}
    if(afterCb)afterCb(c);
  });
}

function renderCityLayer(c){
  initCityMap();
  cityPolys.clearLayers(); cityLabs.clearLayers();
  var ds=c.districts||[];
  var tot=ds.reduce(function(a,d){return a+(d.spots||[]).length},0);
  $('cityTitle').textContent=c.emo+' '+c.name+' · '+ds.length+' 个分区 · '+tot+' 处';
  $('citySub').textContent=c.intro||c.sub||'';

  var bounds=L.latLngBounds([]);
  ds.forEach(function(d, i){
    var st=c.st&&c.st[d.id];
    if(!st||!st.o||!st.o.length)return;
    var fill=PAL[i%PAL.length];
    var p=L.polygon(multi(st.o),{
      color:'#b89552',weight:1.5,fillColor:fill,fillOpacity:.95
    }).addTo(cityPolys);
    p.on('mouseover',function(){this.setStyle({fillColor:'#f3b6b0',color:'#9e1b2c',weight:2.2});this.bringToFront()});
    p.on('mouseout',function(){this.setStyle({fillColor:fill,color:'#b89552',weight:1.5})});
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

  setTimeout(function(){
    cityMap.invalidateSize();
    if(bounds.isValid()) cityMap.fitBounds(bounds,{padding:[22,22],animate:false});
  },50);

  // District cards
  var grid=$('cityGrid');
  grid.innerHTML=ds.map(function(d){
    var sts=(c.st&&c.st[d.id]&&c.st[d.id].s||[]).map(function(x){return x.n}).slice(0,4).join(' · ');
    var himg=d.heroImg?'<div class="gd-cimg"><img src="citywalk-assets/img/'+esc(d.heroImg)+'?v=3" loading="lazy" decoding="async" alt="'+esc(d.name)+'" onerror="this.parentNode.remove()"></div>':'';
    return '<div class="gd-card" data-did="'+esc(d.id)+'">'+himg+
      '<div class="gd-cbody"><div class="gd-ctop"><div class="gd-cname">'+esc(d.name)+'</div><span class="gd-badge">'+(d.spots||[]).length+' 处</span></div>'+
      '<div class="gd-csub">'+esc(d.sub||d.intro||'')+'</div>'+
      '<div class="gd-cmeta"><span>📍 '+esc(sts)+'</span><b>进街道图 ›</b></div></div></div>';
  }).join('');
  [].forEach.call(grid.querySelectorAll('.gd-card'),function(card){
    card.onclick=function(){enterGdDistrict(c.id, card.getAttribute('data-did'))};
  });
}

function enterGdDistrict(cid, did){
  $('citylayer').classList.remove('on');
  if(window.__cw&&window.__cw.go) window.__cw.go(did, null);
}

// Bind top buttons
function bind(){
  var gb=$('gdBackBtn'); if(gb) gb.onclick=closeGdToSZ;
  var cb=$('cityBackBtn'); if(cb) cb.onclick=function(){
    $('citylayer').classList.remove('on');
    openGdLayer();
  };
}
document.addEventListener('DOMContentLoaded',bind);
if(document.readyState!=='loading')bind();

// Handle deep hash links like #city-gz or #gd-gz-gz_panyu
function checkHash(){
  var h=(location.hash||'').replace('#','');
  if(h==='gd'||h==='near'){openGdLayer();return true}
  if(h.indexOf('reg-')===0){gdRegion=h.slice(4);openGdLayer();return true}
  if(h.indexOf('city-')===0){openCity(h.slice(5));return true}
  if(h.indexOf('gd-')===0){
    var parts=h.split('-'); // gd-<cid>-<did>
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
