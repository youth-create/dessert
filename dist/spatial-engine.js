(() => {
  "use strict";
  const T = window.THREE;
  if (!T) return;
  const qualities = {
    low: { pixel:1, shadow:0 },
    medium: { pixel:1.35, shadow:1024 },
    high: { pixel:1.8, shadow:2048 }
  };
  const clamp = (n,min,max) => Math.min(max,Math.max(min,n));

  function material(color, roughness=.65, metalness=0, options={}){
    return new T.MeshStandardMaterial({color,roughness,metalness,...options});
  }
  function mesh(geometry,mat,parent=null,x=0,y=0,z=0){
    const object=new T.Mesh(geometry,mat);
    object.position.set(x,y,z);
    object.castShadow=true;
    object.receiveShadow=true;
    if(parent)parent.add(object);
    return object;
  }
  function studio(scene, colors={}){
    const {
      fill=0xeee3ce, floor=0x394d40, key=0xffe4bf, rim=0x80bdb1, fog=0x203a33,
      power=3, distance=21,
      source=[-6,10,6], shadow=11
    }=colors;
    scene.background=new T.Color(fog);
    scene.fog=new T.FogExp2(fog,.023);
    const sky=new T.HemisphereLight(fill,floor,1.65);
    scene.add(sky);
    const primary=new T.DirectionalLight(key,power);
    primary.position.set(...source);
    primary.castShadow=true;
    Object.assign(primary.shadow.camera,{left:-shadow,right:shadow,top:shadow,bottom:-shadow,near:.2,far:distance*2});
    primary.shadow.normalBias=.028;
    primary.shadow.bias=-.00012;
    primary.shadow.radius=2;
    scene.add(primary);
    const edge=new T.DirectionalLight(rim,1.25);
    edge.position.set(5,5,-8);
    scene.add(edge);
    return primary;
  }
  function disposeScene(scene){
    const geometry=new Set(), materials=new Set(), maps=new Set();
    scene?.traverse(object=>{
      if(object.geometry&&!object.geometry.userData.persistent)geometry.add(object.geometry);
      if(object.material){
        const collection=Array.isArray(object.material)?object.material:[object.material];
        for(const mat of collection)if(!mat.userData.persistent)materials.add(mat);
      }
    });
    for(const m of materials){
      for(const value of Object.values(m))if(value?.isTexture&&!value.userData.persistent)maps.add(value);
      m.dispose();
    }
    for(const value of geometry)value.dispose();
    for(const value of maps)value.dispose();
    scene?.traverse(node=>{if(node.isLight&&node.shadow?.map)node.shadow.map.dispose();});
  }
  function makeRenderer(){
    const canvas=document.createElement("canvas");
    const context=canvas.getContext("webgl2",{alpha:false,antialias:true,powerPreference:"high-performance"});
    if(!context)throw new Error("WebGL 2 unavailable");
    const renderer=new T.WebGLRenderer({canvas,context,antialias:true,alpha:false});
    renderer.outputColorSpace=T.SRGBColorSpace;
    renderer.toneMapping=T.ACESFilmicToneMapping;
    renderer.toneMappingExposure=1.18;
    renderer.shadowMap.type=T.PCFSoftShadowMap;
    renderer.shadowMap.autoUpdate=false;
    canvas.tabIndex=0;
    canvas.setAttribute("role","img");
    canvas.setAttribute("aria-label","互动三维展厅。方向键旋转，加减键缩放。");
    return renderer;
  }
  class Runtime{
    constructor({onPick,onHover,onLoss,reduced,quality}){
      this.onPick=onPick;
      this.onHover=onHover;
      this.reduced=reduced;
      this.renderer=makeRenderer();
      this.canvas=this.renderer.domElement;
      this.quality=quality;
      this.perspective=new T.PerspectiveCamera(42,1,.075,130);
      this.orthographic=new T.OrthographicCamera(-1,1,1,-1,.075,130);
      this.camera=this.perspective;
      this.target=new T.Vector3();
      this.orbit=new T.Spherical(10,1.1,.4);
      this.ray=new T.Raycaster();
      this.ray.params.Line.threshold=.06;
      this.screen=new T.Vector2();
      this.pointers=new Map();
      this.host=null;
      this.draws=0;
      this.dirty=true;
      this.controls();
      this.resize=new ResizeObserver(()=>this.measure());
      this.canvas.addEventListener("webglcontextlost",e=>{
        e.preventDefault();
        this.pause();
        onLoss?.();
      });
    }
    attach(host){
      if(this.host!==host){
        this.resize.disconnect();
        this.host=host;
        host.prepend(this.canvas);
        this.resize.observe(host);
      }
      this.measure();
      this.invalidate(true);
    }
    detach(){
      this.canvas.remove();
      this.resize.disconnect();
      this.host=null;
    }
    pause(){
      cancelAnimationFrame(this.frame);
      this.frame=null;
      this.last=null;
    }
    setQuality(key){
      if(!qualities[key])return;
      this.quality=key;
      this.applyQuality();
      this.measure();
      this.invalidate(true);
    }
    applyQuality(){
      const quality=qualities[this.quality]||qualities.medium;
      this.renderer.shadowMap.enabled=!!quality.shadow;
      if(this.spec){
        this.spec.scene.traverse(o=>{
          if(!o.shadow)return;
          if(o.shadow.map&&(o.shadow.map.width!==quality.shadow)){
            o.shadow.map.dispose();
            o.shadow.map=null;
          }
          o.shadow.mapSize.set(quality.shadow||512,quality.shadow||512);
        });
      }
      this.renderer.setPixelRatio(Math.min(devicePixelRatio||1,quality.pixel));
    }
    measure(){
      if(!this.host)return;
      const width=Math.max(1,this.host.clientWidth),height=Math.max(1,this.host.clientHeight);
      if(width===this.width&&height===this.height&&this.measuredQuality===this.quality)return;
      this.width=width;
      this.height=height;
      this.measuredQuality=this.quality;
      this.updateProjection();
      this.renderer.setSize(width,height,false);
      this.spec?.viewport?.(this);
      this.invalidate(true);
    }
    updateProjection(){
      const aspect=(this.width||1)/(this.height||1);
      const fov=aspect<1?Math.min(66,42+(1/aspect-1)*17):42;
      const perspective=this.perspective;
      perspective.aspect=aspect;perspective.fov=fov;perspective.updateProjectionMatrix();
      if(this.camera.isOrthographicCamera){
        const ortho=this.orthographic;
        const half=Math.max(1,this.orbit.radius)*Math.tan(T.MathUtils.degToRad(fov*.5));
        ortho.left=-half*aspect;ortho.right=half*aspect;ortho.top=half;ortho.bottom=-half;
        ortho.updateProjectionMatrix();
      }
    }
    setOrthographic(enabled){
      const next=enabled?this.orthographic:this.perspective;
      if(this.camera===next)return;
      next.position.copy(this.camera.position);
      this.camera=next;
      this.camera.lookAt(this.target);
      this.updateProjection();
      this.invalidate();
    }
    replace(spec){
      if(this.spec===spec)return;
      this.flight=null;
      this.panorama=null;
      if(this.spec){this.spec.dispose?.();disposeScene(this.spec.scene);}
      this.spec=spec;
      this.canvas.dataset.renderStage=spec.id||"scene";
      this.applyQuality();
      this.reset(false);
      this.invalidate(true);
    }
    reset(animate=true){
      if(!this.spec)return;
      this.focus(this.spec.target,this.spec.position,animate?460:0);
      this.spec.reset?.();
    }
    focus(target,position,duration=560,done,{arc=false}={}){
      if(!this.spec)return;
      const to=target.clone(), end=position.clone();
      if(!duration||this.reduced()){
        this.flight=null;
        this.target.copy(to);
        this.camera.position.copy(end);
        this.orbit.setFromVector3(end.clone().sub(to));
        this.camera.lookAt(this.target);
        done?.();
        this.invalidate();
        return;
      }
      const endOrbit=new T.Spherical().setFromVector3(end.clone().sub(to));
      const from=this.orbit.clone();
      let angle=endOrbit.theta-from.theta;
      angle=Math.atan2(Math.sin(angle),Math.cos(angle));
      endOrbit.theta=from.theta+angle;
      const startDirection=arc?new T.Vector3().setFromSpherical(from).normalize():null;
      const rotation=arc?new T.Quaternion().setFromUnitVectors(startDirection,new T.Vector3().setFromSpherical(endOrbit).normalize()):null;
      const started=performance.now();
      this.flight={from,to,endOrbit,fromTarget:this.target.clone(),duration,started,done,
        arc:arc?{startDirection,rotation,stepRotation:new T.Quaternion(),direction:new T.Vector3(),elapsed:0,lastFrame:started}:null};
      this.invalidate();
    }
    invalidate(shadow=false){
      this.dirty=true;
      if(shadow)this.renderer.shadowMap.needsUpdate=true;
      if(!this.frame&&this.host)this.frame=requestAnimationFrame(this.draw);
    }
    draw=(time)=>{
      this.frame=null;
      if(!this.host||!this.spec||document.hidden)return;
      const delta=this.last?Math.min(.05,(time-this.last)/1000):1/60;
      this.last=time;
      let keep=false;
      if(this.flight){
        const flight=this.flight;
        const arc=flight.arc;
        if(arc){
          // A late frame should extend the turn instead of skipping part of it.
          arc.elapsed+=clamp(time-arc.lastFrame,0,50);
          arc.lastFrame=Math.max(time,arc.lastFrame);
        }
        const step=clamp((arc?arc.elapsed:time-flight.started)/flight.duration,0,1);
        const ease=arc?T.MathUtils.smootherstep(step,0,1):step*step*(3-2*step);
        this.target.lerpVectors(flight.fromTarget,flight.to,ease);
        const radius=T.MathUtils.lerp(flight.from.radius,flight.endOrbit.radius,ease);
        if(flight.arc&&step<1){
          const {startDirection,rotation,stepRotation,direction}=flight.arc;
          stepRotation.identity().slerp(rotation,ease);
          direction.copy(startDirection).applyQuaternion(stepRotation).setLength(radius);
          this.orbit.setFromVector3(direction);
          this.camera.position.copy(direction).add(this.target);
        }else{
          this.orbit.set(radius,T.MathUtils.lerp(flight.from.phi,flight.endOrbit.phi,ease),T.MathUtils.lerp(flight.from.theta,flight.endOrbit.theta,ease));
          this.camera.position.setFromSpherical(this.orbit).add(this.target);
        }
        this.camera.lookAt(this.target);
        this.dirty=true;
        if(step<1)keep=true;
        else {this.flight=null;flight.done?.();}
      }
      if(!this.flight&&this.parallax&&this.spec.parallax?.()&&!this.reduced()){
        const base=new T.Spherical().setFromVector3(this.spec.position.clone().sub(this.spec.target));
        const blend=Math.min(1,delta*8);
        this.orbit.theta=T.MathUtils.lerp(this.orbit.theta,base.theta+this.parallax.x*.053,blend);
        this.orbit.phi=T.MathUtils.lerp(this.orbit.phi,base.phi+this.parallax.y*.036,blend);
        this.camera.position.setFromSpherical(this.orbit).add(this.target);
        this.camera.lookAt(this.target);
        this.dirty=true;
      }
      if(this.spec.update?.(delta,time)) {keep=true;this.dirty=true;}
      if(this.dirty){
        if(this.camera.isOrthographicCamera)this.updateProjection();
        this.renderer.render(this.spec.scene,this.camera);
        this.drawLabels();
        this.draws++;
        this.dirty=false;
        this.canvas.dataset.frames=String(this.draws);
        this.canvas.dataset.meshes=String(this.renderer.info.render.calls);
      }
      if(keep||this.flight)this.frame=requestAnimationFrame(this.draw);
      else this.last=null;
    };
    drawLabels(){
      const layer=this.host?.querySelector(".spatial-object-labels");
      if(!layer)return;
      const labels=this.spec.labels?.(this)||[];
      const b=this.host.getBoundingClientRect();
      const width=b.width,height=b.height,occupied=[],visible=[];
      const corner=this.host.querySelector(".spatial-corner")?.getBoundingClientRect();
      if(corner&&corner.width)occupied.push([corner.left-b.left,corner.top-b.top,corner.right-b.left,corner.bottom-b.top]);
      for(const label of labels){
        const p=label.point.clone().project(this.camera), x=(p.x+1)*width*.5,y=(1-p.y)*height*.5;
        const half=Math.min(90,18+label.text.length*5);
        const box=[x-half,y-9,x+half,y+13];
        if(p.z>1||p.z< -1||box[0]<5||box[1]<5||box[2]>width-5||box[3]>height-5)continue;
        if(occupied.some(o=>box[0]<o[2]&&box[2]>o[0]&&box[1]<o[3]&&box[3]>o[1]))continue;
        const tag=document.createElement("span");
        tag.textContent=label.text;
        tag.style.left=x+"px";
        tag.style.top=y+"px";
        tag.className=label.active?"active":"";
        visible.push(tag);occupied.push(box);
      }
      layer.replaceChildren(...visible);
    }
    moveCamera(invalidate=true){
      if(!this.spec)return;
      const {min=2,max=45,minPhi=.22,maxPhi=1.53}=this.spec;
      this.orbit.radius=clamp(this.orbit.radius,min,max);
      this.orbit.phi=clamp(this.orbit.phi,minPhi,maxPhi);
      this.camera.position.setFromSpherical(this.orbit).add(this.target);
      this.camera.lookAt(this.target);
      if(invalidate)this.invalidate();
    }
    pointerRay(e){
      const box=this.canvas.getBoundingClientRect();
      this.screen.set((e.clientX-box.left)/box.width*2-1,1-(e.clientY-box.top)/box.height*2);
      this.ray.setFromCamera(this.screen,this.camera);
      return this.ray.ray;
    }
    rayPick(e){
      if(!this.spec)return null;
      this.pointerRay(e);
      const hits=this.ray.intersectObjects(this.spec.picks||this.spec.scene.children,true);
      hitLoop: for(const hit of hits){
        let current=hit.object;
        while(current){
          if(!current.visible||current.userData.hiddenHit)continue hitLoop;
          current=current.parent;
        }
        const custom=this.spec.pick?.(hit);
        if(custom)return custom;
        let node=hit.object;
        while(node){
          if(node.userData.hit)return {...node.userData.hit,node};
          node=node.parent;
        }
        if(this.spec.occlude?.(hit.object))return null;
      }
      return null;
    }
    controls(){
      const el=this.canvas;
      const hand=()=>{
        this.flight=null;
        this.spec?.userMove?.();
        this.onHover?.(null);
      };
      el.addEventListener("pointerdown",e=>{
        if(e.button>2)return;
        el.setPointerCapture(e.pointerId);
        this.pointers.set(e.pointerId,{x:e.clientX,y:e.clientY,startX:e.clientX,startY:e.clientY,total:0,button:e.button});
      });
      el.addEventListener("pointermove",e=>{
        const current=this.pointers.get(e.pointerId);
        if(!current){
          if(this.spec?.parallax?.()&&!this.reduced()){
            const rect=el.getBoundingClientRect();
            this.parallax={x:(e.clientX-rect.left)/rect.width*2-1,y:(e.clientY-rect.top)/rect.height*2-1};
            this.invalidate();
          }
          const hit=this.rayPick(e);
          this.onHover?.(hit,e);
          el.style.cursor=hit?"pointer":"grab";
          return;
        }
        const dx=e.clientX-current.x,dy=e.clientY-current.y;
        const others=[...this.pointers].find(([key])=>key!==e.pointerId)?.[1];
        const before=others?Math.hypot(current.x-others.x,current.y-others.y):0;
        current.x=e.clientX;
        current.y=e.clientY;
        current.total+=Math.hypot(dx,dy);
        if(current.total<3&&!others)return;
        hand();
        if(!others&&current.button===0&&!e.shiftKey&&this.spec?.beginNodeDrag){
          if(current.nodeDrag===undefined){
            const hit=this.rayPick({clientX:current.startX,clientY:current.startY});
            current.nodeDrag=this.spec.beginNodeDrag(hit,this.ray.ray,this.camera)||null;
          }
          if(current.nodeDrag){
            current.draggedNode=true;
            current.nodeDrag.move(this.pointerRay(e));
            this.invalidate(true);
            el.style.cursor="grabbing";
            return;
          }
        }
        current.nodeDrag?.release();
        others?.nodeDrag?.release();
        if(current.nodeDrag)current.nodeDrag=null;
        if(others?.nodeDrag)others.nodeDrag=null;
        if(others&&before>8){
          const after=Math.hypot(current.x-others.x,current.y-others.y);
          this.orbit.radius*=before/Math.max(8,after);
        }else if((current.button!==0||e.shiftKey)&&this.spec?.allowPan!==false){
          const east=new T.Vector3().setFromMatrixColumn(this.camera.matrix,0);
          const up=new T.Vector3().setFromMatrixColumn(this.camera.matrix,1);
          const speed=this.orbit.radius/Math.max(400,this.height)*.7;
          this.target.addScaledVector(east,-dx*speed).addScaledVector(up,dy*speed);
          const limits=this.spec.pan||[14,-.15,12];
          this.target.x=clamp(this.target.x,-limits[0],limits[0]);
          this.target.y=clamp(this.target.y,limits[1],limits[2]);
          this.target.z=clamp(this.target.z,-limits[0],limits[0]);
        }else{
          this.orbit.theta-=dx*.008;
          this.orbit.phi-=dy*.006;
        }
        this.moveCamera();
        el.style.cursor="grabbing";
      });
      const release=e=>{
        const info=this.pointers.get(e.pointerId);
        const multiple=this.pointers.size>1;
        this.pointers.delete(e.pointerId);
        el.style.cursor="grab";
        info?.nodeDrag?.release();
        if(e.type==="pointerup"&&info&&!info.draggedNode&&info.total<4&&!multiple&&e.button===0){
          const hit=this.rayPick(e);
          if(hit)this.onPick?.(hit,e);
        }
      };
      el.addEventListener("pointerup",release);
      el.addEventListener("pointercancel",release);
      el.addEventListener("lostpointercapture",release);
      el.addEventListener("contextmenu",e=>e.preventDefault());
      el.addEventListener("pointerleave",()=>{
        if(this.parallax)this.parallax={x:0,y:0};
        this.onHover?.(null);
      });
      el.addEventListener("wheel",e=>{
        e.preventDefault();hand();this.orbit.radius*=Math.exp(clamp(e.deltaY,-100,100)*.0021);this.moveCamera();
      },{passive:false});
      el.addEventListener("keydown",e=>{
        if(!["ArrowLeft","ArrowRight","ArrowUp","ArrowDown","+","=","-","Home"].includes(e.key))return;
        e.preventDefault();hand();
        if(e.key==="Home"){this.reset();return;}
        if(e.key==="ArrowLeft")this.orbit.theta+=.125;
        if(e.key==="ArrowRight")this.orbit.theta-=.125;
        if(e.key==="ArrowUp")this.orbit.phi-=.095;
        if(e.key==="ArrowDown")this.orbit.phi+=.095;
        if(e.key==="+"||e.key==="=")this.orbit.radius*=.89;
        if(e.key==="-")this.orbit.radius*=1.12;
        this.moveCamera();
      });
      document.addEventListener("visibilitychange",()=>{if(!document.hidden)this.invalidate(true);});
    }
  }
  window.Atlas3DEngine={Runtime,studio,mesh,material,disposeScene};
})();
