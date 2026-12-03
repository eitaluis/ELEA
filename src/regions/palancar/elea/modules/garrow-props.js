import {limitModelTextures} from "../../../../core/mobile-memory.mjs?v=mobile-residency-v3";
import {MOBILE_RESOURCES} from "../../../../core/mobile-render-resources.mjs?v=mobile-renderer-2-residency-20261203";
import {ActionObjectIndex} from './action-object-index.mjs';
// Approved CC0 props. No guessed URLs; choose official 1K glTF dependencies.
export const SPECS={table:{id:"wooden_table_02",author:"Serhii Khromov",triLimit:1000},stool:{id:"wooden_stool_02",author:"Kuutti Siitonen",triLimit:15000},lantern:{id:"wooden_lantern_01",author:"James Ray Cock",triLimit:12000},bowl:{id:"wooden_bowl_02",author:"Kuutti Siitonen",triLimit:8000},...{"bed":{"id":"wooden-bed","provider":"tevy","lod":1,"author":"Tevy","triLimit":4200},"dresser":{"id":"chest-of-drawers","provider":"tevy","lod":2,"author":"Tevy","triLimit":3000},"nightstand":{"id":"WoodenTable_02","author":"Fran Calvente","triLimit":3500},"shelf":{"id":"Shelf_01","author":"Gabriel Radić","triLimit":1000},"stone":{"id":"stone_01","author":"Dario Barresi / Rico Cilliers","triLimit":1800,"preparedOnly":true},"shell":{"id":"lambis_shell","author":"Kuutti Siitonen","triLimit":2500,"preparedOnly":true},"pan":{"id":"brass_pan_01","author":"Rico Cilliers","triLimit":5500},"pot":{"id":"brass_pot_01","author":"Rico Cilliers","triLimit":5500}}};
Object.assign(SPECS,{"barrel":{"id":"wooden-barrel","provider":"tevy","lod":1,"author":"Tevy","triLimit":4300},"sack":{"id":"tied-burlap-sack","provider":"tevy","lod":1,"author":"Tevy","triLimit":1500},"basket":{"id":"wicker_basket_01","author":"Kuutti Siitonen","triLimit":5000,"preparedOnly":true},"hammer":{"id":"cross_pein_hammer","author":"Tics","triLimit":3000}});
const host=u=>typeof u==="string"&&/^https:\/\/(?:[a-z0-9-]+\.)*polyhaven\.(?:org|com)\//i.test(u);
export function selectPackage(data){const f=data?.gltf?.["1k"]?.gltf;if(!f||!host(f.url))throw Error("1K glTF unavailable");const include=Object.entries(f.include||{}).map(([k,v])=>({key:k.replace(/^\.\//,""),url:v.url,size:Number(v.size)}));const sizes=[Number(f.size),...include.map(v=>v.size)];if(!include.length||include.some(v=>!host(v.url))||sizes.some(v=>!Number.isFinite(v)||v<=0))throw Error("invalid dependency metadata");const bytes=sizes.reduce((a,b)=>a+b,0);if(bytes>8388608)throw Error("8 MiB package budget exceeded");return {url:f.url,include,bytes,md5:f.md5||null};}
export function fitScale(size,limits){if(![size.x,size.y,size.z,...limits].every(v=>Number.isFinite(v)&&v>0))throw Error("invalid size");return Math.min(limits[0]/size.x,limits[1]/size.y,limits[2]/size.z);}
function release(root){const g=new Set(),m=new Set(),t=new Set();root?.traverse(o=>{if(!o.isMesh)return;g.add(o.geometry);for(const v of Array.isArray(o.material)?o.material:[o.material]){m.add(v);for(const x of Object.values(v||{}))if(x?.isTexture)t.add(x);}});g.forEach(v=>v?.dispose());m.forEach(v=>v?.dispose());t.forEach(v=>v.dispose());}
function bounded(p,ms,onLate){let timer,expired=false;return Promise.race([p.then(v=>{if(expired){onLate?.(v);throw Error("late asset discarded");}return v;}),new Promise((_,reject)=>timer=setTimeout(()=>{expired=true;reject(Error("timeout"));},ms))]).finally(()=>clearTimeout(timer));}
export const PREPARED_BASE=new URL("../../assets/prepared/interiors-v2/",import.meta.url).href;
export function validatePreparedEntry(entry,spec){return !!(entry&&entry.id===spec.id&&Number.isInteger(entry.bytes)&&entry.bytes>0&&entry.bytes<=8388608&&Number.isInteger(entry.triangles)&&entry.triangles>0&&entry.triangles<=spec.triLimit&&/^[a-f0-9]{64}$/.test(entry.sha256));}
export function createInteriorProps(T,parent,placements,renderer,{mobile=false}={}){
 const status={},owned=new Set(),placed=[],controllers=new Set(),actionObjects=new ActionObjectIndex();let disposed=false,epoch=0,active=false,prepared=null,ktx2=null,modelLoader=null;
 const timedFetch=async(url,ms=12000)=>{const c=new AbortController();controllers.add(c);const t=setTimeout(()=>c.abort(),ms);try{const res=await fetch(url,{signal:c.signal,cache:"no-cache"});if(!res.ok)throw Error("HTTP "+res.status);return await res.arrayBuffer();}finally{clearTimeout(t);controllers.delete(c);}};
 async function getPrepared(){
  try{
   const raw=await timedFetch(PREPARED_BASE+"report.json",5000),report=JSON.parse(new TextDecoder().decode(raw));
   if(!["prepared","partial"].includes(report.status)||report.version!==2)return {};
   return Object.fromEntries(Object.entries(report.assets||{}).filter(([key,entry])=>SPECS[key]&&validatePreparedEntry(entry,SPECS[key])).map(([key,entry])=>[key,{...entry,base:PREPARED_BASE}]));
  }catch{return {};}
 }
 async function makeLoader(manager){const [{GLTFLoader},{KTX2Loader},{MeshoptDecoder}]=await Promise.all([import("https://unpkg.com/three@0.160.0/examples/jsm/loaders/GLTFLoader.js"),import("https://unpkg.com/three@0.160.0/examples/jsm/loaders/KTX2Loader.js"),import("https://unpkg.com/three@0.160.0/examples/jsm/libs/meshopt_decoder.module.js")]);const l=new GLTFLoader(manager).setMeshoptDecoder(MeshoptDecoder);if(renderer){if(!ktx2)ktx2=new KTX2Loader().setTranscoderPath("https://unpkg.com/three@0.160.0/examples/jsm/libs/basis/").setWorkerLimit(mobile?MOBILE_RESOURCES.propWorkers:4).detectSupport(renderer);l.setKTX2Loader(ktx2);}return l;}
 async function preparedModel(k,s){const entry=prepared?.[k];if(!validatePreparedEntry(entry,s))return null;const bytes=await timedFetch(entry.base+k+".glb",20000);if(bytes.byteLength!==entry.bytes)throw Error("prepared size mismatch");if(!globalThis.crypto?.subtle)throw Error("SHA-256 unavailable");const digest=Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",bytes)),v=>v.toString(16).padStart(2,"0")).join("");if(digest!==entry.sha256)throw Error("prepared checksum mismatch");const l=await makeLoader();return {gltf:await bounded(l.parseAsync(bytes,""),25000,v=>release(v.scene)),file:{bytes:entry.bytes,md5:null,sha256:entry.sha256},source:"prepared-verified"};}
 function clear(){epoch++;active=false;actionObjects.clear();controllers.forEach(c=>c.abort());controllers.clear();for(const o of placed.splice(0))parent.remove(o);for(const o of owned)release(o);owned.clear();for(const [k,p] of Object.entries(placements)){p.fallback?.forEach(o=>o.visible=true);p.onUnloaded?.();status[k]={state:"unloaded"};}}
 async function load(k,e){const s=SPECS[k],p=placements[k];if(!s||!p)return;status[k]={state:"loading"};let model;
 try{let file,gltf,source;
 let pre=null;try{pre=await preparedModel(k,s);}catch(err){if(s.preparedOnly)throw err;}
 if(disposed||e!==epoch){if(pre)release(pre.gltf.scene);return;}
 if(pre){({file,gltf,source}=pre);}
 else if(s.preparedOnly)throw Error("optimized asset package not yet published");
 else if(s.provider==="tevy"){const url="https://tevy.dev/models/"+s.id+"/v1/lod"+s.lod+".glb";const bytes=await timedFetch(url,20000);if(bytes.byteLength>8388608)throw Error("8 MiB budget");file={bytes:bytes.byteLength,md5:null};gltf=await bounded((await makeLoader()).parseAsync(bytes,""),25000,v=>release(v.scene));source="pinned-tevy";}
 else {const ctrl=new AbortController();controllers.add(ctrl);const timer=setTimeout(()=>ctrl.abort(),10000);
 try{const res=await fetch("https://api.polyhaven.com/files/"+s.id,{signal:ctrl.signal,cache:"force-cache"});if(!res.ok)throw Error("metadata "+res.status);file=selectPackage(await res.json());}finally{clearTimeout(timer);controllers.delete(ctrl);}
 if(disposed||e!==epoch)return;
 const base=new URL(".",file.url).href,map=new Map(file.include.map(v=>[v.key,v.url])),allowed=new Set([file.url,...file.include.map(v=>v.url)]),manager=new T.LoadingManager();
 manager.setURLModifier(url=>{if(allowed.has(url)||/^(blob:|data:)/.test(url))return url;let rel=url.startsWith(base)?url.slice(base.length):url;try{rel=decodeURIComponent(rel);}catch{}const v=map.get(rel.replace(/^\.\//,""));if(!v)throw Error("undeclared dependency "+rel);return v;});
 gltf=await bounded((await makeLoader(manager)).loadAsync(file.url),25000,v=>release(v.scene));source="official-1k";}
 model=gltf.scene;if(disposed||e!==epoch){release(model);return;}
 if(mobile)limitModelTextures(model,MOBILE_RESOURCES.propTexture);
 let triangles=0,meshes=0;model.traverse(o=>{if(!o.isMesh)return;triangles+=(o.geometry.index?.count??o.geometry.attributes.position?.count??0)/3;meshes++;o.castShadow=true;o.receiveShadow=true;});if(!meshes||triangles>s.triLimit)throw Error("triangle budget "+triangles);
 const oriented=new T.Group();oriented.add(model);model.rotation.y+=p.modelYaw||0;oriented.updateMatrixWorld(true);if(p.longAxis){const raw=new T.Box3().setFromObject(oriented).getSize(new T.Vector3());if((p.longAxis==="z"&&raw.x>raw.z)||(p.longAxis==="x"&&raw.z>raw.x)){model.rotation.y+=Math.PI/2;oriented.updateMatrixWorld(true);}}const bounds=new T.Box3().setFromObject(oriented),size=bounds.getSize(new T.Vector3()),center=bounds.getCenter(new T.Vector3()),scale=fitScale(size,p.limits||p.points[0].limits);
 model.position.x-=center.x;model.position.y-=bounds.min.y;model.position.z-=center.z;
 const items=p.points.map(v=>{const wrapper=new T.Group();wrapper.name="Approved interior "+s.id;wrapper.add(model.clone(true));wrapper.scale.setScalar(v.limits?fitScale(size,v.limits):scale);wrapper.position.set(v.x,typeof v.y==="function"?v.y():v.y,v.z);wrapper.rotation.y=v.yaw||0;return wrapper;});
 owned.add(model);for(const [i,o] of items.entries()){parent.add(o);placed.push(o);const v=p.points[i];if(v.actionId)actionObjects.register(v.actionId,{kind:k,object:o,collider:v.actionCollider||null,dimensions:size.clone().multiplyScalar(o.scale.x).toArray(),source:'approved-interior',
       commitPlacement(position,yaw){
        if(!Array.isArray(position)||position.length!==3||!position.every(Number.isFinite)||!Number.isFinite(yaw)||!o.parent)return false;
        const c=v.actionCollider,dx=position[0]-v.x,dz=position[2]-v.z;
        if(c){c.minX+=dx;c.maxX+=dx;c.minZ+=dz;c.maxZ+=dz;c.active=true;}
        [v.x,v.y,v.z]=position;v.yaw=yaw;o.position.fromArray(position);o.rotation.set(0,yaw,0);return true;
       }});}p.fallback?.forEach(o=>o.visible=false);p.onLoaded?.(size.y*scale,items,size.clone().multiplyScalar(scale));
 status[k]={state:"loaded",source,sourceBytes:file.bytes,md5:file.md5,sha256:file.sha256||null,triangles,meshes,sourceDimensions:size.toArray(),scale,instances:items.length};
 }catch(err){if(model&&!owned.has(model))release(model);if(!disposed&&e===epoch)status[k]={state:"fallback",reason:String(err.message||err)};}}
 return {status,getNpcActionObjects:()=>actionObjects.list(),update(near){if(disposed)return;if(!near){if(active)clear();return;}if(active)return;active=true;const e=epoch;void(async()=>{const report=await getPrepared();if(disposed||e!==epoch)return;prepared=report;
 // Load actual autonomous-task objects before unrelated furniture. This does
 // not create a substitute mesh, and all original placements remain intact.
 const priority=Object.keys(placements).filter(k=>placements[k].points?.some(v=>v.actionId)&&k==="basket");
 for(const k of priority){
   if(disposed||e!==epoch)return;
   await load(k,e);
   if(disposed||e!==epoch)return;
   if(status[k]?.state==="fallback"&&/timeout|abort|network|fetch|HTTP 5|not yet published/i.test(status[k].reason||"")){
     prepared={...prepared,...await getPrepared()};
     if(disposed||e!==epoch)return;
     await load(k,e);
   }
 }
 if(disposed||e!==epoch)return;
 if(placements.table)await load("table",e);if(disposed||e!==epoch)return;if(placements.shelf)await load("shelf",e);if(disposed||e!==epoch)return;const keys=Object.keys(placements).filter(k=>k!=="table"&&k!=="shelf"&&!priority.includes(k)&&placements[k].points?.length);const batch=mobile?MOBILE_RESOURCES.propBatch:3;for(let i=0;i<keys.length;i+=batch){if(disposed||e!==epoch)return;await Promise.all(keys.slice(i,i+batch).map(k=>load(k,e)));if(mobile)await new Promise(resolve=>setTimeout(resolve,180));}})();},dispose(){disposed=true;clear();ktx2?.dispose();}};
}

// Backwards-compatible export for the existing farmhouse.
export const createGarrowProps=createInteriorProps;
