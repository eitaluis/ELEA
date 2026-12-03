import {V18_NATIVE} from "./saphira-native-contract.mjs?v=saphira-native-variant-v18-20261203";
import {createCalibratedAssistPreview} from "./h12-mount-ik.js?v=h12-deep-preview-v2-20261203";
import {inspectMountRig,createMountAssistPreview} from "./saphira-mount-assist.js?v=mount-assist-fit-v2-20261202";
import {summarizePoseBounds} from "./saphira-envelope.js?v=saphira-envelope-qa-v1-20261202";
import {buildLivingIdle} from "./saphira-idle.mjs?v=saphira-living-idle-20261202";
// Shared native visual; one downloaded model, independent skinned instances.
// H12 is an approved candidate for integration, not a final actor or collision rig.
import {nativeFlightClip,nativeFlightPoseClip,nativeRecallConfig,recallVisualMode} from "./saphira-motion.js?v=saphira-flight-assist-pilot-v1-20261203";
import {GLTFLoader} from "three/addons/loaders/GLTFLoader.js";
import {limitModelTextures} from "../core/mobile-memory.mjs?v=mobile-residency-v2";
import {clone} from "three/addons/utils/SkeletonUtils.js";
import {validateLocalGlb,findPreviewPlacement} from "./saphira-local-preview.js?v=saphira-v24-world-qa-20261203";
import {createH12SeatPilot} from "./h12-seat-pilot.mjs?v=saphira-direct-mount-v3-20261203";
const CLIP="Ground_Compact_H11_Test";

function releaseShared(root){
 const geometries=new Set(),materials=new Set(),textures=new Set(),skeletons=new Set();
 root.traverse(o=>{
  if(o.geometry)geometries.add(o.geometry);
  if(o.isSkinnedMesh&&o.skeleton)skeletons.add(o.skeleton);
  for(const m of Array.isArray(o.material)?o.material:[o.material]){
   if(!m)continue;materials.add(m);
   for(const v of Object.values(m))if(v?.isTexture)textures.add(v);
  }
 });
 for(const s of skeletons)s.dispose();
 for(const g of geometries)g.dispose();
 for(const m of materials)m.dispose();
 const images=new Set();
 for(const t of textures){t.dispose();if(t.image)images.add(t.image);}
 for(const image of images)image.close?.();
 root.removeFromParent();
}
export async function loadNativeSaphira(THREE,{invite,mobile,fetcher=fetch,assetBase=document.baseURI}){
 const response=await fetcher(new URL("./api/private-assets/saphira",assetBase),{
  method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({invite,quality:mobile?"mobile":"desktop"}),cache:"no-store",signal:AbortSignal.timeout(60000)
 });
 if(!response.ok){let message="Saphira indisponível no servidor privado.";try{message=(await response.json()).error||message;}catch{}throw Error(message);}
 const bytes=await response.arrayBuffer();
 const isV18=bytes.byteLength===V18_NATIVE.size;
 const description=validateLocalGlb(bytes,{allowV17QA:isV18});
 if(isV18){const hash=await crypto.subtle.digest("SHA-256",bytes);const hex=Array.from(new Uint8Array(hash),n=>n.toString(16).padStart(2,"0")).join("");if(hex!==V18_NATIVE.sha256||description.skins[0].joints.length!==V18_NATIVE.joints)throw Error("Modelo V18 incompatível.");}
 const version=isV18?"V18":"H12";
 const gltf=await new GLTFLoader().parseAsync(bytes,""),base=gltf.scene;
 const textureBudget=mobile?limitModelTextures(base,1024):null;
 const clip=gltf.animations.find(a=>a.name===(isV18?V18_NATIVE.idle:CLIP));
 let boneCount=0,meshCount=0,disposed=false;
 base.traverse(o=>{if(o.isBone)boneCount++;if(o.isMesh){meshCount++;o.castShadow=true;o.receiveShadow=true;if(o.isSkinnedMesh)o.frustumCulled=false;}});
 if(!clip||boneCount!==(isV18?V18_NATIVE.joints:350)||!meshCount){releaseShared(base);throw Error("Rig de Saphira incompatível.");}
 const rootNames=[];base.traverse(o=>{if(!o.parent||o.parent===base||o.isBone&&!o.parent?.isBone)rootNames.push(o.name);});
 const flight=isV18?null:nativeFlightClip(gltf.animations,rootNames);
 const poseFlight=!isV18&&!flight?nativeFlightPoseClip(gltf.animations):null;
 const flightMode=flight?"animated":poseFlight?"pose":null;
 const livingIdle=isV18?clip:(buildLivingIdle(THREE,clip,base)||clip);
 const instances=new Set();
 const stats={status:"native-saphira-"+version.toLowerCase()+"-candidate",version,finalAsset:false,boneCount,meshCount,fileBytes:bytes.byteLength,clips:[...gltf.animations.map(a=>a.name),...(livingIdle===clip?[]:[livingIdle.name])],distribution:"authorized-private-server",quality:mobile?"mobile":"desktop",textureBudget};
 function create(){
  if(disposed)throw Error("Modelo de Saphira descartado.");
  const root=new THREE.Group(),visual=clone(base),mixer=new THREE.AnimationMixer(visual);
  root.name="Saphira "+version+" · visual";root.userData.eleaSaphiraNative=true;
  // GLB faces -Z; shared companion runtime uses +X as forward.
  visual.rotation.y=-Math.PI/2;root.add(visual);
  const idleAction=mixer.clipAction(livingIdle),flightAction=(flight||poseFlight)?mixer.clipAction(flight||poseFlight):null;
  let activeAction=idleAction,action="idle",mountPreview=null,seatPilot=null;idleAction.play();mixer.update(0);root.updateMatrixWorld(true);
  const box=new THREE.Box3().setFromObject(root,true);
  if(!Number.isFinite(box.min.y)){mixer.stopAllAction();root.remove(visual);throw Error("Limites de Saphira inválidos.");}
  visual.position.y-=box.min.y;
  const radius=Math.max(isV18?V18_NATIVE.radius:36,Math.hypot(Math.max(Math.abs(box.min.x),Math.abs(box.max.x)),Math.max(Math.abs(box.min.z),Math.abs(box.max.z)))+2);
  const instance={root,capabilities:{version,mount:false,mountPilot:!isV18,mountAssist:!isV18,flight:!!flight,recall:!isV18,flightMode:flightMode||(!isV18?"compact-pilot":null),flightClip:(flight||poseFlight)?.name||null,radius,recallConfig:nativeRecallConfig(flightMode==="pose"?Math.max(44,radius):radius)},
   setRecallState(state){if(mountPreview?.active())return false;const requested=flightAction?recallVisualMode(state,flightMode):"idle",next=requested==="fly"?flightAction:idleAction;if(!next)return false;if(next!==activeAction){next.reset().setEffectiveWeight(1).setEffectiveTimeScale(1).play();activeAction.crossFadeTo(next,.35,false);activeAction=next;action=requested;}return true;},
   preparePilotSeat(){if(isV18||mountPreview?.active()||action!=="idle")return false;try{seatPilot=seatPilot||createH12SeatPilot(THREE,root,visual);return !!seatPilot?.point();}catch(e){seatPilot=null;return false;}},
   pilotSeatPoint(target){return seatPilot?.point(target)||null;},
   inspectMountRig(){return isV18?{ok:false,reason:"V18-mount-not-calibrated"}:inspectMountRig(THREE,root,visual);},
   previewMountAssist(profile){if(isV18)return {ok:false,reason:"V18-mount-not-calibrated"};if(action!=="idle"||mountPreview?.active())return {ok:false,reason:"not-idle"};mountPreview?.dispose();const p=createMountAssistPreview(THREE,root,visual,profile);if(!p.report.ok){p.dispose();return p.report;}mountPreview=p;return p.report;},
   previewCalibratedMountAssist(side,deep=false){if(isV18)return {ok:false,reason:"V18-mount-not-calibrated"};if(action!=="idle"||mountPreview?.active())return {ok:false,reason:"not-idle"};mountPreview?.dispose();mountPreview=null;const p=createCalibratedAssistPreview(THREE,root,visual,side,deep);if(!p.report.ok)return p.report;mountPreview=p;return p.report;},
   raiseMountAssist(){return mountPreview?.raise()||false;},
   cancelMountAssist(){mountPreview?.dispose();mountPreview=null;},
   mountAssistActive(){return mountPreview?.active()||false;},
   snapshot(){return {version,animation:action,idleClip:livingIdle.name,flight:!!flight,recall:!isV18,flightMode:flightMode||(!isV18?"compact-pilot":null),flightClip:(flight||poseFlight)?.name||null,radius,mountAssist:mountPreview?.snapshot()||null};},
   update(dt){if(mountPreview?.active()){mountPreview.update(dt);return;}if(mountPreview){mountPreview.dispose();mountPreview=null;}mixer.update(dt);},dispose(){
   if(!instances.delete(instance))return;
   mountPreview?.dispose();mountPreview=null;
   mixer.stopAllAction();mixer.uncacheRoot(visual);
   const skeletons=new Set();visual.traverse(o=>{if(o.isSkinnedMesh&&o.skeleton)skeletons.add(o.skeleton);});
   for(const s of skeletons)s.dispose();
   root.removeFromParent();
  }};
  instances.add(instance);return instance;
 }
 let measuredRadius=null,poseEnvelope=null;
 function placementRadius(){if(measuredRadius===null){const probe=create();try{measuredRadius=probe.capabilities.radius;}finally{probe.dispose();}}return measuredRadius;}
 // Only invoked explicitly in an authorized local session; never on the boot/frame path.
 function measureEnvelope(){
  if(disposed)throw Error("Modelo de Saphira descartado.");
  if(poseEnvelope)return poseEnvelope;
  const root=new THREE.Group(),visual=clone(base),mixer=new THREE.AnimationMixer(visual);
  visual.rotation.y=-Math.PI/2;root.add(visual);
  try{
   const reference=mixer.clipAction(livingIdle);reference.play();mixer.setTime(0);root.updateMatrixWorld(true);
   const zero=new THREE.Box3().setFromObject(root,true).min.y;if(!Number.isFinite(zero))throw Error("Limites inválidos");
   visual.position.y-=zero;reference.stop();
   const measure=c=>{if(!c)return null;const action=mixer.clipAction(c);action.reset().play();action.setLoop(THREE.LoopOnce,1);action.clampWhenFinished=true;const samples=[];
    for(let i=0;i<=12;i++){mixer.setTime(c.duration*i/12);root.updateMatrixWorld(true);const b=new THREE.Box3().setFromObject(root,true);samples.push({min:b.min.toArray(),max:b.max.toArray()});}
    action.stop();const bounds=summarizePoseBounds(samples);if(!bounds)throw Error("Limites de pose inválidos");return {clip:c.name,...bounds};};
   const ground=measure(clip),idle=measure(livingIdle),air=measure(flight||poseFlight);
   // No guessed landing clip, rider attachment or contact geometry.
   poseEnvelope={ground,idle,air,safetyRadius:Math.max(ground.safetyRadius,idle.safetyRadius,air?.safetyRadius||36,placementRadius()),landingClipVerified:false,riderAnchorVerified:false,contactHullVerified:false,releaseAllowed:false,kind:"sampled-private-visual-bounds"};
   return poseEnvelope;
  }finally{mixer.stopAllAction();mixer.uncacheRoot(visual);const skeletons=new Set();visual.traverse(o=>{if(o.isSkinnedMesh&&o.skeleton)skeletons.add(o.skeleton);});for(const s of skeletons)s.dispose();root.remove(visual);}
 }
 return {measureEnvelope,stats,clips:livingIdle===clip?gltf.animations:[...gltf.animations,livingIdle],create,placementRadius,dispose(){if(disposed)return;disposed=true;for(const i of [...instances])i.dispose();releaseShared(base);}};
}
export function placeNativeSaphira(city,origin,safePoint,radius=36){
 return findPreviewPlacement(city,origin,safePoint,radius);
}
export function attachNativeSaphira(actor,factory,placement){
 const originals=actor.root.children.map(o=>[o,o.visible]);
 const stats=actor.stats,clips=actor.clips;
 const instance=factory.create();
 for(const [o] of originals)o.visible=false;
 actor.root.add(instance.root);actor.root.name="Saphira · "+factory.stats.version;
 actor.root.position.set(placement.ground.x,placement.ground.y,placement.ground.z);
 actor.stats=factory.stats;actor.clips=factory.clips;
 return {capabilities:instance.capabilities,preparePilotSeat:()=>instance.preparePilotSeat(),pilotSeatPoint:target=>instance.pilotSeatPoint(target),inspectMountRig:()=>instance.inspectMountRig(),previewMountAssist:p=>instance.previewMountAssist(p),previewCalibratedMountAssist:(side,deep=false)=>instance.previewCalibratedMountAssist(side,deep),raiseMountAssist:()=>instance.raiseMountAssist(),cancelMountAssist:()=>instance.cancelMountAssist(),mountAssistActive:()=>instance.mountAssistActive(),setRecallState:state=>instance.setRecallState(state),snapshot:()=>instance.snapshot(),update:dt=>instance.update(dt),dispose(){instance.dispose();for(const [o,v] of originals)o.visible=v;actor.stats=stats;actor.clips=clips;}};
}
