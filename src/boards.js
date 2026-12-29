// The unit is 2.54 mm. Top-left module origins can lie between grid lines.
// Rail contacts are centered on their housing. Older drawings with different
// left and right shoulders are read using their original contact coordinates.
const bridgeTypes=['wire','speaker','external','battery','buzzer','aaHolder'];
const boardKinds=['core','single','mini','rail','uno','syb120','syb130'];
const maxModules=72;
const precise=p=>p.map(round);
const origin=m=>[m.x,m.y];
const shifted=(p,delta)=>precise(plus(p,delta));
const byId=(d,id)=>d.boards.find(m=>m.id===id);
const boardRef=m=>({uno:'UNO',mini:'M',core:'B',single:'B',rail:'P',syb120:'B',syb130:'B'})[m.kind]+m.id;
const isSyb=m=>m.kind==='syb120'||m.kind==='syb130';
const isStrip=m=>m.kind==='rail';
const bareField=m=>m.kind==='core'||m.kind==='mini';
const hasField=m=>['core','single','mini','syb120','syb130'].includes(m.kind);
// Nominal envelopes from the BB400 and BB830 data sheets. One drawing unit
// is a hole pitch. Use even thousandths so a half width survives a turn.
const pitchMM=2.54;
const spanMM=mm=>Math.round(mm*500/pitchMM)/500;
// The drawing doesn't specify the gauge between rail-pair centerlines.
// Average the two estimates from the outer and terminal-strip widths so
// the 30- and 63-row modules share one contact pattern at their ends.
const railGauge=spanMM(((54.3+34.54)/2+(54.6+35)/2)/2);
function boardSpec(width,length){
 const rail=round(spanMM(width)-railGauge);
 return {rail,core:round(railGauge-rail),length:spanMM(length)};
}
const boardSpecs={30:boardSpec(54.3,84),63:boardSpec(54.6,165.1)};
function localSize(m){
 if(m.kind==='uno')return [21,27];
 // Nominal housings. The field and both X/Y rails retain 2.54 mm pitch.
 if(isSyb(m))return [spanMM(45),spanMM(m.kind==='syb130'?185:175)];
 if(m.profile==='bb'){
  const spec=boardSpecs[m.rows];
  return [spec[m.kind],spec.length];
 }
 const extra=m.standard?(m.rows===30?3:2):1;
 return [({core:14,single:17,mini:14,rail:m.shared||m.profile==='grid'?4:3.5})[m.kind],m.rows+extra];
}
// x and y always locate the bounding box. Socket names, rail shoulders and
// the drawing all use the same local frame, with row 1 at the unturned top.
function dimensions(m){
 const size=localSize(m);
 return m.rot%2?size.reverse():size;
}
const boardVector=(m,delta)=>turn(delta,m.rot||0);
function boardCorner(m){
 if(!m.rot)return origin(m);
 const [w,h]=dimensions(m);
 return shifted(origin(m),m.rot===1?[w,0]:m.rot===2?[w,h]:[0,h]);
}
const boardPoint=(m,point)=>shifted(boardCorner(m),boardVector(m,point));
const boardLocal=(m,point)=>precise(turn(minus(point,boardCorner(m)),(4-(m.rot||0))%4));
function anchorModule(m,local,world){
 const [dx,dy]=minus(world,boardPoint(m,local));
 return {...m,x:round(m.x+dx),y:round(m.y+dy)};
}
function worldRect(m,x,y,w,h){
 const [x1,y1]=boardPoint(m,[x,y]),[x2,y2]=boardPoint(m,[x+w,y+h]);
 return {x:Math.min(x1,x2),y:Math.min(y1,y2),r:Math.max(x1,x2),b:Math.max(y1,y2)};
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
  if(singleLead(p))continue;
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
  regions.push(worldRect(m,x,-h,w,h));
 }
 return regions;
}
const edges={left:[-1,0],right:[1,0],top:[0,-1],bottom:[0,1]};
const opposite={left:'right',right:'left',top:'bottom',bottom:'top'};
const localNormal=(m,side)=>turn(edges[side],(4-(m.rot||0))%4);
// At 0 degrees the left and top carry tabs. Opposite sides carry slots.
const hasTab=(m,side)=>!!m.connectors&&localNormal(m,side).includes(-1);
const bothKeyed=(a,b)=>!!a.connectors&&!!b.connectors;
function sameLength(a,b){
 return a.rows===b.rows&&localSize(a)[1]===localSize(b)[1];
}
function edgesFit(a,b,side){
 const i=edges[side][0]?1:0;
 return sameLength(a,b)&&dimensions(a)[i]===dimensions(b)[i];
}
function canMate(a,b,side){
 if(!a||!b||a.kind==='uno'||b.kind==='uno'||!edges[side])return false;
 return !bothKeyed(a,b)||edgesFit(a,b,side)&&hasTab(a,opposite[side])!==hasTab(b,side);
}
// A flat side accepts a partial seam. Require three pitches of contact so
// corners that happen to touch do not bind the two assemblies.
function touchingSide(a,b){
 const u=bounds(a),v=bounds(b);
 if(Math.min(u.b,v.b)-Math.max(u.y,v.y)>=3){
  if(u.x===v.r)return 'right';
  if(u.r===v.x)return 'left';
 }
 if(Math.min(u.r,v.r)-Math.max(u.x,v.x)>=3){
  if(u.y===v.b)return 'bottom';
  if(u.b===v.y)return 'top';
 }
 return null;
}
function seam(a,b){
 const side=a&&b&&touchingSide(a,b);
 return !!side&&canMate(a,b,side)&&(!bothKeyed(a,b)||eq(dockDelta(a,b,side),[0,0]));
}
function validLayout(d){
 if(!d.boards.length||d.boards.length>maxModules)return false;
 const regions=d.boards.map(physicalRegions);
 return d.boards.every((m,i)=>Math.abs(m.x)<900&&Math.abs(m.y)<900&&
  !regions.slice(0,i).some(prev=>prev.some(a=>regions[i].some(b=>over(a,b)))))&&
  d.joints.every(([a,b])=>seam(byId(d,a),byId(d,b)));
}
// The two mounted strips on a dual board form its outside edges. A loose
// or shared strip can still be configured separately from either board.
function setConnectors(d,id,enabled){
 const board=byId(d,id);
 if(!board||board.kind==='uno')return null;
 const ids=new Set([id]);
 if(board.kind==='core')for(const pair of d.joints){
  if(!pair.includes(id))continue;
  const m=byId(d,pair.find(n=>n!==id));
  if(isStrip(m)&&!m.shared&&!d.joints.some(j=>j!==pair&&j.includes(m.id)&&bareField(byId(d,j.find(k=>k!==m.id))))&&
     (m.rot||0)===(board.rot||0)&&sameLength(m,board)&&
     localNormal(board,touchingSide(m,board))[0]&&boardLocal(board,boardCorner(m))[1]===0)ids.add(m.id);
 }
 const boards=d.boards.map(m=>{
  if(!ids.has(m.id))return m;
  const q={...m};
  if(enabled)q.connectors=true;else delete q.connectors;
  return q;
 });
 const next={...d,boards};
 return validLayout(next)?next:null;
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
function fieldOrigin(m){
 const [w,h]=localSize(m);
 return [round((w-11)/2),round((h-m.rows+1)/2)];
}
function railOrigin(m){
 const [w,h]=localSize(m);
 const x=m.profile?(w-1)/2:m.right||m.shared?1.5:1;
 const span=m.standard?(m.rows===63?58:28):m.rows-1;
 return [round(x),round((h-span)/2)];
}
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
// Cuts are stored as numbers of five-hole groups from the local first
// end. Empty positions alone don't split a bus. Keep the two columns
// separate so removing or restoring a strip never merges their layouts.
const hasRails=m=>isStrip(m)||m.kind==='single'||isSyb(m);
// A detachable strip carries two columns. Single and SYB boards have
// one column per side. The edition changes the ink, not its visibility.
const validMarks=value=>['auto','on','off'].includes(value);
const showMarks=(mode,dual)=>mode==='on'||mode==='auto'&&dual;
const moduleStripes=(d,m)=>hasRails(m)&&showMarks(m.marks??d.marks,isStrip(m));
function withMarks(m,mode='auto'){
 const q={...m};
 if(mode==='auto')delete q.marks;
 else q.marks=mode;
 return q;
}
function commonMarks(targets){
 const mode=targets[0].marks??'auto';
 return targets.every(m=>(m.marks??'auto')===mode)?mode:'';
}
// Older drawings had one switch for the whole page. Transfer its value
// to the existing rails only, so new boards always start at their defaults.
function localizeMarks(d){
 if(d.marks==='auto'&&!d.stripMarks)return;
 d.boards=d.boards.map(m=>hasRails(m)?withMarks(m,m.marks??d.stripMarks?.[m.right?1:0]??d.marks):m);
 d.marks='auto';delete d.stripMarks;
}
function setRailMarks(d,targets,mode){
 if(d.boards)return {...d,boards:d.boards.map(m=>targets.includes(m)?withMarks(m,mode):m)};
 // Preserve the original single-board geometry until a structural edit.
 const next={...d,marks:mode};
 delete next.stripMarks;
 if(d.rails===2&&targets.length===1){
  const pair=d.stripMarks?.slice()??[d.marks,d.marks];
  pair[targets[0].right?1:0]=mode;
  if(pair[0]!==pair[1]){next.marks='auto';next.stripMarks=pair}
 }
 return next;
}
const railGroups=m=>Math.ceil(railRows(m).length/5);
const railCuts=(m,side=0)=>m.cuts?.[side]||[];
function defaultCuts(m){
 const n=railGroups(m);
 return m.kind==='syb130'?[4,7]:n>1?[Math.floor(n/2)]:[];
}
function withCuts(m,a,b=a){
 const q={...m},n=railGroups(m);
 const cuts=[a,b].map(list=>list.filter(i=>i<n));
 if(cuts.some(list=>list.length))q.cuts=cuts;
 else delete q.cuts;
 return q;
}
function railLengths(m,cuts){
 const ends=[0,...cuts.map(i=>5*i),railRows(m).length];
 return ends.slice(1).map((v,i)=>v-ends[i]);
}
function railBus(m,j,i){
 const cuts=railCuts(m,j);
 return 'P'+j+(cuts.length?'s'+cuts.filter(n=>i>=6*n).length:'');
}
function railColumns(m){
 if(isStrip(m)){
  const [x]=railOrigin(m);return [x,x+1];
 }
 const [x]=fieldOrigin(m);
 return isSyb(m)?[x+13,x-2]:[x-2,x+13];
}
const modulePins=new WeakMap();
function socketsOf(m){
 if(modulePins.has(m))return modulePins.get(m);
 const pins=[];
 const put=(x,y,name,bus,main=false)=>{
  const local=[round(x),round(y)];
  pins.push({local,at:boardPoint(m,local),name,bus,main,m});
 };
 if(m.kind==='uno'){
  for(const [x,y,names] of unoHeaders)names.forEach((name,i)=>put(x,round(y+i),name==='GND'?name+' ('+(x===1?i-4:'D')+')':name,'H'+x+'-'+(y+i)));
  for(const [header,pts] of unoAux)pts.forEach(([x,y],i)=>{
   const signal=header==='JP2'?['PB4','PB6','PB5','PB7'][i]:ispSignals[i];
   put(x,y,header+' '+(i+1)+' · '+signal,header+'-'+i);
  });
 }else if(isStrip(m)){
  const [x,y]=railOrigin(m);
  for(const dx of [0,1])for(const i of railRows(m))put(x+dx,y+i,(dx?'−':'+')+(i+1),railBus(m,dx,i));
 }else{
  const [x,y]=fieldOrigin(m);
  const syb=isSyb(m);
  // In the book, A and X are above the trench and column 1 is on the left.
  for(const col of strips)for(let i=0;i<m.rows;i++)put(x+(syb?11-col:col),y+i,'ABCDEFGHIJ'[strips.indexOf(col)]+(i+1),(col<5?'A':'F')+i,true);
  if(syb||m.kind==='single')for(const [j,rx] of railColumns(m).entries())for(const i of railRows(m)){
   put(rx,y+i,(syb?'XY'[j]:(j?'−':'+'))+(i+1),railBus(m,j,i));
  }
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
 if(p.b&&eq(p.a,p.b)||!distinctLegs(p)||p.body&&!free(p.body)||p.via&&!p.via.every(free))return false;
 if(unpinned(p))return free(p.a);
 const pins=contacts(p).map(h=>socket(d,h));
 if(!pins.length||pins.some(q=>!q||(!p.b&&!p.legs&&!singleLead(p)&&!q.main)))return false;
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
  if(kind==='mini'&&rows!==17||kind==='uno'&&rows!==27||kind==='syb120'&&rows!==60||kind==='syb130'&&rows!==65)bad();
  const m={id,kind,x,y,rows};
  if(src.rot!==undefined){
   if(![0,1,2,3].includes(src.rot))bad();
   m.rot=src.rot;
  }
  if(src.connectors!==undefined){
   if(typeof src.connectors!=='boolean'||kind==='uno')bad();
   if(src.connectors)m.connectors=true;
  }
  if(src.standard){
   if(!['core','rail'].includes(kind)||![30,63].includes(rows))bad();
   m.standard=true;
  }
  if(src.profile!==undefined){
   if(src.profile==='bb' ? !m.standard : kind!=='rail'||!['grid','centered'].includes(src.profile))bad();
   m.profile=src.profile;
  }
  if(src.right){if(!isStrip(m))bad();m.right=true}
  if(src.shared){if(!isStrip(m)||m.profile)bad();m.shared=true}
  if(src.marks!==undefined){
   if(!hasRails(m)||!validMarks(src.marks))bad();
   m.marks=src.marks;
  }
  if(src.cuts!==undefined){
   if(!hasRails(m)||!Array.isArray(src.cuts)||src.cuts.length!==2)bad();
   const n=railGroups(m);
   for(const list of src.cuts)if(!Array.isArray(list)||list.length>=n||
    list.some((v,i)=>!Number.isInteger(v)||v<1||v>=n||i&&v<=list[i-1]))bad();
   m.cuts=src.cuts.map(list=>list.slice());
  }
  if(src.supply&&!['single','rail'].includes(kind))bad();
  return m;
 });
 localizeMarks(d);
 for(const j of obj.joints){
  if(!Array.isArray(j)||j.length!==2||!j.every(x=>ids.has(x))||groupOf(d,j[0]).has(j[1]))bad();
  d.joints.push(j.slice());
 }
 if(!validLayout(d))bad();
}
function addModule(d,kind,x,y,rows,standard=false){
 const id=Math.max(0,...d.boards.map(m=>m.id))+1;
 const unit=(id,kind,x,y)=>({id,kind,x:round(x),y:round(y),rows,
  ...(isSyb({kind})?{rot:3}:{}),
  ...(standard?{standard:true,profile:'bb'}:kind==='rail'?{profile:'grid'}:{})});
 if(kind==='dual'){
  const {rail,core}=standard?boardSpecs[rows]:{rail:4,core:14};
  d.boards=[...d.boards,unit(id,'core',x+rail,y),unit(id+1,'rail',x,y),
   {...unit(id+2,'rail',x+rail+core,y),right:true}];
  d.joints=[...d.joints,[id,id+1],[id,id+2]];
 }else d.boards=[...d.boards,unit(id,kind,x,y)];
 return id;
}
// Convert only on a structural edit. Rendering and saving an old project
// without a board edit leave its original coordinates and metadata intact.
function workspace(source){
 if(source.boards)return source;
 const d=clone(source);
 for(const p of d.items){
  if((p.type==='external'||isBattery(p))&&!p.body)p.body=bodyOffset(source,p);
  p.a=project(source,p.a);
  if(p.b)p.b=project(source,p.b);
  if(p.legs)p.legs=p.legs.map(h=>project(source,h));
  if(p.via)p.via=p.via.map(h=>project(source,h));
 }
 d.version=2;d.boards=[];d.joints=[];
 addModule(d,d.rails===2?'dual':'single',d.rails===2?-5.5:-3,-1,d.rows);
 localizeMarks(d);
 return d;
}
function moduleAt(d,[x,y]){
 return d.boards.find(m=>physicalRegions(m).some(q=>x>=q.x&&x<=q.r&&y>=q.y&&y<=q.b));
}
function importSupplies(d,modules,value){
 for(const source of modules){
  if(!source.supply)continue;
  const m=byId(d,source.id),rot=m.rot||0;
  const [x,y]=railOrigin(m);
  const pins=m.kind==='single'?[[1,1,true],[16,1,false]]:[[x+(m.right?1:0),y,!m.right]];
  for(const [cx,cy,pos] of pins){
   const part=makePart(d,'power',boardPoint(m,[cx,cy]),null,{rot,polarity:pos?'+':'-',value:pos?value:''});
   d.items.push(part);
  }
 }
}
// A field arriving on the narrow edge of a mounted rail needs half a
// pitch of additional clearance. The rail contacts stay on their original
// buses. Only the newly docked group moves to make space for the shoulder.
function shortRailEdge(a,b){
 const strip=isStrip(a)?a:b,field=strip===a?b:a;
 if(!isStrip(strip)||strip.shared||strip.profile||!bareField(field))return null;
 const side=touchingSide(field,strip);
 if(!side)return null;
 const [x]=localNormal(strip,side),right=x===-1;
 if(!x||right===!!strip.right)return null;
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
 let stripId=0,inset=0,expanded=null,faceRight=false;
 if(joint){
  const pair=joint.map(id=>translate(byId(d,id)));
  if(!seam(...pair))return null;
  const strip=pair.find(isStrip),field=pair.find(bareField);
  if(strip?.profile&&field&&groupOf(d,strip.id).size===1){
   const [x]=localNormal(strip,touchingSide(field,strip));
   if(x){stripId=strip.id;faceRight=x<0}
  }
  const edge=shortRailEdge(...pair);
  if(edge){
   const {strip,field,right}=edge;
   if(groupOf(d,strip.id).size===1){
    // A loose strip can simply face the other way.
    stripId=strip.id;inset=right?.5:-.5;faceRight=right;
   }else{
    expanded=strip.id;
    const dx=(right?-.5:.5)*(ids.has(field.id)?1:-1);
    delta=plus(delta,boardVector(strip,[dx,0]));
   }
  }
 }
 const boards=d.boards.map(m=>{
  const q=translate(m);
  if(q.id===stripId)return railSide(q,faceRight);
  if(q.id===expanded){
   const wide={...q,shared:true};
   return anchorModule(wide,railOrigin(wide),boardPoint(q,railOrigin(q)));
  }
  return q;
 });
 const next={...d,boards,joints:joint?[...d.joints,joint]:d.joints};
 if(!validLayout(next))return null;
 next.items=d.items.map(p=>{
  if(unpinned(p))return ids.has(moduleAt(d,p.a)?.id)?{...p,a:move(p.a)}:p;
  const shift=h=>{
   const v=moving(h)?delta:[0,0];
   return stripId&&socket(d,h).m.id===stripId?plus(v,boardVector(byId(d,stripId),[inset,0])):v;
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
 // Retain old board envelopes and each socket's identity. Only correct the
 // asymmetric inset on older presets and rails already joined end to end.
 const shifts=new Map();
 const boards=d.boards.map(m=>{
  if(!isStrip(m)||m.profile||m.shared)return m;
  if(!m.standard&&!d.joints.some(pair=>{
   if(!pair.includes(m.id))return false;
   const n=byId(d,pair.find(id=>id!==m.id));
   return isStrip(n)&&localNormal(m,touchingSide(n,m))[1]!==0;
  }))return m;
  const q={...m,profile:'centered'};
  shifts.set(m.id,minus(boardPoint(q,railOrigin(q)),boardPoint(m,railOrigin(m))));
  return q;
 });
 if(!shifts.size)return d;
 const items=d.items.map(p=>unpinned(p)?p:repositionPart(d,p,h=>shifts.get(socket(d,h).m.id)||[0,0]));
 const next={...d,boards,items};
 return items.every(p=>fitsModules(next,p))?next:d;
}
// Remove an unused shoulder on detach. Translating the strip origin in the
// opposite direction to its local inset keeps the contacts fixed in space.
function trimRailEdges(d){
 let changed=false;
 const boards=d.boards.map(m=>{
  if(!m.shared)return m;
  const neighbors=d.joints.filter(j=>j.includes(m.id)).map(j=>byId(d,j.find(id=>id!==m.id)));
  const normals=neighbors.map(n=>localNormal(m,touchingSide(n,m))[0]);
  const onLeft=normals.includes(-1),onRight=normals.includes(1);
  if(onLeft&&onRight)return m;
  const right=onLeft||!onRight&&!!m.right,q=railSide(m,right);
  delete q.shared;
  const narrow=anchorModule(q,railOrigin(q),boardPoint(m,railOrigin(m)));
  if(!neighbors.every(n=>seam(narrow,n)))return m;
  changed=true;return narrow;
 });
 return changed?{...d,boards}:d;
}
function repositionPart(d,p,shift){
 const a=shift(p.a),b=p.b?shift(p.b):a;
 if(p.legs){
  const shifts=p.legs.map(shift),rigid=shifts.every(delta=>eq(delta,a));
  if(rigid&&eq(a,[0,0]))return p;
  const q={...p,a:shifted(p.a,a),legs:p.legs.map((h,i)=>shifted(h,shifts[i]))};
  return rigid?q:keepTransistorPosition(d,p,q);
 }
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
// A longer board or a protruding USB socket may swing into a neighbor.
// When that happens, find the shortest clear slide along either axis.
function rotationShift(boards,ids){
 const moving=boards.filter(m=>ids.has(m.id)).flatMap(physicalRegions);
 const fixed=boards.filter(m=>!ids.has(m.id)).flatMap(physicalRegions);
 if(!moving.some(u=>fixed.some(v=>over(u,v))))return [0,0];
 const candidates=[];
 for(const [lo,hi,cross,end] of [['x','r','y','b'],['y','b','x','r']]){
  const spans=[];
  for(const u of moving)for(const v of fixed){
   if(u[cross]<v[end]&&u[end]>v[cross])spans.push([v[lo]-u[hi],v[hi]-u[lo]]);
  }
  for(const dir of [-1,1]){
   let step=0;
   for(const [a,b] of spans.sort((p,q)=>dir>0?p[0]-q[0]:q[1]-p[1])){
    if(a<step&&step<b)step=dir*Math.ceil((dir>0?b:-a)*2+1)/2;
   }
   candidates.push(lo==='x'?[step,0]:[0,step]);
  }
 }
 return candidates.sort((a,b)=>Math.hypot(...a)-Math.hypot(...b))[0];
}
// Rotate a connected assembly as one rigid body. Always look up ownership
// on the original drawing, including when two sockets exchange positions.
function rotateBoard(d,id,steps=1){
 if(!byId(d,id)||!Number.isInteger(steps))return null;
 const n=(steps%4+4)%4;
 if(!n)return d;
 const ids=groupOf(d,id),box=extent(d.boards.filter(m=>ids.has(m.id)));
 // Round the pivot once in the same member's axes. Rounding half a
 // thousandth independently at every edge can otherwise open a seam.
 const ref=d.boards.find(m=>ids.has(m.id));
 const twice=turn([box.x+box.r,box.y+box.b],4-(ref.rot||0));
 const pivot=boardVector(ref,twice.map(x=>Math.round(Math.round(x*1000)/2)/1000));
 const spin=pt=>shifted(pivot,turn(minus(pt,pivot),n));
 const turned=d.boards.map(m=>{
  if(!ids.has(m.id))return m;
  const q={...m,rot:((m.rot||0)+n)%4};
  if(!q.rot)delete q.rot;
  return anchorModule(q,[0,0],spin(boardCorner(m)));
 });
 const delta=rotationShift(turned,ids);
 const boards=turned.map(m=>ids.has(m.id)?{...m,x:round(m.x+delta[0]),y:round(m.y+delta[1])}:m);
 const rotate=pt=>shifted(spin(pt),delta);
 const next={...d,boards};
 if(!validLayout(next))return null;
 const moving=h=>ids.has(socket(d,h)?.m.id);
 next.items=d.items.map(p=>{
  const a=unpinned(p)?ids.has(moduleAt(d,p.a)?.id):moving(p.a);
  const b=p.b?moving(p.b):a;
  if(!a&&!b)return p;
  if(a!==b)return repositionPart(d,p,h=>moving(h)?minus(rotate(h),h):[0,0]);
  const q={...p,a:rotate(p.a),rot:(p.rot+n)%4};
  if(p.b)q.b=rotate(p.b);
  if(p.legs)q.legs=p.legs.map(rotate);
  if(p.via)q.via=p.via.map(rotate);
  if(p.body)q.body=turn(p.body,n).map(x=>x||0);
  if(p.offset)q.offset=turn(p.offset,n).map(x=>x||0);
  return q;
 });
 return next.items.every(p=>fitsModules(next,p))?next:null;
}
function dockDelta(a,b,side){
 const u=bounds(a),v=bounds(b);
 const delta=({left:[v.x-u.r,v.y-u.y],right:[v.r-u.x,v.y-u.y],
  top:[v.x-u.x,v.y-u.b],bottom:[v.x-u.x,v.b-u.y]})[side];
 // At the end of a board align its socket centerline, even if the two
 // molded housings differ slightly in width.
 if(a.kind===b.kind&&localNormal(a,side)[1]&&localNormal(b,side)[1]){
  const i=edges[side][0]?1:0;
  const center=m=>boardPoint(m,[isStrip(m)?railOrigin(m)[0]+.5:localSize(m)[0]/2,0])[i];
  delta[i]=center(b)-center(a);
 }
 return precise(delta);
}
function dock(d,id,target,side){
 const ids=groupOf(d,id);
 if(ids.has(target))return null;
 const a=byId(d,id),b=byId(d,target);
 if(!canMate(a,b,side))return null;
 return relocate(d,ids,dockDelta(a,b,side),[id,target]);
}
function slide(d,id,delta,snap=true,preview=false){
 const ids=groupOf(d,id),candidates=[];
 if(snap)for(const m of d.boards){
  if(!ids.has(m.id)||m.kind==='uno')continue;
  for(const n of d.boards){
   if(ids.has(n.id)||n.kind==='uno')continue;
   for(const side of Object.keys(edges)){
    if(!canMate(m,n,side))continue;
    const offset=dockDelta(m,n,side),axis=edges[side][0]?0:1,along=1-axis;
    const gap=Math.abs(delta[axis]-offset[axis]);
    if(gap>1.05)continue;
    // Snap either end when close. Away from the ends a flat edge keeps the
    // user's longitudinal position, including a half-pitch offset.
    const shift=delta[along]-offset[along];
    let partial=false;
    if(Math.abs(shift)>1.05){
     if(bothKeyed(m,n))continue;
     const end=dimensions(n)[along]-dimensions(m)[along];
     partial=Math.abs(shift-end)>1.05;
     offset[along]=partial?delta[along]:round(offset[along]+end);
    }
    const score=gap+.1*Math.abs(delta[along]-offset[along])+(partial?.3:0)+(isStrip(m)!==isStrip(n)?.18:0);
    candidates.push({offset,joint:[m.id,n.id],score});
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
 ['syb120','SYB-120','700',60],['syb130','SYB-130','760',65],
 ['single','单列面包板','',0],['core','无电源轨面包板','',0],['rail','双列电源轨','',0]
];
function moduleTitle(m){
 if(isSyb(m))return m.kind==='syb130'?'SYB-130':'SYB-120';
 return m.kind==='uno'?'Arduino Uno R3':tr(({core:'面包板主体',mini:'小型面包板',rail:'双列电源轨',single:'单列面包板'})[m.kind]);
}
function createBoard(d,key,x,y,rows=d.rows,standardLength=false,mode='auto'){
 const choice=moduleChoices.find(q=>q[0]===key);
 const dual=['half','full'].includes(key);
 const standard=dual||standardLength&&['core','rail'].includes(key)&&[30,63].includes(rows);
 const id=addModule(d,dual?'dual':key,x,y,choice[3]||rows,standard);
 if(mode==='split'||mode==='auto'&&key==='syb130')d.boards=d.boards.map(m=>
  m.id>=id&&hasRails(m)?withCuts(m,defaultCuts(m)):m);
 return id;
}
function freshBoard(key,rows=20,mode='auto'){
 const d={...blank(),version:2,boards:[],joints:[],rows};
 createBoard(d,key,0,0,rows,false,mode);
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
 const strip=right=>members.find(q=>isStrip(q)&&!q.standard&&!q.shared&&!!q.right===right&&q.rows===core.rows&&
  eq(boardLocal(core,boardCorner(q)),[right?14:-localSize(q)[0],0]));
 const left=strip(false),right=strip(true);
 return left&&right?{core,left,right,mode:2}:null;
}
function changeRails(d,unit,mode){
 if(!unit||unit.mode===mode)return {next:d};
 const {core,left,right}=unit,ids=groupOf(d,core.id);
 const next={...d,boards:d.boards.filter(q=>!ids.has(q.id)),joints:d.joints.filter(([id])=>!ids.has(id))};
 const {rows,id}=core;
 const piece=(id,kind,dx,extra={})=>anchorModule({id,kind,x:0,y:0,rows,...(core.rot?{rot:core.rot}:{}),
  ...(core.connectors?{connectors:true}:{}),...extra},
  [0,0],boardPoint(core,[dx,0]));
 const shifts=new Map();
 if(mode===1){
  for(const m of [left,right])for(const pin of socketsOf(m)){
   const inner=pin.bus.startsWith(m.right?'P0':'P1');
   shifts.set(pin.at.join(),inner?null:boardVector(core,[m.right?-2:2,0]));
  }
  const conflict=d.items.find(p=>contacts(p).some(h=>shifts.get(h.join())===null));
  if(conflict)return {conflict};
  const single=withCuts(piece(id,'single',-1.5),railCuts(left,0),railCuts(right,1));
  next.boards.push(withMarks(single,commonMarks([left,right])||'auto'));
 }else{
  for(const pin of socketsOf(core))if(!pin.main)shifts.set(pin.at.join(),boardVector(core,[pin.bus.startsWith('P0')?-2:2,0]));
  const start=Math.max(...d.boards.map(q=>q.id))+1;
  const strip=(m,side)=>withMarks(withCuts(m,railCuts(core,side)),core.marks);
  next.boards.push(piece(id,'core',1.5),strip(piece(start,'rail',-2.5,{profile:'grid'}),0),
   strip(piece(start+1,'rail',15.5,{profile:'grid',right:true}),1));
  next.joints.push([id,start],[id,start+1]);
 }
 next.items=d.items.map(p=>unpinned(p)?p:repositionPart(d,p,h=>shifts.get(h.join())||[0,0]));
 if(next.boards.length===(mode===1?1:3))next.rails=mode;
 if(!validLayout(next)||next.items.some(p=>!fitsModules(next,p)))return {};
 return {next};
}
