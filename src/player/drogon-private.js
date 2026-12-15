// Private solo companion adapter. Binary files are never part of this project.
import {GLTFLoader} from "three/addons/loaders/GLTFLoader.js";
import {MeshoptDecoder} from "three/addons/libs/meshopt_decoder.module.js";
import {findPreviewPlacement} from "./saphira-local-preview.js";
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
 const clips={idle:find("_Battle_Stand"),walk:find("_Battle_Walk"),takeoff:find("_Battle_Up"),fly:side("Sanct_Cruise"),glide:side("Sanct_Soar"),hover:side("Sanct_Hover"),land:find("_Battle_Down02")};
 if(Object.values(clips).some(c=>!c?.tracks?.length))throw Error("Clipe de revisão faltando.");
 const meshes=[],names=new Set();let spine;
 visual.traverse(n=>{names.add(n.name);if(n.isSkinnedMesh){meshes.push(n);n.frustumCulled=false;}if(n.name.replace(/[^a-z0-9]/gi,"").toLowerCase()==="bip002spine3011")spine=n;});
 if(!spine?.isBone)throw Error("Osso dorsal não encontrado.");
 for(const key of ["fly","glide","hover"])for(const track of clips[key].tracks){
  const name=T.PropertyBinding.parseTrackName(track.name).nodeName;
  if(!names.has(name))throw Error("Hierarquia auxiliar incompatível: "+name);
 }
 const mixer=new T.AnimationMixer(visual),acts=Object.fromEntries(Object.entries(clips).map(([key,c])=>[key,mixer.clipAction(c)]));
 let action,alt=0,mounted=false;
 function play(key,t=0){
  if(key!==action){const old=acts[action],next=acts[key];next.reset().setEffectiveWeight(1).setEffectiveTimeScale(1).play();if(old)old.crossFadeTo(next,.22,false);action=key;}
  if(key==="takeoff"||key==="land"){const a=acts[key];a.paused=true;a.time=clips[key].duration*T.MathUtils.clamp(t,0,.998);}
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
 const seat=(out=new T.Vector3())=>{updateSkin();support.mesh.getVertexPosition(support.index,out);return support.mesh.localToWorld(out);};
 return {placement,instance:{
  capabilities:{version,radius,mountPilot:true,groundGait:true,recall:true,recallConfig:nativeRecallConfig(radius),flightMode:"private-authored-motions"},
  preparePilotSeat(){mounted=seat().toArray().every(Number.isFinite);return mounted;},pilotSeatPoint:out=>mounted?seat(out):null,releasePilotSeat(){mounted=false;root.rotation.set(0,0,0);play("idle");},mountAssistActive:()=>false,
  setRecallState(state,m){
   alt=Number(m?.height)||0;root.rotation.set(m?.mounted?(m.bank||0):0,0,m?.mounted?(m.pitch||0):0,"ZYX");
   if(!m?.mounted)play(state==="fly"?"fly":state==="hold"?"hover":"idle");
   else if(m.phase==="grounded")play(["walk","run"].includes(m.visualState)?"walk":"idle");
   else if(m.phase==="landing"){if(alt<2)play("idle");else play("land",1-T.MathUtils.smoothstep(alt,0,34));}
   else if(m.phase==="takeoff"||alt<18)play("takeoff",T.MathUtils.smoothstep(alt,0,30));
   else play(["glide","hover","fly"].includes(m.visualState)?m.visualState:"fly");
   return true;
  },
  update(dt){mixer.update(dt);},
  inspectMountRig:()=>({version,vertex:support.index,bone:spine.name,private:true,releaseAllowed:false}),
  snapshot:()=>({version,animation:action,clip:clips[action].name,alt,mounted,private:true,sha:files.model}),
  dispose(){mixer.stopAllAction();mixer.uncacheRoot(visual);root.removeFromParent();const dispose=new Set();visual.traverse(n=>{if(n.geometry)dispose.add(n.geometry);if(n.skeleton)dispose.add(n.skeleton);for(const m of [].concat(n.material??[])){dispose.add(m);for(const v of Object.values(m))if(v?.isTexture)dispose.add(v);}});for(const x of dispose)x.dispose();for(const [n,b] of originals)n.visible=b;actor.root.position.copy(previous);}
 }};
}
