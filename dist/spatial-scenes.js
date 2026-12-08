(() => {
  "use strict";
  const T=window.THREE, E=window.Atlas3DEngine;
  if(!T||!E)return;
  const {mesh,material,studio}=E;
  const v=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);
  const lerp=T.MathUtils.lerp;
  const Models=()=>window.AtlasModels;
  const gems={
    gold:0xb48a50, ivory:0xede0c1, wine:0x702b3c, pine:0x173b2e, ink:0x192b2b
  };
  const earthThemes={
    welcome:{fog:0x152821,floor:0x354839,source:[-5,9,6],fill:0xead6b4,key:0xffd8aa,rim:0x6b9d86,shadow:10,power:3.2},
    atlas:{fog:0x173f42,floor:0x244344,source:[-6,8,7],fill:0xe4dfce,key:0xffe4b5,rim:0x77c1bb,power:3.25},
    analysis:{fog:0x362739,floor:0x41323a,source:[-6,10,5],fill:0xe9d4da,key:0xffdbbc,rim:0x849dc8,shadow:11,power:3},
    planets:{fog:0x15182f,floor:0x422f5a,source:[-7,9,10],fill:0xe8dde6,key:0xffddb1,rim:0x829cd9,shadow:12,power:3.05},
    recipes:{fog:0x685549,floor:0x705049,source:[-6,10,6],fill:0xf8e2c3,key:0xffdfb9,rim:0xa4c09e,shadow:9,power:3.2}
  };
  function environments(chapter, colors={}){
    const scene=new T.Scene();
    studio(scene,{...earthThemes[chapter],...colors});
    return scene;
  }
  function block(parent,w,h,d,color,p,rough=.6,metal=0){
    const mat=typeof color==="object"?color:material(color,rough,metal);
    return mesh(new T.BoxGeometry(w,h,d),mat,parent,...p);
  }
  function roundBlock(parent,w,h,d,r,color,p,{rough=.6,metal=0,bevel=.04}={}){
    const shape=new T.Shape();
    const L=-w/2,R=w/2,B=-h/2,U=h/2;
    shape.moveTo(L+r,B);shape.lineTo(R-r,B);shape.quadraticCurveTo(R,B,R,B+r);
    shape.lineTo(R,U-r);shape.quadraticCurveTo(R,U,R-r,U);shape.lineTo(L+r,U);shape.quadraticCurveTo(L,U,L,U-r);
    shape.lineTo(L,B+r);shape.quadraticCurveTo(L,B,L+r,B);
    const geom=new T.ExtrudeGeometry(shape,{depth:d,bevelEnabled:bevel>0,bevelThickness:bevel,bevelSize:bevel,bevelSegments:3,curveSegments:7,steps:1});
    geom.translate(0,0,-d/2);
    const mat=typeof color==="object"?color:material(color,rough,metal);
    return mesh(geom,mat,parent,...p);
  }
  function cylinder(parent,r1,r2,h,color,p,{segments=48,rough=.55,metal=0}={}){
    return mesh(new T.CylinderGeometry(r1,r2,h,segments),typeof color==="object"?color:material(color,rough,metal),parent,...p);
  }
  function strip(parent,points,color,opacity=1){
    const geom=new T.BufferGeometry().setFromPoints(points);
    const m=new T.LineBasicMaterial({color,transparent:opacity<1,opacity,depthWrite:false});
    const line=new T.Line(geom,m);
    parent.add(line);
    return line;
  }
  function tube(parent,points,r,color,opts={}){
    const {rough=.62,metal=0,tubular=48,radial=8}=opts;
    return mesh(new T.TubeGeometry(new T.CatmullRomCurve3(points),tubular,r,radial,false),
      typeof color==="object"?color:material(color,rough,metal),parent);
  }
  function torus(parent,r,thick,color,p,flat=false,metal=.5){
    const t=mesh(new T.TorusGeometry(r,thick,10,72),material(color,.36,metal),parent,...p);
    if(flat)t.rotation.x=Math.PI/2;
    return t;
  }
  function dish(parent,id,p,scale=1,{plate=false,family,detail="high",rotation=0}={}){
    const group=new T.Group();
    const food=Models()?.dessert(id,detail,family);
    if(!food)return group;
    if(plate){
      const base=Models()?.plate(1.26);
      if(base)group.add(base);
      food.position.y=.115;
    }
    group.add(food);
    group.scale.setScalar(scale);
    group.rotation.y=rotation;
    group.position.set(...p);
    parent.add(group);
    return group;
  }
  function textCard(parent,text,options={}){
    const {x=0,y=0,z=0,width=2.9,height=.57,ink="#f8e8c5",paper="#243b35",border="#be9e69",font="bold 39px Georgia",rotate=0}=options;
    const canvas=document.createElement("canvas");
    canvas.width=512;canvas.height=112;
    const ctx=canvas.getContext("2d");
    ctx.fillStyle=paper;ctx.fillRect(0,0,512,112);
    ctx.strokeStyle=border;ctx.lineWidth=2;ctx.strokeRect(6,6,500,100);
    ctx.fillStyle=ink;ctx.font=font;ctx.textAlign="center";ctx.textBaseline="middle";
    ctx.fillText(text,256,58,470);
    const tex=new T.CanvasTexture(canvas);
    tex.colorSpace=T.SRGBColorSpace;
    tex.anisotropy=4;
    const mat=new T.MeshBasicMaterial({map:tex,side:T.DoubleSide});
    const item=mesh(new T.PlaneGeometry(width,height),mat,parent,x,y,z);
    item.rotation.x=rotate;item.castShadow=false;item.receiveShadow=false;
    return item;
  }
  function woodMaterial(base="#4c2c25"){
    const canvas=document.createElement("canvas");
    canvas.width=512;canvas.height=512;
    const ctx=canvas.getContext("2d");
    ctx.fillStyle=base;ctx.fillRect(0,0,512,512);
    for(let i=0;i<110;i++){
      const n=(i*47.21)%512, phase=i*1.42;
      ctx.strokeStyle=i%5===0?"#e7aa6b28":"#1f110e2a";
      ctx.lineWidth=i%5===0?1.2:.7;
      ctx.beginPath();
      ctx.moveTo(0,n);
      for(let x=12;x<=516;x+=12)ctx.lineTo(x,n+Math.sin(x*.014+phase)*(2+i%5)+Math.sin(x*.037+i*.51)*1.35);
      ctx.stroke();
    }
    for(let x=0;x<512;x+=128){
      ctx.fillStyle="#27150c44"; ctx.fillRect(0,x,512,1.5);
    }
    const texture=new T.CanvasTexture(canvas);
    texture.colorSpace=T.SRGBColorSpace;
    texture.anisotropy=4;
    return material(0xffffff,.67,.02,{map:texture,bumpMap:texture,bumpScale:.041});
  }
  function book(parent,p){
    const group=new T.Group();
    const paper=material(0xf4e2b9,.89);
    const board=material(0x702b3b,.74);
    const oldGold=material(0xb99a63,.42,.39);
    for(const sign of [-1,1]){
      const page=new T.Group();
      page.rotation.z=-sign*.075;
      page.position.x=sign*.85;
      roundBlock(page,1.69,.12,2.22,.055,board,[0,.08,0],{bevel:.024});
      roundBlock(page,1.56,.107,2.10,.04,paper,[0,.17,0],{bevel:.014});
      for(let j=0;j<5;j++)strip(page,[v(-.77,.144+j*.013,1.047),v(.77,.144+j*.013,1.047)],0x8a6d4f,.55);
      textCard(page,sign<0?"SWEET ATLAS":"A WORLD OF SWEETNESS",{y:.238,z:-.51,width:1.33,height:.27,rotate:-Math.PI/2,paper:"#f4e2b9",ink:"#6d3d37",border:"#a98a61",font:"bold 47px Georgia"});
      if(sign<0){
        torus(page,.34,.008,0xba9360,[0,.24,.17],true,.13);
        torus(page,.26,.008,0xba9360,[0,.24,.17],true,.13);
        for(let k=0;k<8;k++){
          const a=k*Math.PI/4;
          strip(page,[v(0,.244,.17),v(.34*Math.cos(a),.244,.17+.34*Math.sin(a))],0x996d48,.63);
        }
      }else for(let j=0;j<6;j++)strip(page,[v(-.53,.24,-.1+j*.13),v(.53-(j===5?.29:0),.24,-.1+j*.13)],0x8b7351,.52);
      group.add(page);
    }
    cylinder(group,.038,.038,2.16,oldGold,[0,.109,0]).rotation.x=Math.PI/2;
    group.position.set(...p);
    group.rotation.y=-.19;
    parent.add(group);
    return group;
  }
  function compass(parent,p){
    const group=new T.Group();
    cylinder(group,.35,.34,.092,gems.gold,[0,.047,0],{metal:.7,rough:.24});
    cylinder(group,.29,.29,.009,0xe5d4a7,[0,.099,0],{rough:.7});
    torus(group,.295,.025,0xd2ab68,[0,.106,0],true,.77);
    torus(group,.223,.006,0x8b733d,[0,.109,0],true,.22);
    const marks=[];
    for(let k=0;k<24;k++){
      const a=k*Math.PI/12,r=k%6===0?.177:.195;
      marks.push([v(r*Math.cos(a),.111,r*Math.sin(a)),v(.222*Math.cos(a),.111,.222*Math.sin(a))]);
    }
    marks.forEach(p=>strip(group,p,0x715e36));
    const needle=new T.Shape();
    needle.moveTo(0,.177);needle.lineTo(-.031,0);needle.lineTo(0,-.047);needle.lineTo(.031,0);needle.closePath();
    const north=mesh(new T.ShapeGeometry(needle),material(0x9d3041,.39,.22),group,0,.121,0);
    north.rotation.x=-Math.PI/2;
    const south=mesh(new T.ShapeGeometry(needle),material(0x50635b,.58,.17),group,0,.122,0);
    south.rotation.set(-Math.PI/2,0,Math.PI);
    cylinder(group,.037,.037,.013,0xa07a40,[0,.127,0],{metal:.5});
    group.position.set(...p);
    parent.add(group);
  }
  function sprig(parent,p,rotation,scale=1){
    const out=new T.Group();
    const green=material(0x395540,.83), greenTip=material(0x5c684c,.86);
    tube(out,[v(-.6,.024,0),v(0,.07,.01),v(.61,.115,.02)],.015,0x59432a,{tubular:19,radial:5});
    for(let i=0;i<24;i++){
      const x=-.57+i*.05;
      for(const sign of [-1,1]){
        const shape=new T.Shape();
        shape.moveTo(x,.035);shape.quadraticCurveTo(x+.095,sign*.12,x+.19,sign*(.23+(i%4)*.012)*(1-i*.021));
        shape.quadraticCurveTo(x+.07,sign*.081,x,.035);
        const leaf=mesh(new T.ShapeGeometry(shape,4),i%3?green:greenTip,out,0,.054+i*.001,0);
        leaf.rotation.x=-Math.PI/2;
        leaf.material.side=T.DoubleSide;
      }
    }
    const berry=material(0x9a3345,.46);
    [[-.17,.09,.12],[-.22,.095,.19],[-.11,.074,.16]].forEach(([x,y,z])=>{
      tube(out,[v(x,.034,.025),v(x+.025,.06,z*.6),v(x,y,z)],.009,0x615735,{tubular:8,radial:5});
      mesh(new T.SphereGeometry(.041,18,12),berry,out,x,y,z);
    });
    out.rotation.y=rotation;out.position.set(...p);out.scale.setScalar(scale);parent.add(out);
  }
  function tableCloth(parent){
    const geom=new T.BufferGeometry(), pts=[], uv=[], ix=[], N=52, M=36;
    for(let j=0;j<=M;j++)for(let i=0;i<=N;i++){
      const s=i/N,t=j/M,x=1.45+(s-.5)*5.1;
      const front=t>.82, q=(t-.82)/.18;
      const y=front?.025-(q*q)*1.15:.038+(Math.sin(s*13*Math.PI)*.018)*(s**5);
      const z=front?3.09+Math.sin(q*Math.PI/2)*.26+(Math.sin(s*15*Math.PI)*.12)*q:-2.9+(t/.82)*5.99;
      pts.push(x,y+(front?Math.sin(s*14*Math.PI)*.035*q:0),z);
      uv.push(s,t);
      if(i<N&&j<M){const k=j*(N+1)+i;ix.push(k,k+1,k+N+1,k+1,k+N+2,k+N+1);}
    }
    geom.setAttribute("position",new T.Float32BufferAttribute(pts,3));geom.setAttribute("uv",new T.Float32BufferAttribute(uv,2));
    geom.setIndex(ix);geom.computeVertexNormals();
    mesh(geom,material(0x742a44,.93,0,{side:T.DoubleSide}),parent);
  }
  function plinth(parent,color,p,r=1.25,h=.3){
    cylinder(parent,r,r*1.033,h,color,p);
    torus(parent,r*.93,.021,0xbc995d,[p[0],p[1]-h/2+.035,p[2]],true,.48);
  }
  function objectHint(id,label,country){
    return {kind:"dessert",id,tip:`${label} · ${country}`};
  }
  function intro(){
    const scene=environments("welcome");
    const wood=woodMaterial(), forest=material(0x234035,.84), trim=material(0x9e794e,.41,.62);
    block(scene,40,.35,29,0x1d2722,[0,-2.8,0]);
    block(scene,38,16,.35,forest,[0,5,-6.25]);
    for(let x=-19;x<=19;x+=3.9){
      block(scene,.055,12,.045,0x53664f,[x,4,-6.04]);
      block(scene,.021,12,.05,0x9e7b50,[x+.09,4,-6.04]);
    }
    const frame=new T.Group();
    const windowBack=material(0x3f6565,.9,0,{emissive:0x294442,emissiveIntensity:.27});
    block(frame,3.6,5,.11,windowBack,[0,0,0]);
    for(const x of [-1.82,0,1.82])block(frame,.105,5.12,.17,trim,[x,0,.11]);
    for(const y of [-2.54,-.98,.67,2.54])block(frame,3.74,.105,.17,trim,[0,y,.11]);
    block(frame,3.94,.13,.28,wood,[0,-2.67,.13]);
    frame.position.set(2.3,3.4,-5.97);scene.add(frame);
    for(const x of [-6.7,6.35]){
      const column=cylinder(scene,.14,.20,5.9,0x696848,[x,1.25,-4.6],{metal:.42});
      cylinder(scene,.32,.36,.14,gems.gold,[x,-1.64,-4.6],{metal:.58});
      torus(scene,.18,.032,gems.gold,[x,3.95,-4.6],true,.66);
      column.receiveShadow=true;
    }
    roundBlock(scene,13.6,.50,7.1,.12,wood,[0,-.285,0],{bevel:.048});
    block(scene,13.7,.031,7.18,trim,[0,-.398,0]);
    for(const x of [-5.9,5.9])for(const z of [-2.9,2.9]){
      cylinder(scene,.21,.14,2.30,wood,[x,-1.52,z],{segments:8});
      cylinder(scene,.144,.18,.17,gems.gold,[x,-2.56,z],{metal:.68});
    }
    tableCloth(scene);
    book(scene,[-.62,0,2.0]);
    compass(scene,[1.17,.014,2.49]);
    sprig(scene,[2.51,.039,2.76],.42,1.45);
    sprig(scene,[-2.04,.012,2.87],-.64,1.15);
    sprig(scene,[1.55,.037,-1.32],-.64,.95);
    plinth(scene,0x263d34,[1.85,.257,-.04],1.64,.41);
    dish(scene,"log",[1.85,.473,-.04],1.33,{plate:true,rotation:.14}).userData.hit=objectHint("log","圣诞树桩蛋糕","法国");
    plinth(scene,0x5c4433,[4.30,.155,.53],1.07,.22);
    dish(scene,"brulee",[4.30,.28,.53],.91,{plate:true,rotation:-.18}).userData.hit=objectHint("brulee","焦糖布丁","法国");
    dish(scene,"macaron",[-.95,.012,-.15],.76,{plate:true,rotation:.38}).userData.hit=objectHint("macaron","马卡龙","法国食谱版本");
    dish(scene,"strawberry-cake",[.12,.04,-1.97],.94,{plate:true,rotation:.37}).userData.hit=objectHint("strawberry-cake","草莓蛋糕","日本式版本");
    dish(scene,"gingerbread",[3.73,.041,2.36],.52,{rotation:.2}).userData.hit=objectHint("gingerbread","姜饼","节庆食谱");
    const cup=Models()?.plate(.52);
    if(cup){cup.position.set(-2.35,.015,.81);scene.add(cup);}
    const globe=window.AtlasGlobe?.create({radius:1.18,stand:true,resolution:1024});
    if(globe){
      globe.root.position.set(3.75,1.772,-2.29);
      globe.root.userData.hit={kind:"prologueGlobe",tip:"古董地球仪 · 世界探索入口"};
      scene.add(globe.root);
    }
    let globeActive=true,transition=null;
    const spec={scene,position:v(6.1,5.92,12.75),target:v(.90,.96,-.15),min:3.4,max:19,maxPhi:1.46,allowPan:false,
      userMove(){globeActive=false;},
      parallax(){return globeActive&&!transition;},
      reset(){globeActive=true;transition=null;},
      update(dt){
        if(transition){
          transition.step=Math.min(1,transition.step+dt*1.1);
          scene.fog.density=lerp(.023,.043,transition.step);
        }
        if(globe&&globeActive&&!slowMotion()){
          globe.root.rotation.y+=dt*.089;
          return true;
        }
        return transition&&transition.step<1;
      },
      globe,
      begin(runtime,complete){
        if(!globe){complete();return;}
        globeActive=false;transition={step:0};
        globe.setGrid(true);
        globe.sync({rows:D,country:"",flavor:""});
        const target=globe.root.position.clone();
        const end=target.clone().add(v(.43,1.19,3.60));
        runtime.focus(target,end,1250,complete);
      },
      focus(hit,runtime){
        if(hit.kind==="prologueGlobe"){
          globeActive=false;
          const focus=globe.root.position.clone();
          runtime.focus(focus,focus.clone().add(v(.80,1.35,4.35)),630);
        }else if(hit.node){
          globeActive=false;
          const focus=hit.node.position.clone().add(v(0,.46,0));
          runtime.focus(focus,focus.clone().add(v(1.65,1.86,3.64)),560);
        }
      },
      dispose(){globe?.dispose?.();}
    };
    return spec;
  }
  function geography(ui){
    const scene=environments("atlas",{floor:0x638b79,fill:0xf3e6cf,key:0xffe4bd,power:2.55});
    const floor=woodMaterial("#2e4541");
    const room=new T.Group();scene.add(room);
    roundBlock(room,18,.3,12,.18,floor,[0,-.25,0],{bevel:.035});
    block(room,25,10,.24,0x224242,[0,3.9,-6.3]);
    const trim=material(0x8b805c,.48,.45);
    for(let i=-9;i<=9;i+=2){
      block(room,.019,8,.033,trim,[i,3.3,-6.15]);
    }
    const radius=2.18, tabletop=-.066;
    const globe=window.AtlasGlobe?.create({radius,stand:true,resolution:2048,reduceMotion:slowMotion()});
    if(!globe)throw Error("地球仪模块未加载");
    globe.root.position.set(1.54,tabletop+radius*1.5,-.08);
    scene.add(globe.root);
    const folio=window.AtlasGlobe?.createFolio({width:5.35});
    if(folio){
      const inset=new T.Group();
      inset.position.set(-3.52,.03,1.43);
      inset.rotation.y=.18;
      roundBlock(inset,5.53,.158,3.17,.098,0x3e2c31,[0,-.06,0],{bevel:.045,rough:.63});
      block(inset,.112,.075,3.02,0x96724e,[0,.024,0],.5,.42);
      folio.root.rotation.x=.15;
      folio.root.position.set(0,.253,.01);
      scene.add(folio.root);
      inset.add(folio.root);
      scene.add(inset);
      const lowerSupport=roundBlock(scene,5.09,.084,.176,.033,0x936745,[-3.50,.015,2.84],{bevel:.022,rough:.67});
      lowerSupport.rotation.y=.18;
    }
    book(scene,[-4.35,-.08,-2.25]).scale.setScalar(.66);
    compass(scene,[-3.20,-.088,-2.38]);
    let currentOpen=ui.folio?1:0;
    let aimOpen=currentOpen;
    let lastCountry=null;
    let lastMode=null;
    const spec={scene,position:v(6.55,6.0,13.55),target:v(.35,2.07,.3),min:3.2,max:23,maxPhi:1.54,
      globe,folio,
      update(dt){
        const diff=aimOpen-currentOpen;
        if(Math.abs(diff)>.002){
          currentOpen=slowMotion()?aimOpen:currentOpen+diff*Math.min(1,dt*9);
          folio?.setOpen?.(currentOpen);
          return true;
        }
        return Boolean(globe.update?.(dt));
      },
      pick(hit){return globe.pick(hit)||folio?.pick(hit);},
      sync(rows,runtime,opt){
        const f=state.filters, flavor=state.inspect&&f.flavors.includes(state.inspect)?state.inspect:f.flavors.at(-1)||"";
        globe.sync({rows,country:f.country,flavor});
        folio?.sync({rows,country:f.country,flavor});
        globe.setGrid(ui.grid);
        aimOpen=ui.folio?1:0;
        if(slowMotion()){currentOpen=aimOpen;folio?.setOpen?.(currentOpen);}
        if(opt!=="attach"&&f.country&&lastCountry!==f.country)this.locate(f.country,runtime);
        if(lastMode!==ui.atlasFocus&&opt!=="attach"){
          if(ui.atlasFocus==="folio"&&folio){
            const target=folio.root.getWorldPosition(v()).add(v(0,.01,0));
            runtime.focus(target,target.clone().add(v(.03,5.85,4.15)),630);
          }else if(ui.atlasFocus==="globe"){
            const target=globe.root.position.clone();
            runtime.focus(target,target.clone().add(v(3.2,2.3,6.6)),620);
          }
          else if(ui.atlasFocus==="overview")runtime.reset();
        }
        if(opt==="attach"&&f.country)this.locate(f.country,runtime,0);
        lastCountry=f.country;lastMode=ui.atlasFocus;
      },
      locate(code,runtime,duration=690){
        const point=globe.locateCountry(code);
        if(!point)return;
        globe.root.updateMatrixWorld(true);
        const center=globe.root.position.clone();
        const world=globe.root.localToWorld(point.clone());
        const direction=world.sub(center).normalize();
        if(direction.y<-.36)direction.y=-.36;
        direction.normalize();
        const target=center.clone();
        runtime.focus(target,center.clone().addScaledVector(direction,6.1).add(v(0,.38,0)),duration);
      },
      enterFromIntro(runtime){
        const target=globe.root.position.clone();
        runtime.focus(target,target.clone().add(v(.60,1.54,5.38)),0);
        runtime.focus(this.target,this.position,790);
      },
      dispose(){globe.dispose?.();folio?.dispose?.();}
    };
    folio?.setOpen?.(currentOpen);
    return spec;
  }
  function rigLayout(entries,link,spread){
    const n=entries.length, s=spread;
    const nodes=entries.map((id,i)=>{
      const a=i*2.39996323, z=(2*i+1)/Math.max(1,n)-1, r=Math.sqrt(1-z*z);
      const pos=v(Math.cos(a)*r*s*.71,z*s*.44,Math.sin(a)*r*s*.73);
      return {id,pos,initial:pos.clone()};
    });
    const rel=entries.map((a,i)=>entries.slice(i+1).map(b=>link(a,b)));
    let dif=v();
    for(let loop=0;loop<105;loop++){
      const gain=1-loop/110;
      for(let i=0;i<n;i++)for(let j=i+1;j<n;j++){
        const a=nodes[i].pos,b=nodes[j].pos,q=rel[i][j-i-1];
        dif.subVectors(b,a);
        const d=Math.max(.015,dif.length());
        if(d<.02)dif.set(.02,0,0);
        const rest=lerp(s*.76,s*.17,Math.min(1,q));
        const spring=q>0?(d-rest)*.012*q:0;
        const nearest=s*.15;
        const repel=d<nearest?(nearest-d)*.33:Math.min(.19,s*.22/(d*d));
        dif.multiplyScalar((spring-repel)*gain/d);
        a.add(dif);b.sub(dif);
      }
      for(const n of nodes){
        n.pos.multiplyScalar(.9965);
        n.pos.lerp(n.initial,.003);
      }
    }
    return new Map(nodes.map(n=>[n.id,n.pos]));
  }
  function positionLabel(parent,label,pos,style={}){
    return textCard(parent,label,{x:pos.x,y:pos.y,z:pos.z,...style});
  }
  function artifact(d){
    const scene=environments("welcome",{fog:0x26342d,power:3.35,fill:0xf4e4ca,floor:0x567560});
    roundBlock(scene,14,.18,14,.24,woodMaterial("#3e342c"),[0,-.329,0],{bevel:.028});
    plinth(scene,0x384b3d,[0,-.111,0],1.68,.236);
    const group=dish(scene,d.id,[0,.022,0],1.17,{plate:true,family:d.family,detail:"high",rotation:.22});
    return {scene,position:v(2.20,2.45,5.25),target:v(0,.36,0),min:2.8,max:11,maxPhi:1.51,allowPan:false,
      rotate(){group.rotation.y+=.54;}
    };
  }
  window.AtlasStageKit={T,v,material,mesh,environments,roundBlock,block,cylinder,strip,tube,torus,dish,textCard,woodMaterial,plinth,rigLayout,positionLabel,gems};
  window.AtlasScenes={intro,geography,artifact};
})();
