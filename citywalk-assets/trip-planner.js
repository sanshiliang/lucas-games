/* 实时天气提示条 · 「想去哪玩？」悬浮框 · 小红书风格多日攻略生成器 */
(function(){
'use strict';

function $(id){return document.getElementById(id)}
function esc(s){return String(s==null?'':s).replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}

var HOT_DESTS = [
  { label:'深圳大鹏', q:'大鹏', cid:'sz', did:'dapeng', lat:22.596, lng:114.48 },
  { label:'惠州', q:'惠州', cid:'hz', lat:22.71, lng:114.80 },
  { label:'湛江', q:'湛江', cid:'zj', lat:21.27, lng:110.36 },
  { label:'吴川', q:'吴川', cid:'zj', did:'zj_wuchuan', lat:21.44, lng:110.78 },
  { label:'茂名', q:'茂名', cid:'mm', lat:21.66, lng:110.92 },
  { label:'广州', q:'广州', cid:'gz', lat:23.13, lng:113.26 },
  { label:'珠海', q:'珠海', cid:'zh', lat:22.27, lng:113.57 },
  { label:'清远', q:'清远', cid:'qy', lat:23.68, lng:113.06 },
  { label:'桂林', q:'桂林', cid:'gx_gl', lat:25.27, lng:110.29 },
  { label:'北海', q:'北海', cid:'gx_bh', lat:21.48, lng:109.12 },
  { label:'三亚', q:'三亚', cid:'hn_sanya', lat:18.25, lng:109.51 },
  { label:'万宁', q:'万宁', cid:'hn_lswn', did:'hn_wanning', lat:18.80, lng:110.39 }
];

var DEST_ADVICE = {
  sz:{stay:'市区首选南山/福田地铁沿线亲子酒店；看海或露营首选大鹏南澳/西涌/坝光白沙湾（既有拎包营地也有免费小众海边草坪）。',drive:'市内地铁覆盖全；周末旺季去大鹏记得提前在“深圳交警”预约通行证，建议早8点前错峰。'},
  gz:{stay:'玩长隆住番禺长隆周边亲子酒店；逛老城住越秀/天河；想露营泡汤选从化溪头村、增城派潭高埔水库或花都北迹1号。',drive:'高铁约30-50分钟直达广州南/东，自驾约1.5-2小时；市区停车建议停地铁口或商场。'},
  hz:{stay:'看海选双月湾/巽寮湾一线海景房或海边营地；喜欢免费小众过夜可选大亚湾红树林、平潭公园或盐洲岛黑排角。',drive:'自驾约1.5-2小时；节假日惠东沿海高速易堵，建议早8点前或周五晚出发。'},
  dg:{stay:'首推松山湖畔亲子度假酒店或正规湖畔营地，推窗见湖骑车超方便。',drive:'自驾约1小时直达，停车便利，适合轻松的2天1夜周末游。'},
  zh:{stay:'带娃首推横琴星乐度露营小镇（含无动力乐园）或横琴长隆酒店；喜欢免费海边过夜露营可选金湾平沙新城中心公园或平沙湿地。',drive:'经深中通道自驾约1.5-2小时，或蛇口坐船1小时直达九洲港。'},
  fs:{stay:'吃逛首推顺德大良/清晖园周边；想住房车露营推荐高明美的鹭湖。',drive:'经深中通道自驾约1.5小时，顺德老字号建议11点前或17点前错峰。'},
  qy:{stay:'峰林露营选英西峰林轻奢营地或清城花兜水库免费玻璃湖露营；亲子温泉选清城/佛冈温泉酒店。',drive:'自驾约2.5-3小时，或高铁到清远站后租车自驾逛山水更自由。'},
  zj:{stay:'市区住赤坎金沙湾/霞山观海长廊；吴川玩海住鼎龙湾或吉兆湾；自带露营装备强烈推荐免费全配套的湖光公园或滨湖公园。',drive:'高铁约3.5小时至湛江西站后租车自驾，或全程自驾约5-6小时。'},
  mm:{stay:'看海推荐电白浪漫海岸、中国第一滩或免费山海秘境童子湾·晏镜岭；避暑推荐信宜山水双合。',drive:'高铁约3小时至茂名站或自驾约4.5小时，电白海岸线车位充足。'},
  gx_gl:{stay:'阳朔住遇龙河畔亲子民宿或轻奢营地；自带装备可选漓江源头浪洲村或七星免费汽车露营地。',drive:'高铁至桂林北/阳朔站后租车自驾最省心，山水间随时停车打卡。'},
  gx_bh:{stay:'看海住银滩或侨港风情街附近；免费过夜露营首推小红书口碑超好的银滩66赶海基地松林或大墩海。',drive:'高铁至北海站后市内打车/租车都很便宜，去涠洲岛提前订船票。'},
  gx_fq:{stay:'住江山半岛白浪滩海景房或企沙山新沙滩官方合规汽车营地。',drive:'高铁至防城港北/东兴市站后自驾海岸线，企沙海鲜性价比超高。'},
  gx_cz:{stay:'强烈建议住明仕田园或德天瀑布旁田园度假酒店/星空营地，早8点顺光入园人少景美。',drive:'高铁至南宁东/崇左南后租车自驾，中越边境出行带好全家身份证。'},
  hn_sanya:{stay:'预算充足住海棠湾/亚龙湾亲子酒店；想省钱露营推荐三亚海棠河公园生态露营点（¥10/天，极净公厕+免费观光车直达海棠湾）。',drive:'直飞三亚凤凰机场约1.5小时，机场租车自驾最方便（提前订儿童安全座椅）。'},
  hn_lswn:{stay:'万宁住石梅湾/神州半岛或免费驻车龙滚河·兴隆月亮河；陵水住清水湾或免费安静的铜港鱼灯驿站。',drive:'海口/三亚机场租车走海南环岛旅游公路东线，沿途免费停车区与充电桩都很完善。'},
  hn_wcqh:{stay:'文昌住龙楼淇水湾周边（可免费沙滩露营/远眺火箭）；琼海住博鳌镇或博鳌风情街椰林免费露营点。',drive:'海口自驾1小时到文昌、再1小时到琼海，火箭发射日提前进场避管制。'}
};

var WX_MODES = {
  sunny:{ico:'☀️',label:'晴朗舒适',short:'晴朗',desc:'适合海滩挖沙、草坪野餐、古村漫游与过夜露营，注意防晒补水。'},
  breeze:{ico:'🌬️',label:'微风舒服',short:'微风',desc:'体感极佳！户外漫游、海滨骑行与过夜露营观星的黄金天气。'},
  rain:{ico:'🌧️',label:'下雨天',short:'下雨',desc:'已优先安排室内博物馆/科技馆/亲子馆；过夜露营建议改木屋/酒店或延期。'},
  hot:{ico:'🔥',label:'高温偏热',short:'高温',desc:'已优先安排避暑溪谷、室内吹空调及傍晚海滩日落行程。'}
};

var wxCache = {};
var currentWx = null;
var askState = {
  destText: '',
  selected: null, // { label, cid, did, lat, lng, campId }
  days: 2,
  wxMode: 'breeze',
  wxManual: false,
  planWx: null,
  lastCopyText: ''
};

function wmoInfo(code, tmax, wind, pop){
  if(code>=95||(code>=65&&code<70)||code===82) return {ico:'⛈️',text:'雷雨',mode:'rain',tip:'有较强降雨，优先室内场馆，切勿搭帐篷过夜'};
  if((code>=51&&code<70)||(code>=80&&code<=82)||pop>=65) return {ico:'🌧️',text:'有雨',mode:'rain',tip:'可能有雨，带好雨具，优先安排博物馆与室内乐园'};
  if(tmax>=32) return {ico:'☀️',text:'偏热',mode:'hot',tip:'白天气温偏高，中午室内/溪谷避暑，傍晚再去海边'};
  if(wind>=32) return {ico:'💨',text:'大风',mode:'breeze',tip:'风力偏大，海边和山顶注意防风，露营打牢风绳'};
  if(code<=1) return {ico:'☀️',text:'晴朗',mode:'sunny',tip:'天气晴朗，非常适合户外漫游、赶海或过夜露营'};
  if(code===2) return {ico:'⛅',text:'多云',mode:'breeze',tip:'微风舒服，适合户外漫游或新手过夜露营'};
  return {ico:'☁️',text:'阴天',mode:'breeze',tip:'不晒很舒服，适合全天亲子漫游与草坪露营'};
}

function fetchWeather(lat, lng, cb){
  var key = lat.toFixed(2)+','+lng.toFixed(2);
  if(wxCache[key]) return cb(wxCache[key]);
  var url = 'https://api.open-meteo.com/v1/forecast?latitude='+lat.toFixed(4)+'&longitude='+lng.toFixed(4)+
    '&current=temperature_2m,weather_code,wind_speed_10m&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,wind_speed_10m_max&timezone=Asia/Shanghai';
  fetch(url).then(function(r){if(!r.ok)throw 0;return r.json()}).then(function(j){
    var c=j.current||{}, d=j.daily||{};
    var days=(d.time||[]).map(function(t,i){
      var tmax=Math.round((d.temperature_2m_max||[])[i]||25);
      var tmin=Math.round((d.temperature_2m_min||[])[i]||18);
      var pop=(d.precipitation_probability_max||[])[i]||0;
      var w=(d.wind_speed_10m_max||[])[i]||10;
      var info=wmoInfo((d.weather_code||[])[i]||2, tmax, w, pop);
      return {date:t.slice(5), tmax:tmax, tmin:tmin, pop:pop, ico:info.ico, text:info.text, mode:info.mode, tip:info.tip};
    });
    var curInfo=wmoInfo(c.weather_code!=null?c.weather_code:2, days[0]?days[0].tmax:(c.temperature_2m||24), c.wind_speed_10m||10, days[0]?days[0].pop:10);
    var parsed={temp:Math.round(c.temperature_2m!=null?c.temperature_2m:24), wind:Math.round(c.wind_speed_10m||10), info:curInfo, days:days};
    wxCache[key]=parsed;
    cb(parsed);
  }).catch(function(){
    var fallback={temp:24, wind:10, info:{ico:'⛅',text:'多云',mode:'breeze',tip:'微风舒服，适合户外漫游或过夜露营'}, days:[]};
    cb(fallback);
  });
}

/* ---------- 1. 顶部实时天气提示条 ---------- */
function mountWxBar(){
  if($('cwWxBar')) return;
  document.body.classList.add('has-wxbar');
  var bar=document.createElement('div');
  bar.id='cwWxBar';
  bar.innerHTML='<span class="wxb-ico" id="wxbIco">⛅</span>'+
    '<span class="wxb-txt" id="wxbTxt">正在获取当前位置实时天气…</span>'+
    '<button class="wxb-loc" id="wxbLoc" title="点击重新获取实时位置">📍 默认起点·定位</button>'+
    '<span class="wxb-chev" id="wxbChev">7天 ▾</span>';
  document.body.appendChild(bar);

  var pop=document.createElement('div');
  pop.id='cwWxPop';
  document.body.appendChild(pop);

  bar.addEventListener('click',function(e){
    if(e.target.closest('#wxbLoc')) return;
    pop.classList.toggle('on');
    if(pop.classList.contains('on')) renderWxPop();
  });
  $('wxbLoc').addEventListener('click',function(e){
    e.stopPropagation();
    var btn=$('wxbLoc');
    btn.textContent='📍 定位中…';
    if(window.CWLOC){
      window.CWLOC.locate(function(p, ok){
        updateWxFromLoc(p);
        if(!ok) btn.textContent='📍 默认起点·重试';
      });
    }
  });
  document.addEventListener('click',function(e){
    if(!pop.contains(e.target)&&!bar.contains(e.target)) pop.classList.remove('on');
  });
  window.addEventListener('cw:locchange',function(e){
    updateWxFromLoc(e.detail || (window.CWLOC && window.CWLOC.get()));
  });
  updateWxFromLoc(window.CWLOC ? window.CWLOC.get() : {lat:22.69,lng:113.82,isGeo:false});
}

function updateWxFromLoc(pos){
  if(!pos) return;
  var locBtn=$('wxbLoc');
  if(locBtn){
    locBtn.classList.toggle('live', !!pos.isGeo);
    locBtn.textContent = pos.isGeo ? '📍 当前位置' : '📍 默认起点·定位';
  }
  fetchWeather(pos.lat, pos.lng, function(w){
    currentWx = w;
    var cityLbl = pos.isGeo ? '当前位置' : '深圳';
    if($('wxbIco')) $('wxbIco').textContent = w.info.ico;
    if($('wxbTxt')) $('wxbTxt').textContent = cityLbl + ' ' + w.temp + '°C ' + w.info.text + ' · ' + w.info.tip;
    if($('cwWxPop') && $('cwWxPop').classList.contains('on')) renderWxPop();
  });
}

function renderWxPop(){
  var pop=$('cwWxPop');
  if(!pop) return;
  var pos=window.CWLOC?window.CWLOC.get():{lat:22.69,lng:113.82,isGeo:false};
  var w=currentWx;
  var daysHtml=(w&&w.days&&w.days.length)?w.days.map(function(d,i){
    return '<div class="wxp-day'+(i===0?' today':'')+'">'+
      '<div>'+(i===0?'今天':esc(d.date))+'</div>'+
      '<div class="d-ico">'+d.ico+'</div>'+
      '<div class="d-t">'+d.tmin+'~'+d.tmax+'°</div>'+
      '<div class="d-p">💧'+d.pop+'%</div></div>';
  }).join(''):'<div style="font-size:12px;color:#7a6150">正在加载未来 7 天天气预报…</div>';

  // Pick 3 nearby spots matching today's weather
  var recs=[];
  if(window.CW&&CW.SZ){
    var isRain=w&&w.info.mode==='rain';
    CW.SZ.forEach(function(d){
      (d.spots||[]).forEach(function(s){
        var indoor=/^(museum|science|library|bookstore|indoor_play)$/.test(s.cat||'');
        if(isRain && !indoor) return;
        if(!isRain && indoor) return;
        recs.push({did:d.id, s:s, km:window.CWLOC?window.CWLOC.km(s):999});
      });
    });
    recs.sort(function(a,b){return a.km-b.km});
    recs=recs.slice(0,4);
  }

  pop.innerHTML=
    '<div class="wxp-head"><b>'+(w?w.info.ico:'⛅')+' 实时天气与未来 7 天预报</b><button class="wxp-close" id="wxpClose">✕</button></div>'+
    '<div class="wxp-note">📍 距离起点：<b>'+(pos.isGeo?'实时当前位置':'默认起点（深圳宝安）')+'</b>（定位仅在浏览器本地算距离与查天气，绝不上传）</div>'+
    '<div class="wxp-days">'+daysHtml+'</div>'+
    (w?'<div class="wxp-tip">✨ <b>今日出游建议：</b>'+esc(w.info.tip)+'</div>':'')+
    (recs.length?'<div class="wxp-recs">'+recs.map(function(x){
      return '<button data-wxgo-did="'+esc(x.did)+'" data-wxgo-sid="'+esc(x.s.id)+'">'+(x.s.isCamp?'⛺ ':'📍 ')+esc(x.s.name.split(/[（(]/)[0])+' · 约'+Math.round(x.km)+'km</button>';
    }).join('')+'</div>':'');

  $('wxpClose').onclick=function(){pop.classList.remove('on')};
  [].forEach.call(pop.querySelectorAll('button[data-wxgo-did]'),function(b){
    b.onclick=function(){
      pop.classList.remove('on');
      var did=b.getAttribute('data-wxgo-did'), sid=b.getAttribute('data-wxgo-sid');
      $('gdlayer').classList.remove('on');$('citylayer').classList.remove('on');
      if(window.__cw&&window.__cw.go)window.__cw.go(did,null);
      var t=0;(function wait(){
        var m=window.CWMAP&&CWMAP.mode();
        if(window.CWMAP&&(m==='map'||m==='list')&&CWMAP.dbg().map){if(m==='list')CWMAP.setMode('map');CWMAP.select(sid);return}
        if(++t<35)setTimeout(wait,160);
      })();
    };
  });
}

/* ---------- 2. 「想去哪玩？」悬浮框 ---------- */
function buildSearchCatalog(){
  var list=[];
  var seen={};
  function add(item){
    var k=item.label+'_'+(item.cid||'')+'_'+(item.did||'');
    if(seen[k])return; seen[k]=1; list.push(item);
  }
  HOT_DESTS.forEach(function(h){add({label:h.label, sub:'热门目的地', cid:h.cid, did:h.did, lat:h.lat, lng:h.lng})});
  if(window.CW&&CW.SZ){
    CW.SZ.forEach(function(d){
      var s0=(d.spots||[])[0];
      add({label:'深圳'+d.name.replace(/（.*?）/g,''), sub:'深圳分区', cid:'sz', did:d.id, lat:s0?s0.lat:22.55, lng:s0?s0.lng:114.06});
    });
  }
  if(window.CWGD_INDEX&&CWGD_INDEX.cities){
    CWGD_INDEX.cities.forEach(function(c){
      var g=CWGD_INDEX.geo&&CWGD_INDEX.geo[c.id];
      add({label:c.short||c.name, sub:c.name+' · '+c.sCount+'处', cid:c.id, lat:g&&g.c?g.c[0]:23.1, lng:g&&g.c?g.c[1]:113.3});
    });
  }
  var camps=(window.CWCAMP&&window.CWCAMP.SPOTS)||[];
  camps.forEach(function(c){
    add({label:c.name, sub:'⛺ '+c.city+' · '+c.priceLabel, cid:c.cid, did:c.did, lat:c.lat, lng:c.lng, campId:c.id});
  });
  return list;
}

function dayLabel(n){ return n<=1 ? '1天' : (n+'天'+(n-1)+'夜'); }
function clampDays(n){ n=parseInt(n,10); if(!isFinite(n)) n=askState.days||2; return Math.max(1, Math.min(15, n)); }
function setDays(n){
  askState.days=clampDays(n);
  var inp=$('cwDaysInput'); if(inp) inp.value=askState.days;
  var lbl=$('cwDaysLbl'); if(lbl) lbl.textContent=dayLabel(askState.days);
  var box=$('cwAskDays');
  if(box)[].forEach.call(box.querySelectorAll('button'),function(x){x.classList.toggle('on', +x.getAttribute('data-days')===askState.days)});
}

function mountAskFloat(){
  if($('cwAskFloat')) return;
  var wrap=document.createElement('div');
  wrap.id='cwAskFloat';
  wrap.innerHTML=
    '<button class="ask-pill" id="cwAskPill">🧭 想去哪玩？</button>'+
    '<div class="ask-card" id="cwAskCard">'+
      '<div class="ask-head"><span class="ask-title">🧭 想去哪玩？</span><button class="ask-min" id="cwAskMin">收起</button></div>'+
      '<div class="ask-inpwrap">'+
        '<input id="cwAskInput" type="text" autocomplete="off" placeholder="输入地方，如：惠州、吴川、大鹏、三亚、白沙湾">'+
        '<div id="cwAskSug"></div>'+
      '</div>'+
      '<div class="ask-hots" id="cwAskHots">'+
        HOT_DESTS.map(function(h){return '<button data-hot="'+esc(h.label)+'">'+esc(h.label)+'</button>'}).join('')+
      '</div>'+
      '<div class="ask-days" id="cwAskDays">'+
        '<button data-days="1">1天</button>'+
        '<button data-days="2" class="on">2天1夜</button>'+
        '<button data-days="3">3天2夜</button>'+
        '<button data-days="5">5天4夜</button>'+
      '</div>'+
      '<div class="ask-step" id="cwAskStep">'+
        '<span>自己选天数</span>'+
        '<button type="button" id="cwDaysMinus" aria-label="减少一天">−</button>'+
        '<input type="number" id="cwDaysInput" inputmode="numeric" min="1" max="15" step="1" value="2" aria-label="游玩天数">'+
        '<button type="button" id="cwDaysPlus" aria-label="增加一天">＋</button>'+
        '<span class="ask-step-lbl" id="cwDaysLbl">2天1夜</span>'+
      '</div>'+
      '<button class="ask-go" id="cwAskGo">✨ 生成几天几夜攻略</button>'+
    '</div>';
  document.body.appendChild(wrap);

  var inp=$('cwAskInput'), sug=$('cwAskSug');
  $('cwAskMin').onclick=function(){wrap.classList.add('collapsed');sug.classList.remove('on')};
  $('cwAskPill').onclick=function(){wrap.classList.remove('collapsed');setTimeout(function(){inp.focus()},60)};

  function showSug(val){
    var q=String(val||'').trim().toLowerCase();
    if(!q){sug.classList.remove('on');return}
    var cat=buildSearchCatalog();
    var hits=cat.filter(function(x){
      return (x.label+' '+x.sub).toLowerCase().indexOf(q)>=0;
    }).slice(0,10);
    if(!hits.length){sug.classList.remove('on');return}
    sug.innerHTML=hits.map(function(x,idx){
      return '<button class="ask-sug-item" data-sidx="'+idx+'"><span>'+esc(x.label)+'</span><small>'+esc(x.sub)+'</small></button>';
    }).join('');
    sug._hits=hits;
    sug.classList.add('on');
  }

  inp.addEventListener('focus',function(){
    if(window.CWGD&&window.CWGD.ensureIndex)window.CWGD.ensureIndex(function(){if(inp.value)showSug(inp.value)});
    if(inp.value)showSug(inp.value);
  });
  inp.addEventListener('input',function(){
    askState.destText=inp.value;
    askState.selected=null;
    showSug(inp.value);
  });
  inp.addEventListener('keydown',function(e){
    if(e.key==='Enter'){sug.classList.remove('on');triggerPlan();}
    if(e.key==='Escape'){sug.classList.remove('on');}
  });
  sug.addEventListener('click',function(e){
    var b=e.target.closest('.ask-sug-item'); if(!b)return;
    var item=sug._hits&&sug._hits[+b.getAttribute('data-sidx')];
    if(!item)return;
    inp.value=item.label;
    askState.destText=item.label;
    askState.selected=item;
    sug.classList.remove('on');
  });
  document.addEventListener('click',function(e){
    if(!wrap.contains(e.target)) sug.classList.remove('on');
  });

  [].forEach.call($('cwAskHots').querySelectorAll('button'),function(b){
    b.onclick=function(){
      var lbl=b.getAttribute('data-hot');
      var h=HOT_DESTS.filter(function(x){return x.label===lbl})[0];
      inp.value=lbl;
      askState.destText=lbl;
      askState.selected=h?{label:h.label,cid:h.cid,did:h.did,lat:h.lat,lng:h.lng}:null;
      [].forEach.call($('cwAskHots').querySelectorAll('button'),function(x){x.classList.toggle('on',x===b)});
      sug.classList.remove('on');
    };
  });

  [].forEach.call($('cwAskDays').querySelectorAll('button'),function(b){
    b.onclick=function(){ setDays(+b.getAttribute('data-days')); };
  });
  $('cwDaysMinus').onclick=function(){ setDays(askState.days-1); };
  $('cwDaysPlus').onclick=function(){ setDays(askState.days+1); };
  $('cwDaysInput').addEventListener('change',function(){ setDays(parseInt(this.value,10)); });
  $('cwDaysInput').addEventListener('blur',function(){ setDays(parseInt(this.value,10)); });
  setDays(askState.days);

  $('cwAskGo').onclick=triggerPlan;
}

/* ---------- 3. 解析目的地 + 拉取站内地点与露营地 + 生成小红书风格攻略 ---------- */
function resolveDest(text){
  var q=String(text||'').trim();
  if(!q) return {label:'深圳大鹏', cid:'sz', did:'dapeng', lat:22.596, lng:114.48};
  if(askState.selected && askState.selected.label===q) return askState.selected;
  var ql=q.toLowerCase();
  var cat=buildSearchCatalog();
  for(var i=0;i<cat.length;i++){
    if(cat[i].label.toLowerCase()===ql) return cat[i];
  }
  for(var j=0;j<cat.length;j++){
    if(cat[j].label.toLowerCase().indexOf(ql)>=0 || ql.indexOf(cat[j].label.toLowerCase())>=0) return cat[j];
  }
  // Free text fallback
  var pos=window.CWLOC?window.CWLOC.get():{lat:22.69,lng:113.82};
  return {label:q, cid:'custom', lat:pos.lat, lng:pos.lng, freeText:true};
}

function loadDestSpots(dest, cb){
  if(dest.cid==='sz'){
    var out=[];
    if(window.CW&&CW.SZ){
      CW.SZ.forEach(function(d){
        if(dest.did && d.id!==dest.did) return;
        (d.spots||[]).forEach(function(s){out.push(Object.assign({_dname:d.name},s))});
      });
      if(out.length<6){
        CW.SZ.forEach(function(d){(d.spots||[]).slice(0,5).forEach(function(s){out.push(Object.assign({_dname:d.name},s))})});
      }
    }
    return cb(out);
  }
  if(dest.cid && dest.cid!=='custom'){
    if(window.CWGD_CITY && CWGD_CITY[dest.cid]){
      return cb(extractCitySpots(CWGD_CITY[dest.cid], dest.did));
    }
    var sc=document.createElement('script');
    sc.src='citywalk-assets/gd/cities/'+dest.cid+'.js?v=4';
    sc.onload=function(){
      var c=window.CWGD_CITY&&CWGD_CITY[dest.cid];
      cb(c?extractCitySpots(c, dest.did):[]);
    };
    sc.onerror=function(){cb([])};
    document.head.appendChild(sc);
    return;
  }
  cb([]);
}

function extractCitySpots(c, did){
  var out=[];
  (c.districts||[]).forEach(function(d){
    if(did && d.id!==did) return;
    (d.spots||[]).forEach(function(s){out.push(Object.assign({_dname:d.name},s))});
  });
  if(out.length<6){
    (c.districts||[]).forEach(function(d){
      (d.spots||[]).slice(0,6).forEach(function(s){out.push(Object.assign({_dname:d.name},s))});
    });
  }
  return out;
}

function triggerPlan(){
  var inp=$('cwAskInput');
  var raw=(inp&&inp.value)||askState.destText||'深圳大鹏';
  var dest=resolveDest(raw);
  askState.selected=dest;
  askState.wxManual=false;
  openPlanModal(dest, askState.days);
}

function planForCamp(campId){
  var camps=(window.CWCAMP&&window.CWCAMP.SPOTS)||[];
  var c=camps.filter(function(x){return x.id===campId})[0];
  if(!c)return;
  var dest={label:c.name, cid:c.cid, did:c.did, lat:c.lat, lng:c.lng, campId:c.id};
  askState.selected=dest;
  askState.days=2;
  askState.wxManual=false;
  openPlanModal(dest, 2);
}

function ensurePlanModal(){
  if($('cwPlanModal')) return $('cwPlanModal');
  var m=document.createElement('div');
  m.id='cwPlanModal';
  m.innerHTML='<div class="pm-box">'+
    '<div class="pm-head"><h3 id="pmTitle">小红书风格游玩攻略</h3><p id="pmSub"></p><button class="pm-close" id="pmClose" aria-label="关闭">✕</button></div>'+
    '<div class="pm-body" id="pmBody">正在拉取目的地实时天气并生成攻略…</div>'+
    '<div class="pm-foot"><span class="pm-note">✨ 基于站内精选地点与过夜露营地生成（非抓取原帖）</span><button class="pm-copy" id="pmCopy">📋 一键复制攻略</button></div>'+
  '</div>';
  document.body.appendChild(m);
  $('pmClose').onclick=function(){m.classList.remove('on')};
  m.addEventListener('click',function(e){if(e.target===m)m.classList.remove('on')});
  $('pmCopy').onclick=function(){
    if(!askState.lastCopyText)return;
    var btn=$('pmCopy');
    if(navigator.clipboard&&navigator.clipboard.writeText){
      navigator.clipboard.writeText(askState.lastCopyText).then(function(){btn.textContent='✅ 已复制！';setTimeout(function(){btn.textContent='📋 一键复制攻略'},1800)});
    }
  };
  return m;
}

function openPlanModal(dest, days){
  var m=ensurePlanModal();
  m.classList.add('on');
  var dayLbl=days===1?'1天轻游':(days+'天'+(days-1)+'夜');
  $('pmTitle').textContent='📕 '+dest.label+' · '+dayLbl+'亲子游玩攻略';
  var distLine=window.CWLOC&&dest.lat?window.CWLOC.format({lat:dest.lat,lng:dest.lng}):'';
  $('pmSub').textContent=(distLine?distLine+' · ':'')+'含实时天气建议、住宿/露营方案与出行贴士';
  $('pmBody').innerHTML='<div style="padding:26px;text-align:center;color:#7a6150">🌤️ 正在获取「'+esc(dest.label)+'」实时天气与游玩地点…</div>';

  fetchWeather(dest.lat||22.69, dest.lng||113.82, function(w){
    askState.planWx=w;
    if(!askState.wxManual) askState.wxMode=w.info.mode;
    loadDestSpots(dest, function(spots){
      renderPlanContent(dest, days, w, spots);
    });
  });
}

var planCtx={dest:null, days:2, wx:null, spots:null};

function renderPlanContent(dest, days, wx, spots){
  days=clampDays(days);
  planCtx={dest:dest, days:days, wx:wx, spots:spots};
  var mode=askState.wxMode;
  var wm=WX_MODES[mode]||WX_MODES.breeze;
  var allCamps=(window.CWCAMP&&window.CWCAMP.SPOTS)||[];
  var localCamps=allCamps.filter(function(c){
    if(dest.campId && c.id===dest.campId) return true;
    if(dest.cid && dest.cid!=='custom' && c.cid===dest.cid) return true;
    return false;
  });
  var focusCamp=dest.campId?allCamps.filter(function(c){return c.id===dest.campId})[0]:null;
  var freeCamps=localCamps.filter(function(c){return c.priceType==='free'||c.priceType==='low'});
  var paidCamps=localCamps.filter(function(c){return c.priceType==='paid'});

  // Sort spots by weather preference
  var pool=(spots||[]).filter(function(s){return !s.isCamp});
  if(mode==='rain'){
    pool.sort(function(a,b){
      var ai=/^(museum|science|library|bookstore|indoor_play)$/.test(a.cat||'')?0:1;
      var bi=/^(museum|science|library|bookstore|indoor_play)$/.test(b.cat||'')?0:1;
      return ai-bi;
    });
  } else if(mode==='hot'){
    pool.sort(function(a,b){
      var ai=/^(water_park|creek|museum|science|beach|country_park)$/.test(a.cat||'')?0:1;
      var bi=/^(water_park|creek|museum|science|beach|country_park)$/.test(b.cat||'')?0:1;
      return ai-bi;
    });
  }

  var adv=DEST_ADVICE[dest.cid]||{
    stay:'建议选择核心景区周边口碑亲子酒店/民宿；若想体验过夜露营，可优先选配套卫生间与水源的正规或口碑小众营地。',
    drive:'建议结合实时定位提前规划导航路线，带娃长途车程备好安全座椅、零食与绘本。'
  };
  var distLine=window.CWLOC&&dest.lat?window.CWLOC.format({lat:dest.lat,lng:dest.lng}):'';

  var dayLbl=days===1?'1日轻游':(days+'天'+(days-1)+'夜');
  var titleTxt='✨ '+dest.label+dayLbl+'亲子攻略｜'+wm.ico+wm.label+'版（含过夜露营方案）';
  var slots=['09:30 上午活力出发','13:30 午后轻松游玩','17:00 傍晚日落/逛吃'];

  var daysBlocks=[];
  var plainLines=[titleTxt,''];
  plainLines.push('🌤️ 目的地天气：'+wx.temp+'°C '+wx.info.text+'（当前按【'+wm.label+'】排期）');
  if(distLine) plainLines.push(distLine);
  plainLines.push('');

  var idx=0;
  for(var d=1; d<=days; d++){
    var items=[];
    for(var k=0;k<3;k++){
      var pick=null;
      if(focusCamp && d===1 && k===1){
        pick={name:'⛺ 入住/扎营：'+focusCamp.name+'（'+focusCamp.priceLabel+'）', note:focusCamp.play};
      } else if(pool.length && idx < pool.length){
        var sp=pool[idx]; idx++;
        pick={name:sp.name, note:(sp._dname?sp._dname.replace(/（.*?）/g,'')+' · ':'')+(sp.fee||'亲子友好去处')};
      } else if(pool.length){
        var freeSlots=[
          {name:'自由探索 / 午休留白', note:'回住处或营地休息，娃睡个午觉，节奏放慢'},
          {name:'当地特色美食 + 周边街区随意逛', note:'不赶景点，按娃的体力自由安排'},
          {name:'亲子手作 / 公园草坪野餐放电', note:'带上野餐垫，轻松玩一下午'}
        ];
        var fs=freeSlots[(d+k)%freeSlots.length];
        pick={name:fs.name, note:fs.note};
      } else {
        var fallbackNames=['当地特色亲子公园/海滨栈道漫步','地道美食午餐 + 室内科普馆/老街慢逛','日落观景 + 夜市/海鲜大排档'];
        pick={name:dest.label+' · '+fallbackNames[k], note:'按现场体力灵活调整节奏'};
      }
      items.push({slot:slots[k], name:pick.name, note:pick.note});
    }
    var midThemes=[' · 深度漫游 & 亲子放电',' · 周边区县联动 & 自然探索',' · 博物馆/科普馆与老街慢逛',' · 过夜露营体验日',' · 海边/溪谷轻松玩水'];
    var dayH='Day '+d+(d===1?(days===1?' · 一日精华打卡':' · 轻松抵达 & 核心打卡'):(d===days?' · 慢节奏收尾 & 返程':midThemes[(d-2)%midThemes.length]));
    daysBlocks.push({h:dayH, items:items});
    plainLines.push('📅 '+dayH);
    items.forEach(function(it){plainLines.push('  • '+it.slot+'：'+it.name+'（'+it.note+'）')});
    plainLines.push('');
  }

  // Lodging & Camping recommendation block
  var campHtml='';
  if(localCamps.length){
    var sampleFree=freeCamps.slice(0,2).map(function(c){return '🆓 '+c.name+'（'+c.cost+'）'}).join('；');
    var samplePaid=paidCamps.slice(0,2).map(function(c){return '🏕️ '+c.name+'（'+c.cost+'）'}).join('；');
    campHtml='<div class="pm-sec"><b>⛺ 本区域过夜露营推荐（'+localCamps.length+' 处）：</b><br>'+
      (sampleFree?'• <b>免费/小众自带装备：</b>'+esc(sampleFree)+'<br>':'')+
      (samplePaid?'• <b>付费拎包入住：</b>'+esc(samplePaid):'')+
    '</div>';
    plainLines.push('⛺ 过夜露营推荐：');
    if(sampleFree) plainLines.push('  免费/小众：'+sampleFree);
    if(samplePaid) plainLines.push('  付费拎包：'+samplePaid);
    plainLines.push('');
  }

  var packList=['身份证/儿童证件、充电宝、常用退烧/防蚊药','孩子换洗衣物 2 套、防晒帽、水壶与小零食'];
  if(mode==='rain') packList.push('儿童雨衣、雨伞、防滑凉鞋与干毛巾');
  else if(mode==='hot') packList.push('高倍儿童防晒霜、冰袖、便携小风扇、泳衣与挖沙工具');
  else packList.push('薄防风外套（早晚温差）、野餐垫与户外玩具');
  if(days>=5){ packList.push('5 天以上建议：多备 2-3 套换洗衣物、便携洗衣液/洗衣袋，并预留半天洗衣或休息时间'); }
  if(days>=2 && (focusCamp || localCamps.length)) packList.push('过夜露营建议：防潮垫、睡袋/厚毯、营地灯、驱蚊液、卡式炉与垃圾袋');

  plainLines.push('🏨 住宿建议：'+adv.stay);
  plainLines.push('🚗 出行与停车：'+adv.drive);
  plainLines.push('🎒 亲子装备清单：'+packList.join('；'));
  plainLines.push('#亲子游 #周末去哪儿 #过夜露营 #华南亲子漫游');
  askState.lastCopyText=plainLines.join('\n');

  var wxBtns=Object.keys(WX_MODES).map(function(k){
    return '<button data-pmwx="'+k+'" class="'+(mode===k?'on':'')+'">'+WX_MODES[k].ico+' '+WX_MODES[k].short+'</button>';
  }).join('');

  var dayCtl='<div class="pm-days"><b>🗓 游玩天数：</b>'+
    '<button type="button" data-pmd="-1" aria-label="减少一天">−</button>'+
    '<input type="number" id="pmDaysInput" inputmode="numeric" min="1" max="15" value="'+days+'" aria-label="游玩天数">'+
    '<button type="button" data-pmd="1" aria-label="增加一天">＋</button>'+
    '<span>当前 <b>'+dayLabel(days)+'</b>（1–15 天可自选）</span></div>';

  $('pmBody').innerHTML=
    dayCtl+
    '<div class="pm-wxbar">'+
      '<span><b>'+wx.info.ico+' '+esc(dest.label)+'当前 '+wx.temp+'°C '+esc(wx.info.text)+'</b> · 切换天气重排：</span>'+wxBtns+
    '</div>'+
    '<div class="pm-xhs">'+
      '<h4>'+esc(titleTxt)+'</h4>'+
      '<div class="pm-sec"><b>🌤️ 天气贴士：</b>'+esc(wm.desc)+'</div>'+
      daysBlocks.map(function(db){
        return '<div class="pm-day"><div class="pm-day-h">📅 '+esc(db.h)+'</div>'+
          db.items.map(function(it){
            return '<div class="pm-slot"><b>'+esc(it.slot)+'</b> · '+esc(it.name)+' <span style="color:#7a6150">（'+esc(it.note)+'）</span></div>';
          }).join('')+'</div>';
      }).join('')+
      campHtml+
      '<div class="pm-sec"><b>🏨 住宿建议：</b>'+esc(adv.stay)+(days>=5?' 行程较长（'+dayLabel(days)+'），建议按区域分段换住：前半程住核心景区/市区，后半程换到海边、山水或露营区，减少每天往返车程。':'')+'</div>'+
      '<div class="pm-sec"><b>🚗 出行与停车：</b>'+(distLine?esc(distLine)+'。':'')+esc(adv.drive)+'</div>'+
      '<div class="pm-sec"><b>🎒 亲子装备清单：</b><br>• '+packList.map(esc).join('<br>• ')+'</div>'+
    '</div>';

  function regenDays(n){
    n=clampDays(n);
    setDays(n);
    planCtx.days=n;
    var dl=dayLabel(n);
    $('pmTitle').textContent='📕 '+planCtx.dest.label+' · '+dl+'亲子游玩攻略';
    renderPlanContent(planCtx.dest, n, planCtx.wx, planCtx.spots);
    $('pmBody').scrollTop=0;
  }
  [].forEach.call($('pmBody').querySelectorAll('button[data-pmd]'),function(b){
    b.onclick=function(){ regenDays(planCtx.days + (+b.getAttribute('data-pmd'))); };
  });
  var pdi=$('pmDaysInput');
  if(pdi){ pdi.addEventListener('change',function(){ regenDays(this.value); }); }

  [].forEach.call($('pmBody').querySelectorAll('button[data-pmwx]'),function(b){
    b.onclick=function(){
      askState.wxMode=b.getAttribute('data-pmwx');
      askState.wxManual=true;
      renderPlanContent(dest, days, wx, spots);
    };
  });
}

function init(){
  mountWxBar();
  mountAskFloat();
}
document.addEventListener('DOMContentLoaded',init);
if(document.readyState!=='loading')init();

window.CWTP = {
  planForCamp: planForCamp,
  openPlan: function(label, days){
    var dest=resolveDest(label);
    openPlanModal(dest, days||2);
  }
};
})();
