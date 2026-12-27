// Run against a standalone build, optionally passing an earlier HTML file.
// Chrome's TaskDuration covers renderer main-thread tasks, not GPU time.
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url');
const {chromium}=require('playwright');
const src=['locale','model','boards','artwork','profiles','render','more','panels'].map(
 name=>fs.readFileSync(path.join(__dirname,'../src',name+'.js'),'utf8')).join('\n');
const {workspace,sample,createBoard,makePart,readProject,socketsOf,center}=Function(src+
 '\nreturn {workspace,sample,createBoard,makePart,readProject,socketsOf,center}')();
function large(legacy){
 const d=workspace(sample(1));
 // A pre-profile build can only read the original v2 housing dimensions.
 if(legacy){
  d.boards[1].x+=.5;
  for(const m of d.boards)delete m.profile;
 }
 let jumper;
 for(const x of [20,45]){
  createBoard(d,'full',x,-1);
  const [field,left,right]=d.boards.slice(-3);
  if(legacy){
   field.x=x+3.5;left.x=x;right.x=x+17.5;
   for(const m of [field,left,right])delete m.profile;
  }
  const pins=new Map(socketsOf(field).map(p=>[p.name,p.at]));
  jumper??=pins.get('A8');
  for(const [a,b] of [['A','E'],['F','J']])for(let i=0;i<20;i++){
   const row=i*3+4;
   d.items.push(makePart(d,'resistor',pins.get(a+row),pins.get(b+row)));
  }
 }
 d.items.push(makePart(d,'wire',[11,7],jumper));
 return readProject(d);
}
async function run(browser,file,name,d,start,dy,part){
 const page=await browser.newPage({locale:'zh-CN',viewport:{width:1440,height:920}});
 const errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 await page.addInitScript(project=>localStorage.setItem('breadboard-studio.project.v1',JSON.stringify(project)),d);
 const session=await page.context().newCDPSession(page);
 await session.send('Performance.enable');
 const metrics=async()=>Object.fromEntries((await session.send('Performance.getMetrics')).metrics.map(m=>[m.name,m.value]));
 await page.goto(pathToFileURL(path.resolve(file)).href);
 await page.evaluate(()=>document.fonts.ready);
 const pt=await page.locator('#sheet').evaluate((el,[x,y])=>{
  const mat=el.getScreenCTM(),p=new DOMPoint(x,y).matrixTransform(mat);
  return [p.x,p.y,mat.a];
 },start);
 const [x,y,scale]=pt;
 await page.mouse.move(x,y);
 await page.mouse.down();
 assert(await page.locator(part?'#inspector .setup':'#inspector .assembly').count(),name+' hit test');
 const settle=()=>page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))));
 await settle();
 await page.evaluate(()=>{
  const canvas=document.getElementById('drawing');
  const fixed=[...canvas.querySelectorAll('use')];
  if(!fixed.length)fixed.push(canvas.querySelector('[data-board="7"]').firstElementChild);
  const stats=window.stats={moves:0,rebuilds:0,frames:[],holes:canvas.querySelectorAll('use').length};
  new MutationObserver(records=>{
   if(records.some(r=>r.removedNodes.length&&r.target===canvas))stats.rebuilds++;
  }).observe(canvas,{childList:true});
  window.addEventListener('pointermove',()=>stats.moves++,true);
  const loop=t=>{stats.frames.push(t);requestAnimationFrame(loop)};
  requestAnimationFrame(loop);
  window.retained=()=>fixed.every(el=>el.isConnected);
 });
 const before=await metrics();
 for(const k of [1,0,1])await page.mouse.move(x,y+scale*k*dy,{steps:18});
 await settle();
 const after=await metrics();
 const {moves,rebuilds,frames,holes,retained}=await page.evaluate(()=>({...stats,retained:retained()}));
 await page.mouse.up();
 const result=await page.evaluate(()=>JSON.parse(localStorage.getItem('breadboard-studio.project.v1')));
 if(part){
  const idx=d.boards?23:13;
  assert.equal(result.items[idx].a[1],d.items[idx].a[1]+dy);
 }else assert.equal(result.boards[3].y,d.boards[3].y+dy);
 assert.deepEqual(errors,[]);
 const gaps=frames.slice(1).map((t,i)=>t-frames[i]).sort((a,b)=>a-b);
 const cpu=k=>Number(((after[k]-before[k])*1000/moves).toFixed(2));
 console.log(JSON.stringify({name,holes,items:d.items.length,moves,rebuilds,retained,taskMsPerMove:cpu('TaskDuration'),
  layoutMsPerMove:cpu('LayoutDuration'),p95FrameMs:Number(gaps[Math.floor(.95*gaps.length)]?.toFixed(1)),framesOver25ms:gaps.filter(v=>v>25).length}));
 if(!process.argv[2]){assert(retained,name+' recreated fixed sockets');assert.equal(rebuilds,0)}
 await page.close();
}
(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true,chromiumSandbox:true});
 const file=process.argv[2]||path.join(__dirname,'../docs/index.html');
 try{
  await run(browser,file,'555',sample(1),[5.5,8.5],6,true);
  const project=large(!fs.readFileSync(file,'utf8').includes('const boardSpecs='));
  const part=center(project,project.items[23]);
  await run(browser,file,'resistor',project,part,12,true);
  await run(browser,file,'assembly',project,[30.5,25],12,false);
  await run(browser,file,'xray',{...project,view:'xray'},part,12,true);
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
