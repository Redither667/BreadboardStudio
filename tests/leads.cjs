// Verify that both lead tips are actually visible after laying the case and
// polarity marks over them. SVG path presence alone cannot catch occlusion.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
module.exports=async function visibleLeads(browser){
 const src=['locale','model','boards','artwork','profiles','render','more','panels'].map(file=>fs.readFileSync(path.join(__dirname,'../src',file+'.js'),'utf8')).join('\n');
 const page=await browser.newPage();
 const result=await page.evaluate(source=>{
  const {blank,makePart,partArt}=Function(source+'\nreturn {blank,makePart,partArt}')();
  document.body.innerHTML='<svg width="700" height="700" viewBox="0 0 14 14"></svg>';
  const svg=document.querySelector('svg'),hidden=[];
  let count=0;
  const spans=[];
  for(let x=-4;x<=4;x++)for(let y=-4;y<=4;y++)if(x||y)spans.push([x,y]);
  for(const ed of [2,3])for(const type of ['led','phototransistor','ceramic','electrolytic']){
   const d={...blank(),ed};
   for(const pack of ['led','phototransistor'].includes(type)?['S']:['S','M','L'])for(const side of [-1,1]){
    for(const [x,y] of spans){
     const p=makePart(d,type,[6,6],[6+x,6+y],{side,pack});
     svg.innerHTML=partArt(d,p);
     const legs=svg.querySelectorAll('path[stroke="white"][stroke-width="0.188"],path[stroke="white"][stroke-width="0.19"]');
     if(legs.length!==2)throw Error('Expected two lead centers for '+type);
     for(const [i,leg] of Array.from(legs).entries()){
      count++;
      const near=leg.getPointAtLength(.10).matrixTransform(leg.getScreenCTM());
      if(document.elementFromPoint(near.x,near.y)!==leg)hidden.push([ed,type,pack,side,x,y,i]);
     }
    }
   }
  }
  return {hidden,count};
 },src);
 await page.close();
 assert.equal(result.hidden.length,0,'Hidden tips: '+JSON.stringify(result.hidden.slice(0,18)));
 console.log('OK',result.count,'visible lead tips in Chrome');
};
