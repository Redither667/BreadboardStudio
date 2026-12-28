const fs=require('node:fs');
const path=require('node:path');
const assert=require('node:assert/strict');
const dir=path.join(__dirname,'../src');
const source=['locale','model','boards','artwork','profiles','render','more','kit130','batteries','panels'].map(file=>fs.readFileSync(path.join(dir,file+'.js'),'utf8')).join('\n');
const {sample,project,unproject,holes,nearest,pinName,contacts,readProject,svgText,resistCode,art,types,makePart,leadParts}=
 Function(source+'\nreturn {sample,project,unproject,holes,nearest,pinName,contacts,readProject,svgText,resistCode,art,types,makePart,leadParts}')();
let tests=0;
for(let i=0;i<4;i++){
 const d=sample(i),base=JSON.stringify(d.items);
 const used=new Set();
 for(const part of d.items){
  for(const pin of contacts(part)){
   assert(!used.has(pinName(pin)),part.ref+' shares '+pinName(pin));
   used.add(pinName(pin));
  }
 }
 for(const rails of [1,2])for(const ed of [2,3])for(const view of ['board','xray','parts']){
  Object.assign(d,{rails,ed,view});
  assert.equal(holes(d).length,d.rows*10+(d.rows-Math.floor(d.rows/6))*2*rails);
  for(const pin of holes(d)){
   assert.deepEqual(unproject(d,project(d,pin)),pin);
   assert.deepEqual(nearest(d,project(d,pin)),pin);
  }
  const reloaded=readProject(JSON.parse(JSON.stringify(d)));
  assert.deepEqual(reloaded,d);
  const str=svgText(d,true);
  assert.ok(!/NaN|undefined|Infinity|<image|<script/.test(str));
  assert.equal(JSON.stringify(d.items),base);
  const ids=[...str.matchAll(/ id="([^"]+)"/g)].map(m=>m[1]);
  assert.equal(new Set(ids).size,ids.length);
  for(const m of str.matchAll(/(?:href="#|url\(#)([\w-]+)/g))assert.ok(ids.includes(m[1]));
  if(view==='board')assert.equal((str.match(/<use /g)||[]).length,holes(d).length);
  tests++;
 }
}
for(const type of Object.keys(types)){
 const d=sample(0);
 const p=makePart(d,type,type==='trimmer'?[0,1]:type==='chip'||type==='relay'?[4,1]:[0,2],leadParts.includes(type)?[4,4]:null);
 d.items=[p];
 for(const ed of [2,3]){
  d.ed=ed;
  assert.deepEqual(readProject(d),d);
  assert.ok(!/NaN|undefined|Infinity/.test(art(d)));
 }
}
for(const [r,code] of [['470Ω',[4,7,1]],['4.7K',[4,7,2]],['1 MΩ',[1,0,5]],['4k7',[4,7,2]],['0',[0]],['10',[1,0,0]],['3.3',[3,3,10]],['1.11K',null],['unknown',null]])assert.deepEqual(resistCode(r),code);
for(const change of [{rows:1},{ed:4},{rails:-1},{items:[{type:'bogus'}]},{items:[{...sample(1).items.find(p=>p.type==='wire'),a:[-3,5]}]}])assert.throws(()=>readProject({...sample(0),...change}));
console.log('OK',tests,'board combinations,',Object.keys(types).length,'tools, pin projection, resistor codes and import validation');
const {microfarads,packageSize}=Function(source+'\nreturn {microfarads,packageSize}')();
for(const [s,val] of [['0.01 μF',.01],['10 nF',.01],['100000pF',.1],['.47µF',.47],['10u',10],['4u7',4.7],['10微法',10],['0.1mF',100],['1e-4F',100],['100',100],['C2',null]])assert.equal(microfarads(s),val,s);
for(const [type,values] of [['ceramic',['10nF','0.1μF','470nF']],['electrolytic',['10uF','100µF','470μF']]]){
 for(const [i,value] of values.entries()){
  const p={type,value};
  assert.equal(packageSize(p),'SML'[i]);
  for(const pack of ['S','M','L'])assert.equal(packageSize({...p,pack}),pack);
 }
}
console.log('OK capacitor size defaults and overrides');
const {mounting,partArt,bodyOffset,movableBody,profile}=Function(source+'\nreturn {mounting,partArt,bodyOffset,movableBody,profile}')();
let paired=0;
for(const type of ['electrolytic','ceramic','led'])for(const pack of ['S','M','L'])for(const length of [1,2,3,4,6])for(const side of [1,-1]){
 const d=sample(0),p=makePart(d,type,[0,0],[0,length],{pack,side});
 const [old,newer]=[2,3].map(ed=>mounting({...d,ed},p));
 if(type!=='led')assert.equal(old.bent,newer.bent);
 for(const [ed,m] of [[2,old],[3,newer]]){
  const shape=partArt({...d,ed},p);
  assert.equal(Math.sign(m.body[1]),m.bent?side:0);
  if(length===1)assert(m.bent);
  if(type==='led'&&ed===2&&length===2)assert.equal(m.bent,false);
  if(type==='electrolytic'&&pack==='S'&&length===1)assert(Math.abs(m.body[1])<1.2);
  if(type==='led'&&length===1)assert(Math.abs(m.body[1])<(ed===2?1.1:1.55));
  assert.ok(shape.includes(m.leads));
  for(const sign of [-1,1])assert.ok(shape.includes('M'+(length*sign/2)+',0'));
  assert.ok(mounting({...d,ed},{...p,mount:'bend'}).bent);
 }
 paired++;
}
console.log('OK',paired,'paired lead layouts for LED, ceramic and polarized capacitors');
for(const count of [4,6,8,10,12,14,16,18,20,22,24,28]){
 const d=sample(0),p=makePart(d,'chip',[4,1],null,{count,value:count===16?'4026B':'555'});
 d.items=[p];const pins=contacts(p);
 assert.equal(p.notch,'shallow');
 delete p.notch;
 assert.equal(readProject(d).items[0].notch,'shallow');
 assert.ok(partArt(d,p).includes(profile('notch3')));
 for(const notch of ['deep','shallow']){
  p.notch=notch;
  for(const ed of [2,3]){
   d.ed=ed;assert.deepEqual(readProject(d),d);
   assert.deepEqual(contacts(p),pins);
   const image=partArt(d,p);
   if(ed===3)assert(image.includes(profile(notch==='deep'?'notchDeep3':'notch3')));
   assert.notEqual(image,partArt(d,{...p,notch:notch==='deep'?'shallow':'deep'}));
  }
 }
 p.notch='unknown';assert.throws(()=>readProject(d));
}
console.log('OK per-chip shallow/deep notches, 12 pin counts and legacy projects');
let moved=0;
for(const type of Object.keys(types)){
 const d=sample(0),p=makePart(d,type,[2,5],leadParts.includes(type)?[2,7]:null);
 if(!movableBody(p))continue;
 d.items=[p];
 const pins=contacts(p);
 for(const body of [[-2.42,.66],[1.44,-.52],[0,0]]){
  for(const ed of [2,3]){
   d.ed=ed;
   const original=partArt(d,p);
   p.body=body;
   const saved=readProject(JSON.parse(JSON.stringify(d))).items[0];
   assert.deepEqual(contacts(saved),pins);
   assert.deepEqual(bodyOffset(d,saved),body);
   const drawn=partArt(d,saved);
   if(body[0])assert.notEqual(original,drawn);
   assert(!/NaN|Infinity|undefined/.test(drawn));
   if(type==='transistor'){
    for(let i=0;i<3;i++)assert(drawn.includes('M0,'+i+' L'));
    if(ed===3)assert(drawn.includes(profile(body[0]>0?'transistorRight3':'transistorLeft3')));
   }
   delete p.body;
   moved++;
  }
 }
 for(const body of [[1],[0,Infinity],['power','probe','touch','battery','aaHolder'].includes(type)?[400,20]:[75,20]])assert.throws(()=>readProject({...d,items:[{...p,body}]}));
}
console.log('OK',moved,'independently positioned component bodies, saved contacts and orientation');
const {parseArtwork,asLanguage}=Function(source+'\nreturn {parseArtwork,asLanguage}')();
for(const [input,expected] of [['en-GB','en'],['zh-Hans','zh-CN'],['zh-Hant','zh-TW'],['zh-HK','zh-TW'],['zh-SG','zh-CN'],['es',null]]){
 assert.equal(asLanguage(input),expected);
}
const pack={format:'BreadboardStudioArtwork',version:1,profiles:{button2:[['M0 0L1 1','#102030']]}};
assert.ok(parseArtwork(JSON.stringify(pack)));
for(const invalid of [
 ['M0 0" onload="x','#abcabc'],['M0 0','url(https://invalid)'],['M0 0','@77'],
 ['M0 0','#abcabc','#121212','1" onload="x',0]
])assert.throws(()=>parseArtwork(JSON.stringify({...pack,profiles:{button2:[invalid]}})));
const html=fs.readFileSync(path.join(dir,'../docs/index.html'),'utf8');
assert.ok(html.includes('const bundledArtwork=null;'));
assert.ok(!html.includes('src="http'));
console.log('OK language fallback, artwork validation and standalone public build');
