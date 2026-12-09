(() => {
  "use strict";

  const T = window.THREE;
  if (!T || !window.AtlasScenes) return;

  const radius = 3;
  const desktopFill = .86;
  const portraitFill = .91;
  const sunlight = new T.Vector3(.26,.67,.63).normalize();

  function backdrop(scene){
    const shader = new T.ShaderMaterial({
      uniforms: {
        aspect: {value: 1.6},
        night: {value: 0},
        outer: {value: new T.Color("#090f23")},
        center: {value: new T.Color("#2a4165")},
        incident: {value: new T.Color("#3e6785")}
      },
      vertexShader: `
        varying vec2 surface;
        void main(){
          surface = uv;
          gl_Position = vec4(position.xy, .99999, 1.0);
        }
      `,
      fragmentShader: `
        uniform float aspect;
        uniform float night;
        uniform vec3 outer;
        uniform vec3 center;
        uniform vec3 incident;
        varying vec2 surface;

        float hash(vec2 point){
          point=fract(point*vec2(.1031,.11369));
          point+=dot(point,point.yx+19.19);
          return fract((point.x+point.y)*point.x);
        }

        vec3 stars(vec2 grid,float threshold,float scale){
          vec2 cell=floor(grid);
          float key=hash(cell+19.3);
          vec2 offset=fract(grid)-vec2(.22+.56*hash(cell),.22+.56*hash(cell+3.4));
          float importance=hash(cell+9.4);
          float size=(.034+.064*importance)*scale;
          float distance=dot(offset,offset)/(size*size);
          float core=exp(-distance)*(.09+.42*importance);
          float halo=exp(-distance*.16)*.048*importance*importance;
          vec3 tint=mix(vec3(.28,.52,.77),vec3(.86,.62,.31),smoothstep(.56,.89,hash(cell-7.3)));
          return tint*(core+halo)*step(threshold,key);
        }

        void main(){
          float widthRatio=clamp(aspect,.46,2.2);
          vec2 relative=(surface-vec2(.50,.52))*vec2(widthRatio,1.0);
          vec2 lit=relative-vec2(-.48,.35);
          float central=exp(-3.8*dot(relative,relative));
          float horizon=exp(-dot(lit*vec2(.95,1.48),lit*vec2(.95,1.48))*3.2);
          float band=relative.y+.40*relative.x-.15;
          float dust=exp(-13.5*band*band-1.75*dot(relative,relative));
          float veilAxis=relative.y-.28*relative.x-.04;
          float veil=exp(-18.0*veilAxis*veilAxis)*horizon;
          vec3 space=mix(outer,center,.48*central+.12*dust);
          space=mix(space,incident,.29*horizon+.075*veil);
          space=mix(space,space*vec3(.62,.68,.86),night*.62);
          vec2 grid=surface*vec2(widthRatio,1.0);
          space+=stars(grid*62.0,.971,1.20)*(.91-.28*horizon);
          space+=stars(grid*151.0+vec2(30.3,8.5),.978,1.14)*(.20+.26*dust);
          gl_FragColor=vec4(space,1.0);
          #include <colorspace_fragment>
        }
      `,
      depthTest: false,
      depthWrite: false,
      toneMapped: false
    });
    const plane = new T.Mesh(new T.PlaneGeometry(2, 2), shader);
    plane.name = "Cinematic light field and starfield";
    plane.frustumCulled = false;
    plane.renderOrder = -100;
    scene.add(plane);
    return shader.uniforms;
  }

  function atmosphere(globe,light){
    const outerRadius=radius*1.052;
    const material=new T.ShaderMaterial({
      uniforms: {
        airRadius: {value:outerRadius},
        solidRadius: {value:radius},
        sun: {value:light},
        blue: {value:new T.Color("#76b9f2")}
      },
      vertexShader: `
        varying vec3 shell;
        void main(){
          shell = (modelMatrix * vec4(position, 1.0)).xyz;
          gl_Position = projectionMatrix * viewMatrix * vec4(shell, 1.0);
        }
      `,
      fragmentShader: `
        varying vec3 shell;
        uniform float airRadius;
        uniform float solidRadius;
        uniform vec3 sun;
        uniform vec3 blue;
        void main(){
          vec3 ray=normalize(shell-cameraPosition);
          float closest=-dot(shell,ray);
          float heightSquared=airRadius*airRadius-closest*closest;
          float solid=solidRadius*solidRadius-heightSquared;
          float distance=solid>0.0 ? closest-sqrt(solid) : closest*2.0;
          float stepSize=max(0.0,distance)/10.0;
          float height=airRadius-solidRadius;
          float scatter=0.0;
          float thinAir=0.0;
          for(int i=0;i<10;i++){
            vec3 point=shell+ray*stepSize*(float(i)+.5);
            float altitude=max(0.0,length(point)-solidRadius)/height;
            float incidence=dot(normalize(point),sun);
            float light=smoothstep(-.26*sqrt(altitude),.39,incidence);
            scatter+=max(0.0,exp(-altitude*6.4)-.0016)*(.07+.93*light);
            thinAir+=max(0.0,exp(-altitude*3.6)-.0273)*light;
          }
          float intensity=clamp((1.73*scatter+.33*thinAir)*stepSize/solidRadius,0.0,.45);
          vec3 light=mix(blue,vec3(.15,.37,.68),.28*max(0.0,dot(ray,sun)));
          gl_FragColor=vec4(light,intensity);
          #include <colorspace_fragment>
        }
      `,
      transparent: true,
      blending: T.AdditiveBlending,
      depthWrite: false,
      toneMapped: false
    });
    const halo = new T.Mesh(new T.SphereGeometry(outerRadius,96,64),material);
    halo.name = "Ray-integrated atmospheric scattering";
    halo.renderOrder = 2;
    globe.root.add(halo);
  }

  function defaultDirection(){
    const lon = T.MathUtils.degToRad(-25);
    const lat = T.MathUtils.degToRad(22);
    return new T.Vector3(Math.cos(lat) * Math.cos(lon), Math.sin(lat), -Math.cos(lat) * Math.sin(lon));
  }

  function fitDistance(aspect, fov){
    const fill = Math.min(desktopFill, portraitFill * aspect);
    const verticalSlope = Math.tan(T.MathUtils.degToRad(fov / 2));
    const tangentSlope = fill * verticalSlope;
    // The apparent limb is a tangent to the sphere, beyond its axial cross section.
    return radius * Math.hypot(1, 1 / tangentSlope);
  }

  function surfacePoint(place){
    const lon=T.MathUtils.degToRad(place.lon),lat=T.MathUtils.degToRad(place.lat);
    return new T.Vector3(Math.cos(lat)*Math.cos(lon),Math.sin(lat),-Math.cos(lat)*Math.sin(lon));
  }

  function cityLabels(runtime,anchors,place,enabled){
    const layer=runtime.host?.querySelector(".globe-city-labels");
    if(!layer)return;
    const existing=new Map(Array.from(layer.children).map(el=>[el.dataset.value,el]));
    const {camera,width,height}=runtime;
    camera.updateMatrixWorld();
    const occupied=[];
    const candidates=enabled?anchors.filter(entry=>entry.place!==place):[];
    if(place)candidates.unshift({place,normal:surfacePoint(place)});
    for(const entry of candidates){
      const {normal}=entry;
      const current=entry.place===place;
      if(normal.dot(camera.position)<radius*1.12)continue;
      const point=normal.clone().multiplyScalar(radius*1.01).project(camera);
      const x=(point.x+1)*width*.5,y=(1-point.y)*height*.5;
      const span=entry.place.name.length*12+(current?33:25);
      const rect=[x-7,y-11,x+span,y+11];
      if(x<12||x+span>width-12||y<70||y>height-86||point.z< -1||point.z>1)continue;
      if(occupied.some(([l,t,r,b])=>rect[0]<r&&rect[2]>l&&rect[1]<b&&rect[3]>t))continue;
      let button=existing.get(entry.place.key);
      if(!button){
        button=document.createElement("button");
        button.type="button";
        button.className="globe-city";
        button.dataset.spatial="imm-place";
        button.dataset.value=entry.place.key;
        button.textContent=entry.place.name;
        button.setAttribute("aria-label",`飞往${entry.place.name}`);
        layer.append(button);
      }
      button.classList.toggle("is-current",current);
      button.setAttribute("aria-pressed",String(current));
      button.style.left=`${x}px`;
      button.style.top=`${y}px`;
      occupied.push(rect);
      existing.delete(entry.place.key);
      if(occupied.length>=Math.min(7,width<600?4:7))break;
    }
    for(const button of existing.values())button.remove();
  }

  function geography(ui){
    const placeState=window.AtlasImmersive?.ui||{};
    const anchors=(window.AtlasImmersive?.cities||[]).map(place=>({place,normal:surfacePoint(place)}));
    const light=sunlight.clone(), offscreen=new T.Vector3(), eye=new T.Vector3();
    const globe = window.AtlasGlobe?.create({
      radius, stand: false, resolution: 3072, reduceMotion: slowMotion(), terrain:true, sun:sunlight
    });
    if (!globe) throw new Error("地球仪模块未加载");

    const scene = new T.Scene();
    scene.name = "Sweet Atlas immersive globe";
    scene.background = new T.Color("#06101a");
    const backdropUniforms = backdrop(scene);
    globe.globe.castShadow = false;
    globe.globe.receiveShadow = false;
    atmosphere(globe,light);
    scene.add(globe.root);

    const target = new T.Vector3();
    const direction = defaultDirection();
    let restRadius = fitDistance(1.6, 42), runtimeAtStage = null;
    let lastCountry = "", lastPlace = null, measuredWidth = 0, measuredHeight = 0, shade=0;
    let remainingIdle = 0, resumeTimer = 0;
    const resumeAfter = delay => {
      clearTimeout(resumeTimer);
      resumeTimer=setTimeout(()=>{
        resumeTimer=0;
        runtimeAtStage?.invalidate();
      },delay);
    };

    const spec = {
      scene, globe, target,
      position: direction.clone().multiplyScalar(restRadius),
      min: radius * 1.28,
      max: restRadius * 1.70,
      minPhi: .075,
      maxPhi: Math.PI - .075,
      pan: [.88, -.88, .88],
      picks: [globe.markerLayer, globe.globe],
      pick(hit){ return globe.pick(hit); },
      occlude(object){ return object === globe.globe; },
      userMove(){
        remainingIdle=performance.now()+2400;
        resumeAfter(2400);
      },
      fit(runtime, initial = false){
        const width = runtime.width || 1, height = runtime.height || 1;
        if (!initial && width === measuredWidth && height === measuredHeight) return;
        measuredWidth = width;
        measuredHeight = height;
        const aspect = width / height;
        const fov = runtime.perspective.fov;
        const resized = fitDistance(aspect, fov);
        const ratio = resized / restRadius;
        restRadius = resized;
        backdropUniforms.aspect.value = aspect;
        this.min = Math.max(radius * 1.28, resized * .60);
        this.max = resized * 1.70;
        this.position.copy(direction).multiplyScalar(resized);
        if (initial){
          runtime.focus(target, this.position, 0);
        } else if (runtime.flight){
          runtime.flight.from.radius = T.MathUtils.clamp(runtime.flight.from.radius * ratio, this.min, this.max);
          runtime.flight.endOrbit.radius = T.MathUtils.clamp(runtime.flight.endOrbit.radius * ratio, this.min, this.max);
        } else {
          runtime.orbit.radius *= ratio;
          runtime.moveCamera();
        }
      },
      update(dt){
        const targetShade=placeState.night?1:0;
        const before=shade;
        shade=slowMotion()?targetShade:T.MathUtils.lerp(shade,targetShade,Math.min(1,dt*9));
        if(Math.abs(shade-targetShade)<.008)shade=targetShade;
        const runtime=runtimeAtStage;
        let rotating=false;
        if(runtime){
          this.fit(runtime);
          if(placeState.autoSpin!==false&&!lastCountry&&!lastPlace&&!runtime.flight&&!slowMotion()){
            if(runtime.pointers.size){
              if(!resumeTimer)resumeAfter(220);
            }else if(runtime.target.lengthSq()<.001){
              const waiting=remainingIdle-performance.now();
              if(waiting<=0){
                runtime.orbit.theta+=dt*.10;
                runtime.moveCamera(false);
                rotating=true;
              }else if(!resumeTimer)resumeAfter(Math.ceil(waiting));
            }
          }
          offscreen.copy(eye.copy(runtime.camera.position).normalize()).multiplyScalar(-1).addScaledVector(sunlight,.39).normalize();
          light.copy(sunlight).lerp(offscreen,shade).normalize();
          globe.illuminate(light,shade);
          backdropUniforms.night.value=shade;
          cityLabels(runtime,anchors,placeState.place,placeState.cityLabels);
        }
        return globe.update(dt)||before!==shade||rotating;
      },
      sync(rows, runtime, mode){
        runtimeAtStage = runtime;
        this.fit(runtime, mode === "attach");
        const country=window.AtlasImmersive?.selectedCountry()||state.filters.country;
        const lens=flavorMapLens();
        globe.setGrid(ui.grid !== false);
        globe.sync({rows:lens?.rows||rows,country,flavor:lens?.flavor,flavorColor:lens?.color,motion:!slowMotion()});
        const place=placeState.place;
        if(place&&(place!==lastPlace||mode==="attach")){
          const distance=Math.max(this.min,Math.min(runtime.orbit.radius,restRadius*(place.type==="city"?.80:.91)));
          runtime.focus(target,surfacePoint(place).setLength(distance),mode==="attach"||slowMotion()?0:850);
        }else if (!place && country && (country !== lastCountry || lastPlace || mode === "attach")){
          this.locate(country, runtime, mode !== "attach");
        }
        lastPlace=place;
        lastCountry = country;
      },
      locate(code, runtime, animate = true){
        const surface = globe.locateCountry(code);
        if (!surface) return;
        const distance = T.MathUtils.clamp(runtime.orbit.radius, this.min, this.max);
        const angle=eye.copy(runtime.camera.position).sub(runtime.target).angleTo(surface);
        const duration=animate&&angle>.001?420+angle*300:0;
        runtime.focus(target, surface.setLength(distance), duration, undefined, {arc:true});
      },
      enterFromIntro(runtime){
        if (lastCountry || lastPlace || slowMotion()) return;
        runtime.focus(target, direction.clone().multiplyScalar(restRadius * .945), 0);
        runtime.focus(target, this.position, 650);
      },
      dispose(){
        clearTimeout(resumeTimer);
        globe.root.removeFromParent();
        globe.dispose();
      }
    };
    return spec;
  }

  window.AtlasScenes.geography = geography;
})();
