// Make: More Electronics, Appendix B. Presets become ordinary editable
// parts on placement. Never reinterpret the name of a chip in an old file.
const bookModels={
 chip:[
  ['555',8,'timer 定时器'],['7555',8,'CMOS timer 定时器'],
  ['LM339',14,'comparator 比较器'],['LM741',8,'op amp opamp 运算放大器 运放'],
  ['LM386',8,'audio amplifier 音频功放'],
  ['74HC08',14,'AND 与门'],['74HC32',14,'OR 或门'],['74HC86',14,'XOR 异或'],
  ['74HC11',14,'AND 与门'],['74HC02',14,'NOR 或非'],['74HC30',14,'NAND 与非'],
  ['74HC4075',14,'OR 或门'],['74HC4002',14,'NOR 或非'],['74HC7266',14,'XNOR 同或'],
  ['74HC4078',14,'OR NOR 或非'],['4078B',14,'CD4078B OR NOR 或非'],
  ['74HC237',16,'decoder 译码器'],['74HC148',16,'encoder 优先编码器'],
  ['74HC4514',24,'decoder 译码器'],['4514B',24,'CD4514B decoder 译码器'],
  ['4067B',24,'CD4067B mux multiplexer 多路复用器'],['4520B',16,'CD4520B counter 计数器'],
  ['74HC4017',16,'ring counter 环形计数器'],['74HC164',14,'shift register 移位寄存器'],
  ['ULN2003',16,'Darlington 达林顿 driver 驱动器']
 ],
 transistor:[['2N3904'],['2N2222'],['PN2222']],
 regulator:[['LM7805'],['LM7806'],['UA78M33']]
};
function preset(type,value){
 const spec=bookModels[type]?.find(([name])=>value===name);
 if(!spec)return {};
 return type==='chip'?{value,count:spec[1],wide:spec[1]===24}:{value};
}
// Pin names follow localPins() and travel with a rotated part. The slots
// on the ITR9606-F are viewed from above, as in figures 31-4 and 31-6.
const terminalNames={
 hall:['VCC','GND','OUT'],opto:['A','K','C','E'],encoder:['A','COM','B'],
 toggle:['1','COM','2'],pushbutton:['NC1','C1','NO1','NC2','C2','NO2'],
 latch:['1 / SET','3 / −','6 / RESET','7 / COM','10 / RESET','12 / SET']
};
const extraRigid=['hall','encoder','toggle','opto','latch','pushbutton','dipswitch','header','lightbar'];
const moreParts=[...extraRigid,'microphone','buzzer','battery','reed'];
const caseClearance={encoder:3.45,hall:1.31,microphone:1.72,buzzer:2.61,battery:3.21,
 reed:2.68,resistor:1.69,diode:1.97,signal:1.97,ldr:1.02,speaker:3.27,thermistor:1.11};
const polarized=['led','electrolytic','microphone','battery','buzzer'];
function extraBodyOffset(d,p){
 const t=p.type,sign=p.side||-1;
 if(t==='hall'||t==='encoder')return turn([sign*(t==='hall'?1.14:3.72),0],p.rot);
 if(t==='battery'){
  const off=turn([0,4],p.rot);
  if(d.boards)return off;
  const b=baseBox(d),c=center(d,p);
  return off.map((n,i)=>{
   const lo=i?b.y:b.x,hi=lo+(i?b.h:b.w);
   const r=(i===p.rot%2?1.72:2.88);
   const flip=c[i]+n<lo+r||c[i]+n>hi-r;
   return clamp(c[i]+(flip?-n:n),lo+r,hi-r)-c[i];
  });
 }
 if(t==='microphone'||t==='buzzer'){
  const r=dist(project(d,p.a),project(d,p.b))/2;
  const reach=t==='microphone'?1.66:2.46;
  const lift=Math.sqrt(Math.max(0,reach**2-r**2));
  return orient([0,round(lift)*sign],pinAngle(d,p));
 }
 return [0,0];
}
function soundCase(type,old){
 const mic=type==='microphone',r=mic?1.26:2.06;
 let s=old?'':dot(-.09,.15,r+.035,mic?grad('rim'):grad('bevel'),ink);
 s+=dot(0,0,r,mic?(old?'#c9cbd0':grad('steel')):(old?'#575861':grad('rim')),ink);
 if(mic){
  s+=dot(0,0,1.095,'#37383b','#fafafa',.05);
  // Perforated black acoustic cloth inside the rolled metal rim.
  for(let j=-4;j<=4;j++)for(let i=-4;i<=4;i++){
   const x=(i+(j%2)*.5)*.216,y=j*.19;
   if(x*x+y*y<.91)s+=dot(x,y,.057,old?'#85868a':'#131518');
  }
  if(!old)s+=path('M-.94 -.68Q-.47 -1.32 .35 -1.1','none','white',.077);
 }else{
  s+=dot(0,0,1.92,old?'#4e4f56':'#3d3f43')+dot(0,0,.55,old?'#25252b':grad('bevel'))+
   dot(0,0,.405,'#0f1115','#84858b',.04);
  if(!old)s+=path('M-1.56 -.96A1.83 1.83 0 0 1 .58 -1.73','none','#818387',.061);
 }
 const x=mic?-.89:-1.33,y=mic?.73:.05;
 return s+dot(x,y,.274,'#fff',ink,.036)+lettering(x,y,'+',.5,'#d73232','middle',700);
}
function reedCase(old){
 // Two overlapping blades are visible inside the glass envelope.
 return box(-2.12,-.41,4.24,.82,old?'#d8eef0':grad('band'),.38,ink,.063)+
  box(-1.86,-.313,3.72,.625,old?'#e5f6f7':'#c1dde1',.26)+
  path('M-2.09 .01H-1.37L-.61 -.115H.38M2.09 0H1.37L.6 .115H-.38','none','#334652',.125,'butt')+
  [-1,1].map(i=>box(1.55*i-.137,-.386,.274,.77,old?'#656168':grad('barrel'),.105,ink,.044)).join('')+
  path('M-1.3 -.25H.56M.75 -.25H1.15','none','white',.073);
}
function batteryArt(d,p){
 const old=d.ed===2,c=plus(center(d,p),bodyOffset(d,p)),angle=p.rot*90;
 let s='';
 for(const [i,h] of [p.a,p.b].entries()){
  const tip=project(d,h),sign=i?1:-1,end=plus(c,turn([sign*.72,-2.24],p.rot));
  const bend=plus(end,turn([sign*.28,-.74],p.rot));
  s+=cable([tip,bend,end],i?'#414145':'#df3138');
 }
 const shell=old?box(-1.46,-2.14,2.92,4.88,'#41424a',.16,ink):
  raisedCase(-1.46,-2.14,2.92,4.88,.15,.12,'#34363d','#25262a','#121316');
 let face=shell+box(-1.42,-2.09,2.84,1.54,old?'#ebb16e':'#ce793d',.06)+
  box(-1.42,-.65,2.84,.105,'#ffdb9e')+lettering(0,.9,p.value,Math.min(1.1,2.44/stringWidth(p.value,1)),'white','middle',700);
 for(const i of [-1,1])face+=box(i*.72-(i<0?.26:.38),-2.52,i<0?.52:.76,.44,old?'#c8ccd0':grad('aluminum'),.09,ink,.054)+
  lettering(i*.72,-1.4,i<0?'+':'−',.72,ink,'middle',700);
 return s+at(c,face,angle);
}
function sensorArt(d,p,old){
 const hall=p.type==='hall';
 const body=turn(bodyOffset(d,p),(4-p.rot)%4);
 const sign=body[0]>0?1:-1,c=plus([0,1],body);
 let s='';
 for(const i of [0,1,2])s+=lead([0,i],plus(c,[-sign*(hall?.51:2.84),(i-1)*(hall?.58:1)]));
 let face;
 if(hall){
  face=box(-.63,-.99,1.26,1.98,old?'#585963':'#46474a',.068,ink)+
   path('M-.6 -.96H.6L.39 -.66H-.6ZM-.6 .96H.6L.39 .66H-.6Z',old?'#6d7076':'#8a8b90','none')+
   path('M.6 -.96V.96L.39 .66V-.66Z','#27282b','none')+
   at([-.08,0],lettering(0,0,p.value==='ATS177'?'177':'',.51,old?'white':'#e1d6bb','middle',600),-90);
 }else{
  face=box(-3.02,-2.99,6.04,5.98,'#393b41',.36,ink)+
   (old?box(-2.49,-2.83,4.98,5.66,'#c7cbd0',.18,ink):raisedCase(-2.4,-2.85,4.99,5.57,.21,.22,grad('aluminum'),'#63676b','#474a50'))+
   [-1,1].map(i=>box(-.53,i*2.52-.2,1.06,.4,'#3d3e42',.07)+dot(i*2.15,2.34,.1,'#555')).join('')+
   dot(0,0,1.65,old?'#f4f4f4':grad('rim'),ink)+dot(0,0,1.39,old?'#56575d':grad('barrel'),ink)+
   dot(0,0,1.15,old?'#34343a':'#1f2126',ink)+
   path('M-.54 -.84A1 1 0 1 1 -.54 .84Z',old?'#84878d':grad('button'),ink,.08);
 }
 return s+at(c,face,sign===1?180:0);
}
function extraFixed(d,p,old){
 const t=p.type,pins=localPins(p);
 const block=(x,y,w,h,fill,side='#4b4b51',bottom='#303033')=>old?
  box(x,y,w,h,fill,.055,ink,.066):raisedCase(x,y,w,h,.16,.17,fill,side,bottom);
 let s='';
 if(t==='hall'||t==='encoder')return sensorArt(d,p,old);
 if(t==='dipswitch'){
  const n=p.count;
  for(const [x,y] of pins)s+=lead([x,y],[x?2.38:.62,y]);
  s+=block(.32,-.53,2.36,n+.06,old?'#ce5057':'#bf3239','#842833','#5d232c');
  for(let i=0;i<n;i++){
   const on=!!(p.bits&(1<<i));
   s+=box(.92,i-.362,1.38,.724,'#70222b',.08)+box(1,i-.31,1.22,.62,'#422c30',.05)+
    box(on?1.67:1.008,i-.31,.55,.62,old?'white':grad('band'),.05,ink,.042)+
    lettering(.622,i,String(i+1),.5,'white','middle',600);
  }
  return s+at([2.49,0],lettering(0,0,'ON',.245,'white','middle',700),90);
 }
 if(t==='header'){
  for(const [x,y] of pins){
   s+=box(-.5,y-.5,1,1,old?'#575862':'#2b2b30',.14,ink,.04);
   if(p.socket)s+=box(-.318,y-.318,.636,.636,old?'#a1a3a8':grad('bevel'),.042)+box(-.212,y-.212,.424,.424,'#151518');
   else s+=box(-.207,y-.22,.436,.43,old?'#e8b650':grad('gold'),.015,ink,.045)+box(-.153,y-.17,.233,.235,'#fff0b8');
  }
  return s;
 }
 if(t==='lightbar'){
  const color=colorMap[p.color];
  s+=block(-.93,-.48,1.86,7.96,old?'#eee4cf':'#faf1de','#aea48e','#857e70')+
   box(-.746,-.267,1.492,7.53,old?color:grad('lip-'+p.color),.06,ink,.048)+
   line([-.558,-.13],[-.558,7.13],mix(color,'#ffffff',.72),.1);
  for(const [x,y] of pins)s+=dot(x+.84,y,.084,old?ink:'#6c6251');
  return s+path('M-.88 -.31L-.76 -.09H-1Z',ink,'none');
 }
 if(t==='opto'){
  s+=block(-.68,-.61,5.36,2.22,old?'#76777d':'#52555b');
  for(const x of [0,4]){
   s+=block(x-.72,-.65,1.44,2.26,old?'#494b54':'#292b31','#17181e','#18191f')+
    line([x-.59,-.54],[x+.58,-.54],'#97999e',.075);
   const edge=x?3.33:.67;
   s+=box(edge-.08,.18,.16,.64,'#a5b3c6',.035);
  }
  for(const x of [1.45,2.25])s+=path('M'+x+' .5h.47m-.19 -.16l.19 .16l-.19 .16','none','#f24436',.079);
 }else if(t==='toggle'){
  s+=block(-.81,-.61,1.62,3.22,old?'#767883':'#5c5e66')+dot(0,1,.67,old?'#c7c9d2':grad('steel'),ink);
  const end=p.bits?2.06:-.06;
  s+=line([0,1],[.48,end],ink,.48)+line([0,1],[.48,end],'#ececed',.36)+dot(.48,end,.3,old?'#f8f8fc':grad('steel'),ink,.045);
  return s+pins.map(([x,y])=>pinMark(x,y,old)).join('');
 }else if(t==='pushbutton'){
  s+=block(-.38,-.52,3.76,3.04,old?'#7c7d82':'#5d6166')+
   box(.38,-.42,2.24,2.84,'#363942',.09,ink)+
   box(.57,p.bits?-.07:-.31,1.86,2.36,old?'#d9dcdf':grad('aluminum'),.13,ink)+
   box(.83,p.bits?.16:-.18,1.34,.27,'#f3f5f8',.09);
 }else if(t==='latch'){
  s+=block(-.46,-.63,3.92,6.26,old?'#e3a038':'#edac39','#bb7730','#8a521e');
  for(const y of [0,2.5]){
   s+=at([.64,y],path('M0 0v.34c.7 0 .7 .52 0 .52c.7 0 .7 .52 0 .52c.7 0 .7 .52 0 .52v.55','none','#543920',.082));
  }
  s+=path('M0 0H.64M0 2H.41V2.48H.64M0 5H.64M3 0H2.56V.35M3 2H2.56V1.64M3 5H2.13V.92L2.65 1.57','none','#543920',.087)+
   dot(2.13,.92,.102,'#543920')+dot(2.56,.35,.11,'#543920')+dot(2.56,1.64,.11,'#543920')+
   at([1.61,2.5],lettering(0,0,'DS1E',.54,'#603c14','middle',700),90);
 }
 return s+pins.map(([x,y])=>pinMark(x,y,old)).join('');
}
