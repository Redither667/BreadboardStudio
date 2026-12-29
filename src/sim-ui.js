// The simulator uses the editor's viewport. Its live SVG layer, controls
// and camera can be discarded without touching the underlying drawing.
let simSession=null;
const simExamples=['current','hold','overload','led','timer','transistors','flyback','unprotected','alarm','counter','uno',...bookExamples.map(e=>e.id)];
const simTips={
 ...Object.fromEntries(bookExamples.map(e=>[e.id,e.simTip])),
 hold:'运行后断开 S1，观察 C1 的电压。',overload:'观察 R1 的功耗与额定功率。',led:'切换 S1，观察 LED 和电源电流。',
 delay:'运行约 15 秒，观察 K1 吸合。将 S1 切到 2–3，观察释放过程。',
 flyback:'用半理想模式闭合 S1，前进 0.1 秒再断开。比较有无续流二极管时 Q1 的耐压。',
 alarm:'改变光照和温度，让 LM339 切换蜂鸣器。',
 counter:'每次闭合 S1 计数一次。点击数码管可以查看点亮的段。',
 'light-sound':'运行后拖动光照滑块，观察扬声器频率。',
 amplifier:'话筒输入为测试正弦波。运行约 2 秒后调节输入频率、幅度或电位器。',
 uno:'点击运行观察 D13。展开下方程序可修改闪烁间隔。'
};
function litSegments(d,p){
 const {end,left,middle}=displayPaths;
 const mark=s=>'<g data-segment="'+p.id+'" style="display:none">'+s+'</g>';
 const lit=(d,x=1,y=1)=>mark(group('scale('+x+' '+y+')',path(d,'#fc361e','#ffe0b0',.06)));
 const segments=lit(end)+lit(left,-1)+lit(left,-1,-1)+lit(end,1,-1)+lit(left,1,-1)+lit(left)+lit(middle);
 return at(project(d,p.a),group('translate(2 3) skewX(-8)',segments)+mark(dot(3.85,5.4,.26,'#fc361e')),p.rot*90);
}
function simPicture(drawing){
 const d={...drawing,view:'board'},rect=pageBox(d);
 let s=d.boards?boardScene(d):board(d),labels='',marks='';
 for(const m of d.boards||[])if(m.kind==='uno'){
  s+='<g data-sim-item="0">'+at(boardCorner(m),box(0,0,...localSize(m),'transparent'),(m.rot||0)*90)+'</g>';
 }
 for(const p of d.items){
  const pos=plus(center(d,p),movableBody(p)?bodyOffset(d,p):[0,0]);
  s+='<g data-sim-item="'+p.id+'">'+livePartArt(d,p,rect)+'</g>';
  const label=labelInfo(d,p,rect);
  if(label)labels+=label.html;
  if(p.type==='display')marks+=litSegments(d,p);
  if(simSwitch(p.type)||p.type==='led'||Object.keys(simDefaults(p)).length){
   marks+=at(pos,'<g data-fault="'+p.id+'" style="display:none">'+dot(0,0,.62,'#b43d24','white',.09)+
    path('M-.23 -.23L.23 .23M-.23 .23L.23 -.23','none','white',.14)+'</g>'+
    (p.type==='led'?'<g data-lamp="'+p.id+'" style="opacity:0">'+dot(0,0,1.4,'url(#bb-lit)')+'</g>':''));
  }
 }
 const glow='<radialGradient id="bb-lit"><stop stop-color="#fff8ad"/><stop offset=".46" stop-color="#ffe86e" stop-opacity=".52"/><stop offset="1" stop-color="#ffb129" stop-opacity="0"/></radialGradient>';
 return namespaced(definitions(s)+'<defs>'+glow+'</defs>'+s+'<g pointer-events="none">'+
   '<rect id="sim-outline" rx=".26" fill="none" stroke="#007863" stroke-width="1.5" stroke-dasharray="5 3" vector-effect="non-scaling-stroke"/>'+
   labels+marks+'</g>','sim');
}
const simNumber=v=>Number(Math.abs(v)<1e-12?0:v.toPrecision(4)).toString();
function simUnits(v,unit){
 const a=Math.abs(v);
 if(a<1e-11)return '0 '+unit;
 if(unit==='Ω'&&a>=1e6)return a>=1e9?simNumber(v/1e9)+' GΩ':simNumber(v/1e6)+' MΩ';
 const [k,m]=a>=1?[1,'']:a>=.001?[1000,'m']:a>=.000001?[1e6,'µ']:[1e9,'n'];
 return simNumber(v*k)+' '+m+unit;
}
function enterSimulation(initial='current',preferred=null){
 if(simSession||drag||$dialog.open)return;
 if(viewFrame)flushView();
 const editor={zoom,pan,tiles:$('tiles').scrollTop,inspector:$('inspector').scrollTop};
 closePanels();space=false;pinch=hoverPoint=null;
 $('toast').classList.remove('show');
 const exampleNames=[tr('当前图纸')+' · '+projectTitle(D),tr('电容保压与漏电'),tr('电阻过载'),tr('按钮点亮 LED'),tr('555 双灯交替闪烁'),
  tr('双管交替闪光'),tr('继电器 · 有续流二极管'),tr('继电器 · 无续流二极管'),tr('光温报警器'),tr('按键计数器'),tr('Arduino 与小型面包板'),
  ...bookExamples.map(e=>projectTitle(e.create()))];
 const modeKey='breadboard-studio.sim-mode';
 let mode='ideal';
 try{if(localStorage.getItem(modeKey)==='semi')mode='semi'}catch{}
 if(['ideal','semi'].includes(preferred))mode=preferred;
 const sources=simExamples.map((key,i)=>'<option value="'+key+'">'+esc(exampleNames[i])+'</option>').join('');
 const panel=document.querySelector('main');
 document.body.classList.add('simulating');
 panel.classList.add('simulator');
 $('sim-toggle').insertAdjacentHTML('beforebegin','<div id="sim-head">'+
  '<h2>'+icon('simulate')+tr('电路仿真')+'</h2><select id="sim-source" aria-label="'+tr('选择电路')+'">'+sources+'</select>'+
  '<button id="sim-edit" hidden title="'+tr('在画布中编辑')+'">'+icon('pencil')+'<span>'+tr('在画布中编辑')+'</span></button></div>');
 const sideButton=(id,name,ic)=>'<button data-cmd="'+id+'" class="openSide" aria-label="'+tr(name)+'">'+icon(ic)+tr(name)+'</button>';
 $tools.innerHTML=sideButton('library','控制','sliders')+zoomTools()+sideButton('settings','详情','simulate');
 $('views').innerHTML='<div class="sim-transport"><button id="sim-run" class="primary"></button>'+
  '<button id="sim-tick">+0.1 s</button><button id="sim-reset" aria-label="'+tr('复位')+'">'+icon('restart')+'<span>'+tr('复位')+'</span></button>'+
  '<select id="sim-speed" aria-label="'+tr('仿真速度')+'">'+[.1,1,5,10].map(s=>'<option value="'+s+'" '+(s===1?'selected':'')+'>'+s+'×</option>').join('')+'</select>'+
  '<button id="sim-listen" hidden aria-pressed="false">'+tr('试听')+'</button>'+
  '<output id="sim-clock" aria-live="off">0.00 s</output></div>';
 const closeSide=btn('close',tr('收起面板'),'close','closeSide');
 $('library').insertAdjacentHTML('beforeend','<div class="sim-left scroll">'+
  '<section class="block">'+configHead(tr('仿真控制'),closeSide)+
  '<div class="sim-modes"><button data-sim-mode="ideal">'+tr('理想仿真')+'</button><button data-sim-mode="semi">'+tr('半理想仿真')+'</button></div>'+
  '<p id="sim-intro"></p></section><section class="block"><div id="sim-switches"></div><p id="sim-tip"></p>'+
   '<details id="sim-code" hidden><summary>'+tr('Uno 程序')+'</summary>'+
   '<p>'+tr('支持 pinMode、digitalWrite、analogWrite、delay 和单句 if。用 digitalRead 或 analogRead 判断输入。loop 中至少有一个 delay。')+'</p>'+
   '<textarea id="sim-sketch" aria-label="'+tr('Uno 程序')+'" maxlength="4096" rows="10" spellcheck="false"></textarea>'+
   '<button id="sim-apply" class="primary">'+tr('应用并复位')+'</button><button id="sim-store">'+tr('保存程序到图纸')+'</button>'+
   '<button id="sim-blink">'+tr('载入闪烁程序')+'</button></details></section>'+
  '<details class="block sim-info"><summary>'+tr('支持范围与模型假设')+'</summary>'+
  '<p>'+tr('使用一对直流电源线、一组电池或一块 USB 供电的 Uno。支持阻容、开关、二极管、LED、555、三极管、继电器、光敏与热敏器件。未建模的器件会停止计算。')+'</p>'+
  '<p>'+tr('数字模型包括 74HC08、74HC27、74HC32、74HC393、4011、4069、4013、4017、4026B 和共阴数码管。模拟模型包括 LM339、LM741、LM386、78xx 和 ULN2003。忽略门延迟及芯片内部损耗。')+'</p>'+
  '<p>'+tr('话筒与有源蜂鸣器使用合成信号。半理想模式计入扬声器音圈电感。波形显示端电压，试听按音圈电流以 48 kHz、1× 播放。试听音量不影响电路。Uno 使用简化的指令解释器和 500 Hz PWM，不访问硬件。')+'</p>'+
  '<p>'+tr('半理想模式估算三极管增益、漏电和线圈电感。断电尖峰超过三极管耐压时按开路处理，尖峰幅度和失效时间仅作示意。')+'</p>'+
  '<p>'+tr('两种模式都采用理想电源、近似恒压降二极管和简化的 555。半理想模式按手册限值估算电容漏电和二极管反向电流。用功率比、正向电流比和电压比的平方中最大的一项计算负荷。电解电容反向限值假定为 1 V。')+'</p>'+
  '<p>'+tr('点击参考型号可查看手册。漏电按测试点线性折算，不代表典型值。硅二极管正向压降近似取 0.7 V，未模拟反向击穿曲线。')+'</p>'+
  '<p>'+tr('应力按 4 秒时间常数积累和衰减，达到 100% 后按开路处理。参数和失效时间仅供教学，不能用于判断实物安全。复位会清除电荷、损坏和开关状态。')+'</p></details></div>');
 $('settings').insertAdjacentHTML('beforeend','<div class="sim-right scroll"><section class="block">'+
  configHead(tr('元件详情'),closeSide)+'<div id="sim-error" role="alert" hidden></div>'+
  '<div id="sim-data"><div class="sim-supply"><span>'+tr('电源电流')+'</span><strong id="sim-amps"></strong></div>'+
  '<select id="sim-part" aria-label="'+tr('测量元件')+'"></select>'+
  '<div id="sim-values"></div><div id="sim-chart"></div><div id="sim-load"></div>'+
  '<div id="sim-params"></div><div id="sim-events" role="status"></div></div></section></div>');
 const stage=document.createElementNS($sheet.namespaceURI,'g');
 stage.id='sim-stage';$sheet.append(stage);
 const source=$('sim-source'),part=$('sim-part');
 const q=s=>panel.querySelector(s);
 const elements=new Map();
 let drawing,sim,selected,playing=false,frame=0,last=0,budget=0,history=[],nextSample=0,program;
 const listen=$('sim-listen'),sketch=$('sim-sketch'),speed=$('sim-speed');
 let audio=null,level=55;
 simSession={click:clicked,close:exitSimulation};
 $('workspace').setAttribute('aria-label',tr('电路仿真'));
 $('hint').innerHTML=icon('info')+tr(scrollPans()?'拖动或双指滑动平移，捏合缩放，按 0 适合窗口':'拖动画布平移，滚轮缩放，按 0 适合窗口');
 showPosition('');cursor();
 function exitSimulation(){
  playback(false);
  if(drag)finishDrag({pointerId:drag.id},true);
  cancelAnimationFrame(viewFrame);viewFrame=0;pinch=hoverPoint=null;space=false;
  closePanels();
  simSession=null;
  stage.remove();$('sim-head').remove();
  q('.sim-left').remove();q('.sim-right').remove();
  panel.classList.remove('simulator');document.body.classList.remove('simulating');
  $('workspace').setAttribute('aria-label',tr('编辑画布'));
  $('toast').classList.remove('show');
  zoom=editor.zoom;pan=editor.pan;
  toolbar();redraw();
  $('tiles').scrollTop=editor.tiles;$('inspector').scrollTop=editor.inspector;
  $('sim-toggle').focus({preventScroll:true});
 }
 function stopSound(){
  if(audio){audio.stop();audio=null;last=performance.now();budget=0}
  listen.setAttribute('aria-pressed','false');listen.textContent=tr('试听');
  speed.disabled=false;
 }
 function playSound(){
  if(audio){stopSound();return}
  try{audio=makeMonitor(sim,step,fail)}catch(err){fail(err);return}
  speed.value='1';speed.disabled=true;
  listen.setAttribute('aria-pressed','true');listen.textContent=tr('静音');
  if(!playing)playback(true);
  audio.start(level);
 }
 const changes=new Map();
 const currentPart=()=>sim.components.find(c=>c.p.id===selected);
 source.value=simExamples.includes(initial)?initial:'current';
 function playback(on){
  cancelAnimationFrame(frame);playing=on;
  if(!on)stopSound();
  $('sim-run').innerHTML=icon(on?'pause':'run')+tr(on?'暂停':'运行');
  $('sim-run').setAttribute('aria-pressed',String(on));
  if(on){last=performance.now();budget=0;frame=requestAnimationFrame(tick)}
 }
 function fail(err){
  playback(false);
  $('sim-error').hidden=false;
  $('sim-error').textContent=err.message;
  if(innerWidth<=830)toast(err.message,4500);
  $('sim-run').disabled=$('sim-tick').disabled=true;
  $('sim-data').hidden=true;
  $('sim-switches').replaceChildren();
  for(const el of stage.querySelectorAll('[data-lamp],[data-segment]'))el.style.opacity=0;
  listen.hidden=true;
  sim=null;
 }
 function openSource(){
  $('toast').classList.remove('show');
  drawing=source.value==='current'?D:simulationExample(source.value);
  $('sim-edit').hidden=source.value==='current';
  $('sim-code').hidden=!drawing.boards?.some(m=>m.kind==='uno');
  $('sim-code').open=false;
  $('sim-store').hidden=source.value!=='current';
  sketch.value=program=drawing.sketch??blinkSketch;
  selected=source.value==='current'?current()?.id:null;changes.clear();
  document.title=exampleNames[source.selectedIndex]+' · '+tr('电路仿真');
  q('.sim-left').scrollTop=q('.sim-right').scrollTop=0;
  start(true);
 }
 function start(fit=false){
  playback(false);
  for(const b of panel.querySelectorAll('[data-sim-mode]'))b.setAttribute('aria-pressed',b.dataset.simMode===mode);
  $('sim-intro').textContent=tr(mode==='ideal'?'无漏电，不模拟损坏。切换模式会复位。':'计入漏电和过载损坏。切换模式会复位。');
  $('sim-tip').textContent=tr(simTips[source.value==='unprotected'?'flyback':source.value]||'点击图中的元件查看读数。');
  // Resetting the solver doesn't change the wiring. Reuse the mounted
  // boards and controls, even when the drawing contains thousands of holes.
  if(fit||!sim){
   stage.innerHTML=simPicture(drawing);
   elements.clear();
   for(const el of stage.querySelectorAll('[data-sim-item]'))elements.set(+el.dataset.simItem,el);
  }
  if(fit){
   // Measure once, including labels, flying leads and off-board components.
   const {x,y,width:w,height:h}=stage.getBBox();
   simSession.bounds={x,y,w,h};
   $('workspace').style.setProperty('--paper-color',paperColor(drawing,screenBackground(drawing)));
   fitView();
  }
  $('sim-clock').textContent='0.00 s';
  $('sim-events').textContent='';
  $('sim-error').hidden=true;
  try{
   sim=makeSimulation(drawing,mode,changes,program);
   listen.hidden=!sim.audio.length||typeof AudioContext==='undefined';
   if(sim.seeded)$('sim-tip').textContent=formatText(tr('为使对称电路起振，复位时给 {0} 预充电至电源电压的 2%。'),sim.seeded);
   if(source.value==='hold'||source.value==='led'){
    sim.components.find(c=>c.type==='button').closed=true;
    sim.refresh();
   }
  }catch(err){fail(err);return}
  $('sim-data').hidden=false;
  $('sim-run').disabled=$('sim-tick').disabled=listen.disabled=false;
  const list=sim.components;
  part.innerHTML=list.map(({p})=>'<option value="'+p.id+'">'+esc(p.type==='uno'?p.value:p.ref+' · '+tr(types[p.type][0])+(p.value?' '+p.value:''))+'</option>').join('');
  const focus=({transistors:'BJT',delay:'relay',flyback:'BJT',unprotected:'BJT',counter:'4026',alarm:'buzzer',amplifier:'speaker','light-sound':'speaker',uno:'UNO'})[source.value];
  const initial=(focus&&list.find(c=>c.kind===focus))||list.find(c=>c.p.ref==='C2'&&simCap(c.type))||list.find(c=>simCap(c.type))||list.find(c=>c.type==='led')||list[0];
  selectPart(currentPart()||initial);
  switches();
  for(const c of list){
   c.element=elements.get(c.p.id);
   if(c.type==='trimmer')c.dial=c.element.querySelector('[data-dial]');
   if(c.type==='dipswitch')c.levers=c.element.querySelectorAll('[data-lever] rect');
   c.lamp=stage.querySelector('[data-lamp="'+c.p.id+'"]');
   c.fault=stage.querySelector('[data-fault="'+c.p.id+'"]');
   if(c.type==='display')c.lights=stage.querySelectorAll('[data-segment="'+c.p.id+'"]');
   c.element.classList.add('measurable');
  }
  render();
 }
 function switchState(c){
  if(c.pins.length===3)return c.closed?'2–3':'2–1';
  if(c.type==='button'||c.type==='pushbutton')return tr(c.closed?'按下':'松开');
  return tr(c.closed?'闭合':'断开');
 }
 function switches(){
  $('sim-switches').innerHTML=sim.components.map(c=>{
   const {type:t,p}=c;
   if(simSwitch(t)||t==='pushbutton'){
    const state=switchState(c);
    return '<button data-sim-toggle="'+p.id+'" aria-pressed="'+c.closed+'">'+esc(p.ref)+' · '+state+'</button>';
   }
   if(t==='dipswitch')return range(p.count).map(i=>'<button data-dip="'+p.id+'" data-bit="'+i+'" aria-pressed="'+!!(c.bits&(1<<i))+'">'+esc(p.ref)+' · '+(i+1)+'</button>').join('');
   const slider=(key,name,min,max,step,unit)=>
    '<label>'+esc(p.ref)+' · '+tr(name)+' <input type="range" min="'+min+'" max="'+max+'" step="'+step+'" data-id="'+p.id+'" data-input="'+key+'" data-unit="'+unit+'" value="'+c[key]+'"><output></output></label>';
   if(t==='ldr')return slider('illum','光照',0,500,1,' lx');
   if(t==='phototransistor')return slider('level','光照',0,100,1,'%');
   if(t==='thermistor')return slider('temp','温度',-20,100,1,' °C');
   if(t==='microphone')return slider('micMv','输入幅度',0,10,.1,' mV')+
    slider('micHz','输入频率',Math.min(20,c.micHz),Math.max(4000,c.micHz),Number.isInteger(c.micHz)?1:'any',' Hz');
   if(t==='trimmer')return '<label title="'+tr('左右拖动图中的旋钮也可调节。')+'">'+esc(p.ref)+' · '+tr('电位器')+' <input type="range" min="0" max="100" data-wiper="'+p.id+'" value="'+Math.round(c.wiper*100)+'"><output></output></label>';
   return '';
  }).join('');
  if(!listen.hidden)$('sim-switches').insertAdjacentHTML('beforeend','<label>'+tr('试听音量')+
   ' <input id="sim-volume" type="range" min="0" max="100" value="'+level+'"><output></output></label>');
  for(const el of $('sim-switches').querySelectorAll('input'))syncRange(el);
 }
 function selectPart(c){
  selected=c.p.id;part.value=selected;
  history=[];nextSample=sim.time;record();
  const b=elements.get(selected).getBBox(),outline=$('sim-outline');
  for(const [name,x] of Object.entries({x:b.x-.22,y:b.y-.22,width:b.width+.44,height:b.height+.44}))outline.setAttribute(name,x);
  parameters(c);
 }
 function revealPart(){
  const frame=$stage.getBoundingClientRect(),box=$('sim-outline').getBoundingClientRect();
  if(box.left>=frame.left&&box.right<=frame.right&&box.top>=frame.top+65&&box.bottom<=frame.bottom-65)return;
  pan=plus(pan,[frame.left+frame.width/2-box.left-box.width/2,frame.top+frame.height/2-box.top-box.height/2]);
  setPosition();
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
  else if(t==='resistor'||t==='trimmer')note=formatText(tr('70 °C 额定功率 {0} W。'),defaults.watts);
  else if(t==='transistor')note=tr('增益为工作估值。请按具体封装核对引脚顺序。');
  else if(isRelay(c))note=tr('线圈电感为估值，吸合和释放按电流与延时判断。');
  else if(t==='speaker')note=tr('音圈电感参考 FRS 5（8 Ω），请按实际扬声器调整。');
  else if(t==='phototransistor')note=tr('光照百分比线性缩放参考光电流。');
  else note=tr('按同类规格估算。');
  const label=tr('参考')+' · '+esc(t==='speaker'?c.p.value:name);
  return '<div class="sim-ref">'+(url?'<a href="'+url+'" target="_blank" rel="noopener noreferrer">'+label+' ↗</a>':label)+
   '<small>'+esc(note)+(outside?' '+tr('按同类规格估算。'):'')+'</small></div>';
 }
 function parameters(c){
  const fields={watts:[tr('额定功率'),'W'],leakM:[tr('漏电电阻'),'MΩ'],volts:[tr('额定耐压'),'V'],
   vf:[tr('正向压降'),'V'],maxMa:[tr(c.type==='transistor'||c.type==='phototransistor'?'集电极电流上限':'正向电流上限'),'mA'],reverseV:[tr('反向耐压'),'V'],irUa:[tr('反向漏电上限'),'µA'],
   beta:[tr('直流增益'),'β'],offNa:[tr('截止漏电流'),'nA'],coilV:[tr('线圈额定电压'),'V'],coilOhm:[tr('线圈电阻'),'Ω'],
   coilMh:[tr('线圈电感'),'mH'],pickMs:[tr('吸合时间'),'ms'],dropMs:[tr('释放时间'),'ms'],
   r10:[tr('10 lx 阻值'),'kΩ'],gamma:[tr('光照指数'),'γ'],betaK:[tr('材料常数'),'K'],photoMa:[tr('参考光电流'),'mA'],
   voiceMh:[tr('音圈电感'),'mH'],toneHz:[tr(c.type==='microphone'?'初始频率':'信号频率'),'Hz'],drawMa:[tr('工作电流'),'mA']};
  let html='';
  if(sim.semi)for(const [key,value] of Object.entries(c.rating)){
   const [name,unit]=fields[key];
   const manual=Object.hasOwn(c.custom,key);
   html+='<label><span>'+name+(manual?' <em>•</em>':'')+'</span><input data-rating="'+key+'" aria-label="'+name+'" type="number" min="0.000001" max="'+(key==='toneHz'?20000:1000000)+'" step="any" value="'+(manual?value:Number(value.toPrecision(5)))+'"><span>'+unit+'</span></label>';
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
  history.push([sim.time,c.rating.watts&&c.kind!=='BJT'?c.power:c.v]);
  if(history.length>201)history.shift();
  nextSample=sim.time+.04;
 }
 function plot(c){
  const wave=sim.audio.includes(c),power=!!c.rating.watts&&c.kind!=='BJT'&&!wave,unit=power?'W':'V',scale=power?c.rating.watts:sim.source.v;
  const values=wave?Array.from(c.trace,(_,i)=>c.trace[(i+c.sampleIndex)%c.trace.length]):history.map(pt=>pt[1]);
  const hi=Math.max(wave?.001:scale,...values),lo=Math.min(0,...values);
  const X=t=>round(4+272*(t-Math.max(sim.time-8,0))/8),Y=v=>round(63-56*(v-lo)/(hi-lo));
  const points=wave?values.map((v,i)=>[round(4+272*i/(values.length-1)),Y(v)]):history.filter(([t])=>t>=sim.time-8).map(([t,v])=>[X(t),Y(v)]);
  const lastPoint=wave?points.at(-1):[X(sim.time),Y(power?c.power:c.v)];
  const limit=power&&sim.semi?'<path d="M4 '+Y(scale)+'H276" stroke="#ce793f" stroke-dasharray="4 3" fill="none"/>':'';
  $('sim-chart').innerHTML='<div><span>'+tr(wave?'输出波形':power?'功耗':'电压')+' · '+(wave?'8 ms':tr('最近 8 秒'))+'</span><span>'+(c.type==='buzzer'?'±1':simUnits(lo,unit)+' – '+simUnits(hi,unit))+'</span></div>'+
   '<svg viewBox="0 0 280 70" aria-hidden="true">'+[0,1,2,3,4].map(i=>line([4+68*i,7],[4+68*i,63],'#e0eae6',1)).join('')+
   line([4,Y(0)],[276,Y(0)],'#d0e0da',1)+limit+path('M'+points.concat([lastPoint]).join('L'),'none','#137569',2)+dot(...lastPoint,3,'#137569')+'</svg>';
 }
 function render(){
  const c=currentPart();
  $('sim-clock').textContent=sim.time.toFixed(2)+' s';
  $('sim-amps').textContent=simUnits(sim.source.i,'A');
  for(const item of sim.components){
   if(item.lamp){
    const current=playing&&sim.clock?.frequency>60?(item.meanI??item.i):item.i;
    const light=Math.min(1,Math.sqrt(Math.max(0,current)/.02));
    item.lamp.style.opacity=light;
    item.element.style.filter=light?'brightness('+(1+light*.42)+')':'brightness(.45)';
   }
   if(item.fault)item.fault.style.display=item.failed?'':'none';
   syncMechanism(item);
   item.element.classList.toggle('burnt',!!item.failed);
   item.lights?.forEach((el,i)=>el.style.display=item.segments&(1<<i)?'':'none');
  }
  const value=(key,v)=>'<div><span>'+tr(key)+'</span><b>'+v+'</b></div>';
  const voltageLabel=c.kind==='UNO'?'D13':c.kind==='BJT'?'VCE':isRelay(c)?'线圈电压':
   logicICs.includes(c.kind)?logicPins[c.kind].split(' ')[c.output]:c.kind==='LM339'?'OUT1':c.kind==='ULN2003'?'OUT1':
   c.type==='chip'||c.kind==='78xx'?'输出电压':'电压';
  let report=value(voltageLabel,simUnits(c.v,'V'));
  if(c.kind==='BJT'){
   const status=c.failed?'开路':Math.abs(c.ib)<1e-8?'截止':c.saturated?'饱和':'放大';
   report+=value(c.reference.polarity+' · '+bjtOrder(c.p),tr(status))+value('VBE',simUnits(c.vbe,'V'))+
    value('IB',simUnits(c.ib,'A'))+value('IC',simUnits(c.i,'A'));
   if(sim.relays.length)report+=value('峰值 VCE',c.failed?.spike?'&gt; '+simUnits(c.rating.volts,'V'):simUnits(c.peak,'V'));
  }else if(c.type==='trimmer'){
   report+=value('滑片电压',simUnits(c.wiperV,'V'))+
    value('滑片至端子 2',simUnits(c.value*c.wiper,'Ω'))+
    value('滑片至端子 3',simUnits(c.value*(1-c.wiper),'Ω'))+
    value(c.wiper===0?'端子 3 的电流':'端子 2 的电流',simUnits(c.i,'A'));
  }else if(c.rating.watts||c.rating.maxMa||simCap(c.type)||isRelay(c)||['buzzer','ldr','thermistor','78xx','display'].includes(c.kind))report+=value('电流',simUnits(c.i,'A'));
  if(isRelay(c))report+=value('触点',tr(c.picked?'已吸合':'已释放'));
  if(c.kind==='ldr'||c.kind==='thermistor')report+=value('阻值',simUnits(c.ohm,'Ω'));
  if(sim.audio.includes(c))report+=value('频率',simUnits(c.tone,'Hz'));
  if(c.type==='speaker')report+=value('RMS',simUnits(Math.sqrt(c.rms2),'V'));
  if(c.kind==='74HC393')report+=c.counts.map((n,i)=>value(tr('计数')+' '+(i+1),n.toString(2).padStart(4,'0'))).join('');
  if(sim.clock&&c===sim.clock.timer)report+=value('频率',simUnits(sim.clock.frequency,'Hz'));
  if(['4017','4026'].includes(c.kind))report+=value('计数',c.digit);
  if(c.kind==='display')report+=value('点亮段',Array.from('abcdefg·').filter((_,i)=>c.segments&(1<<i)).join(' ')||'—');
  if(c.kind==='UNO')report+=c.io.map((io,i)=>io.mode==='OUTPUT'?value(unoNames[i]+' · OUTPUT',io.pwm==null?io.level?'HIGH':'LOW':Math.round(100*io.pwm)+'% PWM'):'').join('');
  if(logicICs.includes(c.kind))report+=value('高电平引脚',c.logic.flatMap((high,i)=>high?[i+1]:[]).join(', ')||'—');
  if(c.rating.watts||c.rating.maxMa)report+=value('功耗',simUnits(c.power,'W'));
  if(simCap(c.type)||sim.semi&&simDiode(c.type)&&c.v<0)report+=value('漏电流',simUnits(c.leak,'A'));
  $('sim-values').innerHTML=report;
  plot(c);
  const percent=Math.min(100,c.heat*100);
  const over=simStress(c).load>1;
  $('sim-load').innerHTML=sim.semi&&(isRelay(c)||c.rating.watts||c.rating.volts||c.rating.maxMa)?
   '<div class="sim-heat '+(over||c.failed?'hot':'')+'"><div><span>'+tr(simCap(c.type)?'电压应力':c.rating.maxMa?'综合负荷':'热负荷')+'</span><b>'+
    (c.failed?tr('已烧毁 · 开路'):(over?tr('过载')+' · ':'')+Math.floor(percent)+'%')+'</b></div><progress max="100" value="'+percent+'"></progress></div>':'';
  if($('sim-events').childElementCount!==sim.events.length){
   $('sim-events').innerHTML=sim.events.map(e=>'<div>'+esc(e.ref)+' · '+e.time.toFixed(2)+' s · '+tr('已烧毁 · 开路')+
    ' ('+(e.spike?tr('断电过压'):(e.reverse?tr('反接')+' ':'')+simUnits(e.metric==='V'?e.v:e.metric==='A'?e.i:e.power,e.metric))+')</div>').join('');
  }
 }
 function step(){
  sim.step(.005);
  if(sim.time+1e-8>=nextSample)record();
 }
 function advance(count){
  const until=performance.now()+9;
  let done=0;
  try{
   while(done<count){
    step();done++;
    if(playing&&performance.now()>until)break;
   }
   render();
  }catch(err){fail(err)}
  return done;
 }
 function tick(now){
  if(!playing||!stage.isConnected)return;
  if(audio){
   if(now-last>=32){render();last=now}
  }else{
   budget+=Math.max(0,Math.min(100,now-last))*Number(speed.value)/5;
   last=now;
   if(budget>=1)budget=Math.min(80,budget-advance(Math.floor(budget)));
  }
  if(playing)frame=requestAnimationFrame(tick);
 }
 function clicked(b){
  if(b.id==='sim-toggle'){exitSimulation();return}
  if(b.dataset.simMode&&b.dataset.simMode!==mode){
   mode=b.dataset.simMode;try{localStorage.setItem(modeKey,mode)}catch{}
   start();return;
  }
  if(b.id==='sim-reset'){start();return}
  if(b.id==='sim-edit'&&source.value!=='current'){
   const copy=clone(drawing);
   if(!copy.title||source.value==='unprotected'||source.value==='flyback')copy.title=exampleNames[source.selectedIndex];
   for(const p of copy.items)if(changes.has(p.id))p.sim={...changes.get(p.id)};
   if(sim?.uno)copy.sketch=program;
   exitSimulation();loadDrawing(copy);return;
  }
  if(b.id==='sim-blink')sketch.value=blinkSketch;
  if(['sim-apply','sim-store','sim-blink'].includes(b.id)){
   program=sketch.value;start();
   if(sim&&b.id==='sim-store'&&source.value==='current'){
    commitEdit(()=>D.sketch=program);
    drawing=D;
   }
   return;
  }
  if(!sim)return;
  if(b.id==='sim-listen')playSound();
  if(playing&&!audio&&(b.dataset.dip||b.dataset.simToggle)){
   // Sample the old contacts at the event time, including the fractional
   // step. Quantizing every edge to 5 ms aliases high-frequency clocks.
   const now=performance.now();
   const elapsed=budget*5+Math.max(0,now-last)*Number(speed.value);
   last=now;
   budget=Math.max(0,Math.floor(elapsed/5)-5);
   const seconds=(elapsed-budget*5)/1000;
   if(seconds>0)try{sim.step(seconds)}catch(err){fail(err);return}
  }
  if(b.dataset.dip){
   const c=sim.components.find(c=>c.p.id===+b.dataset.dip);
   c.bits^=1<<Number(b.dataset.bit);
   b.setAttribute('aria-pressed',!!(c.bits&(1<<Number(b.dataset.bit))));
   refreshControls();
  }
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
   b.setAttribute('aria-pressed',c.closed);
   b.textContent=c.p.ref+' · '+switchState(c);
   refreshControls();
  }
  if(b.id==='sim-save'){
   commitEdit(()=>{for(const p of D.items)if(changes.has(p.id)){
    const edits=changes.get(p.id);
    if(Object.keys(edits).length)p.sim={...edits};
    else delete p.sim;
   }});
   changes.clear();parameters(currentPart());
  }
 }
 source.onchange=openSource;
 part.onchange=()=>{selectPart(sim.components.find(c=>c.p.id===+part.value));revealPart();render()};
 stage.onclick=e=>{
  const item=e.target.closest('[data-sim-item]');
  if(!sim||!item||simSession.blockClick)return;
  const c=sim.components.find(c=>c.p.id===+item.dataset.simItem);
  if(!c)return;
  const bit=e.target.closest('[data-sim-bit]')?.dataset.simBit;
  if(bit!==undefined)clicked(q('[data-dip="'+c.p.id+'"][data-bit="'+bit+'"]'));
  else if(simSwitch(c.type)||c.type==='pushbutton')clicked(q('[data-sim-toggle="'+c.p.id+'"]'));
  else if($('sim-error').hidden){selectPart(c);q('.sim-right').scrollTop=0;render()}
 };
 // Keep a temporary short at an end stop recoverable without losing the controls.
 function refreshControls(){
  let error;
  try{sim.refresh()}catch(err){error=err;playback(false)}
  $('sim-error').textContent=error?.message||'';
  if(innerWidth<=830){
   if(error)toast(error.message,4000);
   else $('toast').classList.remove('show');
  }
  $('sim-error').hidden=!error;
  $('sim-data').hidden=$('sim-run').disabled=$('sim-tick').disabled=listen.disabled=!!error;
  if(!error){render();return}
  for(const c of sim.components){
   syncMechanism(c);
   if(c.lamp)c.lamp.style.opacity=0;
   if(c.lights)c.lights.forEach(el=>el.style.display='none');
  }
 }
 function setRange(el){
  if(el.id==='sim-volume'){
   level=el.valueAsNumber;syncRange(el);audio?.setLevel(level);return;
  }
  const {id,input,wiper}=el.dataset;
  const c=sim.components.find(c=>c.p.id===Number(wiper||id));
  if(wiper)c.wiper=el.valueAsNumber/100;
  else {
   if(input==='micHz')el.value=Math.round(el.valueAsNumber);
   c[input]=el.valueAsNumber;
  }
  syncRange(el);refreshControls();
 }
 $('sim-switches').oninput=e=>setRange(e.target);
 let dragDial;
 stage.onpointerdown=e=>{
  const knob=e.target.closest('[data-knob]');
  if(!sim||!knob||space||e.button!==0||!e.isPrimary)return;
  const id=knob.closest('[data-sim-item]').dataset.simItem;
  const el=q('[data-wiper="'+id+'"]');
  dragDial={id:e.pointerId,el,x:e.clientX,value:el.valueAsNumber};
  knob.setPointerCapture(e.pointerId);
 };
 stage.onpointermove=e=>{
  if(!sim||dragDial?.id!==e.pointerId)return;
  const {el,x,value}=dragDial;
  const next=clamp(value+Math.round(e.clientX-x),0,100);
  if(el.valueAsNumber!==next){el.value=next;setRange(el)}
 };
 stage.onlostpointercapture=stage.onpointercancel=stage.onpointerup=()=>{dragDial=null};
 $('sim-params').onkeydown=e=>{
  if(e.key==='Enter'&&!e.isComposing&&e.target.dataset.rating)e.target.blur();
 };
 $('sim-params').onchange=e=>{
  const name=e.target.dataset.rating;
  if(!name)return;
  if(!validRating(e.target.valueAsNumber)||e.target.validity.rangeOverflow){e.target.value=currentPart().rating[name];return}
  changes.set(selected,{...currentPart().custom,[name]:e.target.valueAsNumber});
  start();
 };
 openSource();
}
