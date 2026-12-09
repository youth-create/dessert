(() => {
  "use strict";
  const ui={
    drawer:"",mode:"globe",country:null,dessert:"",returnTo:"",
    pending:null,focus:null,scroll:Object.create(null),rooms:Object.create(null),room:"",
    night:false,cityLabels:true,autoSpin:true,place:null,placeQuery:""
  };
  try{ui.autoSpin=localStorage.getItem("atlas-globe-auto-spin")!=="off";}catch{}
  // Approximate city-centre coordinates for a deliberately small navigation index.
  const cities=[
    ["beijing","北京","Beijing","CHN",116.41,39.90],["tokyo","东京","Tokyo","JPN",139.69,35.68],
    ["paris","巴黎","Paris","FRA",2.35,48.86],["london","伦敦","London","GBR",-.13,51.51],
    ["cairo","开罗","Cairo","EGY",31.24,30.04],["new-york","纽约","New York","USA",-74.01,40.71],
    ["rome","罗马","Rome","ITA",12.50,41.90],["berlin","柏林","Berlin","DEU",13.41,52.52],
    ["vienna","维也纳","Vienna","AUT",16.37,48.21],["lisbon","里斯本","Lisbon","PRT",-9.14,38.72],
    ["bangkok","曼谷","Bangkok","THA",100.50,13.76],["seoul","首尔","Seoul","KOR",126.98,37.57],
    ["hanoi","河内","Hanoi","VNM",105.83,21.03],["new-delhi","新德里","New Delhi","IND",77.21,28.61],
    ["washington","华盛顿","Washington DC","USA",-77.04,38.91],["ottawa","渥太华","Ottawa","CAN",-75.70,45.42],
    ["mexico-city","墨西哥城","Mexico City","MEX",-99.13,19.43],["brasilia","巴西利亚","Brasília","BRA",-47.88,-15.79],
    ["lima","利马","Lima","PER",-77.04,-12.05],["buenos-aires","布宜诺斯艾利斯","Buenos Aires","ARG",-58.38,-34.60],
    ["bogota","波哥大","Bogotá","COL",-74.07,4.71],["pretoria","比勒陀利亚","Pretoria","ZAF",28.23,-25.75],
    ["rabat","拉巴特","Rabat","MAR",-6.85,34.02],["canberra","堪培拉","Canberra","AUS",149.13,-35.28],
    ["wellington","惠灵顿","Wellington","NZL",174.78,-41.29],
    ["shanghai","上海","Shanghai","CHN",121.47,31.23],["hong-kong","香港","Hong Kong","CHN",114.17,22.32],
    ["osaka","大阪","Osaka","JPN",135.50,34.69],["toronto","多伦多","Toronto","CAN",-79.38,43.65],
    ["sydney","悉尼","Sydney","AUS",151.21,-33.87],["rio","里约热内卢","Rio de Janeiro","BRA",-43.17,-22.91],
    ["cape-town","开普敦","Cape Town","ZAF",18.42,-33.93]
  ].map(([id,name,en,code,lon,lat])=>({key:"city:"+id,type:"city",name,en,code,lon,lat}));
  const countryAliases={GBR:"UK United Kingdom Britain England 英格兰",USA:"US United States America",CHN:"China PRC",JPN:"Japan",FRA:"France",ITA:"Italy",KOR:"South Korea Republic of Korea",DEU:"Germany",MEX:"Mexico",NZL:"New Zealand",BRA:"Brazil",AUS:"Australia",EGY:"Egypt",IND:"India",THA:"Thailand",CAN:"Canada",COL:"Colombia",ARG:"Argentina",ZAF:"South Africa",MAR:"Morocco",VNM:"Vietnam",AUT:"Austria",PRT:"Portugal",PER:"Peru"};
  const places=[...cities,...window.AtlasWorldGeography
    .filter(([, , ,lon,lat])=>Number.isFinite(lon)&&Number.isFinite(lat))
    .map(([code,name, ,lon,lat])=>({key:"country:"+code,type:"country",name:COUNTRY[code]?.[0]||name,en:countryAliases[code]||"",code,lon,lat}))];
  const placeByKey=new Map(places.map(place=>[place.key,place]));
  function selectedCountry(){
    return state.filters.country||(ui.country&&!COUNTRY[ui.country.id]?ui.country.id:"");
  }
  const panelNames={
    filters:["01 / FILTER","风味筛选","left"],
    details:["02 / ARCHIVE","甜品档案","right"],
    bridge:["03 / CONNECTIONS","跨文化风味桥接","bottom"],
    network:["04 / CO-OCCURRENCE","风味共现网络","right wide"],
    stats:["05 / REGISTER","统计概览","right compact"],
    places:["PLACE FINDER","查找地点","left"]
  };
  const icons={
    filter:'<path d="M4 7h16M4 12h16M4 17h16"/><circle cx="9" cy="7" r="2"/><circle cx="15" cy="12" r="2"/><circle cx="8" cy="17" r="2"/>',
    index:'<path d="M5 3h14v18l-7-4-7 4zM8 7h8m-8 4h8"/>',
    bridge:'<path d="M3 18h18M5 18v-5m14 5v-5M4 13c3 0 4-6 8-6s5 6 8 6M9 9v9m6-9v9"/>',
    network:'<path d="m6 8 11 2m-11-2 5 10m6-8-6 8"/><circle cx="5" cy="7" r="2.1"/><circle cx="18" cy="10" r="2.1"/><circle cx="11" cy="19" r="2.1"/>',
    map:'<path d="m3 5 6-2 6 2 6-2v16l-6 2-6-2-6 2zM9 3v16m6-14v16"/>',
    globe:'<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c5 5 5 13 0 18m0-18c-5 5-5 13 0 18"/>',
    stats:'<path d="M5 19V9m7 10V4m7 15v-6"/>',
    reset:'<path d="M5 8a8 8 0 1 1-.6 7M4 3v5h5"/>',
    plus:'<path d="M12 5v14M5 12h14"/>',
    minus:'<path d="M5 12h14"/>',
    close:'<path d="m6 6 12 12M18 6 6 18"/>',
    back:'<path d="m14 6-6 6 6 6m-6-6h12"/>',
    search:'<circle cx="10.5" cy="10.5" r="5.5"/><path d="m15 15 5 5"/>',
    city:'<path d="M12 3a6 6 0 0 0-6 6c0 4 6 10 6 10s6-6 6-10a6 6 0 0 0-6-6Z"/><circle cx="12" cy="9" r="1.7"/>',
    sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M19 5l-1.5 1.5m-11 11L5 19"/>',
    moon:'<path d="M20 15.5A8 8 0 0 1 8.5 4 8.7 8.7 0 1 0 20 15.5Z"/>',
    play:'<path d="m9 6 10 6-10 6z"/>',
    pause:'<path d="M9 5v14m6-14v14"/>'
  };
  function icon(name){
    return `<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.45" stroke-linecap="round" stroke-linejoin="round">${icons[name]}</svg>`;
  }
  function control(value,label,symbol,options={}){
    const {target="",active=false,quiet=false,action="imm-drawer",expanded,badge=""}=options;
    const attrs=typeof expanded==="boolean"?`aria-controls="globe-drawer" aria-expanded="${expanded}"`:`${["imm-mode","imm-net-volume","imm-night","imm-cities","imm-spin"].includes(action)?`aria-pressed="${active}"`:""}`;
    return `<button type="button" class="globe-button${quiet?" globe-icon":""}${active?" is-active":""}" data-spatial="${action}" data-value="${esc(value)}" data-globe-focus="${esc(target||action+":"+value)}" aria-label="${esc(label)}"${quiet?` title="${esc(label)}"`:""} ${attrs}>${icon(symbol)}${quiet?"":`<span>${esc(label)}</span>`}${badge?`<small>${esc(badge)}</small>`:""}</button>`;
  }
  function tabs(rows,capable,app){
    const filters=currentFilters().length;
    const showFlat=ui.mode==="map"||!capable;
    const showGlobe=!showFlat&&app.atlasMode!=="network";
    const button=(key,label,mark,badge="")=>control(key,label,mark,{active:ui.drawer===key,expanded:ui.drawer===key,badge});
    return `<div class="globe-ident"><span>THE GEOGRAPHICAL COLLECTION</span><h1>世界风味地球仪</h1></div>
      <div class="globe-status" aria-label="地球仪设置">
        ${showGlobe?control("spin",ui.autoSpin?"暂停自动旋转":"开启自动旋转",ui.autoSpin?"pause":"play",{action:"imm-spin",quiet:true,active:ui.autoSpin}):""}
        ${showGlobe?control("cities","城市标注","city",{action:"imm-cities",quiet:true,active:ui.cityLabels}):""}
        ${showGlobe?control("night","夜间视图",ui.night?"sun":"moon",{action:"imm-night",quiet:true,active:ui.night}):""}
        ${button("stats",`${rows.length} 款甜品 · ${countries(rows).length} 国`,"stats")}</div>
      <div class="globe-locator">${button("places","查找地点","search")}</div>
      ${ui.place?`<div class="globe-place-note" role="status"><strong>${esc(ui.place.name)}</strong><small>${ui.place.type==="city"?esc(COUNTRY[ui.place.code]?.[0]||ui.place.code):"已定位国家"}</small>
        <button type="button" class="drawer-text-button" data-spatial="imm-place-archive">当地甜品档案 ↗</button></div>`:""}
      <div class="globe-dock" aria-label="图鉴工具">
        ${button("filters","风味筛选","filter",filters?String(filters):"")}
        ${button("details","甜品档案","index")}
        ${button("bridge","风味桥接","bridge")}
        ${button("network","共现网络","network")}
        ${app.mode==="2d"&&!app.failed?control("globe","返回三维地球仪","globe",{action:"view-3d"}):""}
      </div>
      <div class="globe-camera" aria-label="视图操作">
        ${control("in","放大","plus",{action:"imm-camera",quiet:true})}
        ${control("out","缩小","minus",{action:"imm-camera",quiet:true})}
        ${control("reset","复位视角","reset",{action:"imm-camera",quiet:true})}
      </div>
      <p class="globe-hint">${showFlat?"拖动平移 · 滚轮缩放 · 点击国家查看档案":app.atlasMode==="network"?"拖动节点调整布局 · 拖动空白旋转 · 点击节点筛选":"拖动旋转 · 滚轮缩放 · 点击国家查看档案"}</p>`;
  }
  function placeMatches(value){
    const normalize=value=>searchText(value.trim()).replace(/[.·’'-]/g,"").replace(/\s+/g," ");
    const query=normalize(value);
    if(!query)return places.slice(0,6);
    const rank=place=>{
      const name=normalize(place.name),english=normalize(place.en);
      const aliases=english.split(/\s+/);
      if(name===query||aliases.includes(query)||english===query||place.code.toLowerCase()===query&&place.type==="country")return 0;
      if(name.startsWith(query)||aliases.some(part=>part.startsWith(query)))return 1;
      const country=place.type==="city"?COUNTRY[place.code]?.[0]||"":"";
      if(normalize(`${name} ${english} ${country}${name} ${place.code}`).includes(query))return 2;
      return Infinity;
    };
    return places.map(place=>({place,score:rank(place)})).filter(item=>Number.isFinite(item.score))
      .sort((a,b)=>a.score-b.score).slice(0,12).map(({place})=>place);
  }
  function resultList(matches){
    if(!matches.length)return `<p class="globe-place-empty">未找到地点。可以试试国家名或城市外文名。</p>`;
    return matches.map(place=>`<button type="button" class="globe-place-result" data-spatial="imm-place" data-value="${esc(place.key)}">
      ${icon(place.type==="city"?"city":"globe")} <span><strong>${esc(place.name)}</strong><small>${place.type==="city"?esc(COUNTRY[place.code]?.[0]||place.code):"国家 / 地区"}</small></span><span aria-hidden="true">↗</span></button>`).join("");
  }
  function placeContent(){
    const matches=placeMatches(ui.placeQuery);
    return `<form class="globe-place-form" role="search" aria-label="搜索国家与城市">
      <label for="globe-place-query">国家或城市名称</label>
      <div>${icon("search")}<input type="search" id="globe-place-query" data-globe-focus="place-query" value="${esc(ui.placeQuery)}" placeholder="例如：日本、巴黎、Tokyo" autocomplete="off"></div>
      <p class="drawer-help">收录 ${cities.length} 个精选城市；国家与地区按底图检索。</p>
      <div class="globe-place-results" aria-live="polite">${resultList(matches)}</div>
    </form>`;
  }
  function filterContent(rows){
    const keys=Object.fromEntries(Object.entries(COUNTRY).sort(([,a],[,b])=>a[0].localeCompare(b[0],"zh-CN")).map(([id,[label]])=>[id,label]));
    const byGroup=Object.entries(GROUPS).map(([name])=>({name, flavors:sortFlavors(globalFreq).filter(t=>FLAVORS[t]===name)}));
    return `<div class="drawer-filters">${filterBar(rows)}
      <div class="drawer-fields">${choice("定位国家","drawer-country",{"":"选择已收录国家",...keys},state.filters.country,"spatial-input")}${continentSelect()}</div>
      <p class="drawer-help">选择一个或多个风味。地球仪显示同时符合所有所选风味的样本。</p>
      ${byGroup.map(({name,flavors})=>`<section class="drawer-filter-group"><h3>${esc(name)}</h3><div class="tags">${flavors.map(t=>chip(t)).join("")}</div></section>`).join("")}
      <details class="drawer-more"><summary>更多筛选</summary><div class="drawer-fields">${range("甜度","sweet")}${range("难度","level")}${tick("宿舍友好","dorm")}${tick("节庆甜品","fest")}${choice("设备条件","gear",{"":"不限设备",...gearOptions})}</div></details>
    </div>`;
  }
  function countryProfile(id,rows){
    const place=placeByKey.get("country:"+id);
    const continent=COUNTRY[id]?.[1]||GEO.find(([code])=>code===id)?.[2];
    const count=D.filter(record=>record.cc===id).length;
    const flavors=freq(rows);
    return `<section class="atlas-country-profile">
      <dl>
        <div><dt>所在大洲</dt><dd>${esc(continent||"—")}</dd></div>
        <div><dt>甜品样本</dt><dd>${rows.length} / ${count} 款</dd></div>
        ${place?`<div><dt>定位经纬度</dt><dd>${Math.abs(place.lat).toFixed(1)}°${place.lat<0?"S":"N"} · ${Math.abs(place.lon).toFixed(1)}°${place.lon<0?"W":"E"}</dd></div>`:""}
      </dl>
      ${rows.length?`<h3>常见风味</h3><div class="atlas-country-flavors">${sortFlavors(flavors).slice(0,4).map(flavor=>`<div>
        <span>${esc(flavor)}</span><meter min="0" max="${rows.length}" value="${flavors[flavor]}" aria-label="${esc(flavor)}，${flavors[flavor]} 款"></meter><span>${flavors[flavor]} 款</span>
      </div>`).join("")}</div>`:""}
    </section>`;
  }
  function sampleLine(d){
    return `<article class="globe-sample">
      ${dishImage(d,"globe-sample-art")}
      <div><button type="button" class="globe-sample-name" data-spatial="imm-dish" data-value="${esc(d.id)}" data-globe-focus="dish:${esc(d.id)}">${esc(d.name)}</button>
        <div class="globe-sample-meta">${esc(d.en)} · ${esc(d.country)}</div>
        <p>${esc(d.flavors.slice(0,4).join(" · "))}</p>
        <p class="globe-sample-meta">甜度 ${d.sweet}/5 · 难度 ${d.level}/5</p></div>
    </article>`;
  }
  function detailContent(rows){
    const id=selectedCountry();
    const unsampled=id&&!COUNTRY[id];
    const name=COUNTRY[id]?.[0]||(id?ui.country?.name:"");
    const selection=(id?rows.filter(d=>d.cc===id):rows);
    if(unsampled)return `<div class="drawer-subtitle">${esc(name||"所选国家")}</div>${countryProfile(id,[])}<p class="drawer-help">图鉴尚未收录此处的甜品样本。</p><button type="button" class="drawer-text-button" data-spatial="imm-clear-country">恢复全图</button>`;
    const d=ui.dessert?dict[ui.dessert]:null;
    if(d&&selection.some(row=>row.id===d.id)){
      return `<button class="drawer-text-button" data-spatial="imm-back" data-globe-focus="dish-back">${icon("back")} 返回${esc(name||"样本")}档案</button>
        <div class="drawer-dish">${recipe(d,true)}</div>
        <div class="drawer-links"><button class="drawer-text-button" data-action="detail" data-value="${esc(d.id)}">观察三维模型</button></div>`;
    }
    return `<div class="drawer-subtitle">${esc(name||"甜品索引")} <small>${selection.length} 款</small></div>
      ${name?"":`<p class="drawer-help">点选球面上的国家，查看当地样本。</p>`}
      ${id?countryProfile(id,selection):""}
      ${selection.length?`<div class="globe-sample-list">${selection.map(sampleLine).join("")}</div>`:empty("该地区在当前条件下没有匹配甜品。")}
      <div class="drawer-links"><a href="#analysis">完整样本表</a><a href="#planets">探索甜品星云</a>${id?`<button type="button" class="drawer-text-button" data-spatial="imm-clear-country">恢复全图</button>`:""}</div>`;
  }
  function statsContent(rows){
    const stats=[
      ["甜品样本",`${rows.length} / ${D.length} 款`],["覆盖国家",`${countries(rows).length} 国`],
      ["覆盖大洲",`${continents(rows).length} 洲`],["包含风味",`${sortFlavors(freq(rows)).length} 种`],
      ["宿舍友好",`${rows.filter(d=>d.dorm).length} 款`]
    ];
    return `<p class="drawer-help">统计随筛选更新，范围限于本图鉴。</p><dl class="globe-stat-list">${stats.map(([name,n])=>`<div><dt>${name}</dt><dd>${n}</dd></div>`).join("")}</dl><div class="drawer-links"><a href="#analysis">查看精确分析</a></div>`;
  }
  function drawerInner(rows,capable,app){
    const kind=ui.drawer;
    if(!kind)return "";
    if(kind==="filters")return filterContent(rows);
    if(kind==="places")return placeContent();
    if(kind==="details")return detailContent(rows);
    if(kind==="stats")return statsContent(rows);
    if(kind==="bridge"){
      return `<div class="drawer-bridge"><div class="drawer-fields">${flavorSelect()}</div>
        <p class="drawer-help">选择风味后，匹配的国家会变色。多选时，甜品须同时包含这些风味。跨洲弧线表示样本关联。</p>${bridge(rows)}</div>`;
    }
    return `<p class="drawer-help">点击三维节点可筛选风味，并点亮与它直接相连的节点和连线。拖动节点可调整布局，共现阈值控制保留的关联。</p>
      ${capable?control("volume",app.atlasMode==="network"?"返回地球仪":"在主舞台看立体网络","network",{action:"imm-net-volume",active:app.atlasMode==="network"}):""}
      <div class="drawer-network">${network()}</div>${legend(GROUPS)}`;
  }
  function drawer(rows,capable,app){
    const variant=panelNames[ui.drawer];
    if(!variant)return `<div id="globe-drawer" hidden></div>`;
    const [en,title,pos]=variant;
    return `<aside id="globe-drawer" class="globe-drawer ${pos}" aria-labelledby="globe-drawer-title" data-drawer="${ui.drawer}">
      <header><div><span>${en}</span><h2 id="globe-drawer-title">${title}</h2></div>
      ${control("",`收起${title}`,"close",{action:"imm-close",quiet:true,target:"drawer-close"})}</header>
      <div class="drawer-body">${drawerInner(rows,capable,app)}</div>
    </aside>`;
  }
  function flatSelection(root){
    const svg=root.querySelector(".flat-chart [data-chart=map]");
    if(!svg)return;
    const code=selectedCountry();
    const selected=svg.querySelector(`.map-country[data-country="${CSS.escape(code)}"]`);
    const initial=selected||svg.querySelector('.map-country[data-country="CHN"]');
    for(const path of svg.querySelectorAll('.map-country[data-action]')){
      path.setAttribute("role","button");
      path.setAttribute("aria-label",path.dataset.tip);
      path.setAttribute("aria-pressed",String(path===selected));
      path.setAttribute("tabindex",path===initial?"0":"-1");
      path.classList.toggle("active",path===selected);
    }
    for(const marker of svg.querySelectorAll(".map-mark")){
      marker.classList.toggle("is-current",marker.dataset.value===code);
      marker.setAttribute("aria-pressed",String(marker.dataset.value===code));
    }
    svg.setAttribute("role","group");
    svg.setAttribute("aria-label","世界甜品分布。拖动平移，滚轮缩放，点选国家查看甜品。");
    if(selected){
      const place=placeByKey.get("country:"+code);
      const bounds=selected.getBBox();
      const [x,y]=place?polar(place.lon,place.lat):[bounds.x+bounds.width/2,bounds.y+bounds.height/2];
      const camera=svg.querySelector("[data-camera=map]");
      camera.querySelector(".geo-label")?.before(selected);
      camera.insertAdjacentHTML("beforeend",`<g transform="translate(${x},${y})" class="atlas-selected-label" pointer-events="none"><text y="-11" text-anchor="middle">${esc(COUNTRY[code]?.[0]||ui.country?.name||place?.name||"")}</text></g>`);
    }
    svg.addEventListener("keydown",event=>{
      if(["+","=","-","Home"].includes(event.key)){
        event.preventDefault();
        const [width,height]=dimensions.map;
        if(event.key==="Home")centerCamera("map",width/2,height/2,1);
        else zoomAt("map",width/2,height/2,event.key==="-"?.79:1.27,true);
      }else{
        const deltas={ArrowLeft:[36,0],ArrowRight:[-36,0],ArrowUp:[0,29],ArrowDown:[0,-29]};
        if(!deltas[event.key])return;
        event.preventDefault();
        const [dx,dy]=deltas[event.key],current=cameras.map;
        applyCamera("map",{z:current.z,x:current.x+dx,y:current.y+dy});
      }
    });
  }
  function focusFlatCountry(code){
    const path=main.querySelector(`.flat-chart .map-country[data-country="${CSS.escape(code)}"]`);
    if(!path)return;
    const bounds=path.getBBox();
    const place=placeByKey.get("country:"+code);
    const [width,height,max]=dimensions.map;
    const useCentroid=place&&(bounds.width>width*.37||bounds.height>height*.58||code==="FRA");
    const [x,y]=useCentroid?polar(place.lon,place.lat):[bounds.x+bounds.width/2,bounds.y+bounds.height/2];
    const z=useCentroid?2.15:Math.max(1.55,Math.min(max*.81,width*.43/Math.max(1,bounds.width),height*.50/Math.max(1,bounds.height)));
    centerCamera("map",x,y,z);
  }
  function mount(root,rows,app,capable,entering){
    if(entering){
      const next=ui.pending;
      ui.drawer=next?.drawer||"";
      ui.country=next?.country||null;
      ui.place=null;
      ui.dessert="";
      ui.mode="globe";
      ui.scroll=Object.create(null);
      ui.pending=null;
      app.atlasMode="globe";
    }
    const flat=ui.mode==="map"||!capable;
    const lens=flavorMapLens();
    document.body.classList.add("globe-on");
    root.innerHTML=`<section class="globe-experience${flat?" is-flat":""}${flat&&ui.drawer==="details"?" has-country-drawer":""}" aria-label="世界风味地球仪">
      <div class="globe-canvas${flat?" globe-flat":""}" ${flat?"":"data-spatial-host"}>
        ${flat?`<div class="flat-chart"${lens?` style="--flavor-match:${lens.color}"`:""}>${mapGraph(rows,{explorer:true,lens})}</div>`:""}
        <div class="spatial-object-labels" aria-hidden="true"></div>
        <div class="globe-city-labels" aria-label="球面城市标注"></div>
        <div class="spatial-tooltip" role="status" hidden></div>
      </div>
      ${tabs(rows,capable,app)}
      ${lens?`<div class="atlas-flavor-key" role="status" style="--flavor-match:${lens.color}"><i aria-hidden="true"></i><span>${esc(lens.flavors.join(" ＋ "))} · ${lens.codeCount?`${lens.codeCount} 国有匹配样本`:"暂无匹配国家"}</span></div>`:""}
      ${drawer(rows,capable,app)}
    </section>`;
    if(flat)flatSelection(root);
    const placeForm=root.querySelector(".globe-place-form");
    placeForm?.addEventListener("input",event=>{
      ui.placeQuery=event.target.value;
      placeForm.querySelector(".globe-place-results").innerHTML=resultList(placeMatches(ui.placeQuery));
    });
    placeForm?.addEventListener("submit",event=>{
      event.preventDefault();
      placeForm.querySelector(".globe-place-result")?.click();
    });
    placeForm?.addEventListener("keydown",event=>{
      const current=event.target.closest("input,.globe-place-result");
      if(!current||!["ArrowDown","ArrowUp"].includes(event.key))return;
      const choices=[...placeForm.querySelectorAll("input,.globe-place-result")];
      const index=choices.indexOf(current)+(event.key==="ArrowDown"?1:-1);
      const next=choices[index];
      if(next){event.preventDefault();next.focus();}
    });
    if(flat&&ui.place){
      const [x,y]=polar(ui.place.lon,ui.place.lat);
      root.querySelector("[data-camera=map]")?.insertAdjacentHTML("beforeend",`<g class="flat-place-mark" transform="translate(${x},${y})" pointer-events="none" role="img" aria-label="${esc("已定位："+ui.place.name)}"><circle r="7" class="flat-place-halo"/><circle r="3.6" class="flat-place-core"/><text x="10" y="-5">${esc(ui.place.name)}</text></g>`);
    }
    const body=root.querySelector(".drawer-body");
    if(body&&ui.scroll[ui.drawer])body.scrollTop=ui.scroll[ui.drawer];
    if(ui.focus){
      const target=root.querySelector(`[data-globe-focus="${CSS.escape(ui.focus)}"]`);
      target?.focus({preventScroll:true});
      ui.focus=null;
    }
    return !flat;
  }
  function capture(){
    const container=main.querySelector(".globe-drawer");
    if(container&&ui.drawer===container.dataset.drawer)ui.scroll[ui.drawer]=container.querySelector(".drawer-body").scrollTop;
  }
  function requestDrawer(key,trigger){
    const same=ui.drawer===key;
    ui.returnTo=trigger||ui.returnTo;
    if(same){close();return;}
    if(key==="details")ui.dessert="";
    ui.focus=key==="places"?"place-query":"drawer-close";
    ui.drawer=key;
    ui.scroll[key]=0;
    render({keepFocus:false});
  }
  function showComparisonNetwork(entering){
    ui.returnTo="imm-drawer:network";
    ui.focus="drawer-close";
    if(entering){ui.pending={drawer:"network"};return;}
    ui.drawer="network";
    ui.scroll.network=0;
  }
  function showCountry(id,name,entering=false,keepLocation=false){
    const selection={id,name:name||COUNTRY[id]?.[0]||GEO.find(([key])=>key===id)?.[1]||""};
    if(entering){ui.pending={drawer:"details",country:selection};return;}
    if(!keepLocation)ui.place=null;
    ui.country=selection;
    ui.dessert="";
    ui.drawer="details";
    ui.returnTo="imm-drawer:details";
    ui.scroll.details=0;
    if(COUNTRY[id])selectCountry(id,false);
    else{
      state.filters.country="";
      if(state.selected&&dict[state.selected]?.cc!==id)state.selected=null;
      state.tablePage=0;
      render({keepFocus:false});
    }
    if(!keepLocation)focusFlatCountry(id);
  }
  function close(){
    if(!ui.drawer)return;
    ui.drawer="";ui.dessert="";
    ui.focus=ui.returnTo;
    render({keepFocus:false});
  }
  function camera(mode,app){
    if(mode==="reset"&&ui.place){
      ui.place=null;
      ui.focus="imm-camera:reset";
      render({keepFocus:false});
    }
    if(ui.mode==="map"||app.mode!=="3d"||app.failed){
      const [w,h]=dimensions.map;
      if(mode==="reset")centerCamera("map",w/2,h/2,1);
      else zoomAt("map",w/2,h/2,mode==="in"?1.27:.79,true);
      return;
    }
    const runtime=app.runtime;
    if(!runtime)return;
    app.active?.userMove?.();
    if(mode==="reset"){runtime.reset();return;}
    runtime.orbit.radius*=mode==="in"?.84:1.19;
    runtime.moveCamera();
  }
  function showPlace(place,app){
    if(!place)return;
    if(place.type==="country"){
      app.atlasMode="globe";
      showCountry(place.code,place.name);
      return;
    }
    ui.place=place;
    ui.drawer="";
    ui.focus="imm-drawer:places";
    app.atlasMode="globe";
    render({keepFocus:false});
    if(ui.mode==="map"||app.mode!=="3d"||app.failed){
      const [x,y]=polar(place.lon,place.lat);
      centerCamera("map",x,y,1.7);
    }
  }
  function handle(el,app){
    const key=el.dataset.spatial,value=el.dataset.value;
    if(key==="room-layer"){openRoom(value);return true;}
    if(key==="room-close"){openRoom("");return true;}
    if(!key?.startsWith("imm-"))return false;
    if(key==="imm-drawer")requestDrawer(value,el.dataset.globeFocus);
    if(key==="imm-close")close();
    if(key==="imm-mode"){
      ui.mode=value;
      app.atlasMode="globe";
      ui.focus="imm-mode:"+(value==="map"?"globe":"map");
      render({keepFocus:false});
      if(value==="map"&&selectedCountry()&&!ui.place)focusFlatCountry(selectedCountry());
    }
    if(key==="imm-clear-country"){
      ui.country=null;
      ui.place=null;
      ui.dessert="";
      state.filters.country="";
      state.selected=null;
      state.tablePage=0;
      render({keepFocus:false});
      camera("reset",app);
    }
    if(key==="imm-camera")camera(value,app);
    if(key==="imm-place")showPlace(placeByKey.get(value),app);
    if(key==="imm-place-archive"&&ui.place){
      const place=ui.place;
      showCountry(place.code,COUNTRY[place.code]?.[0],false,true);
      if(ui.mode==="map"||app.mode!=="3d"||app.failed){
        const [x,y]=polar(place.lon,place.lat);
        centerCamera("map",x,y,1.7);
      }
    }
    if(key==="imm-night"){
      ui.night=!ui.night;
      ui.focus="imm-night:night";
      render({keepFocus:false});
    }
    if(key==="imm-cities"){
      ui.cityLabels=!ui.cityLabels;
      ui.focus="imm-cities:cities";
      render({keepFocus:false});
    }
    if(key==="imm-spin"){
      ui.autoSpin=!ui.autoSpin;
      try{localStorage.setItem("atlas-globe-auto-spin",ui.autoSpin?"on":"off");}catch{}
      ui.focus="imm-spin:spin";
      render({keepFocus:false});
    }
    if(key==="imm-net-volume"){
      app.atlasMode=app.atlasMode==="network"?"globe":"network";
      ui.mode="globe";
      ui.focus="imm-net-volume:volume";
      render({keepFocus:false});
    }
    if(key==="imm-dish"){
      ui.dessert=value;
      ui.focus="dish-back";
      ui.scroll.details=0;
      render({keepFocus:false});
    }
    if(key==="imm-back"){
      ui.focus="dish:"+ui.dessert;
      ui.dessert="";
      render({keepFocus:false});
    }
    return true;
  }
  function isOpen(){return Boolean(ui.drawer);}
  function mountRoom(root,chapter,entering){
    const viewRoot=root.querySelector(".view");
    const stage=viewRoot?.querySelector(".exhibit-stage");
    if(!stage)return;
    if(entering||ui.room!==chapter)ui.rooms[chapter]="";
    ui.room=chapter;
    document.body.classList.add("room-on");
    const archiveLabel={analysis:"精读图表",planets:"星图与对比",recipes:"食谱档案"}[chapter];
    if(!archiveLabel)return;
    const children=[...viewRoot.children];
    const filters=children.filter(el=>el.matches(".filterbar,.filter-panel"));
    const contents=children.filter(el=>!el.matches(".intro,.exhibit-stage,.filterbar,.filter-panel"));
    const preferred=ui.rooms[chapter]||"";
    stage.querySelector(".spatial-bar").insertAdjacentHTML("beforeend",`<div class="room-openers">
      <button data-spatial="room-layer" data-value="filters" aria-controls="room-layer" aria-expanded="${preferred==="filters"}">筛选</button>
      <button data-spatial="room-layer" data-value="archive" aria-controls="room-layer" aria-expanded="${preferred==="archive"}">${archiveLabel}</button>
    </div>`);
    const layer=document.createElement("aside");
    layer.className="room-layer";
    layer.id="room-layer";
    layer.hidden=!preferred;
    layer.setAttribute("aria-label","章节资料");
    layer.innerHTML=`<header><h2>${preferred==="filters"?"筛选":archiveLabel}</h2><button class="globe-button globe-icon" data-spatial="room-close" aria-label="收起章节资料">${icon("close")}</button></header><div class="room-layer-body"></div>`;
    const body=layer.querySelector(".room-layer-body");
    if(preferred==="filters")body.append(...filters);
    else if(preferred==="archive")body.append(...contents);
    for(const el of [...filters,...contents])if(el.parentElement===viewRoot)el.remove();
    stage.append(layer);
  }
  function openRoom(value,toggle=true){
    const chapter=view();
    const old=ui.rooms[chapter];
    ui.rooms[chapter]=toggle&&old===value?"":value;
    render({keepFocus:false});
    if(ui.rooms[chapter])main.querySelector('[data-spatial="room-close"]')?.focus({preventScroll:true});
    else main.querySelector(`[data-spatial="room-layer"][data-value="${old||"archive"}"]`)?.focus({preventScroll:true});
  }
  window.AtlasImmersive={capture,mount,mountRoom,openRoom,showCountry,showComparisonNetwork,handle,close,isOpen,selectedCountry,ui,cities};
})();
