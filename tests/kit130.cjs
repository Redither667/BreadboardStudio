const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const src=['locale','model','boards','artwork','profiles','render','more','kit130','batteries','panels'].map(
 f=>fs.readFileSync(path.join(__dirname,'../src/'+f+'.js'),'utf8')).join('\n');
const {freshBoard,boardPoint,readProject,makePart,socketsOf,svgText,hasRails,withCuts,railLengths,railCuts,
 rotateBoard,contacts,fits,slide,kitTerminals,kitGroups,preset,types,bookModels,newPower,blank,workspace,
 adjustableAssembly,changeRails,panelArt,railRows,bodyOffset,center,plus,createBoard,release}=Function(src+
 '\nreturn {freshBoard,boardPoint,readProject,makePart,socketsOf,svgText,hasRails,withCuts,railLengths,railCuts,'+
 'rotateBoard,contacts,fits,slide,kitTerminals,kitGroups,preset,types,bookModels,newPower,blank,workspace,'+
 'adjustableAssembly,changeRails,panelArt,railRows,bodyOffset,center,plus,createBoard,release}')();
const roundtrip=d=>assert.deepEqual(readProject(JSON.parse(JSON.stringify(d))),d);
for(const [key,n,split] of [['syb120',700,[25,25]],['syb130',760,[20,15,20]],['full',830,[25,25]],['half',400,[10,15]]]){
 for(const mode of ['split','continuous','auto']){
  const d=freshBoard(key,20,mode),on=mode==='split'||mode==='auto'&&key==='syb130';
  roundtrip(d);
  assert.equal(d.boards.flatMap(socketsOf).length,n);
  for(const m of d.boards.filter(hasRails)){
   const sizes=on?split:[split.reduce((x,y)=>x+y)];
   for(const j of [0,1]){
    assert.deepEqual(railLengths(m,railCuts(m,j)),sizes);
    const rail=socketsOf(m).filter(p=>p.bus.startsWith('P'+j));
    assert.deepEqual([...new Set(rail.map(p=>p.bus))].map(b=>rail.filter(p=>p.bus===b).length),sizes);
    assert.equal(newPower(d,rail.at(-1).at).polarity,j?'-':'+');
   }
   const first=socketsOf(m).find(p=>p.bus.startsWith('P0'));
   const art=panelArt({...d,view:'xray'},m,new Set([first.at.join()]));
   assert.equal((art.match(/#ff9c15/g)||[]).length,1);
   const rows=railRows(m);
   assert(art.includes('M'+first.local+' L'+[first.local[0],Number((first.local[1]+rows[sizes[0]-1]).toFixed(3))]+'" fill="none" stroke="#ff9c15"'));
   for(const ed of [2,3])for(const marks of ['on','off','auto']){
    const art=panelArt({...d,ed,marks},m,new Set());
    assert.equal((art.match(/#62656a/g)||[]).length,4*(sizes.length-1));
   }
  }
  const m=d.boards.find(hasRails),pins=socketsOf(m).filter(p=>p.bus.startsWith('P0'));
  d.items.push(makePart(d,'wire',pins[0].at,pins.at(-1).at));
  let next=d;
  for(let i=0;i<4;i++){
   next=rotateBoard(next,1);assert(next);roundtrip(next);
   assert.deepEqual(next.boards.find(hasRails).cuts,m.cuts);
   assert(contacts(next.items[0]).every(h=>next.boards.flatMap(socketsOf).some(p=>p.at.join()===h.join()&&p.bus.startsWith('P0'))));
  }
  assert.deepEqual(next.items,d.items);
  const move=slide(next,1,[1.5,4],false);roundtrip(move);
  for(const cuts of [[[0],[]],[[1,1],[]],[[2,1],[]],[[11],[]],[['1'],[]],[[2]],'???']){
   const q=structuredClone(d);q.boards.find(hasRails).cuts=cuts;
   assert.throws(()=>readProject(q));
  }
 }
}
const standard=freshBoard('full',20,'split');
const detached=release(standard,2,1).next;
roundtrip(detached);assert.deepEqual(detached.boards.find(m=>m.id===2).cuts,[[5],[5]]);
const old=workspace(blank());
old.boards[1]=withCuts(old.boards[1],[1]);
old.boards[2]=withCuts(old.boards[2],[2,3]);
const single=changeRails(old,adjustableAssembly(old,old.boards[0]),1).next;
roundtrip(single);assert.deepEqual(single.boards[0].cuts,[[1],[2,3]]);
const dual=changeRails(single,adjustableAssembly(single,single.boards[0]),2).next;
roundtrip(dual);assert.deepEqual(dual.boards.map(m=>m.cuts),old.boards.map(m=>m.cuts));
console.log('OK SYB-120 / 130, 400 / 830, split and continuous buses, X-ray segments, rotation, migration, release, bad cuts');
const d=freshBoard('syb130'),m=d.boards[0],pin=name=>socketsOf(m).find(q=>q.name===name).at;
assert(pin('A1')[1]<pin('J1')[1]);assert(pin('X1')[0]<pin('X65')[0]);
const relay=makePart(d,'relay4100',pin('F5'),null,{rot:3});
assert.deepEqual(contacts(relay),['F5','E5','F6','E6','F10','E10'].map(pin));
assert.deepEqual(kitTerminals(relay),['NC','NO','COIL 1','COIL 2','COM','COM']);
assert.equal(Object.values(bookModels).flat().length,44);
for(const [t,v=''] of kitGroups.flatMap(g=>g[1])){
 const p=makePart(d,t,pin(types[t][3]?'B6':'F6'),types[t][3]?pin('J6'):null,{rot:3,...preset(t,v)});
 if(t==='transistor')p.baseOffset=-1;
 if(t==='trimmer')p.a=pin('D6');
 if(t==='aaHolder')p.body=[2.5,-9];
 if(t==='probe'||t==='touch')p.body=[-2,-6];
 assert(fits(d,p),t+' '+v);
 d.items=[p];roundtrip(d);
 if(t==='chip')assert.equal(kitTerminals(p).length,p.count);
 if(t==='transistor'&&v==='9013')assert.deepEqual(kitTerminals(p),['E','B','C']);
 for(const ed of [2,3])for(const view of ['xray','parts','board']){
  const svg=svgText({...d,ed,view},true);
  assert(!/NaN|Infinity|undefined|<script|<image/.test(svg),t+' '+v);
 }
 for(const r of [1,2,3])roundtrip(rotateBoard(d,1,r));
}
const pair=freshBoard('mini');createBoard(pair,'mini',24,0);
const [a,b]=pair.boards.map(m=>socketsOf(m)[5].at);
const part=makePart(pair,'aaHolder',a,b);
pair.items.push(part);roundtrip(pair);
const centerOf=d=>plus(center(d,d.items[0]),bodyOffset(d,d.items[0]));
const moved=slide(pair,2,[2,0],false);
roundtrip(moved);assert.deepEqual(centerOf(pair),centerOf(moved));
for(const [k,props] of [['aaHolder',{cells:7}],['led',{mm:7}],['transistor',{baseOffset:2}],['touch',{free:'yes'}]]){
 const b=blank();b.items=[makePart(b,k,[1,2],types[k][3]?[1,3]:null,props)];assert.throws(()=>readProject(b));
}
console.log('OK 130-project catalog, edited packages, chip terminals, SPDT footprint, mounting, rotation and independent leads');
