(() => {
  "use strict";
  let layout, mountedNodes=[], shownId="", dismissedQuery="", dossierOpen=false, filtersOpen=false, stopScene;
  const nebula=window.AtlasNebulaSpace;

  function star(node,focused){
    const d=node.record,selected=d.id===focused;
    const degree=`度数 ${node.degree}`;
    const label=`${d.name} · ${d.country} · ${degree}`;
    const art=artSrc(d);
    const image=art?`<img src="${esc(art)}" alt="" width="360" height="360" loading="lazy" decoding="async" onerror="this.remove()">`:"";
    return `<button type="button" class="nebula-star${selected?" is-current":""}${node.visible?"":" is-dim"}${state.pair.includes(d.id)?" is-paired":""}"
      data-action="nebula-pick" data-value="${d.id}" aria-label="${esc(label)}" aria-pressed="${selected}" ${node.visible?"":"disabled"}>
      ${image}<span class="nebula-star-title">${esc(d.name)} · ${degree}</span></button>`;
  }

  function profile(entry,visible){
    if(!entry)return "";
    const d=entry.record,paired=state.pair.includes(d.id);
    const related=entry.neighbors.filter(other=>visible.has(other.id)).slice(0,3);
    return `<aside class="nebula-profile" aria-labelledby="nebula-current">
      <header class="nebula-profile-head">
        <p class="nebula-overline">${esc(d.continent)} ／ ${esc(d.country)}</p>
        <button type="button" class="nebula-dismiss" data-nebula-close aria-label="关闭甜品档案">×</button>
        <h2 id="nebula-current" tabindex="-1">${esc(d.name)}</h2>
        <p class="nebula-original">${esc(d.en)}</p>
      </header>
      <figure class="nebula-portrait">${dishImage(d)}</figure>
      <p class="nebula-story">${esc(d.note)}</p>
      <div class="nebula-tags">${d.flavors.map(t=>chip(t)).join("")}</div>
      <div class="nebula-actions">
        <button type="button" data-action="detail" data-value="${d.id}">食材与做法 ↗</button>
        <button type="button" data-action="${paired?"remove-pair":"pair-add"}" data-value="${d.id}" data-folio-pair="${d.id}" aria-pressed="${paired}">${paired?"✓ 已加入对比":"＋ 加入对比"}</button>
      </div>
      ${related.length?`<div class="nebula-nearby"><h3>相近甜品</h3>${related.map(({id,weight})=>`<button type="button" data-action="nebula-pick" data-value="${id}">${esc(dict[id].name)} <span>${pct(weight)}</span></button>`).join("")}</div>`:""}
    </aside>`;
  }

  function pairBar(){
    if(!state.pair.length)return "";
    return `<aside class="nebula-pair" aria-label="双甜品对比"><strong>对比 ${state.pair.length}/2</strong>
      ${state.pair.map(id=>`<button type="button" data-action="remove-pair" data-value="${id}" aria-label="从对比移除${esc(dict[id].name)}">${esc(dict[id].name)} ×</button>`).join("")}
      <button type="button" data-action="go-compare" ${state.pair.length<2?"disabled":""}>查看对比</button></aside>`;
  }

  function viewPage(rows){
    const nodes=layout||=nebula.solve(D,sim);
    const query=state.planetSearch.trim();
    const allowed=new Set(rows.filter(d=>matches(d,query)).map(d=>d.id));
    const group=state.nebulaGroup;
    const shown=nodes.filter(n=>allowed.has(n.record.id)&&(!group||n.group.id===group));
    const visible=new Set(shown.map(n=>n.record.id));
    const focus=visible.has(state.selected)?state.selected:query&&shown.length===1?shown[0].record.id:"";
    const showMatch=query&&query!==dismissedQuery&&shown.length===1;
    const current=(dossierOpen||showMatch)&&focus?shown.find(node=>node.record.id===focus):null;
    shownId=current?.record.id||"";
    mountedNodes=nodes.map(node=>({...node,visible:visible.has(node.record.id)}));
    const hasFilter=query||group||currentFilters().length;

    return `<div class="view nebula-page">
      <section class="nebula-stage" aria-label="三维风味星图">
        <div class="nebula-space" tabindex="0" role="group" aria-label="甜品星图，可拖拽或使用方向键旋转">
          <canvas aria-hidden="true"></canvas>
          ${mountedNodes.map(node=>star(node,shownId)).join("")}
        </div>
        <header class="nebula-ident">
          <p class="nebula-overline" lang="en">THE FLAVOR NEBULA</p>
          <h1>甜品星云</h1>
          <p class="nebula-count" aria-live="polite">${hasFilter?`${visible.size} / ${D.length}`:D.length} 款甜品</p>
        </header>
        <details class="nebula-filter"${filtersOpen?" open":""}>
          <summary>搜索与筛选${hasFilter?" · 已筛选":""}</summary>
          <section class="nebula-tools" aria-label="筛选星云">
            ${search("搜索甜品","planetSearch")}${continentSelect()}${flavorSelect()}
            ${choice("风味星团","nebulaGroup",{"":"全部星团",...Object.fromEntries(nebula.groups.map(g=>[g.id,g.name]))},group,"ui")}
            ${tick("仅看宿舍可做","dorm")}
            ${hasFilter?button("clear","清除筛选","","nebula-clear"):""}
            ${currentFilters().length?filterBar(rows):""}
          </section>
        </details>
        ${profile(current,visible)}
        ${visible.size?"":`<div class="nebula-empty"><strong>暂无匹配甜品</strong>${button("clear","清除筛选")}</div>`}
        ${pairBar()}
        <div class="nebula-nav" aria-label="星图视角">
          <button type="button" data-space-action="out" aria-label="缩小星图">−</button>
          <button type="button" data-space-action="in" aria-label="放大星图">+</button>
          <button type="button" data-space-action="reset">复位</button>
          <button type="button" data-space-action="auto" aria-pressed="false">自动旋转</button>
        </div>
        <p class="nebula-hint">拖拽旋转 · 滚轮缩放 · 点亮甜品</p>
      </section>
      <details class="nebula-method">
        <summary>星图怎样排布</summary>
        <p>每个插画或光点代表一款甜品，悬停可查看名称。节点随视角由近到远逐渐变淡。甜品按 Jaccard 风味相似度排布，选中后会突出显示相近的甜品和连线。</p>
        <p>度数是在全库中与该甜品的风味相似度达到 ${pct(nebula.linkThreshold)} 的其他甜品数量。度数越高，节点的基础尺寸越大。近处节点会因透视显得更大，悬停可查看具体度数。</p>
      </details>
    </div>`;
  }

  function pick(id){
    if(!mountedNodes.some(node=>node.visible&&node.record.id===id))return;
    state.selected=id;
    state.inspect=dict[id].flavors[0];
    dossierOpen=true;
    filtersOpen=false;
    render();
    main.querySelector("#nebula-current")?.focus({preventScroll:true});
  }

  function detach(){
    stopScene?.();
    stopScene=undefined;
  }

  function attach(root){
    const stage=root.querySelector(".nebula-stage");
    if(!stage)return;
    const filters=stage.querySelector(".nebula-filter");
    filters.addEventListener("toggle",()=>{if(filters.isConnected)filtersOpen=filters.open;});
    const dismiss=stage.querySelector("[data-nebula-close]");
    dismiss?.addEventListener("click",()=>{
      const id=shownId;
      dossierOpen=false;
      dismissedQuery=state.planetSearch.trim();
      render();
      root.querySelector(`.nebula-star[data-value="${CSS.escape(id)}"]`)?.focus({preventScroll:true});
    });
    stage.querySelector(".nebula-profile")?.addEventListener("keydown",event=>{
      if(event.key==="Escape"){event.preventDefault();dismiss.click();}
    });
    stopScene=nebula.mount(stage,mountedNodes,shownId,slowMotion());
  }

  window.AtlasNebula={render:viewPage,pick,attach,detach};
})();
