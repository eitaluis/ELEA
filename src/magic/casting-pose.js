// Original per-gesture override on the existing validated Ara/MakeHuman arm rig.
// Adds no clip/model downloads and preserves the stock legs, hips and collisions.
export function createCastingPose(T,actor){
 let layer=null;const obj=actor.model,cache=new Map();
 for(const side of ["Right","Left"])for(const name of ["Arm","ForeArm","Hand"]){
  const part=obj?.getObjectByName(side+name);if(part?.isBone)cache.set(side+name,{part,base:new T.Quaternion()});
 }
 const authored=new Map();
 for(const [key,clip] of actor.ownerCastingClips||[]){
  authored.set(key,clip.tracks.flatMap(track=>{
   const name=track.name.split(".")[0],part=obj?.getObjectByName(name);
   if(!part?.isBone)return [];
   if(!cache.has(name))cache.set(name,{part,base:new T.Quaternion()});
   return [{name,sample:track.createInterpolant(),duration:clip.duration}];
  }));
 }
 const targetQuat=new T.Quaternion();
 const q=new T.Quaternion(),parentQ=new T.Quaternion(),rootQ=new T.Quaternion(),a=new T.Vector3(),b=new T.Vector3(),want=new T.Vector3();
 function clear(){if(!layer)return;for(const x of cache.values())x.part.quaternion.copy(x.base);layer=null;obj.updateMatrixWorld(true);}
 function align(side,bone,child,vec,alpha){
  const p=cache.get(side+bone)?.part,c=cache.get(side+child)?.part;if(!p||!c)return;
  p.getWorldPosition(a);c.getWorldPosition(b);b.sub(a).normalize();if(b.lengthSq()<.5)return;
  want.set(...vec).applyQuaternion(rootQ).normalize();
  q.setFromUnitVectors(b,want);
  p.parent.getWorldQuaternion(parentQ);q.premultiply(parentQ.clone().invert()).multiply(parentQ);
  p.quaternion.premultiply(new T.Quaternion().slerp(q,alpha)).normalize();p.updateWorldMatrix(true,true);
 }
 function apply(c){
  clear();if(!c||!cache.has("RightArm")||!cache.has("LeftArm"))return;
  for(const x of cache.values())x.base.copy(x.part.quaternion);layer=c;
  actor.root.updateMatrixWorld(true);actor.root.getWorldQuaternion(rootQ);
  const focus=Math.min(1,c.elapsed/c.spell.wind),release=Math.max(0,Math.min(1,(c.elapsed-c.spell.wind)/.26));
  const ease=t=>t*t*(3-2*t),alpha=c.hit?1-ease(release):ease(Math.min(1,focus*1.25));
  const peak=c.hit?1:Math.min(.92,focus),k=c.spell.kind;
  const key=k==="thrust"?"owner-cast-release":k==="ward"?"owner-ward":null;
  const start=authored.get("owner-cast-start"),finish=authored.get(key);
  if(start?.length&&finish?.length){
   const peak=k==="thrust"?.30:.58;
   const mix=c.hit?1:ease(Math.max(0,(focus-.62)/.38)),weight=c.hit?1-ease(release):ease(Math.min(1,focus*3));
   for(const x of start){
    const part=cache.get(x.name);targetQuat.fromArray(x.sample.evaluate(x.duration*focus)).normalize();
    part.part.quaternion.slerp(targetQuat,weight);
   }
   for(const x of finish){
    const part=cache.get(x.name);targetQuat.fromArray(x.sample.evaluate(x.duration*(c.hit?(peak+(1-peak)*release):peak))).normalize();
    part.part.quaternion.slerp(targetQuat,mix*weight);
   }
   return;
  }
  let upper=[.20,-.10,-1],fore=[-.04,.13,-1],lup=[-.28,-.72,-.55],lfore=[.13,.18,-1];
  if(k==="thrust"){upper=[.24,-.18+peak*.24,-1];fore=[-.12,.44-peak*.46,-1];}
  else if(k==="raise"){upper=[.24,.26+peak*.36,-1];fore=[-.08,.64+peak*.42,-.57];lup=[-.40,-.42,-.75];lfore=[.03,.34,-.85];}
  else if(k==="ward"){upper=[.42,-.10,-1];fore=[-.27,.65,-.66];lup=[-.45,-.10,-1];lfore=[.20,.69,-.63];}
  else if(k==="heart"){upper=[.47,-.64,-.72];fore=[-.71,.65,-.33];lup=[-.47,-.64,-.72];lfore=[.71,.65,-.33];}
  align("Right","Arm","ForeArm",upper,alpha*.85);align("Right","ForeArm","Hand",fore,alpha*.89);
  align("Left","Arm","ForeArm",lup,alpha*(k==="thrust"?.30:.77));align("Left","ForeArm","Hand",lfore,alpha*(k==="thrust"?.36:.79));
 }
 return {clear,apply,snapshot:()=>({ready:cache.has("RightArm")&&cache.has("LeftArm"),active:layer?.spell.kind||null,hand:cache.get("RightHand")?.part.getWorldPosition(new T.Vector3()).toArray()||null})};
}
