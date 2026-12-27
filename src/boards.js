// The unit is 2.54 mm. Top-left module origins can lie between grid lines.
// An outer strip has a 1.5-pitch shoulder towards the field and a 1-pitch
// lip on the outside. A shared strip needs the full shoulder on both sides.
const bridgeTypes=['wire','speaker','external','battery','buzzer'];
const boardKinds=['core','single','mini','rail','uno'];
const maxModules=72;
const precise=p=>p.map(round);
const origin=m=>[m.x,m.y];
const shifted=(p,delta)=>precise(plus(p,delta));
const byId=(d,id)=>d.boards.find(m=>m.id===id);
const boardRef=m=>({uno:'UNO',mini:'M',core:'B',single:'B',rail:'P'})[m.kind]+m.id;
const isStrip=m=>m.kind==='rail';
const bareField=m=>m.kind==='core'||m.kind==='mini';
const hasField=m=>['core','single','mini'].includes(m.kind);
function dimensions(m){
 if(m.kind==='uno')return [21,27];
 const extra=m.standard?(m.rows===30?3:2):1;
 return [({core:14,single:17,mini:14,rail:m.shared?4:3.5})[m.kind],m.rows+extra];
}
function bounds(m){
 const [w,h]=dimensions(m);
 return {x:m.x,y:m.y,w,h,r:round(m.x+w),b:round(m.y+h)};
}
function extent(modules){
 const boxes=modules.map(bounds);
 const x=Math.min(...boxes.map(b=>b.x)),y=Math.min(...boxes.map(b=>b.y));
 const r=Math.max(...boxes.map(b=>b.r)),b=Math.max(...boxes.map(b=>b.b));
 return {x,y,r,b,w:round(r-x),h:round(b-y)};
}
function paperBounds(d){
 let {x,y,r,b}=extent(d.boards);
 for(const p of d.items){
  const free=p.via||[];
  const anchors=p.type==='text'?[p.a]:p.type==='external'||p.body?[plus(center(d,p),bodyOffset(d,p))]:[];
  for(const h of [...free,...anchors]){
   x=Math.min(x,h[0]);y=Math.min(y,h[1]);r=Math.max(r,h[0]);b=Math.max(b,h[1]);
  }
 }
 return {x:x-3,y:y-3.5,w:r-x+6,h:b-y+6.5,l:x,r};
}
function over(a,b){
 return Math.min(a.r,b.r)>Math.max(a.x,b.x)&&Math.min(a.b,b.b)>Math.max(a.y,b.y);
}
function physicalRegions(m){
 const regions=[bounds(m)];
 if(m.kind==='uno')for(const [x,w,h] of [[12.68,4.64,2.5],[1.3,3.54,.71]]){
  regions.push({x:round(m.x+x),r:round(m.x+x+w),y:round(m.y-h),b:m.y});
 }
 return regions;
}
function seam(a,b){
 if(a.kind==='uno'||b.kind==='uno')return false;
 const u=bounds(a),v=bounds(b);
 return ((u.x===v.r||u.r===v.x)&&Math.min(u.b,v.b)-Math.max(u.y,v.y)>=3)||
        ((u.y===v.b||u.b===v.y)&&Math.min(u.r,v.r)-Math.max(u.x,v.x)>=3);
}
function validLayout(d){
 if(!d.boards.length||d.boards.length>maxModules)return false;
 const regions=d.boards.map(physicalRegions);
 return d.boards.every((m,i)=>Math.abs(m.x)<900&&Math.abs(m.y)<900&&
  !regions.slice(0,i).some(prev=>prev.some(a=>regions[i].some(b=>over(a,b)))))&&
  d.joints.every(([a,b])=>seam(byId(d,a),byId(d,b)));
}
// A mechanical tree is independent of electrical wiring. A seam can always
// be released without guessing which of the two sides a board belongs to.
function groupOf(d,id){
 const ids=new Set([id]);
 for(const next of ids)for(const [a,b] of d.joints){
  if(next===a)ids.add(b);
  if(next===b)ids.add(a);
 }
 return ids;
}
function fieldOrigin(m){return [m.kind==='single'?3:1.5,(dimensions(m)[1]-m.rows+1)/2]}
function railOrigin(m){return [m.right||m.shared?1.5:1,fieldOrigin(m)[1]+(m.standard?(m.rows===63?2:.5):0)]}
function railRows(m){
 return range(m.standard?(m.rows===63?59:29):m.rows).filter(y=>y%6!==5);
}
// USB at top. Digital sockets 8 and 7 are 0.16 inches apart.
const unoHeaders=[
 [1,11,['NC','IOREF','RESET','3V3','5V','GND','GND','VIN']],
 [1,20,['A0','A1','A2','A3','A4','A5']],
 [20,7.4,['SCL','SDA','AREF','GND','D13','D12','D11','D10','D9','D8']],
 [20,18,['D7','D6','D5','D4','D3','D2','D1','D0']]
];
// Measured in the manufacturer's Uno TH Rev3e board coordinates, rotated
// USB up. Pin order of each 2x3 connector follows the pad numbers in CAD.
const unoAux=[
 ['ICSP',[[12,25.05],[12,26.05],[11,25.05],[11,26.05],[10,25.05],[10,26.05]]],
 ['ICSP1',[[18.7,8.2],[17.7,8.2],[18.7,7.2],[17.7,7.2],[18.7,6.2],[17.7,6.2]]],
 ['JP2',[[15.7,8.2],[15.7,7.2],[16.7,8.2],[16.7,7.2]]]
];
const ispSignals=['MISO','5V','SCK','MOSI','RESET','GND'];
const modulePins=new WeakMap();
function socketsOf(m){
 if(modulePins.has(m))return modulePins.get(m);
 const pins=[];
 const put=(x,y,name,bus,main=false)=>pins.push({local:[x,y],at:shifted(origin(m),[x,y]),name,bus,main,m});
 if(m.kind==='uno'){
  for(const [x,y,names] of unoHeaders)names.forEach((name,i)=>put(x,round(y+i),name==='GND'?name+' ('+(x===1?i-4:'D')+')':name,'H'+x+'-'+(y+i)));
  for(const [header,pts] of unoAux)pts.forEach(([x,y],i)=>{
   const signal=header==='JP2'?['PB4','PB6','PB5','PB7'][i]:ispSignals[i];
   put(x,y,header+' '+(i+1)+' · '+signal,header+'-'+i);
  });
 }else if(isStrip(m)){
  const [x,y]=railOrigin(m);
  for(const dx of [0,1])for(const i of railRows(m))put(x+dx,y+i,(dx?'−':'+')+(i+1),'P'+dx);
 }else{
  const [x,y]=fieldOrigin(m);
  for(const col of strips)for(let i=0;i<m.rows;i++)put(x+col,y+i,'ABCDEFGHIJ'[strips.indexOf(col)]+(i+1),(col<5?'A':'F')+i,true);
  if(m.kind==='single')for(const j of [0,1])for(const i of railRows(m))put(j?16:1,y+i,(j?'−':'+')+(i+1),'P'+j);
 }
 modulePins.set(m,pins);
 return pins;
}
// Module objects and their arrays are replaced atomically. Store sockets in
// four-pitch cells so a local drag only checks nearby holes. Keep the original
// index as a tie breaker for points equally far from two sockets.
const layouts=new WeakMap();
function layout(d){
 if(!layouts.has(d.boards)){
  const pins=d.boards.flatMap(socketsOf),index=new Map(),cells=new Map();
  pins.forEach((pin,i)=>{
   index.set(pin.at.join(),pin);
   const key=pin.at.map(n=>Math.floor(n/4)).join();
   if(!cells.has(key))cells.set(key,[]);
   cells.get(key).push(i);
  });
  layouts.set(d.boards,{pins,points:pins.map(p=>p.at),index,cells});
 }
 return layouts.get(d.boards);
}
function nearbySockets(d,[x,y],r){
 const {pins,cells}=layout(d),near=[];
 for(let i=Math.floor((x-r)/4);i<=Math.floor((x+r)/4);i++){
  for(let j=Math.floor((y-r)/4);j<=Math.floor((y+r)/4);j++){
   const bucket=cells.get(i+','+j);
   if(bucket)near.push(...bucket);
  }
 }
 return near.sort((a,b)=>a-b).map(i=>pins[i]);
}
const socket=(d,h)=>layout(d).index.get(h.join());
function worldPinName(d,h){
 const pin=socket(d,h);
 return pin?boardRef(pin.m)+' · '+pin.name:'';
}
function nearestSocket(d,pos,main=false,allowed=null){
 let best=null,score=Infinity;
 function search(pins){
  for(const p of pins){
   if((main&&!p.main)||(allowed&&!allowed.has(p.m.id)))continue;
   const s=(p.at[0]-pos[0])**2+(p.at[1]-pos[1])**2;
   if(s<score){score=s;best=p.at}
  }
 }
 search(nearbySockets(d,pos,1.5));
 // Off-board pointers and long leads can have a more distant nearest pin.
 if(score>2.25){score=Infinity;search(layout(d).pins)}
 return best;
}
function fitsModules(d,p){
 const free=h=>h.every(v=>Number.isFinite(v)&&Math.abs(v)<4096);
 if(p.type==='text')return free(p.a);
 if(p.b&&eq(p.a,p.b)||p.body&&!free(p.body)||p.via&&!p.via.every(free))return false;
 const pins=contacts(p).map(h=>socket(d,h));
 if(!pins.length||pins.some(q=>!q||(!p.b&&!q.main)))return false;
 if(bridgeTypes.includes(p.type))return true;
 const group=groupOf(d,pins[0].m.id);
 return pins.every(pin=>group.has(pin.m.id));
}
function readModules(d,obj,bad){
 const modules=obj.boards;
 if(!Array.isArray(modules)||!modules.length||modules.length>maxModules||!Array.isArray(obj.joints)||obj.joints.length>=modules.length)bad();
 const ids=new Set();
 d.version=2;d.joints=[];
 d.boards=modules.map(src=>{
  if(!src||!Number.isSafeInteger(src.id)||src.id<1||src.id>99999||ids.has(src.id)||!boardKinds.includes(src.kind))bad();
  ids.add(src.id);
  const {id,kind,x,y,rows}=src;
  if(![x,y].every(n=>Number.isFinite(n)&&round(n)===n)||!Number.isInteger(rows)||rows<6||rows>100)bad();
  if(kind==='mini'&&rows!==17||kind==='uno'&&rows!==27)bad();
  const m={id,kind,x,y,rows};
  if(src.standard){
   if(!['core','rail'].includes(kind)||![30,63].includes(rows))bad();
   m.standard=true;
  }
  if(src.right){if(!isStrip(m))bad();m.right=true}
  if(src.shared){if(!isStrip(m))bad();m.shared=true}
  if(src.supply){if(!['single','rail'].includes(kind))bad();m.supply=true}
  return m;
 });
 for(const j of obj.joints){
  if(!Array.isArray(j)||j.length!==2||!j.every(x=>ids.has(x))||groupOf(d,j[0]).has(j[1]))bad();
  d.joints.push(j.slice());
 }
 if(!validLayout(d))bad();
}
function addModule(d,kind,x,y,rows,standard=false,supply=false){
 const id=Math.max(0,...d.boards.map(m=>m.id))+1;
 const unit=(id,kind,x,y)=>({id,kind,x:round(x),y:round(y),rows,...(standard?{standard:true}:{})});
 const powered=supply?{supply:true}:{};
 if(kind==='dual'){
  d.boards=[...d.boards,unit(id,'core',x+3.5,y),{...unit(id+1,'rail',x,y),...powered},
   {...unit(id+2,'rail',x+17.5,y),right:true,...powered}];
  d.joints=[...d.joints,[id,id+1],[id,id+2]];
 }else d.boards=[...d.boards,{...unit(id,kind,x,y),...powered}];
 return id;
}
// Convert only on a structural edit. Rendering and saving an old project
// without a board edit leave its original coordinates and metadata intact.
function workspace(source){
 if(source.boards)return source;
 const d=clone(source);
 for(const p of d.items){
  if(['external','battery'].includes(p.type)&&!p.body)p.body=bodyOffset(source,p);
  p.a=project(source,p.a);
  if(p.b)p.b=project(source,p.b);
  if(p.via)p.via=p.via.map(h=>project(source,h));
 }
 d.version=2;d.boards=[];d.joints=[];
 addModule(d,d.rails===2?'dual':'single',d.rails===2?-5:-3,-1,d.rows,false,true);
 return d;
}
function moduleAt(d,[x,y]){
 return d.boards.find(m=>physicalRegions(m).some(q=>x>=q.x&&x<=q.r&&y>=q.y&&y<=q.b));
}
function supplyPins(m){
 if(!m.supply)return [];
 if(m.kind==='single')return [[1,1,true],[16,1,false]];
 const [x,y]=railOrigin(m);
 return [[x+(m.right?1:0),y,!m.right]];
}
// A field arriving on the narrow edge of a mounted rail needs half a
// pitch of additional clearance. The rail contacts stay on their original
// buses. Only the newly docked group moves to make space for the shoulder.
function shortRailEdge(a,b){
 const strip=isStrip(a)?a:b,field=strip===a?b:a;
 if(!isStrip(strip)||strip.shared||!bareField(field))return null;
 const left=bounds(strip).r===field.x,right=bounds(field).r===strip.x;
 if(!(left||right)||right===!!strip.right)return null;
 return {strip,field,right};
}
function railSide(m,right){
 const q={...m};
 if(right)q.right=true;else delete q.right;
 return q;
}
// Resolve ownership BEFORE moving anything. Pins on the other board stay put,
// even if the moving board passes over a previous pin's world position.
function relocate(d,ids,delta,joint=null,preview=false){
 const moving=h=>ids.has(socket(d,h)?.m.id);
 const move=h=>shifted(h,delta);
 const translate=m=>ids.has(m.id)?{...m,x:round(m.x+delta[0]),y:round(m.y+delta[1])}:m;
 let stripId=0,inset=0,expanded=null;
 if(joint){
  const edge=shortRailEdge(...joint.map(id=>translate(byId(d,id))));
  if(edge){
   const {strip,field,right}=edge;
   if(groupOf(d,strip.id).size===1){
    // A loose strip can simply face the other way.
    stripId=strip.id;inset=right?.5:-.5;
   }else{
    expanded=strip.id;
    const dx=(right?-.5:.5)*(ids.has(field.id)?1:-1);
    delta=plus(delta,[dx,0]);
   }
  }
 }
 const boards=d.boards.map(m=>{
  const q=translate(m);
  if(q.id===stripId)return railSide(q,inset>0);
  if(q.id===expanded)return {...q,shared:true,x:round(q.x-(q.right?0:.5))};
  return q;
 });
 const next={...d,boards,joints:joint?[...d.joints,joint]:d.joints};
 if(!validLayout(next))return null;
 next.items=d.items.map(p=>{
  if(p.type==='text')return ids.has(moduleAt(d,p.a)?.id)?{...p,a:move(p.a)}:p;
  const shift=h=>{
   const v=moving(h)?delta:[0,0];
   return stripId&&socket(d,h).m.id===stripId?plus(v,[inset,0]):v;
  };
  return repositionPart(d,p,shift);
 });
 // During a rigid drag, contacts retain their local sockets. Validate the
 // complete candidate once at release, before saving it to undo history.
 return preview||next.items.every(p=>fitsModules(next,p))?next:null;
}
// Old projects may already have jumpers on the short side. Rejoin that
// branch after reading the contacts in their original coordinate system.
function upgradeRailSpacing(d){
 for(const joint of d.joints){
  const edge=shortRailEdge(...joint.map(id=>byId(d,id)));
  if(!edge)continue;
  const split={...d,joints:d.joints.filter(j=>j!==joint)};
  const attach=id=>relocate(split,groupOf(split,id),[0,0],joint);
  const next=attach(edge.field.id)||attach(edge.strip.id);
  // A crowded drawing must remain loadable even if neither side can move.
  if(next)d={...next,joints:d.joints};
 }
 return d;
}
// Remove an unused shoulder on detach. Translating the strip origin in the
// opposite direction to its local inset keeps the contacts fixed in space.
function trimRailEdges(d){
 let changed=false;
 const boards=d.boards.map(m=>{
  if(!m.shared)return m;
  const neighbors=d.joints.filter(j=>j.includes(m.id)).map(j=>byId(d,j.find(id=>id!==m.id)));
  const onLeft=neighbors.some(n=>bounds(n).r===m.x);
  const onRight=neighbors.some(n=>bounds(m).r===n.x);
  if(onLeft&&onRight)return m;
  const right=onLeft||!onRight&&!!m.right,q=railSide(m,right);
  delete q.shared;
  if(!right)q.x=round(q.x+.5);
  if(!neighbors.every(n=>seam(q,n)))return m;
  changed=true;return q;
 });
 return changed?{...d,boards}:d;
}
function repositionPart(d,p,shift){
 const a=shift(p.a),b=p.b?shift(p.b):a;
 if(eq(a,[0,0])&&eq(b,[0,0]))return p;
 const q={...p,a:shifted(p.a,a)};
 if(p.b)q.b=shifted(p.b,b);
 if(p.via)q.via=p.via.map((h,i)=>{
  const t=(i+1)/(p.via.length+1);
  return shifted(h,plus(scale(a,1-t),scale(b,t)));
 });
 if(p.b&&!eq(a,b)&&movableBody(p)){
  q.body=precise(minus(plus(center(d,p),bodyOffset(d,p)),center(d,q)));
 }
 return q;
}
function dockDelta(a,b,side){
 const u=bounds(a),v=bounds(b);
 return precise(({left:[v.x-u.r,v.y-u.y],right:[v.r-u.x,v.y-u.y],
  top:[v.x-u.x,v.y-u.b],bottom:[v.x-u.x,v.b-u.y]})[side]);
}
function dock(d,id,target,side){
 const ids=groupOf(d,id);
 if(ids.has(target))return null;
 const a=byId(d,id),b=byId(d,target);
 return relocate(d,ids,dockDelta(a,b,side),[id,target]);
}
function slide(d,id,delta,snap=true,preview=false){
 const ids=groupOf(d,id),candidates=[];
 if(snap)for(const m of d.boards){
  if(!ids.has(m.id)||m.kind==='uno')continue;
  for(const n of d.boards){
   if(ids.has(n.id)||n.kind==='uno')continue;
   for(const side of ['left','right','top','bottom']){
    const offset=dockDelta(m,n,side),axis=side==='left'||side==='right'?0:1;
    const gap=Math.abs(delta[axis]-offset[axis]);
    if(gap>1.05)continue;
    const along=delta[1-axis]-offset[1-axis];
    const shift=Math.abs(along)<=1.05?0:Math.round(along);
    offset[1-axis]=round(offset[1-axis]+shift);
    candidates.push({offset,joint:[m.id,n.id],score:gap+Math.abs(along-shift)*.1+(shift?.18:0)+(isStrip(m)?.04:0)});
   }
  }
 }
 candidates.sort((a,b)=>a.score-b.score);
 for(const c of candidates){
  const result=relocate(d,ids,c.offset,c.joint,preview);
  if(result)return result;
 }
 return relocate(d,ids,delta,null,preview);
}
function release(d,id,other=null){
 const joints=d.joints.filter(j=>!j.includes(id)||other!==null&&!j.includes(other));
 const next=trimRailEdges({...d,joints});
 const conflict=d.items.find(p=>!fitsModules(next,p));
 if(conflict)return {conflict};
 if(other===null){
  let spread=next;
  for(const edge of d.joints.filter(j=>j.includes(id))){
   const neighbor=edge.find(n=>n!==id);
   spread=slideApart(spread,neighbor,id,d);
  }
  return {next:spread};
 }
 return {next:slideApart(next,id,other,d)};
}
function slideApart(d,id,mate,before){
 // Leave a visible gap when possible. At a tight seam, keep both groups
 // exactly where they are and let the user drag them apart.
 const ids=groupOf(d,id);
 const a=bounds(byId(before,id)),b=bounds(byId(before,mate));
 const unit=a.r===b.x?[-1,0]:a.x===b.r?[1,0]:a.b===b.y?[0,-1]:[0,1];
 const gap=isStrip(byId(d,id))?4:2;
 return relocate(d,ids,scale(unit,gap))||relocate(d,ids,unit)||d;
}

// Named blank modules and two editable examples. The example coordinates for
// the Uno are looked up by label instead of duplicating the header spacing.
const moduleChoices=[
 ['mini','小型面包板','170',17],['uno','Arduino Uno R3','',27],
 ['half','双列面包板','400',30],['full','双列面包板','830',63],
 ['single','单列面包板','',0],['core','无电源轨面包板','',0],['rail','双列电源轨','',0]
];
function moduleTitle(m){
 return m.kind==='uno'?'Arduino Uno R3':tr(({core:'面包板主体',mini:'小型面包板',rail:'双列电源轨',single:'单列面包板'})[m.kind]);
}
function createBoard(d,key,x,y,rows=d.rows,standardLength=false){
 const choice=moduleChoices.find(q=>q[0]===key);
 const dual=['half','full'].includes(key);
 const standard=dual||standardLength&&['core','rail'].includes(key)&&[30,63].includes(rows);
 return addModule(d,dual?'dual':key,x,y,choice[3]||rows,standard,!d.boards.length&&(dual||key==='single'));
}
function freshBoard(key,rows=20){
 const d={...blank(),version:2,boards:[],joints:[],rows,power:false};
 createBoard(d,key,0,0);
 return d;
}
function unoExample(){
 const d=freshBoard('uno');
 d.title='Arduino 与小型面包板';
 const pin=name=>socketsOf(d.boards[0]).find(p=>p.name===name).at;
 createBoard(d,'mini',26,5);
 const put=(...args)=>d.items.push(makePart(d,...args));
 put('wire',pin('GND (D)'),[27.5,8],{color:'blue',via:[[23,10.4],[25.5,8]]});
 put('wire',pin('D13'),[27.5,13],{via:[[23,11.4],[25.5,13]]});
 put('resistor',[30.5,8],[30.5,11],{value:'330',offset:[-1.7,0]});
 put('led',[31.5,13],[31.5,11],{side:1});
 return d;
}
function externalExample(){
 const d=freshBoard('mini');
 d.title='跨板外接元件';
 createBoard(d,'mini',22,0);
 const put=(...args)=>d.items.push(makePart(d,...args));
 put('wire',[12.5,4],[23.5,4],{color:'blue'});
 put('external',[11.5,8],[24.5,8],{body:[0,3.7]});
 put('resistor',[9.5,4],[9.5,8],{value:'47',offset:[-1.48,0]});
 put('led',[26.5,8],[26.5,4],{side:1});
 return d;
}

// Keep the original one-click single/dual setting for a self-contained
// custom board after it has been moved. Standard boards keep their actual
// bus patterns and count, and individual strips can always be detached.
function adjustableAssembly(d,m){
 if(!m||m.standard)return null;
 const ids=groupOf(d,m.id);
 if(m.kind==='single'&&ids.size===1)return {core:m,mode:1};
 if(ids.size!==3)return null;
 const members=d.boards.filter(q=>ids.has(q.id));
 const core=members.find(q=>q.kind==='core'&&!q.standard);
 if(!core)return null;
 const strip=right=>members.find(q=>isStrip(q)&&!q.standard&&!!q.right===right&&q.rows===core.rows&&q.y===core.y&&
  (right?bounds(core).r===q.x:bounds(q).r===core.x));
 const left=strip(false),right=strip(true);
 return left&&right?{core,left,right,mode:2}:null;
}
function changeRails(d,unit,mode){
 if(!unit||unit.mode===mode)return {next:d};
 const {core,left,right}=unit,ids=groupOf(d,core.id);
 const next={...d,boards:d.boards.filter(q=>!ids.has(q.id)),joints:d.joints.filter(([id])=>!ids.has(id))};
 const x=core.x,y=core.y,rows=core.rows,id=core.id;
 const shifts=new Map();
 if(mode===1){
  for(const m of [left,right])for(const pin of socketsOf(m)){
   const inner=pin.bus===(m.right?'P0':'P1');
   shifts.set(pin.at.join(),inner?null:[m.right?-2:2,0]);
  }
  const conflict=d.items.find(p=>contacts(p).some(h=>shifts.get(h.join())===null));
  if(conflict)return {conflict};
  next.boards.push({id,kind:'single',x:round(x-1.5),y,rows,...(left.supply||right.supply?{supply:true}:{})});
 }else{
  for(const pin of socketsOf(core))if(!pin.main)shifts.set(pin.at.join(),[pin.bus==='P0'?-2:2,0]);
  const start=Math.max(...d.boards.map(q=>q.id))+1,feed=core.supply?{supply:true}:{};
  next.boards.push({id,kind:'core',x:round(x+1.5),y,rows},
   {id:start,kind:'rail',x:round(x-2),y,rows,...feed},
   {id:start+1,kind:'rail',x:round(x+15.5),y,rows,right:true,...feed});
  next.joints.push([id,start],[id,start+1]);
 }
 next.items=d.items.map(p=>p.type==='text'?p:repositionPart(d,p,h=>shifts.get(h.join())||[0,0]));
 if(next.boards.length===(mode===1?1:3))next.rails=mode;
 if(!validLayout(next)||next.items.some(p=>!fitsModules(next,p)))return {};
 return {next};
}
