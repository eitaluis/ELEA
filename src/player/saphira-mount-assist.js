import {validateAssistSamples} from "../core/mount-sequence.js?v=mount-assist-calibration-v1-20261202";
// Local-only pose preview. Explicit rig markers required; never guess bones or modify the source GLB.
export function inspectMountRig(T,root,visual){
 root.updateWorldMatrix(true,true);const bones=[];visual.traverse(b=>{if(!b.isBone)return;const p=root.worldToLocal(b.getWorldPosition(new T.Vector3()));bones.push({name:b.name,parent:b.parent?.name||null,position:p.toArray(),localPosition:b.position.toArray(),localQuaternion:b.quaternion.toArray()});});
 return {axis:"+X forward, +Y up, +Z right",bones};
}
export function createMountAssistPreview(T,root,visual,profile){
 const vector=(v,n)=>Array.isArray(v)&&v.length===n&&v.every(Number.isFinite);
 if(!profile||!["left","right"].includes(profile.side)||!Array.isArray(profile.bones)||!profile.bones.length||profile.bones.length>80||!Array.isArray(profile.paws)||profile.paws.length!==4)throw Error("Perfil de assistência incompleto.");
 const bones=new Map(),duplicates=new Set();visual.traverse(b=>{if(!b.isBone)return;if(bones.has(b.name))duplicates.add(b.name);bones.set(b.name,b);});
 const lookup=name=>{const b=bones.get(name);if(!b||duplicates.has(name))throw Error("Osso ausente ou ambíguo: "+name);return b;};
 const used=new Set(),edits=profile.bones.map(e=>{
  if(!e||typeof e.name!=="string"||used.has(e.name)||!vector(e.quaternion,4)||Math.abs(Math.hypot(...e.quaternion)-1)>.002||(e.position!==undefined&&!vector(e.position,3)))throw Error("Transformação de osso inválida.");
  used.add(e.name);const b=lookup(e.name),q0=b.quaternion.clone(),q1=new T.Quaternion().fromArray(e.quaternion).normalize(),p0=b.position.clone(),p1=e.position?new T.Vector3().fromArray(e.position):p0.clone();
  if(q0.angleTo(q1)>Math.PI*.6||p0.distanceTo(p1)>2)throw Error("Transformação fora do envelope técnico.");
  return {b,q0,q1,p0,p1};
 });
 const marker=m=>{if(!m||!vector(m.offset,3))throw Error("Marcador inválido.");return {b:lookup(m.bone),offset:new T.Vector3().fromArray(m.offset)};};
 const seat=marker(profile.seat),paws=profile.paws.map(marker);
 if(new Set(paws.map(p=>p.b)).size!==4||!vector(profile.seat.up,3)||Math.abs(Math.hypot(...profile.seat.up)-1)>.002)throw Error("Contatos ou orientação do assento inválidos.");
 const upOffset=new T.Vector3().fromArray(profile.seat.up);
 function apply(t){for(const e of edits){e.b.quaternion.copy(e.q0).slerp(e.q1,t);e.b.position.copy(e.p0).lerp(e.p1,t);}root.updateWorldMatrix(true,true);}
 const point=m=>root.worldToLocal(m.b.localToWorld(m.offset.clone()));
 function frame(){const p=point(seat),u=root.worldToLocal(seat.b.localToWorld(seat.offset.clone().add(upOffset))).sub(p).normalize();return {seat:p.toArray(),up:u.toArray(),paws:paws.map(m=>point(m).toArray())};}
 let report;try{const samples=[];for(let i=0;i<=24;i++){apply(i/24);samples.push(frame());}report=validateAssistSamples(samples,profile.side);}finally{apply(0);}
 let time=0,state="lowering",disposed=false;
 return {report,active:()=>!disposed&&state!=="done",raise(){if(disposed||state!=="held")return false;time=0;state="raising";return true;},update(dt){if(disposed||state==="done"||!report.ok)return;time=Math.min(1.4,time+Math.max(0,Math.min(.1,Number(dt)||0)));const p=time/1.4,e=p*p*(3-2*p);apply(state==="raising"?1-e:state==="held"?1:e);if(time>=1.4){if(state==="lowering")state="held";else if(state==="raising")state="done";}},snapshot:()=>({state,report,qaOnly:true,releaseAllowed:false}),dispose(){if(disposed)return;disposed=true;apply(0);}};
}
