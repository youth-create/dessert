(() => {
  "use strict";
  const C=window.AtlasRadialCharts;
  const ratio=(n,total)=>total?n/total:0;
  const average=values=>ratio(values.reduce((sum,v)=>sum+v,0),values.length);
  const colors={
    "亚洲":"#187c7f","欧洲":"#a63c4a","北美洲":"#ca5c3f","南美洲":"#da8a32","非洲":"#78658a","大洋洲":"#27566f"
  };
  const ramp=["#f6ebd9","#ecd5ab","#e8ae68","#dd813f","#bc523e","#8d2a3f"];
  const groups=()=>Object.keys(CONT);
  const mark=(d,description)=>`class="research-dot" data-action="detail" data-value="${d.id}" data-research-region="${esc(d.continent)}" tabindex="0" role="button" aria-label="${esc(description)}" data-tip="${esc(description)}"`;
  const text=(x,y,label,extras="")=>`<text x="${x}" y="${y}" ${extras}>${esc(label)}</text>`;
  const svg=(w,h,label,body,css="")=>`<svg class="research-plot ${css}" viewBox="0 0 ${w} ${h}" role="group" aria-label="${esc(label)}">${body}</svg>`;
  function box(id,kicker,title,body,note=""){
    return `<section class="research-figure" data-research-figure="${id}">
      <header><div><p class="paper-index">${kicker}</p><h2>${title}</h2></div><button type="button" class="research-icon" data-research="zoom" data-value="${id}" aria-label="放大${title}" aria-pressed="false">⤢</button></header>
      ${body}${note?`<p class="research-note">${note}</p>`:""}</section>`;
  }
  function setFigureZoom(figure,on,scroll=false){
    figure.classList.toggle("is-zoomed",on);
    const button=figure.querySelector('[data-research="zoom"]');
    button.setAttribute("aria-pressed",String(on));
    button.textContent=on?"↙":"⤢";
    if(on&&scroll)figure.scrollIntoView({behavior:slowMotion()?"auto":"smooth",block:"start"});
  }
  function tabularHeat(rows,metric="frequency",small=false){
    const overall=freq(rows);
    const pool=sortFlavors(overall);
    const base=groups().map(name=>({name,rows:rows.filter(d=>d.continent===name)}));
    for(const item of base) item.vector=Object.fromEntries(pool.map(f=>[f,ratio(item.rows.filter(d=>d.flavors.includes(f)).length,item.rows.length)]));
    const max=f=>Math.max(0,...base.map(g=>g.vector[f]));
    const order=[...pool];
    if(metric==="preference")order.sort((a,b)=>max(b)-max(a)||overall[b]-overall[a]);
    if(metric==="similarity")order.sort((a,b)=>FLAVORS[a].localeCompare(FLAVORS[b],"zh-CN")||overall[b]-overall[a]);
    const labels=order.slice(0,small?6:12);
    if(!labels.length)return empty("该范围内暂无可比较的风味。");
    const tree=metric==="similarity"?hierarchy(base.filter(g=>g.rows.length),pool):null;
    const regions=tree?[...tree.leaves,...base.filter(g=>!g.rows.length)]:base;
    return `<div class="research-heat-tools"><label>排序 <select data-research-select="heat"><option value="frequency" ${metric==="frequency"?"selected":""}>风味频次</option><option value="preference" ${metric==="preference"?"selected":""}>地区偏好</option><option value="similarity" ${metric==="similarity"?"selected":""}>层次相似性</option></select></label></div>
      <div class="research-matrix${tree?" has-tree":""}">${tree?treeDiagram(tree):""}<div class="rd-table-scroll"><table class="research-heat"><thead><tr><th>大洲</th>${labels.map(f=>`<th scope="col">${esc(f)}</th>`).join("")}</tr></thead><tbody>
      ${regions.map(g=>`<tr data-research-region="${g.name}"><th scope="row"><button type="button" data-action="cont" data-value="${g.name}">${g.name}</button></th>${labels.map(f=>{
        const p=g.vector[f], n=g.rows.filter(d=>d.flavors.includes(f)).length, k=Math.min(5,Math.ceil(p*5));
        const description=`${g.name} · ${f} · ${n} / ${g.rows.length} 款`;
        return `<td><button type="button" data-research="heat-cell" data-region="${g.name}" data-value="${esc(f)}" data-analysis-key="heat:${g.name}:${esc(f)}" data-tip="${esc(description)}" aria-label="${esc(description)}" ${n?"":"disabled"} style="--heat:${ramp[k]};--bubble-diameter:${Math.sqrt(p)*25}px">${n?'<i class="heat-bubble" aria-hidden="true"></i>':""}<span>${g.rows.length?pct(p):"—"}</span></button></td>`;
      }).join("")}</tr>`).join("")}</tbody></table></div></div>
      <div class="research-ramp heat-legend" aria-label="气泡面积和颜色对应本洲样本中的出现比例"><span>出现比例</span>${[.25,.5,1].map(p=>`<span><i style="--heat:${ramp[Math.ceil(p*5)]};--dot:${Math.sqrt(p)*20}px"></i>${pct(p)}</span>`).join("")}</div>`;
  }
  function hierarchy(regions,flavors){
    if(regions.length<3)return null;
    const distance=(a,b)=>Math.hypot(...flavors.map(f=>a.vector[f]-b.vector[f]));
    const linkage=(a,b)=>average(a.leaves.flatMap(x=>b.leaves.map(y=>distance(x,y))));
    const nodes=regions.map(x=>({leaves:[x],height:0}));
    while(nodes.length>1){
      let next={i:0,j:1,d:Infinity};
      nodes.forEach((a,i)=>nodes.slice(i+1).forEach((b,offset)=>{
        const d=linkage(a,b);
        if(d<next.d)next={i,j:i+offset+1,d};
      }));
      const left=nodes[next.i],right=nodes[next.j];
      nodes.splice(next.j,1);nodes.splice(next.i,1,{left,right,height:next.d,leaves:[...left.leaves,...right.leaves]});
    }
    return nodes[0];
  }
  function treeDiagram(tree){
    let cursor=0;
    const lines=[];
    const draw=node=>{
      if(!node.left)return {x:52,y:25+cursor++*28+14};
      const a=draw(node.left),b=draw(node.right);
      const x=52-46*ratio(node.height,tree.height||1);
      lines.push(`<path d="M${a.x} ${a.y}H${x}V${b.y}H${b.x}"/>`);
      return {x,y:(a.y+b.y)/2};
    };
    draw(tree);
    return svg(56,193,"大洲风味层次树，平均连接欧氏距离",lines.join(""),"research-tree");
  }
  function raincloud(rows,compact=false){
    const names=groups(), W=compact?420:990,H=compact?256:365;
    const bottom=H-55,top=40,start=compact?46:80,end=W-15;
    const step=(end-start)/names.length,scoreGap=(bottom-top)/4;
    const Y=n=>bottom-(n-1)*scoreGap;
    const quantile=(xs,p)=>{
      const i=(xs.length-1)*p;
      return xs[Math.floor(i)]+(xs[Math.ceil(i)]-xs[Math.floor(i)])*(i-Math.floor(i));
    };
    const ticks=[1,2,3,4,5].map(n=>`<path class="research-gridline" d="M${start} ${Y(n)}H${end}"/>`+text(start-9,Y(n)+4,n,'text-anchor="end"')).join("");
    const shapes=names.map((name,i)=>{
      const list=rows.filter(d=>d.continent===name).sort((a,b)=>a.sweet-b.sweet||a.id.localeCompare(b.id));
      const xs=list.map(d=>d.sweet), center=start+step*(i+.5), fill=colors[name];
      const label=text(center,bottom+28,name,'text-anchor="middle"')+text(center,bottom+43,`n=${list.length}`,'text-anchor="middle" class="small-axis"');
      if(!xs.length)return label;
      const q1=quantile(xs,.25),q3=quantile(xs,.75),med=quantile(xs,.5),min=xs[0],max=xs.at(-1);
      const x=center-(compact?9:16), width=compact?13:22;
      const byScore=new Map();
      for(const d of list){
        if(!byScore.has(d.sweet))byScore.set(d.sweet,[]);
        byScore.get(d.sweet).push(d);
      }
      const points=Array.from(byScore,([score,samples])=>{
        const columns=5, horizontalGap=compact?5:8;
        const lines=Math.ceil(samples.length/columns);
        // Confine each stack to its score band, clear of the axis title and region labels.
        const verticalGap=Math.min(compact?5.8:7.6,28/lines);
        const radius=Math.min(compact?2.45:3.35,verticalGap*.42);
        return samples.map((d,index)=>{
          const cx=x+width/2+6+(index%columns)*horizontalGap;
          const cy=Y(score)+(Math.floor(index/columns)-(lines-1)/2)*verticalGap;
          return `<circle cx="${cx}" cy="${cy}" r="${radius}" fill="${fill}" fill-opacity=".72" ${mark(d,`${d.name} · 甜度 ${d.sweet}/5`)}/>`;
        }).join("");
      }).join("");
      return label+`<g data-research-region="${name}"><g stroke="${fill}" stroke-width="1.25">
        <title>${name} · n=${xs.length} · 中位数 ${med} · Q1 ${q1} · Q3 ${q3}</title>
        <path d="M${x} ${Y(max)}V${Y(min)} M${x-width*.42} ${Y(min)}h${width*.84} M${x-width*.42} ${Y(max)}h${width*.84}"/>
        <rect x="${x-width/2}" y="${Y(q3)}" width="${width}" height="${Math.max(1,Y(q1)-Y(q3))}" rx="2" fill="${fill}" fill-opacity=".29"/>
        <path d="M${x-width/2} ${Y(med)}h${width}" stroke="#273d46"/></g>${points}</g>`;
    }).join("");
    return svg(W,H,"各洲甜度分布，蜂群结合箱线，纵轴一至五分",text(start,15,"甜度 / 分")+ticks+shapes,"research-beeswarm");
  }

  function scatterFrame(rows){
    const {x,y}=scatterAxes;
    const series=(key,color,morph)=>[1,2,3,4,5].map(score=>{
      const count=rows.filter(d=>d[key]===score).length;
      return morph(score,ratio(count,rows.length),color,count);
    }).join("");
    const margins=series("sweet","#b64b39",(score,share,color,count)=>`<rect x="${x(score)-8}" y="${36-share*32}" width="16" height="${share*32}" rx="1" fill="${color}"><title>甜度 ${score} 分 · ${count} 款</title></rect>`)+
      series("level","#237986",(score,share,color,count)=>`<rect x="600" y="${y(score)-6}" width="${share*41}" height="12" rx="1" fill="${color}"><title>难度 ${score} 分 · ${count} 款</title></rect>`);
    const base=scatter(rows).split("</svg>")[0].replace(/<circle[^>]*class="dot-point"[^>]*>/g,point=>{
      const id=point.match(/data-value="([^"]+)"/)?.[1];
      const region=dict[id]?.continent;
      return region?point.replace(/fill="[^"]+"/,`fill="${colors[region]}" data-research-region="${region}"`):point;
    });
    const legend=`<div class="research-scatter-key" aria-label="散点颜色图例">${groups().map(name=>`<span data-research-region="${name}"><i style="--swatch:${colors[name]}"></i>${name}</span>`).join("")}</div>`;
    return base.replace('viewBox="0 0 630 367"','viewBox="0 0 645 367"').replace('<rect id="brush-box"',margins+'<rect id="brush-box"')+"</svg>"+legend;
  }

  function sankey(rows){
    const names=C.ingredientRank(rows).slice(0,8).map(d=>d[0]);
    if(!names.length)return empty("暂无可分析的原料记录。");
    const flavorGroups=Object.keys(GROUPS);
    const layerNames=[groups(),names,flavorGroups];
    const layers=layerNames.map((names,i)=>new Map(names.map(name=>[name,{name,amount:0,x:[46,459,870][i],in:0,out:0,color:colors[name]||GROUPS[name]?.[0]||"#b66a4b"}])));
    const links=[new Map(),new Map()];
    function record(side,a,b,n){
      const id=a+"\u0000"+b;
      const link=links[side].get(id)||{a:layers[side].get(a),b:layers[side+1].get(b),n:0};
      link.n+=n;links[side].set(id,link);
    }
    for(const d of rows){
      const fs=[...new Set(d.flavors.map(t=>FLAVORS[t]).filter(Boolean))];
      if(!fs.length)continue;
      for(const ingredient of names.filter(n=>C.ingredients(d).has(n))){
        record(0,d.continent,ingredient,1);
        for(const group of fs)record(1,ingredient,group,1/fs.length);
      }
    }
    for(const link of links[0].values()){link.a.amount+=link.n;link.b.amount+=link.n;}
    for(const link of links[1].values())link.b.amount+=link.n;
    const sum=[...layers[0].values()].reduce((total,n)=>total+n.amount,0);
    if(!sum)return empty("暂无兼有原料和风味标签的样本。");
    const scale=294/sum;
    layers.forEach(layer=>{
      let y=53+(8-layer.size)*6;
      for(const n of layer.values()){n.y=y;y+=n.amount*scale+12;}
    });
    const bands=links.flatMap((list,side)=>[...list.values()].map(({a,b,n})=>{
      const y1=a.y+a.out+n*scale/2,y2=b.y+b.in+n*scale/2;
      a.out+=n*scale;b.in+=n*scale;
      const middle=(a.x+b.x)/2;
      const ingredient=side?a.name:b.name;
      return `<path class="research-flow" d="M${a.x+9} ${y1}C${middle} ${y1} ${middle} ${y2} ${b.x} ${y2}" stroke="${side?b.color:a.color}" stroke-width="${n*scale}" data-research="ingredient" data-value="${esc(ingredient)}" data-research-region="${side?"":a.name}" data-tip="${esc(a.name+" → "+b.name+" · "+Number(n.toFixed(2))+" 次等权出现")}"/>`;
    })).join("");
    const blocks=layers.flatMap((layer,i)=>[...layer.values()].filter(n=>n.amount).map(n=>{
      const action=i===1?`data-research="ingredient" data-value="${esc(n.name)}"`:i===0?`data-action="cont" data-value="${esc(n.name)}" data-research-region="${n.name}"`:`data-research="flavor-group" data-value="${esc(n.name)}"`;
      const x=n.x, pad=i===2?-5:14;
      return `<g ${action} role="button" tabindex="0" aria-label="${esc(n.name)}">
        <rect x="${x}" y="${n.y}" width="9" height="${n.amount*scale}" rx="2" fill="${n.color}"/>
        ${text(x+pad,n.y+Math.max(n.amount*scale/2,5)+3,n.name,i===2?'text-anchor="end"':"")}</g>`;
    })).join("");
    return svg(937,461,"大洲经原料连接风味类别的桑基图",text(46,28,"采样大洲")+text(459,28,"高频原料")+text(854,28,"风味类别",'text-anchor="end"')+bands+blocks,"research-sankey");
  }

  function cooccurrence(rows){
    const top=C.ingredientRank(rows).slice(0,8).map(d=>d[0]);
    if(!top.length)return empty("暂无可比较的原料。");
    const matrix=top.map(a=>`<tr><th scope="row">${esc(a)}</th>${top.map(b=>{
      const n=rows.filter(d=>C.ingredients(d).has(a)&&C.ingredients(d).has(b)).length;
      const k=Math.min(5,Math.ceil(ratio(n,rows.length)*6));
      return `<td><button type="button" ${n?"":"disabled"} data-research="cooccurrence" data-primary="${esc(a)}" data-value="${esc(b)}" aria-label="${esc(a+" 与 "+b+" · "+n+" 款")}" style="--heat:${ramp[k]};--heat-text:${k>=4?"#fff8ed":"#382d2e"}">${n}</button></td>`;
    }).join("")}</tr>`).join("");
    return `<div class="rd-table-scroll"><table class="research-heat"><thead><tr><th>共现 / 款</th>${top.map(a=>`<th>${esc(a)}</th>`).join("")}</tr></thead><tbody>${matrix}</tbody></table></div>`;
  }

  function ingredientRanks(rows){
    const rank=C.ingredientRank(rows).slice(0,12), max=rank[0]?.[1]||1;
    return `<ol class="research-lollipops">${rank.map(([name,n])=>`<li><button type="button" data-research="ingredient" data-value="${esc(name)}"><span>${esc(name)}</span><i style="--share:${n/max*100}%;--fill:#ae433d"></i><b>${n}</b><small>${pct(n/rows.length)}</small></button></li>`).join("")}</ol>`;
  }

  function recipeList(records){
    if(!records.length)return empty("当前筛选没有匹配甜品。");
    return `<div class="research-records">${records.map(d=>`<button type="button" data-action="detail" data-value="${d.id}">${dishImage(d)}<span><strong>${esc(d.name)}</strong><small>${esc(d.country)} · ${esc(d.flavors.slice(0,4).join("、"))}</small></span></button>`).join("")}</div>`;
  }
  window.AtlasResearch={colors,box,setFigureZoom,tabularHeat,raincloud,scatterFrame,sankey,cooccurrence,ingredientRanks,recipeList,average};
})();
