(() => {
  "use strict";
  const desserts = [
    {id:"log", art:"atelier-log.webp", x:18, y:69, width:17, delay:0},
    {id:"strawberry-cake", art:"atelier-strawberry.webp", x:79, y:66, width:16, delay:1.4},
    {id:"macaron", art:"atelier-macaron.webp", x:30, y:54, width:12, delay:2.1},
    {id:"brulee", art:"atelier-brulee.webp", x:33, y:75, width:12, delay:.8},
    {id:"gingerbread", art:"atelier-gingerbread.webp", x:7.5, y:81, width:11, delay:3},
    {id:"tiramisu", art:"atelier-tiramisu.webp", x:89, y:81, width:13, delay:.2}
  ];
  let ambientStopped=false, homeGlobe, currentPage;
  try{ambientStopped=localStorage.getItem("sweet-atlas-ambient-stop")==="true";}catch{}

  function art(file){
    return typeof EMBEDDED_ART==="undefined"?"art/"+file:EMBEDDED_ART[file];
  }

  function sweet({id,art:filename,x,y,width,delay}){
    const d=dict[id];
    const label=`${d.name} · ${d.en} · ${d.country} · ${d.flavors.slice(0,2).join("、")}`;
    return `<button type="button" class="atelier-object atelier-${id}" data-home-dessert="${id}" aria-label="${esc(label)}" style="--x:${x}%;--y:${y}%;--w:${width}%;--delay:${delay}s">
      <span class="atelier-object-motion"><img src="${art(filename)}" alt="" draggable="false"></span>
      <span class="atelier-object-label" aria-hidden="true"><strong>${esc(d.name)}</strong><i>${esc(d.en)}</i><small>${esc(d.country)} · ${d.flavors.slice(0,2).map(esc).join("、")}</small></span>
    </button>`;
  }

  function homePage(){
    return `<div class="fantasy-page" data-atelier-motion="off">
      <section class="atelier-scene" aria-label="奇幻甜品工坊">
        <img class="atelier-hall" src="${art("atelier-hall.webp")}" alt="" fetchpriority="high" draggable="false">
        <div class="atelier-lantern atelier-lantern-left" aria-hidden="true"></div>
        <div class="atelier-lantern atelier-lantern-right" aria-hidden="true"></div>
        <div class="atelier-pendant atelier-pendant-candy" aria-hidden="true"><img src="${art("atelier-candy.webp")}" alt=""></div>
        <div class="atelier-pendant atelier-pendant-star" aria-hidden="true"><img src="${art("atelier-star.webp")}" alt=""></div>
        <div class="atelier-inscription">
          <p class="atelier-collection" lang="en">SWEET ATLAS</p>
          <h1>世界甜品<br>风味图鉴</h1>
          <p class="atelier-english" lang="en">A World of Sweetness</p>
        </div>
        <div class="atelier-trail" aria-hidden="true"><i></i><i></i><i></i></div>
        ${desserts.map(sweet).join("")}
        <button type="button" class="atelier-earth" data-home-enter aria-label="打开环球甜品地球仪">
          <span class="atelier-earth-orbit"></span><canvas aria-hidden="true"></canvas><span class="atelier-earth-text">环球甜品地图</span>
        </button>
        <button type="button" class="atelier-enter" data-home-enter>开启环球之旅 <span aria-hidden="true">↗</span></button>
      </section>
      <details class="atelier-settings">
        <summary>声音与动效</summary>
        <div><button type="button" data-home-setting="ambient"></button><button type="button" data-home-setting="mute"></button><button type="button" data-home-setting="reduce"></button></div>
      </details>
    </div>`;
  }

  function animateGlobe(canvas){
    const T=window.THREE;
    if(!T||!window.AtlasGlobe)return;
    const context=canvas.getContext("webgl2",{alpha:true,antialias:true});
    if(!context)return;
    let renderer,globe;
    try{
      renderer=new T.WebGLRenderer({canvas,context,alpha:true,antialias:true});
      renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.5));
      renderer.setSize(168,168,false);
      renderer.setClearColor(0x000000,0);
      globe=window.AtlasGlobe.create({radius:1,stand:false,resolution:384,reduceMotion:true});
    }catch{
      renderer?.dispose();
      return;
    }
    const scene=new T.Scene();
    const camera=new T.OrthographicCamera(-1.13,1.13,1.13,-1.13,.1,10);
    camera.position.set(0,0,4);
    const sun=new T.DirectionalLight(0xffe7b5,2.25);
    sun.position.set(-2,2,4);
    scene.add(globe.root,sun,new T.HemisphereLight(0xdcf7ff,0x594e70,1.5));
    globe.setGrid(false);
    globe.root.rotation.set(.12,-.74,-.17);
    let ticket=0,last=0;
    const draw=time=>{
      ticket=0;
      if(!canvas.isConnected||document.hidden)return;
      if(time-last>=40){
        globe.root.rotation.y+=.009;
        renderer.render(scene,camera);
        last=time;
      }
      ticket=requestAnimationFrame(draw);
    };
    const motion=()=>{
      cancelAnimationFrame(ticket);ticket=0;
      if(!ambientStopped&&!slowMotion()&&!document.hidden)ticket=requestAnimationFrame(draw);
    };
    renderer.render(scene,camera);
    document.addEventListener("visibilitychange",motion);
    const dispose=()=>{
      cancelAnimationFrame(ticket);
      document.removeEventListener("visibilitychange",motion);
      globe.dispose();renderer.dispose();
    };
    return {motion,dispose};
  }

  function refresh(){
    if(!currentPage)return;
    currentPage.dataset.atelierMotion=ambientStopped||slowMotion()?"off":"on";
    const controls={ambient:[ambientStopped,"环境动画"],mute:[state.mute,"音效"],reduce:[state.reduce,"减少动态效果"]};
    for(const [key,[on,label]] of Object.entries(controls)){
      const control=currentPage.querySelector(`[data-home-setting="${key}"]`);
      const enabled=key==="reduce"?on:!on;
      control.textContent=label+" "+(enabled?"开":"关");
      control.setAttribute("aria-pressed",String(enabled));
    }
    homeGlobe?.motion();
  }

  function brief(d){
    dialog(d.name,`<div class="atelier-brief"><div>${dishImage(d)}</div><section>
      <p class="atelier-brief-origin">${esc(d.country)} · ${esc(d.continent)}</p>
      <p lang="en" class="atelier-brief-name">${esc(d.en)}</p><p>${esc(d.note)}</p>
      ${d.region?`<p>${esc(d.region)}</p>`:""}
      <div class="tags">${d.flavors.map(f=>chip(f,false)).join("")}</div>
      <div class="controls">${button("to-map","在地球仪定位",d.id,"primary")}${button("fantasy-specimen","打开完整档案",d.id)}</div>
    </section></div>`);
  }

  function attach(root){
    currentPage=root.querySelector(".fantasy-page");
    if(!currentPage)return;
    const hall=currentPage.querySelector(".atelier-hall");
    const fit=()=>{
      if(hall.naturalWidth)hall.parentElement.style.setProperty("--atelier-ratio",hall.naturalWidth/hall.naturalHeight);
    };
    if(hall.complete)fit();
    else hall.addEventListener("load",fit,{once:true});
    homeGlobe=animateGlobe(currentPage.querySelector(".atelier-earth canvas"));
    currentPage.addEventListener("click",event=>{
      const button=event.target.closest("button");
      if(!button)return;
      if(button.hasAttribute("data-home-enter")){sound();setPage("atlas");return;}
      const id=button.dataset.homeDessert;
      if(id&&dict[id]){brief(dict[id]);return;}
      const setting=button.dataset.homeSetting;
      if(!setting)return;
      if(setting==="ambient"){
        ambientStopped=!ambientStopped;
        try{localStorage.setItem("sweet-atlas-ambient-stop",String(ambientStopped));}catch{}
      }else{
        state[setting]=!state[setting];
        savePreference(setting);
        document.body.classList.toggle("reduce",state.reduce);
      }
      refresh();
    });
    refresh();
  }

  function detach(){
    homeGlobe?.dispose();
    homeGlobe=undefined;
    currentPage=null;
  }

  window.AtlasFantasy={render:homePage,attach,detach};
})();
