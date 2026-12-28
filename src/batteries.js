// The outlines below are in millimetres, including the terminal caps.
// Energizer 522 and E91 envelopes, and the Adafruit 3859 flat AA holder.
const batteryMM={battery:[26.5,48.5],aaHolder:[62.3,57]};
const isBattery=p=>Object.hasOwn(batteryMM,p.type);
function batterySize(p){
 const size=batteryMM[p.type].map(n=>n/pitchMM);
 return p.rot%2?size.reverse():size;
}
// Look along the local lead axis. Clear the board under the pins, and
// any other boards that would intersect the case, before placing it.
function batteryOffset(d,p){
 const [w,h]=batteryMM[p.type].map(n=>n/pitchMM);
 const c=center(d,p),left=d.rails===2?-5:-3;
 const boards=d.boards?d.boards.map(bounds):[{x:left,y:-1,r:11-left,b:d.rows}];
 const spans=[];
 for(const b of boards){
  const [x,y]=turn(minus([(b.x+b.r)/2,(b.y+b.b)/2],c),4-p.rot);
  const [dx,dy]=p.rot%2?[b.b-b.y,b.r-b.x]:[b.r-b.x,b.b-b.y];
  if(Math.abs(x)<(w+dx)/2+.6)spans.push([y-dy/2,y+dy/2]);
 }
 let top=2.5;
 for(const [a,b] of spans.sort((s,t)=>s[0]-t[0]))if(a<top+h+.6&&b>top-2.5)top=b+2.5;
 return turn([0,round(top+h/2)],p.rot);
}
function batteryArt(d,p,hit){
 const old=d.ed===2,holder=p.type==='aaHolder';
 const c=plus(center(d,p),bodyOffset(d,p));
 const terminals=holder?22.35:6.35,top=batteryMM[p.type][1]/2;
 let wires='';
 for(const [i,h] of [p.a,p.b].entries()){
  const sign=i?1:-1,start=project(d,h);
  const end=plus(c,turn([sign*terminals/pitchMM,(-top+.7)/pitchMM],p.rot));
  const bend=plus(end,turn([0,-1.47],p.rot));
  wires+=cable([start,bend,end],i?'#383941':'#ed3430',hit);
 }
 const art=holder?holderFace(p,old):nineVoltFace(p,old);
 return wires+at(c,group('scale('+(1/pitchMM)+')',art),p.rot*90,hit?'data-frame="1"':'');
}
function nineVoltFace(p,old){
 const metal=old?'#c9cbd1':grad('steel');
 let face='';
 for(const side of [-1,1]){
  const x=side*6.35,w=side<0?5.4:7.4;
  face+=box(x-w/2,-24.25,w,3.7,metal,.55,ink,.21)+line([x-w/2,-23.35],[x+w/2,-23.35],'#696b70',.23);
  if(side>0)face+=path('M3.4 -24.1H9.3V-23.6H3.4Z','#71757b',ink,.11);
 }
 const dark=old?'#43454d':'#292e35',band=old?'#efac66':'#cc7637';
 face+=box(-13.25,-21.7,26.5,45.95,dark,1.55,ink,.26)+
  path('M-13.25 -7V-20.15Q-13.25 -21.7 -11.7 -21.7H11.7Q13.25 -21.7 13.25 -20.15V-7Z',band,ink,.22)+
  box(-13.16,-7.65,26.32,1.07,'#ffe0a6')+
  box(-12.88,22.67,25.76,1.24,metal,.48,ink,.16);
 if(!old)face+=box(-12.86,-21.13,1.12,43.45,'#ffffff36',.47)+box(11.09,-21.2,1.79,43.7,'#00000038',.56)+
  path('M-11.81 -20.8H11.83','none','#ffd8a6',.46);
 for(const sign of [-1,1])face+=lettering(sign*6.35,-15.1,sign<0?'+':'−',6.4,ink,'middle',700);
 return face+lettering(0,7,p.value,Math.min(10.5,21/Math.max(1,stringWidth(p.value,1))),'white','middle',700);
}
function holderFace(p,old){
 const metal=old?'#c9cbd0':grad('aluminum');
 let face=box(-31.15,-28.5,62.3,57,old?'#50545d':'#2e3238',1.34,ink,.26);
 if(!old)face+=path('M-30.45 27.38V-27.65H30.21','none','#646971',.64)+
  path('M30.41 -27.36V27.59H-30.22','none','#14161a',.83);
 for(let i=0;i<4;i++){
  let bay=box(-7.38,-26.92,14.76,53.84,'#1d1f25',.96,'#76797d',.14)+
   box(-3.6,-26.9,7.2,1.62,metal,.32)+box(-4.5,26.03,9,.78,metal,.28);
  if(i<p.cells){
   // 14.5 mm diameter and 50.5 mm from the positive nub to the base.
   bay+=box(-2.55,-25.25,5.1,2.26,metal,.48,ink,.22)+
    box(-7.25,-23.69,14.5,48.94,old?'#286787':grad('aaBlue'),.97,ink,.22)+
    box(-7.25,-23.69,14.5,13.81,old?'#eeab55':grad('aaCopper'),.85,ink,.18)+
    box(-7.16,-10.46,14.32,.93,'#ffe3ae')+
    box(-6.98,23.98,13.96,1.27,metal,.38,ink,.14)+
    lettering(0,.15,'AA',5.45,'white','middle',700);
   if(!old)bay+=line([-5.22,-22.7],[-5.22,22.8],'#ffffff3f',.54);
   bay+=path('M-3.9 25.36L3.9 25.86L-3.9 26.12','none','#c4c8cb',.34);
  }else bay+=path('M-4 26.12L4 24.25L-4 22.38L4 20.51L-4 18.64L4 16.77','none','#c2c6cc',.82);
  bay+=lettering(0,-17.32,'+',6.67,i<p.cells?ink:'white','middle',700)+lettering(0,12.66,'−',6.5,'white','middle',700);
  face+=at([(i-1.5)*14.9,0],bay,i%2?180:0);
 }
 return face;
}
