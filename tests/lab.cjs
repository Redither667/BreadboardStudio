const fs=require('fs'),assert=require('node:assert/strict');
const src=['locale','model','boards','artwork','profiles','render','more','kit130','batteries','panels','experiments','sim-devices','simulation'].map(f=>fs.readFileSync(__dirname+'/../src/'+f+'.js','utf8')).join('\n');
const {bjtOrder,simReference,compileSketch,logicPins,digitCodes,baseLayout,basicExamples,bookExamples,kitTerminals,contacts,rotateBoard,withCuts,pageBox,sample,simulationExample,makeSimulation,readProject,workspace,svgText,makePart}=Function(src+'\nreturn {bjtOrder,simReference,compileSketch,logicPins,digitCodes,baseLayout,basicExamples,bookExamples,kitTerminals,contacts,rotateBoard,withCuts,pageBox,sample,simulationExample,makeSimulation,readProject,workspace,svgText,makePart}')();
// Build networks with actual board holes. Keep expected polarity independent
// from the simulator's terminal mapping.
const get=(s,t)=>s.components.find(c=>c.type===t);
const near=(v,x,e=.001)=>assert(Math.abs(v-x)<=e,v+' vs '+x);
function fixture(voltage='5V'){
 const d=simulationExample('alarm');
 d.items.splice(2);d.items[0].value=voltage;
 const add=(type,a,b,opts)=>{
  const p=makePart(d,type,a,b,opts);d.items.push(p);return p;
 };
 const wire=(a,b)=>add('wire',a,b);
 return {d,add,wire};
}
const input=(s,type,on)=>{
 get(s,type).closed=on;s.refresh();
};
const sampleRun=(key,mode)=>makeSimulation(readProject(simulationExample(key)),mode);
for(const mode of ['ideal','semi']){
 const {d,add,wire}=fixture();
 add('trimmer',[2,6],null,{value:'10K'});
 wire([-4,4],[0,5]);wire([15,7],[0,7]);
 const s=makeSimulation(readProject(d),mode),vr=get(s,'trimmer');
 for(const position of [0,.01,.5,.99,1,0]){
  vr.wiper=position;s.refresh();s.step(.02);
  near(vr.wiperV,5*(1-position),1e-9);
  near(s.source.i,.0005,1e-9);near(vr.power,.0025,1e-9);
  near(Math.abs(vr.i),.0005,1e-9);
 }
 wire([15,6],[0,6]);
 const short=makeSimulation(readProject(d),mode),wiper=get(short,'trimmer');
 wiper.wiper=0;assert.throws(()=>short.refresh(),/短路/);
 wiper.wiper=.5;short.refresh();near(short.source.i,.001,1e-9);
}
console.log('OK wiper stops, intact track, direct short and recovery');
for(const key of ['counter','flyback','unprotected','alarm']){
 const d=readProject(simulationExample(key));
 const pins=d.items.flatMap(p=>contacts(p).map(h=>h.join()));
 assert.equal(new Set(pins).size,pins.length,key+' uses an occupied hole');
}
for(const [value,order] of Object.entries({
 '2N3904':'EBC','2N3906':'EBC','PN2222A':'EBC','P2N2222A':'CBE',
 'S9012':'EBC','SS9013':'EBC','8050':'EBC','8550':'EBC',
 'BC547B':'CBE','BC557':'CBE','2SC1815':'ECB','A1015':'ECB'
})){
 assert.equal(bjtOrder({value}),order,value);
 assert.equal(kitTerminals({type:'transistor',value}).join(''),order);
}
for(const mode of ['ideal','semi'])for(const polarity of ['PNP','NPN']){
 const high=polarity==='NPN'?-4:15,low=polarity==='NPN'?15:-4,sign=high<0?1:-1;
 for(const pinOrder of ['EBC','CBE','ECB','BCE','BEC','CEB']){
  const {d,add,wire}=fixture();
  const sockets={E:[3,6],B:[2,7],C:[3,8]};
  const [a,...legs]=Array.from(pinOrder,k=>sockets[k]);
  const p=add('transistor',a,null,{value:sign===1?'2N3904':'2N3906',pinOrder,legs});
  assert.equal(baseLayout(d,p).index,pinOrder.indexOf('B'));
  assert.equal(baseLayout(d,p).offset,pinOrder.indexOf('E')<pinOrder.indexOf('C')?-1:1);
  wire([low,6],[0,6]);
  add('resistor',[high,7],[0,7],{value:'10K'});
  add('resistor',[high,8],[0,8],{value:'1K'});
  const raw=JSON.stringify(d);
  assert.throws(()=>readProject({...d,items:d.items.map(q=>q===p?{...q,pinOrder:'CEE'}:q)}));
  const world=workspace(readProject(JSON.parse(raw)));
  for(const turn of [0,1,2,3]){
   const scene=turn?rotateBoard(world,1,turn):world;
   const s=makeSimulation(readProject(scene),mode);
   s.step(.01);
   const q=get(s,'transistor');
   assert.equal(q.reference.polarity,polarity);
   assert(q.saturated&&q.ib*sign>0&&q.i*sign>0);
   near(q.i,.005*sign,.0001);near(q.vbe,.72*sign,.07);
   assert(q.power>0&&q.v*sign<.1);
  }
  assert.equal(JSON.stringify(d),raw);
 }
}
console.log('OK NPN/PNP, TO-92 presets, all six pin orders × four rotations, offset and persistence');
for(const mode of ['ideal','semi']){
 const s=sampleRun('transistors',mode);
 const [a,b]=s.components.filter(c=>c.type==='led');
 let order='';
 for(let i=0;i<360;i++){
  s.step(.02);
  const active=a.i>.001&&b.i<.0005?'A':b.i>.001&&a.i<.0005?'B':'';
  if(active&&active!==order.at(-1))order+=active;
 }
 assert(order.length>5,order);assert.equal(s.events.length,0);
 const delayed=sampleRun('delay',mode),k=get(delayed,'relay');
 assert(!k.picked);delayed.step(17);assert(k.picked);
 assert(get(delayed,'led').i>.005);
 input(delayed,'slider',true);delayed.step(3);
 assert(!k.picked);assert(!delayed.events.length);
 for(const key of ['flyback','unprotected']){
  const s=sampleRun(key,mode),relay=get(s,'relay'),q=get(s,'transistor');
  assert.equal(relay.rating.coilV,9);assert.equal(relay.rating.coilOhm,162);
  input(s,'button',true);s.step(.001);assert.equal(relay.picked,mode==='ideal');
  s.step(.099);assert(relay.picked);assert(get(s,'led').i>.001);
  near(relay.i,9/162,.003);
  input(s,'button',false);s.step(.1);assert(!relay.picked);
  if(mode==='semi'&&key==='unprotected')assert(q.failed?.spike);
  else {assert(!q.failed);assert(q.peak<10.1)}
  s.reset();assert(!q.failed&&!relay.picked&&!s.events.length);
 }
 const {d,add,wire}=fixture();
 add('relay4100',[4,6],null,{value:'4100 5V'});
 wire([-4,7],[0,7]);wire([15,7],[11,7]);wire([-4,10],[0,11]);
 add('resistor',[11,6],[15,6],{value:'1K'});
 const small=makeSimulation(readProject(d),mode);
 assert.equal(get(small,'relay4100').rating.coilOhm,125);
 near(get(small,'resistor').i,0);small.step(.02);
 assert(get(small,'relay4100').picked);near(get(small,'resistor').i,.005);
 // Keep physical holes, change *only* the Q1 mapping. The reversed driver
 // must no longer pull in the relay.
 const reversed=simulationExample('flyback');
 reversed.items.find(p=>p.type==='transistor').pinOrder='EBC';
 const other=makeSimulation(reversed,mode);
 input(other,'button',true);other.step(.1);assert(!other.relays[0].picked);
 console.log('OK '+mode+' oscillator, relay delay, DPDT and 4100 contacts, coil protection and reset');
}
for(const mode of ['ideal','semi']){
 const c=sampleRun('counter',mode),ic=get(c,'chip'),display=get(c,'display');
 for(let i=0;i<=10;i++){
  assert.equal(ic.digit,i%10);
  assert.equal(display.segments,[63,6,91,79,102,109,125,7,127,111][i%10]);
  input(c,'button',true);c.refresh();c.step(.02);input(c,'button',false);
 }
 c.reset();assert.equal(ic.digit,0);
 const s=sampleRun('alarm',mode),buzzer=get(s,'buzzer'),ldr=get(s,'ldr'),ntc=get(s,'thermistor');
 ldr.illum=1;s.refresh();assert.equal(buzzer.tone,0);
 ldr.illum=30;s.refresh();assert(buzzer.tone>0);
 ntc.temp=70;s.refresh();assert(ntc.ohm<3000);assert.equal(buzzer.tone,0);
 const light=sampleRun('light-sound',mode),sensor=get(light,'phototransistor'),ls=get(light,'speaker');
 light.recordSound=true;
 let last=Infinity;
 for(const level of [0,20,21,22,23,30,50]){
  sensor.level=level;light.refresh();ls.record.length=0;light.step(.09);
  // Independent RC prediction for the book circuit, below sensor saturation.
  const control=(5/5000+.0035*level/100)/(1/5000+1/10000+1/3300);
  const period=10e-9*(43000*Math.log((5-control/2)/(5-control))+33000*Math.log(2));
  near(ls.tone*period,1,.008);assert(ls.tone<last);last=ls.tone;
  assert.equal(ls.record.length,4320);
 }
 light.reset();ls.record.length=0;
 light.step(.000003);assert.equal(ls.record.length,0);
 light.step(.009997);assert.equal(ls.record.length,480);
 const amp=sampleRun('amplifier',mode),sp=get(amp,'speaker');
 amp.step(2.3);assert(sp.rms2>1e-6);near(sp.tone,440,2);
 amp.recordSound=true;amp.step(.05);assert.equal(sp.record.length,2400);
 assert(sp.record.every(Number.isFinite));assert(!amp.events.length);
 const mic=get(amp,'microphone'),phase=mic.phase;
 mic.micHz=880;amp.refresh();near(mic.phase,phase,1e-10);
 amp.step(.12);near(sp.tone,880,1);
 const rms=Math.sqrt(sp.rms2);mic.micMv=2;amp.refresh();amp.step(.15);
 near(Math.sqrt(sp.rms2)/rms,2,.05);
 mic.micMv=0;amp.refresh();amp.step(.5);assert.equal(sp.tone,0);
 amp.reset();assert.equal(mic.micHz,440);assert.equal(sp.record.length,0);
 const {d,add}=fixture();
 add('speaker',[-4,1],[15,1],{value:'8Ω',sim:{voiceMh:.2}});
 const coil=makeSimulation(readProject(d),mode),driver=coil.audio[0];
 coil.step(1/48000);
 near(driver.i,5/(8+(mode==='semi'?.0002*48000:0)),1e-9);
 near(driver.power,driver.i**2*8,1e-9);
 coil.step(.001);near(driver.i,5/8,1e-6);
 console.log('OK '+mode+' 4026 decade and display, LM339 sensor alarm, PT334, 555, LM741 and LM386 waveforms');
}
function dip(kind,high=[],low=[],inputs=false){
 const {d,add,wire}=fixture();
 const count=logicPins[kind].split(' ').length;
 const p=add('chip',[4,6],null,{value:kind,count});
 const h=i=>{const [x,y]=contacts(p)[i-1];return [x===4?1:10,y]};
 if(kind==='ULN2003'){high.push(9);low.push(8);add('resistor',[-4,2],h(16),{value:'1K'})}
 else {high.push(count);low.push(count/2)}
 high.forEach(i=>wire([-4,1],h(i)));low.forEach(i=>wire([15,1],h(i)));
 if(inputs){
  add('button',[0,2]);wire([-4,2],[1,2]);
  wire([1,4],h(inputs));add('resistor',[2,4],[15,4],{value:'10K'});
 }
 return makeSimulation(readProject(d),'semi');
}
for(const [id,high,low,out,expected] of [
 ['74HC08',[1,2],[],2,true],['74HC08',[4],[5],5,false],
 ['74HC32',[12],[13],10,true],['74HC32',[],[9,10],7,false],
 ['74HC27',[],[1,2,13],11,true],['74HC27',[5],[3,4],5,false],
 ['4011',[1,2],[],2,false],['4011',[2],[1],2,true],
 ['4069',[],[1],1,true],['4069',[1],[],1,false]
]){
 const s=dip(id,high,low);assert.equal(get(s,'chip').logic[out],expected);
}
for(const half of [0,1]){
 const clock=half?13:1,s=dip('74HC393',[],[2,12],clock),chip=get(s,'chip');
 for(let i=0;i<16;i++){
  input(s,'button',true);assert.equal(chip.counts[half],i);
  input(s,'button',false);assert.equal(chip.counts[half],(i+1)%16);
  assert.equal(chip.counts[1-half],0);
 }
}
for(const mode of ['ideal','semi']){
 const drawing=simulationExample('dice'),s=makeSimulation(readProject(drawing),mode);
 const [run,slow]=s.components.filter(c=>c.type==='button');
 const count=s.components.find(c=>c.kind==='74HC393'),leds=s.components.filter(c=>c.type==='led');
 assert.equal(leds.length,14);assert(leds.every(c=>c.p.mm===3));
 const patterns=['1110111','0001000','0100010','0101010','1100011','1101011'];
 const lamps=()=>leds.map(c=>Number(c.i>.00005)).join('');
 const press=(c,closed)=>{c.closed=closed;s.refresh()};
 assert.equal(lamps(),patterns[0].repeat(2));near(get(s,'regulator').v,5,.01);
 press(run,true);near(s.clock.frequency,4800,30);
 s.step(.00017);assert.deepEqual(count.counts,[0,0]);
 s.step(.00008);assert.deepEqual(count.counts,[1,0]);
 s.step(.013);assert(leds.every(c=>c.meanI>0));
 press(run,false);const stopped=lamps();s.step(.3);assert.equal(lamps(),stopped);
 s.reset();press(slow,true);press(run,true);
 near(s.clock.frequency,.48,.01);
 const seen=new Set();
 for(let i=0;i<=36;i++){
  if(i)s.step(i===1?2.5:1/s.clock.frequency);
  const a=i%6,b=Math.floor(i/6)%6;
  assert.deepEqual(count.counts,[a,b]);
  assert.equal(lamps(),patterns[a]+patterns[b]);
  seen.add(lamps());
 }
 assert.equal(seen.size,36);assert.deepEqual(s.events,[]);
 press(run,false);const frozen=lamps();s.step(6);assert.equal(lamps(),frozen);
 // Changing the timing parts or removing the cascade wire must change the result.
 drawing.items.find(p=>p.ref==='C5').value='0.02μF';
 drawing.items=drawing.items.filter(p=>!(p.type==='wire'&&p.a.join()==='3,17'&&p.b.join()==='8,14'));
 const edit=makeSimulation(readProject(drawing),mode);input(edit,'button',true);
 near(edit.clock.frequency,2400,20);edit.step(.0032);
 assert.deepEqual(edit.components.find(c=>c.counts).counts,[1,0]);
 console.log('OK '+mode+' Nice Dice, 36 LED patterns, both rates, release and modified wiring');
}
const ff=dip('4013',[5],[4,6],3);
assert(!get(ff,'chip').logic[0]);input(ff,'button',true);input(ff,'button',false);
assert(get(ff,'chip').logic[0]);
const decade=dip('4017',[],[13,15],14);
for(let i=0;i<10;i++){
 assert(get(decade,'chip').logic[[3,2,4,7,10,1,5,6,9,11][i]-1]);
 input(decade,'button',true);input(decade,'button',false);
}
const driver=dip('ULN2003',[],[],1);
near(get(driver,'chip').v,5);input(driver,'button',true);near(get(driver,'chip').v,.8,.02);
for(const [value,target] of [['LM7805',5],['LM7806',6],['UA78M33',3.3]]){
 const {d,add,wire}=fixture('9V');
 add('regulator',[3,6],null,{value});wire([-4,6],[0,6]);wire([15,7],[0,7]);
 add('resistor',[0,8],[15,8],{value:'1K'});
 for(const mode of ['ideal','semi']){
  const s=makeSimulation(readProject(d),mode);
  near(get(s,'regulator').v,target,.002);near(get(s,'resistor').i,target/1000,.00001);
 }
}
console.log('OK 4011 NAND, 4069 NOT, 4013 D flip-flop, 4017 decade, ULN2003 and 78xx regulation');
for(const mode of ['ideal','semi']){
 const d=simulationExample('uno'),s=makeSimulation(d,mode),led=get(s,'led');
 assert(led.i>.005);s.step(.5);near(led.i,0);s.step(.5);assert(led.i>.005);
 const setup='void setup(){ pinMode(D2,INPUT_PULLUP); pinMode(13,OUTPUT); }';
 d.sketch=setup+'void loop(){ if(digitalRead(2)==HIGH) digitalWrite(13,HIGH); delay(20); }';
 const code=makeSimulation(readProject(d),mode);
 assert(get(code,'led').i>.005);
 code.step(.03);assert(get(code,'led').i>.005);
 const analog=structuredClone(d);
 analog.items.push(makePart(analog,'wire',[1,14],[1,20]));
 analog.sketch=setup+'void loop(){ if(analogRead(A0)>=670) digitalWrite(13,HIGH); delay(20); }';
 assert(get(makeSimulation(readProject(analog),mode),'led').i>.005);
 analog.sketch=analog.sketch.replace('670','680');
 near(get(makeSimulation(readProject(analog),mode),'led').i,0);
 d.sketch=setup+'void loop(){ analogWrite(3,128); delay(10); }';
 const pwm=makeSimulation(readProject(d),mode),pin=get(pwm,'uno').io[3];
 pwm.step(.0025);near(pin.voltage,5);pwm.step(.001);near(pin.voltage,0);
 for(const command of ['alert(1);','while(true){}','analogWrite(13,1);','delay(0);','digitalWrite(13,HIGH);']){
  assert.throws(()=>compileSketch(setup+'void loop(){'+command+'}'));
 }
 assert.throws(()=>readProject({...d,sketch:'a'.repeat(4097)}));
}
console.log('OK Uno blink, pull-up input, guarded output, PWM timing, invalid sketches and bounded execution');
