// Headless interaction checks for the same standalone page that Pages serves.
const {chromium}=require('playwright');
const {strict:assert}=require('node:assert');
const path=require('node:path'),fs=require('node:fs'),os=require('node:os'),{pathToFileURL}=require('node:url');
const temp=fs.mkdtempSync(path.join(os.tmpdir(),'boards-ui-'));
const url=process.env.BOARD_URL||pathToFileURL(path.resolve(__dirname,'../docs/index.html')).href;
async function test(){
 console.log('Output in',temp);
 const browser=await chromium.launch({channel:'chrome',headless:true,chromiumSandbox:true});
 const page=await browser.newPage({locale:'zh-CN',acceptDownloads:true,viewport:{width:1440,height:920}});
 const errors=[];
 page.on('pageerror',e=>{console.error(e);errors.push(e.message)});
 page.setDefaultTimeout(4500);
 const shot=async name=>{await page.mouse.move(6,6);await page.screenshot({path:path.join(temp,name+'.png')})};
 const draft=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('breadboard-studio.project.v1')));
 const click=s=>page.locator(s).first().click(),act=k=>click('[data-cmd="'+k+'"]');
 const pos=async at=>page.locator('#sheet').evaluate((el,[x,y])=>{
  const p=new DOMPoint(x,y).matrixTransform(el.getScreenCTM());return [p.x,p.y];
 },at);
 const tap=async a=>page.mouse.click(...await pos(a));
 const drag=async(a,b)=>{
  const from=await pos(a),to=await pos(b);
  await page.mouse.move(...from);await page.mouse.down();
  await page.mouse.move(...to,{steps:7});await page.mouse.up();
 };
 const press=k=>page.keyboard.press(k);
 const load=async n=>{await act('new');await click('[data-template="'+n+'"]')};
 const add=async(key,fresh=false)=>{
  await click('#addBoard');if(fresh)await page.check('#freshBoard');
  await click('dialog [data-module="'+key+'"]');
 };
 const saved=async cb=>{
  const pending=page.waitForEvent('download');await cb();const file=await pending;
  const target=path.join(temp,file.suggestedFilename());await file.saveAs(target);return target;
 };
 const selectModule=async n=>page.locator('[data-field=module]').selectOption(String(n));
 const background=async ed=>{
  const style=await page.evaluate(()=>{
   const w=getComputedStyle(document.querySelector('#workspace'));
   const s=getComputedStyle(document.querySelector('#sheet'));
   return [w.backgroundColor,w.backgroundImage,s.boxShadow,s.backgroundImage];
  });
  const color=ed===2?'rgb(191, 206, 236)':ed===3?'rgb(206, 216, 240)':'rgb(255, 255, 255)';
  assert.deepEqual(style,[color,'none','none','none']);
  return style;
 };
 try{
  await page.goto(url,{waitUntil:'domcontentloaded'});await shot('initial');
  await background(3);await click('[data-set="ed"][data-val="2"]');await background(2);
  await act('minus');await press('h');await drag([6,6],[8,9]);
  await background(2);await shot('panned-blue');await act('fit');await press('v');
  await click('[data-set="bg"][data-val="white"]');await background('white');await shot('white');
  assert.equal(await page.locator('#background button').count(),2);
  const whiteDraft=await draft();
  for(const fmt of ['svg','png'])for(const [bg,rgba] of [
   ['blue',[191,206,236,255]],['white',[255,255,255,255]],['clear',[0,0,0,0]]
  ]){
   await act('export');
   assert.equal(await page.locator('#exportBackground .active').getAttribute('data-export-bg'),'white');
   await click('[data-export-bg="'+bg+'"]');await page.selectOption('#fmt',fmt);
   if(fmt==='png')await page.selectOption('#res','30');
   if(bg==='clear')await shot('export-'+fmt);
   const file=await saved(()=>click('#exportNow'));
   const data=fs.readFileSync(file);
   const image=fmt==='png'?'image/png':'image/svg+xml';
   const pixels=await page.evaluate(async url=>{
    const img=new Image();img.src=url;await img.decode();
    const canvas=document.createElement('canvas');canvas.width=img.width;canvas.height=img.height;
    const ctx=canvas.getContext('2d');ctx.drawImage(img,0,0);
    const pixel=(x,y)=>Array.from(ctx.getImageData(x,y,1,1).data);
    return [pixel(1,1),pixel(img.width/2,img.height/2)];
   },'data:'+image+';base64,'+data.toString('base64'));
   assert.deepEqual(pixels[0],rgba,fmt+' '+bg);
   assert.equal(pixels[1][3],255,'The board stays opaque');
   if(fmt==='svg')assert(data.toString().includes('&quot;bg&quot;:&quot;white&quot;'));
   assert.deepEqual(await draft(),whiteDraft);await background('white');
  }
  console.log('OK SVG and PNG pixels for all three backgrounds, project and canvas unchanged');
  await click('[data-set="bg"][data-val="blue"]');await background(2);
  await click('[data-set="ed"][data-val="3"]');await background(3);
  await click('#addBoard');await shot('add');await press('Escape');
  const original=await draft();
  await tap([5.5,3]);await press('r');
  assert((await draft()).boards.every(m=>m.rot===1&&!m.connectors));
  await act('undo');assert.deepEqual(await draft(),original);
  await drag([5.5,3],[6.5,4]);
  let d=await draft();
  const byRef=(doc,ref)=>doc.items.find(p=>p.ref===ref);
  assert.equal(d.boards.length,3);
  assert.deepEqual(byRef(d,'W1').a,[-3,2]);assert.deepEqual(byRef(d,'W1').b,[1,2]);
  assert.deepEqual(byRef(d,'W4').via,[[1,4.4],[2,5.4]]);
  assert.deepEqual(byRef(d,'U1').a,[5,8]);await shot('moved');
  await act('undo');assert.equal((await draft()).version,1);
  await tap([-4,4]);await click('[data-release="1"]');
  d=await draft();assert.deepEqual(byRef(d,'W1').a,[-8,1]);assert.deepEqual(byRef(d,'W1').b,[0,1]);
  assert.equal(d.joints.length,1);
  await shot('detached');
  await click('[data-dock="left"]');assert.deepEqual(byRef(await draft(),'W1').a,[-4,1]);
  // Keyboard, toolbar and inspector all rotate the complete assembly.
  const angle=n=>click('[data-set=boardRot][data-val="'+n+'"]');
  const connectors=()=>click('[data-set=connectors]');
  await selectModule(1);assert.equal(await page.locator('.couplers').count(),0);
  await connectors();const before=await draft();
  assert(before.boards.every(m=>m.connectors));
  await press('r');const turned=await draft();
  assert(turned.boards.every(m=>m.rot===1));
  assert.deepEqual(turned.joints,before.joints);
  assert.equal(await page.locator('.couplers b').first().innerText(),'→ ↑');
  const voltage=page.locator('#drawing text').filter({hasText:'9VDC'}).first();
  assert.equal(await voltage.getAttribute('text-anchor'),'middle');
  const rectangle=await voltage.boundingBox(),frame=await page.locator('#sheet').boundingBox();
  assert(rectangle.x+rectangle.width<frame.x+frame.width);
  await shot('rotated');
  await act('undo');assert.deepEqual(await draft(),before);
  await act('redo');assert.deepEqual(await draft(),turned);
  await selectModule(1);await angle(3);
  assert((await draft()).boards.every(m=>m.rot===3));
  await act('rotate');assert.deepEqual(await draft(),before);
  await load(4);await tap([9,9]);const still=await draft();
  await press('r');const horizontal=await draft();
  assert.deepEqual(horizontal.boards[1],still.boards[1]);
  assert.deepEqual(horizontal.items[1].b,still.items[1].b);
  assert.equal(horizontal.boards[0].rot,1);await shot('uno-rotated');
  const turnedFile=await saved(async()=>{await act('export');await page.selectOption('#fmt','svg');await click('#exportNow')});
  await act('undo');assert.deepEqual(await draft(),still);
  await page.setInputFiles('#import',turnedFile);
  await page.waitForFunction(()=>JSON.parse(localStorage.getItem('breadboard-studio.project.v1')).boards[0].rot===1);
  assert.deepEqual(await draft(),horizontal);
  const a5=[horizontal.boards[0].x+2,horizontal.boards[0].y+1];
  await click('[data-mode="xray"]');await act('wire');await tap(a5);await tap([27.5,20]);
  assert.deepEqual((await draft()).items.at(-1).a,a5);
  assert.equal(await page.locator('#drawing [data-board="1"] [fill="#ffab27"]').count(),3);
  await click('[data-mode="board"]');
  console.log('OK board rotations, undo and redo, rotated SVG round trip and stationary opposite board');
  await load(4);await shot('uno');
  d=await draft();assert.equal(d.boards[0].kind,'uno');assert.deepEqual(d.items[1].a,[20,11.4]);
  // A burst of events ending before the next paint must commit the last
  // coordinates once. A pending move followed by cancellation must not commit.
  async function quickDrag(end){
   await page.evaluate(()=>window.addEventListener('pointerdown',e=>window.testId=e.pointerId,{once:true}));
   await page.mouse.move(...await pos([9,9]));await page.mouse.down();
   await page.evaluate(end=>{
    const mat=document.querySelector('#sheet').getScreenCTM();
    const send=(type,n)=>{
     const pt=new DOMPoint(9+n/8,9+n/16).matrixTransform(mat);
     window.dispatchEvent(new PointerEvent(type,{pointerId:testId,clientX:pt.x,clientY:pt.y}));
    };
    for(let n=1;n<=16;n++)send('pointermove',n);
    send(end,16);
   },end);
   await page.mouse.up();
   await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))));
  }
  await quickDrag('pointerup');
  assert.deepEqual((await draft()).items[1].a,[22,12.4]);
  await act('undo');assert.deepEqual(await draft(),d);
  await quickDrag('pointercancel');assert.deepEqual(await draft(),d);
  await click('[data-mode="xray"]');
  const lit=()=>page.locator('#drawing [data-board="1"] [fill="#ffab27"]').count();
  assert.equal(await lit(),2);
  await act('wire');await tap([1,25]);await tap([27.5,20]);
  assert.equal(await lit(),3);
  assert.deepEqual((await draft()).items.at(-1).a,[1,25]);
  await act('select');await drag([9,9],[10,10.5]);
  d=await draft();assert.deepEqual(d.items[1].a,[21,12.9]);assert.deepEqual(d.items[1].b,[27.5,13]);
  assert.deepEqual(d.items.at(-1).a,[2,26.5]);assert.deepEqual(d.items.at(-1).b,[27.5,20]);
  assert.equal(d.boards[1].x,26);
  assert.equal(await lit(),3);
  await act('undo');await act('undo');assert.equal(await lit(),2);
  await click('[data-mode="board"]');await page.reload();await shot('uno-after');
  for(const mode of ['xray','parts','board'])await click('[data-mode="'+mode+'"]');
  const svg=await saved(async()=>{await act('export');await click('#exportNow')});
  const content=fs.readFileSync(svg,'utf8');assert(content.includes('ATmega328P'));assert(!/data-board=|NaN|undefined/.test(content));
  const png=await saved(async()=>{await act('export');await page.selectOption('#fmt','png');await page.selectOption('#res','30');await click('#exportNow')});
  assert(fs.statSync(png).size>15000);
  await load(5);await shot('external');
  await drag([18,11.7],[17,13.2]);d=await draft();
  assert(Math.abs(d.items[1].body[0]+1)<.1);assert.deepEqual(d.items[1].a,[11.5,8]);assert.deepEqual(d.items[1].b,[24.5,8]);
  await page.fill('[data-field=value]','至外接|感应线圈');await press('Enter');
  await drag([24.5,8],[25.5,9]);d=await draft();assert.deepEqual(d.items[1].b,[25.5,9]);
  await drag([29,15],[31,15]);d=await draft();assert.deepEqual(d.items[1].b,[27.5,9]);
  assert.deepEqual(d.items[0].a,[12.5,4]);assert.deepEqual(d.items[0].b,[25.5,4]);
  await shot('external-moved');
  await tap([9.5,6]);
  await drag([9.5,8],[26.5,10]);assert.deepEqual((await draft()).items[2].b,[9.5,8]);
  await page.setInputFiles('#import',svg);await page.waitForFunction(()=>document.querySelector('#drawing [data-board="1"]')?.textContent.includes('ATmega328P'));
  assert.equal((await draft()).boards[0].kind,'uno');
  await add('mini',true);await act('rotate');
  await click('[data-kind=chip]');await tap([7,9]);
  assert.equal((await draft()).items[0].rot,1);await shot('chip-horizontal');
  await add('mini',true);await add('half');
  assert.match(await page.locator('.assembly').innerText(),/54.3 × 84 mm/);
  await connectors();await selectModule(1);await connectors();
  assert.equal(await page.locator('[data-dock]').count(),0);
  assert.match(await page.locator('.assembly').innerText(),/长度不同/);
  await connectors();await click('[data-dock="left"]');d=await draft();
  assert.equal(d.joints.length,3);assert.equal(d.boards[0].x,4);
  await shot('staggered');await press('r');
  assert((await draft()).boards.every(m=>m.rot===1));
  await add('mini',true);await add('mini');await angle(2);
  assert.equal(await page.locator('[data-dock]:enabled').count(),4);
  await click('[data-dock="right"]');assert.equal((await draft()).joints.length,1);
  await shot('flat');await connectors();await selectModule(1);await connectors();
  const one=await draft();
  assert(!one.boards[0].connectors&&one.boards[1].connectors);
  await click('[data-release="2"]');await connectors();
  assert.equal(await page.locator('[data-dock]').count(),0);
  assert.match(await page.locator('.assembly').innerText(),/卡扣方向/);
  await selectModule(2);
  await drag([21,9],[19.45,9]);assert.equal((await draft()).joints.length,0);
  await shot('incompatible');
  await angle(0);await click('[data-dock="right"]');await shot('mated');
  assert.equal((await draft()).joints.length,1);
  await press('r');await page.reload();d=await draft();
  assert(d.boards.every(m=>m.connectors&&m.rot===1));
  assert.equal(d.joints.length,1);
  console.log('OK rotated chip placement, optional connectors, length and gender constraints on snap and panel');
  await add('mini',true);await add('mini');
  assert.equal((await draft()).boards.length,2);
  await drag([25,9],[21.42,9]);d=await draft();assert.equal(d.joints.length,1);assert.equal(d.boards[1].x,14);
  await drag([7,6],[8,7]);d=await draft();assert.equal(d.boards[1].x,15);assert.equal(d.boards[0].x,1);
  await click('[data-kind=resistor]');await tap([9.5,9]);
  await drag([13.5,9],[16.5,9]);d=await draft();
  assert.equal(d.items.length,1);
  assert.deepEqual(d.items[0].b,[16.5,9]);
  await tap([8,4]);await click('[data-release="2"]');assert.equal((await draft()).joints.length,1);
  await tap([14.8,9]);await press('Delete');
  assert.equal((await draft()).items.length,0);
  await tap([8,4]);await click('[data-release="2"]');
  assert.equal((await draft()).joints.length,0);
  await click('[data-dock="bottom"]');d=await draft();
  assert.equal(d.boards[0].y,d.boards[1].y+18);
  // Two complete boards meet rail to rail. Sample the rendered export,
  // including the two stripes nearest the channel, after a turn as well.
  await add('half',true);await add('half');await click('[data-dock="right"]');
  assert.equal((await draft()).joints.length,5);
  for(const n of [0,1]){
   if(n)await press('r');
   await shot('paired-'+n);
   const file=await saved(async()=>{await act('export');await page.selectOption('#fmt','svg');await click('#exportNow')});
   const pixels=await page.evaluate(async data=>{
    const image=new Image();image.src='data:image/svg+xml;base64,'+data;await image.decode();
    const c=document.createElement('canvas');c.width=image.width;c.height=image.height;
    const ctx=c.getContext('2d');ctx.drawImage(image,0,0);
    const sheet=document.querySelector('#sheet'),v=sheet.viewBox.baseVal;
    return [3,5].flatMap(id=>{
     const group=document.querySelector('#drawing [data-board="'+id+'"]');
     const transform=sheet.getScreenCTM().inverse().multiply(group.getScreenCTM());
     const first=Number(group.querySelector('use').getAttribute('x'));
     return [first-.63,first+1.63].flatMap(x=>[3,8.25,15].map(y=>{
      const at=new DOMPoint(x,y).matrixTransform(transform);
      return [...ctx.getImageData((at.x-v.x)*c.width/v.width,(at.y-v.y)*c.height/v.height,1,1).data];
     }));
    });
   },fs.readFileSync(file,'base64'));
   pixels.forEach((p,i)=>assert.deepEqual(p,Math.floor(i/3)%2?[129,212,245,255]:[246,115,191,255]));
  }
  await add('half',true);await add('full');await selectModule(6);
  await page.selectOption('[data-field=dock]','2');await click('[data-dock="bottom"]');
  assert.equal((await draft()).joints.length,5);
  const columns=async id=>page.locator('#drawing [data-board="'+id+'"] use').evaluateAll(holes=>
   [holes[0],holes.at(-1)].map(el=>el.getBoundingClientRect().x));
  const upper=await columns(2),lower=await columns(6);
  upper.forEach((x,i)=>assert(Math.abs(x-lower[i])<.01));
  await shot('stacked-rails');
  console.log('OK four adjacent power stripes in SVG and mixed BB400/BB830 end alignment');
  // Independent power leads have a draggable pin, symbol and caption.
  await load(1);await load(0);
  assert.equal((await draft()).items.length,0);
  assert.equal(await page.locator('[data-set=power],[data-field=voltage],[data-set=supply]').count(),0);
  const power=()=>click('#tiles [data-kind=power]');
  const lead=async i=>(await draft()).items[i];
  const direction=a=>click('[data-set=powerDirection][data-val="'+a+'"]');
  const lengthField='[data-field=powerLength]';
  const length=async n=>{await page.fill(lengthField,String(n));await press('Enter')};
  const autoLength=()=>click('[data-set=powerLength][data-val=auto]');
  await power();await direction(315);await length(4.5);await tap([4,8]);
  const angled=await lead(0);assert.equal(angled.rot,3);
  assert(Math.abs(Math.hypot(...angled.body)-4.5)<.001&&angled.body[0]===angled.body[1]);
  await direction(45);assert.equal(await page.inputValue(lengthField),'4.5');
  assert.deepEqual((await lead(0)).a,[4,8]);
  await length(3);assert.equal(await page.inputValue(lengthField),'3');
  await autoLength();assert.equal(await page.inputValue(lengthField),'2.43');
  assert.equal((await lead(0)).tilt,45);assert.equal((await lead(0)).body,undefined);
  await click('[data-set=ed][data-val="2"]');assert.equal(await page.inputValue(lengthField),'2');
  await press('r');assert.equal(await page.locator('[data-set=powerDirection][aria-pressed=true]').getAttribute('data-val'),'135');
  const diagonal=await lead(0);
  await act('export');const diagonalFile=await saved(()=>click('#exportNow'));
  await load(0);await page.setInputFiles('#import',diagonalFile);
  await page.waitForFunction(()=>document.querySelector('#drawing [data-frame]'));
  assert.deepEqual(await lead(0),diagonal);
  await drag([5.414,9.414],[6.5,10]);
  const custom=await lead(0);assert.equal(custom.tilt,undefined);assert(custom.body);
  await autoLength();const restored=await lead(0);
  assert.equal(restored.body,undefined);
  assert(Math.abs((restored.rot*90+restored.tilt)*Math.PI/180-Math.atan2(custom.body[0],-custom.body[1]))<.001);
  await power();assert.equal(await page.inputValue(lengthField),'4.5');
  await direction('auto');await autoLength();await press('Escape');
  await load(1);await load(0);
  console.log('OK direction presets, numeric pitch, automatic length, rotation, SVG and custom angle reset');
  await power();await tap([-4,0]);const positive=await lead(0);
  assert.deepEqual([positive.type,positive.polarity,positive.value,positive.a],['power','+','9VDC',[-4,0]]);
  await page.fill('[data-field=value]','5V');await press('Enter');
  await drag([-4,-2.43],[-7.5,-1.7]);
  const swung=await lead(0);assert.deepEqual(swung.a,[-4,0]);
  assert(Math.abs(swung.body[0]+3.5)<.08);assert.equal(swung.value,'5V');
  await drag([-4,0],[-4,2]);
  const repinned=await lead(0);
  assert.deepEqual(repinned.a,[-4,2]);assert.deepEqual(repinned.body,[swung.body[0],swung.body[1]-2].map(x=>+x.toFixed(3)));
  const labelBox=await page.locator('#drawing [data-label] text').boundingBox();
  const lx=labelBox.x+labelBox.width/2,ly=labelBox.y+labelBox.height/2;
  await page.mouse.move(lx,ly);await page.mouse.down();
  await page.mouse.move(lx,ly+48,{steps:5});await page.mouse.up();
  assert((await lead(0)).offset);
  await act('resetlabel');
  await power();await tap([15,0]);
  assert.deepEqual([(await lead(1)).polarity,(await lead(1)).value],['-','']);
  await click('[data-set=polarity][data-val="+"]');assert.equal((await lead(1)).value,'9VDC');
  await click('[data-set=polarity][data-val="-"]');assert.equal((await lead(0)).value,'5V');
  await drag([15,-1.2],[15,2.8]);assert.deepEqual((await lead(1)).a,[15,4]);
  await press('r');assert.equal((await lead(1)).rot,1);await shot('power');
  await act('copy');assert.equal((await lead(2)).polarity,'-');
  await press('Delete');assert.equal((await draft()).items.length,2);
  await act('undo');assert.equal((await draft()).items.length,3);await act('redo');
  await power();await click('[data-set=powerMode][data-val="-"]');await tap([19,8]);
  assert.equal((await lead(2)).free,true);assert.equal((await lead(2)).polarity,'-');
  await drag([19,8],[8,8]);assert.deepEqual((await lead(2)).a,[8,8]);
  assert.equal((await lead(2)).free,false);
  await page.keyboard.down('Alt');await drag([8,8],[7,8]);await page.keyboard.up('Alt');
  assert.equal((await lead(2)).free,true);
  await press('3');assert.equal(await page.locator('#drawing [data-part]').count(),0);
  await power();assert.equal((await draft()).view,'board');
  await click('[data-set=powerMode][data-val="auto"]');await press('Escape');
  const powered=await draft();
  await act('export');const powerFile=await saved(()=>click('#exportNow'));
  await load(1);await page.setInputFiles('#import',powerFile);
  await page.waitForFunction(()=>document.querySelectorAll('#drawing [data-part]').length===3);
  assert.deepEqual((await draft()).items,powered.items);
  await act('bom');assert((await page.locator('dialog').innerText()).includes('正极 5V'));await press('Escape');
  await load(4);
  const tile=await page.locator('#tiles [data-kind=power]').boundingBox();
  await page.mouse.move(tile.x+tile.width/2,tile.y+tile.height/2);await page.mouse.down();
  await page.mouse.move(...await pos([1,16]),{steps:9});await page.mouse.up();
  const ground=(await draft()).items.at(-1);
  assert.deepEqual([ground.type,ground.polarity,ground.a],['power','-',[1,16]]);
  await power();await tap([1,15]);assert.equal((await draft()).items.at(-1).value,'5V');
  console.log('OK independent power leads, drag targets, polarity, loose ends, Alt, Arduino, CSV data and SVG round trip');
  await add('half',true);assert.equal(await page.locator('#drawing use').count(),400);
  await tap([10.5,10]);await click('[data-release="2"]');
  await shot('half');await selectModule(1);await add('rail');
  await shot('rails');await add('full',true);
  assert.equal(await page.locator('#drawing use').count(),830);
  await page.locator('#language').selectOption('en');
  await load(4);await tap([9,10]);await shot('english');
  await page.locator('#language').selectOption('zh-TW');
  await page.setViewportSize({width:390,height:825});await background(3);await shot('mobile');
  await act('export');await click('[data-export-bg=clear]');await shot('mobile-preview');await press('Escape');
  await act('library');await click('#addBoard');await shot('mobile-add');
  await click('dialog [data-module=mini]');await act('settings');await shot('mobile-settings');
  assert.equal((await draft()).boards.length,3);assert.deepEqual(errors,[]);
  await act('new');await shot('books-mobile');
  assert.equal(await page.locator('dialog [data-example]').count(),4);
  assert(await page.locator('dialog').evaluate(el=>el.scrollWidth<=el.clientWidth));
  await click('[data-example=amplifier]');
  assert.equal(await page.locator('#name').innerText(),'雙級音訊放大器');
  await page.setViewportSize({width:1440,height:920});await page.selectOption('#language','zh-CN');
  for(const [id,name,ed] of [['delay','可调延时灯',3],['light-sound','光控变调器',2],['amplifier','双级音频放大器',3],['dice','电子双骰子',3]]){
   await act('new');await shot('books');
   await click('[data-example="'+id+'"]');
   const original=await draft();
   assert.equal(original.title,name);assert.equal(original.ed,ed);
   await shot(id);await click('[data-set=ed][data-val="'+(5-ed)+'"]');
   assert.deepEqual((await draft()).items,original.items);
   await act('undo');
   for(const view of ['xray','parts','board']){
    await click('[data-mode="'+view+'"]');await shot(id+'-'+view);
   }
   if(id==='light-sound'){
    await tap([5.5,14]);await shot('phototransistor');
    assert.equal(await page.locator('[data-field=value]').inputValue(),'PT334-6C');
    const sensor=async()=>(await draft()).items.find(p=>p.type==='phototransistor');
    const before=await sensor();await act('flip');assert.deepEqual((await sensor()).b,before.a);
    await act('undo');assert.deepEqual(await sensor(),before);
   }
   if(id==='amplifier'){
    await tap([9,18]);
    const volume=page.locator('[data-field=value]');
    assert.equal(await volume.inputValue(),'10K');
    await volume.fill('20K');await press('Enter');
    assert.equal((await draft()).items.find(p=>p.ref==='VR1').value,'20K');
    await act('undo');assert.deepEqual(await draft(),original);
    await press('Escape');
   }
   const file=await saved(async()=>{await act('export');await click('#exportNow')});
   await load(0);await page.setInputFiles('#import',file);
   await page.waitForFunction(n=>document.getElementById('name').innerText===n,name);
   assert.deepEqual(await draft(),original);
  }
  const last=await draft();
  for(const [id,title] of [['delay','Adjustable delay light'],['light-sound','Light-controlled tone'],['amplifier','Two-stage audio amplifier']]){
   const link=new URL(url);link.searchParams.set('example',id);link.searchParams.set('lang','en');
   await page.goto(link.href);assert.equal(await page.locator('#name').innerText(),title);
   await click('[data-mode=parts]');await page.reload();
   assert.equal(await page.getAttribute('[data-mode=board]','aria-pressed'),'true');
   assert.equal(await page.locator('#name').innerText(),title);
   assert.deepEqual(await draft(),last,'Direct example link must preserve the main draft');
   await page.setViewportSize({width:360,height:720});await act('new');await shot('books-en');
   assert(await page.locator('dialog').evaluate(el=>el.scrollWidth<=el.clientWidth));
   await press('Escape');await page.setViewportSize({width:1440,height:920});
  }
  assert.deepEqual(errors,[]);
  console.log('OK book experiments, both styles, three views, sensor polarity, trimmer editing, SVG round-trip, localized links and draft isolation');
  console.log('OK in Chrome: board drag, release, join, blocked spans, external callout, Uno wires, SVG and PNG, templates and mobile');
 }catch(e){
  await shot('failure');
  const d=await draft();console.log(JSON.stringify({boards:d?.boards,joints:d?.joints,items:d?.items.slice(-3)}));
  throw e;
 }finally{await browser.close()}
}
test().catch(err=>{console.error(err);process.exitCode=1});
