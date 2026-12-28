// Deterministic teaching simulator. Ratings use leakM (MΩ), maxMa (mA)
// and irUa (µA). Voltages, currents, powers and time in the solver are SI.
// Simulation never mutates the drawing. Connections come from copper, not SVG geometry.
const simCap=t=>t==='ceramic'||t==='electrolytic';
const simDiode=t=>['diode','signal','led'].includes(t);
const simSwitch=t=>['button','reed','toggle','slider'].includes(t);
function simulationExample(key){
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
function makeSimulation(drawing,mode='ideal',overrides=new Map()){
 const d=workspace(drawing),positive=[],negative=[],sources=[],parts=[],unsupported=[];
 const error=(p,msg)=>{throw Error(p.ref+' · '+tr(msg))};
 for(const p of d.items){
  const type=p.type;
  if(['text','header','probe'].includes(type))continue;
  const pins=contacts(p).map(h=>{
   const {m,bus}=socket(d,h);
   if(m.kind==='uno'&&!unsupported.includes('Arduino Uno'))unsupported.push('Arduino Uno');
   return m.id+':'+bus;
  });
  if(type==='power'){
   if(!pins.length)error(p,'电源线未接入插孔。');
   (p.polarity==='+'?positive:negative).push({p,pins});continue;
  }
  if(isBattery(p)){sources.push({p,pins});continue}
  const timer=type==='chip'&&p.count===8&&/^(NE|LM|TLC|ICM)?7?555P?$/i.test(p.value.trim());
  if(!timer&&!simSwitch(type)&&!simCap(type)&&!simDiode(type)&&!['wire','resistor','trimmer'].includes(type)){
   unsupported.push(p.ref+' '+(p.value||tr(types[type][0])));continue;
  }
  const value=simPartValue(p);
  if(!Number.isFinite(value)||type==='trimmer'&&value<=0||simCap(type)&&!value)error(p,'无法读取元件参数。');
  const custom=overrides.get(p.id)??p.sim??{};
  const reference=simReference(p,custom),rating={...reference.defaults,...custom};
  parts.push({p,pins,type,value:mode==='semi'&&rating.vf?rating.vf:value,rating,reference,custom,timer});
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
  dynamic:components.some(c=>simCap(c.type)||c.timer)};
 sim.reset=()=>{
  sim.time=0;sim.events=[];
  for(const c of components)Object.assign(c,{heat:0,failed:null,chargeV:0,closed:!!c.p.bits,
   wiper:.5,region:0,high:false,v:0,i:0,power:0,leak:0});
  sim.refresh();
 };
 sim.refresh=()=>{
  sim.size=simNodes(parts,source);
  simSolve(sim,0);
 };
 sim.step=dt=>{
  if(sim.dynamic)simSolve(sim,dt);
  sim.time+=dt;
  if(sim.semi&&simHeat(sim,dt))simSolve(sim,0);
 };
 sim.reset();
 return sim;
}
// Symmetric nodal equations. An isolated island needs one arbitrary reference.
// A zero pivot is the unreferenced common voltage, not a leakage path to ground.
function simLinear(a,n){
 for(let k=0;k<n;k++){
  const row=a[k],pivot=row[k];
  if(pivot<=1e-16){row[k]=1;row[n]=0;continue}
  for(let i=k+1;i<n;i++){
   const other=a[i],factor=other[k]/pivot;
   if(factor===0)continue;
   for(let j=k+1;j<=n;j++)other[j]-=row[j]*factor;
  }
 }
 const x=new Float64Array(n);
 for(let i=n-1;i>=0;i--){
  let v=a[i][n];
  for(let j=i+1;j<n;j++)v-=a[i][j]*x[j];
  x[i]=v/a[i][i];
  if(!Number.isFinite(x[i]))throw Error(tr('无法求解，请检查接线和参数。'));
 }
 return x;
}
function simSolve(sim,dt){
 const {size:n,components,source,semi}=sim;
 const fixed=j=>j===-1?source.v:0;
 const matrix=Array.from({length:n},()=>new Float64Array(n+1));
 // Backward Euler uses the previous capacitor voltage as a history source.
 // Zero-time refreshes hold charge during a switch operation.
 const h=dt||1e-9;
 const branches=[];
 function branch(c,i,j,g,offset=0){
  if(i===j||!g)return;
  branches.push({c,i,j,g,offset});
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
 for(let pass=0;pass<40;pass++){
  for(const row of matrix)row.fill(0);
  branches.length=0;
  for(const c of components){
   if(c.failed)continue;
   const {type:t,nodes:q,value:r}=c,[a,b,z]=q;
   if(t==='resistor'&&r)branch(c,a,b,1/r);
   if(t==='trimmer'){
    branch(c,b,a,1/(r*c.wiper));
    branch(c,a,z,1/(r*(1-c.wiper)));
   }
   if(simCap(t)){
    // Across an ideal voltage source charge is imposed instantly. Omit the
    // impulse instead of displaying an arbitrary current set by the time step.
    if(a>=0||b>=0)branch(c,a,b,r/h,c.chargeV);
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
  const x=simLinear(matrix,n);
  const v=i=>i<0?fixed(i):x[i];
  let changed=false;
  for(const c of components){
   if(c.failed)continue;
   const q=c.nodes;
   if(simDiode(c.type)){
    const dv=v(q[0])-v(q[1]);
    // Retain the active branch at its zero-current boundary. Otherwise a
    // floating anode alternates between the island reference and the cathode.
    const forward=dv>c.value+1e-9||c.region===1&&dv>=c.value-1e-9;
    const reverse=semi&&(dv< -1e-9||c.region<0&&dv<=1e-9);
    const region=forward?1:reverse?(c.reference.signal&&dv< -20?-2:-1):0;
    if(region!==c.region){c.region=region;changed=true}
   }
   if(c.timer){
    const pin=k=>v(q[k-1])-v(q[0]);
    const high=pin(8)<=0||pin(4)<.7?false:pin(2)<pin(5)/2?true:pin(6)>pin(5)?false:c.high;
    if(c.high!==high){c.high=high;changed=true}
   }
  }
  if(changed)continue;
  source.i=0;
  for(const c of components){
   const [a,b,z]=c.nodes;
   c.v=c.timer?v(z)-v(a):c.type==='trimmer'?v(b)-v(z):v(a)-v(b);
   c.i=c.power=c.leak=0;
   if(simCap(c.type)&&!c.failed){
    if(semi)c.leak=c.v*1e-6/c.rating.leakM;
    if(dt||a<0&&b<0||a===b)c.chargeV=c.v;
   }
  }
  for(const {c,i,j,g,offset} of branches){
   const dv=v(i)-v(j),current=g*(dv-offset);
   source.i+=i===-1?current:j===-1?-current:0;
   if(!c.timer){
    if(c.type!=='trimmer'||i===c.nodes[1])c.i+=current;
    c.power+=dv*current;
   }
  }
  for(const c of components)if(c.region<0)c.leak=Math.max(0,-c.i);
  return;
 }
 throw Error(tr('无法求解，请检查接线和参数。'));
}
// Only the limits are from the reference sheets. The stress law and time
// constant are teaching assumptions, including failure under reverse bias.
function simStress(c){
 const {watts,volts,maxMa,reverseV}=c.rating;
 const reverse=c.v<0&&(c.type==='electrolytic'||!!reverseV);
 const limit=reverse?(reverseV||1):volts;
 const voltage=limit?(c.v/limit)**2:0;
 const power=watts?Math.max(0,c.power)/watts:0;
 const current=maxMa?Math.max(0,c.i*1000)/maxMa:0;
 const load=Math.max(power,current,voltage);
 return {load,reverse,metric:load===voltage?'V':load===current?'A':'W'};
}
// Normalized first-order thermal model. A brief pulse can cool off. At the
// limit, the component latches open until reset. The time is illustrative.
function simHeat(sim,dt){
 let failed=false;
 for(const c of sim.components){
  if(c.failed)continue;
  if(!c.rating.watts&&!c.rating.volts&&!c.rating.maxMa)continue;
  const {load,reverse,metric}=simStress(c);
  c.heat+=(load-c.heat)*(-Math.expm1(-dt/4));
  if(c.heat>=1&&load>1){
   c.heat=1;
   c.failed={ref:c.p.ref,time:sim.time,power:c.power,v:c.v,i:c.i,metric,reverse,capacitor:simCap(c.type)};
   sim.events.push(c.failed);
   failed=true;
  }
 }
 return failed;
}
