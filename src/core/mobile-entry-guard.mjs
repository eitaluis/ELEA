export function entryViewLimit(frame,far=350){return Math.min(far,frame<4?85:frame<20?120:frame<60?180:frame<120?250:350);}
export function entryFogLimits(far,near,oldFar){const end=Math.min(oldFar,far*.94);return {near:Math.min(near,end*.45),far:end};}
export function applyEntryView(camera,scene,frame,far){
 const limit=entryViewLimit(frame,far);
 if(camera.far!==limit){camera.far=limit;camera.updateProjectionMatrix();}
 if(scene.fog&&Number.isFinite(scene.fog.far)){const f=entryFogLimits(limit,scene.fog.near,scene.fog.far);scene.fog.near=f.near;scene.fog.far=f.far;}
 return limit;
}
