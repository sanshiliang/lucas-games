/* Lucas 游记：家长从手机上传照片到 GitHub 仓库（journal/<spotId>/…），无服务器。 */
(function(){
'use strict';
var CFG={repo:'sanshiliang/lucas-games',branch:'main',api:'https://api.github.com'};
try{var ov=localStorage.getItem('cwj_dev');if(ov){var o=JSON.parse(ov);for(var k in o)CFG[k]=o[k]}}catch(e){}
var D=window.CW,NAME={};
D.SZ.concat(D.OTHER).forEach(function(r){r.spots.forEach(function(s){NAME[s.id]=s.name})});
function $(i){return document.getElementById(i)}
function esc(s){return String(s==null?'':s).replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
function ls(k,v){try{if(v===undefined)return localStorage.getItem(k);if(v===null)localStorage.removeItem(k);else localStorage.setItem(k,v)}catch(e){}return null}
var idx={updated:'',spots:{}},local=[];try{local=JSON.parse(ls('cwj_local')||'[]')}catch(e){}
var tok=ls('cwj_tok')||'',who=ls('cwj_who')||'';
function loggedIn(){return !!tok}
var BLOB={};
function fileUrl(sid,f){if(BLOB[sid+'/'+f])return BLOB[sid+'/'+f];return 'journal/'+encodeURIComponent(sid)+'/'+encodeURIComponent(f)}
function fmtDate(d){var m=/^(\d{4})-(\d{2})-(\d{2})/.exec(d||'');return m?m[1]+'.'+m[2]+'.'+m[3]:esc(d||'')}
/* ---------- 数据 ---------- */
function entries(id){
  var base=(idx.spots[id]||[]).slice(),have={};
  base.forEach(function(e){e.photos.forEach(function(p){have[p.f]=1})});
  local.forEach(function(e){if(e.spot!==id)return;var dup=e.photos.every(function(p){return have[p.f]});if(!dup)base.push(e)});
  base.sort(function(a,b){return a.date<b.date?1:a.date>b.date?-1:(a.batch<b.batch?1:-1)});
  return base;
}
function allEntries(){
  var ids={};Object.keys(idx.spots).forEach(function(k){ids[k]=1});local.forEach(function(e){ids[e.spot]=1});
  var out=[];Object.keys(ids).forEach(function(id){entries(id).forEach(function(e){out.push({spot:id,e:e})})});
  out.sort(function(a,b){return a.e.date<b.e.date?1:a.e.date>b.e.date?-1:(a.e.batch<b.e.batch?1:-1)});return out;
}
function visited(id){return entries(id).length>0}
function count(id){var n=0;entries(id).forEach(function(e){n+=e.photos.length});return n}
function badge(id){var n=count(id);return n?'<span class="fpb" title="Lucas 来过">👣 '+n+'</span>':''}
function thumbs(sid,e){return e.photos.map(function(p){return '<img class="jth" onclick="" loading="lazy" decoding="async" src="'+fileUrl(sid,p.t||p.f)+'" data-full="'+fileUrl(sid,p.f)+'" data-sid="'+esc(sid)+'" data-k="'+esc(p.f)+'" alt="" onerror="this.style.visibility=\'hidden\'">'}).join('')}
function entHtml(sid,e,withSpot){return '<div class="jent"><div class="jmeta">'+(withSpot?'<b>'+esc(NAME[sid]||sid)+'</b> · ':'')+fmtDate(e.date)+' · '+esc(e.uploader||'')+'拍</div>'+(e.note?'<div class="jnote">'+esc(e.note)+'</div>':'')+'<div class="jgrid">'+thumbs(sid,e)+'</div></div>'}
function photoList(sid){
  var out=[];entries(sid).forEach(function(e){e.photos.forEach(function(p){out.push({p:p,e:e})})});
  return out;
}
var expanded={};
var CAP=9;
function dateGroups(L){var g=[],m={};L.forEach(function(x){var d=x.e.date||'';if(!m[d]){m[d]={date:d,items:[]};g.push(m[d])}m[d].items.push(x)});return g}
function figHtml(id,x,more){
  var p=x.p,e=x.e;
  var img='<img class="jth" onclick="" loading="lazy" decoding="async" src="'+fileUrl(id,p.t||p.f)+'" data-full="'+fileUrl(id,p.f)+'" data-sid="'+esc(id)+'" data-k="'+esc(p.f)+'" data-cap="'+esc((NAME[id]||id)+' · '+fmtDate(e.date)+' · '+(e.uploader||'')+'拍')+'" alt="" onerror="this.style.visibility=\'hidden\'">';
  if(more)return '<figure class="jfig jmore" data-more="'+esc(id)+'" onclick=""><img loading="lazy" decoding="async" src="'+fileUrl(id,p.t||p.f)+'" alt="" onerror="this.style.visibility=\'hidden\'"><span class="jplus">+'+more+'</span><figcaption>查看全部</figcaption></figure>';
  return '<figure class="jfig">'+img+'<figcaption>'+fmtDate(e.date)+' · '+esc(e.uploader||'')+'</figcaption></figure>';
}
function chipsHtml(L){return '<div class="jdchips">'+dateGroups(L).map(function(g){return '<span class="jdchip">'+fmtDate(g.date)+' · '+g.items.length+' 张</span>'}).join('')+'</div>'}
function groupedHtml(id,L){return dateGroups(L).map(function(g){var up={};g.items.forEach(function(x){if(x.e.uploader)up[x.e.uploader]=1});return '<div class="jdsub">'+fmtDate(g.date)+' · '+g.items.length+' 张'+(Object.keys(up).length?' <small>'+esc(Object.keys(up).join('、'))+'拍</small>':'')+'</div><div class="jfgrid">'+g.items.map(function(x){return figHtml(id,x,0)}).join('')+'</div>'}).join('')}
function secInner(id){
  var L=photoList(id),n=L.length,fold=n>CAP&&!expanded[id];
  var h='<div class="jh">👣 Lucas 来过'+(n?' <small>'+n+' 张照片</small>':'')+(n>CAP&&expanded[id]?'<button class="jfold" data-fold="'+esc(id)+'">收起 ▴</button>':'')+'</div>';
  if(n){
    if(fold)h+=chipsHtml(L);
    if(fold){
      h+='<div class="jfgrid">'+L.slice(0,CAP-1).map(function(x){return figHtml(id,x,0)}).join('')+figHtml(id,L[CAP-1],n-CAP)+'</div>';
    }else h+=groupedHtml(id,L);
    if(n>CAP&&expanded[id])h+='<button class="jfold jfoldb" data-fold="'+esc(id)+'">收起 ▴</button>';
    var notes=[];entries(id).forEach(function(e){if(e.note)notes.push('<div class="jnote"><small>'+fmtDate(e.date)+' · '+esc(e.uploader||'')+'</small> '+esc(e.note)+'</div>')});
    if(!fold)h+=notes.join('');
  }else h+='<div class="jnone">Lucas 还没来过这里～<br>下次来玩，记得拍几张照片留下足迹！</div>';
  h+='<button class="jup" data-sid="'+esc(id)+'">＋ 上传照片</button>';
  return h;
}
function section(s){return '<div class="jsec" data-sid="'+esc(s.id)+'">'+secInner(s.id)+'</div>'}
function refreshAll(){
  var n=document.querySelectorAll('.jsec[data-sid]');for(var i=0;i<n.length;i++)n[i].innerHTML=secInner(n[i].getAttribute('data-sid'));
  try{window.CWMAP&&CWMAP.refresh&&CWMAP.refresh()}catch(e){}
  try{window.CWLIST&&CWLIST.refresh&&CWLIST.refresh()}catch(e){}
  if($('jview')&&$('jview').classList.contains('on'))renderView();
  var b=$('jBtn');if(b)b.classList.toggle('has',allEntries().length>0);
}
/* ---------- 索引 ---------- */
function loadIndex(){
  var p=[fetch('journal/index.json?t='+Date.now()).then(function(r){return r.ok?r.json():null}).catch(function(){return null})];
  if(tok)p.push(fetch(CFG.api+'/repos/'+CFG.repo+'/contents/journal/index.json?ref='+encodeURIComponent(CFG.branch),{headers:{'Authorization':'Bearer '+tok,'Accept':'application/vnd.github.raw+json','X-GitHub-Api-Version':'2022-11-28'}}).then(function(r){return r.ok?r.json():null}).catch(function(){return null}));
  return Promise.all(p).then(function(rs){
    rs.forEach(function(j){if(j&&j.spots&&(j.updated||'')>=(idx.updated||''))idx=j});
    var have={};Object.keys(idx.spots).forEach(function(k){idx.spots[k].forEach(function(e){e.photos.forEach(function(p){have[p.f]=1})})});
    local=local.filter(function(e){return !e.photos.every(function(p){return have[p.f]})});ls('cwj_local',JSON.stringify(local));
    refreshAll();
  });
}
/* ---------- 登录 ---------- */
function b64(s){return Uint8Array.from(atob(s),function(c){return c.charCodeAt(0)})}
function decrypt(a,pw){
  return crypto.subtle.importKey('raw',new TextEncoder().encode(pw),'PBKDF2',false,['deriveKey']).then(function(km){
    return crypto.subtle.deriveKey({name:'PBKDF2',salt:b64(a.s),iterations:a.it,hash:'SHA-256'},km,{name:'AES-GCM',length:256},false,['decrypt'])}).then(function(key){
    return crypto.subtle.decrypt({name:'AES-GCM',iv:b64(a.iv)},key,b64(a.ct))}).then(function(pt){return new TextDecoder().decode(pt)});
}
function overlay(id,html){var o=$(id);if(!o){o=document.createElement('div');o.id=id;o.className='jov';document.body.appendChild(o)}o.innerHTML=html;o.classList.add('on');return o}
function closeOv(id){var o=$(id);if(o)o.classList.remove('on')}
function loginUI(){
  if(!window.CWAUTH)return;
  var o=overlay('jlogin','<div class="jbox"><button class="jx" data-close="jlogin">✕</button><h3>家长登录</h3><p class="jp">输入家庭密码后，这台手机就能上传游记照片。</p><div class="jwho"><label><input type="radio" name="jwho" value="妈妈" checked> 妈妈</label><label><input type="radio" name="jwho" value="爸爸"> 爸爸</label></div><input id="jpw" type="password" placeholder="家庭密码" autocomplete="current-password"><div class="jerr" id="jerr"></div><button class="jgo" id="jlgo">登录</button></div>');
  var go=function(){
    var pw=$('jpw').value,w=document.querySelector('input[name=jwho]:checked').value,e=$('jerr');if(!pw){e.textContent='请输入密码';return}
    e.textContent='验证中…';$('jlgo').disabled=true;
    decrypt(window.CWAUTH,pw).then(function(t){if(!/^(github_pat_|ghp_)/.test(t))throw 0;tok=t;who=w;ls('cwj_tok',t);ls('cwj_who',w);closeOv('jlogin');loadIndex();refreshAll();renderViewHead();if(pendingUp){var ps=pendingUp;pendingUp=null;uploadUI(ps)}}).catch(function(){e.textContent='密码不对，请再试一次';$('jlgo').disabled=false});
  };
  $('jlgo').onclick=go;$('jpw').onkeydown=function(e){if(e.key==='Enter')go()};setTimeout(function(){$('jpw').focus()},100);
}
function logout(){tok='';who='';ls('cwj_tok',null);ls('cwj_who',null);refreshAll();renderViewHead()}
/* ---------- 时间线页 ---------- */
function viewHead(){return '<div class="jvh"><b>📔 Lucas 的游记</b><span class="jwr">'+(loggedIn()?'<small>'+esc(who)+'</small><button class="jlink" data-act="logout">退出</button>':(window.CWAUTH?'<button class="jlink" data-act="login">家长登录</button>':''))+'<button class="jx2" data-close="jview">✕</button></span></div>'}
function renderViewHead(){var h=document.querySelector('#jview .jvh');if(h)h.outerHTML=viewHead()}
function spotArea(sid){var hit=null;D.SZ.concat(D.OTHER).forEach(function(r){(r.spots||[]).forEach(function(s){if(s.id===sid)hit=r.id})});return hit}
function renderView(){
  var L=allEntries(),by={},order=[];
  L.forEach(function(x){if(!by[x.spot]){by[x.spot]=[];order.push(x.spot)}by[x.spot].push(x.e)});
  var h=viewHead()+'<div class="jvb">';
  if(!L.length)h+='<div class="jempty">还没有游记。<br>下次带 Lucas 出去玩，回来把照片传上来吧！</div>';
  else h+='<div class="jvtip">点地点名称，去看这个地方的详情 👣</div>';
  order.forEach(function(sid){
    var E=by[sid],n=0;E.forEach(function(e){n+=e.photos.length});
    var known=!!NAME[sid]&&!!spotArea(sid);
    h+='<div class="jgrp" data-spot="'+esc(sid)+'">';
    h+=known?'<button class="jgoh" data-goto="'+esc(sid)+'"><span class="jgn">👣 '+esc(NAME[sid])+'</span><span class="jgc">'+n+' 张 ›</span></button>':'<div class="jgoh plain"><span class="jgn">👣 '+esc(NAME[sid]||sid)+'</span><span class="jgc">'+n+' 张</span></div>';
    var PL=[];E.forEach(function(e){(e.photos||[]).forEach(function(p){PL.push({p:p,e:e})})});
    var dg=dateGroups(PL);
    if(PL.length>CAP){
      h+='<div class="jent jflat">'+chipsHtml(PL)+'<div class="jgrid jgridf">'+PL.slice(0,CAP-1).map(function(x){return '<img class="jth" onclick="" loading="lazy" decoding="async" src="'+fileUrl(sid,x.p.t||x.p.f)+'" data-full="'+fileUrl(sid,x.p.f)+'" data-sid="'+esc(sid)+'" data-k="'+esc(x.p.f)+'" alt="" onerror="this.style.visibility=\'hidden\'">'}).join('')+
        '<div class="jmore jmoreg" '+(known?'data-goto="'+esc(sid)+'"':'data-expand="'+esc(sid)+'"')+' onclick=""><img loading="lazy" decoding="async" src="'+fileUrl(sid,PL[CAP-1].p.t||PL[CAP-1].p.f)+'" alt=""><span class="jplus">+'+(PL.length-CAP)+'</span></div></div></div>';
    }else if(dg.length>1){
      h+='<div class="jent jflat">'+chipsHtml(PL)+'<div class="jgrid jgridf">'+PL.map(function(x){return '<img class="jth" onclick="" loading="lazy" decoding="async" src="'+fileUrl(sid,x.p.t||x.p.f)+'" data-full="'+fileUrl(sid,x.p.f)+'" data-sid="'+esc(sid)+'" data-k="'+esc(x.p.f)+'" alt="" onerror="this.style.visibility=\'hidden\'">'}).join('')+'</div></div>';
    }else E.forEach(function(e){h+=entHtml(sid,e,false)});
    var nts=[];E.forEach(function(e){if(e.note)nts.push('<div class="jnote jgnote"><small>'+fmtDate(e.date)+' · '+esc(e.uploader||'')+'</small> '+esc(e.note)+'</div>')});h+=nts.join('');
    h+='</div>';
  });
  h+='</div>';var o=$('jview');if(!o){o=document.createElement('div');o.id='jview';o.className='jov full';document.body.appendChild(o)}o.innerHTML=h;o.classList.add('on');
}
/* ---------- 图片处理 + 上传 ---------- */
var WEBP=(function(){try{return document.createElement('canvas').toDataURL('image/webp').indexOf('data:image/webp')===0}catch(e){return false}})();
function loadImg(f){return createImageBitmap(f).catch(function(){return new Promise(function(ok,no){var i=new Image(),u=URL.createObjectURL(f);i.onload=function(){ok(i)};i.onerror=function(){no(new Error('读不了这张照片：'+f.name))};i.src=u})})}
function toBlob(c,t,q){return new Promise(function(ok){c.toBlob(ok,t,q)})}
async function shrink(img,max,limit,q0){
  var w=img.width||img.naturalWidth,h=img.height||img.naturalHeight,sc=Math.min(1,max/Math.max(w,h)),cw=Math.round(w*sc),ch=Math.round(h*sc),type=WEBP?'image/webp':'image/jpeg',blob;
  for(var round=0;round<4;round++){
    var c=document.createElement('canvas');c.width=cw;c.height=ch;var x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,cw,ch);x.drawImage(img,0,0,cw,ch); // 重绘到画布会去掉 EXIF/GPS
    for(var q=q0;q>=.5;q-=.08){blob=await toBlob(c,type,q);if(blob&&blob.size<=limit)return {blob:blob,w:cw,h:ch,ext:type==='image/webp'?'webp':'jpg'}}
    cw=Math.round(cw*.8);ch=Math.round(ch*.8);
  }
  return {blob:blob,w:cw,h:ch,ext:type==='image/webp'?'webp':'jpg'};
}
function toB64(blob){return new Promise(function(ok,no){var r=new FileReader();r.onload=function(){ok(String(r.result).split(',')[1])};r.onerror=no;r.readAsDataURL(blob)})}
function sleep(ms){return new Promise(function(r){setTimeout(r,ms)})}
async function put(path,b64c,msg){
  var url=CFG.api+'/repos/'+CFG.repo+'/contents/'+path.split('/').map(encodeURIComponent).join('/'),err;
  for(var a=0;a<4;a++){
    var r;try{r=await fetch(url,{method:'PUT',headers:{'Authorization':'Bearer '+tok,'Accept':'application/vnd.github+json','X-GitHub-Api-Version':'2022-11-28','Content-Type':'application/json'},body:JSON.stringify({message:msg,content:b64c,branch:CFG.branch})})}catch(e){err=new Error('网络不通，请检查网络后重试');await sleep(800*(a+1));continue}
    if(r.ok)return r.json();
    if(r.status===401||r.status===403){if(r.status===401){tok='';ls('cwj_tok',null)}throw new Error('权限不够或登录过期（'+r.status+'），请退出后重新登录')}
    if(r.status===409||r.status===422||r.status>=500){err=new Error('服务器忙（'+r.status+'）');await sleep(900*(a+1)+Math.random()*600);continue}
    throw new Error('上传失败（'+r.status+'）');
  }
  throw err||new Error('上传失败');
}
function pad(n){return (n<10?'0':'')+n}
function stamp(d){return d.getFullYear()+pad(d.getMonth()+1)+pad(d.getDate())+'-'+pad(d.getHours())+pad(d.getMinutes())+pad(d.getSeconds())}
function rnd(){var a=new Uint8Array(3);crypto.getRandomValues(a);return Array.prototype.map.call(a,function(b){return (b<16?'0':'')+b.toString(16)}).join('')}
var pendingUp=null;
function uploadUI(sid){
  if(!loggedIn()){pendingUp=sid;loginUI();return}
  var today=new Date(),td=today.getFullYear()+'-'+pad(today.getMonth()+1)+'-'+pad(today.getDate());
  var o=overlay('jupd','<div class="jbox"><button class="jx" data-close="jupd">✕</button><h3>上传游记</h3><p class="jp">'+esc(NAME[sid]||sid)+' · '+esc(who)+'</p><input id="jfile" type="file" accept="image/*,.heic,.heif" multiple><div class="jfc" id="jfc">还没选照片</div><label class="jl">日期 <input id="jdate" type="date" value="'+td+'"></label><textarea id="jnoteIn" rows="3" maxlength="300" placeholder="写几句：Lucas 今天最开心的是…"></textarea><div class="jprog" id="jprog"><i></i></div><div class="jerr" id="jerr2"></div><button class="jgo" id="jsend" disabled>上传</button></div>');
  var fi=$('jfile');
  fi.onchange=function(){var n=fi.files.length;$('jfc').textContent=n?'已选 '+n+' 张':'还没选照片';$('jsend').disabled=!n};
  $('jsend').onclick=async function(){
    var files=Array.prototype.slice.call(fi.files);if(!files.length)return;var btn=$('jsend'),er=$('jerr2'),bar=$('jprog');
    btn.disabled=true;er.textContent='';bar.classList.add('on');var date=$('jdate').value||td,note=$('jnoteIn').value.trim();
    var total=files.length*3,done=0,step=function(){done++;bar.firstChild.style.width=Math.round(done/total*100)+'%'};
    var ts=stamp(new Date()),batch=ts+'-'+who+'-'+rnd(),made=[],fail=0,lastErr='';
    for(var i=0;i<files.length;i++){
      btn.textContent='上传中 '+(i+1)+'/'+files.length;
      try{
        var img=await loadImg(files[i]);
        var big=await shrink(img,1600,300*1024,.82),th=await shrink(img,480,40*1024,.72);
        var stem=ts+'-'+who+'-'+rnd(),base='journal/'+sid+'/'+stem;
        await put(base+'.'+big.ext,await toB64(big.blob),'游记照片 '+sid);step();
        await put(base+'-t.'+th.ext,await toB64(th.blob),'游记缩略图 '+sid);step();
        var meta={spotId:sid,date:date,uploader:who,note:note,w:big.w,h:big.h,batch:batch,photo:stem+'.'+big.ext,thumb:stem+'-t.'+th.ext};
        await put(base+'.json',btoa(unescape(encodeURIComponent(JSON.stringify(meta,null,1)))),'游记记录 '+sid);step();
        BLOB[sid+'/'+meta.photo]=URL.createObjectURL(big.blob);BLOB[sid+'/'+meta.thumb]=URL.createObjectURL(th.blob);made.push({f:meta.photo,t:meta.thumb,w:big.w,h:big.h});
      }catch(e){fail++;lastErr=e.message||String(e);done=(i+1)*3;bar.firstChild.style.width=Math.round(done/total*100)+'%'}
      if(img&&img.close)try{img.close()}catch(e){}
    }
    if(made.length){local.push({spot:sid,batch:batch,date:date,uploader:who,note:note,photos:made});ls('cwj_local',JSON.stringify(local));refreshAll();setTimeout(loadIndex,25000);setTimeout(loadIndex,70000)}
    if(fail){er.textContent=(made.length?'成功 '+made.length+' 张，':'')+fail+' 张失败：'+lastErr;btn.disabled=false;btn.textContent='重试剩下的（请重新选择）'}
    else{closeOv('jupd');toast('已上传 '+made.length+' 张，约 1 分钟后其他设备可见')}
  };
}
function toast(t){var d=document.createElement('div');d.className='jtoast';d.textContent=t;document.body.appendChild(d);setTimeout(function(){d.remove()},3800)}

/* ---------- 大图浏览：左右滑动 / 箭头 / 计数 ---------- */
var LB={sid:null,list:[],i:0,busy:false};
function lbCap(sid,e){return (NAME[sid]||sid)+' · '+fmtDate(e.date)+' · '+(e.uploader||'')+'拍'}
function lbSlide(x,sid){return '<div class="jsl"><img src="'+fileUrl(sid,x.p.f)+'" alt="" draggable="false" decoding="async"></div>'}
function openLB(th){
  var sid=th.getAttribute('data-sid'),k=th.getAttribute('data-k'),L=sid?photoList(sid):[],i=-1;
  L.forEach(function(x,j){if(x.p.f===k)i=j});
  if(i<0){sid=null;L=[{p:{f:null},e:{},full:th.getAttribute('data-full'),cap:th.getAttribute('data-cap')}];i=0}
  LB={sid:sid,list:L,i:i,busy:false};
  var n=L.length,multi=n>1;
  var slides=L.map(function(x){return sid?lbSlide(x,sid):'<div class="jsl"><img src="'+x.full+'" alt="" draggable="false"></div>'}).join('');
  var h='<div class="jvp" id="jvp"><div class="jtrk" id="jtrk">'+slides+'</div></div>'+
    '<button class="jx" data-close="jlb" aria-label="关闭">✕</button>'+
    (multi?'<button class="jnav jpv" id="jprev" aria-label="上一张">‹</button><button class="jnav jnx" id="jnext" aria-label="下一张">›</button>':'')+
    '<div class="jlbc" id="jlbc"></div>'+
    (multi?'<div class="jlcnt" id="jlcnt"></div>':'');
  var o=overlay('jlb',h);
  o.classList.toggle('multi',multi);
  lbPlace(false);lbUI();
  if(sid){ // 预加载相邻图片
    [i-1,i+1].forEach(function(j){if(L[j]){var im=new Image();im.src=fileUrl(sid,L[j].p.f)}})}
}
function lbX(i,dx){return 'translate3d(calc('+(-i*100)+'% + '+(dx||0)+'px),0,0)'}
function lbPlace(anim){var t=$('jtrk');if(!t)return;t.style.transition=anim?'transform .32s cubic-bezier(.22,.8,.3,1)':'none';t.style.transform=lbX(LB.i,0)}
function lbUI(){
  var x=LB.list[LB.i],n=LB.list.length,c=$('jlbc');
  if(c)c.textContent=LB.sid?lbCap(LB.sid,x.e):(x.cap||'');
  if(c&&!c.textContent)c.style.display='none';
  var k=$('jlcnt');if(k)k.textContent=(LB.i+1)+' / '+n+(n>1?' · 左右滑动':'');
  var a=$('jprev'),b=$('jnext');if(a)a.style.visibility=LB.i>0?'visible':'hidden';if(b)b.style.visibility=LB.i<n-1?'visible':'hidden';
}
function lbGo(d){
  if(LB.busy)return;var j=LB.i+d;
  if(j<0||j>=LB.list.length){lbPlace(true);return}
  LB.i=j;lbPlace(true);lbUI();LB.busy=true;setTimeout(function(){LB.busy=false},330);
  if(LB.sid){[j-1,j+1].forEach(function(q){var x=LB.list[q];if(x){var im=new Image();im.src=fileUrl(LB.sid,x.p.f)}})}
}
function lbOn(){var o=$('jlb');return !!(o&&o.classList.contains('on'))}
(function(){
  var sx=0,sy=0,st=0,dx=0,lock=null,multiTouch=false,tracking=false,moved=false;
  function vp(){return $('jvp')}
  document.addEventListener('touchstart',function(e){
    if(!lbOn()||!e.target.closest||!e.target.closest('#jvp'))return;
    if(e.touches.length>1){multiTouch=true;tracking=false;return}
    var t=e.touches[0];sx=t.clientX;sy=t.clientY;st=Date.now();dx=0;lock=null;multiTouch=false;tracking=true;moved=false;
  },{passive:true});
  document.addEventListener('touchmove',function(e){
    if(!tracking||!lbOn())return;
    if(e.touches.length>1){multiTouch=true;tracking=false;lbPlace(true);return} // 双指缩放：不翻页
    var t=e.touches[0];dx=t.clientX-sx;var dy=t.clientY-sy;
    if(!lock){if(Math.abs(dx)<8&&Math.abs(dy)<8)return;lock=Math.abs(dx)>Math.abs(dy)*1.2?'h':'v'}
    if(lock!=='h')return;
    if(e.cancelable)e.preventDefault();
    moved=true;
    var n=LB.list.length,d=dx;
    if((LB.i===0&&d>0)||(LB.i===n-1&&d<0))d=d*0.35; // 到头时有阻力
    var tr=$('jtrk');if(tr){tr.style.transition='none';tr.style.transform=lbX(LB.i,d)}
  },{passive:false});
  function end(e){
    if(!tracking){multiTouch=false;return}tracking=false;
    if(multiTouch||lock!=='h'||LB.list.length<2){if(moved)lbPlace(true);moved=false;return}
    var w=(vp()||document.body).clientWidth||320,dt=Date.now()-st;
    var far=Math.abs(dx)>Math.min(70,w*0.18),flick=Math.abs(dx)>30&&dt<300;
    if(far||flick)lbGo(dx<0?1:-1);else lbPlace(true);
    LB.swiped=Date.now();
  }
  document.addEventListener('touchend',end,{passive:true});
  document.addEventListener('touchcancel',function(){if(tracking){tracking=false;lbPlace(true)}},{passive:true});
  document.addEventListener('keydown',function(e){
    if(!lbOn())return;
    if(e.key==='ArrowLeft'){e.preventDefault();lbGo(-1)}
    else if(e.key==='ArrowRight'){e.preventDefault();lbGo(1)}
    else if(e.key==='Escape'){closeOv('jlb')}
  });
})();
/* ---------- 事件 ---------- */
document.addEventListener('click',function(e){
  var t=e.target;if(!t.closest)return;
  var x=t.closest('[data-close]');if(x){if(x.getAttribute('data-close')==='jlogin')pendingUp=null;closeOv(x.getAttribute('data-close'));return}
  var up=t.closest('.jup');if(up){uploadUI(up.getAttribute('data-sid'));return}
  var mo=t.closest('.jmore');if(mo){var ms=mo.getAttribute('data-more');if(ms){expanded[ms]=true;refreshAll();return}}
  var fd=t.closest('[data-fold]');if(fd){var fs=fd.getAttribute('data-fold');expanded[fs]=false;refreshAll();var ss2=document.querySelector('.jsec[data-sid="'+fs.replace(/"/g,'')+'"]');if(ss2&&ss2.scrollIntoView)ss2.scrollIntoView({block:'nearest'});return}
  var th=t.closest('.jth');if(th){openLB(th);return}
  var pv=t.closest('#jprev');if(pv){lbGo(-1);return}
  var nx=t.closest('#jnext');if(nx){lbGo(1);return}
  var gt=t.closest('[data-goto]');if(gt){var gs=gt.getAttribute('data-goto');closeOv('jview');try{window.CWOPEN&&CWOPEN(gs)}catch(e){}return}
  var ac=t.closest('[data-act]');if(ac){var a=ac.getAttribute('data-act');if(a==='logout')logout();else if(a==='login')loginUI();return}
  if(t.closest('#jBtn')){renderView();return}
  if(t.closest('#jlb .jsl')){if(LB.swiped&&Date.now()-LB.swiped<400)return;closeOv('jlb');return}
},false);
window.CWJ={section:section,visited:visited,count:count,badge:badge,refresh:refreshAll,reload:loadIndex,login:loginUI,state:function(){return {loggedIn:loggedIn(),who:who,entries:allEntries().length}}};
loadIndex();setTimeout(refreshAll,50);
})();
