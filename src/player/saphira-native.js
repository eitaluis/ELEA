import {V18_NATIVE,V24_NATIVE,BLACK_DRAGON_V6_NATIVE,BLACK_DRAGON_V7_NATIVE} from "./saphira-native-contract.mjs?v=black-dragon-v7-private-v1";
import {createBlackDragonAssistQA} from "./black-dragon-assist-qa.mjs?v=black-dragon-assist-qa-v1";
import {createV24Assist} from "./saphira-v24-assist.mjs?v=saphira-v24-native-qa-20261204";
import {createCalibratedAssistPreview} from "./h12-mount-ik.js?v=h12-deep-preview-v2-20261203";
import {inspectMountRig,createMountAssistPreview} from "./saphira-mount-assist.js?v=mount-assist-fit-v2-20261202";
import {summarizePoseBounds} from "./saphira-envelope.js?v=saphira-envelope-qa-v1-20261202";
import {buildLivingIdle} from "./saphira-idle.mjs?v=saphira-living-idle-20261202";
// Shared native visual; one downloaded model, independent skinned instances.
// H12 is an approved candidate for integration, not a final actor or collision rig.
import {nativeFlightClip,nativeFlightPoseClip,nativeRecallConfig,recallVisualMode} from "./saphira-motion.js?v=saphira-flight-assist-pilot-v1-20261203";
import {GLTFLoader} from "three/addons/loaders/GLTFLoader.js";
import {makePrivateMobileImages} from "../core/private-mobile-image-import.mjs?v=saphira-v7-limited-decode-qa1";
import {limitModelTextures} from "../core/mobile-memory.mjs?v=mobile-residency-v2";
import {clone} from "three/addons/utils/SkeletonUtils.js";
import {validateLocalGlb,findPreviewPlacement} from "./saphira-local-preview.js?v=black-dragon-v7-local-qa-v1";
import {createH12SeatPilot} from "./h12-seat-pilot.mjs?v=saphira-direct-mount-v3-20261203";
import {createBlackDragonSeatPilot,blackDragonPilotClip,V6_SURFACE_SEAT} from "./black-dragon-v6-seat.mjs?v=black-dragon-v6-solo-pilot-v5";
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
export async function loadNativeSaphira(THREE,{invite,mobile,variant,expectedVersion,qa=variant==="V24",allowV6Pilot=false,allowAssistQA=false,allowSequenceQA=false,allowMotionQA=false,fetcher=fetch,assetBase=document.baseURI}){
 const response=await fetcher(new URL("./api/private-assets/saphira",assetBase),{
  method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({invite,quality:mobile?"mobile":"desktop",...(variant?{variant}:{}),...(expectedVersion?{expectedVersion}:{})}),cache:"no-store",signal:AbortSignal.timeout(60000)
 });
 if(!response.ok){let message="Saphira indisponível no servidor privado.";try{message=(await response.json()).error||message;}catch{}const error=Error(message);error.status=response.status;throw error;}
 const bytes=await response.arrayBuffer();
 const isV18=bytes.byteLength===V18_NATIVE.size;
 const isV24=bytes.byteLength===V24_NATIVE.size;if((variant==="V24"||expectedVersion==="V24")&&!isV24)throw Error("Tamanho V24 incompatível.");
 const isV6=expectedVersion==="BlackDragonV6"&&bytes.byteLength===BLACK_DRAGON_V6_NATIVE.size;
 if(expectedVersion==="BlackDragonV6"&&!isV6)throw Error("Tamanho Black Dragon V6 incompatível.");
 const isV7=expectedVersion==="BlackDragonV7"&&bytes.byteLength===BLACK_DRAGON_V7_NATIVE.size;
 if(expectedVersion==="BlackDragonV7"&&!isV7)throw Error("Tamanho Black Dragon V7 incompatível.");
 const blackDragon=isV6||isV7,candidate=isV7?BLACK_DRAGON_V7_NATIVE:isV6?BLACK_DRAGON_V6_NATIVE:isV24?V24_NATIVE:isV18?V18_NATIVE:null,isH12=!candidate;
 const description=validateLocalGlb(bytes,{allowV17QA:isV18,allowV24QA:isV24,allowBlackDragonV6:isV6,allowBlackDragonV7:isV7});
 if(candidate){const hash=await crypto.subtle.digest("SHA-256",bytes);const hex=Array.from(new Uint8Array(hash),n=>n.toString(16).padStart(2,"0")).join("");if(hex!==candidate.sha256||description.skins[0].joints.length!==candidate.joints)throw Error("Modelo "+candidate.version+" incompatível.");}
 const version=candidate?.version||"H12";
 if(expectedVersion&&version!==expectedVersion)throw Error("Versão de Saphira diferente do servidor. Recarregue o jogo.");
 const loader=new GLTFLoader();
 const staged=mobile&&isV7&&new URLSearchParams(globalThis.location?.search).get("mobilePrivateImageQA")!=="0"?makePrivateMobileImages({THREE,cap:1024}):null;
 if(staged)loader.register(parser=>{parser.textureLoader=staged.loader;return {name:"ELEA_PRIVATE_V7_MOBILE_IMAGE_IMPORT"};});
 const gltf=await loader.parseAsync(bytes,""),base=gltf.scene;
 if(staged&&(staged.stats.failed||staged.stats.decoded!==2)){releaseShared(base);throw Error("Texturas da Saphira não carregaram. O modelo original foi preservado.");}
 const textureBudget=mobile?{...limitModelTextures(base,1024),...(staged?{privateImageImport:{...staged.stats}}:{})}:null;
 const clip=gltf.animations.find(a=>a.name===(candidate?.idle||CLIP));
 let boneCount=0,meshCount=0,disposed=false;
 base.traverse(o=>{if(o.isBone)boneCount++;if(o.isMesh){meshCount++;o.castShadow=true;o.receiveShadow=true;if(o.isSkinnedMesh)o.frustumCulled=false;}});
 if(!clip||boneCount!==(candidate?.joints||350)||!meshCount||(blackDragon&&!Object.values(candidate.clips).every(name=>gltf.animations.some(a=>a.name===name)))){releaseShared(base);throw Error("Rig de Saphira incompatível.");}
 const rootNames=[];base.traverse(o=>{if(!o.parent||o.parent===base||o.isBone&&!o.parent?.isBone)rootNames.push(o.name);});
 const v6Pilot=blackDragon&&allowV6Pilot===true,v7Gait=isV7&&v6Pilot,v7AssistQA=isV7&&v6Pilot&&allowAssistQA===true,sequenceQA=isV7&&v6Pilot&&allowSequenceQA===true,motionQA=isV7&&v6Pilot&&allowMotionQA===true;
 const flight=isH12?nativeFlightClip(gltf.animations,rootNames):v6Pilot?gltf.animations.find(a=>a.name===candidate.clips.fly):null;
 const v6Glide=v6Pilot?gltf.animations.find(a=>a.name===candidate.clips.glide):null,v6Hover=v6Pilot?gltf.animations.find(a=>a.name===candidate.clips.hover):null;
 const poseFlight=isH12&&!flight?nativeFlightPoseClip(gltf.animations):null;
 const flightMode=flight?"animated":poseFlight?"pose":null;
 const livingIdle=isH12?(buildLivingIdle(THREE,clip,base)||clip):clip;
 const walk=isV24?gltf.animations.find(a=>a.name===V24_NATIVE.walk):null;
 const assistClips=isV24?Object.fromEntries(["left","right"].map(k=>[k,gltf.animations.find(a=>a.name===V24_NATIVE[k])])):null;
 if(isV24&&(!walk||!assistClips.left||!assistClips.right)){releaseShared(base);throw Error("Clipes V24 incompatíveis.");}
 const instances=new Set();
 const stats={status:"native-saphira-"+version.toLowerCase()+"-candidate",version,finalAsset:false,boneCount,meshCount,fileBytes:bytes.byteLength,clips:[...gltf.animations.map(a=>a.name),...(livingIdle===clip?[]:[livingIdle.name])],distribution:"authorized-private-server",quality:mobile?"mobile":"desktop",textureBudget};
 function create(){
  if(disposed)throw Error("Modelo de Saphira descartado.");
  const root=new THREE.Group(),visual=clone(base),mixer=new THREE.AnimationMixer(visual);
  root.name="Saphira "+version+" · visual";root.userData.eleaSaphiraNative=true;
  // GLB faces -Z; shared companion runtime uses +X as forward.
  visual.rotation.y=-Math.PI/2;root.add(visual);
  const idleAction=mixer.clipAction(livingIdle),flightAction=(flight||poseFlight)?mixer.clipAction(flight||poseFlight):null;
  const walkAction=walk?mixer.clipAction(walk):null;
  const v6Actions=v6Pilot?{idle:idleAction,fly:flightAction,glide:mixer.clipAction(v6Glide),hover:mixer.clipAction(v6Hover),ground:mixer.clipAction(livingIdle.clone()),...(v7Gait?{walk:mixer.clipAction(gltf.animations.find(a=>a.name===candidate.clips.walk)),run:mixer.clipAction(gltf.animations.find(a=>a.name===candidate.clips.run))}:{})}:null;
  let activeAction=idleAction,action="idle",mountPreview=null,seatPilot=null,pilotAssist=null,previewAction=null,poseApplied=[],airPose=false;idleAction.play();mixer.update(0);root.updateMatrixWorld(true);
  const box=new THREE.Box3().setFromObject(root,true);
  if(!Number.isFinite(box.min.y)){mixer.stopAllAction();root.remove(visual);throw Error("Limites de Saphira inválidos.");}
  if(!isV24)visual.position.y-=box.min.y;
  const radius=Math.max(v6Pilot?26:candidate?.radius||36,Math.hypot(Math.max(Math.abs(box.min.x),Math.abs(box.max.x)),Math.max(Math.abs(box.min.z),Math.abs(box.max.z)))+2);
  const recallConfig=nativeRecallConfig(flightMode==="pose"?Math.max(44,radius):radius);
  if(v6Pilot)Object.assign(recallConfig,{radius:Math.max(26,radius),nearDistance:radius+14,rings:[radius+9,radius+16,radius+26,radius+40,radius+65,radius+100,radius+150],walkLimit:0});
  if(isV24)Object.assign(recallConfig,{groundOnly:true,walkLimit:35,walkSpeed:1.6,nearDistance:radius+8.25,rings:[radius+8,radius+12,radius+18,radius+26]});
  const neckBones=["ACT_neck_4","ACT_neck_3","ACT_neck_2","ACT_neck_1","head"].map(n=>visual.getObjectByName(n)),neckAngles=[-2.4,-2,-1.4,-.8,4];
  function restoreAirPose(){for(const [b,q] of poseApplied)b.quaternion.copy(q);poseApplied=[];}
  function applyAirPose(){if(!airPose||neckBones.some(b=>!b?.isBone))return;visual.updateWorldMatrix(true,true);const axis=new THREE.Vector3(1,0,0).applyQuaternion(visual.getWorldQuaternion(new THREE.Quaternion()));for(let i=0;i<neckBones.length;i++){const b=neckBones[i];poseApplied.push([b,b.quaternion.clone()]);const localAxis=axis.clone().applyQuaternion(b.parent.getWorldQuaternion(new THREE.Quaternion()).invert());b.quaternion.premultiply(new THREE.Quaternion().setFromAxisAngle(localAxis,neckAngles[i]*Math.PI/180)).normalize();b.updateWorldMatrix(true,true);}}
  function samplePilotAssist(t){if(!sequenceQA||!seatPilot)return false;restoreAirPose();airPose=false;if(!pilotAssist){const c=gltf.animations.find(a=>a.name===candidate.clips.assist);if(!c||Math.abs(c.duration-2.5)>.001)return false;mixer.stopAllAction();pilotAssist=mixer.clipAction(c).reset().play();pilotAssist.paused=true;pilotAssist.setLoop(THREE.LoopOnce,1);pilotAssist.clampWhenFinished=true;}pilotAssist.time=Math.max(0,Math.min(2.5,t));action="mount-assist";mixer.update(0);return true;}
  function finishPilotAssist(){if(!sequenceQA)return false;pilotAssist?.stop();pilotAssist=null;selectV6("ground",true);return true;}
  function startMotionStudy(key){if(!motionQA||!Object.hasOwn(candidate.clips,key)||mountPreview?.active()||pilotAssist||seatPilot)return false;const c=gltf.animations.find(a=>a.name===candidate.clips[key]);if(!c)return false;restoreAirPose();airPose=false;mixer.stopAllAction();previewAction=mixer.clipAction(c).reset().play();action="motion-qa";mixer.update(0);return true;}
  function stopMotionStudy(){if(!previewAction)return false;previewAction.stop();previewAction=null;selectV6("idle",true);return true;}
  function startBlackDragonAssist(){
   if(!v7AssistQA||action!=="idle"||mountPreview?.active())return {ok:false,reason:"requires-idle-V7-assist-QA"};
   const clip=gltf.animations.find(a=>a.name===candidate.clips.assist);
   if(!clip||Math.abs(clip.duration-2.5)>.001)return {ok:false,reason:"assist-clip-mismatch"};
   mountPreview?.dispose();mixer.stopAllAction();
   const assist=mixer.clipAction(clip);assist.reset().play();assist.paused=true;assist.setLoop(THREE.LoopOnce,1);assist.clampWhenFinished=true;
   action="mount-assist";
   mountPreview=createBlackDragonAssistQA({sample(t){assist.time=t;mixer.update(0);},restore(){assist.stop();idleAction.reset().play();activeAction=idleAction;action="idle";mixer.update(0);}});
   return mountPreview.report;
  }
  function startV24Assist(side){
   if(!qa||!["left","right"].includes(side)||action!=="idle"||mountPreview?.active())return {ok:false,reason:"not-idle-or-invalid-side"};
   mountPreview?.dispose();mixer.stopAllAction();
   const assist=mixer.clipAction(assistClips[side]);assist.reset().play();assist.paused=true;action="mount-assist";
   mountPreview=createV24Assist({side,sample(t){assist.time=t;mixer.update(0);},restore(){assist.stop();idleAction.reset().play();activeAction=idleAction;action="idle";mixer.update(0);}});
   return mountPreview.report;
  }
  function selectV6(key,immediate=false,rate=1){const next=v6Actions?.[key];if(!next)return false;if(next===activeAction&&!immediate){if(key!=="ground")next.setEffectiveTimeScale(rate);return true;}const previous=activeAction;if(immediate)mixer.stopAllAction();next.reset().setEffectiveWeight(1).setEffectiveTimeScale(rate).play();if(key==="ground"){next.time=V6_SURFACE_SEAT.groundTime;next.paused=true;}if(!immediate&&previous!==next)previous.crossFadeTo(next,.25,false);activeAction=next;action=key;mixer.update(0);return true;}
  const instance={root,capabilities:{version,mount:false,mountPilot:isH12||v6Pilot,sequenceQA,motionQA,groundGait:v7Gait,mountAssist:isH12||isV24&&qa||v7AssistQA,walk:!!walk||v7Gait,flight:!!flight,recall:isH12||v6Pilot||isV24&&qa,flightMode:flightMode||(isH12?"compact-pilot":null),flightClip:(flight||poseFlight)?.name||null,radius,recallConfig},
   setRecallState(state,motion=null){restoreAirPose();airPose=false;if(mountPreview?.active()||pilotAssist||previewAction||motion?.transition)return false;if(v6Pilot){root.rotation.set(motion?.mounted?Number(motion.bank)||0:0,0,motion?.mounted?Number(motion.pitch)||0:0,"ZYX");const requested=v7Gait&&motion?.mounted&&state==="idle"&&["walk","run"].includes(motion.visualState)?motion.visualState:blackDragonPilotClip(state,motion);airPose=isV7&&motion?.mounted&&["fly","hover","glide"].includes(requested)&&motion.height>=8;return selectV6(requested,false,["fly","hover"].includes(requested)?Math.max(1,Math.min(2,Number(motion?.wingRate)||1)):1);}const speed=Math.max(0,Number(motion?.speed)||0),moving=motion===null||speed>.03;const requested=walkAction&&qa&&state==="walk"&&moving?"walk":flightAction?recallVisualMode(state,flightMode):"idle",next=requested==="walk"?walkAction:requested==="fly"?flightAction:idleAction;if(!next)return false;if(next!==activeAction){next.reset().setEffectiveWeight(1).setEffectiveTimeScale(1).play();activeAction.crossFadeTo(next,.35,false);activeAction=next;action=requested;}if(requested==="walk"&&motion!==null)next.setEffectiveTimeScale(Math.max(.1,Math.min(1.25,speed/recallConfig.walkSpeed)));return true;},
   preparePilotSeat(){if((!isH12&&!v6Pilot)||mountPreview?.active()||action!=="idle")return false;try{if(v6Pilot){seatPilot=seatPilot||createBlackDragonSeatPilot(THREE,root,visual);if(!seatPilot)return false;selectV6("ground",true);if(seatPilot.point())return true;selectV6("idle",true);return false;}seatPilot=seatPilot||createH12SeatPilot(THREE,root,visual);return !!seatPilot?.point();}catch(e){seatPilot=null;if(v6Pilot)selectV6("idle",true);return false;}},
   releasePilotSeat(){restoreAirPose();airPose=false;pilotAssist?.stop();pilotAssist=null;if(v6Pilot){root.rotation.set(0,0,0);selectV6("idle",true);}seatPilot=null;},
   pilotSeatPoint(target){return seatPilot?.point(target)||null;},
   samplePilotAssist,finishPilotAssist,sequencePoint(a){if(!sequenceQA||!Array.isArray(a)||a.length!==3||!a.every(Number.isFinite))return null;return visual.localToWorld(new THREE.Vector3(...a));},startMotionStudy,stopMotionStudy,motionStudyActive:()=>!!previewAction,
   inspectMountRig(){if(blackDragon){try{return createBlackDragonSeatPilot(THREE,root,visual)?.report()||{ok:false,anchorVerified:false,reason:"V6-triangle-identity-mismatch",releaseAllowed:false};}catch(error){return {ok:false,anchorVerified:false,reason:String(error.message||error),releaseAllowed:false};}}return !isH12?{ok:false,reason:version+"-rider-not-calibrated"}:inspectMountRig(THREE,root,visual);},
   previewMountAssist(profile){if(!isH12)return {ok:false,reason:version+"-use-calibrated-candidate"};if(action!=="idle"||mountPreview?.active())return {ok:false,reason:"not-idle"};mountPreview?.dispose();const p=createMountAssistPreview(THREE,root,visual,profile);if(!p.report.ok){p.dispose();return p.report;}mountPreview=p;return p.report;},
   previewCalibratedMountAssist(side,deep=false){if(v7AssistQA)return startBlackDragonAssist();if(isV24)return startV24Assist(side);if(!isH12)return {ok:false,reason:version+"-mount-not-calibrated"};if(action!=="idle"||mountPreview?.active())return {ok:false,reason:"not-idle"};mountPreview?.dispose();mountPreview=null;const p=createCalibratedAssistPreview(THREE,root,visual,side,deep);if(!p.report.ok)return p.report;mountPreview=p;return p.report;},
   raiseMountAssist(){return mountPreview?.raise()||false;},
   cancelMountAssist(){mountPreview?.dispose();mountPreview=null;},
   mountAssistActive(){return !!previewAction||mountPreview?.active()||false;},
   snapshot(){return {version,animation:action,audioWingPhase:isV7&&["fly","hover"].includes(action)?activeAction.time/activeAction.getClip().duration:null,idleClip:livingIdle.name,flight:!!flight,walk:!!walk||v7Gait,groundGait:v7Gait,motionStudies:isV7?Object.values(candidate.clips).filter(n=>n.startsWith("BGE_")):[],recall:isH12||v6Pilot||isV24&&qa,flightMode:flightMode||(isH12?"compact-pilot":null),flightClip:(flight||poseFlight)?.name||null,radius,mountAssist:mountPreview?.snapshot()||null};},
   update(dt){if(mountPreview?.active()){mountPreview.update(dt);return;}if(mountPreview){mountPreview.dispose();mountPreview=null;}mixer.update(dt);applyAirPose();},dispose(){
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
 return {capabilities:instance.capabilities,preparePilotSeat:()=>instance.preparePilotSeat(),pilotSeatPoint:target=>instance.pilotSeatPoint(target),samplePilotAssist:t=>instance.samplePilotAssist(t),finishPilotAssist:()=>instance.finishPilotAssist(),sequencePoint:a=>instance.sequencePoint(a),startMotionStudy:key=>instance.startMotionStudy(key),stopMotionStudy:()=>instance.stopMotionStudy(),motionStudyActive:()=>instance.motionStudyActive(),releasePilotSeat:()=>instance.releasePilotSeat(),inspectMountRig:()=>instance.inspectMountRig(),previewMountAssist:p=>instance.previewMountAssist(p),previewCalibratedMountAssist:(side,deep=false)=>instance.previewCalibratedMountAssist(side,deep),raiseMountAssist:()=>instance.raiseMountAssist(),cancelMountAssist:()=>instance.cancelMountAssist(),mountAssistActive:()=>instance.mountAssistActive(),setRecallState:(state,motion)=>instance.setRecallState(state,motion),snapshot:()=>instance.snapshot(),update:dt=>instance.update(dt),dispose(){instance.dispose();for(const [o,v] of originals)o.visible=v;actor.stats=stats;actor.clips=clips;}};
}
