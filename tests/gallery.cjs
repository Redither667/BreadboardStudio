// Browse and edit examples without changing the current drawing.
const {strict:assert}=require('node:assert');
const fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const {pathToFileURL}=require('node:url');
const {chromium}=require('playwright');
const output=fs.mkdtempSync(path.join(os.tmpdir(),'board-examples-'));
const url=process.env.BOARD_URL||pathToFileURL(path.resolve(__dirname,'../docs/index.html')).href;

async function check(){
 console.log('Output in',output);
 const browser=await chromium.launch({channel:'chrome',headless:true,chromiumSandbox:true});
 try{
  const page=await browser.newPage({locale:'zh-CN',viewport:{width:1440,height:920}});
  page.setDefaultTimeout(4000);
  const errors=[];
  page.on('pageerror',err=>errors.push(err.message));
  const shot=async name=>{await page.mouse.move(1,1);await page.screenshot({path:path.join(output,name+'.png')})};
  const press=k=>page.locator('[data-cmd="'+k+'"]').first().click();
  const draft=()=>page.evaluate(()=>localStorage.getItem('breadboard-studio.project.v1'));
  const menu=page.locator('#galleryMenu'),picture=page.locator('#galleryPicture svg');
  await page.goto(url);
  const before=await page.locator('#name').innerText();
  await press('title');await page.fill('#edit','My drawing');await page.keyboard.press('Enter');
  const main=await draft();
  await shot('header');await press('examples');await shot('gallery');
  assert.equal(await menu.inputValue(),'dice');
  assert.equal(await page.locator('.gallery-list [data-preview]').count(),9);
  const names=new Map();
  for(const id of ['dice','external','uno','button','transistors','flasher','delay','light-sound','amplifier']){
   await page.locator('[data-preview="'+id+'"]').click();
   assert.equal(await menu.inputValue(),id);
   const link=new URL(await page.locator('#galleryEdit').evaluate(a=>a.href));
   assert.equal(link.searchParams.get('example'),id);assert.equal(link.searchParams.get('lang'),'zh-CN');
   names.set(id,await page.locator('#galleryCaption strong').innerText());
   const drawings=new Set();
   for(const key of ['2','3','1']){
    await page.keyboard.press(key);
    assert.equal(await picture.locator('title').first().textContent(),names.get(id));
    drawings.add(await picture.innerHTML());
   }
   assert.equal(drawings.size,3);
   assert.equal(await draft(),main);
  }
  await page.locator('[data-preview-mode=xray]').click();await shot('xray');
  const open=async()=>{
   const tab=page.waitForEvent('popup');await page.locator('#galleryEdit').click();
   const p=await tab;await p.waitForLoadState();p.setDefaultTimeout(4000);return p;
  };
  // Simulate a browser that still has a modified draft from an older version.
  const oldKey='breadboard-studio.project.v1.amplifier';
  await page.evaluate(([k,v])=>localStorage.setItem(k,v),[oldKey,main]);
  const example=await open();
  assert.equal(await example.locator('#name').innerText(),names.get('amplifier'));
  await example.locator('[data-mode=parts]').click();
  assert.equal(await example.locator('[data-mode=parts]').getAttribute('aria-pressed'),'true');
  await example.click('[data-cmd=title]');await example.fill('#edit','Changed');await example.keyboard.press('Enter');
  assert.equal(await example.locator('#name').innerText(),'Changed');
  await example.click('[data-cmd=undo]');assert.equal(await example.locator('#name').innerText(),names.get('amplifier'));
  await example.click('[data-cmd=redo]');
  const again=await open();
  assert.equal(await again.locator('#name').innerText(),names.get('amplifier'));await again.close();
  await example.reload();
  assert.equal(await example.locator('#name').innerText(),names.get('amplifier'));
  assert.equal(await example.locator('[data-mode=board]').getAttribute('aria-pressed'),'true');
  assert.equal(await page.evaluate(k=>localStorage.getItem(k),oldKey),main);
  await example.close();
  await page.keyboard.press('Escape');
  assert.equal(await draft(),main);
  assert.equal(await page.locator('#name').innerText(),'My drawing');
  await press('undo');assert.equal(await page.locator('#name').innerText(),before);
  await press('redo');assert.equal(await draft(),main);
  for(const [lang,label] of [['zh-TW','檢視範例'],['en','Examples'],['zh-CN','查看示例']]){
   await page.selectOption('#language',lang);
   assert.equal(await page.locator('[data-cmd=examples]').innerText(),label);
   await press('examples');
   for(const width of [1440,1024,800,742,720,578,500,390,360,320]){
    await page.setViewportSize({width,height:width>600?768:720});
    if(width===390||width===742)await shot(lang+'-'+width);
    assert(await page.evaluate(()=>{
     const dialog=document.querySelector('dialog'),header=document.querySelector('header');
     const preview=document.getElementById('galleryPicture').getBoundingClientRect();
     return header.scrollWidth<=header.clientWidth+1&&dialog.scrollWidth<=dialog.clientWidth+1
      &&preview.width>200&&preview.height>210&&document.getElementById('galleryEdit').getBoundingClientRect().right<innerWidth;
    }),lang+' '+width);
   }
   await menu.selectOption('uno');
   await page.locator('[data-preview-mode=parts]').click();
   assert.equal(await page.locator('[data-preview=uno]').getAttribute('aria-pressed'),'true');
   if(lang==='en'){
    await menu.selectOption('external');
    const other=await open();
    assert.equal(await other.locator('#name').innerText(),'External part across boards');
    assert.match(await other.locator('#drawing').textContent(),/induction/);
    await other.locator('[data-mode=xray]').click();
    await other.close();
   }
   await press('dismiss');assert.equal(await draft(),main);
   await shot('header-'+lang);
  }
  const direct=new URL(url);direct.searchParams.set('examples','light-sound');
  await page.goto(direct.href);
  assert.equal(await menu.inputValue(),'light-sound');
  await page.keyboard.press('Escape');
  assert.equal(await draft(),main);assert.deepEqual(errors,[]);
  console.log('OK all 9 previews, 3 views, languages, mobile layouts, direct link, separate editor tabs, drafts and undo');
 }finally{await browser.close()}
}
check().catch(e=>{console.error(e);process.exitCode=1});
