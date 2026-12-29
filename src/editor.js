// Editing transactions keep the entire drawing, including the style, undoable.
let px=1;
function snapshot(){return JSON.stringify(D)}
function remember(before){
 if(snapshot()===before)return;
 undoStack.push(before);if(undoStack.length>100)undoStack.shift();redoStack=[];
 persist();
}
function persist(){
 // A linked example is a disposable copy. Leave both the main and legacy drafts untouched.
 if(linkedExample)return;
 try{localStorage.setItem(KEY,snapshot());storageOK=true}catch{storageOK=false}
}
function commitEdit(fn){
 const before=snapshot();fn();remember(before);
}
function change(fn,fit=false){commitEdit(fn);redraw(fit)}
function historyStep(back){
 const from=back?undoStack:redoStack,to=back?redoStack:undoStack;
 if(!from.length)return;
 if(viewFrame)flushView();
 to.push(snapshot());const old=current();D=JSON.parse(from.pop());resetTool();
 if(old&&D.items.some(p=>p.id===old.id&&p.type===old.type)&&!(D.view==='parts'&&wireLike(old.type)))selected=old.id;
 persist();
 redrawAnchored();
}
function setPosition(anchored=false){
 const b=simSession?.bounds??pageBox(D),W=$stage.clientWidth,H=$stage.clientHeight;
 const keep=W<570||innerHeight<=760?136:160;
 // Widely separated modules can require a subpixel pitch to fit on screen.
 const fit=Math.min(Math.max(1,W-42)/b.w,Math.max(1,H-keep)/b.h);
 const base=simSession?fit:Math.max(1,fit);
 if(anchored){
  // The old SVG is still mounted. Keep its world origin and pin pitch
  // in screen pixels, even if this undo changes the bounds of the paper.
  const old=$sheet.viewBox.baseVal;
  const before=[old.x+old.width/2,old.y+old.height/2],after=[b.x+b.w/2,b.y+b.h/2];
  pan=plus(pan,scale(minus(after,before),px));
  zoom=px/base;
 }else px=base*zoom;
 const width=b.w*px,height=b.h*px;
 if(!anchored)pan=[clamp(pan[0],-(W+width)/2+65,(W+width)/2-65),clamp(pan[1],-(H+height)/2+95,(H+height)/2-95)];
 const viewBox=[b.x,b.y,b.w,b.h].join(' ');
 if($sheet.getAttribute('viewBox')!==viewBox)$sheet.setAttribute('viewBox',viewBox);
 Object.assign($sheet.style,{width:width+'px',height:height+'px',top:((H-height)/2+pan[1])+'px',left:((W-width)/2+pan[0])+'px'});
 const percent=Math.round(100*zoom)+'%';
 if($('scaleBtn').textContent!==percent)$('scaleBtn').textContent=percent;
}
function adjustZoom(f,x,y){
 const z=clamp(zoom*f,Math.min(.3,zoom),Math.max(9,zoom,simSession?32*zoom/px:0));
 if(x!==undefined){
  const rect=$stage.getBoundingClientRect(),rel=[x-rect.left-rect.width/2,y-rect.top-rect.height/2];
  pan=minus(rel,scale(minus(rel,pan),z/zoom));
 }else pan=scale(pan,z/zoom);
 zoom=z;
}
function zoomTo(f){adjustZoom(f);setPosition();feedback()}
function fitView(){zoom=1;pan=[0,0];setPosition()}
function loc(e){
 const r=$sheet.getBoundingClientRect(),b=$sheet.viewBox.baseVal;
 return [(e.clientX-r.left)/px+b.x,(e.clientY-r.top)/px+b.y];
}
function inside(pos){
 const b=$sheet.viewBox.baseVal;return pos[0]>=b.x&&pos[0]<=b.x+b.width&&pos[1]>=b.y&&pos[1]<=b.y+b.height;
}
function draw(){
 $('workspace').style.setProperty('--paper-color',paperColor(D,screenBackground(D)));
 canvas.draw(D);
 feedback();
}
function redrawAnchored(){redraw(false,true)}
function redraw(fit=false,anchored=false){
 if(fit)fitView();else setPosition(anchored);
 if($('tiles').dataset.ed!==String(D.ed)){library();$('tiles').dataset.ed=D.ed}
 draw();inspect();refreshTools();
}
function resetTool(next='select'){
 placingModel='';multi.clear();
 boardSelection=null;dockTarget=null;tool=next;wireStart=null;waypoints=[];placingRot=0;selected=null;bodyOnly=false;
 $('floating').style.display='none';$('position').textContent='';
}
function chooseTool(next,model=''){
 // Once a wire's first socket is marked a two-terminal part can take
 // its place. A routed wire with bends always starts a fresh placement.
 const start=tool==='wire'&&!waypoints.length&&twoTerminals(next)?wireStart:null;
 resetTool(next);
 wireStart=start;
 placingModel=model;
 if(wireLike(next)&&D.view==='parts')change(()=>D.view='board');
 feedback(wireStart?ring(wireStart):'');inspect();refreshTools();
 $('inspector').scrollTop=0;closePanels();
}
function pick(id){
 resetTool();selected=id;feedback();inspect();refreshTools();
 if(id)$('inspector').scrollTop=0;
}
function markParts(parts){
 resetTool();
 if(parts.length===1)selected=parts[0].id;
 else for(const p of parts)multi.add(p.id);
}
function togglePart(id){
 const ids=new Set(chosenParts().map(p=>p.id));
 if(ids.has(id))ids.delete(id);else ids.add(id);
 markParts(D.items.filter(p=>ids.has(p.id)));
 feedback();inspect();refreshTools();$('inspector').scrollTop=0;
}
function handle(pos,which,kind=0){
 const r=clamp(5.7/px,.18,.4)*(kind===1?.78:1);
 return '<g data-handle="'+which+'">'+dot(...pos,Math.max(r,.3),'transparent')+
  dot(...pos,r,kind===2?'#14796d':'white','#0e7668',clamp(1.65/px,.045,.1))+
  (kind===1?at(pos,path('M-.095 0H.095M0 -.095V.095','none','#12675d',.047)):'')+'</g>';
}
let lastFeedback='';
function feedback(extra=''){
 if(simSession)return;
 let s=boardOutline();
 for(const p of chosenParts()){
  const el=canvas.body(p.id);
  if(el&&p.type!=='wire'){
   const b=el.getBBox(),pad=.2;
   s+='<rect x="'+(b.x-pad)+'" y="'+(b.y-pad)+'" width="'+(b.width+pad*2)+'" height="'+(b.height+pad*2)+'" rx=".27" fill="#248a720c" stroke="#0d7b6e" stroke-dasharray=".21 .13" stroke-width="'+clamp(1.4/px,.037,.114)+'"/>';
  }
  if(multi.size){
   if(p.type==='wire')s+=path(routePath(wirePoints(D,p)),'none','#11857288',.63);
   for(const h of contacts(p))s+=ring(h);
   continue;
  }
  if(p.type==='wire'){
   const pts=wirePoints(D,p);
   for(let i=0;i<pts.length-1;i++)if(dist(pts[i],pts[i+1])>1.15)s+=handle(mid(pts[i],pts[i+1]),'add'+i,1);
   for(let i=1;i<pts.length-1;i++)s+=handle(pts[i],'via'+(i-1),2);
  }
  if(p.b)s+=handle(project(D,p.a),'a')+handle(project(D,p.b),'b');
  else if(singleLead(p))s+=handle(project(D,p.a),'a');
  else if(p.type==='transistor')contacts(p).forEach((h,i)=>s+=handle(project(D,h),'pin'+i));
  else for(const h of contacts(p))s+=dot(...project(D,h),.21,'#e2fff388','#0d796b',.05);
 }
 s+=extra;
 if(lastFeedback!==s){$('feedback').innerHTML=s;lastFeedback=s}
}
function ring(pt){
 return dot(...project(D,pt),.45,'#2eaf9833','#118572',.096)+dot(...project(D,pt),.13,'#00826e');
}
function closePanels(){document.querySelectorAll('aside.visible').forEach(el=>el.classList.remove('visible'))}
function switchPanel(which){closePanels();$(which).classList.add('visible')}
function boardFit(p){
 return fits(D,p)&&(D.boards||!p.via||p.via.every(h=>inside(project(D,h))));
}
function setOption(key,raw){
 if(['module','dock','marks','railMode','railGap','moduleRows','assemblyRails','boardRot','connectors'].includes(key)){moduleOption(key,raw);return}
 if(key==='artwork'){changeArtwork(raw);return}
 if(key==='snapBends'){snapBends=raw==='true';inspect();return}
 const p=current();
 const v=['ed','rails','rows','size','count','positions','bits','bit','cells','mm','baseOffset'].includes(key)?Number(raw):['boxed','wide','socket'].includes(key)?raw==='true':raw;
 if(key==='powerMode'){powerTool.polarity=v;inspect();return}
 if(key==='powerDirection'||key==='powerLength'){
  const direction=key==='powerDirection';
  const value=v==='auto'||v===''?null:Number(v);
  if(!direction&&value!==null&&(!Number.isFinite(value)||value<.1||value>399)){
   toast(tr('请输入 0.1 到 399 之间的孔距数'));inspect();return;
  }
  if(tool==='power'){
   if(direction)powerTool.direction=value??'auto';
   else powerTool.length=value;
   inspect();return;
  }
  if(!p||!singleLead(p))return;
  const angle=direction?value??powerDefaults(D,p).angle:powerAngle(p);
  const length=direction?(p.body&&Math.hypot(...p.body)||null):value;
  change(()=>setPowerGeometry(p,angle,length));return;
 }
 if(key==='wireColor'||key==='wireStyle'){
  if(key==='wireColor')wireColor=v;else wireStyle=v;
  inspect();return;
 }
 if(key==='rails'&&v===1){
  const wired=D.items.filter(q=>contacts(q).some(h=>inner.includes(h[0])));
  if(wired.length){
   toast(formatText(tr('内侧电源轨已连接 {0}。请先移走这些引脚，接线已保留。'),wired.map(q=>q.ref).slice(0,6).join(separator())),4300);
   return;
  }
 }
 if(key==='rows'){
  if(!Number.isInteger(v)||v<6||v>100){toast(tr('行数范围为 6 到 100'));inspect();return}
  const reduced={...D,rows:v};
  const out=D.items.find(q=>!fits(reduced,q)||q.via?.some(h=>h[1]>v-.1));
  if(out){toast(formatText(tr('{0} 会超出画板，请先移动该元件'),out.ref));inspect();return}
 }
 if(['ed','rails','view','labels','rows','bg'].includes(key)){
  const next={...D,[key]:v};
  if(key==='rails'&&v===1)delete next.stripMarks;
  if(key==='rails'&&!D.boards)next.items=D.items.map(q=>{
   // Preserve world positions when the physical rail spacing changes.
   if(singleLead(q)&&q.free)return {...q,a:unproject(next,project(D,q.a)).map(round)};
   return q.legs?keepTransistorPosition(D,q,{...q},next):q;
  });
  const over=next.items.find(q=>q.body&&!fits(next,q));
  if(over){toast(formatText(tr('{0} 的主体会超出画板，请先调整位置'),over.ref));inspect();return}
  wireStart=null;waypoints=[];
  if(key==='view'&&v==='parts'&&(multi.size||wireLike(tool)||wireLike(p?.type)))resetTool();
  if(key==='rails'&&boardSelection)boardSelection=1;
  change(()=>D=next,key==='rows'||key==='rails');
  return;
 }
 if(!p)return;
 if(key==='polarity'&&isPower(p)){
  if(v!==p.polarity)change(()=>{
   p.polarity=v;
   if(v==='-'&&p.value===types.power[2])p.value='';
   else if(v==='+'&&!p.value)p.value=types.power[2];
  });
  return;
 }
 if(key==='scope'){bodyOnly=v==='body';inspect();cursor();return}
 if(key==='bit'){change(()=>p.bits^=1<<v);return}
 if(key==='cells'){change(()=>{p.cells=v;p.value=1.5*v+'V'});return}
 if(key==='baseOffset'){
  const layout=baseLayout(D,p);
  if(!layout||!baseOffsets.includes(v))return;
  const h=unproject(D,plus(project(D,layout.start),turn([v,1],layout.rot))).map(round);
  const next=moveTransistorPin(D,p,layout.index,h);
  if(!boardFit(next)){toast(tr('此处没有足够的孔位'));return}
  change(()=>D.items[D.items.indexOf(p)]=next);return;
 }
 if(['count','positions','wide','preset'].includes(key)){
  if(key==='preset'&&!v){$('inspector').querySelector('[data-field="value"]').select();return}
  const props=key==='preset'?preset(p.type,v):key==='positions'?{count:v,bits:p.bits&((1<<v)-1)}:{[key]:v};
  const next={...p,...props};
  // Keep pin 1 in place whenever possible. A narrower chip may need to
  // move sideways to reach the first row on the other side of the gap.
  if(p.type==='chip'&&dipWidth(next)!==dipWidth(p)){
   const m=D.boards?socket(D,p.a).m:null;
   const allowed=m?groupOf(D,m.id):null;
   const gap=(m?fieldOrigin(m)[0]:0)+5.5;
   const column=h=>(m?boardLocal(m,h):h)[0]-gap;
   const straddles=(q,a)=>column(a)*column(plus(a,turn([dipWidth(q),0],q.rot)))<0;
   const across=straddles(p,p.a);
   for(const dx of [0,1,-1,2,-2,3,-3]){
    const a=shifted(p.a,m?boardVector(m,[dx,0]):[dx,0]);
    if(across&&!straddles(next,a))continue;
    if(allowed&&!allowed.has(socket(D,a)?.m.id))continue;
    if(fits(D,{...next,a})){next.a=a;break}
   }
   if(across&&!straddles(next,next.a)){toast(tr('放不下这个封装，请先移开元件或增加行数。'));inspect();return}
  }
  if(!fits(D,next)){toast(tr('放不下这个封装，请先移开元件或增加行数。'));inspect();return}
  change(()=>Object.assign(p,next));return;
 }
 if(key==='ref'&&(!v.trim()||D.items.some(q=>p!==q&&q.ref===v.trim()))){toast(tr('位号不能为空或重复'));inspect();return}
 change(()=>{
  if(key==='mount')delete p.body;
  if(key==='route')p.via=route(p.a,p.b,v);
  else if(['lab','pack','mount','pinOrder'].includes(key)&&v==='auto')delete p[key];
  else p[key]=typeof v==='string'?v.trim():v;
  if(key==='color'&&p.type==='wire')wireColor=v;
 });
}
function route(a,b,style){
 const [x,y]=project(D,a),[X,Y]=project(D,b);
 if(x===X||y===Y){
  if(style!=='bend')return [];
  const dx=x===X?(x>5?-1.5:1.5):0,dy=y===Y?(y>3?-1.5:1.5):0;
  return [[x+dx,y+dy],[X+dx,Y+dy]].map(h=>unproject(D,h));
 }
 if(style==='hv')return [unproject(D,[X,y])];
 if(style==='vh')return [unproject(D,[x,Y])];
 if(style==='bend')return [unproject(D,[(x+X)/2,y]),unproject(D,[(x+X)/2,Y])];
 return [];
}
function placeCandidate(type,pos,snap=true){
 if(type==='power')return newPower(D,pos,powerTool,snap);
 if(singleLead({type}))return positionPower(D,makePart(D,type,pos,null,{rot:placingRot}),pos,snap);
 const h=nearest(D,pos,!leadParts.includes(type));
 let p=makePart(D,type,h,null,{rot:placingRot,...preset(type,placingModel)});
 if(type==='text'){
  p.a=unproject(D,pos.map(round));return p;
 }
 if(D.boards){
  if(!h||dist(h,pos)>(leadParts.includes(type)?1.15:3))return null;
  const module=socket(D,h).m;
  p.rot=(placingRot+(module.rot||0))%4;
  if(leadParts.includes(type)){
   const v=turn([types[type][3],0],p.rot);
   const allowed=bridgeTypes.includes(type)?null:groupOf(D,module.id);
   const goals=[plus(h,v),minus(h,v),plus(h,turn(v,1)),minus(h,turn(v,1))];
   let score=Infinity;
   goals.forEach((aim,i)=>{
    const b=nearestSocket(D,aim,false,allowed);
    const cost=dist(b,aim)+i*.61;
    if(!eq(h,b)&&cost<score){score=cost;p.b=b}
   });
   return p.b?p:null;
  }
  // Rigid parts use the local field of the board under the pointer.
  const ref=fieldOrigin(module),local=boardLocal(module,pos);
  const offsets=localPins(p).map(pt=>turn(pt,placingRot));
  const minX=Math.min(...offsets.map(t=>t[0])),maxX=Math.max(...offsets.map(t=>t[0]));
  const minY=Math.min(...offsets.map(t=>t[1])),maxY=Math.max(...offsets.map(t=>t[1]));
  let best,score=Infinity;
  for(const x of strips){
   if(overGap(p)&&placingRot%2===0&&(x+minX>4||x+maxX<7))continue;
   const y=clamp(Math.round(local[1]-ref[1]-(minY+maxY)/2),-minY,module.rows-1-maxY);
   const anchor=shifted(ref,[x,y]);
   p.a=boardPoint(module,anchor);
   const cost=dist(local,plus(anchor,[(minX+maxX)/2,(minY+maxY)/2]));
   if(cost<score&&fits(D,p)){score=cost;best=p.a}
  }
  p.a=best;return best?p:null;
 }
 if(leadParts.includes(type)){
  const v=turn([types[type][3],0],placingRot);
  let aim=plus(project(D,h),v);
  let b=nearest(D,aim);
  if(eq(h,b)||dist(project(D,b),aim)>1.2)b=nearest(D,minus(project(D,h),v));
  if(eq(h,b))return null;
  p.b=b;return p;
 }
 // Move a rigid footprint to the nearest valid anchor. DIP packages straddle the center channel.
 let best=null,score=Infinity;
 const offsets=localPins(p).map(pt=>turn(pt,placingRot));
 const minX=Math.min(...offsets.map(h=>h[0])),maxX=Math.max(...offsets.map(h=>h[0]));
 const minY=Math.min(...offsets.map(h=>h[1])),maxY=Math.max(...offsets.map(h=>h[1]));
 for(const x of strips){
  if(overGap(p)&&placingRot%2===0&&(x+minX>4||x+maxX<7))continue;
  let y=clamp(Math.round(pos[1]-(minY+maxY)/2),-minY,D.rows-1-maxY);
  p.a=[x,y];if(!fits(D,p))continue;
  const s=dist(pos,[x+(minX+maxX)/2,y+(minY+maxY)/2]);
  if(s<score){best=p.a;score=s}
 }
 p.a=best;return best?p:null;
}
function place(type,pos,repeat,snap){
 const p=placeCandidate(type,pos,snap);
 if(!p||!boardFit(p)){toast(tr('此处没有足够的孔位'));return}
 if(p.type==='text'){
  editName(tr('添加标注'),p.value,v=>{p.value=v;insert(p,repeat)},48);return;
 }
 insert(p,repeat);
}
function insert(p,repeat=false){
 if(!boardFit(p)){toast(tr('此处没有足够的孔位'));return}
 if(D.items.length>=1200){toast(tr('本图已达到 1200 项，请分图绘制'));return}
 const dup=occupied(p);
 const before=snapshot();
 D.items.push(p);
 if(wireLike(p.type)&&D.view==='parts')D.view='board';
 if(!repeat){resetTool();selected=p.id}
 remember(before);
 if(singleLead(p))redrawAnchored();else redraw();
 $('inspector').scrollTop=0;
 if(dup)toast(pinName(dup,D)+' '+tr('已有引脚，当前为叠放绘制'));
}
function occupied(p){
 const used=new Set(D.items.filter(q=>p.id!==q.id).flatMap(q=>contacts(q).map(h=>h.join())));
 return contacts(p).find(h=>used.has(h.join()));
}
function translate(p,delta){
 const q={...p};
 const move=h=>unproject(D,plus(project(D,h),delta)).map(round);
 q.a=move(p.a);
 if(p.b)q.b=move(p.b);
 if(p.legs)q.legs=p.legs.map(move);
 if(p.via)q.via=p.via.map(move);
 return q;
}
function tryMove(p,delta,snap){
 if(p.type==='text')return translate(p,delta.map(round));
 const target=plus(project(D,p.a),delta);
 if(singleLead(p))return positionPower(D,p,target,snap);
 // End pins remain on real holes while an entire object is moved.
 let best=null,score=Infinity;
 if(D.boards){
  for(const {at:h} of nearbySockets(D,target,1.25)){
   const cost=dist(h,target);
   if(cost>1.25||cost>=score)continue;
   const q=translate(p,minus(h,p.a));
   if(boardFit(q)){score=cost;best=q}
  }
  return best;
 }
 for(const x of [...strips,...rails(D)]){
  if(Math.abs(pitchX(D,x)-target[0])>2)continue;
  for(const y of [Math.round(target[1]),Math.floor(target[1]),Math.ceil(target[1])]){
   if(!isHole(D,[x,y]))continue;
   const shift=minus(project(D,[x,y]),project(D,p.a));
   const q=translate(p,shift),s=dist(shift,delta);
   if(s<score&&boardFit(q)){score=s;best=q}
  }
 }
 return best;
}
function rotateCurrent(){
 if(boardSelection){turnSelection(1);return}
 const p=current();
 if(!p&&tool==='power'){
  powerTool.direction=((powerTool.direction==='auto'?0:powerTool.direction)+90)%360;
  inspect();toast(formatText(tr('放置角度 {0}°'),powerTool.direction),950);return;
 }
 if(!p){if(types[tool]){placingRot=(placingRot+1)%4;toast(formatText(tr('放置角度 {0}°'),placingRot*90),950)}return}
 const q=clone(p);
 q.rot=(p.rot+1)%4;
 if(p.b||p.legs){
  const A=project(D,p.a),rotatePoint=h=>unproject(D,plus(A,turn(minus(project(D,h),A),1))).map(round);
  if(p.b)q.b=rotatePoint(p.b);
  if(p.legs)q.legs=p.legs.map(rotatePoint);
  if(q.via)q.via=q.via.map(rotatePoint);
 }
 if(p.offset)q.offset=turn(p.offset,1);
 if(p.body)q.body=turn(p.body,1);
 if(!p.b&&p.type!=='text'&&!singleLead(p)){
  const oldCenter=center(D,p),newCenter=center(D,q);
  const delta=minus(oldCenter,newCenter).map(Math.round);
  if(p.legs)Object.assign(q,translate(q,delta));
  else q.a=plus(q.a,delta).map(round);
 }
 if(!boardFit(q)){
  let best,s=Infinity;
  for(const h of holes(D)){
   const delta=minus(project(D,h),project(D,q.a));
   if(Math.hypot(...delta)>s||D.boards&&!groupOf(D,socket(D,p.a).m.id).has(socket(D,h).m.id))continue;
   const next=translate(q,delta);
   if(!boardFit(next))continue;
   s=Math.hypot(...delta);best=next;
  }
  if(!best){toast(tr('旋转后无法对准孔位，请先调整跨度'));return}
  Object.assign(q,best);
 }
 change(()=>Object.assign(p,q));
}
function duplicate(){
 const p=current();if(!p)return;
 const q=clone(p),base=makePart(D,p.type,p.a,p.b);
 q.id=base.id;q.ref=base.ref;
 let result=null;
 for(let i=1;i<(D.boards?100:D.rows)&&!result;i++)for(const shift of [[0,i],[0,-i],[i,0],[-i,0]]){
  const placed=translate(q,shift);if(boardFit(placed)&&!occupied(placed)&&(!D.boards||unpinned(p)||groupOf(D,socket(D,p.a).m.id).has(socket(D,placed.a).m.id))){result=placed;break}
 }
 if(result)insert(result);else toast(tr('没有足够的空孔位用于复制'));
}
function action(cmd){
 const p=current();
 if(cmd==='boards'){boardDialog();return}
 if(cmd==='trash'&&multi.size){change(()=>{D.items=D.items.filter(q=>!multi.has(q.id));resetTool()});return}
 if(cmd==='trash'&&boardSelection){removeBoard();return}
 if(['select','hand','wire','text'].includes(cmd)){chooseTool(cmd);return}
 if(['library','settings'].includes(cmd)){switchPanel(cmd);return}
 if(['rotate','copy','trash','flip','side','resetlabel','resetbody','back','front'].includes(cmd)&&!p&&cmd!=='rotate')return;
 switch(cmd){
  case 'undo':case 'redo': historyStep(cmd==='undo');break;
  case 'close':closePanels();break;
  case 'fit':fitView();feedback();break;
  case 'plus':case 'minus':zoomTo(cmd==='plus'?1.2:1/1.2);break;
  case 'more':case 'fewer':setOption('rows',D.rows+(cmd==='more'?1:-1));break;
  case 'rotate':rotateCurrent();break;
  case 'clipCopy':copySelection();break;
  case 'paste':pasteSelection();break;
  case 'copy':duplicate();break;
  case 'trash':change(()=>{D.items=D.items.filter(q=>q!==p);resetTool()});break;
  case 'front':case 'back':change(()=>{D.items=D.items.filter(q=>q!==p);D.items[cmd==='front'?'push':'unshift'](p)});break;
  case 'flip':change(()=>{
   [p.a,p.b]=[p.b,p.a];if(p.via)p.via.reverse();
   if(radialTypes.includes(p.type)||axialTypes.includes(p.type)||roundCases.includes(p.type))p.side=-(p.side||1);
   if(['microphone','buzzer','thermistor'].includes(p.type))p.side=-(p.side||-1);
  });break;
  case 'side':change(()=>{
   if(p.body){
    const a=floatingCases.includes(p.type)?p.rot*90-90:pinAngle(D,p);
    const [x,y]=orient(p.body,-a);
    const body=orient([x,-y],a);
    if(!fits(D,{...p,body})){toast(tr('翻转后的主体会超出画板'));return}
    p.body=body;
    if(p.face)p.face=-p.face;
   }else{
    if(radialTypes.includes(p.type)&&!mounting(D,p).bent)p.mount='bend';
    if(axialTypes.includes(p.type)&&!bodyOffset(D,p).some(Boolean))p.mount='bend';
    p.side=-(p.side||(floatingCases.includes(p.type)||['thermistor','microphone','buzzer'].includes(p.type)?-1:1));
   }
  });break;
  case 'resetbody':change(()=>{
   delete p.body;
   if(p.type==='transistor'){
    delete p.face;
    const layout=transistorLayout(D,p);
    if(layout?.offset!=null){
     p.rot=layout.rot;
     if(layout.offset)delete p.side;
    }
   }
  });break;
  case 'resetlabel':change(()=>delete p.offset);break;
  case 'title':editName(tr('图纸名称'),projectTitle(D),t=>change(()=>{D.title=t;D.defaultTitle=false}),64);break;
  case 'open':$('import').click();break;
  case 'examples':examplesDialog();break;
  case 'simulate':enterSimulation();break;
  case 'new':newDialog();break;
  case 'save':download(JSON.stringify(D,null,2),'application/json','.breadboard.json');break;
  case 'help':helpDialog();break;
  case 'bom':bomDialog();break;
  case 'export':exportDialog();break;
 }
}
function grab(e,kind,extra={}){
 drag={kind,id:e.pointerId,x:e.clientX,y:e.clientY,start:loc(e),moved:false,...extra};
 if(e.target instanceof Element&&e.target.isConnected)e.target.setPointerCapture?.(e.pointerId);
 e.preventDefault();
}
function canPlace(e,pos){
 if(!singleLead({type:tool}))return inside(pos);
 const r=$stage.getBoundingClientRect();
 return e.clientX>=r.left&&e.clientX<=r.right&&e.clientY>=r.top&&e.clientY<=r.bottom;
}
// Use the existing wire gesture. The first pin is the positive/anode
// end for polarized parts. A momentary switch keeps its rigid spacing.
const twoTerminals=t=>leadParts.includes(t)||t==='button';
function betweenPins(h){
 if(!wireStart||eq(wireStart,h))return null;
 if(tool==='wire')return makePart(D,tool,wireStart,h,{color:wireColor,via:waypoints.length?clone(waypoints):route(wireStart,h,wireStyle)});
 if(tool==='button'){
  const delta=minus(project(D,h),project(D,wireStart)).map(round);
  const rot=range(4).find(i=>eq(turn([0,2],i),delta));
  return rot===undefined?null:makePart(D,tool,wireStart,null,{rot});
 }
 let rot=(placingRot+(D.boards?socket(D,wireStart).m.rot||0:0))%4;
 if(isBattery({type:tool})){
  const [x,y]=minus(project(D,h),project(D,wireStart));
  rot=(4+Math.round(Math.atan2(y,x)*2/Math.PI))%4;
 }
 return makePart(D,tool,wireStart,h,{rot,...preset(tool,placingModel)});
}
function preview(e,pos,h=null){
 if(!canPlace(e,pos)){feedback();return}
 if(wireStart&&tool!=='wire'){
  h??=nearest(D,pos);
  const p=betweenPins(h);
  const show=p&&(!D.boards||dist(h,pos)<=1.15)&&boardFit(p);
  feedback(ring(wireStart)+(show?'<g opacity=".77">'+partArt(D,p)+'</g>'+ring(h):''));return;
 }
 if(tool==='wire'){
  h??=nearest(D,pos);
  if(D.boards&&dist(h,pos)>1.15&&!wireStart){feedback();return}
  if(!wireStart){feedback(ring(h));return}
  const bend=e.shiftKey&&!drag?bendAt(e,pos,h):null;
  const via=(bend||waypoints.length)?waypoints:route(wireStart,h,wireStyle);
  const pts=[wireStart,...via],target=bend?bend.point:h;
  if(!eq(pts.at(-1),target))pts.push(target);
  const cablePart=pts.length<2?'':cable(pts.map(t=>project(D,t)),colorMap[wireColor]);
  const mark=bend?bendGuide(bend)+dot(...project(D,target),.18,'#14796d'):ring(h);
  feedback('<g opacity=".78">'+cablePart+'</g>'+ring(wireStart)+mark);return;
 }
 if(!types[tool])return;
 const p=placeCandidate(tool,pos,!e.altKey);
 if(!p||!fits(D,p)){feedback();return}
 feedback('<g opacity=".77">'+partArt(D,p)+'</g>'+contacts(p).map(h=>ring(h)).join(''));
}
function endWire(h,repeat){
 if(!wireStart||eq(h,wireStart)){toast(tr('请选择另一个孔位作为终点'));return}
 const p=betweenPins(h);
 if(!p||!boardFit(p)){
  toast(tr(!p?'轻触按钮的两脚须同排或同列，相距两个孔距。':D.boards&&!bridgeTypes.includes(tool)?'小型元件不能跨接独立的板件':'此处没有足够的孔位'));
  wireStart=null;feedback();cursor();return;
 }
 wireStart=null;waypoints=[];
 insert(p,tool==='wire'||repeat);
}
const bendAt=(e,pos,near)=>wireBend(D,pos,snapBends&&!e.altKey,near);
const bendLabel=(point,snapped)=>snapped?formatText(tr('折点对齐 {0}'),pinName(point,D)):tr('自由折点');
function bendGuide({point,snapped}){
 showPosition(bendLabel(point,snapped));
 return snapped?'<g data-bend-snap>'+dot(...project(D,point),.5,'none','#118572',clamp(1.8/px,.045,.1))+'</g>':'';
}
$('tiles').addEventListener('pointerdown',e=>{
 const tile=e.target.closest('[data-kind]');
 if(!tile||e.button!==0)return;
 // Do not remove the captured tile until the drag is done.
 const kind=tile.dataset.kind;
 chooseTool(kind,tile.dataset.model);grab(e,'palette',{type:kind});
});
$('tiles').addEventListener('click',e=>{
 const el=e.target.closest('[data-kind]');if(el&&e.detail===0)chooseTool(el.dataset.kind,el.dataset.model);
});
let lastBend=null;
$stage.addEventListener('pointerdown',e=>{
 if(e.button===2||drag)return;
 if(viewFrame)flushView();
 closePanels();
 if(simSession){
  document.activeElement?.blur();
  simSession.blockClick=space||e.button===1;
  if(!simSession.blockClick&&e.target.closest('[data-knob]'))return;
  grab(e,'pan',{origin:pan});cursor();return;
 }
 const pos=loc(e);
 if(space||tool==='hand'||e.button===1){grab(e,'pan',{origin:pan});cursor();return}
 if(!canPlace(e,pos)){if(tool==='select')pick(null);return}
 if(twoTerminals(tool)){
  const h=nearest(D,pos);
  if(D.boards&&dist(h,pos)>1.15&&!(wireStart&&tool==='wire'&&e.shiftKey)){toast(tr('请靠近孔位接线'));return}
  if(wireStart){
   if(tool==='wire'&&e.shiftKey){
    if(waypoints.length>=64){toast(tr('每根线最多 64 个折点'));return}
    waypoints.push(bendAt(e,pos,h).point);preview(e,pos,h);
   }else endWire(h,e.shiftKey);
  }else{wireStart=h;waypoints=[];grab(e,'wire');feedback(ring(h));cursor()}
  return;
 }
 if(tool!=='select'){place(tool,pos,e.shiftKey,!e.altKey);return}
 const obj=e.target.closest('[data-part]'),ctrl=e.target.closest('[data-handle]');
 if(!obj&&!ctrl){startBoardDrag(e,pos);return}
 if(e.shiftKey||e.metaKey||e.ctrlKey){
  const id=obj?Number(obj.dataset.part):selected;
  if(id)togglePart(id);
  e.preventDefault();return;
 }
 const handleKey=ctrl?.dataset.handle;
 if(obj&&Number(obj.dataset.part)!==selected)pick(Number(obj.dataset.part));
 const p=current();if(!p)return;
 if(handleKey?.startsWith('via')){
  if(lastBend&&lastBend.id===p.id&&lastBend.key===handleKey&&performance.now()-lastBend.at<400){
   lastBend=null;change(()=>p.via.splice(Number(handleKey.slice(3)),1));return;
  }
  lastBend={id:p.id,key:handleKey,at:performance.now()};
 }else lastBend=null;
 const isLabel=e.target.closest('[data-label]');
 const adjustBody=movableBody(p)&&(bodyOnly||e.altKey&&!singleLead(p)||e.target.closest('[data-frame]'));
 const kind=handleKey?'handle':isLabel?'label':adjustBody?'body':'move';
 const info=isLabel?(singleLead(p)?powerLabel(D,p):labelInfo(D,p)):null;
 grab(e,kind,{p,original:clone(p),before:snapshot(),handleKey,anchor:info?.pos});
});
function showPosition(value){
 const el=$('position');
 if(el.textContent!==value)el.textContent=value;
}
function hoverCanvas(e){
 const pos=loc(e),h=inside(pos)&&!(singleLead({type:tool})&&e.altKey)?nearest(D,pos):null;
 const key=e.target?.closest('[data-handle]')?.dataset.handle;
 const point=key?.startsWith('via')&&current()?.via?.[Number(key.slice(3))];
 if(point){showPosition(bendLabel(point,isHole(D,point)));return}
 const lead=key?.startsWith('pin')&&current()?.type==='transistor'?bjtOrder(current())[Number(key.slice(3))]+' · ':'';
 showPosition(h&&dist(project(D,h),pos)<.66?lead+pinName(h,D):'');
 if(tool!=='select'&&tool!=='hand')preview(e,pos,h);
}
// A drag can deliver several input samples between display refreshes. Keep
// the newest sample and flush it synchronously on release, including touch.
window.addEventListener('pointermove',e=>{
 if($dialog.open)return;
 const g=drag;
 if(!g){
  if(!$stage.contains(e.target))return;
  hoverPoint=pointerSample(e);
  if(!simSession&&!viewFrame)hoverCanvas(e);
  return;
 }
 if(e.pointerId!==g.id)return;
 if(!g.moved){
  // On a fitted board an old off-center bend can be only one pixel from its hole.
  const threshold=g.handleKey?.startsWith('via')&&e.pointerType==='mouse' ? .75 : 3;
  if(Math.hypot(e.clientX-g.x,e.clientY-g.y)<=threshold)return;
  g.moved=true;lastBend=null;
  if(g.kind==='board')cursor();
 }
 g.pending=e;
 if(!g.frame)g.frame=requestAnimationFrame(()=>{
  g.frame=null;
  if(drag===g)moveDrag(g,g.pending);
 });
});
function moveDrag(g,e){
 const delta=[e.clientX-g.x,e.clientY-g.y];
 if(g.kind==='board'){previewBoard(g,delta,e.altKey);return}
 if(g.kind==='pan'){pan=plus(g.origin,delta);setPosition();return}
 const pos=loc(e);
 if(g.kind==='palette'||g.kind==='wire'){
  const f=$('floating');
  if(g.kind==='palette'&&!canPlace(e,pos)){
   f.textContent=toolTitle();Object.assign(f.style,{display:'block',left:(e.clientX-$stage.getBoundingClientRect().left+13)+'px',top:(e.clientY-$stage.getBoundingClientRect().top-10)+'px'});
  }else f.style.display='none';
  preview(e,pos);return;
 }
 const {p,original,handleKey}=g;
 let q={...original},extra='';
 if(g.kind==='handle'){
  if(original.type==='transistor'){
   const index=Number(handleKey.slice(3)),h=nearest(D,pos),point=project(D,h);
   q=moveTransistorPin(D,original,index,h);
   g.invalidReason=dist(point,pos)>1.15?tr('请靠近孔位接线'):
    !distinctLegs(q)?tr('三个引脚须插入不同的孔位'):
    !boardFit(q)?tr('小型元件不能跨接独立的板件'):'';
   g.invalid=!!g.invalidReason;
   // Replace the whole preview so going back to a preset clears free pin data.
   g.p=D.items[D.items.indexOf(p)]=g.invalid?original:q;
   canvas.edit(D,g.p);
   feedback(g.invalid?dot(...point,.48,'#ab434331','#b83232',.1):ring(h));
   showPosition(bjtOrder(original)[index]+' · '+(g.invalid?tr('无法连接'):pinName(h,D)));return;
  }
  if(singleLead(original)){
   q=positionPower(D,original,pos,!e.altKey);
   q.body=minus(powerGeometry(D,original).tip,project(D,q.a)).map(round);
   if(!q.free)extra=ring(q.a);
   showPosition(q.free?tr('自由放置，未连接孔位'):pinName(q.a,D));
  }else if(handleKey==='a'||handleKey==='b'){
   q[handleKey]=nearest(D,pos);extra=ring(q[handleKey]);
   if(original.body||original.type==='external'||isBattery(original))q.body=minus(plus(center(D,original),bodyOffset(D,original)),center(D,q)).map(round);
   if(D.boards){
    g.invalid=dist(q[handleKey],pos)>1.15||!fits(D,q);
    if(g.invalid){
     Object.assign(p,original);if(!original.body)delete p.body;
     canvas.edit(D,p);feedback(dot(...q[handleKey],.48,'#ab434331','#b83232',.1));
     showPosition(tr('无法连接'));return;
    }
   }
   showPosition(pinName(q[handleKey],D));
  }else{
   const add=handleKey.startsWith('add'),idx=Number(handleKey.slice(3));
   if(add&&q.via.length>=64)return;
   const bend=bendAt(e,pos);
   q.via=original.via.slice();q.via.splice(idx,add?0:1,bend.point);
   extra=bendGuide(bend);
  }
 }else if(g.kind==='body'){
  q.body=plus(bodyOffset(D,original),minus(pos,g.start)).map(round);
  if(singleLead(q)){
   // Only swinging the symbol reorients its caption. Reconnecting the
   // white endpoint keeps both the symbol and the label stationary.
   const [x,y]=q.body;
   q.rot=Math.abs(x)>Math.abs(y)?(x>0?1:3):(y>0?2:0);
  }
 }else if(g.kind==='label'){
  const origin=singleLead(p)?powerGeometry(D,p).tip:center(D,p);
  q.offset=minus(plus(g.anchor,minus(pos,g.start)),origin).map(round);
 }else q=tryMove(original,minus(pos,g.start),!e.altKey);
 if(D.boards&&g.kind==='move'&&!q){
  if(!g.invalid){g.invalid=true;Object.assign(p,original);canvas.edit(D,p);feedback()}
  return;
 }
 if(q&&boardFit(q)){
  if(!g.invalid&&g.kind==='move'&&eq(p.a,q.a)&&p.free===q.free)return;
  g.invalid=false;
  Object.assign(p,q);
  if(g.kind==='body'&&p.face&&bodySide(original)!==bodySide(q))delete p.face;
  if(singleLead(p)&&p.body)delete p.tilt;
  canvas.edit(D,p);feedback(extra);
  if(g.kind==='move'&&p.type!=='text')showPosition(p.free?tr('自由放置，未连接孔位'):pinName(p.a,D));
 }
}
const draggingBend=g=>g?.kind==='handle'&&/^(add|via)/.test(g.handleKey);
function finishDrag(e,canceled=false){
 const g=drag;if(!g||g.id!==e.pointerId)return;
 if(g.frame)cancelAnimationFrame(g.frame);
 if(!canceled){
  if(g.moved&&draggingBend(g))moveDrag(g,e);
  else if(g.frame)moveDrag(g,g.pending);
 }
 drag=null;
 if(simSession){
  simSession.blockClick||=g.moved||canceled;
  cursor();return;
 }
 if(draggingBend(g))showPosition('');
 const pos=g.kind==='palette'||g.kind==='wire'?loc(e):null;
 $('floating').style.display='none';
 if(canceled){
  if(g.before)D=JSON.parse(g.before);resetTool();redraw();return;
 }
 if(g.kind==='board'){finishBoard(g);cursor();return}
 if(g.kind==='palette'){
  if(g.moved&&canPlace(e,pos)){
   if(g.type==='wire'){const h=nearest(D,pos);if(!D.boards||dist(pos,h)<1.15){wireStart=h;feedback(ring(wireStart))}}
   else place(g.type,pos,e.shiftKey,!e.altKey);
  }
 }else if(g.kind==='wire'){
  const h=nearest(D,pos);
  if(g.moved&&inside(pos)&&(!D.boards||dist(h,pos)<1.15)&&!eq(h,wireStart))endWire(h,e.shiftKey);
  else if(tool!=='wire'){
   wireStart=null;
   if(!g.moved||inside(pos)&&eq(h,nearest(D,g.start)))place(tool,g.start,e.shiftKey,!e.altKey);
   else toast(tr('请靠近孔位接线'));
  }
 }else if(g.before&&g.moved){
  if(g.invalid){
   D=JSON.parse(g.before);redraw();
   toast(g.invalidReason||(g.kind==='handle'&&!bridgeTypes.includes(g.p.type)?tr('小型元件不能跨接独立的板件'):tr('此处没有足够的孔位')));return;
  }
  remember(g.before);
  // The live part and its caption are already current. Only expanding or
  // shrinking the paper can change the placement of other captions.
  const b=pageBox(D),v=$sheet.viewBox.baseVal;
  if([b.x-v.x,b.y-v.y,b.w-v.width,b.h-v.height].some(n=>Math.abs(n)>.0001))redrawAnchored();
  else{inspect();refreshTools()}
  const used=occupied(g.p);
  if(used&&!['label','body'].includes(g.kind))toast(pinName(used,D)+' '+tr('已有引脚，当前为叠放绘制'));
 }
 cursor();if(!wireStart)feedback();
}
window.addEventListener('pointerup',e=>finishDrag(e));
window.addEventListener('pointercancel',e=>finishDrag(e,true));
$stage.addEventListener('pointerleave',()=>{hoverPoint=null;if(!drag){$('position').textContent='';feedback()}});
$stage.addEventListener('dblclick',e=>{
 if(simSession)return;
 const el=e.target.closest('[data-part]'),p=current();
 if(!el||!p||p.type==='wire'||Number(el.dataset.part)!==p.id)return;
 editName(formatText(tr('编辑{0}'),tr(types[p.type][0])),p.value,val=>change(()=>p.value=val),48);
});
$stage.addEventListener('contextmenu',e=>{e.preventDefault();if(!drag&&!simSession)chooseTool('select')});
// Browsers report wheels and trackpads through the same event. Keep the
// preference per browser so it never travels with a drawing or an undo step.
const scrollKey='breadboard-studio.scroll';
const mac=/Mac/.test(navigator.platform)||navigator.userAgentData?.platform==='macOS';
let scrollMode='auto',viewFrame=0,hoverPoint=null,pinch=null;
const scrollPans=(mode=0)=>scrollMode==='pan'||(scrollMode==='auto'&&mac&&mode===0);
try{
 const saved=localStorage.getItem(scrollKey);
 if(saved==='pan'||saved==='zoom')scrollMode=saved;
}catch{}
// Accumulate every delta, including momentum, but update the SVG viewport
// and the current wire/part preview only once per display frame.
function flushView(){
 cancelAnimationFrame(viewFrame);viewFrame=0;
 setPosition();
 if(drag||$dialog.open||simSession)return;
 if(tool==='select'||tool==='hand'||!hoverPoint)feedback();
 if(hoverPoint)hoverCanvas(hoverPoint);
}
function scheduleView(point){
 hoverPoint=pointerSample(point);
 if(!viewFrame)viewFrame=requestAnimationFrame(flushView);
}
$stage.addEventListener('wheel',e=>{
 e.preventDefault();
 if(drag||pinch||$dialog.open)return;
 const unit=e.deltaMode===1?16:e.deltaMode===2?$stage.clientHeight:1;
 if(scrollPans(e.deltaMode)&&!e.ctrlKey&&!e.metaKey){
  pan=minus(pan,[e.deltaX*unit,e.deltaY*unit]);
 }else{
  const factor=Math.exp(clamp(-e.deltaY*unit*(e.ctrlKey?.01:.002),-.5,.5));
  adjustZoom(factor,e.clientX,e.clientY);
 }
 scheduleView(e);
},{passive:false});
// WebKit gives cumulative magnification. Keep one anchor through the pinch
// and ignore the companion wheel stream until the native gesture ends.
$stage.addEventListener('gesturestart',e=>{
 e.preventDefault();
 if(drag||$dialog.open)return;
 const r=$stage.getBoundingClientRect();
 const point=e.clientX>=r.left&&e.clientX<r.right&&e.clientY>=r.top&&e.clientY<r.bottom
  ?e:hoverPoint||{clientX:r.left+r.width/2,clientY:r.top+r.height/2};
 pinch={clientX:point.clientX,clientY:point.clientY,scale:1};
},{passive:false});
$stage.addEventListener('gesturechange',e=>{
 e.preventDefault();
 if(!pinch||drag||$dialog.open||!Number.isFinite(e.scale)||e.scale<=0)return;
 adjustZoom(e.scale/pinch.scale,pinch.clientX,pinch.clientY);
 pinch.scale=e.scale;
 scheduleView(pinch);
},{passive:false});
window.addEventListener('gestureend',e=>{
 if(pinch)e.preventDefault();
 pinch=null;
},{passive:false});
$('query').addEventListener('input',()=>{library();$('tiles').scrollTop=0});
$('category').addEventListener('change',()=>{
 $('query').value='';library();$('tiles').scrollTop=0;$('category').blur();
});
document.addEventListener('click',e=>{
 const el=e.target.closest('button');if(!el||$dialog.open||el.disabled)return;
 if(simSession){
  if(['minus','plus','fit','library','settings','close'].includes(el.dataset.cmd))action(el.dataset.cmd);
  else simSession.click(el);
  return;
 }
 if(el.dataset.module&&el.closest('#tiles')){addBoard(el.dataset.module);return}
 if(el.dataset.dock){dockBoard(el.dataset.dock);return}
 if(el.dataset.release){splitBoard(el.dataset.release);return}
 if(el.dataset.mode)setOption('view',el.dataset.mode);
 if(el.dataset.set)setOption(el.dataset.set,el.dataset.val);
 if(el.dataset.cmd)action(el.dataset.cmd);
});
$('inspector').addEventListener('change',e=>{
 const key=e.target.dataset.field;
 if(key)setOption(key,e.target.value);
});
function pointerSample(point,keys=point){
 return {clientX:point.clientX,clientY:point.clientY,altKey:keys.altKey,shiftKey:keys.shiftKey};
}
// Toggle precision placement without requiring another pointer movement.
function updateBendModifiers(e){
 if(simSession||e.repeat||$dialog.open||!['Alt','Shift'].includes(e.key))return;
 if(draggingBend(drag)&&drag.moved&&e.key==='Alt'){
  drag.pending=pointerSample(drag.pending,e);
  if(!drag.frame)moveDrag(drag,drag.pending);
 }else if(!drag&&tool==='wire'&&wireStart&&hoverPoint){
  hoverPoint=pointerSample(hoverPoint,e);
  if(!viewFrame)hoverCanvas(hoverPoint);
 }
}
document.addEventListener('keydown',updateBendModifiers);
document.addEventListener('keyup',updateBendModifiers);
document.addEventListener('keydown',e=>{
 if($dialog.open)return;
 if(simSession){
  if(e.key==='Escape'&&!e.isComposing){e.preventDefault();simSession.close();return}
  if(e.target.closest('input,select,textarea')||drag||e.ctrlKey||e.metaKey||e.altKey)return;
  if(e.code==='Space'&&!e.target.closest('button,summary')){e.preventDefault();space=true;cursor()}
  const cmd={'0':'fit','+':'plus','=':'plus','-':'minus'}[e.key];
  if(cmd){e.preventDefault();action(cmd)}
  return;
 }
 if(e.target.closest('input,select,textarea')){
  if(e.key==='Enter'&&!e.isComposing)e.target.blur();
  if(e.key==='Escape'){if(e.target.id==='query'){e.target.value='';library()}else if(e.target instanceof HTMLInputElement)e.target.value=e.target.defaultValue;e.target.blur()}
  return;
 }
 if(e.key==='Escape'){
  if(drag)finishDrag({pointerId:drag.id,clientX:drag.x,clientY:drag.y},true);
  chooseTool('select');return;
 }
 if(drag)return;
 if(e.code==='Space'){e.preventDefault();space=true;cursor();return}
 const k=e.key.toLowerCase();
 if(e.ctrlKey||e.metaKey){
  // The platform's primary modifier dispatches native clipboard events.
  // Also allow the other platform's shortcut in embedded browsers.
  if((k==='c'||k==='v')&&(mac?!e.metaKey:!e.ctrlKey)&&drawingShortcut(e)){
   e.preventDefault();action(k==='c'?'clipCopy':'paste');return;
  }
  const cmd={z:e.shiftKey?'redo':'undo',y:'redo',d:'copy',s:'save',o:'open'}[k];
  if(cmd){e.preventDefault();action(cmd)}
  return;
 }
 if(e.altKey)return;
 if(k==='/'){e.preventDefault();if(innerWidth<=830)switchPanel('library');$('query').focus();return}
 const op={v:'select',h:'hand',w:'wire',t:'text',r:'rotate',delete:'trash',backspace:'trash','0':'fit','+':'plus','=':'plus','-':'minus','?':'help'}[k];
 if(op){e.preventDefault();action(op);return}
 if(['1','2','3'].includes(k)){setOption('view',['board','xray','parts'][Number(k)-1]);return}
 const dir={arrowup:[0,-1],arrowleft:[-1,0],arrowdown:[0,1],arrowright:[1,0]}[k];
 const p=current();
 if(dir&&boardSelection){
  e.preventDefault();
  const d=workspace(D),next=relocate(d,groupOf(d,boardSelection),scale(dir,e.shiftKey?.5:1));
  if(next){const before=snapshot();D=next;remember(before);redrawAnchored()}
  return;
 }
 if(dir&&p){
  e.preventDefault();
  if(bodyOnly&&movableBody(p)){
   const q={...p,body:plus(bodyOffset(D,p),scale(dir,e.shiftKey?.5:.1)).map(round)};
   if(boardFit(q))change(()=>{
    if(p.face&&bodySide(p)!==bodySide(q))delete q.face;
    D.items[D.items.indexOf(p)]=q;
   });
   return;
  }
  for(let m=1;m<=4;m++){
   const q=translate(p,scale(dir,unpinned(p)?m*.1:m));
   if(boardFit(q)){change(()=>Object.assign(p,q));break}
  }
 }
});
document.addEventListener('keyup',e=>{if(e.code==='Space'){space=false;cursor()}});
window.addEventListener('blur',()=>{space=false;pinch=null;hoverPoint=null;cursor()});
window.addEventListener('resize',()=>{setPosition();feedback()});
// Files are local downloads. The SVG stores the project in a text-only metadata element.
function download(payload,mime,suffix){
 const blob=payload instanceof Blob?payload:new Blob([payload],{type:mime});
 const url=URL.createObjectURL(blob),a=document.createElement('a');
 a.download=(projectTitle(D).replace(/[\\/:*?"<>|]/g,'_')||tr('面包板'))+suffix;
 a.href=url;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);
}
function dialog(title,body,buttons='',callback=null){
 $dialog.innerHTML=configHead(title,btn('dismiss',tr('关闭'),'close'))+body+(buttons?'<div class="foot">'+buttons+'</div>':'');
 $dialog.onclick=e=>{
  const el=e.target.closest('button');
  if(!el)return;
  if(el.dataset.cmd==='dismiss')$dialog.close();
  else if(callback)callback(el);
 };
 $dialog.onkeydown=null;
 if(!$dialog.open)$dialog.showModal();
}
const dismiss=()=>'<button data-cmd="dismiss">'+tr('取消')+'</button>';
function editName(label,initial,commit,max){
 dialog(label,'<input id="edit" class="wide" aria-label="'+label+'" maxlength="'+max+'" value="'+esc(initial)+'">',dismiss()+'<button class="primary" id="ok">'+tr('确定')+'</button>',()=>{
  const val=$('edit').value.trim();if(!val){$('edit').focus();return}
  $dialog.close();commit(val);
 });
 $('edit').focus();$('edit').select();
 $dialog.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing){e.preventDefault();$('ok').click()}};
}
function loadDrawing(d){
 resetTool();change(()=>D=d,true);closePanels();toast(formatText(tr('已打开「{0}」，可撤销返回原图'),projectTitle(D)));
}
// Preview factory drawings without replacing the canvas or its history.
function examplesDialog(initial=linkedExample?.id){
 const groups=[['书中实验',[...bookExamples].reverse()],['基础示例',basicExamples]];
 const drawings=new Map();
 let list='',options='',view='board';
 for(const [heading,examples] of groups){
  list+='<h3>'+tr(heading)+'</h3>';
  options+='<optgroup label="'+tr(heading)+'">';
  for(const e of examples){
   const d=e.create(),name=esc(projectTitle(d));
   drawings.set(e.id,{e,d});
   list+='<button data-preview="'+e.id+'"><span aria-hidden="true">'+svgText(d,false,'mini-'+e.id)+'</span>'+
    '<span>'+name+(e.book?'<small>'+e.book+'</small>':'')+'</span></button>';
   options+='<option value="'+e.id+'">'+name+'</option>';
  }
  options+='</optgroup>';
 }
 const modes=drawingViews.map(([key,text])=>'<button data-preview-mode="'+key+'">'+icon(key)+tr(text)+'</button>').join('');
 const edit=tr('在新标签页编辑');
 dialog(tr('查看示例'),'<section class="gallery"><div class="gallery-list scroll">'+list+'</div>'+
  '<div class="gallery-main"><select id="galleryMenu" aria-label="'+tr('选择示例')+'">'+options+'</select>'+
  '<div class="gallery-actions"><div class="seg">'+modes+'</div>'+
  '<a id="galleryEdit" target="_blank" rel="noopener" aria-label="'+edit+'" title="'+edit+'"><span>'+edit+'</span><span>'+tr('编辑')+'</span>'+icon('launch')+'</a></div>'+
  '<div id="galleryPicture"></div><div id="galleryCaption" aria-live="polite"></div></div></section>','',el=>{
   if(el.dataset.preview)pick(el.dataset.preview);
   if(el.dataset.previewMode)show(el.dataset.previewMode);
  });
 const menu=$('galleryMenu'),picture=$('galleryPicture');
 function show(mode){
  view=mode;
  const {d}=drawings.get(menu.value);
  picture.style.background=paperColor(d);
  picture.innerHTML=svgText({...d,view},false,'gallery');
  for(const b of $dialog.querySelectorAll('[data-preview-mode]')){
   const active=b.dataset.previewMode===view;
   b.classList.toggle('active',active);b.setAttribute('aria-pressed',active);
  }
 }
 function pick(id){
  menu.value=id;
  const {e,d}=drawings.get(id);
  for(const b of $dialog.querySelectorAll('[data-preview]'))b.setAttribute('aria-pressed',b.dataset.preview===id);
  const info=e.book?e.book+' · '+tr(e.source):tr(d.ed===2?'第二版':'第三版')+' · '+wireCount(d.items.filter(p=>p.type==='wire').length);
  $('galleryCaption').innerHTML='<strong>'+esc(projectTitle(d))+'</strong><small>'+info+'</small>'+(e.hint?'<p>'+tr(e.hint)+'</p>':'');
  $('galleryEdit').href='?example='+id+'&lang='+language;
  show(view);
 }
 menu.onchange=()=>pick(menu.value);
 pick(drawings.has(initial)?initial:menu.value);
 $dialog.querySelector('[data-preview][aria-pressed=true]').scrollIntoView({block:'nearest'});
 $dialog.onkeydown=event=>{
  if(event.target!==menu&&!event.altKey&&!event.metaKey&&!event.ctrlKey&&['1','2','3'].includes(event.key)){
   event.preventDefault();show(drawingViews[Number(event.key)-1][0]);
  }
 };
 // Do not keep eight SVG thumbnails and their event handlers in a hidden dialog.
 $dialog.addEventListener('close',()=>{
  if(!$dialog.open){$dialog.replaceChildren();$dialog.onclick=$dialog.onkeydown=null}
 },{once:true});
}
function newDialog(){
 const options=[blank(),...basicExamples.map(e=>e.create())];
 Object.assign(options[0],{title:tr('空白画板'),ed:D.ed,rails:D.rails,rows:D.rows,bg:D.bg});
 const preview=(d,i)=>svgText(d,false,'tpl'+i)+'<span>'+esc(projectTitle(d))+'</span>';
 const basics=options.map((d,i)=>'<button class="template" data-template="'+i+'">'+preview(d,i)+'</button>').join('');
 const books=bookExamples.map(e=>{
  const d=e.create(),i=options.push(d)-1;
  return '<button class="experiment" data-template="'+i+'" data-example="'+e.id+'">'+
   svgText(d,false,'tpl'+i)+'<span><strong>'+esc(projectTitle(d))+'</strong><b>'+e.book+'</b>'+
   '<small>'+tr(e.source)+'</small><em>'+tr(e.hint)+'</em></span></button>';
 }).join('');
 const body='<section class="templates"><div class="grid basics">'+basics+'</div><h3>'+tr('书中实验')+
  '</h3><div class="grid books">'+books+'</div></section><p class="note">'+
  tr(linkedExample?'每次打开示例都会还原原图。要保留修改，请保存工程。':'空白画板沿用当前样式和行数。打开新图会替换本机草稿，可撤销返回。建议先保存需要保留的工程。')+'</p>';
 dialog(tr('新建图纸'),body,'',el=>{
  const i=Number(el.dataset.template);
  if(i===0)options[0].title=blank().title;
  $dialog.close();loadDrawing(options[i]);
 });
}
$('import').addEventListener('change',async e=>{
 const f=e.target.files[0];if(!f)return;e.target.value='';
 try{
  if(f.size>12*1024*1024)throw Error(tr('工程文件过大'));
  let raw=(await f.text()).trim();
  if(raw.startsWith('<')){
   const m=raw.match(/<metadata\s+id="breadboard-project">([\s\S]*?)<\/metadata>/);
   if(!m)throw Error(tr('此 SVG 没有面包板工坊的工程数据'));
   raw=m[1].replace(/&quot;/g,'"').replace(/&apos;/g,"'").replace(/&gt;/g,'>').replace(/&lt;/g,'<').replace(/&amp;/g,'&');
  }
  loadDrawing(readProject(JSON.parse(raw)));
 }catch(err){toast(err instanceof SyntaxError?tr('未能读取工程文件，请检查文件格式'):err.message,4000)}
});
// Include any component overhang in the downloaded image, including custom wire bends.
function exportBounds(){
 const b=pageBox(D),g=$('drawing').getBBox();
 const minX=Math.min(b.x,g.x<b.x-.01?g.x-.1:g.x),minY=Math.min(b.y,g.y<b.y-.01?g.y-.1:g.y);
 const maxX=Math.max(b.x+b.w,g.x+g.width>b.x+b.w+.01?g.x+g.width+.1:g.x+g.width);
 const maxY=Math.max(b.y+b.h,g.y+g.height>b.y+b.h+.01?g.y+g.height+.1:g.y+g.height);
 return {x:minX,y:minY,w:maxX-minX,h:maxY-minY};
}
function exportDialog(){
 const b=exportBounds();
 let background=D.bg;
 // Paint the preview on a transparent SVG once. Switching its backdrop
 // never rebuilds the board, changes the project or adds a history entry.
 dialog(tr('导出图像'),'<div id="exportPreview" class="preview">'+svgText(D,false,'export',40,b,'clear')+'</div>'+
  '<div class="export-bg">'+tr('导出背景')+'</div>'+backgroundPicker(true)+
  '<p class="note">'+tr('仅用于本次导出，画布背景保持不变。')+'</p>'+
  row(tr('格式'),'<select id="fmt"><option value="svg">'+tr('SVG 矢量图')+'</option><option value="png">'+tr('PNG 位图')+'</option></select>')+
  '<div id="rasterOptions" hidden>'+row(tr('分辨率'),'<select id="res">'+[30,60,90].map(n=>'<option value="'+n+'" '+(n===60?'selected':'')+'>'+Math.round(b.w*n)+' × '+Math.round(b.h*n)+' px</option>').join('')+'</select>')+'</div>'+
  '<p class="note" id="exportNote">'+tr('SVG 保留工程数据，可重新打开编辑。')+'</p>',dismiss()+'<button class="primary" id="exportNow">'+icon('download')+tr('导出')+'</button>',async el=>{
   if(el.dataset.exportBg){previewBackground(el.dataset.exportBg);return}
   if(el.id!=='exportNow')return;
   const svg=$('fmt').value==='svg', name='-'+(D.ed===2?tr('第二版'):tr('第三版'))+'-'+(D.boards?tr('板件'):D.rails===2?tr('双列'):tr('单列'))+'-'+({board:tr('接线图'),parts:tr('取值图'),xray:tr('透视图')})[D.view];
   if(svg){download(svgText(D,true,'',40,b,background),'image/svg+xml;charset=utf-8',name+'.svg');$dialog.close();return}
   el.disabled=true;
   const n=Number($('res').value),src=URL.createObjectURL(new Blob([svgText(D,false,'',n,b,background)],{type:'image/svg+xml;charset=utf-8'}));
   try{
    const img=new Image();
    await new Promise((resolve,reject)=>{img.onload=resolve;img.onerror=reject;img.src=src});
    const cv=document.createElement('canvas');cv.width=Math.round(b.w*n);cv.height=Math.round(b.h*n);
    cv.getContext('2d').drawImage(img,0,0,cv.width,cv.height);
    const png=await new Promise(resolve=>cv.toBlob(resolve,'image/png'));
    if(!png)throw Error('PNG');
    download(png,'image/png',name+'.png');$dialog.close();
   }catch{$('exportNote').textContent=tr('PNG 导出失败，请降低分辨率重试。');el.disabled=false}
   finally{URL.revokeObjectURL(src)}
  });
 function previewBackground(value){
  background=value;
  const image=$('exportPreview').querySelector('svg');
  image.classList.toggle('checker',value==='clear');
  image.style.backgroundColor=value==='clear'?'':paperColor(D,value);
  for(const button of $('exportBackground').querySelectorAll('button')){
   const on=button.dataset.exportBg===value;
   button.classList.toggle('active',on);button.setAttribute('aria-pressed',on);
  }
 }
 previewBackground(background);
 $('fmt').onchange=()=>{
  const png=$('fmt').value==='png';$('rasterOptions').hidden=!png;
  $('exportNote').textContent=png?tr('PNG 适合插入讲义或分享。请另存工程以保留编辑能力。'):tr('SVG 保留工程数据，可重新打开编辑。');
 };
}
function bomDialog(){
 const counts=new Map();
 for(const m of workspace(D).boards){
  const name=moduleTitle(m),value=m.kind==='uno'?'ATmega328P':socketsOf(m).length+' '+tr('孔')+(m.cuts?' · '+tr('分段')+' '+[...new Set(m.cuts.map(c=>railLengths(m,c).join('+')))].join(' / '):'');
  const key=JSON.stringify([name,value]);
  if(!counts.has(key))counts.set(key,[name,value,0]);
  counts.get(key)[2]++;
 }
 for(const p of D.items){
  if(p.type==='text')continue;
  const name=tr(types[p.type][0]);
  let value=(['wire','led','lightbar'].includes(p.type)?colorLabel(p.color)+' ':'')+p.value;
  if(isPower(p))value=[tr(p.polarity==='+'?'正极':'负极'),p.value].filter(Boolean).join(' ');
  if(p.type==='aaHolder')value+=' · '+p.cells+' × AA';
  if(p.type==='led'&&p.mm)value+=' · Ø'+p.mm+' mm';
  if(p.type==='chip')value+=' DIP-'+p.count+(p.wide?' · 15.24 mm':'');
  if(p.type==='dipswitch')value+=' × '+p.count;
  if(p.type==='header')value+=' · '+tr(p.socket?'排母':'排针')+' 1×'+p.count;
  const key=JSON.stringify([name,value]);
  if(!counts.has(key))counts.set(key,[name,value,0]);
  counts.get(key)[2]++;
 }
 const head=[tr('元件'),tr('规格'),tr('数量')],rows=Array.from(counts.values());
 dialog(tr('元件清单'),'<table><thead><tr>'+head.map(v=>'<th>'+v+'</th>').join('')+'</tr></thead><tbody>'+rows.map(r=>'<tr>'+r.map(v=>'<td>'+esc(v)+'</td>').join('')+'</tr>').join('')+'</tbody></table>'+(rows.length?'':'<p class="note">'+tr('图纸中暂无元件。')+'</p>'),'<button data-cmd="dismiss">'+tr('关闭')+'</button><button class="primary">'+tr('导出 CSV')+'</button>',()=>{
  const csv=v=>'"'+String(v).replace(/^([=+@-])/,"'$1").replace(/"/g,'""')+'"';
  download('\uFEFF'+[head,...rows].map(r=>r.map(csv).join(',')).join('\r\n'),'text/csv;charset=utf-8','-'+tr('元件清单')+'.csv');$dialog.close();
 });
}
function helpDialog(){
 const lines=[[tr('添加板件'),tr('新板默认无接头。只要有一侧无接头，长短不同的板件也能错开拼接。可在板件属性中开启公母接头。')],[tr('拼接与拆卸'),tr('选中板件按 R 顺时针旋转 90°，也可直接选择朝向。双方都开启接头时，板件须等长，整边对齐且公榫对准母槽。拼接不连通铜条。')],[tr('跨板连线'),tr('独立板件之间可连接跳线、扬声器、蜂鸣器、电池和外接元件。小型元件只能装在同一块板或已拼接的板上。')],[tr('外接元件'),tr('拖动方框可单独移动，双击编辑文字，竖线可换行。')],[tr('放置元件'),tr('从元件库拖到孔位，或先选元件再点击。按住 Shift 点击可连续放置。')],[tr('两脚元件'),tr('从一孔拖到另一孔连接两脚，单击使用默认间距')],[tr('复制与粘贴'),tr('按住 Shift 单击元件，可增选或取消选择。')+' '+tr('选中元件或板件，按 ⌘ / Ctrl + C 复制，移到目标位置按 ⌘ / Ctrl + V 粘贴。整组板件粘贴到右侧。')],[tr('电源线'),tr('选择方向和长度，或拖动圆头。默认长度随版式和孔位调整。')+' '+tr('放到孔位会自动吸附，也可以放在空白处。按住 ⌥ / Alt 可关闭吸附。')+' '+tr('拖动圆头调整方向和长度，拖动白点改接，拖动线身整体移动。')],[tr('绘制跳线 W'),tr('点击起点后，按住 Shift 点击可添加折点，再点击终点。选中导线后，拖动白点添加折点，拖动实心点调整，双击实心点删除。折点靠近孔心时会吸附，按住 ⌥ / Alt 可自由放置。')],[tr('编辑 V'),tr('单击选择，拖动引脚或标签。双击元件编辑参数。方向键移动，R 旋转，Delete 删除。')],[tr('移动主体'),tr('按住 ⌥ / Alt 拖动，或将「拖动范围」改为「仅主体」，引脚插孔保持固定。方向键微调，点击「复位主体」恢复自动位置。')],[tr('芯片缺口'),tr('每颗芯片默认使用浅缺口，选中后可改为深缺口。')],[tr('电容尺寸'),tr('按容量分小、中、大。陶瓷电容的两处分界为 10 nF 和 100 nF，电解电容为 10 μF 和 100 μF。可在右侧手动选定尺寸。')],[tr('文字 T'),tr('点击画布添加文字，选中后可改字号、颜色和底框。')],[tr('查看 1 / 2 / 3'),tr('切换接线、透视和取值图。用右侧设置来切换画法和轨道数量。')],[tr('平移与缩放'),tr('在 Mac 触控板上双指滑动平移，捏合缩放。按住空格拖动也可平移。按住 ⌘ 或 Ctrl 滚动缩放，按 0 适合窗口。')],[tr('文件与撤销'),tr('⌘ / Ctrl + S 保存，O 打开，D 创建副本，Z 撤销，Shift + Z 重做。Esc 结束当前工具。')]];
 const scroll=row(tr('滚动操作'),choose('scrollMode',scrollMode,[['auto',tr('自动')],['pan',tr('触控板平移')],['zoom',tr('鼠标滚轮缩放')]]));
 dialog(tr('操作指南'),scroll+'<div class="guide">'+lines.map(r=>'<b>'+r[0]+'</b><span>'+r[1]+'</span>').join('')+'</div><p class="note">'+tr('透视图显示插有引脚的铜条。点击画布下方的「仿真」，可切换理想与半理想模式。主画布会在本机保存草稿。示例页刷新即还原，保留修改请先保存工程。')+'</p>');
 $dialog.querySelector('[data-field="scrollMode"]').onchange=e=>{
  scrollMode=e.target.value;cursor();
  try{localStorage.setItem(scrollKey,scrollMode)}catch{}
 };
}
initArtwork();
const libraryParam=queryParams.get('library');
if(['130','more','models'].includes(libraryParam))$('category').value=libraryParam;
initLanguage();
redraw(true);
if(linkedExample&&!$('saved').offsetWidth)toast($('saved').title,4200);
else if(!storageOK)toast(tr('浏览器草稿不可用，请用「保存」下载工程'),4500);
if(queryParams.has('examples'))examplesDialog(queryParams.get('examples'));
else if(queryParams.has('sim'))enterSimulation(queryParams.get('sim'),queryParams.get('simMode'));
