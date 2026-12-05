import {selectLocalWingQA,localWingQAChecksum} from "./saphira-wing-qa.mjs?v=black-dragon-v7-local-qa-v1";
// Local visual QA only; the licensed GLB never leaves this browser.
import {GLTFLoader} from "three/addons/loaders/GLTFLoader.js";
const CLIP="Ground_Compact_H11_Test",LIMIT=64*1024*1024,DB="elea-private-assets",KEY="saphira";
// Exact local V17/V18 QA candidates. The normal private loader remains H12-only.
export function validateLocalGlb(buffer,{allowV17QA=false,allowV24QA=false,allowBlackDragonV6=false,allowBlackDragonV7=false}={}){
  if(!(buffer instanceof ArrayBuffer)||buffer.byteLength<20||buffer.byteLength>LIMIT)throw Error("Selecione um GLB de até 64 MiB.");
  const v=new DataView(buffer),length=v.getUint32(12,true);
  if(v.getUint32(0,true)!==0x46546c67||v.getUint32(4,true)!==2||v.getUint32(8,true)!==buffer.byteLength||v.getUint32(16,true)!==0x4e4f534a||length>buffer.byteLength-20)throw Error("GLB 2.0 inválido.");
  const j=JSON.parse(new TextDecoder().decode(new Uint8Array(buffer,20,length)));
  if((j.buffers||[]).some(b=>b.uri!==undefined)||(j.images||[]).some(b=>b.uri!==undefined)||(j.extensionsUsed||[]).length)throw Error("Use um GLB autocontido, sem URIs externas ou extensões.");
  const h12=j.animations?.some(a=>a.name===CLIP);
  const qa=selectLocalWingQA(j,buffer.byteLength,allowV17QA||allowV24QA||allowBlackDragonV6||allowBlackDragonV7,allowV24QA,allowBlackDragonV6,allowBlackDragonV7);
  if(!j.skins?.length||(!h12&&!qa))throw Error("Use uma Saphira H12 ou candidata de inspeção autorizada.");
  return j;
}
export function findPreviewPlacement(city,origin,safePoint,radius=36){
  if(!Array.isArray(city?.regionBounds)||city.regionBounds.length!==4||!origin)return null;
  const [minX,minZ,maxX,maxZ]=city.regionBounds,r=Math.max(36,Number.isFinite(radius)?radius:36);
  const sites=(city.companionLandingSites||[]).filter(s=>Number.isFinite(s.x)&&Number.isFinite(s.z)&&s.radius>=r).sort((a,b)=>Math.hypot(a.x-origin.x,a.z-origin.z)-Math.hypot(b.x-origin.x,b.z-origin.z));
  const anchors=[...sites.map(s=>[s.x,s.z,true]),[origin.x,origin.z],...(city.testDestinations||[]).filter(d=>Array.isArray(d.position)).map(d=>[d.position[0],d.position[2]])];
  for(const [ax,az,declared] of anchors)for(const d of declared?[0]:[r+12,r+36,r+60,r+92,r+144,r+214,0])for(let i=0;i<(d?12:1);i++){
    const x=ax+Math.cos(i*Math.PI/6)*d,z=az+Math.sin(i*Math.PI/6)*d;
    if(x-r<minX||x+r>maxX||z-r<minZ||z+r>maxZ)continue;
    const ground=safePoint([x,city.heightAt(x,z),z],r);
    if(!ground)continue;
    const ys=[];
    for(const dx of [-r*.7,0,r*.7])for(const dz of [-r*.7,0,r*.7])ys.push(city.heightAt(x+dx,z+dz));
    for(let i=0;i<8;i++){const a=i*Math.PI/4;ys.push(city.heightAt(x+Math.cos(a)*r,z+Math.sin(a)*r));}
    if(ys.some(y=>!Number.isFinite(y))||Math.max(...ys)-Math.min(...ys)>4)continue;
    for(const a of [-Math.PI/4,-Math.PI*3/4,Math.PI/8,Math.PI*7/8,0,Math.PI/2,Math.PI,-Math.PI/2]){
      const dx=Math.cos(a)*(r+5),dz=Math.sin(a)*(r+5);
      const player=safePoint([x+dx,city.heightAt(x+dx,z+dz),z+dz],.34);
      if(player)return {ground,player};
    }
  }
  return null;
}
function privateStore(mode,operation){
  return new Promise((resolve,reject)=>{
    if(!globalThis.indexedDB){reject(Error("Armazenamento local indisponível."));return;}
    const request=indexedDB.open(DB,1);
    request.onupgradeneeded=()=>request.result.createObjectStore("models");
    request.onerror=()=>reject(request.error);
    request.onblocked=()=>reject(Error("Armazenamento local bloqueado."));
    request.onsuccess=()=>{
      const db=request.result;
      try{
        const tx=db.transaction("models",mode),q=operation(tx.objectStore("models"));
        tx.oncomplete=()=>{db.close();resolve(q.result);};
        tx.onerror=tx.onabort=()=>{db.close();reject(tx.error||Error("Falha no armazenamento local."));};
      }catch(e){db.close();reject(e);}
    };
  });
}
const restore=()=>privateStore("readonly",s=>s.get(KEY));
const save=(file)=>privateStore("readwrite",s=>s.put(file,KEY));
const forget=()=>privateStore("readwrite",s=>s.delete(KEY));
function release(root){
  if(!root)return;
  const geometries=new Set(),materials=new Set(),textures=new Set(),skeletons=new Set();
  root.traverse(o=>{
    if(o.geometry)geometries.add(o.geometry);
    for(const m of Array.isArray(o.material)?o.material:[o.material]){
      if(!m)continue;materials.add(m);
      for(const t of Object.values(m))if(t?.isTexture)textures.add(t);
    }
    if(o.isSkinnedMesh&&o.skeleton)skeletons.add(o.skeleton);
  });
  for(const t of textures){t.dispose();t.image?.close?.();}
  for(const s of skeletons)s.dispose();
  for(const m of materials)m.dispose();
  for(const g of geometries)g.dispose();
  root.removeFromParent();
}
export function installLocalSaphiraPreview({THREE,actor,player,city,startButton,safePoint,onPlaced}){
  const panel=document.createElement("fieldset");
  panel.style.cssText="margin:12px 0;padding:10px;max-width:100%;text-align:left";
  const legend=document.createElement("legend");legend.textContent="Saphira · prévia pessoal (solo)";
  const label=document.createElement("label");label.textContent="Modelo H12, V17, V18, V24, Black Dragon V6 ou V7 BGE QA (.glb)";
  const file=document.createElement("input");file.type="file";file.accept=".glb,model/gltf-binary";file.style.cssText="display:block;max-width:100%;margin:8px 0";label.append(file);
  const rememberLabel=document.createElement("label"),remember=document.createElement("input");
  remember.type="checkbox";rememberLabel.append(remember,document.createTextNode(" Lembrar neste navegador"));
  const remove=document.createElement("button");remove.type="button";remove.textContent="Remover modelo salvo";remove.style.cssText="display:block;margin:8px 0";
  const status=document.createElement("p");status.setAttribute("role","status");status.textContent="Sem upload. Repouso experimental; sem montaria ou voo jogável.";
  const clipLabel=document.createElement("label"),clipSelect=document.createElement("select");clipLabel.textContent="Animação de inspeção: ";clipLabel.hidden=true;clipSelect.style.cssText="display:block;max-width:100%;margin:8px 0";clipLabel.append(clipSelect);
  const clipLabels={idle:"Repouso",walk:"Caminhada no lugar","mount-left":"Abaixar · esquerda","mount-right":"Abaixar · direita",wings:"Flexão das asas",fly:"Voo · ciclo",glide:"Planagem",hover:"Hover",assist:"Assistência à montaria",fold:"Recolher asas · QA",run:"Corrida · IK QA",fire:"Postura de fogo · QA",jaw:"Mandíbula · QA",neck:"Pescoço · QA",tail:"Cauda · deformação pendente",claw:"Garras · QA",foot:"Patas · deformação pendente",brow:"Sobrancelhas · QA",tongue:"Língua · QA",muzzle:"Lábios · QA",digit:"Dedos · deformação pendente",knee:"Joelhos · QA",body:"Tronco · deformação pendente"};
  panel.append(legend,label,clipLabel,rememberLabel,remove,status);startButton.before(panel);
  const original=actor.root.children.map(o=>[o,o.visible]),originalStats=actor.stats,originalPosition=actor.root.position.clone(),originalRotation=actor.root.rotation.clone();
  let model=null,mixer=null,disposed=false,busy=false,generation=0,stored=false,candidateModel=null,availableClips=[],activeClip=null;
  function setClip(key){
    if(!mixer||!candidateModel?.clips||!Object.hasOwn(candidateModel.clips,key))return false;
    const clip=availableClips.find(a=>a.name===candidateModel.clips[key]);if(!clip)return false;
    mixer.stopAllAction();mixer.clipAction(clip).reset().play();mixer.update(0);activeClip=clip.name;clipSelect.value=key;actor.stats.previewClip=clip.name;
    status.textContent=candidateModel.version+" · "+clipLabels[key]+". Inspeção local: sem deslocamento, cavaleiro ou voo jogável.";return true;
  }
  const onClip=()=>setClip(clipSelect.value);clipSelect.addEventListener("change",onClip);
  function detach(){
    mixer?.stopAllAction();
    if(model){mixer?.uncacheRoot(model);release(model);}
    model=null;mixer=null;candidateModel=null;availableClips=[];activeClip=null;clipLabel.hidden=true;clipSelect.replaceChildren();
    for(const [o,visible] of original)o.visible=visible;
    actor.stats=originalStats;
    actor.root.position.copy(originalPosition);actor.root.rotation.copy(originalRotation);
  }
  function lock(value){busy=value;file.disabled=remove.disabled=remember.disabled=clipSelect.disabled=startButton.disabled=value;}
  async function load(selected,token){
    let loaded=null;
    try{
      if(!(selected instanceof Blob)||selected.size>LIMIT)throw Error("Selecione um GLB de até 64 MiB.");
      const data=await selected.arrayBuffer();const description=validateLocalGlb(data,{allowV17QA:true,allowV24QA:true,allowBlackDragonV6:true,allowBlackDragonV7:true});
      const candidate=!description.animations.some(a=>a.name===CLIP)?selectLocalWingQA(description,data.byteLength,true,true,true,true):null;
      if(candidate){const hash=await crypto.subtle.digest("SHA-256",data);const hex=Array.from(new Uint8Array(hash),n=>n.toString(16).padStart(2,"0")).join("");if(!localWingQAChecksum(candidate,hex))throw Error("A candidata não corresponde ao arquivo validado.");}
      const gltf=await new GLTFLoader().parseAsync(data,"");loaded=gltf.scene;
      if(disposed||token!==generation){release(loaded);return false;}
      const flex=!!candidate&&new URLSearchParams(location.search).get("wingFlex")==="1";
      const requested=new URLSearchParams(location.search).get("saphiraClip");
      const key=candidate?.clips&&requested&&Object.hasOwn(candidate.clips,requested)?requested:(flex&&candidate?.clips&&Object.hasOwn(candidate.clips,"wings")?"wings":"idle");
      const clip=gltf.animations.find(a=>a.name===(candidate?.clips?candidate.clips[key]:candidate?(flex?candidate.flex:candidate.idle):CLIP));
      const placement=findPreviewPlacement(city,player.root.position,safePoint,candidate?.radius||36);
      if(!clip||!placement)throw Error("Clipe ou área de inspeção indisponível. Proxy mantido.");
      let meshes=0,bones=0;
      loaded.traverse(o=>{if(o.isBone)bones++;if(o.isMesh){meshes++;o.castShadow=true;o.receiveShadow=true;if(o.isSkinnedMesh)o.frustumCulled=false;}});
      if(!meshes||!bones||(candidate&&bones!==candidate.joints))throw Error("Modelo sem malha ou rig compatível.");
      const nextMixer=new THREE.AnimationMixer(loaded);
      nextMixer.clipAction(clip).play();nextMixer.update(0);
      detach();model=loaded;loaded=null;mixer=nextMixer;model.name="Saphira · prévia pessoal";
      for(const [o] of original)o.visible=false;
      actor.root.add(model);actor.root.rotation.y=0;actor.root.position.set(placement.ground.x,placement.ground.y,placement.ground.z);
      actor.stats={status:"local-saphira-visual-qa",finalAsset:false,boneCount:bones,meshCount:meshes,clips:gltf.animations.map(a=>a.name),fileBytes:selected.size,distribution:"browser-only",candidate:candidate?.version||"H12",previewClip:clip.name};
      onPlaced(placement);
      candidateModel=candidate;availableClips=gltf.animations;activeClip=clip.name;
      if(candidate?.clips){for(const id of Object.keys(candidate.clips)){const opt=document.createElement("option");opt.value=id;opt.textContent=clipLabels[id];clipSelect.append(opt);}clipLabel.hidden=false;clipSelect.value=key;status.textContent=candidate.version+" · "+clipLabels[key]+". Inspeção local: sem deslocamento, cavaleiro ou voo jogável.";return true;}
      status.textContent=candidate?candidate.version+" · inspeção técnica de "+(flex?"flexão das asas":"repouso")+", envergadura de 68 m. Sem voo, montaria ou recolhimento final.":"Saphira carregada. Entre no mundo para inspecionar. Recolhimento e colisões experimentais.";
      return true;
    }catch(e){release(loaded);status.textContent="Falha na prévia: "+(e?.message||String(e));return false;}
  }
  async function onFile(){
    const selected=file.files?.[0];if(!selected||disposed||busy)return;
    const token=++generation,keep=remember.checked;lock(true);status.textContent="Lendo modelo local…";
    try{
      if(await load(selected,token)){
        try{if(keep){await save(selected);stored=true;status.textContent+=" Salvo neste navegador.";}
        else if(stored){await forget();stored=false;}}
        catch(e){status.textContent+=" Não foi possível atualizar o armazenamento local.";}
      }
    }finally{if(!disposed){lock(false);file.value="";}}
  }
  async function onRemove(){
    if(disposed||busy)return;
    lock(true);try{await forget();stored=false;remember.checked=false;detach();status.textContent="Modelo salvo removido; proxy restaurado.";}
    catch(e){status.textContent="Não foi possível remover o arquivo salvo.";}
    finally{if(!disposed)lock(false);}
  }
  async function recover(){
    const token=++generation;lock(true);
    try{const cached=await restore();if(cached&&!disposed&&token===generation){stored=true;remember.checked=true;await load(cached,token);}}
    catch(e){if(!disposed)status.textContent="Armazenamento local indisponível. Selecione o GLB manualmente.";}
    finally{if(!disposed)lock(false);}
  }
  file.addEventListener("change",onFile);remove.addEventListener("click",onRemove);void recover();
  return {update(dt){mixer?.update(dt);},setClip,snapshot(){return {active:!!model,busy,stored,localOnly:true,version:candidateModel?.version||(model?"H12":null),clip:activeClip,clips:candidateModel?.clips||null};},dispose(){disposed=true;generation++;file.removeEventListener("change",onFile);remove.removeEventListener("click",onRemove);clipSelect.removeEventListener("change",onClip);panel.remove();detach();}};
}
