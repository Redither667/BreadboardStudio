// Shapes are built in pin-pitch units. SVG in the editor and SVG on disk share this code.
const ink='#141313', sans='Arial, PingFang SC, Microsoft YaHei, sans-serif',serif='Times New Roman, Songti SC, serif';
const box=(x,y,w,h,c,rad=0,line='none',sw=.06)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+rad+'" fill="'+c+'" stroke="'+line+'" stroke-width="'+sw+'"/>';
const oval=(x,y,rx,ry,c,line='none',sw=.06)=>'<ellipse cx="'+x+'" cy="'+y+'" rx="'+rx+'" ry="'+ry+'" fill="'+c+'" stroke="'+line+'" stroke-width="'+sw+'"/>';
const dot=(x,y,r,c,line='none',sw=.06)=>oval(x,y,r,r,c,line,sw);
const path=(d,c='none',line=ink,sw=.06,cap='round')=>'<path d="'+d+'" fill="'+c+'" stroke="'+line+'" stroke-width="'+sw+'" stroke-linecap="'+cap+'" stroke-linejoin="round"/>';
const line=(a,b,color=ink,sw=.06,cap='round')=>path('M'+a+' L'+b,'none',color,sw,cap);
const group=(t,content,props='')=>'<g transform="'+t+'" '+props+'>'+content+'</g>';
const at=(p,html,r=0,props='')=>group('translate('+p+')'+(r?' rotate('+r+')':''),html,props);
const stringWidth=(s,size)=>Array.from(s).reduce((w,c)=>w+(/[\u2e80-\uffef]/u.test(c)?1:/[. il1]/.test(c)?.37:/[MWΩ%]/.test(c)?.86:.61)*size,0);
function lettering(x,y,s,size,fill=ink,anchor='middle',weight=400,font=sans,more=''){
 return '<text x="'+x+'" y="'+round(y+size*.34)+'" font-family="'+font+'" font-size="'+size+'" font-weight="'+weight+'" text-anchor="'+anchor+'" fill="'+fill+'" '+more+'>'+esc(s)+'</text>';
}
const grad=n=>'url(#bb-'+n+')';
function namespaced(s,id){return s.replace(/(id="|href="#|url\(#)bb-/g,(_,p)=>p+'bb-'+id+'-')}
function tracks(d){
 const active=new Set();
 const key=([x,y])=>isRail(x)?'rail'+x:(x<5?'A':'F')+y;
 d.items.forEach(p=>contacts(p).forEach(h=>active.add(key(h))));
 return h=>active.has(key(h));
}
function board(d){
 const old=d.ed===2,dual=d.rails===2,xray=d.view==='xray',parts=d.view==='parts';
 const {x,y,w,h,l,r}=pageBox(d), height=d.rows+1;
 let s=box(x,y,w,h,paperColor(d));
 s+=box(l,-1,r-l,height,xray?'#78797d':'white');
 if(xray){
  const active=tracks(d),cu=a=>a?'#ff9c15':'#90551d';
  for(const center of [dual?-2:-1,5.5,dual?13:12]){
   const breadth=center===5.5?1.48:dual?.98:.48;
   s+=box(center-breadth/2,-1,breadth,height,'#454649');
  }
  for(const cx of [0,7])for(let i=0;i<d.rows;i++)s+=box(cx-.22,i-.245,4.44,.49,cu(active([cx,i])));
  for(const rail of rails(d))s+=box(pitchX(d,rail)-.245,-.46,.49,d.rows-.08,cu(active([rail,0])));
 }else{
  if(!old&&!parts){
   for(const [c,b] of [[dual?-2:-1,dual?1.48:.76],[5.5,1.49],[dual?13:12,dual?1.48:.76]]){
    s+=box(c-b/2,-1,b,height,'#eaeaea')+box(c-b/2,-1,.23,height,'#bdbcbc')+box(c+b/2-.23,-1,.23,height,'#d3d2d2');
   }
   s+=box(l,-1,.28,height,'#c4c3c2')+box(r-.28,-1,.28,height,'#969594');
  }
  if(!(parts&&old)){
   const xs=dual?[[-4.63,1],[-2.37,0],[13.37,1],[15.63,0]]:[[-2.65,1],[13.65,0]];
   for(const [xp,pos] of xs){
    if(!showMarks(d.stripMarks?.[xp<0?0:1]??d.marks,dual))continue;
    s+=line([xp,-.33],[xp,d.rows-.45],pos?(old?'#ed6977':'#f673bf'):(old?'#6da5e3':'#81d4f5'),old?.14:.2);
   }
   const stamp=parts?box(-.17,-.17,.34,.34,'#eee'):
    box(-.335,-.335,.67,.67,old?'#cfcfcf':'#dedddd')+path('M-.335 .335V-.335H.335L-.335 .335Z',old?'#8c8e93':'#b2b0b0','none')+
    box(-.17,-.17,.34,.34,old?'#3b3c41':'#918f8f');
   s+='<defs><g id="bb-hole">'+stamp+'</g></defs>';
   for(const [cx,cy] of holes(d))s+='<use href="#bb-hole" xlink:href="#bb-hole" x="'+pitchX(d,cx)+'" y="'+cy+'"/>';
  }
 }
 s+=path('M'+l+' '+d.rows+' V-1 H'+r+' V'+d.rows+(parts?'Z':''),'none',ink,old?.064:.079,'butt');
 return s;
}
function lead(a,b){return line(a,b,ink,.32)+line(a,b,'white',.19)}
function leadCurve(a,m,b){
 const route='M'+a+'Q'+m+' '+b;
 return path(route,'none',ink,.31)+path(route,'none','white',.188);
}
function trim(a,b,t){return plus(a,scale(minus(b,a),Math.min(.49,t/(dist(a,b)||1))))}
function routePath(points){
 const pts=points.filter((p,i)=>i===0||dist(points[i-1],p)>.001);
 if(pts.length<2)return '';
 let s='M'+pts[0];
 for(let i=1;i<pts.length-1;i++){
  const p=pts[i],a=trim(p,pts[i-1],.92),b=trim(p,pts[i+1],.92);
  s+=' L'+a+' Q'+p+' '+b;
 }
 return s+' L'+pts.at(-1);
}
const wirePoints=(d,p)=>[p.a,...p.via,p.b].map(pt=>project(d,pt));
function cable(pts,color,hit=false){
 const body=pts.slice();
 body[0]=trim(pts[0],pts[1],.16);body[pts.length-1]=trim(pts.at(-1),pts.at(-2),.16);
 const route=routePath(body);
 return (hit?path(route,'none','transparent',.73):'')+lead(pts[0],body[0])+lead(pts.at(-1),body.at(-1))+
 path(route,'none',ink,.46,'butt')+path(route,'none',color,.337,'butt');
}
const bands=['#100f0d','#8d3938','#ec2226','#fa8a0b','#f6e716','#2ba549','#3462b6','#a75db5','#a3a4a5','#fff',grad('gold'),'#bcc0c4'];
function resistance(value){
 const v=value.trim().replace(/\s/g,'').replace(/(Ω|ohms?)$/i,'').replace(/^(\d+)([kKmMrR])(\d+)$/,'$1.$3$2');
 const m=/^(\d*\.?\d+)([KkMmRr]?)$/.exec(v);
 if(!m)return null;
 return Number(m[1])*({K:1000,k:1000,M:1e6,m:.001}[m[2]]||1);
}
function resistCode(value){
 const ohms=resistance(value);
 if(!Number.isFinite(ohms))return null;
 if(ohms===0)return [0];
 const [mant,e]=ohms.toExponential(1).split('e');
 const n=Number(e)-1;
 if(n< -2||n>9||Math.abs(Number(mant)*10**Number(e)-ohms)>ohms*1e-8)return null;
 const digits=Math.round(Number(mant)*10);
 return [Math.floor(digits/10),digits%10,n<0?9-n:n];
}
// A drawing convention, independent of lead spacing. A bare number denotes μF.
function microfarads(raw){
 const s=String(raw).normalize('NFKC').replace(/\s+/g,'')
  .replace(/皮法(拉)?$/,'pF').replace(/[纳納]法(拉)?$/,'nF').replace(/微法(拉)?$/,'uF').replace(/毫法(拉)?$/,'mF')
  .replace(/[µμ]/g,'u').replace(/^(\d+)([pnum])(\d+)f?$/i,'$1.$3$2F');
 const match=/^((?:\d+\.?\d*|\.\d+)(?:e[-+]?\d+)?)([pnum]?f|[pnum])?$/i.exec(s);
 if(!match)return null;
 const u=(match[2]||'u').toLowerCase()[0],cap=Number(match[1])*({p:1e-6,n:1e-3,u:1,m:1e3,f:1e6})[u];
 return Number.isFinite(cap)&&cap>0?Number(cap.toPrecision(12)):null;
}
function autoSize(p){
 const value=microfarads(p.value);
 if(value===null)return 'M';
 const [small,medium]=p.type==='ceramic'?[.01,.1]:[10,100];
 return value<=small?'S':value<=medium?'M':'L';
}
function packageSize(p){return p.pack||autoSize(p)}
// A manual body position is relative to the center of the pin holes on the
// page. It follows the whole part on translation but never changes a contact.
const radialTypes=['led','phototransistor','ceramic','electrolytic'];
function orient([x,y],angle){
 const t=angle*Math.PI/180,c=Math.cos(t),s=Math.sin(t);
 return [round(c*x-s*y),round(s*x+c*y)];
}
function pinAngle(d,p){
 const [x,y]=minus(project(d,p.b),project(d,p.a));
 return Math.atan2(y,x)*180/Math.PI;
}
function mounting(d,p,r=dist(project(d,p.a),project(d,p.b))/2,angle=pinAngle(d,p)){
 const lamp=p.type==='led'||p.type==='phototransistor',el=p.type==='electrolytic',old=d.ed===2;
 const size=lamp?'S':packageSize(p),idx=['S','M','L'].indexOf(size);
 // Use the same axis for both capacitor styles. The smaller LED in Fig. 2-108
 // can already sit between pads two pitches apart.
 const axial=lamp?(p.mm===3?.88:old?1:1.56):(el?[1.26,1.61,2.04]:[1.08,1.28,1.30])[idx];
 const bent=p.mount==='bend'||r<axial;
 // Distance from the pad to a circular shell, allowing a short exposed tip.
 const circle=reach=>Math.sqrt(Math.max(0,reach*reach-r*r));
 let height;
 if(lamp)height=p.mm===3?Math.max(.6,circle(.97)):old?Math.max(.66,circle(1.12)):Math.max(.92,circle(1.59));
 else if(el){
  const radius=[.95,1.16,1.25][idx];
  // Third edition Fig. 8-5: the face centers are about 1.0, 1.9 and 2.5
  // pitches from the pad line for the illustrated one- and two-pitch spans.
  height=old?Math.max(.65,circle(radius+.33)):
   Math.max([.83,1.22,1.66][idx],circle([1.19,2.09,2.62][idx]));
 }else{
  const rx=(old?[.75,.78,.88]:[.69,1,1])[idx],ry=(old?[.34,.5,.746]:[.465,.75,1])[idx];
  height=Math.max(.49,.33+ry*Math.sqrt(Math.max(0,1-(r/(rx+.32))**2)));
 }
 const body=p.body?orient(p.body,-angle):[0,bent?round(height)*(p.side||1):0];
 const side=Math.sign(body[1])||p.side||1;
 const half=lamp?(p.mm===3?.29:.55):(el?[.39,.68,.81]:[.27,.43,.50])[idx];
 const end=Math.min(r*.80,half);
 let leads='';
 for(const sign of [-1,1]){
  const tip=[sign*r,0],foot=plus(body,[sign*end,0]);
  const sideways=clamp((Math.abs(body[0])-r)*.18,0,.28);
  const control=[sign*r+body[0]*.37,body[1]*(.54-sign*sideways)];
  leads+=body[1]?leadCurve(tip,control,foot):lead(tip,foot);
 }
 return {size,idx,side,body,bent:!!body[1],leads};
}
function capacitor(d,p,r,angle){
 const {size,idx,body,leads,bent,side}=mounting(d,p,r,angle),el=p.type==='electrolytic';
 if(d.ed===2){
  const radius=(el?[.95,1.16,1.25]:[.75,.78,.88])[idx];
  const shell=el?
   dot(0,0,radius,'#3b59b1','#0e0f0e',.07)+dot(0,0,.72*radius,'#b0b0b2')+
   at([-.46*radius,bent?-side*.14:0],path('M0 -.21V.21M-.21 0H.21','none','#0e0f0e',.093,'butt'),-angle):
   oval(0,0,radius,[.34,.5,.746][idx],'#3b59b1','#0e0f0e',.07);
  return leads+at(body,shell);
 }
 let s=leads+at(body,group('rotate(-90) scale('+(-side)+' 1)',profile(p.type+'3'+size)));
 if(el){
  const nearB=bent?[[.79,.28],[.99,.82],[1.25,1.25]][idx]:[[.67,.18],[1.08,.25],[1.48,.35]][idx];
  // The symbol stays upright even when the pins are on a diagonal. Leave
  // room for the full rotated half-width and a visible white tip.
  const inset=bent?Math.min(nearB[1],Math.max(0,Math.abs(body[1])-.69)):nearB[1];
  s+=at(plus(body,[nearB[0],-side*inset]),profile('minus3'),-angle);
 }
 return s;
}
// A clear two-lead light sensor uses the LED footprint but exposes the
// receiver die. The C marker follows the collector when the pins swap.
function phototransistor(d,p,r,angle){
 const {body,bent,leads,side}=mounting(d,p,r,angle),old=d.ed===2;
 const lens=dot(0,0,.75,old?'#dceaf2':grad('sensor'),ink,.06)+
  dot(0,0,.58,'none','#748fa2',.045)+
  path('M-.18 -.67V-.35H.18V-.67 M-.15 .67V.31H.15V.67','#8a94a0','#55626d',.034)+
  box(-.31,-.3,.62,.63,'#5d737d',.065,ink,.04)+box(-.21,-.21,.42,.43,'#1e394d',.03)+
  path('M-.61 -.06Q-.5 -.54 -.05 -.61','none','white',.078);
 const mark=plus(body,[old?-.48:-.88,bent?-side*(old?.33:.48):0]);
 const shell=old?lens:dot(-.08,.12,1,'#91a9bb',ink,.06)+group('scale(1.22)',lens);
 return leads+at(body,shell,-angle)+at(mark,dot(0,0,.32,'white',ink,.04)+lettering(0,0,'C',.47,ink,'middle',700),-angle);
}
function led(d,p,r,angle,wrapLens=s=>s){
 const {body,bent,leads,side}=mounting(d,p,r,angle);
 const factor=p.mm===3?(d.ed===2?.78:.53):1;
 const lens=s=>factor===1?s:group('scale('+factor+')',s);
 const shell=wrapLens(profile('led'+d.ed,p.color));
 if(d.ed===2){
  // The highlight stays at the upper left when the contacts are swapped.
  return leads+at(body,lens(shell),(localArtwork()?.led2?61.9:0)-angle)+
   at(plus(body,[-.37*factor,bent?-side*.09:0]),path('M-.18 0H.18M0 -.18V.18','none','#0e0f0e',.075,'butt'),-angle);
 }
 const dir=-Math.sin(angle*Math.PI/180)*side<-.03?-1:1;
 const tilt=Math.abs(Math.sin(angle*Math.PI/180))>.7?dir*25:0;
 const dome=at(body,lens(group('scale('+dir+' 1)',shell)),tilt-angle);
 const inset=Math.min(.90,Math.max(0,Math.abs(body[1])-.57));
 // When the body extends past the cathode, the longer lead enters
 // from below the rim. Keep the + on that lead, clear of the other leg.
 const pull=clamp((body[0]-r*.7)/1.6,0,1);
 const mark=bent?[-Math.min(.79,Math.max(.44,r*.73))-.4*pull,-side*inset*(1-pull)]:[-1.08,-side*.30];
 return leads+dome+at(plus(body,scale(mark,factor)),lens(profile('plus3')),-angle);
}
const glassDiode=p=>/4148|914/i.test(p.value)||(p.type==='signal'&&!/400[1-7]/.test(p.value));
// A package keeps its dimensions even when the holes are closer than its
// ends. Leave room for a metal tip on both sides and fold the leads back.
const axialTypes=['resistor','diode','signal','reed'];
const roundCases=['ldr','speaker'];
const axialCases={
 resistor:{half:1.14,foot:.96,lift:.94},
 reed:{half:2.12,foot:1.92,lift:1},
 glass:{half:.625,foot:.46875,lift:1,glass:true},
 rectifier2:{half:.75,foot:.5625,lift:1.19},
 rectifier3:{half:1,foot:.75,lift:1.19}
};
const axialCase=(d,p)=>axialCases[p.type]||axialCases[glassDiode(p)?'glass':'rectifier'+d.ed];
const needsFold=(r,half)=>r<half+.27;
function leadLift(d,p,r){
 if(roundCases.includes(p.type)){
  const reach=p.type==='speaker'?3.42:1.25;
  return Math.sqrt(Math.max(0,reach*reach-r*r));
 }
 const {half,lift,glass}=axialCase(d,p);
 return p.mount==='bend'||needsFold(r,half)||glass&&d.ed===3?lift:0;
}
function foldedLeads(r,[cx,cy],half,foot){
 // Approach each end from outside the casing. Start at the actual hole
 // even for diagonal spans or a manually repositioned component.
 return [-1,1].map(sign=>{
  const x=sign*r,outer=cx+sign*(half+.34);
  const route='M'+x+',0C'+x+','+cy*.32+' '+outer+','+cy*.08+' '+outer+','+cy*.57+
   'Q'+outer+','+cy+' '+(cx+sign*half)+','+cy+'H'+(cx+sign*foot);
  return path(route,'none',ink,.31)+path(route,'none','white',.188);
 }).join('');
}
function transistorCenter(old,right){
 return old?[right?1:-1,0]:right?[1.44,-.52]:[-1.63,-.41];
}
function bodyOffset(d,p){
 if(p.body)return p.body;
 if(isBattery(p))return batteryOffset(d,p);
 if(singleLead(p))return powerVector(p.rot,p.tilt||0,powerDefaults(d,p).length);
 if(p.type==='external'){
  const off=turn([-3.9,3.3],p.rot);
  if(d.boards)return off;
  const b=pageBox(d),c=center(d,p);
  return off.map((q,i)=>{
   const v=c[i]+q,lo=i?b.y:b.x,len=i?b.h:b.w;
   return v<lo+2.4||v>lo+len-2.4?-q:q;
  });
 }
 if(p.type==='transistor'){
  const layout=transistorLayout(d,p),old=d.ed===2,right=p.side===1;
  // Offsets are measured from the centroid, which follows B by 1/3 pitch.
  // A bent base leaves room for the case between B and the two outer tips.
  if(!right){
   if(layout?.offset===-2)return turn(old?[.12,0]:[1.4,-.26],layout.rot);
   if(layout?.offset===-1)return turn(old?[.27,0]:[1.04,-.26],layout.rot);
   if(layout?.offset===1)return turn(old?[-.27,0]:[-1.91,-.41],layout.rot);
  }
  const rot=layout?.offset!=null?layout.rot:p.rot;
  const off=transistorCenter(old,right);
  // Put free layouts just outside the pins so the case cannot hide a hole.
  if(layout?.offset!==0){
   const c=center(d,p),xs=contacts(p).map(h=>turn(minus(project(d,h),c),4-rot)[0]);
   off[0]+=right?Math.max(...xs):Math.min(...xs);
  }
  return turn(off,rot);
 }
 if(['encoder','hall','microphone','buzzer'].includes(p.type))return extraBodyOffset(d,p);
 let off=[0,0];
 if(radialTypes.includes(p.type))off=mounting(d,p).body;
 if(axialTypes.includes(p.type)||roundCases.includes(p.type)){
  const r=dist(project(d,p.a),project(d,p.b))/2;
  off=[0,leadLift(d,p,r)*(p.side||1)];
 }
 if(p.type==='thermistor')off=[0,(p.side||-1)*(dist(project(d,p.a),project(d,p.b))<2.4?3.42:2.9)];
 return orient(off,pinAngle(d,p));
}
function transistor(d,p){
 const layout=transistorLayout(d,p),rot=!p.body&&layout?.offset!=null?layout.rot:p.rot;
 const old=d.ed===2,body=turn(bodyOffset(d,p),4-rot);
 const right=p.face!==undefined?p.face===1:body[0]>0;
 // Three independent terminals connect to the face shown on the corresponding
 // side of Fig. 11-2. Their physical order never changes when the case moves.
 const sockets=old?(right?[[.97,.27],[.97,1],[.97,1.73]]:[[-.38,.216],[-.38,1],[-.38,1.784]]):
   right?[[.80,.068],[.784,.765],[.80,1.43]]:[[-.946,.099],[-.933,.796],[-.946,1.462]];
 const origin=project(d,p.a),local=pt=>turn(minus(pt,origin),4-rot);
 const pins=contacts(p).map(h=>local(project(d,h)).map(round));
 const shift=plus(minus(body,transistorCenter(old,right)),minus(local(center(d,p)),[0,1]));
 const legs=sockets.map((pt,i)=>lead(pins[i],plus(pt,shift))).join('');
 const shell=old?at([right?2:0,0],profile('transistor2')):profile(right?'transistorRight3':'transistorLeft3');
 return at(origin,legs+at(shift,shell),rot*90);
}
function twoPin(d,p,hit,{closed=false,wrapLens}={}){
 const old=d.ed===2,a=project(d,p.a),b=project(d,p.b),ctr=mid(a,b),angle=pinAngle(d,p);
 const t=p.type,r=dist(a,b)/2, left=[-r,0],right=[r,0],side=p.side||1;
 if(t==='wire')return cable(wirePoints(d,p),colorMap[p.color],hit);
 if(t==='external')return externalArt(d,p,hit);
 if(isBattery(p))return batteryArt(d,p,hit);
 let s=hit&&!p.body?line(left,right,'transparent',.68):'';
 if(radialTypes.includes(t)){
  const draw=t==='led'?led:t==='phototransistor'?phototransistor:capacitor;
  return at(ctr,s+draw(d,p,r,angle,wrapLens),angle);
 }
 const body=orient(bodyOffset(d,p),-angle);
 const join=(len,h=0)=>{
  const link=sign=>{
   const pt=[sign*r,0],foot=plus(body,[sign*len,h]);
   return foot[1]?leadCurve(pt,[pt[0]+body[0]*.38,foot[1]],foot):lead(pt,foot);
  };
  return link(-1)+link(1);
 };
 if(axialTypes.includes(t)){
  const {half,glass,foot}=axialCase(d,p);
  const folded=needsFold(r,half)&&body[1]!==0;
  s+=folded?foldedLeads(r,body,half,foot):join(foot);
  if(t==='resistor')s+=at(body,resistor(p.value,old));
  else if(t==='reed')s+=at(body,reedCase(old,closed));
  else{
   s+=at(body,profile((glass?'glass':'rectifier')+d.ed));
   const mark=folded?Math.sign(body[1])*(glass?.39:.72):glass?.33:-.69;
   if(!old)s+=at(plus(body,[half+.17,mark]),profile('minus3'),-angle);
  }
 }else if(t==='thermistor'){
  const sign=-(Math.sign(body[1])||p.side||-1);
  s+=join(.84,2.9*sign)+at(plus(body,[0,2.9*sign]),group('scale(1 '+sign+')',profile('thermistor2')));
 }else if(t==='microphone'||t==='buzzer'){
  s+=join(Math.min(r*.78,t==='microphone'?.54:1.05))+at(body,soundCase(t,old));
 }else if(t==='speaker'){
  s+=cable([left,body,right],'#575757')+at(body,dot(0,0,3.04,'white',ink,.04)+dot(0,0,2.92,old?'#bda37a':grad('cone'),ink,.065)+dot(0,0,.97,'#906c45',ink,.04));
 }else if(t==='ldr'){
  s+=join(Math.min(.77,r*.8))+at(body,dot(0,0,.92,'#dca775',ink)+dot(0,0,.75,'#f9daac','#8e593c',.04)+path('M-.6 -.38H.36Q.7 -.38 .56 -.2H-.38Q-.68 -.2 -.58 0H.42Q.75 0 .56 .21H-.39Q-.64 .21 -.51 .41H.55','none','#954635',.113));
 }
 return at(ctr,s,angle);
}
function pinMark(x,y,old){
 return dot(x,y,.163,old?'white':'#c757b0',old?ink:'white',.05);
}
function fixedPart(d,p){
 const old=d.ed===2,t=p.type;
 let s='';
 if(t==='chip'){
  const n=p.count/2,deep=p.notch==='deep',w=dipWidth(p),extra=w-3;
  for(const [x,y] of localPins(p)){
   const flipped=x===w;
   s+=at([x,y],old?lead([0,0],[.67,0]):path('M0 -.185L.54 -.358V.358L0 .185Z','white','#100f0d',.064),flipped?180:0);
  }
  if(old){
   const notch=path(deep?'M1.13 -.4v.23a.37 .37 0 0 0 .74 0v-.23':'M1.13 -.4a.37 .37 0 0 0 .74 0','none',ink,.075);
   s+=box(.4,-.4,2.2+extra,n-.2,'#5c5d66',0,ink,.068)+(extra?at([extra/2,0],notch):notch);
  }else{
   // Pin 1 is at (0,0). The bevel must meet the top of the case exactly.
   const top=-.846,bottom=n-.146;
   s+=box(.48,top+.015,2.04+extra,bottom-top-.03,'#4a4a4c')+box(.5,top,2+extra,bottom-top,'#4a4a4c')+
    path('M.25 '+(top+.136)+'L.5 '+top+'V'+bottom+'L.25 '+(bottom-.138)+'Z','#818283','none')+
    path('M'+(w-.5)+' '+top+'L'+(w-.25)+' '+(top+.136)+'V'+(bottom-.138)+'L'+(w-.5)+' '+bottom+'Z','#100f0d','none')+
    at([w/2,top],profile(deep?'notchDeep3':'notch3'));
  }
  const width=Math.max(1,stringWidth(p.value,1));
  const fs=Math.min(old?1.13:1.017,(n-(deep?1.13:.83))/width);
  const textY=Math.max((n-1)/2+(old?.12:0),width*fs/2+(old?(deep?.34:.04):(deep?.12:-.24)));
  s+=at([w/2,textY],lettering(0,0,p.value,fs,old?'white':'#f9a50d','middle',old?400:700),90);
 }else if(t==='relay4100')s+=relay4100Art(p,old);
 else if(extraRigid.includes(t)){
  s+=extraFixed(d,p,old);
 }else if(t==='transistor')return transistor(d,p);
 else if(t==='regulator'&&!old){
  s+=box(-.75,-.88,1.5,3.76,'#797a7a',0,ink,.05)+box(.75,-.88,.26,3.76,'#eeeeea',0,ink,.05);
  for(const [x,y] of localPins(p))s+=pinMark(x,y,false);
 }else if(t==='display'){
  s+=displayCase(old);
  for(const [x,y] of localPins(p))s+=pinMark(x,y,old);
 }else s+=profile(t+d.ed);
 return at(project(d,p.a),s,p.rot*90);
}
function textShape(p,str,d){
 const fs=p.size, bg=d.ed===2?'#fafa70':'#e0f4f6',w=stringWidth(str,fs)+.7;
 return (p.boxed?box(-w/2,-fs*.8,w,fs*1.6,bg,0,ink,.05):'')+lettering(0,0,str,fs,p.color==='black'?ink:colorMap[p.color]);
}
// The socket, round terminal and caption each have a separate drag target.
// Polarity marks and voltage stay upright, including on rotated boards.
function powerGeometry(d,p){
 const a=project(d,p.a),delta=bodyOffset(d,p),tip=plus(a,delta);
 return {a,tip,delta,r:p.type==='touch'?.94:p.type==='probe'?1.23:d.ed===2?.75:.53};
}
function powerArt(d,p,hit){
 const geometry=powerGeometry(d,p),{a,tip,delta,r}=geometry,[x,y]=tip;
 const positive=p.polarity==='+',color=positive?colorMap.red:colorMap.blue;
 const start=plus(a,scale(delta,Math.min(1,.1/(Math.hypot(...delta)||1))));
 const mark=dot(x,y,r,color,d.ed===2?'none':ink,.065)+
  line([x-r*.63,y],[x+r*.63,y],'white',r*.24,'butt')+
  (positive?line([x,y-r*.63],[x,y+r*.63],'white',r*.24,'butt'):'');
 const label=powerLabel(d,p,geometry);
 const text=label?lettering(0,0,p.value,label.size,ink,label.anchor,400,d.ed===2?serif:sans):'';
 return lead(a,tip)+line(start,tip,ink,.46,'butt')+line(start,tip,color,.35,'butt')+
  (hit?line(a,tip,'transparent',.65)+'<g data-frame="true">'+mark+'</g>':mark)+
  (label?at(label.pos,text,0,hit?'data-label="1"':''):'');
}
function powerLabel(d,p,geometry=powerGeometry(d,p)){
 if(!p.value)return null;
 const {tip,r}=geometry;
 const [dx,dy]=turn([1,0],p.rot);
 const pos=plus(tip,p.offset||[dx*(r+.18),dy*(r+.57)]);
 const size=Math.min(.75,(dy?2.55:10)/Math.max(1,stringWidth(p.value,1)));
 const width=stringWidth(p.value,size)*1.12;
 const left=pos[0]-width*(1-dx)/2;
 return {pos,size,anchor:dx===1?'start':dx===-1?'end':'middle',left,right:left+width};
}
function partArt(d,p,hit=false,rect=null){
 if(singleLead(p))return isPower(p)?powerArt(d,p,hit):electrodeArt(d,p,hit);
 if(p.type==='text'){
  const b=rect||pageBox(d),[cx,cy]=project(d,p.a),odd=p.rot%2;
  const width=stringWidth(p.value,p.size)+.7, factor=Math.min(1,((odd?b.h:b.w)-.22)/width);
  const dx=(odd?p.size*.8:width/2)*factor+.06,dy=(odd?width/2:p.size*.8)*factor+.06;
  const pos=[clamp(cx,b.x+dx,b.x+b.w-dx),clamp(cy,b.y+dy,b.y+b.h-dy)];
  return at(pos,group('scale('+factor+')',textShape(p,p.value,d)),90*p.rot);
 }
 return p.b?twoPin(d,p,hit):fixedPart(d,p);
}
function labelString(d,p){
 if(singleLead(p)||['wire','text','external'].includes(p.type))return '';
 let mode=p.lab||d.labels;
 if(mode==='auto')mode=d.view==='parts'||d.ed===3?'show':'hide';
 if(mode==='hide')return '';
 if(mode==='ref')return p.ref;
 if(['chip','led','display','slider','relay','relay4100','aaHolder','dipswitch','toggle','pushbutton','latch','header','battery','encoder','microphone','lightbar','reed'].includes(p.type)&&!p.lab&&d.view!=='parts'&&d.labels==='auto')return '';
 if(p.type==='chip'&&mode==='show'&&p.value)return d.view==='parts'?p.ref:'';
 if(p.type==='encoder'&&!p.lab&&d.labels==='auto')return p.value.split('-')[0];
 if(p.type==='resistor'&&d.ed===2&&resistCode(p.value))return p.value.replace(/(\d)[kK]$/,'$1 k').replace(/(\d)M$/,'$1 M').replace(/(\d)$/,'$1 ')+(p.value.endsWith('Ω')?'':'Ω');
 return p.value||(d.view==='parts'?tr(types[p.type][0]):'');
}
function labelInfo(d,p,rect=null){
 const content=labelString(d,p);if(!content)return null;
 const simple=d.ed===2&&d.view==='parts',fs=simple?.79:.69;
 rect=rect||pageBox(d);
 const w=Math.min(rect.w-.4,stringWidth(content,fs)+(simple?.24:.53)), h=1.03;
 const c=center(d,p);
 let offset=p.offset;
 if(!offset){
  const horizontal=p.b&&Math.abs(p.a[0]-p.b[0])>=Math.abs(p.a[1]-p.b[1]);
  offset=horizontal?[0,-1.01]:[1+w/2,0];
  if(!p.b)offset=[0,-(Math.max(...contacts(p).map(a=>a[1]))-Math.min(...contacts(p).map(a=>a[1])))/2-1.22];
  if(radialTypes.includes(p.type)){
   const a=project(d,p.a), b=project(d,p.b), v=minus(b,a), sign=p.side||1;
   offset=scale([-v[1],v[0]],-sign*(horizontal?1.07:.66+w/2)/(dist(a,b)||1));
  }
  if(p.type==='speaker')offset=[0,1.8];
  if(p.type==='thermistor')offset=[0,(p.side||-1)*-1.12];
  // A floating case carries its automatic caption with it. Hand-positioned
  // captions stay anchored to the pins for deliberate callout layouts.
  if(floatingCases.includes(p.type)||['microphone','buzzer','battery','aaHolder'].includes(p.type)||p.body){
   const [x,y]=bodyOffset(d,p),cy=c[1]+y;
   const radius=isBattery(p)?batterySize(p)[1]/2:({encoder:3.05,hall:1.03,microphone:1.42,buzzer:2.25,transistor:d.ed===2?1:1.59,led:d.ed===2?.79:1.32,phototransistor:d.ed===2?.79:1.13,speaker:3.06,
    electrolytic:({S:1.04,M:1.63,L:2.12})[packageSize(p)],ceramic:1.06,thermistor:1.02,resistor:1.14})[p.type]||1.03;
   const dy=radius+.82;
   let dir=p.type==='transistor'||y>=0?1:-1;
   if(cy+dy*dir<rect.y+.7||cy+dy*dir>rect.y+rect.h-.7)dir=-dir;
   offset=[x,y+dir*dy];
  }
  // Keep the automatic value on the clear side of folded legs. A user
  // may still place the caption independently, just as on a straight part.
  if((axialTypes.includes(p.type)||roundCases.includes(p.type))&&!p.body){
   const [x,y]=bodyOffset(d,p),lift=Math.hypot(x,y);
   if(lift){
    const n=[x/lift,y/lift],gap=.54+(Math.abs(n[0])*w+Math.abs(n[1])*h)/2;
    offset=scale(n,-gap);
    const [tx,ty]=plus(c,offset);
    if(tx-w/2<rect.x||tx+w/2>rect.x+rect.w||ty-h/2<rect.y||ty+h/2>rect.y+rect.h){
     const reach=({speaker:3.06,ldr:.94,diode:.83,signal:.83})[p.type]||.44;
     offset=scale(n,lift+reach+gap);
    }
   }
  }
 }
 const [cx,cy]=plus(c,offset);
 const pos=[clamp(cx,rect.x+w/2+.12,rect.x+rect.w-w/2-.12),clamp(cy,rect.y+.64,rect.y+rect.h-.64)];
 const fs2=Math.min(fs,(w-.22)/stringWidth(content,1));
 const body=(simple?'':box(-w/2,-h/2,w,h,d.ed===2?'#f9f66a':'#e0f4f6',h/2,ink,.06))+
  lettering(0,-.02,content,fs2,ink,'middle',400,simple?serif:sans);
 return {pos,body,html:at(pos,body)};
}
function art(d){
 const rect=pageBox(d);
 let content=d.boards?boardScene(d):board(d), labels='';
 for(const p of d.items){
  if(d.view==='parts'&&wireLike(p.type))continue;
  content+='<g>'+partArt(d,p,false,rect)+'</g>';
  const label=labelInfo(d,p,rect);
  if(label)labels+='<g>'+label.html+'</g>';
 }
 return definitions(content)+content+labels;
}
function svgText(d,metadata=true,scope='',mult=40,bounds=null,background=d.bg){
 // The downloadable artwork can use a different color from the editable
 // project stored in metadata. The checkerboard belongs only to the preview.
 const drawing=background===d.bg?d:{...d,bg:background};
 const {x,y,w,h}=bounds||pageBox(d);
 const json=metadata?'<metadata id="breadboard-project">'+esc(JSON.stringify(d))+'</metadata>':'';
 const content=(bounds?box(x,y,w,h,paperColor(drawing)):'')+art(drawing);
 return '<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="'+Math.round(w*mult)+'" height="'+Math.round(h*mult)+'" viewBox="'+[x,y,w,h].join(' ')+'"><title>'+esc(projectTitle(d))+'</title>'+json+(scope?namespaced(content,scope):content)+'</svg>';
}
