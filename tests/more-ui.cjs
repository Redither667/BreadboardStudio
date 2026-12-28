// Exercise the actual catalog and the generated offline/Pages product.
const {chromium}=require('playwright'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const {pathToFileURL}=require('node:url');
const output=fs.mkdtempSync(path.join(os.tmpdir(),'board-more-ui-'));
const url=new URL(process.env.BOARD_URL||pathToFileURL(path.resolve(__dirname,'../docs/index.html')));
url.searchParams.set('library','more');
async function check(){
 console.log('Output in',output);
 const browser=await chromium.launch({channel:'chrome',headless:true,chromiumSandbox:true});
 const page=await browser.newPage({locale:'zh-CN',viewport:{width:1440,height:960}});
 page.setDefaultTimeout(5000);
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 const $=s=>page.locator(s).first();
 const press=k=>page.keyboard.press(k),cmd=k=>$('[data-cmd="'+k+'"]').click();
 const prop=(field,value)=>$('[data-field="'+field+'"]').selectOption(String(value));
 const saved=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('breadboard-studio.project.v1')));
 const last=async()=>(await saved()).items.at(-1);
 const pos=(x,y)=>$('#sheet').evaluate((el,point)=>{
  const p=new DOMPoint(...point).matrixTransform(el.getScreenCTM());return [p.x,p.y];
 },[x,y]);
 const shot=name=>page.screenshot({path:path.join(output,name+'.png')});
 const place=async(selector,x=5.4,y=8)=>{
  await $(selector).click();await page.mouse.click(...await pos(x,y));
 };
 const tile=t=>'#tiles [data-kind="'+t+'"]';
 const option=(k,v)=>$('[data-set="'+k+'"][data-val="'+v+'"]').click();
 const download=async button=>{
  const done=page.waitForEvent('download');await button.click();return (await done).path();
 };
 try{
  await page.goto(url.href);
  assert.equal(await page.locator('#tiles .tile').count(),13);
  await $('#query').fill('LM741');
  assert.equal(await page.locator('[data-model="LM741"]').count(),1);
  await $('#query').fill('');
  await cmd('new');await $('[data-template="0"]').click();
  await shot('library');
  for(const t of ['microphone','buzzer','reed','battery','encoder','hall','opto','latch','dipswitch','header','toggle','pushbutton','lightbar']){
   await place(tile(t),t==='encoder'?8:4,7);
   const part=await last();assert.equal(part?.type,t);
   if(t==='opto'){
    assert.deepEqual(await page.locator('.pinlist span').allTextContents(),['A','K','C','E']);
    await shot('opto');
   }
   if(t==='encoder'||t==='hall'){
    const node=$('#drawing [data-part="'+part.id+'"]:not([data-label])');
    const before=await node.boundingBox();
    await cmd('side');
    assert((await node.boundingBox()).x>before.x);
    assert.deepEqual((await last()).a,part.a);
   }
   if(t==='dipswitch'){
    await prop('positions',8);await option('bit',2);await option('bit',7);
    assert.equal((await last()).bits,132);
    await shot('switches');
    await prop('positions',4);assert.equal((await last()).bits,4);
    await cmd('undo');assert.equal((await last()).bits,132);
    await cmd('redo');assert.equal((await last()).bits,4);
   }
   if(t==='header'){
    await prop('socket',true);await prop('count',7);
    assert.equal((await last()).count,7);assert.equal((await last()).socket,true);
    await prop('count',40);assert.equal((await last()).count,7);
   }
   if(t==='toggle'||t==='pushbutton'){await option('bits',1);assert.equal((await last()).bits,1)}
   if(t==='lightbar'){await option('color','red');assert.equal((await last()).color,'red')}
   const before=await last();
   await option('ed',2);assert.deepEqual(await last(),before);
   await option('ed',3);assert.deepEqual(await last(),before);
   await press('r');
   // A continuous seven- or eight-pin strip cannot rotate across the
   // breadboard channel. In that case the original pins must be untouched.
   if(['lightbar','header'].includes(t))assert.deepEqual(await last(),before);
   else assert.equal((await last()).rot,1,t);
   await cmd('trash');assert.equal((await saved()).items.length,0);
  }
  console.log('OK 13 placements, style changes, lead orientation, DIP bits, header limits and switch states');
  await page.selectOption('#category','models');
  assert.equal(await page.locator('#tiles .tile').count(),44);
  await page.selectOption('#category','all');
  await $('#query').fill('CD4067B');
  await place('[data-model="4067B"]',4,7);
  const wide=await last();assert.equal(wide.count,24);assert.equal(wide.wide,true);
  await shot('decoder');
  await prop('preset','LM741');assert.equal((await last()).wide,false);assert.equal((await last()).count,8);
  assert.equal((await last()).a[0],4);
  await prop('preset','74HC164');assert.equal((await last()).count,14);
  await prop('wide','true');assert.equal((await last()).wide,true);
  await cmd('trash');
  await $('#query').fill('LM386');
  const chip=await $('[data-model="LM386"]').boundingBox();
  await page.mouse.move(chip.x+32,chip.y+30);await page.mouse.down();
  await page.mouse.move(...await pos(5.5,6),{steps:6});await page.mouse.up();
  assert.equal((await last()).value,'LM386');assert.equal((await last()).count,8);
  await $('#query').fill('指撥開關');await place(tile('dipswitch'),5,13);
  await prop('positions',8);await option('bit',6);
  const project=await saved();
  await cmd('bom');
  const csv=fs.readFileSync(await download($('dialog .primary')),'utf8');
  assert(csv.includes('LM386 DIP-8')&&csv.includes('DIP × 8'));
  await cmd('export');await page.selectOption('#fmt','svg');
  const svg=await download($('#exportNow'));
  await cmd('new');await $('[data-template="0"]').click();
  await page.setInputFiles('#import',{name:'test.svg',mimeType:'image/svg+xml',buffer:fs.readFileSync(svg)});
  await page.waitForSelector('#drawing [data-part="2"]');assert.deepEqual(await saved(),project);
  console.log('OK model search, drag and click, 24-pin package, preset edits, CSV and SVG round trip');
  for(const lang of ['en','zh-TW','zh-CN']){
   await page.setViewportSize({width:1240,height:810});
   await page.selectOption('#language',lang);await page.selectOption('#category','more');
   assert.equal(await page.locator('#tiles .tile').count(),13);
   const text=await $('#library').innerText();
   assert(text.includes(({en:'Rotary encoder','zh-TW':'旋轉編碼器','zh-CN':'旋转编码器'})[lang]));
   for(const width of [1240,930,390]){
    await page.setViewportSize({width,height:810});
    if(width===390)await cmd('library');
    assert(await $('#library').evaluate(el=>el.scrollWidth<=el.clientWidth));
    assert(await $('#tiles').evaluate(el=>el.scrollWidth<=el.clientWidth));
    if(lang==='en')await shot('en'+width);
    if(width===390)await $('#library [data-cmd="close"]').click();
   }
  }
  assert.deepEqual(errors,[]);
  console.log('OK filters and mobile layout in all three languages');
 }finally{await browser.close()}
}
check().catch(e=>{console.error(e);process.exitCode=1});
