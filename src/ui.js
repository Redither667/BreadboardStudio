const $=id=>document.getElementById(id);
const icons={
 simulate:'M2 12h5l3-8 4 16 3-8h5',
 run:'M6 4l13 8-13 8z',pause:'M8 5v14M16 5v14',
 restart:'M4 10a8 8 0 1 1 1 7M4 4v6h6',
 book:'M12 6Q7 3 2 5V19Q7 17 12 20Q17 17 22 19V5Q17 3 12 6V20',
 launch:'M14 4h6v6M20 4L10 14M10 5H5q-1 0-1 1v13q0 1 1 1h13q1 0 1-1v-5',
 pencil:'M14 5l5 5M4 16l12-12a2.83 2.83 0 0 1 4 4L8 20l-5 1z',
 addfile:'M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8zM14 2v6h6M8 14h8m-4-4v8',
 open:'M3 18V6a2 2 0 0 1 2-2h5l3 3h6a2 2 0 0 1 2 2v2M3 20l2.4-9H22l-2.4 9z',
 save:'M5 3h11l5 5v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2zM7 21v-8h10v8M7 3v5h8V3',
 download:'M12 3v12M7 10l5 5 5-5M4 15v4a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-4',
 check:'M4 12l5 5L20 6',cloud:'M6 18a5 5 0 0 1-.6-10A7 7 0 0 1 19 9a4.6 4.6 0 0 1-.8 9M9 16l2.5 2.5L16 13',
 close:'M6 6l12 12M6 18L18 6',down:'M5 9l7 7 7-7',right:'M9 5l7 7-7 7',
 search:'M18 10.5a7.5 7.5 0 1 1-15 0 7.5 7.5 0 1 1 15 0zM16 16l5 5',
 select:'M4 3l16 9-7 1.6L10 21z',hand:'M7 12V6a1.6 1.6 0 0 1 3.2 0v5-7.3a1.6 1.6 0 0 1 3.2 0V11 5.2a1.6 1.6 0 0 1 3.2 0V12 8a1.6 1.6 0 0 1 3.2 0v7a7 7 0 0 1-7 7h-1a7 7 0 0 1-5.6-3L3 13a1.6 1.6 0 0 1 2.8-1.6L7 13z',
 wire:'M2 17.5a2.5 2.5 0 1 0 5 0 2.5 2.5 0 1 0-5 0M17 6.5a2.5 2.5 0 1 0 5 0 2.5 2.5 0 1 0-5 0M7 17.5h2.5a2.5 2.5 0 0 0 2.5-2.5V9a2.5 2.5 0 0 1 2.5-2.5H17',
 text:'M5 7V4h14v3M12 4v16M8 20h8',undo:'M9 5l-6 6 6 6M3 11h12a6 6 0 0 1 6 6v2',
 redo:'M15 5l6 6-6 6M21 11H9a6 6 0 0 0-6 6v2',
 rotate:'M4 10a8 8 0 1 1 2 8M4 4v6h6',copy:'M9 9h12v12H9zM15 6V3H3v12h3',
 paste:'M9 5H5v16h14V5h-4M9 3h6v4H9zM9 12h6M9 16h4',
 trash:'M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15M10 10v7m4-7v7',
 minus:'M5 12h14',plus:'M5 12h14M12 5v14',fit:'M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5M8 9h8v6H8z',
 list:'M9 6h12M9 12h12M9 18h12M3 5h2v2H3zM3 11h2v2H3zM3 17h2v2H3z',
 board:'M3 4h18v16H3zM7 8h1m3 0h1m3 0h1M7 16h1m3 0h1m3 0h1M3 12h18',
 xray:'M2 12s3-7 10-7 10 7 10 7-3 7-10 7S2 12 2 12zM15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0z',
 parts:'M3 3h7v7H3zM14 14h7v7h-7zM3 14h7v7H3zM14 7a3.5 3.5 0 1 0 7 0 3.5 3.5 0 1 0-7 0',
 keyboard:'M2 5h20v14H2zM6 9h.1M10 9h.1M14 9h.1M18 9h.1M6 12h.1M10 12h.1M14 12h.1M18 12h.1M8 15h8',
 info:'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0M12 11v5m0-9v.15',
 swap:'M3 8h17l-4-4M21 16H4l4 4',
 sliders:'M3 6h5m4 0h9M3 12h11m4 0h3M3 18h6m4 0h8M8 4h4v4H8zM14 10h4v4h-4zM9 16h4v4H9z',
 front:'M8 8h12v12H8zM6 14H3V3h11v3',back:'M4 4h12v12H4zM18 10h3v11H10v-3'
};
function icon(name){
 return '<svg class="icon" viewBox="0 0 24 24" fill="'+(name==='select'?'currentColor':'none')+'" stroke="currentColor" stroke-width="'+(name==='check'?2.6:1.75)+'" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+icons[name]+'"/></svg>';
}
const btn=(cmd,title,ic=cmd,cls='')=>'<button class="iconbtn '+cls+'" data-cmd="'+cmd+'" title="'+title+'" aria-label="'+title+'">'+icon(ic)+'</button>';
const activate=b=>b?' active':'';
const divider='<span class="sep"></span>';
const $tools=$('tools'),$stage=$('stage'),$sheet=$('sheet'),$dialog=$('modal');
// Every example link opens a fresh copy. Only the main canvas uses a draft.
const queryParams=new URL(location.href).searchParams;
const linkedExample=[...bookExamples,...basicExamples].find(e=>e.id===queryParams.get('example'));
const KEY='breadboard-studio.project.v1';
const startingDrawing=()=>linkedExample?linkedExample.create():sample(1);
// Factory drawings can include localized callout text before the first render.
language=initialLanguage();
const drawingViews=[['board','接线图'],['xray','透视图'],['parts','取值图']];
let D, selected=null, tool='select',placingModel='',wireColor='green',wireStyle='direct',placingRot=0;
const powerTool={polarity:'auto',direction:'auto',length:null};
let undoStack=[],redoStack=[],zoom=1,pan=[0,0],drag=null,wireStart=null,waypoints=[],space=false;
let snapBends=true;
let storageOK=true,bodyOnly=false;
try{const data=linkedExample?null:localStorage.getItem(KEY);D=data?readProject(JSON.parse(data)):startingDrawing()}
catch{D=startingDrawing();storageOK=false}
const multi=new Set();
const current=()=>D.items.find(p=>p.id===selected);
const chosenParts=()=>!multi.size&&selected===null?[]:D.items.filter(p=>multi.has(p.id)||p.id===selected);
const toolTitle=()=>kitTitle(tool,placingModel)||tr(types[tool]?.[0])||'';
document.querySelectorAll('[data-icon]').forEach(el=>el.innerHTML=icon(el.dataset.icon));
const zoomTools=()=>btn('minus',tr('缩小 (-)'))+'<button data-cmd="fit" id="scaleBtn" title="'+tr('适合窗口 (0)')+'">100%</button>'+btn('plus',tr('放大 (+)'))+btn('fit',tr('适合窗口 (0)'),'fit','smallhide');
function toolbar(){
 $tools.innerHTML=btn('library',tr('元件库'),'parts','openSide')+btn('select',tr('选择与移动 (V)'))+btn('hand',tr('平移画布 (H 或按住空格)'))+btn('wire',tr('绘制跳线 (W)'))+btn('text',tr('文字标注 (T)'))+divider+btn('undo',tr('撤销 (⌘Z)'))+btn('redo',tr('重做 (⇧⌘Z)'))+divider+btn('rotate',tr('旋转 (R)'),'rotate','smallhide')+btn('clipCopy',tr('复制 (⌘C)'),'copy','optional')+btn('paste',tr('粘贴 (⌘V)'),'paste','optional')+btn('trash',tr('删除 (Delete)'),'trash','optional')+divider+zoomTools()+btn('settings',tr('图纸设置'),'sliders','openSide');
}
let toastID;
function toast(msg,time=2400){
 $('toast').textContent=msg;$('toast').classList.add('show');clearTimeout(toastID);
 toastID=setTimeout(()=>$('toast').classList.remove('show'),time);
}
const librarySections=[
 ['常用元件',['wire','power','resistor','led','diode','ceramic','electrolytic','chip','transistor','external']],
 ['开关与调节',['button','trimmer','slider','relay','dipswitch','pushbutton','toggle','reed','latch','encoder','relay4100']],
 ['传感与声音',['ldr','phototransistor','thermistor','hall','opto','microphone','speaker','buzzer','probe','touch']],
 ['其他元件',['signal','regulator','display','lightbar','header','battery','aaHolder']]
];
function tileActive(kind,model=''){return tool===kind&&placingModel===model}
function library(){
 const q=$('query').value.trim().toLowerCase();
 const mode=$('category').value;
 const section=(title,rows)=>rows.length?'<h3>'+tr(title)+'<span>'+rows.length+'</span></h3><div class="grid">'+rows.map(([k,model=''])=>{
  const label=tr(types[k][0]);
  return '<button type="button" class="tile'+activate(tileActive(k,model))+'" data-kind="'+k+'" data-model="'+model+'" title="'+label+' · '+tr('点击或拖到画布')+'">'+mini(k,model)+'<span>'+(kitTitle(k,model)||label)+'</span></button>';
 }).join('')+'</div>':'';
 const none='<p class="note">'+tr('没有匹配的元件')+'</p>';
 if(mode==='130'){
  const boards=['syb120','syb130'].filter(k=>matchesBoard(k,q));
  const cards=boards.length?'<h3>'+tr('板件')+'</h3><div class="grid">'+boards.map(k=>{
   const [,label,n,rows]=moduleChoices.find(([key])=>key===k);
   return boardButton(k,label,n,rows);
  }).join('')+'</div>':'';
  const parts=kitGroups.map(([title,parts])=>section(title,parts.filter(([k,v])=>{
   const terms=bookModels[k]?.find(([name])=>name===v)?.[2]||kitValues[k]?.find(([name])=>name===v)?.[1]||'';
   return [k,...variants(types[k][0]),types[k][4],v||types[k][2],terms,kitTitle(k,v)].join(' ').toLowerCase().includes(q);
  }))).join('');
  $('tiles').innerHTML=cards+parts||none;
  return;
 }
 const models=[];
 if(mode==='models'||q.length>=2)for(const [k,list] of Object.entries(bookModels)){
  for(const [model,,terms=''] of list){
   const name=mode==='models'?variants(types[k][0]).join(' '):'';
   if((model+' '+terms+' '+name).toLowerCase().includes(q))models.push([k,model]);
  }
 }
 if(mode==='all'&&q.length>=2)for(const [k,list] of Object.entries(kitValues)){
  for(const [v,terms] of list)if([v,terms,kitTitle(k,v)].join(' ').toLowerCase().includes(q))models.push([k,v]);
 }
 const groups=mode==='models'?'':librarySections.map(([title,keys])=>section(title,keys.filter(k=>{
  if(mode==='more'&&!moreParts.includes(k))return false;
  if(models.some(([type])=>type===k))return false;
  return [k,...types[k],...variants(types[k][0])].join(' ').toLowerCase().includes(q);
 }).map(k=>[k]))).join('');
 $('tiles').innerHTML=section('型号预设',models)+groups+(mode==='all'?findBoards(q):'')||none;
}
function mini(k,model=''){
 const d={...blank(),ed:D.ed};
 const distances={aaHolder:17.6,battery:5,external:3,wire:4.6,resistor:4,diode:3.8,signal:3,thermistor:3.8,ceramic:1.8,electrolytic:1.9,led:2.2,phototransistor:2.2,ldr:2.8,speaker:7};
 const p=makePart(d,k,[0,0],leadParts.includes(k)?[distances[k]||types[k][3],0]:null,preset(k,model));
 if(k==='wire'){p.color='red';p.a=[0,.55];p.b=[4,-.55];p.via=[[1.7,.55],[2.3,-.55]]}
 if(singleLead(p)){p.value='';p.body=[2.6,-1.05]}
 if(k==='external')p.body=[0,2.6];
 if(k==='resistor'&&!model)p.value='4.7K';
 if(isBattery(p))p.body=[0,batterySize(p)[1]/2+3.2];
 if(k==='dipswitch')p.bits=5;
 if(['chip','lightbar','header','latch','relay4100'].includes(k))p.rot=3;
 if(radialTypes.includes(k))p.side=-1;
 const ctr=center(d,p);
 const dy=({probe:.58,touch:.58,aaHolder:-12.8,power:.58,microphone:1.08,buzzer:1.27,battery:-11.16,external:-1.95,phototransistor:D.ed===2?0:1.05,led:D.ed===2?0:1.05,ceramic:.38,electrolytic:.78,thermistor:1.83,signal:D.ed===2?0:-.68,transistor:D.ed===2?0:.38})[k]||0;
 const height=({probe:3.68,touch:3.68,aaHolder:27.8,relay4100:4.25,power:2.94,external:5.8,wire:3,resistor:2.95,diode:2.65,signal:3,thermistor:4.6,ceramic:2.7,phototransistor:D.ed===2?2.3:3.45,led:D.ed===2?2.3:3.45,electrolytic:3.4,chip:Math.max(4.2,(p.count/2+1.7)/1.76,p.wide?7.25:0),button:3.35,trimmer:3.94,relay:9.3,slider:4.75,regulator:4.7,display:8.4,ldr:2.9,speaker:7.4,microphone:3.44,buzzer:5.13,reed:3.87,battery:24,encoder:6.78,hall:3.2,opto:3.95,latch:4.95,dipswitch:4.94,header:3.03,lightbar:5.28,pushbutton:3.94,toggle:3.99})[k]||3.95;
 const a=({probe:-1.5,touch:-1.5,power:-1.5,transistor:D.ed===2?.88:1.36,hall:.84,encoder:3.43})[k]||0;
 const body=at([a-ctr[0],dy-ctr[1]],partArt(d,p));
 return '<svg viewBox="'+[-height*.88,-height/2,height*1.76,height].join(' ')+'">'+namespaced(definitions(body)+body,'m'+k+model.replace(/[^a-z0-9-]/gi,'_'))+'</svg>';
}
function styleThumbnail(ed){
 const d={...blank(),ed,rows:7,rails:D.rails,marks:D.stripMarks?.[0]??D.marks};
 const l=pageBox(d).l;
 const add=(...args)=>d.items.push(makePart(d,...args));
 add('wire',[-4,1],[1,1],{color:'red'});
 add('resistor',[0,2],[0,5],{value:'4.7K',offset:[2.2,.82]});
 add('led',[3,1],[3,3],{side:1});
 const start=d.rails===1?l-.9:l-.75;
 return '<svg preserveAspectRatio="xMidYMid slice" viewBox="'+[start,-1.65,10.7,6.6].join(' ')+'">'+namespaced(art(d),'edition'+ed)+'</svg>';
}
function refreshTools(){
 $tools.querySelectorAll('button').forEach(b=>{
  const act=b.dataset.cmd,marked=act===tool;
  b.classList.toggle('active',marked);
  if(['select','hand','wire','text'].includes(act))b.setAttribute('aria-pressed',marked);
  b.disabled=act==='undo'?!undoStack.length:act==='redo'?!redoStack.length:act==='rotate'?(!boardSelection&&!current()&&!types[tool]):act==='paste'?!drawingClip:['trash','clipCopy'].includes(act)&&!boardSelection&&!multi.size&&!current();
 });
 $('tiles').querySelectorAll('[data-kind]').forEach(b=>b.classList.toggle('active',tileActive(b.dataset.kind,b.dataset.model)));
 $('views').innerHTML=drawingViews.map(([k,s])=>'<button data-mode="'+k+'" class="'+activate(D.view===k)+'" aria-pressed="'+(D.view===k)+'">'+icon(k)+tr(s)+'</button>').join('')+
  '<button data-cmd="simulate" title="'+tr('电路仿真')+'">'+icon('simulate')+tr('仿真')+'</button>';
 $('name').textContent=projectTitle(D);document.title=projectTitle(D)+' · '+tr('面包板工坊');
 $('saved').innerHTML=linkedExample?tr('示例 · 刷新还原'):storageOK?icon('cloud')+tr('本机草稿'):tr('请保存工程');
 $('saved').title=tr(linkedExample?'每次打开示例都会还原原图。要保留修改，请保存工程。':'此浏览器内的自动草稿。更换设备或移动工具文件前，请保存工程。');
 const boards=D.boards?.length||(D.rails===2?3:1);
 const wires=D.items.filter(p=>p.type==='wire').length,parts=boards+D.items.filter(p=>!['wire','text'].includes(p.type)).length;
 $('total').textContent=partCount(parts);$('stats').textContent=partCount(parts)+' · '+wireCount(wires);
 cursor();
}
function cursor(){
 if(simSession){
  $stage.className=drag?'busy':space?'space':'';
  return;
 }
 $stage.className=['pan','board'].includes(drag?.kind)?'busy':space||tool==='hand'?'space':tool!=='select'?'draw':'';
 let hint=tr('拖入元件，或选中元件后点击孔位放置');
 const p=current();
 if(tool==='hand'||space)hint=scrollPans()?tr('拖动或双指滑动平移，捏合缩放，按 0 适合窗口'):tr('拖动画布平移，滚轮缩放，按 0 适合窗口');
 else if(tool==='wire')hint=wireStart?tr('点击终点完成跳线，Shift 加折点，⌥ / Alt 暂停吸附'):tr('依次点击两个孔位接线，也可以从起点拖到终点');
 else if(singleLead({type:tool}))hint=tr('点击孔位或空白处放置，按住 Shift 可连续放置');
 else if(twoTerminals(tool))hint=wireStart?tr('选择第二个孔位'):tr('从一孔拖到另一孔连接两脚，单击使用默认间距');
 else if(tool==='text')hint=tr('单击画布添加文字，双击文字重新编辑');
 else if(tool!=='select')hint=toolTitle()+' · '+tr('点击孔位放置，R 旋转，Esc 取消');
 else if(multi.size)hint=tr('按住 Shift 单击元件，可增选或取消选择。');
 else if(boardSelection)hint=tr('按 R 旋转板件。拖动可移动整组，按住 Alt 可关闭吸附。');
 else if(p&&singleLead(p))hint=tr('拖动圆头调整方向和长度，拖动白点改接，拖动线身整体移动。');
 else if(p?.type==='external')hint=tr('拖动方框可单独移动，双击编辑文字，竖线可换行。');
 else if(p?.type==='transistor')hint=tr('拖动三个白点可分别改接引脚。');
 else if(p&&movableBody(p))hint=bodyOnly?tr('仅移动主体 · 插孔保持固定，拖动主体可调整引脚长度'):tr('拖动移动整体，按住 ⌥ / Alt 拖动可单独移动主体');
 else if(p)hint=p.type==='wire'?tr('拖动端点改接，拖动中间的圆点弯折，双击折点删除'):p.b?tr('拖动端点调整引脚，拖动标签单独排版，R 旋转'):tr('拖动移动，R 旋转，Esc 取消选择');
 $('hint').innerHTML=icon('info')+hint;
}
const row=(label,html)=>'<div class="row"><span>'+label+'</span>'+html+'</div>';
const field=(key,val,max=32,extra='')=>'<input data-field="'+key+'" value="'+esc(val)+'" maxlength="'+max+'" '+extra+'>';
const choose=(key,value,opts)=>'<select aria-label="'+({pinOrder:tr('引脚顺序'),preset:tr('型号预设'),wide:tr('两排间距'),positions:tr('开关位数'),socket:tr('接口形式'),scrollMode:tr('滚动操作'),artwork:tr('元件外观'),pack:tr('外壳尺寸'),mount:tr('引脚布局'),marks:tr('电源轨色线'),labels:tr('元件标签'),lab:tr('标签'),count:tr('引脚数'),notch:tr('缺口样式'),size:tr('字号')}[key]||key)+'" data-field="'+key+'">'+opts.map(([v,s])=>'<option value="'+v+'" '+(v===value?'selected':'')+'>'+s+'</option>').join('')+'</select>';
const choices=(key,value,opts,extra='')=>'<div class="seg '+extra+'">'+opts.map(([v,s])=>'<button class="'+activate(v===value)+'" data-set="'+key+'" data-val="'+v+'" aria-pressed="'+(v===value)+'">'+s+'</button>').join('')+'</div>';
const sw=(key,enabled,label)=>'<button class="toggle'+activate(enabled)+'" data-set="'+key+'" data-val="'+(!enabled)+'" aria-label="'+label+'" role="switch" aria-checked="'+!!enabled+'"></button>';
const swatches=(key,val,opts=Object.keys(colorMap))=>'<div class="paints">'+opts.map(c=>'<button data-set="'+key+'" data-val="'+c+'" title="'+colorLabel(c)+'" class="paint'+activate(val===c)+'" aria-label="'+colorLabel(c)+'" style="background:'+colorMap[c]+'"></button>').join('')+'</div>';
const routing=()=>[['direct',tr('直连')],['hv',tr('先横')],['vh',tr('先竖')],['bend',tr('绕线')]];
function bendControls(){
 const label=tr('折点吸附到孔心');
 return row(label,sw('snapBends',snapBends,label))+
  '<p class="note">'+tr('按住 ⌥ / Alt 可自由放置折点。只有两端接入电路。')+'</p>';
}
const configHead=(name,extra='')=>'<div class="head"><h2>'+name+'</h2>'+extra+'</div>';
const railSwitch=()=>row(tr('电源轨'),choices('rails',D.rails,[[1,tr('单列')],[2,tr('双列')]]));
function styles(){
 return '<section class="block">'+configHead(tr('绘图样式'),btn('close',tr('收起面板'),'close','closeSide'))+
 '<div class="grid">'+[2,3].map(n=>'<button data-set="ed" data-val="'+n+'" aria-pressed="'+(D.ed===n)+'" class="edition'+activate(D.ed===n)+'">'+styleThumbnail(n)+'<span>'+(n===2?tr('第二版'):tr('第三版'))+'</span>'+(D.ed===n?'<i class="check">'+icon('check')+'</i>':'')+'</button>').join('')+'</div>'+
 artworkPicker()+(D.boards?'':railSwitch())+'</section>';
}
function boardSettings(){
 return '<section class="block">'+configHead(tr('画板设置'))+
 (!D.boards&&!boardSelection?railMarkPicker(D.rails===2,D.stripMarks?'':D.marks):'')+
 (D.boards?(boardSelection?'':boardChooser(D,'')):row(tr('孔位行数'),'<div class="number">'+btn('fewer',tr('减少一行'),'minus')+'<input aria-label="'+tr('孔位行数')+'" data-field="rows" type="number" value="'+D.rows+'" min="6" max="100">'+btn('more',tr('增加一行'),'plus')+'</div>'))+
 row(tr('元件标签'),choose('labels',D.labels,[['auto',tr('跟随版式')],['show',tr('元件参数')],['ref',tr('元件位号')],['hide',tr('隐藏')]]))+
 '</section><section class="block">'+configHead(tr('画布背景'))+backgroundPicker(false)+'</section>'+(!boardSelection&&drawingClip?clipboardButtons(false):'');
}
function backgroundPicker(exporting){
 const keys=exporting?['blue','white','clear']:['blue','white'];
 const current=exporting?D.bg:screenBackground(D);
 const title=tr(exporting?'导出背景':'画布背景');
 const opts=keys.map(key=>{
  const selected=current===key,swatch=paperColor(D,key);
  const attr=exporting?'data-export-bg="'+key+'"':'data-set="bg" data-val="'+key+'"';
  return '<button '+attr+' aria-pressed="'+selected+'" class="'+activate(selected)+'"><b class="'+key+'" '+
   (key==='clear'?'':'style="background:'+swatch+'"')+'></b>'+tr({blue:'书本蓝',white:'白色',clear:'透明'}[key])+'</button>';
 });
 return '<div id="'+(exporting?'exportBackground':'background')+'" role="group" aria-label="'+title+'" class="background-options">'+opts.join('')+'</div>';
}
function polarityControl(p){
 const options=[['+','＋ '+tr('正极')],['-','− '+tr('负极')]];
 if(!p)options.unshift(['auto',tr('自动')]);
 return '<h3>'+tr('极性')+'</h3>'+choices(p?'polarity':'powerMode',p?p.polarity:powerTool.polarity,options,'full');
}
function powerControls(p){
 const angle=p?powerAngle(p):powerTool.direction,automatic=p?!p.body:powerTool.length===null;
 const length=p?round(Math.hypot(...bodyOffset(D,p))):powerTool.length;
 const names=['上方','右上','右侧','右下','下方','左下','左侧','左上'];
 const directions=[315,0,45,270,'auto',90,225,180,135].map(a=>{
  const auto=a==='auto',label=tr(auto?'自动':names[a/45]);
  const active=auto?angle==='auto':angle!=='auto'&&Math.abs(angle-a)<.01;
  const arrow='<svg viewBox="0 0 20 20" aria-hidden="true"><path transform="rotate('+a+' 10 10)" d="M10 17V3M4 9L10 3L16 9"/></svg>';
  return '<button type="button" data-set="powerDirection" data-val="'+a+'" title="'+label+'" aria-label="'+label+'" aria-pressed="'+active+'">'+(auto?label:arrow)+'</button>';
 }).join('');
 const heading=tr('朝向')+(angle==='auto'?'':' <small>'+Math.round(angle*10)/10+'°</small>');
 const title=tr('长度（孔距）');
 return (!p||isPower(p)?polarityControl(p):'')+'<div class="power-controls"><div><div>'+heading+'</div>'+
  '<div class="power-directions" role="group" aria-label="'+tr('朝向')+'">'+directions+'</div></div>'+
  '<div class="power-length"><label>'+title+'<input type="number" min="0.1" max="399" step="any" data-field="powerLength" value="'+(length??'')+'" placeholder="'+tr('自动')+'"></label>'+
  '<button type="button" data-set="powerLength" data-val="auto" aria-pressed="'+automatic+'" title="'+tr('选择方向和长度，或拖动圆头。默认长度随版式和孔位调整。')+'">'+tr('默认长度')+'</button></div></div>';
}
function clipboardButtons(copy){
 return '<div class="subtools clip-tools">'+(copy?'<button data-cmd="clipCopy">'+icon('copy')+tr('复制')+'</button>':'')+
  '<button data-cmd="paste" '+(drawingClip?'':'disabled')+'>'+icon('paste')+tr('粘贴')+'</button></div>';
}
function properties(p){
 const t=p.type;
 const label=t==='wire'?tr('跳线'):tr(types[t][0]);
 let s='<section class="block setup">'+configHead(label,'<span class="tag">'+esc(p.ref)+'</span>'+btn('select',tr('取消选择'),'close'));
 if(t==='wire'){
  s+='<h3>'+tr('导线颜色')+'</h3>'+swatches('color',p.color)+
    '<h3 style="margin-top:16px">'+tr('重新布线')+'</h3>'+choices('route','',routing(),'full')+bendControls();
 }else if(singleLead(p)){
  const caption=tr(isPower(p)?'电源文字':'文字');
  s+=powerControls(p)+row(caption,field('value',p.value,48,'aria-label="'+caption+'"'))+
   '<p class="note">'+tr('拖动圆头调整方向和长度，拖动白点改接，拖动线身整体移动。')+'</p>';
  if(p.offset)s+='<div class="subtools"><button data-cmd="resetlabel">'+tr('重置标签位置')+'</button></div>';
 }else{
  if(t!=='text')s+=row(tr('位号'),field('ref',p.ref,16,'aria-label="'+tr('位号')+'"'));
  const propName=({external:tr('框内文字'),text:tr('文字'),chip:tr('型号'),resistor:tr('阻值'),ceramic:tr('容量'),electrolytic:tr('容量'),trimmer:tr('阻值'),diode:tr('型号'),signal:tr('型号'),transistor:tr('型号'),phototransistor:tr('型号')})[t]||tr('参数');
  if(isBattery(p))s+='<p class="note">'+batteryMM[t].join(' × ')+' mm'+(t==='aaHolder'?' · AA Ø14.5 × 50.5 mm':'')+'</p>';
  if(t==='aaHolder')s+=row(tr('电池数量'),choices('cells',p.cells,[1,2,3,4].map(n=>[n,n])));
  if(t==='led')s+=row(tr('直径'),choices('mm',p.mm||5,[[3,'3 mm'],[5,'5 mm']]));
  if(kitValues[t]&&t!=='led'){
   const list=kitValues[t].map(([v])=>[v,kitTitle(t,v)]);
   s+=row(tr('型号预设'),choose('preset',list.some(([v])=>v===p.value)?p.value:'',[['',tr('手动设置')],...list]));
  }
  if(bookModels[t]){
   const selected=bookModels[t].find(([v,n])=>v===p.value&&(!n||n===p.count&&!!p.wide===(n===24)));
   s+=row(tr('型号预设'),choose('preset',selected?.[0]||'',[['',tr('手动设置')],...bookModels[t].map(([v,n])=>[v,v+(n?' · '+n:'')])]));
  }
  s+=row(propName,field('value',p.value,48,'aria-label="'+propName+'"'));
  if(t==='transistor'){
   s+=row(tr('引脚顺序'),choose('pinOrder',p.pinOrder||'auto',[['auto',tr('自动')+' · '+bjtDefault(p)],...bjtOrders.map(code=>[code,code])]))+
    '<div class="pinlist pin-order">'+contacts(p).map((h,i)=>'<div><span>'+bjtOrder(p)[i]+'</span><b>'+pinName(h,D)+'</b></div>').join('')+'</div>'+
    '<p class="note">'+tr('请按厂商与封装核对脚序，改序不移动孔位。')+'</p>';
   const ref=simReference(p);
   if(ref.url)s+='<p class="note"><a href="'+esc(ref.url)+'" target="_blank" rel="noopener noreferrer">'+tr('参考')+' · '+esc(ref.name)+' · '+bjtDefault(p)+' ↗</a></p>';
   else s+='<p class="note">'+tr('未识别型号，暂用 EBC 画图。请手动核对脚序，此型号暂不支持仿真。')+'</p>';
   if(p.pinOrder)s+='<p class="note">'+tr('已手动指定脚序。改回自动即可跟随型号。')+'</p>';
   const layout=baseLayout(D,p);
   if(layout)s+=row(tr('基极偏移'),choices('baseOffset',layout.offset,[[-2,'−2'],[-1,'−1'],[0,'0'],[1,'+1']]));
   if(layout?.offset==null)s+='<p class="note">'+(layout?tr('自由布局。选择偏移值可将基极移回中线。'):tr('自由布局。发射极和集电极在同一行或列且相距两格时，可设置基极偏移。'))+'</p>';
   if(!p.pinOrder&&/^S?901[23]$/i.test(p.value))s+='<p class="note">'+(p.value.endsWith('2')?'PNP':'NPN')+' · '+tr('平面朝前，按书中封装从左到右为 E、B、C。')+'</p>';
  }
  if(['ceramic','electrolytic'].includes(t)){
   const size=({S:tr('小'),M:tr('中'),L:tr('大')})[autoSize(p)];
   s+=row(tr('外壳尺寸'),choose('pack',p.pack||'auto',[['auto',tr('自动')+' · '+size],['S',tr('小')],['M',tr('中')],['L',tr('大')]]));
   s+='<p class="note">'+(p.pack?tr('已手动选定尺寸。改回自动即可跟随容量。'):microfarads(p.value)===null?tr('未识别容量，暂用中号。可输入 100nF 或 10μF。'):tr('尺寸随容量调整。未标单位时按 μF 处理。'))+'</p>';
  }
  if(radialTypes.includes(t)||axialTypes.includes(t)){
   const auto={...p,mount:null,body:null};
   const bend=radialTypes.includes(t)?mounting(D,auto).bent:!!leadLift(D,auto,dist(project(D,p.a),project(D,p.b))/2);
   const opts=[['auto',tr('自动')+' · '+(bend?tr('弯脚'):tr('直脚'))],['bend',tr('固定弯脚')]];
   if(p.body)opts.push(['manual',tr('手动定位')]);
   s+=row(tr('引脚布局'),choose('mount',p.body?'manual':p.mount||'auto',opts));
  }
  if(t==='chip'){
   s+=row(tr('引脚数'),choose('count',p.count,[4,6,8,10,12,14,16,18,20,22,24,28].map(n=>[n,'DIP-'+n])));
   s+=row(tr('两排间距'),choose('wide',!!p.wide,[[false,'7.62 mm'],[true,'15.24 mm']]));
   s+=row(tr('缺口样式'),choose('notch',p.notch,[['shallow',tr('浅缺口')],['deep',tr('深缺口')]]));
  }
  if(t==='text')s+=row(tr('字号'),choose('size',p.size,[[.65,tr('小')],[.85,tr('常规')],[1,tr('中')],[1.25,tr('大')],[1.5,tr('特大')]]))+row(tr('文字底框'),sw('boxed',p.boxed,tr('文字底框')))+swatches('color',p.color);
  if(t==='external')s+='<p class="note">'+tr('拖动方框可单独移动，双击编辑文字，竖线可换行。')+'</p><h3>'+tr('导线颜色')+'</h3>'+swatches('color',p.color);
  if(t==='phototransistor'&&/^PT334-6C$/i.test(p.value))s+='<p class="note">'+tr('PT334-6C 的短脚是集电极 C，长脚是发射极 E。')+'</p>';
  if(t==='dipswitch'){
   s+=row(tr('开关位数'),choose('positions',p.count,[[4,'4'],[8,'8']]))+
    '<h3>'+tr('拨到 ON 的开关')+'</h3><div class="switchbank">'+range(p.count).map(i=>{
     const on=!!(p.bits&(1<<i));
     return '<button data-set="bit" data-val="'+i+'" aria-pressed="'+on+'" class="'+(on?'active':'')+'">'+(i+1)+'</button>';
    }).join('')+'</div><p class="note">'+tr('点按编号切换拨杆位置，仿真时以此为初始状态。')+'</p>';
  }
  if(t==='toggle'||t==='pushbutton')s+=row(tr('开关状态'),choices('bits',p.bits,[[0,tr(t==='toggle'?'上拨':'松开')],[1,tr(t==='toggle'?'下拨':'按下')]]));
  if(t==='header')s+=row(tr('接口形式'),choose('socket',p.socket,[[false,tr('排针')],[true,tr('排母')]]))+row(tr('引脚数'),choose('count',p.count,range(40).map(i=>[i+1,i+1])));
  if(t==='opto'&&p.value==='ITR9606-F')s+='<p class="note">'+tr('内侧为光路。A、K 是红外 LED 的正负极，C、E 是接收管的集电极和发射极。')+'</p>';
  if(t==='microphone')s+='<p class="note">'+tr('外壳相连的一脚为负极。')+'</p>';
  if(t==='encoder')s+='<p class="note">'+tr('中脚为公共端，两侧为 A、B 两相信号。')+'</p>';
  if(t==='led'||t==='lightbar')s+=swatches('color',p.color,['red','green','blue','yellow','orange','purple']);
  if(t==='resistor')s+='<p class="note">'+(resistCode(p.value)?tr('色环随阻值更新，可输入 470、4.7K、1M。'):tr('此阻值无法用两位有效数字表示，暂不画色环。'))+'</p>';
  if(t==='external'||isBattery(p)){
   s+='<p class="note">'+tr('拖动两个白点，可分别接到不同的板件。')+'</p>';
   if(p.body)s+='<div class="subtools"><button data-cmd="resetbody">'+tr('复位主体')+'</button></div>';
  }else if(movableBody(p)){
   s+=row(tr('拖动范围'),choices('scope',bodyOnly?'body':'all',[['all',tr('整体')],['body',tr('仅主体')]]));
   s+='<p class="note">'+(bodyOnly?tr('拖动时固定插孔，引脚随主体伸缩。'):tr('按住 ⌥ / Alt 拖动可单独移动主体。'))+'</p>';
   const canReset=p.body||t==='transistor'&&p.side===1&&transistorLayout(D,p)?.offset;
   if(canReset||floatingCases.includes(t))s+='<div class="subtools">'+(floatingCases.includes(t)?'<button data-cmd="side">'+tr('翻到另一侧')+'</button>':'')+(canReset?'<button data-cmd="resetbody">'+tr('复位主体')+'</button>':'')+'</div>';
  }
  if(t!=='text'&&t!=='external')s+=row(tr('标签'),choose('lab',p.lab||'auto',[['auto',tr('跟随画板')],['show',tr('参数')],['ref',tr('位号')],['hide',tr('隐藏')]]));
  if(p.offset)s+='<div class="subtools"><button data-cmd="resetlabel">'+tr('重置标签位置')+'</button></div>';
 }
 if(p.b){
  const canTurn=radialTypes.includes(t)||axialTypes.includes(t)||['thermistor','microphone','buzzer'].includes(t)||
   roundCases.includes(t)&&bodyOffset(D,p).some(Boolean);
  s+='<div class="subtools"><button data-cmd="flip">'+icon('swap')+((polarized.includes(t)||['phototransistor','diode','signal'].includes(t))?tr('对调极性'):tr('对调引脚'))+'</button>'+
   (canTurn?'<button data-cmd="side">'+tr('翻到另一侧')+'</button>':'')+'</div>';
 }
 if(t!=='text'&&t!=='transistor'){
  const pins=contacts(p);
  const ends=t==='phototransistor'?['集电极','发射极']:polarized.includes(t)?['正极','负极']:['起点','终点'];
  const names=kitTerminals(p);
  if(singleLead(p)&&p.free)s+='<p class="note">'+tr('自由放置，未连接孔位')+'</p>';
  else if(names||t==='dipswitch'){
   const rows=t==='dipswitch'?range(p.count).map(i=>[i+1,pins.slice(2*i,2*i+2)]):pins.map((h,i)=>[names[i],[h]]);
   s+='<h3>'+tr('引脚与孔位')+'</h3><div class="pinlist">'+rows.map(([name,holes])=>'<span>'+name+'</span><b>'+holes.map(h=>pinName(h,D)).join(' ↔ ')+'</b>').join('')+'</div>';
  }else s+='<p class="note">'+(p.b?pins.map((h,i)=>tr(ends[i])+' '+pinName(h,D)).join('　'):tr('引脚')+' '+pins.map(h=>pinName(h,D)).join(separator()))+'</p>';
 }
 s+='<div class="subtools">'+btn('rotate',tr('旋转'),'rotate')+btn('copy',tr('创建副本 (⌘D)'),'copy')+btn('front',tr('置于顶层'),'front')+btn('back',tr('置于底层'),'back')+btn('trash',tr('删除'),'trash','danger')+'</div>'+clipboardButtons(true)+'</section>';
 return s;
}
let styleNode,styleKey,styleKit;
function inspect(){
 const p=current();
 const wireOpts=tool==='wire'?'<section class="block">'+configHead(tr('绘制跳线'),btn('select',tr('结束接线'),'close'))+swatches('wireColor',wireColor)+choices('wireStyle',wireStyle,routing(),'full')+bendControls()+'<p class="note">'+tr('画完一根可继续接线。按住 Shift 点击可加折点，点选择工具结束。')+'</p></section>':'';
 const powerOpts=tool==='power'?'<section class="block setup">'+configHead(tr('电源线'),btn('select',tr('取消选择'),'close'))+
  powerControls(null)+'<p class="note">'+tr('放到孔位会自动吸附，也可以放在空白处。按住 ⌥ / Alt 可关闭吸附。')+'</p></section>':'';
 // The two SVG style thumbnails depend on the style and artwork, not on
 // which component is selected. Keep them mounted across edits.
 const panel=$('inspector'),key=[language,D.ed,D.rails,!!D.boards,D.stripMarks?.[0]??D.marks,artworkActive].join();
 if(key!==styleKey||styleKit!==customArtwork){
  panel.innerHTML=styles();
  styleNode=panel.firstElementChild;styleKey=key;styleKit=customArtwork;
 }else{
  while(styleNode.previousElementSibling)styleNode.previousElementSibling.remove();
  while(styleNode.nextElementSibling)styleNode.nextElementSibling.remove();
 }
 if(multi.size){
  const buttons='<div class="subtools"><button data-cmd="clipCopy">'+icon('copy')+tr('复制')+'</button>'+
   '<button data-cmd="paste" '+(drawingClip?'':'disabled')+'>'+icon('paste')+tr('粘贴')+'</button>'+
   '<button class="danger" data-cmd="trash">'+icon('trash')+tr('删除')+'</button></div>';
  panel.insertAdjacentHTML('afterbegin','<section class="block setup">'+configHead(partCount(multi.size),btn('select',tr('取消选择'),'close'))+
   '<p class="note">'+tr('按住 Shift 单击元件，可增选或取消选择。')+'</p>'+
   '<p class="note">'+chosenParts().map(p=>esc(p.ref)).join(separator())+'</p>'+buttons+'</section>');
  return;
 }
 if(p&&singleLead(p)){
  panel.insertAdjacentHTML('afterbegin',properties(p));return;
 }
 if(powerOpts)panel.insertAdjacentHTML('afterbegin',powerOpts);
 if(boardSelection)panel.insertAdjacentHTML('afterbegin',boardInspector());
 panel.insertAdjacentHTML('beforeend',p?properties(p):wireOpts+boardSettings());
}

const artworkEnabledKey=artworkKey+'.active';
function initArtwork(){
 let saved=null,preferred='local';
 try{saved=localStorage.getItem(artworkKey);preferred=localStorage.getItem(artworkEnabledKey)||'local'}catch{}
 if(saved||bundledArtwork){
  try{setArtwork(parseArtwork(saved||bundledArtwork),preferred==='local')}catch{}
 }
 $('art-import').addEventListener('change',async event=>{
  const file=event.target.files[0];event.target.value='';
  if(!file)return;
  try{
   if(file.size>512000)throw Error('size');
   const text=await file.text(),data=parseArtwork(text);
   let persisted=false;
   try{
    localStorage.setItem(artworkKey,text);
    localStorage.setItem(artworkEnabledKey,'local');
    persisted=true;
   }catch{}
   setArtwork(data);
   $('tiles').dataset.ed='';redraw();
   toast(persisted?tr('本地外观已启用，仅保存在此浏览器。'):tr('已启用，关闭页面前请保存文件。'));
  }catch{toast(tr('请选择有效的元件外观 JSON 文件'))}
 });
}
function artworkPicker(){
 const opts=[['builtin',tr('内置')]];
 if(customArtwork)opts.push(['local',tr('本地')]);
 opts.push(['import',tr('导入外观…')]);
 if(customArtwork&&!bundledArtwork)opts.push(['remove',tr('移除本地外观')]);
 return row(tr('元件外观'),choose('artwork',artworkActive?'local':'builtin',opts));
}
function changeArtwork(value){
 if(value==='import'){
  document.querySelector('select[data-field="artwork"]').value=artworkActive?'local':'builtin';
  $('art-import').click();
  return;
 }
 if(value==='remove'){
  try{localStorage.removeItem(artworkKey)}catch{}
  value='builtin';setArtwork(null);
 }
 try{localStorage.setItem(artworkEnabledKey,value)}catch{}
 setArtwork(customArtwork,value==='local');
 $('tiles').dataset.ed='';redraw();
}
