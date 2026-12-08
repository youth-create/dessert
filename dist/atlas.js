"use strict";

const labels = {
  atlas:["FLAVOR ATLAS","一味，连接不同地方","点选地图查阅产地，或从风味出发，寻找横跨大洲的甜品。"],
  analysis:["THE DATA EDITION","读懂一桌甜品","从大洲分布、甜度与难度，到具体风味在各地的出现比例。"],
  planets:["THE FLAVOR NEBULA","甜品星云","按风味相似度探索各地甜品。"],
  recipes:["THE DORM RECIPE BOOK","宿舍甜品手册","先确认手边的设备，再挑一款今天就能做的甜品。"]
};
const CODES = Object.keys(CONT);
const dict = Object.fromEntries(D.map(d => [d.id,d]));
const flavorList = Object.keys(FLAVORS);
const defaults = {country:"",continent:"", flavors:[], sweetMin:1,sweetMax:5,levelMin:1,levelMax:5,dorm:false,fest:false,gear:"",cold:"",micro:"",flame:"",noFridge:false,noMicrowave:false,noKettle:false};
const state = {filters:{...defaults}, selected:null, pair:[], inspect:"", minCo:1, heat:"ratio",heatOrder:"frequency",
  tableSearch:"", tableOrder:"name", tableDir:1, tablePage:0, cloud:"cloud", planetSearch:"", nebulaGroup:"",
  recipeOnly:true, recipeSearch:"", recipeSort:"quick", recipePage:0,
  mute:false, reduce:false};
const cameras = {map:{z:1,x:0,y:0}, planet:{z:1,x:0,y:0}, net:{z:1,x:0,y:0}};
const dimensions = {map:[800,424,5],planet:[960,510,3.6],net:[510,320,3]};
const manual = new Map();
let toastTimeout, activeDrag, suppressClick, lastView;
const main = document.querySelector("#main");
const modal = document.querySelector("#detail");
const tooltip = document.createElement("div");
tooltip.className="tooltip";
tooltip.hidden=true;
document.body.append(tooltip);

function view(){
  const page=location.hash.slice(1);
  return Object.hasOwn(labels,page)?page:"welcome";
}
function esc(s){
  return String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[c]);
}
function artUrl(name){
  if(typeof EMBEDDED_ART !== "undefined") return EMBEDDED_ART[name] || "";
  return `art/${name}`;
}
function artSrc(d){
  if(typeof EMBEDDED_ART !== "undefined") return EMBEDDED_ART[d.id+".webp"] || "";
  return `art/${d.id}.webp`;
}
function dishGlyph(d){
  const tone=(CONT[d.continent]||["#b08968"])[0];
  const ch=esc(d.name.slice(0,1));
  const svg=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 360"><defs><radialGradient id="g" cx="50%" cy="42%" r="64%"><stop offset="0" stop-color="#fffaf1"/><stop offset="1" stop-color="${tone}"/></radialGradient></defs><rect width="360" height="360" fill="url(#g)"/><circle cx="180" cy="182" r="108" fill="#fffdf8" fill-opacity=".66" stroke="${tone}" stroke-opacity=".5"/><circle cx="180" cy="182" r="126" fill="none" stroke="${tone}" stroke-opacity=".28" stroke-dasharray="3 8"/><text x="180" y="216" text-anchor="middle" font-size="94" font-family="'Noto Serif SC','Songti SC','Times New Roman',serif" fill="#4a3a2c">${ch}</text></svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}
function dishImage(d, cls=""){
  const alt=`${esc(d.name)}${d.family?"模型图":"手绘插画"}`;
  const glyph=dishGlyph(d);
  const src=artSrc(d)||glyph;
  return `<img class="${cls}" src="${src}" width="360" height="360" alt="${alt}" loading="lazy" decoding="async" data-glyph="${glyph}" onerror="this.onerror=null;this.src=this.dataset.glyph">`;
}
function gearMatch(d, gear){
  return !gear || (gear==="micro" && d.dorm && d.equipment.includes("微波炉") && !d.equipment.includes("电煮锅")) ||
    (gear==="hot" && d.hot) || (gear==="no-oven" && !d.equipment.includes("烤箱"));
}
function items({withoutFlavor=false, withoutCont=false, withoutCountry=false}={}){
  const f=state.filters;
  return D.filter(d=>
    (withoutCountry || !f.country || d.cc===f.country) && (withoutCont || !f.continent || d.continent===f.continent) &&
    (withoutFlavor || f.flavors.every(t=>d.flavors.includes(t))) &&
    d.sweet>=f.sweetMin && d.sweet<=f.sweetMax && d.level>=f.levelMin && d.level<=f.levelMax &&
    (!f.dorm || d.dorm) && (!f.fest || d.fest) && gearMatch(d,f.gear) &&
    (!f.cold || (f.cold==="yes")===d.cold) && (!f.micro || (f.micro==="yes")===d.equipment.includes("微波炉")) &&
    (!f.flame || (f.flame==="yes")===d.flame) &&
    (!f.noFridge || !d.cold) && (!f.noMicrowave || !d.equipment.includes("微波炉")) &&
    (!f.noKettle || !d.equipment.some(tool=>/热水|水壶/.test(tool))));
}
function searchText(text){
  return text.normalize("NFD").replace(/\p{M}/gu,"").toLocaleLowerCase();
}
function matches(d,q){
  return searchText([d.name,d.en,d.country,...d.flavors].join(" ")).includes(searchText(q.trim()));
}
function freq(rows){
  return Object.fromEntries(flavorList.map(t => [t,rows.filter(d=>d.flavors.includes(t)).length]));
}
const globalFreq=freq(D);
function intersection(a,b){return a.filter(t=>b.includes(t));}
function sim(a,b){
  const shared=intersection(a.flavors,b.flavors).length;
  return shared/(a.flavors.length+b.flavors.length-shared);
}
function co(rows,a,b){return rows.filter(d=>d.flavors.includes(a)&&d.flavors.includes(b)).length;}
function sortFlavors(counts){return flavorList.filter(t=>counts[t]).sort((a,b)=>counts[b]-counts[a]||a.localeCompare(b,"zh-CN"));}
function countries(rows){return [...new Set(rows.map(d=>d.cc))];}
function continents(rows){return [...new Set(rows.map(d=>d.continent))];}
function pct(v){return `${Math.round(v*100)}%`;}
function chip(t,on=true){
  const selected=state.filters.flavors.includes(t);
  const style=`style="--dot:${GROUPS[FLAVORS[t]][0]}"`;
  return on?`<button class="tag" data-action="flavor" data-value="${t}" aria-pressed="${selected}" ${style}><i></i>${t}</button>`:
    `<span class="tag" ${style}><i></i>${t}</span>`;
}
function legend(map){return `<div class="legend">${Object.entries(map).map(([label,[color]])=>`<span style="--dot:${color}"><i></i>${label}</span>`).join("")}</div>`;}
function heading(v){
  const [en,title,copy]=labels[v];
  return `<div class="intro"><div><span class="kicker">${en}</span><h1>${title}</h1></div><p>${copy}</p></div>`;
}
function panelHead(title, note){return `<div class="panel-head"><div><h2>${title}</h2><p>${note}</p></div></div>`;}
function empty(copy="当前条件下没有匹配甜品。"){return `<p class="empty">${copy} <button class="quiet" data-action="clear">清除筛选</button></p>`;}
function currentFilters(){
  const f=state.filters;
  return [
    ["country",COUNTRY[f.country]?.[0]],["continent",f.continent],...f.flavors.map(x=>["flavor",x]),
    ["sweet",f.sweetMin>1||f.sweetMax<5?`甜度 ${f.sweetMin}–${f.sweetMax}`:""],
    ["level",f.levelMin>1||f.levelMax<5?`难度 ${f.levelMin}–${f.levelMax}`:""],
    ["dorm",f.dorm?"宿舍友好":""],["fest",f.fest?"节庆":""],["gear",gearOptions[f.gear]],
    ["cold",f.cold?(f.cold==="yes"?"需要冰箱":"无需冰箱"):""],
    ["micro",f.micro?(f.micro==="yes"?"需要微波炉":"无需微波炉"):""],
    ["flame",f.flame?(f.flame==="yes"?"需要明火":"不用明火"):""],
    ["noFridge",f.noFridge?"冰箱不可用":""],["noMicrowave",f.noMicrowave?"微波炉不可用":""],["noKettle",f.noKettle?"热水壶不可用":""]
  ].filter(([,v])=>v);
}
function filterBar(rows){
  const current=currentFilters();
  return `<div class="filterbar"><strong>当前筛选</strong><div class="tags">${current.length?current.map(([k,v])=>`<button class="tag" data-action="remove-filter" data-key="${k}" data-value="${v}" aria-label="移除${v}">${v} ×</button>`).join(""):`<span class="muted small">全部样本</span>`}<span class="muted small">${rows.length} 款${state.filters.flavors.length>1?" · 同时包含所选风味":""}</span></div><button data-action="clear" class="quiet" ${current.length?"":"disabled"}>清除筛选</button></div>`;
}
const gearOptions={micro:"微波炉可做",hot:"仅热水可做","no-oven":"不需要烤箱"};
function choice(label,key,options,selected=state.filters[key],kind="filter"){
  return `<label class="field">${label}<select data-${kind}="${key}">${Object.entries(options).map(([v,l])=>`<option value="${v}"${String(v)===String(selected)?" selected":""}>${l}</option>`).join("")}</select></label>`;
}
function tick(label,key,checked=state.filters[key],kind="filter"){
  return `<label class="check"><input type="checkbox" data-${kind}="${key}" ${checked?"checked":""}>${label}</label>`;
}
function range(label,k){
  const opts={1:1,2:2,3:3,4:4,5:5};
  return `<div class="field">${label}（分）<div class="range">${choice("最低",k+"Min",opts)}<span>–</span>${choice("最高",k+"Max",opts)}</div></div>`;
}
function search(label,key){
  return `<label class="field">${label}<input type="search" data-search="${key}" value="${esc(state[key])}" placeholder="甜品、产地或风味"></label>`;
}
function flavorSelect(){return choice("添加风味","addFlavor",{"":"选择风味",...Object.fromEntries(flavorList.map(t=>[t,t]))},"","ui");}
function continentSelect(){return choice("大洲","continent",{"":"全部大洲",...Object.fromEntries(CODES.map(c=>[c,c]))});}
function button(action,label,id="",cls=""){return `<button class="${cls}" data-action="${action}"${id?` data-value="${id}"`:""}>${label}</button>`;}
function titleCaseRows(rows){
  return `<div class="sample-list">${rows.map(d=>`<div class="sample">${dishImage(d)}<div><strong>${d.name}</strong><span class="caption">${d.en}</span><p>${d.flavors.slice(0,4).join(" · ")}　甜度 ${d.sweet} / 难度 ${d.level}</p></div><div class="controls">${button("select-dessert","定位",d.id,"quiet")}${button("detail","详情",d.id)}</div></div>`).join("")}</div>`;
}
function welcome(){
  return `<div class="cover"><div class="cover-inner"><div class="cover-copy"><h1>世界甜品<br>风味图鉴</h1><p class="english">A World of Sweetness</p><p class="subtitle">循着香气，跨越山海，探索不同文化中的甜蜜故事。</p><div class="cover-actions">${button("start","开启甜品环球之旅","","primary")}${button("mute",state.mute?"音效已关闭":"音效已开启","","quiet")}</div></div><button type="button" class="campaign-dish" data-action="detail" data-value="log"><span lang="fr">Bûche de Noël</span><span>查看法国树桩蛋糕 ↗</span></button><picture><source media="(max-aspect-ratio: 4/5)" srcset="${artUrl("campaign-portrait.webp")}"><img class="cover-art" src="${artUrl("campaign-engraving.webp")}" alt="深绿色的地图铜版画与酒红织物，围绕瓷盘中的法式圣诞树桩蛋糕" fetchpriority="high"></picture></div>${currentFilters().length?filterBar(items()):""}</div>`;
}
function polar(lon,lat){
  return [400+lon*2.16*Math.cos(lat*Math.PI/180*.60),222-lat*2.42];
}
function zoomTools(id){
  return `<div class="zoom-tools" aria-label="视图缩放"><button data-action="zoom" data-value="${id}:1.27" aria-label="放大">＋</button><button data-action="zoom" data-value="${id}:.79" aria-label="缩小">−</button><button data-action="zoom" data-value="${id}:reset" aria-label="复位">复位</button></div>`;
}
function flavorMapLens(){
  const flavors=state.filters.flavors;
  if(!flavors.length)return null;
  const flavor=flavors.includes(state.inspect)?state.inspect:flavors.at(-1);
  const rows=items({withoutCountry:true});
  return {flavor,flavors,rows,codeCount:countries(rows).length,color:GROUPS[FLAVORS[flavor]]?.[0]||"#9b6455"};
}
function mapGraph(rows,{explorer=false,lens=null}={}){
  if(lens)rows=lens.rows;
  const counts=Object.fromEntries(Object.keys(COUNTRY).map(c=>[c,rows.filter(d=>d.cc===c).length]));
  const filtered=currentFilters().length>0;
  const graticules=[];
  for(let lat=-60;lat<=75;lat+=15){
    const points=Array.from({length:37},(_,i)=>polar(-180+i*10,lat).join(","));
    graticules.push(`<polyline points="${points.join(" ")}"/>`);
  }
  for(let lon=-180;lon<=180;lon+=30){
    const points=Array.from({length:31},(_,i)=>polar(lon,-65+i*5).join(","));
    graticules.push(`<polyline points="${points.join(" ")}"/>`);
  }
  const map = GEO.map(([id,name,continent,path])=>{
    const count=COUNTRY[id]?counts[id]:0;
    const has=Boolean(COUNTRY[id]);
    const highlight=state.filters.country===id||dict[state.selected]?.cc===id;
    const fill=CONT[continent]?.[1]||"#eadfd1";
    const tip=has?countryTip(id, rows):`${name} · 暂无样本`;
    return `<path d="${path}" fill="${fill}" class="map-country${highlight?" active":""}${lens&&count?" flavor-match":filtered&&!count?" dim":""}" data-country="${id}" ${has||explorer?`data-action="${explorer?"atlas-map-country":"country"}" data-value="${id}" data-name="${esc(name)}"`:""} data-tip="${esc(tip)}"/>`;
  }).join("");
  const pins=Object.entries(COUNTRY).map(([id,[name, ,lon,lat]])=>{
    const [x,y]=polar(lon,lat);
    const n=counts[id], base=D.filter(d=>d.cc===id).length;
    const opacity=filtered&&!n?.32:1;
    return `<g class="map-mark${lens&&n?" flavor-match":""}" transform="translate(${x},${y})" opacity="${opacity}" role="button" tabindex="0" aria-label="${esc(countryTip(id,rows))}" data-action="country" data-value="${id}" data-tip="${esc(countryTip(id,rows))}"><circle class="hit" r="10"/><circle class="pin" r="${Math.min(5.5,2.9+Math.sqrt(n||base))}"/><text class="map-name" x="7" y="-6" style="display:${cameras.map.z>1.42||state.filters.country===id?"":"none"}">${name} ${n}</text></g>`;
  }).join("");
  return `<div class="graph-shell">${zoomTools("map")}<svg class="chart map-chart" viewBox="0 0 800 424" data-chart="map" aria-label="世界甜品分布地图"><g data-camera="map" transform="${camTransform("map")}"><g fill="none" stroke="#b0bdb289" stroke-width=".5" stroke-dasharray="2 4">${graticules.join("")}</g>${map}<text class="geo-label" x="274" y="218">ATLANTIC OCEAN</text><text class="geo-label" x="553" y="315">INDIAN OCEAN</text><text class="geo-label" x="55" y="258">PACIFIC OCEAN</text>${pins}</g></svg></div>`;
}
function countryTip(id,rows){
  const list=rows.filter(d=>d.cc===id);
  const Top=sortFlavors(freq(list)).slice(0,3);
  return `${COUNTRY[id][0]} · ${list.length} 款${Top.length?` · ${Top.join("、")}`:" · 当前筛选无样本"}`;
}
function camTransform(id){
  const {z,x,y}=cameras[id];
  return `translate(${x} ${y}) scale(${z})`;
}
function bestBridge(t){
  const pool=D.filter(d=>d.flavors.includes(t));
  let best=null;
  pool.forEach((a,i)=>pool.slice(i+1).forEach(b=>{
    if(a.continent===b.continent)return;
    const score=sim(a,b);
    if(!best || score>best.score)best={a,b,score};
  }));
  return best;
}
function bridge(rows){
  const top=[...flavorList].sort((a,b)=>continents(D.filter(d=>d.flavors.includes(b))).length-continents(D.filter(d=>d.flavors.includes(a))).length||globalFreq[b]-globalFreq[a]);
  const t=state.inspect||state.filters.flavors.at(-1)||top[0];
  const all=D.filter(d=>d.flavors.includes(t)), covered=continents(all).length, denom=continents(D).length;
  const scope=items({withoutFlavor:true});
  const counts=coPartners(scope,t);
  const pair=bestBridge(t);
  const region=countries(all).map(c=>COUNTRY[c][0]).join("、");
  return `<section class="panel pad"><span class="kicker">CROSS-CULTURAL BRIDGES</span><h2>跨文化风味桥接</h2><div class="subhead"><h3>${t}</h3>${chip(t)}</div><div class="bridge-grid"><div class="metric-small"><b>${covered}/${denom}</b>跨洲覆盖度 B(f)</div><div class="metric-small"><b>${countries(all).length}</b>样本国家</div><div class="metric-small"><b>${all.length}</b>全样本出现款数</div></div><p class="panel-note">${region||"暂无国家"}。B(f) 以全图鉴收录的大洲为分母。</p>${pair?`<div class="pair"><div><strong>${pair.a.name}</strong><span>${pair.a.country} · ${pair.a.continent}</span></div><span>✦</span><div><strong>${pair.b.name}</strong><span>${pair.b.country} · ${pair.b.continent}</span></div></div><div class="controls">${button("bridge-pair","比较这组跨洲甜品",`${pair.a.id}:${pair.b.id}`,"primary")}<span class="panel-note">Jaccard ${pct(pair.score)}</span></div>`:`<p class="panel-note">当前全样本中尚无不同大洲的同风味配对。</p>`}<div class="subhead"><h3>筛选范围内的常见搭配</h3></div><div class="tags">${counts.slice(0,4).map(([key,n])=>`<span class="key">${key} ${n} 次</span>`).join("")||`<span class="panel-note">该范围内暂无共现记录。</span>`}</div><p class="panel-note" style="margin-top:8px">当前匹配${rows.filter(d=>d.flavors.includes(t)).length}款。共现和覆盖度只描述图鉴样本。</p></section>`;
}
function coPartners(rows,t){return flavorList.filter(f=>f!==t).map(f=>[f,co(rows,t,f)]).filter(([,n])=>n>0).sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0],"zh-CN"));}
function atlasPage(rows){
  if(window.AtlasImmersive)return "";
  const cc=state.filters.country;
  const selected=dict[state.selected];
  const names=state.inspect?rows.filter(d=>d.flavors.includes(state.inspect)):rows;
  const shown=(cc?names.filter(d=>d.cc===cc):names).slice(0,cc?6:4);
  return `<div class="view wrap">${heading("atlas")}${filterBar(rows)}<div class="map-grid">
     <section class="panel">${panelHead("世界地图","细点标记有收录的国家 · 滚轮缩放，拖动平移")}${mapGraph(rows)}${legend(CONT)}</section>
     <section class="panel">${panelHead("风味共现网络","点选节点加入筛选 · 多选按交集")}${network()}${legend(GROUPS)}</section>
     </div><div class="atlas-lower">${bridge(rows)}<section class="panel pad"><span class="kicker">DESSERT INDEX</span><h2>${cc?COUNTRY[cc][0]+" · 样本档案":state.inspect?state.inspect+" · 代表甜品":"甜品档案"}</h2>${selected?`<p class="panel-note">已定位 ${selected.name}</p>`:""}${shown.length?titleCaseRows(shown):empty()}<div class="view-links" style="margin-top:12px"><a href="#analysis">查看完整样本表</a><span aria-hidden="true">·</span><a href="#planets">在星图中查找</a></div></section></div></div>`;
}
function clamp(n,min,max){return Math.min(max,Math.max(min,n));}
function settle(entries,width,height,relation,mode){
  const groupCenters=[[152,98],[362,90],[150,236],[365,235]];
  const clusterNames=Object.keys(GROUPS);
  const n=entries.length;
  const nodes=entries.map((entry,i)=>{
    const phase=i*2.39996;
    const anchor=mode==="net"?groupCenters[clusterNames.indexOf(FLAVORS[entry])]:[width/2,height/2];
    const span=mode==="net"?21+14*(i%4):45+27*Math.sqrt(i);
    return {id:entry,x:anchor[0]+Math.cos(phase)*span,y:anchor[1]+Math.sin(phase)*span,anchor,
      r:mode==="net"?6+Math.sqrt(globalFreq[entry])*2.25:7+dict[entry].sweet*1.85};
  });
  const links=[];
  for(let i=0;i<n;i++)for(let j=i+1;j<n;j++)links.push([nodes[i],nodes[j],relation(entries[i],entries[j])]);
  for(let iteration=0;iteration<260;iteration++){
    const decay=1-iteration/300;
    for(const [a,b,w] of links){
      let dx=b.x-a.x,dy=b.y-a.y;
      const distance=Math.hypot(dx,dy)||.01;
      if(Math.abs(dx)+Math.abs(dy)<.01)dx=.01;
      const minimum=a.r+b.r+(mode==="net"?17:36);
      const target=mode==="net"?108/(1+w*.36):170+115*(1-w)-145*w;
      const linkage=w>0?(distance-target)*(mode==="net"?.005:.011)*Math.sqrt(w):0;
      const repel=distance<minimum ? (minimum-distance)*.355 : Math.min(3.4,(mode==="net"?360:1500)/(distance*distance));
      const delta=(linkage-repel)*decay/distance;
      a.x+=dx*delta;a.y+=dy*delta;b.x-=dx*delta;b.y-=dy*delta;
    }
    for(const a of nodes){
      const gravity=mode==="net"?.031:.006;
      a.x=clamp(a.x+(a.anchor[0]-a.x)*gravity,28+a.r,width-28-a.r);
      a.y=clamp(a.y+(a.anchor[1]-a.y)*gravity,18+a.r,height-22-a.r);
    }
  }
  if(mode==="planet"){
    for(const node of nodes){
      node.x=clamp(width/2+(node.x-width/2)*1.62,56,width-56);
      node.y=clamp(height/2+(node.y-height/2)*.91,47,height-47);
    }
  }
  return Object.fromEntries(nodes.map(node=>[node.id,node]));
}
let netLayout;
function labelPositions(points, max, charWidth=11, bounds=[510,320]){
  const boxes=[];
  const result={};
  for(const point of points){
    if(boxes.length>=max)break;
    const w=[...point.name].reduce((n,c)=>n+(/[\\x00-\\x7F]/.test(c)?charWidth*.58:charWidth),0);
    const candidates=[[0,point.r+13,"middle"],[point.r+4,4,"start"],[-point.r-4,4,"end"],[0,-point.r-5,"middle"]];
    for(const [dx,dy,align] of candidates){
      const x=point.x+dx,y=point.y+dy, left=x-(align==="middle"?w/2:align==="end"?w:0);
      const box={x:left-2,y:y-12,w:w+4,h:15};
      if(box.x<3||box.x+box.w>bounds[0]-3||box.y<3||box.y+box.h>bounds[1]-3)continue;
      if(boxes.some(b=>b.x<box.x+box.w&&b.x+b.w>box.x&&b.y<box.y+box.h&&b.y+b.h>box.y))continue;
      if(points.some(p=>p.id!==point.id&&Math.hypot(p.x-clamp(p.x,box.x,box.x+box.w),p.y-clamp(p.y,box.y,box.y+box.h))<p.r+1))continue;
      result[point.id]=[dx,dy,align];boxes.push(box);break;
    }
  }
  return result;
}
function network(){
  netLayout ||= settle(flavorList,510,320,(a,b)=>co(D,a,b),"net");
  const scoped=items({withoutFlavor:true}), counts=freq(scoped), scopedFlavors=sortFlavors(counts);
  const selected=dict[state.selected]?.flavors||[];
  const [a,b]=state.pair.map(id=>dict[id]);
  const common=a&&b?intersection(a.flavors,b.flavors):[];
  const onlyA=a?a.flavors.filter(t=>!common.includes(t)):[];
  const onlyB=b?b.flavors.filter(t=>!common.includes(t)):[];
  const shown=[...new Set([...scopedFlavors,...common,...onlyA,...onlyB,...selected])];
  const points=shown.map(t=>({...netLayout[t],...manual.get(t),name:t,r:5+Math.sqrt(counts[t])*2.6}));
  const pointsById=Object.fromEntries(points.map(p=>[p.id,p]));
  const edges=[];
  shown.forEach((x,i)=>shown.slice(i+1).forEach(y=>{
    const n=co(scoped,x,y);
    const cmp=(a&&a.flavors.includes(x)&&a.flavors.includes(y))||(b&&b.flavors.includes(x)&&b.flavors.includes(y));
    if(n>=state.minCo||cmp)edges.push({x,y,n,cmp});
  }));
  edges.sort((l,r)=>Number(r.cmp)-Number(l.cmp)||r.n-l.n);
  const lines=edges.slice(0,Math.max(45,edges.filter(e=>e.cmp).length)).map(({x,y,n,cmp})=>{
    const p=pointsById[x],q=pointsById[y];
    const both=common.includes(x)&&common.includes(y);
    return `<line class="net-edge" data-from="${x}" data-to="${y}" x1="${p.x}" y1="${p.y}" x2="${q.x}" y2="${q.y}" stroke-width="${cmp?both?2.1:1.45:Math.min(1.4,.53+n*.24)}" opacity="${cmp?.92:Math.min(.63,.12+n*.14)}" style="${cmp?`stroke:${both?"#924250":"#8e6659"}`:""}"/>`;
  }).join("");
  const visible=labelPositions(points,cameras.net.z>1.36?24:11,10.7);
  const nodes=points.map(p=>{
    const t=p.id;
    const [ink,fill]=GROUPS[FLAVORS[t]];
    const on=state.filters.flavors.includes(t)||selected.includes(t);
    const color=common.includes(t)?"#8b4050":onlyA.includes(t)?"#ae5a69":onlyB.includes(t)?"#6f5e92":ink;
    const l=visible[t], top=coPartners(scoped,t).slice(0,2).map(([q,n])=>`${q} ${n} 次`).join("、");
    const tip=`${t} · ${counts[t]} 款${top?" · "+top:""}`;
    return `<g class="net-node" data-node="${t}" role="button" tabindex="0" aria-label="${esc(tip)}" aria-pressed="${state.filters.flavors.includes(t)}" data-action="flavor" data-value="${t}" data-tip="${esc(tip)}" transform="translate(${p.x},${p.y})"><circle fill="transparent" r="${Math.max(12,p.r)}"/><circle r="${p.r}" fill="${fill}" stroke="${color}" stroke-width="${on||common.includes(t)||onlyA.includes(t)||onlyB.includes(t)?2:1}"/>${l?`<text x="${l[0]}" y="${l[1]}" text-anchor="${l[2]}">${t}</text>`:""}</g>`;
  }).join("");
  return `<div class="net-controls controls"><label class="field tools-mini">共现阈值<select data-ui="minCo" aria-label="共现阈值">${[1,2,3,4].map(n=>`<option value="${n}" ${n===state.minCo?"selected":""}>≥ ${n} 次</option>`).join("")}</select></label>${flavorSelect()}</div><div class="graph-shell">${zoomTools("net")}<svg class="chart network-chart" viewBox="0 0 510 320" data-chart="net" aria-label="风味共现网络"><g transform="${camTransform("net")}" data-camera="net"><g class="net-lines">${lines}</g>${nodes}</g>${shown.length?"":`<text x="255" y="160" class="chart-label" text-anchor="middle">当前地理与设备条件下暂无样本</text>`}</svg></div><p class="panel-note" style="padding:6px 15px">点径对应出现次数。边宽与深浅对应共现次数。<br>网络保留其他风味供组合，地理与其他全局条件即时生效。${a&&b?" 玫瑰色为 A，紫色为 B，酒红色为共有。":""}</p>`;
}
function duration(d){return `${d.cook} 分钟${d.rest?` + 静置 ${d.rest} 分钟`:""}`;}
function dossier(d){
  if(!d)return `<div class="empty">在甜品星云或甜品详情中选择一款加入对比。</div>`;
  return `<article class="dossier"><div class="dossier-top">${dishImage(d)}<div><h3>${d.name}</h3><p>${d.en}</p><p>${d.country} · ${d.continent}</p></div></div><div class="tags">${d.flavors.map(t=>chip(t,false)).join("")}</div><dl><dt>甜度 / 难度（1–5 分）</dt><dd>${d.sweet} / ${d.level}</dd><dt>预计制作</dt><dd>${duration(d)}</dd><dt>原材料</dt><dd>${d.ingredients}</dd><dt>工具与宿舍条件</dt><dd>${d.equipment.join("、")} · ${d.dorm?"宿舍改编可行":"需符合相应厨房条件"}</dd></dl><details><summary>制作步骤</summary><ol>${d.steps.map(s=>`<li>${s}</li>`).join("")}</ol></details></article>`;
}
function compare(){
  const [a,b]=state.pair.map(id=>dict[id]);
  const shared=a&&b?intersection(a.flavors,b.flavors):[];
  const block=(title,fs)=>`<div><strong>${title}</strong>${fs.join("、")||"无"}</div>`;
  const metrics=a&&b?`<div class="compare-metrics">${[["甜度","sweet",5,"分"],["难度","level",5,"分"],["操作时间","cook",Math.max(a.cook,b.cook),"分钟"]].map(([label,key,max,unit])=>`<section><h3>${label}</h3><div><span class="metric-a">A</span><meter min="0" max="${max}" value="${a[key]}" aria-label="A ${label}"></meter><span>${a[key]} ${unit}</span></div><div><span class="metric-b">B</span><meter min="0" max="${max}" value="${b[key]}" aria-label="B ${label}"></meter><span>${b[key]} ${unit}</span></div></section>`).join("")}</div>`:"";
  return `<section class="panel pad compare" id="compare"><div class="compare-title"><div><span class="kicker">SIDE BY SIDE</span><h2>两款甜品，同桌对照</h2></div>${a&&b?button("compare-network","在网络图查看对比","","tag"):""}</div>
  ${a&&b?`<div class="intersection">${block("A · 独有",a.flavors.filter(t=>!shared.includes(t)))}${block("共有 · "+pct(sim(a,b)),shared)}${block("B · 独有",b.flavors.filter(t=>!shared.includes(t)))}</div>`:""}
  ${metrics}<div class="compare-grid">${dossier(a)}${dossier(b)}</div></section>`;
}
function tray(){
  return `<div class="tray"><div class="tags"><strong>对比 ${state.pair.length}/2</strong>${state.pair.map((id,i)=>button("remove-pair",`${i===0?"A":"B"} · ${dict[id].name} ×`,id,"tag")).join("")||`<span class="soft">从星图选取甜品</span>`}</div><div class="controls">${state.pair.length?button("clear-pair","退出对比","","quiet"):""}${state.pair.length?button("go-compare","查看档案","","tag"):""}</div></div>`;
}
function planetPage(rows){
  if(window.AtlasNebula)return window.AtlasNebula.render(rows);
  const q=rows.filter(d=>matches(d,state.planetSearch));
  const entry=q.find(d=>d.id===state.selected)||q[0];
  return `<div class="view wrap">${heading("planets")}${filterBar(rows)}<div class="panel filter-panel">${search("搜索篇目","planetSearch")}${continentSelect()}${flavorSelect()}</div>
  ${entry?recipe(entry):empty("暂无符合条件的篇目。")}${tray()}${compare()}</div>`;
}
function bars(rows){
  const values=CODES.map(c=>[c,rows.filter(d=>d.continent===c).length]);
  const max=Math.max(1,...values.map(([,n])=>n));
  return `<div class="bars" aria-label="各大洲样本分布">${values.map(([c,n])=>`<button class="bar-row" data-action="cont" data-value="${c}" data-tip="${c} · ${n} 款" aria-label="${c} ${n} 款，点击筛选"><span>${c}</span><span class="bar-rail"><b style="width:${n/max*100}%;background:${CONT[c][0]}"></b></span><strong>${n}</strong></button>`).join("")}</div><p class="panel-note">单位为款。条长按本图最大值等比例绘制。</p>`;
}
const scatterAxes={x:score=>99+(score-1)*115,y:score=>291-(score-1)*52};
function scatter(rows){
  const {x,y}=scatterAxes;
  const grids=[1,2,3,4,5].map(i=>`<path d="M${x(i)} 62V313 M66 ${y(i)}H595" stroke="#dfd3c7" stroke-width="1"/><text class="chart-label" x="${x(i)}" y="331" text-anchor="middle">${i}</text><text class="chart-label" x="49" y="${y(i)+4}" text-anchor="end">${i}</text>`).join("");
  const groups=new Map();
  for(const d of rows){
    const score=`${d.sweet}-${d.level}`;
    if(!groups.has(score))groups.set(score,[]);
    groups.get(score).push(d);
  }
  const dots=Array.from(groups.values(),group=>{
    // Keep each group centered on its score, with room for the dot outlines.
    const columns=Math.ceil(Math.sqrt(group.length*56/38));
    const lines=Math.ceil(group.length/columns);
    const spacing=Math.min(12,56/columns,38/lines);
    return group.map((d,index)=>{
      const line=Math.floor(index/columns);
      const lineSize=Math.min(columns,group.length-line*columns);
      const cx=x(d.sweet)+(index%columns-(lineSize-1)/2)*spacing;
      const cy=y(d.level)+(line-(lines-1)/2)*spacing;
      const selected=state.selected===d.id;
      const tip=`${d.name} · 甜度 ${d.sweet} 分 · 难度 ${d.level} 分${d.dorm?" · 宿舍版可做":""}`;
      return `<circle cx="${cx}" cy="${cy}" r="${spacing*.4}" fill="${CONT[d.continent][0]}" stroke="${selected?"#4f3036":"#fffaf1"}" stroke-width="${selected?spacing*.18:spacing*.1}" class="dot-point" data-action="detail" data-value="${d.id}" data-tip="${esc(tip)}" aria-label="${esc(tip)}" role="button" tabindex="0"/>`;
    }).join("");
  }).join("");
  return `<svg class="chart scatter-chart" viewBox="0 0 630 367" data-chart="scatter" aria-label="甜度和难度散点图，可以拖动框选区域">
  <rect x="66" y="62" width="529" height="251" fill="#fcfaf4"/><rect x="66" y="${y(2.5)}" width="${x(2.5)-66}" height="${313-y(2.5)}" fill="#e8eee2"/>
  ${grids}<text class="chart-label" x="79" y="53">制作难度 / 分</text><text class="chart-label" x="332" y="355" text-anchor="middle">甜度 / 分</text><text class="chart-label" x="${x(1.5)}" y="${y(2.5)+14}" text-anchor="middle" opacity=".87">低甜低难候选区</text>${dots}<rect id="brush-box" visibility="hidden" fill="#93596829" stroke="#874c57" stroke-dasharray="3 2" pointer-events="none"/>
  </svg>${legend(CONT)}<p class="panel-note" style="padding:8px 16px">拖动空白处可刷选甜度与难度区间。相同分值轻微错位，悬浮可看原始分值。</p>`;
}
function cloud(rows){
  const counts=freq(rows), names=sortFlavors(counts);
  const mode=state.cloud;
  const switches=`<div class="controls"><button class="seg" aria-pressed="${mode==="cloud"}" data-action="cloud" data-value="cloud">词云</button><button class="seg" aria-pressed="${mode==="groups"}" data-action="cloud" data-value="groups">分组</button><button class="seg" aria-pressed="${mode==="rank"}" data-action="cloud" data-value="rank">频次排行</button></div>`;
  const word=t=>`<button data-action="flavor" data-value="${t}" style="font-size:${14+Math.sqrt(counts[t])*4.5}px;--cloud-color:${GROUPS[FLAVORS[t]][0]}" data-tip="${t} · ${counts[t]} 款">${t}</button>`;
  const words=mode==="cloud"?`<div class="cloud">${names.map(word).join("")}</div>`:mode==="groups"?`<div class="cloud-groups">${Object.keys(GROUPS).map(g=>`<section><h3>${g}</h3><div class="cloud">${names.filter(t=>FLAVORS[t]===g).map(word).join("")}</div></section>`).join("")}</div>`:`<ol class="rank">${names.map(t=>`<li>${button("flavor",`${t} · ${counts[t]} 款`,t)}</li>`).join("")}</ol>`;
  return `<section class="panel pad"><div class="compare-title"><h2>风味字谱</h2>${switches}</div>${names.length?words:empty()}<p class="panel-note">字号或排名随当前样本的风味出现款数变化。点词语可筛选。</p></section>`;
}
function matrixFlavors(rows,counts=freq(rows),keepAll=false){
  const universe=keepAll?sortFlavors(globalFreq):sortFlavors(counts);
  const reach=f=>continents(rows.filter(d=>d.flavors.includes(f))).length;
  return [...universe].sort((a,b)=>
    (state.heatOrder==="coverage"?reach(b)-reach(a):0)||counts[b]-counts[a]||a.localeCompare(b,"zh-CN"));
}
function patternAnalysis(rows){
  const n=freq(rows), supported=sortFlavors(n);
  const combinations=new Map();
  for(const d of rows){
    const flavors=[...d.flavors].sort();
    flavors.forEach((a,i)=>flavors.slice(i+1).forEach(b=>{
      const key=a+":"+b;
      combinations.set(key,(combinations.get(key)||0)+1);
    }));
  }
  const ranking=[...combinations].sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0],"zh-CN")).slice(0,7);
  const byTag=supported.map(t=>[t,continents(rows.filter(d=>d.flavors.includes(t)))]);
  const reach=byTag.filter(([,c])=>c.length>=2).sort((a,b)=>b[1].length-a[1].length||n[b[0]]-n[a[0]]).slice(0,6);
  const regional=byTag.filter(([,c])=>c.length===1).sort((a,b)=>n[b[0]]-n[a[0]]).slice(0,6);
  const rank=(title,tags,fmt)=>`<section><h3>${title}</h3><div class="pattern-rows">${tags.map(fmt).join("")||"<p>当前样本暂无记录</p>"}</div></section>`;
  return `<section class="panel pad pattern-panel"><div class="compare-title"><div><h2>跨文化风味关系</h2><p class="panel-note">基于当前筛选结果 · 一款甜品内的标签组合计一次</p></div></div><div class="pattern-grid">
    ${rank("组合频次",ranking,([pair,c])=>`<button data-action="pattern" data-value="${pair}">${pair.replace(":"," × ")}<b>${c} 款</b></button>`)}
    ${rank("跨洲共有",reach,([f,c])=>`<button data-action="flavor" data-value="${f}">${f}<b>${c.length} 洲 / ${n[f]} 款</b></button>`)}
    ${rank("样本中的地域风味",regional,([f,c])=>`<button data-action="flavor" data-value="${f}">${f}<b>${c[0]} / ${n[f]} 款</b></button>`)}
  </div></section>`;
}
function heat(rows){
  const counts=freq(rows), sheet=matrixFlavors(rows,counts,true);
  const ratio=state.heat==="ratio";
  const values=CODES.map(c=>{
    const group=rows.filter(d=>d.continent===c);
    return {c,group,counts:freq(group)};
  });
  const max=Math.max(1,...values.flatMap(v=>Object.values(v.counts)));
  return `<section class="panel pad"><div class="compare-title"><div><h2>大洲 × 风味</h2><p class="panel-note">${ratio?"比例 = 当洲含该风味的款数 ÷ 当洲当前筛选样本数。":"次数 = 当洲当前筛选中含该风味的款数。"} 点格子联动地图与星图。</p></div><div class="controls"><button class="seg" data-action="heat" data-value="ratio" aria-pressed="${ratio}">比例</button><button class="seg" data-action="heat" data-value="count" aria-pressed="${!ratio}">次数</button>${choice("排列风味","heatOrder",{frequency:"按频次",coverage:"按跨洲覆盖"},state.heatOrder,"ui")}</div></div><div class="heat-shell"><table class="heat"><thead><tr><th scope="col">大洲</th>${sheet.map(t=>`<th scope="col" style="color:${counts[t]?GROUPS[FLAVORS[t]][0]:"#827266"}">${t}</th>`).join("")}</tr></thead><tbody>${values.map(({c,group,counts:byFlavor})=>`<tr><th scope="row">${c}</th>${sheet.map(t=>{
    const n=byFlavor[t], end=group.length, value=ratio?(end?n/end:0):n/max;
    const label=!end?"—":ratio?pct(value):n;
    const tip=`${c} · ${t} · ${n}/${end} 款${end?` · ${pct(n/end)}`:" · 暂无样本"}`;
    return `<td><button style="background:rgba(153,70,92,${.055+value*.8});color:${value>.68?"#fffdf7":"#472c31"}" ${!n?"disabled":""} data-action="cell" data-value="${c}:${t}" data-tip="${tip}" aria-label="${tip}">${label}</button></td>`;
  }).join("")}</tr>`).join("")}</tbody></table></div><p class="panel-note">浅色表示低值，深莓色表示高值。— 表示该洲的当前样本数为零。</p></section>`;
}
function resultTable(rows){
  const filtered=rows.filter(d=>matches(d,state.tableSearch));
  const keys=[["name","甜品"],["country","国家"],["sweet","甜度 / 分"],["level","难度 / 分"],["cook","制作 / 分钟"]];
  const sorted=[...filtered].sort((a,b)=>{
    const x=a[state.tableOrder],y=b[state.tableOrder];
    return (typeof x==="number"?x-y:x.localeCompare(y,"zh-CN"))*state.tableDir;
  });
  const pageSize=7, pages=Math.max(1,Math.ceil(sorted.length/pageSize));
  state.tablePage=clamp(state.tablePage,0,pages-1);
  const subset=sorted.slice(state.tablePage*pageSize,(state.tablePage+1)*pageSize);
  return `<section class="panel pad" style="margin-top:16px"><div class="compare-title"><h2>甜品检索表</h2>${search("搜索检索表","tableSearch")}</div>${subset.length?`<div class="table-shell"><table class="details-table"><thead><tr>${keys.map(([k,label])=>`<th scope="col" ${k===state.tableOrder?`aria-sort="${state.tableDir===1?"ascending":"descending"}"`:""}>${button("sort",label+(k===state.tableOrder?(state.tableDir===1?" ↑":" ↓"):""),k)}</th>`).join("")}<th scope="col">工具条件</th><th scope="col">档案</th></tr></thead><tbody>${subset.map(d=>`<tr><td><div class="title-cell">${dishImage(d,"thumb")}<strong>${d.name}</strong></div></td><td>${d.country}</td><td>${d.sweet}</td><td>${d.level}</td><td>${d.cook}</td><td>${d.dorm?"宿舍改编":d.equipment.includes("烤箱")?"需要烤箱":"需厨房条件"}</td><td>${button("detail","详情",d.id,"quiet")}</td></tr>`).join("")}</tbody></table></div>`:empty(state.tableSearch?"搜索与筛选组合下暂无匹配。":"暂无符合条件的甜品。")}<div class="pager"><span>${sorted.length} 款 · ${state.tablePage+1} / ${pages} 页</span><button data-action="page" data-value="-1" ${state.tablePage===0?"disabled":""}>上一页</button><button data-action="page" data-value="1" ${state.tablePage>=pages-1?"disabled":""}>下一页</button></div></section>`;
}
function analysisPage(rows){
  if(window.AtlasRadialAnalysis)return window.AtlasRadialAnalysis.render(rows);
  if(window.AtlasEditorialAnalysis)return window.AtlasEditorialAnalysis.render(rows);
  const counts=freq(rows), top=sortFlavors(counts)[0];
  const stats=[[rows.length,"匹配甜品 / 款"],[countries(rows).length,"涉及国家 / 个"],[sortFlavors(counts).length,"风味标签 / 类"],[rows.length?pct(rows.filter(d=>d.dorm).length/rows.length):"—","宿舍可复刻占比"]];
  const regions=CODES.map(c=>[c,rows.filter(d=>d.continent===c).length]).filter(([,n])=>n);
  const max=Math.max(0,...regions.map(([,n])=>n));
  const leaders=regions.filter(([,n])=>n===max).map(([c])=>c);
  const insight=top?`当前样本中，${top}出现于 ${counts[top]} 款甜品。${leaders.length===1?`${leaders[0]}收录最多，为 ${max} 款。`:`${leaders.join("、")}并列最多，各 ${max} 款。`}`:"当前筛选没有匹配样本。";
  return `<div class="view wrap">${heading("analysis")}${filterBar(rows)}<div class="panel filter-panel">${continentSelect()}${flavorSelect()}${range("甜度","sweet")}${range("难度","level")}${tick("宿舍友好","dorm")}${tick("节庆甜品","fest")}</div><div class="strip">${stats.map(([v,t])=>`<div class="stat"><b>${v}</b><span>${t}</span></div>`).join("")}</div><p class="insight"><span class="kicker">CURRENT FINDING</span>${insight}</p><div class="analysis-grid"><section class="panel">${panelHead("甜度与制作难度","横轴是甜度，纵轴是难度 · 1–5 分 · 大洲色标")}${scatter(rows)}</section><div class="analysis-side"><section class="panel pad"><h2>大洲分布</h2>${bars(rows)}</section>${cloud(rows)}</div></div>${heat(rows)}${patternAnalysis(rows)}${resultTable(rows)}</div>`;
}
function recipe(d, modalMode=false){
  return `<article class="${modalMode?"recipe":"recipe panel"}">${dishImage(d)}<div class="content">
  <h2>${d.name}</h2><p class="english">${d.en}</p><p class="panel-note">${d.country} · ${d.continent}${d.region?` · ${d.region}`:""}</p><div class="tags"><span class="key">${d.dorm?"宿舍简化改编":"参考食谱版本"}</span><span class="key">难度 ${d.level}/5</span><span class="key">${duration(d)}</span></div>
  <div class="tags">${d.flavors.map(t=>chip(t,!modalMode)).join("")}</div>
  <dl><dt>原料与参考用量</dt><dd>${d.ingredients}</dd><dt>需要的工具</dt><dd>${d.equipment.join("、")} · ${d.cold?"需要冷藏":"无需冷藏"} · ${d.flame?"使用明火":"无需明火"}</dd></dl>
  <details ${modalMode?"open":""}><summary>制作步骤与参考</summary><ol>${d.steps.map(s=>`<li>${s}</li>`).join("")}</ol><p class="panel-note">${d.adapt} ${d.source?`<a href="${d.source}" target="_blank" rel="noopener noreferrer">来源食谱</a>`:`<span class="source-tier">概览条目 · 无原始食谱链接</span>`}</p></details>
  <div class="controls" style="margin-top:12px">${button("pair-add","加入对比",d.id,"tag")}${modalMode?button("to-map","地图定位",d.id,"tag"):`<button class="tag only-spatial" data-spatial="workbench" data-value="${d.id}">放到工作台</button>`}</div></div></article>`;
}
function recipePage(rows){
  if(window.AtlasCollections)return window.AtlasCollections.manualBook(rows);
  const list=state.recipeOnly?rows.filter(d=>d.dorm):rows;
  return `<div class="view wrap">${heading("recipes")}${filterBar(rows)}<div class="panel filter-panel">${tick("仅显示宿舍简化版","recipeOnly",state.recipeOnly,"ui")}${choice("设备条件","gear",{"":"不限设备",...gearOptions})}${choice("冰箱","cold",{"":"不限",yes:"需要冰箱",no:"不需要冰箱"})}${choice("明火","flame",{"":"不限",no:"不使用明火",yes:"使用明火"})}${choice("最高难度","levelMax",{1:1,2:2,3:3,4:4,5:5})}${flavorSelect()}<span class="panel-note">${list.length} 款${state.recipeOnly?"宿舍简化版":""}</span></div>${list.length?`<div class="recipe-grid">${list.map(d=>recipe(d)).join("")}</div>`:empty("这组设备与风味条件下暂无食谱。")}${state.pair.length?tray():""}</div>`;
}
function showToast(message){
  const toast=document.querySelector("#toast");
  toast.textContent=message;
  clearTimeout(toastTimeout);
  toastTimeout=setTimeout(()=>{toast.textContent="";},2800);
}
function sound(){
  if(state.mute)return;
  const Audio=window.AudioContext||window.webkitAudioContext;
  if(!Audio)return;
  try{
    const ctx=new Audio();
    ctx.resume().catch(()=>{});
    [523.25,659.25,783.99,1046.5,783.99].forEach((note,index)=>{
      const at=ctx.currentTime+index*.115;
      const osc=ctx.createOscillator(),gain=ctx.createGain();
      osc.type="sine";osc.frequency.value=note;
      gain.gain.setValueAtTime(.001,at);
      gain.gain.exponentialRampToValueAtTime(.065,at+.012);
      gain.gain.exponentialRampToValueAtTime(.001,at+.44);
      osc.connect(gain).connect(ctx.destination);osc.start(at);osc.stop(at+.45);
    });
    setTimeout(()=>{ctx.close().catch(()=>{});},1100);
  }catch{}
}
function setPage(page){
  if(view()===page)render();
  else location.hash=page;
}
function render({keepFocus=true}={}){
  const current=view(), previous=lastView;
  const active=document.activeElement, oldScroll=window.scrollY;
  const searchKey=active?.dataset?.search;
  let start,end;
  if(searchKey){start=active.selectionStart;end=active.selectionEnd;}
  const condition=active?.dataset?.filter||active?.dataset?.ui||active?.dataset?.spatialInput;
  const pairTarget=active?.dataset?.folioPair;
  document.body.dataset.view=current;
  document.body.classList.toggle("reduce",state.reduce);
  const rows=items();
  window.AtlasSpatial?.detach();
  window.AtlasNebula?.detach();
  main.innerHTML=current==="welcome"?welcome():current==="atlas"?atlasPage(rows):current==="analysis"?analysisPage(rows):current==="planets"?planetPage(rows):recipePage(rows);
  main.setAttribute("aria-busy","false");
  window.AtlasSpatial?.attach(main,current,rows);
  if(current==="analysis")window.AtlasRadialAnalysis?.attach(main,rows);
  window.AtlasCollections?.mount(main,current,keepFocus?pairTarget:null);
  if(current==="planets")window.AtlasNebula?.attach(main);
  main.querySelector(".view")?.classList.toggle("steady",previous===current);
  document.querySelectorAll("[data-nav]").forEach(a=>{
    if(a.dataset.nav===current)a.setAttribute("aria-current","page");
    else a.removeAttribute("aria-current");
  });
  if(previous===current){
    if(keepFocus&&(searchKey||condition)){
      const element=searchKey?main.querySelector(`[data-search="${searchKey}"]`):main.querySelector(`[data-filter="${condition}"],[data-ui="${condition}"],[data-spatial-input="${condition}"]`);
      element?.focus({preventScroll:true});
      if(searchKey&&element&&start!==null)element.setSelectionRange(start,end);
    }
    window.scrollTo(0,oldScroll);
  }else window.scrollTo(0,0);
  lastView=current;
  tooltip.hidden=true;
}
function method(){
  return `<article><h3>数据与版本</h3><p>${D.length} 款甜品为手工策展样本，覆盖 ${countries(D).length} 个国家和 ${continents(D).length} 个大洲。产地指所收录食谱版本的文化归属，跨地区情况在档案标注。原料与做法参考各档案所列食谱；配方、甜度、难度、时间及可复刻性是编辑标注。图片为数字绘制的示意插画。样本分两级来源：其中 ${D.filter(d=>d.source).length} 款附原始食谱链接，其余按国家普查补充的条目为概览型记录，标注文化背景、原料构成与简化做法，不附外链。</p></article>
  <article><h3>评分与设备</h3><p>甜度从 1（很轻）至 5（浓甜），按该版本糖脂、甜馅和感官描述估计。难度 1 为简单装配，2 为一次加热或少量操作，3 为多步骤或需要控制火候，4 为烘烤等技术操作，5 为多项技术步骤。宿舍友好看工具、烹调步骤与活动用时，需冷藏的版本单独标出。仅热水标签表示可用即食食材完成，不代表冷藏条件已经满足。</p></article>
  <article><h3>统计与联动</h3><p>每个标准风味在同一甜品只计一次，例如可可含可可粉与本样本中的巧克力风味，椰香包含椰奶与干椰蓉。大洲热力图的占比使用该洲当前筛选款数作分母。同选多个风味时要求每款同时具备。跨洲覆盖度 B(f) = 含该风味的大洲数 ÷ 全样本涉及大洲数。B(f) 会受样本选择影响，共现表示同一食谱内共同出现。</p><p>甜品星云使用 Jaccard 相似度驱动力导向布局。相似度等于共有风味数除以风味并集数，具体数值可在星云档案和双甜品对比中查看。</p></article>
  <article><h3>地图底图</h3><p><a href="https://www.naturalearthdata.com/downloads/110m-cultural-vectors/110m-admin-0-countries/" target="_blank" rel="noopener noreferrer">Natural Earth 1:110m Admin 0 Countries</a> · v5.1.2，公共领域。点标记反映地理采样位置，暂无样本地区只表示图鉴尚未收录。</p></article>
  <article><h3>显示与音效</h3><div class="controls">${button("mute",state.mute?"音效已关闭":"音效已开启")}${button("reduce",state.reduce?"减少动效已开启":"减少动效已关闭")}</div><p>界面音效与右下角的 Jingle Bells 背景音乐彼此独立：前者随这里的按钮静音，后者需在播放器上单独开关。旋律为公有领域作品，由浏览器实时合成，不加载外部音频文件。</p></article>`;
}
function dialog(title,content){
  modal.classList.remove("collection-dialog","collection-comparison","collection-specimen-dialog");
  document.querySelector("#dialog-content").innerHTML=`<div class="dialog-body"><div class="dialog-head"><h2>${title}</h2><button data-action="close" aria-label="关闭对话框">×</button></div>${content}</div>`;
  if(!modal.open)modal.showModal();
}
function compareAdd(id){
  if(state.pair.includes(id)){showToast("这款甜品已在对比中。");return;}
  if(state.pair.length<2){
    state.pair.push(id);
    render();
    showToast(`已加入 ${dict[id].name}，当前 ${state.pair.length}/2`);
    return;
  }
  dialog("更换对比甜品",`<p>将 ${dict[id].name} 换入哪一侧？</p><div class="controls" style="margin-top:14px">${state.pair.map((current,i)=>button("replace",`替换 ${i===0?"A":"B"} · ${dict[current].name}`,`${i}:${id}`)).join("")}${button("close","取消","","quiet")}</div>`);
}
function newBridgePair(ids){
  state.pair=ids;
  state.selected=ids[0];
  if(window.AtlasSpatial)window.AtlasSpatial.app.showCompare=true;
  const go=()=>window.AtlasCollections?window.AtlasCollections.openCompare():document.querySelector("#compare")?.scrollIntoView({behavior:slowMotion()?"auto":"smooth"});
  setPage("planets");
  setTimeout(go,100);
}
function savePreference(key){
  try{localStorage.setItem("sweet-atlas-"+key,String(state[key]));}catch{}
}
for(const key of ["mute","reduce"]){
  try{state[key]=localStorage.getItem("sweet-atlas-"+key)==="true";}catch{}
}
function slowMotion(){return state.reduce||matchMedia("(prefers-reduced-motion: reduce)").matches;}
function resetFilters(){
  state.filters={...defaults,flavors:[]};
  state.inspect="";
  state.tablePage=0;
  state.planetSearch="";
  state.nebulaGroup="";
  state.tableSearch="";
  state.recipeSearch="";
  state.recipePage=0;
  render();
}
function filterChanged(key,value){
  const f=state.filters;
  f[key]=value;
  if(key==="continent"&&f.country&&COUNTRY[f.country][1]!==value&&value)f.country="";
  if(/Min$/.test(key)&&f[key]>f[key.replace("Min","Max")])f[key.replace("Min","Max")]=f[key];
  if(/Max$/.test(key)&&f[key]<f[key.replace("Max","Min")])f[key.replace("Max","Min")]=f[key];
  state.tablePage=0;
  state.recipePage=0;
  render();
}
function addFlavor(value){
  const f=state.filters;
  f.flavors=f.flavors.includes(value)?f.flavors.filter(t=>t!==value):[...f.flavors,value];
  state.inspect=value;
  state.tablePage=0;
  state.recipePage=0;
  render();
}
function selectDessert(id){
  state.selected=id;
  state.inspect=dict[id].flavors[0];
  if(view()==="atlas")selectCountry(dict[id].cc,false);
  else render();
}
function selectCountry(id, toggle=true){
  if(!COUNTRY[id])return;
  const f=state.filters;
  f.country=toggle&&f.country===id?"":id;
  if(f.country&&f.continent&&f.continent!==COUNTRY[id][1])f.continent="";
  if(state.selected&&dict[state.selected].cc!==id)state.selected=null;
  state.tablePage=0;
  render();
  if(f.country){
    const at=polar(COUNTRY[id][2],COUNTRY[id][3]);
    centerCamera("map",at[0],at[1],1.65);
  }else centerCamera("map",400,212,1);
}
function goMap(id){
  const d=dict[id];
  state.selected=id;
  state.filters.country=d.cc;
  if(state.filters.continent!==d.continent)state.filters.continent="";
  state.inspect=d.flavors[0];
  if(view()==="atlas")window.AtlasImmersive?.showCountry(d.cc,d.country);
  else window.AtlasImmersive?.showCountry(d.cc,d.country,true);
  setPage("atlas");
  setTimeout(()=>{const at=polar(COUNTRY[d.cc][2],COUNTRY[d.cc][3]);centerCamera("map",at[0],at[1],1.65);},60);
}
function action(el){
  const {action:name,value:v,key}=el.dataset;
  switch(name){
    case "start": if(window.AtlasSpatial)window.AtlasSpatial.launch();else{sound();setPage("atlas");}break;
    case "mute": state.mute=!state.mute;savePreference("mute");if(modal.open)dialog("口径与来源",method());else render();break;
    case "reduce": state.reduce=!state.reduce;savePreference("reduce");document.body.classList.toggle("reduce",state.reduce);dialog("口径与来源",method());break;
    case "method":dialog("口径与来源",method());break;
    case "close":modal.close();break;
    case "clear":resetFilters();break;
    case "remove-filter":
      if(key==="flavor")addFlavor(v);
      else if(key==="sweet"||key==="level"){state.filters[key+"Min"]=1;state.filters[key+"Max"]=5;render();}
      else filterChanged(key,defaults[key]);
      break;
    case "atlas-map-country":if(window.AtlasImmersive)window.AtlasImmersive.showCountry(v,el.dataset.name);else selectCountry(v);break;
    case "country":if(view()==="atlas"&&window.AtlasImmersive)window.AtlasImmersive.showCountry(v);else selectCountry(v);break;
    case "flavor":addFlavor(v);break;
    case "select-dessert":case "planet":selectDessert(v);break;
    case "nebula-pick":window.AtlasNebula?.pick(v);break;
    case "detail":{
      const record=dict[v];
      if(!record)break;
      if(view()==="planets"){
        state.selected=v;
        state.inspect=record.flavors[0];
        if(window.AtlasCollections){window.AtlasCollections.openSpecimen(record);break;}
      }
      if(!window.AtlasSpatial?.openDish(record)){
        dialog("甜品档案",recipe(record,true));
        if(["planets","recipes"].includes(view()))modal.classList.add("collection-dialog");
      }
      break;
    }
    case "to-map":if(modal.open)modal.close();goMap(v);break;
    case "pair-add":{
      const inSpecimen=modal.classList.contains("collection-specimen-dialog")&&modal.open;
      compareAdd(v);
      if(inSpecimen&&state.pair.includes(v)){el.textContent="已加入对比";el.disabled=true;}
      break;
    }
    case "replace":{
      const [slot,id]=v.split(":");
      state.pair[Number(slot)]=id;modal.close();render();showToast(`已换入 ${dict[id].name}`);break;
    }
    case "remove-pair":state.pair=state.pair.filter(id=>id!==v);render();break;
    case "clear-pair":state.pair=[];render();break;
    case "go-compare":
      if(view()==="planets")window.AtlasCollections?.openCompare();
      else{setPage("planets");setTimeout(()=>window.AtlasCollections?.openCompare(),80);}
      break;
    case "compare-network":
      if(modal.open)modal.close();
      window.AtlasImmersive?.showComparisonNetwork(view()!=="atlas");
      setPage("atlas");
      break;
    case "manual-page":window.AtlasCollections?.step(v);break;
    case "recipe-index":window.AtlasCollections?.openRecipe(v);break;
    case "bridge-pair":{
      const ids=v.split(":");
      if(!state.pair.length||state.pair.join(":")===v)newBridgePair(ids);
      else dialog("更换当前对比",`<p>要把对比更换为 ${dict[ids[0]].name} 与 ${dict[ids[1]].name} 吗？</p><div class="controls" style="margin-top:14px">${button("confirm-bridge","更换这组对比",v,"primary")}${button("close","取消")}</div>`);
      break;
    }
    case "confirm-bridge":modal.close();newBridgePair(v.split(":"));break;
    case "page":state.tablePage+=Number(v);render();break;
    case "sort":state.tableDir=state.tableOrder===v?-state.tableDir:1;state.tableOrder=v;state.tablePage=0;render();break;
    case "heat":case "cloud":state[name]=v;render();break;
    case "pattern":state.filters.flavors=[...new Set([...state.filters.flavors,...v.split(":")])];state.inspect=v.split(":")[0];state.tablePage=0;render();break;
    case "cont":filterChanged("continent",state.filters.continent===v?"":v);break;
    case "cell":{
      const [c,t]=v.split(":");
      if(state.filters.country&&COUNTRY[state.filters.country][1]!==c)state.filters.country="";
      state.filters.continent=c;
      if(!state.filters.flavors.includes(t))state.filters.flavors=[...state.filters.flavors,t];
      state.inspect=t;state.tablePage=0;render();break;
    }
    case "zoom":{
      const [id,op]=v.split(":");const [w,h]=dimensions[id];
      if(op==="reset")centerCamera(id,w/2,h/2,1);
      else zoomAt(id,w/2,h/2,Number(op),true);
      break;
    }
  }
}
document.addEventListener("click",e=>{
  const spatial=e.target.closest("[data-spatial]");
  if(spatial){window.AtlasSpatial?.handle(spatial);return;}
  const el=e.target.closest("[data-action]");
  if(!el)return;
  if(Date.now()<(suppressClick||0)){e.preventDefault();return;}
  action(el);
});
document.addEventListener("keydown",e=>{
  if(e.key==="Escape"&&!modal.open&&view()==="atlas"&&window.AtlasImmersive?.isOpen()){
    e.preventDefault();window.AtlasImmersive.close();return;
  }
  if(e.key==="Escape"&&!modal.open&&document.body.classList.contains("room-on")&&main.querySelector(".room-layer:not([hidden])")){
    e.preventDefault();window.AtlasImmersive?.openRoom("");return;
  }
  if((e.key==="Enter"||e.key===" ")&&e.target.matches("svg [role=button]")){
    e.preventDefault();
    action(e.target);
  }
});
document.addEventListener("change",e=>{
  if(e.target.dataset.spatialInput){window.AtlasSpatial?.change(e.target);return;}
  const el=e.target,k=el.dataset.filter||el.dataset.ui;
  if(!k)return;
  const value=el.type==="checkbox"?el.checked:/^(sweet|level)(Min|Max)$/.test(k)||k==="minCo"?Number(el.value):el.value;
  if(el.dataset.filter)filterChanged(k,value);
  else if(k==="addFlavor"){if(value&&!state.filters.flavors.includes(value))addFlavor(value);else el.value="";}
  else{
    if(k==="recipeOnly"||k==="recipeSort")state.recipePage=0;
    state[k]=value;render();
  }
});
document.addEventListener("input",e=>{
  const k=e.target.dataset.search;
  if(!k)return;
  state[k]=e.target.value;
  state.tablePage=0;
  if(k==="recipeSearch")state.recipePage=0;
  render();
});
window.addEventListener("hashchange",()=>render({keepFocus:false}));
modal.addEventListener("click",e=>{if(e.target===modal)modal.close();});
document.querySelector(".skip").addEventListener("click",e=>{
  e.preventDefault();
  main.focus({preventScroll:true});
  main.scrollIntoView({behavior:"instant"});
});

function coordinates(svg,e){
  const pt=svg.createSVGPoint();
  pt.x=e.clientX;pt.y=e.clientY;
  return pt.matrixTransform(svg.getScreenCTM().inverse());
}
const transitions={};
function keepCamera(id,c){
  const [w,h]=dimensions[id];
  return {z:c.z,x:clamp(c.x,w*(.35-c.z),w*.65),y:clamp(c.y,h*(.36-c.z),h*.64)};
}
function applyCamera(id,c){
  cameras[id]=keepCamera(id,c);
  const el=main.querySelector(`[data-camera="${id}"]`);
  if(el)el.setAttribute("transform",camTransform(id));
  if(id==="map"){
    el?.querySelectorAll(".map-name").forEach(t=>{
      t.style.display=c.z>1.42||t.parentElement.dataset.value===state.filters.country?"":"none";
    });
  }
}
function animateCamera(id,target,animate){
  clearTimeout(transitions[id]?.timer);
  cancelAnimationFrame(transitions[id]?.frame);
  const c={...cameras[id]};
  const labelThreshold=id==="planet"?1.35:1.36;
  const relabel=id!=="map"&&(target.z>labelThreshold)!==(c.z>labelThreshold);
  if(!animate||slowMotion()){applyCamera(id,target);if(relabel&&animate)render();return;}
  const from=performance.now(), t={frame:null,timer:null};
  transitions[id]=t;
  function loop(now){
    const ease=1-(1-clamp((now-from)/260,0,1))**3;
    applyCamera(id,{z:c.z+(target.z-c.z)*ease,x:c.x+(target.x-c.x)*ease,y:c.y+(target.y-c.y)*ease});
    if(ease<1)t.frame=requestAnimationFrame(loop);
    else if(relabel)render();
  }
  t.frame=requestAnimationFrame(loop);
}
function centerCamera(id,x,y,z){
  const [w,h]=dimensions[id];
  const target={z,x:w/2-x*z,y:h/2-y*z};
  if(id==="planet"&&z<=1.1){
    target.x=clamp(target.x,w*(1-z),0);
    target.y=clamp(target.y,h*(1-z),0);
  }
  animateCamera(id,target,true);
}
function zoomAt(id,x,y,factor,animate=false){
  const c=cameras[id],z=clamp(c.z*factor,1,dimensions[id][2]),ratio=z/c.z;
  if(z===c.z)return;
  animateCamera(id,{z,x:x-(x-c.x)*ratio,y:y-(y-c.y)*ratio},animate);
  if(!animate&&id!=="map"){
    const t=transitions[id]||={};
    clearTimeout(t.timer);
    t.timer=setTimeout(()=>render(),125);
  }
}
main.addEventListener("wheel",e=>{
  const chart=e.target.closest("[data-chart]");
  if(!chart||chart.dataset.chart==="scatter")return;
  e.preventDefault();
  const p=coordinates(chart,e);
  zoomAt(chart.dataset.chart,p.x,p.y,Math.exp(-clamp(e.deltaY,-95,95)*.003));
},{passive:false});
main.addEventListener("pointerdown",e=>{
  const svg=e.target.closest("[data-chart]");
  if(!svg||e.button!==0)return;
  const id=svg.dataset.chart;
  if(id==="scatter"&&e.target.closest("[data-action]"))return;
  const p=coordinates(svg,e);
  const node=id==="net"?e.target.closest("[data-node]"):null;
  cancelAnimationFrame(transitions[id]?.frame);
  const nodeMatrix=node?.transform.baseVal.getItem(0).matrix;
  activeDrag={id,svg,node,from:p,was:false,c:{...cameras[id]},px:e.clientX,py:e.clientY,
    loc:nodeMatrix?{x:nodeMatrix.e,y:nodeMatrix.f}:null};
});
main.addEventListener("pointermove",e=>{
  const d=activeDrag;
  if(!d)return;
  if(!d.was&&Math.hypot(e.clientX-d.px,e.clientY-d.py)<4)return;
  if(!d.was){d.svg.setPointerCapture(e.pointerId);d.was=true;tooltip.hidden=true;}
  const p=coordinates(d.svg,e), dx=p.x-d.from.x,dy=p.y-d.from.y;
  if(d.id==="scatter"){
    const b=d.svg.querySelector("#brush-box");
    b.setAttribute("visibility","visible");
    b.setAttribute("x",Math.min(p.x,d.from.x));b.setAttribute("width",Math.abs(dx));
    b.setAttribute("y",Math.min(p.y,d.from.y));b.setAttribute("height",Math.abs(dy));
  }else if(d.node){
    const key=d.node.dataset.node;
    const x=clamp(d.loc.x+dx/d.c.z,18,492),y=clamp(d.loc.y+dy/d.c.z,18,302);
    manual.set(key,{x,y});
    d.node.setAttribute("transform",`translate(${x},${y})`);
    d.svg.querySelectorAll(`line[data-from="${key}"]`).forEach(line=>{line.setAttribute("x1",x);line.setAttribute("y1",y);});
    d.svg.querySelectorAll(`line[data-to="${key}"]`).forEach(line=>{line.setAttribute("x2",x);line.setAttribute("y2",y);});
  }else applyCamera(d.id,{...d.c,x:d.c.x+dx,y:d.c.y+dy});
});
function finishDrag(e){
  const d=activeDrag;
  activeDrag=null;
  if(!d?.was)return;
  suppressClick=Date.now()+90;
  if(d.id==="scatter"){
    if(e.type==="pointercancel"){d.svg.querySelector("#brush-box").setAttribute("visibility","hidden");return;}
    const p=coordinates(d.svg,e), {x,y}=scatterAxes;
    const scores=[1,2,3,4,5];
    const enclosed=(axis,a,b)=>scores.filter(n=>axis(n)>=Math.min(a,b)-6&&axis(n)<=Math.max(a,b)+6);
    const sx=enclosed(x,d.from.x,p.x),sy=enclosed(y,d.from.y,p.y);
    if(sx.length&&sy.length){
      Object.assign(state.filters,{sweetMin:sx[0],sweetMax:sx.at(-1),levelMin:sy[0],levelMax:sy.at(-1)});
      state.tablePage=0;
      state.recipePage=0;
      render();
      showToast("框选已应用到其他视图。");
    }else d.svg.querySelector("#brush-box").setAttribute("visibility","hidden");
  }else if(d.node)render();
}
main.addEventListener("pointerup",finishDrag);
main.addEventListener("pointercancel",finishDrag);
function netFocus(key){
  const graph=main.querySelector(".network-chart");
  if(!graph)return;
  const connected=new Set(key?[key]:[]);
  graph.querySelectorAll(".net-edge").forEach(line=>{
    const hit=key&&(line.dataset.from===key||line.dataset.to===key);
    if(hit){connected.add(line.dataset.from);connected.add(line.dataset.to);}
    line.style.opacity=key?hit?".92":".075":"";
  });
  graph.querySelectorAll(".net-node").forEach(node=>node.classList.toggle("net-dim",!!key&&!connected.has(node.dataset.node)));
}
document.addEventListener("pointerover",e=>{
  if(activeDrag?.was)return;
  const target=e.target.closest("[data-tip]");
  if(!target||target.contains(e.relatedTarget))return;
  tooltip.textContent=target.dataset.tip;
  tooltip.hidden=false;
  tooltip.style.left=Math.min(e.clientX+12,innerWidth-tooltip.offsetWidth-9)+"px";
  tooltip.style.top=Math.min(e.clientY+12,innerHeight-tooltip.offsetHeight-9)+"px";
  if(target.dataset.node)netFocus(target.dataset.node);
});
document.addEventListener("pointerout",e=>{
  const target=e.target.closest("[data-tip]");
  if(!target||target.contains(e.relatedTarget))return;
  tooltip.hidden=true;
  if(target.dataset.node)netFocus("");
});

render();
