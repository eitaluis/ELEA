import {TransportAction,transportClips as C} from './object-actions.mjs?v=transport-pilot-v1';

// Both hands drive the actual existing object. No mesh clone or synthetic prop.
export function gripMidpoint(T,visual){
 const left=visual.getObjectByName('LeftHand'),right=visual.getObjectByName('RightHand');
 if(!left||!right)return null;
 const l=left.getWorldPosition(new T.Vector3()),r=right.getWorldPosition(new T.Vector3());
 return {mid:l.clone().add(r).multiplyScalar(.5),span:l.distanceTo(r)};
}
export function sampleGrip(T,actor,clip,seconds,cloneVisual){
 const probe=new T.Group();probe.scale.copy(actor.group.scale);
 const visual=cloneVisual(actor.visual);probe.add(visual);
 const mixer=new T.AnimationMixer(visual.children[0]);const a=mixer.clipAction(clip);
 a.setLoop(T.LoopOnce,1);a.clampWhenFinished=true;a.play();mixer.setTime(seconds);
 probe.updateMatrixWorld(true);const grip=gripMidpoint(T,visual);
 mixer.stopAllAction();mixer.uncacheRoot(visual.children[0]);return grip;
}
export function createTransportSession(runtime,actor,record,task,cloneVisual){
 const T=runtime.T,object=record.object,parent=object.parent;
 const reject=(reason,detail={})=>{actor.transportDiagnostic={reason,...detail};return null;};
 if(!parent||!record.commitPlacement||record.kind!=='basket'||!record.dimensions?.every(Number.isFinite))return reject('invalid-object');
 const clips=Object.fromEntries(Object.values(C).map(n=>[n,actor.actions.get(n.toLowerCase())?.getClip()]));
 if(Object.values(clips).some(c=>!c))return reject('missing-clips');
 const duration=Object.fromEntries(Object.entries(clips).map(([n,c])=>[n,c.duration]));
 const original=object.position.clone(),originalYaw=object.rotation.y;
 const yaw=task.yaw||0,axis=new T.Vector3(0,1,0),rot=new T.Quaternion().setFromAxisAngle(axis,yaw);
 const pick=sampleGrip(T,actor,clips[C.pick],duration[C.pick]*1.5/3.4,cloneVisual);
 const put=sampleGrip(T,actor,clips[C.put],duration[C.put]*1.6/3.4,cloneVisual);
 if(!pick||!put||Math.abs(pick.span-record.dimensions[0])>.20||Math.abs(pick.mid.y-record.dimensions[1]*.60)>.14)return reject('grip-calibration',{pick:pick&&{mid:pick.mid.toArray(),span:pick.span},put:put&&{mid:put.mid.toArray(),span:put.span},dimensions:record.dimensions});
 const nearest=task.stations.map((s,i)=>({i,d:Math.hypot(original.x-s[0],original.z-s[1])})).sort((a,b)=>a.d-b.d)[0];
 if(!nearest||nearest.d>.08||task.stations.length!==2)return reject('station-mismatch',{original:original.toArray(),stations:task.stations});
 const dest=task.stations[1-nearest.i],settled=new T.Vector3(dest[0],original.y,dest[1]);
 const toRoot=p=>runtime.root.worldToLocal(parent.localToWorld(p.clone()));
 const sourceRoot=toRoot(original),destRoot=toRoot(settled);
 const stance=(floor,grip)=>{
  const offset=grip.mid.clone().applyQuaternion(rot);offset.y=0;
  // Actual character bounds centering shortens forward wrist reach. Respect the
  // basket collider while allowing a small measured reach tolerance.
  const half=record.collider?Math.max(record.collider.maxX-record.collider.minX,record.collider.maxZ-record.collider.minZ)*.5:Math.max(record.dimensions[0],record.dimensions[2])*.5;
  const clearance=actor.radius+half+.025;
  if(offset.length()<clearance)offset.setLength(clearance);
  return new T.Vector3(floor.x-offset.x,floor.y,floor.z-offset.z);
 };
 const from=stance(sourceRoot,pick),to=stance(destRoot,put);
 // Verify reach/clearance before taking ownership. No bypass of normal collisions.
 if(runtime._blocked(actor,from.x,from.z)||runtime._blocked(actor,to.x,to.z))return reject('stance-blocked',{from:from.toArray(),to:to.toArray(),blockers:runtime.colliders.filter(c=>c.active!==false&&[from,to].some(p=>p.x>c.minX-actor.radius&&p.x<c.maxX+actor.radius&&p.z>c.minZ-actor.radius&&p.z<c.maxZ+actor.radius)).map(c=>c.id)});
 let held=false,offset=null,elapsedBlocked=0,phase='approach';
 const current=()=>runtime.getActionObjects().some(r=>r===record)&&object.parent===parent;
 function play(name,loop){
  const next=actor.actions.get(name.toLowerCase());if(!next)return false;
  if(actor.activeAction&&actor.activeAction!==next)actor.activeAction.fadeOut(.12);
  next.reset();next.enabled=true;next.setLoop(loop?T.LoopRepeat:T.LoopOnce,loop?Infinity:1);
  next.clampWhenFinished=!loop;next.setEffectiveTimeScale(1);next.setEffectiveWeight(1);next.fadeIn(.12).play();actor.activeAction=next;
  return true;
 }
 function move(target,dt,carrying){
  const p=actor.group.position;const dx=target.x-p.x,dz=target.z-p.z,d=Math.hypot(dx,dz);
  p.y=target.y;
  if(d>.025){
   const speed=carrying?Math.min(actor.speed,.65):actor.speed;
   const step=Math.min(d,speed*dt);
   const moved=runtime._move(actor,dx/d*step,dz/d*step,dt);
   actor.moving=moved;elapsedBlocked=moved?0:elapsedBlocked+dt;
   if(elapsedBlocked>2||actor.blockedTime>3)return 'blocked';
   // Carry clips keep their own pose while walking; rotate naturally along travel.
   runtime._face(actor,dx,dz,dt);
   if(!carrying)runtime._setAnimation(actor,moved?'Walk':'Idle');
   return moved?'moving':'waiting';
  }
  actor.moving=false;runtime._face(actor,-Math.sin(yaw),-Math.cos(yaw),dt);
  const delta=Math.atan2(Math.sin(actor.group.rotation.y-yaw),Math.cos(actor.group.rotation.y-yaw));
  if(Math.abs(delta)>.035){if(!carrying)runtime._setAnimation(actor,'Idle');return 'waiting';}
  return 'arrived';
 }
 function depositClear(){
  const x=destRoot.x,z=destRoot.z,r=Math.max(record.dimensions[0],record.dimensions[2])*.5+.03;
  return !runtime.colliders.some(c=>c!==record.collider&&c.active!==false&&x+r>c.minX&&x-r<c.maxX&&z+r>c.minZ&&z-r<c.maxZ)
   && !runtime.actors.some(a=>a!==actor&&a.visible&&!a.life.dead&&Math.hypot(a.group.position.x-x,a.group.position.z-z)<a.radius+r);
 }
 function follow(){
  if(!held||!current())return;
  const grip=gripMidpoint(T,actor.visual);if(!grip)return;
  const q=actor.group.getWorldQuaternion(new T.Quaternion());
  const world=grip.mid.add(offset.clone().applyQuaternion(q));
  const p=parent.worldToLocal(world);p.y=Math.max(original.y,p.y);
  object.position.copy(p);object.rotation.y=actor.group.rotation.y-yaw+originalYaw;
 }
 const adapter={
  available:current,
  approach:(_,dt)=>move(from,dt,false),
  play,
  clipTime:()=>actor.activeAction?.time,
  grab(){
   if(!current())return false;
   const grip=gripMidpoint(T,actor.visual);if(!grip)return false;
   const p=object.getWorldPosition(new T.Vector3()),delta=p.clone().sub(grip.mid);
   // Contact must already be close; do not jump an object into the hands.
   if(Math.hypot(delta.x,delta.z)>.10||Math.abs(-delta.y-record.dimensions[1]*.6)>.15)return false;
   offset=delta.applyQuaternion(actor.group.getWorldQuaternion(new T.Quaternion()).invert());
   held=true;if(record.collider)record.collider.active=false;return true;
  },
  moveTo:(_,dt)=>move(to,dt,true),
  canDeposit:depositClear,
  deposit(){
   follow();
   if(!current()||!depositClear()||object.position.distanceTo(settled)>.15)return false;
   if(!record.commitPlacement(settled.toArray(),originalYaw))return false;
   held=false;return true;
  },
  abortCarry(){if(current()){object.position.copy(original);object.rotation.set(0,originalYaw,0);if(record.collider)record.collider.active=true;}held=false;},
  finish(){actor.moving=false;actor.blockedTime=0;runtime._setAnimation(actor,'Idle');}
 };
 const action=new TransportAction({actorId:actor.definition.id,objectId:record.id,destination:dest,adapter,reservations:runtime.objectReservations,clips:duration});
 if(!action.start())return reject('reservation-refused');
 actor.transportDiagnostic={reason:'started',from:from.toArray(),to:to.toArray(),dimensions:record.dimensions};
 return {action,follow,tick(dt){actor.mixer.update(dt);follow();const state=action.tick(dt);follow();phase=state;actor.state='transport-'+state;return state;},cancel(reason){action.cancel(reason);}};
}
