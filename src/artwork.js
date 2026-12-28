// Local artwork contains data only. Do not parse markup, CSS or executable code.
// Files may override individual profiles. A drawing never stores the artwork kit.
const bundledArtwork=null;
const artworkKey='breadboard-studio.artwork.v1';
let customArtwork=null,artworkActive=false;
function parseArtwork(text){
 const fail=()=>{throw Error('Invalid artwork')};
 if(typeof text!=='string'||text.length>512000)fail();
 const data=JSON.parse(text);
 if(data?.format!=='BreadboardStudioArtwork'||data.version!==1)fail();
 const {profiles,gradients={}}=data;
 const color=v=>typeof v==='string'&&/^#[0-9a-f]{6}$/i.test(v);
 const coordinate=v=>(typeof v==='number'||typeof v==='string'&&/^-?\d*\.?\d+$/.test(v))&&Math.abs(Number(v))<=100;
 const dict=v=>v&&typeof v==='object'&&!Array.isArray(v);
 if(!dict(profiles)||!Object.keys(profiles).length||!dict(gradients))fail();
 for(const [id,info] of Object.entries(gradients)){
  if(!/^\d{1,3}$/.test(id)||!Array.isArray(info)||info.length!==2)fail();
  const [points,stops]=info;
  if(!Array.isArray(points)||points.length!==4||!points.every(coordinate))fail();
  if(!Array.isArray(stops)||!stops.length||stops.length>128)fail();
  for(const pair of stops)if(!Array.isArray(pair)||pair.length!==2||
    !Number.isFinite(pair[0])||pair[0]<0||pair[0]>1||!color(pair[1]))fail();
 }
 for(const [part,layers] of Object.entries(profiles)){
  if(!/^[a-z][A-Za-z0-9]{1,40}$/.test(part)||!Array.isArray(layers)||!layers.length||layers.length>200)fail();
  for(const layer of layers){
   if(!Array.isArray(layer)||![2,5].includes(layer.length))fail();
   const [d,fill,stroke,width,cap]=layer;
   if(typeof d!=='string'||d.length>16000||!/^M[MLCQZHVAST0-9 ,.+-]+$/i.test(d))fail();
   if(fill!==''&&!color(fill)&&!(typeof fill==='string'&&/^@\d{1,3}$/.test(fill)&&Object.hasOwn(gradients,fill.slice(1))))fail();
   if(layer.length===5&&(!color(stroke)||!Number.isFinite(width)||width<0||width>5||![0,1].includes(cap)))fail();
  }
  if(part.startsWith('resistor')&&layers.length<5)fail();
  if(part==='led3'&&layers.length>=27&&!layers.slice(4,26).every(v=>color(v[1])))fail();
 }
 return {profiles,gradients};
}
function setArtwork(data,active=true){
 customArtwork=data;
 artworkActive=!!data&&active;
 profileCache.clear();
 paints.clear();
}
function localArtwork(){
 return artworkActive?customArtwork.profiles:null;
}
const profileCache=new Map();
function ledTint(c,color){
 if(color==='red'||!c.startsWith('#'))return c;
 const parse=s=>s.match(/[0-9a-f]{2}/gi).map(v=>parseInt(v,16));
 const [r,g,b]=parse(c);
 if(Math.abs(r-g)<10&&Math.abs(r-b)<10)return c;
 const base=parse(colorMap[color]),light=clamp((g-29)/226,0,1),shade=clamp(r/237,0,1);
 return '#'+base.map(n=>Math.round((n*(1-light)+255*light)*shade).toString(16).padStart(2,'0')).join('');
}
function primitive([data,fill,stroke,sw,rounded],color='red'){
 const paint=fill.startsWith('@')?grad('v'+fill.slice(1)+(fill==='@10'?color:'')):ledTint(fill,color)||'none';
 return '<path d="'+data+'" fill="'+paint+'"'+(stroke?' stroke="'+stroke+'" stroke-width="'+sw+'"'+(rounded?' stroke-linecap="round"':''):'')+'/>';
}
// Version-one artwork stores flat paths. For known layer layouts, group
// just the movable pieces, keeping the original paint order around pins.
// Unknown layouts stay intact. No live markup goes in the editor cache.
const movingLayers={
 slider2:[15,[12,13]],slider3:[14,[11,14]],
 button2:[7,[2,3]],button3:[10,[4,10]],
 trimmer2:[13,[8,12]],trimmer3:[15,[2,6]],
 relay2:[25,[2,3],[5,6]],relay3:[23,[12,13],[13,14]]
};
// The oblique button's side runs along the lower rim, then up to the
// right and left ends of the cap diameter. Its two edges give the travel
// axis in the artwork's own coordinates. Keep the original tilted cap.
function pressedPlunger(layers,color){
 const [[wall,...finish],...pins]=layers,cap=pins.pop();
 if(wall.replace(/[-\d., ]/g,'')!=='MCCLLZ')return;
 const [foot,r,l]=wall.split('L');
 const coords=s=>(s.match(/-?\d*\.?\d+/g)||[]).map(Number);
 const base=coords(foot),right=coords(r),left=coords(l);
 if(base.length!==14||right.length!==2||left.length!==2)return;
 const axis=scale(plus(minus(base,left),minus(base.slice(-2),right)),.5);
 const travel=scale(axis,.8);
 const side=foot+'L'+plus(right,travel)+'L'+plus(left,travel)+'Z';
 return primitive([side,...finish],color)+pins.map(p=>primitive(p,color)).join('')+
  at(travel,primitive(cap,color));
}
function movingProfile(name,pieces,color,move){
 const layers=pieces.map(layer=>primitive(layer,color));
 for(const [from,to] of movingLayers[name].slice(1).reverse()){
  const original=layers.slice(from,to).join('');
  let alternate;
  if(name==='button3'){
   alternate=pressedPlunger(pieces.slice(from,to),color);
   if(!alternate)continue;
  }
  if(name.startsWith('relay')){
   // Mirror only the free end of the printed arm about the pivot.
   const [d,...paint]=pieces[from];
   const path=d.replace(/(L-?[\d.]+ )(-?[\d.]+)$/,(_,x,y)=>x+round(2-Number(y)));
   alternate=primitive([path,...paint],color);
  }
  layers.splice(from,to-from,move(original,alternate));
 }
 return layers.join('');
}
function customProfile(name,color,move){
 const profiles=localArtwork();
 if(move&&movingLayers[name]?.[0]===profiles[name].length)return movingProfile(name,profiles[name],color,move);
 const key=name+'-'+color;
 if(!profileCache.has(key)){
  const pieces=profiles[name];
  let result='';
  if(name==='led3'&&pieces.length>=27){
   // Interpolate the concentric highlight contours. The rim glint and the
   // darker lower reflection are separate paths and must stay above the lens.
   result=pieces.slice(0,4).map(v=>primitive(v,color)).join('')+
    dot(.216,-.529,.565,grad('spot-'+color))+
    pieces.slice(26).map(v=>primitive(v,color)).join('');
  }else if(name==='led2')result=pieces.slice(0,6).map(v=>primitive(v,color)).join('');
  else result=pieces.map(part=>primitive(part,color)).join('');
  profileCache.set(key,result);
 }
 return profileCache.get(key);
}
function customPaints(){
 const profiles=localArtwork(),profileGradients=customArtwork.gradients;
  for(const [key,[points,colors]] of Object.entries(profileGradients)){
   const [x1,y1,x2,y2]=points;
   for(const color of key==='10'?Object.keys(colorMap):['red']){
    const id='v'+key+(key==='10'?color:'');
    paints.set(id,'<linearGradient gradientUnits="userSpaceOnUse" id="bb-'+id+'" x1="'+x1+'" y1="'+y1+'" x2="'+x2+'" y2="'+y2+'">'+
     colors.map(([t,c])=>'<stop offset="'+t+'" stop-color="'+ledTint(c,color)+'"/>').join('')+'</linearGradient>');
   }
  }
 if(profiles.led3?.length>=27)  for(const color of Object.keys(colorMap)){
   const stops=profiles.led3.slice(4,26).reverse().map((part,i)=>
    '<stop offset="'+round(.176+.824*i/21)+'" stop-color="'+ledTint(part[1],color)+'"/>');
   paints.set('spot-'+color,'<radialGradient id="bb-spot-'+color+'">'+stops.join('')+'</radialGradient>');
  }
}
function customResistor(value,old){
 const profiles=localArtwork();
 const template=profiles[old?'resistor2':'resistor3'],code=resistCode(value);
 let s=primitive(template[0]);
 if(code?.length===1)s+=box(-.106,-.299,.212,.598,ink);
 if(code?.length===3){
  for(let i=0;i<3;i++){
   const col=(old?{0:'#0e0f0e',1:'#873c48',2:'#ee2329',4:'#ece028',7:'#9e5eb5'}:{0:'#100f0d',1:'#933740',2:'#ed1d24',3:'#f68b11'})[code[i]]||bands[code[i]];
   s+=primitive([template[1+i][0],col]);
  }
  if(!old)for(const stripe of template.slice(4,-1))s+=primitive(stripe);
 }
 return s+primitive(template.at(-1));
}
