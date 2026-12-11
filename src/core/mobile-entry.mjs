// Each startup stage has its own animation frame, so WebKit can present and release transient work.
export function mobileEntryPhase(frames){return frames===0?"initial-render":frames===1?"locality-stream":frames===2?"locality-render":"simulation";}
export function deferredEntryReady(frames,elapsed){return frames>=12&&elapsed>=1.5;}

// Carry sub-frame timing forward so a 30fps cap does not hold 60Hz phones to 20fps.
export function mobileFramePacer(maxFps){
 const interval=1000/maxFps;let due=null;
 return {run(now){
   if(due!==null&&now+1<due)return false;
   due=due===null||now-due>interval?now+interval:due+interval;
   return true;
 },reset(){due=null;}};
}
