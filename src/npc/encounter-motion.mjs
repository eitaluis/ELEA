// Shared, deterministic route motion for optional multiplayer NPC packs.
// Server time provides the common phase; local visibility never changes it.
export function encounterPose(def,worldSeconds){
 const route=def.route||[];if(route.length<2||!Number.isFinite(worldSeconds))return null;
 const speed=Math.max(.25,Math.min(4,def.speed||.8));
 const legs=route.map((n,i)=>{const q=route[(i+1)%route.length].position,p=n.position;return {p,q,dwell:Math.max(1,n.dwell||5),duration:Math.max(.25,Math.hypot(q[0]-p[0],q[2]-p[2])/speed),mode:n.mode||"idle"};});
 const cycle=legs.reduce((s,l)=>s+l.dwell+l.duration,0);
 let hash=0;for(const ch of def.id)hash=(Math.imul(hash,31)+ch.charCodeAt(0))>>>0;
 let t=((worldSeconds+hash%97)%cycle+cycle)%cycle;
 for(const l of legs){
  const yaw=Math.atan2(l.p[0]-l.q[0],l.p[2]-l.q[2]);
  if(t<l.dwell)return {x:l.p[0],z:l.p[2],height:0,yaw,mode:l.mode,moving:false};
  t-=l.dwell;if(t<l.duration){const f=t/l.duration;return {x:l.p[0]+(l.q[0]-l.p[0])*f,z:l.p[2]+(l.q[2]-l.p[2])*f,height:def.shortFlight?Math.sin(Math.PI*f)*.65:0,yaw,mode:def.shortFlight?"fly":"walk",moving:true};}
  t-=l.duration;
 }
 return null;
}
export function canLoadEncounter(def){return def?.kind==="encounter"&&typeof def.id==="string"&&typeof def.species==="string"&&def.route?.length>1&&def.capabilities?.edible===false&&def.capabilities?.captureEnabled===false;}
