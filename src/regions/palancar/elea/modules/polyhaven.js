import {normalizeRockTemplates,createRockField} from "../../../../core/landscape-cover-assets.mjs?v=forest-cover-parity-v1";
import {riverX,riverHalfWidth,heightAt} from "./topography-ristvak-v1.js";
export const APPROVED_POLYHAVEN={sky:"kloofendal_38d_partly_cloudy_puresky",soil:"dry_mud_field_001",forest:"forest_ground_04",bank:"rocks_ground_02",cliff:"mossy_rock",rocks:"rock_moss_set_01"};
const entry=(data,key)=>Object.entries(data||{}).find(([k])=>k.toLowerCase()===key.toLowerCase())?.[1];
function allowed(f){if(!f?.url)throw Error("Missing asset URL");const u=new URL(f.url);if(u.protocol!=="https:"||!/(^|\.)polyhaven\.(org|com)$/.test(u.hostname))throw Error("Unexpected asset host");return f;}
export function choose(data,key,res,formats){for(const r of [res,"1k"])for(const format of formats){const f=entry(entry(entry(data,key),r),format);if(f?.url)return allowed(f);}throw Error("Unavailable "+key+" "+res);}
export async function metadata(id){const ctrl=new AbortController(),timer=setTimeout(()=>ctrl.abort(),9000);try{const r=await fetch("https://api.polyhaven.com/files/"+encodeURIComponent(id),{signal:ctrl.signal,referrerPolicy:"no-referrer-when-downgrade",cache:"force-cache"});if(!r.ok)throw Error("HTTP "+r.status);return await r.json();}finally{clearTimeout(timer);}}
export function bounded(p,ms=18000){let timer;return Promise.race([p,new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error("asset timeout")),ms);})]).finally(()=>clearTimeout(timer));}
function disposeModel(model){const gs=new Set(),ms=new Set(),ts=new Set();model.traverse(n=>{if(n.isMesh){gs.add(n.geometry);for(const m of Array.isArray(n.material)?n.material:[n.material]){ms.add(m);for(const v of Object.values(m||{}))if(v?.isTexture)ts.add(v);}}});gs.forEach(g=>g?.dispose());ms.forEach(m=>m?.dispose());ts.forEach(t=>t.dispose());}
// Keep every placement; subdivide mobile InstancedMesh bounds to cull off-screen bank segments.
export function bankRockBuckets(placements,mobile){
 if(!mobile)return [placements];
 const buckets=new Map(),cell=36;
 for(const p of placements){
  const key=Math.floor(p.x/cell)+":"+Math.floor(p.z/cell);
  if(!buckets.has(key))buckets.set(key,[]);
  buckets.get(key).push(p);
 }
 return [...buckets.values()];
}
export function prefetchPolyHavenMetadata({skipSky=false,deferRocks=false}={}){return new Map(Object.entries(APPROVED_POLYHAVEN).filter(([key])=>!(skipSky&&key==="sky")&&!(deferRocks&&key==="rocks")).map(([key,id])=>[key,metadata(id).then(value=>({value}),error=>({error}))]));}
export async function loadPolyHavenEnvironment(T,root,renderer,quality,onProgress=()=>{},prefetched=null,{skipSky=false,deferRocks=false}={}){
 const status={},surfaceMaterials={},textures=[],geos=[],instances=[],models=[],metrics={},rockTemplates=[];let skyFile=null,disposed=false,rockLoad=null;const res=quality==="mobile"?"1k":"2k";
 async function job(key,id){status[key]="loading";try{const cached=prefetched?.get(key);const result=cached?await cached:null;if(result?.error)throw result.error;const files=result?result.value:await metadata(id);
 if(key==="sky"){const f=choose(files,"hdri",res,["hdr"]);skyFile={url:f.url,size:f.size,md5:f.md5,id};metrics[key]=skyFile;status[key]="metadata-resolved-awaiting-runtime";}
 else if(key==="rocks"){const f=choose(files,"gltf","1k",["gltf"]),manager=new T.LoadingManager(),base=new URL(".",f.url).href;
 const table=new Map(Object.entries(f.include||{}).filter(([,v])=>v?.url).map(([k,v])=>[k.replace(/^\.\//,""),allowed(v).url]));
 manager.setURLModifier(url=>{let rel=url.startsWith(base)?url.slice(base.length):url;try{rel=decodeURIComponent(rel);}catch{}return table.get(rel)||url;});
 const {GLTFLoader}=await import("https://unpkg.com/three@0.160.0/examples/jsm/loaders/GLTFLoader.js");
 let expired=false,gltf;const raw=new GLTFLoader(manager).loadAsync(f.url).then(g=>{if(expired){disposeModel(g.scene);throw Error("late model discarded");}return g;});try{gltf=await bounded(raw,24000);}catch(e){expired=true;throw e;}
 if(disposed){disposeModel(gltf.scene);return;}
 models.push(gltf.scene);gltf.scene.updateMatrixWorld(true);const parts=[];gltf.scene.traverse(n=>{if(n.isMesh&&n.geometry&&!n.isSkinnedMesh)parts.push(n);});if(parts.length<2)throw Error("separate stone meshes unavailable");
 let seed=8142;const rnd=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296),dummy=new T.Object3D();
 const spots=Array.from({length:72},(_,i)=>{const z=-145+rnd()*290;return {z,x:riverX(z)+(i%2?-1:1)*(riverHalfWidth(z)+1.2+rnd()*3),scale:.42+rnd()*.88,yaw:rnd()*6.283};});
 const normalizedOwned=new Set();rockTemplates.push(...normalizeRockTemplates(T,gltf.scene,normalizedOwned));geos.push(...normalizedOwned);rockTemplates.forEach((part,index)=>{const g=part.geometry;const placements=spots.filter((_,i)=>i%Math.min(parts.length,12)===index);
 for(const list of bankRockBuckets(placements,quality==="mobile")){
  if(!list.length)continue;
  const mesh=new T.InstancedMesh(g,part.material,list.length);mesh.name="Poly Haven Rock Moss Set 01 "+index;
  mesh.receiveShadow=true;mesh.castShadow=true;
  list.forEach((p,i)=>{dummy.position.set(p.x,heightAt(p.x,p.z)-.06,p.z);dummy.rotation.set(0,p.yaw,0);dummy.scale.setScalar(p.scale);dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix);});
  mesh.instanceMatrix.needsUpdate=true;mesh.computeBoundingSphere();root.add(mesh);instances.push(mesh);
 }});metrics[key]={sourceSize:f.size,md5:f.md5,dependencyCount:table.size,instances:72};status[key]="loaded";}
 else{let f;try{f=choose(files,"Diffuse",res,["jpg","png"]);}catch{f=choose(files,"diff",res,["jpg","png"]);}
 metrics[key]={size:f.size,md5:f.md5,url:f.url};let expired=false,tex;const raw=new T.TextureLoader().loadAsync(f.url).then(t=>{if(expired){t.dispose();throw Error("late texture discarded");}return t;});try{tex=await bounded(raw);}catch(e){expired=true;throw e;}
 tex.colorSpace=T.SRGBColorSpace;tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.anisotropy=Math.min(4,renderer.capabilities.getMaxAnisotropy?.()||1);tex.needsUpdate=true;textures.push(tex);surfaceMaterials[key]={map:tex};status[key]="loaded-albedo";
 // Cliff PBR channels are prioritized within the terrain shader's texture-unit budget.
 if(key==="cliff"&&quality!=="mobile"){
  const channels=await Promise.allSettled([["nor_gl","normalMap"],["rough","roughnessMap"]].map(async ([channel,slot])=>{
   const f=choose(files,channel,res,["jpg","png"]);let late=false,t;
   const load=new T.TextureLoader().loadAsync(f.url).then(v=>{if(late){v.dispose();throw Error("late texture discarded");}return v;});
   try{t=await bounded(load);}catch(e){late=true;throw e;}
   t.colorSpace=T.NoColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=tex.anisotropy;t.needsUpdate=true;textures.push(t);surfaceMaterials[key][slot]=t;metrics[key][channel]={size:f.size,md5:f.md5,url:f.url};
  }));
  status[key]=channels.every(v=>v.status==="fulfilled")?"loaded-pbr":"loaded-albedo-partial-pbr";
 }}
 }catch(e){status[key]="fallback: "+String(e.message||e);console.warn("CARVAHALL Poly Haven",id,e);}}
 if(skipSky)status.sky="not-requested-safe-graphics";
 if(deferRocks)status.rocks="deferred-decorative";
 onProgress("PREPARANDO MATERIAIS POLY HAVEN",.84);
 const entries=Object.entries(APPROVED_POLYHAVEN).filter(([key])=>!(skipSky&&key==="sky")&&!(deferRocks&&key==="rocks"));if(quality==='mobile'){for(const [k,id] of entries)await job(k,id);}else await Promise.all(entries.map(([k,id])=>job(k,id)));
 return {status,surfaceMaterials,skyFile,metrics,get rocksLoaded(){return status.rocks==="loaded";},
 startDeferredRocks(){
  if(!deferRocks||disposed)return Promise.resolve(false);
  rockLoad??=job("rocks",APPROVED_POLYHAVEN.rocks).then(()=>!disposed&&status.rocks==="loaded");
  return rockLoad;
 },
 createRockField(target,spots){
  if(status.rocks!=="loaded"||!rockTemplates.length)return null;
  return createRockField(T,target,rockTemplates,spots);
 },dispose(){disposed=true;root.remove(...instances);instances.forEach(m=>m.dispose?.());geos.forEach(g=>g.dispose());textures.forEach(t=>t.dispose());models.forEach(disposeModel);}};
}
