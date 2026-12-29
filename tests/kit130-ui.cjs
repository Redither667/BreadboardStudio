// Browser tests for books, rail continuity, direct connections, selections,
// clipboard transfer and screen-space invariants across history operations.
const {chromium}=require('playwright');
const assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const {pathToFileURL}=require('node:url');
const url=new URL(process.argv[2]||process.env.BOARD_URL||pathToFileURL(path.resolve(__dirname,'../docs/index.html')));
url.searchParams.set('library','130');url.searchParams.set('lang','zh-CN');
const output=fs.mkdtempSync(path.join(os.tmpdir(),'board-130-ui-'));
async function run(){
 console.log('Output in',output);
 const browser=await chromium.launch({channel:'chrome',headless:true,chromiumSandbox:true});
 const page=await browser.newPage({locale:'zh-CN',viewport:{width:1500,height:920}});
 const errors=[];
 page.on('pageerror',e=>{errors.push(e.message);console.error(e)});
 page.setDefaultTimeout(5000);
 const $=s=>page.locator(s).first(),click=s=>$(s).click(),cmd=k=>click('[data-cmd="'+k+'"]');
 const shot=async name=>{await page.mouse.move(6,6);await page.screenshot({path:path.join(output,name+'.png')})};
 const prop=(key,v)=>$('[data-field="'+key+'"]').selectOption(String(v));
 const opt=(key,v)=>click('[data-set="'+key+'"][data-val="'+v+'"]');
 const tile=(k,v)=>click('#tiles [data-kind="'+k+'"]'+(v?'[data-model="'+v+'"]':''));
 const press=k=>page.keyboard.press(k);
 const draft=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('breadboard-studio.project.v1')));
 const last=async()=>(await draft()).items.at(-1);
 const pos=at=>$('#sheet').evaluate((el,[x,y])=>{
  const p=new DOMPoint(x,y).matrixTransform(el.getScreenCTM());return [p.x,p.y];
 },at);
 const tap=async at=>page.mouse.click(...await pos(at));
 const drag=async(a,b)=>{
  const from=await pos(a),to=await pos(b);
  await page.mouse.move(...from);await page.mouse.down();await page.mouse.move(...to,{steps:6});await page.mouse.up();
 };
 const fresh=async(key,mode='auto')=>{
  await click('#addBoard');await page.selectOption('#newRails',mode);await page.check('#freshBoard');
  await click('dialog [data-module="'+key+'"]');
 };
 const blank=async()=>{await cmd('new');await click('[data-template="0"]')};
 const checkCamera=async cmdName=>{
  const before=await Promise.all([[0,0],[1,0],[10,12]].map(pos));await cmd(cmdName);
  const after=await Promise.all([[0,0],[1,0],[10,12]].map(pos));
  before.forEach((q,i)=>assert(Math.hypot(q[0]-after[i][0],q[1]-after[i][1])<.06,cmdName+' camera changed'));
 };
 const nativeCopy=()=>page.evaluate(()=>{
  const data=new DataTransfer();
  document.body.dispatchEvent(new ClipboardEvent('copy',{clipboardData:data,bubbles:true,cancelable:true}));
  return data.getData('text/plain');
 });
 const nativePaste=(text,target='body')=>page.evaluate(([text,target])=>{
  const data=new DataTransfer();data.setData('text/plain',text);
  return document.querySelector(target).dispatchEvent(new ClipboardEvent('paste',{clipboardData:data,bubbles:true,cancelable:true}));
 },[text,target]);
 try{
  // Keep toolbar tests isolated from the host computer's clipboard.
  await page.addInitScript(()=>Object.defineProperty(navigator,'clipboard',{value:{writeText:async t=>{window.lastClip=t}}}));
  await page.goto(url.href);assert.equal(await $('#category').inputValue(),'130');
  await click('#addBoard');await shot('cards');
  const ink=':is([stroke="#f673bf"],[stroke="#81d4f5"],[stroke="#ed6977"],[stroke="#6da5e3"])';
  const stripes=root=>page.locator(root+' '+ink).count();
  const counts=()=>page.locator('#drawing [data-board]').evaluateAll((boards,ink)=>
   boards.map(g=>g.querySelectorAll(ink).length),ink);
  for(const key of ['syb120','syb130'])assert.equal(await stripes('dialog [data-module="'+key+'"]'),0);
  assert(await stripes('dialog [data-module="full"]')>0);
  assert.equal(await $('dialog [data-module="syb130"] .rail-spec').textContent(),'20 + 15 + 20');
  await page.selectOption('#newRails','split');
  assert.equal(await $('dialog [data-module="full"] .rail-spec').textContent(),'25 + 25');
  await click('dialog [data-cmd=dismiss]');
  // An appearance-only change must leave a single-board drawing in place.
  await blank();await opt('ed',2);
  const initial=await pos([0,0]);
  assert.equal(await stripes('#drawing'),4);
  await tap([-4,4]);await prop('marks','off');
  assert.equal(await stripes('#drawing'),2);
  assert.equal((await draft()).version,1);assert.deepEqual(await pos([0,0]),initial);
  await tap([5.5,3]);assert.equal(await $('[data-field=marks]').inputValue(),'');
  await prop('marks','auto');assert.equal(await stripes('#drawing'),4);
  await opt('rails',1);assert.equal(await stripes('#drawing'),0);
  await prop('marks','on');assert.equal(await stripes('#drawing'),2);
  await opt('rails',2);

  // A new board starts from its own rail type even after an explicit choice.
  await fresh('half');
  assert.deepEqual(await counts(),[0,2,2]);
  await prop('module',2);await prop('marks','off');
  assert.deepEqual(await counts(),[0,0,2]);
  await checkCamera('undo');assert.deepEqual(await counts(),[0,2,2]);
  await checkCamera('redo');assert.deepEqual(await counts(),[0,0,2]);
  await click('#addBoard');await click('dialog [data-module="single"]');
  assert.deepEqual(await counts(),[0,0,2,0]);
  await prop('marks','on');await opt('ed',3);
  assert.deepEqual(await counts(),[0,0,2,2]);
  await prop('module',1);assert.equal(await $('[data-field=marks]').inputValue(),'');
  await shot('independent-rail-stripes');
  await nativePaste(await nativeCopy());assert.deepEqual(await counts(),[0,0,2,2,0,0,2]);
  await prop('marks','off');assert.deepEqual(await counts(),[0,0,2,2,0,0,0]);
  await prop('marks','auto');assert.deepEqual(await counts(),[0,0,2,2,0,2,2]);
  await page.reload();assert.deepEqual(await counts(),[0,0,2,2,0,2,2]);
  const exporting=page.waitForEvent('download');
  await cmd('export');await page.selectOption('#fmt','svg');await click('#exportNow');
  const railSvg=fs.readFileSync(await (await exporting).path());
  assert.equal((railSvg.toString().match(/stroke="#(f673bf|81d4f5)"/g)||[]).length,8);
  await fresh('mini');assert.equal(await page.locator('[data-field=marks]').count(),0);
  await page.setInputFiles('#import',{name:'rails.svg',mimeType:'image/svg+xml',buffer:railSvg});
  await page.waitForFunction(()=>document.querySelectorAll('#drawing [data-board]').length===7);
  assert.deepEqual(await counts(),[0,0,2,2,0,2,2]);
  console.log('OK local and grouped rail stripes, board defaults, history, clipboard, reload and editable SVG');
  await fresh('syb130','continuous');assert.equal((await draft()).boards[0].cuts,undefined);
  for(const key of ['syb120','full']){
   await fresh(key,'split');
   const rails=(await draft()).boards.filter(m=>m.kind!=='core');
   assert.equal(rails.length,key==='full'?2:1);
   for(const m of rails)assert.deepEqual(m.cuts,[[5],[5]]);
   await opt('railMode','continuous');assert((await draft()).boards.every(m=>!m.cuts));
   if(key==='full'){
    await prop('module',2);await opt('railMode','split');
    const d=await draft();assert(d.boards[1].cuts&&!d.boards[2].cuts);
   }
  }
  await fresh('syb130');
  assert.deepEqual((await draft()).boards[0].cuts,[[4,7],[4,7]]);
  assert.equal(await stripes('#drawing'),0);
  await prop('marks','on');assert.equal(await stripes('#drawing'),6);
  await prop('marks','auto');assert.equal(await stripes('#drawing'),0);
  console.log('OK SYB preview and canvas stripes hidden by default, optional segmented stripes preserved');
  await shot('syb');await opt('railGap',5);
  assert.deepEqual((await draft()).boards[0].cuts,[[4,5,7],[4,5,7]]);
  await opt('railGap',5);
  const syb=(n,row)=>[4.417+n-1,1.358+row];
  await cmd('wire');await tap(syb(1,0));await tap(syb(1,2));await click('[data-mode=xray]');
  const active='#drawing [data-board="1"] [stroke="#ff9c15"]';
  assert.equal(await page.locator(active).count(),2);
  const railSize=()=>page.locator(active).evaluateAll(nodes=>Math.max(...nodes.map(n=>n.getTotalLength())));
  assert.equal(await railSize(),22);
  await cmd('select');await prop('module',1);await opt('railMode','continuous');
  assert.equal(await railSize(),64);
  await opt('railMode','split');await opt('boardRot',0);await opt('boardRot',3);
  assert.equal(await railSize(),22);
  await click('[data-mode=board]');
  await tile('relay4100');await tap(syb(8,7.5));assert.equal((await last()).type,'relay4100');
  assert.equal(await page.locator('.pinlist span').count(),6);
  await tile('chip','4017');await tap(syb(19,7.5));assert.equal((await last()).count,16);
  assert.equal(await page.locator('.pinlist span').count(),16);
  await tile('transistor','9013');await tap(syb(28,4));await opt('baseOffset',-1);
  const transistor=await last();
  assert.equal(transistor.baseOffset,-1);
  const holes=()=>page.locator('.pinlist b').allTextContents();
  const names=async()=> (await page.locator('.pinlist span').allTextContents()).join('');
  const beforePins=await holes();
  for(const [model,order] of [['P2N2222A','CBE'],['PN2222A','EBC'],['2SC1815','ECB'],['BC557','CBE']]){
   await prop('preset',model);assert.equal(await names(),order);
   assert.deepEqual(await holes(),beforePins);
  }
  await prop('preset','9013');
  for(const order of ['EBC','BEC','CEB','BCE','ECB','CBE']){
   await prop('pinOrder',order);assert.equal(await names(),order);
   assert.equal((await last()).pinOrder,order);assert.deepEqual(await holes(),beforePins);
  }
  await shot('pin-order');await prop('pinOrder','auto');
  assert.equal(await names(),'EBC');assert.deepEqual(await last(),transistor);
  console.log('OK package pin order, six overrides, automatic restore and stable holes');
  // The E and C holes share a row. B is one pitch below their midpoint.
  const shell=$('#drawing [data-part="'+transistor.id+'"]:not([data-label]) > g > g:last-child');
  for(const ed of [2,3]){
   await opt('ed',ed);
   const [x,y]=transistor.a,[left,row]=await pos([x,y]),pitch=(await pos([x+1,y]))[0]-left;
   const outline=()=>shell.evaluate(el=>el.getBoundingClientRect().toJSON());
   const b=await outline();
   if(ed===2){
    assert(Math.abs((b.x+b.width/2-left)/pitch-1)<.04);
    assert(Math.abs((b.y-row)/pitch+.67)<.05);
    assert(Math.abs((b.y+b.height-row)/pitch-.83)<.05);
   }
   await opt('scope','body');await drag([x+1,y-.25],[x+3,y-.25]);
   assert((await last()).body);
   await cmd('resetbody');assert.deepEqual(await last(),transistor);
   assert.deepEqual(await outline(),b);
   await cmd('side');await cmd('resetbody');assert.deepEqual(await last(),transistor);
   assert.deepEqual(await outline(),b);
  }
  console.log('OK transistor with recessed base, alignment after moving the body and after flipping it');
  {
   const [x,y]=transistor.a;
   const h=(dx,dy=0)=>[x+dx,y+dy].map(v=>Math.round(v*1000)/1000);
   const buttons=page.locator('[data-set=baseOffset]');
   const activeOffset=()=>page.locator('[data-set=baseOffset][aria-pressed=true]').evaluateAll(els=>els.map(el=>+el.dataset.val));
   const handles=page.locator('#feedback [data-handle^=pin]');
   assert.equal(await handles.count(),3);
   for(const [i,letter] of ['E','B','C'].entries()){
    await handles.nth(i).hover();
    assert((await $('#position').textContent()).startsWith(letter+' · '));
   }
   assert.deepEqual(await activeOffset(),[-1]);
   let at=h(1,1);
   for(const value of [0,1,-2,-1]){
    const end=h(1,-value);
    await drag(at,end);at=end;
    assert.deepEqual(await activeOffset(),[value]);
    assert.equal((await last()).baseOffset,value);
    assert.deepEqual((await last()).a,transistor.a);
   }
   // Off the bisector leaves all four presets unselected. A preset moves B only.
   await drag(at,h(3,1));
   assert.deepEqual(await activeOffset(),[]);
   assert.deepEqual((await last()).legs,[h(3,1),h(2)]);
   await opt('baseOffset',-2);
   assert.deepEqual(await last(),{...transistor,baseOffset:-2});
   await opt('baseOffset',-1);
   await drag(h(2),h(3));
   assert.equal(await buttons.count(),0);
   assert.deepEqual((await last()).legs,[at,h(3)]);
   await drag(h(0),h(-1));
   const free=await last();
   assert.deepEqual(free.a,h(-1));
   assert.deepEqual(free.legs,[at,h(3)]);
   assert.equal(await buttons.count(),0); // centered B, but E–C span four pitches
   assert.equal(free.baseOffset,undefined);
   await drag(at,h(3));assert.deepEqual(await last(),free);
   await checkCamera('undo');assert.deepEqual((await last()).a,h(0));
   await checkCamera('redo');assert.deepEqual(await last(),free);
   await drag(h(-1),h(0));await drag(h(3),h(2));
   assert.deepEqual(await last(),transistor);
   assert.deepEqual(await activeOffset(),[-1]);
   // Reconnecting a pin must not move a hand-positioned body. Reset uses
   // the current geometry and never restores old sockets.
   await opt('scope','body');await drag(h(1,-.25),h(3,-.25));
   const outline=()=>shell.evaluate(el=>el.getBoundingClientRect().toJSON());
   const before=await outline();assert((await last()).body);
   await drag(h(2),h(4,1));
   const after=await outline();
   for(const key of ['x','y','width','height'])assert(Math.abs(before[key]-after[key])<.05);
   await cmd('resetbody');
   const spread=await last();
   assert(!spread.body);assert.deepEqual(spread.legs,[at,h(4,1)]);
   await opt('scope','all');
   await shot('transistor-pins');
   const shape=p=>p.legs.map(pt=>pt.map((v,i)=>Math.round((v-p.a[i])*1000)));
   await press('r');assert.deepEqual(shape(await last()),[[-1000,1000],[-1000,4000]]);
   await cmd('undo');assert.deepEqual(await last(),spread);
   await press('ArrowRight');assert.deepEqual((await last()).legs,[h(2,1),h(5,1)]);
   await cmd('undo');assert.deepEqual(await last(),spread);
   const copy=await nativeCopy();await nativePaste(copy);
   const pasted=await last();
   assert.notEqual(pasted.id,spread.id);
   assert.deepEqual(shape(pasted),shape(spread));
   await cmd('undo');assert.deepEqual(await last(),spread);
  }
  console.log('OK E/B/C handles, automatic base offsets, free layout, manual body, undo and paste');
  await tile('aaHolder');await drag(syb(48,11),syb(52,11));await opt('cells',2);
  assert.equal((await last()).value,'3V');await opt('cells',4);
  const holder=await last();
  const holderCenter=[(holder.a[0]+holder.b[0])/2,17.716+2.5+57/5.08];
  await drag(holderCenter,[holderCenter[0],holderCenter[1]+1.25]);assert((await last()).body);
  await page.selectOption('#category','all');
  await tile('battery');await drag(syb(11,12),syb(16,12));
  const battery=await last();
  const checkSize=async(id,w,h)=>{
   const frame=$('#drawing [data-part="'+id+'"] [data-frame]');
   const [width,height]=await frame.evaluate(el=>{
    const b=el.getBoundingClientRect(),sheet=document.querySelector('#sheet'),scale=sheet.getScreenCTM().a;
    const view=sheet.getBoundingClientRect();
    if(b.left<view.left||b.top<view.top||b.bottom>view.bottom||b.right>view.right)throw Error('clipped battery');
    return [b.width/scale*2.54,b.height/scale*2.54];
   });
   assert(Math.abs(width-w)<.02&&Math.abs(height-h)<.02,[width,height,w,h].join());
  };
  for(const ed of [2,3]){
   await opt('ed',ed);
   await checkSize(holder.id,62.3,57);await checkSize(battery.id,26.5,48.5);
  }
  await page.selectOption('#category','130');
  await tile('probe');await tap(syb(58,2));await opt('powerDirection',45);
  await tile('touch');await tap(syb(63,2));
  await tile('led','3mm-green');await drag(syb(31,3),syb(32,3));
  assert.equal((await last()).mm,3);assert.equal((await last()).color,'green');
  await tile('dipswitch');await tap(syb(39,7.5));
  await tile('resistor','470');await drag(syb(28,10),syb(33,10));assert.equal((await last()).value,'470');
  await $('#tiles').evaluate(el=>el.scrollTop=0);await cmd('select');await prop('module',1);await shot('kit');
  await opt('boardRot',0);
  await checkSize(holder.id,57,62.3);await checkSize(battery.id,48.5,26.5);
  await opt('boardRot',3);await checkSize(battery.id,26.5,48.5);
  console.log('OK measured AA holder and 9V outer dimensions against 2.54 mm pitch in both editions and after rotation');
  const d=await draft();await page.reload();assert.deepEqual(await draft(),d);
  await cmd('export');const done=page.waitForEvent('download');await click('#exportNow');
  const file=await (await done).path();
  await blank();await page.setInputFiles('#import',file);
  await page.waitForFunction(()=>JSON.parse(localStorage.getItem('breadboard-studio.project.v1')).boards?.[0].kind==='syb130');
  assert.deepEqual(await draft(),d);
  await page.selectOption('#category','all');
  for(const [name,selector] of [['CD4017','[data-model="4017"]'],['104','[data-model="0.1μF"]'],['MG45','[data-model="MG45"]'],['MB-102','[data-module=full]']]){
   await $('#query').fill(name);assert.equal(await page.locator('#tiles '+selector).count(),1);
  }
  await $('#query').fill('');
  console.log('OK three selectable boards, per-strip breaks, X-ray length, all new component types, saved SVG and search');
  await blank();
  await tile('resistor');await drag([0,2],[4,2]);
  assert.deepEqual((await last()).a,[0,2]);assert.deepEqual((await last()).b,[4,2]);
  await tile('led');await drag([2,4],[1,5]);assert.deepEqual((await last()).b,[1,5]);
  await tile('button');await drag([1,12],[3,12]);assert.equal((await last()).rot,3);
  await cmd('wire');await opt('wireColor','red');
  await tap([0,7]);await page.keyboard.down('Shift');await tap([2,8]);await page.keyboard.up('Shift');await tap([4,7]);
  assert.deepEqual((await last()).via,[[2,8]]);
  await drag([0,9],[4,9]);await tap([0,10]);await tap([4,10]);
  assert((await draft()).items.slice(-3).every(p=>p.type==='wire'&&p.color==='red'));
  assert.equal(await $('#tools [data-cmd=wire]').getAttribute('aria-pressed'),'true');
  await tap([0,15]);await tile('ceramic');await tap([3,16]);
  assert.deepEqual((await last()).a,[0,15]);assert.deepEqual((await last()).b,[3,16]);
  await cmd('select');await tap([2,2]);await page.keyboard.down('Shift');
  await tap([2,8]);await tap([2,9]);await tap([2,9]);await page.keyboard.up('Shift');
  const group=await nativeCopy();assert(group.startsWith('BreadboardStudio/1'));
  assert.equal(JSON.parse(group.split('\n')[1]).data.items.length,2);
  const original=await draft();await page.mouse.move(...await pos([7,2]));
  await nativePaste(group);
  let next=await draft();assert.equal(next.items.length,original.items.length+2);
  assert.deepEqual(next.items.at(-2).a,[7,2]);assert.deepEqual(next.items.at(-2).b,[11,2]);
  assert.deepEqual(next.items.at(-1).via,[[9,8]]);
  assert.equal(new Set(next.items.map(p=>p.ref)).size,next.items.length);
  await shot('group');await checkCamera('undo');assert.deepEqual(await draft(),original);
  await checkCamera('redo');assert.deepEqual(await draft(),next);
  assert.equal(await nativePaste(group,'#query'),true);
  await nativePaste('BreadboardStudio/1\n{"part":true,"data":{}}');assert.deepEqual(await draft(),next);
  await tap([9,2]);await cmd('clipCopy');await cmd('paste');
  assert.equal((await draft()).items.length,next.items.length+1);
  await page.mouse.move(...await pos([1,1]));await press(await page.evaluate(()=>/Mac/.test(navigator.platform))?'Control+c':'Meta+c');
  await press(await page.evaluate(()=>/Mac/.test(navigator.platform))?'Control+v':'Meta+v');
  assert.equal((await draft()).items.length,next.items.length+2);
  console.log('OK direct two-pin placement, rigid buttons, sticky wires, multi-select, copy, paste, editable fields, history');
  // An impossible group must leave the destination exactly as it was.
  await fresh('mini');
  const unchanged=await draft();
  const sparse=JSON.parse(group.split('\n')[1]);
  sparse.data.rows=60;sparse.data.items[1].a[1]=44;
  await nativePaste('BreadboardStudio/1\n'+JSON.stringify(sparse));
  assert.deepEqual(await draft(),unchanged);
  await tile('resistor');await drag([1.5,3],[5.5,3]);
  await click('#addBoard');await click('dialog [data-module=mini]');
  await tile('led');await drag([5.5,8],[19.5,8]);assert.equal((await draft()).items.length,1);
  await cmd('wire');await drag([5.5,8],[19.5,8]);await cmd('select');
  await prop('module',1);await cmd('clipCopy');await cmd('paste');
  next=await draft();assert.equal(next.boards.length,3);assert.equal(next.items.length,3);
  assert.equal(next.items[2].type,'resistor');assert.deepEqual(next.items[2].a,[37.5,3]);
  await cmd('plus');await cmd('hand');await drag([24,7],[26,8]);
  await checkCamera('undo');await checkCamera('redo');
  await fresh('full','split');await cmd('clipCopy');await cmd('paste');
  next=await draft();assert.equal(next.boards.length,6);assert.equal(next.joints.length,4);
  assert.deepEqual(next.boards.at(-1).cuts,[[5],[5]]);
  await checkCamera('undo');await checkCamera('redo');
  await page.reload();assert.deepEqual(await draft(),next);
  await page.selectOption('#category','130');await page.selectOption('#language','en');
  await fresh('syb130');assert.equal(await $('html').getAttribute('lang'),'en');
  const cjk=await page.evaluate(()=>document.body.innerText.match(/[\u3400-\u9fff]+/g)?.filter(x=>!['简体中文','繁體中文'].includes(x))||[]);
  assert.deepEqual(cjk,[]);
  await page.setViewportSize({width:390,height:810});await cmd('settings');await shot('mobile');
  assert(await $('#inspector').evaluate(el=>el.scrollWidth<=el.clientWidth+1));
  assert.deepEqual(errors,[]);
  console.log('OK board copy with local parts, independent bridge, undo/redo camera after zoom and pan, mobile localization');
 }catch(e){await shot('failure');throw e}
 finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1});
