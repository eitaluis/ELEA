// Diagnostic only: sampled visual bounds, not a validated swept collision hull or foot-contact map.
export function summarizePoseBounds(samples,margin=2,minRadius=36){
 if(!Array.isArray(samples)||!samples.length||!Number.isFinite(margin)||margin<0||!Number.isFinite(minRadius)||minRadius<0)return null;
 let min=[Infinity,Infinity,Infinity],max=[-Infinity,-Infinity,-Infinity],radius=0;
 for(const s of samples){if(!Array.isArray(s?.min)||!Array.isArray(s?.max)||s.min.length!==3||s.max.length!==3||!s.min.every(Number.isFinite)||!s.max.every(Number.isFinite)||s.min.some((v,i)=>v>s.max[i]))return null;
  for(let i=0;i<3;i++){min[i]=Math.min(min[i],s.min[i]);max[i]=Math.max(max[i],s.max[i]);}
  radius=Math.max(radius,Math.hypot(Math.max(Math.abs(s.min[0]),Math.abs(s.max[0])),Math.max(Math.abs(s.min[2]),Math.abs(s.max[2]))));
 }
 return {samples:samples.length,min,max,width:max[0]-min[0],height:max[1]-min[1],depth:max[2]-min[2],sampledRadius:radius,safetyRadius:Math.max(minRadius,radius+margin),margin};
}
