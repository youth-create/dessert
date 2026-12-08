(() => {
  "use strict";

  // The backing curves set the composition. Data cut each curve by normalized arc length.
  const artwork=[
    {key:"samples",width:47,edge:1,scheme:["#70152c","#a62a3b","#da4c50","#f29873"],sections:[
      [[128,289],[269,162],[464,102],[686,91]],
      [[686,91],[929,79],[1110,128],[1168,244]],
      [[1168,244],[1227,358],[1124,465],[970,540]]
    ]},
    {key:"countries",width:37,edge:1,scheme:["#a13e25","#d35c29","#ef9e50","#ffc886"],sections:[
      [[160,280],[286,165],[500,127],[689,116]],
      [[689,116],[911,99],[1073,139],[1138,248]],
      [[1138,248],[1195,347],[1108,462],[985,533]]
    ]},
    {key:"composition",width:38,edge:1,scheme:["#123850","#1e6576","#389499","#8cc4b6"],sections:[
      [[1127,313],[1102,166],[855,109],[628,146]],
      [[628,146],[413,173],[209,234],[174,359]],
      [[174,359],[131,477],[315,554],[515,561]],
      [[515,561],[644,568],[766,554],[858,519]]
    ]},
    {key:"dorm",width:39,edge:1,scheme:["#92402c","#bf7032","#e9a549","#fad497"],sections:[
      [[1101,233],[963,114],[723,100],[477,146]],
      [[477,146],[293,184],[160,259],[128,361]],
      [[128,361],[62,503],[255,581],[463,594]],
      [[463,594],[645,607],[845,578],[909,547]]
    ]}
  ];
  const clamp01=v=>Math.max(0,Math.min(1,v));
  const position=(p,t)=>p[0]+(p[1]-p[0])*t;
  function xyString(point){return point.map(n=>Number(n.toFixed(2))).join(" ");}
  function spline(sections){
    const points=[];
    let length=0;
    for(const [a,b,c,d] of sections){
      for(let index=0;index<=96;index++){
        if(points.length&&index===0)continue;
        const t=index/96,u=1-t;
        const point=[0,1].map(j=>u**3*a[j]+3*u*u*t*b[j]+3*u*t*t*c[j]+t**3*d[j]);
        const last=points.at(-1);
        if(last)length+=Math.hypot(point[0]-last.point[0],point[1]-last.point[1]);
        points.push({point,length});
      }
    }
    function at(t){
      const target=length*clamp01(t);
      let lo=0,hi=points.length-1;
      while(hi-lo>1){
        const mid=(lo+hi)>>1;
        if(points[mid].length<target)lo=mid;else hi=mid;
      }
      const a=points[lo],b=points[hi],amount=(target-a.length)/(b.length-a.length||1);
      const x=position([a.point[0],b.point[0]],amount),y=position([a.point[1],b.point[1]],amount);
      const dx=b.point[0]-a.point[0],dy=b.point[1]-a.point[1],norm=Math.hypot(dx,dy)||1;
      return {x,y,nx:-dy/norm,ny:dx/norm};
    }
    return {length,at};
  }
  const tracks=artwork.map(spec=>({...spec,...spline(spec.sections)}));

  function widthAt(track,t) {
    // Smooth global taper, with a second broadening at the outside turn.
    const tip=Math.min(1,.024+Math.pow(Math.sin(Math.PI*t),.69)*1.12);
    const shape=.71+.27*Math.sin((t+.11)*Math.PI*2)**2+.25*Math.exp(-((t-.54)**2)/.019);
    return track.width*shape*tip;
  }
  function offsetAt(track,t,fraction){
    const {x,y,nx,ny}=track.at(t);
    const offset=widthAt(track,t)*fraction;
    return [x+nx*offset,y+ny*offset];
  }
  function points(track,start,end,side,taper){
    const intervals=Math.max(2,Math.ceil((end-start)*126));
    return Array.from({length:intervals+1},(_,i)=>{
      const progress=i/intervals;
      const width=taper?Math.sin(Math.PI*.5*Math.min(1,(1-progress)*(end-start)/.018)):1;
      return offsetAt(track,start+(end-start)*progress,side*width);
    });
  }
  function curveThrough(samples,first){
    let out=first+xyString(samples[0]);
    for(let i=0;i<samples.length-1;i++){
      const before=samples[Math.max(0,i-1)],left=samples[i],right=samples[i+1],after=samples[Math.min(samples.length-1,i+2)];
      const a=left.map((x,j)=>x+(right[j]-before[j])/6);
      const b=right.map((x,j)=>x-(after[j]-left[j])/6);
      out+="C"+[a,b,right].map(xyString).join(" ");
    }
    return out;
  }

  function strip(track, start, end, outer=-.5, inner=.5, taper=false) {
    if(end-start<.00001)return "";
    return curveThrough(points(track,start,end,outer,taper),"M")+curveThrough(points(track,start,end,inner,taper).reverse(),"L")+"Z";
  }
  function facet(track,start,end,side){
    if(end-start<.00001)return "";
    return curveThrough(points(track,start,end,side),"M");
  }
  function derive(track,t,side){
    const [x,y]=offsetAt(track,t,side);
    return {x,y};
  }
  function mix(a,b,t){
    const channels=[1,3,5].map(i=>Math.round(position([parseInt(a.slice(i,i+2),16),parseInt(b.slice(i,i+2),16)],t)).toString(16).padStart(2,"0"));
    return "#"+channels.join("");
  }

  function defs(){
    return `<filter id="silk-shadow" x="-.08" y="-.12" width="1.16" height="1.24" color-interpolation-filters="sRGB"><feDropShadow dx=".4" dy="2.1" stdDeviation="1.45" flood-color="#4c241c" flood-opacity=".22"/></filter>
      <linearGradient id="silk-fold" gradientUnits="userSpaceOnUse" x1="140" y1="500" x2="906" y2="573"><stop stop-color="#a83c31"/><stop offset=".44" stop-color="#cf6b46"/><stop offset=".72" stop-color="#8f2d3e"/><stop offset="1" stop-color="#c55853"/></linearGradient>
      <radialGradient id="silk-jewel" cx=".28" cy=".2" r=".75"><stop stop-color="#fff5c9"/><stop offset=".34" stop-color="#eeb27b"/><stop offset=".70" stop-color="#b85441"/><stop offset="1" stop-color="#74312b"/></radialGradient>`;
  }
  function segmentPaint(track,region,key,start,end){
    const id=`silk-${track.key}-${key}`;
    const [shadow,mid,bright,glint]=track.scheme;
    const a=track.at(start), b=track.at(end);
    return `<linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="${a.x}" y1="${a.y}" x2="${b.x}" y2="${b.y}">
      <stop stop-color="${mix(mid,region.color,.26)}"/><stop offset=".24" stop-color="${mix(shadow,region.color,.22)}"/><stop offset=".55" stop-color="${mix(bright,region.light,.14)}"/>
      <stop offset=".72" stop-color="${mix(glint,region.light,.20)}"/><stop offset="1" stop-color="${mix(mid,region.color,.26)}"/></linearGradient>`;
  }
  function layers(track,start,end){
    const edge=track.edge;
    const taper=track.key==="dorm"||track.key==="composition";
    return [
      ["body",strip(track,start,end,-.5,.5,taper)],
      ["shade",strip(track,start,end,.24*edge,.50*edge,taper)],
      ["specular",strip(track,start,end,-.49*edge,-.32*edge,taper)],
      ["thread",edgeLine(track,start,end,-.37*edge,taper)]
    ];
  }
  function edgeLine(track,start,end,side,taper) {
    return end-start<.00001?"":curveThrough(points(track,start,end,side,taper),"M");
  }
  window.AtlasSilk={tracks,strip,facet,derive,defs,layers,segmentPaint};
})();
