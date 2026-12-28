// Module artwork is generated from the same sockets used for hit testing.
function unoArt(d,m,active){
 const teal=d.ed===2?'#307f9e':'#40a1a1',black='#252b30',silver='#cbced0',light='#f4fcfd';
 let s=path('M.4 0H20.6Q21 0 21 .4V25.4L20.4 26H15.9L14.9 27H2L1 26H.4Q0 26 0 25.6V.4Q0 0 .4 0Z',teal,ink,.09);
 const silk=(x,y,t,size=.62)=>lettering(x,y,t,size,light,'middle',600);
 const metal=(x,y,w,h)=>box(x,y,w,h,silver,.09,'#404a4a',.06)+box(x+.08,y+.1,.24,h-.2,'#fff')+box(x+w-.32,y+.1,.23,h-.2,'#868f93');
 // Preserve the port outlines and mounting holes. Omit the surface-mount passives.
 for(const [x,y] of [[14,26],[3,26],[20,6],[1,5.5]])s+=dot(x,y,.8,'#c4d0d0')+dot(x,y,.63,light);
 s+=box(1.3,-.71,3.54,5.31,black,.13,ink)+box(1.34,.51,3.46,.52,'#565b5d')+box(1.67,1.19,2.82,3.1,'#3b4145',.28)+line([1.92,1.6],[1.92,4],'#646769',.14);
 s+=metal(12.68,-2.5,4.64,6.2)+box(13,-2.42,4,.48,'#899295')+box(13.1,-2.41,3.8,.15,light);
 for(const x of [13.5,16.5])s+=box(x,-.5,.35,2.32,'#949ca1',.1);
 s+=metal(18.31,1.36,2.28,2.28)+dot(19.45,2.5,.77,black)+dot(19.45,2.5,.56,'#ad2634')+silk(19.45,4.29,'RESET',.48);
 for(const [header,pts] of unoAux){
  if(header==='ICSP')s+=box(9.5,24.55,3,2,black,.08)+silk(11,24.05,'ICSP',.48);
  if(header==='ICSP1')s+=box(17.2,5.7,2,3,black,.08)+silk(18.2,5.18,'ICSP1',.48);
  if(header==='JP2')s+=silk(16.2,6.24,'JP2',.48);
  pts.forEach(([x,y],i)=>{
   const lit=d.view==='xray'&&active.has(boardPoint(m,[x,y]).join());
   const c=lit?'#ffab27':silver;
   s+=header==='JP2'?dot(x,y,.29,c)+dot(x,y,.146,black):box(x-.176,y-.176,.352,.352,c,.025);
   if(!i)s+=dot(x+.3,y+.3,.071,light);
  });
 }
 // Socketed ATmega328P in the illustrated DIP version of the Uno.
 // Pin 1 of ZU4 is at the lower right with USB up. The notch faces ICSP.
 for(const x of [4.48,7.76])for(let i=0;i<14;i++)s+=box(x,11.57+i,.64,.36,silver,0,ink,.045);
 s+=box(4.93,11.15,3.04,14.2,black,.08,ink)+box(5.03,11.23,.25,14,'#606565')+box(7.62,11.23,.22,14,'#16191b');
 s+=path('M5.97 25.34a.48 .48 0 0 1 .96 0','#101416')+dot(7.36,24.67,.19,'#0f1214');
 s+=at([6.45,18.25],lettering(0,0,'ATmega328P',.84,'#e0e6e5'),90);
 s+=at([13.75,16.2],box(-2.13,-1.3,4.26,2.6,'none',.78,light,.1)+silk(0,0,'UNO',1.45),90);
 s+=at([11.86,16.2],silk(0,0,'ARDUINO',.72),90);
 for(const [y,name,c] of [[11.32,'L','#ffd14d'],[22.9,'ON','#dbf9a4']]){
  s+=box(13.7,y-.27,1,.54,'#e8e7e0')+box(13.88,y-.27,.64,.54,c)+silk(12.86,y,name,.55);
 }
 for(const [x,y,names] of unoHeaders){
  s+=box(x-.52,y-.5,1.04,names.length,'#424647',.06,ink,.12);
  names.forEach((name,i)=>{
   const cy=round(y+i),pin=boardPoint(m,[x,cy]),on=d.view==='xray'&&active.has(pin.join());
   const title=name.replace(/^D(\d+)$/,'$1');
   const label=title==='1'?'TX 1':title==='0'?'RX 0':['3','5','6','9','10','11'].includes(title)?'~'+title:title;
   s+=box(x-.34,cy-.34,.68,.68,on?'#ffab27':'#959b9c',.04)+box(x-.21,cy-.21,.42,.42,black,.01);
   if(name==='SCL'||name==='SDA'){
    const ly=cy+(name==='SCL'?.3:.48);
    s+=lettering(14.95,ly,name,.65,light,'end',600)+path('M15.1 '+ly+'H19L19.41 '+cy,'none',light,.045);
   }else s+=lettering(x+(x===1?.83:-.83),cy,label,.67,light,x===1?'start':'end',600);
  });
 }
 return s;
}
// In the local frame, find the part of an edge actually covered by the
// neighbor. This also handles staggered boards and opposite orientations.
function overlapSpan(m,n,axis){
 const {x,y,r,b}=bounds(n);
 const start=boardLocal(m,[x,y])[axis],end=boardLocal(m,[r,b])[axis];
 return [Math.max(0,Math.min(start,end)),Math.min(localSize(m)[axis],Math.max(start,end))];
}
function groovedStrip(d,a,b){
 if(d.ed!==3||d.view!=='board'||!isStrip(a)&&!isStrip(b))return null;
 const side=touchingSide(b,a);
 if(side&&isStrip(a)&&localNormal(a,side)[0])return a;
 if(side&&isStrip(b)&&localNormal(b,opposite[side])[0])return b;
 return null;
}
// Keep uncovered tabs visible on a partial seam. The channel over a
// mounted strip and a plain mating edge both hide the underlying fittings.
function connectorEdges(d,m){
 if(!m.connectors||d.view!=='board')return [];
 const [w,h]=localSize(m);
 let visible=[];
 for(const [side,[x]] of Object.entries(edges)){
  const len=x?h:w;
  for(const t of len<6?[.5]:[.25,.75])visible.push([side,t*len]);
 }
 for(const pair of d.joints){
  if(!pair.includes(m.id))continue;
  const n=byId(d,pair.find(id=>id!==m.id));
  if(n.connectors&&!groovedStrip(d,m,n))continue;
  const normal=localNormal(m,touchingSide(n,m));
  const [lo,hi]=overlapSpan(m,n,normal[0]?1:0);
  visible=visible.filter(([edge,c])=>!eq(edges[edge],normal)||c+.56<lo||c-.56>hi);
 }
 return visible;
}
// Both edges of a joint trace the same profile in opposite directions.
function panelEdge(w,h,sides){
 let route='M0 0';
 for(const [edge,start,dir,length] of [['top',[0,0],[1,0],w],['right',[w,0],[0,1],h],
  ['bottom',[w,h],[-1,0],w],['left',[0,h],[0,-1],h]]){
  const normal=dir[0]?[0,-.39]:[-.39,0];
  const point=(t,inset=false)=>'L'+shifted(shifted(start,scale(dir,t)),inset?normal:[0,0]);
  const centers=sides.filter(([s])=>s===edge).map(([,c])=>dir.includes(-1)?length-c:c);
  for(const c of centers.sort((a,b)=>a-b)){
   route+=point(c-.39)+point(c-.54,true)+point(c+.54,true)+point(c+.39);
  }
  route+=point(length);
 }
 return route+'Z';
}
function sybDetails(d,m){
 const [w,h]=localSize(m),[x0,y0]=fieldOrigin(m),ray=d.view==='xray';
 const color=ray?'#f1f3f2':'#627076';
 const mark=(x,y,t,size=.49)=>at([x,y],lettering(0,0,t,size,color,'middle',500),90);
 let s='';
 for(const y of [1.55,h-1.55]){
  for(const x of [1.54,w-1.54])s+=dot(x,y,.79,ray?'#55555a':'#e1e1de','#919291',.05)+dot(x,y,.47,ray?'#35373a':'#a3a4a6');
  s+=box(w/2-3.88,y-.93,7.76,1.86,ray?'#66676b':'#f4f4f2',.9,'#afb3b3',.055);
  if(y<h/2)s+=lettering(w/2,y,moduleTitle(m),1.02,color,'middle',600);
 }
 for(const y of [y0-1.05,h-y0+1.05]){
  s+=mark(x0+13,y,'X',.61)+mark(x0-2,y,'Y',.61);
  for(const [i,col] of strips.entries())s+=mark(x0+11-col,y,'ABCDEFGHIJ'[i]);
 }
 for(const x of [x0-1,x0+12])for(let i=5;i<=m.rows;i+=5)s+=mark(x,y0+i-1,i);
 return s;
}
function panelArt(d,m,active,sides=connectorEdges(d,m)){
 if(m.kind==='uno')return unoArt(d,m,active);
 const [w,h]=localSize(m),old=d.ed===2,parts=d.view==='parts',xray=d.view==='xray';
 let s=sides.length?path(panelEdge(w,h,sides),'white',ink,old?.064:.079):
  box(0,0,w,h,xray?'#78797d':'white',.08,ink,old?.064:.079);
 const groove=(x,b)=>{
  if(xray)return box(x-b/2,0,b,h,'#454649');
  return old||parts?'':box(x-b/2,.06,b,h-.12,'#eaeaea')+box(x-b/2,.06,.23,h-.12,'#bdbcbc')+box(x+b/2-.23,.06,.23,h-.12,'#d3d2d2');
 };
 if(hasField(m))s+=groove(w/2,1.49);
 if(m.kind==='single')s+=groove(2,.76)+groove(15,.76);
 if(isSyb(m))s+=sybDetails(d,m);
 if(m.kind==='mini'){
  for(const y of [1.7,h-1.7])s+=dot(w/2,y,.7,'#d4d1cb','#a9a8a6',.055)+dot(w/2,y,.42,xray?'#44454b':'#908d86');
 }
 // Leave the two recesses in the right edge free of shading and rail ink.
 const rim=[];
 let start=.04;
 for(const [side,c] of sides)if(side==='right'){
  rim.push([start,c-.56-start]);start=c+.56;
 }
 rim.push([start,h-.04-start]);
 if(!old&&!parts&&!xray){
  s+=box(.04,.04,.17,h-.08,'#dedddd');
  for(const [y,dy] of rim)s+=box(w-.23,y,.19,dy,'#bdbcbc');
 }
 const pins=socketsOf(m);
 const startY=isStrip(m)?railOrigin(m)[1]:fieldOrigin(m)[1];
 const cuts=side=>railCuts(m,side).map(i=>round(startY+6*i-1));
 if(xray){
  const lines=new Map();
  for(const p of pins){
   if(!lines.has(p.bus))lines.set(p.bus,{a:p.local});
   const l=lines.get(p.bus);
   l.b=p.local;l.on||=active.has(p.at.join());
  }
  for(const {a,b,on} of lines.values())s+=line(a,b,on?'#ff9c15':'#90551d',.49,'square');
 }else{
  if((d.marks==='on'||d.marks==='auto'&&!old&&(isStrip(m)||isSyb(m)))&&!(old&&parts)){
   const cols=isStrip(m)?[railOrigin(m)[0]-.63,railOrigin(m)[0]+1.63]:isSyb(m)?[w-.66,.66]:m.kind==='single'?[.35,16.65]:[];
   cols.forEach((x,i)=>{
    const color=i?(old?'#6da5e3':'#81d4f5'):(old?'#ed6977':'#f673bf');
    const spans=isSyb(m)?[[startY-.38,railRows(m).at(-1)+.76]]:w-x<.55?rim:[[0,h]];
    for(const [y,len] of spans){
     let at=Math.max(.55,y);
     const end=Math.min(h-.55,y+len);
     for(const split of cuts(i)){
      if(split+.55<at||split-.55>end)continue;
      if(at<split-.55)s+=line([x,at],[x,split-.55],color,old?.14:.2);
      at=split+.55;
     }
     if(at<end)s+=line([x,at],[x,end],color,old?.14:.2);
    }
   });
  }
  if(m.cuts)for(const [j,x] of railColumns(m).entries())for(const y of cuts(j)){
   for(const off of [-.11,.11])s+=line([x-.31,y+off+.09],[x+.31,y+off-.09],'#62656a',.088);
  }
  if(!old||!parts)for(const {local:[x,y]} of pins)s+='<use href="#bb-hole" xlink:href="#bb-hole" x="'+x+'" y="'+y+'"/>';
 }
 return s;
}
// A fitted power strip has a recessed channel on its long edge.
function seamArt(d){
 if(d.ed!==3||d.view!=='board')return '';
 let art='';
 for(const pair of d.joints){
  const [a,b]=pair.map(id=>byId(d,id)),strip=groovedStrip(d,a,b);
  if(!strip)continue;
  const other=strip===a?b:a;
  const [normal]=localNormal(strip,touchingSide(other,strip));
  const [lo,hi]=overlapSpan(strip,other,1),y=lo+.05,len=hi-lo-.1;
  // Bound the channel on both sides by the actual stripe positions.
  // Older narrow shoulders may leave only .27 pitch free on one side.
  const clearance=(m,n)=>{
   if(m.kind==='single')return .2;
   if(!isStrip(m))return .49;
   const [dir]=localNormal(m,touchingSide(n,m));
   if(!dir)return .4;
   const first=railOrigin(m)[0];
   return (dir<0?first:localSize(m)[0]-first-1)-.78;
  };
  const half=Math.min(.49,clearance(strip,other),clearance(other,strip));
  const width=2*half,lip=Math.min(.17,.4*half);
  const x=(normal<0?0:localSize(strip)[0])-half;
  art+=at(boardCorner(strip),box(x,y,width,len,'#eaeaea')+box(x,y,lip,len,'#c2c2c1')+
   box(x+width-lip,y,lip,len,'#d3d2d2'),(strip.rot||0)*90);
 }
 return art;
}
function holeDefinition(d){
 const old=d.ed===2;
 const stamp=d.view==='parts'?box(-.17,-.17,.34,.34,'#eee'):
  box(-.335,-.335,.67,.67,old?'#cfcfcf':'#dedddd')+path('M-.335 .335V-.335H.335L-.335 .335Z',old?'#8c8e93':'#b2b0b0','none')+
  box(-.17,-.17,.34,.34,old?'#3b3c41':'#918f8f');
 return '<defs><g id="bb-hole">'+stamp+'</g></defs>';
}
// Older projects can have a transparent background. Show them on white
// while keeping their transparent export default until the user changes it.
const screenBackground=d=>d.bg==='clear'?'white':d.bg;
function paperColor(d,bg=d.bg){
 return bg==='blue'?(d.ed===2?'#bfceec':'#ced8f0'):bg==='white'?'white':'none';
}
function liveContacts(d){
 const live=new Set();
 if(d.view!=='xray')return live;
 for(const p of d.items)for(const h of contacts(p))live.add(h.join());
 return live;
}
function boardScene(d){
 const {x,y,w,h}=pageBox(d),live=liveContacts(d);
 let s=box(x,y,w,h,paperColor(d))+holeDefinition(d);
 for(const m of d.boards)s+=at(boardCorner(m),panelArt(d,m,live),(m.rot||0)*90);
 return s+seamArt(d);
}
// A two-lead off-board callout (Fig. 27-2). The words stay upright and the
// two entry points follow the direction from each socket to the box.
function externalArt(d,p,hit){
 const c=plus(center(d,p),bodyOffset(d,p)),raw=p.value||p.ref;
 const lines=[];
 for(const part of raw.split('|')){
  let text='';
  for(const token of part.match(/[a-zA-Z0-9_.-]+|./gu)||[]){
   if(text&&stringWidth(text+token,1)>7){lines.push(text.trim());text=''}
   text+=token;
  }
  if(text.trim())lines.push(text.trim());
 }
 if(!lines.length)lines.push(p.ref);
 const fs=Math.min(.84,6/lines.length,8/Math.max(...lines.map(t=>stringWidth(t,1))));
 const w=Math.max(4.5,...lines.map(t=>stringWidth(t,fs)+.77)),h=Math.max(2.65,lines.length*fs*1.22+.62);
 const ends=[p.a,p.b].map(t=>project(d,t)),rel=ends.map(pt=>minus(pt,c));
 const dirs=rel.map(([x,y])=>Math.abs(x)*h>Math.abs(y)*w?[Math.sign(x)||1,0]:[0,Math.sign(y)||1]);
 let s='';
 ends.forEach((pin,i)=>{
  const dir=dirs[i],vertical=dir[1]!==0,idx=vertical?0:1;
  const side=rel[0][idx]<=rel[1][idx]?1:-1;
  const shift=eq(dir,dirs[1-i])?side*(i?1:-1)*(vertical?w:h)*.235:0;
  const entry=plus(c,vertical?[shift,dir[1]*h/2]:[dir[0]*w/2,shift]);
  const via=plus(entry,scale(dir,Math.min(1.3,dist(pin,entry)*.45)));
  const elbow=vertical?[via[0],pin[1]]:[pin[0],via[1]];
  s+=cable([pin,elbow,via,minus(entry,scale(dir,.3))],colorMap[p.color],hit);
 });
 const frame=box(-w/2,-h/2,w,h,d.ed===2?'#fafa70':'#e0f4f6',0,ink,.07)+
  lines.map((text,i)=>lettering(0,(i-(lines.length-1)/2)*fs*1.22,text,fs)).join('');
 return s+at(c,frame,0,hit?'data-frame="true"':'');
}
