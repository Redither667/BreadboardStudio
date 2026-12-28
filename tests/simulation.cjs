const fs=require('fs'),assert=require('node:assert/strict');
const src=['locale','model','boards','artwork','profiles','render','more','kit130','batteries','panels','experiments','simulation'].map(f=>fs.readFileSync(__dirname+'/../src/'+f+'.js','utf8')).join('\n');
const {rotateBoard,withCuts,sample,simulationExample,makeSimulation,readProject,workspace,makePart}=Function(src+'\nreturn {rotateBoard,withCuts,sample,simulationExample,makeSimulation,readProject,workspace,makePart}')();
const near=(a,b,epsilon=1e-9)=>assert(Math.abs(a-b)<epsilon,a+' != '+b);
const part=(d,ref)=>d.items.find(p=>p.ref===ref);
const find=(s,ref)=>s.components.find(c=>c.p.ref===ref);
const advance=(s,seconds)=>{for(let n=0;n<Math.round(seconds/.005);n++)s.step(.005)};
const toggle=(s,closed)=>{find(s,'S1').closed=closed;s.refresh()};
const overload=()=>simulationExample('overload');
{
 const d=overload();
 part(d,'R1').value='4k7';
 near(makeSimulation(d).source.i,9/4700);
 part(d,'R1').value='150Ω';
 d.items.push(makePart(d,'resistor',[3,4],[8,4],{value:'300'}));
 let w=workspace(readProject(d));
 for(let i=0;i<4;i++){
  const s=makeSimulation(w);
  near(s.source.i,.09);
  near(find(s,'R1').power,.54);
  near(find(s,'R2').power,.27);
  w=rotateBoard(w,1);
 }
 const r=makeSimulation(w,'semi');
 advance(r,3);
 near(r.source.i,.03);
 assert.equal(r.events[0].ref,'R1');
 const split=workspace(overload());
 part(split,'PS2').a=[13,7];
 near(makeSimulation(split).source.i,.06);
 split.boards=[withCuts(split.boards[0],[],[1])];
 near(makeSimulation(split).source.i,0);
 split.items.push(makePart(split,'wire',[13,3],[13,8]));
 near(makeSimulation(split).source.i,.06);
 const battery=overload();
 battery.items=battery.items.filter(p=>p.type!=='power');
 battery.items.push(makePart(battery,'battery',[-4,0],[15,0]));
 near(makeSimulation(readProject(battery)).source.i,.06);
}
console.log('OK rotated boards, split rails and jumpers, parallel branches and battery');
{
 const d=overload(),before=JSON.stringify(d);
 const ideal=makeSimulation(d),semi=makeSimulation(d,'semi');
 advance(ideal,20);
 near(ideal.source.i,.06);
 assert.equal(ideal.events.length,0);
 advance(semi,2);
 near(find(semi,'R1').heat,.54/.25*(1-Math.exp(-2/4)));
 advance(semi,1);
 assert.equal(semi.events.length,1);
 near(semi.events[0].time,4*Math.log(.54/(.54-.25)),.00501);
 near(semi.events[0].power,.54);
 near(semi.source.i,0);
 semi.refresh();advance(semi,4);
 assert.equal(semi.events.length,1);
 near(semi.source.i,0);
 semi.reset();
 near(semi.source.i,.06);
 assert.equal(semi.events.length,0);
 near(find(semi,'R1').heat,0);
 const safe=makeSimulation(d,'semi',new Map([[part(d,'R1').id,{watts:1}]]));
 advance(safe,20);near(safe.source.i,.06);
 assert.equal(JSON.stringify(d),before);
}
{
 const d=simulationExample('hold'),cap=part(d,'C1');
 Object.assign(cap,{type:'resistor',value:'50',ref:'R2'});
 part(d,'R1').value='100';
 const s=makeSimulation(readProject(d),'semi');
 toggle(s,true);advance(s,1);
 near(s.source.i,.06);near(find(s,'R1').v,6);
 const heat=find(s,'R1').heat;
 toggle(s,false);advance(s,4);
 near(find(s,'R1').heat,heat/Math.E);
 toggle(s,true);advance(s,6);
 assert.deepEqual(s.events.map(e=>e.ref),['R1']);near(s.source.i,0);
}
console.log('OK ideal, thermal response, cooling, failure latch, reset, overrides and drawing isolation');
for(const mode of ['ideal','semi'])for(const leakM of [1,2]){
 const d=simulationExample('hold');
 if(leakM===2)part(d,'C1').sim={leakM,volts:16};
 const s=makeSimulation(readProject(d),mode),c=find(s,'C1');
 near(c.rating.leakM,leakM);
 toggle(s,true);advance(s,.3);
 const volts=mode==='ideal'?9:9/(1+.001/leakM);
 near(c.v,volts,1e-7);
 near(c.leak,mode==='ideal'?0:c.v*1e-6/leakM);
 toggle(s,false);advance(s,10);
 near(s.source.i,0);
 near(c.v,mode==='ideal'?volts:volts*Math.exp(-1/leakM),.001);
 near(c.i,0);
 assert(!c.failed);
 s.reset();near(c.chargeV,0);
}
for(const reverse of [true,false]){
 const d=simulationExample('hold'),cap=part(d,'C1');
 if(reverse)[cap.a,cap.b]=[cap.b,cap.a];
 else Object.assign(cap,{type:'ceramic',sim:{volts:5}});
 const s=makeSimulation(readProject(d),'semi');
 toggle(s,true);advance(s,2);
 const [e]=s.events;
 assert(e.capacitor);assert.equal(e.reverse,reverse);
 assert.equal(e.ref,'C1');assert(Math.abs(e.v)>8);near(s.source.i,0);
}
console.log('OK charge, leakage time constants, reverse polarity and capacitor overvoltage');
{
 const d=simulationExample('led');
 part(d,'R1').value='100';
 const s=makeSimulation(d,'semi');
 toggle(s,true);advance(s,3);
 assert.deepEqual(s.events.map(e=>e.ref),['D1']);near(s.source.i,0);
}
const periods=[];
for(const mode of ['ideal','semi']){
 const s=makeSimulation(sample(1),mode),edges=[];
 let previous=false;
 for(let i=0;i<1600;i++){
  s.step(.005);
  const state=find(s,'U1').high;
  if(previous!==state)edges.push(s.time);
  previous=state;
  assert.notEqual(find(s,'D1').i>.001,find(s,'D2').i>.001);
 }
 assert(edges.length>=9);
 periods.push(edges[4]-edges[2]);
 assert.equal(s.events.length,0);
}
near(periods[0],Math.log(2)*210000*10e-6,.02);
assert(periods[1]>periods[0]);
console.log('OK LED burnout and alternating 555 timer in both modes');
for(const sim of [{watts:0},{volts:5},{watts:Infinity},{watts:-1},{heat:.5},{},{watts:'1'}]){
 const d=overload();part(d,'R1').sim=sim;
 assert.throws(()=>readProject(d));
}
{
 const d=overload(),r=part(d,'R1');
 r.value='not a resistance';assert.throws(()=>makeSimulation(d),/R1/);
 r.value='0';assert.throws(()=>makeSimulation(d),/短路/);
 r.type='wire';assert.throws(()=>makeSimulation(d),/短路/);
 part(d,'PS1').free=true;assert.throws(()=>makeSimulation(d),/PS1/);
 assert.throws(()=>makeSimulation(sample(2)),/Q1/);
}
console.log('OK invalid ratings, missing contacts, shorts and unsupported models');
