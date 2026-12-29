const fs=require('fs'),assert=require('node:assert/strict');
const src=['locale','model','boards','artwork','profiles','render','more','kit130','batteries','panels','experiments','sim-devices','simulation'].map(f=>fs.readFileSync(__dirname+'/../src/'+f+'.js','utf8')).join('\n');
const {simReference,rotateBoard,withCuts,sample,simulationExample,makeSimulation,readProject,workspace,makePart}=Function(src+'\nreturn {simReference,rotateBoard,withCuts,sample,simulationExample,makeSimulation,readProject,workspace,makePart}')();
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
for(const mode of ['ideal','semi'])for(const leakM of [16/3,1,2]){
 const d=simulationExample('hold');
 if(leakM<=2)part(d,'C1').sim={leakM,volts:16};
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
 // At about 685 Hz each light is on for roughly half of each cycle.
 // Both must look intermediate, even if the final sample is fully on/off.
 const fast=sample(1);
 part(fast,'C2').value='0.01μF';
 const pulsed=makeSimulation(fast,mode);
 pulsed.step(.01);
 pulsed.step(4/pulsed.clock.frequency);
 for(const led of pulsed.leds){
  assert(led.meanI>.003&&led.meanI<.004);
  assert(led.meanLight>.43&&led.meanLight<.56);
 }
 pulsed.reset();
 assert(pulsed.leds.every(c=>c.meanLight==null));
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
 const unknown=sample(2);part(unknown,'Q1').value='Unknown';assert.throws(()=>makeSimulation(unknown),/Q1/);
}
console.log('OK invalid ratings, missing contacts, shorts and unsupported models');
// Check both the published test points and how the simulator interpolates them.
for(const [type,value,volts,leakM] of [
 ['electrolytic','4.7μF',50,50/3],['electrolytic','10uF',16,16/3],
 ['electrolytic','100uF',16,1],['electrolytic','1mF',16,.1],
 ['ceramic','10nF',50,100000],['ceramic','100nF',50,10000],
 ['ceramic','180nF',50,100/.18],['ceramic','1µF',50,100],['ceramic','10µF',25,10]
]){
 const d=overload(),r=part(d,'R1');
 d.items[d.items.indexOf(r)]=makePart(d,type,r.a,r.b,{value});
 part(d,'PS1').value=volts+'V';
 const s=makeSimulation(readProject(d),'semi'),c=find(s,'C1');
 near(c.rating.leakM,leakM);
 near(c.rating.volts,volts);
 near(c.leak,volts*1e-6/leakM,1e-14);
 near(s.source.i,c.leak,1e-14);
 near(makeSimulation(d).source.i,0);
}
{
 const d=simulationExample('hold'),p=part(d,'C1');
 p.sim={volts:25};
 const measure=()=>find(makeSimulation(readProject(d),'semi'),'C1').rating;
 near(measure().leakM,25/3);
 near(simReference(p,{volts:200}).ratedUa,130);
 p.value='100µF';near(measure().leakM,1);
 p.sim.leakM=2;p.value='1000µF';near(measure().leakM,2);
 const restored=makeSimulation(d,'semi',new Map([[p.id,{}]]));
 near(find(restored,'C1').rating.leakM,.1);
 near(find(restored,'C1').rating.volts,16);
 assert.deepEqual(p.sim,{volts:25,leakM:2});
}
console.log('OK Panasonic M-A leakage limits, KEMET insulation resistance, sparse overrides and old projects');
const reverseTest=(type,value,v,props={})=>{
 const d=overload(),r=part(d,'R1');
 d.items[d.items.indexOf(r)]=makePart(d,type,r.b,r.a,{value,...props});
 part(d,'PS1').value=v+'V';
 near(makeSimulation(d).source.i,0);
 return makeSimulation(readProject(d),'semi');
};
for(const [i,v] of [50,100,200,400,600,800,1000].entries()){
 const s=reverseTest('diode','1N400'+(i+1),v);
 near(s.components[0].rating.reverseV,v);
 near(s.source.i,5e-6,1e-13);
 near(s.components[0].rating.maxMa,1000);
}
for(const [v,ua] of [[10,.0125],[20,.025],[47.5,2.5125],[75,5]]){
 const s=reverseTest('signal','1N4148',v);
 near(s.source.i,ua*1e-6,1e-14);near(s.components[0].leak,s.source.i);
}
near(reverseTest('diode','1N4001',50,{sim:{watts:.9}}).components[0].rating.watts,.9);
near(reverseTest('signal','1N4148',5,{sim:{irUa:2,reverseV:10}}).source.i,1e-6,1e-13);
for(const supply of ['9V','50V']){
 const d=overload(),r=part(d,'R1');
 part(d,'PS1').value=supply;
 d.items[d.items.indexOf(r)]=makePart(d,'signal',[9,2],r.a);
 const s=makeSimulation(d,'semi');
 s.refresh();advance(s,5);
 near(s.source.i,0);near(s.components[0].v,0);
 assert(!s.events.length);
}
for(const [color,vf,maxMa,watts,ua] of [
 ['red',1.9,30,.075,10],['green',2,25,.0625,10],['blue',3.3,30,.12,50],
 ['orange',2.1,30,.075,10],['yellow',1.95,30,.075,10],['purple',3.4,30,.114,10]
])for(const mm of [3,5]){
 const s=reverseTest('led','LED',5,{color,mm}),c=s.components[0];
 near(s.source.i,ua*1e-6,1e-13);
 near(c.value,vf);near(c.rating.watts,watts);near(c.rating.maxMa,maxMa);
 if(color!=='purple')assert(c.reference.name.includes(mm===3?'WP710A10':'WP7113'));
 else assert(c.reference.name.includes(mm===3?'OSV5DL3211A':'RV5-405-15-5'));
 advance(s,5);assert(!c.failed);
}
{
 const rev=reverseTest('led','LED',9);
 advance(rev,2);assert.equal(rev.events[0].metric,'V');
 near(rev.source.i,0);
 const d=simulationExample('led');
 part(d,'R1').value='200';
 const s=makeSimulation(d,'semi');toggle(s,true);
 near(find(s,'D1').v,1.9,.001);
 assert(find(s,'D1').power<.075&&find(s,'D1').i>.03);
 advance(s,10);assert.equal(s.events[0].metric,'A');
 near(s.source.i,0);
}
near(simReference({type:'trimmer'}).defaults.watts,.5);
near(simReference({type:'resistor'}).defaults.watts,.25);
console.log('OK diode and LED test points, reverse bias, current limits, manual ratings and resistor families');
