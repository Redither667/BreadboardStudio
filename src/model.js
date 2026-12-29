// Legacy drawings use canonical outer columns. Multi-board drawings use world
// positions in pin pitches and map each contact to a unique module (boards.js).
const types = {
 wire: ['跳线','W','',3,'导线 连接线 jumper wire'],
 power: ['电源线','PS','9VDC',0,'供电 电源 正极 负极 地线 電源線 power supply lead voltage vcc gnd'],
 resistor: ['电阻','R','10K',4,'电阻器 resistor 色环'],
 led: ['发光二极管','D','LED',2,'led 灯'],
 diode: ['整流二极管','D','1N4001',4,'diode 整流'],
 signal: ['信号二极管','D','1N4148',3,'diode 玻璃'],
 thermistor: ['热敏电阻','RT','10K',4,'ntc thermistor'],
 ceramic: ['陶瓷电容','C','0.01μF',1,'瓷片 capacitor cap'],
 electrolytic: ['电解电容','C','10μF',2,'polar capacitor cap'],
 chip: ['集成电路','U','555',0,'芯片 ic dip 定时器 74hc'],
 transistor: ['三极管','Q','2N3904',0,'晶体管 transistor npn pnp'],
 button: ['轻触按钮','S','',0,'开关 按键 button'],
 trimmer: ['电位器','VR','100K',0,'微调 trimmer potentiometer'],
 slider: ['滑动开关','S','SPDT',0,'拨动 switch'],
 relay: ['继电器','K','DPDT',0,'relay'],
 speaker: ['扬声器','LS','8Ω',7,'喇叭 speaker'],
 external: ['外接元件','X','',3,'外接 引线 感应线圈 coil external off-board connector'],
 ldr: ['光敏电阻','R','LDR',2,'光电 photo'],
 phototransistor: ['光敏三极管','Q','PT334-6C',2,'光电晶体管 光電晶體 光敏管 phototransistor sensor PT334'],
 regulator: ['稳压器','U','LM7805',0,'regulator'],
 display: ['数码管','DS','',0,'七段 数字 display'],
 microphone: ['驻极体麦克风','MIC','ECM',2,'话筒 咪头 麥克風 mic electret microphone audio'],
 buzzer: ['有源蜂鸣器','BZ','9V',4,'压电 蜂鸣器 buzzer beeper audio'],
 reed: ['干簧管','S','SPST',6,'磁簧开关 簧片开关 reed switch magnetic'],
 hall: ['霍尔传感器','U','ATS177',0,'霍尔效应 磁传感器 hall effect magnetic sensor'],
 opto: ['槽型光耦','U','ITR9606-F',0,'光电开关 槽形 红外 对射 光遮断器 interrupter infrared optical transmissive sensor'],
 encoder: ['旋转编码器','ENC','ECW1J-B24-BC0024L',0,'Bourns 正交 旋转式 rotational rotary quadrature encoder 24PPR'],
 dipswitch: ['拨码开关','SW','DIP',0,'DIP switch 4位 8位 指拨开关 排开关'],
 toggle: ['拨杆开关','S','SPDT',0,'摇臂 钮子开关 toggle switch lever'],
 pushbutton: ['双刀按钮','S','DPDT',0,'双掷 pushbutton switch slider DPDT'],
 latch: ['磁保持继电器','K','DS1E-SL2-DC3V',0,'双线圈 锁存 latching relay Panasonic'],
 lightbar: ['LED 光条','DS','LTL-2450Y',0,'显示 灯条 发光条 led light bar lightbar Lite-On'],
 header: ['排针与排母','J','2.54 mm',0,'连接器 排插 pin header socket male female connector'],
 battery: ['9V 电池','BT','9V',4,'电源 电池扣 6F22 battery snap power'],
 relay4100: ['4100 继电器','K','4100 5V',0,'SPDT relay 小型继电器 4100 5V 六脚'],
 aaHolder: ['四节电池盒','BT','6V',4,'5号 五号 电源 5號 AA 4xAA holder battery pack'],
 probe: ['探针','TP','A',0,'传感 探头 水位 湿度 土壤 探棒 probe moisture water sensor'],
 touch: ['触摸电极','TP','',0,'触摸片 触摸开关 触点 touch electrode pad'],
 text: ['文字标注','T','标注',0,'文字 text']
};
const leadParts = Object.keys(types).filter(k=>types[k][3]);
const floatingCases=['transistor','hall','encoder'];
const isPower=p=>p.type==='power';
const singleLead=p=>isPower(p)||p.type==='probe'||p.type==='touch';
const unpinned=p=>p.type==='text'||singleLead(p)&&p.free;
const wireLike=type=>type==='wire'||type==='power';
const movableBody=p=>singleLead(p)||floatingCases.includes(p.type)||(leadParts.includes(p.type)&&p.type!=='wire');
const dipWidth=p=>p.wide?6:3;
const overGap=p=>['chip','relay','relay4100','dipswitch','latch','pushbutton','opto'].includes(p.type);
const colorMap={red:'#ed1e25',blue:'#4a71c1',green:'#4bbd3d',yellow:'#f8ec0c',orange:'#ff8c19',purple:'#ac60c4',black:'#41414a',white:'#ffffff',brown:'#8c3944'};
const colorNames={red:'红',blue:'蓝',green:'绿',yellow:'黄',orange:'橙',purple:'紫',black:'黑',white:'白',brown:'棕'};
const stripL=[0,1,2,3,4], stripR=[7,8,9,10,11], strips=stripL.concat(stripR);
const inner=[-3,14], outer=[-4,15];
const isRail=x=>x<0||x>11;
const rails=d=>d.rails===2 ? [-4,-3,14,15] : outer;
const colorLabel=key=>tr(colorNames[key]+'色');
const railName=x=>tr({'-4':'左＋','-3':'左−',14:'右＋',15:'右−'}[x]);
const pinName=([x,y],d)=>d?.boards?worldPinName(d,[x,y]):(railName(x)||'ABCDEFGHIJ'[strips.indexOf(x)])+(y+1);
const pitchX=(d,x)=>d.boards||d.rails===2?x:x<0?x/2:x>11?11+(x-11)/2:x;
const canonicalX=(d,x)=>d.boards||d.rails===2?x:x<0?x*2:x>11?11+(x-11)*2:x;
const project=(d,[x,y])=>[pitchX(d,x),y];
const unproject=(d,[x,y])=>[canonicalX(d,x),y];
const clamp=(n,a,b)=>Math.min(b,Math.max(n,a));
const round=n=>Math.round(n*1000)/1000;
const plus=([x,y],[a,b])=>[x+a,y+b];
const minus=([x,y],[a,b])=>[x-a,y-b];
const scale=([x,y],k)=>[x*k,y*k];
const dist=(a,b)=>Math.hypot(...minus(a,b));
const mid=(a,b)=>scale(plus(a,b),.5);
const eq=(a,b)=>a[0]===b[0]&&a[1]===b[1];
const turn=([x,y],rot)=>[[x,y],[-y,x],[-x,-y],[y,-x]][rot%4];
const clone=obj=>JSON.parse(JSON.stringify(obj));
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[c]));
const range=n=>Array.from({length:n},(_,i)=>i);
const isHole=(d,[x,y])=>d.boards?!!socket(d,[x,y]):Number.isInteger(y)&&y>=0&&y<d.rows&&(strips.includes(x)||rails(d).includes(x)&&y%6!==5);
function holes(d){
 if(d.boards)return layout(d).points;
 const result=[];
 for(const x of [...rails(d),...strips]) for(let y=0;y<d.rows;y++) if(isHole(d,[x,y]))result.push([x,y]);
 return result;
}
function nearest(d,pos,main=false){
 if(d.boards)return nearestSocket(d,pos,main);
 let best,score=Infinity;
 for(const x of main?strips:[...strips,...rails(d)]){
  const y=clamp(Math.round(pos[1]),0,d.rows-1);
  for(const yy of [y,y-1,y+1]){
   if(!isHole(d,[x,yy]))continue;
   const s=dist(pos,[pitchX(d,x),yy]);
   if(s<score){score=s;best=[x,yy]}
  }
 }
 return best;
}
// A bend is a drawing coordinate, never an electrical terminal. Compare
// in physical pitch units, then store in the same space as the endpoints.
function wireBend(d,pos,snap=true,near=null){
 const hole=snap&&(near||nearest(d,pos));
 if(hole&&dist(project(d,hole),pos)<=.36)return {point:hole.slice(),snapped:true};
 return {point:unproject(d,pos).map(round),snapped:false};
}
function localPins(p){
 switch(p.type){
  case 'probe':case 'touch':case 'power':return [[0,0]];
  case 'relay4100':return [[0,0],[3,0],[0,1],[3,1],[0,5],[3,5]];
  case 'chip': return [...range(p.count/2).map(i=>[0,i]),...range(p.count/2).reverse().map(i=>[dipWidth(p),i])];
  case 'dipswitch':return range(p.count).flatMap(i=>[[0,i],[3,i]]);
  case 'header':return range(p.count).map(i=>[0,i]);
  case 'lightbar':return range(8).map(i=>[0,i]);
  case 'opto':return [[0,0],[0,1],[4,1],[4,0]];
  case 'latch':return [[0,0],[0,2],[0,5],[3,5],[3,2],[3,0]];
  case 'pushbutton':return [[0,0],[0,1],[0,2],[3,0],[3,1],[3,2]];
  // With the case to the left, the terminals point right. A clockwise
  // quarter turn gives the left-to-right order in Figs. 30-2 and 33-10.
  case 'hall':case 'encoder':return [[0,2],[0,1],[0,0]];
  case 'toggle':
  case 'slider': case 'regulator': return [[0,0],[0,1],[0,2]];
  case 'transistor':return [[0,0],[p.baseOffset||0,1],[0,2]];
  case 'trimmer': return [[0,0],[2,-1],[2,1]];
  case 'button': return [[0,0],[0,2]];
  case 'relay': return [0,2,4,7].flatMap(i=>[[0,i],[3,i]]);
  case 'display':return range(5).flatMap(i=>[[i,0],[i,6]]);
  default:return [];
 }
}
function contacts(p){
 // Lead slots 2 and 3 can be detached from the default footprint.
 if(p.legs)return [p.a,...p.legs];
 if(p.b)return [p.a,p.b];
 if(unpinned(p))return [];
 return localPins(p).map(pt=>plus(p.a,turn(pt,p.rot)).map(round));
}
function center(d,p){
 if(p.b)return mid(project(d,p.a),project(d,p.b));
 const pins=contacts(p);
 if(p.legs)return scale(pins.map(h=>project(d,h)).reduce(plus,[0,0]),1/3);
 return pins.length?scale(pins.reduce(plus,[0,0]),1/pins.length):project(d,p.a);
}
// The first and last physical slots define the compact footprint's axis.
// Measure in physical pitches. Legacy single rails use different file coordinates.
const baseOffsets=[-2,-1,0,1];
function transistorLayout(d,p){
 // This is geometry only. Changing pin order keeps the holes and case fixed.
 if(!p.legs)return {rot:p.rot,offset:p.baseOffset||0};
 const [e,b,c]=contacts(p).map(h=>project(d,h));
 const axis=minus(c,e).map(round);
 const rot=[[0,2],[-2,0],[0,-2],[2,0]].findIndex(v=>eq(axis,v));
 if(rot<0)return null;
 const [x,y]=turn(minus(b,mid(e,c)),4-rot).map(round);
 return {rot,offset:y===0&&baseOffsets.includes(x)?(x||0):null};
}
function baseLayout(d,p){
 // On some packages B is an outside leg. For offset editing take the two
 // non-base holes in slot order as the axis, even after moving individual legs.
 const pins=contacts(p),index=bjtOrder(p).indexOf('B');
 const [start,end]=pins.filter((_,i)=>i!==index);
 const layout=transistorLayout(d,{a:start,legs:[pins[index],end]});
 return layout&&{...layout,index,start};
}
const distinctLegs=p=>!p.legs||new Set(contacts(p).map(h=>h.join())).size===3;
const bodySide=p=>turn(p.body,4-p.rot)[0]>0?1:-1;
function keepTransistorPosition(d,p,q,next=d){
 if(!p.body&&!p.offset)return q;
 // A manually placed case or caption stays fixed as the pin centroid moves.
 const delta=minus(center(d,p),center(next,q));
 if(p.offset)q.offset=plus(p.offset,delta);
 if(p.body){
  q.body=plus(p.body,delta);
  const face=p.face??bodySide(p);
  if(face===bodySide(q))delete q.face;
  else q.face=face;
 }
 return q;
}
function moveTransistorPin(d,p,index,h){
 const pins=contacts(p);
 if(eq(h,pins[index]))return p;
 pins[index]=h;
 const q={...p,a:pins[0],legs:pins.slice(1)};
 delete q.baseOffset;
 const layout=transistorLayout(d,q);
 if(layout?.offset!=null){
  if(!p.body)q.rot=layout.rot;
  // Keep the compact representation only where it describes these exact holes.
  const main=pins.every(h=>d.boards?socket(d,h)?.main:!isRail(h[0]));
  if(main&&q.rot===layout.rot){
   delete q.legs;
   q.baseOffset=layout.offset;
  }
 }
 return keepTransistorPosition(d,p,q);
}
function fits(d,p){
 if(d.boards)return fitsModules(d,p);
 if(singleLead(p)){
  const valid=h=>h.every(v=>Number.isFinite(v)&&Math.abs(v)<400);
  return (p.free?valid(p.a):isHole(d,p.a))&&(!p.body||valid(p.body));
 }
 if(p.type==='text'){
  const [x,y]=p.a;return x>=-10&&x<=21&&y>=-4.5&&y<=d.rows+1.5;
 }
 if(p.b&&eq(p.a,p.b)||!distinctLegs(p))return false;
 if(p.body&&isBattery(p)&&p.body.some(v=>!Number.isFinite(v)||Math.abs(v)>=400))return false;
 if(p.body&&!isBattery(p)){
  const b=baseBox(d,true),[x,y]=plus(center(d,p),p.body);
  if(x<b.x||x>b.x+b.w||y<b.y||y>b.y+b.h)return false;
 }
 return contacts(p).every(h=>isHole(d,h)&&(p.b||p.legs||!isRail(h[0])));
}
function baseBox(d,validateBody=false){
 if(d.boards)return paperBounds(d);
 const old=d.ed===2;
 const l=d.rails===2?-5:-3, r=11-l;
 // Removing, reordering or hiding a power lead must not invalidate another
 // component previously positioned in the space above the board.
 const headroom=validateBody||d.items.some(p=>singleLead(p)?d.view!=='parts':p.body&&center(d,p)[1]+p.body[1]<-1.86);
 const pad=old?2.35:1.94, top=headroom?(old?-3.82:-4.26):-1.86;
 const bottom=d.rows+(old?1.23:d.view==='parts'?.75:0);
 return {x:l-pad,y:top,w:r-l+2*pad,h:bottom-top,l,r};
}
function pageBox(d){
 const b=baseBox(d);
 // Free-standing cases can overhang the board, notably the encoder shaft
 // and battery. Extend the paper without changing any socket coordinates.
 let x=b.x,y=b.y,r=x+b.w,end=y+b.h;
 for(const p of d.items){
  if(singleLead(p)&&(!isPower(p)||d.view!=='parts')){
   const geometry=powerGeometry(d,p),{a,tip,r:radius}=geometry,label=powerLabel(d,p,geometry);
   x=Math.min(x,a[0]-.4,tip[0]-radius-.3);r=Math.max(r,a[0]+.4,tip[0]+radius+.3);
   y=Math.min(y,a[1]-.4,tip[1]-radius-.3);end=Math.max(end,a[1]+.4,tip[1]+radius+.3);
   if(label){
    x=Math.min(x,label.left-.3);r=Math.max(r,label.right+.3);
    y=Math.min(y,label.pos[1]-.75);end=Math.max(end,label.pos[1]+.75);
   }
   continue;
  }
  if(isBattery(p)){
   const [w,h]=batterySize(p),[cx,cy]=plus(center(d,p),bodyOffset(d,p));
   // Include lead bends on the terminal side and the automatic caption.
   x=Math.min(x,cx-w/2-1.75);r=Math.max(r,cx+w/2+1.75);
   y=Math.min(y,cy-h/2-1.75);end=Math.max(end,cy+h/2+1.75);
   continue;
  }
  const radius=p.type==='transistor'?(d.ed===2?1.13:1.82):caseClearance[p.type];
  if(!radius)continue;
  const [cx,cy]=plus(center(d,p),bodyOffset(d,p));
  x=Math.min(x,cx-radius);y=Math.min(y,cy-radius);
  r=Math.max(r,cx+radius);end=Math.max(end,cy+radius);
 }
 return x===b.x&&y===b.y&&r===b.x+b.w&&end===b.y+b.h?b:{...b,x,y,w:r-x,h:end-y};
}
function makePart(d,type,a,b,props={}){
 const ids=new Set(d.items.map(p=>p.ref));
 const prefix=types[type][1];let ix=1;while(ids.has(prefix+ix))ix++;
 const p={id:Math.max(0,...d.items.map(p=>p.id))+1,type,a,rot:0,ref:prefix+ix,value:types[type][2]};
 if(b)p.b=b;
 if(type==='wire')Object.assign(p,{color:'green',via:[]});
 if(type==='power')p.polarity='+';
 if(singleLead(p))p.free=false;
 if(type==='aaHolder')p.cells=4;
 if(type==='chip')Object.assign(p,{count:8,notch:'shallow'});
 if(type==='dipswitch'||type==='header')p.count=4;
 if(type==='dipswitch'||type==='toggle'||type==='pushbutton')p.bits=0;
 if(type==='header')p.socket=false;
 if(type==='lightbar')p.color='yellow';
 if(type==='led')p.color='red';
 if(type==='external')Object.assign(p,{color:'yellow',value:tr('至感应线圈')});
 if(type==='text')Object.assign(p,{value:tr('标注'),color:'black',size:.85,boxed:true});
 return Object.assign(p,props);
}
// A loose power lead has a drawable end but no electrical contact.
function positionPower(d,p,pos,snap=true){
 const h=snap&&nearest(d,pos);
 const free=!h||dist(project(d,h),pos)>.55;
 return {...p,free,a:free?unproject(d,pos).map(round):h};
}
const powerPin=(d,p)=>d.boards&&!p.free?socket(d,p.a):null;
const powerLength=(d,inset=1)=>round(inset+(d.ed===2?1:1.43));
// First and last holes feed over the end of a rail. Elsewhere route
// across its outer edge so the line doesn't obscure a column of sockets.
function powerDefaults(d,p,pin=powerPin(d,p)){
 let side=0,inset=1;
 if(!p.free&&(!pin&&isRail(p.a[0])||pin?.bus.startsWith('P'))){
  const m=pin?.m;
  const [w,h]=m?localSize(m):[d.rails===2?21:17,d.rows+1];
  const [x,y]=m?pin.local:[pitchX(d,p.a[0])+(w-11)/2,p.a[1]+1];
  const right=m&&isStrip(m)?m.right:x>w/2;
  const edge=m?.standard?railOrigin(m)[1]:m&&isSyb(m)?fieldOrigin(m)[1]:1;
  side=y<=edge?0:h-y<=edge+.001?2:right?1:3;
  inset=[y,w-x,h-y,x][side];
 }else if(pin?.m.kind==='uno'&&[1,20].includes(pin.local[0])){
  side=pin.local[0]===1?3:1;
 }
 return {angle:((pin?.m.rot||0)+side)%4*90,length:powerLength(d,inset)};
}
// Clockwise from screen up. A fixed length is a regular draggable body
// vector. In automatic mode only the angle within the quarter turn is
// needed, so changing the edition can still adjust the lead length.
function powerAngle(p){
 if(p.body&&p.body.some(Boolean))return (Math.atan2(p.body[0],-p.body[1])*180/Math.PI+360)%360;
 return (p.rot*90+(p.tilt||0)+360)%360;
}
function powerVector(rot,tilt,length){
 const t=tilt*Math.PI/180;
 return turn([length*Math.sin(t),-length*Math.cos(t)],rot).map(n=>Math.round(n*1e9)/1e9||0);
}
function setPowerGeometry(p,angle,length){
 const quarter=Math.ceil((angle-45)/90),tilt=angle-quarter*90;
 p.rot=(quarter+4)%4;
 delete p.tilt;
 delete p.body;
 if(length!=null)p.body=powerVector(p.rot,tilt,length);
 else if(Math.abs(tilt)>1e-8)p.tilt=tilt;
}
function newPower(d,pos,{polarity='auto',direction='auto',length=null}={},snap=true){
 const p=positionPower(d,makePart(d,'power',pos,null),pos,snap);
 const pin=powerPin(d,p);
 const name=pin?.name||'';
 const negative=pin?pin.bus.startsWith('P1')||/\bGND\b/.test(name):!p.free&&[-3,15].includes(p.a[0]);
 p.polarity=polarity==='auto'?(negative?'-':'+'):polarity;
 if(p.polarity==='-')p.value='';
 else if(/\b5V$/.test(name))p.value='5V';
 else if(name==='3V3')p.value='3.3V';
 setPowerGeometry(p,direction==='auto'?powerDefaults(d,p,pin).angle:direction,length);
 return p;
}
function addPowerPair(d,value=types.power[2]){
 d.items.push(makePart(d,'power',[-4,0],null,{value}));
 d.items.push(makePart(d,'power',[15,0],null,{polarity:'-',value:''}));
 return d;
}
function blank(){
 return {format:'BreadboardStudio',version:1,title:'未命名电路',defaultTitle:true,ed:3,rails:2,rows:20,view:'board',bg:'blue',marks:'auto',labels:'auto',items:[]};
}
function projectTitle(d){return d.defaultTitle?tr(d.title):d.title}
function sample(n){
 const d=blank();
 if(n)addPowerPair(d);
 const put=(kind,a,b,opts={})=>d.items.push(makePart(d,kind,a,b,opts));
 const w=(color,a,b,...via)=>put('wire',a,b,{color,via});
 const r=(value,a,b,offset)=>put('resistor',a,b,{value,offset});
 const cap=(value,a,b,offset,side=1)=>put('electrolytic',a,b,{value,offset,side});
 if(n===1){
  d.title='555 双灯交替闪烁'; d.rows=19;
  w('red',[-4,1],[0,1]); w('red',[4,1],[7,1]);
  w('blue',[15,2],[4,2]); w('blue',[0,2],[1,7],[0,3.4],[1,4.4]);
  w('red',[8,1],[9,7],[8,3.8],[9,5]); w('yellow',[10,4],[10,8]);
  w('green',[3,8],[8,9],[3,5],[8,5]);
  w('red',[-4,10],[0,10]); w('blue',[11,12],[15,12]);
  w('orange',[2,9],[2,13]); w('yellow',[4,13],[7,13]);
  w('red',[-4,16],[0,16]); w('blue',[11,16],[15,16]);
  put('chip',[4,7]);
  r('10K',[9,1],[9,4],[1.79,.43]);
  r('100K',[11,4],[11,9],[1.65,.42]);
  cap('4.7μF',[1,1],[1,2],[3.44,-1.5],-1);
  cap('10μF',[0,8],[0,7],[-2.53,-1.27],-1);
  put('ceramic',[10,10],[10,12],{offset:[-1.98,.82],side:-1});
  r('1K',[1,13],[1,17],[-1.37,-.84]); r('1K',[10,13],[10,17],[1.37,-.84]);
  put('led',[2,16],[3,17],{side:-1,offset:[.5,1.65]});put('led',[8,17],[9,16],{color:'green',side:-1,offset:[-.5,1.65]});
 }else if(n===2){
  d.title='双管交替闪光';d.rows=16;d.ed=2;d.rails=1;
  w('red',[-4,1],[2,1],[-4,.62],[-2.8,-.05],[2,-.05]); w('red',[4,1],[7,1]);
  w('blue',[4,13],[7,13]);w('blue',[10,13],[15,14],[10,14]);
  w('green',[4,9],[7,12]); w('green',[7,9],[4,12]);
  for(const flip of [false,true]){
   const s=flip?-1:1, pt=(x,y)=>[flip?11-x:x,y];
   put('led',pt(0,1),pt(0,3),{side:s,offset:[1.6*s,0]});
   r('1K',pt(1,3),pt(1,8),[-1.35*s,0]);
   r('100K',pt(3,1),pt(3,6),[1.26*s,-.45]);
   w('yellow',pt(2,6),pt(2,12));
   put('transistor',pt(0,11),null,{pinOrder:'CBE',side:flip?1:-1,offset:[-1.35*s,3.03]});
   w('green',pt(0,8),pt(1,11),[pt(0,8)[0],10],[pt(1,11)[0],10]);
   cap('10μF',pt(3,8),pt(3,9),[.65*s,-1.82],-s);
  }
 }else if(n===3){
  d.title='按钮点亮 LED';d.rows=10;d.rails=1;
  w('red',[-4,1],[0,1]);put('button',[2,1]);r('470',[4,3],[7,3],[0,-1.04]);
  put('led',[9,3],[9,7],{side:-1,offset:[-1.63,0]});w('blue',[11,7],[15,7]);
 }
 return d;
}
// Lead slots follow the drawing as it turns. Assign their electrical roles
// separately from the physical geometry, including manually moved pins.
const bjtOrders=['EBC','CBE','ECB','BCE','CEB','BEC'];
const bjtModels={
 // Type, estimated gain, VCEO, IC mA, PD W, leakage nA, sheet, TO-92 pin order.
 // Orders follow the numbered sockets in the inspector, independent of rotation.
 '2N3904':['NPN',160,40,200,.625,50,'2n3904','EBC'],
 '2N3906':['PNP',130,40,200,.625,50,'2n3906','EBC'],
 'BC547':['NPN',200,45,100,.5,15,'bc550','CBE'],
 'BC557':['PNP',200,45,100,.5,15,'bc556bta','CBE'],
 '2SC1815':['NPN',160,50,150,.4,100,'https://www.mouser.com/datasheet/2/408/toshiba%20america%20electronic%20components%20inc_6455-334308.pdf','ECB'],
 '2SA1015':['PNP',160,50,150,.4,100,'https://www.cieri.net/Documenti/Data%20Sheets/Transistors/2SA1015%20%28Toshiba%29.pdf','ECB'],
 'PN2222A':['NPN',140,40,1000,.625,10,'pn2222a','EBC'],
 'P2N2222A':['NPN',140,40,600,.625,10,'p2n2222a','CBE'],
 '9012':['PNP',130,20,500,.625,100,'ss9012','EBC'],
 '9013':['NPN',130,20,500,.625,100,'https://www.mouser.com/datasheet/2/149/fairchild%20semiconductor_ss9013-320657.pdf','EBC'],
 '8050':['NPN',140,25,1500,1,100,'ss8050','EBC'],
 '8550':['PNP',140,25,1500,1,100,'ss8550','EBC'],
 '9011':['NPN',100,30,30,.4,2000,'https://aitendo3.sakura.ne.jp/aitendo_data/product_img/ic/transistor/S9011/JTY/S9011-JTY.pdf','EBC'],
 '9014':['NPN',240,45,100,.45,100,'https://www.jingbei.com/hgupfile/S9014.pdf','EBC'],
 '9015':['PNP',220,45,100,.45,50,'https://behnamrobotic.com/wp-content/uploads/product/datasheet/s9015%20transistor%20datasheet.pdf','EBC'],
 '9016':['NPN',90,20,25,.3,100,'https://www.ims-refacciones-industriales.com/datasheet/S9016.pdf','EBC'],
 '9018':['NPN',100,18,50,.4,100,'https://www.mikrocontroller.net/attachment/558321/S9018.pdf','EBC']
};
const bjtCode=p=>p.value.trim().toUpperCase().replace(/^(BC5[45]7)[ABC]$/,'$1')
 .replace(/^(2SC1815|2SA1015)-(O|Y|GR|BL)$/,'$1').replace(/^(C1815|A1015)$/,'2S$1').replace(/^SS?(?=\d{4}$)/,'').replace(/^(2N2222A?|PN2222)$/,'PN2222A');
const bjtDefault=p=>bjtModels[bjtCode(p)]?.[7]||'EBC';
const bjtOrder=p=>p.pinOrder||bjtDefault(p);
const labChip=p=>p.value.trim().toUpperCase().replace(/^CD(?=40)/,'').replace(/^(40\d\d)U?BE?$/,'$1')
 .replace(/^(?:(?:NE|LM|TLC|ICM)?7?555P?|KA555|MC1555)$/,'555').replace(/^ULN2003A$/,'ULN2003').replace(/^74HC4017$/,'4017');
// Only explicit overrides are serialized. Charge, heat and failures are transient.
// Reference parts for the simulator. Never infer a manufacturer from the artwork.
// Capacitance in µF, leakage resistance in MΩ, reverse test current in µA.
// Keep product URLs constant, independent of any imported project text.
function simReference(p,custom={}){
 const ref=(name,url,defaults,extra={})=>({name,url,defaults,...extra});
 const cap=()=>microfarads(p.value);
 const ohms=x=>Math.max(1e-6,Math.min(1e6,x));
 switch(p.type){
  case 'transistor':{
   const code=bjtCode(p),model=bjtModels[code];
   if(!model)return ref('','',{});
   const [polarity,beta,volts,maxMa,watts,offNa,sheet]=model;
   const url=!sheet?'':sheet.startsWith('https:')?sheet:'https://www.onsemi.com/download/data-sheet/pdf/'+sheet+'-d.pdf';
   const label=/^ss/.test(sheet)?sheet.toUpperCase():code;
   return ref(label+' · TO-92 · '+polarity,url,{beta,volts,maxMa,watts,offNa},{polarity,outside:!sheet||code!==p.value.toUpperCase()});
  }
  case 'relay':case 'relay4100':{
   const small=p.type==='relay4100';
   // A model number such as G5V-2 can itself contain a digit followed by V.
   const coilV=Number(/(?:^|[\s-])(?:DC\s*)?(\d+(?:\.\d+)?)\s*V(?:DC)?\b/i.exec(p.value)?.[1])||(small?5:9);
   if(!small&&coilV===9&&!/G5V/i.test(p.value))return ref('Panasonic TQ2-9V',
    'https://industry.panasonic.com/global/en/products/control/relay/signal/number/atq207',
    {coilV,coilOhm:579,coilMh:600,pickMs:3,dropMs:3},{pick:.75,drop:.10});
   const table=small?{3:45,5:125,6:180,9:400,12:720,24:2880}:{3:18,5:50,6:72,9:162,12:288,24:1152,48:4000};
   return ref(small?'HK4100F':'Omron G5V-2',small?
    'https://m5stack.oss-cn-shenzhen.aliyuncs.com/resource/docs/products/unit/4relay/Datasheet-Realy-HK4100F-DC5V-SHG%281%29.pdf':
    'https://omronfs.omron.com/en_US/ecb/products/pdf/en-g5v_2.pdf#page=2',
    {coilV,coilOhm:table[coilV]||coilV**2/(small?.2:.5),coilMh:small?80:220,pickMs:small?6:7,dropMs:small?4:3},
    {pick:.75,drop:small?.10:.05,outside:!table[coilV]});
  }
  case 'ldr':return ref('LDR','',{r10:10,gamma:.7});
  case 'thermistor':return ref('NTC','',{betaK:3950});
  case 'phototransistor':return ref('Everlight PT334-6C','https://en.everlight.com/wp-content/plugins/ItemRelationship/product_files/pdf/PT334-6C.pdf',{photoMa:3.5,offNa:100,maxMa:20,volts:30});
  case 'buzzer':return ref('DC','',{toneHz:2300,drawMa:20});
  case 'microphone':return ref('ECM','',{toneHz:440});
  case 'speaker':return ref('FRS 5 · 8 Ω','https://www.visaton.de/index.php/en/products/drivers/fullrange-systems/frs-5-8-ohm',
   {watts:Number(/(\d*\.?\d+)\s*W/i.exec(p.value)?.[1])||.5,voiceMh:.2});
  case 'ceramic':{
   // KEMET C1050, p. 4, C32X. Minimum R = min(RC/C, ceiling).
   const c=cap()||.01,volts=c>4.7?25:50;
   const leakM=ohms(c<.18?Math.min(1000/c,100000):Math.min(100/c,10000));
   return ref('KEMET Goldmax C32X X7R','https://content.kemet.com/datasheets/KEM_C1050_GOLDMAX_X7R.pdf#page=4',
    {volts,leakM},{outside:c<.0001||c>10||(custom.volts||volts)!==volts});
  }
  case 'electrolytic':{
   // Panasonic M-A, rated voltage applied for 2 minutes at 20 °C.
   const c=cap()||10,volts=c<10?50:16,v=custom.volts||volts;
   const ratedUa=v>=160?.06*c*v+10:Math.max(.01*c*v,3);
   return ref('Panasonic M-A','https://industrial.panasonic.com/cdbs/www-data/pdf/RDF0000/ABA0000C1218.pdf',
    {volts,leakM:ohms(v/ratedUa)},{ratedUa,outside:c<.1||c>10000||v<6.3||(v>100&&v<160)||v>450});
  }
  case 'resistor':return ref('YAGEO CFR-25','https://www.yageogroup.com/component-documentation/download/specsheet/CFR-25JR-52-3K3#page=3',{watts:.25});
  case 'trimmer':return ref('Bourns 3296','https://www.bourns.com/docs/Product-Datasheets/3296.pdf',{watts:.5});
  case 'led':{
   // Suffix, typical VF, VF test current, maximum PD, DC IF and IR at 5 V.
   const lamps={
    red:['ID',1.9,10,.075,30,10],green:['GD',2,10,.0625,25,10],
    yellow:['YD',1.95,10,.075,30,10],orange:['SECK',2.1,20,.075,30,10],
    blue:['QBC-D',3.3,20,.12,30,50],purple:['',3.4,20,.114,30,10]
   };
   const [suffix,vf,testMa,watts,maxMa,irUa]=lamps[p.color]||lamps.red;
   const defaults={watts,vf,maxMa,reverseV:5,irUa};
   if(!suffix)return p.mm===3?
    ref('OptoSupply OSV5DL3211A','https://www.optosupply.com/uppic/2023111138970.pdf',defaults,{testMa}):
    ref('Roithner RV5-405-15-5','https://www.roithner-laser.com/datasheets/led_div/rv5-405-15-5.pdf',defaults,{testMa});
   const code=(p.mm===3?'WP710A10':'WP7113')+suffix;
   return ref('Kingbright '+code.replace('QBC-D','QBC/D'),'https://www.kingbrightusa.com/images/catalog/SPEC/'+code+'.pdf#page=2',
    defaults,{testMa,outside:!lamps[p.color]});
  }
  case 'signal':case 'diode':{
   const code=p.value.trim().toUpperCase(),index=/^1N400([1-7])$/.exec(code)?.[1];
   if(code==='1N4148'||p.type==='signal'&&!index)
    return ref('Vishay 1N4148','https://www.vishay.com/docs/81857/1n4148.pdf',
     {watts:.5,maxMa:300,reverseV:75,irUa:5},{signal:true,outside:code!=='1N4148'});
   // The rectifier's main rating is IF(AV), not an assumed 1 W power limit.
   return ref('Vishay 1N400'+(index||1),'https://www.vishay.com/docs/88503/1n4001.pdf',
    {maxMa:1000,reverseV:[0,50,100,200,400,600,800,1000][index||1],irUa:5},{outside:!index});
  }
  default:return ref('','',{});
 }
}
const simDefaults=p=>simReference(p).defaults;
const validRating=v=>Number.isFinite(v)&&v>=.000001&&v<=1000000;
// A project file only supplies validated drawing data. SVG markup is never executed.
function readProject(obj){
 // A full legacy file may gain up to two converted leads per module.
 if(obj?.format!=='BreadboardStudio'||![1,2].includes(obj.version)||!Array.isArray(obj.items)||
  obj.items.length>1200+2*maxModules||obj.items.length>1200&&obj.items.filter(p=>p?.type!=='power').length>1200)
  throw Error(tr('请选择本工具保存的工程或 SVG 文件'));
 const bad=()=>{throw Error(tr('工程的孔位、元件或参数不合法，当前图纸未改变'))};
 const one=(v,allowed)=>allowed.includes(v)?v:bad();
 const str=(v,max=48)=>typeof v==='string'&&v.length<=max&&!/[\x00-\x1f]/.test(v)?v:bad();
 const pt=v=>Array.isArray(v)&&v.length===2&&v.every(n=>Number.isFinite(n)&&Math.abs(n)<(obj.version===2?4096:400))?v:bad();
 const d=blank(); d.title=str(obj.title,64);d.defaultTitle=obj.defaultTitle===true; d.ed=one(obj.ed,[2,3]);d.rails=one(obj.rails,[1,2]);
 d.view=one(obj.view,['board','xray','parts']);d.bg=one(obj.bg,['blue','white','clear']);
 if(!validMarks(obj.marks))bad();
 d.marks=obj.marks;d.labels=one(obj.labels,['auto','show','hide','ref']);
 if(obj.stripMarks!==undefined){
  if(obj.version!==1||d.rails!==2||!Array.isArray(obj.stripMarks)||obj.stripMarks.length!==2||!obj.stripMarks.every(validMarks))bad();
  d.stripMarks=obj.stripMarks.slice();
 }
 if(!Number.isInteger(obj.rows)||obj.rows<6||obj.rows>100)bad();d.rows=obj.rows;
 if(obj.version===2)readModules(d,obj,bad);
 if(obj.sketch!==undefined){
  if(typeof obj.sketch!=='string'||obj.sketch.length>4096||obj.sketch.includes('\0'))bad();
  d.sketch=obj.sketch;
 }
 for(const q of obj.items){
  const k=one(q.type,Object.keys(types));
  const p=makePart(d,k,pt(q.a),leadParts.includes(k)?pt(q.b):null);
  if(d.boards){
   if(!Number.isSafeInteger(q.id)||q.id<1||q.id>1e8||d.items.some(other=>other.id===q.id))bad();
   p.id=q.id;
  }
  p.rot=one(q.rot,[0,1,2,3]);p.ref=str(q.ref,16);p.value=str(q.value,48);
  if(q.sim!==undefined){
   // Keep manual ratings when a custom part number is temporarily unrecognized.
   const defaults=simDefaults(k==='transistor'?{...p,value:'2N3904'}:p);
   if(!q.sim||typeof q.sim!=='object'||Array.isArray(q.sim)||!Object.keys(q.sim).length)bad();
   p.sim={};
   for(const [name,val] of Object.entries(q.sim)){
    // Older drawings may carry a manual power limit for a rectifier.
    const legacyPower=(k==='diode'||k==='signal')&&name==='watts';
    if(!(Object.hasOwn(defaults,name)||legacyPower)||!validRating(val))bad();
    p.sim[name]=val;
   }
  }
  if(k==='aaHolder')p.cells=one(q.cells,[1,2,3,4]);
  if(k==='led'&&q.mm!==undefined)p.mm=one(q.mm,[3,5]);
  if(k==='transistor'&&q.pinOrder!==undefined)p.pinOrder=one(q.pinOrder,bjtOrders);
  if(k==='transistor'&&q.baseOffset!==undefined)p.baseOffset=one(q.baseOffset,baseOffsets);
  if(q.legs!==undefined){
   if(k!=='transistor'||q.baseOffset!==undefined||!Array.isArray(q.legs)||q.legs.length!==2)bad();
   p.legs=q.legs.map(pt);
  }
  if(q.face!==undefined){
   if(k!=='transistor'||!q.body)bad();
   p.face=one(q.face,[-1,1]);
  }
  if(singleLead(p)){
   if(isPower(p))p.polarity=one(q.polarity,['+','-']);
   if(q.free!==undefined)p.free=one(q.free,[true,false]);
   if(q.tilt!==undefined){
    if(!Number.isFinite(q.tilt)||Math.abs(q.tilt)>45||q.body!==undefined)bad();
    p.tilt=q.tilt;
   }
  }
  if(q.offset)p.offset=pt(q.offset);
  if(q.pack)p.pack=one(q.pack,['S','M','L']);
  if(q.mount)p.mount=one(q.mount,['bend']);
  if(q.side)p.side=one(q.side,[1,-1]);
  if(q.lab)p.lab=one(q.lab,['show','hide','ref']);
  if(k==='chip'){
   p.count=one(q.count,[4,6,8,10,12,14,16,18,20,22,24,28]);
   if(q.notch!==undefined)p.notch=one(q.notch,['shallow','deep']);
   if(q.wide!==undefined)p.wide=one(q.wide,[true,false]);
  }
  if(k==='dipswitch')p.count=one(q.count,[4,8]);
  if(k==='header'){
   if(!Number.isInteger(q.count)||q.count<1||q.count>40)bad();
   p.count=q.count;p.socket=one(q.socket,[true,false]);
  }
  if(p.bits!==undefined){
   if(!Number.isInteger(q.bits)||q.bits<0||q.bits>=2**(p.count||1))bad();
   p.bits=q.bits;
  }
  if(q.body!==undefined){
   if(!movableBody(p))bad();
   p.body=pt(q.body);
  }
  if(k==='wire'){
   if(!Array.isArray(q.via)||q.via.length>64)bad();
   p.via=q.via.map(pt);
  }
  if(p.color)p.color=one(q.color,Object.keys(colorMap));
  if(k==='text'){p.boxed=!!q.boxed;p.size=one(q.size,[.65,.85,1,1.25,1.5])}
  if(!fits(d,p))bad();d.items.push(p);
 }
 // Older drawings generated the two symbols from board settings. Convert
 // them once, before any rail migration moves their original sockets.
 if(obj.power&&!d.items.some(isPower)){
  const value=str(obj.voltage??types.power[2],18);
  const count=d.items.length;
  if(d.boards)importSupplies(d,obj.boards,value);
  else addPowerPair(d,value);
  // The old board artwork sat behind all of the user's components.
  d.items.unshift(...d.items.splice(count));
  if(!d.boards)d.items.forEach((p,i)=>p.id=i+1);
 }
 return d.boards?upgradeRailSpacing(d):d;
}
