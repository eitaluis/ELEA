// Exact surface anchor calibrated against the pinned BlackDragonV6 GLB (not H12).
// Vertex/triangle identity is part of the contract; never guess a replacement.
export const V6_SURFACE_SEAT=Object.freeze({mesh:"DragonMesh",triangle:18091,indices:Object.freeze([17295,20201,13860]),bary:Object.freeze([.5803732443311165,.26657607452604937,.15305068114283413]),groundTime:11,vertexCount:22080});
export function createBlackDragonSeatPilot(T,root,visual){
 const candidates=[];visual.traverse(o=>{if(o.isSkinnedMesh&&o.name===V6_SURFACE_SEAT.mesh)candidates.push(o);});
 if(candidates.length!==1)return null;
 const mesh=candidates[0],g=mesh.geometry,i=g?.index,c=V6_SURFACE_SEAT;
 if(!i||g?.attributes?.position?.count!==c.vertexCount||i.count<=c.triangle*3+2||c.indices.some((v,k)=>i.getX(c.triangle*3+k)!==v)||typeof mesh.getVertexPosition!=="function")return null;
 const scratch=new T.Vector3(),out=new T.Vector3(),local=new T.Vector3();
 function point(target=new T.Vector3()){
  root.updateWorldMatrix(true,true);root.updateMatrixWorld(true);out.set(0,0,0);
  for(let k=0;k<3;k++){mesh.getVertexPosition(c.indices[k],scratch);mesh.localToWorld(scratch);out.addScaledVector(scratch,c.bary[k]);}
  if(![out.x,out.y,out.z].every(Number.isFinite))return null;
  local.copy(out);root.worldToLocal(local);
  if(![local.x,local.y,local.z].every(Number.isFinite)||Math.hypot(local.x,local.z)>8||local.y<1||local.y>8)return null;
  return target.copy(out);
 }
 return {point,report(){const p=point();return {ok:false,anchorVerified:!!p,reason:p?"surface-anchor-only-rider-pose-not-validated":"surface-anchor-out-of-envelope",world:p?[p.x,p.y,p.z]:null,local:p?[local.x,local.y,local.z]:null,triangle:c.triangle,indices:[...c.indices],groundTime:c.groundTime,releaseAllowed:false};}};
}


// Exact eight changed rotations from the approved Seat_V4_QA pose.
// All other bones keep the production GLB's pre-animation local transforms.
const RIDER_ROTATIONS=Object.freeze({
 LeftArm:[.4025888,-.1095792,-.0308219,.9082757],LeftForeArm:[.1000709,-.0136475,.0786729,.9917712],
 RightArm:[.4025888,.1095793,.0308219,.9082757],RightForeArm:[.100071,.0136474,-.078673,.9917712],
 LeftUpLeg:[-.0713823,.2111463,.8600809,-.4588929],LeftLeg:[-.2836866,-.0188109,-.1812257,.9414485],
 RightUpLeg:[.0713822,.2111463,.8600809,.4588929],RightLeg:[-.2836868,.018811,.1812258,.9414485]
});
export function createBlackDragonRiderPose(T,actor){
 const bones=new Map(),rest=[];let duplicate=false;
 actor.model?.traverse(b=>{if(!b.isBone)return;if(bones.has(b.name))duplicate=true;bones.set(b.name,b);rest.push({b,p:b.position.clone(),q:b.quaternion.clone(),s:b.scale.clone()});});
 const hips=bones.get("Hips");if(duplicate||!hips||!Object.keys(RIDER_ROTATIONS).every(k=>bones.has(k)))return null;
 let active=false;const offset=new T.Vector3(),seatUp=new T.Vector3();
 function restore(){for(const {b,p,q,s} of rest){b.position.copy(p);b.quaternion.copy(q);b.scale.copy(s);}}
 return {begin(){if(active)return true;actor.injuryPose?.reset();actor.combatAnimation?.sync(null,0);actor.mixer.stopAllAction();actor.activeAction=null;restore();for(const [n,q] of Object.entries(RIDER_ROTATIONS))bones.get(n).quaternion.fromArray(q).normalize();active=true;return true;},
 follow(surface,yaw,attitude={}){if(!active||!surface||![surface.x,surface.y,surface.z,yaw].every(Number.isFinite))return false;actor.root.rotation.set(Number(attitude.pitch)||0,yaw,-(Number(attitude.bank)||0),"YXZ");actor.root.updateMatrixWorld(true);hips.getWorldPosition(offset).sub(actor.root.getWorldPosition(new T.Vector3()));actor.root.position.copy(surface).sub(offset);seatUp.set(0,.19,0).applyQuaternion(actor.root.quaternion);actor.root.position.add(seatUp);actor.root.updateMatrixWorld(true);return true;},
 end(){if(!active)return;actor.root.rotation.set(0,actor.root.rotation.y,0,"XYZ");restore();active=false;actor.activeAction=null;actor._setAnimation("Idle",0);actor.mixer.update(0);},
 get active(){return active;}};
}
export function blackDragonPilotClip(state,motion){
 if(motion?.mounted){if(state==="idle"||motion.height<4&&["takeoff","land"].includes(state))return "ground";return ["fly","hover","glide"].includes(motion.visualState)?motion.visualState:"hover";}
 return ["takeoff","land","hold"].includes(state)?"hover":state==="fly"?"fly":"idle";
}
