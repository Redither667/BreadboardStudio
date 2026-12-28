// Run against a clean, disposable browser profile. Use the same circuit in
// both illustration styles and inspect real Web Audio buffer boundaries.
const {chromium}=require('playwright'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url');
const url=new URL(process.argv[2]||pathToFileURL(path.resolve(__dirname,'../docs/index.html')));
const files=['locale','model','boards','artwork','profiles','render','more','kit130','batteries','panels','experiments','sim-devices','simulation'];
const src=files.map(f=>fs.readFileSync(__dirname+'/../src/'+f+'.js','utf8')).join('\n');
const {simulationExample,makePart}=Function(src+'\nreturn {simulationExample,makePart}')();

function controlDemo(ed){
 const d=simulationExample('alarm');
 d.items.splice(2);d.ed=ed;d.rows=21;
 for(const [type,a,b] of [
  ['trimmer',[1,4]],['slider',[8,3]],['button',[2,9]],['toggle',[8,9]],
  ['dipswitch',[4,15]],['pushbutton',[8,15]],['reed',[0,8],[0,16]]
 ])d.items.push(makePart(d,type,a,b||null,{}));
 return d;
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
   await load(controlDemo(ed));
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
    assert(await item.locator('[data-open]').isVisible());
    await button.click();
    assert(await item.locator('[data-closed]').isVisible());
    assert(!await item.locator('[data-open]').isVisible());
    await item.locator('[data-closed]').click();
    assert.equal(await button.getAttribute('aria-pressed'),'false');
   }
   const bit=page.locator('[data-sim-bit="1"]');
   await bit.click();
   assert.match(await bit.locator('[data-lever]').getAttribute('transform'),/0\.662/);
   assert.equal(await page.locator('[data-dip][aria-pressed=true]').count(),1);
   await page.click('#sim-reset');assert.equal(await vr.inputValue(),'50');
   assert.equal(await page.locator('[data-dip][aria-pressed=true]').count(),0);
  }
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
