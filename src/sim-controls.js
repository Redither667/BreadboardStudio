// Simulation-only geometry. Both faces are created before the SVG gradients
// are collected and namespaced. Switching never replaces a pointer target.
const controlFaces=(up,down)=>'<g data-open>'+up+'</g><g data-closed>'+down+'</g>';
function liveTrimmer(old){
 // Keep the housing, solder points and lighting fixed. The small radial
 // index identifies the setting even when the cross recess looks identical.
 const slot=old?path('M-.64 0H.64','none','#b8b9bc',.33,'butt')+
  path('M-.64 .05H.64','none','#5b5f65',.225,'butt'):
  path('M-.66 0H.66M0 -.66V.66','none','#303136',.28,'butt')+
  path('M-.65 .047H.64M-.046 -.63V.64','none','#85878b',.195,'butt');
 const index=path('M-.19 -.78H.19L0 -.39Z',old?'#1e3247':'#e2861b','#fff',.04);
 const face=dot(1,0,.784,old?'#fff':grad('aluminum'),old?'#343e4c':'#545660',.069)+
  (old?'':path('M.39 -.41Q.96 -1 1.59 -.42','none','#fff',.075));
 return '<g data-knob>'+profile('trimmer'+(old?2:3))+face+
  at([1,0],'<g data-dial>'+slot+index+'</g>')+'</g>';
}
function liveSlide(old){
 const shell=old?box(-.73,-.91,1.46,3.82,'#414145')+box(-.47,.045,.94,1.96,'#b9babc')+
  box(-.47,-.91,.94,.16,ink)+box(-.47,2.75,.94,.16,ink):
  raisedCase(-.6,-.61,1.22,3.38,.27,.33,'#9e9c9c','#393639','#656267')+
  box(-.29,.16,.6,1.71,'#262426',.065,ink,.045);
 const tab=old?box(-.37,.14,.74,.72,'#151519',.035)+
  path('M-.23 .36H.23M-.23 .56H.23','none','#727378',.064):
  raisedCase(-.21,.15,.6,.59,.16,.14,grad('band'),'#494748','#2b2929')+
  path('M-.12 .34H.3M-.12 .52H.3','none','#666664',.069);
 const pins=[0,1,2].map(y=>old?dot(0,y,.13,'none','white',.045):pinMark(0,y,false)).join('');
 return shell+pins+controlFaces(tab,at([0,1],tab));
}
function liveButton(old){
 // A depressed plunger sits inside its collar. The third edition loses the
 // visible sidewall and the highlight moves from the cap to the upper rim.
 if(old)return dot(0,1,1.26,'#5c5d67',ink,.069)+pinMark(0,0,true)+pinMark(0,2,true)+
  controlFaces(dot(0,1,.57,'#cbcbcf',ink,.064),
   dot(0,1,.68,'#282830')+dot(0,1.06,.425,'#93959a','#ebecef',.066));
 const pressed=dot(-.065,1.08,1.21,grad('edge'),ink,.06)+dot(0,.90,1.17,'#39383a',ink,.043)+
  pinMark(0,0,false)+pinMark(0,2,false)+dot(0,.86,.921,grad('button'))+
  dot(0,.86,.756,'#2d2c30')+dot(.01,.93,.544,'#65656a','#18181a',.056)+
  path('M-.6 .34Q-.04 -.19 .58 .31','none','#fafafb',.075);
 return controlFaces(profile('button3'),pressed);
}
function livePartArt(d,p,rect){
 const t=p.type,old=d.ed===2;
 const local=s=>at(project(d,p.a),s,p.rot*90);
 if(t==='trimmer')return local(liveTrimmer(old));
 if(t==='slider')return local(liveSlide(old));
 if(t==='button')return local(liveButton(old));
 if(t==='reed')return controlFaces(twoPin(d,p,false),twoPin(d,p,false,true));
 if(t==='dipswitch')return local(extraFixed(d,{...p,bits:0},old,true));
 if(t==='toggle'||t==='pushbutton'){
  const up=extraFixed(d,{...p,bits:0},old);
  let down=extraFixed(d,{...p,bits:1},old);
  if(t==='pushbutton'){
   // Shorter top face with a recessed, shadowed upper edge.
   down+=box(.41,-.38,2.18,.55,old?'#26272c':grad('bevel'),.052)+
    box(.59,.18,1.82,1.97,old?'#abadb3':grad('steel'),.11,ink,.055)+
    line([.84,1.93],[2.16,1.93],old?'#dedee1':'#f8fbff',.105);
  }
  return local(controlFaces(up,down));
 }
 return partArt(d,p,false,rect);
}
function syncMechanism(c){
 if(c.dial){
  const angle=round((c.wiper-.5)*270);
  if(angle!==c.dialAngle){
   c.dial.setAttribute('transform','rotate('+angle+')');
   c.dialAngle=angle;
  }
 }else if(c.levers&&c.shownBits!==c.bits){
  c.levers.forEach((el,i)=>el.setAttribute('transform','translate('+(c.bits&(1<<i)?.662:0)+' 0)'));
  c.shownBits=c.bits;
 }else if(simSwitch(c.type)||c.type==='pushbutton')c.element.classList.toggle('switched',c.closed);
}
function syncRange(el){
 const v=el.valueAsNumber,min=Number(el.min),max=Number(el.max);
 el.style.setProperty('--fill',(v-min)*100/(max-min)+'%');
 el.nextElementSibling.textContent=el.value+(el.dataset.unit||'%');
 el.setAttribute('aria-valuetext',el.nextElementSibling.textContent);
}
