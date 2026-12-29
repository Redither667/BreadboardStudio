// Additional teaching models. Devices see only the terminal voltages of the
// assembled network. All operating state belongs to one run.
const isRelay=c=>c.type==='relay'||c.type==='relay4100';
const simSampleRate=48000;
const logicICs=['4011','4069','4013','4017','4026','74HC08','74HC27','74HC32','74HC393'];
function deviceKind(p){
 if(p.type==='chip'){
  const chip=labChip(p);
  if(chip!=='555'&&Object.hasOwn(logicPins,chip)&&logicPins[chip].split(' ').length===p.count)return chip;
 }
 if(p.type==='transistor'&&Object.hasOwn(bjtModels,bjtCode(p)))return 'BJT';
 if(p.type==='display'&&/^(?:CA|共阳|共陽|common[ -]?anode)/i.test(p.value.trim()))return;
 if(['relay','relay4100','ldr','thermistor','phototransistor','buzzer','speaker','microphone','display','dipswitch','pushbutton'].includes(p.type))return p.type;
 if(p.type==='regulator'&&/^(?:LM|UA)?78(?:05|06|M33)$/i.test(p.value))return '78xx';
}
function coilDemo(protectedLoad){
 const {d,put,wire,resistor}=experiment('继电器断电保护',3,2,21,'9VDC');
 put('relay',[4,3],null,{value:'G5V-2 9V'});
 wire('red',[-4,10],[0,10]);
 wire('blue',[11,10],[11,14]);
 put('transistor',[8,14],null,{value:'2N3904',pinOrder:'CBE',offset:[2.2,-1.6]});
 wire('blue',[10,16],[15,16]);
 wire('red',[-4,15],[0,15]);
 put('button',[2,15]);
 resistor('2.2K',[3,17],[7,17],[.5,1.5]);
 wire('green',[10,17],[10,15]);
 wire('red',[-4,7],[0,7]);
 resistor('1K',[2,3],[2,1],[-1.6,.2]);
 put('led',[4,1],[7,1]);
 wire('blue',[11,1],[15,1]);
 if(protectedLoad)put('diode',[9,10],[1,10],{value:'1N4001',body:[0,1.7],offset:[-2.5,2.9]});
 return d;
}
function resetDevice(c){
 Object.assign(c,{picked:false,elapsed:0,coilI:0,coilV:0,peak:0,ib:0,ic:0,baseSegment:0,historyBE:0,historyCE:0,
  saturated:false,sign:c.reference?.polarity==='PNP'?-1:1,illum:15,temp:25,level:25,micMv:1,
  logic:[],lastClock:[false,false],memory:[false,false],digit:0,bits:c.p.bits||0,
  segments:0,illuminated:0,clip:0,active:false,sourcing:false});
 if(c.kind==='microphone')Object.assign(c,{micHz:c.rating.toneHz,phase:0});
 if(c.kind==='74HC393')c.counts=[0,0];
 if(c.kind==='speaker'||c.kind==='buzzer')Object.assign(c,{
  rms2:0,tone:0,voiceI:0,sampleArea:0,terminalArea:0,dc:0,prevV:0,armed:false,
  crossing:0,period:0,trace:new Float32Array(simSampleRate*.008),sampleIndex:0,record:[]});
 if(c.kind==='UNO')resetUno(c);
}
// A perfectly matched cross-coupled oscillator can stay balanced forever.
// Seed one *coupling* capacitor on reset, and let the circuit do the rest.
function seedOscillator(sim){
 const qs=sim.devices.filter(c=>c.kind==='BJT');
 const caps=sim.components.filter(c=>simCap(c.type));
 for(const a of qs)for(const b of qs){
  if(a===b||a.nodes[0]!==b.nodes[0]||a.nodes[2]===b.nodes[2])continue;
  const couples=(c,x,y)=>c.nodes.includes(x.nodes[2])&&c.nodes.includes(y.nodes[1]);
  const c=caps.find(c=>couples(c,a,b));
  if(c&&caps.some(other=>other!==c&&couples(other,b,a))){
   c.chargeV=(c.nodes[0]===a.nodes[2]?1:-1)*.02*sim.source.v;
   sim.seeded=c.p.ref;return;
  }
 }
}
// Piecewise continuous base I-V. Each pair is [knee in volts, slope in S].
// Junction current is amplified until the collector branch saturates.
const baseCurve=[[.47,1e-5],[.56,.0001],[.63,.001],[.70,.01],[.77,.1],[.84,.5]];
const baseLines=baseCurve.map(([k,g],i)=>{
 let at=0;
 for(let j=0;j<i;j++)at+=(baseCurve[j+1][0]-baseCurve[j][0])*baseCurve[j][1];
 return [g,k-at/g];
});
function bjtLine(c,semi){
 const seg=c.baseSegment;
 return !seg?[0,0]:semi?baseLines[seg-1]:[.5,.7];
}
function stampBJT(c,semi,put){
 const [e,b,k]=c.nodes,s=c.sign;
 const [g,v0]=bjtLine(c,semi),gain=semi?c.rating.beta:100;
 // A floating collector needs a DC reference even in the ideal model.
 put(c,k,e,semi?c.rating.offNa*1e-9/c.rating.volts:1e-13,0,null,'ic');
 if(g){
  put(c,b,e,g,s*v0,null,'ib');
  if(c.saturated)put(c,k,e,1/c.satR,0,null,'ic');
  else put(c,k,e,g*gain,s*v0,[[b,1],[e,-1]],'ic');
 }
}
function updateBJT(c,semi,v){
 const [e,b,k]=c.nodes,s=c.sign;
 const be=s*(v(b)-v(e)),ce=s*(v(k)-v(e));
 let seg=c.baseSegment;
 const curve=semi?baseCurve:[[.7]];
 while(seg<curve.length&&be>curve[seg][0]+1e-9)seg++;
 while(seg&&be<curve[seg-1][0]-1e-9)seg--;
 const old=c.baseSegment;c.baseSegment=seg;
 const [g,v0]=bjtLine(c,semi);
 const target=(semi?c.rating.beta:100)*g*Math.max(0,be-v0);
 c.satR=semi?Math.min(12,1200/c.rating.maxMa):.1;
 const sat=seg>0&&old>0&&target*c.satR>ce+1e-9;
 const change=old!==seg||c.saturated!==sat;
 c.saturated=sat;
 return change;
}
function stampDevice(c,sim,h,put){
 const {type:t,nodes:q,rating:r,kind}=c,[a,b,z]=q;
 if(kind==='BJT'){
  stampBJT(c,sim.semi,put);
  // A small integration capacitance regularizes regenerative transitions.
  put(c,b,a,100e-12/h,c.historyBE);
  put(c,z,a,20e-12/h,c.historyCE);
  return;
 }
 if(isRelay(c)){
  const i=t==='relay'?6:2;
  const xl=sim.semi?r.coilMh*.001/h:0;
  put(c,q[i],q[i+1],1/(r.coilOhm+xl),-xl*c.coilI,null,'terminal');
  // Small parasitic capacitance and damping bound the open-coil transient.
  if(sim.semi)put(c,q[i],q[i+1],1e-9/h+1e-5,c.coilV/(1+1e4*h));
  return;
 }
 if(t==='ldr'||t==='thermistor'){
  c.ohm=t==='ldr'?r.r10*1000*(10/Math.max(c.illum,.01))**r.gamma:
   c.value*Math.exp(r.betaK*(1/(c.temp+273.15)-1/298.15));
  put(c,a,b,1/Math.max(.01,c.ohm),0,null,'terminal');return;
 }
 if(t==='phototransistor'){
  const amps=r.photoMa*.001*c.level/100+(sim.semi?r.offNa*1e-9:0);
  if(c.saturated)put(c,a,b,.01,0,null,'terminal');
  else put(c,a,b,1e-9,-amps*1e9,null,'terminal');
  c.target=amps;return;
 }
 if(t==='speaker'){
  const xl=sim.semi?r.voiceMh*.001/h:0;
  put(c,a,b,1/(c.value+xl),-xl*c.voiceI,null,'terminal');
 }
 // The load stays connected below the sound threshold. Disconnecting it
 // would alternate between on/off forever with a weak supply.
 if(t==='buzzer')put(c,a,b,.001*r.drawMa/(simVoltage(c.p.value)||9),0,null,'terminal');
 if(t==='microphone'){
  // Electret drain current into the external bias resistor. The test source
  // gives the selected open-loop mV amplitude across 4.7 kΩ.
  const u=c.micMv*.001*Math.sin(2*Math.PI*(c.phase+c.micHz*h));
  put(c,a,b,1e-5,-1e5*(.0004+u/4700),null,'terminal');
 }
 if(kind==='UNO')stampUno(c,put);
 if(logicICs.includes(kind)||kind==='display')stampDigital(c,put);
 if(['LM741','LM386','78xx','LM339','ULN2003'].includes(kind))stampAnalog(c,sim,put);
}
function updateDevice(c,sim,v){
 const {kind,nodes:q}=c;
 if(kind==='BJT')return updateBJT(c,sim.semi,v);
 if(kind==='phototransistor'){
  const sat=(v(q[0])-v(q[1]))*.01<c.target-1e-12;
  if(c.saturated!==sat){c.saturated=sat;return true}
 }
 if(kind==='buzzer'){
  const active=v(q[0])-v(q[1])>(c.active?.5:.6)*(simVoltage(c.p.value)||9);
  c.active=active;
 }
 if(logicICs.includes(kind)||kind==='display')return updateDigital(c,v);
 if(['LM741','LM386','78xx','LM339','ULN2003'].includes(kind))return updateAnalog(c,sim,v);
 return false;
}
function measureDevice(c,sim,v,dt){
 const {nodes:q,type:t,kind}=c,[a,b,z]=q;
 c.i=c.terminalI;c.power=Math.max(0,c.v*c.i);
 if(kind==='BJT'){
  c.v=v(z)-v(a);c.vbe=v(b)-v(a);c.i=c.ic;
  if(dt&&!c.failed){c.historyBE=c.vbe;c.historyCE=c.v}
  c.power=Math.max(0,c.v*c.ic+c.ib*c.vbe);
  c.peak=Math.max(c.peak,Math.abs(c.v));
 }else if(isRelay(c)){
  const j=t==='relay'?6:2;
  c.v=v(q[j])-v(q[j+1]);c.power=c.i*c.i*c.rating.coilOhm;
  if(dt&&!c.failed){c.coilI=c.i;c.coilV=c.v}
  c.peak=Math.max(c.peak,Math.abs(c.v));
 }else if(kind==='speaker'){
  if(dt)c.voiceI=c.i;
  c.power=c.i*c.i*c.value;
 }else if(kind==='UNO')measureUno(c,v);
 else if(logicICs.includes(kind))c.v=v(q[c.output])-v(q[q.length/2-1]);
 else if(kind==='display')c.v=Math.max(...q.map(i=>v(i)-v(q[4])));
 else if(kind==='LM741'||kind==='LM386'){
  c.v=v(q[kind==='LM741'?5:4])-v(q[3]);c.vin=v(q[2])-v(q[1]);
 }else if(kind==='78xx')c.v=v(z)-v(b);
 else if(kind==='LM339')c.v=v(q[1])-v(q[11]);
 else if(kind==='ULN2003')c.v=v(q[15])-v(q[7]);
 if(t==='buzzer')c.tone=c.active&&!c.failed?c.rating.toneHz:0;
}
function advanceDevice(c,sim,dt){
 if(isRelay(c)){
  const r=c.rating;
  const ratio=Math.abs(c.i)*r.coilOhm/r.coilV;
  const change=c.picked?ratio<=c.reference.drop:ratio>=c.reference.pick;
  c.elapsed=change?c.elapsed+dt:0;
  if(change&&(!sim.semi||c.elapsed+1e-10>=(c.picked?r.dropMs:r.pickMs)*.001)){
   c.picked=!c.picked;c.elapsed=0;return true;
  }
 }
 if(c.kind==='microphone')c.phase=(c.phase+c.micHz*dt)%1;
 if(c.kind==='speaker'||c.kind==='buzzer')sampleOutput(c,sim,dt);
 if(c.kind==='UNO')return advanceUno(c,sim.time);
 return false;
}

// Keep the meter and scope in terminal volts. Cone drive follows voice-coil
// current, scaled by R so a purely resistive speaker reproduces its voltage.
function sampleOutput(c,sim,dt){
 const speaker=c.kind==='speaker';
 const v=c.failed?0:speaker?c.v:c.active?Math.sin(2*Math.PI*c.tone*sim.time):0;
 c.rms2+=(v*v-c.rms2)*(-Math.expm1(-dt/.012));
 c.terminalArea+=v*dt;
 c.sampleArea+=(speaker&&!c.failed?c.i*c.value:v)*dt;
 if(!sim.sampleDue)return;
 const drive=c.sampleArea*simSampleRate;
 c.trace[c.sampleIndex++%c.trace.length]=c.terminalArea*simSampleRate;
 c.sampleArea=c.terminalArea=0;
 if(sim.recordSound)c.record.push(drive);
 if(!speaker)return;
 // Debias before finding the rising edge. Require a negative excursion
 // and interpolate the crossing between samples to reduce pitch jitter.
 c.dc+=.004*(drive-c.dc);
 const ac=drive-c.dc;
 if(ac< -1e-6)c.armed=true;
 if(c.armed&&c.prevV<=0&&ac>0){
  const cross=sim.time-ac/(ac-c.prevV)/simSampleRate;
  if(c.crossing){
   const period=cross-c.crossing;
   c.period=c.period?c.period+(period-c.period)*Math.min(1,period/.008):period;
   c.tone=1/c.period;
  }
  c.crossing=cross;c.armed=false;
 }
 if(sim.time-c.crossing>Math.max(.04,2*c.period))c.tone=c.crossing=c.period=0;
 c.prevV=ac;
}

// DIP numbering is counterclockwise. Digital inputs sample the same voltage
// solution as the analog components. Outputs have finite drive resistance.
const digitCodes=[63,6,91,79,102,109,125,7,127,111];
const segmentSlots=[6,8,7,3,1,2,0,9]; // a ... g, decimal point
function counterDemo(){
 const {d,put,wire,resistor}=experiment('按键计数器',3,1,30,'5VDC');
 put('chip',[4,6],null,preset('chip','4026B'));
 put('display',[9,23],null,{value:'CC',rot:1});
 put('button',[0,4]);
 wire('red',[-4,4],[1,4]);wire('red',[3,4],[10,4]);
 wire('red',[9,4],[9,6]);
 resistor('47K',[2,6],[2,2],[1,0]);wire('blue',[3,2],[15,2]);
 wire('red',[-4,8],[0,8]);wire('blue',[11,7],[15,7]);
 wire('blue',[0,7],[0,13]);wire('blue',[1,13],[15,14],[1,14]);
 wire('blue',[11,25],[15,25]);
 // Use a separate series resistor for each segment.
 // E, D, G, F and C cross the center channel. A and B stay on the
 // same side. Each jumper uses a separate hole and an unobstructed lane.
 const link=(row,x,y,u,v,end=u)=>{
  put('resistor',[4,row],[7,row],{value:'470',lab:'hide'});
  wire('orange',[x,y],[x,row]);
  if(u===end)wire('green',[u,row],[u,v]);
  else wire('green',[u,row],[end,v],[u,20],[end,22]);
 };
 link(15,8,11,1,23);
 link(16,9,13,0,24);
 link(17,3,12,8,23,10);
 link(18,2,11,9,24,11);
 link(19,10,9,2,26);
 put('resistor',[11,10],[11,27],{value:'470',body:[2,0],offset:[3.3,0]});
 put('resistor',[11,12],[10,26],{value:'470',body:[1.2,1.3],lab:'hide'});
 return rotateBoard(workspace(d),1,3);
}
// Resolve individual edges of a standard two-resistor 555 oscillator.
// A 5 ms display sample may span many clocks. Only reduce the isolated
// timing network. Loaded or modulated timing pins use the general solver.
function astableClock(sim){
 if(sim.fast||sim.timers.length!==1)return;
 const timer=sim.timers[0],[g,trig,,reset,control,cap,dis,vcc]=timer.nodes;
 if(g!==-2||cap<0||cap!==trig||dis<0||control<0)return;
 const connected=node=>sim.components.filter(c=>!c.failed&&c!==timer&&!simSwitch(c.type)&&c.nodes.includes(node));
 const bypass=c=>simCap(c.type)&&c.nodes[1]===g;
 const pair=connected(dis),rb=pair.find(c=>c.nodes.includes(cap)),ra=pair.find(c=>c!==rb);
 if(pair.length!==2||!pair.every(c=>c.type==='resistor'&&c.value>0)||!rb)return;
 const supply=ra.nodes.find(i=>i!==dis);
 if(supply!==reset||!connected(control).every(bypass))return;
 if(vcc!==supply&&(vcc<0||connected(vcc).length))return;
 const caps=connected(cap).filter(c=>c!==rb);
 if(!caps.length||!caps.every(bypass))return;
 const reg=sim.devices.find(c=>c.kind==='78xx'&&c.nodes[0]===-1&&c.nodes[1]===g&&c.nodes[2]===supply);
 const volts=supply===-1?sim.source.v:reg?Math.min(regulatedVoltage(reg),sim.source.v-(sim.semi?2:0)):0;
 if(!(volts>=2))return;
 const farads=caps.reduce((sum,c)=>sum+c.value,0);
 const leak=sim.semi?caps.reduce((sum,c)=>sum+1e-6/c.rating.leakM,0):0;
 // Pin 7 has the same 10 ohm on resistance as the stamped discharge switch.
 const phase=(target,r,threshold)=>{
  const k=1/(1+r*leak);
  return {target:target*k,tau:r*k*farads,threshold};
 };
 const up=phase(volts,ra.value+rb.value,2*volts/3);
 const down=phase(volts*10/(ra.value+10),rb.value+10*ra.value/(ra.value+10),volts/3);
 if(Math.min(up.tau,down.tau)<1e-5)return;
 // Closing a parallel-capacitor switch conserves the stored charge.
 const initial=caps.reduce((sum,c)=>sum+c.chargeV*c.value,0)/farads;
 for(const c of caps)c.chargeV=initial;
 const on=vcc===supply;
 timer.high=on&&(initial<=down.threshold||timer.high&&initial<up.threshold);
 const duration=(p,v)=>{
  const ratio=(p.threshold-p.target)/(v-p.target);
  return ratio>0&&ratio<=1?-p.tau*Math.log(ratio):Infinity;
 };
 const period=duration(up,down.threshold)+duration(down,up.threshold);
 return {timer,caps,on,frequency:on?1/period:0,up,down,duration};
}
function stampDigital(c,put){
 const q=c.nodes;
 if(c.kind==='display'){
  for(let i=0;i<8;i++)if(c.segments&(1<<i))put(c,q[segmentSlots[i]],q[4],.1,1.9,null,'terminal');
  return;
 }
 const ground=q.length/2-1;
 c.logic.forEach((high,i)=>put(c,q[i],q[high?q.length-1:ground],1/180,0,null,'terminal'));
}
function updateDigital(c,v){
 const q=c.nodes;
 if(c.kind==='display'){
  let mask=0;
  for(let i=0;i<8;i++)if(v(q[segmentSlots[i]])-v(q[4])>1.9+((c.segments>>i&1)?-1:1)*1e-9)mask|=1<<i;
  const changed=mask!==c.segments;
  c.segments=mask;
  c.illuminated=mask&127;
  return changed;
 }
 const low=v(q[q.length/2-1]),supply=v(q.at(-1))-low;
 const input=p=>v(q[p-1])-low>supply/2;
 const out=[],set=(p,on)=>{out[p-1]=!!on};
 c.output=0;
 if(supply>=2){
  if(c.kind==='74HC393'){
   for(const [i,cp,reset,a,dir] of [[0,1,2,3,1],[1,13,12,11,-1]]){
    const clock=input(cp);
    if(input(reset))c.counts[i]=0;
    else if(!clock&&c.lastClock[i])c.counts[i]=(c.counts[i]+1)&15;
    c.lastClock[i]=clock;
    for(let bit=0;bit<4;bit++)set(a+dir*bit,c.counts[i]&(1<<bit));
   }
   c.output=2;
  }else if(c.kind==='74HC08'||c.kind==='74HC32'){
   for(const [a,b,o] of [[1,2,3],[4,5,6],[9,10,8],[12,13,11]])
    set(o,c.kind==='74HC08'?input(a)&&input(b):input(a)||input(b));
   c.output=2;
  }else if(c.kind==='74HC27'){
   for(const [a,b,d,o] of [[1,2,13,12],[3,4,5,6],[9,10,11,8]])set(o,!(input(a)||input(b)||input(d)));
   c.output=5;
  }else if(c.kind==='4011'){
   for(const [a,b,o] of [[1,2,3],[5,6,4],[8,9,10],[12,13,11]])set(o,!(input(a)&&input(b)));
   c.output=2;
  }else if(c.kind==='4069'){
   for(const [a,o] of [[1,2],[3,4],[5,6],[9,8],[11,10],[13,12]])set(o,!input(a));
   c.output=1;
  }else if(c.kind==='4013'){
   for(const [i,d,clk,r,s,o,n] of [[0,5,3,4,6,1,2],[1,9,11,10,8,13,12]]){
    if(input(r)||input(s))c.memory[i]=input(s);
    else if(input(clk)&&!c.lastClock[i])c.memory[i]=input(d);
    c.lastClock[i]=input(clk);
    set(o,c.memory[i]);set(n,!c.memory[i]||input(r));
   }
  }else{
   const clock=input(c.kind==='4017'?14:1),enabled=!input(c.kind==='4017'?13:2);
   if(input(15))c.digit=0;
   else if(enabled&&clock&&!c.lastClock[0])c.digit=(c.digit+1)%10;
   c.lastClock[0]=clock;
   if(c.kind==='4017'){
    [3,2,4,7,10,1,5,6,9,11].forEach((p,j)=>set(p,j===c.digit));
    set(12,c.digit<5);c.output=2;
   }else{
    [10,12,13,9,11,6,7].forEach((p,j)=>set(p,input(3)&&(digitCodes[c.digit]>>j&1)));
    set(4,input(3));set(5,c.digit<5);set(14,c.digit!==2);c.output=9;
   }
  }
 }else{c.digit=0;c.memory.fill(false);c.lastClock.fill(false);c.counts?.fill(0)}
 const change=q.some((_,i)=>out[i]!==c.logic[i]);
 c.logic=out;return change;
}
// Output/input(+)/input(-), zero-based pins of the DIP-14 comparator.
const comparatorPins=[[1,4,3],[0,6,5],[13,8,7],[12,10,9]];
const regulatedVoltage=c=>/33$/.test(c.p.value)?3.3:/06$/.test(c.p.value)?6:5;
function stampAnalog(c,sim,put){
 const q=c.nodes,t=c.kind,semi=sim.semi;
 if(t==='LM339'){
  comparatorPins.forEach(([out],i)=>{if(c.logic[i])put(c,q[out],q[11],1/20,0,null,'terminal')});
 }else if(t==='ULN2003'){
  for(let i=0;i<7;i++){
   if(c.logic[i]){
    put(c,q[i],q[7],1/2700,1.2);
    put(c,q[15-i],q[7],1/4,semi?.78:0,null,'terminal');
   }
   if(c.logic[i+7])put(c,q[15-i],q[8],10,.7);
  }
 }else if(t==='78xx'){
  if(c.active){
   if(c.clip)put(c,q[0],q[2],5,semi?2:0,null,'terminal');
   else put(c,q[0],q[2],5,-c.goal,[[q[2],-1],[q[1],1]],'terminal');
   if(semi)put(c,q[0],q[1],1e-6,-4000,[]);
  }
 }else{
  const audio=t==='LM386',out=q[audio?4:5],pos=q[audio?5:6],neg=q[3];
  const A=audio?(q[0]===q[7]?200:20):10000;
  c.gain=A;
  const g=audio?2:.02;
  const headroom=semi?(audio?.45:1):0;
  // Controlled output centered on the supply midpoint. Retain the input
  // conductance, including when a stage clips at either rail.
  if(audio){put(c,q[2],neg,1/50000);put(c,q[1],neg,1/50000)}
  else put(c,q[1],q[2],1/2e6);
  if(c.clip)put(c,out,c.clip>0?pos:neg,g,-c.clip*headroom,null,'terminal');
  else put(c,out,c.sourcing?pos:neg,g,0,[[out,1],[pos,-.5],[neg,-.5],[q[2],-A],[q[1],A]],'terminal');
 }
}
function updateAnalog(c,sim,v){
 const q=c.nodes,t=c.kind,p=i=>v(q[i]),old=c.clip;
 if(t==='LM339'||t==='ULN2003'){
  const flags=[];
  if(t==='LM339')for(const [,plus,minus] of comparatorPins)flags.push(p(2)-p(11)>2&&p(plus)<p(minus));
  else for(let i=0;i<7;i++){
   flags[i]=p(i)-p(7)>1.2+(c.logic[i]?-1:1)*1e-8;
   flags[7+i]=p(15-i)-p(8)>.7+(c.logic[7+i]?-1:1)*1e-8;
  }
  const change=flags.some((flag,i)=>flag!==c.logic[i]);c.logic=flags;return change;
 }
 if(t==='78xx'){
  const was=c.active;
  c.goal=regulatedVoltage(c);
  const available=p(0)-p(1)-(sim.semi?2:0);
  c.active=available>0;c.clip=available<c.goal;
  return old!==c.clip||was!==c.active;
 }
 const audio=t==='LM386',span=p(audio?5:6)-p(3),swing=Math.max(0,span/2-(sim.semi?(audio?.45:1):0));
 const target=(p(2)-p(1))*c.gain;
 c.clip=target>swing?1:target< -swing?-1:0;
 // A sourcing output draws from V+, including when charging a coupling cap
 // below the DC midpoint. A sinking output returns current to the low rail.
 const delta=(p(audio?5:6)+p(3))/2+target-p(audio?4:5);
 const sourcing=delta>1e-8||Math.abs(delta)<=1e-8&&!!c.sourcing;
 const changed=old!==c.clip||(!c.clip&&c.sourcing!==sourcing);
 c.sourcing=sourcing;
 return changed;
}

// Uno teaching interpreter. Parse a bounded set of statements into data.
// Project text is never JavaScript and has no access to a browser or hardware.
const blinkSketch='void setup() {\n  pinMode(13, OUTPUT);\n}\n\nvoid loop() {\n  digitalWrite(13, HIGH);\n  delay(500);\n  digitalWrite(13, LOW);\n  delay(500);\n}';
const unoNames=[...range(14).map(i=>'D'+i),...range(6).map(i=>'A'+i),'5V','GND','3V3'];
const unoAlias=name=>name.startsWith('GND')?'GND':({SDA:'A4',SCL:'A5',IOREF:'5V'})[name]||name;
const unoSupported=name=>unoNames.includes(unoAlias(name));
const unoNet=(m,name)=>m.id+':UNO.'+unoAlias(name);
function compileSketch(code){
 const bad=s=>{throw Error(tr('不支持的 Uno 语句')+' · '+String(s).slice(0,90))};
 if(typeof code!=='string'||code.length>4096)bad('setup / loop');
 const match=/^\s*void\s+setup\s*\(\s*\)\s*\{([^{}]*)\}\s*void\s+loop\s*\(\s*\)\s*\{([^{}]*)\}\s*$/.exec(code.replace(/\/\/[^\n]*/g,''));
 if(!match)bad('setup / loop');
 const pin=s=>{
  if(s==='LED_BUILTIN')return 13;
  const i=unoNames.indexOf(/^\d+$/.test(s)?'D'+s:s);
  if(i<0||i>=20)bad(s);
  return i;
 };
 function parse(body){
  const chunks=body.split(';');
  if(chunks.length>129||chunks.pop().trim())bad(';');
  return chunks.filter(s=>s.trim()).map(s=>{
   let cmd=s.trim(),guard;
   const cond=/^if\s*\(\s*(!?)\s*(digitalRead|analogRead)\s*\(\s*(\w+)\s*\)\s*(?:(==|!=|>|<|>=|<=)\s*(HIGH|LOW|\d+))?\s*\)\s*/.exec(cmd);
   if(cond){
    guard={pin:pin(cond[3]),analog:cond[2]==='analogRead',invert:!!cond[1],op:cond[4],rhs:cond[5]==='HIGH'?1:Number(cond[5])||0};
    cmd=cmd.slice(cond[0].length);
   }
   const wait=/^delay\s*\(\s*(\d+)\s*\)$/.exec(cmd);
   if(wait&&Number(wait[1])>=1&&Number(wait[1])<=60000&&!guard)return {ms:Number(wait[1])};
   const call=/^(pinMode|digitalWrite|analogWrite)\s*\(\s*(\w+)\s*,\s*(\w+)\s*\)$/.exec(cmd);
   if(!call)bad(s);
   const [,op,raw,arg]=call,i=pin(raw);
   if(op==='pinMode'&&!['INPUT','INPUT_PULLUP','OUTPUT'].includes(arg))bad(s);
   if(op==='digitalWrite'&&!['HIGH','LOW','0','1'].includes(arg))bad(s);
   if(op==='analogWrite'&&(![3,5,6,9,10,11].includes(i)||!/^\d+$/.test(arg)||+arg>255))bad(s);
   return {op,i,arg,guard};
  });
 }
 const setup=parse(match[1]),loop=parse(match[2]);
 if(!loop.some(x=>x.ms))throw Error(tr('loop 中需要 delay(1) 至 delay(60000)。'));
 return {ops:setup.concat(loop),start:setup.length};
}
function setupUno(m,parts,sources,program){
 const p={id:0,ref:'Uno',type:'uno',value:'Arduino Uno R3'},pins=unoNames.map(name=>unoNet(m,name));
 parts.push({p,pins,kind:'UNO',type:'uno',board:m,rating:{},custom:{},code:compileSketch(program??blinkSketch)});
 sources.push({p:{value:'5V',ref:'USB'},pins:[pins[20],pins[21]]});
}
function resetUno(c){
 c.io=Array.from({length:20},()=>({mode:'INPUT',level:0,pwm:null,voltage:0}));
 c.pc=0;c.wake=0;c.pendingRead=false;
 runUno(c,0);
}
function runUno(c,time){
 const {ops,start}=c.code;
 for(let step=0;step<=ops.length;step++){
  if(c.pc>=ops.length)c.pc=start;
  const {op,i,arg,guard:g,ms}=ops[c.pc];
  // Solve any preceding writes and pull-up changes before reading inputs,
  // including the first read made during setup.
  if(g&&!c.pendingRead){c.pendingRead=true;return}
  c.pendingRead=false;c.pc++;
  if(ms){c.wake=time+ms/1000;return}
  if(g){
   const v=c.io[g.pin].voltage,a=g.analog?Math.round(clamp(v/5,0,1)*1023):Number(v>2.5),b=g.rhs;
   const ok=({'==':a===b,'!=':a!==b,'>':a>b,'<':a<b,'>=':a>=b,'<=':a<=b})[g.op]??!!a;
   if(ok===g.invert)continue;
  }
  const io=c.io[i];io.pwm=null;
  if(op==='pinMode')io.mode=arg;
  else if(op==='digitalWrite'){
   io.level=Number(arg==='HIGH'||arg==='1');
   if(io.mode!=='OUTPUT')io.mode=io.level?'INPUT_PULLUP':'INPUT';
  }else{io.mode='OUTPUT';io.pwm=Number(arg)/255;io.level=Number((time*500+1e-7)%1<io.pwm)}
 }
}
function unoStep(c,time){
 let next=c.wake-time;
 const phase=(time*500+1e-8)%1;
 for(const io of c.io)if(io.pwm>0&&io.pwm<1)next=Math.min(next,((phase<io.pwm?io.pwm:1)-phase)/500);
 return Math.max(1e-8,next);
}
function advanceUno(c,time){
 let change=false;
 if(time+1e-9>=c.wake){runUno(c,time);change=true}
 for(const io of c.io)if(io.pwm!==null){
  const bit=Number((time*500+1e-7)%1<io.pwm);
  if(bit!==io.level){io.level=bit;change=true}
 }
 return change;
}
function stampUno(c,put){
 const q=c.nodes;
 put(c,q[20],q[22],1,1.7);
 c.io.forEach((io,i)=>{
  if(io.mode==='OUTPUT')put(c,q[i],q[io.level?20:21],1/25,0,null,'terminal');
  if(io.mode==='INPUT_PULLUP')put(c,q[i],q[20],1/30000);
 });
}
function measureUno(c,v){
 c.io.forEach((io,i)=>{io.voltage=v(c.nodes[i])-v(c.nodes[21])});
 c.v=c.io[13].voltage;
 c.active=c.io[13].voltage>2.5;
}

function alarmDemo(){
 const {d,put,wire,resistor}=experiment('光温报警器',3,1,23,'5VDC');
 put('chip',[4,6],null,preset('chip','LM339'));
 wire('red',[-4,8],[0,8]);wire('blue',[11,8],[15,8]);
 wire('red',[-4,3],[0,3]);
 put('buzzer',[1,3],[1,7],{value:'5V',body:[-1.4,0],offset:[-1.2,-3]});
 put('resistor',[3,3],[3,7],{value:'2K',offset:[1.5,-1.5]});
 wire('orange',[0,9],[0,14]);
 put('ldr',[1,8],[1,14],{value:'MG45',side:-1});
 put('thermistor',[3,14],[3,19],{value:'10K',side:-1,offset:[4.8,0]});
 wire('blue',[1,19],[15,19]);
 wire('green',[2,10],[2,21]);
 resistor('10K',[-4,21],[1,21],[0,1.1]);
 resistor('10K',[3,21],[8,21],[0,1.1]);
 wire('blue',[11,21],[15,21]);
 return d;
}
