// Shared route-constrained encounter simulation. No rendering or asset dependency.
// The server owns progress, facing and perception. Clients only render snapshots.
export const ENCOUNTER_PROFILES=Object.freeze({
 pikachu:{curiosity:8,panic:2.5,dragon:10,retreat:1.55},
 eevee:{curiosity:10,panic:3,dragon:12,retreat:1.65},
 bulbasaur:{curiosity:6,panic:2,dragon:8,retreat:1.2},
 bellsprout:{curiosity:5,panic:2,dragon:8,retreat:1.2},
 rowlet:{curiosity:9,panic:3,dragon:12,retreat:1.4},
 charmander:{curiosity:7,panic:2,dragon:9,retreat:1.35}
});
const DEFAULT={curiosity:7,panic:2.5,dragon:10,retreat:1.4};
const finite=n=>typeof n==="number"&&Number.isFinite(n);
export const wrapDistance=(d,length)=>((d%length)+length)%length;
export function compileEncounterPath(def){
 const nodes=def?.route?.map(n=>n.position);
 if(!Array.isArray(nodes)||nodes.length<2||nodes.length>32||nodes.some(p=>!Array.isArray(p)||p.length!==3||!p.every(finite)))return null;
 let length=0;const segments=[];
 for(let i=0;i<nodes.length;i++){
  const p=nodes[i],q=nodes[(i+1)%nodes.length],size=Math.hypot(q[0]-p[0],q[2]-p[2]);
  if(size<.001)return null;
  segments.push({p,q,start:length,size});length+=size;
 }
 return {length,segments};
}
export function sampleEncounterPath(path,distance,direction=1){
 if(!path||!finite(distance)||!finite(path.length)||path.length<=0)return null;
 const d=wrapDistance(distance,path.length);
 let s=path.segments.find(s=>d<s.start+s.size)||path.segments.at(-1);
 // At a vertex the reverse direction uses the incoming segment.
 if(direction<0&&Math.abs(d-s.start)<1e-7){const i=path.segments.indexOf(s);s=path.segments[(i+path.segments.length-1)%path.segments.length];}
 const f=Math.max(0,Math.min(1,((d<s.start?d+path.length:d)-s.start)/s.size));
 return {x:s.p[0]+(s.q[0]-s.p[0])*f,y:s.p[1]+(s.q[1]-s.p[1])*f,z:s.p[2]+(s.q[2]-s.p[2])*f,
 yaw:Math.atan2((s.p[0]-s.q[0])*direction,(s.p[2]-s.q[2])*direction)};
}
function hashId(id){let h=0;for(const c of id)h=(Math.imul(h,31)+c.charCodeAt(0))>>>0;return h;}
function dist(p,t){return Math.hypot(p.x-t[0],p.y-t[1],p.z-t[2]);}
function nearest(p,players,profile){
 let best=null;
 for(const player of players){
  for(const [type,range] of [["dragon",profile.dragon],["rider",profile.curiosity]]){
   const q=player?.state?.[type]?.position;
   if(!Array.isArray(q)||q.length!==3||!q.every(finite))continue;
   const distance=dist(p,q);
   if(distance>range)continue;
   const panic=type==="dragon"||distance<=profile.panic;
   const score=(panic?0:100)+distance/range;
   if(!best||score<best.score)best={q,distance,panic,score};
  }
 }
 return best;
}
export function createEncounterSimulation(definitions,{now=Date.now}={}){
 const states=new Map();
 for(const def of definitions||[]){
  const path=compileEncounterPath(def);if(!path||states.has(def.id))continue;
  const seed=hashId(def.id);
  states.set(def.id,{def,path,distance:(seed%1000)/1000*path.length,direction:1,speed:0,yaw:0,mode:"idle",fearUntil:0,recoverUntil:0,seed});
 }
 let last=null;
 function step(s,dt,players,time){
  const profile=ENCOUNTER_PROFILES[s.def.species]||DEFAULT,base=Math.max(.25,Math.min(2,s.def.speed||.8));
  const p=sampleEncounterPath(s.path,s.distance,s.direction),threat=nearest(p,players,profile);
  let targetSpeed=0,mode="idle",face=null;
  if(threat?.panic){
   s.fearUntil=time+2.5;s.recoverUntil=time+3.5;
   // Choose the safest adjacent route direction, never a straight-line escape.
   const forward=sampleEncounterPath(s.path,s.distance+.5,1),back=sampleEncounterPath(s.path,s.distance-.5,-1);
   const df=dist(forward,threat.q),db=dist(back,threat.q);
   if(Math.max(df,db)>threat.distance+.015){s.direction=df>=db?1:-1;targetSpeed=base*profile.retreat;mode="flee";}
   else {mode="alert";face=threat.q;}
  }else if(time<s.fearUntil){targetSpeed=base*profile.retreat;mode="flee";}
  else if(time<s.recoverUntil){mode="recover";face=threat?.q||null;}
  else if(threat){mode=threat.distance<profile.curiosity*.48?"alert":"observe";face=threat.q;}
  else{
   s.direction=1;const phase=((time+s.seed%37)%14+14)%14;
   if(phase>=4){targetSpeed=base;mode="patrol";}
  }
  s.speed=targetSpeed;s.mode=mode;
  s.distance=wrapDistance(s.distance+s.direction*s.speed*dt,s.path.length);
  const moved=sampleEncounterPath(s.path,s.distance,s.direction);
  s.yaw=face?Math.atan2(moved.x-face[0],moved.z-face[2]):moved.yaw;
 }
 return {advance(players=[],stamp=now()){
  if(!finite(stamp))return [];
  const seconds=stamp/1000,elapsed=last===null?0:Math.max(0,Math.min(.5,(stamp-last)/1000));
  last=last===null?stamp:Math.max(last,stamp);
  const steps=Math.max(1,Math.ceil(elapsed/.05)),dt=elapsed/steps;
  for(let i=0;i<steps;i++)for(const s of states.values())step(s,dt,players,seconds-elapsed+dt*(i+1));
  return [...states.values()].map(s=>({id:s.def.id,distance:s.distance,direction:s.direction,speed:s.speed,yaw:s.yaw,mode:s.mode}));
 }};
}
// Interpolate exclusively in path coordinates, so a corner cannot cut through a tree.
export function renderEncounterSnapshot(path,record,ageSeconds,previous,dt){
 if(!path||!record||!finite(record.distance)||!finite(record.speed)||record.speed<0||record.speed>4||!finite(record.yaw)||![1,-1].includes(record.direction))return null;
 const age=Math.max(0,Math.min(.125,finite(ageSeconds)?ageSeconds:0));
 const target=wrapDistance(record.distance+record.direction*record.speed*age,path.length);
 const delta=finite(previous)?wrapDistance(target-previous+path.length/2,path.length)-path.length/2:0;
 const distance=finite(previous)?wrapDistance(previous+delta*(1-Math.exp(-Math.max(0,dt)*18)),path.length):target;
 const p=sampleEncounterPath(path,distance,record.direction);
 return {...p,distance,yaw:record.speed>0?p.yaw:record.yaw,mode:record.mode,moving:record.speed>0,speed:record.speed,height:0};
}
