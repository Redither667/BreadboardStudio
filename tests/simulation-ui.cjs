// Same isolated Chromium setup as the other editor interaction tests.
const {chromium}=require('playwright'),assert=require('node:assert/strict');
const fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const {pathToFileURL}=require('node:url');
const url=new URL(process.argv[2]||pathToFileURL(path.resolve(__dirname,'../docs/index.html')));
const out=fs.mkdtempSync(path.join(os.tmpdir(),'studio-simulation-'));
console.log('Output in',out);
async function run(){
 const browser=await chromium.launch({channel:'chrome',headless:true,chromiumSandbox:true});
 const page=await browser.newPage({locale:'zh-CN',viewport:{width:1360,height:870}});
 const errors=[];
 page.on('pageerror',e=>{errors.push(e.message);console.error(e)});
 page.setDefaultTimeout(4400);
 const click=s=>page.locator(s).first().click(),get=s=>page.locator(s).first().innerText();
 const option=(id,v)=>page.selectOption('#sim-'+id,v);
 const state=()=>page.evaluate(()=>localStorage.getItem('breadboard-studio.project.v1'));
 const screen=async name=>{await page.mouse.move(0,0);await page.screenshot({path:path.join(out,name+'.png')})};
 const showMode=m=>click('[data-sim-mode="'+m+'"]');
 const rating=k=>page.locator('[data-rating="'+k+'"]');
 const editRating=async(k,v)=>{await rating(k).fill(v);await rating(k).press('Enter')};
 const tick=n=>page.evaluate(n=>{for(let i=0;i<n;i++)document.querySelector('#sim-tick').click()},n);
 try{
  await page.goto(url.href);
  const before=await state();
  await click('[data-cmd="simulate"]');await screen('start');
  assert(!await page.isVisible('dialog'));
  for(const selector of ['#stage #sheet > #sim-stage','#library .sim-modes','#settings #sim-part','#settings #sim-chart']){
   assert(await page.isVisible(selector),selector);
  }
  for(const selector of ['#drawing','#tiles','#inspector'])assert(!await page.isVisible(selector),selector);
  assert.match(await get('#sim-intro'),/无漏电/);
  assert.equal(await page.locator('#sim-stage [data-lamp]').count(),2);
  await click('#sim-run');await page.waitForFunction(()=>parseFloat(document.querySelector('#sim-clock').textContent)>.05);
  await click('#sim-run');await screen('timer');
  await option('source','hold');await tick(2);await click('[data-sim-toggle]');await tick(60);
  assert.match(await get('#sim-values'),/9 V/);
  await showMode('semi');await tick(2);await click('[data-sim-toggle]');await tick(60);
  assert.match(await get('#sim-values'),/8\.041/);await screen('hold');
  assert.match(await get('.sim-ref'),/Panasonic M-A[\s\S]*3 µA/);
  assert.match(await page.getAttribute('.sim-ref a','href'),/panasonic\.com.*ABA0000C1218\.pdf/);
  assert.equal(await rating('leakM').inputValue(),'5.3333');
  await editRating('volts','25');assert.equal(await rating('leakM').inputValue(),'8.3333');
  await editRating('leakM','1');await editRating('volts','16');
  assert.equal(await rating('leakM').inputValue(),'1');
  await click('#sim-auto');assert.equal(await rating('leakM').inputValue(),'5.3333');
  await option('source','overload');await tick(12);
  assert.match(await get('#sim-load'),/过载/);await screen('hot');
  await tick(16);assert.match(await get('#sim-events'),/已烧毁/);assert.equal(await get('#sim-amps'),'0 A');
  assert.equal(await page.locator('#sim-stage .burnt').count(),1);await screen('failed');
  await click('#sim-reset');assert.equal(await get('#sim-events'),'');assert.equal(await get('#sim-amps'),'60 mA');
  await showMode('ideal');await tick(100);assert.equal(await get('#sim-events'),'');assert.equal(await get('#sim-amps'),'60 mA');
  await showMode('semi');await page.fill('[data-rating=watts]','1');await page.press('[data-rating=watts]','Enter');
  await tick(100);assert.equal(await get('#sim-events'),'');assert.equal(await get('#sim-amps'),'60 mA');
  await option('source','led');assert.match(await get('#sim-amps'),/15\.11/);
  assert.match(await get('.sim-ref'),/WP7113ID/);
  assert.equal(await rating('vf').inputValue(),'1.9');
  await editRating('vf','2');assert.match(await get('#sim-amps'),/14\.89/);
  await click('#sim-auto');await screen('led');
  await click('[data-sim-toggle]');assert.equal(await get('#sim-amps'),'0 A');
  await click('#sim-exit');assert.equal(await state(),before);
  assert.equal(await page.locator('#sim-stage').count(),0);
  for(const selector of ['#drawing','#tiles','#inspector'])assert(await page.isVisible(selector),selector);
  console.log('OK both modes, timer, leakage, switch, power limit, latch, reset and source isolation');
  await click('[data-cmd=simulate]');await page.locator('#sim-part').selectOption({index:1});
  await page.fill('[data-rating=watts]','0.75');await page.press('[data-rating=watts]','Tab');await click('#sim-save');
  await page.keyboard.press('Escape');
  const edited=JSON.parse(await state());
  assert.equal(edited.items.find(p=>p.ref==='R1').sim.watts,.75);
  await click('[data-cmd=undo]');
  assert(!JSON.parse(await state()).items.some(p=>p.sim));
  await click('[data-cmd=simulate]');
  await editRating('volts','25');await click('#sim-save');await page.keyboard.press('Escape');
  assert.deepEqual(JSON.parse(await state()).items.find(p=>p.ref==='C2').sim,{volts:25});
  await click('[data-cmd=simulate]');
  assert.equal(await rating('leakM').inputValue(),'8.3333');
  await click('#sim-auto');await click('#sim-save');await page.keyboard.press('Escape');
  assert(!JSON.parse(await state()).items.some(p=>p.sim));
  console.log('OK datasheet links, automatic recalculation, edit, restore and sparse persistence');
  const toggle=page.locator('header [data-cmd=simulate]');
  const labels={'zh-CN':['仿真','退出仿真'],'zh-TW':['模擬','結束模擬'],en:['Simulate','Exit simulation']};
  for(const [lang,width] of [['zh-CN',1360],['zh-TW',390],['en',320],['en',360],['en',571],['en',900],['en',1200]]){
   await page.setViewportSize({width,height:800});
   await page.selectOption('#language',lang);
   assert(await page.locator('#views').evaluate(el=>el.getBoundingClientRect().left>=0&&el.getBoundingClientRect().right<=innerWidth));
   const [enter,exit]=labels[lang],bounds=await toggle.boundingBox();
   assert(bounds.x>width/2&&bounds.x+bounds.width<=width);
   assert(await page.getByRole('button',{name:enter,exact:true}).isVisible());
   const pressToggle=()=>page.mouse.click(bounds.x+bounds.width/2,bounds.y+bounds.height/2);
   await pressToggle();await option('source','hold');await tick(3);
   assert(await page.getByRole('button',{name:exit,exact:true}).isVisible());
   assert.deepEqual(await toggle.boundingBox(),bounds);
   await screen(lang+'-'+width);
   for(const selector of ['#sim-head','#tools','#views'])assert(await page.locator(selector).evaluate(el=>{
    const b=el.getBoundingClientRect();return b.left>=0&&b.right<=innerWidth&&el.scrollWidth<=el.clientWidth+1;
   }),selector+' overflow at '+width);
   for(const id of ['library','settings']){
    if(width<=830)await click('#tools [data-cmd="'+id+'"]');
    const pane=page.locator('#'+id+' .scroll:visible');
    assert(await pane.evaluate(el=>el.scrollWidth<=el.clientWidth+1));
    if(width<=830)await click('#'+id+' .closeSide:visible');
   }
   if(lang==='en')assert(!/[\u3400-\u9fff]/.test(await get('.simulator')));
   await pressToggle();
   assert.equal(await page.locator('#sim-stage').count(),0);
   assert.deepEqual(await toggle.boundingBox(),bounds);
  }
  url.searchParams.set('sim','overload');url.searchParams.set('simMode','semi');url.searchParams.set('lang','zh-CN');
  await page.goto(url.href);await tick(30);assert.match(await get('#sim-events'),/已烧毁/);
  assert.deepEqual(errors,[]);
  console.log('OK explicit ratings save + undo, fixed simulation toggle, mobile controls, locales, direct simulation links');
 }catch(err){await screen('error');throw err}
 finally{await browser.close()}
}
run().catch(err=>{console.error(err);process.exitCode=1});
