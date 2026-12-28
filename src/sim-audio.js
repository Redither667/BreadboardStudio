// Listening is a separate output stage. The scope, ratings and solver
// never see its DC blocker, dynamics or user volume.
function monitorMix(signals){
 let dc=null,peak=0;
 const release=Math.exp(-1/(simSampleRate*.12));
 return samples=>{
  for(let i=0;i<samples.length;i++){
   let x=0;
   for(const signal of signals)x+=signal[i];
   x/=signals.length;
   if(dc===null)dc=x;
   dc+=.0025*(x-dc);
   const ac=x-dc;
   // Linear at small levels, smoothly reduce gain on strong signals.
   // Follow the envelope so square and sine waves retain their shape.
   peak=Math.max(Math.abs(ac),peak*release);
   samples[i]=ac*3/Math.sqrt(1+64*peak*peak);
  }
  for(const signal of signals)signal.length=0;
 };
}
function makeMonitor(sim,advance,onError){
 const rate=simSampleRate;
 const ctx=new AudioContext({sampleRate:rate,latencyHint:'interactive'});
 const volume=ctx.createGain();
 volume.gain.value=0;
 volume.connect(ctx.destination);
 const signals=sim.audio.map(c=>c.record),mix=monitorMix(signals);
 let nextFrame=0,timer,closed=false;
 function setLevel(level){
  volume.gain.setTargetAtTime(level/100,ctx.currentTime,.008);
 }
 function send(){
  const count=signals[0].length;
  if(!count)return;
  const buffer=ctx.createBuffer(1,count,rate);
  mix(buffer.getChannelData(0));
  const source=ctx.createBufferSource();
  source.buffer=buffer;source.connect(volume);
  // Adjacent blocks share an exact integer sample boundary. Re-prime only
  // on startup or if the queue ran dry during a long browser stall.
  const now=Math.ceil(ctx.currentTime*rate);
  if(nextFrame<now+rate*.003){
   nextFrame=now+rate*.025;
   const samples=buffer.getChannelData(0);
   for(let i=0;i<Math.min(count,rate*.005);i++)samples[i]*=i/(rate*.005);
  }
  source.start(nextFrame/rate);
  nextFrame+=count;
 }
 function pump(){
  if(closed)return;
  try{
   // Stay ahead of the device clock even on a low frame-rate display.
   // Yield between short batches to leave time for input and drawing.
   const deadline=performance.now()+12;
   while(nextFrame<(ctx.currentTime+.095)*rate){
    advance();advance();
    send();
    if(performance.now()>=deadline)break;
   }
   timer=setTimeout(pump,nextFrame<(ctx.currentTime+.07)*rate?1:12);
  }catch(err){onError(err)}
 }
 function start(level){
  sim.recordSound=true;
  ctx.resume().catch(err=>{if(!closed)onError(err)});
  setLevel(level);
  pump();
 }
 function stop(){
  closed=true;
  clearTimeout(timer);
  sim.recordSound=false;
  for(const signal of signals)signal.length=0;
  volume.gain.cancelScheduledValues(ctx.currentTime);
  volume.gain.setTargetAtTime(0,ctx.currentTime,.003);
  setTimeout(()=>ctx.close(),24);
 }
 return {start,stop,setLevel};
}
