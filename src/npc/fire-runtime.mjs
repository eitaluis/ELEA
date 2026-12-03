import {householdWalk} from "./household-navigation.mjs?v=household-nav-v1";
import {FireLightingAction} from "./fire-lighting.mjs";
import {armChain,solveArmContact} from "./station-runtime.mjs?v=bellows-pilot1-fire-contact-pilot1";

// A technical physical-contact candidate; it uses the real worker arm rig,
// existing locomotion/idle and the approved already-burning portable GLB.
// No target may ignite merely because the clock advanced.
export function createNpcFireSession(runtime,actor,task,source,target){
 const T=runtime.T,chain=armChain(T,actor.visual,"Right");
 if(!chain||!source?.object?.parent||!source.marker||!Array.isArray(source.grip)||!target?.object?.parent||!Array.isArray(target.anchor))return null;
 const obj=source.object,parent=obj.parent,home=obj.position.clone(),homeRotation=obj.quaternion.clone(),grip=new T.Vector3(...source.grip);
 const hand=()=>chain.hand.getWorldPosition(new T.Vector3());
 const gripWorld=()=>obj.localToWorld(grip.clone());
 const flame=()=>source.marker.getWorldPosition(new T.Vector3());
 const homeGrip=gripWorld(),offset=flame().sub(homeGrip),targetFlame=new T.Vector3(...target.anchor);
 let saved=[],held=false,elapsed=0,eventSent=false,blockedTime=0,maxGripError=0,flameError=null,returnError=null,reason=null,navigation={};
 function restorePose(){for(const [bone,q] of saved)bone.quaternion.copy(q);saved=[];}
 function basePose(moving,dt){restorePose();actor.moving=moving;runtime._setAnimation(actor,moving?"Walk":"Idle");actor.mixer?.update(dt);actor.group.updateWorldMatrix(true,true);}
 function pose(aim,blend=1){saved=chain.bones.map(b=>[b,b.quaternion.clone()]);return solveArmContact(T,chain,hand().lerp(aim,blend));}
 function follow(){
  if(!held)return;
  const wanted=hand(),world=obj.getWorldPosition(new T.Vector3()).add(wanted.sub(gripWorld()));
  obj.position.copy(parent.worldToLocal(world));obj.updateWorldMatrix(true,true);
  maxGripError=Math.max(maxGripError,gripWorld().distanceTo(hand()));
 }
 function homeObject(){obj.position.copy(home);obj.quaternion.copy(homeRotation);obj.updateWorldMatrix(true,true);held=false;}
 function carryPose(){if(task.tiltRadians){obj.quaternion.copy(homeRotation);obj.updateWorldMatrix(true,true);}pose(actor.group.localToWorld(new T.Vector3(.20,1.12,-.28)));follow();}
 function valid(){return obj.parent===parent&&target.object.parent&&source.isLit()&&!actor.life?.dead;}
 const adapter={
  ready:()=>valid()&&!target.isLit(),
  valid,
  approach(id,dt,carrying){
   const stance=id===source.id?task.sourceStance:task.targetStance;
   const p=actor.group.position,dx=stance[0]-p.x,dz=stance[1]-p.z,dist=Math.hypot(dx,dz);
   let moving=false;
   if(task.navigate){
    const result=householdWalk(runtime,actor,[stance[0],stance[1]],dt,navigation);
    if(result==="blocked")return "blocked";
    if(result==="arrived")runtime._face(actor,-Math.sin(stance[2]),-Math.cos(stance[2]),dt);
    moving=actor.moving;
   }else if(dist>.035){
    const step=Math.min(dist,actor.speed*dt),before=dist;
    moving=runtime._move(actor,dx/dist*step,dz/dist*step,dt);
    runtime._face(actor,dx,dz,dt);
    blockedTime=Math.hypot(stance[0]-p.x,stance[1]-p.z)<before-.001?0:blockedTime+dt;
    if(blockedTime>3)return "blocked";
   }else{
    if(runtime._blocked(actor,stance[0],stance[1])){blockedTime+=dt;if(blockedTime>3)return "blocked";}
    else{p.x=stance[0];p.z=stance[1];blockedTime=0;}
    runtime._face(actor,-Math.sin(stance[2]),-Math.cos(stance[2]),dt);
   }
   p.y=runtime.heightAt(p.x,p.z)+.14;
   basePose(moving,dt);if(carrying)carryPose();
   const turn=Math.abs(Math.atan2(Math.sin(actor.group.rotation.y-stance[2]),Math.cos(actor.group.rotation.y-stance[2])));
   return Math.hypot(stance[0]-p.x,stance[1]-p.z)<.04&&turn<.06?"arrived":"moving";
  },
  play(){elapsed=0;eventSent=false;blockedTime=0;return true;},
  contact(state,dt){
   elapsed+=dt;basePose(false,dt);
   const blend=Math.min(1,elapsed/.45);
   let contactOffset=offset;
   if(state==="ignite"&&held&&task.tiltRadians){
    // A technical contact overlay, not a new authored animation. Tilt the
    // real portable marker toward the target and recompute its world offset.
    const yaw=task.targetStance[2],angle=task.tiltRadians;
    const direction=new T.Vector3(-Math.sin(yaw)*Math.sin(angle),Math.cos(angle),-Math.cos(yaw)*Math.sin(angle));
    const worldRotation=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),direction);
    const localRotation=parent.getWorldQuaternion(new T.Quaternion()).invert().multiply(worldRotation);
    obj.quaternion.copy(homeRotation).slerp(localRotation,blend);obj.updateWorldMatrix(true,true);
    contactOffset=flame().sub(gripWorld());
   }
   const aim=state==="ignite"?targetFlame.clone().sub(contactOffset):homeGrip.clone();
   const residual=pose(aim,blend);
   if(held)follow();
   if(!eventSent&&elapsed>=.60){
    if(residual>.055){reason="hand-unreachable";return "invalid";}
    eventSent=true;return "contact";
   }
   return eventSent&&elapsed>=.95?"done":null;
  },
  grabLitSource(){if(!source.isLit()||hand().distanceTo(gripWorld())>.055)return false;held=true;follow();return true;},
  flameContact(){flameError=flame().distanceTo(targetFlame);return held&&source.isLit()&&flameError<=.065;},
  ignite(){return target.ignite();},
  returnSource(){if(!held||gripWorld().distanceTo(homeGrip)>.055)return false;homeObject();returnError=obj.position.distanceTo(home);return true;},
  abortCarry:homeObject,
  resume(){restorePose();actor.moving=false;}
 };
 const action=new FireLightingAction({actor:actor.definition.id,source:source.id,target:target.id,adapter,reservations:runtime.objectReservations});
 if(!action.start())return null;
 return {action,restorePose,tick(dt){restorePose();const result=action.tick(dt);actor.state="fire-"+result;return result;},cancel(why){action.cancel(why);restorePose();},snapshot:()=>({phase:action.state,reason:reason||action.reason||null,held,lit:action.lit,maxGripError,flameError,returnError})};
}
export function cancelNpcFire(actor,why){
 if(!actor.fireWork)return;actor.fireWork.cancel(why);actor.fireDiagnostic=actor.fireWork.snapshot();actor.fireWork=null;
}
export function tickNpcFire(runtime,actor,dt,night){
 if(!actor.definition.fireTask)return false;
 const task=actor.definition.fireTask;
 if(!actor.fireWork){
  if(!night)return false;
  actor.fireRetry=Math.max(0,(actor.fireRetry||0)-dt);
  if(actor.fireRetry>0||actor.routeIndex!==task.routeIndex||Math.hypot(actor.group.position.x-task.sourceStance[0],actor.group.position.z-task.sourceStance[1])>1.8)return false;
  const records=runtime.getActionObjects(),source=records.find(o=>o.id===task.sourceId&&o.kind==="fire-source"),target=records.find(o=>o.id===task.targetId&&o.kind==="fire-target");
  if(!source||!target){actor.fireDiagnostic={phase:"waiting-for-objects"};actor.fireRetry=.6;return false;}
  if(target.isLit())return false;
  actor.fireWork=createNpcFireSession(runtime,actor,task,source,target);
  if(!actor.fireWork){actor.fireDiagnostic={phase:"unavailable"};actor.fireRetry=3;return false;}
 }
 const state=actor.fireWork.tick(dt);actor.fireDiagnostic=actor.fireWork.snapshot();
 if(state==="done"||state==="cancelled"){actor.fireWork=null;actor.fireRetry=4;}
 return true;
}
