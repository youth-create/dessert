(() => {
  "use strict";
  const kit = window.AtlasStageKit;
  const scenes = window.AtlasScenes;
  const glyphs = window.AtlasCoverContours;
  if (!kit || !scenes || !glyphs) return;
  const {T, v, mesh, material, environments, tube} = kit;

  function glyphShapes(commands) {
    const path = new T.ShapePath();
    for (const [kind, ...args] of commands) {
      if (kind === "M") path.moveTo(...args);
      else if (kind === "L") path.lineTo(...args);
      else if (kind === "Q") path.quadraticCurveTo(...args);
      else if (kind === "C") path.bezierCurveTo(...args);
      else path.currentPath.closePath();
    }
    const signedAreas = path.subPaths.map(part => T.ShapeUtils.area(part.getPoints(8)));
    const dominant = signedAreas.reduce((area, next) => Math.abs(next) > Math.abs(area) ? next : area, 0);
    return path.toShapes(dominant > 0);
  }

  function inscription(parent, value, scale, tracking, y, z, face, edge, depth) {
    const line = new T.Group();
    line.name = value;
    const width = Array.from(value, char => glyphs[char][0] * scale + tracking)
      .reduce((sum, advance) => sum + advance, 0) - tracking;
    let x = -width / 2;
    for (const char of value) {
      const [advance, commands] = glyphs[char];
      if (commands.length) {
        const geometry = new T.ExtrudeGeometry(glyphShapes(commands), {
          curveSegments: 7,
          steps: 1,
          depth: depth / scale,
          bevelEnabled: true,
          bevelThickness: .016 / scale,
          bevelSize: .011 / scale,
          bevelSegments: 2
        });
        const letter = mesh(geometry, [face, edge], line, x, 0, 0);
        letter.name = char;
        letter.scale.setScalar(scale);
        letter.receiveShadow = false;
      }
      x += advance * scale + tracking;
    }
    line.position.set(0, y, z);
    parent.add(line);
    return line;
  }

  function orbitalPoints({cx, cy, cz, rx, ry, tilt, rise, phase, start, finish}) {
    return Array.from({length: 93}, (_, i) => {
      const angle = T.MathUtils.lerp(start, finish, i / 92);
      const x = rx * Math.cos(angle);
      const y = ry * Math.sin(angle);
      return v(cx + x * Math.cos(tilt) - y * Math.sin(tilt),
        cy + x * Math.sin(tilt) + y * Math.cos(tilt), cz + rise * Math.sin(angle + phase));
    });
  }

  function draft(parent, segments, color, opacity) {
    const geometry = new T.BufferGeometry().setFromPoints(segments);
    parent.add(new T.LineSegments(geometry,new T.LineBasicMaterial({
      color, opacity, transparent:true, depthWrite:false
    })));
  }

  function stitch(segments, points) {
    for(let i=1;i<points.length;i++)segments.push(points[i-1],points[i]);
  }

  function engraveMap(parent) {
    const borders=[], graticule=[], z=-1.15;
    const chart=(lon,lat)=>{
      const latitude=lat*Math.PI/180;
      return v(lon*.038*Math.sqrt(Math.max(0,1-.56*latitude*latitude/2.45))-.10,.12+lat*.049,z);
    };
    for(const [, , , , , polygons] of window.AtlasWorldGeography||[]){
      for(const [ring] of polygons){
        if(ring.length<9)continue;
        stitch(borders,ring.map(([lon,lat])=>chart(lon,lat)));
      }
    }
    for(const lat of [-60,-40,-20,0,20,40,60]){
      stitch(graticule,Array.from({length:41},(_,i)=>chart(-180+9*i,lat)));
    }
    for(const lon of [-150,-120,-90,-60,-30,0,30,60,90,120,150]){
      stitch(graticule,Array.from({length:31},(_,i)=>chart(lon,-75+5*i)));
    }
    draft(parent,graticule,0xbf9a63,.095);
    draft(parent,borders,0xc2a36e,.15);
  }

  function chartRoutes(parent) {
    const rule=[];
    const ports=[[-7.6,1.85],[-5.5,3.46],[-2.11,3.31],[2.94,3.65],[6.2,3.17],[7.79,2.33]];
    const path=new T.SplineCurve(ports.map(([x,y])=>new T.Vector2(x,y)));
    stitch(rule,path.getPoints(90).map(({x,y})=>v(x,y,-.77)));
    const lower=new T.SplineCurve([[-7.9,-1.9],[-5.3,-2.96],[-.4,-3.08],[3.27,-2.55],[6.92,-1.77]].map(([x,y])=>new T.Vector2(x,y)));
    stitch(rule,lower.getPoints(90).map(({x,y})=>v(x,y,-.72)));
    for(const [x,y] of [ports[1],ports[2],ports[4],[-5.3,-2.96],[3.27,-2.55]]){
      stitch(rule,orbitalPoints({cx:x,cy:y,cz:-.70,rx:.067,ry:.067,tilt:0,rise:0,phase:0,start:0,finish:Math.PI*2}));
    }
    draft(parent,rule,0xdbbb80,.36);
  }

  function instrumentMount(parent, brass) {
    const back=orbitalPoints({cx:0,cy:0,cz:-.77,rx:1.75,ry:1.75,tilt:0,rise:0,phase:0,start:0,finish:Math.PI*2});
    const arcs=orbitalPoints({cx:0,cy:0,cz:0,rx:1.98,ry:.89,tilt:-.37,rise:1.28,phase:.08,start:.13,finish:Math.PI*2+.13});
    tube(parent,back,.016,brass,{tubular:104,radial:7,closed:true}).castShadow=false;
    tube(parent,arcs,.024,brass,{tubular:108,radial:8,closed:true}).castShadow=false;
    const ticks=[];
    for(let i=0;i<48;i++){
      const a=i*Math.PI/24;
      const r=i%4===0?1.57:1.64;
      ticks.push(v(r*Math.cos(a),r*Math.sin(a),-.76),v(1.74*Math.cos(a),1.74*Math.sin(a),-.76));
    }
    draft(parent,ticks,0xd4b879,.57);
  }

  function caption(parent, label, x, y, w, tracking, scale) {
    const canvas=document.createElement("canvas");
    canvas.width=1024;
    canvas.height=112;
    const ctx=canvas.getContext("2d");
    ctx.font=`500 ${scale}px Georgia`;
    ctx.fillStyle="#e6c894";
    ctx.textAlign="left";
    ctx.textBaseline="middle";
    const chars=Array.from(label);
    const widths=chars.map(char=>ctx.measureText(char)?.width||scale*.60);
    let at=(canvas.width-widths.reduce((a,b)=>a+b,0)-tracking*(chars.length-1))/2;
    for(let i=0;i<chars.length;i++){
      ctx.fillText(chars[i],at,canvas.height/2);
      at+=widths[i]+tracking;
    }
    const tex = new T.CanvasTexture(canvas);
    tex.colorSpace=T.SRGBColorSpace;
    tex.anisotropy=4;
    const text=mesh(new T.PlaneGeometry(w,w*112/1024),new T.MeshBasicMaterial({
      map:tex,transparent:true,depthWrite:false,toneMapped:false
    }),parent,x,y,-.45);
    text.castShadow=false;
    text.receiveShadow=false;
  }

  function paintedAtlas(scene) {
    const source=document.querySelector?.(".cover-art");
    if(!source)return null;
    const texture=new T.Texture(source);
    texture.colorSpace=T.SRGBColorSpace;
    texture.anisotropy=4;
    const artwork=new T.Mesh(new T.PlaneGeometry(1,1),new T.ShaderMaterial({
      toneMapped:false,transparent:true,depthWrite:false,
      uniforms:{art:{value:texture}},
      vertexShader:`
        varying vec2 plateUV;
        void main(){ plateUV=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }
      `,
      fragmentShader:`
        uniform sampler2D art;
        varying vec2 plateUV;
        void main(){
          vec2 uv=plateUV;
          vec2 edge=min(uv,1.-uv);
          float fade=smoothstep(0.,.039,edge.x)*smoothstep(0.,.044,edge.y);
          vec3 stain=texture2D(art,uv).rgb;
          gl_FragColor=vec4(stain*.86,fade);
          #include <colorspace_fragment>
        }
      `
    }));
    artwork.name="Original atlas and pâtisserie artwork";
    artwork.position.z=-3.60;
    artwork.renderOrder=-8;
    artwork.visible=false;
    scene.add(artwork);
    function ready(){
      if(!source.naturalWidth)return;
      artwork.userData.aspect=source.naturalWidth/source.naturalHeight;
      texture.needsUpdate=true;
      artwork.visible=true;
    }
    source.addEventListener("load",ready);
    if(source.complete)ready();
    return {artwork,dispose(){source.removeEventListener("load",ready);texture.dispose();}};
  }

  function quietBackground(scene) {
    const geometry = new T.PlaneGeometry(52, 35);
    const backdrop = new T.Mesh(geometry, new T.ShaderMaterial({
      depthWrite: false,
      toneMapped: false,
      uniforms: {
        border: {value: new T.Color(0x090f10)},
        center: {value: new T.Color(0x305750)},
        wine: {value: new T.Color(0x45252b)}
      },
      vertexShader: `
        varying vec2 vUV;
        void main() { vUV = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
      `,
      fragmentShader: `
        uniform vec3 border;
        uniform vec3 center;
        uniform vec3 wine;
        varying vec2 vUV;
        void main() {
          vec2 p = (vUV - vec2(.5,.51)) * vec2(2.05,1.74);
          float spot = exp(-19.0 * dot(p,p));
          vec2 reflected = p+vec2(.24,.18);
          float warmth=exp(-40.0*dot(reflected,reflected))*.33;
          float grain = fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233))) * 43758.5453);
          gl_FragColor = vec4(mix(mix(border,center,spot*.89),wine,warmth)+grain*.00045,1.0);
          #include <colorspace_fragment>
        }
      `
    }));
    backdrop.position.z = -10;
    backdrop.renderOrder = -10;
    scene.add(backdrop);
  }

  scenes.intro = function immersiveCover() {
    const scene = environments("welcome", {
      fog:0x0d1d19, fill:0xe7d8ba, floor:0x435a48, key:0xffe2b8, rim:0x91bdb2,
      source:[-2.8,3.9,13.6], power:.96
    });
    const frontFill = new T.DirectionalLight(0xffe5bf, 1.14);
    frontFill.position.set(2.4, 1.7, 10);
    scene.add(frontFill);
    scene.fog.density = .012;
    quietBackground(scene);
    const painting=paintedAtlas(scene);
    const collection = new T.Group();
    scene.add(collection);

    const champagne = material(0xffe1a9,.38,.20,{emissive:0x4f3116,emissiveIntensity:.09});
    const giltEdge = material(0xaa6529,.33,.53);
    const pale = material(0xf2d7a9,.56,.24);
    const brass = material(0xc29b61,.37,.64);
    const imprint=new T.Group();
    collection.add(imprint);
    const cartography=new T.Group();
    collection.add(cartography);
    engraveMap(cartography);
    chartRoutes(cartography);
    caption(imprint,"S W E E T   A T L A S",0,2.62,3.56,12,58);
    const upper = inscription(imprint,"世界甜品",1.72,.076,.71,-.08,champagne,giltEdge,.16);
    const lower = inscription(imprint,"风味图鉴",1.78,.068,-1.15,-.04,champagne,giltEdge,.17);
    upper.rotation.x = -.022;
    lower.rotation.x = -.022;
    inscription(imprint,"A World of Sweetness",.35,.034,-2.06,-.03,pale,giltEdge,.056);
    const globe = window.AtlasGlobe?.create({radius:1.37,stand:false,resolution:1536,reduceMotion:slowMotion()});
    const instrument=new T.Group();
    if (globe) {
      instrumentMount(instrument,brass);
      globe.root.rotation.y=-1.12;
      globe.root.userData.hit = {kind:"prologueGlobe",tip:"世界风味地球仪 · 开启环球探索"};
      globe.setGrid(false);
      instrument.add(globe.root);
      collection.add(instrument);
    }

    let resting = true;
    let transition = false;
    let cachedViewport = "";
    function fit() {
      const aspect = Math.max(.30, window.innerWidth / Math.max(1, window.innerHeight - 68));
      const viewArt=painting?.artwork;
      const ratio=viewArt?.userData.aspect||1.6;
      const viewport = `${Math.round(aspect*100)}:${ratio}`;
      if (cachedViewport === viewport) return false;
      cachedViewport = viewport;
      const portrait=aspect<.86;
      const fov = aspect < 1 ? Math.min(66, 42 + (1/aspect - 1)*17) : 42;
      const available = 2 * 12.2 * Math.tan(fov * Math.PI / 360)*aspect;
      collection.scale.setScalar(Math.min(1, available/11.90));
      collection.position.y = portrait ? 1.10 : .40;
      imprint.position.set(portrait ? .17 : -1.82, portrait ? -.28 : .31, .22);
      imprint.scale.setScalar(portrait ? 1 : .94);
      instrument.position.set(portrait ? 1.65 : 4.15, portrait ? 4.67 : 2.13, .25);
      instrument.scale.setScalar(portrait ? .82 : .79);
      cartography.scale.setScalar(portrait ? .91 : 1);
      cartography.position.y=portrait?1.12:.17;
      if(viewArt){
        if(ratio<1){
          const viewHeight=34*Math.tan(fov*Math.PI/360);
          const height=Math.max(viewHeight*1.04,viewHeight*aspect/ratio*1.02);
          viewArt.scale.set(height*ratio,height,1);
          viewArt.position.set(-.06,.40,-3.6);
        }else{
          const fitHeight=34*Math.tan(fov*Math.PI/360);
          const width=portrait ? 20.4 : Math.min(aspect,ratio)*fitHeight*.95;
          viewArt.scale.set(width,width/ratio,1);
          viewArt.position.set(portrait?-4.9:-.19,portrait?-2.0:.16,-3.6);
        }
      }
      return true;
    }
    fit();

    function closeup(object, runtime, distance, duration, complete) {
      collection.updateMatrixWorld(true);
      const at = object.getWorldPosition(v());
      at.y += object === globe?.root ? 0 : .20 * collection.scale.x;
      const offset = v(.23, .42, distance);
      runtime.focus(at, at.clone().add(offset), duration, complete);
    }
    return {
      id:"title-installation",
      scene,
      position:v(.68,1.12,13.35),
      target:v(0,.28,0),
      min:3.1,
      max:19,
      maxPhi:1.55,
      allowPan:false,
      globe,
      userMove(){ resting = false; },
      parallax(){ return resting && !transition; },
      reset(){ resting = true; transition = false; },
      update(dt){
        const resized = fit();
        if (!globe || !resting || transition || slowMotion()) return resized;
        globe.root.rotation.y += dt*.075;
        return true;
      },
      begin(runtime,complete){
        if (!globe) { complete(); return; }
        resting = false;
        transition = true;
        globe.sync({rows:D,country:"",flavor:"",motion:false});
        closeup(globe.root,runtime,3.05,1120,complete);
      },
      focus(hit,runtime){
        resting = false;
        if (hit.kind === "prologueGlobe" && globe) closeup(globe.root,runtime,3.04,655);
        else if (hit.node) closeup(hit.node,runtime,3.3,560);
      },
      dispose(){ globe?.dispose();painting?.dispose(); }
    };
  };
})();
