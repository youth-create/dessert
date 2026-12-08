(() => {
  "use strict";

  const T = window.THREE;
  const TAU = Math.PI * 2;
  const COLORS = {
    dark: "#54271f", fudge: "#753c2b", cake: "#af7747", pastry: "#ce8c47",
    cream: "#fff0cd", custard: "#efc16a", caramel: "#a95023", cocoa: "#86492e",
    mango: "#f8ac35", pink: "#db8794", red: "#bc3945", tea: "#97a45d",
    green: "#3f744b", snow: "#fff2de", bean: "#6a3133", rice: "#fff0cf",
    glaze: "#d68d51", gold: "#b47836", crockery: "#f5e1b7"
  };
  const materials = new Map();
  const objects = new Map();
  let fine = true;

  function pseudo(i) {
    const raw = Math.sin(i * 78.233 + 45.69) * 43287.88542;
    return raw - Math.floor(raw);
  }
  function sample(a, b, t) { return a + (b - a) * t; }
  function retain(resource) { resource.userData.persistent = true; return resource; }
  function colorTexture(hex, kind) {
    if (typeof document === "undefined") return {};
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 192;
    const context = canvas.getContext("2d");
    context.fillStyle = hex;
    context.fillRect(0, 0, 192, 192);
    const bump = document.createElement("canvas");
    bump.width = bump.height = 192;
    const relief = bump.getContext("2d");
    relief.fillStyle = "#b4b4b4";
    relief.fillRect(0, 0, 192, 192);
    const baked = kind === "crumb" || kind === "powder";
    const burnt = kind === "burnt";
    const count = burnt ? 56 : baked ? 1450 : 660;
    for (let i = 0; i < count; i++) {
      const x = pseudo(i * 11 + 1) * 192;
      const y = pseudo(i * 11 + 2) * 192;
      const v = pseudo(i * 11 + 5);
      const radius = burnt ? 2 + v * 15 : baked ? .22 + v * 1.36 : .19 + v * .58;
      const stretch = burnt ? 1 + v * .5 : 1 + v * .65;
      const tone = v < .5 ? 38 : 252;
      let fill = `rgba(${tone},${tone === 38 ? 17 : 231},${tone === 38 ? 11 : 192},${baked ? .11 + v * .17 : .07})`;
      if (burnt) {
        const fade = context.createRadialGradient(x, y, 0, x, y, radius * stretch);
        fade.addColorStop(0, v < .64 ? "rgba(78,28,8,.36)" : "rgba(250,199,120,.48)");
        fade.addColorStop(1, "rgba(132,57,16,0)");
        fill = fade;
      }
      context.fillStyle = fill;
      context.beginPath();
      context.ellipse(x, y, radius * stretch, radius, pseudo(i * 11 + 4) * TAU, 0, TAU);
      context.fill();
      relief.fillStyle = v < .6 ? "rgba(65,65,65,.22)" : "rgba(248,248,248,.35)";
      relief.beginPath();
      relief.ellipse(x, y, radius * stretch, radius, 0, 0, TAU);
      relief.fill();
    }
    const map = retain(new T.CanvasTexture(canvas));
    map.colorSpace = T.SRGBColorSpace;
    map.anisotropy = 2;
    const bumpMap = retain(new T.CanvasTexture(bump));
    return { map, bumpMap, bumpScale: burnt ? .017 : baked ? .029 : .013 };
  }
  function m(key, kind = "smooth") {
    const id = `${key}:${kind}`;
    if (materials.has(id)) return materials.get(id);
    const color = COLORS[key] || key;
    const options = { color, roughness: .57, metalness: 0 };
    if (["crumb", "burnt", "powder", "peel"].includes(kind)) {
      const maps = colorTexture(color, kind);
      if (maps.map) Object.assign(options, maps, { color: "#ffffff" });
    }
    if (kind === "powder") options.roughness = .94;
    if (kind === "crumb") options.roughness = .86;
    if (kind === "glaze" || kind === "burnt") Object.assign(options, { roughness: .27, clearcoat: .25, clearcoatRoughness: .32 });
    if (kind === "porcelain") Object.assign(options, { roughness: .23, clearcoat: .41, clearcoatRoughness: .24 });
    if (kind === "brass") Object.assign(options, { metalness: .73, roughness: .29 });
    if (kind === "glass") Object.assign(options, { transparent: true, opacity: .29, roughness: .17, clearcoat: .67, depthWrite: false, side: T.DoubleSide });
    const material = retain(new T.MeshPhysicalMaterial(options));
    material.name = id;
    materials.set(id, material);
    return material;
  }
  function mesh(geometry, material) {
    const body = new T.Mesh(retain(geometry), material);
    body.castShadow = true;
    body.receiveShadow = true;
    return body;
  }
  function placed(group, object, x = 0, y = 0, z = 0, ry = 0) {
    object.position.set(x, y, z);
    object.rotation.y = ry;
    group.add(object);
    return object;
  }
  function lathe(points, material, corrugation = 0, frequency = 32) {
    const geometry = new T.LatheGeometry(points.map(([r, y]) => new T.Vector2(r, y)), fine ? 80 : 40);
    if (corrugation) {
      const p = geometry.attributes.position;
      const min = points[0][1], max = Math.max(...points.map(([, y]) => y));
      for (let i = 0; i < p.count; i++) {
        const x = p.getX(i), z = p.getZ(i), y = p.getY(i);
        const r = Math.hypot(x, z);
        if (r < .001) continue;
        const t = (y - min) / (max - min || 1);
        const a = Math.atan2(z, x);
        const h = Math.sin(Math.PI * Math.min(1, Math.max(0, t)));
        const delta = (Math.cos(a * frequency) + .24 * Math.cos(a * frequency * 2)) * corrugation * h;
        p.setXYZ(i, x * (r + delta) / r, y, z * (r + delta) / r);
      }
      geometry.computeVertexNormals();
    }
    return mesh(geometry, material);
  }
  function ellipsoid(w, h, d, material, shaping = 0) {
    const geometry = new T.SphereGeometry(1, fine ? 40 : 22, fine ? 24 : 13);
    const p = geometry.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
      const ripple = 1 + shaping * Math.cos(5 * x - 2 * z) * Math.sin(7 * y + 2 * x) * Math.cos(5 * z);
      p.setXYZ(i, w * x * ripple, h * y * ripple, d * z * ripple);
    }
    geometry.computeVertexNormals();
    return mesh(geometry, material);
  }
  function outline(width, length, radius) {
    const w = width / 2, d = length / 2, r = radius;
    const shape = new T.Shape();
    shape.moveTo(-w + r, -d);
    shape.lineTo(w - r, -d);
    shape.quadraticCurveTo(w, -d, w, -d + r);
    shape.lineTo(w, d - r);
    shape.quadraticCurveTo(w, d, w - r, d);
    shape.lineTo(-w + r, d);
    shape.quadraticCurveTo(-w, d, -w, d - r);
    shape.lineTo(-w, -d + r);
    shape.quadraticCurveTo(-w, -d, -w + r, -d);
    return shape;
  }
  function risen(shape, height, bevel, material) {
    const geometry = new T.ExtrudeGeometry(shape, {
      depth: Math.max(.002, height - 2 * bevel), steps: 1,
      bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel,
      bevelSegments: fine ? 4 : 2, curveSegments: fine ? 18 : 10
    });
    geometry.rotateX(-Math.PI / 2);
    geometry.translate(0, bevel, 0);
    return mesh(geometry, material);
  }
  function block(width, height, length, material, b = .035) {
    const bevel = Math.min(b, height * .34, width * .09, length * .09);
    return risen(outline(width - 2 * bevel, length - 2 * bevel, bevel), height, bevel, material);
  }
  function disk(radius, height, material, wavy = 0, frequency = 8) {
    return lathe([[0,0],[radius*.84,0],[radius*.96,height*.08],[radius,height*.26],
      [radius,height*.71],[radius*.979,height*.89],[radius*.92,height*.97],[radius*.7,height],[0,height]],
    material,wavy,frequency);
  }
  function tube(points, radius, mat, closed = false) {
    const vectors = points.map(p => new T.Vector3(...p));
    const curve = new T.CatmullRomCurve3(vectors, closed);
    return mesh(new T.TubeGeometry(curve, Math.min(160, Math.max(10, points.length * (fine ? 4 : 2))),
      radius, fine ? 8 : 5, closed), mat);
  }
  function ring(radius, radiusTube, y, group, material) {
    const r = mesh(new T.TorusGeometry(radius, radiusTube, 8, fine ? 86 : 44), material);
    r.rotation.x = Math.PI / 2;
    return placed(group, r, 0, y);
  }
  function particles(group, geometry, material, placements) {
    if (!placements.length) { geometry.dispose(); return; }
    const cloud = new T.InstancedMesh(retain(geometry), material, placements.length);
    const helper = new T.Object3D();
    placements.forEach((v, i) => {
      const [x, y, z, sx, sy, sz, rx = 0, ry = 0, rz = 0] = v;
      helper.position.set(x, y, z);
      helper.scale.set(sx, sy, sz);
      helper.rotation.set(rx, ry, rz);
      helper.updateMatrix();
      cloud.setMatrixAt(i, helper.matrix);
    });
    cloud.castShadow = fine;
    cloud.receiveShadow = true;
    cloud.instanceMatrix.needsUpdate = true;
    cloud.computeBoundingSphere();
    group.add(cloud);
  }
  function specks(group, count, radius, y, material, size = .018, oval = 1, phase = 1) {
    const places = [];
    for (let i = 0; i < count; i++) {
      const a = i * 2.399963 + phase;
      const r = radius * Math.sqrt((i + .5) / count) * (.91 + pseudo(i + phase) * .09);
      const s = size * (.47 + pseudo(i * 3 + phase) * .71);
      places.push([Math.cos(a) * r, y, Math.sin(a) * r * oval, s * 1.5, s * .39, s, 0, a, 0]);
    }
    particles(group, new T.IcosahedronGeometry(1, 0), material, places);
  }

  function plate(radius = 1.25) {
    const key = `plate:${Number(radius).toFixed(3)}`;
    if (!objects.has(key)) {
      const body = new T.Group();
      const p = radius;
      placed(body, lathe([[0,.027],[p*.54,.027],[p*.55,.006],[p*.61,.004],[p*.62,.026],
        [p*.82,.065],[p*.96,.126],[p*.998,.154],[p,.177],[p*.981,.195],[p*.96,.191],
        [p*.85,.165],[p*.74,.109],[p*.64,.098],[0,.098]], m("crockery","porcelain")));
      ring(p*.968,.005,.195,body,m("#9d6634","brass"));
      ring(p*.908,.003,.172,body,m("#a37448","brass"));
      body.name = "Hand-thrown ivory ceramic tasting plate";
      objects.set(key, body);
    }
    return clone(objects.get(key));
  }
  function bowl(group, radius, height, color, ridges = .014) {
    const R = radius, H = height;
    const vessel = lathe([[0,.014],[R*.49,.014],[R*.5,0],[R*.6,0],[R*.63,.048],[R*.74,H*.26],
      [R*.87,H*.57],[R*.97,H*.89],[R,H*.975],[R,H],[R*.961,H],[R*.94,H*.94],
      [R*.86,H*.65],[R*.76,H*.42],[R*.59,H*.23],[0,H*.2]], m(color,"porcelain"),ridges,38);
    placed(group, vessel);
    ring(radius*.979,.009,height+.001,group,m("#bf9a5a","brass"));
    return vessel;
  }
  function glass(group, radius, height, stem = false) {
    const R = radius, H = height, y = stem ? .2 : 0;
    if (stem) {
      placed(group, lathe([[0,0],[R*.63,0],[R*.7,.019],[R*.67,.048],[R*.2,.064],[R*.12,.15],[R*.27,.22],[0,.22]], m("#cccdbb","glass")));
    }
    placed(group, lathe([[0,.014],[R*.67,.014],[R*.72,.028],[R*.77,H*.12],[R*.93,H*.66],
      [R,H*.96],[R,H],[R*.95,H],[R*.943,H*.942],[R*.856,H*.64],[R*.675,H*.14],[R*.615,H*.078],[0,H*.071]],
    m("#d6d8cd","glass")),0,y);
    ring(R*.979,.014,H+y,group,m("#e6d6b2","glass"));
  }
  function creamKiss(group, x, y, z, scale = 1, color = "cream") {
    const shell = lathe([[0,0],[.185,0],[.235,.045],[.255,.092],[.215,.15],[.175,.2],
      [.13,.24],[.12,.28],[.076,.314],[.052,.355],[.011,.39],[0,.398]],
    m(color,"glaze"), .027, 9);
    shell.scale.setScalar(scale);
    placed(group, shell, x, y, z);
  }
  function leaf(group, x, y, z, angle, scale, color = "green") {
    const geometry = new T.BufferGeometry();
    const nums = [0,.018,0,-.065,.017,-.065,-.126,.024,-.146,-.091,.018,-.165,-.145,.03,-.254,
      0,.009,-.335,.145,.03,-.254,.091,.018,-.165,.126,.024,-.146,.065,.017,-.065,0,.054,-.176];
    geometry.setAttribute("position",new T.Float32BufferAttribute(nums,3));
    const indices = [];
    for (let i = 0; i < 10; i++) indices.push(10,(i+1)%10,i);
    geometry.setIndex(indices);
    geometry.computeVertexNormals();
    const item = mesh(geometry,m(color,"glaze"));
    item.scale.setScalar(scale);
    placed(group,item,x,y,z,angle);
    const stem = tube([[0,.022,0],[0,.059,-.176],[0,.013,-.326]],.005,m("#819258"));
    stem.scale.setScalar(scale);
    placed(group,stem,x,y,z,angle);
  }
  function strawberry(group,x,y,z,scale=1,angle=0) {
    const fruit = new T.Group();
    const profile = [[0,0],[.048,.008],[.115,.054],[.17,.13],[.196,.205],[.174,.275],
      [.114,.31],[.048,.305],[0,.294]];
    placed(fruit,lathe(profile,m("red","glaze"),.003,7));
    const seeds=[];
    for (let row=0;row<5;row++) {
      const [,h]=profile[row+2];
      const rad=profile[row+2][0]-.002;
      for (let j=0;j<10;j++) {
        const a=j*TAU/10+row*.26;
        seeds.push([Math.cos(a)*rad,h,Math.sin(a)*rad,.008,.014,.009,0,a,0]);
      }
    }
    if(fine) particles(fruit,new T.SphereGeometry(1,5,5),m("#edc585"),seeds);
    for(let i=0;i<5;i++)leaf(fruit,0,.286,0,i*TAU/5,.54);
    fruit.scale.setScalar(scale);
    placed(group,fruit,x,y,z,angle);
    fruit.rotation.z=-.11;
  }
  function makeLog(group) {
    const radius=.586, center=.48, half=.84;
    const n=fine?180:72, len=fine?56:23;
    const positions=[],uv=[],indices=[];
    const outer=(a,z)=>radius + .013*Math.cos(a*7+z*3)+ .008*Math.sin(a*13+z*4) +
      .018*Math.sin(a*43+1.4*Math.sin(4*z)+.7*Math.cos(a*5)) + .009*Math.sin(a*64+.5*Math.sin(z*8));
    for(let j=0;j<=len;j++){
      const z=sample(-half,half,j/len);
      for(let i=0;i<=n;i++){
        const a=i*TAU/n,r=outer(a,z);
        const end=.978+.022*Math.min(1,(1-Math.abs(z)/half)*24);
        positions.push(r*Math.cos(a)*end,center+.817*r*Math.sin(a)*end,z);
        uv.push(i/n,j/len);
        if(i<n&&j<len){
          const a0=j*(n+1)+i,b=a0+n+1;
          indices.push(a0,a0+1,b,a0+1,b+1,b);
        }
      }
    }
    const bark=new T.BufferGeometry();
    bark.setAttribute("position",new T.Float32BufferAttribute(positions,3));
    bark.setAttribute("uv",new T.Float32BufferAttribute(uv,2));
    bark.setIndex(indices);
    bark.computeVertexNormals();
    placed(group,mesh(bark,m("dark","crumb")));
    for(const face of [-1,1]){
      const crust=new T.CircleGeometry(.562,fine?100:46);
      crust.scale(1,.817,1);
      if(face<0)crust.rotateY(Math.PI);
      placed(group,mesh(crust,m("#9e5a33","crumb")),0,center,face*(half+.001));
      for(const [offset,width,mat] of [[-.018,.069,m("fudge","crumb")],[.006,.047,m("cream","crumb")]]){
        const verts=[],tri=[],uvs=[],points=fine?185:84;
        for(let j=0;j<=points;j++){
          const t=j/points,a=t*TAU*2.35+.2;
          const r=.015+.492*t + .006*Math.sin(t*15)*Math.sin(Math.PI*t);
          for(const sign of [-1,1]){
            const r0=r+offset+sign*width*(.78+.22*Math.sin(t*11+.2))*Math.min(1,.35+t*11);
            verts.push(r0*Math.cos(a),center+.817*r0*Math.sin(a),face*(half+.003+(offset>0?.0015:0)));
            uvs.push(t,sign>.0?1:0);
          }
          if(j<points){const v=j*2;tri.push(v,v+1,v+2,v+1,v+3,v+2);}
        }
        const swirl=new T.BufferGeometry();
        swirl.setAttribute("position",new T.Float32BufferAttribute(verts,3));
        swirl.setAttribute("uv",new T.Float32BufferAttribute(uvs,2));
        swirl.setIndex(tri);
        swirl.computeVertexNormals();
        const both=retain(mat.clone());
        both.side=T.DoubleSide;
        placed(group,mesh(swirl,both));
      }
    }
    if(fine) {
      const dust=[];
      for(let i=0;i<179;i++){
        const z=sample(-.77,.77,pseudo(i*7+3));
        const a=sample(.72,2.24,pseudo(i*7+6)),r=outer(a,z);
        const s=.004+.008*pseudo(i*7+2);
        dust.push([r*Math.cos(a),center+.817*r*Math.sin(a),z,s,s*.36,s*.7]);
      }
      particles(group,new T.IcosahedronGeometry(1,0),m("snow"),dust);
    }
    leaf(group,-.015,.955,-.01,.82,1.18);
    leaf(group,-.002,.956,-.02,5.04,1.16);
    for(const [x,z] of [[-.061,.022],[.039,.03],[.001,-.032]]) {
      placed(group,ellipsoid(.05,.046,.05,m("#a33143","glaze")),x,.987,z);
    }
  }
  function makeBrulee(group) {
    bowl(group,.785,.403,"#eee2c8",.021);
    placed(group, disk(.699,.059,m("custard","glaze"),.004,13),0,.302);
    placed(group, disk(.716,.024,m("#b96a29","burnt"),.007,15),0,.351);
    const top=new T.CircleGeometry(.687,fine?84:38);
    top.rotateX(-Math.PI/2);
    const p=top.attributes.position;
    for(let i=1;i<p.count;i++){
      const x=p.getX(i),z=p.getZ(i),a=Math.atan2(z,x);
      const wave=1+.003*Math.cos(a*14)+.0028*Math.sin(a*19);
      p.setXYZ(i,x*wave,.001*Math.sin(i*1.3),z*wave);
    }
    top.computeVertexNormals();
    placed(group,mesh(top,m("#b96a29","burnt")),0,.3765);
    if(fine)specks(group,23,.65,.378,m("#e2af67","glaze"),.019);
  }

  function macaron(group, x, z, tone, filling, angle = 0, scale = 1) {
    const cookie = new T.Group();
    const crust = m(tone,"powder");
    const skirt = m(tone,"crumb");
    const R = .49;
    const bottom = [[0,0],[.378,0],[.436,.028],[R*.977,.078],[R,.103],[R,.128],[.464,.174],[0,.175]];
    const top = [[0,0],[.465,0],[R,.017],[R,.043],[.472,.078],[.444,.126],[.387,.163],
      [.302,.19],[.201,.205],[.104,.211],[0,.215]];
    placed(cookie,lathe(bottom,crust,.003,18));
    placed(cookie,disk(.486,.043,skirt,.013,34),0,.14);
    placed(cookie,disk(.456,.078,m(filling,"glaze"),.004,18),0,.178);
    placed(cookie,disk(.486,.047,skirt,.013,33),0,.248);
    placed(cookie,lathe(top,crust,.004,17),0,.287);
    cookie.scale.setScalar(scale);
    placed(group,cookie,x,0,z,angle);
  }
  function makeMacaron(group) {
    macaron(group,-.507,.19,"#b77798","#f1b4a4",.15,.95);
    macaron(group,.505,.1,"#7e9b58","#f6dfab",.28,.95);
    macaron(group,-.015,-.61,"#cc8a58","#ffe3b9",.1,.89);
  }
  function sliceOutline(r = 1.2, angle = .54, notches = false) {
    const shape = new T.Shape(), xOffset = -.46, steps = fine ? 45 : 27;
    shape.moveTo(xOffset,0);
    for (let i=0;i<=steps;i++) {
      const a=sample(-angle,angle,i/steps);
      const radius = r + (notches ? .026*Math.cos(a*65)+.009*Math.cos(a*130) : 0);
      shape.lineTo(xOffset+radius*Math.cos(a),radius*Math.sin(a));
    }
    shape.closePath();
    return shape;
  }
  function pieTrim(radius,y,halfAngle,mat,group,drip=.016) {
    const path=[];
    for(let i=0;i<=30;i++){
      const a=sample(-halfAngle,halfAngle,i/30);
      path.push([-.46+radius*Math.cos(a),y+drip*Math.sin(i*2),radius*Math.sin(a)]);
    }
    placed(group,tube(path,.029,mat));
  }
  function strawberryCake(group) {
    const layers=[["#d89854",.116,"crumb"],["cream",.137,"glaze"],["#dfa261",.134,"crumb"],
      ["pink",.056,"glaze"],["#d89753",.131,"crumb"],["cream",.092,"glaze"]];
    let y=0;
    for(const [color,h,kind] of layers){
      placed(group,risen(sliceOutline(1.33,.53),h,Math.min(.018,h*.25),m(color,kind)),0,y);
      y+=h-.003;
    }
    creamKiss(group,.54,y-.012,-.24,.62);
    creamKiss(group,.25,y-.014,.105,.64);
    strawberry(group,.5,y+.182,-.24,.75);
    strawberry(group,.21,y+.04,.38,.87);
    strawberry(group,-.01,y-.015,-.1,.67);
  }
  function cookieStar(group) {
    const shape=new T.Shape();
    const points=[];
    for(let k=0;k<10;k++){
      const a=k*TAU/10;
      const r=k%2===0?.85:.49;
      points.push([Math.cos(a)*r,Math.sin(a)*r]);
    }
    const [firstX,firstZ]=points[0];
    shape.moveTo(firstX,firstZ);
    points.slice(1).forEach(([x,z])=>shape.lineTo(x,z));
    shape.closePath();
    placed(group,risen(shape,.121,.025,m("#b57134","crumb")));
    const lines=points.map(([x,z])=>[x*.77,.121,-z*.77]);
    const softened = [];
    for(let i=0;i<lines.length;i++){
      const prior=lines[(i+lines.length-1)%lines.length], at=lines[i], next=lines[(i+1)%lines.length];
      softened.push([sample(prior[0],at[0],.9),at[1],sample(prior[2],at[2],.9)]);
      softened.push([sample(at[0],next[0],.1),at[1],sample(at[2],next[2],.1)]);
    }
    placed(group,tube(softened,.018,m("snow","glaze"),true));
    placed(group, disk(.084,.023,m("snow","glaze")),0,.106);
    for(let k=0;k<5;k++){
      const a=k*TAU/5;
      placed(group,tube([[.105*Math.cos(a),.123,.105*Math.sin(a)],
        [.27*Math.cos(a+.046),.123,.27*Math.sin(a+.046)],[.39*Math.cos(a),.123,.39*Math.sin(a)]],.017,m("snow","glaze")));
    }
  }

  function layered(group, layers, width, length, x=0, z=0, angle=0) {
    const tower = new T.Group();
    let y=0;
    for(const [color,h,kind] of layers){
      placed(tower,block(width,h,length,m(color,kind),kind==="glaze"?.024:.041),0,y);
      y+=h-.004;
    }
    placed(group,tower,x,0,z,angle);
    return [tower,y];
  }
  function makeTiramisu(group) {
    const layers=[["#8d5738",.115,"crumb"],["cream",.128,"glaze"],["#a66b40",.098,"crumb"],
      ["cream",.118,"glaze"],["#a66b40",.102,"crumb"],["cream",.105,"glaze"],["cocoa",.024,"powder"]];
    const [tower,y]=layered(group,layers,1.51,1.03,0,0,.09);
    if(fine){
      const positions=[];
      for(let i=0;i<115;i++){
        const x=(pseudo(i*3+3)-.5)*1.41,z=(pseudo(i*3+4)-.5)*.93,s=.005+.011*pseudo(i*3+5);
        positions.push([x,y+.004,z,s,s*.31,s]);
      }
      particles(tower,new T.IcosahedronGeometry(1,0),m("#844425","powder"),positions);
    }
  }
  function makeNanaimo(group) {
    const layers=[["#6a3d24",.185,"crumb"],["#e5b76a",.157,"glaze"],["#652e24",.086,"glaze"]];
    layered(group,layers,1.01,1.05,-.37,.17,.14);
    layered(group,layers,.83,.86,.56,-.31,-.05);
  }
  function makeChoco(group) {
    const layers=[];
    for(let i=0;i<4;i++){
      layers.push(["#63311f",.079,"crumb"],[i%2?"#b76d3f":"#ce8a56",.093,"glaze"]);
    }
    layers.push(["#693421",.05,"powder"]);
    const [tower,y]=layered(group,layers,1.57,1.12,0,0,-.1);
    for(let j=0;j<4;j++){
      placed(tower,tube([[-.61,y+.006,-.38+j*.25],[-.17,y+.016,-.29+j*.25],
        [.22,y+.012,-.47+j*.25],[.61,y+.001,-.38+j*.25]],.013,m("#b1744b","glaze")));
    }
  }
  function makePumpkin(group) {
    placed(group,risen(sliceOutline(1.38,.625,true),.139,.034,m("pastry","crumb")));
    placed(group,risen(sliceOutline(1.31,.605),.312,.033,m("#c57037","glaze")),0,.123);
    pieTrim(1.33,.414,.6,m("#bb7941","crumb"),group);
    creamKiss(group,.44,.417,.067,.57);
  }
  function makeMilkTart(group) {
    placed(group,disk(.81,.164,m("#b27b48","crumb"),.043,28));
    placed(group,disk(.754,.267,m("#f2d9a6","glaze"),.004,18),0,.12);
    ring(.756,.046,.355,group,m("#c8904d","crumb"));
    if(fine)specks(group,80,.69,.39,m("#a66039","powder"),.023);
  }
  function makeMalva(group) {
    const sauce = disk(.836,.064,m("#e2b371","glaze"),.022,13);
    sauce.scale.z=.76;
    placed(group,sauce);
    const [tower,y]=layered(group,[["#aa5529",.082,"crumb"],["#bd7040",.272,"crumb"],["#874324",.047,"burnt"]],1.22,.96,.02,0,.03);
    placed(tower,block(1.19,.063,.91,m("#b77338","glaze")),0,y-.016);
    for(const [x,z] of [[-.38,.462],[.1,.463],[.44,.461]]){
      const drop=ellipsoid(.063,.054,.026,m("#d48c41","glaze"));
      placed(tower,drop,x,y-.012,z);
    }
    creamKiss(group,.16,y+.027,.05,.48);
  }
  function makeLamington(group) {
    for(const [x,z,r] of [[-.41,.08,.15],[.461,-.25,-.19]]){
      const core=new T.Group();
      placed(core,block(.805,.571,.77,m("#78402a","crumb"),.05));
      const coconut=[];
      const N=fine?142:45;
      for(let i=0;i<N;i++){
        const s=.014+.014*pseudo(i*7+5);
        const u=sample(-.337,.337,pseudo(i*7+1)),v=sample(-.305,.305,pseudo(i*7+3));
        const y=.047+pseudo(i*7+4)*.466;
        if(i%3===0)coconut.push([u,.568,v,s*1.45,s*.3,s*.72,0,i,0]);
        else if(i%3===1)coconut.push([u,y,i%2?.382:-.382,s*.67,s*1.48,s*.3,0,0,i]);
        else coconut.push([i%2?.399:-.399,y,v,s*.3,s*1.49,s*.67,i,0,0]);
      }
      particles(core,new T.IcosahedronGeometry(1,0),m("#f6dfbb","crumb"),coconut);
      placed(group,core,x,0,z,r);
    }
  }

  function rice(group, x,y,z,r,amount=92, season="#edd5a7") {
    const mound=ellipsoid(r,r*.365,r*.85,m("rice","glaze"),.023);
    placed(group,mound,x,y,z);
    const grains=[];
    for(let i=0;i<(fine?amount:Math.round(amount*.36));i++){
      const a=i*2.39996,b=pseudo(i*7+2)*.96;
      const size=.027+.013*pseudo(i*7+4);
      const v=Math.sqrt(1-b*b);
      grains.push([x+Math.cos(a)*r*v,y+r*.365*b,z+Math.sin(a)*r*.85*v,
        size*1.18,size*.43,size*.61,.24*Math.sin(a),a,0]);
    }
    particles(group,new T.SphereGeometry(1,8,4),m(season,"glaze"),grains);
  }
  function cinnamon(group,x,y,z,angle,scale=1){
    const stick=new T.Group();
    const slender=lathe([[0,0],[.041,0],[.054,.021],[.055,.415],[.045,.44],[.027,.44],[.029,.416],
      [.027,.383],[0,.381]],m("#985636","crumb"),.0027,14);
    placed(stick,slender);
    for(let n=0;n<3;n++) {
      const a=n*TAU/3;
      placed(stick,tube([[.05*Math.cos(a),.027,.05*Math.sin(a)],
        [.055*Math.cos(a+.05),.25,.055*Math.sin(a+.05)],[.044*Math.cos(a+.1),.426,.044*Math.sin(a+.1)]],
      .0038,m("#532d23","powder")));
    }
    stick.rotation.set(Math.PI*.41,angle,0,"YXZ");
    stick.scale.setScalar(scale);
    stick.position.set(x,y,z);
    group.add(stick);
  }
  function makeArroz(group,egypt=false) {
    bowl(group,egypt?.74:.762,egypt?.362:.422,egypt?"#e9d1a8":"#b77651",egypt?.023:.01);
    rice(group,0,egypt?.282:.332,0,.658,157,egypt?"#e6cf9e":"#edd5a7");
    if(egypt){
      if(fine)specks(group,47,.48,.486,m("#a96d44","powder"),.014);
      const beans=tube([[-.48,.443,.21],[-.198,.514,.28],[.032,.542,.32],[.29,.499,.34]],.028,m("#66362c","glaze"));
      placed(group,beans);
    }else{
      cinnamon(group,-.26,.533,-.05,.6,1.1);
      for(let j=0;j<6;j++){
        const a=j*2.39996,r=.12+j*.071;
        placed(group,ellipsoid(.051,.027,.037,m("#7c4230","peel"),.16),
          r*Math.cos(a),.33+.24*Math.sqrt(1-(r/.67)**2),r*Math.sin(a),j);
      }
    }
  }
  function mangoPiece(group,x,y,z,angle,scale=1) {
    const shape=new T.Shape();
    shape.moveTo(-.21,.0);
    shape.quadraticCurveTo(-.128,-.202,.093,-.199);
    shape.quadraticCurveTo(.205,-.137,.24,.058);
    shape.quadraticCurveTo(.174,.147,-.035,.153);
    shape.quadraticCurveTo(-.138,.12,-.21,0);
    const piece=risen(shape,.084,.027,m("mango","glaze"));
    piece.scale.setScalar(scale);
    placed(group,piece,x,y,z,angle);
  }
  function makeSticky(group){
    rice(group,-.398,.158,.13,.54,141);
    for(let i=0;i<6;i++){
      const a=(i-2.5)*.19;
      mangoPiece(group,.47+.062*Math.sin(a),0,-.46+.168*i,-.17+a,1.03);
    }
    leaf(group,-.267,.315,-.22,1.39,.56);
  }
  function makeSago(group){
    glass(group,.573,.803);
    placed(group,lathe([[0,.134],[.383,.134],[.419,.23],[.458,.38],[.494,.58],[.512,.663],
      [.482,.696],[.19,.702],[0,.702]],m("#efa54c","glaze")));
    const pearls=[];
    for(let i=0;i<(fine?53:20);i++){
      const a=i*2.39996,h=.17+.505*(i%12)/12;
      const r=.394+.128*(h-.17)/.505;
      const sz=.016+pseudo(i+4)*.014;
      pearls.push([r*Math.cos(a),h,r*Math.sin(a),sz,sz,sz]);
    }
    particles(group,new T.SphereGeometry(1,8,6),m("#ffe3a0","glaze"),pearls);
    mangoPiece(group,-.02,.692,.1,.48,.75);
    mangoPiece(group,.14,.703,-.086,-.77,.61);
    mangoPiece(group,-.25,.69,-.08,-.31,.69);
    for(let i=0;i<7;i++){
      const a=i*2.39996,r=.12+Math.sqrt(i)*.084;
      const pink=ellipsoid(.068,.032,.042,m("#e9978c","glaze"),.085);
      placed(group,pink,r*Math.cos(a),.701,r*Math.sin(a),a);
    }
  }
  function makeMochi(group){
    const whole=lathe([[0,0],[.302,0],[.401,.035],[.474,.112],[.49,.212],[.462,.299],
      [.388,.369],[.277,.414],[.146,.434],[0,.445]],m("tea","powder"),.007,11);
    placed(group,whole,-.481,0,-.19);
    const half=new T.Group();
    const geo=new T.SphereGeometry(1,fine?48:28,fine?26:14,0,Math.PI);
    geo.scale(.511,.357,.465);
    geo.rotateY(Math.PI);
    const outer=mesh(geo,m("#91a054","powder"));
    placed(half,outer,0,.204);
    const contour=new T.CircleGeometry(.515,fine?64:34);
    contour.scale(1,.699,1);
    placed(half,mesh(contour,m("#a8af6a","powder")),0,.205,.002);
    const cross=new T.CircleGeometry(.358,fine?50:28);
    cross.scale(1,.649,1);
    placed(half,mesh(cross,m("bean","crumb")),0,.204,.007);
    for(const [x,y] of [[.1,.11],[-.14,.05],[-.22,-.04],[.208,-.026],[.046,-.1]]) {
      placed(half,ellipsoid(.047,.031,.019,m("#875041","glaze"),.08),x,y+.205,.006);
    }
    const box = new T.Box3().setFromObject(half);
    placed(group,half,.414,-box.min.y,.201,-.19);
  }
  function makeBrigadeiro(group) {
    for (const [x,z,s] of [[-.48,.13,.87],[.43,.11,.9],[-.045,-.58,.81]]) {
      const bonbon=new T.Group(), R=.377;
      placed(bonbon,lathe([[0,0],[.267,0],[.309,.03],[.361,.108],[.378,.17],[.352,.178],
        [.333,.156],[.294,.061],[0,.057]],m("#ded0ae","crumb"),.012,38));
      placed(bonbon,ellipsoid(R,.332,R,m("dark","glaze"),.018),0,.356);
      const sprinkles=[],N=fine?113:35;
      for(let i=0;i<N;i++){
        const a=i*2.399963,t=sample(-.48,.999,(i+.5)/N), h=Math.sqrt(1-t*t);
        const s=.016+.007*pseudo(i*5+2);
        sprinkles.push([Math.cos(a)*R*h,.356+.331*t,Math.sin(a)*R*h,s*.63,s*2.8,s*.62,
          1.1+pseudo(i+3)*.4,a,i*.43]);
      }
      particles(bonbon,new T.CapsuleGeometry(1,.52,3,6),m("#744232","glaze"),sprinkles);
      bonbon.scale.setScalar(s);
      placed(group,bonbon,x,0,z);
    }
  }
  function makeSuspiro(group) {
    glass(group,.554,.595,true);
    placed(group,lathe([[0,.225],[.342,.225],[.372,.28],[.412,.401],[.484,.632],[.506,.692],
      [.471,.721],[0,.724]],m("caramel","glaze")));
    const spiral=lathe([[0,0],[.37,0],[.426,.053],[.41,.112],[.346,.147],[.35,.17],[.32,.227],
      [.248,.258],[.251,.293],[.196,.342],[.147,.367],[.141,.41],[.093,.453],[.051,.467],[.028,.511],[0,.529]],
      m("cream","glaze"),.031,10);
    placed(group,spiral,0,.687);
    if(fine)specks(group,27,.237,.941,m("#ae744c","powder"),.012);
  }
  function makePavlova(group){
    placed(group,lathe([[0,0],[.608,0],[.748,.042],[.789,.12],[.797,.214],[.765,.319],
      [.734,.372],[.744,.462],[.674,.518],[.552,.496],[.44,.437],[.194,.421],[0,.418]],
      m("#ecd4af","powder"),.031,18));
    placed(group,lathe([[0,0],[.559,0],[.619,.05],[.601,.141],[.523,.182],[.376,.196],[0,.201]],
      m("cream","glaze"),.019,17),0,.429);
    for(let k=0;k<7;k++){
      const a=k*TAU/7;
      creamKiss(group,.434*Math.cos(a),.532,.434*Math.sin(a),.53);
    }
    placed(group,disk(.376,.061,m("#e5a136","glaze"),.008,13),0,.609);
    if(fine)specks(group,30,.339,.667,m("#80612b","glaze"),.041);
  }
  function makeAnzac(group) {
    for(const [x,z,s] of [[-.419,.27,.92],[.472,.21,.88],[.021,-.543,.87]]){
      const bun=new T.Group();
      placed(bun,disk(.465,.114,m("#b7793d","crumb"),.017,11));
      specks(bun,fine?48:18,.423,.114,m("#e1aa59","crumb"),.047,1,pseudo(x+3));
      bun.scale.setScalar(s);
      placed(group,bun,x,0,z);
    }
  }

function gingerbread(group) {
    const shape=new T.Shape();
    shape.moveTo(-.191,-.53); shape.bezierCurveTo(-.37,-.971,.365,-.991,.185,-.521);
    shape.bezierCurveTo(.237,-.465,.395,-.393,.537,-.319);
    shape.bezierCurveTo(.689,-.246,.614,-.083,.494,-.074);
    shape.lineTo(.26,-.126); shape.bezierCurveTo(.226,-.027,.288,.213,.335,.433);
    shape.bezierCurveTo(.367,.625,.118,.68,.06,.518);
    shape.lineTo(-.005,.296); shape.lineTo(-.055,.513);
    shape.bezierCurveTo(-.094,.669,-.369,.634,-.34,.46);
    shape.bezierCurveTo(-.315,.268,-.223,.027,-.271,-.138);
    shape.bezierCurveTo(-.398,-.089,-.491,-.068,-.558,-.12);
    shape.bezierCurveTo(-.682,-.194,-.617,-.298,-.548,-.324);
    shape.bezierCurveTo(-.399,-.386,-.266,-.483,-.191,-.53);
    placed(group,risen(shape,.126,.029,m("#a96b35","crumb")));
    const icing=m("snow","glaze");
    const smile=[[-.085,.127,.612],[-.044,.13,.58],[.003,.131,.572],[.05,.129,.584],[.085,.126,.615]];
    placed(group,tube(smile,.012,icing));
    for(const x of [-.079,.079])placed(group,ellipsoid(.017,.011,.018,icing),x,.13,.681);
    for(let i=0;i<3;i++)placed(group,ellipsoid(.029,.015,.029,m(i%2?"#a34b49":"snow","glaze")),0,.128,.3-i*.132);
    for(const [x,z] of [[.48,.168],[-.48,.189],[.21,-.425],[-.203,-.427]]){
      placed(group,tube([[x-.064,.127,z+.017],[x-.026,.129,z-.015],[x+.011,.129,z+.011],[x+.061,.127,z-.016]],.013,icing));
    }
  }
  function pancake(group, mode) {
    for(let i=0;i<2;i++){
      const bun = new T.Group();
      const dark = mode==="hotteok" ? "#a56139" : "#ba824e";
      const top = mode==="hotteok" ? "#b87543" : "#c59155";
      const tuck = mode==="hotteok" ? 0 : .07;
      placed(bun,disk(.54,.13,m(dark,"crumb"),.008,8));
      placed(bun,disk(.485,.026+tuck,m(mode==="alfajor"?"#bb7443":"bean","glaze"),.006,11),0,.123);
      placed(bun,disk(.536,.133,m(top,"crumb"),.008,8),0,.145+tuck);
      if(mode==="alfajor"&&fine)specks(bun,80,.49,.279+tuck,m("snow","powder"),.011);
      bun.scale.setScalar(i===0?1:.83);
      placed(group,bun,i===0?-.431:.515,0,i===0?.086:-.37,i*1.52);
    }
  }
  function curdCake(group, type) {
    const cheesecake= type==="brooklyn-cheesecake";
    const radius=cheesecake?.74:.75;
    if(cheesecake)placed(group,disk(radius,.169,m("#ad764b","crumb"),.006,13));
    const body=lathe([[0,0],[radius*.88,0],[radius*.96,.056],[radius,.158],[radius*.994,.331],[radius*.97,.494],
      [radius*.924,.566],[radius*.805,.605],[radius*.61,.621],[radius*.31,.624],[0,.624]],
      m(cheesecake?"#efcd96":"#e8ae72","crumb"),.008,12);
    placed(group,body,0,cheesecake?.148:0);
    const cover=disk(radius*.919,.039,m(cheesecake?"#df9b6d":"#bc7f42","glaze"),.005,17);
    placed(group,cover,0,cheesecake?.747:.579);
    if(!cheesecake&&fine)specks(group,91,.597,.621,m("snow","powder"),.009);
  }
  function tartlets(group, style) {
    const bites=style==="butter-tarts"?[[-.45,.12,.9],[.51,-.19,.71]]:[[-.437,.13,.86],[.501,-.218,.76]];
    for(const [x,z,s] of bites){
      const tart=new T.Group();
      const border="#b9834a";
      placed(tart,lathe([[0,0],[.352,0],[.41,.032],[.452,.079],[.488,.16],[.513,.223],[.51,.246],
        [.472,.254],[.464,.226],[.434,.177],[.392,.068],[0,.057]],m(border,"crumb"),.021,22));
      placed(tart,lathe([[0,.114],[.408,.114],[.435,.145],[.455,.192],[.459,.222],[.424,.241],[0,.242]],
        m(style==="butter-tarts"?"#b77a3c":"#f1bd64","glaze")));
      if(style==="pasteis"||style==="butter-tarts"){
        const burn=new T.CircleGeometry(.411,fine?52:24);
        burn.rotateX(-Math.PI/2);
        placed(tart,mesh(burn,m(style==="butter-tarts"?"#bd8043":"#ce8e3d","burnt")),0,.2435);
      }
      if(style==="pasteis"){
        ring(.478,.005,.247,tart,m("#93603c","crumb"));
        ring(.453,.004,.249,tart,m("#a16842","crumb"));
      }
      tart.scale.setScalar(s);
      placed(group,tart,x,0,z);
    }
  }
  function berryBowl(group, id) {
    const glassBowl = id==="eton-mess" || id==="tub-tim-grob";
    if(glassBowl)glass(group,.627,.679);
    else bowl(group,.76,.398,id==="patbingsu"?"#bed2c8":"#e7d4b2");
    const base=glassBowl?.505:.327;
    const radius=glassBowl?.52:.672;
    if(id==="patbingsu")rice(group,0,base,0,.63,181,"#f8efdd");
    else {
      const color = id==="anmitsu"?"#a97058":id==="blueberry-grunt"?"#675272":"#fbebd1";
      placed(group,disk(radius,.10,m(color,"glaze"),.006,19),0,base-.092);
    }
    if(id==="anmitsu"||id==="tub-tim-grob"){
      const num=fine?20:11,top=id==="anmitsu"?.455:.58;
      for(let i=0;i<num;i++){
        const a=i*2.39996, r=Math.sqrt((i+1)/num)*radius*.8,s=.057+pseudo(i*8+.3)*.037;
        placed(group,block(s*1.9,s*1.55,s*1.8,m(id==="anmitsu"?i%3?"#d1c48e":"#a77a62":i%3?"#ba5062":"#ed9ba2","glaze")),
          Math.cos(a)*r,(i%3===0?top:base)-.02,Math.sin(a)*r,a);
      }
    }
    if(id==="eton-mess"){
      for(let i=0;i<5;i++){
        const a=i*TAU/5;
        creamKiss(group,Math.cos(a)*.286,.51,Math.sin(a)*.286,.69);
      }
    }
    if(id!=="panna-cotta"&&id!=="tub-tim-grob"&&id!=="blueberry-grunt"){
      const berries=[[-.2,0,.45],[.24,.02,.46],[-.355,.18,.32]];
      for(const [x,z,k] of berries)strawberry(group,x,base+(id==="patbingsu"?.15:-.002),z,k);
      if(id==="anmitsu"||id==="patbingsu"){
        for(let i=0;i<5;i++){
          const a=i*(TAU/5), d=.145+i*.028;
          placed(group,ellipsoid(.058,.052,.072,m("bean","glaze"),.15),d*Math.cos(a),base+(id==="patbingsu"?.17:.038),d*Math.sin(a),a);
        }
      }
    }else if(id==="blueberry-grunt"){
      for(let i=0;i<6;i++){
        const a=i*TAU/6;
        placed(group,ellipsoid(.182,.116,.165,m("#dbba8e","crumb"),.12),.413*Math.cos(a),.382,.413*Math.sin(a),a);
      }
      for(let i=0;i<16;i++){
        const a=i*2.4,r=Math.sqrt((i+.4)/16)*.395;
        placed(group,ellipsoid(.052,.053,.049,m(i%3?"#514761":"#725b7a","glaze"),.04),
          r*Math.cos(a),.403,r*Math.sin(a),a);
      }
    }
  }
  function threeColor(group){
    glass(group,.564,.91);
    const slices=[[.405,.208,"#844744"],[.476,.186,"#e5c579"],[.513,.176,"#67966a"],[.53,.133,"#f3e4c4"]];
    let y=.098;
    for(const [r,h,c] of slices){placed(group,disk(r,h,m(c,"glaze"),.01,18),0,y);y+=h-.016;}
    if(fine)specks(group,54,.486,y+.015,m("#fcf0d6","glaze"),.027);
    leaf(group,-.167,y+.021,-.025,2.135,.73);
  }
  function friedBalls(group, kind) {
    bowl(group,.742,.287,kind==="gulab-jamun"?"#c9b78a":"#e7cfa8");
    placed(group,disk(.619,.043,m("#cf9855","glaze"),.005,11),0,.216);
    const colors={ "gulab-jamun":"#a76338","beijinho":"#ece1c3","golden-dumplings":"#c58a45"};
    const top=colors[kind]||"#cc9a60";
    const sprinkles=[];
    for(const [x,z,s] of [[-.29,.177,.27],[.296,.147,.267],[.015,-.315,.254]]){
      placed(group,ellipsoid(s,s*.954,s,m(top,"peel"),.013),x,.252+s*.83,z);
      const n=fine?58:23;
      for(let i=0;i<n;i++){
        const phi=i*2.39996, t=(i+.5)/n, q=s*Math.sqrt(1-t*t), p=.008+ .009*pseudo(i*8+.3);
        sprinkles.push([x+q*Math.cos(phi),.252+s*.83+s*.948*t,z+q*Math.sin(phi),p*1.3,p*.26,p*.73,0,phi,0]);
      }
    }
    particles(group,new T.IcosahedronGeometry(1,0),m(kind==="beijinho"?"snow":"#e7b65c","peel"),sprinkles);
  }
  function clafoutis(group){
    bowl(group,.809,.322,"#dad6bc",.017);
    placed(group,disk(.718,.115,m("#d7a266","crumb"),.018,13),0,.176);
    for(let i=0;i<12;i++){
      const a=i*2.39996,r=Math.sqrt((i+.3)/12)*.593,s=.061+pseudo(i+14)*.038;
      placed(group,ellipsoid(s,s*.75,s,m(i%2?"#9f4651":"#af4e55","glaze"),.093),r*Math.cos(a),.295,r*Math.sin(a),a);
    }
  }
  function bakedRoll(group,id) {
    if(id==="cannoli"){
      for(const [x,z,angle] of [[-.31,.14,-.17],[.32,-.26,.29]]){
        const pastry=new T.Group();
        const crust=lathe([[.237,-.613],[.273,-.63],[.291,-.60],[.299,-.412],[.31,-.127],[.298,.23],
          [.29,.493],[.278,.63],[.243,.637],[.232,.587],[.244,.361],[.245,0],[.237,-.389],[.23,-.594]],
          m("#b78343","crumb"),.017,17);
        crust.rotateX(Math.PI/2);
        pastry.add(crust);
        const filling=ellipsoid(.221,.209,.627,m("cream","glaze"),.014);
        pastry.add(filling);
        for(const sign of [-1,1]){
          const piped=lathe([[0,0],[.182,0],[.217,.022],[.21,.12],[.183,.173],[.104,.197],[0,.208]],m("cream","glaze"),.018,10);
          piped.rotateX(sign*Math.PI/2);
          piped.position.z=sign*.563;
          pastry.add(piped);
          const speck=[];
          for(let i=0;i<13;i++){
            const a=i*2.39996,r=.15*Math.sqrt((i+.5)/13);
            speck.push([r*Math.cos(a),r*Math.sin(a),sign*(.744+(.021*(1-r/.15))),.018,.016,.014]);
          }
          particles(pastry,new T.IcosahedronGeometry(1,0),m("#8b9254","peel"),speck);
        }
        placed(group,pastry,x,.319,z,angle);
      }
      return;
    }
    const sweet=id==="stollen";
    const pastry=ellipsoid(.665,.394,.869,m(sweet?"#e4c49a":"#c78c4f","crumb"),.056);
    pastry.scale.y=sweet?.89:.79;
    placed(group,pastry,0,sweet?.351:.315);
    for(let j=0;j<4;j++){
      const z=sample(-.42,.49,j/3);
      const crumb=m(sweet?"snow":"#a26b38","crumb");
      const path=[];
      for(let i=0;i<15;i++){
        const x=sample(-.4,.39,i/14), zz=z+x*.22;
        const t=Math.sqrt(Math.max(.16,1-(x/.664)**2-(zz/.867)**2));
        path.push([x,(sweet?.351:.315)+t*(sweet?.347:.308),zz]);
      }
      placed(group,tube(path,sweet?.018:.011,crumb));
    }
    if(sweet&&fine){
      const dust=[];
      for(let i=0;i<236;i++){
        const a=i*2.4,r=Math.sqrt((i+.5)/236)*.875,x=.665*r*Math.cos(a),z=.869*r*Math.sin(a);
        const y=.351+.347*Math.sqrt(1-r*r),s=.004+.008*pseudo(i*5+8);
        dust.push([x,y,z,s,s*.6,s*.86]);
      }
      particles(group,new T.IcosahedronGeometry(1,0),m("snow","powder"),dust);
    }
  }
  function flutedFritters(group, id) {
    const warm=m(id==="churros-mx"?"#b87b45":"#af692d","crumb");
    if(id==="picarones"){
      for(let i=0;i<3;i++){
        const g=new T.TorusGeometry(.34,.105,fine?20:12,fine?66:40);
        g.rotateX(Math.PI/2);
        const p=g.attributes.position;
        for(let j=0;j<p.count;j++){
          const x=p.getX(j),y=p.getY(j),z=p.getZ(j),a=Math.atan2(z,x);
          const f=1+.06*Math.sin(a*4)+.036*Math.cos(a*7);
          p.setXYZ(j,x*f,y*(.94+.13*Math.cos(a*7)),z*f);
        }
        g.computeVertexNormals();
        placed(group,mesh(g,warm),(i===0?0:i===1?-.469:.462),.102,(i===0?-.49:.23),i*.43);
      }
    }else if(id==="koeksisters"||id==="chebakia"){
      for(let i=0;i<2;i++)for(let strand=0;strand<3;strand++){
        const path=[];
        for(let j=0;j<=40;j++){
          const t=j/40, a=t*3.1*TAU+strand*TAU/3, length=id==="chebakia"?.88:1.36;
          path.push([(i===0?-.319:.321)+.074*Math.cos(a)+.1*Math.sin(t*2.1),.15+.072*Math.sin(a),
            (t-.5)*length+(i===0?.183:-.249)]);
        }
        placed(group,tube(path,.075,m(strand%2?"#be793b":"#a96032","glaze")));
      }
    }else{
      for(let i=0;i<5;i++){
        const x=sample(-.554,.59,i/4), size=.126+(i%2)*.015,length=1.48+pseudo(i+7)*.22;
        const g=lathe([[0,0],[size*.66,0],[size*.97,.051],[size,.094],[size,length-.074],[size*.8,length-.031],
          [size*.65,length],[0,length]],warm,.022,12);
        g.rotateX(Math.PI/2);
        g.rotation.z=(i-2)*.073;
        g.position.set(x,size-.011,-length*.49+.032*i);
        group.add(g);
      }
    }
  }
  function miniFlan(group,kind) {
    if(kind==="panna-cotta"){berryBowl(group,kind);return;}
    const color=kind==="quindim"?"#ecaa34":"#d9a34e";
    const ringHole=kind==="pudim";
    const profile=ringHole?[[.223,0],[.732,0],[.703,.145],[.672,.331],[.594,.519],
      [.532,.56],[.29,.56],[.234,.526],[.205,.311],[.192,.111],[.223,0]]:
      [[0,0],[.712,0],[.736,.056],[.713,.225],[.648,.393],[.594,.459],[.347,.483],[0,.483]];
    placed(group,lathe(profile,m(color,"glaze"),.016,18));
    if(ringHole){
      placed(group,lathe([[.291,.561],[.367,.596],[.512,.588],[.592,.542],[.598,.52],[.526,.554],
        [.348,.568],[.291,.56]], m("caramel","glaze")),0,-.01);
      const syrup=disk(.877,.042,m("#a96a43","glaze"),.011,12);
      placed(group,syrup);
    }else if(fine)specks(group,71,.653,.033,m("#f4c66e","peel"),.022);
  }

function flavoredSquare(group,kind) {
    const recipes={
      "fudge-brownie":[["#72402d",.36,"crumb"],["#522721",.045,"burnt"]],
      "tres-leches":[["#c18b59",.288,"crumb"],["#eed3aa",.131,"crumb"],["cream",.145,"glaze"]],
      "peppermint-tart":[["#6e4c32",.104,"crumb"],["#c59b6f",.218,"glaze"],["#d8be93",.151,"glaze"],["#8c633e",.024,"powder"]],
      "caramel-slice":[["#b67e50",.152,"crumb"],["#bd814b",.233,"glaze"],["#633728",.062,"glaze"]],
      "ginger-crunch":[["#b98a57",.219,"crumb"],["#c99b61",.103,"glaze"]],
      "sticky-toffee":[["#815137",.302,"crumb"],["#633b2c",.044,"burnt"],["#a36537",.061,"glaze"]],
      "natilla":[["#e4b973",.42,"glaze"],["#c79257",.009,"powder"]],
      "basbousa":[["#d19b62",.27,"crumb"],["#bd8548",.05,"burnt"]]
    };
    const style=recipes[kind];
    if(kind==="natilla"){layered(group,style,1.27,1.05,.03,.02,.19);return;}
    if(kind==="sticky-toffee"){
      const sauce=disk(.799,.041,m("#ba7c4d","glaze"),.018,12);
      sauce.scale.z=.743;
      placed(group,sauce);
      const [tower, y]=layered(group,style,1.195,.931,0,0,.07);
      creamKiss(tower,.189,y-.005,.03,.453);
      return;
    }
    for(const [i,[x,z]] of [[0,[-.381,.066]],[1,[.42,-.389]]]){
      const width=i===0?.79:.712,len=i===0?.87:.782;
      const [dessert,y]=layered(group,style,width,len,x,z,i===0?.18:-.23);
      if(kind==="tres-leches"){
        creamKiss(dessert,0,y-.009,.01,.413);
        continue;
      }
      if(kind==="basbousa"){
        const nut=m("#b58551","glaze");
        const almond=ellipsoid(.043,.025,.13,nut,.12);
        placed(dessert,almond,0,y-.009,0,.42);
        continue;
      }
      if(!fine)continue;
      const crumbs=[];
      const c=(kind==="fudge-brownie"||kind==="caramel-slice")?"#a16842":
        kind==="peppermint-tart"?"#613924":"#ded0a8";
      for(let k=0;k<52;k++){
        const a=i*2+k*3,x=.82*width*(pseudo(a+.1)-.5),z=.82*len*(pseudo(a+3.1)-.5);
        const s=.0045+pseudo(a*2+.13)*.011;
        crumbs.push([x,y+.001,z,s,s*.39,s]);
      }
      particles(dessert,new T.IcosahedronGeometry(1,0),m(c,"crumb"),crumbs);
    }
  }
  function nutBiscuits(group,kind) {
    for(let i=0;i<3;i++){
      const biscuit=new T.Group(),r=i===0?.435:.377;
      const color=kind==="mlewza"?"#e1d1b0":kind==="hokey-pokey-biscuits"?"#c99259":"#d4a671";
      placed(biscuit,disk(r,.126,m(color,"crumb"),.014,12));
      if(kind==="almond-cookies-cn"){
        placed(biscuit,ellipsoid(.064,.022,.155,m("#a96c3e","glaze"),.09),0,.123,.022,.3);
        placed(biscuit,ellipsoid(.026,.015,.137,m("#d79e60","glaze"),.06),-.018,.136,.022,.3);
      } else specks(biscuit,fine?71:23,r*.87,.126,m(kind==="mlewza"?"snow":"#deb866","crumb"),.02,1,.29*i);
      if(kind==="mlewza"){
        for(let k=0;k<3;k++){
          const a=k*TAU/3+.42;
          placed(biscuit,tube([[.26*Math.cos(a),.124,.26*Math.sin(a)],
            [.212*Math.cos(a+.17),.127,.212*Math.sin(a+.17)],[.087*Math.cos(a+.15),.127,.087*Math.sin(a+.15)]],
            .009,m("#bd9c75","crumb")));
        }
      }
      const a=i*TAU/3;
      placed(group,biscuit,.499*Math.cos(a),0,.49*Math.sin(a),.445*i);
    }
  }
  function grainBowl(group, id) {
    const amber=id==="arroz-zambito";
    const purple=id==="mazamorra";
    const color=purple?"#a7b1aa":amber?"#b68963":id==="om-ali"?"#bf9e69":"#e5d1aa";
    bowl(group,.787,.353,color,.016);
    let base=.33;
    if(id==="kheer"){ rice(group,0,.279,0,.663,131,"#ebd4a5");base=.494; }
    else{
      const cream=purple?"#66364f":amber?"#b07842":"#ce9c67";
      placed(group,disk(.719,.104,m(cream,purple?"glaze":"crumb"),.013,19),0,.249);
      if(id==="om-ali"){
        for(let i=0;i<13;i++){
          const a=i*2.39996,r=.568*Math.sqrt((i+.5)/13),s=.131+pseudo(i*7+.14)*.07;
          const flake=block(s,.057,s*.56,m(i%3?"#c5935e":"#a97142","crumb"));
          placed(group,flake,r*Math.cos(a),.345,r*Math.sin(a),a);
        }
      }
    }
    const accents=[];
    const n=fine?63:29;
    for(let i=0;i<n;i++){
      const a=i*2.39996,d=(id==="kheer"?.293:.629)*Math.sqrt((i+.4)/n),s=.011+pseudo(i*7+1.3)*.015;
      const y=id==="kheer"?.279+.243*Math.sqrt(Math.max(0,1-(d/.66)**2)):.355;
      accents.push([d*Math.cos(a),y,d*Math.sin(a),s*1.48,s*.4,s*.86,.17,a]);
    }
    particles(group,new T.IcosahedronGeometry(1,0),
      m(id==="kheer"?"#8f995c":purple?"#b2777b":amber?"#8c5437":"#cba477","crumb"),accents);
  }
  function maplePie(group) {
    placed(group,risen(sliceOutline(1.34,.611,true),.135,.034,m("pastry","crumb")));
    placed(group,risen(sliceOutline(1.296,.577),.248,.019,m("#aa6c3d","glaze")),0,.123);
    pieTrim(1.329,.351,.59,m("#be864d","crumb"),group,.013);
  }
  function ribbonRosette(group) {
    for(const [x,z,offset] of [[-.47,.05,.3],[.438,-.171,-.48]]){
      const dough=new T.Group();
      for(let i=0;i<5;i++){
        const a=i*TAU/5;
        const path=[];
        for(let j=0;j<24;j++){
          const t=j*TAU/24;
          const u=.121*Math.sin(t),v=.2+.167*Math.cos(t);
          path.push([u*Math.cos(a)+v*Math.sin(a),.077+.028*Math.sin(t*2.4+i*.2),
            -u*Math.sin(a)+v*Math.cos(a)]);
        }
        placed(dough,tube(path,.052,m(i%2?"#bc8245":"#b06d39","glaze"),true));
      }
      placed(dough,disk(.133,.139,m("#a96535","glaze"),.021,12));
      if(fine)specks(dough,24,.102,.141,m("#e1bb82","crumb"),.015);
      placed(group,dough,x,0,z,offset);
    }
  }

  const primary = {
    sago:makeSago,mochi:makeMochi,sticky:makeSticky,log:makeLog,tiramisu:makeTiramisu,
    brulee:makeBrulee,pumpkin:makePumpkin,nanaimo:makeNanaimo,arroz:g=>makeArroz(g),
    brig:makeBrigadeiro,suspiro:makeSuspiro,choco:makeChoco,egypt:g=>makeArroz(g,true),
    malva:makeMalva,"milk-tart":makeMilkTart,lamington:makeLamington,pavlova:makePavlova,
    anzac:makeAnzac,macaron:makeMacaron,"strawberry-cake":strawberryCake,gingerbread,
    "gingerbread-star":cookieStar,dorayaki:g=>pancake(g,"dorayaki"),hotteok:g=>pancake(g,"hotteok"),
    alfajor:g=>pancake(g,"alfajor"),"souffle-cheesecake":g=>curdCake(g,"souffle-cheesecake"),
    "brooklyn-cheesecake":g=>curdCake(g,"brooklyn-cheesecake"),anmitsu:g=>berryBowl(g,"anmitsu"),
    patbingsu:g=>berryBowl(g,"patbingsu"),"tub-tim-grob":g=>berryBowl(g,"tub-tim-grob"),
    "eton-mess":g=>berryBowl(g,"eton-mess"),"blueberry-grunt":g=>berryBowl(g,"blueberry-grunt"),
    "che-ba-mau":threeColor,"hong-kong-egg-tart":g=>tartlets(g,"hong-kong-egg-tart"),
    pasteis:g=>tartlets(g,"pasteis"),"butter-tarts":g=>tartlets(g,"butter-tarts"),
    "gulab-jamun":g=>friedBalls(g,"gulab-jamun"),"churros-mx":g=>flutedFritters(g,"churros-mx"),
    beijinho:g=>friedBalls(g,"beijinho"),picarones:g=>flutedFritters(g,"picarones"),
    koeksisters:g=>flutedFritters(g,"koeksisters"),chebakia:ribbonRosette,
    "golden-dumplings":g=>friedBalls(g,"golden-dumplings"),pudim:g=>miniFlan(g,"pudim"),
    quindim:g=>miniFlan(g,"quindim"),"panna-cotta":g=>miniFlan(g,"panna-cotta"),clafoutis,
    "apple-strudel":g=>bakedRoll(g,"apple-strudel"),stollen:g=>bakedRoll(g,"stollen"),cannoli:g=>bakedRoll(g,"cannoli"),
    "almond-cookies-cn":g=>nutBiscuits(g,"almond-cookies-cn"), kheer:g=>grainBowl(g,"kheer"),
    "sticky-toffee":g=>flavoredSquare(g,"sticky-toffee"), "maple-pie":maplePie,
    "fudge-brownie":g=>flavoredSquare(g,"fudge-brownie"), "tres-leches":g=>flavoredSquare(g,"tres-leches"),
    "arroz-zambito":g=>grainBowl(g,"arroz-zambito"),mazamorra:g=>grainBowl(g,"mazamorra"),
    natilla:g=>flavoredSquare(g,"natilla"),"peppermint-tart":g=>flavoredSquare(g,"peppermint-tart"),
    basbousa:g=>flavoredSquare(g,"basbousa"),"om-ali":g=>grainBowl(g,"om-ali"),mlewza:g=>nutBiscuits(g,"mlewza"),
    "caramel-slice":g=>flavoredSquare(g,"caramel-slice"),"ginger-crunch":g=>flavoredSquare(g,"ginger-crunch"),
    "hokey-pokey-biscuits":g=>nutBiscuits(g,"hokey-pokey-biscuits")
  };
  const FAMILY_SHAPE = {
    pudding:makeBrulee, custard:makeBrulee, flan:makeBrulee,
    fried:makeBrigadeiro, sphere:makeBrigadeiro,
    layer:strawberryCake, meringue:makePavlova,
    pastry:makeMilkTart, crepe:makeTiramisu, roll:makeLog,
    bar:makeNanaimo, cookie:makeAnzac, tart:makePumpkin,
    fruit:makeSago, mochi:makeMochi, dumpling:makeMochi, macaron:makeMacaron
  };
  function templateFor(id, type="") {
    if(primary[id])return primary[id];
    const family=String(type||"").trim().toLowerCase();
    if(FAMILY_SHAPE[family])return FAMILY_SHAPE[family];
    const hint=(id+" "+type).toLowerCase();
    if (/macaron/.test(hint))return makeMacaron;
    if (/rice|kheer|muhall|porridge/.test(hint))return makeArroz;
    if (/pudding|custard|flan|caramel|panna|quindim/.test(hint))return makeBrulee;
    if (/tart|pie|baklava|burek|galette|pithivier/.test(hint))return makePumpkin;
    if (/cookie|biscuit|shortbread|polvor|waffle/.test(hint))return makeAnzac;
    if (/sweet ball|truffle|donut|doughnut|gulab|fritter|loukoum|koeks|jalebi|ladoo/.test(hint))return makeBrigadeiro;
    if (/cream|yoghurt|sundae|frozen|halo|crema|raspado|shave/.test(hint))return makeSago;
    if (/cheesecake|sponge|layer cake|fruitcake|rose|fraisi|pavlova|berry/.test(hint))return strawberryCake;
    if (/brownie|cocoa|choc|fudge|brown/.test(hint))return makeChoco;
    if (/bun|bread|babka|roll|pancake|churro|streusel/.test(hint))return makeMalva;
    if (/dumpling|mochi|wagashi|kue|mooncake|halva/.test(hint))return makeMochi;
    return makeNanaimo;
  }
  function clone(template) {
    const object=template.clone(true);
    return object;
  }
  function batchLowDetail(group) {
    group.updateMatrixWorld(true);
    const queue=new Map();
    const instances=[];
    group.traverse(part=>{
      if(!part.isMesh)return;
      if(part.isInstancedMesh){
        const item=part.clone();
        item.matrixAutoUpdate=false;
        item.matrix.copy(part.matrixWorld);
        instances.push(item);
        return;
      }
      const list=queue.get(part.material)||[];
      list.push(part);
      queue.set(part.material,list);
    });
    group.clear();
    for(const item of instances)group.add(item);
    const point=new T.Vector3();
    const normalMatrix=new T.Matrix3();
    for(const [material,parts] of queue){
      const vertexCount=parts.reduce((n,part)=>n+part.geometry.attributes.position.count,0);
      const indexCount=parts.reduce((n,part)=>n+(part.geometry.index?.count||part.geometry.attributes.position.count),0);
      const positions=new Float32Array(vertexCount*3), normals=new Float32Array(vertexCount*3);
      const uvs=new Float32Array(vertexCount*2);
      const indices=vertexCount>65535?new Uint32Array(indexCount):new Uint16Array(indexCount);
      let vertex=0, index=0;
      for(const part of parts){
        const {position,normal,uv}=part.geometry.attributes;
        const from=part.geometry.index;
        normalMatrix.getNormalMatrix(part.matrixWorld);
        for(let i=0;i<position.count;i++){
          point.fromBufferAttribute(position,i).applyMatrix4(part.matrixWorld).toArray(positions,(vertex+i)*3);
          point.fromBufferAttribute(normal,i).applyNormalMatrix(normalMatrix).toArray(normals,(vertex+i)*3);
          if(uv){uvs[(vertex+i)*2]=uv.getX(i);uvs[(vertex+i)*2+1]=uv.getY(i);}
        }
        for(let j=0;j<(from?.count||position.count);j++)indices[index++]=vertex+(from?from.getX(j):j);
        vertex+=position.count;
      }
      const geometry=new T.BufferGeometry();
      geometry.setAttribute("position",new T.BufferAttribute(positions,3));
      geometry.setAttribute("normal",new T.BufferAttribute(normals,3));
      geometry.setAttribute("uv",new T.BufferAttribute(uvs,2));
      geometry.setIndex(new T.BufferAttribute(indices,1));
      placed(group,mesh(geometry,material));
    }
  }
  function dessert(id, detail="high", family="") {
    const key=`${id}:${detail}:${family}`;
    if(!objects.has(key)){
      const old=fine;
      fine=detail==="high"||detail===true;
      const group=new T.Group();
      try { templateFor(id,family)(group); } finally { fine=old; }
      if(detail!=="high"&&detail!==true)batchLowDetail(group);
      const limits=new T.Box3().setFromObject(group);
      if(Number.isFinite(limits.min.y)) {
        for(const child of group.children){
          if(child.matrixAutoUpdate)child.position.y-=limits.min.y;
          else child.matrix.elements[13]-=limits.min.y;
        }
      }
      group.name=`Dessert model: ${id}`;
      group.userData.recipe=id;
      group.userData.recipeSpecific=Object.hasOwn(primary,id);
      objects.set(key,group);
    }
    return clone(objects.get(key));
  }
  window.AtlasModels=Object.freeze({dessert,plate,hasRecipeModel:id=>Object.hasOwn(primary,id)});
})();
