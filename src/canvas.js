// Retain SVG elements between edits. Export still renders a fresh, self-contained
// SVG. Only the editor needs stable DOM nodes, hit targets and drag transforms.
const canvas=(()=>{
 const root=$('drawing');
 const bodies=new Map(),labels=new Map(),modules=new Map();
 const contents=new WeakMap();
 function put(node,html){
  if(contents.get(node)===html)return;
  node.innerHTML=html;
  contents.set(node,html);
 }
 function groupNode(parent){
  const node=document.createElementNS('http://www.w3.org/2000/svg','g');
  parent.appendChild(node);
  return node;
 }
 const paints=groupNode(root),sheet=groupNode(root),stamp=groupNode(root),boards=groupNode(root);
 const details=groupNode(root),parts=groupNode(root),captions=groupNode(root);
 function element(nodes,parent,id){
  let node=nodes.get(id);
  if(!node){
   node=groupNode(parent);
   nodes.set(id,node);
   if(nodes===modules)node.dataset.board=id;
   else node.dataset.part=id;
   if(nodes===labels)node.dataset.label='1';
  }
  return node;
 }
 function remove(nodes,id){
  nodes.get(id)?.remove();
  nodes.delete(id);
 }
 // Reordering parts only changes paint order, keeping their internal paths.
 function sync(nodes,parent,list){
  const seen=new Set();
  let cursor=parent.firstElementChild;
  for(const {id} of list){
   const node=nodes.get(id);
   if(!node)continue;
   seen.add(id);
   if(cursor!==node)parent.insertBefore(node,cursor);
   cursor=node.nextElementSibling;
  }
  for(const id of nodes.keys())if(!seen.has(id))remove(nodes,id);
 }
 function position(node,xy,rot=0){
  const next='translate('+xy+')'+(rot?' rotate('+rot*90+')':'');
  if(node.getAttribute('transform')!==next)node.setAttribute('transform',next);
 }
 let singleKey='';
 function background(d,b,dragging=false){
  if(!d.boards){
   if(modules.size){sync(modules,boards,[]);put(details,'');put(stamp,'')}
   const key=JSON.stringify([d.ed,d.rails,d.rows,d.view,d.bg,d.marks,d.stripMarks,b.x,b.y,b.w,b.h]);
   if(key!==singleKey||d.view==='xray')put(sheet,board(d));
   singleKey=key;
   return;
  }
  singleKey='';
  put(sheet,box(b.x,b.y,b.w,b.h,paperColor(d)));
  put(stamp,holeDefinition(d));
  const xray=d.view==='xray',tracks=new Map();
  let live;
  if(xray&&!dragging){
   live=liveContacts(d);
   const {index}=layout(d);
   for(const key of live){
    const {m,bus}=index.get(key);
    tracks.set(m.id,(tracks.get(m.id)||'')+','+bus);
   }
  }
  for(const m of d.boards){
   const node=element(modules,boards,m.id);
   const sides=connectorEdges(d,m);
   const key=[d.ed,d.view,moduleStripes(d,m),m.kind,m.rows,m.profile,JSON.stringify(m.cuts),!!m.standard,!!m.right,!!m.shared,...sides].join();
   // A rigid translation preserves the local copper strips in X-ray mode.
   const active=tracks.get(m.id);
   if(node.panelKey!==key||xray&&!dragging&&node.active!==active){
    live??=liveContacts(d);
    put(node,panelArt(d,m,live,sides));
    node.panelKey=key;
    node.active=active;
   }
   position(node,boardCorner(m),m.rot);
  }
  if(!dragging)sync(modules,boards,d.boards);
  put(details,seamArt(d));
 }
 function caption(d,p,b){
  const label=labelInfo(d,p,b);
  if(!label){remove(labels,p.id);return}
  const node=element(labels,captions,p.id);
  put(node,label.body);
  position(node,label.pos);
 }
 function renderPart(d,p,b){
  const node=element(bodies,parts,p.id);
  node.removeAttribute('transform');
  put(node,partArt(d,p,true,b));
  caption(d,p,b);
 }
 function draw(d){
  const b=pageBox(d);
  put(paints,definitions());
  background(d,b);
  const visible=d.view==='parts'?d.items.filter(p=>!wireLike(p.type)):d.items;
  for(const p of visible){
   renderPart(d,p,b);
   bodies.get(p.id).stretched=false;
  }
  sync(bodies,parts,visible);sync(labels,captions,visible);
 }
 function edit(d,p){
  const b=pageBox(d);
  if(d.view==='xray')background(d,b);
  else if(d.boards)put(sheet,box(b.x,b.y,b.w,b.h,paperColor(d)));
  renderPart(d,p,b);
 }
 function moveBoards(d,source){
  const b=pageBox(d);
  background(d,b,true);
  for(let i=0;i<d.items.length;i++){
   const p=d.items[i],from=source.items[i],node=bodies.get(p.id);
   if(!node)continue;
   const delta=precise(minus(p.a,from.a));
   // Cross-board leads stretch but a fully mounted part only translates.
   // Always regenerate flexible bridges so moving back to the origin also
   // restores the initial route. Text and captions can clamp to a page edge.
   if(p.type==='text'||bridgeTypes.includes(p.type)&&p.b&&
      (!eq(delta,precise(minus(p.b,from.b)))||node.stretched)){
    node.stretched=true;
    renderPart(d,p,b);
   }else{
    if(delta[0]||delta[1]||node.hasAttribute('transform'))position(node,delta);
    caption(d,p,b);
   }
  }
 }
 return {draw,edit,moveBoards,body:id=>bodies.get(id)};
})();
