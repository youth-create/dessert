(() => {
  "use strict";
  const K=window.AtlasStageKit;
  if(!K)return;
  const {T,v,mesh,material,environments,roundBlock,block,cylinder,strip,tube,torus,dish,plinth,rigLayout,positionLabel}=K;
  const cache=new Map();
  function palette(d){return CONT[d.continent][0];}
  const baseStage={
    atlas:{camera:[7,6.1,11.2],target:[0,1.7,0],min:3.3,max:26},
    analysis:{camera:[8.5,7.2,12.7],target:[0,1.9,0],min:3.3,max:27},
    planets:{camera:[13.4,8.7,23],target:[0,0,0],min:5,max:49}
  };
  function specFor(page,scene){
    const p=baseStage[page];
    return {scene,position:v(...p.camera),target:v(...p.target),min:p.min,max:p.max,maxPhi:page==="planets"?2.58:1.57};
  }
  function arc(parent,points,color,width,opacity){
    const meshObj=tube(parent,points,width,material(color,.65,.12,{transparent:opacity<1,opacity,depthWrite:opacity>.75}),{tubular:24,radial:5});
    meshObj.castShadow=false;
    meshObj.receiveShadow=false;
    return meshObj;
  }
  function network(ui,rows){
    const scene=environments("atlas",{fog:0x1a3035,power:2.7,rim:0x89bbb8});
    const scope=items({withoutFlavor:true});
    const counts=freq(scope);
    const sources=sortFlavors(counts);
    const drawNodes=sources.slice(0,42);
    for(const t of state.filters.flavors)if(!drawNodes.includes(t))drawNodes.push(t);
    const compare=state.pair.map(id=>dict[id]).filter(Boolean);
    for(const d of compare)for(const t of d.flavors)if(!drawNodes.includes(t))drawNodes.push(t);
    const allCounts=new Map();
    const count=(a,b)=>{
      const key=[a,b].sort().join("|");
      if(!allCounts.has(key))allCounts.set(key,co(scope,a,b));
      return allCounts.get(key);
    };
    const layoutKey=drawNodes.join("|");
    if(!cache.has("f:"+layoutKey)){
      const weights=new Map();
      const all=(a,b)=>{
        const key=[a,b].sort().join("|");
        if(!weights.has(key))weights.set(key,co(D,a,b));
        return weights.get(key);
      };
      cache.set("f:"+layoutKey,rigLayout(drawNodes,(a,b)=>Math.min(1,all(a,b)/4)+(FLAVORS[a]===FLAVORS[b]?.22:0),8));
    }
    const layout=cache.get("f:"+layoutKey);
    const rose=0xe8b29e, common=compare.length===2?intersection(compare[0].flavors,compare[1].flavors):[];
    const selected=new Set(state.filters.flavors);
    const focused=state.filters.flavors.at(-1);
    const group=new T.Group();
    scene.add(group);
    const nodes=new Map(), edges=[];
    for(const t of drawNodes){
      const p=layout.get(t).clone();
      p.y=p.y*.92+2.87;
      const color=GROUPS[FLAVORS[t]][0];
      const weight=counts[t]||0;
      const r=.105+Math.sqrt(weight)*.047;
      const obj=mesh(new T.SphereGeometry(r,25,17),material(color,.31,.07,{emissive:color,emissiveIntensity:.18}),group,p.x,p.y,p.z);
      obj.userData.hit={kind:"flavor",id:t,tip:`${t} · ${weight} 款 · ${FLAVORS[t]}`};
      let ring;
      if(selected.has(t)||common.includes(t)){
        ring=torus(group,r*1.43,.012,rose,[p.x,p.y,p.z],false,.41);
        ring.rotation.y=.34;
      }
      nodes.set(t,{obj,ring,p:obj.position,velocity:v(),radius:r});
    }
    const pairs=[];
    drawNodes.forEach((a,i)=>drawNodes.slice(i+1).forEach(b=>{
      const n=count(a,b), bridge=compare.some(d=>d.flavors.includes(a)&&d.flavors.includes(b));
      if(n>=state.minCo||bridge)pairs.push({a,b,n,bridge});
    }));
    pairs.sort((a,b)=>Number(b.bridge)-Number(a.bridge)||b.n-a.n);
    const edgeGeometry=new T.CylinderGeometry(1,1,1,6);
    for(const {a,b,n,bridge} of pairs.slice(0,115)){
      const left=nodes.get(a),right=nodes.get(b);
      const opacity=bridge?.80:.21+Math.min(.39,n*.071);
      const line=new T.Mesh(edgeGeometry,material(bridge?rose:0xc2b6a5,.65,.12,{transparent:true,opacity,depthWrite:false}));
      group.add(line);
      edges.push({a,b,left,right,line,opacity,color:bridge?rose:0xc2b6a5,width:Math.min(.037,.009+n*.004),
        distance:left.p.distanceTo(right.p),strength:.014+Math.min(n,12)*.002});
    }
    if(!edges.length)edgeGeometry.dispose();
    const bodies=[...nodes.values()], center=v(0,2.87,0), up=v(0,1,0), offset=v();
    const connected=new Set(focused?[focused]:[]);
    if(focused){
      for(const {a,b} of edges)if(a===focused||b===focused){connected.add(a);connected.add(b);}
      const geometry=new T.PlaneGeometry(1,1);
      const glow=new T.ShaderMaterial({
        vertexShader:`
          varying vec2 point;
          void main(){
            point=uv-.5;
            vec4 center=modelViewMatrix*vec4(0.0,0.0,0.0,1.0);
            center.xy+=position.xy*length(modelMatrix[0].xyz);
            gl_Position=projectionMatrix*center;
          }`,
        fragmentShader:`
          varying vec2 point;
          void main(){
            float alpha=.44*(1.0-smoothstep(.12,.49,length(point)));
            gl_FragColor=vec4(1.0,.75,.38,alpha);
          }`,
        transparent:true,depthWrite:false,blending:T.AdditiveBlending
      });
      for(const id of connected){
        const node=nodes.get(id);
        const halo=new T.Mesh(geometry,glow);
        halo.scale.setScalar(node.radius*(id===focused?5.6:4.5));
        halo.raycast=()=>{};
        node.obj.add(halo);
      }
    }
    function lightNeighborhood(id){
      const near=new Set(id?[id]:[]);
      for(const edge of edges){
        const active=id&&(edge.a===id||edge.b===id);
        if(active){near.add(edge.a);near.add(edge.b);}
        const lit=focused&&active;
        edge.line.material.color.setHex(lit?0xffd995:edge.color);
        edge.line.material.emissive.setHex(lit?0xf0a94c:0);
        edge.line.material.emissiveIntensity=lit?.85:0;
        edge.line.material.opacity=id?(active?.95:.07):edge.opacity;
      }
      for(const [key,node] of nodes){
        const dim=Boolean(id&&!near.has(key));
        const lit=focused&&connected.has(key);
        node.obj.material.transparent=dim;
        node.obj.material.depthWrite=!dim;
        node.obj.material.opacity=dim?.26:1;
        node.obj.material.emissiveIntensity=lit?(key===focused?1.65:1.12):.18;
      }
    }
    lightNeighborhood(focused);
    let pinned=null, settleFrames=0;
    function alignEdges(){
      for(const {left,right,line,width} of edges){
        offset.subVectors(right.p,left.p);
        const length=offset.length();
        line.position.copy(left.p).lerp(right.p,.5);
        line.scale.set(width,length,width);
        if(length>1e-6)line.quaternion.setFromUnitVectors(up,offset.multiplyScalar(1/length));
      }
    }
    alignEdges();
    const spec={...specFor("atlas",scene),position:v(8.25,6.65,12.55),target:v(0,2.86,0),min:3.9,max:25,
      picks:bodies.map(node=>node.obj),
      beginNodeDrag(hit,ray,camera){
        const node=hit?.kind==="flavor"?nodes.get(hit.id):null;
        if(!node)return null;
        const plane=new T.Plane().setFromNormalAndCoplanarPoint(camera.getWorldDirection(v()),node.p);
        const point=ray.intersectPlane(plane,v());
        if(!point)return null;
        const grabOffset=node.p.clone().sub(point);
        pinned=node;
        node.velocity.setScalar(0);
        return {
          move(nextRay){
            if(!nextRay.intersectPlane(plane,point))return;
            node.p.copy(point).add(grabOffset).sub(center).clampLength(0,8).add(center);
            settleFrames=85;
          },
          release(){
            if(pinned===node)pinned=null;
          }
        };
      },
      update(){
        if(!settleFrames)return false;
        if(!pinned)settleFrames--;
        for(const {left,right,distance,strength} of edges){
          offset.subVectors(right.p,left.p);
          const length=offset.length();
          if(length<1e-6)continue;
          offset.multiplyScalar((length-distance)*strength/length);
          left.velocity.add(offset);
          right.velocity.sub(offset);
        }
        for(let i=0;i<bodies.length;i++)for(let j=i+1;j<bodies.length;j++){
          const a=bodies[i],b=bodies[j];
          offset.subVectors(b.p,a.p);
          const length=offset.length();
          if(length<1e-6)offset.set(1,0,0);
          else offset.multiplyScalar(1/length);
          const collision=Math.max(0,a.radius+b.radius+.12-length);
          offset.multiplyScalar(collision*.22+.018/(.5+length*length));
          a.velocity.sub(offset);
          b.velocity.add(offset);
        }
        for(const node of bodies){
          if(node===pinned)node.velocity.setScalar(0);
          else{
            node.velocity.addScaledVector(offset.subVectors(center,node.p),.002).multiplyScalar(.74).clampLength(0,.22);
            node.p.add(node.velocity);
          }
          node.ring?.position.copy(node.p);
        }
        alignEdges();
        return true;
      },
      labels(runtime){
        const tags=[...new Set([...selected,...sources.slice(0,runtime.orbit.radius<10?15:7)])];
        return tags.filter(t=>nodes.has(t)).map(t=>({text:t,active:selected.has(t),point:nodes.get(t).p.clone().add(v(0,.24,0))}));
      },
      focus(hit,runtime){
        const row=nodes.get(hit.id);
        if(row)runtime.focus(row.p,row.p.clone().add(v(2.3,2.05,5.4)),530);
      },
      hover(hit){
        if(!focused)lightNeighborhood(hit?.kind==="flavor"?hit.id:null);
      }
    };
    return spec;
  }
  function summary(rows,c){
    const list=rows.filter(d=>d.continent===c);
    const n=list.length;
    const average=key=>n?list.reduce((sum,d)=>sum+d[key],0)/n:0;
    return {count:n,flavors:sortFlavors(freq(list)).length,sweet:average("sweet"),level:average("level"),cook:average("cook"),dorm:n?list.filter(d=>d.dorm).length/n:0};
  }
  const analysisMetrics={
    count:["甜品数","款"],flavors:["风味数","类"],sweet:["平均甜度","分"],level:["平均难度","分"],cook:["平均操作时间","分钟"],dorm:["宿舍友好占比","%"]
  };
  function metricText(key,value){
    const digits=key==="count"||key==="flavors"?0:1;
    return key==="dorm"?pct(value):`${value.toFixed(digits)} ${analysisMetrics[key][1]}`;
  }
  function labFrame(scene, w=12,d=7){
    roundBlock(scene,w,.22,d,.14,0x534052,[0,-.145,0],{bevel:.042,rough:.55});
    block(scene,w+.06,.025,d+.06,0x9a775e,[0,-.245,0],.41,.35);
    const room=roundBlock(scene,26,.26,22,.28,0x332f3d,[0,-.44,0],{bevel:.02,rough:.76});
    room.castShadow=false;
    for(let i=0;i<4;i++){
      strip(scene,[v(-w/2+.2,0,-d/2+.2+i*.08),v(w/2-.2,0,-d/2+.2+i*.08)],0xba9a75,.42);
    }
  }
  function analysis(ui,rows){
    const scene=environments("analysis");
    const mode=ui.analysisMode;
    labFrame(scene,mode==="matrix"?13.4:12.75,mode==="flows"?7.8:7.4);
    const spec={...specFor("analysis",scene),maxPhi:1.57,allowPan:true};
    if(mode==="scatter"){
      spec.target=v(0,1.63,0);
      spec.position=v(9.4,6.25,11.7);
      const origin=v(-4.72,.04,2.60);
      const x=s=>origin.x+(s-1)*2.34;
      const y=n=>origin.y+.38+(n-1)*.78;
      const max=Math.max(20,...D.map(d=>d.cook));
      const z=t=>origin.z-Math.min(1,t/max)*5.11;
      for(let i=1;i<=5;i++){
        strip(scene,[v(x(i),.018,origin.z+.16),v(x(i),.018,origin.z-5.27)],0xcbb09f,.50);
        strip(scene,[v(origin.x-.26,y(i),origin.z-5.22),v(x(5)+.19,y(i),origin.z-5.22)],0xe5cdbe,.35);
        positionLabel(scene,String(i),v(x(i),.021,origin.z+.42),{width:.31,height:.20,rotate:-Math.PI/2,paper:"#50404f",font:"bold 56px Georgia"});
        positionLabel(scene,String(i),v(origin.x-.50,y(i),origin.z-5.20),{width:.31,height:.20,paper:"#50404f",font:"bold 56px Georgia"});
      }
      for(const n of [0,Math.round(max/2),max]){
        strip(scene,[v(origin.x,.018,z(n)),v(x(5)+.13,.018,z(n))],0xd9b89d,.42);
        positionLabel(scene,`${n} min`,v(origin.x-.57,.022,z(n)),{width:.5,height:.24,rotate:-Math.PI/2,paper:"#50404f"});
      }
      strip(scene,[origin,v(origin.x,3.78,origin.z)],0xdcbda2,.75);
      strip(scene,[origin,v(x(5)+.32,.045,origin.z)],0xdcbda2,.75);
      strip(scene,[origin,v(origin.x,.045,origin.z-5.4)],0xdcbda2,.75);
      const overlays=new Map();
      for(const d of rows){
        const key=[d.sweet,d.level,d.cook].join(":"), idx=overlays.get(key)||0;
        overlays.set(key,idx+1);
        const px=x(d.sweet)+Math.sin(idx*2.399)*idx*.046, pz=z(d.cook)+Math.cos(idx*2.399)*idx*.046, py=y(d.level);
        const tone=palette(d), r=.105+(state.selected===d.id?.05:0);
        mesh(new T.SphereGeometry(r,19,13),material(tone,.29,.20,{emissive:tone,emissiveIntensity:.19}),scene,px,py,pz)
          .userData.hit=objectHit(d,`${d.name} · ${d.sweet}/${d.level} 分 · ${d.cook} 分钟`);
        if(rows.length<=24||state.selected===d.id)strip(scene,[v(px,.029,pz),v(px,py-.065,pz)],tone,.31);
      }
      return spec;
    }
    if(mode==="islands"){
      const metric=ui.metric, data=CODES.map(c=>[c,summary(rows,c)]);
      const scale=Math.max(1,...data.map(([,r])=>r[metric]));
      spec.position=v(8.9,8.1,10.2);
      spec.target=v(0,.90,0);
      for(const [i,[code,part]] of data.entries()){
        const x=(i%3-1)*3.52,z=(Math.floor(i/3)-.5)*3.08;
        const height=.14+2.07*part[metric]/scale;
        cylinder(scene,1.11,1.16,.12,0x5e495e,[x,.065,z]);
        const marker=cylinder(scene,.89,.99,height,CONT[code][0],[x,.12+height/2,z],{rough:.39});
        marker.userData.hit={kind:"continent",id:code,tip:`${code} · ${analysisMetrics[metric][0]} ${metricText(metric,part[metric])}`};
        torus(scene,.91,.017,0xdabb95,[x,.12+height,z],true,.39);
        positionLabel(scene,metricText(metric,part[metric]),v(x,.18+height,z+.89),{width:1.33,height:.28,paper:"#493747"});
      }
      return spec;
    }
    if(mode==="matrix"){
      const totals=freq(rows);
      const tags=matrixFlavors(rows,totals).slice(0,12);
      const max=Math.max(1,...tags.map(t=>Math.max(...CODES.map(c=>rows.filter(d=>d.continent===c&&d.flavors.includes(t)).length))));
      spec.position=v(8.4,8.8,12.9);
      spec.target=v(0,.8,0);
      for(const [i,code] of CODES.entries()){
        const group=rows.filter(d=>d.continent===code);
        for(const [j,t] of tags.entries()){
          const n=group.filter(d=>d.flavors.includes(t)).length;
          const value=state.heat==="ratio"?(group.length?n/group.length:0):n/max;
          const h=.035+2.0*value;
          const x=(j-(tags.length-1)/2)*.86,z=(i-2.5)*1.01;
          const m=roundBlock(scene,.59,h,.72,.025,CONT[code][0],[x,h*.5+.01,z],{bevel:.018,rough:.51});
          if(n)m.userData.hit={kind:"heat",id:code+":"+t,tip:`${code} · ${t} · ${n}/${group.length} 款 · ${pct(group.length?n/group.length:0)}`};
        }
      }
      return spec;
    }
    const tags=sortFlavors(freq(rows)).slice(0,10);
    const categories=Object.keys(GROUPS);
    const leading=tags.map(t=>rows.find(d=>d.flavors.includes(t))).filter(Boolean);
    const exemplars=[...new Set(leading)].slice(0,10);
    const cols=[CODES,categories,tags,exemplars];
    const positions=cols.map((list,col)=>list.map((x,i)=>v(-4.65+3.10*col,1.16+(i%2)*.32,(i-(list.length-1)/2)*.64)));
    const labelKind=["continent","group","flavor","dessert"];
    cols.forEach((list,c)=>list.forEach((id,i)=>{
      const p=positions[c][i], color=c===0?CONT[id][0]:c===1?GROUPS[id][0]:c===2?GROUPS[FLAVORS[id]][0]:palette(id);
      const tubeM=cylinder(scene,.154,.184,.33,color,[p.x,p.y,p.z]);
      tubeM.userData.hit={kind:labelKind[c],id:c===3?id.id:id,tip:c===3?id.name:id};
    }));
    cols[0].forEach((region,i)=>categories.forEach((category,j)=>{
      const count=rows.filter(d=>d.continent===region&&d.flavors.some(t=>FLAVORS[t]===category)).length;
      if(count)addFlow(positions[0][i],positions[1][j],GROUPS[category][0],count);
    }));
    categories.forEach((category,i)=>tags.forEach((tag,j)=>{
      if(FLAVORS[tag]===category)addFlow(positions[1][i],positions[2][j],GROUPS[category][0],rows.filter(d=>d.flavors.includes(tag)).length);
    }));
    tags.forEach((tag,i)=>exemplars.forEach((d,j)=>{
      if(d.flavors.includes(tag))addFlow(positions[2][i],positions[3][j],GROUPS[FLAVORS[tag]][0],1);
    }));
    function addFlow(a,b,color,n){
      const m=a.clone().lerp(b,.5).add(v(0,.28+Math.min(.71,n*.078),0));
      arc(scene,[a,m,b],color,.012+Math.min(.055,n*.003),.80);
    }
    for(let c=0;c<4;c++)positionLabel(scene,["CONTINENT","FLAVOR GROUP","FLAVOR","DESSERT"][c],v(-4.65+3.10*c,.022,3.38),{width:1.74,height:.305,rotate:-Math.PI/2,paper:"#483844"});
    return spec;
  }
  function objectHit(d,tip){
    return {kind:"dessert",id:d.id,tip:tip||`${d.name} · ${d.country} · ${d.flavors.join("、")}`};
  }
  function skyDecoration(scene){
    const s=600,data=[];
    for(let i=1;i<=s;i++){
      const a=i*2.399963, t=2*i/s-1,r=Math.sqrt(Math.max(0,1-t*t)),d=42+(i%11)*1.12;
      data.push(Math.cos(a)*r*d,t*d,Math.sin(a)*r*d);
    }
    const geom=new T.BufferGeometry();
    geom.setAttribute("position",new T.Float32BufferAttribute(data,3));
    scene.add(new T.Points(geom,new T.PointsMaterial({color:0xb8a6d1,size:.10,sizeAttenuation:true,transparent:true,opacity:.64})));
    for(let i=0;i<4;i++){
      const obj=torus(scene,5.4+i*3.12,.010,0x5c567c,[0,-1.7-i*.17,0],true,.01);
      obj.rotation.x=1.50-i*.092;
      obj.rotation.z=.22+i*.11;
    }
  }
  function stars(ui,rows){
    const scene=environments("planets",{power:2.9,fog:0x10142d});
    scene.fog.density=.0125;
    skyDecoration(scene);
    const current=new Set(rows.filter(d=>matches(d,state.planetSearch)).map(d=>d.id));
    const entries=D.map(d=>d.id);
    const key="p:"+entries.join("|");
    if(!cache.has(key))cache.set(key,rigLayout(entries,(a,b)=>sim(dict[a],dict[b]),16.7));
    const positions=cache.get(key);
    const members=new Map();
    const spec={...specFor("planets",scene),position:v(13.5,10.1,34.3),target:v(0,.10,0),min:4.2,max:53,pan:[23,-13,18]};
    const stage=new T.Group(), cosmos=new T.Group();
    scene.add(cosmos,stage);
    const comparePlinths=[];
    const compareCenter=v(0,.52,0),slots=[v(-2.2,.2,.16),v(2.2,.2,.16)];
    for(const slot of slots){
      const set=new T.Group();
      plinth(set,0x4b3650,[0,-.23,0],1.38,.46);
      torus(set,1.39,.034,0xc7a472,[0,-.034,0],true,.57);
      set.position.copy(slot);
      set.visible=false;
      stage.add(set);
      comparePlinths.push(set);
    }
    // 样本量增大后统一走低精度批量模型，避免数百个中等精度模型拖慢星云
    const miniDetail=(ui.quality==="high"&&D.length<=120)?"medium":"low";
    for(const d of D){
      const pos=positions.get(d.id).clone(), color=palette(d);
      const group=new T.Group();
      group.position.copy(pos);
      const scale=.63+((d.sweet-1)*.008);
      const model=dish(group,d.id,[0,.02,0],scale,{family:d.family,detail:miniDetail,rotation:.13});
      group.userData.hit=objectHit(d);
      const ring=torus(group,.39+d.sweet*.078,.022,color,[0,-.03,0],true,.29);
      ring.material.emissive.set(color);ring.material.emissiveIntensity=.38;
      const base=cylinder(group,.50,.53,.055,0x383050,[0,-.065,0],{segments:28,rough:.54});
      base.receiveShadow=false;
      group.traverse(o=>{if(o.isMesh)o.castShadow=false;});
      cosmos.add(group);
      members.set(d.id,{d,group,model,ring,pos,goal:pos.clone(),scale:1,angle:.13});
    }
    const displayedEdges=[];
    const pairs=[];
    D.forEach((a,i)=>D.slice(i+1).forEach(b=>{
      const score=sim(a,b);
      if(score>=.47)pairs.push({a:a.id,b:b.id,score});
    }));
    pairs.sort((a,b)=>b.score-a.score);
    for(const {a,b,score} of pairs.slice(0,37)){
      const A=positions.get(a),B=positions.get(b), mid=A.clone().lerp(B,.5).add(v(0,.24,0));
      const line=arc(cosmos,[A,mid,B],0xc6a9b7,.0105,.29+score*.17);
      displayedEdges.push({a,b,line});
    }
    let oldSelected=null,oldCompare=false,oldPair="";
    let working=false;
    Object.assign(spec,{
      members,
      labels(runtime){
        if(ui.showCompare&&state.pair.length===2)return state.pair.map(id=>({text:dict[id].name,active:true,point:members.get(id).group.position.clone().add(v(0,.06,1.48))}));
        if(state.selected&&members.has(state.selected)){
          const d=members.get(state.selected);
          return [{text:d.d.name,active:true,point:d.group.position.clone().add(v(0,.90,0))}];
        }
        return runtime.orbit.radius<12?[...members.values()].filter(d=>d.group.visible&&!d.group.userData.hiddenHit).slice(0,18).map(d=>({text:d.d.name,point:d.group.position.clone().add(v(0,.63,0))})):[];
      },
      update(dt){
        if(!working)return false;
        let moving=false;
        for(const r of members.values()){
          const f=slowMotion()?1:Math.min(1,dt*7.7);
          if(r.group.position.distanceToSquared(r.goal)>.00005){
            r.group.position.lerp(r.goal,f);moving=true;
          } else r.group.position.copy(r.goal);
          if(Math.abs(r.group.scale.x-r.scale)>.001){
            r.group.scale.setScalar(T.MathUtils.lerp(r.group.scale.x,r.scale,f));moving=true;
          } else r.group.scale.setScalar(r.scale);
          if(Math.abs(r.model.rotation.y-r.angle)>.005){
            r.model.rotation.y=T.MathUtils.lerp(r.model.rotation.y,r.angle,f);moving=true;
          }
        }
        working=moving;
        return moving;
      },
      sync(filtered,runtime,opt){
        const focused=state.selected;
        const compare=ui.showCompare&&state.pair.length===2;
        const pairKey=state.pair.join(",");
        const changed=oldCompare!==compare||oldPair!==pairKey;
        const matchesFilter=new Set(filtered.filter(d=>matches(d,state.planetSearch)).map(d=>d.id));
        for(const [id,r] of members){
          const index=state.pair.indexOf(id);
          r.group.visible=!compare||index>=0;
          const active=matchesFilter.has(id)||id===focused||index>=0;
          r.group.userData.hiddenHit=!active;
          r.goal=compare&&index>=0?slots[index].clone():r.pos.clone();
          r.scale=compare&&index>=0?1.85:active?1:.47;
          if(!active)r.ring.material.emissiveIntensity=.03;
          else r.ring.material.emissiveIntensity=id===focused||index>=0?.70:.35;
        }
        comparePlinths.forEach(p=>{p.visible=compare;});
        for(const {a,b,line} of displayedEdges)line.visible=!compare&&(matchesFilter.has(a)&&matchesFilter.has(b));
        working=true;
        if(compare&&changed)runtime.focus(compareCenter,v(0,3.75,8.5),opt==="attach"?0:690);
        else if(oldCompare&&!compare)runtime.reset();
        else if(focused&&oldSelected!==focused&&members.has(focused)&&!compare&&opt!=="attach")this.focusId(focused,runtime);
        oldCompare=compare;oldPair=pairKey;oldSelected=focused;
        runtime.invalidate(true);
      },
      focusId(id,runtime){
        const entry=members.get(id);
        if(!entry)return;
        const center=entry.pos.clone().add(v(0,.10,0));
        const normal=runtime.camera.position.clone().sub(runtime.target).normalize();
        normal.y=Math.max(.22,normal.y);
        const right=v(-normal.z,0,normal.x).normalize();
        runtime.focus(center,center.clone().addScaledVector(normal.normalize(),4.8).addScaledVector(right,.55),620);
        if(!entry.high){
          const oldModel=entry.model;
          oldModel.removeFromParent();
          entry.model=dish(entry.group,id,[0,.02,0],.73,{family:entry.d.family,detail:"high",rotation:entry.angle});
          entry.high=true;
        }
      },
      rotate(id,direction,runtime){
        const r=members.get(id);
        if(!r)return;
        r.angle+=direction*.58;
        working=true;
        runtime.invalidate();
      }
    });
    if(!current.size)spec.position=v(10,6,22);
    return spec;
  }
  Object.assign(window.AtlasScenes,{network,analysis,stars,summary,analysisMetrics,metricText});
})();
