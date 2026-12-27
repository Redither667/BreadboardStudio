// Compare electrical connections, independent of where we placed the parts.
// Pin numbers here are in contacts() order. For the DPDT relay that means
// alternating left/right from top to bottom. For the trimmer, 1 is the wiper.
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const source=['locale','model','boards','artwork','profiles','render','more','panels','experiments']
 .map(f=>fs.readFileSync(path.join(__dirname,'../src',f+'.js'),'utf8')).join('\n');
const {bookExamples,workspace,socket,contacts,readProject,svgText,supplyPins,origin,plus}=
 Function(source+'\nreturn {bookExamples,workspace,socket,contacts,readProject,svgText,supplyPins,origin,plus}')();
const schematics={
 delay:{
  voltage:'9VDC',values:{K1:'DPDT 9V',D1:'LED',R1:'470',S1:'SPDT',R2:'1K',VR1:'10K',Q1:'2N3904',C1:'1000μF'},
  // Fig. 10-22. Q1: C B E. D1 and C1: positive, negative.
  nets:['+ K1.5 S1.1','- R1.2 K1.8 C1.2','D1.1 K1.1','D1.2 R1.1',
    'S1.2 Q1.1 R2.1','R2.2 VR1.1','VR1.3 Q1.2 C1.1','Q1.3 K1.7',
    'K1.2','K1.3','K1.4','K1.6','VR1.2','S1.3']
 },
 'light-sound':{
  voltage:'5VDC',values:{U1:'555',R1:'10K',R2:'33K',C1:'0.01μF',Q1:'PT334-6C',R3:'3.3K',C2:'10μF',R4:'100',LS1:'50Ω'},
  // Fig. 3-2. Q1: collector, emitter. DIP pin numbers run counterclockwise.
  nets:['+ U1.4 U1.8 R1.1 Q1.1','- U1.1 C1.2 R3.2 R4.2',
    'U1.7 R1.2 R2.1','U1.2 U1.6 R2.2 C1.1','U1.5 Q1.2 R3.1','U1.3 C2.1','C2.2 LS1.1','LS1.2 R4.1']
 }
};
function connections(d){
 const used=new Set(),strips=new Map();
 const pin=h=>{
  const {m,bus}=socket(d,h);
  assert(!used.has(h.join()),'Duplicate contact at '+h);
  used.add(h.join());
  const id=m.id+':'+bus;
  if(!strips.has(id))strips.set(id,new Set());
  return strips.get(id);
 };
 for(const m of d.boards)for(const [x,y,pos] of supplyPins(m))pin(plus(origin(m),[x,y])).add(pos?'+':'-');
 for(const p of d.items){
  const buses=contacts(p).map(pin);
  if(p.type==='wire'){
   const [a,b]=buses;
   assert.notEqual(a,b,'Redundant jumper '+p.ref);
   for(const end of b)a.add(end);
   for(const [id,strip] of strips)if(strip===b)strips.set(id,a);
  }else buses.forEach((s,i)=>s.add(p.ref+'.'+(i+1)));
 }
 return [...new Set(strips.values())].map(s=>[...s].sort().join(' ')).sort();
}
assert.equal(bookExamples.length,2);
for(const {id,create} of bookExamples){
 const d=create(),expected=schematics[id];
 assert.equal(d.voltage,expected.voltage);assert(d.power);
 assert.deepEqual(Object.fromEntries(d.items.filter(p=>p.type!=='wire').map(p=>[p.ref,p.value])),expected.values);
 assert.deepEqual(readProject(JSON.parse(JSON.stringify(d))),d);
 const svg=fs.readFileSync(path.join(__dirname,'../docs/examples',id+'.svg'),'utf8');
 assert.equal(svg,svgText(d,true,'',24));
 assert(svg.includes('breadboard-project')&&!/NaN|undefined|<image|<script|base64,/.test(svg));
 const nets=expected.nets.map(n=>n.split(' ').sort().join(' ')).sort();
 for(const ed of [2,3])for(const rails of [1,2]){
  const s={...d,ed,rails},converted=readProject(workspace(readProject(s)));
  assert.deepEqual(connections(converted),nets,id+' in edition '+ed+' with '+rails+' rails');
  for(const view of ['board','xray','parts']){
   const drawing=svgText({...s,view});
   assert(!/NaN|undefined|Infinity/.test(drawing));
   for(const m of drawing.matchAll(/(?:href="#|url\(#)([\w-]+)/g))assert(drawing.includes('id="'+m[1]+'"'));
  }
 }
 console.log('OK',id,'values,',nets.length,'net groups (including unused pins), both editions and rail layouts, SVG and project');
}
