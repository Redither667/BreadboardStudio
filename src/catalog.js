// Standalone visual check for both sets of component shapes.
function componentCatalog(){
 const rows=[
  [['wire',{color:'green'}],['resistor',{value:'4.7K'}],['led',{color:'red'}],['diode'],['signal'],['ceramic',{pack:'S'}],['ceramic',{pack:'M'}],['ceramic',{pack:'L'}],['electrolytic',{pack:'S'}],['electrolytic',{pack:'M'}],['electrolytic',{pack:'L'}],['phototransistor']],
  [['chip'],['chip',{count:14,value:'74HC01',notch:'deep'}],['transistor'],['trimmer'],['slider'],['button'],['regulator'],['relay'],['display'],['speaker'],['thermistor'],['ldr']]
 ];
 const f='PingFang SC, Microsoft YaHei, sans-serif';
 const s=[box(0,0,1272,1488,'#f7f9fa'),lettering(39,47,'面包板工坊　元件对照',28,'#193f3d','start',600,f)];
 for(const [col,spec] of rows.entries()){
  const x=34+col*608;
  s.push(box(x,90,594,1358,'#fff',9),box(x+155,150,214,1296,'#bfceec'),box(x+376,150,214,1296,'#ced8f0'));
  for(const [t,p] of [['元件',69],['第二版',262],['第三版',483]])s.push(lettering(x+p,119,t,19,'#36484a','middle',600,f));
  for(const [i,[type,extra={}]] of spec.entries()){
   const y=204+108*i;
    const title=extra.count?'74HC01 · 深缺口':type==='chip'?'555 · 浅缺口':extra.pack?types[type][0]+' · '+extra.pack:types[type][0];
   s.push(lettering(x+72,y,title,17,'#253437','middle',500,f));
   if(i>0)s.push(line([x+12,y-54],[x+155,y-54],'#e7eeee',1)+line([x+155,y-54],[x+593,y-54],'white',4));
   for(const ed of [2,3]){
    const d={...blank(),ed};
    const len=({resistor:4,wire:5,diode:3.8,signal:3,led:2.5,phototransistor:2.5,ldr:3,thermistor:3.65,speaker:7.4})[type]||(extra.pack==='S'?1:2);
    const p=makePart(d,type,[0,0],leadParts.includes(type)?[len,0]:null,extra);
    if(type==='wire'){p.a=[0,.7];p.b=[len,-.7];p.via=[[2,.7],[2,-.7]]}
    if(type==='chip'||type==='relay'||type==='display')p.rot=3;
    const radial=radialTypes.includes(type);
    if(radial){
     p.b=[0,len];p.side=-1;
    }
    const offset=[0,0];
    if(radial)offset[0]=bodyOffset(d,p)[0]*.74;
    if(type==='transistor')offset[0]=ed===2?-.875:-1.36;
    if(type==='thermistor')offset[1]=-1.85;
    if(type==='signal'&&ed===3)offset[1]=.64;
    if(type==='transistor'&&ed===3)offset[1]=-.35;
    const z=({display:16,speaker:14,relay:20,chip:19,thermistor:21,transistor:24,button:28,slider:21,regulator:22,trimmer:23})[type]||(extra.pack?24:28);
    const id='cat'+ed+col+'k'+i;
    const body=partArt(d,p);
    s.push(at([x+(ed===2?262:483),y],group('scale('+z+')',namespaced(definitions(body)+at(scale(plus(center(d,p),offset),-1),body),id))));
   }
  }
 }
 return '<svg xmlns="http://www.w3.org/2000/svg" width="1272" height="1488" viewBox="0 0 1272 1488">'+s.join('')+'</svg>';
}
function leadComparison(){
 const width=936,height=216;
 const pictures=[2,3].map((ed,i)=>{
  const d={...blank(),ed,rows:6,power:false,labels:'hide'};
  for(const [type,x,side] of [['led',0,-1],['electrolytic',7,1],['ceramic',11,1]]){
   d.items.push(makePart(d,type,[x,1],[x,2],{side}));
  }
  const start=i*474,c=ed===2?'#bfceec':'#ced8f0';
  return at([start,0],box(0,0,462,height,c,8)+lettering(231,25,ed===2?'第二版':'第三版',18,'#1e3435','middle',600)+
   '<svg x="12" y="48" width="438" height="156" viewBox="-1.52 -1.02 14.04 5" overflow="hidden">'+namespaced(art(d),'compare'+ed)+'</svg>');
 });
 return '<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="'+width+'" height="'+height+'" viewBox="0 0 '+width+' '+height+'">'+pictures.join('')+'</svg>';
}

// Two pin counts in each view. Illustrated notches are independent of package size.
function notchComparison(){
 const panels=['shallow','deep'].map((notch,i)=>{
  const d={...blank(),rows:14,power:false,labels:'hide'};
  for(const [y,count,value] of [[0,8,'555'],[5,16,'4026B']]){
   d.items.push(makePart(d,'chip',[4,y],null,{count,value,notch}));
  }
  return at([i*474,0],box(0,0,462,200,'#ced8f0',8)+
    lettering(231,25,i?'深缺口 · 可选':'浅缺口 · 默认',18,'#1e3435','middle',600)+
    '<svg x="12" y="48" width="438" height="140" viewBox="-1 -7.75 14 4.5" overflow="hidden">'+
     group('rotate(-90)',namespaced(art(d),'chip'+i))+'</svg>');
 });
 return gallery(936,200,panels);
}
function bodyComparison(){
 const panels=['默认位置','主体向左下移动','主体移到右侧'].map((title,i)=>{
  const d={...blank(),rows:6,power:false,labels:'hide'};
  const p=makePart(d,'transistor',[2,2]);
  if(i)p.body=i===1?[-2.42,.66]:[1.44,-.52];
  d.items.push(p);
  return at([i*316,0],box(0,0,304,242,'#ced8f0',8)+
   lettering(152,25,title,18,'#1e3435','middle',600)+
   '<svg x="12" y="48" width="280" height="182" viewBox="-1.8 .54 7.6 4.94" overflow="hidden">'+namespaced(art(d),'case'+i)+'</svg>');
 });
 return gallery(936,242,panels);
}
function gallery(width,height,panels){
 return '<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="'+width+'" height="'+height+'" viewBox="0 0 '+width+' '+height+'">'+panels.join('')+'</svg>';
}

// Two styles drawn from the same parts and pin order as the editor.
function moreCatalog(){
 const specs=[
  ['microphone','ECM',25,[0,-1.12]],
  ['buzzer','9V',18,[0,-1.1]],
  ['reed','SPST',25],
  ['hall','ATS177',33,[-.8,0]],
  ['opto','ITR9606-F',27],
  ['encoder','ECW1J · 24 PPR',15,[-3.27,0]],
  ['battery','9V',14.6,[0,3.2],{body:[0,3.65]}],
  ['dipswitch','DIP × 8',19,[0,0],{bits:53,count:8,rot:3}],
  ['pushbutton','DPDT',26,[0,0],{rot:3}],
  ['toggle','SPDT',25],
  ['latch','DS1E-SL2-DC3V',22,[0,0],{rot:3}],
  ['header','2.54 mm · 1 × 6',24,[0,0],{rot:3,count:6}],
  ['lightbar','LTL-2450Y',20,[0,0],{rot:3}],
  ['chip','4067B · DIP-24',13.8,[0,0],{...preset('chip','4067B'),rot:3}]
 ];
 const f='PingFang SC, Microsoft YaHei, Arial, sans-serif';
 let s=box(0,0,1280,970,'#f1f5f6')+lettering(34,48,'面包板工坊',28,'#124640','start',650,f)+
  lettering(194,49,'Make: More Electronics',24,'#536d74','start',400,f)+
  lettering(1244,48,'元件库扩展',18,'#33585d','end',500,f);
 for(const x of [32,648]){
  s+=box(x,86,600,855,'#fff',10);
  for(const [label,dx] of [['元件',84],['第二版',278],['第三版',492]])s+=lettering(x+dx,114,label,16,'#365055','middle',600,f);
 }
 for(const [i,[k,detail,z,off=[0,0],props={}]] of specs.entries()){
  const x=i<7?32:648,y=196+i%7*114;
  s+=lettering(x+20,y-12,k==='chip'?'宽体集成电路':types[k][0],18,'#173638','start',540,f)+
   lettering(x+20,y+16,detail,14,'#58727c','start',400,f);
  if(i%7)s+=line([x+18,y-57],[x+153,y-57],'#e2e8eb',1);
  for(const ed of [2,3]){
   const d={...blank(),ed};
   const p=makePart(d,k,[0,0],leadParts.includes(k)?[types[k][3],0]:null,props);
   const cx=x+(ed===2?278:492),c=center(d,p);
   const art=k==='header'?at([0,-.78],partArt(d,p))+at([0,.78],partArt(d,{...p,socket:true})):partArt(d,p);
   const body=at(scale(plus(c,off),-1),art);
   s+=box(cx-105,y-55,210,110,ed===2?'#bfceec':'#ced8f0')+
    at([cx,y],group('scale('+z+')',namespaced(definitions(body)+body,'more'+i+'e'+ed)));
  }
 }
 return '<svg xmlns="http://www.w3.org/2000/svg" width="1280" height="970" viewBox="0 0 1280 970">'+s+'</svg>';
}
