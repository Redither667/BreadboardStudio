// Verify that both lead tips are actually visible after laying the case and
// polarity marks over them. SVG path presence alone cannot catch occlusion.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
module.exports=async function visibleLeads(browser){
 const src=['locale','model','boards','artwork','profiles','render','more','kit130','batteries','panels'].map(file=>fs.readFileSync(path.join(__dirname,'../src',file+'.js'),'utf8')).join('\n');
 const page=await browser.newPage();
 const result=await page.evaluate(source=>{
  const {blank,makePart,partArt,axialTypes}=Function(source+'\nreturn {blank,makePart,partArt,axialTypes}')();
  document.body.innerHTML='<svg width="700" height="700" viewBox="0 0 14 14"></svg>';
  const svg=document.querySelector('svg'),hidden=[];
  let count=0,dimensions=0;
  // Compare the drawn shell including its color bands, independently of
  // where its leads end. Test automatic and hand-placed bodies.
  for(const ed of [2,3])for(const type of axialTypes){
   const d={...blank(),ed};
   let normal;
   for(const span of [6,4,3,2,1])for(const body of [undefined,[.4,-1.3]]){
    const p=makePart(d,type,[2,5],[2+span,5],{body});
    svg.innerHTML=partArt(d,p);
    const shell=svg.firstElementChild.querySelector('g');
    const {width,height}=shell.getBoundingClientRect();
    normal??={width,height};
    if(width<30||Math.abs(width-normal.width)>.01||Math.abs(height-normal.height)>.01)
     throw Error('Changed package geometry: '+[ed,type,span,body]);
    dimensions++;
   }
  }
  // E and C peek out at the sides. Check the exposed caps, since the
  // transistor can cover the center of the two outer holes.
  for(const ed of [2,3])for(const rot of [0,1,2,3])for(const baseOffset of [-2,-1,0,1]){
   const d={...blank(),ed};
   svg.innerHTML=partArt(d,makePart(d,'transistor',[6,6],null,{rot,baseOffset}));
   const legs=svg.querySelectorAll('path[stroke="white"]');
   if(legs.length!==3)throw Error('Expected three transistor leads');
   for(const [i,leg] of Array.from(legs).entries()){
    const tip=leg.getPointAtLength(0);
    tip.y+=(i-1)*.07;
    const near=tip.matrixTransform(leg.getScreenCTM());
    if(document.elementFromPoint(near.x,near.y)!==leg)hidden.push([ed,'transistor',rot,baseOffset,i]);
    count++;
   }
  }
  const spans=[];
  for(let x=-4;x<=4;x++)for(let y=-4;y<=4;y++)if(x||y)spans.push([x,y]);
  const types=['led','phototransistor','ceramic','electrolytic','resistor','diode','signal','reed','ldr','thermistor','speaker','microphone','buzzer'];
  for(const ed of [2,3])for(const type of types){
   const d={...blank(),ed};
   for(const pack of ['ceramic','electrolytic'].includes(type)?['S','M','L']:['S'])for(const side of [-1,1]){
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
  return {hidden,count,dimensions};
 },src);
 await page.close();
 assert.equal(result.hidden.length,0,'Hidden tips: '+JSON.stringify([...new Set(result.hidden.map(row=>row[1]))])+' '+JSON.stringify(result.hidden.slice(0,12)));
 console.log('OK',result.count,'visible lead tips and',result.dimensions,'fixed-size shells in Chrome');
};
