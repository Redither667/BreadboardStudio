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
  paint('gold',['#aa6e19','#f9ed62','#c68d29']);
  paint('steel',['#626467','#b0b4b7','#f6f7f7','#a5a5ab','#727579'],'x2="38%" y2="100%"');
  paint('aluminum',['#909093','#d2d3d1','#f7f8fa','#929496'],'x2="70%" y2="100%"');
  paint('bevel',['#141416','#313237','#a4a5a7'],'x2="79%" y2="84%"');
  paint('barrel',['#222126','#666569','#434247','#18191b']);
  paint('glass',['#d26f85','#eba8ba','#e391a8','#ac4056']);
  paint('pot',['#164b84','#2a5794','#739fdd'],'x2="70%" y2="100%"');
  paint('rim',['#24202a','#8e8b91','#2b2930'],'x2="95%" y2="38%"');
  paint('button',['#fff','#d8d8d8','#939498','#272729'],'cx=".35" cy=".22" r=".75"',true);
  paint('clay',['#ffe096','#f7bb4b','#eea832','#bf6418'],'cx=".77" cy=".35" r=".83"',true);
  paint('sleeve',['#352454','#55438e','#8a70d0'],'x2="100%" y2="35%"');
  for(const [name,c] of Object.entries(colorMap)){
   const dark=mix(c,'#241320',.34);
   paint('lens-'+name,['#ffffff',mix(c,'#ffffff',.68),mix(c,'#fff',.21),c,c,dark],
     'cx=".52" cy=".30" r="66%"',true);
   paint('lip-'+name,[dark,c,mix(c,'#ffffff',.28),dark],'x2="60%" y2="95%"');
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
  return dot(0,0,.75,c,ink,.059)+dot(0,0,.335,mix(c,'#fff',.25))+dot(.018,-.03,.155,mix(c,'#fff',.57))+
    path('M-.61 -.075A.625 .625 0 0 1 -.185 -.604','none','white',.064)+
    path('M.39 .478Q.605 .343 .60 .04','none',mix(c,'#181321',.29),.082);
 }
 const lip=oval(0,.21,1.01,1.03,grad('lip-'+color),ink,.057);
 const base=dot(0,0,1,mix(c,'#ffffff',.25),mix(c,'#130828',.4),.035);
 const lens=oval(0,-.26,.87,1.02,grad('lens-'+color),mix(c,'#1a0f0b',.42),.031);
 const glint=path('M-.52 -.94Q-.32 -1.19 -.035 -1.19','none',mix(c,'#fff',.8),.052);
 return group('rotate(20)',lip+base+lens+glint);
}
function canCase(index){
 const radius=[.78,1.21,1.59][index];
 return group('scale('+radius+')',
  dot(-.23,.12,1,grad('sleeve'),ink,.045)+
  dot(0,0,1,'#7057b6',ink,.039)+dot(.022,-.012,.71,grad('aluminum'))+
  path('M-.92 -.344A.97 .97 0 0 0 -.522 .809','none','#b4a4df',.038));
}
function ceramicCase(index){
 const radius=[.47,.75,1][index],height=[.695,1,1][index];
 return oval(0,0,radius,height,grad('clay'),ink,.046)+
  group('scale('+radius+' '+height+')',path('M.26 -.844Q.909 -.583 .807 .19','none','#ffe9b2',.083));
}
function notchCase(deep){
 const depth=deep?.246:0;
 const slot=(r,y,fill)=>path('M'+(-r)+' 0v'+depth+'a'+r+' '+y+' 0 0 0 '+(2*r)+' 0V0Z',fill,'none');
 return slot(.55,deep?.58:.49,grad('bevel'))+slot(.455,deep?.48:.393,deep?'#2b2b2d':'#4a4a4c');
}
function transistorCase(old,right){
 if(old)return path('M-.25 .135A1 1 0 1 0 -.25 1.865Z','#5d5c66',ink,.071);
 const dFace=(x,y,w,h)=>'M'+x+' '+y+'a'+w+' '+h+' 0 1 0 0 '+(1.75*h)+'Z';
 if(right){
  const base=path(dFace(2.19,-.25,1.28,1.24),grad('rim'),ink,.062);
  return group('rotate(2 1.44 .48)',base+path('M.52 .15L.97 -.55L2.55 -.98V1.3L2.18 1.92L1.05 1.07Z',grad('rim'),'none')+
   path(dFace(2.56,-.95,1.28,1.27),'#706f74',ink,.053));
 }
 const base=path(dFace(-.44,-.22,1.25,1.27),grad('rim'),ink,.062);
 const side=path('M-2.54 1.04L-1.82 1.84L-.46 2L-.48 -.22L-1 -.75Z',grad('rim'),'none')+
  path('M-.46 2L-1 1.49V-.75L-.46 -.22Z','#353337',ink,.04);
 return group('rotate(3 -1.62 .6)',base+side+path(dFace(-1,-.77,1.26,1.29),'#89898d',ink,.054));
}
function diodeCase(glass,old){
 const w=glass?1.25:old?1.5:2,h=glass?.56:old?.81:1.33;
 const s=box(-w/2,-h/2,w,h,glass?(old?'#e0849d':grad('glass')):(old?'#57575b':grad('barrel')),glass?h*.42:0,ink,.052);
 if(glass)return s+box(-w*.35,-h/2,w*.23,h,ink);
 return s+box(w*.2,-h/2,w*.3,h,old?'#d7d6d5':grad('steel'),0,ink,.048);
}
function resistor(value,old){
 if(localArtwork()?.[old?'resistor2':'resistor3'])return customResistor(value,old);
 const code=resistCode(value),shape='M-.83 -.36Q-.7 -.39 -.48 -.31H.48Q.7 -.39 .83 -.36C1.22 -.33 1.22 .33 .83 .36Q.7 .39 .48 .31H-.48Q-.7 .39 -.83 .36C-1.22 .33 -1.22 -.33 -.83 -.36Z';
 let s=path(shape,old?'#d0a380':'#e4cc9e','none');
 if(code?.length===1)s+=box(-.1,-.31,.2,.62,ink);
 if(code?.length===3){
  const digits=code.map(n=>bands[n]);
  if(!old)digits.push(grad('gold'));
  for(const [i,c] of digits.entries()){
   const x=(old?[-.56,0,.56]:[-.66,-.235,.16,.69])[i],h=Math.abs(x)>.5?.68:.62;
   s+=box(x-.108,-h/2,.216,h,c);
  }
 }
 return s+path(shape,'none',ink,.064);
}
function fixedCase(type,old){
 const pin=(x,y)=>pinMark(x,y,old);
 switch(type){
  case 'button':
   return dot(0,1,1.26,old?'#5c5d67':grad('button'),ink,.069)+
    dot(0,1,old?.52:.77,old?'#bdbdbf':grad('barrel'))+
    (old?'':dot(0,.86,.62,grad('steel')))+pin(0,0)+pin(0,2);
  case 'slider':
   return box(-.83,-.93,1.63,3.88,old?'#585961':'#636163',.06,ink,.06)+
    box(-.83,-.93,.22,3.88,'#363336')+box(.57,-.88,.21,3.76,'#bdbdc2')+
    box(-.47,-.3,.94,1.6,'#29262b',.04)+box(-.38,.59,.76,.64,'#111116',.08)+
    [0,1,2].map(y=>pin(0,y)).join('');
  case 'trimmer':
   return box(-.54,-1.45,3,3,old?'#9ab9e2':grad('pot'),.18,ink,.068)+
    (old?'':box(-.4,-1.45,2.86,2.78,'#69a3d8',.12))+
    dot(.97,0,.755,old?'white':grad('steel'),ink,.046)+
    at([.97,0],path(old?'M-.7 0H.7':'M-.53 0H.53M0 -.53V.53','none','#262728',.19),old?-26:-14)+
    pin(0,0)+pin(2,-1)+pin(2,1);
  case 'relay': {
   let s=box(-.7,-.63,4.4,8.26,old?'#5c5d66':'#89888d',0,ink,.07);
   const linework='M0 0L1.14 .71M0 1V2H.92V1M0 4H.92V3M0 7V6.5Q0 5.47 .51 5.47Q1 5.47 .81 6.1Q.6 6.36 .56 5.89Q.56 5.47 1.5 5.47';
   for(const x of [0,3]){
    s+=at([x,0],group('scale('+(x?-1:1)+' 1)',path(linework,'none','white',.097)));
    for(const y of [0,2,4,7])s+=pin(x,y);
   }
   return s;
  }
  case 'regulator':
   return box(-.61,-.55,1.3,3.1,'#5b5d64',0,ink,.06)+box(.63,-.55,.31,3.1,'white',0,ink,.055)+[0,1,2].map(y=>pin(0,y)).join('');
 }
 throw Error('Unknown part '+type);
}
function profile(name,color='red'){
 if(localArtwork()?.[name])return customProfile(name,color);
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
 return fixedCase(name.slice(0,-1),name.endsWith('2'));
}
