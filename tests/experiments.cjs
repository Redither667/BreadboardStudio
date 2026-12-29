// Compare electrical connections, independent of where we placed the parts.
// Pin numbers here are in contacts() order. For the DPDT relay that means
// alternating left/right from top to bottom. For the trimmer, 1 is the wiper.
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const source=['locale','model','boards','artwork','profiles','render','more','kit130','batteries','panels','experiments']
 .map(f=>fs.readFileSync(path.join(__dirname,'../src',f+'.js'),'utf8')).join('\n');
const {bookExamples,workspace,socket,contacts,readProject,svgText,rotateBoard}=
 Function(source+'\nreturn {bookExamples,workspace,socket,contacts,readProject,svgText,rotateBoard}')();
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
 },
 amplifier:{
  voltage:'9VDC',values:{MIC1:'ECM',R1:'4.7K',R2:'68K',R3:'68K',C1:'0.68μF',U1:'LM741',
   R4:'100K',R5:'10K',C2:'10μF',C3:'10μF',VR1:'10K',U2:'LM386',R6:'100',C4:'0.047μF',
   R7:'22',C5:'330μF',LS1:'50Ω'},
  // Fig. 12-2. MIC1 and C5 use positive pin 1. U1.1/5/8 and U2.1/7/8 float.
  nets:['+ R1.1 R2.1 U1.7 U2.6','- MIC1.2 R3.2 U1.4 C2.2 VR1.3 U2.2 U2.4 R7.2 LS1.2',
   'MIC1.1 R1.2 C1.1','C1.2 R2.2 R3.1 U1.3','U1.2 R4.1 R5.1','R5.2 C2.1',
   'U1.6 R4.2 C3.1','C3.2 VR1.2','VR1.1 U2.3','U2.5 R6.1 C4.1','C4.2 R7.1',
   'R6.2 C5.1','C5.2 LS1.1','U1.1','U1.5','U1.8','U2.1','U2.7','U2.8']
 },
 dice:{
  voltage:'9VDC',values:{U1:'LM7805',C1:'0.47μF',C2:'0.1μF',C3:'100μF',C4:'0.1μF',S1:'',S2:'',
   U2:'555',R1:'10K',R2:'10K',C5:'0.01μF',C6:'0.01μF',U3:'74HC393',U4:'74HC08',U5:'74HC27',U6:'74HC32',
   ...Object.fromEntries(Array.from({length:14},(_,i)=>['D'+(i+1),'LED'])),
   R3:'1K',R4:'470',R5:'470',R6:'470',R7:'1K',R8:'470',R9:'470',R10:'470'},
  // Fig. 23-15. Both active-high resets, both NORs, the cascade,
  // all four strings per die and the unused gate inputs are checked.
  nets:['+ U1.1 C1.1','U1.3 C2.1 C4.1 S1.1 U2.4 R1.1 U3.14 U4.14 U5.14 U6.14',
   '- U1.2 C1.2 C2.2 C3.2 C4.2 U2.1 C5.2 C6.2 U3.7 U4.4 U4.5 U4.7 U4.9 U4.10 U5.1 U5.2 U5.7 U5.13 U6.7 R3.2 R4.2 R5.2 R6.2 R7.2 R8.2 R9.2 R10.2',
   'S1.2 U2.8','S2.1 C3.1','S2.2 U2.2 U2.6 R2.2 C5.1','U2.7 R1.2 R2.1','U2.5 C6.1','U2.3 U3.1',
   'U3.2 U4.3','U3.3 U5.5 D4.1','U3.4 U4.2 U5.4 U6.5','U3.5 U3.13 U4.1 U5.3 U6.2',
   'U3.12 U4.11','U3.11 U5.9 D11.1','U3.10 U4.12 U5.10 U6.9','U3.9 U4.13 U5.11 U6.12',
   'U3.6','U3.8','U4.6','U4.8','U5.12',
   'U5.6 U6.1 D3.1','U6.3 U6.4 D1.1','U6.6 D2.1','D1.2 D7.1','D2.2 D6.1','D3.2 D5.1',
   'D4.2 R3.1','D5.2 R4.1','D6.2 R5.1','D7.2 R6.1',
   'U5.8 U6.13 D10.1','U6.11 U6.10 D8.1','U6.8 D9.1','D8.2 D14.1','D9.2 D13.1','D10.2 D12.1',
   'D11.2 R7.1','D12.2 R8.1','D13.2 R9.1','D14.2 R10.1']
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
 for(const p of d.items){
  const buses=contacts(p).map(pin);
  if(p.type==='power')buses[0].add(p.polarity);
  else if(p.type==='wire'){
   const [a,b]=buses;
   assert.notEqual(a,b,'Redundant jumper '+p.ref);
   for(const end of b)a.add(end);
   for(const [id,strip] of strips)if(strip===b)strips.set(id,a);
  }else buses.forEach((s,i)=>s.add(p.ref+'.'+(i+1)));
 }
 return [...new Set(strips.values())].map(s=>[...s].sort().join(' ')).sort();
}
assert.deepEqual(bookExamples.map(e=>e.id),Object.keys(schematics));
for(const {id,create} of bookExamples){
 const d=create(),expected=schematics[id];
 assert.deepEqual(d.items.filter(p=>p.type==='power').map(p=>[p.polarity,p.value]),[['+',expected.voltage],['-','']]);
 if(id==='amplifier'){
  assert.deepEqual(d.items.filter(p=>p.type==='electrolytic').map(p=>p.ref),['C5']);
  assert.deepEqual(d.items.filter(p=>p.type==='ceramic').map(p=>p.ref),['C1','C2','C3','C4']);
  assert.deepEqual(d.items.filter(p=>p.type==='chip').map(p=>p.count),[8,8]);
 }
 assert.deepEqual(Object.fromEntries(d.items.filter(p=>!['wire','power','text'].includes(p.type)).map(p=>[p.ref,p.value])),expected.values);
 assert.deepEqual(readProject(JSON.parse(JSON.stringify(d))),d);
 const svg=fs.readFileSync(path.join(__dirname,'../docs/examples',id+'.svg'),'utf8');
 assert.equal(svg,svgText(d,true,'',24));
 assert(svg.includes('breadboard-project')&&!/NaN|undefined|<image|<script|base64,/.test(svg));
 const nets=expected.nets.map(n=>n.split(' ').sort().join(' ')).sort();
 for(const ed of [2,3])for(const rails of d.boards?[d.rails]:[1,2]){
  const s={...d,ed,rails},converted=readProject(workspace(readProject(s)));
  for(let rotation=0;rotation<4;rotation++){
   const turned=rotateBoard(converted,1,rotation);
   assert.deepEqual(connections(readProject(turned)),nets,id+' in edition '+ed+' with '+rails+' rails, rotation '+rotation);
  }
  for(const view of ['board','xray','parts']){
   const drawing=svgText({...s,view});
   assert(!/NaN|undefined|Infinity/.test(drawing));
   for(const m of drawing.matchAll(/(?:href="#|url\(#)([\w-]+)/g))assert(drawing.includes('id="'+m[1]+'"'));
  }
 }
 console.log('OK',id,'values,',nets.length,'net groups (including unused pins), both editions, rotations, SVG and project');
}
