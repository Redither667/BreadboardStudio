// Original parametric SVG parts. Lengths are in units of one hole pitch.
// Profile functions draw only the case. The renderer positions the leads.
const paints=new Map();
function definitions(body=''){
 if(!paints.size){
  const paint=(key,colors,attributes='x2="0" y2="100%"',radial=false)=>{
   const tag=radial?'radialGradient':'linearGradient';
   const stops=colors.map((c,i)=>'<stop offset="'+round(i/(colors.length-1))+'" stop-color="'+c+'"/>');
   paints.set(key,'<'+tag+' id="bb-'+key+'" '+attributes+'>'+stops.join('')+'</'+tag+'>');
  };
  paint('cone',['#997444','#dbbf98'],'gradientTransform="rotate(70 .5 .5)"');
  paint('gold',['#d2910b','#f7bc27','#ffeea4','#eba610','#ffe68e','#f0a60c']);
  paint('aaBlue',['#113653','#3a7696','#578eab','#276485','#175573','#183954','#0f2438'],'x2="100%" y2="0"');
  paint('aaCopper',['#a85526','#ec9a46','#ffd491','#edaa59','#d58b3b','#b5632b','#793318'],'x2="100%" y2="0"');
  paint('steel',['#626467','#b0b4b7','#f6f7f7','#a5a5ab','#727579'],'x2="38%" y2="100%"');
  paint('aluminum',['#a5a5a6','#b9babb','#f5f6f6','#e2e3e3','#929395'],'x1="35%" y1="8%" x2="70%" y2="99%"');
  paint('bevel',['#171619','#343235','#a4a5a7'],'x2="79%" y2="84%"');
  paint('barrel',['#4f4f51','#838385','#a6a6a7','#7b7b7d','#3b3b3d','#252527']);
  paint('band',['#a6a6a8','#d4d4d5','#e3e3e5','#c8c8ca','#89898a']);
  paint('rim',['#423f44','#b6b6b9','#676569','#312e32','#19181b'],'x1="6%" y1="71%" x2="98%" y2="73%"');
  paint('edge',['#1a191b','#ddd','#4d4b4e','#101012','#111011'],'x1="0" y1="55%" x2="95%" y2="86%"');
  paint('button',['#4d4b4f','#e6e6e4','#acaeb0','#77787a'],'x2="87%" y2="70%"');
  paint('plunger',['#3e3d40','#f7f7f8','#9d9d9e','#18181a','#0a0a0a'],'x2="96%" y2="35%"');
  paint('clay',['#efb342','#efb342','#efb342','#edb13f','#c37c16'],'cx=".55" cy=".48" r=".57"',true);
  paint('sleeve',['#f2ebf8','#a392cf','#7057af','#392666','#483372'],'x1="40%" y1="-2%" x2="14%" y2="99%"');
  paint('sensor',['#ffffff','#ecf6fa','#acccde','#7497ae'],'cx=".34" cy=".23" r=".87"',true);
  for(const [name,c] of Object.entries(colorMap)){
   const dark=mix(c,'#241320',.34);
   paint('lens-'+name,[mix(c,'#fff',.76),mix(c,'#fff',.48),mix(c,'#fff',.11),c,c,c,dark],
     'cx=".53" cy=".34" r=".69"',true);
   paint('lip-'+name,[c,c,mix(c,'#2e0d20',.24)],'x2="60%" y2="95%"');
  }
  if(artworkActive)customPaints();
 }
 return '<defs>'+[...paints].filter(([n])=>!body||body.includes(grad(n))).map(([,s])=>s).join('')+'</defs>';
}
function mix(a,b,t){
 const channels=s=>(s.length===4?s.replace(/[^#]/g,c=>c+c):s).slice(1).match(/../g).map(v=>parseInt(v,16));
 const other=channels(b);
 return '#'+channels(a).map((v,i)=>Math.round((1-t)*v+t*other[i]).toString(16).padStart(2,'0')).join('');
}
function lampCase(old,color){
 const c=colorMap[color];
 if(old){
  return dot(0,0,.75,c,ink,.06)+dot(0,0,.335,mix(c,'#fff',.25))+dot(.018,-.03,.155,mix(c,'#fff',.57))+
   path('M-.61 -.075A.625 .625 0 0 1 -.185 -.604','none','white',.064)+
   path('M.44 -.38Q.86 .30 .03 .66Q.58 .64 .67 .04Q.65 -.22 .44 -.38Z',mix(c,ink,.25),'none');
 }
 // A raised transparent lens, tinted skirt and a soft reflection under
 // the top rim. Mirror the full assembly together with the case.
 const base=oval(-.04,.19,1.01,1.035,grad('lip-'+color));
 const skirt=oval(0,-.04,.986,1.06,mix(c,'#fff',.25));
 const dome=oval(.05,-.285,.911,.998,grad('lens-'+color));
 const silhouette='M-.89 -.52C-.76 -1.56 .63 -1.5 .9 -.65Q1.11 -.11 .93 .51C.67 1.52 -.75 1.45 -1 .51Q-1.13 .04 -.89 -.52Z';
 const outline=path(silhouette,'none',ink,.052);
 const glint=path('M-.74 -.71Q-.51 -1.26 .11 -1.21Q-.5 -1.14 -.74 -.71Z','#fff','none');
 return group('rotate(20)',path(silhouette,c,'none')+base+skirt+dome+outline+glint);
}
function canCase(index){
 const radius=[.78,1.21,1.59][index],rim=[.032,.033,.036][index];
 // The sleeve is behind the foil face and catches light on the left.
 const sleeve=dot(-.25,.135,1,grad('sleeve'),ink,.055/radius);
 const face=dot(0,0,1,'#7057af')+dot(.02,0,.706,grad('aluminum'));
 const edge=path('M-.655 -.755A1 1 0 0 0 -.21 .976','none','#c3b9ea',rim)+
  path('M-.655 -.755A1 1 0 1 1 -.21 .976','none',ink,.055/radius);
 return group('scale('+radius+')',sleeve+face+edge);
}
function ceramicCase(index){
 const radius=[.47,.75,1][index],height=[.695,1,1][index];
 const shine=path('M.25 -.84C1.02 -.57 1.05 .47 .26 .86C.89 .39 .89 -.43 .25 -.84Z','#ffdc8a','none')+
  path('M.46 -.69Q1.02 -.18 .66 .49Q.92 -.19 .46 -.69Z','#fff2ca','none');
 return oval(0,0,radius,height,grad('clay'),ink,.067)+group('scale('+radius+' '+height+')',shine);
}
function notchCase(deep){
 const depth=deep?.246:0;
 const slot=(r,y,fill)=>path('M'+(-r)+' 0v'+depth+'a'+r+' '+y+' 0 0 0 '+(2*r)+' 0V0Z',fill,'none');
 return slot(.55,deep?.58:.49,grad('bevel'))+slot(.455,deep?.48:.393,deep?'#2b2b2d':'#4a4a4c');
}
function transistorCase(old,right){
 if(old)return path('M-.28 .135A1 1 0 1 0 -.28 1.865Z','#5d5c66',ink,.071);
 // The rounded barrel and the flat face share a single silhouette.
 if(right){
  // Looking across the curved back, the flat facet is behind the cap.
  const rim='M.52 .1L1.03 -.59L2.59 -.32L2.52 1.37L2.27 1.97C1.3 2.34 -.38 1.41 .52 .1Z';
  const top='M2.61 -.84C1.31 -1.53 .16 -.1 .88 1.02Q1.49 1.74 2.52 1.37Z';
  return group('rotate(3 1.5 .5)',path(rim,grad('rim'),ink,.049)+
   path('M2.52 1.37L2.27 1.97L2.09 1.5Z','#221f23','none')+path(top,'#706f74','none')+path('M.52 .1L1.03 -.59Q1.65 -1.28 2.61 -.84L2.52 1.37L2.27 1.97','none',ink,.054));
 }
 const roundTop='M-.95 -.69C-2.44 -1.47 -3.71 .22 -2.78 1.31';
 const shell=roundTop+'L-2.24 1.94Q-1.57 2.66 -.39 2.02L-.39 -.13Z';
 const face=roundTop+'Q-2.07 2.01 -.97 1.47Z';
 const flat='M-.95 -.69L-.39 -.13L-.39 2.02L-.97 1.47Z';
 return group('rotate(3 -1.6 .6)',path(shell,grad('rim'),'none')+path(face,'#89898d','none')+
  path(flat,'#343136','none')+path(shell,'none',ink,.054));
}
function diodeCase(glass,old){
 if(glass){
  // The cathode stripe and minus sign both face the second lead.
  const shape='M-.31 -.293H.31C.74 -.293 .74 .293 .31 .293H-.31C-.74 .293 -.74 -.293 -.31 -.293Z';
  return path(shape,'#de8aa0','none')+path('M.09 -.29H.3C.73 -.29 .73 .29 .3 .29H.09Z',ink,'none')+
   path('M-.48 -.12Q-.43 -.2 -.28 -.2H.35L.44 -.16H-.34Z','#fae3e3','none')+path(shape,'none',ink,.076);
 }
 const w=old?1.5:2,h=old?1.01:1.33;
 return box(-w/2,-h/2,w,h,grad('barrel'))+box(w*.2,-h/2,w*.3,h,grad('band'))+
  box(-w/2,-h/2,w,h,'none',0,ink,.056);
}
function resistor(value,old){
 if(localArtwork()?.[old?'resistor2':'resistor3'])return customResistor(value,old);
 const code=resistCode(value),shape='M-.83 -.36Q-.7 -.39 -.48 -.31H.48Q.7 -.39 .83 -.36C1.22 -.33 1.22 .33 .83 .36Q.7 .39 .48 .31H-.48Q-.7 .39 -.83 .36C-1.22 .33 -1.22 -.33 -.83 -.36Z';
 let s=path(shape,old?'#ceb192':'#e7c99a','none');
 if(code?.length===1)s+=box(-.1,-.31,.2,.62,ink);
 if(code?.length===3){
  const digits=code.map(n=>bands[n]);
  if(!old)digits.push(grad('gold'));
  for(const [i,c] of digits.entries()){
   const x=(old?[-.56,0,.56]:[-.68,-.26,.19,.73])[i],h=Math.abs(x)>.5?.68:.62;
   s+=box(x-.103,-h/2,.206,h,c);
  }
 }
 return s+path(shape,'none',ink,.064);
}
// The extrusion projects left and down. Pins always sit on the front face.
function raisedCase(x,y,w,h,depth,drop,front,side,bottom){
 const r=x+w,b=y+h;
 const border='M'+x+' '+y+'H'+r+'V'+b+'l'+(-depth)+' '+drop+'H'+(x-depth)+'V'+(y+drop)+'Z';
 return path(border,side,'none')+path('M'+x+' '+b+'H'+r+'l'+(-depth)+' '+drop+'H'+(x-depth)+'Z',bottom,'none')+
  box(x,y,w,h,front)+path(border,'none',ink,.058);
}
// The editor draws just the resting face. The simulator can wrap a moving
// piece without replacing the case, contacts, or edition-specific shading.
const restingFace=art=>art;
function relayCase(old,move=restingFace){
 const pin=(x,y)=>old?pinMark(x,y,true):dot(x,y,.193,'#cb51ac','white',.092);
 const body=old?box(-.51,-.5,4.02,8,'#5c5d66',0,ink,.07):
  raisedCase(-.51,-.5,4.02,8,.34,.32,'#878686','#4b4a4c','#323233');
 let top='';
 for(const x of [0,3]){
  // From the open throw to the coil: NO, NC, common, winding.
  const arm=y=>path('M-.14 '+y+'L.74 1H1.26V4H0','none','white',.111,'butt');
  top+=at([x,0],group('scale('+(x?-1:1)+' 1)',move(arm(1.5),arm(.5))));
 }
 let winding='M0 7V6.28C0 5.55 .88 5.52 1.00 6.14';
 for(let i=0;i<3;i++){
  const x=1+i*.74;
  winding+='c.09 .48 -.51 .46 -.42 -.02Q'+(x-.33)+' 5.71 '+(x+.14)+' 5.71';
  if(i<2)winding+='q.45 0 .6 .43';
 }
 top+=path(winding+'Q3 5.71 3 6.28V7','none','white',.105);
 for(const y of [0,2,4,7])for(const x of [0,3])top+=pin(x,y);
 return body+top;
}
const displayPaths={
 end:'M-1.64 -2.05V-2.32Q-1.64 -2.66 -1.3 -2.66H1.3Q1.64 -2.66 1.64 -2.32V-2.05Z',
 left:'M-1.64 -2.05H-1.05V-.33L-1.38 0H-1.64Z',
 middle:'M-1.38 0L-1.05 -.33H1.05L1.38 0L1.05 .33H-1.05Z'
};
function displayCase(old){
 // All seven segments lean together. The socket rows stay on the grid.
 const seg=d=>path(d,old?'#696b70':'#ffffff',old?'#48494c':'#b4b3b3',.055);
 const end=seg(displayPaths.end);
 const left=seg(displayPaths.left);
 const upper=end+left+group('scale(-1 1)',left);
 const middle=seg(displayPaths.middle);
 const numeral=group('translate(2 3) skewX(-8)',upper+middle+group('scale(1 -1)',upper));
 return box(-.5,-.5,5,7,old?'#ffffff':'#797a7b',0,ink,.056)+numeral+
  dot(3.85,5.4,.268,old?'#696b70':'white',old?'#48494c':'#aeabaa',.06);
}
function fixedCase(type,old,move=restingFace){
 const pin=(x,y)=>pinMark(x,y,old);
 switch(type){
  case 'button':
   if(old)return dot(0,1,1.26,'#5c5d67',ink,.069)+move(dot(0,1,.47,'#b0b0b4'))+pin(0,0)+pin(0,2);
   return dot(-.065,1.08,1.21,grad('edge'),ink,.06)+dot(0,.90,1.17,'#39383a',ink,.043)+
    pin(0,0)+pin(0,2)+dot(0,.86,.921,grad('button'))+
    move(oval(.055,.75,.608,.652,grad('plunger'))+dot(.115,.53,.568,'#8e8f8e'),
     dot(.01,.89,.57,grad('plunger'))+dot(.03,.81,.57,'#797a79'));
  case 'slider':
   if(old)return box(-.73,-.91,1.46,3.82,'#414145')+box(-.47,.045,.94,1.96,'#acacae')+
    move(box(-.37,.14,.74,.72,'#111112'))+box(-.47,-.91,.94,.16,ink)+box(-.47,2.75,.94,.16,ink)+
    [0,1,2].map(y=>dot(0,y,.13,'none','white',.045)).join('');
   return raisedCase(-.6,-.61,1.22,3.38,.27,.33,'#9e9c9c','#393639','#656267')+
    box(-.2,.35,.41,1.43,'#242224')+[0,1,2].map(y=>pin(0,y)).join('')+
    move(path('M-.06 .16L-.19 .31V.89H.25L.37 .74Z','#2a292a','none')+box(-.06,.16,.43,.58,'#ccc8c7'));
  case 'trimmer':
   if(old)return box(-.74,-1.74,3.48,3.48,'#98b7df',.2,ink,.069)+dot(1,0,.732,'white',ink,.06)+
    move(at([1,0],path('M-.67 0H.67','none','#b7b7b8',.34,'butt')+path('M-.67 .07H.67','none','#74777b',.26,'butt'),-29))+
    pin(0,0)+pin(2,-1)+pin(2,1);
   return raisedCase(-.33,-1.31,2.65,2.63,.23,.34,'#65a0d9','#4480bd','#214e8f')+
    dot(1,0,.748,'#eaeae8')+move(at([1,0],path('M-.70 0H.70M0 -.70V.70','none',ink,.29,'butt')+
     path('M-.70 .06H.65M-.06 -.65V.7','none','#858585',.243,'butt'),-17))+
    pin(0,0)+pin(2,-1)+pin(2,1);
  case 'relay':return relayCase(old,move);
  case 'regulator':
   return box(-.61,-.55,1.3,3.1,'#5b5d64',0,ink,.06)+box(.63,-.55,.31,3.1,'white',0,ink,.055)+[0,1,2].map(y=>pin(0,y)).join('');
 }
 throw Error('Unknown part '+type);
}
function profile(name,color='red',move){
 if(localArtwork()?.[name])return customProfile(name,color,move);
 if(name==='led3')return lampCase(false,color);
 if(name==='led2')return lampCase(true,color);
 if(name==='plus3')return path('M-.33 0H.33M0 -.33V.33','none',ink,.33,'butt')+
  path('M-.38 0H.38M0 -.38V.38','none','white',.28,'butt')+path('M-.31 0H.31M0 -.31V.31','none','#e62025',.142,'butt');
 if(name==='minus3')return box(-.49,-.225,.98,.45,'white',0,ink,.035)+box(-.355,-.097,.71,.194,'#456cca');
 if(name==='notch3'||name==='notchDeep3')return notchCase(name==='notchDeep3');
 if(name.startsWith('transistor'))return transistorCase(name.endsWith('2'),name.includes('Right'));
 if(name.startsWith('ceramic3'))return ceramicCase('SML'.indexOf(name.at(-1)));
 if(name.startsWith('electrolytic3'))return canCase('SML'.indexOf(name.at(-1)));
 if(name.startsWith('rectifier')||name.startsWith('glass'))return diodeCase(name.startsWith('glass'),name.endsWith('2'));
 if(name==='thermistor2'){
  let pins='';
  for(const sign of [-1,1]){
   const d='M'+(.89*sign)+' 0Q'+(.24*sign)+' 0 '+(.24*sign)+' -.52V-2.47';
   pins+=path(d,'none',ink,.345)+path(d,'none','#d98023',.19);
  }
  return pins+path('M-.45 -2.09L-.68 -3.04C-.84 -4.04 .84 -4.04 .68 -3.04L.45 -2.09Z','#f5b621',ink,.075);
 }
 return fixedCase(name.slice(0,-1),name.endsWith('2'),move);
}
