(() => {
  "use strict";

  const charts = window.AtlasRadialCharts;
  const research = window.AtlasResearch;
  const regions = [
    ["北美洲", research.colors.北美洲, "#eb8768"],
    ["南美洲", research.colors.南美洲, "#f0b753"],
    ["非洲", research.colors.非洲, "#ae92ae"],
    ["欧洲", research.colors.欧洲, "#df6a56"],
    ["亚洲", research.colors.亚洲, "#62aba5"],
    ["大洋洲", research.colors.大洋洲, "#678eab"]
  ];
  const regionColors = new Map(regions.map(([name, color]) => [name, color]));
  const topics = {
    geo: ["地域分布", "一张甜味地图", "不同风土，怎样汇成一份世界甜品图鉴？", "GEOGRAPHY"],
    cluster: ["风味聚类", "味道怎样相遇", "从原料与甜度里辨认三组相近的甜品，以及它们共享的原料。", "SIMILARITY"]
  };
  const shade = ["#e4ded1", "#8ab5a7", "#eeb364", "#d35743", "#8c263c"];
  const classNames = ["无样本", "1 款", "2–3 款", "4–6 款", "7 款以上"];
  const mapClass = n => n === 0 ? 0 : n === 1 ? 1 : n < 4 ? 2 : n < 7 ? 3 : 4;
  const ratio = (n, all) => all ? n / all : 0;
  const percent = (n, all) => all ? pct(n / all) : "—";
  let activeTopic = "geo", previousGeography = null, metric="flavor", targetFeature="", heatOrder="frequency";
  let rankBy="count", rankDirection="desc", compareRegions=["", ""], selectedCluster=null;
  const ringMetric={flavor:"特定风味",ingredient:"特定原料",sweet:"甜度均分",dorm:"宿舍友好"};
  let expanded="", filterOpen=false;
  let priorMarks=null;
  const markSelector="[data-analysis-key],svg .dot-point,svg .research-dot";
  function markKey(mark){return mark.dataset.analysisKey||mark.closest("[data-research-figure]")?.dataset.researchFigure+":"+mark.dataset.value;}
  function rememberMarks(host){
    if(slowMotion())return;
    priorMarks=new Map([...host.querySelectorAll(markSelector)].map(mark=>{
      const {x,y}=mark.getBoundingClientRect();return [markKey(mark),{x,y}];
    }));
  }
  function animateMarks(host){
    const old=priorMarks;priorMarks=null;
    if(!old||slowMotion())return;
    for(const mark of host.querySelectorAll(markSelector)){
      const before=old.get(markKey(mark));
      if(!before)continue;
      const {x,y}=mark.getBoundingClientRect(), matrix=mark.getScreenCTM?.();
      const dx=(before.x-x)/(matrix?.a||1),dy=(before.y-y)/(matrix?.d||1);
      if(Math.abs(dx)+Math.abs(dy)<2||Math.abs(dx)+Math.abs(dy)>600)continue;
      mark.animate([{transform:`translate(${dx}px,${dy}px)`},{transform:"none"}],{duration:380,easing:"cubic-bezier(.21,.66,.28,1)"});
    }
  }
  function clearAnalysisSelection(){compareRegions=["",""];selectedCluster=null;}

  const silk=window.AtlasSilk;
  const strokes=silk.tracks;
  const mapOrigin=[164,156], mapScale=[1.135,.967];

  function measure(rows) {
    const countryCounts = new Map();
    for (const d of rows) countryCounts.set(d.cc, (countryCounts.get(d.cc) || 0) + 1);
    const countryRows = [...countryCounts].map(([id,n]) => {
      const [name,region] = COUNTRY[id];
      return {id,n,name,region};
    }).sort((a,b) => b.n-a.n || a.name.localeCompare(b.name,"zh-CN"));
    const options=metric==="ingredient"?charts.ingredientRank(rows).map(([name])=>name):sortFlavors(freq(rows));
    const feature=options.includes(targetFeature)?targetFeature:options[0]||"";
    const regional = regions.map(([name,color,light]) => {
      const records=rows.filter(d=>d.continent===name), samples=records.length;
      const count=key=>records.filter(key).length;
      const dorm=count(d=>d.dorm);
      const score=research.average(records.map(d=>d.sweet));
      const frequency=metric==="ingredient"?count(d=>charts.ingredients(d).has(feature)):count(d=>d.flavors.includes(feature));
      const shares={flavor:ratio(frequency,samples),ingredient:ratio(frequency,samples),sweet:score/5,dorm:ratio(dorm,samples)};
      const note=metric==="sweet"?`${score.toFixed(2)} / 5 分`:metric==="dorm"?`${dorm} / ${samples} 款`: `${frequency} / ${samples} 款`;
      return {name, color, light, samples, records, countries:countryRows.filter(d=>d.region===name).length,dorm,shares,note};
    });
    return {n:rows.length, countries:countryRows.length, countryRows, countryCounts, regional,feature,options};
  }

  function stops(model) {
    return strokes.flatMap(stroke => {
      let offset = 0;
      const distribution=stroke.key==="samples"||stroke.key==="countries";
      const count = stroke.key === "samples" ? model.n : model.countries;
      return model.regional.map(region => {
        const start = offset;
        const capacity=distribution?ratio(region[stroke.key],count):ratio(region.samples,model.n);
        const reading=stroke.key==="dorm"?region.shares.dorm:region.shares[metric];
        const share=distribution?capacity:capacity*reading;
        const value=distribution?region[stroke.key]:region.samples;
        offset += capacity;
        const label=stroke.key==="samples"?`${value} 款，占 ${pct(share)}`:stroke.key==="countries"?`${value} 国，占 ${pct(share)}`:stroke.key==="dorm"?
          `宿舍友好 ${region.dorm} / ${value} 款 · ${pct(reading)}`:`${ringMetric[metric]}${["flavor","ingredient"].includes(metric)?"「"+model.feature+"」":""} · ${region.note} · 轨道占比 ${pct(reading)}`;
        return {stroke, region, start, share, value, capacity, label, key:stroke.key + ":" + region.name};
      });
    });
  }

  function ribbons(model) {
    const data=stops(model);
    const order=["dorm","samples","countries","composition"];
    const draw=order.flatMap(key=>data.filter(d=>d.stroke.key===key));
    const gradients=draw.map(({stroke,region,start,share,capacity})=>silk.segmentPaint(stroke,region,model.regional.indexOf(region),start,Math.min(1,start+(capacity||share||.02)))).join("");
    const surfaces=draw.map(({stroke,region,start,share,value,key,capacity,label})=>{
      const end=Math.min(1,start+share);
      const full=Math.min(1,start+capacity);
      const tip=`${region.name} · ${label}`;
      const point=silk.derive(stroke,end,-.30*stroke.edge);
      const surface=silk.layers(stroke,start,end).map(([name,d])=>`<path class="silk-${name}" data-silk-layer="${name}" d="${d}" ${name==="body"?`fill="url(#silk-${stroke.key}-${model.regional.indexOf(region)})"`:""}/>`).join("");
      const datum=`role="button" tabindex="0" data-action="cont" data-value="${region.name}" aria-label="${esc(tip)}"`;
      return `<g class="paper-band" data-paper-region="${region.name}" data-ribbon="${key}" data-tip="${esc(tip)}" ${value?datum:'aria-hidden="true"'}>
        ${stroke.key==="composition"||stroke.key==="dorm"?`<path class="silk-scale" d="${silk.strip(stroke,start,full)}"/>`:""}
        ${surface}
        ${share?`<circle class="paper-stop silk-stop" cx="${point.x}" cy="${point.y}" r="${stroke.key==="samples"?2.9:2}" fill="url(#silk-jewel)"/>`:""}
      </g>`;
    }).join("");
    const jewels=data.filter(d=>d.stroke.key==="samples").map(({stroke,region,start,share})=>region.records.map((d,i)=>{
      const t=start+share*(i+.48)/region.records.length;
      const point=silk.derive(stroke,t,-.29+(.09*Math.sin(i*2.35)));
      const title=`${d.name} · ${d.country} · 查看档案`;
      return `<circle class="paper-dessert-tick" cx="${point.x}" cy="${point.y}" r="${i===0?2.45:1.55}" data-action="detail" data-value="${d.id}" data-paper-region="${region.name}" data-tip="${esc(title)}" aria-label="${esc(title)}" tabindex="0" role="button"/>`;
    }).join("")).join("");
    return `<defs>${silk.defs()}${gradients}</defs>
      <g class="silk-engraving" aria-hidden="true">
        <path d="M75 332C192 170 414 61 651 70S1040 82 1147 182"/>
        <path d="M1142 464C1071 526 950 578 822 608M83 436C116 564 347 617 539 622"/>
        <circle cx="75" cy="332" r="2"/><circle cx="1142" cy="464" r="2"/><circle cx="822" cy="608" r="2"/>
      </g>
      <g class="silk-backing">
        <path class="silk-fold" d="M153 294C116 341 99 405 167 466C282 571 563 636 821 586C863 577 902 563 936 548C913 576 867 592 825 602C578 656 278 598 151 494C77 432 85 364 153 294Z" fill="url(#silk-fold)" aria-hidden="true"/>
        <path class="silk-fold-edge" d="M115 387C112 442 169 488 268 526C426 588 619 614 794 590" aria-hidden="true"/>
        <g class="silk-surfaces">${surfaces}</g>
      </g><g class="paper-samples">${jewels}</g>
      <path class="silk-connector" d="" pathLength="1" aria-hidden="true"/>`;
  }
  function world(model) {
    const lifts = {USA:[40,13], FRA:[17,-29], ITA:[29,6], CHN:[23,-32], BRA:[21,25], AUS:[-24,-16], IND:[16,23], JPN:[20,-17]};
    const labels = model.countryRows.filter(d=>lifts[d.id] && (d.n>=3 || d.id===state.filters.country)).slice(0,5);
    return `<g class="paper-world" transform="translate(${mapOrigin.join(" ")}) scale(${mapScale.join(" ")})">
      <g class="paper-water-label" aria-hidden="true"><text x="29" y="244">PACIFIC</text><text x="296" y="215">ATLANTIC</text><text x="548" y="303">INDIAN</text></g>
      ${GEO.map(([id,name,region,path]) => {
        const n = model.countryCounts.get(id) || 0;
        const detail = `${name} · ${n ? n + " 款" : "当前无样本"}`;
        const selectable = Boolean(COUNTRY[id]);
        return `<path class="paper-country${n?" has-records":""}" d="${path}" fill="${shade[mapClass(n)]}" data-paper-country="${id}" data-paper-region="${esc(region)}" data-tip="${esc(detail)}" ${selectable?`data-action="country" data-value="${id}"`:""}><title>${esc(detail)}</title></path>`;
      }).join("")}
      ${model.countryRows.map(({id,n,name,region}) => {
        const [, ,lon,lat]=COUNTRY[id], [x,y]=polar(lon,lat);
        return `<circle cx="${x}" cy="${y}" r="2.65" fill="#213f54" stroke="#fff6e3" stroke-width="1.05" data-action="country" data-value="${id}" data-paper-country="${id}" data-paper-region="${region}" data-tip="${esc(name+" · "+n+" 款")}" role="button" tabindex="0" aria-label="${esc(name+" · "+n+" 款")}"/>`;
      }).join("")}
      ${labels.map(({id,n,name,region}) => {
        const [, ,lon,lat] = COUNTRY[id], [x,y]=polar(lon,lat), [dx,dy]=lifts[id], dir=Math.sign(dx);
        return `<g class="paper-place-label" data-paper-country="${id}" data-paper-region="${region}" pointer-events="none">
          <path d="M${x} ${y}l${dx*.52} ${dy}h${dx*.48}"/>
          <text x="${x+dx+dir*4}" y="${y+dy+3}" text-anchor="${dir>0?"start":"end"}">${name} ${n}</text></g>`;
      }).join("")}
    </g>`;
  }

  function geography(model) {
    const map=`<figure class="paper-atlas" aria-label="世界甜品地域分布">
      <svg viewBox="64 57 1150 573" preserveAspectRatio="none" class="paper-map" role="group" aria-label="世界甜品样本地图和四条地域统计带">
        ${world(model)}${ribbons(model)}
      </svg>
      <figcaption class="paper-map-notes"><div class="paper-map-scale"><strong>甜品款数 · 地图色阶</strong><div class="paper-swatches">${shade.map((color,i)=>`<span><i style="--swatch:${color}"></i>${classNames[i]}</span>`).join("")}</div></div>
        <div class="paper-map-explain"><p>四轨呈现宿舍友好（金）、样本占比（红）、国家占比（橙）与<b>${ringMetric[metric]}</b>${model.feature&&["flavor","ingredient"].includes(metric)?`「${esc(model.feature)}」`:""}。占比刻度 0–100%，甜度满槽 5 分。长度随数据变化，宽度与下缘折面用于表现曲面。红带一珠一款。</p>
        <p class="paper-map-live" role="status" data-paper-live>指向丝带或国家查看读数，点击样本珠查看甜品。</p></div></figcaption>
    </figure>`;
    const main=research.box("map","01 / GEOGRAPHIC DISTRIBUTION","世界甜品地域分布",`<div class="paper-ribbon-controls"><label>内轨指标 <select data-research-select="metric">${Object.entries(ringMetric).map(([key,name])=>`<option value="${key}"${key===metric?" selected":""}>${name}</option>`).join("")}</select></label>
      ${["flavor","ingredient"].includes(metric)&&model.options.length?`<label>${metric==="flavor"?"风味":"原料"} <select data-research-select="feature" aria-label="选择内轨${metric==="flavor"?"风味":"原料"}">${model.options.slice(0,35).map(v=>`<option ${v===model.feature?"selected":""}>${esc(v)}</option>`).join("")}</select></label>`:""}</div>${map}`);
    const overview=research.box("composition","02 / CONTINENTAL COMPOSITION","大洲样本构成",composition(model));
    const rank=research.box("ranking","03 / COUNTRY RANKING","国家甜品排行",countryRanking(model));
    return `<div class="paper-geo-body">${main}<aside class="paper-geo-marginal">${overview}${rank}</aside></div>`;
  }

  function composition(model){
    let offset=0;
    const pol=(fraction,radius)=>[82+radius*Math.sin(fraction*2*Math.PI),78-radius*Math.cos(fraction*2*Math.PI)];
    const arc=(a,b,r,sweep)=>`A${r} ${r} 0 ${Math.abs(b-a)>.5?1:0} ${sweep} ${pol(b,r).join(" ")}`;
    const ring=(a,b,outer,inner)=>{
      const m=(a+b)/2;
      return `M${pol(a,outer).join(" ")}${arc(a,m,outer,1)}${arc(m,b,outer,1)}L${pol(b,inner).join(" ")}${arc(b,m,inner,0)}${arc(m,a,inner,0)}Z`;
    };
    return `<div class="paper-compose"><svg class="paper-donut" viewBox="0 0 164 157" role="group" aria-label="六个大洲样本占比">
      <defs>${model.regional.map((g,i)=>`<linearGradient id="compose-${i}" x1="0" x2="1" y1="0" y2="1"><stop offset="0" stop-color="${g.light}"/><stop offset=".74" stop-color="${g.color}"/><stop offset="1" stop-color="${g.color}"/></linearGradient>`).join("")}</defs>
      <path d="${ring(0,1,53,35)}" fill="#eee3d1"/>
      ${Array.from({length:20},(_,i)=>`<path class="compose-tick" d="M${pol(i/20,i%5?58:56).join(" ")}L${pol(i/20,61).join(" ")}"/>`).join("")}
      ${model.regional.map((g,i)=>{
        const n=ratio(g.samples,model.n),start=offset;offset+=n;
        if(!n)return "";
        const tip=`${g.name} · ${g.samples} 款 · ${pct(n)}`;
        const mid=start+n/2,[x,y]=pol(mid,1),[tx,ty]=pol(mid,68),[lx,ly]=pol(mid,54);
        return `<g class="compose-segment" style="--dx:${(x-82)*3}px;--dy:${(y-78)*3}px" data-action="cont" data-value="${g.name}" data-paper-region="${g.name}" data-tip="${tip}" aria-label="${tip}" role="button" tabindex="0">
          <path d="${ring(start,offset,53,35)}" fill="url(#compose-${i})"/>
          <path class="compose-luster" d="${ring(start,offset,51.2,49.9)}"/>
          <circle class="compose-marker" cx="${lx}" cy="${ly}" r="1.7" fill="${g.color}"/>
          ${n>=.075?`<text class="compose-ratio" x="${tx}" y="${ty+2.6}" text-anchor="middle">${pct(n)}</text>`:""}
        </g>`;
      }).join("")}<text x="82" y="82" text-anchor="middle">${model.n}</text><text class="unit" x="82" y="96" text-anchor="middle">款甜品</text></svg>
      <dl class="paper-counts"><div><dd>${model.countries}</dd><dt>收录国家</dt></div><div><dd>${model.regional.filter(g=>g.samples).length}</dd><dt>覆盖大洲</dt></div></dl></div>
      <div class="paper-region-key">${model.regional.map(g=>`<button type="button" data-action="cont" data-value="${g.name}" data-paper-region="${g.name}" style="--swatch:${g.color}" aria-pressed="${state.filters.continent===g.name||compareRegions.includes(g.name)}"><i></i>${g.name}<b>${g.samples} · ${percent(g.samples,model.n)}</b></button>`).join("")}</div>`;
  }

  function countryRanking(model){
    const records=model.regional.flatMap(g=>g.records);
    const listing=model.countryRows.map(g=>{
      const local=records.filter(d=>d.cc===g.id);
      const value=rankBy==="sweet"?research.average(local.map(d=>d.sweet)):rankBy==="dorm"?ratio(local.filter(d=>d.dorm).length,g.n):g.n;
      return {...g,local,value};
    }).sort((a,b)=>(rankDirection==="asc"?1:-1)*(a.value-b.value)||a.name.localeCompare(b.name,"zh-CN"));
    const scale=rankBy==="sweet"?5:rankBy==="dorm"?1:Math.max(1,...listing.map(g=>g.n));
    const labels={count:"样本款数",sweet:"平均甜度 / 5",dorm:"宿舍友好占比"};
    return `<div class="research-rank-tools"><select data-research-select="rank" aria-label="国家排名指标">${Object.entries(labels).map(([key,label])=>`<option value="${key}"${rankBy===key?" selected":""}>${label}</option>`).join("")}</select><button type="button" data-research="rank-direction" aria-label="${rankDirection==="asc"?"切换为降序":"切换为升序"}">${rankDirection==="asc"?"升序 ↑":"降序 ↓"}</button></div>
      ${listing.length?`<ol class="research-lollipops">${listing.slice(0,6).map(({id,name,n,region,local,value})=>{
        const tip=`${name} · ${n} 款 · ${pct(n/model.n)} · 代表样本 ${local.slice(0,3).map(d=>d.name).join("、")}`;
        const read=rankBy==="sweet"?value.toFixed(1):rankBy==="dorm"?pct(value):n;
        return `<li><button type="button" data-action="country" data-value="${id}" data-paper-country="${id}" data-paper-region="${region}" data-analysis-key="rank:${id}" data-tip="${esc(tip)}" aria-label="${esc(tip)}"><span><i class="rank-seal" style="--fill:${regionColors.get(region)}">${id}</i>${esc(name)}</span><i style="--fill:${regionColors.get(region)};--share:${ratio(value,scale)*100}%"></i><b>${read}</b><small title="占全部样本比例">${pct(n/model.n)}</small></button></li>`;
      }).join("")}</ol>`:empty()}`;
  }

  function clustering(rows) {
    const [name,title,deck,english]=topics.cluster;
    return `<div class="paper-feature paper-feature-cluster">
      <header class="paper-feature-title"><p class="paper-index">${english} / ${name}</p>
      <h2 class="paper-topic-title">${title}</h2><p>${deck}</p></header>
      <div class="paper-feature-content">
        ${research.box("pca","01 / PRINCIPAL COMPONENTS","PCA 与甜品分组",rows.length?charts.pcaPanel(rows):empty(),"按高频原料、风味和甜度投影。在前两个主成分上计算 3 群 K-means。点击半透明群区查看特征与代表样本。筛选保留原坐标。")}
        ${research.box("radar","02 / FLAVOR PROFILES","聚类画像雷达",charts.radar(rows),"雷达轴为各群内原料出现率，最外圈为 100%。")}
        ${research.box("cluster-links","03 / INGREDIENT NEIGHBORS","原料相似度网络",charts.similarity(rows),"依据共有原料的 Jaccard 相似度绘图，入图阈值为 25%。")}
        ${research.box("flavor-profiles","04 / DISTINCTIVE FLAVORS","各群代表风味",charts.flavorProfiles(rows),"上方列出各群比其他群更常见、差距最大的风味。下方点图按群间比例差展示最多 10 种风味；只剩一群时按出现款数排序。")}
      </div></div>`;
  }

  function lowerOverview(rows){
    return `<div class="paper-supplement">
      ${research.box("flavor-heat","04 / FLAVOR MATRIX","大洲 × 风味偏好",research.tabularHeat(rows,heatOrder,true),"占比以各洲当前样本为分母。点击有值的单元格，查看对应甜品。")}
      ${research.box("boxplot","06 / SWEETNESS DISTRIBUTION","各洲甜度分布",research.raincloud(rows,true),"中线为中位数，箱体显示中间 50%，端点标出实测编辑分值范围。")}
    </div>`;
  }

  function visibleRows(base){
    const both=compareRegions.every(Boolean);
    const source=both?items({withoutCont:true,withoutCountry:true}):base;
    return source.filter(d=>(!both||compareRegions.includes(d.continent))&&
      (selectedCluster===null||charts.group(d)===selectedCluster));
  }

  function compareBar(rows){
    const options=(side)=>`<option value="">选择大洲</option>${regions.map(([name])=>`<option value="${name}"${compareRegions[side]===name?" selected":""}${compareRegions[1-side]===name?" disabled":""}>${name}</option>`).join("")}`;
    const list=compareRegions.every(Boolean)?compareRegions.map(name=>{
      const part=rows.filter(d=>d.continent===name), strongest=sortFlavors(freq(part))[0];
      return `<span style="--fill:${regionColors.get(name)}"><b>${name}</b> · ${part.length} 款${part.length?` · 甜度 ${research.average(part.map(d=>d.sweet)).toFixed(1)}/5 · 宿舍 ${pct(part.filter(d=>d.dorm).length/part.length)}${strongest?` · ${esc(strongest)}`:""}`:""}</span>`;
    }).join(""):"";
    return `<div class="paper-compare"><label>地区 A <select data-research-select="compare-a" aria-label="对照地区 A">${options(0)}</select></label>
      <label>地区 B <select data-research-select="compare-b" aria-label="对照地区 B">${options(1)}</select></label>${list?`<div class="paper-compare-results">${list}</div>`:""}</div>`;
  }

  function flavorIndex(rows) {
    const counts=freq(rows);
    const {matrix,spectrum}=window.AtlasEditorialAnalysis;
    return matrix(rows,counts,{showAll:true})+spectrum(rows,counts,sortFlavors(counts));
  }

  function renderAnalysis(base) {
    const rows=visibleRows(base);
    const hasLocal=compareRegions.some(Boolean)||selectedCluster!==null;
    const conditions=Boolean(currentFilters().length||hasLocal);
    return `<article class="view rd-analysis paper-analysis" aria-label="第三章数据可视化">
      <header class="paper-chapter">
        <div class="paper-title-lockup"><p class="paper-index">SWEET ATLAS / CHAPTER 03</p><h1>世界甜品 · 数据图谱</h1><small lang="en">SWEET ATLAS<br>GLOBAL DESSERT DATA ATLAS</small></div>
        <nav class="paper-topics" aria-label="分析专题">${Object.entries(topics).map(([id,[name]])=>`<button type="button" data-rd-topic="${id}" aria-pressed="${activeTopic===id}">${name}</button>`).join("")}</nav>
      </header>
      <div class="paper-toolbar"><details class="paper-filters"${filterOpen?" open":""}><summary>筛选与双地区对照${conditions?" · 已筛选":""}</summary>
        <div class="paper-filter-body"><div class="ed-filter-inputs">${continentSelect()}${flavorSelect()}${range("甜度","sweet")}${range("难度","level")}${tick("宿舍友好","dorm")}${tick("节庆甜品","fest")}</div>${compareBar(rows)}${conditions?filterBar(rows):""}</div></details>
        <div class="paper-current" aria-live="polite"><span>${rows.length} / ${D.length} 款</span>${currentFilters().map(([,t])=>`<span>${esc(t)}</span>`).join("")}${selectedCluster!==null?`<span>第 ${selectedCluster+1} 群</span>`:""}${compareRegions.every(Boolean)?`<span>${compareRegions.join(" × ")}</span>`:""}</div>
        <div class="paper-tools"><button type="button" data-research="motion" aria-pressed="${state.reduce}">减少动效</button>${conditions?`<button type="button" data-research="clear">清除条件</button>`:""}</div></div>
      <div class="paper-story">${activeTopic==="geo"?geography(measure(rows))+lowerOverview(rows):clustering(rows)}</div>
      <div class="ed-analysis paper-indexes">${activeTopic==="geo"?flavorIndex(rows):""}
      <p class="research-source">数据来源为 Sweet Atlas 策展档案（全库 ${D.length} 款）。国家轮廓来自 Natural Earth。样本比例只反映图鉴收录范围。甜度、难度为编辑标注。</p></div>
      <aside class="silk-preview" hidden aria-hidden="true"></aside>
    </article>`;
  }

  function enter(host,model) {
    if(activeTopic!=="geo"){
      if(!slowMotion())host.querySelector(".paper-story")?.animate([{opacity:.3,transform:"translateY(6px)"},{opacity:1,transform:"none"}],{duration:310,easing:"ease-out"});
      return;
    }
    const old=previousGeography;
    const data=stops(model);
    previousGeography=new Map(data.map(d=>[d.key,d]));
    if(slowMotion())return;
    const lerp=(a,b,t)=>a+(b-a)*t;
    const moving=data.flatMap((d,i)=>{
      const earlier=old?.get(d.key);
      if((!d.share&&!earlier?.share)||(earlier&&Math.abs(earlier.start-d.start)+Math.abs(earlier.share-d.share)<.00001))return [];
      const item=host.querySelector(`[data-ribbon="${d.key}"]`);
      item.style.visibility="visible";
      return [{d,item,earlier,delay:old?0:(i%6)*32,paths:[...item.querySelectorAll("[data-silk-layer]")],end:item.querySelector(".silk-stop")}];
    });
    if(!moving.length)return;
    const duration=old?420:710;
    function frame(running){
      let done=true;
      for(const {d,item,earlier,delay,paths,end} of moving){
        const raw=Math.max(0,Math.min(1,(running-delay)/duration)),t=1-(1-raw)**3;
        const start=lerp(earlier?.start??d.start,d.start,t);
        const share=lerp(earlier?.share??0,d.share,t);
        const at=Math.min(1,start+share);
        for(const [index,[,path]] of silk.layers(d.stroke,start,at).entries())paths[index].setAttribute("d",path);
        if(end){const p=silk.derive(d.stroke,at,-.30*d.stroke.edge);end.setAttribute("cx",p.x);end.setAttribute("cy",p.y);end.style.opacity=String(Math.min(1,raw*2.7));}
        if(raw===1)item.style.visibility="";
        else done=false;
      }
      return done;
    }
    frame(0);
    const began=performance.now();
    function next(now){if(host.isConnected&&!frame(now-began))requestAnimationFrame(next);}
    requestAnimationFrame(next);
  }

  function selectedSamples(title,records,caption="",filter=""){
    dialog(esc(title),`<div class="research-dossier"><p>${records.length} 款${caption?` · ${esc(caption)}`:""}</p>${filter}${research.recipeList(records)}</div>`);
  }

  function attach(root,base) {
    const host=root.querySelector(".paper-analysis");
    if(!host)return;
    const rows=visibleRows(base);
    const model=measure(rows);
    let focused=null;
    enter(host,model);
    setZoom(false);
    animateMarks(host);
    const preview=host.querySelector(".silk-preview");
    const bands=stops(model).filter(d=>d.stroke.key==="samples"&&d.share>0);
    let previewId="";
    function previewDessert(event){
      const mark=event.target.closest?.('svg [data-action="detail"]');
      const dessert=mark&&dict[mark.dataset.value];
      if(!dessert){preview.hidden=true;return;}
      if(previewId!==dessert.id){
        previewId=dessert.id;
        preview.innerHTML=`${dishImage(dessert)}<div><strong>${esc(dessert.name)}</strong><small>${esc(dessert.country)} · 甜度 ${dessert.sweet}/5</small></div>`;
      }
      preview.hidden=false;
      preview.style.left=`${Math.max(8,Math.min(innerWidth-200,event.clientX+15))}px`;
      preview.style.top=`${Math.max(8,Math.min(innerHeight-84,event.clientY+18))}px`;
    }
    const pref=host.querySelector(".paper-filters");
    pref.addEventListener("toggle",()=>{filterOpen=pref.open;});

    function setZoom(scroll){
      for(const figure of host.querySelectorAll("[data-research-figure]")){
        const on=figure.dataset.researchFigure===expanded;
        research.setFigureZoom(figure,on,scroll);
      }
    }
    function redraw(selector){
      rememberMarks(host);
      render();
      if(selector)root.querySelector(selector)?.focus({preventScroll:true});
    }
    const update=(target,force=false)=>{
      const hit=target?.closest?.("[data-paper-region],[data-research-region]");
      const region=hit?.dataset.paperRegion||hit?.dataset.researchRegion;
      const country=hit?.dataset.paperCountry;
      const band=hit?.dataset.ribbon;
      if(focused===hit&&!force)return;
      focused=hit;
      host.classList.toggle("paper-has-focus",Boolean(region));
      for(const el of host.querySelectorAll("[data-paper-region],[data-research-region]")){
        el.classList.toggle("paper-related",(el.dataset.paperRegion||el.dataset.researchRegion)===region);
        el.classList.toggle("paper-highlight",Boolean(country&&el.dataset.paperCountry===country||band&&el.dataset.ribbon===band));
      }
      const status=host.querySelector("[data-paper-live]");
      if(!status)return;
      const stats=model.regional.find(x=>x.name===region);
      const place=model.countryRows.find(x=>x.id===country);
      const connector=host.querySelector(".silk-connector");
      const track=bands.find(d=>d.region.name===region);
      const locate=place||model.countryRows.find(d=>d.region===region);
      if(connector){
        connector.setAttribute("d","");
        if(track&&locate&&COUNTRY[locate.id]){
          const [,,lon,lat]=COUNTRY[locate.id], [px,py]=polar(lon,lat);
          const {x,y}=silk.derive(track.stroke,track.start+track.share*.53,-.42);
          const mapX=mapOrigin[0]+mapScale[0]*px,mapY=mapOrigin[1]+mapScale[1]*py;
          connector.setAttribute("d",`M${x} ${y}Q${x*.65+mapX*.35} ${mapY*.78+y*.22} ${mapX} ${mapY}`);
          if(!slowMotion())connector.animate([{strokeDashoffset:1},{strokeDashoffset:0}],{duration:380,easing:"ease-out"});
        }
      }
      status.textContent=hit?.dataset.tip||(place?`${place.name} · ${place.n} 款 · ${place.region}`:stats?
        `${stats.name} · ${stats.samples} 款，占 ${percent(stats.samples,model.n)} · ${stats.countries} 国`:"指向丝带或国家查看读数，点击样本珠查看甜品。");
    };
    host.addEventListener("change",event=>{
      const key=event.target.dataset.researchSelect,value=event.target.value;
      if(!key)return;
      if(key==="metric"){metric=value;targetFeature="";}
      if(key==="feature")targetFeature=value;
      if(key==="heat")heatOrder=value;
      if(key==="rank")rankBy=value;
      if(key==="compare-a"||key==="compare-b"){
        compareRegions[key==="compare-a"?0:1]=value;
        if(compareRegions.every(Boolean)){state.filters.country="";state.filters.continent="";state.tablePage=0;}
      }
      redraw(`[data-research-select="${key}"]`);
    });
    function command(target){
      const tab=target.closest("[data-rd-topic]");
      if(tab){
        const topic=tab.dataset.rdTopic;
        if(Object.hasOwn(topics,topic)&&topic!==activeTopic){
          activeTopic=topic;
          expanded="";
          redraw(`[data-rd-topic="${activeTopic}"]`);
        }
        return;
      }
      const control=target.closest("[data-research]");
      if(!control){
        if(target.closest('[data-action="country"],[data-action="cont"]'))compareRegions=["",""];
        if(target.closest('[data-action="clear"]'))clearAnalysisSelection();
        return;
      }
      const {research:what,value,region}=control.dataset;
      if(what==="zoom"){expanded=expanded===value?"":value;setZoom(true);}
      if(what==="rank-direction"){rankDirection=rankDirection==="asc"?"desc":"asc";redraw('[data-research="rank-direction"]');}
      if(what==="motion"){state.reduce=!state.reduce;savePreference("reduce");redraw('[data-research="motion"]');}
      if(what==="clear"){clearAnalysisSelection();resetFilters();}
      if(what==="heat-cell"){
        const records=rows.filter(d=>d.continent===region&&d.flavors.includes(value));
        selectedSamples(`${region} × ${value}`,records,"地区内符合当前筛选的样本",`<button type="button" data-research-apply="cell" data-region="${esc(region)}" data-value="${esc(value)}">筛选这个组合</button>`);
      }
      if(what==="cluster"){
        const n=Number(value), records=rows.filter(d=>charts.group(d)===n);
        const flavors=sortFlavors(freq(records)).slice(0,5);
        selectedSamples(`第 ${n+1} 群`,records,`${countries(records).length} 国 · 平均甜度 ${research.average(records.map(d=>d.sweet)).toFixed(1)}/5 · 常见风味 ${flavors.join("、")||"—"}`,`<button type="button" data-research-apply="cluster" data-value="${n}">筛选此群</button>`);
      }
    }
    host.addEventListener("click",event=>command(event.target));
    host.addEventListener("keydown",event=>{
      if(["Enter"," "].includes(event.key)&&event.target.matches("svg [data-research]")){event.preventDefault();command(event.target);}
    });
    host.addEventListener("pointerover",event=>update(event.target));
    host.addEventListener("pointermove",previewDessert);
    host.addEventListener("pointerdown",()=>{preview.hidden=true;});
    host.addEventListener("pointerleave",()=>{preview.hidden=true;update(null);});
    host.addEventListener("click",event=>{
      if(event.target.closest('[data-action="country"],[data-action="cont"],[data-action="flavor"],[data-action="clear"]'))rememberMarks(host);
    },true);
    host.addEventListener("focusin",event=>update(event.target,true));
    host.addEventListener("focusout",event=>update(event.relatedTarget,true));
  }
  document.addEventListener("click",event=>{
    const control=event.target.closest("[data-research-apply]");
    if(!control)return;
    const {researchApply:kind,value,region}=control.dataset;
    const host=document.querySelector(".paper-analysis");
    if(host)rememberMarks(host);
    modal.close();
    if(kind==="cell"){
      compareRegions=["",""];
      action({dataset:{action:"cell",value:`${region}:${value}`}});
      return;
    }
    if(kind==="cluster")selectedCluster=Number(value);
    state.tablePage=0;
    render();
  });
  window.AtlasRadialAnalysis={render:renderAnalysis,attach,measure};
})();

