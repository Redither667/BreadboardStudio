// Deterministic teaching simulator. Ratings use leakM (MΩ), maxMa (mA)
// and irUa (µA). Voltages, currents, powers and time in the solver are SI.
// Simulation never mutates the drawing. Connections come from copper, not SVG geometry.
const simCap=t=>t==='ceramic'||t==='electrolytic';
const simDiode=t=>['diode','signal','led'].includes(t);
const simSwitch=t=>['button','reed','toggle','slider'].includes(t);
// Relative light output for the drawing only. Keep low currents visible
// without turning a brief pulse into a continuously bright LED.
function ledLight(current){
 if(current<=0)return 0;
 const knee=5e-6,full=.02;
 const level=Math.log1p(Math.min(current,full)/knee)/Math.log1p(full/knee);
 return level*(2-level);
}
function simulationExample(key){
 const builtIn=[...basicExamples,...bookExamples].find(e=>e.id===key);
 if(builtIn)return builtIn.create();
 if(key==='flyback'||key==='unprotected')return coilDemo(key==='flyback');
 if(key==='alarm')return alarmDemo();
 if(key==='counter')return counterDemo();
 if(key==='led')return sample(3);
 if(key==='timer')return sample(1);
 const d=addPowerPair({...blank(),rows:10,rails:1});
 const add=(t,a,b,opts)=>d.items.push(makePart(d,t,a,b,opts));
 if(key==='hold'){
  add('wire',[-4,1],[0,1],{color:'red'});
  add('button',[2,1]);
  add('resistor',[4,3],[7,3],{value:'1K',offset:[0,-1.1]});
  add('electrolytic',[9,3],[9,7],{value:'10μF',offset:[-2,0]});
  add('wire',[11,7],[15,7],{color:'blue'});
 }else{
  add('wire',[-4,4],[0,4],{color:'red'});
  add('resistor',[2,4],[9,4],{value:'150',offset:[0,-1.3]});
  add('wire',[11,4],[15,4],{color:'blue'});
 }
 return d;
}
function simVoltage(s){
 const m=/^(\d*\.?\d+)(m?)(?:v(?:dc)?)?$/i.exec(s.replace(/\s/g,''));
 return m?Number(m[1])*(m[2]?.toLowerCase()==='m'?.001:1):NaN;
}
function simPartValue(p){
 if(simCap(p.type))return microfarads(p.value)*1e-6;
 if(['resistor','trimmer'].includes(p.type))return resistance(p.value);
 if(p.type==='thermistor')return resistance(p.value);
 if(p.type==='speaker')return Number(/^\s*(\d*\.?\d+)/.exec(p.value)?.[1]);
 if(p.type==='led')return ({red:2,green:2.2,yellow:2.1,orange:2.1,blue:3.2,white:3.2})[p.color]||2;
 if(simDiode(p.type))return .7;
 return 0;
}
// Collapsing closed contacts gives an ideal switch, including short-circuit detection.
function simNodes(parts,source){
 const parent=new Map();
 function root(n){
  let r=n;
  while(parent.has(r))r=parent.get(r);
  if(n!==r)parent.set(n,r);
  return r;
 }
 function join(x,y){
  const a=root(x),b=root(y);
  if(a!==b)parent.set(b,a);
 }
 for(const c of parts){
  const [a,b,z]=c.pins;
  if(c.type==='wire'||c.type==='resistor'&&c.value===0)join(a,b);
  // A wiper at either stop is a contact. Merge it before checking for
  // supply shorts, and keep the remaining full track in the solver.
  if(c.type==='trimmer'&&!c.failed){
   if(c.wiper===0)join(a,b);
   if(c.wiper===1)join(a,z);
  }
  if(!c.failed&&c.type==='relay'){
   const side=c.picked?0:2;
   join(c.pins[4],c.pins[side]);join(c.pins[5],c.pins[side+1]);
  }
  if(!c.failed&&c.type==='relay4100'){
   join(c.pins[4],c.pins[5]);join(c.pins[4],c.pins[c.picked?1:0]);
  }
  if(c.type==='display')join(c.pins[4],c.pins[5]);
  if(c.type==='dipswitch')for(let j=0;j<c.p.count;j++)if(c.bits&(1<<j))join(c.pins[j*2],c.pins[j*2+1]);
  if(c.type==='pushbutton')for(const j of [0,3])join(c.pins[j+1],c.pins[j+(c.closed?2:0)]);
  if(simSwitch(c.type)){
   if(z!==undefined)join(b,c.closed?z:a);
   else if(c.closed)join(a,b);
  }
 }
 const [plus,minus]=source.pins.map(root);
 if(plus===minus)throw Error(tr('电源短路，请检查跳线和开关。'));
 const ids=new Map([[plus,-1],[minus,-2]]);
 for(const c of parts)c.nodes=c.pins.map(pin=>{
  const r=root(pin);
  if(!ids.has(r))ids.set(r,ids.size-2);
  return ids.get(r);
 });
 if(ids.size>98)throw Error(tr('此电路超过 96 个待求节点。'));
 return ids.size-2;
}
function makeSimulation(drawing,mode='ideal',overrides=new Map(),program=drawing.sketch){
 const d=workspace(drawing),positive=[],negative=[],sources=[],parts=[],unsupported=[];
 const uno=d.boards.filter(m=>m.kind==='uno');
 if(uno.length>1)throw Error(tr('仿真仅支持一块 Uno。'));
 if(uno.length)setupUno(uno[0],parts,sources,program);
 const error=(p,msg)=>{throw Error(p.ref+' · '+tr(msg))};
 for(const p of d.items){
  const type=p.type;
  if(['text','header','probe'].includes(type))continue;
  const pins=contacts(p).map(h=>{
   const {m,bus,name}=socket(d,h);
   if(m.kind==='uno'){
    if(!unoSupported(name))error(p,'此 Uno 接口尚未建模。');
    return unoNet(m,name);
   }
   return m.id+':'+bus;
  });
  if(type==='power'){
   if(!pins.length)error(p,'电源线未接入插孔。');
   (p.polarity==='+'?positive:negative).push({p,pins});continue;
  }
  if(isBattery(p)){sources.push({p,pins});continue}
  const timer=type==='chip'&&p.count===8&&labChip(p)==='555';
  const kind=deviceKind(p);
  if(type==='transistor'&&kind){
   const raw=pins.slice(),order=bjtOrder(p);
   ['E','B','C'].forEach((name,j)=>pins[j]=raw[order.indexOf(name)]);
  }
  if(!kind&&!timer&&!simSwitch(type)&&!simCap(type)&&!simDiode(type)&&!['wire','resistor','trimmer'].includes(type)){
   unsupported.push(p.ref+' '+(p.value||tr(types[type][0])));continue;
  }
  const value=simPartValue(p);
  if(!Number.isFinite(value)||['trimmer','speaker','thermistor'].includes(type)&&value<=0||simCap(type)&&!value)error(p,'无法读取元件参数。');
  const custom=overrides.get(p.id)??p.sim??{};
  const reference=simReference(p,custom),rating={...reference.defaults,...custom};
  parts.push({p,pins,type,kind,value:mode==='semi'&&rating.vf?rating.vf:value,rating,reference,custom,timer});
 }
 if(unsupported.length)throw Error(formatText(tr('暂未建模，已停止计算。涉及 {0}'),unsupported.join(separator())));
 if(positive.length||negative.length){
  if(positive.length!==1||negative.length!==1)throw Error(tr('请接入一对正负电源线或一组电池。'));
  sources.push({p:positive[0].p,pins:[positive[0].pins[0],negative[0].pins[0]]});
 }
 if(sources.length!==1)throw Error(tr('请接入一对正负电源线或一组电池。'));
 const source=sources[0];
 source.v=simVoltage(source.p.value);
 if(!Number.isFinite(source.v)||source.v<=0)error(source.p,'无法读取直流电压。');
 const components=parts.filter(c=>c.type!=='wire');
 if(!components.length){
  simNodes(parts,source); // A wire-only short is a useful error even with no load.
  throw Error(tr('请添加负载或选择其他实验。'));
 }
 const sim={parts,components,source,semi:mode==='semi',time:0,events:[],
  dynamic:components.some(c=>simCap(c.type)||c.timer||c.kind)};
 sim.devices=components.filter(c=>c.kind);
 sim.uno=sim.devices.find(c=>c.kind==='UNO');
 sim.hasBjt=sim.devices.some(c=>c.kind==='BJT');
 sim.relays=components.filter(isRelay);
 sim.audio=components.filter(c=>['speaker','buzzer'].includes(c.type));
 sim.leds=components.filter(c=>c.type==='led');
 sim.fast=sim.audio.length>0||components.some(c=>c.type==='microphone');
 sim.timers=components.filter(c=>c.timer);
 sim.baseStep=sim.fast?1/simSampleRate:sim.relays.length?.0005:sim.hasBjt?.001:.005;
 sim.reset=()=>{
  sim.maxStep=sim.baseStep;
  sim.time=0;sim.sampleTime=0;sim.events=[];
  for(const c of sim.leds)c.meanI=c.meanLight=undefined;
  for(const c of components)Object.assign(c,{heat:0,failed:null,chargeV:0,capI:0,closed:!!c.p.bits,
   wiper:.5,region:0,high:false,v:0,i:0,power:0,leak:0});
  for(const c of sim.devices)resetDevice(c);
  sim.size=simNodes(parts,source);
  // Start bypass capacitors on a directly powered regulator at its DC
  // voltage. A time-zero readout should not include an inrush impulse.
  for(const r of sim.devices)if(r.kind==='78xx'&&r.nodes[0]===-1&&r.nodes[1]===-2&&r.nodes[2]>=0){
   for(const c of components)if(simCap(c.type)&&c.nodes[0]===r.nodes[2]&&c.nodes[1]===-2)
    c.chargeV=Math.max(0,Math.min(regulatedVoltage(r),source.v-(sim.semi?2:0)));
  }
  seedOscillator(sim);
  // Bound the timer step by its actual timing network. DC and long
  // experiments keep their larger step. Audio has its own sample clock.
  if(!sim.fast)for(const timer of sim.timers){
   const cap=components.find(c=>simCap(c.type)&&c.nodes.includes(timer.nodes[5]));
   const resistor=components.find(c=>c.type==='resistor'&&c.nodes.includes(timer.nodes[5])&&c.value);
   if(cap&&resistor)sim.maxStep=Math.min(sim.maxStep,Math.max(1/48000,cap.value*resistor.value/30));
  }
  sim.fastFor=0;
  sim.normalStep=sim.maxStep;
  sim.refresh();
 };
 sim.refresh=()=>{
  sim.size=simNodes(parts,source);
  sim.clock=astableClock(sim);
  sim.maxStep=sim.clock?sim.baseStep:sim.normalStep;
  if(sim.fast&&sim.timers.length)for(const c of components)if(simCap(c.type)){
   c.timing=sim.timers.some(({nodes:q})=>q[1]===q[5]&&c.nodes.includes(q[5])&&c.nodes.includes(q[0]));
  }
  if(sim.relays.length)sim.fastFor=.0002;
  simSolve(sim,0);
  // The interpreter requires a delay in every loop, so the number of
  // same-time input reads is bounded by the sketch's instruction count.
  while(sim.uno?.pendingRead){
   runUno(sim.uno,sim.time);
   simSolve(sim,0);
  }
 };
 sim.step=dt=>{
  if(!(dt>0&&Number.isFinite(dt)))throw Error('dt');
  // Average the rendered light separately from current. The nonlinear
  // response would otherwise make short pulses look almost fully on.
  const average=sim.clock?.frequency>60;
  if(average)for(const c of sim.leds)c.meanI=c.meanLight=0;
  let left=dt;
  while(left>1e-12){
   let h=Math.min(left,sim.fastFor>0?.000005:sim.maxStep);
   if(sim.fast)h=Math.min(h,1/simSampleRate-sim.sampleTime);
   if(sim.uno)h=Math.min(h,unoStep(sim.uno,sim.time));
   let edge=null;
   if(sim.clock?.on){
    const {timer,caps,up,down,duration}=sim.clock;
    const phase=timer.high?up:down;
    const until=duration(phase,caps[0].chargeV);
    if(until<=h){
     h=Math.max(1e-12,until);
     edge={timer,high:!timer.high};
    }
   }
   if(sim.dynamic){
    // Back up only discrete Newton regions. History, heat and clocks are
    // committed after convergence, so failed attempts consume no time.
    const retry=sim.hasBjt;
    if(retry)for(const c of components){
     c.lastSeg=c.baseSegment;c.lastSat=c.saturated;c.lastRegion=c.region;c.lastHigh=c.high;
    }
    for(;;){
     try{
      const split=simSolve(sim,h,edge);
      if(!split)break;
      edge=split;h=edge.h;
     }
     catch(err){
      if(!retry||h<1e-10)throw err;
      for(const c of components){
       c.baseSegment=c.lastSeg;c.saturated=c.lastSat;c.region=c.lastRegion;c.high=c.lastHigh;
      }
      h/=4;edge=null;
     }
    }
   }
   if(average)for(const c of sim.leds)if(c.i>0){
    c.meanI+=c.i*h/dt;
    c.meanLight+=ledLight(c.i)*h/dt;
   }
   sim.time+=h;left-=h;sim.fastFor-=h;
   // Relay, PWM and threshold events can split one audio sample into
   // several solves. Only completed sample periods go to the sound card.
   if(sim.fast){
    sim.sampleTime+=h;
    sim.sampleDue=sim.sampleTime>=1/simSampleRate-1e-12;
    if(sim.sampleDue)sim.sampleTime=0;
   }
   let changed=false;
   for(const c of sim.devices)if((!c.failed||c.type==='speaker')&&advanceDevice(c,sim,h))changed=true;
   if(sim.semi&&simHeat(sim,h))changed=true;
   if(edge)edge.timer.high=edge.high;
   if(changed)sim.refresh();
   else if(edge)simSolve(sim,0);
  }
 };
 sim.reset();
 return sim;
}
// Controlled sources may produce nonsymmetric rows. Pivot by magnitude. An isolated island needs one arbitrary reference.
// A zero pivot is the unreferenced common voltage, not a leakage path to ground.
function simLinear(a,n,x){
 for(let k=0;k<n;k++){
  let pick=k;
  for(let j=k+1;j<n;j++)if(Math.abs(a[j][k])>Math.abs(a[pick][k]))pick=j;
  if(pick!==k)[a[pick],a[k]]=[a[k],a[pick]];
  const row=a[k],pivot=row[k];
  if(Math.abs(pivot)<=1e-16){row[k]=1;row[n]=0;continue}
  for(let i=k+1;i<n;i++){
   const other=a[i],factor=other[k]/pivot;
   if(factor===0)continue;
   for(let j=k+1;j<=n;j++)other[j]-=row[j]*factor;
  }
 }
 for(let i=n-1;i>=0;i--){
  let v=a[i][n];
  for(let j=i+1;j<n;j++)v-=a[i][j]*x[j];
  x[i]=v/a[i][i];
  if(!Number.isFinite(x[i]))throw Error(tr('无法求解，请检查接线和参数。'));
 }
 return x;
}
function simSolve(sim,dt,edge=null){
 const {size:n,components,source,semi}=sim;
 const fixed=j=>j===-1?source.v:0;
 if(sim.matrix?.length!==n){
  sim.matrix=Array.from({length:n},()=>new Float64Array(n+1));
  sim.solution=new Float64Array(n);
 }
 const matrix=sim.matrix;
 // Backward Euler uses the previous capacitor voltage as a history source.
 // Zero-time refreshes hold charge during a switch operation.
 const h=dt||1e-9;
 const branches=[];
 // A branch draws g * (sum(terms * V) - offset) from i to j.
 // Omitted terms denote the ordinary two-terminal voltage difference.
 function branch(c,i,j,g,offset=0,terms=null,tag=''){
  if(i===j||!g)return;
  branches.push({c,i,j,g,offset,terms,tag});
  if(terms){
   if(i>=0)matrix[i][n]+=g*offset;
   if(j>=0)matrix[j][n]-=g*offset;
   for(const [k,f] of terms){
    if(i>=0){if(k>=0)matrix[i][k]+=g*f;else matrix[i][n]-=g*f*fixed(k)}
    if(j>=0){if(k>=0)matrix[j][k]-=g*f;else matrix[j][n]+=g*f*fixed(k)}
   }
   return;
  }
  if(i>=0){
   matrix[i][i]+=g;
   if(j>=0)matrix[i][j]-=g;
   matrix[i][n]+=g*(offset+fixed(j));
  }
  if(j>=0){
   matrix[j][j]+=g;
   if(i>=0)matrix[j][i]-=g;
   matrix[j][n]+=g*(fixed(i)-offset);
  }
 }
 for(let pass=0;pass<64;pass++){
  for(const row of matrix)row.fill(0);
  branches.length=0;
  for(const c of components){
   if(c.failed)continue;
   const {type:t,nodes:q,value:r}=c,[a,b,z]=q;
   if(c.kind){stampDevice(c,sim,h,branch);continue}
   if(t==='resistor'&&r)branch(c,a,b,1/r);
   if(t==='trimmer'){
    if(c.wiper>0)branch(c,b,a,1/(r*c.wiper),0,null,'pin2');
    if(c.wiper<1)branch(c,a,z,1/(r*(1-c.wiper)),0,null,'pin3');
   }
   if(simCap(t)){
    // Across an ideal voltage source charge is imposed instantly. Omit the
    // impulse instead of displaying an arbitrary current set by the time step.
    if(a>=0||b>=0){
     // Trapezoidal integration for the astable timing ramp. At a switch
     // the zero-time solve supplies a fresh derivative on the new branch.
     const ramp=dt&&c.timing;
     // Exact exponential companion for an isolated RC interval ending
     // at the next clock edge, including parallel capacitors and leakage.
     const clock=dt&&sim.clock?.on&&sim.clock.caps.includes(c)?sim.clock:null;
     const tau=clock&&(clock.timer.high?clock.up:clock.down).tau;
     const g=tau?r/tau/Math.expm1(h/tau):ramp?2*r/h:r/h;
     branch(c,a,b,g,c.chargeV+(ramp?c.capI/g:0),null,'storage');
    }
    if(semi)branch(c,a,b,1e-6/c.rating.leakM);
   }
   // Forward conduction retains the fixed-drop approximation. Interpolate
   // reverse limits from zero to the test point(s), never into forward bias.
   if(simDiode(t)){
    if(c.region===1)branch(c,a,b,100,r);
    if(c.region<0){
     const {irUa,reverseV}=c.rating;
     if(c.reference.signal&&reverseV===75&&irUa===5){
      // 1N4148 at 25 °C. 25 nA at 20 V and 5 µA at 75 V.
      const g=(5e-6-25e-9)/55;
      if(c.region===-2)branch(c,a,b,g,-20+25e-9/g);
      else branch(c,a,b,25e-9/20);
     }else branch(c,a,b,irUa*1e-6/reverseV);
    }
   }
   if(c.timer){
    branch(c,q[7],q[4],1/5000);
    branch(c,q[4],q[0],1/10000);
    branch(c,q[2],c.high?q[7]:q[0],.1);
    if(!c.high)branch(c,q[6],q[0],.1);
   }
  }
  const x=simLinear(matrix,n,sim.solution);
  const v=i=>i<0?fixed(i):x[i];
  let changed=false;
  for(const c of components){
   if(c.failed)continue;
   const q=c.nodes;
   if(c.kind){if(updateDevice(c,sim,v))changed=true;continue}
   if(simDiode(c.type)){
    const dv=v(q[0])-v(q[1]);
    // Retain the active branch at its zero-current boundary. Otherwise a
    // floating anode alternates between the island reference and the cathode.
    const forward=dv>c.value+1e-9||c.region===1&&dv>=c.value-1e-9;
    const reverse=semi&&(dv< -1e-9||c.region<0&&dv<=1e-9);
    const region=forward?1:reverse?(c.reference.signal&&dv< -20?-2:-1):0;
    if(region!==c.region){c.region=region;changed=true}
   }
   if(c.timer&&!sim.clock){
    const pin=k=>v(q[k-1])-v(q[0]);
    const high=pin(8)<=0||pin(4)<.7?false:pin(2)<pin(5)/2?true:pin(6)>pin(5)?false:c.high;
    c.nextHigh=high;
    c.nextMargin=c.high?pin(6)-pin(5):pin(5)/2-pin(2);
    if(c.high!==high&&(!dt||!sim.fast)){c.high=high;changed=true}
   }
  }
  if(changed)continue;
  // Locate the first 555 threshold crossing within this sample. Retry
  // that interval with the old output before committing charge or heat.
  if(sim.fast&&dt&&!edge&&sim.timers.length){
   let first=null;
   for(const timer of sim.timers)if(!timer.failed&&timer.high!==timer.nextHigh){
    const before=timer.margin,after=timer.nextMargin;
    const fraction=before<0&&after>=0?-before/(after-before):1;
    const when=Math.min(dt,Math.max(1e-10,dt*fraction));
    if(!first||when<first.h)first={timer,high:timer.nextHigh,h:when};
   }
   if(first)return first;
  }
  source.i=0;
  for(const c of components){
   const [a,b,z]=c.nodes;
   if(c.timer)c.margin=c.nextMargin;
   c.v=c.timer?v(z)-v(a):c.type==='trimmer'?v(b)-v(z):v(a)-v(b);
   c.i=c.power=c.leak=0;
   if(c.type==='trimmer')c.wiperV=v(a);
   if(simCap(c.type)&&!c.failed){
    c.capI=0;
    if(semi)c.leak=c.v*1e-6/c.rating.leakM;
    if(dt||a<0&&b<0||a===b)c.chargeV=c.v;
   }
  }
  for(const c of sim.devices){c.ib=0;c.ic=0;c.terminalI=0}
  for(const {c,i,j,g,offset,terms,tag} of branches){
   const dv=v(i)-v(j),current=g*((terms?terms.reduce((sum,[k,f])=>sum+f*v(k),0):dv)-offset);
   source.i+=i===-1?current:j===-1?-current:0;
   if(c.kind){
    if(tag==='ib')c.ib+=current;
    else if(tag==='ic')c.ic+=current;
    else if(tag==='terminal')c.terminalI+=current;
    continue;
   }
   if(!c.timer){
    if(tag==='storage')c.capI=current;
    if(c.type!=='trimmer'||tag==='pin2')c.i+=current;
    else if(c.wiper===0)c.i-=current; // report the intact end, pin 3
    c.power+=dv*current;
   }
  }
  for(const c of sim.devices)measureDevice(c,sim,v,dt);
  for(const c of components)if(c.region<0)c.leak=Math.max(0,-c.i);
  return;
 }
 throw Error(tr('无法求解，请检查接线和参数。'));
}
// Only the limits are from the reference sheets. The stress law and time
// constant are teaching assumptions, including failure under reverse bias.
function simStress(c){
 if(isRelay(c))return {load:(c.i*c.rating.coilOhm/c.rating.coilV)**2,reverse:false,metric:'A'};
 const {watts,volts,maxMa,reverseV}=c.rating;
 const reverse=c.v<0&&(c.type==='electrolytic'||!!reverseV);
 const limit=reverse?(reverseV||1):volts;
 const voltage=limit?(c.v/limit)**2:0;
 const power=watts?Math.max(0,c.power)/watts:0;
 const current=maxMa?(c.type==='transistor'?Math.abs(c.i*1000):Math.max(0,c.i*1000))/maxMa:0;
 const load=Math.max(power,current,voltage);
 return {load,reverse,metric:load===voltage?'V':load===current?'A':'W'};
}
// Normalized first-order thermal model. A brief pulse can cool off. At the
// limit, the component latches open until reset. The time is illustrative.
function simHeat(sim,dt){
 let failed=false;
 for(const c of sim.components){
  if(c.failed)continue;
  if(!isRelay(c)&&!c.rating.watts&&!c.rating.volts&&!c.rating.maxMa)continue;
  const {load,reverse,metric}=simStress(c);
  c.heat+=(load-c.heat)*(-Math.expm1(-dt/4));
  const spike=c.kind==='BJT'&&Math.abs(c.v)>Math.max(c.rating.volts,sim.source.v)&&
   sim.relays.some(k=>Math.abs(k.i)>.0001&&k.v*k.i<0);
  if(c.heat>=1&&load>1||spike){
   c.heat=1;
   if(isRelay(c))c.picked=false;
   c.failed={ref:c.p.ref,time:sim.time,power:c.power,v:c.v,i:c.i,metric:spike?'V':metric,spike,reverse,capacitor:simCap(c.type)};
   sim.events.push(c.failed);
   failed=true;
  }
 }
 return failed;
}
