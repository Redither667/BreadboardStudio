const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const source=['locale','model','boards','artwork','profiles','render','more','panels'].map(
 name=>fs.readFileSync(path.join(__dirname,'../src',name+'.js'),'utf8')).join('\n');
const {blank,sample,freshBoard,createBoard,unoExample,externalExample,workspace,holes,pinName,socketsOf,
 socket,layout,relocate,release,dock,slide,groupOf,readProject,svgText,makePart,contacts,fits,shifted,
 center,bodyOffset,project,dimensions,clone,adjustableAssembly,changeRails,nearestSocket,rotateBoard,boardLocal,boardPoint,hasTab,dockDelta,seam,edges,boardVector,setConnectors,connectorEdges}=Function(source+'\nreturn {blank,sample,freshBoard,createBoard,unoExample,externalExample,workspace,holes,pinName,socketsOf,socket,layout,relocate,release,dock,slide,groupOf,readProject,svgText,makePart,contacts,fits,shifted,center,bodyOffset,project,dimensions,clone,adjustableAssembly,changeRails,nearestSocket,rotateBoard,boardLocal,boardPoint,hasTab,dockDelta,seam,edges,boardVector,setConnectors,connectorEdges}')();
const verify=d=>{
 assert.deepEqual(readProject(clone(d)),d);
 assert.equal(layout(d).points.length,layout(d).index.size);
 for(const ed of [2,3])for(const view of ['xray','board','parts']){
  const raw=svgText({...d,ed,view});
  assert(!/undefined|NaN|Infinity|data-board=|data-frame=|(?:width|height)="-/.test(raw));
  const ids=Array.from(raw.matchAll(/ id="([^"]+)"/g),m=>m[1]);
  assert.equal(ids.length,new Set(ids).size);
 }
};
const terminalMap=d=>d.items.map(p=>contacts(p).map(h=>pinName(h,d)));
for(let i=0;i<4;i++){
 const original=sample(i);
 const d=workspace(original);
 assert.deepEqual(holes(original).map(h=>project(original,h).join()).sort(),holes(d).map(h=>h.join()).sort());
 verify(d);
 const a=relocate(d,groupOf(d,1),[.5,-2]);
 verify(a);
 assert.deepEqual(terminalMap(a),terminalMap(d));
 for(const [k,q] of a.items.entries()){
  const p=d.items[k];
  assert.deepEqual(q.a,shifted(p.a,[.5,-2]));
  if(p.b)assert.deepEqual(q.b,shifted(p.b,[.5,-2]));
  if(p.via)assert.deepEqual(q.via,p.via.map(h=>shifted(h,[.5,-2])));
 }
}
for(const [key,count] of [['mini',170],['half',400],['full',830],['uno',48]]){
 const d=freshBoard(key);verify(d);assert.equal(holes(d).length,count);
 if(key==='uno'){
  const pins=socketsOf(d.boards[0]);
  const at=name=>pins.find(q=>q.name===name).at;
  assert.deepEqual(dimensions(d.boards[0]),[21,27]);
  assert.deepEqual(at('D13'),[20,11.4]);assert.deepEqual(at('D8'),[20,16.4]);
  assert.deepEqual(at('D7'),[20,18]);assert.deepEqual(at('A5'),[1,25]);
  assert.deepEqual(at('ICSP 1 · MISO'),[12,25.05]);assert.deepEqual(at('JP2 3 · PB5'),[16.7,8.2]);
  assert.equal(new Set(pins.map(p=>p.name)).size,48);
 }
 if(key==='half'||key==='full'){
  const [field,left,right]=d.boards.map(socketsOf);
  assert.equal(field[0].at[0]-left.at(-1).at[0],3);
  assert.equal(right[0].at[0]-field.at(-1).at[0],3);
  d.items.push(makePart(d,'wire',field[2].at,left[2].at));
  const separated=release(d,2,1).next;
  assert.deepEqual(separated.items[0].a,d.items[0].a);
  assert.deepEqual(separated.items[0].b,shifted(d.items[0].b,[-4,0]));
  assert.deepEqual(terminalMap(separated),terminalMap(d));
  const joined=dock(separated,2,1,'left');
  assert.deepEqual(joined.items,d.items);
  verify(separated);verify(joined);
 }
}
for(const side of ['top','bottom','left','right']){
 const d=freshBoard('mini');createBoard(d,'mini',20,0);
 const together=dock(d,2,1,side);verify(together);
 const delta=[together.boards[1].x-20+.35,together.boards[1].y+.25];
 const snapped=slide(d,2,delta);
 assert.deepEqual(snapped,together);
 const across=makePart(together,'resistor',holes(together)[2],holes(together)[271]);
 together.items.push(across);assert(fits(together,across));assert(release(together,2,1).conflict);
 assert.throws(()=>readProject({...together,joints:[]}));
 const moved=relocate(together,groupOf(together,2),[5.5,-1.5]);
 assert.deepEqual(terminalMap(moved),terminalMap(together));
 assert.equal(shifted(together.items[0].a,[5.5,-1.5]).join(),moved.items[0].a.join());
}
const separate=externalExample(),uno=unoExample();
verify(separate);verify(uno);
assert.equal(dock(uno,1,2,'left'),null);
const onUno=relocate(uno,new Set([1]),[-3.5,1]);verify(onUno);
assert.deepEqual(terminalMap(onUno),terminalMap(uno));
assert.deepEqual(onUno.items[0].b,uno.items[0].b);
assert.deepEqual(onUno.items.slice(2),uno.items.slice(2));
const [a,b]=contacts(separate.items[0]);
for(const type of ['led','phototransistor','resistor','electrolytic','ldr','diode','thermistor','ceramic']){
 const p=makePart(separate,type,a,b);
 assert(!fits(separate,p));assert.throws(()=>readProject({...separate,items:[p]}));
}
const bodyCenter=(d,p)=>shifted(center(d,p),bodyOffset(d,p));
for(const type of ['wire','external','speaker']){
 const d=clone(separate);
 d.items=[makePart(d,type,a,b,{body:[0,-1.5]})];
 if(type==='wire'){delete d.items[0].body;d.items[0].via=[[15,8],[18,8]]}
 verify(d);
 const q=relocate(d,new Set([2]),[2.5,3]);verify(q);
 assert.deepEqual(q.items[0].a,a);
 assert.deepEqual(q.items[0].b,shifted(b,[2.5,3]));
 if(type!=='wire')assert.deepEqual(bodyCenter(q,q.items[0]),bodyCenter(d,d.items[0]));
}
const text=makePart(separate,'text',[1.5,5],null,{value:'<example>'});
separate.items.push(text);
const q=relocate(separate,new Set([1]),[.5,2]);
assert.deepEqual(q.items.at(-1).a,[2,7]);
assert(svgText(q).includes('&lt;example&gt;'));
assert.equal(relocate(separate,new Set([1]),[9,0]),null);
for(const bad of [{joints:[[1,2]]},{boards:[]},{boards:[separate.boards[0],separate.boards[0]]},
 {boards:[{...separate.boards[0],kind:'wrong'}]}, {boards:[{...separate.boards[0],x:NaN}]}])
 assert.throws(()=>readProject({...separate,...bad}));
console.log('OK board migration, rail spacings, 170/400/830, Uno headers, four seams, snapping, independent wiring, import and release constraints');

for(const n of [1,2,3]){
 const d=workspace(sample(n));
 const mode=d.rails;
 const adjusted=changeRails(d,adjustableAssembly(d,d.boards[0]),3-mode).next;
 verify(adjusted);
 const back=changeRails(adjusted,adjustableAssembly(adjusted,adjusted.boards[0]),mode).next;
 verify(back);
 assert.deepEqual(back.items.map(p=>contacts(p)),d.items.map(p=>contacts(p)));
}
const half=freshBoard('half');
const loose=release(half,2,1).next;
const bare=release(loose,3,1).next;
bare.items.push(makePart(bare,'wire',socketsOf(bare.boards[1])[2].at,socketsOf(bare.boards[0])[5].at));
const flipped=dock(bare,2,1,'right');
assert.equal(flipped.boards[1].right,true);
assert.deepEqual(terminalMap(flipped),terminalMap(bare));
assert.equal(flipped.items[0].a[0]-socketsOf(flipped.boards[0]).at(-1).at[0],3);
verify(flipped);
const mix=freshBoard('core',17);createBoard(mix,'mini',18,0);createBoard(mix,'rail',40,0);
const chain=dock(dock(mix,2,1,'right'),3,2,'right');
assert.equal(groupOf(chain,1).size,3);
const split=release(chain,2,1).next;
assert.equal(groupOf(split,3).size,2);
assert.equal(groupOf(split,1).size,1);
const unoCollision=freshBoard('uno');createBoard(unoCollision,'mini',10,-19);
assert.throws(()=>readProject(unoCollision));
console.log('OK rail reconfiguration, mirrored rail pin spacing, multi-board groups and USB clearance');

// The outer shoulder becomes an inner one when two boards share a bus strip.
for(const side of ['left','right'])for(const kind of ['core','mini']){
 const d=freshBoard('core',kind==='mini'?17:12),sign=side==='right'?1:-1;
 createBoard(d,'rail',24,0);createBoard(d,kind,40,0);
 const a=dock(d,2,1,side);
 const mounted=socketsOf(a.boards[1]).map(p=>p.at);
 const legacy=clone(a);
 legacy.boards[2].x=17.5*sign;
 legacy.joints.push([3,2]);
 const fields=[legacy.boards[0],legacy.boards[2]].sort((u,v)=>u.x-v.x);
 const x=fields[0].x+12.5;
 const leftSpan=sign===1?3:2.5;
 legacy.items.push(makePart(legacy,'wire',[x,3],[x+leftSpan,3]));
 legacy.items.push(makePart(legacy,'wire',[x+leftSpan+1,3],[x+6.5,3]));
 const upgraded=readProject(legacy);
 assert.deepEqual(terminalMap(upgraded),terminalMap(legacy));
 assert.deepEqual(upgraded.items.map(p=>p.b[0]-p.a[0]),[3,3]);
 assert.deepEqual(socketsOf(upgraded.boards[1]).map(p=>p.at),mounted);
 assert.equal(dimensions(upgraded.boards[1])[0],4);
 assert.equal(upgraded.boards[2].x,18*sign);
 assert.deepEqual(dock(a,3,2,side).boards,upgraded.boards);
 assert.deepEqual(slide(a,3,[sign*18-40,0]).boards,upgraded.boards);
 verify(upgraded);
 for(const id of [1,3]){
  const apart=release(upgraded,id,2).next;
  assert.equal(dimensions(apart.boards[1])[0],3.5);
  assert.deepEqual(socketsOf(apart.boards[1]).map(p=>p.at),mounted);
  assert.deepEqual(terminalMap(apart),terminalMap(legacy));
  const back=dock(apart,id,2,id===3?side:sign===1?'left':'right');
  assert.deepEqual(back.items,upgraded.items);
  verify(back);
 }
 const moving=dock(a,2,3,side==='right'?'left':'right');
 assert.equal(moving.boards[2].x,40);
 assert.equal(moving.boards[0].x,40-18*sign);
 verify(moving);
}
for(const size of ['half','full']){
 const d=freshBoard(size);
 const other=clone(d);
 createBoard(other,'mini',35,0);
 assert.equal(dock(other,4,3,'right'),null,'A mini must not attach to a longer rail');
 createBoard(d,'core',35,0,d.boards[0].rows,true);
 const joined=dock(d,4,3,'right');
 const [core,left,right,neighbor]=joined.boards.map(socketsOf);
 assert.equal(core[0].at[0]-left.at(-1).at[0],3);
 assert.equal(right[0].at[0]-core.at(-1).at[0],3);
 assert.equal(neighbor[0].at[0]-right.at(-1).at[0],3);
 assert.deepEqual(release(joined,4,3).next.boards.slice(0,3),d.boards.slice(0,3));
 verify(joined);
}
console.log('OK symmetric shared rails on both sides, legacy wiring, snap, detach and rejoin');
const separatedAll=release(half,1).next;
assert.equal(separatedAll.joints.length,0);
assert.equal(separatedAll.boards[1].x,-4);
assert.equal(separatedAll.boards[2].x,21.5);
for(const [name,fn] of [['uno',unoExample],['external',externalExample]]){
 const exported=fs.readFileSync(path.join(__dirname,'../docs/examples/',name+'.svg'),'utf8');
 assert.equal(exported,svgText(fn(),true,'',24));
}
console.log('OK detach-all gaps and editable SVG examples');

// Check both near-cell and far-away fallback paths against exhaustive lookup,
// including exact ties, non-integer Arduino positions and negative cells.
const indexed=workspace(sample(1));
createBoard(indexed,'uno',-33,-7.5);
createBoard(indexed,'full',20,-4);
const pins=layout(indexed).pins;
const probes=[[.5,1],[-3.5,-4],[-13,9.7],[-13,9.699],[-13,9.701],[-13,10.5],[275,275]];
for(let i=0;i<480;i++)probes.push([(i*73%363-175)/4,(i*19%307-50)/4]);
const filters=[[false,null],[true,null],[false,new Set([4])],[false,new Set([5,6,7])]];
for(const [main,allowed] of filters)for(const pos of probes){
 let score=Infinity,expected=null;
 for(const pin of pins){
  if(main&&!pin.main||allowed&&!allowed.has(pin.m.id))continue;
  const r=(pin.at[0]-pos[0])**2+(pin.at[1]-pos[1])**2;
  if(r<score){score=r;expected=pin.at}
 }
 assert.deepEqual(nearestSocket(indexed,pos,main,allowed),expected,pos.join());
}
console.log('OK',filters.length*probes.length,'spatial pin queries match exhaustive snapping');

// A turn must preserve socket identity, not just the rendered outline.
const turns=[0,1,2,3],east=['right','bottom','left','top'],west=['left','top','right','bottom'];
for(const start of [...['mini','core','single','rail','half','full','uno'].map(k=>freshBoard(k)),
 ...turns.map(i=>workspace(sample(i)))]){
 let d=start;
 for(const i of turns){
  for(const m of d.boards){
   assert.equal(m.rot||0,i);
   for(const {at,local} of socketsOf(m)){
    assert.deepEqual(boardLocal(m,at),local);
    assert.deepEqual(boardPoint(m,local),at);
   }
  }
  assert.deepEqual(terminalMap(d),terminalMap(start));
  if(i)verify(d);
  d=rotateBoard(d,d.boards.at(-1).id);
 }
 assert.deepEqual(d,start);
}
for(const rot of [-1,4,1.5,'1',null]){
 const d=freshBoard('mini');d.boards[0].rot=rot;
 assert.throws(()=>readProject(d));
}
for(const config of [0,1,2,3])for(const i of turns)for(const j of turns){
 const d=freshBoard('mini');createBoard(d,'mini',52,0);
 assert(d.boards.every(m=>!m.connectors&&!connectorEdges(d,m).length));
 let pair=rotateBoard(rotateBoard(d,1,i),2,j);
 if(config&1)pair=setConnectors(pair,1,true);
 if(config&2)pair=setConnectors(pair,2,true);
 const [fixed,moving]=pair.boards;
 if(fixed.connectors){
  assert(hasTab(fixed,west[i])&&hasTab(fixed,west[(i+1)%4]));
  assert(!hasTab(fixed,east[i])&&!hasTab(fixed,east[(i+1)%4]));
 }
 const fits=i%2===j%2&&(config!==3||i===j);
 for(const side of Object.keys(edges)){
  const snapped=slide(pair,2,dockDelta(moving,fixed,side)),joined=dock(pair,2,1,side);
  assert.equal(!!joined,fits,[config,i,j,side].join());
  assert.equal(snapped.joints.length,Number(fits));
  if(joined){
   assert(seam(...joined.boards));assert.deepEqual(snapped,joined);
   assert.deepEqual(readProject(clone(joined)),joined);
   if(config===1||config===2){
    const hasConnector=joined.boards[config-1];
    assert.equal(connectorEdges(joined,hasConnector).length,3);
    const both=setConnectors(joined,config===1?2:1,true);
    assert.equal(!!both,i===j);
    if(i!==j)assert.throws(()=>readProject({...joined,boards:joined.boards.map(m=>({...m,connectors:true}))}));
   }
   assert.deepEqual(rotateBoard(joined,1),rotateBoard(joined,2));
  }
 }
}
const flat=freshBoard('mini');
assert.throws(()=>readProject({...flat,boards:[{...flat.boards[0],connectors:'true'}]}));
assert.equal(setConnectors(uno,1,true),null);
assert.throws(()=>readProject({...uno,boards:[{...uno.boards[0],connectors:true},uno.boards[1]]}));
const dual=setConnectors(half,1,true);
assert(dual.boards.every(m=>m.connectors));verify(dual);
assert.deepEqual(setConnectors(dual,1,false),half);
const mismatch=(d,id=2)=>{
 for(const side of Object.keys(edges)){
  assert.equal(dock(d,id,1,side),null);
  const next=slide(d,id,dockDelta(d.boards[id-1],d.boards[0],side));
  assert(!next||next.joints.length===d.joints.length);
 }
};
const legacyJoint=freshBoard('core',20);createBoard(legacyJoint,'mini',14,0);
mismatch(legacyJoint);
legacyJoint.joints.push([1,2]);verify(legacyJoint);
mismatch(release(legacyJoint,2,1).next);
const mixed=freshBoard('half');createBoard(mixed,'full',60,0);mismatch(mixed,4);
const shell=freshBoard('core',30);createBoard(shell,'rail',48,0,30,true);mismatch(shell);
const widths=freshBoard('core',17);createBoard(widths,'rail',38,0);createBoard(widths,'mini',60,0);
assert(!dock(widths,2,1,'top'));assert(dock(widths,3,1,'bottom'));
assert.equal(slide(widths,3,[-46,3]).joints.length,0);
console.log('OK four orientations, complementary connectors, full-length seams, incompatible and legacy boards');

for(const i of turns){
 const d=rotateBoard(half,1,i),loose=release(d,2,1).next;
 const reversed=dock(rotateBoard(loose,2,2),2,1,west[i]);
 assert(seam(reversed.boards[1],reversed.boards[0]));verify(reversed);
 const joined=rotateBoard(reversed,2);verify(joined);
 const connected=rotateBoard(dual,2,i);verify(connected);
 assert(!dock(rotateBoard(release(connected,2,1).next,2,2),2,1,west[i]));
 assert.deepEqual(dock(loose,2,1,west[i]).boards,d.boards);
 const parts=freshBoard('core',12);createBoard(parts,'rail',30,0);createBoard(parts,'core',60,0);
 const mounted=rotateBoard(rotateBoard(dock(parts,2,1,'right'),1,i),3,i);
 const shared=dock(mounted,3,2,east[i]);
 assert(shared.boards[1].shared);
 assert.deepEqual(shifted(socketsOf(shared.boards[1]).find(pin=>pin.bus==='P1').at,boardVector(shared.boards[1],[3,0])),
  socketsOf(shared.boards[2])[0].at);
 assert.deepEqual(release(shared,3,2).next.boards.slice(0,2),mounted.boards.slice(0,2));
 verify(shared);
 for(const n of [1,2,3]){
  const source=rotateBoard(workspace(sample(n)),1,i);
  const changed=changeRails(source,adjustableAssembly(source,source.boards[0]),3-source.rails).next;
  const back=changeRails(changed,adjustableAssembly(changed,changed.boards[0]),source.rails).next;
  assert.deepEqual(back.items.map(contacts),source.items.map(contacts));
  assert(changed.boards.every(m=>(m.rot||0)===i));assert(changed.joints.every(([a,b])=>seam(changed.boards.find(m=>m.id===a),changed.boards.find(m=>m.id===b))));
  verify(changed);
 }
 for(const src of [separate,uno]){
  const turned=rotateBoard(src,1,i);
  verify(turned);
  assert.deepEqual(terminalMap(turned),terminalMap(src));
  assert.deepEqual(turned.boards[1],src.boards[1]);
  assert.deepEqual(turned.items[1].b,src.items[1].b);
  assert.deepEqual(turned.items[3],src.items[3]);
  if(src===separate){
   assert.deepEqual(bodyCenter(turned,turned.items[1]),bodyCenter(src,src.items[1]));
   assert.deepEqual(turned.items.at(-1).a,boardPoint(turned.boards[0],text.a));
  }
 }
}
const body=externalExample();body.items[2].body=[-.5,.25];
const spun=rotateBoard(body,1);
assert.deepEqual(spun.items[2].body,[-.25,-.5]);
assert.deepEqual(spun.items[2].offset,[0,-1.48]);
assert.deepEqual(rotateBoard(spun,1,-1),body);
console.log('OK rotated rails, cross-board connections, text, body and label offsets, USB clearance');
