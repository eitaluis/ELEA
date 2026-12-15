// Private solo companion adapter. Binary files are never part of this project.
import {GLTFLoader} from "three/addons/loaders/GLTFLoader.js";
import {MeshoptDecoder} from "three/addons/libs/meshopt_decoder.module.js";
import {findPreviewPlacement} from "./saphira-local-preview.js";
import {createDrogonAbilityClock,DROGON_ABILITIES} from "../core/drogon-abilities.mjs?v=drogon-abilities-1";
import {nativeRecallConfig} from "./saphira-motion.js";
const files={model:"55c576eeabcf1d38c01aa8981833c514a62bcbf43e474f4cf93011004f351a81",animations:"826815acaf64cb5b63ddf49a5bf91d4f1e36e410da7a8f5c63e318b1e396f387"};
async function fetchExact(part,invite,signal){
 const res=await fetch("/api/private-assets/drogon",{method:"POST",mode:"same-origin",cache:"no-store",redirect:"error",signal,headers:{"Content-Type":"application/json"},body:JSON.stringify({part,invite,mode:"solo"})});
 if(!res.ok)throw Error("Dragão privado indisponível.");
 const b=await res.arrayBuffer();
 const sha=Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",b)),v=>v.toString(16).padStart(2,"0")).join("");
 if(sha!==files[part])throw Error("Arquivo privado diferente do modelo aprovado.");
 return b;
}
export async function loadPrivateDrogon(T,{actor,city,origin,safePoint,invite}){
 const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
 const signal=AbortSignal.timeout(65000);
 const b=await fetchExact("model",invite,signal);
 const a=await fetchExact("animations",invite,signal);
 const [base,aux]=await Promise.all([loader.parseAsync(b,""),loader.parseAsync(a,"")]);
 if(base.parser.json.meshes.length!==2||base.parser.json.skins.length!==1||base.animations.length!==52||aux.animations.length!==26)throw Error("Identidade do asset não confere.");
 const version="DrogonPrivate",root=new T.Group(),visual=base.scene;
 const originals=actor.root.children.map(n=>[n,n.visible]),previous=actor.root.position.clone();
 root.name="Drogon adulto";visual.scale.setScalar(.85);visual.rotation.y=Math.PI/2;root.add(visual);
 const find=s=>base.animations.find(c=>c.name.endsWith(s)),side=n=>aux.animations.find(c=>c.name===n);
 const clips={idle:find("_Battle_Stand"),walk:find("_Battle_Walk"),takeoff:find("_Battle_Up"),fly:side("Sanct_Cruise"),glide:side("Sanct_Soar"),hover:side("Sanct_Hover"),land:find("_Battle_Down02"),fire:side("Sanct_Breathe"),fireAir:side("Sanct_BreatheAir"),bite:side("Sanct_PickUp"),roar:find("_Neutural_Roar"),fast:side("Sanct_Speed"),left:side("Sanct_BankL"),right:side("Sanct_BankR"),rise:side("Sanct_Rise"),drop:side("Sanct_Drop"),dive:side("Sanct_Dive")};
 if(Object.values(clips).some(c=>!c?.tracks?.length))throw Error("Clipe de revisão faltando.");
 const meshes=[],names=new Set();let spine,jaw,jawEnd,head;
 visual.traverse(n=>{names.add(n.name);if(n.name==="B_Face_Jaw_00_0160")jaw=n;if(n.name==="B_Face_Jaw_00_end_0276")jawEnd=n;if(n.name==="Bip001-Head_0159")head=n;if(n.isSkinnedMesh){meshes.push(n);n.frustumCulled=false;}if(n.name.replace(/[^a-z0-9]/gi,"").toLowerCase()==="bip002spine3011")spine=n;});
 if(!spine?.isBone||!jaw||!jawEnd||!head)throw Error("Osso dorsal não encontrado.");
 for(const key of ["fly","glide","hover","fire","fireAir","bite","fast","left","right","rise","drop","dive"])for(const track of clips[key].tracks){
  const name=T.PropertyBinding.parseTrackName(track.name).nodeName;
  if(!names.has(name))throw Error("Hierarquia auxiliar incompatível: "+name);
 }
 const mixer=new T.AnimationMixer(visual),acts=Object.fromEntries(Object.entries(clips).map(([key,c])=>[key,mixer.clipAction(c)]));
 let roarPending=false,roarWait=0,roarAge=0,roarCount=0,roarCooldown=0;
 let action,alt=0,mounted=false,phase="idle",lastAbility=null,beat=0,beatKey=null,beatIndex=0,actionAge=0;const abilities=createDrogonAbilityClock();
 function play(key,t=0,rate=1){
  if(key!==action){const old=acts[action],next=acts[key];next.reset().setEffectiveWeight(1).setEffectiveTimeScale(1).play();if(old){const transition=key==="glide"||action==="glide"? .40:action==="takeoff"?.38:.29;old.crossFadeTo(next,transition,false);}action=key;actionAge=0;}
  acts[key].setEffectiveTimeScale(rate);
  if(["takeoff","land","fire","fireAir","bite","roar"].includes(key)){const a=acts[key];a.paused=true;a.time=clips[key].duration*T.MathUtils.clamp(t,0,.998);}
 }
 function updateSkin(){root.updateWorldMatrix(true,false);root.updateMatrixWorld(true);for(const m of meshes)m.skeleton.update();}
 play("idle");mixer.update(0);updateSkin();
 const box=new T.Box3().setFromObject(root,true);visual.position.y-=box.min.y;updateSkin();
 const center=spine.getWorldPosition(new T.Vector3()),v=new T.Vector3(),candidates=[];
 for(const mesh of meshes)for(let index=0;index<mesh.geometry.attributes.position.count;index++){
  mesh.getVertexPosition(index,v);mesh.localToWorld(v);
  if(Math.abs(v.x-center.x)<1.12&&Math.abs(v.z-center.z)<.58&&v.y>center.y+.17&&v.y<center.y+2.15){
   const bones=mesh.geometry.attributes.skinIndex,weights=mesh.geometry.attributes.skinWeight;
   const indices=[bones.getX(index),bones.getY(index),bones.getZ(index),bones.getW(index)];
   const ww=[weights.getX(index),weights.getY(index),weights.getZ(index),weights.getW(index)];
   const w=indices.reduce((sum,i,k)=>sum+(/Bip002.*Spine/i.test(mesh.skeleton.bones[i]?.name||"")?ww[k]:0),0);
   candidates.push({point:v.clone(),mesh,index,w,score:(1-w)*4+Math.abs(v.z-center.z)*2+Math.abs(v.x-center.x)*.55+Math.abs(v.y-center.y-.87)*.16});
  }
 }
 candidates.sort((x,y)=>x.score-y.score);const support=candidates[0];
 if(!support)throw Error("Não achei o contato na malha do dorso.");
 const radius=Math.max(32,Math.hypot(Math.max(Math.abs(box.min.x),Math.abs(box.max.x)),Math.max(Math.abs(box.min.z),Math.abs(box.max.z)))+2);
 const placement=findPreviewPlacement(city,origin,safePoint,radius);
 if(!placement)throw Error("Sem clareira para o modelo adulto.");
 for(const [n] of originals)n.visible=false;
 actor.root.add(root);actor.root.position.set(placement.ground.x,placement.ground.y,placement.ground.z);
 // Locate the exposed front lip on the real skinned mesh in the bind preview.
 // The jaw pivot is far behind the snout and is not an emission socket.
 const faceMeshes=meshes.filter(m=>[m.name,m.material?.name,m.geometry?.name].some(n=>/head/i.test(n||"")));
 const muzzlePool=[],headPoint=head.getWorldPosition(new T.Vector3());
 for(const mesh of (faceMeshes.length?faceMeshes:meshes))
  for(let index=0;index<mesh.geometry.attributes.position.count;index++){
   mesh.getVertexPosition(index,v);mesh.localToWorld(v);
   if(Math.abs(v.z-headPoint.z)>.54||v.x<headPoint.x+1.1)continue;
   muzzlePool.push({mesh,index,x:v.x,y:v.y,z:v.z});
  }
 if(!muzzlePool.length)throw Error("Contato do focinho não encontrado.");
 const front=Math.max(...muzzlePool.map(n=>n.x));
 const frontBand=muzzlePool.filter(n=>n.x>=front-.49).sort((a,b)=>a.y-b.y);
 const lower=frontBand[Math.floor((frontBand.length-1)*.14)],upper=frontBand[Math.floor((frontBand.length-1)*.79)];
 const axis=new T.Vector3(),mouth=new T.Vector3(),blend=new T.Vector3();
 function mouthPose(airborne){
  updateSkin();const bodyYaw=actor.root.rotation.y, direction=axis.set(Math.cos(bodyYaw),airborne?-.35:-.13,-Math.sin(bodyYaw)).normalize();
  upper.mesh.getVertexPosition(upper.index,mouth);upper.mesh.localToWorld(mouth);
  lower.mesh.getVertexPosition(lower.index,blend);lower.mesh.localToWorld(blend);
  mouth.lerp(blend,.55).addScaledVector(direction,.30);
  return {origin:mouth,direction};
 }
 const seat=(out=new T.Vector3())=>{updateSkin();support.mesh.getVertexPosition(support.index,out);return support.mesh.localToWorld(out);};
 return {placement,instance:{
  capabilities:{version,radius,mountPilot:true,groundGait:true,abilities:true,recall:true,recallConfig:nativeRecallConfig(radius),flightMode:"private-authored-motions"},
  preparePilotSeat(){mounted=seat().toArray().every(Number.isFinite);roarPending=mounted&&roarCooldown<=0;roarWait=roarAge=0;return mounted;},pilotSeatPoint:out=>mounted?seat(out):null,releasePilotSeat(){mounted=false;roarPending=false;roarAge=roarWait=0;abilities.stop();lastAbility=null;root.rotation.set(0,0,0);play("idle");},mountAssistActive:()=>false,
  setRecallState(state,m){
   phase=m?.phase||"idle";alt=Number(m?.height)||0;root.rotation.set(m?.mounted?(m.bank||0):0,0,m?.mounted?(m.pitch||0):0,"ZYX");
   if(!["airborne","grounded"].includes(phase))abilities.stop();
   const current=abilities.snapshot().casting;
   const canRoar=phase==="grounded"&&m?.mounted&&m.visualState==="idle"&&!current;
   if(!canRoar){
    if(phase!=="mounting"){roarPending=false;roarAge=roarWait=0;}
   }else if(roarAge>0){
    play("roar",T.MathUtils.lerp(.385,.755,T.MathUtils.clamp(roarAge/3.15,0,1)));return true;
   }
   if(current&&m?.mounted){const key=current.kind==="fire"?(current.airborne?"fireAir":"fire"):"bite";play(key,current.time/DROGON_ABILITIES[current.kind].lock);return true;}
   if(!m?.mounted)play(state==="fly"?"fly":state==="hold"?"hover":"idle");
   else if(m.phase==="grounded")play(["walk","run"].includes(m.visualState)?"walk":"idle",0,m.visualState==="run"?1.72:1);
   else if(m.phase==="landing"){if(alt<2)play("idle");else play("land",1-T.MathUtils.smoothstep(alt,0,34));}
   else if(m.phase==="takeoff")play("takeoff",T.MathUtils.smoothstep(alt,0,30));
   else if(m.phase==="braking")play(m.speed>3?"fly":"hover");
   else if(m.phase==="airborne"&&m.speed<2&&Math.abs(m.vertical)<4)play("hover");
   else if(m.speed>30&&m.vertical<-13)play("dive");
   else if(m.speed>12&&m.bank<-.20)play("left");
   else if(m.speed>12&&m.bank>.20)play("right");
   else if(m.speed<8&&m.vertical>8)play("rise");
   else if(m.speed<8&&m.vertical<-8)play("drop");
   else if(m.speed>=103)play("fast");
   else play(["glide","hover","fly"].includes(m.visualState)?m.visualState:"fly");
   return true;
  },
  requestAbility(kind){return mounted&&["airborne","grounded"].includes(phase)&&abilities.request(kind,phase==="airborne");},
  abilityFrame(dt){return lastAbility=abilities.update(dt);},
  mouthPose,
  update(dt){
   mixer.update(dt);actionAge+=dt;
   roarCooldown=Math.max(0,roarCooldown-dt);
   if(roarPending&&phase==="grounded"&&action==="idle"){
    roarWait+=dt;
    if(roarWait>=.66){roarPending=false;roarAge=.001;roarCooldown=35;}
   }
   if(action==="roar"&&roarAge>0){
    const before=roarAge;roarAge+=dt;
    if(before<.90&&roarAge>=.90)roarCount++;
    if(roarAge>=3.15)roarAge=0;
   }
   if(beatKey!==action){beatKey=action;beatIndex=0;}
   const pulse={fly:2,fast:2,left:2,right:2,rise:2,hover:2}[action];
   if(!mounted||!pulse)return;
   // Cue is an added licensed Foley recording; the source model never contained audio.
   const index=Math.floor((actionAge+clips[action].duration/pulse*.11)/(clips[action].duration/pulse));
   if(index>beatIndex){beat+=index-beatIndex;beatIndex=index;}
  },
  wingbeat:()=>beat,roarCue:()=>roarCount,
  inspectMountRig:()=>({version,vertex:support.index,bone:spine.name,muzzle:[lower.index,upper.index],private:true,releaseAllowed:false}),
  snapshot:()=>({version,animation:action,clip:clips[action].name,abilities:{...abilities.snapshot(),active:lastAbility?.active||false},alt,mounted,private:true,clipInventory:{model:base.animations.length,pack:aux.animations.length,active:Object.keys(clips).length},sha:files.model}),
  dispose(){mixer.stopAllAction();mixer.uncacheRoot(visual);root.removeFromParent();const dispose=new Set();visual.traverse(n=>{if(n.geometry)dispose.add(n.geometry);if(n.skeleton)dispose.add(n.skeleton);for(const m of [].concat(n.material??[])){dispose.add(m);for(const v of Object.values(m))if(v?.isTexture)dispose.add(v);}});for(const x of dispose)x.dispose();for(const [n,b] of originals)n.visible=b;actor.root.position.copy(previous);}
 }};
}
