// Shared technical quality policy; never changes collision, actor state or population.
// Budgets are initial engineering targets, not guaranteed hardware limits.
export const MOBILE_RENDER_PROFILE=Object.freeze({id:"mobile-renderer-2-integrated",targetTriangles:300000,targetCalls:150,maxFps:24,pixelRatio:.5,minPixelRatio:.4,far:900,minFar:350,fogFar:850,frameWindow:12});
export function createMobileRenderPolicy(profile=MOBILE_RENDER_PROFILE){
 let far=profile.far,ratio=profile.pixelRatio,samples=0,over=0,under=0,last=null,changes=0;
 return {sample(metrics){
  last={...metrics};samples++;
  const heavy=metrics.triangles>profile.targetTriangles||metrics.calls>profile.targetCalls||metrics.cpuMs>42;
  if(heavy){over++;under=0;}else{under++;over=0;}
  if(over>=profile.frameWindow){const prevFar=far,prevRatio=ratio;far=Math.max(profile.minFar,Math.round(far*.8));ratio=Math.max(profile.minPixelRatio,Math.round(ratio*.9*100)/100);over=0;if(far!==prevFar||ratio!==prevRatio)changes++;}
  // No automatic expansion during initial stabilization. Quality can be restored in a later phase.
  return {far,ratio};
 },snapshot(){return {profile:profile.id,targetTriangles:profile.targetTriangles,targetCalls:profile.targetCalls,far,ratio,samples,over,under,changes,last};}};
}
