// Shared room/camera policy, independent of Three.js and locality.
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
export function roomAt(zones,p){
 if(!p||!Number.isFinite(p.x)||!Number.isFinite(p.z))return null;
 return (zones||[]).find(r=>{const [a,b,c,d]=r.bounds;return p.x>a&&p.x<c&&p.z>b&&p.z<d&&p.y>=r.floorY-.5&&p.y<=r.ceilingY+.2&&(!r.contains||r.contains(p.x,p.z));})||null;
}
export function rayBox2(a,b,box,pad=0){
 let lo=0,hi=1;for(const [k,min,max] of [["x",box[0]-pad,box[2]+pad],["z",box[1]-pad,box[3]+pad]]){
 const d=b[k]-a[k];if(Math.abs(d)<1e-9){if(a[k]<min||a[k]>max)return null;continue;}
 let u=(min-a[k])/d,v=(max-a[k])/d;if(u>v)[u,v]=[v,u];lo=Math.max(lo,u);hi=Math.min(hi,v);if(lo>hi)return null;}
 return [lo,hi];
}
export function indoorFrame(room,p,height,yaw,pitch){
 if(room.cameraMode==='eye'){const eye={x:p.x,y:p.y+height*.86,z:p.z},elevation=clamp(-pitch,-.66,.66);return {mode:'eye',position:eye,look:{x:eye.x-Math.sin(yaw)*Math.cos(elevation)*3,y:eye.y+Math.sin(elevation)*3,z:eye.z-Math.cos(yaw)*Math.cos(elevation)*3}};}
 const [a,b,c,d]=room.bounds,inset=room.wallInset??.25,margin=.13;
 const bounds=[a+inset+margin,b+inset+margin,c-inset-margin,d-inset-margin];
 const floor=room.floorY,ceiling=room.ceilingY;
 const eye={x:clamp(p.x,bounds[0],bounds[2]),y:clamp(p.y+height*.86,floor+.55,ceiling-.20),z:clamp(p.z,bounds[1],bounds[3])};
 const aim={x:eye.x,y:clamp(p.y+height*.72,floor+.45,ceiling-.27),z:eye.z};
 const tilt=clamp(pitch,-.24,.28),dist=1.75;
 const desired={x:aim.x+Math.sin(yaw)*dist,z:aim.z+Math.cos(yaw)*dist,y:clamp(aim.y+.22+Math.sin(tilt)*.65,floor+.55,ceiling-.20)};
 let t=1;const hit=rayBox2(aim,desired,bounds);if(hit)t=Math.min(t,hit[1]);else t=0;
 for(const wall of room.cameraBlockers||[]){if(wall.active===false)continue;const hit=rayBox2(aim,desired,[wall.minX,wall.minZ,wall.maxX,wall.maxZ],.12);if(hit)t=Math.min(t,Math.max(0,hit[0]-.04));}
 const position={x:aim.x+(desired.x-aim.x)*t,y:aim.y+(desired.y-aim.y)*t,z:aim.z+(desired.z-aim.z)*t};
 const close=Math.hypot(position.x-p.x,position.z-p.z)<.68||Math.hypot(position.x-aim.x,position.z-aim.z)<.68;
 if(close){const elevation=clamp(-pitch,-.66,.66);return {mode:"eye",position:eye,look:{x:eye.x-Math.sin(yaw)*Math.cos(elevation)*3,y:eye.y+Math.sin(elevation)*3,z:eye.z-Math.cos(yaw)*Math.cos(elevation)*3}};}
 return {mode:"shoulder",position,look:aim};
}
export function exteriorRoomLimit(zones,anchor,desired){
 let t=1;
 for(const r of zones||[]){const hit=rayBox2(anchor,desired,r.bounds,.16);if(!hit)continue;
 const y0=anchor.y+(desired.y-anchor.y)*hit[0],y1=anchor.y+(desired.y-anchor.y)*hit[1];
 // Conservative roof clearance; never orbit into an enclosed building.
 if(Math.min(y0,y1)>r.ceilingY+2.4||Math.max(y0,y1)<r.floorY-.2)continue;
 t=Math.min(t,Math.max(0,hit[0]-.04));}
 return {x:anchor.x+(desired.x-anchor.x)*t,y:anchor.y+(desired.y-anchor.y)*t,z:anchor.z+(desired.z-anchor.z)*t};
}
export function canReachInterior(zones,p,target,action){
 if(!target||!p)return false;
 const a=roomAt(zones,p),b=roomAt(zones,target);
 if(action==="door.open"||action==="door.toggle"||action==="door.close")return true;
 if(a?.id!==b?.id)return false;
 if(!a){for(const r of zones||[]){const hit=rayBox2(p,target,r.bounds);if(hit&&hit[0]>.001&&hit[0]<.999)return false;}return true;}
 for(const c of a.cameraBlockers||[]){if(c.active===false)continue;const hit=rayBox2(p,target,[c.minX,c.minZ,c.maxX,c.maxZ]);if(hit&&hit[0]>.001&&hit[0]<.999)return false;}
 return true;
}

export function indoorHeadroom(room,ground,actorHeight,feetY){if(!room||![ground,actorHeight,feetY].every(Number.isFinite))return feetY;return Math.min(feetY,Math.max(ground,room.ceilingY-actorHeight-.08));}
