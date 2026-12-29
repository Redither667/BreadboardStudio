// Selection is transient. A board edit, including a snap or a release, is a
// single transaction in the existing undo stack.
let boardSelection=null,dockTarget=null;
function boardButton(key,label,detail,rows,mode){
 const d=freshBoard(key,rows,mode),name=tr(label);
 d.ed=D.ed;
 const rail=d.boards.find(hasRails);
 const modeLabel=rail?'<small class="rail-spec">'+(rail.cuts?railLengths(rail,railCuts(rail)).join(' + '):tr('不分段'))+'</small>':'';
 const spec=detail?(key==='full'?'MB-102 · ':'')+detail+' '+tr('孔'):key==='uno'?'ATmega328P':rows+' '+tr('行');
 return '<button class="module-card" data-module="'+key+'">'+svgText(d,false,'add'+key)+
  '<span>'+name+'<small>'+spec+'</small>'+modeLabel+'</span></button>';
}
function matchesBoard(key,q){
 const [,title,n]=moduleChoices.find(([k])=>k===key);
 const terms=isSyb({kind:key})?key.slice(3)+'线 '+key.slice(3)+'線 面包板 麵包板':key==='full'?'mb-102 mb102 bb830':'';
 return [key,n,...variants(title),terms,key==='uno'?'arduino uno r3 atmega328p':'breadboard'].join(' ').toLowerCase().includes(q);
}
function findBoards(q){
 if(!q)return '';
 const matches=moduleChoices.filter(([key])=>matchesBoard(key,q));
 return matches.length?'<h3>'+tr('板件')+'</h3><div class="grid">'+matches.map(([k,v,n])=>boardButton(k,v,n,D.rows)).join('')+'</div>':'';
}
function boardDialog(){
 const prior=workspace(D),ref=byId(prior,boardSelection);
 const rows=ref&&ref.kind!=='uno'?ref.rows:D.rows;
 const cards=mode=>moduleChoices.map(([k,v,n])=>boardButton(k,v,n,rows,mode)).join('');
 const modes=[['auto',tr('按板型')],['continuous',tr('不分段')],['split',tr('分段')]];
 dialog(tr('添加板件'),'<label class="rail-mode">'+tr('电源轨连接')+'<select id="newRails">'+modes.map(([k,v])=>'<option value="'+k+'">'+v+'</option>').join('')+'</select></label>'+
  '<div class="grid modules">'+cards('auto')+'</div>'+
  '<p class="note">'+tr('新板默认无接头。只要有一侧无接头，长短不同的板件也能错开拼接。可在板件属性中开启公母接头。')+'</p>'+
  '<label class="fresh"><input id="freshBoard" type="checkbox">'+tr('用所选板件新建图纸')+'</label>','',el=>{
   if(!el.dataset.module)return;
   const replace=$('freshBoard').checked,mode=$('newRails').value;
   $dialog.close();addBoard(el.dataset.module,rows,replace,mode);
  });
 $('newRails').onchange=e=>$dialog.querySelector('.modules').innerHTML=cards(e.target.value);
}
function setBoards(next,id,fit=true){
 if(!next||!validLayout(next)){toast(tr('板件重叠或超出范围，请先挪出空间'));return}
 resetTool();boardSelection=id;
 change(()=>D=next,fit);
 $('inspector').scrollTop=0;
}
function addBoard(key,rows=D.rows,replace=false,mode){
 if(replace){
  const d=freshBoard(key,rows,mode);
  Object.assign(d,{ed:D.ed,bg:D.bg,labels:D.labels,view:D.view});
  setBoards(d,1);
 }else{
  const d={...workspace(D)},box=extent(d.boards);
  const id=createBoard(d,key,box.r+4,box.y,rows,byId(d,boardSelection)?.standard,mode);
  setBoards(d,id);
 }
 closePanels();
}
function selectBoard(id){
 resetTool();boardSelection=id;
 feedback();inspect();refreshTools();$('inspector').scrollTop=0;
}
function turnSelection(steps){
 if(!steps)return;
 const next=rotateBoard(workspace(D),boardSelection,steps);
 if(!next){toast(tr('旋转空间不足，请先移开相邻板件'));return}
 setBoards(next,boardSelection);
}
function boardOutline(){
 if(!boardSelection)return '';
 const d=workspace(D),group=groupOf(d,boardSelection);
 let s='';
 for(const m of d.boards){
  if(!group.has(m.id))continue;
  const {x,y,w,h}=bounds(m),focus=m.id===boardSelection;
  const style=' fill="'+(focus?'#22a88a0b':'none')+'" stroke="#087a68" stroke-width="'+(focus?2.1:1.55)+'" vector-effect="non-scaling-stroke" '+(focus?'':'stroke-dasharray="5 3"')+'/>';
  const sides=connectorEdges(d,m);
  if(sides.length){
   s+=at(boardCorner(m),'<path d="'+panelEdge(...localSize(m),sides)+'"'+style,(m.rot||0)*90);
  }else s+='<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx=".11"'+style;
 }
 const m=byId(d,boardSelection);
 if(m){
  const cx=m.x+dimensions(m)[0]/2;
  const size=clamp(12/px,.4,1.15),w=Math.max(2.18,stringWidth(boardRef(m),size)+.66);
  const top=Math.min(...d.boards.filter(n=>group.has(n.id)&&n.x<cx+w/2&&bounds(n).r>cx-w/2).map(n=>n.y));
  s+=at([cx,top-size*.94-.4],box(-w/2,-size*.73,w,size*1.46,'#0d7162',.24)+lettering(0,0,boardRef(m),size,'white','middle',600));
 }
 return s;
}
function boardChooser(d,id){
 return '<select class="module-select" aria-label="'+tr('选择板件')+'" data-field="module"><option value="">'+tr('选择板件')+'</option>'+
  d.boards.map(m=>'<option value="'+m.id+'" '+(m.id===id?'selected':'')+'>'+boardRef(m)+' · '+moduleTitle(m)+'</option>').join('')+'</select>';
}
// Selecting a field edits its mounted strips together. Select an individual
// strip to change only that side, including after release or rotation.
function railTargets(d,m){
 if(hasRails(m))return [m];
 if(m.kind!=='core')return [];
 return d.joints.filter(j=>j.includes(m.id)).map(j=>byId(d,j.find(id=>id!==m.id)))
  .filter(n=>isStrip(n)&&sameLength(m,n)&&localNormal(m,touchingSide(m,n))[0]&&localNormal(n,touchingSide(n,m))[0]);
}
function railMarkPicker(dual,mode){
 const options=[['auto',tr(dual?'默认显示':'默认隐藏')],['on',tr('显示')],['off',tr('隐藏')]];
 if(!mode)options.unshift(['',tr('各轨不同')]);
 return row(tr('电源轨色线'),choose('marks',mode,options));
}
function railInspector(d,m){
 const targets=railTargets(d,m);
 if(!targets.length)return '';
 const first=targets[0],lists=targets.flatMap(n=>[railCuts(n),railCuts(n,1)]);
 const cuts=lists[0],mixed=lists.some(list=>list.join()!==cuts.join());
 const mode=mixed?'':cuts.length?'split':'continuous';
 const n=railGroups(first);
 let s=railMarkPicker(isStrip(first),commonMarks(targets));
 if(targets.length>1)s+='<p class="note">'+tr('两侧同步设置，点选电源轨可单独调整。')+'</p>';
 s+='<h3>'+tr('电源轨连接')+'</h3>';
 if(n===1)return s+'<p class="note">'+tr('不分段')+'</p>';
 s+=choices('railMode',mode,[['continuous',tr('不分段')],['split',tr('分段')]],'full');
 if(mixed)return s+'<p class="note">'+tr('各轨断点不同。选择上方选项可统一设置。')+'</p>';
 if(!cuts.length)return s;
 const lengths=railLengths(first,cuts);
 return s+'<div class="bus-info">'+lengths.join(' + ')+' '+tr('孔')+'</div><p class="note">'+
  tr('点击数字切换断点，孔数从每条轨的首孔起累计。')+'</p><div class="bus-gaps">'+
  range(n-1).map(i=>'<button data-set="railGap" data-val="'+(i+1)+'" aria-pressed="'+cuts.includes(i+1)+'">'+5*(i+1)+'</button>').join('')+'</div>';
}
function boardInspector(){
 if(!boardSelection)return '';
 const d=workspace(D),id=boardSelection,m=byId(d,id);
 if(!m)return '';
 const ids=groupOf(d,id);
 const linked=d.joints.filter(j=>j.includes(id)).map(j=>byId(d,j.find(n=>n!==id)));
 const others=d.boards.filter(n=>!ids.has(n.id)&&n.kind!=='uno');
 const directions=[['left','←','左侧'],['right','→','右侧'],['top','↑','上方'],['bottom','↓','下方']];
 const eligible=others.filter(n=>directions.some(([side])=>canMate(m,n,side)));
 const mounted=m.kind==='core'&&m.standard?linked.filter(n=>isStrip(n)&&n.standard&&sameLength(m,n)&&
   localNormal(m,touchingSide(n,m))[0]&&seam(m,n)):[];
 const whole=mounted.length===2?[m,...mounted]:[m];
 const {w,h}=extent(whole),mm=value=>Math.round(value*pitchMM*100)/100;
 const pins=whole.reduce((sum,n)=>sum+socketsOf(n).length,0);
 let s='<section class="block assembly">'+configHead(tr('板件'),btn('select',tr('取消选择'),'close'))+boardChooser(d,id)+
 '<p class="note">'+pins+' '+tr(m.kind==='uno'?'接点':'孔')+' · '+(isSyb(m)?'≈ ':'')+mm(w)+' × '+mm(h)+' mm</p>'+
 row(tr('朝向'),choices('boardRot',m.rot||0,[0,1,2,3].map(i=>[i,i*90+'°']),'board-angles'));
 if(ids.size>1)s+='<p class="note">'+tr('已拼接的板件一起旋转。')+'</p>';
 if(m.kind!=='uno')s+=row(tr('公母接头'),sw('connectors',!!m.connectors,tr('公母接头')));
 if(m.connectors){
  const arrows=male=>directions.filter(([side])=>hasTab(m,side)===male).map(([,arrow])=>arrow).join(' ');
  s+='<div class="couplers"><span>'+tr('公榫')+' <b>'+arrows(true)+'</b></span><span>'+tr('母槽')+' <b>'+arrows(false)+'</b></span></div>';
 }
 const unit=D.boards&&adjustableAssembly(d,m);
 if(unit)s+=row(tr('电源轨'),choices('assemblyRails',unit.mode,[[1,tr('单列')],[2,tr('双列')]]));
 s+=railInspector(d,m);
 if(m.kind==='uno')s+='<p class="note">'+tr('点选排针接线，悬停可查看针脚名。')+'</p>';
 if(m.kind!=='uno'&&eligible.length){
  if(!eligible.some(n=>n.id===dockTarget))dockTarget=(eligible.find(n=>!isStrip(n))||eligible[0]).id;
  s+=row(tr('拼接到'),'<select aria-label="'+tr('拼接到')+'" data-field="dock">'+eligible.map(n=>'<option value="'+n.id+'" '+(dockTarget===n.id?'selected':'')+'>'+boardRef(n)+' · '+moduleTitle(n)+'</option>').join('')+'</select>')+
  '<div class="subtools">'+directions.map(([side,arrow,title])=>'<button data-dock="'+side+'" '+(canMate(m,byId(d,dockTarget),side)?'':'disabled')+' title="'+tr(title)+'">'+arrow+' '+tr(title)+'</button>').join('')+'</div>';
 }else if(m.kind!=='uno'&&others.length){
  const compatible=others.some(n=>directions.some(([side])=>edgesFit(m,n,side)));
  const hint=compatible?'卡扣方向不匹配，请旋转板件或关闭公母接头。':
   others.some(n=>sameLength(m,n))?'请旋转板件，让两条拼接边等长。':'板件长度不同，可关闭公母接头后拼接。';
  s+='<p class="note">'+tr(hint)+'</p>';
 }
 if(linked.length){
  const related=linked.map(n=>'<button data-release="'+n.id+'">'+icon('minus')+tr('拆开')+' '+boardRef(n)+' · '+moduleTitle(n)+'</button>').join('');
  s+='<div class="seams">'+related+(linked.length>1?'<button data-release="all">'+tr('拆开全部接缝')+'</button>':'')+'</div>';
 }
 if(m.kind!=='uno')s+='<p class="note">'+tr('按 R 旋转板件。拖动可移动整组，按住 Alt 可关闭吸附。')+'</p>';
 if(D.boards&&['core','single','rail'].includes(m.kind)&&!m.standard){
  s+=row(tr('孔位行数'),'<input type="number" data-field="moduleRows" value="'+m.rows+'" min="6" max="100">');
 }
 s+='<div class="subtools"><button data-cmd="boards">'+icon('plus')+tr('添加板件')+'</button><button data-cmd="trash" class="danger" '+(d.boards.length===1?'disabled':'')+'>'+icon('trash')+tr('删除')+'</button></div>'+clipboardButtons(true)+'</section>';
 return s;
}
function moduleOption(key,v){
 const d=workspace(D),id=boardSelection;
 if(key==='module'){v?selectBoard(Number(v)):pick(null);return}
 if(key==='dock'){dockTarget=Number(v);inspect();return}
 if(key==='boardRot'){turnSelection(Number(v)-(byId(d,id).rot||0));return}
 if(key==='marks'){
  if(!validMarks(v)||D.boards&&!id)return;
  const targets=railTargets(d,byId(d,id??1));
  if(targets.length)change(()=>D=setRailMarks(D,targets,v));
  return;
 }
 if(key==='railMode'||key==='railGap'){
  const targets=railTargets(d,byId(d,id));
  const boards=d.boards.map(m=>{
   if(!targets.includes(m))return m;
   if(key==='railMode')return withCuts(m,v==='split'?defaultCuts(m):[]);
   const cuts=railCuts(m),i=Number(v);
   return withCuts(m,cuts.includes(i)?cuts.filter(x=>x!==i):[...cuts,i].sort((a,b)=>a-b));
  });
  setBoards({...d,boards},id,!D.boards);return;
 }
 if(key==='connectors'){
  const next=setConnectors(d,id,v==='true');
  if(!next){toast(tr('现有接缝不适合安装接头，请先拆开。'));return}
  setBoards(next,id,!D.boards);return;
 }
 if(key==='assemblyRails'){
  const unit=adjustableAssembly(d,byId(d,id));
  const {next,conflict}=changeRails(d,unit,Number(v));
  if(conflict)toast(formatText(tr('请先移开 {0} 的引脚'),conflict.ref));
  else setBoards(next,unit.core.id);
  return;
 }
 let modules;
 if(key==='moduleRows'){
  const rows=Number(v);
  if(!Number.isInteger(rows)||rows<6||rows>100){toast(tr('行数范围为 6 到 100'));inspect();return}
  const unit=byId(d,id);
  if(rows===unit.rows)return;
  const match=m=>m.id===id||unit.kind==='core'&&isStrip(m)&&!m.standard&&sameLength(unit,m)&&
    d.joints.some(j=>j.includes(id)&&j.includes(m.id))&&boardLocal(unit,boardCorner(m))[1]===0;
  modules=d.boards.map(m=>match(m)?anchorModule(withCuts({...m,rows},railCuts(m),railCuts(m,1)),[0,0],boardCorner(m)):m);
 }
 if(modules){
  const next={...d,boards:modules};
  if(!validLayout(next)||d.items.some(q=>!fitsModules(next,q))){
   toast(tr('行数会影响接缝或已连接的引脚'));inspect();return;
  }
  setBoards(next,id);
 }
}
function removeBoard(){
 const d=workspace(D),id=boardSelection,m=byId(d,id);
 if(!m||d.boards.length===1){toast(tr('请至少保留一块板'));return}
 const used=d.items.find(p=>contacts(p).some(h=>socket(d,h).m.id===id));
 if(used){toast(formatText(tr('请先移开 {0} 的引脚'),used.ref));return}
 const next=trimRailEdges({...d,boards:d.boards.filter(n=>n!==m),joints:d.joints.filter(j=>!j.includes(id))});
 if(next.items.some(p=>!fitsModules(next,p))){toast(tr('小型元件不能跨接独立的板件'));return}
 setBoards(next,null);
}
function splitBoard(key){
 const d=workspace(D);
 const id=boardSelection;
 const part=key==='all'?null:Number(key);
 // Free the strip when clicking its release on the main board.
 const strip=part&&isStrip(byId(d,part))&&!isStrip(byId(d,id));
 const {next,conflict}=strip?release(d,part,id):release(d,id,part);
 if(conflict){toast(formatText(tr('请先移开 {0} 的引脚'),conflict.ref));return}
 setBoards(next,strip?part:id);
 toast(tr('已拆开，接线保留'));
}
function dockBoard(side){
 const d=workspace(D),id=boardSelection;
 if(!canMate(byId(d,id),byId(d,dockTarget),side))return;
 let next=dock(d,id,dockTarget,side);
 // If a power strip borders the selected edge, join the exposed edges of
 // the two assemblies. This also permits stacking two complete dual boards.
 if(!next){
  const left=groupOf(d,id),right=groupOf(d,dockTarget);
  const a=extent(d.boards.filter(m=>left.has(m.id))),b=extent(d.boards.filter(m=>right.has(m.id)));
  const offset=precise(({left:[b.x-a.r,b.y-a.y],right:[b.r-a.x,b.y-a.y],top:[b.x-a.x,b.y-a.b],bottom:[b.x-a.x,b.b-a.y]})[side]);
  const moved=relocate(d,left,offset);
  if(moved)for(const i of left)for(const j of right){
   if(!next&&touchingSide(byId(moved,i),byId(moved,j))===side&&seam(byId(moved,i),byId(moved,j)))next=relocate(d,left,offset,[i,j]);
  }
 }
 if(!next){toast(tr('板件重叠或超出范围，请先挪出空间'));return}
 setBoards(next,id);toast(tr('已拼接，板件将一起移动'));
}
function startBoardDrag(e,pos){
 const d=workspace(D),m=byId(d,Number(e.target.closest('[data-board]')?.dataset.board))||moduleAt(d,pos);
 if(!m){pick(null);return}
 selectBoard(m.id);
 grab(e,'board',{source:d,before:snapshot(),module:m.id});
}
function previewBoard(g,delta,free){
 const shift=delta.map(n=>Math.round(2*n/px)/2);
 if(g.shift&&eq(shift,g.shift)&&free===g.free)return;
 g.shift=shift;g.free=free;
 if(!D.boards)canvas.draw(g.source);
 const next=slide(g.source,g.module,shift,!free,true);
 g.invalid=!next;
 D=next||g.source;
 g.snapped=!!next&&next.joints.length>g.source.joints.length;
 canvas.moveBoards(D,g.source);
 feedback();
 showPosition(g.invalid?tr('板件重叠'):g.snapped?tr('松开拼接'):boardRef(byId(D,g.module)));
}
function finishBoard(g){
 $('position').textContent='';
 if(!g.moved)return;
 if(!g.invalid&&!D.items.every(p=>fitsModules(D,p)))g.invalid=true;
 if(g.invalid||!g.source.boards.some(m=>!eq(origin(m),origin(byId(D,m.id))))&&!g.snapped){
  D=JSON.parse(g.before);
  if(g.invalid)toast(tr('板件重叠或超出范围，请先挪出空间'));
  redraw();return;
 }
 remember(g.before);redrawAnchored();
 if(g.snapped)toast(tr('已拼接，板件将一起移动'));
}
