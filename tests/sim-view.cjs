// Exercise the shared viewport, including a drawing wider than the window
// even at one CSS pixel per hole pitch.
const {chromium}=require('playwright'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url');
const url=new URL(process.argv[2]||pathToFileURL(path.resolve(__dirname,'../docs/index.html')));
const files=['locale','model','boards','artwork','profiles','render','more','kit130','batteries','panels','experiments','sim-devices','simulation'];
const src=files.map(f=>fs.readFileSync(__dirname+'/../src/'+f+'.js','utf8')).join('\n');
const {simulationExample,workspace,createBoard,socketsOf,makePart}=Function(src+
 '\nreturn {simulationExample,workspace,createBoard,socketsOf,makePart}')();
const key='breadboard-studio.project.v1';
const near=(a,b)=>assert(Math.abs(a-b)<.1,a+' expected '+b);
async function test(){
 const browser=await chromium.launch({channel:'chrome',headless:true,chromiumSandbox:true});
 try{
  const page=await browser.newPage({locale:'zh-CN',viewport:{width:1400,height:900}}),errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.setDefaultTimeout(5000);
  const click=s=>page.locator(s).first().click(),cmd=k=>click('[data-cmd="'+k+'"]');
  const state=()=>page.evaluate(k=>localStorage.getItem(k),key);
  const box=s=>page.locator(s).boundingBox(),sheet=()=>box('#sheet');
  const drag=async(x,y,dx,dy)=>{
   await page.mouse.move(x,y);await page.mouse.down();
   await page.mouse.move(x+dx,y+dy,{steps:6});await page.mouse.up();
  };
  const fits=async()=>{
   const [view,live,top,bottom]=await Promise.all(['#stage','#sim-stage','#tools','#views'].map(box));
   assert(live.x>=view.x&&live.x+live.width<=view.x+view.width);
   assert(live.y>=top.y+top.height&&live.y+live.height<=bottom.y);
   assert(live.width>view.width*.85||live.height>view.height*.7);
  };
  await page.addInitScript(()=>Object.defineProperty(navigator,'platform',{value:'MacIntel'}));
  url.searchParams.set('lang','zh-CN');
  await page.goto(url.href);
  const drawing=workspace(simulationExample('delay'));
  const id=createBoard(drawing,'full',810,380),pins=socketsOf(drawing.boards.find(m=>m.id===id));
  const remote=makePart(drawing,'resistor',pins[1].at,pins[5].at);
  drawing.items.push(remote);
  drawing.items.push(makePart(drawing,'wire',drawing.items[0].a,pins[1].at,{via:[[810,0]]}));
  createBoard(drawing,'full',-860,-350);
  await page.evaluate(([k,d])=>localStorage.setItem(k,JSON.stringify(d)),[key,drawing]);
  await page.reload();
  await click('[data-mode=xray]');await cmd('plus');await cmd('hand');
  await drag(615,450,54,37);
  const before=await state(),editor=await sheet(),surface=await page.locator('#sheet').elementHandle();
  await cmd('simulate');
  assert(await surface.evaluate(el=>el===document.querySelector('#sheet')&&el.contains(document.querySelector('#sim-stage'))));
  assert(!await page.isVisible('#sim-error'));await fits();
  const fitted=await sheet();
  await cmd('plus');await drag(530,310,48,30);
  const moved=await sheet();near(moved.width,fitted.width*1.2);
  near(moved.x+moved.width/2,fitted.x+fitted.width/2+48);
  const wheel=async params=>page.evaluate(async params=>{
   document.querySelector('#stage').dispatchEvent(new WheelEvent('wheel',{clientX:510,clientY:360,bubbles:true,cancelable:true,...params}));
   await new Promise(resolve=>requestAnimationFrame(resolve));
  },params);
  await wheel({deltaX:22,deltaY:-12});
  const panned=await sheet();near(panned.x,moved.x-22);near(panned.y,moved.y+12);
  await wheel({ctrlKey:true,deltaY:-41});
  const zoomed=await sheet(),factor=zoomed.width/panned.width;
  assert(factor>1.4);near((510-panned.x)*factor,510-zoomed.x);
  const hole=await page.locator('#sim-stage use').first().elementHandle();
  await click('[data-sim-mode=semi]');await click('#sim-reset');assert.deepEqual(await sheet(),zoomed);
  assert(await hole.evaluate(el=>el.isConnected),'reset should reuse the board');
  await page.selectOption('#sim-part',String(remote.id));
  const focus=await box('#sim-outline'),frame=await box('#stage');
  near(focus.x+focus.width/2,frame.x+frame.width/2);
  await cmd('fit');await fits();
  await page.keyboard.press('Delete');await page.keyboard.press('Control+z');await page.keyboard.press('w');
  assert.equal(await state(),before);
  await page.selectOption('#sim-source','delay');await fits();
  const toggle=page.locator('[data-sim-toggle]').first(),ref=await toggle.getAttribute('data-sim-toggle');
  const target=await box('[data-sim-item="'+ref+'"]'),closed=await toggle.getAttribute('aria-pressed');
  await drag(target.x+target.width/2,target.y+target.height/2,50,15);
  assert.equal(await toggle.getAttribute('aria-pressed'),closed);
  await click('[data-sim-item="'+ref+'"]');
  assert.notEqual(await toggle.getAttribute('aria-pressed'),closed);
  await click('#sim-run');await page.waitForFunction(()=>parseFloat(document.querySelector('#sim-clock').textContent)>.05);
  await click('#sim-exit');
  assert.deepEqual(await sheet(),editor);assert.equal(await state(),before);
  assert(await page.isVisible('[data-mode=xray].active'));assert(await page.isVisible('[data-cmd=hand].active'));
  assert.equal(await page.locator('#sim-stage,#sim-switches,#sim-data').count(),0);
  await cmd('simulate');await fits();assert.equal(await page.innerText('#sim-clock'),'0.00 s');
  await page.setViewportSize({width:390,height:820});await fits();
  await page.keyboard.press('Escape');assert.equal(await state(),before);
  assert.deepEqual(errors,[]);
  console.log('OK shared simulation viewport, large-board fit, zoom, pan, locating a part, safe switch drag and editor restoration');
 }finally{await browser.close()}
}
test().catch(e=>{console.error(e);process.exitCode=1});
