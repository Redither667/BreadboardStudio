// The clipboard carries only drawing data. A part keeps its local coordinate
// system until paste, so even a single-rail project preserves physical spans.
const clipPrefix='BreadboardStudio/1\n';
let drawingClip=null;
function selectionClip(){
 const parts=chosenParts(),part=parts.length>0;
 if(!part&&!boardSelection)return null;
 const d=part?D:workspace(D);
 const selection=part?{part:true}:{board:boardSelection};
 const pins=parts.flatMap(contacts);
 const ids=new Set();
 if(d.boards){
  const roots=part?pins.map(h=>socket(d,h).m.id):[boardSelection];
  for(const root of new Set(roots))for(const id of groupOf(d,root))ids.add(id);
 }
 const inside=p=>{
  const pins=contacts(p);
  return pins.length?pins.every(h=>ids.has(socket(d,h).m.id)):ids.has(moduleAt(d,p.a)?.id);
 };
 const data={...blank(),rows:d.rows,rails:d.rails,ed:d.ed,items:part?parts:d.items.filter(inside)};
 if(ids.size){
  data.version=2;
  data.boards=d.boards.filter(m=>ids.has(m.id));
  data.joints=d.joints.filter(([a,b])=>ids.has(a)&&ids.has(b));
 }else if(d.boards){
  // A floating annotation or probe can lie far outside a legacy drawing.
  data.version=2;data.boards=[d.boards[0]];data.joints=[];
 }
 return clone({...selection,data});
}
function copySelection(event){
 const clip=selectionClip();
 if(!clip)return;
 drawingClip=clip;
 const plain=clipPrefix+JSON.stringify(clip);
 if(event?.clipboardData){
  event.preventDefault();
  event.clipboardData.setData('text/plain',plain);
 }else{
  // The toolbar remains usable within this tab even without clipboard access.
  navigator.clipboard?.writeText?.(plain).catch(()=>{});
 }
 refreshTools();inspect();
 toast(tr('已复制，可粘贴到另一张图纸'));
}
function pasteBoard(source,root){
 const d=workspace(D),ids=groupOf(source,root);
 if(!byId(source,root)||ids.size!==source.boards.length)throw Error();
 if(d.boards.length+ids.size>maxModules||d.items.length+source.items.length>1200){
  toast(tr('粘贴后板件或元件数量超出上限'));return;
 }
 const a=extent(d.boards),b=extent(source.boards);
 const delta=precise([a.r+4-b.x,a.y-b.y]);
 const map=new Map(),boards=[...d.boards],items=[...d.items];
 let id=Math.max(...boards.map(m=>m.id));
 for(const m of source.boards){
  if(++id>99999)throw Error();
  map.set(m.id,id);
  boards.push({...m,id,x:round(m.x+delta[0]),y:round(m.y+delta[1])});
 }
 const next={...d,boards,items,joints:[...d.joints,...source.joints.map(pair=>pair.map(n=>map.get(n)))]};
 for(const p of source.items){
  const base=makePart(next,p.type,p.a,p.b);
  items.push({...repositionPart(source,p,()=>delta),ref:base.ref,id:base.id});
 }
 if(!validLayout(next)||!items.every(p=>fitsModules(next,p))){toast(tr('板件重叠或超出范围，请先挪出空间'));return}
 setBoards(next,map.get(root));
}
function pasteParts(source){
 const parts=source.items;
 if(!parts.length)throw Error();
 if(D.items.length+parts.length>1200){toast(tr('本图已达到 1200 项，请分图绘制'));return}
 const anchor=parts.find(p=>!unpinned(p)),origin=project(source,(anchor||parts[0]).a);
 const pointer=hoverPoint&&loc(hoverPoint);
 const goal=pointer&&inside(pointer)?pointer:origin;
 const destination=D.boards&&pointer&&moduleAt(D,pointer);
 const allowed=destination&&groupOf(D,destination.id);
 const targets=anchor?holes(D).filter(h=>!allowed||allowed.has(socket(D,h).m.id))
  .map(h=>project(D,h)).sort((a,b)=>dist(a,goal)-dist(b,goal)):
  [goal,...range(32).map(i=>plus(origin,[i+1,i+1]))];
 const occupiedPins=new Set(D.items.flatMap(q=>contacts(q).map(h=>h.join())));
 const originals=new Set(D.items.filter(unpinned).map(p=>p.a.join()));
 // Validate the entire translated group before committing any part. Preserve
 // source z-order and allow existing shared sockets within a copied group.
 for(const target of targets){
  const delta=minus(target,origin);
  const shift=h=>unproject(D,plus(project(source,h),delta)).map(round);
  const copies=[];
  for(const p of parts){
   const q={...p,a:shift(p.a)};
   if(p.b)q.b=shift(p.b);
   if(p.legs)q.legs=p.legs.map(shift);
   if(p.via)q.via=p.via.map(shift);
   if(!boardFit(q)||contacts(q).some(h=>occupiedPins.has(h.join()))||unpinned(q)&&originals.has(q.a.join()))break;
   copies.push(q);
  }
  if(copies.length!==parts.length)continue;
  const before=snapshot();
  for(const q of copies){
   const base=makePart(D,q.type,q.a,q.b);
   q.id=base.id;q.ref=base.ref;
   if(wireLike(q.type)&&D.view==='parts')D.view='board';
   D.items.push(q);
  }
  markParts(copies);remember(before);redrawAnchored();$('inspector').scrollTop=0;
  return;
 }
 toast(tr('没有足够的空孔位用于复制'));
}
function pasteSelection(clip=drawingClip){
 if(!clip){toast(tr('请先复制一个元件或板件'));return}
 try{
  const source=readProject(clip.data);
  if(clip.part!==true&&!(source.boards&&Number.isInteger(clip.board)&&byId(source,clip.board)))throw Error();
  drawingClip=clip;
  if(clip.part===true)pasteParts(source);
  else pasteBoard(source,clip.board);
 }catch{toast(tr('无法粘贴这段图纸数据'))}
}
// Use the browser's copy/paste events for cross-window transfer. No reads
// from the system clipboard on startup, on hover or when a field has focus.
function drawingShortcut(e){
 return !simSession&&!$dialog.open&&!drag&&!e.target.closest?.('input,textarea,select,[contenteditable]')&&
  !window.getSelection()?.toString();
}
document.addEventListener('copy',e=>{
 if(drawingShortcut(e))copySelection(e);
});
document.addEventListener('paste',e=>{
 if(!drawingShortcut(e))return;
 const text=e.clipboardData?.getData('text/plain')||'';
 if(!text.startsWith(clipPrefix))return;
 e.preventDefault();
 try{
  if(text.length>2000000)throw Error();
  pasteSelection(JSON.parse(text.slice(clipPrefix.length)));
 }catch{toast(tr('无法粘贴这段图纸数据'))}
});
