(() => {
  "use strict";

  const TAU = Math.PI * 2;
  const RAD = Math.PI / 180;
  const geography = window.AtlasWorldGeography.map(([id,name,region,lon,lat,polygons]) => ({
    id, name, region, lon, lat,
    polygons: polygons.map(rings => ({
      rings,
      limits: rings[0].reduce(([l,b,r,t],[x,y]) => [Math.min(l,x),Math.min(b,y),Math.max(r,x),Math.max(t,y)], [180,90,-180,-90])
    }))
  }));
  const features = new Map(geography.map(feature => [feature.id,feature]));
  const palettes = {
    ocean: "#29575c", oceanDeep: "#17393e", oceanLight: "#5b8181",
    paper: "#eddbb6", paperLight: "#f5e6c6", paperDark: "#cab184", ink: "#423326"
  };

  function surface(lon, lat, radius=1) {
    const lambda = lon * RAD;
    const phi = lat * RAD;
    return new THREE.Vector3(
      radius * Math.cos(phi) * Math.cos(lambda),
      radius * Math.sin(phi),
      -radius * Math.cos(phi) * Math.sin(lambda)
    );
  }

  function coordinate(code) {
    const entry = COUNTRY[code];
    if (entry) return [entry[2],entry[3]];
    const f = features.get(code);
    return f && Number.isFinite(f.lon) && Number.isFinite(f.lat) ? [f.lon,f.lat] : null;
  }

  function pointWithinRing(x,y,ring) {
    let inside = false;
    for (let i=0,j=ring.length-1; i<ring.length; j=i++) {
      const [ax,ay]=ring[i], [bx,by]=ring[j];
      if ((ay>y)!==(by>y) && x<(bx-ax)*(y-ay)/(by-ay)+ax) inside=!inside;
    }
    return inside;
  }

  function countryAt(lon,lat) {
    if (lon<-180 || lon>180 || lat<-90 || lat>90) return null;
    return geography.find(feature => feature.polygons.some(({rings,limits:[l,b,r,t]}) => {
      if (lon<l || lon>r || lat<b || lat>t) return false;
      return pointWithinRing(lon,lat,rings[0]) && !rings.slice(1).some(ring => pointWithinRing(lon,lat,ring));
    }))?.id || null;
  }

  function counts(rows) {
    const byCountry=new Map();
    for (const d of rows) {
      const current=byCountry.get(d.cc) || [];
      current.push(d);
      byCountry.set(d.cc,current);
    }
    return byCountry;
  }

  function hint(code, byCountry) {
    const country=COUNTRY[code], f=features.get(code);
    if (!country && !f) return null;
    const samples=byCountry.get(code)||[];
    const summary=new Map();
    for (const {flavors} of samples) {
      for (const flavor of flavors) summary.set(flavor,(summary.get(flavor)||0)+1);
    }
    const top=Array.from(summary).sort((a,b)=>b[1]-a[1]).slice(0,3).map(([flavor])=>flavor);
    const name=country?.[0]||f?.name;
    const text=samples.length ? `${samples.length} 款甜品${top.length?` · ${top.join("、")}`:""}` : (country?"当前筛选无样本":"暂无样本");
    return {kind:"country",id:code,name,tip:`${name} · ${text}`,sampled:!!country};
  }

  function project(lon,lat,mode) {
    if(mode==="sphere") return [(lon+180)/360,(90-lat)/180];
    return [.5+lon/384*Math.cos(.6*lat*RAD),.5-lat/190];
  }

  function unproject(u,v,mode) {
    if(mode==="sphere") return [u*360-180,90-180*v];
    const lat=(.5-v)*190;
    return [(u-.5)*384/Math.cos(.6*lat*RAD),lat];
  }

  function routePairs(rows,flavor) {
    if (!flavor) return [];
    const grouped=counts(rows.filter(d=>d.flavors.includes(flavor)));
    const pool=[...grouped.keys()].filter(id=>coordinate(id));
    const candidates=[];
    for (const [i,a] of pool.entries()) {
      for (const b of pool.slice(i+1)) {
        const cA=COUNTRY[a]?.[1]||features.get(a)?.region;
        const cB=COUNTRY[b]?.[1]||features.get(b)?.region;
        if (cA===cB) continue;
        const distance=surface(...coordinate(a)).angleTo(surface(...coordinate(b)));
        candidates.push({a,b,distance,weight:Math.min(grouped.get(a).length,grouped.get(b).length)});
      }
    }
    candidates.sort((a,b)=>b.weight-a.weight||a.distance-b.distance||a.a.localeCompare(b.a)||a.b.localeCompare(b.b));
    const component=new Map(pool.map(code=>[code,code]));
    const representative=code=>{
      let current=code;
      while(component.get(current)!==current) current=component.get(current);
      return current;
    };
    const result=[];
    for (const link of candidates) {
      const a=representative(link.a), b=representative(link.b);
      if(a===b)continue;
      component.set(a,b);
      result.push(link);
      if(result.length===14)break;
    }
    return result;
  }

  function trace(ctx,points) {
    points.forEach(([x,y],index)=>index?ctx.lineTo(x,y):ctx.moveTo(x,y));
  }

  function traceFeature(ctx, feature, point) {
    ctx.beginPath();
    for(const polygon of feature.polygons){
      for(const ring of polygon.rings){
        trace(ctx,ring.map(([lon,lat])=>point(lon,lat)));
        ctx.closePath();
      }
    }
  }

  let terrainSheets, cloudSheet;

  // Shaded interpretation anchored to Natural Earth coastlines and major mountain systems.
  // The color and relief are decorative. They are not satellite images or elevation measurements.
  const terrainRidges = [
    [-145,64,-108,34,8],[-116,41,-105,28,5],[-78,10,-70,-30,6],[-72,-17,-71,-52,5],
    [-5,34,10,34,4],[4,44,22,47,4],[26,46,48,42,4],[65,35,100,29,6],
    [71,43,89,43,4],[98,33,111,32,5],[20,-28,31,-28,4],[34,12,39,-13,4],[146,-37,151,-26,4],
    [166,-46,174,-41,3],[127,33,145,44,3],[98,8,121,-5,3]
  ];

  // Elliptical fields represent climate regions. The coastline mesh sets the land mask.
  const dryZones=[
    [-7,25,22,13,.83],[18,24,23,11,.88],[45,25,15,12,.76],[66,27,10,9,.47],
    [89,43,23,8,.62],[56,44,13,10,.44],[-113,34,11,9,.62],[-72,-25,6,15,.65],
    [16,-23,11,13,.49],[131,-25,28,16,.82],[-66,-44,7,11,.50]
  ];

  function ridgeInfluence(lon,lat){
    let value=0;
    for(const [x0,y0,x1,y1,spread] of terrainRidges){
      const dx=x1-x0, dy=y1-y0;
      const time=Math.min(1,Math.max(0,((lon-x0)*dx+(lat-y0)*dy)/(dx*dx+dy*dy)));
      const dX=lon-x0-time*dx, dY=lat-y0-time*dy;
      const field=1-(dX*dX+dY*dY)/(spread*spread*9);
      if(field>0)value=Math.max(value,field**5);
    }
    return value;
  }

  function newCanvas(width,height) {
    const canvas=document.createElement("canvas");
    canvas.width=width;canvas.height=height;
    return canvas;
  }

  function latticeHash(n){
    n=Math.imul(n^(n>>>13),1274126177);
    return ((n^(n>>>16))>>>0)/4294967295;
  }

  const mix=(a,b,w)=>a+(b-a)*w;
  const cubic=t=>t*t*(3-2*t);

  function field3(x,y,z) {
    const i=Math.floor(x), j=Math.floor(y), k=Math.floor(z);
    const a=cubic(x-i), b=cubic(y-j), c=cubic(z-k);
    const xStride=374761393, yStride=668265263, zStride=144664899;
    const base=i*xStride+j*yStride+k*zStride;
    const row0=mix(latticeHash(base),latticeHash(base+xStride),a);
    const row1=mix(latticeHash(base+yStride),latticeHash(base+yStride+xStride),a);
    const row2=mix(latticeHash(base+zStride),latticeHash(base+zStride+xStride),a);
    const row3=mix(latticeHash(base+zStride+yStride),latticeHash(base+zStride+yStride+xStride),a);
    return mix(mix(row0,row1,b),mix(row2,row3,b),c);
  }

  function cartographicSheets() {
    if(terrainSheets)return terrainSheets;
    const width=1024,height=512,total=width*height;
    const sheet=newCanvas(width,height);
    const ctx=sheet.getContext("2d",{willReadFrequently:true});
    if(!ctx?.getImageData||!ctx.createImageData)return null;
    const point=(lon,lat)=>[(lon+180)*width/360,(90-lat)*height/180];
    ctx.fillStyle="#fff";
    for(const feature of geography){
      traceFeature(ctx,feature,point);
      ctx.fill("evenodd");
    }
    const raster=ctx.getImageData(0,0,width,height).data;
    const distance=new Float32Array(total);
    const relief=new Float32Array(total);
    const water=new Uint8Array(total);
    for(let i=0;i<total;i++){
      // The alpha mask uses exact outline geometry, including international lakes.
      water[i]=raster[i*4+3]<119?1:0;
      distance[i]=water[i]?128:0;
    }
    const relax=(i,j,step)=>{
      distance[i]=Math.min(distance[i],distance[j]+step);
    };
    for(let y=0;y<height;y++)for(let x=0;x<width;x++){
      const i=y*width+x;
      if(x)relax(i,i-1,1);
      if(y){
        relax(i,i-width,1);
        if(x)relax(i,i-width-1,1.41);
        if(x<width-1)relax(i,i-width+1,1.41);
      }
    }
    for(let y=height-1;y>=0;y--)for(let x=width-1;x>=0;x--){
      const i=y*width+x;
      if(x<width-1)relax(i,i+1,1);
      if(y<height-1){
        relax(i,i+width,1);
        if(x)relax(i,i+width-1,1.41);
        if(x<width-1)relax(i,i+width+1,1.41);
      }
    }
    const color=ctx.createImageData(width,height);
    const coast=ctx.createImageData(width,height);
    const cosX=Float32Array.from({length:width},(_,x)=>Math.cos(x/width*TAU-Math.PI));
    const sinX=Float32Array.from({length:width},(_,x)=>Math.sin(x/width*TAU-Math.PI));
    const put=(image,i,r,g,b)=>{
      image.data[i*4]=r; image.data[i*4+1]=g; image.data[i*4+2]=b; image.data[i*4+3]=255;
    };
    for(let y=0;y<height;y++){
      const lat=90-y/height*180, phi=lat*RAD, ring=Math.cos(phi), v=Math.sin(phi);
      const tundra=Math.min(1,Math.max(0,(Math.abs(lat)-52)/34));
      for(let x=0;x<width;x++){
        const i=y*width+x, lon=x/width*360-180, u=cosX[x]*ring, w=sinX[x]*ring;
        const broad=field3(5*u,6*v,5*w);
        const mid=field3(18*u+9,21*v+broad*3,16*w-9);
        const fine=field3(72*u-8,86*v+7,82*w);
        if(water[i]){
          const depth=distance[i];
          const shelf=Math.exp(-depth/(1.4+4*broad+.75*mid))*(.60+.28*mid);
          const outerShelf=Math.exp(-depth/(12+11*broad));
          const basin=.17+.28*broad+.17*mid+.12*tundra;
          put(color,i,mix(15+12*basin,33,shelf),mix(44+22*basin+8*outerShelf,91,shelf),mix(83+34*basin,112,shelf));
          const ocean=255-raster[i*4+3];
          put(coast,i,ocean,ocean,ocean);
          relief[i]=.49;
        }else{
          let aridity=.09;
          for(const [cx,cy,rx,ry,strength] of dryZones){
            const distance=1-((lon-cx)/rx)**2-((lat-cy)/ry)**2;
            if(distance>0)aridity=Math.max(aridity,strength*distance**.53);
          }
          const mountains=ridgeInfluence(lon,lat);
          const dry=Math.min(.91,aridity*(.63+.42*broad)+.16*mid+.08*mountains);
          const texture=.48*mid+.32*fine+.20*broad-.5;
          const rock=mountains*(.14+.44*mid+.20*fine);
          const ice=Math.max(0,Math.min(.99,(tundra+.39*rock+mid*.08-.29)*1.61));
          const lush=Math.exp(-((lat/34)**2))*(1-dry);
          const roughness=Math.max(0,fine+mid*.42-.67);
          const r=mix(mix(66-lush*16,179,dry)+32*rock,221,ice)+texture*29;
          const g=mix(mix(88-lush*6,137,dry)+20*rock,231,ice)+texture*25;
          const b=mix(mix(63-lush*13,94,dry)+27*rock,233,ice)+texture*25;
          put(color,i,r,g,b);
          const ocean=255-raster[i*4+3];
          put(coast,i,ocean,ocean,ocean);
          relief[i]=.495+.088*rock+.014*roughness;
        }
      }
    }
    // Fine, restrained slope shading remains visible under diffuse illumination.
    for(let y=1;y<height-1;y++)for(let x=0;x<width;x++){
      const i=y*width+x;
      if(water[i])continue;
      const west=y*width+(x+width-1)%width;
      const east=y*width+(x+1)%width;
      const slope=(relief[west]-relief[east])*.81+(relief[i-width]-relief[i+width])*.64;
      const gain=Math.min(1.15,Math.max(.85,1+slope*1.45));
      for(let channel=0;channel<3;channel++)color.data[i*4+channel]*=gain;
    }
    ctx.putImageData(color,0,0);
    const waterMask=newCanvas(width,height);
    waterMask.getContext("2d").putImageData(coast,0,0);
    terrainSheets={albedo:sheet,waterMask};
    return terrainSheets;
  }

  function clouds() {
    if(cloudSheet)return cloudSheet;
    const width=768,height=384;
    const sheet=newCanvas(width,height), ctx=sheet.getContext("2d");
    if(!ctx?.createImageData)return null;
    const image=ctx.createImageData(width,height);
    for(let y=0;y<height;y++){
      const lat=Math.PI*(.5-y/height);
      const v=Math.sin(lat), ring=Math.cos(lat);
      const belt=Math.exp(-(((Math.abs(v)-.67)*6)**2));
      for(let x=0;x<width;x++){
        const lon=TAU*x/width-Math.PI;
        const u=Math.cos(lon)*ring, w=Math.sin(lon)*ring;
        const drift=field3(3*u+16,4*v-6,3*w);
        const flow=lon+.28*Math.sin(7*lat)+.46*(drift-.5);
        const a=Math.cos(flow)*ring, b=Math.sin(flow)*ring;
        const front=field3(a*5+13,v*13,b*5-8);
        const eddy=field3(a*13+front*2.9,v*31-5+front*4,b*13+3);
        const wisp=field3(a*43+9,v*93+eddy*9,b*42);
        const grain=field3(117*a,136*v,108*b);
        const moisture=.48*front+.29*eddy+.17*wisp+.06*grain+.075*belt;
        const dense=Math.max(0,Math.min(1,(moisture-.535)*3.2));
        const i=(y*width+x)*4;
        image.data[i]=225;image.data[i+1]=237;image.data[i+2]=246;
        image.data[i+3]=Math.round(255*Math.pow(dense,1.8)*.67);
      }
    }
    ctx.putImageData(image,0,0);
    cloudSheet=sheet;
    return cloudSheet;
  }

  function mapImage(resolution,mode,{terrain=false}={}) {
    const canvas=document.createElement("canvas");
    canvas.width=resolution;
    canvas.height=Math.round(resolution*(mode==="sphere"?.5:.55));
    const ctx=canvas.getContext("2d");
    const texture=new THREE.CanvasTexture(canvas);
    texture.colorSpace=THREE.SRGBColorSpace;
    texture.anisotropy=8;
    const {width:w,height:h}=canvas;
    const point=(x,y)=>project(x,y,mode).map((value,index)=>value*(index===0?w:h));
    const scale=w/2048;
    const shaded=mode==="sphere"&&terrain?cartographicSheets():null;
    const color=(f,selected,active,flavor,flavorColor)=>{
      if(f.id===selected) return mode==="sphere"?"#f0be71":"#a35e49";
      if(active&&flavor) return flavorColor||(mode==="sphere"?"#e1a46c":"#c57e62");
      if(f.region==="南极洲")return mode==="sphere"?"#c3d1c5":"#dbccab";
      return CONT[f.region]?.[mode==="sphere"?0:1] || "#aaab84";
    };
    function paint({selected,byCountry,flavor,flavorColor,grid,links}) {
      const sea=ctx.createLinearGradient(0,0,0,h);
      if(mode==="sphere"){
        sea.addColorStop(0,palettes.oceanLight);sea.addColorStop(.32,palettes.ocean);
        sea.addColorStop(.78,palettes.oceanDeep);sea.addColorStop(1,palettes.ocean);
      }else{
        sea.addColorStop(0,palettes.paperDark);sea.addColorStop(.20,palettes.paperLight);
        sea.addColorStop(.53,palettes.paper);sea.addColorStop(1,palettes.paperDark);
      }
      if(shaded)ctx.drawImage(shaded.albedo,0,0,w,h);
      else{ctx.fillStyle=sea;ctx.fillRect(0,0,w,h);}
      ctx.lineCap="round";ctx.lineJoin="round";
      function paintGrid(){
        if(!grid)return;
        for(let lat=-75;lat<=75;lat+=15){
          ctx.beginPath();
          trace(ctx,Array.from({length:73},(_,i)=>point(-180+i*5,lat)));
          ctx.strokeStyle=shaded?(lat?"#bddbdf16":"#b7d4dc2d"):mode==="sphere"?(lat?"#c5dfd436":"#e2d8b267"):(lat?"#74635032":"#74635065");
          ctx.lineWidth=scale*(lat?.78:1.25);
          ctx.stroke();
        }
        for(let lon=-180;lon<=180;lon+=15){
          ctx.beginPath();
          trace(ctx,Array.from({length:73},(_,i)=>point(lon,-90+i*2.5)));
          ctx.strokeStyle=shaded?"#bddbdf16":mode==="sphere"?"#c5dfd436":"#74635032";
          ctx.lineWidth=scale*.8;ctx.stroke();
        }
      }
      if(!shaded)paintGrid();
      for(const f of geography){
        const selectedHere=f.id===selected;
        if(shaded&&selectedHere)continue;
        const active=byCountry.has(f.id);
        ctx.lineWidth=scale*(selectedHere?1.75:shaded?.74:1.12);
        ctx.strokeStyle=shaded?(flavor&&active?"#e4e1ca90":"#c8dfdf50"):mode==="sphere"?"#2a4041":"#746c5f";
        ctx.fillStyle=color(f,selected,active,flavor,flavorColor);
        ctx.globalAlpha=shaded?flavor&&active?.64:.02:flavor&&!active&&!selectedHere?.78:1;
        traceFeature(ctx,f,point);
        ctx.fill("evenodd");
        ctx.globalAlpha=1;ctx.stroke();
      }
      if(shaded){
        paintGrid();
        const feature=features.get(selected);
        if(feature){
          traceFeature(ctx,feature,point);
          ctx.fillStyle="#f4ba59";
          ctx.globalAlpha=.78;
          ctx.fill("evenodd");
          ctx.globalAlpha=1;
          ctx.strokeStyle="#624220";
          ctx.lineWidth=scale*4;
          ctx.stroke();
          ctx.strokeStyle="#fff1bd";
          ctx.lineWidth=scale*2.15;
          ctx.stroke();
        }
      }
      if(!shaded)oceanNames(ctx,point,mode,scale);
      if(mode==="folio"){
        ctx.setLineDash([4*scale,6*scale]);ctx.lineWidth=2.2*scale;ctx.strokeStyle="#9f593a";
        for(const {a,b} of links) {
          const arc=new Geodesic(surface(...coordinate(a)),surface(...coordinate(b)),1);
          let last=null;
          ctx.beginPath();
          for(let i=0;i<=48;i++){
            const p=arc.getPoint(i/48).normalize();
            const lon=Math.atan2(-p.z,p.x)/RAD,lat=Math.asin(p.y)/RAD;
            const xy=point(lon,lat);
            if(last===null||Math.abs(last-lon)>180)ctx.moveTo(...xy);
            else ctx.lineTo(...xy);
            last=lon;
          }
          ctx.stroke();
        }
        ctx.setLineDash([]);
        for(const [code,list] of byCountry){
          const pair=coordinate(code);
          if(!pair)continue;
          const [x,y]=point(...pair), radius=scale*(4+1.1*Math.sqrt(list.length));
          ctx.beginPath();ctx.arc(x,y,radius,0,TAU);ctx.fillStyle=code===selected?"#8a473c":"#715342";ctx.fill();
          ctx.strokeStyle="#fcf0d4";ctx.lineWidth=scale*1.4;ctx.stroke();
        }
      }
      if(selected){
        const coord=coordinate(selected), name=COUNTRY[selected]?.[0]||features.get(selected)?.name;
        if(coord&&name){
          const [x,y]=point(...coord);
          ctx.textAlign=x>w*.84?"right":"left";
          ctx.font=`600 ${Math.max(12,21*scale)}px serif`;
          ctx.lineWidth=scale*4;
          ctx.strokeStyle=mode==="sphere"?"#244348":"#f1e4c7";
          ctx.fillStyle=mode==="sphere"?"#fff0c8":"#603628";
          const tx=x+(ctx.textAlign==="right"?-11:11)*scale;
          ctx.strokeText(name,tx,y-9*scale);ctx.fillText(name,tx,y-9*scale);
        }
      }
      if(mode==="folio"){
        ctx.strokeStyle="#8d6f4a";ctx.lineWidth=scale;
        ctx.strokeRect(w*.016,h*.018,w*.968,h*.963);
        ctx.strokeStyle="#8d6f4a6f";
        ctx.strokeRect(w*.020,h*.023,w*.96,h*.952);
        ctx.textAlign="center";ctx.fillStyle="#754e32";ctx.font=`600 ${Math.round(24*scale)}px Georgia`;
        ctx.fillText("T E R R A R U M   D U L C I S",w*.5,h*.042);
        ctx.font=`italic ${Math.round(19*scale)}px Georgia`;
        ctx.fillText("SWEET ATLAS  ·  THE GEOGRAPHIC COLLECTION",w*.5,h*.958);
      }
      texture.needsUpdate=true;
    }
    return {paint,texture,shaded};
  }

  function oceanNames(ctx,point,mode,scale) {
    const names=[["P A C I F I C",-126,-8],["A T L A N T I C",-36,10],["I N D I A N",81,-29]];
    ctx.textAlign="center";
    ctx.fillStyle=mode==="sphere"?"#e2e4c58f":"#82735f";
    ctx.font=`italic ${Math.max(9,20*scale)}px Georgia`;
    for(const [label,lon,lat] of names) ctx.fillText(label,...point(lon,lat));
  }

  function brassStand(radius) {
    const s=radius/2;
    const result=new THREE.Group();
    result.name="Brass surveyor mount";
    const copper=new THREE.MeshStandardMaterial({color:"#ab8453",metalness:.76,roughness:.34});
    const edge=new THREE.MeshStandardMaterial({color:"#ccb078",metalness:.64,roughness:.31});
    const ebony=new THREE.MeshStandardMaterial({color:"#35261d",metalness:.08,roughness:.75});
    const hoop=new THREE.Mesh(new THREE.TorusGeometry(2.16*s,.035*s,12,132),copper);
    hoop.rotation.set(.05,.5,-.27);
    result.add(hoop);
    function lathe(profile,mat){
      const geometry=new THREE.LatheGeometry(profile.map(([x,y])=>new THREE.Vector2(x*s,y*s)),56);
      const mesh=new THREE.Mesh(geometry,mat);
      mesh.castShadow=true;mesh.receiveShadow=true;
      result.add(mesh);
      return mesh;
    }
    lathe([[0,-3],[.81,-3],[.92,-2.96],[.94,-2.90],[.90,-2.84],[.80,-2.81],
      [.48,-2.80],[.42,-2.75],[.36,-2.71],[0,-2.71]],ebony);
    lathe([[.80,-2.82],[.89,-2.84],[.91,-2.87],[.89,-2.89],[.80,-2.89]],edge);
    lathe([[0,-2.79],[.44,-2.79],[.42,-2.73],[.27,-2.69],[.18,-2.57],
      [.16,-2.43],[.20,-2.32],[.28,-2.27],[.27,-2.19],[.21,-2.16],[0,-2.16]],copper);
    for (const y of [-2.17,2.17]) {
      const axle=new THREE.Mesh(new THREE.SphereGeometry(.091*s,20,12),edge);
      axle.position.set(.02*s,y*s,0);result.add(axle);
    }
    return result;
  }

  class Geodesic extends THREE.Curve {
    constructor(a,b,radius){
      super();
      this.a=a;
      let cross=new THREE.Vector3().crossVectors(a,b);
      if(cross.lengthSq()<.00001){
        const fallback=Math.abs(a.y)<.9?new THREE.Vector3(0,1,0):new THREE.Vector3(0,0,1);
        cross.crossVectors(a,fallback);
      }
      this.axis=cross.normalize();
      this.angle=a.angleTo(b);
      this.radius=radius;
    }
    getPoint(t,target=new THREE.Vector3()){
      const lift=Math.sin(Math.PI*t) ** .84 * this.radius*Math.min(.26,.12+this.angle*.082);
      return target.copy(this.a).applyAxisAngle(this.axis,t*this.angle).multiplyScalar(this.radius*1.007+lift);
    }
  }

  function disposeMeshTree(root) {
    const geometries=new Set(),materials=new Set(),textures=new Set();
    root.traverse(obj=>{
      if(obj.geometry)geometries.add(obj.geometry);
      if(obj.material){
        for(const m of Array.isArray(obj.material)?obj.material:[obj.material]){
          materials.add(m);
          for(const v of Object.values(m)) if(v?.isTexture)textures.add(v);
          for(const {value} of Object.values(m.uniforms||{})) if(value?.isTexture)textures.add(value);
        }
      }
    });
    for(const item of [...geometries,...materials,...textures]) item.dispose();
  }

  function orbitalSurface(T,image,vapor,sun){
    const seaMap=image.shaded?.waterMask?new T.CanvasTexture(image.shaded.waterMask):null;
    const cloudMap=vapor?new T.CanvasTexture(vapor):null;
    if(cloudMap)cloudMap.wrapS=T.RepeatWrapping;
    return new T.ShaderMaterial({
      uniforms:{
        coast:{value:seaMap||image.texture},
        chart:{value:image.texture},
        vapour:{value:cloudMap||image.texture},
        hasCoast:{value:Number(!!seaMap)},
        hasVapour:{value:Number(!!cloudMap)},
        sun:{value:(sun||new T.Vector3(.25,.65,.62)).clone().normalize()},
        nightView:{value:0}
      },
      vertexShader:`
        varying vec2 mapUV;
        varying vec3 ground;
        varying vec3 groundNormal;
        void main(){
          mapUV=uv;
          ground=(modelMatrix*vec4(position,1.0)).xyz;
          groundNormal=normalize(mat3(modelMatrix)*normal);
          gl_Position=projectionMatrix*viewMatrix*vec4(ground,1.0);
        }
      `,
      fragmentShader:`
        uniform sampler2D coast;
        uniform sampler2D chart;
        uniform sampler2D vapour;
        uniform float hasCoast;
        uniform float hasVapour;
        uniform vec3 sun;
        uniform float nightView;
        varying vec2 mapUV;
        varying vec3 ground;
        varying vec3 groundNormal;

        vec2 sphericalUv(vec3 direction){
          return vec2(fract(atan(-direction.z,direction.x)/6.2831853+.5),
            asin(clamp(direction.y,-1.0,1.0))/3.14159265+.5);
        }

        void main(){
          vec3 normal=normalize(groundNormal);
          vec3 sight=normalize(cameraPosition-ground);
          float solar=dot(normal,sun);
          float visibility=max(0.0,dot(sight,normal));
          float direct=smoothstep(-.08,1.0,solar);
          float daylight=smoothstep(-.16,.28,solar);
          float water=texture2D(coast,mapUV).r*hasCoast;
          float cloud=texture2D(vapour,mapUV).a*hasVapour;
          vec2 shadowUv=sphericalUv(normalize(normal+(sun-solar*normal)*.013));
          float shadow=texture2D(vapour,shadowUv).a*hasVapour;
          vec3 ambient=mix(vec3(.22,.32,.49),vec3(.64,.75,.83),daylight);
          vec3 incident=mix(vec3(1.0,.78,.53),vec3(1.0,.98,.91),smoothstep(.03,.63,solar));
          vec3 albedo=texture2D(chart,mapUV).rgb;
          vec3 surfaceColor=albedo*(ambient+incident*(1.22*direct))*(1.0-.27*shadow*daylight);
          vec3 halfway=normalize(sun+sight);
          float sparkle=pow(max(0.0,dot(normal,halfway)),26.0);
          surfaceColor+=vec3(.044,.061,.073)*sparkle*water*daylight;
          float air=(1.0-visibility)*(1.0-visibility);
          surfaceColor=mix(surfaceColor,vec3(.08,.21,.36)*(.21+.68*daylight),air*(.32+.23*water));
          vec3 cloudLight=mix(vec3(.090,.134,.214),vec3(.82,.89,.94),smoothstep(-.08,.78,solar));
          surfaceColor=mix(surfaceColor,cloudLight,cloud*(.83+.11*air));
          // A little scattered blue light keeps navigation and geographic silhouettes readable at night.
          surfaceColor=mix(surfaceColor,surfaceColor*vec3(.47,.66,.96)+albedo*vec3(.032,.052,.091),nightView);
          gl_FragColor=vec4(surfaceColor,1.0);
          #include <colorspace_fragment>
        }
      `,
      toneMapped:false
    });
  }

  function create({radius=2,stand=true,resolution=2048,reduceMotion=false,terrain=false,sun}={}) {
    const T=THREE;
    const root=new T.Group();
    root.name="Sweet Atlas antique globe";
    if(stand)root.add(brassStand(radius));
    const image=mapImage(resolution,"sphere",{terrain});
    const surfaceMat=terrain
      ?orbitalSurface(T,image,clouds(),sun)
      :new T.MeshPhysicalMaterial({map:image.texture,roughness:.76,metalness:.06,clearcoat:.19,clearcoatRoughness:.73});
    const globe=new T.Mesh(new T.SphereGeometry(radius,96,64),surfaceMat);
    globe.name="Natural Earth equirectangular globe";
    globe.receiveShadow=true;
    globe.castShadow=true;
    root.add(globe);
    const markerLayer=new T.Group(), routeLayer=new T.Group();
    root.add(markerLayer,routeLayer);
    const markerCore=new T.CircleGeometry((terrain?.010:.019)*radius,16);
    const markerRing=new T.RingGeometry((terrain?.0145:.024)*radius,(terrain?.018:.030)*radius,24);
    const markerPick=terrain?new T.CircleGeometry(.028*radius,18):null;
    const pickMaterial=markerPick?new T.MeshBasicMaterial({visible:false}):null;
    const markerBases={
      core:new T.MeshBasicMaterial({color:terrain?"#e0e9cb":"#f7e2aa",side:T.FrontSide}),
      selected:new T.MeshBasicMaterial({color:"#fff4bf",side:T.FrontSide}),
      ring:new T.MeshBasicMaterial({color:terrain?"#aec5a4":"#714f36",side:T.FrontSide,transparent:terrain,opacity:terrain?.67:1}),
      selectedRing:new T.MeshBasicMaterial({color:"#ea985d",side:T.FrontSide})
    };
    const markerGlow=terrain?new T.PlaneGeometry(.095*radius,.095*radius):null;
    const glowMaterial=markerGlow?new T.ShaderMaterial({
      uniforms:{tint:{value:new T.Color("#83d5d3")}},
      vertexShader:`
        varying vec2 point;
        void main(){
          point=uv-.5;
          gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);
        }
      `,
      fragmentShader:`
        varying vec2 point;
        uniform vec3 tint;
        void main(){
          float strength=.21*exp(-34.*dot(point,point))*(1.-smoothstep(.34,.48,length(point)));
          gl_FragColor=vec4(tint,strength);
          #include <colorspace_fragment>
        }
      `,
      transparent:true, depthWrite:false, blending:T.AdditiveBlending, toneMapped:false
    }):null;
    const routeMaterials=[
      new T.MeshBasicMaterial({color:"#f6bd72",transparent:true,opacity:.83,depthWrite:false}),
      new T.MeshBasicMaterial({color:"#f6d797",transparent:true,opacity:.92,depthWrite:false})
    ];
    let current={rows:[],country:"",flavor:""}, byCountry=new Map(), grid=true, key=null, animated=[], elapsed=0;

    function sync({rows=D,country="",flavor="",flavorColor="",motion=!reduceMotion}={}) {
      const signature=[country,flavor,flavorColor,grid,rows.map(d=>d.id).join()].join("|");
      if(signature===key)return;
      key=signature;current={rows,country,flavor,flavorColor,motion};
      byCountry=counts(rows);
      const links=routePairs(rows,flavor);
      image.paint({selected:country,byCountry,flavor,flavorColor,grid,links});
      markerLayer.clear();
      for(const mesh of [...routeLayer.children])mesh.geometry.dispose();
      routeLayer.clear();
      elapsed=0;
      animated=[];
      const markers=[...byCountry.keys()];
      if(country&&!byCountry.has(country)) markers.push(country);
      for(const [index,code] of markers.entries()){
        const location=coordinate(code);
        if(!location)continue;
        const selected=code===country;
        const strength=1+Math.min(.37,Math.sqrt(byCountry.get(code)?.length||1)*.076)+(selected?.19:0);
        const normal=surface(...location);
        const g=new T.Group();
        g.position.copy(normal).multiplyScalar(radius*1.008);
        g.quaternion.setFromUnitVectors(new T.Vector3(0,0,1),normal);
        const ring=new T.Mesh(markerRing,selected?markerBases.selectedRing:markerBases.ring);
        const core=new T.Mesh(markerCore,selected?markerBases.selected:markerBases.core);
        ring.userData.countryCode=code;
        core.userData.countryCode=code;
        core.position.z=.003*radius;
        g.add(ring,core);
        if(markerPick){
          const touchArea=new T.Mesh(markerPick,pickMaterial);
          touchArea.userData.countryCode=code;
          g.add(touchArea);
        }
        if(markerGlow){
          const shine=new T.Mesh(markerGlow,glowMaterial);
          shine.raycast=()=>{};
          shine.position.z=.004*radius;
          g.add(shine);
        }
        markerLayer.add(g);
        const animate=motion&&flavor;
        g.scale.setScalar(animate?.05:strength);
        if(animate)animated.push({object:g,scale:strength,delay:Math.min(.38,index*.024)});
      }
      for(const [index,{a,b,weight}] of links.entries()){
        const arc=new Geodesic(surface(...coordinate(a)),surface(...coordinate(b)),radius);
        const line=new T.Mesh(new T.TubeGeometry(arc,42,radius*(.0023+Math.min(3,weight)*.00045),5,false),routeMaterials[weight>1?1:0]);
        line.name=`${a} ↔ ${b} (${flavor})`;
        if(motion)line.geometry.setDrawRange(0,0);
        routeLayer.add(line);
        if(motion)animated.push({line,delay:.075+Math.min(.38,index*.033)});
      }
    }

    function locateCountry(code) {
      const coord=coordinate(code);
      return coord?surface(...coord,radius):null;
    }
    function illuminate(light,night){
      if(!terrain)return;
      surfaceMat.uniforms.sun.value.copy(light);
      surfaceMat.uniforms.nightView.value=night;
    }

    function pick(hit) {
      if(hit?.object?.userData.countryCode)return hint(hit.object.userData.countryCode,byCountry);
      if(hit?.object!==globe||!hit.uv)return null;
      const [lon,lat]=unproject(hit.uv.x,1-hit.uv.y,"sphere");
      const code=countryAt(lon,lat);
      return code?hint(code,byCountry):null;
    }

    function setGrid(next) {
      if(grid===!!next)return;
      grid=!!next;sync(current);
    }

    function update(dt=1/60) {
      if(!animated.length)return false;
      elapsed+=Math.min(.07,Math.max(0,dt));
      for(const item of animated){
        const progress=Math.max(0,Math.min(1,(elapsed-item.delay)/(item.line?.65:.29)));
        if(item.line){
          const indexCount=item.line.geometry.index.count;
          item.line.geometry.setDrawRange(0,Math.floor(indexCount*progress/30)*30);
        }else item.object.scale.setScalar(Math.max(.01,item.scale*(1-(1-progress)**3)));
      }
      if(elapsed>1.12)animated=[];
      return true;
    }

    function dispose() {
      disposeMeshTree(root);
      markerCore.dispose();markerRing.dispose();
      markerPick?.dispose();pickMaterial?.dispose();
      markerGlow?.dispose();glowMaterial?.dispose();
      Object.values(markerBases).forEach(m=>m.dispose());
      routeMaterials.forEach(m=>m.dispose());
    }

    sync({rows:D,motion:false});
    return {root,globe,markerLayer,routeLayer,sync,locateCountry,illuminate,pick,setGrid,update,dispose};
  }

  function createFolio({width=6.5,resolution=2048,initialOpen=1}={}) {
    const T=THREE;
    const root=new T.Group();
    root.name="Unfolding geographic folio";
    const height=width*.55;
    const image=mapImage(resolution,"folio");
    const pageGeometry=new T.PlaneGeometry(width,height,40,12);
    const innerGeometry=pageGeometry.clone();
    const paperSkin=new T.MeshPhysicalMaterial({map:image.texture,roughness:.91,side:T.DoubleSide,clearcoat:.04});
    const underSkin=new T.MeshStandardMaterial({color:"#ba9d72",roughness:.9,side:T.DoubleSide});
    const sheet=new T.Mesh(pageGeometry,paperSkin);
    sheet.name="Projected map on bent paper";
    sheet.receiveShadow=true;
    sheet.castShadow=true;
    const binding=new T.Mesh(innerGeometry,underSkin);
    binding.castShadow=true;
    binding.name="Paper thickness and book binding";
    const borderUV=[];
    for(let i=0;i<40;i++)borderUV.push([i/40,0]);
    for(let i=0;i<12;i++)borderUV.push([1,i/12]);
    for(let i=0;i<40;i++)borderUV.push([1-i/40,1]);
    for(let i=0;i<12;i++)borderUV.push([0,1-i/12]);
    const borderGeometry=new T.BufferGeometry();
    borderGeometry.setAttribute("position",new T.Float32BufferAttribute(borderUV.length*6,3));
    borderGeometry.setIndex(borderUV.flatMap((_,i)=>{
      const next=(i+1)%borderUV.length;
      return [2*i,2*next,2*i+1,2*i+1,2*next,2*next+1];
    }));
    const border=new T.Mesh(borderGeometry,new T.MeshStandardMaterial({color:"#9e7d57",roughness:.86,side:T.DoubleSide}));
    border.name="Folio deckled edge";
    root.add(binding,border,sheet);
    let byCountry=new Map(),current={},open=null,grid=true, key=null;

    function writeVertex(position,index,u,v,t,back) {
      const fold=(1-t)*1.43;
      const half=width*.5+(back?width*.006:0);
      const x=(u*2-1)*half,z=(.5-v)*(height+(back?width*.014:0));
      const edge=Math.abs(x)/half;
      const gutter=.038*(1-Math.exp(-edge*9));
      const curl=width*.015*Math.pow(edge,6)*(1-.55*Math.abs(z)/height);
      position.setXYZ(index,x*Math.cos(fold),Math.abs(x)*Math.sin(fold)+gutter+curl-(back?width*.012:0),z);
    }

    function deform(mesh,t,back){
      const position=mesh.geometry.attributes.position;
      const uv=mesh.geometry.attributes.uv;
      for(let i=0;i<position.count;i++)writeVertex(position,i,uv.getX(i),uv.getY(i),t,back);
      position.needsUpdate=true;mesh.geometry.computeVertexNormals();mesh.geometry.computeBoundingSphere();
    }

    function setOpen(progress) {
      const t=Math.max(0,Math.min(1,progress));
      if(t===open)return;
      open=t;
      deform(sheet,t,false);deform(binding,t,true);
      const edge=borderGeometry.attributes.position;
      borderUV.forEach(([u,v],i)=>{
        writeVertex(edge,2*i,u,v,t,false);
        writeVertex(edge,2*i+1,u,v,t,true);
      });
      edge.needsUpdate=true;borderGeometry.computeVertexNormals();borderGeometry.computeBoundingSphere();
    }

    function sync({rows=D,country="",flavor=""}={}) {
      const signature=[country,flavor,grid,rows.map(d=>d.id).join()].join("|");
      if(signature===key)return;
      key=signature;current={rows,country,flavor};
      byCountry=counts(rows);
      image.paint({selected:country,byCountry,flavor,grid,links:routePairs(rows,flavor)});
    }

    function pick(hit) {
      if(hit?.object!==sheet||!hit.uv)return null;
      const u=hit.uv.x,v=1-hit.uv.y;
      for(const code of byCountry.keys()){
        const coord=coordinate(code);
        if(!coord)continue;
        const [x,y]=project(...coord,"folio");
        if(Math.hypot(u-x,(v-y)*.55)<.0052)return hint(code,byCountry);
      }
      const [lon,lat]=unproject(u,v,"folio"),code=countryAt(lon,lat);
      return code?hint(code,byCountry):null;
    }

    function setGrid(next) {
      if(grid===!!next)return;
      grid=!!next;sync(current);
    }

    setOpen(initialOpen);
    sync();
    return {root,sheet,setOpen,sync,pick,setGrid,dispose:()=>disposeMeshTree(root)};
  }

  window.AtlasGlobe={create,createFolio};
})();
