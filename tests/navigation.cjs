// Exercise the built page with a two-sided strip saved before the spacing fix.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const {pathToFileURL}=require('node:url');
const url=process.env.BOARD_URL||pathToFileURL(path.resolve(__dirname,'../docs/index.html')).href;
const legacy={
 format:'BreadboardStudio',version:2,title:'Jumpers',ed:3,view:'board',bg:'white',
 rails:2,rows:12,marks:'auto',labels:'auto',power:false,voltage:'9VDC',
 boards:[{id:1,kind:'core',x:0},{id:2,kind:'rail',x:14,right:true},{id:3,kind:'core',x:17.5}]
  .map(m=>({...m,y:0,rows:12})),joints:[[1,2],[3,2]],
 items:[[12.5,15.5],[16.5,19]].map(([x,y],i)=>({
  id:i+1,type:'wire',ref:'W'+(i+1),value:'',rot:0,color:'green',a:[x,8],b:[y,8],via:[]
 }))
};
const near=(a,b,tol=.08)=>assert(Math.abs(a-b)<tol,a+' expected '+b);
async function test(){
 const browser=await chromium.launch({channel:'chrome',headless:true,chromiumSandbox:true});
 const errors=[];
 const open=async platform=>{
  const page=await browser.newPage({viewport:{width:1440,height:920},locale:'zh-CN'});
  page.setDefaultTimeout(5000);
  page.on('pageerror',e=>errors.push(e.message));
  await page.addInitScript(platform=>{
   Object.defineProperty(navigator,'platform',{value:platform});
   Object.defineProperty(navigator,'userAgentData',{value:undefined});
  },platform);
  await page.goto(url);
  return page;
 };
 try{
  const page=await open('MacIntel');
  const draft=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('breadboard-studio.project.v1')));
  const sheet=page.locator('#sheet'),box=()=>sheet.boundingBox();
  const pos=(x,y)=>sheet.evaluate((el,[x,y])=>{
   const p=new DOMPoint(x,y).matrixTransform(el.getScreenCTM());return [p.x,p.y];
  },[x,y]);
  await page.setInputFiles('#import',{name:'legacy.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(legacy))});
  await page.waitForSelector('#drawing [data-board="3"]');
  const original=await draft();
  assert.deepEqual(original.items.map(p=>p.b[0]-p.a[0]),[3,3]);
  const [cx,cy]=(await pos(14,7)).map(Math.round);
  const gesture=async events=>page.evaluate(async({events,cx,cy})=>{
   const stage=document.querySelector('#stage');
   for(const {type='wheel',...fields} of events){
    const init={cancelable:true,bubbles:true,clientX:cx,clientY:cy,...fields};
    const event=type==='wheel'?new WheelEvent(type,init):
     Object.assign(new Event(type,init),{clientX:cx,clientY:cy,scale:fields.scale});
    if(stage.dispatchEvent(event))throw Error('Browser default not prevented: '+type);
   }
   await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve())));
  },{events,cx,cy});
  const start=await box();
  await page.mouse.move(cx,cy);
  await page.mouse.wheel(21,-29);
  await page.waitForFunction(x=>Math.abs(document.querySelector('#sheet').getBoundingClientRect().x-x)>10,start.x);
  let after=await box();
  near(after.x,start.x-21);near(after.y,start.y+29);near(after.width,start.width);
  await gesture(Array(12).fill({deltaX:-1.5,deltaY:2}));
  after=await box();
  near(after.x,start.x-3);near(after.y,start.y+5);
  const pinchCheck=async(events,ratio)=>{
   const a=await box();await gesture(events);const b=await box();
   near(b.width/a.width,ratio,.001);
   near((cx-a.x)*ratio,cx-b.x);near((cy-a.y)*ratio,cy-b.y);
  };
  await pinchCheck([{ctrlKey:true,deltaY:-12}],Math.exp(.12));
  await pinchCheck([{type:'gesturestart',scale:1},{type:'gesturechange',scale:1.2},
   {ctrlKey:true,deltaY:-36},{type:'gesturechange',scale:1.5},{type:'gestureend'}],1.5);
  await pinchCheck([{metaKey:true,deltaY:24}],Math.exp(-.048));
  await pinchCheck([{deltaMode:1,deltaY:3}],Math.exp(-.096));
  await page.keyboard.press('0');
  assert.deepEqual(await box(),start);
  assert.deepEqual(await draft(),original);
  await page.mouse.down();
  await gesture([{deltaX:18,deltaY:32},{ctrlKey:true,deltaY:-12}]);
  await page.mouse.up();
  assert.deepEqual(await box(),start);
  await page.keyboard.press('Escape');
  const scrollAllowed=await page.locator('#inspector').evaluate(el=>
   el.dispatchEvent(new WheelEvent('wheel',{bubbles:true,cancelable:true,deltaY:20})));
  assert(scrollAllowed);assert.deepEqual(await box(),start);
  console.log('OK Mac pan, momentum, cursor-anchored pinch, WebKit scale, line wheel and fit');

  // A real screenshot and an SVG raster check catch seams drawn over the blue line.
  await gesture([{type:'gesturestart'},{type:'gesturechange',scale:1.8},{type:'gestureend'}]);
  await page.mouse.move(2,2);
  const [x,y]=await pos(10.8,6.25),[r,b]=await pos(21.2,9.75);
  const file=path.join(fs.mkdtempSync(path.join(os.tmpdir(),'board-nav-')),'shared-rail.png');
  await page.screenshot({path:file,clip:{x,y,width:r-x,height:b-y}});
  console.log('Shared rail preview',file);
  await page.click('[data-cmd=export]');
  await page.selectOption('#fmt','svg');
  const pending=page.waitForEvent('download');await page.click('#exportNow');
  const data=fs.readFileSync(await (await pending).path(),'base64');
  const colors=await page.evaluate(async data=>{
   const img=new Image();img.src='data:image/svg+xml;base64,'+data;await img.decode();
   const canvas=document.createElement('canvas');canvas.width=img.width;canvas.height=img.height;
   const c=canvas.getContext('2d');c.drawImage(img,0,0);
   const v=document.querySelector('#sheet').viewBox.baseVal;
   return [14.87,17.13].map(x=>[...c.getImageData((x-v.x)*img.width/v.width,(5-v.y)*img.height/v.height,1,1).data]);
  },data);
  assert.deepEqual(colors,[[246,115,191,255],[129,212,245,255]]);
  console.log('OK both power rail colors visible in exported SVG');

  await page.keyboard.press('0');await page.keyboard.press('w');
  await page.mouse.click(...await pos(12.5,4));
  await gesture([{deltaX:20,deltaY:23},{ctrlKey:true,deltaY:-15}]);
  await page.mouse.click(...await pos(15.5,4));
  const wire=(await draft()).items.at(-1);
  assert.deepEqual([wire.a,wire.b],[[12.5,4],[15.5,4]]);
  await page.keyboard.press('Control+z');assert.deepEqual(await draft(),original);
  await page.click('[data-cmd=help]');
  await page.selectOption('[data-field=scrollMode]','zoom');await page.keyboard.press('Escape');
  await page.reload();await pinchCheck([{deltaY:-50}],Math.exp(.1));
  assert.deepEqual(await draft(),original);
  const linux=await open('Linux x86_64');
  await linux.mouse.move(cx,cy);await linux.mouse.wheel(0,-60);
  await linux.waitForFunction(()=>document.querySelector('#scaleBtn').textContent!=='100%');
  assert.deepEqual(errors,[]);
  console.log('OK unfinished jumper, undo, saved mouse preference, non-Mac wheel zoom');
 }finally{await browser.close()}
}
test().catch(e=>{console.error(e);process.exitCode=1});
