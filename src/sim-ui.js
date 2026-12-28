// The live run owns a separate, read-only rendering of the drawing. The editor,
// its camera and undo history are touched only by an explicit ratings save.
const simExamples=['current','hold','overload','led','timer'];
function simPicture(drawing){
 const d={...drawing,view:'board'},rect=pageBox(d);
 let s=d.boards?boardScene(d):board(d),labels='',marks='';
 for(const p of d.items){
  const pos=plus(center(d,p),movableBody(p)?bodyOffset(d,p):[0,0]);
  s+='<g data-sim-item="'+p.id+'">'+partArt(d,p,false,rect)+'</g>';
  const label=labelInfo(d,p,rect);
  if(label)labels+=label.html;
  if(simSwitch(p.type)||p.type==='led'||Object.keys(simDefaults(p)).length){
   marks+=at(pos,'<g data-fault="'+p.id+'" style="display:none">'+dot(0,0,.62,'#b43d24','white',.09)+
    path('M-.23 -.23L.23 .23M-.23 .23L.23 -.23','none','white',.14)+'</g>'+
    (p.type==='led'?'<g data-lamp="'+p.id+'">'+dot(0,0,2.1,'url(#bb-lit)')+'</g>':''));
  }
 }
 const glow='<radialGradient id="bb-lit"><stop stop-color="#fff8ad"/><stop offset=".46" stop-color="#ffe86e" stop-opacity=".52"/><stop offset="1" stop-color="#ffb129" stop-opacity="0"/></radialGradient>';
 return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="'+[rect.x-.5,rect.y-.5,rect.w+1,rect.h+1].join(' ')+'">'+
  namespaced(definitions(s)+'<defs>'+glow+'</defs>'+s+'<g pointer-events="none">'+
   '<rect id="sim-outline" rx=".26" fill="#248a720b" stroke="#007863" stroke-width="1.5" stroke-dasharray="5 3" vector-effect="non-scaling-stroke"/>'+
   labels+marks+'</g>','sim')+'</svg>';
}
const simNumber=v=>Number(Math.abs(v)<1e-12?0:v.toPrecision(4)).toString();
function simUnits(v,unit){
 const a=Math.abs(v);
 if(a<1e-11)return '0 '+unit;
 if(unit==='Ω'&&a>=1e6)return a>=1e9?simNumber(v/1e9)+' GΩ':simNumber(v/1e6)+' MΩ';
 const [k,m]=a>=1?[1,'']:a>=.001?[1000,'m']:a>=.000001?[1e6,'µ']:[1e9,'n'];
 return simNumber(v*k)+' '+m+unit;
}
function simulationDialog(initial='current',preferred=null){
 const exampleNames=[tr('当前图纸')+' · '+projectTitle(D),tr('电容保压与漏电'),tr('电阻过载'),tr('按钮点亮 LED'),tr('555 双灯交替闪烁')];
 const modeKey='breadboard-studio.sim-mode';
 let mode='ideal';
 try{if(localStorage.getItem(modeKey)==='semi')mode='semi'}catch{}
 if(['ideal','semi'].includes(preferred))mode=preferred;
 const sources=simExamples.map((key,i)=>'<option value="'+key+'">'+esc(exampleNames[i])+'</option>').join('');
 const shell='<div class="simulator">'+
  '<div class="sim-top"><select id="sim-source" aria-label="'+tr('选择电路')+'">'+sources+'</select>'+
   '<div class="sim-modes"><button data-sim-mode="ideal">'+tr('理想仿真')+'</button><button data-sim-mode="semi">'+tr('半理想仿真')+'</button></div></div>'+
  '<div id="sim-intro"></div>'+
  '<div class="sim-body"><div class="sim-left"><div id="sim-stage"></div>'+
   '<div class="sim-transport"><button id="sim-run" class="primary"></button>'+
   '<button id="sim-tick">+0.1 s</button><button id="sim-reset">'+icon('restart')+tr('复位')+'</button>'+
   '<select id="sim-speed" aria-label="'+tr('仿真速度')+'">'+[.1,1,5,10].map(s=>'<option value="'+s+'" '+(s===1?'selected':'')+'>'+s+'×</option>').join('')+'</select>'+
   '<output id="sim-clock">0.00 s</output></div><div id="sim-switches"></div><div id="sim-tip"></div></div>'+
   '<div class="sim-right"><div id="sim-error" role="alert" hidden></div>'+
   '<div id="sim-data"><div class="sim-supply"><span>'+tr('电源电流')+'</span><strong id="sim-amps"></strong></div>'+
    '<select id="sim-part" aria-label="'+tr('测量元件')+'"></select>'+
    '<div id="sim-values"></div><div id="sim-chart"></div><div id="sim-load"></div>'+
    '<div id="sim-params"></div><div id="sim-events" role="status"></div></div></div></div>'+
  '<details class="sim-info"><summary>'+tr('支持范围与模型假设')+'</summary>'+
  '<p>'+tr('支持一对直流电源线或一组电池，以及电阻、电位器、按钮、单刀开关、干簧管、二极管、LED、电容和 8 脚 555。未建模的器件会停止计算。')+'</p>'+
  '<p>'+tr('两种模式都采用理想电源、近似恒压降二极管和简化的 555。半理想模式按手册限值估算电容漏电和二极管反向电流。用功率比、正向电流比和电压比的平方中最大的一项计算负荷。电解电容反向限值假定为 1 V。')+'</p>'+
  '<p>'+tr('点击参考型号可查看手册。漏电按测试点线性折算，不代表典型值。硅二极管正向压降近似取 0.7 V，未模拟反向击穿曲线。')+'</p>'+
  '<p>'+tr('应力按 4 秒时间常数积累和衰减，达到 100% 后按开路处理。参数和失效时间仅供教学，不能用于判断实物安全。复位会清除电荷、损坏和开关状态。')+'</p></details></div>';
 dialog(tr('电路仿真'),shell,'',clicked);
 const panel=$dialog.querySelector('.simulator'),source=$('sim-source'),stage=$('sim-stage'),part=$('sim-part');
 const q=s=>panel.querySelector(s);
 let drawing,sim,selected,playing=false,frame=0,last=0,budget=0,history=[],nextSample=0;
 const changes=new Map();
 const currentPart=()=>sim.components.find(c=>c.p.id===selected);
 source.value=simExamples.includes(initial)?initial:'current';
 function playback(on){
  cancelAnimationFrame(frame);playing=on;
  $('sim-run').innerHTML=icon(on?'pause':'run')+tr(on?'暂停':'运行');
  $('sim-run').setAttribute('aria-pressed',String(on));
  if(on){last=performance.now();budget=0;frame=requestAnimationFrame(tick)}
 }
 function fail(err){
  playback(false);
  $('sim-error').hidden=false;
  $('sim-error').textContent=err.message;
  $('sim-run').disabled=$('sim-tick').disabled=true;
  $('sim-data').hidden=true;
  $('sim-switches').replaceChildren();
  for(const el of stage.querySelectorAll('[data-lamp]'))el.style.opacity=0;
  sim=null;
 }
 function openSource(){
  drawing=source.value==='current'?D:simulationExample(source.value);
  selected=null;changes.clear();
  start();
 }
 function start(){
  playback(false);
  for(const b of panel.querySelectorAll('[data-sim-mode]'))b.setAttribute('aria-pressed',b.dataset.simMode===mode);
  $('sim-intro').textContent=tr(mode==='ideal'?'无漏电，不模拟损坏。切换模式会复位。':'计入漏电和过载损坏。切换模式会复位。');
  $('sim-tip').textContent=tr(({hold:'运行后断开 S1，观察 C1 的电压。',overload:'观察 R1 的功耗与额定功率。',led:'切换 S1，观察 LED 和电源电流。'})[source.value]||'点击图中的元件查看读数。');
  stage.innerHTML=simPicture(drawing);
  stage.style.background=paperColor({...drawing,bg:screenBackground(drawing)});
  $('sim-clock').textContent='0.00 s';
  $('sim-events').textContent='';
  $('sim-error').hidden=true;
  try{
   sim=makeSimulation(drawing,mode,changes);
   if(source.value==='hold'||source.value==='led'){
    sim.components.find(c=>c.type==='button').closed=true;
    sim.refresh();
   }
  }catch(err){fail(err);return}
  $('sim-data').hidden=false;
  $('sim-run').disabled=$('sim-tick').disabled=false;
  const list=sim.components;
  part.innerHTML=list.map(({p})=>'<option value="'+p.id+'">'+esc(p.ref+' · '+tr(types[p.type][0])+(p.value?' '+p.value:''))+'</option>').join('');
  const initial=list.find(c=>c.p.ref==='C2'&&simCap(c.type))||list.find(c=>simCap(c.type))||list.find(c=>c.type==='led')||list[0];
  selectPart(currentPart()||initial);
  switches();
  for(const c of list){
   c.element=q('[data-sim-item="'+c.p.id+'"]');
   c.lamp=q('[data-lamp="'+c.p.id+'"]');
   c.fault=q('[data-fault="'+c.p.id+'"]');
   c.element.classList.add('measurable');
  }
  render();
 }
 function switches(){
  $('sim-switches').innerHTML=sim.components.map(c=>{
   const {type:t,p}=c;
   if(simSwitch(t)){
    const state=c.pins.length===3?(c.closed?'2–3':'2–1'):tr(c.closed?'闭合':'断开');
    return '<button data-sim-toggle="'+p.id+'" aria-pressed="'+c.closed+'">'+esc(p.ref)+' · '+state+'</button>';
   }
   if(t==='trimmer')return '<label>'+esc(p.ref)+' <input type="range" min="1" max="99" data-wiper="'+p.id+'" value="'+Math.round(c.wiper*100)+'"><output>'+Math.round(c.wiper*100)+'%</output></label>';
   return '';
  }).join('');
 }
 function selectPart(c){
  selected=c.p.id;part.value=selected;
  history=[];nextSample=sim.time;record();
  const b=q('[data-sim-item="'+selected+'"]').getBBox(),outline=$('sim-outline');
  for(const [name,x] of Object.entries({x:b.x-.22,y:b.y-.22,width:b.width+.44,height:b.height+.44}))outline.setAttribute(name,x);
  parameters(c);
 }
 function referenceInfo(c){
  const {name,url,defaults,testMa,ratedUa,signal,outside}=c.reference;
  const {type:t,rating:r}=c;
  let note='';
  if(t==='electrolytic')note=formatText(tr('20 °C，施加 {0} V 两分钟后漏电上限 {1}。'),r.volts,simUnits(ratedUa*1e-6,'A'));
  else if(t==='ceramic')note=formatText(tr('25 °C，施加额定电压 120 秒后绝缘电阻下限 {0}。'),simUnits(defaults.leakM*1e6,'Ω'));
  else if(t==='led')note=formatText(tr('典型压降 {0} V @ {1} mA。反向漏电上限 {2} µA @ 5 V。'),defaults.vf,testMa,defaults.irUa);
  else if(signal)note=tr('25 °C 漏电上限为 25 nA @ 20 V、5 µA @ 75 V。0.5 W 要求引线温度不超过 25 °C。');
  else if(t==='diode'||t==='signal')note=formatText(tr('25 °C 漏电上限为 5 µA @ {0} V。平均整流电流上限为 1 A。'),defaults.reverseV);
  else note=formatText(tr('70 °C 额定功率 {0} W。'),defaults.watts);
  return '<div class="sim-ref"><a href="'+url+'" target="_blank" rel="noopener noreferrer">'+tr('参考')+' · '+esc(name)+' ↗</a>'+
   '<small>'+esc(note)+(outside?' '+tr('按同类规格估算。'):'')+'</small></div>';
 }
 function parameters(c){
  const fields={watts:[tr('额定功率'),'W'],leakM:[tr('漏电电阻'),'MΩ'],volts:[tr('额定耐压'),'V'],
   vf:[tr('正向压降'),'V'],maxMa:[tr('正向电流上限'),'mA'],reverseV:[tr('反向耐压'),'V'],irUa:[tr('反向漏电上限'),'µA']};
  let html='';
  if(sim.semi)for(const [key,value] of Object.entries(c.rating)){
   const [name,unit]=fields[key];
   const manual=Object.hasOwn(c.custom,key);
   html+='<label><span>'+name+(manual?' <em>•</em>':'')+'</span><input data-rating="'+key+'" aria-label="'+name+'" type="number" min="0.000001" max="1000000" step="any" value="'+(manual?value:Number(value.toPrecision(5)))+'"><span>'+unit+'</span></label>';
  }
  if(html){
   html=referenceInfo(c)+html;
   if(Object.keys(c.custom).length)html+='<button class="outline" id="sim-auto">'+tr('恢复自动取值')+'</button>';
   html+='<small>'+tr('调整参数会复位。默认值仅供教学。')+'</small>';
  }
  if(source.value==='current'&&changes.size)html+='<button id="sim-save" class="outline">'+tr('将参数保存到图纸')+'</button>';
  $('sim-params').innerHTML=html;
 }
 function record(){
  const c=currentPart();
  history.push([sim.time,c.rating.watts?c.power:c.v]);
  if(history.length>201)history.shift();
  nextSample=sim.time+.04;
 }
 function plot(c){
  const power=!!c.rating.watts,unit=power?'W':'V',scale=power?c.rating.watts:sim.source.v;
  const values=history.map(pt=>pt[1]),hi=Math.max(scale,...values),lo=Math.min(0,...values);
  const X=t=>round(4+272*(t-Math.max(sim.time-8,0))/8),Y=v=>round(63-56*(v-lo)/(hi-lo));
  const points=history.filter(([t])=>t>=sim.time-8).map(([t,v])=>[X(t),Y(v)]);
  const lastPoint=[X(sim.time),Y(power?c.power:c.v)];
  const limit=power&&sim.semi?'<path d="M4 '+Y(scale)+'H276" stroke="#ce793f" stroke-dasharray="4 3" fill="none"/>':'';
  $('sim-chart').innerHTML='<div><span>'+tr(power?'功耗':'电压')+' · '+tr('最近 8 秒')+'</span><span>'+simUnits(lo,unit)+' – '+simUnits(hi,unit)+'</span></div>'+
   '<svg viewBox="0 0 280 70" aria-hidden="true">'+[0,1,2,3,4].map(i=>line([4+68*i,7],[4+68*i,63],'#e0eae6',1)).join('')+
   line([4,Y(0)],[276,Y(0)],'#d0e0da',1)+limit+path('M'+points.concat([lastPoint]).join('L'),'none','#137569',2)+dot(...lastPoint,3,'#137569')+'</svg>';
 }
 function render(){
  const c=currentPart();
  $('sim-clock').textContent=sim.time.toFixed(2)+' s';
  $('sim-amps').textContent=simUnits(sim.source.i,'A');
  for(const item of sim.components){
   if(item.lamp){
    const light=Math.min(1,Math.sqrt(Math.max(0,item.i)/.02));
    item.lamp.style.opacity=light;
    item.element.style.filter=light?'brightness('+(1+light*.42)+')':'brightness(.69) saturate(.4)';
   }
   if(item.fault)item.fault.style.display=item.failed?'':'none';
   item.element.classList.toggle('burnt',!!item.failed);
   item.element.classList.toggle('switched',!!item.closed);
  }
  const value=(key,v)=>'<div><span>'+tr(key)+'</span><b>'+v+'</b></div>';
  let report=value(c.timer?'输出电压':'电压',simUnits(c.v,'V'));
  if(c.rating.watts||c.rating.maxMa||simCap(c.type))report+=value(c.type==='trimmer'?'端子 2 的电流':'电流',simUnits(c.i,'A'));
  if(c.rating.watts||c.rating.maxMa)report+=value('功耗',simUnits(c.power,'W'));
  if(simCap(c.type)||sim.semi&&simDiode(c.type)&&c.v<0)report+=value('漏电流',simUnits(c.leak,'A'));
  $('sim-values').innerHTML=report;
  plot(c);
  const percent=Math.min(100,c.heat*100);
  const over=simStress(c).load>1;
  $('sim-load').innerHTML=sim.semi&&Object.keys(c.rating).length?
   '<div class="sim-heat '+(over||c.failed?'hot':'')+'"><div><span>'+tr(simCap(c.type)?'电压应力':c.rating.maxMa?'综合负荷':'热负荷')+'</span><b>'+
    (c.failed?tr('已烧毁 · 开路'):(over?tr('过载')+' · ':'')+Math.floor(percent)+'%')+'</b></div><progress max="100" value="'+percent+'"></progress></div>':'';
  if($('sim-events').childElementCount!==sim.events.length){
   $('sim-events').innerHTML=sim.events.map(e=>'<div>'+esc(e.ref)+' · '+e.time.toFixed(2)+' s · '+tr('已烧毁 · 开路')+
    ' ('+(e.reverse?tr('反接')+' ':'')+simUnits(e.metric==='V'?e.v:e.metric==='A'?e.i:e.power,e.metric)+')</div>').join('');
  }
 }
 function advance(count){
  const until=performance.now()+9;
  let done=0;
  try{
   while(done<count){
    sim.step(.005);done++;
    if(sim.time+1e-8>=nextSample)record();
    if(playing&&performance.now()>until)break;
   }
   render();
  }catch(err){fail(err)}
  return done;
 }
 function tick(now){
  if(!$dialog.open||!playing||!panel.isConnected)return;
  budget+=Math.max(0,Math.min(100,now-last))*Number($('sim-speed').value)/5;
  last=now;
  if(budget>=1)budget=Math.min(80,budget-advance(Math.floor(budget)));
  if(playing)frame=requestAnimationFrame(tick);
 }
 function clicked(b){
  if(b.dataset.simMode&&b.dataset.simMode!==mode){
   mode=b.dataset.simMode;try{localStorage.setItem(modeKey,mode)}catch{}
   start();return;
  }
  if(b.id==='sim-reset'){start();return}
  if(!sim)return;
  if(b.id==='sim-auto'){
   if(source.value==='current'&&D.items.find(p=>p.id===selected).sim)changes.set(selected,{});
   else changes.delete(selected);
   start();return;
  }
  if(b.id==='sim-run')playback(!playing);
  if(b.id==='sim-tick'){playback(false);advance(20)}
  if(b.dataset.simToggle){
   const c=sim.components.find(c=>c.p.id===+b.dataset.simToggle);
   c.closed=!c.closed;
   try{sim.refresh();switches();render();q('[data-sim-toggle="'+c.p.id+'"]').focus({preventScroll:true})}catch(err){fail(err)}
  }
  if(b.id==='sim-save'){
   change(()=>{for(const p of D.items)if(changes.has(p.id)){
    const edits=changes.get(p.id);
    if(Object.keys(edits).length)p.sim={...edits};
    else delete p.sim;
   }});
   changes.clear();parameters(currentPart());
  }
 }
 source.onchange=openSource;
 part.onchange=()=>{selectPart(sim.components.find(c=>c.p.id===+part.value));render()};
 stage.onclick=e=>{
  const item=e.target.closest('[data-sim-item]');
  if(!sim||!item)return;
  const c=sim.components.find(c=>c.p.id===+item.dataset.simItem);
  if(!c)return;
  if(simSwitch(c.type))clicked(q('[data-sim-toggle="'+c.p.id+'"]'));
  else {selectPart(c);render()}
 };
 $('sim-switches').oninput=e=>{
  if(!e.target.dataset.wiper)return;
  const c=sim.components.find(c=>c.p.id===+e.target.dataset.wiper);
  c.wiper=e.target.value/100;e.target.nextElementSibling.textContent=e.target.value+'%';
  try{sim.refresh();render()}catch(err){fail(err)}
 };
 $('sim-params').onkeydown=e=>{
  if(e.key==='Enter'&&!e.isComposing&&e.target.dataset.rating)e.target.blur();
 };
 $('sim-params').onchange=e=>{
  const name=e.target.dataset.rating;
  if(!name)return;
  if(!validRating(e.target.valueAsNumber)){e.target.value=currentPart().rating[name];return}
  changes.set(selected,{...currentPart().custom,[name]:e.target.valueAsNumber});
  start();
 };
 $dialog.addEventListener('close',()=>{
  cancelAnimationFrame(frame);
  if(!$dialog.open){$dialog.replaceChildren();$dialog.onclick=null}
 },{once:true});
 openSource();
}
