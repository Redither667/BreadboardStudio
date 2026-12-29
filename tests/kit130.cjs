const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const src=['locale','model','boards','artwork','profiles','render','more','kit130','batteries','panels'].map(
 f=>fs.readFileSync(path.join(__dirname,'../src/'+f+'.js'),'utf8')).join('\n');
const {freshBoard,boardPoint,readProject,makePart,socketsOf,svgText,hasRails,withCuts,railLengths,railCuts,
 rotateBoard,contacts,fits,slide,kitTerminals,kitGroups,preset,types,bookModels,newPower,blank,workspace,
 adjustableAssembly,changeRails,setRailMarks,panelArt,railRows,bodyOffset,center,plus,createBoard,release,
 transistorLayout,moveTransistorPin,turn,project,dock}=Function(src+
 '\nreturn {freshBoard,boardPoint,readProject,makePart,socketsOf,svgText,hasRails,withCuts,railLengths,railCuts,'+
 'rotateBoard,contacts,fits,slide,kitTerminals,kitGroups,preset,types,bookModels,newPower,blank,workspace,'+
 'adjustableAssembly,changeRails,setRailMarks,panelArt,railRows,bodyOffset,center,plus,createBoard,release,'+
 'transistorLayout,moveTransistorPin,turn,project,dock}')();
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
    const visible=marks==='on'||marks==='auto'&&!key.startsWith('syb');
    for(const color of ed===3?['#f673bf','#81d4f5']:['#ed6977','#6da5e3']){
     assert.equal(art.includes('stroke="'+color+'"'),visible,[key,mode,ed,marks,color].join(' '));
    }
   }
  }
  const m=d.boards.find(hasRails),pins=socketsOf(m).filter(p=>p.bus.startsWith('P0'));
  if(key.startsWith('syb'))for(const view of ['board','parts']){
   const svg=marks=>svgText({...d,ed:3,view,marks});
   assert.doesNotMatch(svg('auto'),/stroke="#(f673bf|81d4f5)"/);
   assert.match(svg('on'),/stroke="#f673bf"/);
   assert.match(svg('on'),/stroke="#81d4f5"/);
  }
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
// Stripe visibility belongs to the physical rail. Its marks must survive
// changes to the assembly without affecting the electrical nets.
{
 const count=svg=>(svg.match(/stroke="#(?:ed6977|6da5e3|f673bf|81d4f5)"/g)||[]).length;
 const stripes=d=>d.boards.filter(hasRails).map(m=>count(panelArt(d,m,new Set())));
 for(const ed of [2,3]){
  const original={...blank(),ed};
  assert.equal(count(svgText(original)),4);
  assert.equal(count(svgText({...original,rails:1})),0);
  assert.equal(count(svgText({...original,rails:1,marks:'on'})),2);
  const mixed=setRailMarks(original,[workspace(original).boards[1]],'off');
  roundtrip(mixed);assert.equal(count(svgText(mixed)),2);
  const converted=workspace(mixed);
  roundtrip(converted);assert.deepEqual(stripes(converted),[0,2]);
  assert.deepEqual(setRailMarks(mixed,[converted.boards[1]],'auto'),original);
  assert.throws(()=>readProject({...mixed,stripMarks:['off','invalid']}));
  const d={...freshBoard('half',20,'split'),ed};
  createBoard(d,'single',30,0);createBoard(d,'rail',55,0);
  const a=setRailMarks(d,[d.boards[1]],'off');
  const b=setRailMarks(a,[a.boards[3]],'on');
  roundtrip(b);assert.deepEqual(stripes(d),[4,4,0,2]);assert.deepEqual(stripes(b),[0,4,2,2]);
  assert.equal(svgText({...d,view:'xray'},false),svgText({...b,view:'xray'},false));
  const apart=release(b,2,1).next;
  roundtrip(apart);assert.deepEqual(stripes(apart),[0,4,2,2]);
  const turned=rotateBoard(apart,2);
  roundtrip(turned);assert.deepEqual(stripes(turned),[0,4,2,2]);
  for(const [index,value] of [[1,'invalid'],[0,'off']]){
   const bad=structuredClone(b);bad.boards[index].marks=value;
   assert.throws(()=>readProject(bad));
  }
 }
 for(const marks of ['on','off']){
  const legacy={...freshBoard('full'),marks};
  createBoard(legacy,'single',30,0);
  const loaded=readProject(legacy);
  createBoard(loaded,'rail',55,0);createBoard(loaded,'single',65,0);
  assert.deepEqual(stripes(loaded),marks==='on'?[2,2,2,2,0]:[0,0,0,2,0]);
  roundtrip(loaded);
 }
 for(const marks of ['auto','off','on']){
  const d=workspace({...blank(),marks});
  const single=changeRails(d,adjustableAssembly(d,d.boards[0]),1).next;
  const dual=changeRails(single,adjustableAssembly(single,single.boards[0]),2).next;
  assert.deepEqual(stripes(single),marks==='on'?[2]:[0]);
  assert.deepEqual(stripes(dual),marks==='off'?[0,0]:[2,2]);
  roundtrip(single);roundtrip(dual);
 }
}
console.log('OK independent rail stripes in both editions, legacy settings, split, detached and rotated strips');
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
assert.equal(Object.values(bookModels).flat().length,52);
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

// The offset is signed in the ordered E–C frame, not along a fixed screen axis.
for(const ed of [2,3])for(const rot of [0,1,2,3]){
 const d={...blank(),ed},e=[2,7],h=(x,y)=>plus(e,turn([x,y],rot));
 const p=makePart(d,'transistor',e,null,{rot});
 const free=moveTransistorPin(d,p,1,h(1,2));
 assert.equal(transistorLayout(d,free).offset,null);
 assert.equal(transistorLayout(d,moveTransistorPin(d,p,1,h(2,1))).offset,null);
 for(const offset of [-2,-1,0,1]){
  const q=moveTransistorPin(d,free,1,h(offset,1));
  assert.equal(transistorLayout(d,q).offset,offset);
  assert.deepEqual(contacts(q),[e,h(offset,1),h(0,2)]);
  assert.deepEqual(bodyOffset(d,q),bodyOffset(d,{...p,baseOffset:offset}));
  assert(fits(d,q));d.items=[q];roundtrip(d);
  const wide=moveTransistorPin(d,moveTransistorPin(d,q,2,h(0,3)),0,h(0,-1));
  assert.equal(transistorLayout(d,wide),null);
  assert.equal(wide.baseOffset,undefined);
  assert.equal(transistorLayout(d,moveTransistorPin(d,q,2,h(1,2))),null);
 }
}
{
 const d={...blank(),rails:1};
 const p=makePart(d,'transistor',[0,6],null,{baseOffset:-1});
 const q=moveTransistorPin(d,p,1,[-4,7]);
 assert.equal(transistorLayout(d,q).offset,-2); // physical distance on a single rail
 assert(fits(d,q));d.items=[q];roundtrip(d);
 const next=workspace(d);roundtrip(next);
 assert.deepEqual(contacts(next.items[0]),contacts(q).map(h=>project(d,h)));
 assert.equal(transistorLayout(next,next.items[0]).offset,-2);
 assert.equal(transistorLayout({...d,rails:2},q).offset,null);
 const r=moveTransistorPin(d,q,2,[-4,6]);
 assert.equal(transistorLayout(d,r).rot,1);
 assert.equal(transistorLayout({...d,rails:2},r),null);
 for(const bad of [[],[p.a,q.legs[1]],[[3,4],[3,4]],[[4,4],[5,4]],[[1,NaN],[2,3]]]){
  assert.throws(()=>readProject({...d,items:[{...q,legs:bad}]}));
 }
 assert.throws(()=>readProject({...d,items:[{...q,baseOffset:-1}]}));
}
{
 const d=freshBoard('mini');createBoard(d,'mini',24,0);
 const joined=dock(d,2,1,'right');
 const [first,second]=joined.boards.map(m=>socketsOf(m));
 const p=makePart(joined,'transistor',first[3].at);
 const q=moveTransistorPin(joined,p,2,second[4].at);
 assert(fits(joined,q));joined.items=[q];roundtrip(joined);
 assert(!fits({...joined,joints:[]},q));
 assert(release(joined,2,1).conflict);
 const shifted=slide(joined,1,[2,3],false);roundtrip(shifted);
 assert.deepEqual(contacts(shifted.items[0]),contacts(q).map(h=>plus(h,[2,3])));
 let next=joined;
 for(let i=0;i<4;i++){next=rotateBoard(next,1);roundtrip(next)}
 assert.deepEqual(next.items,joined.items);
 const hand={...p,body:[.2,.1],offset:[1,-2]};
 const crossed=moveTransistorPin(joined,hand,2,second[4].at);
 assert.equal(crossed.face,1);
 for(const key of ['body','offset']){
  const a=plus(center(joined,hand),hand[key]),b=plus(center(joined,crossed),crossed[key]);
  assert(Math.hypot(a[0]-b[0],a[1]-b[1])<1e-8);
 }
 roundtrip({...joined,items:[crossed]});
}
console.log('OK transistor offset detection, projected rail pitch, independent pins, manual case, board joins and rotation');
