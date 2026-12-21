/* 顶部全局搜索：按城市 / 分区 / 地点名查找广东及周边全部地点 */
(function(){
'use strict';
function $(id){return document.getElementById(id)}
function esc(s){return String(s==null?'':s).replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
var loaded={}, loading={};
function cityIds(){
  var idx=window.CWGD_INDEX; if(!idx)return [];
  return (idx.cities||[]).map(function(c){return c.id});
}
function loadOne(cid, cb){
  if(window.CWGD_CITY&&window.CWGD_CITY[cid]){loaded[cid]=1;return cb()}
  if(loading[cid]){loading[cid].push(cb);return}
  loading[cid]=[cb];
  var sc=document.createElement('script');
  sc.src='citywalk-assets/gd/cities/'+cid+'.js?v=3';
  sc.onload=sc.onerror=function(){loaded[cid]=1;var q=loading[cid]||[];delete loading[cid];q.forEach(function(f){f()})};
  document.head.appendChild(sc);
}
function loadAll(cb){
  if(!window.CWGD)return;
  window.CWGD.ensureIndex(function(){
    var ids=cityIds(), left=ids.length;
    if(!left)return cb();
    ids.forEach(function(cid){loadOne(cid,function(){if(--left===0)cb()})});
  });
}
function norm(s){return String(s||'').toLowerCase().replace(/\s+/g,'')}
function collect(q){
  q=norm(q); var res={cities:[],districts:[],spots:[]};
  if(!q)return res;
  var REG_KW={prd:'珠三角广东',hkmo:'港澳香港澳门',east:'粤东广东',west:'粤西广东',north:'粤北广东',hainan:'海南岛海南省',guangxi:'广西壮族自治区广西'};
  var idx=window.CWGD_INDEX||{cities:[]};
  (idx.cities||[]).forEach(function(c){if(norm(c.name+c.short+(REG_KW[c.region]||'')).indexOf(q)>=0)res.cities.push(c)});
  var cache=window.CWGD_CITY||{};
  Object.keys(cache).forEach(function(cid){
    var c=cache[cid]; if(!c||!c.districts)return;
    var cityHit=norm(c.name+(c.short||'')+(REG_KW[c.region]||'')).indexOf(q)>=0;
    c.districts.forEach(function(d){
      var dHit=norm(d.name+(d.sub||'')).indexOf(q)>=0;
      if(dHit||cityHit)res.districts.push({c:c,d:d});
      (d.spots||[]).forEach(function(s){
        var hay=norm(s.name+' '+(s.st||'')+' '+(s.cat||'')+' '+(Array.isArray(s.tags)?s.tags.join(' '):(s.tags||'')));
        if(hay.indexOf(q)>=0||dHit||cityHit) res.spots.push({c:c,d:d,s:s,direct:hay.indexOf(q)>=0});
      });
    });
  });
  // 新手过夜露营命中
  var camps=(window.CWCAMP&&window.CWCAMP.SPOTS)||[];
  if(camps.length){
    camps.forEach(function(c){
      var hay=norm(c.name+' '+(c.city||'')+' '+(c.level||'')+' '+(Array.isArray(c.tags)?c.tags.join(' '):'')+' 露营 过夜露营 营地 星空');
      if(hay.indexOf(q)>=0||norm('露营 过夜露营').indexOf(q)>=0&&q.length>=2){
        res.spots.push({c:{id:c.cid||'sz',name:c.city||'露营',short:c.city||'露营'},d:{id:'camp',name:'新手过夜露营'},s:{id:c.id,name:c.name,st:c.level,img:'gd/'+c.id+'.webp',_camp:true},direct:true});
      }
    });
  }
  return res;
}
var box, input, panel, timer;
function render(q){
  var r=collect(q);
  if(!norm(q)){panel.classList.remove('on');panel.innerHTML='';return}
  var h='';
  h+='<div class="gds-sum">“'+esc(q)+'”：'+r.districts.length+' 个分区 · '+r.spots.length+' 处地点</div>';
  if(r.cities.length){
    h+='<div class="gds-h">城市</div>'+r.cities.map(function(c){
      return '<button class="gds-item" data-city="'+esc(c.id)+'"><b>'+esc(c.emo||'')+' '+esc(c.name)+'</b><span>'+c.dCount+' 个分区 · '+c.sCount+' 处</span></button>';
    }).join('');
  }
  if(r.districts.length){
    h+='<div class="gds-h">分区</div>'+r.districts.map(function(x){
      return '<button class="gds-item" data-cid="'+esc(x.c.id)+'" data-did="'+esc(x.d.id)+'"><b>'+esc(x.d.name)+'</b><span>'+esc(x.c.short||x.c.name)+' · '+(x.d.spots||[]).length+' 处</span></button>';
    }).join('');
  }
  if(r.spots.length){
    h+='<div class="gds-h">地点</div>'+r.spots.map(function(x){
      var img=x.s.img?'<img src="citywalk-assets/img/'+esc(x.s.img)+'?v=3" loading="lazy" alt="" onerror="this.remove()">':'';
      return '<button class="gds-item spot" data-cid="'+esc(x.c.id)+'" data-did="'+esc(x.d.id)+'" data-sid="'+esc(x.s.id)+'">'+img+'<div><b>'+esc(x.s.name)+'</b><span>'+esc(x.c.short||x.c.name)+' · '+esc(x.d.name.replace(/（.*?）/g,''))+(x.s.st?' · '+esc(x.s.st):'')+'</span></div></button>';
    }).join('');
  }
  if(!r.cities.length&&!r.districts.length&&!r.spots.length) h+='<div class="gds-empty">没有找到相关地点，换个关键词试试</div>';
  panel.innerHTML=h; panel.classList.add('on');
}
function close(){panel.classList.remove('on');input.blur()}
function goSpot(cid,did,sid){
  close();
  window.CWGD.openCity(cid,function(){
    $('citylayer').classList.remove('on');
    if(window.__cw&&window.__cw.go)window.__cw.go(did,null);
    var tries=0;(function wait(){
      var m=window.CWMAP&&CWMAP.mode();
      if(window.CWMAP&&(m==='map'||m==='list')&&CWMAP.dbg().map){if(m==='list')CWMAP.setMode('map');CWMAP.select(sid);return}
      if(++tries<40)setTimeout(wait,150);
    })();
  });
}
function mount(host, id){
  var w=document.createElement('div'); w.className='gds-wrap';
  w.innerHTML='<span class="gds-ico">🔍</span><input id="'+id+'" class="gds-input" type="search" autocomplete="off" placeholder="搜索城市/分区/地点/露营，如：茂名、三亚、桂林、星乐度" aria-label="搜索地点">';
  host.appendChild(w);
  return w.querySelector('input');
}
function init(){
  if($('gdSearch'))return;
  var g=$('gdlayer'), c=$('citylayer'); if(!g||!c)return;
  input=mount(g.querySelector('.gd-top'),'gdSearch');
  var input2=mount(c.querySelector('.gd-top'),'citySearch');
  panel=document.createElement('div'); panel.id='gdsPanel'; panel.className='gds-panel';
  document.body.appendChild(panel);
  function bindInput(inp){
    inp.addEventListener('focus',function(){loadAll(function(){if(inp.value)render(inp.value)})});
    inp.addEventListener('input',function(){
      var v=inp.value; (inp===input?input2:input).value=v;
      clearTimeout(timer);
      timer=setTimeout(function(){loadAll(function(){render(v)})},120);
    });
    inp.addEventListener('keydown',function(e){if(e.key==='Escape')close()});
  }
  bindInput(input); bindInput(input2);
  function place(inp){
    var r=inp.getBoundingClientRect();
    panel.style.top=(r.bottom+6)+'px';
    panel.style.left=Math.max(8,Math.min(r.left, window.innerWidth-8-Math.min(r.width,window.innerWidth-16)))+'px';
    panel.style.width=Math.min(Math.max(r.width,320),window.innerWidth-16)+'px';
  }
  [input,input2].forEach(function(inp){inp.addEventListener('focus',function(){place(inp)});inp.addEventListener('input',function(){place(inp)})});
  window.addEventListener('resize',function(){if(panel.classList.contains('on'))place(input.offsetParent?input:input2)});
  panel.addEventListener('click',function(e){
    var b=e.target.closest('.gds-item'); if(!b)return;
    if(b.getAttribute('data-sid')){
      var sid=b.getAttribute('data-sid');
      if(sid.indexOf('camp_')===0&&window.CWTP){close();window.CWTP.planForCamp(sid);return}
      return goSpot(b.getAttribute('data-cid'),b.getAttribute('data-did'),sid);
    }
    if(b.getAttribute('data-did')){close();window.CWGD.openCity(b.getAttribute('data-cid'),function(){$('citylayer').classList.remove('on');window.__cw.go(b.getAttribute('data-did'),null)});return}
    if(b.getAttribute('data-city')){close();window.CWGD.openCity(b.getAttribute('data-city'))}
  });
  document.addEventListener('click',function(e){
    if(!panel.contains(e.target)&&!e.target.closest('.gds-wrap'))panel.classList.remove('on');
  });
}
document.addEventListener('DOMContentLoaded',init);
if(document.readyState!=='loading')init();
})();
