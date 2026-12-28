// Check the stored wire coordinates, not just the pointer or the SVG preview.
const {chromium}=require('playwright');
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {pathToFileURL}=require('node:url');
const src=['locale','model','boards'].map(name=>fs.readFileSync(path.join(__dirname,'../src',name+'.js'),'utf8')).join('\n');
const {freshBoard,socketsOf}=Function(src+'\nreturn {freshBoard,socketsOf}')();
const url=new URL(process.argv[2]||process.env.BOARD_URL||pathToFileURL(path.resolve(__dirname,'../docs/index.html')));
url.searchParams.set('lang','zh-CN');
const key='breadboard-studio.project.v1';
const offset=([x,y],dx=.14,dy=.09)=>[x+dx,y+dy];
const near=([x,y],[u,v])=>assert(Math.hypot(x-u,y-v)<.06,'Expected '+[x,y]+' near '+[u,v]);
async function run(){
 const browser=await chromium.launch({channel:'chrome',headless:true,chromiumSandbox:true});
 try{
  const page=await browser.newPage({locale:'zh-CN',viewport:{width:1340,height:940}});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.setDefaultTimeout(5000);
  const first=sel=>page.locator(sel).first(),cmd=k=>first('[data-cmd="'+k+'"]').click();
  const pos=at=>first('#sheet').evaluate((el,[x,y])=>{
   const p=new DOMPoint(x,y).matrixTransform(el.getScreenCTM());return [p.x,p.y];
  },at);
  const tap=async pt=>page.mouse.click(...await pos(pt));
  const point=async pt=>page.mouse.move(...await pos(pt));
  const read=()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)).items.at(-1),key);
  const guide=first('#feedback [data-bend-snap]'),toggle=first('#inspector [data-set=snapBends]');
  const checkGuide=async pt=>{
   if(!pt){assert.equal(await guide.count(),0);return}
   await guide.waitFor({state:'attached'});
   const r=await guide.boundingBox();
   near([r.x+r.width/2,r.y+r.height/2],await pos(pt));
  };
  const drag=async(handle,pt)=>{
   const r=await first('[data-handle="'+handle+'"]').boundingBox();
   await page.mouse.move(r.x+r.width/2,r.y+r.height/2);
   await page.mouse.down();
   await page.mouse.move(...await pos(pt),{steps:5});
   await page.evaluate(()=>new Promise(requestAnimationFrame));
  };
  const load=async d=>{
   await page.evaluate(([k,data])=>localStorage.setItem(k,JSON.stringify(data)),[key,d]);
   await page.reload();
  };
  await page.goto(url.href);
  for(const kind of ['half','full','syb130']){
   const d=freshBoard(kind),m=d.boards[0],pins=socketsOf(m).map(h=>h.at);
   const a=pins[5],b=pins[12],h=pins[7+2*m.rows],t=pins[8+3*m.rows];
   await load(d);await cmd('wire');await tap(a);await point(offset(h));
   await page.keyboard.down('Shift');await checkGuide(h);
   await tap(offset(h));await page.keyboard.up('Shift');await tap(b);
   const w=await read();
   assert.deepEqual([w.a,...w.via,w.b],[a,h,b]);
   await cmd('select');await tap(a);await drag('via0',offset(t));
   await checkGuide(t);await page.mouse.up();
   assert.deepEqual((await read()).via,[t]);
   await cmd('undo');assert.deepEqual((await read()).via,[h]);
   await cmd('redo');assert.deepEqual((await read()).via,[t]);
   if(kind!=='half')continue;

   // Add a bend on a power strip, then bypass snapping mid-drag without moving the pointer.
   const rail=socketsOf(d.boards[1])[8].at;
   await drag('add0',offset(rail));await checkGuide(rail);await page.mouse.up();
   assert.deepEqual((await read()).via,[rail,t]);
   const free=offset(h,.12,-.06);
   await drag('via0',free);await checkGuide(h);
   await page.keyboard.down('Alt');await checkGuide(null);
   await page.mouse.up();await page.keyboard.up('Alt');
   const saved=await read();near(saved.via[0],free);assert.deepEqual(saved.via[1],t);
   await page.reload();await tap(a);
   const handle=await first('[data-handle="via0"]').boundingBox();
   near([handle.x+handle.width/2,handle.y+handle.height/2],await pos(saved.via[0]));
   // The small correction on this fitted board is less than the normal 3px drag threshold.
   await drag('via0',h);await page.mouse.up();
   assert.deepEqual((await read()).via,[h,t]);

   // Free placement between holes, Shift+Alt click close to a hole, and the inspector switch.
   await load(d);await cmd('wire');await tap(a);
   const gap=offset(h,-.48,.13);
   await page.keyboard.down('Shift');await tap(gap);await checkGuide(null);
   await point(free);await checkGuide(h);
   await page.keyboard.down('Alt');await checkGuide(null);await tap(free);
   await page.keyboard.up('Alt');await checkGuide(h);await page.keyboard.up('Shift');
   await toggle.click();assert.equal(await toggle.getAttribute('aria-checked'),'false');
   await page.keyboard.down('Shift');await tap(offset(t));await checkGuide(null);
   await page.keyboard.up('Shift');await tap(offset(b));
   const q=await read();
   assert.deepEqual([q.a,q.b],[a,b]);assert.equal(q.via.length,3);
   near(q.via[0],gap);near(q.via[1],free);near(q.via[2],offset(t));
   await cmd('select');await tap(a);
   assert.equal(await toggle.getAttribute('aria-checked'),'false');
   await drag('via0',offset(rail));await page.mouse.up();
   near((await read()).via[0],offset(rail));
   await toggle.click();await drag('via0',offset(rail,-.12,.15));await page.mouse.up();
   assert.deepEqual((await read()).via[0],rail);
  }
  assert.deepEqual(errors,[]);
  console.log('OK wire bends on BB400, BB830, SYB-130 and power rails, free and snapped previews, history and reload');
 }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1});
