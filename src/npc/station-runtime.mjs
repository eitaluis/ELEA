// Technical station pilot, not a final animation asset. The locality owns the
// mechanism; this shared controller owns timing, contact and cancellation.
function arm(T,visual,side){
 const hand=visual.getObjectByName(side+'HandMiddle1')||visual.getObjectByName(side+'Hand');
 const bones=[visual.getObjectByName(side+'ForeArm'),visual.getObjectByName(side+'Arm')];
 if(!hand||bones.some(b=>!b))return null;
 return {hand,bones};
}
function solve(T,chain,target){
 for(let i=0;i<24;i++){
  for(const bone of chain.bones){
   const p=bone.getWorldPosition(new T.Vector3()),u=chain.hand.getWorldPosition(new T.Vector3()).sub(p),v=target.clone().sub(p);
   if(u.lengthSq()<1e-8||v.lengthSq()<1e-8)continue;
   const q=new T.Quaternion().setFromUnitVectors(u.normalize(),v.normalize());
   const pq=bone.parent.getWorldQuaternion(new T.Quaternion());
   const dq=pq.clone().invert().multiply(q).multiply(pq);
   const a=2*Math.acos(Math.min(1,Math.abs(dq.w)));
   if(a>.25)dq.copy(new T.Quaternion().slerp(dq,.25/a));
   bone.quaternion.premultiply(dq).normalize();bone.updateWorldMatrix(true,true);
  }
  if(chain.hand.getWorldPosition(new T.Vector3()).distanceTo(target)<.012)break;
 }
 return chain.hand.getWorldPosition(new T.Vector3()).distanceTo(target);
}
export function releaseStation(actor,reason='leave'){
 const s=actor.stationWork;if(!s)return;
 for(const [b,q] of s.saved||[])b.quaternion.copy(q);
 s.record.release(actor.definition.id);actor.stationWork=null;
 actor.stationDiagnostic={reason,strokes:s.strokes};
}
// Call before the mixer, undo the previous IK overlay so the animation remains
// the base pose, including frames without an active work task.
export function restoreStationPose(actor){
 const s=actor.stationWork;if(!s)return;
 for(const [b,q] of s.saved||[])b.quaternion.copy(q);
 s.saved=[];
}
export function tickStation(T,actor,record,dt){
 if(!record||record.kind!=='station'||!record.object?.parent||!Array.isArray(record.grip)){releaseStation(actor,'unavailable');return false;}
 const id=actor.definition.id;
 if(actor.stationWork?.record!==record)releaseStation(actor);
 let s=actor.stationWork;
 if(!s){
  if(!record.claim(id)){actor.stationDiagnostic={reason:'reserved'};return false;}
  const chain=arm(T,actor.visual,'Right');if(!chain){record.release(id);actor.stationDiagnostic={reason:'missing-bones'};return false;}
  s=actor.stationWork={record,chain,time:0,strokes:0,saved:[]};
 }
 const target=()=>record.object.localToWorld(new T.Vector3(...record.grip));
 s.saved=s.chain.bones.map(b=>[b,b.quaternion.clone()]);
 const initial=s.chain.hand.getWorldPosition(new T.Vector3());
 const contact=target();
 const blend=Math.min(1,(s.time+dt)/.35);
 const residual=solve(T,s.chain,initial.lerp(contact,blend));
 if(blend>=1&&residual>.065){
  releaseStation(actor,'unreachable');actor.stationDiagnostic={reason:'unreachable',residual};return false;
 }
 const old=s.time;s.time+=dt;
 if(s.time>=.35){
  const value=.30*Math.sin((s.time-.35)*Math.PI*2/1.5);
  if(!record.stroke(id,value)){releaseStation(actor,'lost-reservation');return false;}
  const error=solve(T,s.chain,target());
  if(error>.065){releaseStation(actor,'lost-contact');actor.stationDiagnostic={reason:'lost-contact',residual:error};return false;}
  s.strokes=Math.floor((s.time-.35)/1.5);
  actor.stationDiagnostic={reason:'working',strokes:s.strokes,residual:error};
 }else actor.stationDiagnostic={reason:'reaching',strokes:0,residual};
 actor.state='work-station';return true;
}

// Reuse the measured bone-contact solver for other technical work pilots.
export {arm as armChain,solve as solveArmContact};
