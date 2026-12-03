// Shared calibrated rider/companion sequence. No public target until a real adapter passes QA.
export function validateAssistSamples(samples,side){
 if(!Array.isArray(samples)||samples.length<2||!["left","right"].includes(side))return {ok:false,reason:"invalid-samples"};
 const vec=a=>Array.isArray(a)&&a.length===3&&a.every(Number.isFinite);
 if(samples.some(s=>!vec(s?.seat)||!vec(s?.up)||!Array.isArray(s?.paws)||s.paws.length!==4||!s.paws.every(vec)))return {ok:false,reason:"invalid-markers"};
 const start=samples[0],end=samples.at(-1),drop=start.seat[1]-end.seat[1],sign=side==="right"?1:-1;
 const angle=s=>Math.atan2(s.up[2],s.up[1])*180/Math.PI;
 const lean=sign*(angle(end)-angle(start));
 let pawSlide=0,pawLift=0;
 for(const s of samples)for(let i=0;i<4;i++){const p=s.paws[i],q=start.paws[i];pawSlide=Math.max(pawSlide,Math.hypot(p[0]-q[0],p[2]-q[2]));pawLift=Math.max(pawLift,Math.abs(p[1]-q[1]));}
 const ok=drop>=.25&&drop<=2&&lean>=3&&lean<=15&&pawSlide<=.25&&pawLift<=.12&&samples.every(s=>s.up[1]>.8);
 return {ok,drop,lean,pawSlide,pawLift,reason:ok?null:"seat-or-contact-outside-tolerance"};
}
export function createMountSequence(adapter){
 // No fabricated rider motion: a real adapter owns every frame and abort/recovery.
 let phase="idle",time=0,side=null;
 const durations={lowering:1.4,climbing:2.8,settling:.6,mountedRising:1.4,dismountLowering:1.4,descending:2.8,rising:1.4};
 function valid(){return adapter.isSafe?.(side,phase)===true;}
 function transition(next){phase=next;time=0;adapter.onPhase?.(next,side);}
 function abort(){if(phase==="idle")return false;try{adapter.abort?.(side,phase);}finally{side=null;transition("idle");}return true;}
 function begin(s){if(phase!=="idle"||!["left","right"].includes(s)||adapter.ready?.(s)!==true)return false;side=s;if(!valid()||adapter.prepare?.(s)!==true){side=null;return false;}transition("lowering");return true;}
 function dismount(){if(phase!=="mounted"||!valid()||adapter.canDismount?.(side)!==true)return false;transition("dismountLowering");return true;}
 function update(dt){
  if(phase==="idle")return;if(!valid()){abort();return;}
  try{
   if(phase==="mounted"){if(adapter.followSeat?.(side)!==true)abort();return;}
   if(!Number.isFinite(dt)||dt<=0)return;time=Math.min(durations[phase],time+Math.min(dt,.1));const p=time/durations[phase],e=p*p*(3-2*p);
   const step={lowering:"assist",climbing:"climb",settling:"settle",mountedRising:"rise",dismountLowering:"assist",descending:"descend",rising:"rise"}[phase];
   if(adapter[step]?.(side,e)!==true){abort();return;}
   if(["mountedRising","dismountLowering"].includes(phase)&&adapter.followSeat?.(side)!==true){abort();return;}
   if(p<1)return;
   if(phase==="lowering"){if(adapter.assistReady?.(side)!==true){abort();return;}transition("climbing");}
   else if(phase==="climbing")transition("settling");
   else if(phase==="settling"){if(adapter.attachRider?.(side)!==true){abort();return;}transition("mountedRising");}
   else if(phase==="mountedRising")transition("mounted");
   else if(phase==="dismountLowering"){if(adapter.assistReady?.(side)!==true||adapter.canDismount?.(side)!==true){abort();return;}transition("descending");}
   else if(phase==="descending"){if(adapter.releaseRider?.(side)!==true){abort();return;}transition("rising");}
   else if(phase==="rising"){adapter.finish?.(side);side=null;transition("idle");}
  }catch(e){abort();}
 }
 return {begin,dismount,update,abort,snapshot:()=>({phase,side,time})};
}
