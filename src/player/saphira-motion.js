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
export function nativeRecallConfig(radius){
 const r=Math.max(36,Number.isFinite(radius)?radius:36);
 return {radius:r,nearDistance:r+14,rings:[r+9,r+16,r+26,r+40,r+65,r+100,r+150],walkLimit:0,cruiseHeight:Math.max(50,r+15),headingOffset:Math.PI/2,replanDistance:12,temporaryProxy:false};
}
export function recallAnimation(state){return ["takeoff","fly","land","hold"].includes(state)?"fly":"idle";}
