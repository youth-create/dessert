(() => {
  "use strict";
  const app={
    runtime:null, active:null, activeKey:"", mode:"3d", quality:"medium", failed:false,
    folio:true, grid:true, atlasFocus:"overview", atlasMode:"globe", analysisMode:"scatter",
    metric:"count", showCompare:true, recipeId:null, step:0, introDish:null, transitioning:false, introSettingsOpen:false, ortho:{}
  };
  const scenes=()=>window.AtlasScenes;
  const title={
    welcome:["THE CHRISTMAS COLLECTION","节庆甜品收藏桌"],
    atlas:["THE CARTOGRAPHY ROOM","世界风味地球仪"],
    analysis:["THE FLAVOR LABORATORY","空间数据实验室"],
    planets:["THE CONSTELLATION ROOM","风味星群"],
    recipes:["THE TEST KITCHEN","微缩宿舍厨房"]
  };
  const stageNotes={
    welcome:"拖动观察展台。点选甜品或地球仪进入近距离观察。",
    atlas:"拖动旋转，滚轮缩放。点国家或球面标记展开样本档案。",
    analysis:"透视台适合探索。二维图表可读准确数值，也可刷选。",
    planets:"拖动旋转，按住 Shift 平移。点选模型可拉近观察。",
    recipes:"点选厨具切换可用设备，或用下方按钮操作。"
  };
  const focusNotes={
    scatter:"X 轴为甜度，Y 轴为难度，Z 轴为预计操作分钟，静置时间另计。",
    islands:"柱体高度随所选指标变化。准确读数见左侧或二维视图。",
    matrix:"空间矩阵展示频次前十二的风味。平面矩阵提供完整标签和数值。",
    flows:"线宽表示关联样本次数。大洲、风味类别、风味与代表甜品可分别点选。"
  };
  const introFood={
    log:["圣诞树桩蛋糕","法国"],brulee:["法式焦糖布丁","法国"],macaron:["马卡龙","法国版本"],
    "strawberry-cake":["草莓蛋糕","日本式版本"],gingerbread:["姜饼","节庆食谱"]
  };
  const modes={
    globe:"环球仪",network:"风味关系",scatter:"甜度与难度",islands:"大洲指标",
    matrix:"风味矩阵",flows:"关联流图"
  };
  function read(name, otherwise){
    try{return localStorage.getItem("atlas-spatial-"+name)||otherwise;}catch{return otherwise;}
  }
  function write(name,value){
    try{localStorage.setItem("atlas-spatial-"+name,value);}catch{}
  }
  app.quality=read("quality","medium");
  function cmd(key,label,value="",active=false){
    return `<button type="button" data-spatial="${key}"${value?` data-value="${esc(value)}"`:""}${active?` aria-pressed="true"`:""}>${label}</button>`;
  }
  function switches(key,labels,current){
    return `<div class="spatial-segments">${labels.map(([id,name])=>`<button type="button" data-spatial="${key}" data-value="${id}" aria-pressed="${id===current}">${name}</button>`).join("")}</div>`;
  }
  function input(key,label,pairs,selected){
    return `<label class="spatial-field">${label}<select data-spatial-input="${key}">${pairs.map(([key,text])=>`<option value="${esc(key)}"${key===selected?" selected":""}>${esc(text)}</option>`).join("")}</select></label>`;
  }
  function useQuality(){
    return input("quality","渲染画质",[["low","低画质"],["medium","中画质"],["high","高画质"]],app.quality);
  }
  function setMode(mode){
    // Keep an explicit 2D choice for this page session only.
    app.mode=mode;
    render();
  }
  function ensure(){
    if(app.runtime)return app.runtime;
    if(app.failed||!window.Atlas3DEngine||!scenes()||!window.AtlasGlobe||!window.AtlasModels)return null;
    try{
      app.runtime=new window.Atlas3DEngine.Runtime({quality:app.quality,reduced:slowMotion,pick:onPick,hover:onHover,onPick,onHover,onLoss(){
        app.failed=true;
        app.mode="2d";
        app.runtime?.pause();
        app.runtime=null;
        render();
      }});
      return app.runtime;
    }catch{
      app.failed=true;
      app.mode="2d";
      return null;
    }
  }
  function roomToolbar(chapter){
    if(chapter==="atlas")return switches("atlas-mode",[["globe",modes.globe],["network",modes.network]],app.atlasMode);
    if(chapter==="analysis")return switches("analysis-mode",["scatter","islands","matrix","flows"].map(k=>[k,modes[k]]),app.analysisMode);
    if(chapter==="planets")return `<div class="spatial-segments">${cmd("compare-switch",app.showCompare&&state.pair.length===2?"返回宇宙":"并排观察","",app.showCompare&&state.pair.length===2)}${cmd("precise","二维星图")}</div>`;
    if(chapter==="recipes")return `<div class="spatial-segments">${cmd("precise","食谱档案")}</div>`;
    return "";
  }
  function stageMarkup(chapter,rows){
    const [en,cn]=title[chapter];
    const orthoKey=chapter==="analysis"?"analysis":chapter==="atlas"&&app.atlasMode==="network"?"network":"";
    const ortho=orthoKey?cmd("ortho",app.ortho[orthoKey]?"透视视角":"正交视角",orthoKey,app.ortho[orthoKey]):"";
    return `<section class="exhibit-stage stage-${chapter}" aria-label="${cn}">
      <div class="spatial-bar"><div><span class="spatial-kicker">${en}</span><h2>${cn}</h2></div><div class="stage-tools">${roomToolbar(chapter)}${useQuality()}<div class="spatial-segments">${ortho}${cmd("reset","相机复位")}${cmd("view-2d","二维模式")}</div></div></div>
      <div class="stage-viewport" data-spatial-host><div class="spatial-object-labels" aria-hidden="true"></div><div class="spatial-tooltip" role="status" hidden></div><div class="spatial-corner" aria-live="polite"></div></div>
      <div class="stage-foot"><p>${stageNotes[chapter]}</p>${footerControls(chapter,rows)}</div>
    </section>`;
  }
  function footerControls(chapter,rows){
    if(chapter==="atlas")return app.atlasMode==="globe"?
      `<div class="spatial-segments">${cmd("atlas-focus","聚焦地球仪","globe")}${cmd("grid","经纬网","",app.grid)}${cmd("journey","进入数据实验室","analysis")}</div>`:
      `<div class="spatial-segments">${input("threshold","共现阈值",[1,2,3,4,5,6,8,10,12,15].map(n=>[String(n),`≥ ${n} 次`]),String(state.minCo))}${input("focus-flavor","定位或筛选风味",[["","选择风味"],...sortFlavors(freq(items({withoutFlavor:true}))).map(t=>[t,t])],"")}${cmd("precise","二维网络")}${cmd("journey","进入数据实验室","analysis")}</div>`;
    if(chapter==="analysis")return `<div class="spatial-segments">${app.analysisMode==="islands"?input("metric","大洲指标",Object.entries(scenes().analysisMetrics).map(([k,[s]])=>[k,s]),app.metric):""}${app.analysisMode==="matrix"?switches("matrix-type",[["ratio","占比"],["count","次数"]],state.heat):""}${app.analysisMode==="matrix"?input("matrix-order","排列",[["frequency","按频次"],["coverage","按跨洲覆盖"]],state.heatOrder):""}${cmd("precise","精读图表与刷选")}${cmd("journey","进入甜品星群","planets")}</div>`;
    if(chapter==="planets"){
      const list=rows.filter(d=>matches(d,state.planetSearch));
      return `<div class="spatial-segments">${input("focus-dessert","定位甜品",[["","搜索或选择"],...list.map(d=>[d.id,d.name])],"")}${state.selected?cmd("dessert-add","加入对比",state.selected):""}${cmd("journey","进入宿舍厨房","recipes")}</div>`;
    }
    if(chapter==="recipes")return `<div class="spatial-segments">${Object.entries(scenes().kitchenTools).map(([key,[name,flag]])=>cmd("tool",`${name} ${state.filters[flag]?"不可用":"可用"}`,key,!state.filters[flag])).join("")}</div>`;
    return "";
  }
  function refreshCorner(chapter,rows){
    const el=main.querySelector(".spatial-corner");
    if(!el)return;
    if(chapter==="welcome"){
      const d=dict[app.introDish], fallback=introFood[app.introDish];
      el.innerHTML=fallback?`<div class="stage-note"><span class="spatial-kicker">SELECTED OBJECT</span><strong>${d?.name||fallback[0]}</strong><span>${d?.country||fallback[1]}</span>${d?cmd("dessert-detail","查阅档案",d.id):""}${cmd("reset","返回收藏桌")}</div>`:"";
      return;
    }
    if(chapter==="atlas"){
      if(app.atlasMode==="network"){
        const picked=state.filters.flavors.at(-1)||state.inspect;
        const n=picked?freq(items({withoutFlavor:true}))[picked]:null;
        const partners=picked?coPartners(items({withoutFlavor:true}),picked).slice(0,5):[];
        el.innerHTML=`<div class="stage-note"><span class="spatial-kicker">CO-OCCURRENCE</span><strong>${picked||"样本共现"}</strong><span>${picked?`${n||0} 款甜品 · ${CONT?FLAVORS[picked]||"":"风味"}`:"连线宽度对应共现次数"}</span>${partners.map(([t,c])=>`<span>${t} · ${c} 次</span>`).join("")}</div>`;
        return;
      }
      const active=state.filters.country;
      const list=active?rows.filter(d=>d.cc===active):[];
      const tag=state.filters.flavors.at(-1);
      const inScope=tag?rows.filter(d=>d.flavors.includes(tag)):[];
      const related=countries(inScope);
      const span=continents(inScope);
      el.innerHTML=`<div class="stage-note"><span class="spatial-kicker">${active?"REGION ARCHIVE":"BRIDGES OF FLAVOR"}</span>
        <strong>${active?(COUNTRY[active]?.[0]||"样本档案"):tag||"跨文化风味桥接"}</strong>
        <span>${active?`${list.length} 款匹配甜品`:tag?`${related.length} 个国家 · ${span.length} 个大洲`:"选一种风味，让球面显示样本联系"}</span>
        ${list.slice(0,4).map(d=>cmd("dessert-detail",d.name,d.id)).join("")}
        ${!active&&tag?`<span>弧线描述同风味样本关系</span>`:""}
        ${input("country","定位样本国家",[["","选择国家"],...Object.entries(COUNTRY).map(([cc,[c]])=>[cc,c])],active||"")}
        ${!active?input("focus-flavor","选择桥接风味",[["","选择具体风味"],...sortFlavors(freq(items({withoutFlavor:true}))).map(t=>[t,t])],""):""}</div>`;
      return;
    }
    if(chapter==="analysis"){
      const counts=sortFlavors(freq(rows)).length;
      const dorm=rows.length?pct(rows.filter(d=>d.dorm).length/rows.length):"—";
      const md=app.analysisMode==="islands"?CODES.map(c=>`${c} ${scenes().metricText(app.metric,scenes().summary(rows,c)[app.metric])}`).join(" · "):"";
      el.innerHTML=`<div class="stage-note"><span class="spatial-kicker">SAMPLE REGISTER</span><strong>${rows.length} 款甜品</strong><span>${countries(rows).length} 个国家 / ${counts} 种风味</span><span>宿舍可复刻 ${dorm}</span><span>${focusNotes[app.analysisMode]}</span>${md?`<span>${md}</span>`:""}</div>`;
      return;
    }
    if(chapter==="planets"){
      const selected=dict[state.selected];
      const pair=state.pair.map(id=>dict[id]).filter(Boolean);
      if(app.showCompare&&pair.length===2){
        const shared=intersection(pair[0].flavors,pair[1].flavors);
        el.innerHTML=`<div class="stage-note"><span class="spatial-kicker">SIDE BY SIDE</span><strong>共有风味 ${shared.length}</strong><span>${shared.join("、")||"无共有风味"}</span><span>Jaccard ${pct(sim(pair[0],pair[1]))}</span><div class="spatial-small-grid">${pair.map(d=>cmd("rotate",`旋转 ${d.name}`,d.id)).join("")}</div></div>`;
      }else{
        el.innerHTML=selected?`<div class="stage-note"><span class="spatial-kicker">OBJECT RECORD</span><strong>${selected.name}</strong><span>${selected.en} · ${selected.country}</span><span>${selected.flavors.join("、")}</span><div class="spatial-small-grid">${cmd("dessert-add","加入对比",selected.id)}${cmd("rotate","旋转模型",selected.id)}${cmd("dessert-detail","查看详情",selected.id)}</div></div>`:
          `<div class="stage-note"><span class="spatial-kicker">FLAVOR SIMILARITY</span><strong>策展样本星群</strong><span>位置近似映射 Jaccard 相似度。光环颜色对应所属大洲，光环大小对应甜度。</span></div>`;
      }
      return;
    }
    const d=dict[app.recipeId];
    const line=d?(app.step>=d.steps.length?"完成品观察":d.steps[app.step]):"在台面选择设备，再从当前匹配食谱开始。";
    const list=app.recipeOnly!==false&&state.recipeOnly?rows.filter(d=>d.dorm):rows;
    el.innerHTML=`<div class="stage-note"><span class="spatial-kicker">RECIPE REHEARSAL</span><strong>${d?d.name:"选择一款甜品"}</strong><span>${line}</span>${d?`<span>${d.ingredients}</span>`:""}
      ${input("recipe-id","食谱",[["","选择食谱"],...list.map(r=>[r.id,r.name])],app.recipeId||"")}
      ${d?`<span>${Math.min(app.step+1,d.steps.length+1)} / ${d.steps.length+1}</span><div class="spatial-small-grid">${cmd("recipe-prev","上一步")}${cmd("recipe-next",app.step===d.steps.length-1?"呈现完成品":"下一步")}${cmd("rotate","旋转台面",d.id)}</div>`:""}</div>`;
  }
  function stageKey(chapter, rows){
    if(chapter==="atlas"&&app.atlasMode==="network")return ["network",rows.map(d=>d.id).join(),state.minCo,state.filters.flavors.join(),state.pair.join(),items({withoutFlavor:true}).map(d=>d.id).join()].join(":");
    if(chapter==="atlas")return "geography";
    if(chapter==="analysis")return ["analysis",app.analysisMode,app.metric,state.heat,state.heatOrder,rows.map(r=>r.id).join(),state.selected].join(":");
    if(chapter==="planets")return "planets:"+app.quality;
    return chapter;
  }
  function build(chapter,rows){
    const s=scenes();
    if(chapter==="welcome"){
      const cover=s.intro();
      // Use the archived installation while keeping its camera steady during hover.
      delete cover.parallax;
      return cover;
    }
    if(chapter==="atlas")return app.atlasMode==="network"?s.network(app,rows):s.geography(app,rows);
    if(chapter==="analysis")return s.analysis(app,rows);
    if(chapter==="planets")return s.stars(app,rows);
    return s.kitchen(app,rows);
  }
  function legacyPanel(root,chapter){
    if(chapter==="atlas"){
      const grid=root.querySelector(".map-grid");
      if(grid){
        const old=document.createElement("details"),toggle=document.createElement("summary");
        old.className="atlas-precise spatial-precise";toggle.textContent="二维精读 · 地图及风味网络";
        old.append(toggle);
        grid.before(old);old.append(grid);
      }
    }else if(chapter==="analysis"){
      root.querySelector(".strip")?.classList.add("spatial-original-overview");
      root.querySelector(".analysis-grid")?.classList.add("spatial-precise");
    }else if(chapter==="planets"){
      root.querySelector(".planet-layout")?.classList.add("spatial-precise","spatial-hidden-2d");
    }else if(chapter==="recipes"){
      root.querySelector(".recipe-grid")?.classList.add("spatial-precise","editorial-recipes");
    }
  }
  function attach(root,chapter,rows){
    const entering=app.chapter!==chapter;
    if(entering&&chapter!=="welcome"){
      app.transitioning=false;
      root.classList.remove("intro-transition");
    }
    app.chapter=chapter;
    document.body.classList.remove("spatial-on","spatial-fallback","globe-on","room-on");
    if(chapter!=="welcome"&&chapter!=="atlas"){
      app.inspecting=false;
      runtimeSuspend();
      return;
    }
    if(app.inspecting&&modal.open){
      const artifactHost=modal.querySelector("[data-artifact-host]");
      if(artifactHost){
        document.body.classList.add("spatial-on");
        app.runtime?.attach(artifactHost);
        return;
      }
      app.inspecting=false;
    }
    const world=chapter==="atlas"&&window.AtlasImmersive;
    const runtime=app.mode==="3d"&&!app.failed?ensure():null;
    const showGlobe=world?world.mount(root,rows,app,Boolean(runtime),entering):false;
    if(world&&!showGlobe){
      runtimeSuspend();
      return;
    }
    if(!runtime){
      runtimeSuspend();
      if(chapter!=="welcome")root.querySelector(".intro")?.insertAdjacentHTML("beforeend",`<div class="spatial-fallback-controls">${app.failed?"<span>浏览器当前使用二维模式</span>":cmd("view-3d","返回三维展厅")}</div>`);
      else root.querySelector(".cover-actions")?.insertAdjacentHTML("beforeend",app.failed?"<span>当前使用二维模式</span>":cmd("view-3d","返回三维展厅"));
      if(app.failed)document.body.classList.add("spatial-fallback");
      return;
    }
    let host, base;
    if(chapter==="welcome"){
      base=root.querySelector(".cover-inner");
      base.insertAdjacentHTML("afterbegin",`<div class="intro-space stage-viewport" data-spatial-host><div class="spatial-tooltip" role="status" hidden></div><div class="spatial-corner" aria-live="polite"></div></div>`);
      const actions=root.querySelector(".cover-actions");
      const mute=actions?.querySelector('[data-action="mute"]');
      actions?.insertAdjacentHTML("afterend",`<details class="cover-settings"${app.introSettingsOpen?" open":""}><summary>展览设置</summary><div class="intro-room-controls">${useQuality()}${cmd("intro-motion",state.reduce?"恢复全站动效":"减少全站动效")}${cmd("reset","复位封面地球仪")}${cmd("skip-intro","跳过镜头")}${cmd("view-2d","二维模式")}</div></details>`);
      root.querySelector(".cover-settings")?.addEventListener("toggle",({target})=>{
        if(target.isConnected)app.introSettingsOpen=target.open;
      });
      if(mute)root.querySelector(".intro-room-controls")?.append(mute);
    }else if(!world){
      const viewRoot=root.querySelector(".view");
      if(chapter==="atlas")viewRoot.querySelector(".filterbar").insertAdjacentHTML("afterend",stageMarkup(chapter,rows));
      else viewRoot.querySelector(".filter-panel").insertAdjacentHTML("afterend",stageMarkup(chapter,rows));
      legacyPanel(root,chapter);
      window.AtlasImmersive?.mountRoom(root,chapter,entering);
    }
    host=root.querySelector("[data-spatial-host]");
    const key=stageKey(chapter,rows);
    try{
      const switched=key!==app.activeKey||!app.active;
      if(switched){
        app.active=build(chapter,rows);
        app.activeKey=key;
        app.active.id=key.split(":")[0];
        if(chapter!=="welcome"&&!world)fitRoomViewport(app.active);
        runtime.replace(app.active);
      }
      document.body.classList.add("spatial-on");
      runtime.attach(host);
      app.active.viewport?.(runtime);
      runtime.setOrthographic(Boolean(app.ortho[key.split(":")[0]]));
      app.active.sync?.(rows,runtime,switched?"attach":"refresh");
      if(chapter==="atlas"&&app.linkEntry){
        app.linkEntry=false;
        app.active.enterFromIntro?.(runtime);
      }
      if(chapter==="welcome")root.classList.toggle("intro-transition",app.transitioning);
      refreshCorner(chapter,rows);
      runtime.invalidate(true);
    }catch(error){
      document.body.classList.remove("spatial-on");
      app.failed=true;
      app.mode="2d";
      app.runtime?.detach();app.runtime?.pause();
      console.error("Sweet Atlas 3D initialization",error);
      requestAnimationFrame(()=>render());
    }
  }
  function fitRoomViewport(spec){
    const initial=spec.position.clone().sub(spec.target);
    let scale=1;
    spec.viewport=runtime=>{
      const aspect=runtime.width/runtime.height;
      if(!aspect)return;
      const next=Math.max(1,Math.min(1.58,.77/aspect));
      if(Math.abs(next-scale)<.01)return;
      const direction=runtime.camera.position.clone().sub(runtime.target);
      spec.position.copy(spec.target).addScaledVector(initial,next);
      const position=runtime.target.clone().addScaledVector(direction,next/scale);
      scale=next;
      runtime.focus(runtime.target,position,0);
    };
  }
  function runtimeSuspend(){
    app.runtime?.detach();
    app.runtime?.pause();
    if(app.runtime){
      window.Atlas3DEngine.disposeScene(app.active?.scene);
      app.active?.dispose?.();
      app.runtime.spec=null;
    }
    app.active=null;app.activeKey="";
  }
  function detach(){window.AtlasImmersive?.capture();app.runtime?.detach();}
  function onHover(hit,event){
    const label=main.querySelector(".spatial-tooltip");
    if(!label)return;
    app.active?.hover?.(hit);
    app.runtime?.invalidate();
    if(!hit){label.hidden=true;return;}
    const rect=label.parentElement.getBoundingClientRect();
    label.textContent=hit.tip||"";
    label.hidden=!hit.tip;
    const x=event.clientX-rect.left+15, y=event.clientY-rect.top+14;
    label.style.left=Math.min(rect.width-label.offsetWidth-9,Math.max(6,x))+"px";
    label.style.top=Math.min(rect.height-label.offsetHeight-9,Math.max(6,y))+"px";
  }
  function onPick(hit){
    if(app.inspecting)return;
    const chapter=view();
    if(chapter==="welcome"){
      if(hit.kind==="dessert"){app.introDish=hit.id;refreshCorner(chapter,items());}
      app.active?.focus?.(hit,app.runtime);
      return;
    }
    if(hit.kind==="country"){
      if(chapter==="atlas"&&window.AtlasImmersive){
        window.AtlasImmersive.showCountry(hit.id,hit.name);
      }else if(COUNTRY[hit.id]){
        app.atlasFocus="custom";selectCountry(hit.id,false);
        app.active?.locate?.(hit.id,app.runtime,620);
      }else showToast((hit.tip||"当前地区")+" · 暂无样本");
    }
    if(hit.kind==="flavor"){
      if(chapter==="atlas"&&app.atlasMode==="network")app.active?.focus?.(hit,app.runtime);
      addFlavor(hit.id);
      if(chapter==="atlas"&&app.atlasMode==="network")app.active?.focus?.(hit,app.runtime);
    }
    if(hit.kind==="dessert"&&dict[hit.id]){
      if(chapter==="planets")selectDessert(hit.id);
      else if(!openDish(dict[hit.id]))dialog("甜品档案",recipe(dict[hit.id],true));
    }
    if(hit.kind==="tool")toggleTool(hit.id);
    if(hit.kind==="continent")filterChanged("continent",state.filters.continent===hit.id?"":hit.id);
    if(hit.kind==="heat")action({dataset:{action:"cell",value:hit.id}});
    if(hit.kind==="group"){
      const list=sortFlavors(freq(items({withoutFlavor:true}))).filter(f=>FLAVORS[f]===hit.id);
      dialog(hit.id,`<p class="panel-note">选择具体风味进入统一筛选。</p><div class="tags" style="margin-top:12px">${list.map(t=>chip(t)).join("")}</div>`);
    }
  }
  function toggleTool(tool){
    const item=scenes()?.kitchenTools?.[tool];
    if(!item)return;
    const [name,key]=item;
    const unavailable=!state.filters[key];
    filterChanged(key,unavailable);
    showToast(name+(unavailable?"已标为不可用":"已恢复可用"));
  }
  function launch(){
    if(app.transitioning)return;
    if(app.mode==="2d"||!app.active||slowMotion()){
      sound();setPage("atlas");return;
    }
    if(!app.active.begin){sound();setPage("atlas");return;}
    app.transitioning=true;
    main.classList.add("intro-transition");
    sound();
    const scene=app.active;
    scene.begin(app.runtime,()=>{
      if(view()!=="welcome"||!app.transitioning)return;
      app.transitioning=false;
      app.linkEntry=true;
      setPage("atlas");
    });
  }
  function enterPrecise(){
    if(document.body.classList.contains("room-on")&&window.AtlasImmersive){
      window.AtlasImmersive.openRoom("archive",false);
      return;
    }
    const root=main.querySelector(".spatial-precise");
    if(view()==="planets")setMode("2d");
    else if(root){
      if(root instanceof HTMLDetailsElement)root.open=true;
      root.scrollIntoView({behavior:slowMotion()?"auto":"smooth"});
    }
  }
  function journey(next){
    if(!app.active||!app.runtime||slowMotion()){setPage(next);return;}
    const from=view(), runtime=app.runtime, target=runtime.target.clone();
    const end=runtime.camera.position.clone().lerp(target,.21);
    if(next==="recipes"&&dict[state.selected]?.dorm){app.recipeId=state.selected;app.step=0;}
    main.querySelector(".exhibit-stage")?.classList.add("stage-exit");
    runtime.focus(target,end,485,()=>{if(view()===from)setPage(next);});
  }
  function openDish(d){
    if(!d||!["welcome","atlas"].includes(view())||app.mode!=="3d"||!app.runtime||app.failed)return false;
    dialog("甜品档案",`<div class="artifact-viewport stage-viewport" data-artifact-host><div class="artifact-controls">${cmd("rotate","旋转模型",d.id)}</div></div>${recipe(d,true)}`);
    const host=modal.querySelector("[data-artifact-host]");
    const spec=scenes().artifact(d);
    app.active=spec;app.activeKey="artifact:"+d.id;app.inspecting=true;
    app.runtime.replace(spec);app.runtime.attach(host);app.runtime.setOrthographic(false);
    return true;
  }
  document.querySelector("#detail").addEventListener("close",()=>{
    if(app.inspecting){app.inspecting=false;app.activeKey="";render();}
  });
  function handle(el){
    if(window.AtlasImmersive?.handle(el,app))return;
    const key=el.dataset.spatial,val=el.dataset.value;
    if(!key)return;
    switch(key){
      case "view-2d":app.transitioning=false;main.classList.remove("intro-transition");setMode("2d");break;
      case "view-3d":setMode("3d");break;
      case "skip-intro":app.transitioning=false;main.classList.remove("intro-transition");setPage("atlas");break;
      case "intro-motion":
        app.introSettingsOpen=true;
        state.reduce=!state.reduce;
        savePreference("reduce");
        render();
        break;
      case "reset":app.introDish=null;app.atlasFocus="overview";app.runtime?.reset();refreshCorner(view(),items());break;
      case "atlas-mode":app.atlasMode=val;app.atlasFocus="overview";render();break;
      case "analysis-mode":app.analysisMode=val;render();break;
      case "matrix-type":state.heat=val;render();break;
      case "grid":app.grid=!app.grid;render();break;
      case "folio":app.folio=!app.folio;app.atlasFocus=app.folio?"folio":"overview";render();break;
      case "atlas-focus":app.atlasFocus=val;if(val==="folio")app.folio=true;render();break;
      case "precise":enterPrecise();break;
      case "compare-switch":
        if(state.pair.length<2){showToast("先选两款甜品加入对比。");return;}
        app.showCompare=!app.showCompare;render();break;
      case "tool":toggleTool(val);break;
      case "dessert-detail":if(!openDish(dict[val]))dialog("甜品档案",recipe(dict[val],true));break;
      case "dessert-add":app.showCompare=true;compareAdd(val);break;
      case "rotate":app.active?.rotate?.(val,1,app.runtime);break;
      case "recipe-prev":app.step=Math.max(0,app.step-1);render();break;
      case "recipe-next":app.step=Math.min(dict[app.recipeId].steps.length,app.step+1);render();break;
      case "journey":journey(val);break;
      case "ortho":app.ortho[val]=!app.ortho[val];render();break;
      case "workbench":
        app.recipeId=val;app.step=0;render();
        main.querySelector(".stage-viewport")?.scrollIntoView({behavior:slowMotion()?"auto":"smooth"});
        break;
    }
  }
  function change(el){
    const key=el.dataset.spatialInput,val=el.value;
    if(!key)return;
    if(key==="drawer-country"&&val){
      window.AtlasImmersive?.showCountry(val);
      return;
    }
    if(key==="quality"){
      app.quality=val;write("quality",val);app.runtime?.setQuality(val);render();
    }
    if(key==="threshold"){state.minCo=Number(val);render();}
    if(key==="metric"){app.metric=val;render();}
    if(key==="matrix-order"){state.heatOrder=val;render();}
    if(key==="focus-flavor"&&val){
      addFlavor(val);
      if(app.atlasMode==="network")app.active?.focus?.({id:val},app.runtime);
    }
    if(key==="focus-dessert"&&val){
      if(app.showCompare&&state.pair.length===2)app.showCompare=false;
      selectDessert(val);app.active?.focusId?.(val,app.runtime);
    }
    if(key==="country"&&val){
      app.atlasFocus="custom";selectCountry(val,false);app.active?.locate?.(val,app.runtime);
    }
    if(key==="recipe-id"){app.recipeId=val;app.step=0;render();}
  }
  window.AtlasSpatial={attach,detach,handle,change,launch,openDish,app};
})();
