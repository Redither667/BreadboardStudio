// Power leads can be snapped to a single socket or drawn in empty space.
// Neither the color nor an overlapping free endpoint creates a connection.
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const source=['locale','model','boards','artwork','profiles','render','more','kit130','batteries','panels']
 .map(f=>fs.readFileSync(path.join(__dirname,'../src',f+'.js'),'utf8')).join('\n');
const {sample,blank,workspace,freshBoard,createBoard,readProject,contacts,project,positionPower,
 newPower,isPower,powerGeometry,powerLabel,makePart,tracks,liveContacts,rotateBoard,release,powerAngle,setPowerGeometry,
 socketsOf,svgText,pageBox,boardPoint,socket,groupOf,relocate,changeRails,adjustableAssembly}=
 Function(source+'\nreturn {powerAngle,setPowerGeometry,sample,blank,workspace,freshBoard,createBoard,readProject,contacts,project,positionPower,'+
 'newPower,isPower,powerGeometry,powerLabel,makePart,tracks,liveContacts,rotateBoard,release,'+
 'socketsOf,svgText,pageBox,boardPoint,socket,groupOf,relocate,changeRails,adjustableAssembly}')();
const load=d=>readProject(JSON.parse(JSON.stringify(d)));
const check=d=>{
 const again=load(d);
 assert.deepEqual(again,d);
 assert(!('power' in again||'voltage' in again));
 assert(!again.boards?.some(m=>'supply' in m));
 assert(!/NaN|undefined|Infinity|<script/.test(svgText(again)));
};
for(const ed of [2,3])for(const rails of [1,2]){
 const d={...blank(),ed,rails};
 assert.deepEqual(d.items,[]);
 const legacy={...d,power:true,voltage:'12 V'};
 const result=load(legacy);
 assert.deepEqual(result.items.map(p=>[p.polarity,p.value,p.a]),[['+','12 V',[-4,0]],['-','',[15,0]]]);
 assert.equal(load({...legacy,power:false}).items.length,0);
 assert.deepEqual(load({...result,power:true,voltage:'3V'}),result);
 check(result);
 const above=makePart(d,'led',[2,0],[3,0],{body:[0,-3]});
 check({...d,items:[above]});
 const oldSample={...sample(1),ed,rails,power:true,voltage:'9VDC'};
 oldSample.items=oldSample.items.filter(p=>!isPower(p));
 assert.deepEqual(load(oldSample),{...sample(1),ed,rails});
 for(const x of rails===1?[-4,15]:[-4,-3,14,15]){
  const a=[x,2],pos=project(d,a),p=newPower(d,pos);
  assert.deepEqual(contacts(p),[a]);
  assert.equal(p.rot,x<0?3:1);
  assert.equal(newPower(d,[pos[0],0]).rot,0);
  assert.equal(newPower(d,[pos[0],d.rows-1]).rot,2);
  assert.equal(p.polarity,[-3,15].includes(x)?'-':'+');
  const free=positionPower(d,p,pos,false);
  assert.deepEqual(contacts(free),[]);assert.equal(tracks({...d,items:[free]})(a),false);
  assert.equal(tracks({...d,items:[p]})(a),true);
  const reconnected=positionPower(d,free,[3.05,7.1]);
  assert.deepEqual(contacts(reconnected),[[3,7]]);
  assert.equal(reconnected.polarity,p.polarity);
 }
 const part=newPower(d,[22.5,-8]);
 assert.equal(part.free,true);
 part.value='A&B <5V>';part.body=[-33,45];part.offset=[-7,2];
 d.items.push(part);
 check(d);
 const b=pageBox(d),label=powerLabel(d,part);
 assert(b.y<-8&&b.x<label.left&&b.x+b.w>22.5&&b.y+b.h>label.pos[1]);
 assert(svgText(d,false).includes('A&amp;B &lt;5V&gt;'));
 assert(!svgText({...d,view:'parts'},false).includes('A&amp;B'));
 for(const props of [{polarity:'*'},{free:1},{free:false},{body:[0,Infinity]}]){
  assert.throws(()=>load({...d,items:[{...part,...props}]}));
 }
 const multi=workspace(d);
 assert.deepEqual(multi.items[0].a,[22.5,-8]);check(multi);
}
console.log('OK legacy symbols, blank boards, one/two rails, free ends, reattachment, X-ray, labels and export bounds');
for(const key of ['single','half','full','rail'])for(const ed of [2,3])for(const turn of [0,1,2,3]){
 const source=rotateBoard({...freshBoard(key),ed},1,turn);
 const modules=source.boards.filter(m=>['rail','single'].includes(m.kind));
 for(const m of modules)m.supply=true;
 const legacy={...source,power:true,voltage:'6V'};
 const loaded=load(legacy);
 assert.equal(loaded.items.length,key==='rail'?1:2);
 for(const m of modules){
  const middle=socketsOf(m).find(q=>q.name==='+4');
  const lead=newPower(loaded,middle.at);
  assert.equal(lead.rot,((m.right?1:3)+turn)%4);
  assert.deepEqual(contacts(lead),[middle.at]);
 }
 assert.equal(load({...legacy,power:false}).items.length,0);
 for(const p of loaded.items){
  const pin=socket(loaded,p.a);
  assert(pin&&isPower(p));assert.equal(p.rot,turn);
  assert.equal(pin.name,p.polarity==='+'?'+1':'−1');
  assert.equal(p.value,p.polarity==='+'?'6V':'');
  const tip=boardPoint(pin.m,[pin.local[0],ed===2?-1:-1.43]);
  powerGeometry(loaded,p).tip.forEach((x,i)=>assert(Math.abs(x-tip[i])<.001));
 }
 check(loaded);
}
const single=workspace({...sample(2),rails:1});
const dual=changeRails(single,adjustableAssembly(single,single.boards[0]),2).next;
assert.deepEqual(dual.items.filter(isPower).map(p=>p.a),[[-4,0],[15,0]]);check(dual);
const old=freshBoard('half');old.boards[2].supply=true;
old.items=[makePart(old,'wire',socketsOf(old.boards[0])[2].at,socketsOf(old.boards[1])[1].at)];
const partial=load({...old,power:true,voltage:'5V'});
assert.equal(partial.items.filter(isPower).length,1);assert.equal(partial.items[0].polarity,'-');
check(partial);
console.log('OK rotated legacy supplies on 400 / 830, single rails, partial feeds and conversion between rail layouts');
const d=freshBoard('half');
createBoard(d,'uno',30,0);
const uno=socketsOf(d.boards.at(-1));
for(const [name,polarity,value] of [['3V3','+','3.3V'],['5V','+','5V'],['GND (D)','-',''],['ICSP 6 · GND','-','']]){
 const pin=uno.find(s=>s.name===name);
 const p=newPower(d,pin.at);
 assert.deepEqual([p.polarity,p.value],[polarity,value]);
 assert.deepEqual(contacts(p),[pin.at]);d.items.push(p);
}
const rail=socketsOf(d.boards[1])[0],field=socketsOf(d.boards[0])[10];
for(const pos of [rail.at,field.at,[-9,6]])d.items.push(newPower(d,pos));
d.view='xray';
assert.equal(liveContacts(d).size,6);
assert(!liveContacts(d).has('-9,6'));
check(d);
const moved=relocate(d,groupOf(d,1),[-2,1]);
assert.deepEqual(moved.items.slice(0,4),d.items.slice(0,4));
assert.deepEqual(moved.items.at(-1),d.items.at(-1));
const split=release(moved,2,1).next;
assert.equal(socket(split,split.items.at(-3).a).name,rail.name);
assert.equal(socket(split,split.items.at(-2).a).name,field.name);
check(split);
const near=(a,b)=>assert(Math.abs(a-b)<1e-6,a+' != '+b);
for(const dir of [0,45,90,135,180,225,270,315,117.18,332.6]){
 const doc=blank(),lead=newPower(doc,[3,4],{direction:dir,length:3.75});
 doc.items.push(lead);check(doc);
 near(powerAngle(lead),dir);
 near(Math.hypot(...lead.body),3.75);
 // Changing direction and resetting length are independent operations.
 setPowerGeometry(lead,dir,undefined);
 assert.equal(lead.body,undefined);
 check(doc);
 for(const ed of [2,3]){
  doc.ed=ed;
  const board=workspace(doc);
  for(const turn of [0,1,2,3]){
   const rotated=load(rotateBoard(board,1,turn)),p=rotated.items[0];
   near(powerAngle(p),(dir+turn*90)%360);
   near(Math.hypot(...powerGeometry(rotated,p).delta),ed===2?2:2.43);
   assert.deepEqual(contacts(p),[p.a]);
  }
 }
}
for(const props of [{tilt:100},{tilt:'45'},{tilt:20,body:[1,2]}]){
 const doc=blank();
 assert.throws(()=>load({...doc,items:[{...newPower(doc,[2,3]),...props}]}));
}
console.log('OK eight compass directions, manual angles, fixed and automatic lengths, both editions and all rotations');
const full=blank();
full.items=Array.from({length:1200},(_,i)=>({...makePart(full,'text',[1,2]),id:i+1,ref:'T'+(i+1)}));
const upgraded=load({...full,power:true,voltage:'5 V'});
assert.equal(upgraded.items.length,1202);assert.deepEqual(load(upgraded),upgraded);
assert.throws(()=>load({...full,items:[...full.items,full.items[0]]}));
console.log('OK Uno headers, isolated loose leads, X-ray, group moves and rail release');
