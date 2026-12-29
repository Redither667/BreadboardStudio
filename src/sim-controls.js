// Use the editor's profiles for the casing, pins and all moving parts.
// Only the moving layers have two positions. Neither a change of state
// nor a drag replaces the SVG target under the pointer.
const controlFaces=(up,down)=>'<g data-open>'+up+'</g><g data-closed>'+down+'</g>';
function syncLamp(c,current=0){
 // A logarithmic scale keeps 1–2 mA visible while leaving room up to 20 mA.
 // Quantize only the display to suppress solver noise at zero current.
 const knee=5e-6,full=.02;
 const light=c.failed?0:round(Math.log1p(clamp(current,0,full)/knee)/Math.log1p(full/knee));
 if(c.shownLight===light)return;
 c.shownLight=light;
 c.lamp.style.setProperty('--led-level',light);
}
function livePartArt(d,p,rect){
 const t=p.type,old=d.ed===2;
 const local=s=>at(project(d,p.a),s,p.rot*90);
 const mechanism=move=>local(profile(t+d.ed,'red',move));
 if(t==='slider')return mechanism(tab=>controlFaces(tab,at([0,1],tab)));
 if(t==='button'){
  // In the flat view the cap stays concentric with the two-pin housing.
  // In the oblique view the pressed cap leaves just a short sidewall.
  if(old)return mechanism(cap=>controlFaces(cap,dot(0,1,.37,'#86878e')));
  return mechanism(controlFaces);
 }
 if(t==='trimmer'){
  // Retain the printed slot angle at 50%. A short tick distinguishes
  // quarter-turns of a cross slot when the setting moves off centre.
  const dial=slot=>at([1,0],'<g data-dial>'+at([-1,0],slot)+
   '<g data-index style="display:none">'+line([0,-.76],[0,-.96],ink,.085)+'</g></g>');
  return '<g data-knob>'+mechanism(dial)+'</g>';
 }
 if(t==='relay')return mechanism(controlFaces);
 if(t==='relay4100')return local(relay4100Art(p,old,controlFaces));
 // Apply brightness to the original glass only, leaving the leads and + intact.
 if(t==='led')return twoPin(d,p,false,{wrapLens:art=>'<g data-lamp="'+p.id+'">'+art+'</g>'});
 if(t==='reed')return controlFaces(twoPin(d,p,false),twoPin(d,p,false,{closed:true}));
 if(t==='dipswitch')return local(extraFixed(d,{...p,bits:0},old,true));
 if(t==='toggle'||t==='pushbutton'){
  const face=bits=>extraFixed(d,{...p,bits},old);
  return local(controlFaces(face(0),face(1)));
 }
 return partArt(d,p,false,rect);
}
function syncMechanism(c){
 if(c.dial){
  const angle=round((c.wiper-.5)*270);
  if(angle!==c.dialAngle){
   c.dial.setAttribute('transform','rotate('+angle+')');
   c.dial.querySelector('[data-index]').style.display=angle?'':'none';
   c.dialAngle=angle;
  }
 }else if(c.levers&&c.shownBits!==c.bits){
  c.levers.forEach((el,i)=>el.setAttribute('x',dipLeverX(c.bits&(1<<i))));
  c.shownBits=c.bits;
 }else if(isRelay(c))c.element.classList.toggle('switched',c.picked);
 else if(simSwitch(c.type)||c.type==='pushbutton')c.element.classList.toggle('switched',c.closed);
}
function syncRange(el){
 const v=el.valueAsNumber,min=Number(el.min),max=Number(el.max);
 el.style.setProperty('--fill',(v-min)*100/(max-min)+'%');
 el.nextElementSibling.textContent=el.value+(el.dataset.unit||'%');
 el.setAttribute('aria-valuetext',el.nextElementSibling.textContent);
}
