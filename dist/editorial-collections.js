(() => {
  "use strict";
  const equipmentChoices={"":"不限",yes:"需要",no:"不需要"};
  const accession=new Map(D.map((d,i)=>[d.id,String(i+1).padStart(2,"0")]));
  const openRecipes=new Set();
  let scatterZoomed=false;
  function pageHead(chapter,english,title,copy,aside=""){
    return `<header class="collection-heading">
      <div><p class="collection-kicker"><span>${chapter}</span> ${english}</p><h1>${title}</h1><p class="collection-lead">${copy}</p></div>
      ${aside}</header>`;
  }
  function pageControl(page,max,type){
    if(max<=1)return "";
    return `<nav class="collection-pagination" aria-label="列表分页">
      <button type="button" class="plain-link" data-action="${type}-page" data-value="-1" ${page===0?"disabled":""}>上一页</button>
      <span aria-live="polite">${page+1} / ${max}</span>
      <button type="button" class="plain-link" data-action="${type}-page" data-value="1" ${page===max-1?"disabled":""}>下一页</button>
    </nav>`;
  }
  function manualItem(d){
    const cold=d.cold,micro=d.equipment.includes("微波炉"), flame=d.flame;
    const materials=d.ingredients.split("、");
    return `<article class="manual-recipe" id="recipe-${d.id}" tabindex="-1">
      <div class="manual-file-band"><span lang="en">RECIPE NO. ${accession.get(d.id)}</span><span>${d.dorm?"宿舍简化改编":"参考食谱"} </span></div>
      <figure class="manual-plate">${dishImage(d)}<figcaption>${esc(d.country)}<span aria-hidden="true"> / </span>${esc(d.continent)}</figcaption></figure>
      <div class="manual-copy">
        <div class="manual-name"><h3>${esc(d.name)}</h3><p lang="en">${esc(d.en)}</p></div>
        <dl class="manual-meta"><div><dt>难度</dt><dd>${d.level}/5</dd></div><div><dt>动手</dt><dd>${d.cook} 分钟</dd></div><div><dt>静置</dt><dd>${d.rest?`${d.rest} 分钟`:"无需"}</dd></div></dl>
        <div class="specimen-notes">${d.flavors.map(t=>chip(t,false)).join("")}</div>
        <p class="manual-tools"><b>所需工具</b> ${esc(d.equipment.join("、"))}</p>
        <ul class="manual-conditions"><li>${cold?"需冰箱":"无需冰箱"}</li><li>${micro?"需微波炉":"无需微波炉"}</li><li>${flame?"需明火":"无明火"}</li></ul>
      </div>
      <details class="manual-steps" data-recipe="${d.id}"${openRecipes.has(d.id)?" open":""}>
        <summary><span>做法与用量</span><small>${d.steps.length} 个步骤</small></summary>
        <div class="manual-step-body">
          <section><h4>食材与参考用量</h4><ul>${materials.map(item=>`<li>${esc(item.trim())}</li>`).join("")}</ul></section>
          <section><h4>制作步骤</h4><ol>${d.steps.map(s=>`<li>${esc(s)}</li>`).join("")}</ol></section>
          <footer><p>${esc(d.adapt)}</p>${d.source?`<a href="${esc(d.source)}" target="_blank" rel="noopener noreferrer">食谱来源 ↗</a>`:`<span class="source-tier">概览条目 · 无原始食谱链接</span>`}</footer>
        </div>
      </details>
    </article>`;
  }
  function manualBook(rows){
    const research=window.AtlasResearch;
    const q=state.recipeSearch.trim();
    const list=rows.filter(d=>(!state.recipeOnly||d.dorm)&&matches(d,q));
    if(state.recipeSort==="quick")list.sort((a,b)=>a.cook+a.rest-b.cook-b.rest||a.cook-b.cook);
    if(state.recipeSort==="easy")list.sort((a,b)=>a.level-b.level||a.cook-b.cook);
    const perPage=4;
    const max=Math.max(1,Math.ceil(list.length/perPage));
    const page=Math.min(state.recipePage,max-1);
    state.recipePage=page;
    const leaves=list.slice(perPage*page,perPage*(page+1));
    return `<div class="view collection-page manual-page">
      ${pageHead("05","THE DORM RECIPE BOOK","宿舍甜品手册","冰箱、微波炉或明火，先按手边的设备挑食谱，再看用量与步骤。",
        `<p class="collection-register"><strong>${D.filter(d=>d.dorm).length}</strong> 款宿舍友好配方</p>`)}
      <div class="manual-layout">
        <aside class="manual-filters" aria-label="按条件筛选食谱">
          <h2>食谱索引</h2>
          ${tick("只看宿舍友好版本","recipeOnly",state.recipeOnly,"ui")}
          <fieldset><legend>按设备</legend><div class="manual-filter-fields">${choice("冰箱","cold",equipmentChoices)}${choice("微波炉","micro",equipmentChoices)}${choice("明火","flame",equipmentChoices)}</div></fieldset>
          <fieldset><legend>按难度与风味</legend><div class="manual-filter-fields">${choice("最高难度","levelMax",{1:"1 分",2:"2 分",3:"3 分",4:"4 分",5:"不限难度"})}${flavorSelect()}</div></fieldset>
          ${currentFilters().length?filterBar(rows):""}
          ${leaves.length?`<nav class="manual-index" aria-label="本页食谱"><h3>本页食谱</h3>${leaves.map(d=>`<button type="button" data-action="recipe-index" data-value="${d.id}"><span>${accession.get(d.id)}</span> ${esc(d.name)}</button>`).join("")}</nav>`:""}
        </aside>
        <section class="manual-results" id="manual-results" aria-labelledby="manual-title">
          <div class="manual-result-head"><div><p class="collection-kicker">RECIPE INDEX</p><h2 id="manual-title">食谱目录 <span aria-live="polite">${list.length} 款</span></h2></div>
            <div class="manual-result-tools">${search("搜索食谱","recipeSearch")}${choice("排序","recipeSort",{quick:"总耗时从短到长",easy:"难度从低到高",catalog:"馆藏顺序"},state.recipeSort,"ui")}</div>
          </div>
          ${research.box("scatter","05 / SWEETNESS × DIFFICULTY","甜度 × 制作难度",research.scatterFrame(list),"同分甜品在刻度交点附近错开。拖动空白可框选分值范围，点击散点可查看甜品。")}
          ${list.length?`<div class="manual-list">${leaves.map(manualItem).join("")}</div>`:`<div class="collection-empty"><strong>没有符合这些条件的食谱</strong><p>试着放宽一项设备或风味条件。</p>${button("clear","清除筛选")}</div>`}
          ${pageControl(page,max,"manual")}
        </section>
      </div>
    </div>`;
  }
  function openRecipe(id){
    const recipe=document.getElementById(`recipe-${id}`);
    if(!recipe)return;
    recipe.querySelector("details").open=true;
    recipe.focus({preventScroll:true});
    recipe.scrollIntoView({behavior:slowMotion()?"auto":"smooth",block:"start"});
  }
  function mount(root,chapter,pairTarget){
    if(chapter==="planets"){
      if(pairTarget)root.querySelector(`[data-folio-pair="${CSS.escape(pairTarget)}"]`)?.focus({preventScroll:true});
    }
    if(chapter==="recipes"){
      const manual=root.querySelector(".manual-page");
      manual?.addEventListener("toggle",event=>{
        const {recipe}=event.target.dataset;
        if(!recipe||!event.target.isConnected)return;
        if(event.target.open)openRecipes.add(recipe);
        else openRecipes.delete(recipe);
      },{capture:true});
      const figure=manual?.querySelector('[data-research-figure="scatter"]');
      if(figure){
        const {setFigureZoom}=window.AtlasResearch;
        setFigureZoom(figure,scatterZoomed);
        figure.querySelector('[data-research="zoom"]').addEventListener("click",()=>{
          scatterZoomed=!scatterZoomed;
          setFigureZoom(figure,scatterZoomed,true);
        });
      }
    }
  }
  function openSpecimen(d){
    dialog("馆藏档案",`<div class="folio-dossier"><div class="folio-dossier-plate"><span lang="en">PLATE ${accession.get(d.id)}</span>${dishImage(d)}<p>${esc(d.note)}</p></div><div class="folio-dossier-text">
      <p class="collection-kicker">${esc(d.continent)} / ${esc(d.country)}</p>
      <h3>${esc(d.name)}</h3><p lang="en" class="folio-latin">${esc(d.en)}</p>
      ${d.region?`<p>${esc(d.region)}</p>`:""}<div class="specimen-notes">${d.flavors.map(t=>chip(t,false)).join("")}</div>
      <dl><dt>甜度 / 难度</dt><dd>${d.sweet}/5 · ${d.level}/5</dd><dt>所需时间</dt><dd>${duration(d)}</dd><dt>主要原料</dt><dd>${esc(d.ingredients)}</dd><dt>设备</dt><dd>${esc(d.equipment.join("、"))}</dd></dl>
      <details><summary>食谱说明</summary><ol>${d.steps.map(s=>`<li>${esc(s)}</li>`).join("")}</ol>${d.source?`<a href="${esc(d.source)}" target="_blank" rel="noopener noreferrer">食谱来源 ↗</a>`:`<span class="source-tier">概览条目 · 无原始食谱链接</span>`}</details>
      <div class="controls">${button("pair-add","加入对比",d.id,"collection-primary")}${button("to-map","地图定位",d.id,"tag")}</div>
      </div></div>`);
    modal.classList.add("collection-dialog","collection-specimen-dialog");
  }
  function openCompare(){
    if(view()!=="planets"){setPage("planets");return;}
    dialog("双甜品对比",state.pair.length?compare():`<p>在星云中为两款甜品选择「加入对比」。</p>`);
    modal.classList.add("collection-dialog","collection-comparison");
  }
  function step(value){
    state.recipePage=Math.max(0,state.recipePage+Number(value));
    render();
    const section=document.getElementById("manual-results");
    section?.scrollIntoView({behavior:slowMotion()?"auto":"smooth",block:"start"});
    section?.querySelector(".collection-pagination button:not([disabled])")?.focus({preventScroll:true});
  }
  window.AtlasCollections={manualBook,mount,openCompare,openSpecimen,openRecipe,step};
})();
