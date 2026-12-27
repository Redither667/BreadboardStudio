const {strict:assert}=require('node:assert');
const fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const {pathToFileURL}=require('node:url');
const {chromium}=require('playwright');
const out=fs.mkdtempSync(path.join(os.tmpdir(),'board-locale-'));
const file=(name)=>path.resolve(__dirname,'..',name);
const url=process.env.BOARD_URL||pathToFileURL(file('docs/index.html')).href;
async function check(){
 const browser=await chromium.launch({channel:'chrome',headless:true,chromiumSandbox:true});
 console.log('Output in',out);
 const errors=[];
 const makePage=async locale=>{
  const page=await browser.newPage({locale,viewport:{width:1440,height:920}});
  page.setDefaultTimeout(4500);
  page.on('pageerror',e=>errors.push(e.message));
  return page;
 };
 try{
  const page=await makePage('en-US');
  const screenshot=async name=>page.screenshot({path:path.join(out,name+'.png')});
  const language=page.locator('#language');
  const choose=(k,n)=>page.locator('[data-set="'+k+'"][data-val="'+n+'"]').first().click();
  const press=k=>page.locator('[data-cmd="'+k+'"]').first().click();
  const draft=()=>page.evaluate(()=>localStorage.getItem('breadboard-studio.project.v1'));
  await page.goto(url,{waitUntil:'domcontentloaded'});
  assert.equal(await language.inputValue(),'en');
  assert.equal(await page.locator('h1').textContent(),'Breadboard Studio');
  assert.equal(await page.locator('[data-kind="transistor"] span').textContent(),'Transistor');
  assert.equal(await page.locator('#query').getAttribute('placeholder'),'Search parts');
  await screenshot('english');
  const visibleChinese=()=>page.evaluate(()=>document.body.innerText.match(/[\u3400-\u9fff]+/g)?.filter(x=>!['简体中文','繁體中文'].includes(x))||[]);
  assert.deepEqual(await visibleChinese(),[]);
  for(const selector of ['new','export','bom','help']){
   await press(selector);assert.deepEqual(await visibleChinese(),[]);
   await page.keyboard.press('Escape');
  }
  await page.locator('#query').fill('電晶體');
  assert.equal(await page.locator('#tiles [data-kind=transistor]').count(),1);
  await page.locator('#query').fill('PT334');
  assert.equal(await page.locator('#tiles [data-kind=phototransistor] span').innerText(),'Phototransistor');
  await page.locator('#query').fill('');
  for(const [w,h] of [[1024,768],[860,660],[390,825],[360,720]]){
   await page.setViewportSize({width:w,height:h});await screenshot('en-'+w);
   const ok=await page.evaluate(()=>['header','#views','#tools'].every(id=>{
    const b=document.querySelector(id).getBoundingClientRect();
    return b.left>=-1&&b.right<=innerWidth+1;
   }));
   assert.ok(ok,'Viewport '+w);
  }
  await page.setViewportSize({width:1440,height:920});
  await choose('ed',2);
  const initial=await draft();
  await language.selectOption('zh-TW');
  assert.equal(await page.locator('html').getAttribute('lang'),'zh-TW');
  assert.equal(await page.locator('[data-kind="transistor"] span').textContent(),'電晶體');
  assert.equal(await page.locator('[data-cmd="save"] span').textContent(),'儲存');
  assert.equal(await draft(),initial);
  await screenshot('traditional');
  await press('undo');assert.equal(JSON.parse(await draft()).ed,3);
  await press('redo');assert.equal(JSON.parse(await draft()).ed,2);
  await press('title');await page.locator('#edit').fill('电阻');await page.keyboard.press('Enter');
  const renamed=await draft();
  await language.selectOption('en');await page.reload();
  assert.equal(await language.inputValue(),'en');
  assert.equal(await page.locator('#name').innerText(),'电阻');
  assert.equal(await draft(),renamed);
  await press('bom');
  const pending=page.waitForEvent('download');
  await page.locator('dialog .primary').click();
  const csv=fs.readFileSync(await (await pending).path(),'utf8');
  assert.ok(csv.includes('Specification')&&csv.includes('Resistor')&&csv.includes('Electrolytic capacitor'));
  await page.goto(url+'?lang=zh-Hant');await page.reload();
  assert.equal(await language.inputValue(),'zh-TW');
  await language.selectOption('zh-CN');await page.reload();
  assert.equal(await language.inputValue(),'zh-CN');
  const hk=await makePage('zh-HK');
  await hk.goto(url);assert.equal(await hk.locator('#language').inputValue(),'zh-TW');
  await hk.close();
  console.log('All three locales, live switch, templates, undo, custom title, CSV, search and mobile OK');
  if(!process.env.BOARD_URL&&fs.existsSync(file('artwork.local.json'))){
   const current=await makePage('zh-CN');
   let requests=0;
   current.on('request',r=>{if(/^https?:/.test(r.url()))requests++});
   await current.goto(url);
   const picker=current.locator('[data-field="artwork"]');
   const chooseFile=current.waitForEvent('filechooser');
   await picker.selectOption('import');
   await (await chooseFile).setFiles(file('artwork.local.json'));
   await current.waitForFunction(()=>document.querySelector('[data-field="artwork"]').value==='local');
   await current.reload();
   assert.equal(await picker.inputValue(),'local');assert.equal(requests,0);
   const offline=await makePage('zh-CN');
   await offline.goto(pathToFileURL(file('面包板工坊.html')).href);
   assert.equal(await offline.locator('[data-field="artwork"]').inputValue(),'local');
   const compare=[offline,current];
   if(process.env.BOARD_REFERENCE){
    const reference=await makePage('zh-CN');
    await reference.goto(pathToFileURL(process.env.BOARD_REFERENCE).href);
    compare.unshift(reference);
   }
   let checked=0;
   for(const ed of [2,3])for(const rails of [1,2]){
    const images=[];
    for(const p of compare){
     await p.locator('[data-set="ed"][data-val="'+ed+'"]').click();
     await p.locator('[data-set="rails"][data-val="'+rails+'"]').click();
     await p.mouse.move(0,0);
     // Compare the actual rendered PNG. Page screenshots also capture transient
     // compositor layers, focus rings and scaling of the interactive canvas.
     await p.locator('[data-cmd="export"]').click();
     await p.locator('#fmt').selectOption('png');
     const download=p.waitForEvent('download');
     await p.locator('#exportNow').click();
     const png=fs.readFileSync(await (await download).path());
     fs.writeFileSync(path.join(out,'v'+ed+rails+'-'+images.length+'.png'),png);
     images.push(png);
    }
    for(const pic of images.slice(1))assert(images[0].equals(pic),'Image mismatch '+ed+'/'+rails);
    checked++;
   }
   await picker.selectOption('builtin');await current.reload();
   assert.equal(await picker.inputValue(),'builtin');
   await picker.selectOption('local');
   await picker.selectOption('remove');
   assert.equal(await picker.locator('option[value="local"]').count(),0);
   console.log('Identical exported PNGs',checked,'layouts across',compare.length,'versions');
  }
  assert.deepEqual(errors,[]);
 }finally{await browser.close()}
}
check().catch(e=>{console.error(e);process.exitCode=1});
