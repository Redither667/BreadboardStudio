const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const source=['locale','model','boards','artwork','profiles','render','more','kit130','batteries','panels'].map(
 file=>fs.readFileSync(path.join(__dirname,'../src/'+file+'.js'),'utf8')).join('\n');
const {blank,readProject,makePart,contacts,partArt,svgText,workspace,freshBoard,createBoard,slide,
 moreParts,bookModels,preset,types,bodyOffset,center,plus}=Function(source+
 '\nreturn {blank,readProject,makePart,contacts,partArt,svgText,workspace,freshBoard,createBoard,slide,moreParts,bookModels,preset,types,bodyOffset,center,plus}')();
const check=d=>assert.deepEqual(readProject(JSON.parse(JSON.stringify(d))),d);
const count={opto:4,hall:3,encoder:3,latch:6,header:4,dipswitch:8,lightbar:8,toggle:3,pushbutton:6};
assert.equal(moreParts.length,13);
for(const t of moreParts){
 const d=blank();
 const a=[4,5],b=types[t][3]?[7,5]:null;
 const p=makePart(d,t,a,b);
 d.items=[p];
 const pins=contacts(p);
 assert.equal(pins.length,count[t]||2);
 assert.equal(new Set(pins.map(h=>h.join())).size,pins.length);
 check(d);
 const v2=workspace(d);
 check(v2);
 assert.deepEqual(contacts(v2.items[0]),pins);
 assert.notEqual(partArt({...d,ed:2},p),partArt(d,p));
 for(const ed of [2,3])for(const view of ['board','parts','xray']){
  for(const scene of [d,v2]){
   const svg=svgText({...scene,ed,view});
   assert(!/NaN|undefined|Infinity|<script|<image/.test(svg),t);
   for(const m of svg.matchAll(/url\(#([\w-]+)\)/g))assert(svg.includes('id="'+m[1]+'"'),m[1]);
  }
 }
 for(const rot of [1,2,3])assert.equal(contacts({...p,rot}).length,pins.length);
}
const d=blank(),make=(t,opts)=>makePart(d,t,[4,3],null,opts);
const reject=(type,props)=>assert.throws(()=>readProject({...d,items:[make(type,props)]}));
assert.deepEqual(contacts(make('opto')),[[4,3],[4,4],[8,4],[8,3]]);
for(const t of ['hall','encoder'])assert.deepEqual(contacts(make(t,{rot:1})),[[2,3],[3,3],[4,3]]);
assert.deepEqual(contacts(make('latch')),[[4,3],[4,5],[4,8],[7,8],[7,5],[7,3]]);
assert.deepEqual(contacts(make('dipswitch',{count:8})).at(-1),[7,10]);
for(const [type,props] of [['dipswitch',{bits:16}],['dipswitch',{bits:-1}],['dipswitch',{count:5}],
 ['header',{socket:'false'}],['header',{count:0}],['header',{count:100000}],
 ['chip',{wide:'1'}],['toggle',{bits:2}],['pushbutton',{bits:.2}]])reject(type,props);
for(const type of ['dipswitch','pushbutton','toggle']){
 const p=make(type);
 assert.notEqual(partArt(d,p),partArt(d,{...p,bits:1}));
}
for(const [t,specs] of Object.entries(bookModels))for(const [model,n] of specs){
 const p=make(t,preset(t,model));
 assert.equal(p.value,model);check({...d,items:[p]});
 if(n){
  const pins=contacts(p);
  assert.equal(pins.length,n);assert.deepEqual(pins.at(-1),[n===24?10:7,3]);
 }
}
const legacy=make('chip',{value:'4067B',count:24});
assert.deepEqual(contacts(readProject({...d,items:[legacy]}).items[0]).at(-1),[7,3]);
for(const t of ['microphone','reed','battery','buzzer']){
 const two=freshBoard('core');createBoard(two,'core',19,0);
 const p=makePart(two,t,[12.5,4],[20.5,4]);two.items=[p];
 if(['microphone','reed'].includes(t)){assert.throws(()=>readProject(two));continue}
 check(two);
 const next=slide(two,2,[3,1],false);check(next);
 assert.deepEqual(next.items[0].a,p.a);
 assert.deepEqual(next.items[0].b,[23.5,5]);
 const anchor=d=>plus(center(d,d.items[0]),bodyOffset(d,d.items[0]));
 assert.deepEqual(anchor(next),anchor(two));
}
console.log('OK 13 More Electronics parts, 52 presets, package validation, legacy pitch and cross-board leads');
