(() => {
  "use strict";

  const groups = [
    {id:"fruit", name:"果香", x:-226, y:-85, z:38, examples:["sago","pavlova","sticky","eton-mess"]},
    {id:"cocoa", name:"可可与咖啡", x:-92, y:135, z:-125, examples:["tiramisu","brig","log","choco","fudge-brownie"]},
    {id:"cream", name:"奶香与蛋奶", x:145, y:-108, z:-15, examples:["brulee","egypt","milk-tart","brooklyn-cheesecake","hong-kong-egg-tart"]},
    {id:"grain", name:"谷物与烘焙", x:236, y:93, z:120, examples:["anzac","butter-tarts","cannoli","churros-mx","almond-cookies-cn"]},
    {id:"tea", name:"茶香与豆香", x:-153, y:105, z:150, examples:["mochi","dorayaki","anmitsu","che-ba-mau"]},
    {id:"spice", name:"香料与糖蜜", x:108, y:80, z:-176, examples:["pumpkin","arroz","suspiro","apple-strudel","gingerbread","gulab-jamun"]}
  ];
  const linkThreshold=.16;

  function solve(records, similarity) {
    const indices = new Map(records.map((record,index)=>[record.id,index]));
    const scores = records.map((record,i)=>records.map((other,j)=>i===j?0:similarity(record,other)));
    const degrees=scores.map(row=>row.filter(weight=>weight>=linkThreshold).length);
    const maxDegree=Math.max(1,...degrees);
    const counts = new Map();
    const nodes = records.map((record,i)=>{
      let group=groups[0], strongest=-1;
      for(const candidate of groups){
        const weight=Math.max(...candidate.examples.map(id=>id===record.id?1:(scores[i][indices.get(id)]||0)));
        if(weight>strongest){strongest=weight;group=candidate;}
      }
      const position=counts.get(group.id)||0;
      counts.set(group.id,position+1);
      const angle=2.39996*position;
      const offset=11+Math.sqrt(position)*21;
      return {
        record,group,degree:degrees[i],
        x:group.x+Math.cos(angle)*offset, y:group.y+Math.sin(angle)*offset, z:group.z+Math.sin(angle*.77)*offset,
        vx:0,vy:0,vz:0, radius:11+13*Math.sqrt(degrees[i]/maxDegree)
      };
    });

    for(let turn=0;turn<240;turn++){
      const cooling=1-turn/276;
      for(let i=0;i<nodes.length;i++){
        const a=nodes[i];
        for(let j=i+1;j<nodes.length;j++){
          const b=nodes[j];
          const dx=b.x-a.x,dy=b.y-a.y,dz=b.z-a.z;
          const distance=Math.max(.01,Math.hypot(dx,dy,dz));
          const weight=scores[i][j];
          const spring=weight>=linkThreshold?(distance-(192-132*weight))*.014*weight:0;
          const charge=Math.min(10,6700/(distance*distance));
          const collision=Math.max(0,a.radius+b.radius+9-distance)*.34;
          const pull=(spring-charge-collision)*cooling/distance;
          a.vx+=dx*pull;a.vy+=dy*pull;a.vz+=dz*pull;
          b.vx-=dx*pull;b.vy-=dy*pull;b.vz-=dz*pull;
        }
      }
      for(const node of nodes){
        for(const [axis,velocity,limit] of [["x","vx",400],["y","vy",215],["z","vz",275]]){
          node[velocity]=(node[velocity]+(node.group[axis]-node[axis])*.054*cooling)*.72;
          node[axis]=Math.min(limit,Math.max(-limit,node[axis]+node[velocity]));
        }
      }
    }

    return nodes.map((node,i)=>({...node,neighbors:nodes
      .map((other,j)=>({id:other.record.id,weight:scores[i][j]}))
      .filter(other=>other.weight>=linkThreshold)
      .sort((a,b)=>b.weight-a.weight||a.id.localeCompare(b.id))}));
  }

  const clouds=[
    {x:-463,y:-102,z:-95,radius:187,color:"104,66,32"},
    {x:-252,y:91,z:80,radius:180,color:"91,46,47"},
    {x:-24,y:-48,z:-210,radius:230,color:"103,75,53"},
    {x:226,y:79,z:104,radius:205,color:"118,77,31"},
    {x:448,y:-104,z:-160,radius:154,color:"84,67,97"}
  ];
  const starColors=["#cec1ae50","#e3d5bc88","#ffe3b9b6","#ffeccbd7","#f0ebebc9"];

  function seedStarfield(){
    let seed=41477;
    const random=()=>{
      seed=(Math.imul(seed,1664525)+1013904223)>>>0;
      return seed/4294967296;
    };
    const soft=()=>random()+random()+random()+random()-2;
    const populations=starColors.map(()=>[]);
    for(let i=0;i<10600;i++){
      let x,y,z;
      if(i<3000){
        // Keep distant stars visible in every direction of rotation.
        const bearing=random()*2*Math.PI, altitude=random()*2-1;
        const radius=650+random()*780;
        const across=radius*Math.sqrt(1-altitude*altitude);
        x=Math.cos(bearing)*across;y=altitude*radius;z=Math.sin(bearing)*across;
      }else if(i<8350){
        x=soft()*620;
        y=soft()*(78+Math.abs(x)*.10)+Math.sin(x*.004)*66+x*.145;
        z=soft()*290+x*.19;
      }else{
        const cluster=clouds[i%clouds.length];
        x=cluster.x+soft()*cluster.radius; y=cluster.y+soft()*cluster.radius*.67;
        z=cluster.z+soft()*cluster.radius*.91;
      }
      const brightness=random();
      const tone=brightness<.51?0:brightness<.79?1:brightness<.91?2:brightness<.97?3:4;
      const size=.32+Math.pow(random(),3.7)*(tone>2?1.95:1.15);
      populations[tone].push({x,y,z,size,halo:tone>2&&size>1.56&&random()>.79});
    }
    return populations;
  }

  function camera(yaw,pitch){
    const cy=Math.cos(yaw),sy=Math.sin(yaw),cp=Math.cos(pitch),sp=Math.sin(pitch);
    return (point, scale, cx, cyScreen,result={})=>{
      const x=point.x*cy-point.z*sy;
      const z=point.x*sy+point.z*cy;
      const y=point.y*cp-z*sp;
      const depth=point.y*sp+z*cp;
      const lens=1100/(1100-Math.min(depth,760));
      result.x=cx+x*scale*lens;
      result.y=cyScreen+y*scale*lens;
      result.z=depth;result.lens=lens;
      return result;
    };
  }

  const starfield=seedStarfield();
  let starGlow;
  function glowSprite(){
    if(starGlow)return starGlow;
    const buffer=document.createElement("canvas");
    buffer.width=buffer.height=48;
    const pen=buffer.getContext("2d");
    if(!pen)return null;
    const gradient=pen.createRadialGradient(24,24,0,24,24,24);
    gradient.addColorStop(0,"#fff8ed");
    gradient.addColorStop(.11,"#ffe3a4ad");
    gradient.addColorStop(.27,"#e9a96847");
    gradient.addColorStop(.58,"#c1864917");
    gradient.addColorStop(1,"#c1864900");
    pen.fillStyle=gradient;
    pen.fillRect(0,0,48,48);
    starGlow=buffer;
    return buffer;
  }
  const initialView={yaw:-.22,pitch:-.12,zoom:1,auto:true};
  const orientation={...initialView};
  function mount(stage,nodes,current,reduce) {
    const view=stage.querySelector(".nebula-space");
    const surface=stage.querySelector("canvas");
    const context=surface.getContext("2d");
    const sprites=nodes.map(node=>({node,element:view.querySelector('[data-value="'+CSS.escape(node.record.id)+'"]')}));
    const row=new Map(nodes.map(node=>[node.record.id,{}]));
    const selected=nodes.find(node=>node.record.id===current);
    const visibleCount=nodes.filter(node=>node.visible).length;
    const farOpacity=.27+.12*(1-Math.min(1,visibleCount/55));
    const links=(selected?.neighbors||[]).filter(n=>nodes.find(p=>p.record.id===n.id)?.visible).slice(0,4);
    const linked=new Set(links.map(({id})=>id));
    for(const {node,element} of sprites){
      const id=node.record.id;
      element.classList.toggle("is-linked",linked.has(id));
      element.classList.toggle("is-muted",Boolean(selected&&id!==current&&!linked.has(id)));
    }
    const rotate=stage.querySelector('[data-space-action="auto"]');
    let width=1,height=1,dpr=1,raf=0,previous=0,drag=null,stopped=false,suppress=0,motionAllowed=!reduce;
    let discScale=1;
    const scratch={};
    const observer=new ResizeObserver(resize);
    const signal=new AbortController();
    const opts={signal:signal.signal};
    const canAnimate=()=>orientation.auto&&motionAllowed&&!drag&&!document.hidden;
    const clamp=(n,lo,hi)=>Math.min(hi,Math.max(n,lo));
    const reflectRotation=()=>{
      const active=orientation.auto&&motionAllowed;
      rotate.setAttribute("aria-pressed",String(active));
      rotate.textContent=active?"暂停旋转":"自动旋转";
    };

    function resize(){
      width=view.clientWidth;height=view.clientHeight;
      dpr=Math.min(window.devicePixelRatio||1,1.8);
      surface.width=Math.max(1,Math.round(width*dpr));
      surface.height=Math.max(1,Math.round(height*dpr));
      context?.setTransform(dpr,0,0,dpr,0,0);
      discScale=Math.min(1.2,Math.max(.63,Math.min(width/1080,height/650)))*1.84;
      for(const {node,element} of sprites){
        element.style.setProperty("--node-size",node.radius*discScale+"px");
        element.style.setProperty("--light-size",node.radius*.32+"px");
      }
      draw();
    }

    function request(){
      if(!raf&&!stopped)raf=requestAnimationFrame(tick);
    }

    function tick(time){
      raf=0;
      if(stopped)return;
      if(canAnimate())orientation.yaw+=(previous?Math.min(time-previous,40):0)*.000038;
      previous=time;
      draw();
      if(canAnimate())request();
    }

    function draw(){
      const project=camera(orientation.yaw,orientation.pitch);
      const scale=Math.min(width/825,height/560)*orientation.zoom;
      const centerX=width*.5;
      const centerY=height*.495;
      const magnification=Math.sqrt(orientation.zoom);
      for(const {node,element} of sprites){
        const p=project(node,scale,centerX,centerY,row.get(node.record.id));
        const perspective=p.lens*magnification;
        const size=node.radius*discScale*perspective;
        const inside=p.x>-size&&p.y>-size&&p.x<width+size&&p.y<height+size;
        element.style.translate=p.x+"px "+p.y+"px";
        element.style.scale=perspective;
        element.style.zIndex=Math.round(p.z+300)+(node.record.id===current?600:0);
        element.style.visibility=inside?"visible":"hidden";
        if(inside){
          const proximity=clamp((p.z+210)/440,0,1);
          const opacity=farOpacity+(1-farOpacity)*Math.pow(proximity,1.65);
          element.style.setProperty("--depth-opacity",opacity.toFixed(3));
        }
      }
      if(!context)return;
      context.clearRect(0,0,width,height);
      const starScale=scale*.91;
      for(const cloud of clouds){
        const {x,y,lens}=project(cloud,starScale,centerX,centerY,scratch);
        const radius=cloud.radius*starScale*lens;
        if(x+radius<0||x-radius>width||y+radius<0||y-radius>height)continue;
        const haze=context.createRadialGradient(x,y,0,x,y,radius);
        haze.addColorStop(0,"rgba("+cloud.color+",.17)");
        haze.addColorStop(.44,"rgba("+cloud.color+",.08)");
        haze.addColorStop(1,"rgba("+cloud.color+",0)");
        context.fillStyle=haze;
        context.fillRect(x-radius,y-radius,2*radius,2*radius);
      }
      const halo=glowSprite();
      for(let i=0;i<starfield.length;i++){
        context.beginPath();
        context.fillStyle=starColors[i];
        for(const star of starfield[i]){
          const {x,y,lens,z}=project(star,starScale,centerX,centerY,scratch);
          if(z>795||x<0||y<0||x>width||y>height)continue;
          const size=Math.min(3.05,star.size*(.58+.45*lens));
          if(size<1.2)context.rect(x-size/2,y-size/2,size,size);
          else{
            context.moveTo(x+size*.48,y);
            context.arc(x,y,size*.48,0,2*Math.PI);
          }
          if(halo&&star.halo){
            const radius=2.7+size*2.55;
            context.drawImage(halo,x-radius,y-radius,2*radius,2*radius);
          }
        }
        context.fill();
      }
      if(selected){
        const source=row.get(current);
        for(const {id,weight} of links){
          const other=row.get(id);
          context.beginPath();
          context.moveTo(source.x,source.y);
          context.quadraticCurveTo((source.x+other.x)/2,(source.y+other.y)/2-12,other.x,other.y);
          const edge=context.createLinearGradient(source.x,source.y,other.x,other.y);
          edge.addColorStop(0,"rgba(255,215,145,"+(.42+.48*weight)+")");
          edge.addColorStop(.64,"rgba(184,131,73,"+(.22+.32*weight)+")");
          edge.addColorStop(1,"rgba(240,198,126,"+(.38+.36*weight)+")");
          context.strokeStyle=edge;
          context.lineWidth=.68+.55*weight;
          context.stroke();
        }
      }
    }

    stage.addEventListener("click",event=>{
      const command=event.target.closest("[data-space-action]")?.dataset.spaceAction;
      if(command==="auto"){
        orientation.auto=!(orientation.auto&&motionAllowed);
        motionAllowed=true;reflectRotation();previous=0;request();
      }
      if(command==="reset"){Object.assign(orientation,initialView);motionAllowed=!reduce;previous=0;reflectRotation();request();}
      if(command==="in"||command==="out"){
        orientation.zoom=clamp(orientation.zoom*(command==="in"?1.17:.86),.70,2.4);request();
      }
    },opts);
    view.addEventListener("pointerdown",event=>{
      if(event.button!==0)return;
      drag={id:event.pointerId,x:event.clientX,y:event.clientY,yaw:orientation.yaw,pitch:orientation.pitch,moved:false};
    },opts);
    view.addEventListener("pointermove",event=>{
      if(!drag||drag.id!==event.pointerId)return;
      const dx=event.clientX-drag.x,dy=event.clientY-drag.y;
      if(!drag.moved&&Math.hypot(dx,dy)<5)return;
      if(!drag.moved){drag.moved=true;view.setPointerCapture(event.pointerId);view.classList.add("is-dragging");}
      orientation.yaw=drag.yaw+dx*.0045;
      orientation.pitch=clamp(drag.pitch+dy*.0048,-1.30,1.30);
      request();
    },opts);
    function release(event){
      if(!drag||drag.id!==event.pointerId)return;
      if(drag.moved){
        orientation.auto=false;reflectRotation();suppress=performance.now()+240;
      }
      drag=null;previous=0;view.classList.remove("is-dragging");request();
    }
    view.addEventListener("pointerup",release,opts);
    view.addEventListener("pointercancel",release,opts);
    view.addEventListener("lostpointercapture",release,opts);
    view.addEventListener("pointerleave",event=>{if(drag&&!drag.moved)release(event);},opts);
    view.addEventListener("click",event=>{
      if(performance.now()<suppress){event.preventDefault();event.stopPropagation();}
    },{...opts,capture:true});
    view.addEventListener("wheel",event=>{
      if(event.ctrlKey||event.metaKey)return;
      event.preventDefault();
      orientation.zoom=clamp(orientation.zoom*Math.exp(-event.deltaY*.0011),.70,2.4);request();
    },{...opts,passive:false});
    view.addEventListener("keydown",event=>{
      if(event.target!==view)return;
      const delta={ArrowLeft:[-.12,0],ArrowRight:[.12,0],ArrowUp:[0,-.12],ArrowDown:[0,.12]}[event.key];
      if(!delta)return;
      event.preventDefault();orientation.auto=false;reflectRotation();
      orientation.yaw+=delta[0];orientation.pitch=clamp(orientation.pitch+delta[1],-1.30,1.30);request();
    },opts);
    document.addEventListener("visibilitychange",()=>{previous=0;if(!document.hidden)request();},opts);
    observer.observe(view);reflectRotation();resize();request();
    return ()=>{stopped=true;cancelAnimationFrame(raf);observer.disconnect();signal.abort();};
  }
  window.AtlasNebulaSpace={groups,linkThreshold,solve,camera,mount};
})();
