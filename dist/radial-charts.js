(() => {
  "use strict";
  const familyColors=["#E34732","#288B9D","#F6B84B"];
  const canonical={
    "糖":/(?:^|[^红黑棕椰])(?:白砂糖|细砂糖|砂糖|白糖|糖粉|蔗糖)|^糖$/,
    "鸡蛋":/鸡蛋|蛋黄|蛋白|全蛋|^蛋$/,
    "小麦面粉":/小麦粉|面粉|高筋粉|低筋粉|中筋粉/,
    "黄油":/黄油|无盐奶油/,
    "淡奶油":/淡奶油|鲜奶油|打发奶油/,
    "牛奶":/牛奶|全脂奶|鲜奶/,
    "巧克力":/巧克力/, "可可粉":/可可粉/,
    "香草":/香草|香荚兰/, "椰子":/椰奶|椰浆|椰蓉|椰丝|椰肉/,
    "炼乳":/炼乳/, "肉桂":/肉桂/, "糯米":/糯米/,
    "杏仁":/杏仁/, "核桃":/核桃/, "层酥面团":/酥皮|千层皮/,
    "柠檬":/柠檬/, "橙":/橙皮|橙汁|橙花|^橙$/, "蜂蜜":/蜂蜜/
  };
  const ingredientSets=new Map(D.map(d=>[d.id,new Set(d.ingredients.split(/[、，,；;]/).map(part=>{
    const name=part.trim().split(/\d|适量|少许|若干/)[0].replace(/^[（(]|[）)（(].*$/g,"").trim();
    if(!name||/^(或|另|加|表面|装饰|水$|盐$|冰$|熟$)/.test(name))return "";
    return Object.entries(canonical).find(([,pattern])=>pattern.test(name))?.[0]||name;
  }).filter(Boolean))]));
  function tally(rows,feature){
    const counts=new Map();
    for(const d of rows) for(const key of feature(d)) counts.set(key,(counts.get(key)||0)+1);
    return [...counts].sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0],"zh-CN"));
  }
  const ingredientRank=rows=>tally(rows,d=>ingredientSets.get(d.id));
  const kcal=d=>finite(d.nutrition?.kcalPer100g,0,1200);
  const score=d=>finite(d.rating?.score5,0,5);
  const votes=d=>finite(d.rating?.votes,1,Infinity);
  function finite(value,min,max){return Number.isFinite(value)&&value>=min&&value<=max ? value : null;}
  const ink=d=>CONT[d.continent]?.[0]||"#288B9D";
  const mean=items=>items.length?items.reduce((s,n)=>s+n,0)/items.length:0;
  const axis=(x,y,text,attrs="")=>`<text x="${x}" y="${y}" ${attrs}>${esc(text)}</text>`;
  const chart=(w,h,title,body)=>`<svg class="rd-plot" viewBox="0 0 ${w} ${h}" role="group" aria-label="${title}">${body}</svg>`;
  const detail=(d,tip)=>`data-action="detail" data-value="${d.id}" tabindex="0" role="button" aria-label="${esc(tip)}" data-tip="${esc(tip)}"`;
  const panel=(label,title,note,contents)=>`<section class="rd-study"><p class="rd-mini">${label}</p><h3>${title}</h3><p class="rd-study-note">${note}</p>${contents}</section>`;
  function ranking(records,{unit="款",maximum=Math.max(1,...records.map(r=>r.n)),className=""}={}){
    if(!records.length)return empty("当前筛选没有匹配样本。");
    return `<ol class="rd-ranking ${className}">${records.map(({name,n,id,action,fill})=>`<li>
      ${action?`<button type="button" data-action="${action}" data-value="${esc(id)}" title="${esc(name)}">`:"<div>"}
      <span>${esc(name)}</span><i style="--fill:${fill||"#BA2639"};--share:${n/maximum*100}%"></i><strong>${n} <small>${unit}</small></strong>
      ${action?"</button>":"</div>"}</li>`).join("")}</ol>`;
  }
  function ingredientCharts(rows){
    const ordered=ingredientRank(rows);
    const top=ordered.slice(0,10).map(([name])=>name);
    const values=CODES.map(name=>[name,rows.filter(d=>d.continent===name)]);
    const grid=top.length?`<div class="rd-table-scroll"><table class="rd-ing-heat"><thead><tr><th>大洲</th>${top.map(t=>`<th scope="col">${esc(t)}</th>`).join("")}</tr></thead><tbody>${values.map(([c,group])=>`<tr><th scope="row"><button data-action="cont" data-value="${c}">${c}</button></th>${top.map(name=>{
      const n=group.filter(d=>ingredientSets.get(d.id).has(name)).length;
      const share=group.length?n/group.length:0;
      return `<td style="--intensity:${share*100}%" title="${esc(name)}，${n} / ${group.length} 款">${group.length?pct(share):"—"}</td>`;
    }).join("")}</tr>`).join("")}</tbody></table></div>`:empty();
    const palette=["#BA2639","#E34732","#F68136","#F6B84B","#288B9D"];
    const stacks=values.map(([c,group])=>{
      const mentions=ingredientRank(group);
      const n=mentions.reduce((sum,[,count])=>sum+count,0);
      const lookup=new Map(mentions);
      const amounts=top.slice(0,5).map((name,i)=>({name,number:lookup.get(name)||0,color:palette[i]}));
      amounts.push({name:"其他原料",number:n-amounts.reduce((s,a)=>s+a.number,0),color:"#DCC897"});
      return `<div class="rd-stack-row"><span>${c}</span><div class="rd-stack">${n?amounts.filter(a=>a.number).map(a=>`<i title="${esc(a.name)} ${pct(a.number/n)}" style="width:${a.number/n*100}%;background:${a.color}"></i>`).join(""):""}</div><small>${n} 项</small></div>`;
    }).join("");
    return panel("01 / PREVALENCE","原料频率热力矩阵","每格为含该原料的甜品数除以该洲样本数，分母为零显示 —。",grid)+
      panel("02 / COMPOSITION","各洲原料构成","每洲将食谱的去重原料条目合计为 100%。一款可以贡献多种原料。",
        `<div class="rd-stacks">${stacks}</div><div class="rd-legend">${[...top.slice(0,5),"其他原料"].map((t,i)=>`<span><i style="--key:${t==="其他原料"?"#DCC897":palette[i]}"></i>${esc(t)}</span>`).join("")}</div>`)+
      panel("03 / INDEX","高频原料排行","同一种原料在同一款食谱中只计一次。近义原料名称按词表归并，未列出的名称保留原文。",
      ranking(ordered.slice(0,12).map(([name,n])=>({name,n}))));
  }
  function quantile(list,p){
    const i=(list.length-1)*p,lo=Math.floor(i),hi=Math.ceil(i);
    return list[lo]+(list[hi]-list[lo])*(i-lo);
  }
  function distribution(rows,measure,label,max,box){
    const X=value=>154+value/max*498;
    const ticks=Array.from({length:6},(_,i)=>i*max/5);
    const marks=CODES.map((name,i)=>{
      const y=49+i*48,fill=CONT[name][0];
      const nums=rows.filter(d=>d.continent===name).map(measure).filter(v=>v!==null).sort((a,b)=>a-b);
      const base=axis(8,y+4,`${name}   n=${nums.length}`);
      if(!nums.length)return base+axis(158,y+4,"—");
      if(box){
        const [a,q1,q2,q3,b]=[nums[0],...([.25,.5,.75].map(p=>quantile(nums,p))),nums.at(-1)];
        return base+`<g stroke="${fill}" stroke-width="2" aria-label="${name} 中位数 ${q2}"><title>${name}：最小 ${a}，Q1 ${q1}，中位数 ${q2}，Q3 ${q3}，最大 ${b}</title><path d="M${X(a)} ${y}H${X(b)} M${X(a)} ${y-7}v14 M${X(b)} ${y-7}v14"/><rect x="${X(q1)}" y="${y-12}" width="${Math.max(1,X(q3)-X(q1))}" height="24" fill="${fill}" fill-opacity=".24"/><path d="M${X(q2)} ${y-12}v24"/></g>`;
      }
      if(nums.length<3)return base+nums.map(n=>`<circle cx="${X(n)}" cy="${y}" r="4" fill="${fill}"/>`).join("");
      const width=max/11;
      const curve=Array.from({length:45},(_,j)=>{
        const v=j*max/44, density=mean(nums.map(n=>Math.exp(-.5*((n-v)/width)**2)));
        return [X(v),density];
      });
      const peak=Math.max(...curve.map(p=>p[1]),.001);
      return base+`<path d="M${curve.map(([x,z])=>[x,y-z/peak*18].join(",")).join("L")}L${curve.slice().reverse().map(([x,z])=>[x,y+z/peak*18].join(",")).join("L")}Z" fill="${fill}" fill-opacity=".4" stroke="${fill}"/>`;
    }).join("");
    return chart(688,361,label,ticks.map(v=>`<path class="rd-gridline" d="M${X(v)} 23V320"/>${axis(X(v),339,Number(v.toFixed(1)),'text-anchor="middle"')}`).join("")+marks+axis(652,356,label,'text-anchor="end"'));
  }
  function scatterMetric(rows,x,y,{labelX,labelY,maxX,maxY,size,fit=false}){
    const X=v=>65+v/maxX*561,Y=v=>245-v/maxY*218;
    const data=rows.map(d=>({d,x:x(d),y:y(d),size:size?.(d)??null})).filter(p=>p.x!==null&&p.y!==null&&(!size||p.size!==null));
    if(!data.length)return empty("当前样本无所需字段，无法绘图。");
    const axes=Array.from({length:6},(_,i)=>{
      const vx=i*maxX/5,vy=i*maxY/5;
      return `<path class="rd-gridline" d="M${X(vx)} 27V245 M65 ${Y(vy)}H626"/>${axis(X(vx),264,Number(vx.toFixed(1)),'text-anchor="middle"')}${axis(54,Y(vy)+4,Number(vy.toFixed(1)),'text-anchor="end"')}`;
    }).join("");
    const nMax=Math.max(1,...data.map(p=>p.size||0));
    const marks=data.map(({d,x,y,size})=>`<circle cx="${X(x)}" cy="${Y(y)}" r="${size?16*Math.sqrt(size/nMax):4.5}" fill="${ink(d)}" fill-opacity=".8" stroke="#F7F3EA" ${detail(d,`${d.name} · ${labelX} ${x} · ${labelY} ${y}${size?` · ${size} 人评价`:""}`)}/>`).join("");
    const mx=mean(data.map(p=>p.x)),my=mean(data.map(p=>p.y));
    const denom=data.reduce((s,p)=>s+(p.x-mx)**2,0);
    const slope=denom?data.reduce((s,p)=>s+(p.x-mx)*(p.y-my),0)/denom:0;
    const low=Math.min(...data.map(p=>p.x)),high=Math.max(...data.map(p=>p.x));
    const line=fit&&data.length>=3&&denom>0?`<path d="M${X(low)} ${Y(my+slope*(low-mx))}L${X(high)} ${Y(my+slope*(high-mx))}" stroke="#BA2639" stroke-width="2" clip-path="url(#rd-fit-limit)"/>`:"";
    return chart(654,300,`${labelX} × ${labelY}`,`<defs><clipPath id="rd-fit-limit"><rect x="65" y="27" width="561" height="218"/></clipPath></defs>`+axes+line+marks+axis(626,289,labelX,'text-anchor="end"')+axis(65,16,labelY));
  }
  function sweetnessCharts(rows,{includeSweetness=true,includePractice=true}={}){
    const valid=rows.filter(d=>kcal(d)!==null);
    const max=Math.max(100,Math.ceil(Math.max(0,...valid.map(kcal))/100)*100);
    return (includeSweetness?panel("01 / SWEETNESS","甜度分布 · 箱线与小提琴","箱线显示四分位数及最小、最大值。小提琴宽度表示组内密度，少于 3 款时显示原始点。甜度为 1–5 分的编辑标注。",
      `<div class="rd-pair">${distribution(rows,d=>d.sweet,"甜度 / 分",5,true)}${distribution(rows,d=>d.sweet,"甜度 / 分",5,false)}</div>`):"")+
      panel("02 / ENERGY","热量分布","热量字段按每 100 克标准化才参与分组。",valid.length?`<div class="rd-pair">${distribution(rows,kcal,"千卡 / 100g",max,true)}${distribution(rows,kcal,"千卡 / 100g",max,false)}</div>`:empty("档案尚无可比热量。"))+
      panel("03 / CORRELATION","甜度 × 热量","达到三条有变化的完整记录后显示最小二乘拟合线。甜度分数不可当作含糖量。",scatterMetric(rows,d=>d.sweet,kcal,{labelX:"甜度 / 分",labelY:"热量 / 千卡每 100g",maxX:5,maxY:max,fit:true}))+
      (includePractice?panel("04 / PRACTICE","甜度 × 制作难度","按大洲着色，支持框选。用于查看已有编辑评分的关系。",scatter(rows)):"");
  }
  function reviewCharts(rows){
    const valid=rows.filter(d=>score(d)!==null).sort((a,b)=>score(b)-score(a)||(votes(b)||0)-(votes(a)||0));
    const max=Math.max(100,Math.ceil(Math.max(0,...rows.map(d=>kcal(d)||0))/100)*100);
    return panel("01 / REVIEWS","甜品评分排行","只比较记录为同一 5 分量表的外部评分，编辑甜度与难度不参与。",valid.length?
      ranking(valid.slice(0,12).map(d=>({name:d.name,n:score(d),id:d.id,action:"detail",fill:ink(d)})),{unit:"/ 5",maximum:5}):empty("档案尚无可比较的用户评分。"))+
      panel("02 / POPULARITY","热量、评分与人气","横轴为每 100 克热量，纵轴为评分，气泡面积反映评价人数。只纳入三项字段齐全的记录。",scatterMetric(rows,kcal,score,{labelX:"热量 / 千卡每 100g",labelY:"评分 / 分",maxX:max,maxY:5,size:votes}));
  }

  const featureNames=ingredientRank(D).filter(([,n])=>n>=3).slice(0,18).map(([name])=>name);
  const flavorFeatures=Object.keys(FLAVORS).filter(f=>D.filter(d=>d.flavors.includes(f)).length>=3);
  const useEnergy=D.every(d=>kcal(d)!==null);
  const features=D.map(d=>[...featureNames.map(x=>Number(ingredientSets.get(d.id).has(x))),...flavorFeatures.map(f=>.62*Number(d.flavors.includes(f))),d.sweet/5,...(useEnergy?[kcal(d)/500]:[])]);
  const centers=features[0].map((_,i)=>mean(features.map(v=>v[i])));
  const centered=features.map(v=>v.map((x,i)=>x-centers[i]));
  const covariance=centers.map((_,i)=>centers.map((_,j)=>mean(centered.map(v=>v[i]*v[j]))));
  const dot=(a,b)=>a.reduce((sum,x,i)=>sum+x*b[i],0);
  function eigen(exclude){
    let v=centers.map((_,i)=>1+Math.cos(i*2.3));
    for(let i=0;i<90;i++){
      let step=covariance.map(row=>dot(row,v));
      if(exclude){const p=dot(step,exclude);step=step.map((x,j)=>x-p*exclude[j]);}
      const norm=Math.hypot(...step)||1;
      v=step.map(x=>x/norm);
    }
    return v;
  }
  const pc1=eigen(),pc2=eigen(pc1);
  const variance=covariance.reduce((a,row,i)=>a+row[i],0);
  const explained=[pc1,pc2].map(v=>dot(v,covariance.map(row=>dot(row,v)))/(variance||1));
  const coordinates=centered.map(v=>[dot(v,pc1),dot(v,pc2)]);
  const length=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
  let seeds=[coordinates[0]];
  while(seeds.length<3)seeds.push(coordinates.reduce((best,p)=>Math.min(...seeds.map(q=>length(p,q)))>Math.min(...seeds.map(q=>length(best,q)))?p:best));
  let groups=[];
  for(let i=0;i<30;i++){
    groups=coordinates.map(p=>seeds.reduce((best,q,j)=>length(p,q)<length(p,seeds[best])?j:best,0));
    seeds=seeds.map((s,k)=>{
      const points=coordinates.filter((_,j)=>groups[j]===k);
      return points.length?[mean(points.map(p=>p[0])),mean(points.map(p=>p[1]))]:s;
    });
  }
  const pcs=new Map(D.map((d,i)=>[d.id,{p:coordinates[i],group:groups[i]}]));
  function convexHull(points){
    const ordered=[...points].sort((a,b)=>a[0]-b[0]||a[1]-b[1]);
    const chain=seq=>{
      const out=[];
      for(const p of seq){
        while(out.length>1){
          const [a,b]=out.slice(-2);
          if((b[0]-a[0])*(p[1]-a[1])-(b[1]-a[1])*(p[0]-a[0])>0)break;
          out.pop();
        }
        out.push(p);
      }
      return out.slice(0,-1);
    };
    return [...chain(ordered),...chain([...ordered].reverse())];
  }
  function pcaPanel(rows){
    const extent=coordinates.reduce((acc,[x,y])=>[Math.max(acc[0],Math.abs(x)),Math.max(acc[1],Math.abs(y))],[.05,.05]);
    const positions=rows.map(d=>{
      const {p:[x,y],group}=pcs.get(d.id);
      return {d,x,y,group,u:345+250*x/extent[0],v:150-100*y/extent[1]};
    });
    const silhouettes=familyColors.map((color,group)=>{
      const samples=positions.filter(p=>p.group===group);
      if(!samples.length)return "";
      const points=convexHull(samples.map(p=>[p.u,p.v]));
      const x=mean(samples.map(p=>p.u)),y=mean(samples.map(p=>p.v));
      const region=`data-research="cluster" data-value="${group}" role="button" tabindex="0" aria-label="第 ${group+1} 群，${samples.length} 款，查看样本" class="research-hull" stroke="${color}" fill="${color}"`;
      const shape=points.length>2?`<polygon ${region} points="${points.map(([u,v])=>[x+(u-x)*1.1,y+(v-y)*1.1].join(",")).join(" ")}"/>`:`<circle ${region} cx="${x}" cy="${y}" r="${Math.max(18,...samples.map(p=>Math.hypot(p.u-x,p.v-y)+12))}"/>`;
      return shape+`<text x="${x}" y="${y-13}" text-anchor="middle">第 ${group+1} 群</text>`;
    }).join("");
    const dots=positions.map(({d,x,y,group,u,v})=>{
      const tip=`${d.name} · 第 ${group+1} 群 · PC1 ${x.toFixed(2)} · PC2 ${y.toFixed(2)}`;
      return `<circle fill="${familyColors[group]}" cx="${u}" cy="${v}" r="5.2" stroke="#fff5e6" data-research-region="${d.continent}" ${detail(d,tip)}/>`;
    }).join("");
    return chart(690,300,"PCA 甜品分组",`<path class="rd-gridline" d="M64 150H642 M345 25V270"/>${silhouettes}${dots}`+
      axis(640,144,`PC1 ${pct(explained[0])}`,'text-anchor="end"')+axis(352,32,`PC2 ${pct(explained[1])}`));
  }
  function radar(rows){
    const axes=ingredientRank(D).slice(0,5).map(([name])=>name);
    const radial=(n,r)=>[220+Math.sin(n*Math.PI/2.5)*r,147-Math.cos(n*Math.PI/2.5)*r];
    const line=scale=>axes.map((_,i)=>radial(i,102*scale).join(",")).join(" ");
    const shapes=[0,1,2].map(group=>{
      const list=rows.filter(d=>pcs.get(d.id).group===group);
      if(!list.length)return "";
      const rates=axes.map(name=>list.filter(d=>ingredientSets.get(d.id).has(name)).length/list.length);
      const points=rates.map((r,i)=>radial(i,102*r).join(",")).join(" ");
      return `<polygon points="${points}" fill="${familyColors[group]}" fill-opacity=".2" stroke="${familyColors[group]}" stroke-width="2"><title>第 ${group+1} 群，${list.length} 款：${axes.map((name,i)=>name+" "+pct(rates[i])).join("、")}</title></polygon>`;
    }).join("");
    const scaffold=[.25,.5,.75,1].map(k=>`<polygon points="${line(k)}" class="rd-gridline" fill="none"/>`).join("");
    return chart(440,290,"聚类画像雷达",scaffold+shapes+axes.map((name,i)=>{
      const [x,y]=radial(i,125);
      return axis(x,y+4,name,'text-anchor="middle"');
    }).join(""))+`<div class="rd-legend">${familyColors.map((c,i)=>`<span><i style="--key:${c}"></i>第 ${i+1} 群 · ${rows.filter(d=>pcs.get(d.id).group===i).length} 款</span>`).join("")}</div>`;
  }
  function flavorProfiles(rows){
    const totals=freq(rows);
    const names=sortFlavors(totals);
    if(!names.length)return empty("当前筛选没有风味记录。");
    const groups=familyColors.map((color,index)=>{
      const samples=rows.filter(d=>pcs.get(d.id).group===index);
      return {index,color,size:samples.length,counts:freq(samples)};
    });
    const active=groups.filter(group=>group.size);
    const profiles=names.map(name=>{
      const points=active.map(group=>({...group,count:group.counts[name],rate:group.counts[name]/group.size}));
      const rates=points.map(point=>point.rate);
      return {name,points,spread:Math.max(...rates)-Math.min(...rates)};
    });
    const summary=groups.map(({index,color,size,counts})=>{
      const title=`<h3>第 ${index+1} 群 <small>${size?size+" 款":"无样本"}</small></h3>`;
      if(!size)return `<section class="rd-flavor-summary-card" style="--group-color:${color}">${title}</section>`;

      const peers=active.filter(group=>group.index!==index);
      const distinctive=peers.length?names.map(name=>{
        const rate=counts[name]/size;
        const gap=rate-Math.max(...peers.map(group=>group.counts[name]/group.size));
        return {name,rate,gap};
      }).filter(flavor=>flavor.gap>0).sort((a,b)=>b.gap-a.gap||b.rate-a.rate).slice(0,3):[];
      const highlights=distinctive.length?distinctive:sortFlavors(counts).slice(0,3).map(name=>({name,rate:counts[name]/size}));
      return `<section class="rd-flavor-summary-card" style="--group-color:${color}">${title}
        ${distinctive.length?"":`<p class="rd-flavor-summary-label">常见风味</p>`}
        <ul>${highlights.map(({name,rate})=>`<li><strong>${esc(name)}</strong><span>${pct(rate)}</span></li>`).join("")}</ul>
      </section>`;
    }).join("");
    const comparison=profiles.sort((a,b)=>b.spread-a.spread).slice(0,10);

    return `<div class="rd-flavor-profiles">
      <div class="rd-flavor-summary">${summary}</div>
      <div class="rd-flavor-axis" aria-hidden="true"><span>风味</span><span class="rd-flavor-ticks">${[0,25,50,75,100].map(value=>`<span style="--rate:${value}%">${value}%</span>`).join("")}</span></div>
      <ul class="rd-flavor-rows" aria-label="各群风味出现比例">
        ${comparison.map(({name,points})=>`<li><strong>${esc(name)}</strong><span class="rd-flavor-track">${points.map(({index,color,count,size,rate})=>{
          const tip=esc(`${name} · 第 ${index+1} 群 · ${count} / ${size} 款（${pct(rate)}）`);
          return `<span class="rd-flavor-dot" role="img" tabindex="0" aria-label="${tip}" data-tip="${tip}" style="--rate:${rate*100}%;--lane:${index};--fill:${color}"></span>`;
        }).join("")}</span></li>`).join("")}
      </ul>
    </div>`;
  }
  function similarity(rows){
    if(rows.length<2)return empty("需要至少两款甜品才能比较原料。");
    const candidates=rows.flatMap((a,i)=>rows.slice(i+1).map(b=>{
      const A=ingredientSets.get(a.id),B=ingredientSets.get(b.id);
      const shared=[...A].filter(name=>B.has(name));
      return {a,b,shared,weight:shared.length/Math.max(1,A.size+B.size-shared.length)};
    })).filter(e=>e.weight>=.25&&e.shared.length>=2).sort((a,b)=>b.weight-a.weight);
    const nodes=new Map(),edges=[];
    for(const e of candidates){
      const ids=[e.a,e.b];
      if(nodes.size+ids.filter(d=>!nodes.has(d.id)).length>18||edges.length>=24)continue;
      ids.forEach(d=>{
        if(!nodes.has(d.id)){
          const angle=nodes.size*2.39996;
          nodes.set(d.id,{d,x:326+Math.cos(angle)*150,y:155+Math.sin(angle)*105});
        }
      });
      edges.push({...e,left:nodes.get(e.a.id),right:nodes.get(e.b.id)});
    }
    if(!edges.length)return empty("当前样本中没有达到原料相似度阈值的配对。");
    const points=[...nodes.values()];
    for(let tick=0;tick<78;tick++){
      points.forEach((a,i)=>{
        a.x+=(326-a.x)*.014;a.y+=(155-a.y)*.021;
        for(const b of points.slice(i+1)){
          const dx=a.x-b.x,dy=a.y-b.y,d=Math.max(1,Math.hypot(dx,dy)),k=270/(d*d);
          a.x+=dx*k;a.y+=dy*k;b.x-=dx*k;b.y-=dy*k;
        }
      });
      for(const {left:a,right:b,weight} of edges){
        const dx=b.x-a.x,dy=b.y-a.y,k=(Math.hypot(dx,dy)-(168-weight*72))*.035/Math.max(1,Math.hypot(dx,dy));
        a.x+=dx*k;a.y+=dy*k;b.x-=dx*k;b.y-=dy*k;
      }
      points.forEach(p=>{p.x=clamp(p.x,24,628);p.y=clamp(p.y,22,278);});
    }
    return chart(652,300,"原料相似度网络",edges.map(({a,b,left,right,shared,weight})=>`<line x1="${left.x}" y1="${left.y}" x2="${right.x}" y2="${right.y}" stroke="#864d54" stroke-opacity=".48" stroke-width="${.8+weight*2.2}"><title>${a.name} 与 ${b.name} · ${pct(weight)} · ${esc(shared.join("、"))}</title></line>`).join("")+
      points.map(({d,x,y})=>`<circle fill="${familyColors[pcs.get(d.id).group]}" cx="${x}" cy="${y}" r="6" stroke="#fff5e6" ${detail(d,d.name)}/>`).join(""))+
      `<p class="rd-study-note">最相似配对 ${esc(edges[0].a.name)} / ${esc(edges[0].b.name)} · ${pct(edges[0].weight)} · 共有 ${esc(edges[0].shared.join("、"))}</p>`;
  }
  function clusterCharts(rows){
    return panel("01 / PROJECTION","PCA 与甜品分组",`按高频原料、风味出现与甜度投影。全库算出主成分后在前两个主成分上做 3 群 K-means，筛选保留坐标。${useEnergy?"已纳入可比热量。":"当前缺少可比热量，未作为特征。"}`,rows.length?pcaPanel(rows):empty())+
      panel("02 / PROFILES","聚类画像雷达","半径为该群内的原料出现比例，最外圈为 100%。",radar(rows))+
      panel("03 / SIMILARITY","原料相似度网络","线宽为 Jaccard 相似度。每对至少共享两种原料，阈值 25%，最多显示 18 款、24 条相似边。",similarity(rows));
  }
  window.AtlasRadialCharts={panel,ranking,ingredientRank,ingredients:d=>ingredientSets.get(d.id),kcal,score,votes,ingredientCharts,sweetnessCharts,reviewCharts,clusterCharts,pcaPanel,radar,flavorProfiles,similarity,group:d=>pcs.get(d.id).group};
})();
