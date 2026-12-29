// Browser coverage for the interactive device models on either build.
const {chromium}=require('playwright'),assert=require('node:assert/strict');
const fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const {pathToFileURL}=require('node:url');
const url=new URL(process.argv[2]||pathToFileURL(path.resolve(__dirname,'../docs/index.html')));
const out=fs.mkdtempSync(path.join(os.tmpdir(),'studio-lab-'));
console.log('Output in',out);
async function run(){
 const browser=await chromium.launch({channel:'chrome',headless:true,chromiumSandbox:true});
 const page=await browser.newPage({locale:'zh-CN',viewport:{width:1360,height:930}});
 const errors=[];
 page.on('pageerror',e=>{errors.push(e.message);console.error(e)});
 page.setDefaultTimeout(8000);
 const click=s=>page.locator(s).first().click(),get=s=>page.locator(s).first().innerText();
 const check=async()=>assert(!await page.isVisible('#sim-error'),await get('#sim-error'));
 const open=async key=>{await page.selectOption('#sim-source',key);await check()};
 const screen=async name=>{await page.mouse.move(0,0);await page.screenshot({path:path.join(out,name+'.png')})};
 const tick=async n=>{await page.evaluate(n=>{for(let i=0;i<n;i++)document.querySelector('#sim-tick').click()},n);await check()};
 const input=(name,v)=>page.locator('[data-input="'+name+'"]').evaluate((el,v)=>{
  el.value=v;el.dispatchEvent(new Event('input',{bubbles:true}));
 },String(v));
 const toggle=async()=>{await click('[data-sim-toggle]');await check()};
 const saved=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('breadboard-studio.project.v1')));
 try{
  url.searchParams.set('sim','transistors');url.searchParams.set('simMode','semi');url.searchParams.set('lang','zh-CN');
  await page.goto(url.href);await check();await tick(6);
  assert.match(await get('#sim-values'),/NPN · CBE/);
  assert.match(await get('.sim-ref'),/2N3904/);await screen('transistors');
  await open('delay');
  const relay=page.locator('[data-sim-item="'+await page.inputValue('#sim-part')+'"]');
  await tick(160);assert.match(await get('#sim-values'),/已吸合/);
  assert.equal(await relay.locator('[data-closed]:visible').count(),2);await screen('delay');
  await toggle();await tick(30);assert.match(await get('#sim-values'),/已释放/);
  assert.equal(await relay.locator('[data-open]:visible').count(),2);
  for(const id of ['unprotected','flyback']){
   await open(id);await toggle();await tick(1);await toggle();await tick(1);
   assert.equal((await get('#sim-events')).includes('断电过压'),id==='unprotected');
   await screen(id);
  }
  console.log('OK transistor instruments, delay relay and flyback comparison');
  await open('dice');
  const levels=()=>page.locator('#sim-stage [data-lamp]').evaluateAll(els=>els.map(el=>Number(el.getAttribute('opacity'))));
  const lamps=async()=>(await levels()).map(level=>Number(level>.5)).join('');
  assert.equal(await lamps(),'11101111110111');
  const controls=page.locator('#sim-switches [data-sim-toggle]');
  assert.equal(await controls.count(),2);
  const s1=controls.first(),s2=controls.last();
  const id=await s1.getAttribute('data-sim-toggle');
  const timer=await page.locator('#sim-part option').evaluateAll(options=>options.find(o=>o.text.includes('555')).value);
  await page.selectOption('#sim-part',timer);
  await click('#sim-run');await click('[data-sim-item="'+id+'"]');
  await page.waitForFunction(()=>Array.from(document.querySelectorAll('#sim-stage [data-lamp]')).some(el=>{
   const level=Number(el.getAttribute('opacity'));
   return level>.4&&level<.7;
  }));
  await check();
  assert.equal(await s1.getAttribute('aria-pressed'),'true');
  assert.match(await get('#sim-values'),/4804 Hz/);
  await click('#sim-run');
  assert((await levels()).every(v=>v===.35||v>.9),'pause should show individual LED states');
  await click('#sim-run');
  await s1.click();
  assert((await levels()).every(v=>v===.35||v>.9),'opening S1 must clear pulse averages while running');
  await click('#sim-run');
  assert.equal(await s1.getAttribute('aria-pressed'),'false');
  const stopped=await lamps();await tick(3);assert.equal(await lamps(),stopped);
  await click('#sim-reset');await s2.click();await s1.click();
  await tick(24);assert.equal(await lamps(),'00010001110111');
  assert.match(await get('#sim-values'),/47\d.* mHz/);
  await s1.click();await check();await screen('dice');
  console.log('OK 14 LEDs driven by the standard board and sidebar switches at both rates');
  await open('counter');await toggle();await toggle();await toggle();
  assert.match(await get('#sim-values'),/计数\s*2/);
  assert.equal(await page.locator('[data-segment]:visible').count(),5);await screen('counter');
  await open('alarm');await input('illum',1);assert.match(await get('#sim-values'),/\s0 Hz/);
  await input('illum',35);assert.match(await get('#sim-values'),/2300 Hz/);
  await input('temp',85);assert.match(await get('#sim-values'),/\s0 Hz/);await screen('alarm');
  await open('light-sound');await input('level',20);await tick(2);
  const old=await get('#sim-values');await input('level',75);await tick(2);
  assert.notEqual(old,await get('#sim-values'));
  await click('#sim-listen');await page.waitForFunction(()=>parseFloat(document.querySelector('#sim-clock').textContent)>.58);
  assert.equal(await page.getAttribute('#sim-listen','aria-pressed'),'true');
  await click('#sim-run');assert.equal(await page.getAttribute('#sim-listen','aria-pressed'),'false');
  await open('amplifier');await tick(24);assert.match(await get('#sim-values'),/44[01].* Hz/);await screen('amplifier');
  console.log('OK segment overlay, alarm controls, audio waveform, playback and mute on pause');
  await open('uno');assert.match(await get('#sim-values'),/HIGH/);await tick(5);assert.match(await get('#sim-values'),/LOW/);
  await click('#sim-code summary');await screen('uno');
  await page.fill('#sim-sketch','void setup(){} void loop(){alert(1);}');await click('#sim-apply');
  assert(await page.isVisible('#sim-error'));
  await click('#sim-blink');await check();
  await open('counter');await click('#sim-edit');
  assert(!await page.isVisible('#sim-stage'));
  assert.equal(await page.locator('#drawing [data-part]:not([data-label])').count()>20,true);
  await click('[data-cmd=undo]');
  url.searchParams.set('sim','uno');await page.goto(url.href);await check();await click('#sim-edit');
  url.searchParams.set('sim','current');
  await page.goto(url.href);await check();await click('#sim-code summary');
  const code='void setup(){pinMode(13, OUTPUT);} void loop(){ digitalWrite(13, LOW); delay(100); }';
  await page.fill('#sim-sketch',code);await click('#sim-store');await check();
  assert.equal((await saved()).sketch,code);
  await page.reload();await check();assert.equal(await page.inputValue('#sim-sketch'),code);
  await page.selectOption('#sim-part','0');assert.match(await get('#sim-values'),/LOW/);
  await page.keyboard.press('Escape');
  url.searchParams.set('example','uno');await page.goto(url.href);await check();await click('#sim-code summary');
  const original=await page.inputValue('#sim-sketch');assert.notEqual(original,code);
  await page.fill('#sim-sketch',code);await click('#sim-store');await check();
  await page.reload();await check();assert.equal(await page.inputValue('#sim-sketch'),original);
  assert.equal((await saved()).sketch,code);
  url.searchParams.delete('example');
  for(const [lang,width] of [['zh-TW',390],['en',360],['en',1080]]){
   url.searchParams.set('lang',lang);url.searchParams.set('sim','transistors');
   await page.setViewportSize({width,height:820});await page.goto(url.href);
   for(const key of ['transistors','delay','unprotected','counter','dice','alarm','light-sound','amplifier','uno']){
    await open(key);
    if(width<=830)await click('#tools [data-cmd=library]');
    if(key==='uno')await click('#sim-code summary');
    for(const id of ['library','settings']){
     if(id==='settings'&&width<=830)await click('#tools [data-cmd=settings]');
     assert(await page.locator('#'+id+' .scroll:visible').evaluate(el=>el.scrollWidth<=el.clientWidth+1),lang+' '+key+' '+id);
     if(width<=830)await click('#'+id+' .closeSide:visible');
    }
    assert(await page.locator('#views').evaluate(el=>el.getBoundingClientRect().width<=innerWidth),lang+' '+key);
    if(lang==='en')assert(!/[\u3400-\u9fff]/.test(await get('.simulator')),key);
   }
  }
  assert.deepEqual(errors,[]);
  console.log('OK Uno editor, invalid sketch recovery, save/reload, mobile sizing and translations');
 }catch(err){await screen('error');throw err}
 finally{await browser.close()}
}
run().catch(err=>{console.error(err);process.exitCode=1});
