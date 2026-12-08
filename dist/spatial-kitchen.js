(() => {
  "use strict";
  const K=window.AtlasStageKit;
  if(!K)return;
  const {T,v,mesh,material,environments,roundBlock,block,cylinder,strip,tube,torus,dish,textCard,woodMaterial,plinth}=K;
  const tools={
    fridge:["冰箱","noFridge"],microwave:["微波炉","noMicrowave"],kettle:["电热水壶","noKettle"]
  };
  function stamp(group,tool){
    group.userData.hit={kind:"tool",id:tool,tip:`${tools[tool][0]} · 切换设备可用条件`};
  }
  function container(parent,r,base,depth,color,p){
    const points=[];
    points.push(new T.Vector2(0,0),new T.Vector2(base*.9,0),new T.Vector2(base,.04));
    for(let i=1;i<=16;i++){
      const t=i/16;
      points.push(new T.Vector2(base+(r-base)*(t**.65),.04+t*depth));
    }
    points.push(new T.Vector2(r-.030,depth+.042));
    for(let i=15;i>=0;i--){
      const t=i/16;
      points.push(new T.Vector2(base-.045+(r-base)*(t**.69),.071+t*depth));
    }
    points.push(new T.Vector2(0,.071));
    return mesh(new T.LatheGeometry(points,60),material(color,.29,.025),parent,...p);
  }
  function fridge(scene){
    const group=new T.Group();scene.add(group);
    group.position.set(-4.72,-1.85,-1.92);
    const sage=material(0x7b9a76,.35,.09), cream=material(0xe5d3ad,.40,.12);
    roundBlock(group,1.76,4.03,1.52,.18,sage,[0,2.05,0],{bevel:.082});
    roundBlock(group,1.51,1.57,.034,.11,0x334a43,[0,3.19,.829],{bevel:.025,rough:.70});
    roundBlock(group,1.5,2.20,.039,.11,0x425648,[0,1.28,.829],{bevel:.032,rough:.65});
    for(const y of [.73,1.38,1.93,2.83,3.39])roundBlock(group,1.31,.026,.35,.013,0xcdb58d,[0,y,.836],{bevel:.014});
    const door=new T.Group();door.position.set(-.819,0,.84);group.add(door);
    roundBlock(door,1.61,1.51,.075,.16,sage,[.818,3.20,.042],{bevel:.061});
    roundBlock(door,1.61,2.155,.075,.16,sage,[.818,1.278,.042],{bevel:.061});
    for(const y of [1.91,2.84]){
      const handle=roundBlock(door,.12,.49,.115,.050,cream,[1.40,y,.177],{bevel:.023,rough:.28,metal:.22});
      handle.receiveShadow=false;
    }
    for(const x of [-.59,.59])for(const z of [-.51,.51])cylinder(group,.087,.10,.12,0x483e36,[x,.006,z]);
    let shown=0;
    stamp(group,"fridge");
    return {group,flag:()=>{
      const value=state.filters.noFridge;
      door.rotation.y=shown=-T.MathUtils.lerp(-shown,value?0:.29,slowMotion()?1:.24);
      sage.color.set(value?0x849182:0x7b9a76);
      return Math.abs(shown-(value?0:-.29))>.002;
    }};
  }
  function microwave(scene){
    const group=new T.Group();scene.add(group);
    group.position.set(-2.57,.012,-1.22);
    const shell=material(0x617f72,.42,.14), night=material(0x263431,.31,.20);
    roundBlock(group,2.02,1.16,1.37,.10,shell,[0,.65,0],{bevel:.05});
    roundBlock(group,1.49,.91,.06,.085,0xa9a17e,[-.224,.65,.743],{bevel:.04});
    roundBlock(group,1.36,.77,.096,.072,night,[-.224,.65,.803],{bevel:.031});
    roundBlock(group,1.12,.58,.018,.052,0x48564f,[-.254,.65,.880],{bevel:.016,rough:.20,metal:.34});
    for(let i=-4;i<=4;i++)strip(group,[v(-.77,.64+i*.047,.901),v(.24,.64+i*.047,.901)],0x182522,.55);
    roundBlock(group,.054,.61,.11,.018,0xc2a777,[.405,.65,.928],{bevel:.017,rough:.32,metal:.43});
    const lcd=roundBlock(group,.23,.13,.034,.027,material(0x35584e,.44,.15,{emissive:0x3f7d68,emissiveIntensity:.4}),[.742,.97,.752],{bevel:.015});
    for(const y of [.72,.43]){
      const knob=cylinder(group,.095,.099,.058,0xd6bb86,[.742,y,.786],{metal:.47,rough:.34});
      knob.rotation.x=Math.PI/2;
    }
    for(const x of [-.66,.66])for(const z of [-.48,.48])cylinder(group,.10,.11,.13,0x374b43,[x,.059,z],{segments:20});
    stamp(group,"microwave");
    return {group,flag:()=>{
      lcd.material.emissiveIntensity=state.filters.noMicrowave?.036:.52;
      shell.color.set(state.filters.noMicrowave?0x6f8074:0x617f72);
      return false;
    }};
  }
  function kettle(scene){
    const group=new T.Group();scene.add(group);
    group.position.set(3.68,.011,-1.23);
    const ceramic=material(0xd9cf9d,.29,.045), alloy=material(0xb69a68,.31,.55);
    const profile=[[0,.06],[.38,.06],[.46,.16],[.50,.32],[.48,.54],[.44,.70],[.39,.81],[.31,.88],[.29,.929],[.31,.96],[.29,.978],[0,.98]].map(p=>new T.Vector2(...p));
    mesh(new T.LatheGeometry(profile,64),ceramic,group);
    cylinder(group,.47,.52,.09,0x494b39,[0,.05,0]);
    torus(group,.448,.026,0xb39861,[0,.12,0],true,.54);
    torus(group,.33,.015,0xa88658,[0,.877,0],true,.50);
    const lid=cylinder(group,.055,.07,.07,alloy,[0,1.016,0],{segments:35});
    lid.castShadow=true;
    const handle=tube(group,[v(.35,.78,0),v(.66,.82,0),v(.80,.60,0),v(.71,.29,0),v(.46,.22,0)],.072,0x405248,{tubular:32,radial:12});
    handle.material.roughness=.43;
    tube(group,[v(-.41,.49,0),v(-.58,.56,0),v(-.68,.73,0),v(-.76,.84,0)],.106,ceramic,{tubular:32,radial:17});
    torus(group,.087,.017,0x9b8958,[-.766,.852,0],true,.44).rotation.set(.32,0,-.70);
    const status=mesh(new T.SphereGeometry(.027,18,12),material(0xa16e4b,.39,.02,{emissive:0xa56e39,emissiveIntensity:.42}),group,.29,.124,.374);
    stamp(group,"kettle");
    return {group,flag:()=>{
      status.material.emissiveIntensity=state.filters.noKettle?.03:.70;
      ceramic.color.set(state.filters.noKettle?0xbfb69d:0xdcd0a0);
      return false;
    }};
  }
  function ingredient(scene,label,tone,px,pz,flavor){
    const group=new T.Group();scene.add(group);
    group.position.set(px,.012,pz);
    const glass=material(0xeee3ba,.36,.04,{transparent:true,opacity:.46,depthWrite:false});
    cylinder(group,.29,.28,.38,glass,[0,.205,0],{segments:38});
    const color=typeof tone==="number"?tone:new T.Color(tone);
    cylinder(group,.233,.228,.24,color instanceof T.Color?material(color,.80):tone,[0,.169,0],{segments:38,rough:.81});
    cylinder(group,.308,.30,.055,0x7d5e43,[0,.414,0],{segments:38,metal:.12,rough:.57});
    textCard(group,label,{x:0,y:.21,z:.291,width:.50,height:.142,paper:"#eee1b8",ink:"#493c33",border:"#695843",font:"bold 63px 'Microsoft YaHei'"});
    if(flavor)group.userData.hit={kind:"flavor",id:flavor,tip:`${label} · 筛选${flavor}风味`};
    return group;
  }
  function utensils(scene){
    const mixing=container(scene,.78,.30,.42,0xcdca9d,[-1.05,.015,.64]);
    mixing.rotation.y=.36;
    const spoon=new T.Group();scene.add(spoon);
    spoon.position.set(-.21,.028,1.5);spoon.rotation.y=.43;
    tube(spoon,[v(-.6,.028,0),v(-.21,.024,0),v(.04,.038,0),v(.20,.057,0)],.042,0xb78d55,{tubular:26,radial:9});
    mesh(new T.SphereGeometry(.20,24,15),material(0xb98e58,.54,.10),spoon,.31,.061,0).scale.set(1.22,.23,.69);
    container(scene,.415,.29,.66,0xbdd2bd,[2.42,.018,.47]);
    tube(scene,[v(2.76,.54,.50),v(3.02,.55,.50),v(3.13,.36,.50),v(2.78,.26,.50)],.047,0x92aa9c,{tubular:25,radial:10});
    for(let i=0;i<4;i++)strip(scene,[v(2.19,.24+i*.09,.736),v(2.39,.24+i*.09,.746)],0x674e48,.84);
    const cup=container(scene,.27,.21,.31,0xbb705a,[3.10,.016,.97]);
    cup.rotation.y=.23;
    tube(scene,[v(3.33,.26,.96),v(3.47,.31,.96),v(3.55,.20,.96),v(3.35,.13,.96)],.043,0xbb705a,{tubular:20,radial:10});
    const plate=window.AtlasModels?.plate(.74);
    if(plate){plate.position.set(3.83,.014,.48);scene.add(plate);}
    const board=roundBlock(scene,2.3,.093,1.65,.047,woodMaterial("#926b4f"),[.62,.052,.95],{bevel:.023,rough:.65});
    torus(scene,.12,.017,0x745b42,[1.59,.104,1.52],true,.03);
    return board;
  }
  function kitchen(ui,rows){
    const scene=environments("recipes");
    const pale=material(0xded8ba,.88), tile=material(0xd7d0b3,.64);
    const wood=woodMaterial("#785337");
    block(scene,24,.31,20,0xb49977,[0,-2.05,0]);
    block(scene,12.5,5.3,.19,pale,[.18,.78,-3.28]);
    const grout=material(0xb2a48f,.94);
    block(scene,11.9,2.22,.06,grout,[.19,1.39,-3.173]);
    for(let row=0;row<5;row++)for(let i=0;i<19;i++){
      const x=-5.6+i*.61+(row%2?.285:0), y=.55+row*.39;
      block(scene,.594,.373,.046,tile,[x,y,-3.131]);
    }
    roundBlock(scene,9.35,.23,4.45,.09,wood,[.94,-.145,-.17],{bevel:.045});
    const shelf=roundBlock(scene,8.72,.17,1.13,.052,wood,[.80,2.77,-2.6],{bevel:.026});
    shelf.castShadow=true;
    const body=material(0xa55946,.55);
    for(let i=0;i<4;i++){
      const x=-2.48+i*2.28;
      roundBlock(scene,2.22,1.55,.23,.066,body,[x,-.995,1.944],{bevel:.024});
      const raised=material(0xb9755d,.59);
      roundBlock(scene,1.93,1.26,.027,.052,raised,[x,-.982,2.083],{bevel:.026});
      roundBlock(scene,.484,.065,.09,.026,0xb89768,[x,-.51,2.143],{bevel:.024,rough:.35,metal:.52});
    }
    block(scene,9.2,1.71,4.3,0x734838,[.95,-1.06,-.19]);
    roundBlock(scene,9.18,.16,.15,.023,0x734d3c,[.95,-1.79,2.01],{bevel:.026});
    for(const x of [-2.64,1.81,4.25]){
      roundBlock(scene,.35,.88,.30,.062,wood,[x,2.41,-2.91],{bevel:.021});
    }
    textCard(scene,"SWEET ATLAS  /  TEST KITCHEN",{x:.63,y:3.53,z:-3.06,width:4.1,height:.47,paper:"#745048",border:"#d3b58c",ink:"#fff0c7",font:"bold 43px Georgia"});
    const A=fridge(scene),B=microwave(scene),C=kettle(scene);
    utensils(scene);
    ingredient(scene,"可可",0x8b5648,.10,-1.45,"可可");
    ingredient(scene,"抹茶",0x79995d,.75,-1.66,"抹茶");
    ingredient(scene,"肉桂",0x9c6d4b,1.39,-1.63,"肉桂");
    ingredient(scene,"燕麦",0xaf8d63,2.00,-1.50,"燕麦");
    for(let i=0;i<6;i++){
      const colors=[0x92aa83,0xa97655,0xd9b48a,0xc59868,0xaab58e,0x954f44];
      container(scene,.275,.21,.35,colors[i],[-2.87+i*1.22,2.875,-2.57]);
    }
    const recipeStage=new T.Group();scene.add(recipeStage);
    recipeStage.position.set(.64,.13,.95);
    let activeRecipe=null,index=-1, entering=false, changes=false, previousFlag="";
    const spec={scene,position:v(6.12,5.6,12.3),target:v(.05,.57,-.38),min:3.1,max:19,maxPhi:1.49,
      update(){
        if(entering){
          recipeStage.scale.lerp(v(1,1,1),slowMotion()?1:.19);
          entering=recipeStage.scale.x<.998;
        }
        let changing=entering||changes;
        for(const item of [A,B,C])changing=item.flag()||changing;
        changes=false;
        return changing;
      },
      sync(filtered,runtime,opt){
        const availability=[state.filters.noFridge,state.filters.noMicrowave,state.filters.noKettle].join();
        if(availability!==previousFlag)changes=true;
        previousFlag=availability;
        const id=ui.recipeId;
        if(id!==activeRecipe||ui.step!==index){
          for(const item of [...recipeStage.children]){
            item.removeFromParent();
            window.Atlas3DEngine.disposeScene(item);
          }
          const d=dict[id];
          activeRecipe=id;
          index=ui.step;
          if(d){
            const terminal=index>=d.steps.length;
            if(terminal){
              const obj=dish(recipeStage,d.id,[0,.013,0],.88,{detail:"high",family:d.family,plate:true,rotation:.25});
              obj.userData.hit={kind:"dessert",id:d.id,tip:d.name};
            }else{
              const hints=d.flavors.slice(0,Math.min(3,index+1));
              hints.forEach((f,i)=>{
                const x=(i-(hints.length-1)/2)*.53;
                ingredient(recipeStage,f,GROUPS[FLAVORS[f]][0],x,-.15,f);
              });
              container(recipeStage,.40,.22,.23,0xddd2a0,[0,.012,.42]);
            }
            entering=true;
            recipeStage.scale.setScalar(slowMotion()?1:.84);
            if(opt!=="attach"&&index===0)runtime.focus(v(.60,.43,.81),v(3.9,4.0,5.86),620);
          }
        }
        if(!filtered.length)recipeStage.visible=false;
        else recipeStage.visible=true;
      },
      rotate(_,direction,runtime){
        recipeStage.rotation.y+=direction*.4;runtime.invalidate(true);
      }
    };
    return spec;
  }
  window.AtlasScenes.kitchen=kitchen;
  window.AtlasScenes.kitchenTools=tools;
})();
