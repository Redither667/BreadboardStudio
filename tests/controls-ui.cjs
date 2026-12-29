// Run against a clean, disposable browser profile. Use the same circuit in
// both illustration styles and inspect real Web Audio buffer boundaries.
const {chromium}=require('playwright'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url');
const url=new URL(process.argv[2]||pathToFileURL(path.resolve(__dirname,'../docs/index.html')));
const files=['locale','model','boards','artwork','profiles','render','more','kit130','batteries','panels','experiments','sim-devices','simulation'];
const src=files.map(f=>fs.readFileSync(__dirname+'/../src/'+f+'.js','utf8')).join('\n');
const {simulationExample,makePart,workspace,rotateBoard}=Function(src+'\nreturn {simulationExample,makePart,workspace,rotateBoard}')();

function controlDemo(ed){
 const d=simulationExample('alarm');
 d.items.splice(2);d.ed=ed;d.rows=21;
 for(const [type,a,b] of [
  ['trimmer',[1,4]],['slider',[8,3]],['button',[2,9]],['toggle',[8,9]],
  ['dipswitch',[4,15]],['pushbutton',[8,15]],['reed',[0,8],[0,16]]
 ])d.items.push(makePart(d,type,a,b||null,{}));
 return d;
}
// One switch controls six colors at 1–2 mA, plus three more red LEDs
// spanning the dim end of the range and a normal 15 mA drive.
function lampBoard(ed,mm){
 const d=simulationExample('led');
 d.ed=ed;d.rows=30;d.labels='hide';d.items.splice(2);
 d.items[0].a=[0,0];
 const add=(t,a,b,props)=>d.items.push(makePart(d,t,a,b,props));
 add('button',[2,0]);add('wire',[0,2],[-4,2],{color:'red'});
 const branches=['red','green','blue','yellow','orange','purple'].map(color=>[color,'3.9K']);
 branches.push(['red','390K'],['red','39K'],['red','470']);
 for(const [index,[color,value]] of branches.entries()){
  const y=3*(index+1);
  add('resistor',[-4,y],[2,y],{value});
  add('led',[4,y],[7,y],{mm,color,body:[.2,0]});
  add('wire',[9,y],[15,y],{color:'blue'});
 }
 return d;
}
async function lampColors(page){
 const image=await page.screenshot();
 return page.evaluate(async png=>{
  const img=new Image();
  img.src='data:image/png;base64,'+png;
  await img.decode();
  const canvas=document.createElement('canvas');
  canvas.width=img.width;canvas.height=img.height;
  const ctx=canvas.getContext('2d');
  ctx.drawImage(img,0,0);
  return Array.from(document.querySelectorAll('#sim-stage [data-lamp]'),el=>{
   const {e:x,f:y}=el.getScreenCTM();
   const pixels=ctx.getImageData(Math.round(x)-2,Math.round(y)-2,5,5).data;
   const rgb=[0,0,0];
   for(let i=0;i<pixels.length;i+=4)for(let j=0;j<3;j++)rgb[j]+=pixels[i+j]/25;
   return rgb.map(Math.round);
  });
 },image.toString('base64'));
}
async function compareArtwork(page,ids){
 // Both renderers share coordinates. Compare only the actual parts, with
 // the same viewport and resolution, omitting editor tools and meter marks.
 return page.evaluate(async ids=>{
  const stage=document.querySelector('#sheet > #sim-stage'),view=stage.ownerSVGElement.getAttribute('viewBox');
  async function pixels(root,selector){
   const parts=ids.map(id=>{
    const el=root.querySelector('['+selector+'="'+id+'"]:not([data-label])');
    const copy=el.cloneNode(true);
    copy.querySelectorAll(el.classList.contains('switched')?'[data-open]':'[data-closed]').forEach(n=>n.remove());
    copy.querySelectorAll('[data-lamp-base]').forEach(n=>n.remove());
    copy.querySelectorAll('[data-lamp]').forEach(n=>n.removeAttribute('opacity'));
    return copy.outerHTML;
   });
   const svg='<svg xmlns="http://www.w3.org/2000/svg" width="800" height="960" viewBox="'+view+'">'+root.querySelector('defs').outerHTML+parts.join('')+'</svg>';
   const image=new Image();
   image.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg);
   await image.decode();
   const canvas=document.createElement('canvas');
   canvas.width=image.width;canvas.height=image.height;
   const ctx=canvas.getContext('2d');
   ctx.drawImage(image,0,0);
   return new Uint32Array(ctx.getImageData(0,0,canvas.width,canvas.height).data.buffer);
  }
  const editor=await pixels(document.querySelector('#drawing'),'data-part');
  const sim=await pixels(stage,'data-sim-item');
  let visible=0,different=0;
  for(let i=0;i<editor.length;i++){
   if(editor[i])visible++;
   if(editor[i]!==sim[i])different++;
  }
  return {visible,different};
 },ids);
}
async function checkControls(page,d){
 const result=await compareArtwork(page,d.items.filter(p=>p.type!=='power').map(p=>p.id));
 assert(result.visible>1000);
 assert.equal(result.different,0,'Resting controls should match the editor');
}
async function checkButtonCenters(page){
 for(const id of [5,8]){
  const item=page.locator('[data-sim-item="'+id+'"]');
  const face=item.locator('[data-open]:visible, [data-closed]:visible');
  const cap=id===5?face:face.locator('rect').nth(2);
  const a=await item.boundingBox(),b=await cap.boundingBox();
  for(const [k,size] of [['x','width'],['y','height']])
   assert(Math.abs(a[k]+a[size]/2-b[k]-b[size]/2)<.03,'button '+id+' off centre on '+k);
 }
}
// In the local third-edition kit the face is an ellipse. Its lower edge
// must follow the wall of the plunger even after a quarter turn of the board.
async function checkCapTravel(page){
 const button=page.locator('[data-sim-item="5"]');
 const measure=()=>button.evaluate(el=>{
  const face=el.querySelector(el.classList.contains('switched')?'[data-closed]':'[data-open]');
  const layers=face.querySelectorAll('path');
  if(!layers.length)return null;
  const side=layers[0],cap=layers[layers.length-1];
  const point=(path,fraction)=>{
   const pt=path.getPointAtLength(path.getTotalLength()*fraction).matrixTransform(path.getScreenCTM());
   return [pt.x,pt.y];
  };
  return {d:cap.getAttribute('d'),foot:point(side,0),left:point(cap,.5),right:point(cap,0)};
 });
 const up=await measure();
 if(!up)return; // the built-in illustration uses circles
 await page.click('[data-sim-toggle="5"]');
 const down=await measure();
 assert.equal(down.d,up.d,'pressed button should keep its original outline');
 for(let i=0;i<2;i++){
  const travel=.8*(up.foot[i]-up.left[i]);
  assert(Math.abs(down.foot[i]-up.foot[i])<.01,'plunger seat moved');
  for(const point of ['left','right'])
   assert(Math.abs(down[point][i]-up[point][i]-travel)<.05,'button moved off axis');
 }
}
async function run(){
 const browser=await chromium.launch({channel:'chrome',headless:true,chromiumSandbox:true});
 try{
  const page=await browser.newPage({locale:'zh-CN',viewport:{width:1360,height:930}}),errors=[];
  page.setDefaultTimeout(7000);
  page.on('pageerror',err=>errors.push(err.message));
  await page.addInitScript(()=>{
   window.blocks=[];
   const proto=AudioBufferSourceNode.prototype,start=proto.start;
   proto.start=function(when,...args){
    const b=this.buffer,samples=b.getChannelData(0);
    window.blocks.push({start:Math.round(when*b.sampleRate),length:b.length,rate:b.sampleRate,
     peak:Math.max(...samples.map(Math.abs))});
    return start.call(this,when,...args);
   };
  });
  url.searchParams.set('lang','zh-CN');url.searchParams.set('simMode','semi');
  const open=async key=>{
   url.searchParams.set('sim',key);await page.goto(url.href);
   assert(!await page.isVisible('#sim-error'),await page.textContent('#sim-error'));
  };
  const load=async d=>{
   await page.evaluate(d=>localStorage.setItem('breadboard-studio.project.v1',JSON.stringify(d)),d);
   await open('current');
  };
  await page.goto(url.href);
  for(const ed of [2,3]){
   const d=controlDemo(ed);
   await load(d);await checkControls(page,d);
   if(ed===2)await checkButtonCenters(page);
   const vr=page.locator('[data-wiper]'),dial=page.locator('[data-dial]');
   const angle=()=>dial.getAttribute('transform');
   assert.equal(await angle(),'rotate(0)');
   for(const [key,value,deg] of [['Home','0%',-135],['End','100%',135]]){
    await vr.press(key);
    assert.equal(await angle(),'rotate('+deg+')');
    assert.equal(await vr.getAttribute('aria-valuetext'),value);
    assert.equal(await vr.evaluate(el=>el.style.getPropertyValue('--fill')),value);
    assert.equal(await vr.evaluate(el=>getComputedStyle(el).padding),'0px');
   }
   const knob=await dial.boundingBox();
   await page.mouse.move(knob.x+knob.width/2,knob.y+knob.height/2);
   await page.mouse.down();await page.mouse.move(knob.x-110,knob.y,{steps:5});await page.mouse.up();
   assert.equal(await vr.inputValue(),'0');assert.match(await page.innerText('#sim-values'),/滑片电压/);
   for(const id of [4,5,6,8,9]){
    const item=page.locator('[data-sim-item="'+id+'"]'),button=page.locator('[data-sim-toggle="'+id+'"]');
    const rest=item.locator('[data-open]'),active=item.locator('[data-closed]');
    assert(await rest.isVisible());
    await button.click();
    assert(await active.isVisible());
    assert(!await rest.isVisible());
    if(ed===2&&(id===5||id===8))await checkButtonCenters(page);
    await active.click();
    assert.equal(await button.getAttribute('aria-pressed'),'false');
   }
   const bit=page.locator('[data-sim-bit="1"]');
   await bit.click();
   assert.equal(await bit.locator('[data-lever] rect').getAttribute('x'),'1.67');
   assert.equal(await page.locator('[data-dip][aria-pressed=true]').count(),1);
   await page.click('#sim-reset');assert.equal(await vr.inputValue(),'50');
   assert.equal(await page.locator('[data-dip][aria-pressed=true]').count(),0);
   for(const p of d.items)if(p.bits!==undefined)p.bits=p.type==='dipswitch'?5:1;
   for(let turn=0;turn<4;turn++){
    const rotated=turn?rotateBoard(workspace(d),1,turn):d;
    await load(rotated);await checkControls(page,rotated);
    if(ed===2){
     await checkButtonCenters(page);
     await page.click('[data-sim-toggle="5"]');await page.click('[data-sim-toggle="8"]');
     await checkButtonCenters(page);
    }else await checkCapTravel(page);
   }
  }
  console.log('OK editor-simulation pixel parity, four orientations, saved positions and button centres');
  for(const ed of [2,3])for(const mm of [3,5]){
   const d=lampBoard(ed,mm);
   await load(d);
   // Simulate a browser that skips SVG filters. Exercise the real playback
   // loop as well as the immediate redraw when closing and opening a switch.
   await page.addStyleTag({content:'#sim-stage *{filter:none!important}'});
   await page.click('#sim-run');
   await page.waitForFunction(()=>parseFloat(document.querySelector('#sim-clock').textContent)>.05);
   await page.mouse.move(0,0);
   const off=await lampColors(page);
   await page.click('[data-sim-toggle]');
   const on=await lampColors(page);
   await page.click('[data-sim-toggle]');
   assert.deepEqual(await lampColors(page),off,'opening the switch must restore every lens');
   await page.click('#sim-run');
   assert.equal(on.length,9);
   const peak=rgb=>Math.max(...rgb);
   for(let i=0;i<6;i++){
    assert(peak(off[i])>50&&peak(off[i])-Math.min(...off[i])>15,'off lens lost its tint');
    for(let j=0;j<i;j++)assert(Math.hypot(...off[i].map((v,k)=>v-off[j][k]))>12,'indistinct colors');
    assert(peak(on[i])>2*peak(off[i]),'low-current LED lacks contrast');
   }
   const levels=[off[0],on[6],on[7],on[0],on[8]].map(peak);
   assert(levels.slice(1).every((v,i)=>v>levels[i]+5),'brightness progression '+levels);
   // Outside the two lens layers, artwork must match the editor exactly.
   const ids=d.items.filter(p=>p.type==='wire'||p.type==='led').map(p=>p.id);
   const result=await compareArtwork(page,ids);
   assert.equal(result.different,0);
  }
  console.log('OK six LED tints, contrast and brightness progression in both sizes and editions');
  const d=controlDemo(3);d.items.splice(3);
  for(const [a,b] of [[[-4,3],[0,3]],[[15,4],[0,4]]])d.items.push(makePart(d,'wire',a,b));
  await load(d);
  await page.press('[data-wiper]','Home');assert.match(await page.innerText('#sim-error'),/短路/);
  assert(await page.isDisabled('#sim-run'));
  await page.press('[data-wiper]','End');assert(!await page.isVisible('#sim-error'));
  assert(await page.isEnabled('#sim-run'));
  console.log('OK both editions, dragging, end stops, switches, buttons, DIP bits and short recovery');
  for(const key of ['light-sound','amplifier','alarm']){
   await open(key);
   if(key==='amplifier'){
    await page.evaluate(()=>{for(let i=0;i<24;i++)document.querySelector('#sim-tick').click()});
    assert.match(await page.innerText('#sim-values'),/440.* Hz/);
    assert.equal(await page.inputValue('[data-rating="voiceMh"]'),'0.2');
    await page.press('[data-input="micHz"]','End');
    await page.click('#sim-tick');
    assert.match(await page.innerText('#sim-values'),/4000 Hz/);
   }
   const values=await page.innerText('#sim-values');
   await page.press('#sim-volume','Home');
   assert.equal(await page.innerText('#sim-values'),values);
   await page.press('#sim-volume','End');
   await page.click('#sim-listen');
   await page.waitForFunction(()=>window.blocks.length>=55);
   await page.click('#sim-run');
   const blocks=await page.evaluate(()=>window.blocks);
   assert(blocks.every(b=>b.rate===48000&&b.peak<1&&b.length>0));
   assert(blocks.some(b=>b.peak>.01));
   for(let i=1;i<blocks.length;i++)assert.equal(blocks[i].start,blocks[i-1].start+blocks[i-1].length,key+' gap '+i);
   assert.equal(await page.getAttribute('#sim-listen','aria-pressed'),'false');
   await page.waitForTimeout(60);
   assert.equal(await page.evaluate(()=>window.blocks.length),blocks.length);
   console.log('OK '+key+' · '+blocks.length+' contiguous 48 kHz buffers and pause');
  }
  assert.deepEqual(errors,[]);
 }finally{await browser.close()}
}
run().catch(err=>{console.error(err);process.exitCode=1});
