// Shared technical quality policy; never changes collision, actor state or population.
// Budgets are initial engineering targets, not guaranteed hardware limits.
export const MOBILE_RENDER_PROFILE=Object.freeze({id:"mobile-responsiveness-v16",targetTriangles:300000,targetCalls:150,maxFps:30,pixelRatio:.5,minPixelRatio:.5,maxPixelRatio:.90,far:900,minFar:350,fogFar:850,frameWindow:12});
export function createMobileRenderPolicy(profile=MOBILE_RENDER_PROFILE){
 let far=profile.far,ratio=profile.pixelRatio,samples=0,over=0,under=0,geometryOver=0,last=null,changes=0;
 return {sample(metrics){
  last={...metrics};samples++;
  // Draw-call pressure responds to culling, not to making the whole image blurrier.
  const geometryHeavy=metrics.triangles>profile.targetTriangles||metrics.calls>profile.targetCalls;
  geometryOver=geometryHeavy?geometryOver+1:0;
  if(geometryOver>=profile.frameWindow){
   const before=far;far=Math.max(profile.minFar,Math.round(far*.8));geometryOver=0;
   if(before!==far)changes++;
  }
  const frameMs=metrics.frameMs, cpuMs=metrics.cpuMs;
  const slow=frameMs>46||cpuMs>30;
  const stable=Number.isFinite(frameMs)&&Number.isFinite(cpuMs)&&frameMs<38&&cpuMs<18;
  over=slow?over+1:0;under=stable?under+1:0;
  const before=ratio;
  if(over>=profile.frameWindow){ratio=Math.max(profile.minPixelRatio,Math.round((ratio-.05)*100)/100);over=0;}
  if(under>=profile.frameWindow*5){ratio=Math.min(profile.maxPixelRatio,Math.round((ratio+.04)*100)/100);under=0;}
  if(before!==ratio)changes++;
  return {far,ratio};
 },snapshot(){return {profile:profile.id,targetTriangles:profile.targetTriangles,targetCalls:profile.targetCalls,far,ratio,samples,over,under,geometryOver,changes,last};}};
}
