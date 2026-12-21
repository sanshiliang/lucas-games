/* 实时定位+天气智能推荐 · 小红书几天几夜攻略生成器 · 新手过夜露营 */
(function(){
'use strict';

function $(id){return document.getElementById(id)}
function esc(s){return String(s==null?'':s).replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}

var DEFAULT_POS={lat:22.5431,lng:114.0579,label:'深圳市（默认）',isGeo:false};
var state={
  tab:'wx', // 'wx' | 'plan' | 'camp'
  cid:'sz', // 'near' | 'sz' | any gd city id
  pos:Object.assign({},DEFAULT_POS),
  wxLoading:false,
  wxData:null, // Open-Meteo parsed
  wxDayIdx:0,
  wxMode:'sunny', // 'sunny' | 'breeze' | 'rain' | 'hot'
  wxManual:false,
  planDays:2,
  planStyle:'classic', // 'classic' | 'camping' | 'beach' | 'culture'
  focusCampId:null,
  campArea:'all', // 'all' | 'sz_near' | 'gd_more' | 'west_gd' | 'hn_gx'
  campFilters:{}, // {bag:1, car:1, shower:1, sea:1}
  lastXhsText:''
};

var WX_MODES={
  sunny:{ico:'☀️',label:'晴朗舒适',short:'晴朗',desc:'户外草坪、海滩、古村与露营都很适合，注意防晒补水。'},
  breeze:{ico:'🌬️',label:'微风凉爽',short:'微风',desc:'体感超舒服！露营观星、海滨骑行、古镇慢逛绝佳天气。'},
  rain:{ico:'🌧️',label:'下雨天',short:'下雨',desc:'已优先推荐室内博物馆/科技馆/海洋馆；过夜露营建议选木屋/星空房或延期。'},
  hot:{ico:'🔥',label:'酷暑高温',short:'高温',desc:'已优先推荐水上乐园、森林溪谷避暑、室内吹空调及傍晚海滩。'}
};

/* 各大目的地住宿与出行建议库 */
var DEST_ADVICE={
  sz:{stay:'市区首选南山/福田地铁沿线亲子酒店（近科学馆/世界之窗）；看海或露营首选大鹏南澳/西涌/较场尾轻奢营地或海景民宿。',drive:'市内地铁覆盖全；去大鹏周末旺季需提前在“深圳交警”预约通行证，建议早8点前出发避堵。'},
  gz:{stay:'玩长隆首选番禺长隆周边亲子酒店或公寓；逛老城选越秀/天河地铁口；想露营/泡汤选从化溪头村或花都北迹露营1号房车。',drive:'深圳出发高铁约30-50分钟直达广州南/东，自驾约1.5-2小时；番禺与市区建议分开住减少通勤。'},
  hz:{stay:'看海选双月湾/巽寮湾一线海景房或海边轻奢营地；避暑泡汤选南昆山/罗浮山森林民宿与树屋。',drive:'深圳自驾约1.5-2小时；节假日惠东沿海高速较易拥堵，建议早上8点前或周五晚错峰出发。'},
  dg:{stay:'强烈推荐住松山湖畔亲子度假酒店或正规湖畔营地，推窗见湖骑车超方便。',drive:'深圳自驾约1小时直达，非常适合说走就走的2天1夜轻周末。'},
  zh:{stay:'带5岁娃首推横琴星乐度露营小镇（房车/木屋含无动力乐园）或横琴长隆企鹅/飞船酒店；看海选情侣路香洲片区。',drive:'深圳经深中通道自驾约1.5-2小时，或蛇口邮轮母港坐船1小时直达九洲港。'},
  fs:{stay:'吃逛首推顺德大良/清晖园周边；想住房车露营强烈推荐高明美的鹭湖汽车营地。',drive:'深圳经深中通道自驾约1.5小时，顺德美食老店周末建议11点前或17点前错峰拿号。'},
  qy:{stay:'峰林露营选英西峰林轻奢帐篷/民宿；玩长隆或漂流选清城区/佛冈温泉度假酒店。',drive:'深圳自驾约2.5-3小时，或高铁至清远站后租车自驾逛英西峰林更自由。'},
  zj:{stay:'逛市区老街住赤坎金沙湾或霞山观海长廊；去吴川玩海强烈建议住鼎龙湾海景公寓或吉兆湾度假区；登硇洲岛可住岛上民宿体验海岛慢生活。',drive:'深圳高铁约3.5小时至湛江西站（租车自驾游吴川/东海岛/徐闻最顺手），自驾约5-6小时。'},
  mm:{stay:'看海首推电白浪漫海岸度假酒店或中国第一滩海风营地；避暑亲子强烈推荐信宜莲花湖庄园或山水双合溪畔民宿。',drive:'深圳高铁约3小时至茂名站，或自驾约4.5小时；电白海岸线与信宜山区相距约1.5小时车程。'},
  hk:{stay:'带娃逛乐园住迪士尼/海洋公园周边酒店；市区逛馆推荐尖沙咀/九龙站或铜锣湾地铁上盖。',drive:'深圳福田/西九龙高铁14分钟直达，备好有效港澳通行证与签注、八达通及转换插头。'},
  mo:{stay:'亲子一站式首推路氹城度假村（威尼斯人/新濠影汇/银河），免费发财车无缝接驳。',drive:'深圳蛇口坐船1小时或经港珠澳大桥前往；提前备好澳币/移动支付与证件。'},
  hn_sanya:{stay:'带5岁娃强烈推荐「海棠湾（亚特兰蒂斯/水稻恐龙园）+ 亚龙湾（细白沙滩）」各住1-2晚；预算友好可选三亚湾椰梦长廊或大东海。',drive:'深圳直飞三亚凤凰机场约1.5小时；三亚各海湾分散，强烈建议机场租车自驾，儿童安全座椅提前向租车行预订。'},
  hn_haikou:{stay:'逛骑楼与云洞图书馆住龙华/滨海大道片区；想海边度假住西海岸假日海滩周边。',drive:'直飞美兰机场或环岛高铁串联东线（海口-文昌-琼海-万宁-陵水-三亚），环岛自驾超爽。'},
  hn_lswn:{stay:'陵水住清水湾海景公寓或海洋欢乐世界周边酒店；万宁强烈推荐石梅湾或神州半岛海景酒店/青皮林营地。',drive:'从三亚自驾向东约1-1.5小时即达陵水/万宁，沿海南环岛旅游公路开风景绝美。'},
  hn_wcqh:{stay:'看火箭住文昌龙楼镇淇水湾周边；琼海住博鳌镇海边民宿（近南海博物馆与海的故事）。',drive:'海口出发自驾约1小时到文昌，再向南1小时到琼海；火箭发射日需提前留意交通管制。'},
  hn_dzwest:{stay:'海花岛直接住1号岛欧堡酒店或岛上公寓，坐岛内小火车串乐园超方便；中部雨林住保亭七仙岭温泉酒店。',drive:'海口自驾走西线高速约1.5-2小时到海花岛，建议与千年古盐田、东坡书院连游。'},
  gx_gl:{stay:'桂林市区住两江四湖/东西巷周边步行逛景；阳朔强烈推荐住遇龙河/十里画廊畔田园民宿或轻奢营地（比西街安静太多！）。',drive:'深圳北高铁约3小时直达桂林北/阳朔站；阳朔遇龙河竹筏旺季早8点线上抢票，十里画廊租带儿童座椅小电驴最惬意。'},
  gx_bh:{stay:'市区住银滩或侨港附近（吃糖水逛海滩方便）；涠洲岛推荐住滴水丹屏/石螺口海景民宿或拎包海边营地。',drive:'深圳高铁至北海站约4.5-5小时；去涠洲岛船票+上岛票务必提前在“来游吧”公众号预订，易晕船选大船中下层。'},
  gx_nn:{stay:'住青秀区民族大道/东盟商务区地铁沿线，去青秀山、广西博物馆、方特东盟神画都很近。',drive:'深圳高铁约3.5-4小时直达南宁东站；市内地铁四通八达，夜市打车省去找车位。'},
  gx_cz:{stay:'强烈建议住明仕田园或德天瀑布旁田园度假酒店/星空营地，早8点顺光入德天瀑布人少景绝！',drive:'高铁至南宁东或崇左南后租车自驾最方便；中越边境出行带好全家身份证件。'},
  gx_lz:{stay:'住五星街/窑埠古镇/柳江畔，步行坐3元水上公交、逛工业博物馆和青云菜市超顺路。',drive:'高铁直达柳州站；市内景点非常集中，打车或租小电驴轻松逛遍。'},
  gx_fq:{stay:'防城港住江山半岛白浪滩海景房或东兴口岸周边；钦州看海豚住三娘湾海边渔家民宿。',drive:'高铁至防城港北/东兴市站后自驾游海岸线；去三娘湾出海看海豚选晴天上午概率最高。'},
  gx_hwbs:{stay:'黄姚古镇强烈推荐住古镇内特色客栈（清晨几乎包场拍照）；百色靖西住鹅泉或旧州周边；巴马住甲篆长寿村营地/民宿。',drive:'深圳高铁仅2.5小时直达贺州站，是极佳的周末跨省古镇线！'}
};

function haversine(lat1,lng1,lat2,lng2){
  var R=6371,p1=lat1*Math.PI/180,p2=lat2*Math.PI/180,dp=(lat2-lat1)*Math.PI/180,dl=(lng2-lng1)*Math.PI/180;
  var a=Math.sin(dp/2)*Math.sin(dp/2)+Math.cos(p1)*Math.cos(p2)*Math.sin(dl/2)*Math.sin(dl/2);
  return 2*R*Math.asin(Math.sqrt(a));
}
function amapUrl(lat,lng,name){
  return 'https://uri.amap.com/marker?position='+lng+','+lat+'&name='+encodeURIComponent(name||'目的地');
}
function spotImgUrl(s){
  if(!s)return '';
  if(s.img)return 'citywalk-assets/img/'+s.img+'?v=3';
  if(s._camp)return 'citywalk-assets/img/gd/'+s.id+'.webp?v=3';
  if(s._sz)return 'citywalk-assets/img/'+s.id+'.webp?v=3';
  return 'citywalk-assets/img/gd/'+s.id+'.webp?v=3';
}
function wmoInfo(code){
  code=Number(code);
  if(code===0)return {ico:'☀️',txt:'晴朗',mode:'sunny'};
  if(code>=1&&code<=3)return {ico:'⛅',txt:'多云舒适',mode:'breeze'};
  if(code===45||code===48)return {ico:'🌫️',txt:'轻雾',mode:'breeze'};
  if((code>=51&&code<=67)||(code>=80&&code<=82))return {ico:'🌧️',txt:'有雨',mode:'rain'};
  if(code>=95)return {ico:'⛈️',txt:'雷阵雨',mode:'rain'};
  return {ico:'🌤️',txt:'多云',mode:'sunny'};
}
function inferMode(code, tmax, rainProb){
  var w=wmoInfo(code);
  if(w.mode==='rain'||(rainProb!=null&&rainProb>=55))return 'rain';
  if(tmax!=null&&tmax>=31)return 'hot';
  if(w.mode==='breeze'||(tmax!=null&&tmax<=25))return 'breeze';
  return 'sunny';
}
function toast(msg){
  var t=$('tpToast');
  if(!t){t=document.createElement('div');t.id='tpToast';t.className='tp-toast';document.body.appendChild(t)}
  t.textContent=msg;t.classList.add('on');
  clearTimeout(t._tm);t._tm=setTimeout(function(){t.classList.remove('on')},2200);
}

/* 加载城市数据辅助 */
function getCityList(){
  var list=[{id:'sz',name:'深圳市',short:'深圳',c:[22.5431,114.0579],region:'prd'}];
  var idx=window.CWGD_INDEX;
  if(idx&&idx.cities){
    idx.cities.forEach(function(c){list.push(c)});
  }
  return list;
}
function ensureCitySpots(cid, cb){
  if(cid==='sz'){
    var arr=[];
    ((window.CW&&window.CW.SZ)||[]).forEach(function(d){
      (d.spots||[]).forEach(function(s){
        arr.push(Object.assign({},s,{_sz:true,_cid:'sz',_did:d.id,_dname:d.name,_cname:'深圳'}));
      });
    });
    return cb(arr);
  }
  if(window.CWGD_CITY&&window.CWGD_CITY[cid]){
    return cb(flattenCity(window.CWGD_CITY[cid]));
  }
  var sc=document.createElement('script');
  sc.src='citywalk-assets/gd/cities/'+cid+'.js?v=3';
  sc.onload=function(){cb(window.CWGD_CITY&&window.CWGD_CITY[cid]?flattenCity(window.CWGD_CITY[cid]):[])};
  sc.onerror=function(){cb([])};
  document.head.appendChild(sc);
}
function flattenCity(c){
  var arr=[];
  (c.districts||[]).forEach(function(d){
    (d.spots||[]).forEach(function(s){
      arr.push(Object.assign({},s,{_cid:c.id,_did:d.id,_dname:d.name,_cname:c.short||c.name}));
    });
  });
  return arr;
}
function getCampSpots(){
  return ((window.CWCAMP&&window.CWCAMP.SPOTS)||[]).map(function(s){
    return Object.assign({},s,{_camp:true,_cid:s.cid,_cname:s.city,img:'gd/'+s.id+'.webp',cat:'camp',catL:'过夜露营'});
  });
}

/* 拉取 Open-Meteo 实时与未来7天天气 */
function fetchWeather(lat,lng,cb){
  state.wxLoading=true;
  var url='https://api.open-meteo.com/v1/forecast?latitude='+lat.toFixed(4)+'&longitude='+lng.toFixed(4)+
    '&current=temperature_2m,relative_humidity_2m,weather_code,wind_speed_10m'+
    '&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max'+
    '&timezone=Asia%2FShanghai&forecast_days=7';
  var done=false;
  var timer=setTimeout(function(){if(!done){done=true;state.wxLoading=false;cb(null)}},6500);
  fetch(url).then(function(r){return r.json()}).then(function(d){
    if(done)return; done=true; clearTimeout(timer); state.wxLoading=false;
    if(d&&d.current&&d.daily){
      state.wxData=d;
      if(!state.wxManual){
        var idx=state.wxDayIdx||0;
        var code=idx===0?d.current.weather_code:d.daily.weather_code[idx];
        var tmax=d.daily.temperature_2m_max[idx];
        var rp=d.daily.precipitation_probability_max[idx];
        state.wxMode=inferMode(code,tmax,rp);
      }
      cb(d);
    }else cb(null);
  }).catch(function(){
    if(done)return; done=true; clearTimeout(timer); state.wxLoading=false; cb(null);
  });
}

/* 天气+距离智能评分 */
function scoreSpot(s, mode, refPos){
  var score=50;
  var reasons=[];
  var txt=(s.name+' '+(s.catL||'')+' '+(s.play||'')+' '+(s.tags?s.tags.join(' '):'')).toLowerCase();
  var isIndoor=!!s.indoor||/博物馆|科技馆|图书馆|水族馆|海洋馆|室内|展馆|奇幻工场/.test(txt);
  var isWater=/水世界|水乐园|海滩|沙滩|泳池|瀑布|溪|漂流|赶海|温泉|海岛|湾/.test(txt);
  var isCamp=!!s._camp;
  var isNature=/公园|草坪|海滩|古镇|古村|梯田|山|湿地|动物园|牧场|灯塔/.test(txt);

  if(mode==='rain'){
    if(isIndoor){score+=42;reasons.push('☔ 雨天室内优选，不怕淋湿');}
    else if(isCamp&&/房车|木屋/.test(s.level||'')){score+=10;reasons.push('🏠 雨天可选房车/木屋过夜');}
    else if(isCamp){score-=30;reasons.push('⚠️ 雨天不建议帐篷露营');}
    else{score-=12;reasons.push('建议雨停后出行');}
  }else if(mode==='hot'){
    if(isIndoor){score+=30;reasons.push('❄️ 室内冷气足避暑遛娃');}
    if(isWater){score+=32;reasons.push('💦 玩水/海风/溪谷清凉消暑');}
    if(isCamp&&/溪边|竹海|避暑|山/.test(txt)){score+=24;reasons.push('🌲 山谷溪边露营夜里凉爽');}
    if(!reasons.length)reasons.push('建议傍晚4点后出行防晒');
  }else if(mode==='breeze'){
    if(isCamp){score+=36;reasons.push('⛺ 微风凉爽，新手过夜露营绝佳！');}
    else if(isNature||isWater){score+=28;reasons.push('🌬️ 微风舒适，户外放电超赞');}
    else{score+=14;reasons.push('🌤️ 舒适天气轻松打卡');}
  }else{
    if(isNature||isWater){score+=30;reasons.push('☀️ 晴天出片，带娃尽情跑跳');}
    if(isCamp){score+=26;reasons.push('⛺ 晴朗夜空适合露营观星');}
    if(isIndoor){score+=10;reasons.push('午间可作防晒备选');}
  }

  var dist=null;
  if(refPos&&s.lat!=null&&s.lng!=null){
    dist=haversine(refPos.lat,refPos.lng,Number(s.lat),Number(s.lng));
    if(dist<15)score+=18;
    else if(dist<50)score+=12;
    else if(dist<120)score+=6;
    else if(dist>350)score-=10;
  }
  return {score:score, reason:reasons[0]||'亲子精选好去处', dist:dist, isIndoor:isIndoor, isWater:isWater};
}

/* 跳转到原地图景点 */
function jumpToSpot(s){
  closeOverlay();
  if(s._camp){
    openOverlay('plan',{cid:s._cid||'sz',style:'camping',campId:s.id});
    return;
  }
  if(s._sz){
    $('gdlayer').classList.remove('on');
    $('citylayer').classList.remove('on');
    if(window.__cw&&window.__cw.go)window.__cw.go(s._did,null);
    setTimeout(function(){if(window.CWMAP)window.CWMAP.select(s.id)},450);
    return;
  }
  if(window.CWGD&&s._cid){
    window.CWGD.openCity(s._cid,function(){
      $('citylayer').classList.remove('on');
      if(window.__cw&&window.__cw.go)window.__cw.go(s._did,null);
      var tries=0;(function wait(){
        if(window.CWMAP&&CWMAP.dbg().map){if(CWMAP.mode()==='list')CWMAP.setMode('map');CWMAP.select(s.id);return}
        if(++tries<35)setTimeout(wait,140);
      })();
    });
  }
}

/* =============== 渲染 Tab 1：实时天气智能推荐 =============== */
function renderWxTab(){
  var body=$('tpBody');
  var cities=getCityList();
  var opts=cities.map(function(c){
    return '<option value="'+esc(c.id)+'"'+(state.cid===c.id?' selected':'')+'>'+esc(c.name)+'</option>';
  }).join('');

  var wxHtml='';
  if(state.wxLoading){
    wxHtml='<div class="tp-wx-now"><div>⏳ 正在拉取当地实时与未来7天天气…</div></div>';
  }else if(state.wxData&&state.wxData.current){
    var cur=state.wxData.current, daily=state.wxData.daily;
    var cw=wmoInfo(cur.weather_code);
    wxHtml='<div class="tp-wx-now">'+
      '<div><div class="tp-wx-temp">'+cw.ico+' '+Math.round(cur.temperature_2m)+'℃ <span style="font-size:15px;font-weight:700;color:#4f3a23">'+cw.txt+'</span></div>'+
      '<div class="tp-wx-meta">📍 '+esc(state.pos.label)+' · 湿度 '+cur.relative_humidity_2m+'% · 风速 '+Math.round(cur.wind_speed_10m)+' km/h</div></div>'+
      '<button class="tp-btn primary" id="tpToPlanBtn">📕 按此天气生成攻略 ›</button></div>';
    wxHtml+='<div class="tp-wx-days">';
    for(var i=0;i<Math.min(7,(daily.time||[]).length);i++){
      var dw=wmoInfo(daily.weather_code[i]);
      var dt=daily.time[i].slice(5);
      var lbl=i===0?'今天':(i===1?'明天':dt);
      var rp=daily.precipitation_probability_max[i]||0;
      wxHtml+='<div class="tp-day'+(state.wxDayIdx===i?' on':'')+'" data-day="'+i+'"><b>'+lbl+'</b><span class="ico">'+dw.ico+'</span><div>'+Math.round(daily.temperature_2m_min[i])+'~'+Math.round(daily.temperature_2m_max[i])+'℃</div><small>雨'+rp+'%</small></div>';
    }
    wxHtml+='</div>';
  }else{
    wxHtml='<div class="tp-wx-now"><div>🌤️ 实时天气接口暂未响应，可直接点下方 4 种天气模式智能推荐！</div><button class="tp-btn primary" id="tpToPlanBtn">📕 生成攻略 ›</button></div>';
  }

  var modeBtns=Object.keys(WX_MODES).map(function(k){
    var m=WX_MODES[k];
    return '<button class="tp-pill'+(state.wxMode===k?' on':'')+'" data-wmode="'+k+'">'+m.ico+' '+m.label+'</button>';
  }).join('');

  body.innerHTML=
    '<div class="tp-box">'+
      '<div class="tp-row" style="justify-content:space-between">'+
        '<div class="tp-row">'+
          '<button class="tp-btn primary" id="tpGeoBtn">📍 获取实时位置</button>'+
          '<select class="tp-select" id="tpCitySel" aria-label="选择城市">'+opts+'</select>'+
        '</div>'+
        '<span style="font-size:12px;color:#7a6040">仅浏览器本地计算距离，不上传位置</span>'+
      '</div>'+
      wxHtml+
      '<div class="tp-row" style="margin-top:8px"><span style="font-size:12.5px;font-weight:700;color:#6e5435">天气模式：</span>'+modeBtns+'</div>'+
      '<div style="font-size:12.5px;color:#5b4120;margin-top:6px">💡 '+WX_MODES[state.wxMode].desc+'</div>'+
    '</div>'+
    '<div id="tpRecList"><div class="tp-box">正在根据位置与天气匹配精选地点…</div></div>';

  $('tpGeoBtn').onclick=requestGeo;
  $('tpCitySel').onchange=function(){
    state.cid=this.value;
    var c=getCityList().filter(function(x){return x.id===state.cid})[0];
    if(c&&c.c){state.pos={lat:c.c[0],lng:c.c[1],label:c.name,isGeo:false}}
    state.wxManual=false;state.wxDayIdx=0;
    fetchWeather(state.pos.lat,state.pos.lng,function(){renderWxTab()});
    renderWxTab();
  };
  var toPlan=$('tpToPlanBtn');
  if(toPlan)toPlan.onclick=function(){state.tab='plan';renderActiveTab()};
  [].forEach.call(body.querySelectorAll('.tp-day'),function(el){
    el.onclick=function(){
      var idx=Number(el.getAttribute('data-day'));
      state.wxDayIdx=idx; state.wxManual=false;
      if(state.wxData&&state.wxData.daily){
        var d=state.wxData.daily;
        state.wxMode=inferMode(d.weather_code[idx],d.temperature_2m_max[idx],d.precipitation_probability_max[idx]);
      }
      renderWxTab();
    };
  });
  [].forEach.call(body.querySelectorAll('[data-wmode]'),function(el){
    el.onclick=function(){state.wxMode=el.getAttribute('data-wmode');state.wxManual=true;renderWxTab()};
  });

  ensureCitySpots(state.cid,function(spots){
    var camps=getCampSpots().filter(function(c){
      if(state.pos.isGeo)return haversine(state.pos.lat,state.pos.lng,c.lat,c.lng)<160;
      return c._cid===state.cid||(state.cid==='sz'&&c.area==='sz_near');
    });
    var pool=spots.concat(camps);
    var ranked=pool.map(function(s){
      var sc=scoreSpot(s,state.wxMode,state.pos);
      return {s:s,score:sc.score,reason:sc.reason,dist:sc.dist};
    }).sort(function(a,b){return b.score-a.score}).slice(0,12);

    var wrap=$('tpRecList');
    if(!wrap)return;
    wrap.innerHTML='<div style="font-weight:800;font-size:14.5px;margin:4px 0 8px;color:#8f1626">✨ 为你智能推荐（Top '+ranked.length+' · '+WX_MODES[state.wxMode].ico+' '+WX_MODES[state.wxMode].label+'）</div>'+
      '<div class="tp-grid">'+ranked.map(function(item,idx){
        var s=item.s;
        var dTxt=item.dist!=null?('约 '+Math.round(item.dist*1.25)+' km'):(s.h?('约 '+Math.round(s.h.km)+' km'):'');
        return '<div class="tp-card">'+
          '<div class="tp-cimg"><img src="'+esc(spotImgUrl(s))+'" loading="lazy" alt="'+esc(s.name)+'" onerror="this.style.opacity=0">'+
          '<span class="tp-cbadge">'+(s._camp?'⛺ 新手露营':esc(s.catL||'精选'))+'</span>'+
          (dTxt?'<span class="tp-cdist">📍 '+dTxt+'</span>':'')+'</div>'+
          '<div class="tp-cbody">'+
            '<div class="tp-cname">'+esc(s.name)+'</div>'+
            '<div class="tp-creason">'+esc(item.reason)+'</div>'+
            '<div class="tp-cplay">'+esc(s.play||'')+'</div>'+
            '<div class="tp-cact">'+
              '<button class="tp-mini pri" data-jump="'+idx+'">'+(s._camp?'📕 露营攻略':'🗺 查看详情')+'</button>'+
              '<a class="tp-mini" href="'+amapUrl(s.lat,s.lng,s.name)+'" target="_blank" rel="noopener">🧭 导航</a>'+
            '</div>'+
          '</div></div>';
      }).join('')+'</div>';
    [].forEach.call(wrap.querySelectorAll('[data-jump]'),function(b){
      b.onclick=function(){jumpToSpot(ranked[Number(b.getAttribute('data-jump'))].s)};
    });
  });
}

function requestGeo(){
  if(!navigator.geolocation){toast('当前浏览器不支持定位，请直接下拉选城');return}
  toast('📍 正在获取实时位置…');
  navigator.geolocation.getCurrentPosition(function(p){
    var lat=p.coords.latitude, lng=p.coords.longitude;
    // 找到最近城市片区
    var cities=getCityList();
    var best=cities[0], bestD=99999;
    cities.forEach(function(c){
      if(!c.c)return;
      var d=haversine(lat,lng,c.c[0],c.c[1]);
      if(d<bestD){bestD=d;best=c}
    });
    state.cid=best.id;
    state.pos={lat:lat,lng:lng,label:'实时定位（近'+best.short+'）',isGeo:true};
    state.wxManual=false;state.wxDayIdx=0;
    toast('✅ 已定位至 '+best.short+' 周边');
    fetchWeather(lat,lng,function(){if(state.tab==='wx')renderWxTab();else if(state.tab==='plan')renderPlanTab()});
    if(state.tab==='wx')renderWxTab();
  },function(){
    toast('未获得定位权限，已为您保留手动选城模式');
  },{enableHighAccuracy:false,timeout:7000,maximumAge:300000});
}

/* =============== 渲染 Tab 2：小红书风格几天几夜攻略生成器 =============== */
function renderPlanTab(){
  var body=$('tpBody');
  var cities=getCityList();
  var opts=cities.map(function(c){
    return '<option value="'+esc(c.id)+'"'+(state.cid===c.id?' selected':'')+'>'+esc(c.name)+'</option>';
  }).join('');

  var dayBtns=[1,2,3,4].map(function(d){
    var l=d===1?'1天当日往返':(d+'天'+(d-1)+'夜');
    return '<button class="tp-pill'+(state.planDays===d?' on':'')+'" data-pday="'+d+'">'+l+'</button>';
  }).join('');

  var styleList=[
    {k:'classic',l:'✨ 带娃综合经典'},
    {k:'camping',l:'⛺ 新手过夜露营'},
    {k:'beach',l:'🌊 看海玩沙'},
    {k:'culture',l:'🏮 人文美食慢逛'}
  ];
  var styleBtns=styleList.map(function(x){
    return '<button class="tp-pill'+(state.planStyle===x.k?' on':'')+'" data-pstyle="'+x.k+'">'+x.l+'</button>';
  }).join('');

  var wxBtns=Object.keys(WX_MODES).map(function(k){
    var m=WX_MODES[k];
    return '<button class="tp-pill'+(state.wxMode===k?' on':'')+'" data-pwmode="'+k+'">'+m.ico+' '+m.short+'</button>';
  }).join('');

  body.innerHTML=
    '<div class="tp-box">'+
      '<div class="tp-row" style="margin-bottom:8px"><b style="font-size:13px">📍 目的地：</b><select class="tp-select" id="tpPlanCity">'+opts+'</select>'+
      '<button class="tp-btn" id="tpCopyBtn" style="margin-left:auto">📋 一键复制小红书攻略</button></div>'+
      '<div class="tp-row" style="margin-bottom:7px"><b style="font-size:13px">📅 天数：</b>'+dayBtns+'</div>'+
      '<div class="tp-row" style="margin-bottom:7px"><b style="font-size:13px">🌤️ 游玩天气：</b>'+wxBtns+'</div>'+
      '<div class="tp-row"><b style="font-size:13px">🎯 玩法风格：</b>'+styleBtns+'</div>'+
    '</div>'+
    '<div id="tpPlanOut"><div class="tp-box">正在为你智能编排小红书风格亲子攻略…</div></div>';

  $('tpPlanCity').onchange=function(){state.cid=this.value;state.focusCampId=null;renderPlanTab()};
  [].forEach.call(body.querySelectorAll('[data-pday]'),function(b){
    b.onclick=function(){state.planDays=Number(b.getAttribute('data-pday'));renderPlanTab()};
  });
  [].forEach.call(body.querySelectorAll('[data-pstyle]'),function(b){
    b.onclick=function(){state.planStyle=b.getAttribute('data-pstyle');if(state.planStyle==='camping'&&state.planDays===1)state.planDays=2;renderPlanTab()};
  });
  [].forEach.call(body.querySelectorAll('[data-pwmode]'),function(b){
    b.onclick=function(){state.wxMode=b.getAttribute('data-pwmode');state.wxManual=true;renderPlanTab()};
  });
  $('tpCopyBtn').onclick=copyXhsPlan;

  ensureCitySpots(state.cid,function(spots){
    buildXhsPlan(spots);
  });
}

function buildXhsPlan(spots){
  var out=$('tpPlanOut'); if(!out)return;
  var cityObj=getCityList().filter(function(c){return c.id===state.cid})[0]||{name:'深圳',short:'深圳'};
  var days=state.planDays, style=state.planStyle, mode=state.wxMode;
  var camps=getCampSpots();
  var focusCamp=state.focusCampId?camps.filter(function(c){return c.id===state.focusCampId})[0]:null;
  if(!focusCamp&&style==='camping'){
    var matchCamps=camps.filter(function(c){return c._cid===state.cid});
    if(!matchCamps.length&&state.cid==='sz')matchCamps=camps.filter(function(c){return c.area==='sz_near'});
    if(!matchCamps.length&&cityObj.c){
      matchCamps=camps.slice().sort(function(a,b){return haversine(cityObj.c[0],cityObj.c[1],a.lat,a.lng)-haversine(cityObj.c[0],cityObj.c[1],b.lat,b.lng)});
    }
    focusCamp=matchCamps[0]||camps[0];
  }

  // 按风格+天气给景点排序
  var ranked=spots.map(function(s){
    var sc=scoreSpot(s,mode,focusCamp?{lat:focusCamp.lat,lng:focusCamp.lng}:null);
    var bonus=0;
    var txt=(s.name+' '+(s.catL||'')+' '+(s.play||'')).toLowerCase();
    if(style==='beach'&&/海|滩|岛|湾|赶海|水世界|灯塔/.test(txt))bonus+=35;
    if(style==='culture'&&/老街|古镇|古村|博物馆|书院|骑楼|美食|夜市|孔庙|非遗/.test(txt))bonus+=35;
    if(style==='camping'&&focusCamp&&s.lat!=null){
      var dCamp=haversine(focusCamp.lat,focusCamp.lng,s.lat,s.lng);
      bonus+=Math.max(0,30-dCamp*0.5);
    }
    return {s:s,score:sc.score+bonus,reason:sc.reason};
  }).sort(function(a,b){return b.score-a.score});

  // 按地理分区聚合，避免每天东奔西跑
  var byDist={};
  ranked.forEach(function(item){
    var k=item.s._did||'d0';
    (byDist[k]=byDist[k]||[]).push(item.s);
  });
  var distKeys=Object.keys(byDist).sort(function(a,b){return byDist[b].length-byDist[a].length});
  var used={};
  function takeNear(anchor, n, preferKey){
    var res=[];
    var cand=[];
    if(preferKey&&byDist[preferKey])cand=cand.concat(byDist[preferKey]);
    cand=cand.concat(ranked.map(function(x){return x.s}));
    if(anchor&&anchor.lat!=null){
      cand=cand.slice().sort(function(a,b){
        var da=(a.lat!=null)?haversine(anchor.lat,anchor.lng,a.lat,a.lng):999;
        var db=(b.lat!=null)?haversine(anchor.lat,anchor.lng,b.lat,b.lng):999;
        return da-db;
      });
    }
    for(var i=0;i<cand.length&&res.length<n;i++){
      if(!used[cand[i].id]){used[cand[i].id]=1;res.push(cand[i])}
    }
    return res;
  }

  var planDaysArr=[];
  for(var d=1;d<=days;d++){
    var items=[];
    if(style==='camping'&&d===1&&focusCamp){
      var pre=takeNear(focusCamp,1);
      if(pre[0])items.push({time:'10:00 上午顺路玩',spot:pre[0],note:'先带 Lucas 轻松打卡周边景点，午饭后不赶路'});
      items.push({time:'15:00 入营搭帐/办入住',spot:focusCamp,note:'避开正午暴晒！'+focusCamp.level+'（'+focusCamp.facilities.slice(0,3).join(' · ')+'）'});
      items.push({time:'17:30 日落野餐 + 星空夜话',spot:focusCamp,note:mode==='rain'?'☔ 下雨天建议住营地木屋/房车，在天幕下听雨喝热饮':'吹晚风煮简餐、打手电筒夜观小昆虫，21:00 前陪 Lucas 钻睡袋'});
    }else if(style==='camping'&&d===2&&focusCamp){
      var post=takeNear(focusCamp,2);
      items.push({time:'08:30 营地早餐 & 轻松拔营',spot:focusCamp,note:'在晨光里吃早餐收拾装备，记得无痕露营带走垃圾哦！'});
      if(post[0])items.push({time:'11:00 周边深度打卡',spot:post[0],note:post[0].play});
      if(post[1])items.push({time:'14:30 午后慢逛返程',spot:post[1],note:post[1].play});
    }else{
      var dk=distKeys[(d-1)%Math.max(1,distKeys.length)];
      var seed=takeNear(null,1,dk)[0];
      var rest=seed?takeNear(seed,2,dk):[];
      var daySpots=(seed?[seed]:[]).concat(rest);
      var slots=['09:30 上午活力出发','13:30 午后轻松游玩','17:00 傍晚看日落/逛吃'];
      if(mode==='hot')slots=['09:00 趁凉快上午玩','13:30 正午室内/树荫避暑','17:00 傍晚吹风玩水逛吃'];
      if(mode==='rain')slots=['10:00 室内场馆慢慢逛','14:00 雨天室内遛娃续摊','17:30 暖呼呼地道美食'];
      daySpots.forEach(function(sp,idx){
        items.push({time:slots[idx]||'自由安排',spot:sp,note:sp.play});
      });
    }
    planDaysArr.push({day:d,items:items});
  }

  // 标题与标签
  var dayLabel=days===1?'1天当日往返':(days+'天'+(days-1)+'夜');
  var styleTitle={classic:'带5岁娃不累妈神仙攻略',camping:'新手第一次带娃过夜露营全攻略',beach:'带娃看海挖沙追日落攻略',culture:'带娃人文古街美食慢逛攻略'}[style];
  var title='🔥 '+cityObj.short+dayLabel+'｜'+styleTitle+'（'+WX_MODES[mode].ico+WX_MODES[mode].short+'版）';
  var tags='#带娃去哪玩 #'+cityObj.short+'亲子游 #'+dayLabel+'攻略 '+(style==='camping'?'#新手过夜露营 #亲子露营 ':'')+'#5岁男孩遛娃 #周末去哪儿';

  var adv=DEST_ADVICE[state.cid]||{
    stay:'优先选城区核心商圈或景区旁带儿童设施的亲子酒店/民宿；过夜露营首选带24h热水淋浴与营位通电的正规营地。',
    drive:'建议高铁+当地租车或全家自驾，带5岁娃车程超过2小时记得准备绘本、零食与儿童安全座椅。'
  };

  var packList=[
    '证件与基础：身份证/户口本、医保卡、常用退烧贴与创可贴、湿巾纸巾。',
    '5岁娃放电神器：挖沙工具/泡泡机/绘本2本、替换衣物2套。'
  ];
  if(mode==='rain')packList.push('☔ 雨天必备：儿童轻便雨衣、防滑雨鞋/凉鞋、备用干袜子、折叠伞。');
  else if(mode==='hot')packList.push('🔥 防暑必备：儿童防晒霜、冰袖/宽檐遮阳帽、便携小风扇、泳衣溯溪鞋、电解质水。');
  else packList.push('🌤️ 舒适穿搭：洋葱式叠穿（短袖+薄防风外套）、运动鞋、墨镜与防晒帽。');
  if(style==='camping')packList.push('⛺ 新手过夜露营：娃熟悉的安抚小毯子/玩偶、长袖睡衣+厚袜子（防半夜着凉）、儿童头灯、强效驱蚊液、垃圾袋。');

  // 渲染 HTML
  var html='<div class="tp-xhs-head">'+
    '<h3 class="tp-xhs-title">'+esc(title)+'</h3>'+
    '<div class="tp-xhs-tags">'+esc(tags)+'</div>'+
    '<div class="tp-xhs-warn">'+WX_MODES[mode].ico+' <b>天气穿衣与避坑：</b>'+esc(WX_MODES[mode].desc)+'</div>'+
  '</div>';

  planDaysArr.forEach(function(dayObj){
    html+='<div class="tp-daycard"><h4 class="tp-dayh">📌 Day '+dayObj.day+' 行程安排</h4>';
    dayObj.items.forEach(function(st){
      var sp=st.spot;
      html+='<div class="tp-stop">'+
        '<img src="'+esc(spotImgUrl(sp))+'" loading="lazy" alt="'+esc(sp.name)+'" onerror="this.style.opacity=0">'+
        '<div class="tp-stop-b">'+
          '<div class="tp-stop-t">'+esc(st.time)+'</div>'+
          '<div class="tp-stop-n">'+esc(sp.name)+'</div>'+
          '<div class="tp-stop-p">'+esc(st.note||sp.play||'')+'</div>'+
          '<a class="tp-mini" style="display:inline-block;flex:none;padding:3px 10px" href="'+amapUrl(sp.lat,sp.lng,sp.name)+'" target="_blank" rel="noopener">🧭 高德导航</a>'+
        '</div></div>';
    });
    html+='</div>';
  });

  html+='<div class="tp-adv-grid">'+
    '<div class="tp-adv"><h4>🏨 住宿建议</h4><p style="margin:0">'+esc(adv.stay)+(focusCamp?'<br><br>⛺ <b>本次推荐营地：</b>'+esc(focusCamp.name)+'（'+esc(focusCamp.level)+' · '+esc(focusCamp.cost)+'）。'+esc(focusCamp.tips):'')+'</p></div>'+
    '<div class="tp-adv"><h4>🚗 出行与交通建议</h4><p style="margin:0">'+esc(adv.drive)+'</p></div>'+
    '<div class="tp-adv"><h4>🎒 随行装备与避坑清单</h4><ul>'+packList.map(function(x){return '<li>'+esc(x)+'</li>'}).join('')+'</ul></div>'+
  '</div>';

  out.innerHTML=html;

  // 生成可一键复制的小红书纯文本
  var lines=[title,tags,'','💡 天气提醒：'+WX_MODES[mode].desc,''];
  planDaysArr.forEach(function(dayObj){
    lines.push('【Day '+dayObj.day+'】');
    dayObj.items.forEach(function(st){
      lines.push('• '+st.time+'｜'+st.spot.name);
      if(st.note)lines.push('  '+st.note);
    });
    lines.push('');
  });
  lines.push('🏨 住宿建议：'+adv.stay);
  if(focusCamp)lines.push('⛺ 推荐营地：'+focusCamp.name+'（'+focusCamp.level+'，'+focusCamp.cost+'）');
  lines.push('🚗 出行建议：'+adv.drive);
  lines.push('🎒 装备清单：');
  packList.forEach(function(x){lines.push('- '+x)});
  state.lastXhsText=lines.join('\n');
}

function copyXhsPlan(){
  var txt=state.lastXhsText||'';
  if(!txt){toast('请先等待攻略生成');return}
  if(navigator.clipboard&&navigator.clipboard.writeText){
    navigator.clipboard.writeText(txt).then(function(){toast('✅ 已复制小红书攻略到剪贴板！')},function(){fallbackCopy(txt)});
  }else fallbackCopy(txt);
}
function fallbackCopy(txt){
  var ta=document.createElement('textarea');
  ta.value=txt;ta.style.position='fixed';ta.style.opacity='0';
  document.body.appendChild(ta);ta.select();
  try{document.execCommand('copy');toast('✅ 已复制小红书攻略到剪贴板！')}catch(e){toast('复制失败，请手动选中复制')}
  ta.remove();
}

/* =============== 渲染 Tab 3：适合新手过夜露营专区 =============== */
function renderCampTab(){
  var body=$('tpBody');
  var guide=(window.CWCAMP&&window.CWCAMP.GUIDE)||{title:'新手过夜露营清单',sections:[]};
  var areas=[
    {k:'all',l:'全部 (37)'},
    {k:'sz_near',l:'深圳1.5h试水 (15)'},
    {k:'gd_more',l:'广东周边 (5)'},
    {k:'west_gd',l:'粤西湛茂 (6)'},
    {k:'hn_gx',l:'海南·广西 (11)'}
  ];
  var filters=[
    {k:'bag',l:'🎒 拎包入住'},
    {k:'car',l:'🚗 车到营位'},
    {k:'shower',l:'🚿 有热水淋浴'},
    {k:'sea',l:'🌊 看海观星'}
  ];

  var camps=getCampSpots().filter(function(c){
    if(state.campArea!=='all'&&c.area!==state.campArea)return false;
    if(state.campFilters.bag&&c.level.indexOf('拎包')<0&&c.level.indexOf('木屋')<0)return false;
    if(state.campFilters.car&&(c.facilities||[]).indexOf('车到营位')<0)return false;
    if(state.campFilters.shower&&(c.facilities||[]).indexOf('24h热水淋浴')<0)return false;
    if(state.campFilters.sea&&!(c.tags||[]).some(function(t){return /看海|观星/.test(t)}))return false;
    return true;
  });

  var guideHtml='<details class="tp-guide-det"><summary>📖 '+esc(guide.title)+'（点击展开/收起）</summary>'+
    (guide.sections||[]).map(function(sec){
      return '<div class="tp-guide-sec"><h5>'+esc(sec.h)+'</h5><ul>'+sec.items.map(function(i){return '<li>'+esc(i)+'</li>'}).join('')+'</ul></div>';
    }).join('')+'</details>';

  var areaHtml=areas.map(function(a){
    return '<button class="tp-pill green'+(state.campArea===a.k?' on':'')+'" data-carea="'+a.k+'">'+a.l+'</button>';
  }).join('');
  var filtHtml=filters.map(function(f){
    return '<button class="tp-pill'+(state.campFilters[f.k]?' on':'')+'" data-cfilt="'+f.k+'">'+f.l+'</button>';
  }).join('');

  var cardsHtml=camps.map(function(c){
    var dKm=state.pos?Math.round(haversine(state.pos.lat,state.pos.lng,c.lat,c.lng)*1.25):null;
    return '<div class="tp-card" data-campcard="'+esc(c.id)+'">'+
      '<div class="tp-cimg"><img src="'+esc(spotImgUrl(c))+'" loading="lazy" alt="'+esc(c.name)+'" onerror="this.style.opacity=0">'+
      '<span class="tp-cbadge">'+esc(c.level)+'</span>'+
      (dKm?'<span class="tp-cdist">📍 '+esc(c.city)+' · 约'+dKm+'km</span>':'')+'</div>'+
      '<div class="tp-cbody">'+
        '<div class="tp-cname">'+esc(c.name)+'</div>'+
        '<div class="tp-creason">🏕️ '+esc(c.surface)+' · '+esc(c.cost)+'</div>'+
        '<div class="tp-tags">'+(c.facilities||[]).map(function(f){return '<span class="tp-tag hi">'+esc(f)+'</span>'}).join('')+'</div>'+
        '<div class="tp-cplay">'+esc(c.play)+'</div>'+
        '<div style="font-size:11.5px;color:#8a5a18;background:#fff7e5;padding:5px 7px;border-radius:7px">💡 <b>带娃避坑：</b>'+esc(c.tips)+'</div>'+
        '<div class="tp-cact">'+
          '<button class="tp-mini grn" data-cplan="'+esc(c.id)+'">📕 2天1夜露营攻略</button>'+
          '<a class="tp-mini" href="'+amapUrl(c.lat,c.lng,c.name)+'" target="_blank" rel="noopener">🧭 导航</a>'+
        '</div>'+
      '</div></div>';
  }).join('');

  body.innerHTML=guideHtml+
    '<div class="tp-box">'+
      '<div class="tp-row" style="margin-bottom:7px"><b style="font-size:13px">🗺️ 区域：</b>'+areaHtml+'</div>'+
      '<div class="tp-row"><b style="font-size:13px">✅ 新手条件：</b>'+filtHtml+'<span style="margin-left:auto;font-size:12px;color:#6e5435">共 '+camps.length+' 处符合</span></div>'+
    '</div>'+
    (camps.length?'<div class="tp-grid">'+cardsHtml+'</div>':'<div class="tp-box">当前筛选条件下暂无营地，可取消部分条件试试～</div>');

  [].forEach.call(body.querySelectorAll('[data-carea]'),function(b){
    b.onclick=function(){state.campArea=b.getAttribute('data-carea');renderCampTab()};
  });
  [].forEach.call(body.querySelectorAll('[data-cfilt]'),function(b){
    b.onclick=function(){var k=b.getAttribute('data-cfilt');state.campFilters[k]=!state.campFilters[k];renderCampTab()};
  });
  [].forEach.call(body.querySelectorAll('[data-cplan]'),function(b){
    b.onclick=function(){
      var id=b.getAttribute('data-cplan');
      var camp=getCampSpots().filter(function(x){return x.id===id})[0];
      if(camp){
        state.cid=camp._cid||'sz';
        state.planDays=2;
        state.planStyle='camping';
        state.focusCampId=camp.id;
        state.tab='plan';
        renderActiveTab();
      }
    };
  });
}

/* =============== Overlay 生命周期与入口挂载 =============== */
function renderActiveTab(){
  [].forEach.call(document.querySelectorAll('.tp-tab'),function(t){
    t.classList.toggle('on',t.getAttribute('data-tptab')===state.tab);
  });
  if(state.tab==='wx')renderWxTab();
  else if(state.tab==='plan')renderPlanTab();
  else renderCampTab();
}

function openOverlay(tab, opts){
  opts=opts||{};
  if(tab)state.tab=tab;
  if(opts.cid)state.cid=opts.cid;
  if(opts.style)state.planStyle=opts.style;
  if(opts.days)state.planDays=opts.days;
  if(opts.campId!==undefined)state.focusCampId=opts.campId;
  var ov=$('tpOverlay');
  if(ov)ov.classList.add('on');
  if(window.CWGD&&window.CWGD.ensureIndex){
    window.CWGD.ensureIndex(function(){
      if(!state.wxData&&!state.wxLoading){
        fetchWeather(state.pos.lat,state.pos.lng,function(){if(state.tab==='wx')renderWxTab()});
      }
      renderActiveTab();
    });
  }else{
    renderActiveTab();
  }
}

function closeOverlay(){
  var ov=$('tpOverlay');
  if(ov)ov.classList.remove('on');
}

function mountUI(){
  if($('tpOverlay'))return;
  // 1. 深圳首页顶部入口按钮
  var world=$('world');
  if(world){
    var wbar=document.createElement('div');
    wbar.className='tp-entry-world';
    wbar.innerHTML='<button class="tp-btn primary" id="tpWorldWx">🌤️ 天气·攻略</button><button class="tp-btn camp" id="tpWorldCamp">⛺ 新手过夜露营</button>';
    world.appendChild(wbar);
    $('tpWorldWx').onclick=function(){openOverlay('wx')};
    $('tpWorldCamp').onclick=function(){openOverlay('camp')};
  }
  // 2. 华南总览页顶部入口按钮
  var gdHead=document.querySelector('#gdlayer .gd-head');
  if(gdHead){
    var gbar=document.createElement('div');
    gbar.className='tp-entry-gd';
    gbar.innerHTML='<button class="tp-btn primary" id="tpGdWx">🌤️ 天气·攻略</button><button class="tp-btn camp" id="tpGdCamp">⛺ 新手过夜露营</button>';
    gdHead.appendChild(gbar);
    $('tpGdWx').onclick=function(){openOverlay('wx')};
    $('tpGdCamp').onclick=function(){openOverlay('camp')};
  }
  // 3. 弹层 DOM
  var ov=document.createElement('div');
  ov.id='tpOverlay';
  ov.innerHTML='<div class="tp-sheet" role="dialog" aria-modal="true">'+
    '<div class="tp-head">'+
      '<div class="tp-tabs">'+
        '<button class="tp-tab on" data-tptab="wx">🌤️ 实时天气推荐</button>'+
        '<button class="tp-tab" data-tptab="plan">📕 小红书攻略生成</button>'+
        '<button class="tp-tab" data-tptab="camp">⛺ 新手过夜露营</button>'+
      '</div>'+
      '<button class="tp-close" id="tpCloseBtn" aria-label="关闭">✕</button>'+
    '</div>'+
    '<div class="tp-body" id="tpBody"></div>'+
  '</div>';
  document.body.appendChild(ov);
  $('tpCloseBtn').onclick=closeOverlay;
  ov.addEventListener('click',function(e){if(e.target===ov)closeOverlay()});
  document.addEventListener('keydown',function(e){if(e.key==='Escape'&&ov.classList.contains('on'))closeOverlay()});
  [].forEach.call(ov.querySelectorAll('.tp-tab'),function(b){
    b.onclick=function(){state.tab=b.getAttribute('data-tptab');renderActiveTab()};
  });
}

document.addEventListener('DOMContentLoaded',mountUI);
if(document.readyState!=='loading')mountUI();

window.CWTP={
  open:openOverlay,
  close:closeOverlay,
  planForCamp:function(campId){
    var c=getCampSpots().filter(function(x){return x.id===campId})[0];
    openOverlay('plan',{cid:(c&&c._cid)||'sz',style:'camping',days:2,campId:campId});
  }
};
})();
