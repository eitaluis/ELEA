// Native H12 uses only existing, explicitly named clips. No guessed or generated animation.
export function nativeFlightClip(clips,rootNames=[]){
 const candidates=clips.filter(c=>c.name.toLowerCase()==="fly");
 if(candidates.length!==1)return null;
 const clip=candidates[0];
 if(!Number.isFinite(clip.duration)||clip.duration<=0||!clip.tracks?.length)return null;
 const roots=new Set(rootNames);
 for(const t of clip.tracks){
   if(!t.times?.length||!t.values?.length||!Array.from(t.times).every(Number.isFinite)||!Array.from(t.values).every(Number.isFinite))return null;
   // Reject horizontal root motion on scene roots and skeleton root bones.
   const i=t.name.lastIndexOf(".");if(i<0||t.name.slice(i+1)!=="position"||!roots.has(t.name.slice(0,i)))continue;
   if(t.values.length!==t.times.length*3)return null;
   const x=t.values[0],z=t.values[2];
   for(let k=0;k<t.values.length;k+=3)if(Math.hypot(t.values[k]-x,t.values[k+2]-z)>.35)return null;
 }
 return clip;
}
// H12 ships a static, rotation-only Flight_Pose. It is not a flapping cycle.
export function nativeFlightPoseClip(clips){
 const candidates=clips.filter(c=>c.name==="Flight_Pose");
 if(candidates.length!==1)return null;
 const c=candidates[0];
 if(!Number.isFinite(c.duration)||c.duration<=0||!c.tracks?.length)return null;
 for(const t of c.tracks){
  if(!t.name?.endsWith(".quaternion")||!t.times?.length||t.values?.length!==4*t.times.length)return null;
  if(!Array.from(t.times).every(Number.isFinite)||!Array.from(t.values).every(Number.isFinite))return null;
  for(let i=0;i<t.values.length;i+=4){
   const dot=t.values[i]*t.values[0]+t.values[i+1]*t.values[1]+t.values[i+2]*t.values[2]+t.values[i+3]*t.values[3];
   if(Math.abs(Math.hypot(...Array.from(t.values.slice(i,i+4)))-1)>.001||Math.abs(Math.abs(dot)-1)>.001)return null;
  }
 }
 return c;
}
export function recallVisualMode(state,mode){
 // Pose-only pilot folds wings throughout vertical departure/approach; no simulated wing beats.
 return mode==="pose"?state==="fly"?"fly":"idle":recallAnimation(state);
}
export function nativeRecallConfig(radius){
 const r=Math.max(36,Number.isFinite(radius)?radius:36);
 return {radius:r,nearDistance:r+14,rings:[r+9,r+16,r+26,r+40,r+65,r+100,r+150],walkLimit:0,cruiseHeight:Math.max(50,r+15),headingOffset:Math.PI/2,replanDistance:12,temporaryProxy:false};
}
export function recallAnimation(state){return ["takeoff","fly","land","hold"].includes(state)?"fly":"idle";}
