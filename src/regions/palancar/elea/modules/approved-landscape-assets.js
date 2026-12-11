import {cellsForPlacement} from "./mobile-spatial-instances.mjs?v=elea-spatial-candidate-v1";
import {createCliffSurface,buildCliffShell,floatGeometry} from "./igualda-cliff-composition.js?v=palancar-topology-cache-v1-20261202";
import {PREPARED_BASE} from "./prepared-palancar.js";
import {heightAt,riverX,riverHalfWidth,riverY,FALLS,slopeAt,roadX,UPPER_SITES,spineReliefActive} from "./topography-ristvak-v1.js";
// Exact vendor-pinned catalogue URLs; no legacy scene dependencies.
export const APPROVED_MODELS=Object.freeze({
 peak:{slug:"mountain-peak",lod:2,dimensions:[3201.43,747.97,3037.36]},
 ridge:{slug:"mountain-ridge",lod:2,dimensions:[4001.48,476.44,1859.61]},
 cliff:{slug:"cliff-face",lod:2,dimensions:[36.23,26.19,10.27]},
 outcrop:{slug:"rock-outcrop",lod:1,dimensions:[9.57,2.9,6.24]},
 scree:{slug:"scree-slope",lod:2,dimensions:[23.6,7.26,17.8]},
 boulder:{slug:"granite-river-boulder",lod:1,dimensions:[1.17,.56,1.12]},
 log:{slug:"fallen-log",lod:1,dimensions:[6.32,.45,.48]},
 mountainside:{slug:"mountainside",lod:1,dimensions:null}
});
export const modelUrl=(entry,lod=entry.lod)=>entry.slug==="mountainside"?PREPARED_BASE+"Mountainside-lod.glb":PREPARED_BASE+"tevy/models/"+entry.slug+"/v1/lod"+lod+".glb";
function releaseModel(root){const g=new Set(),m=new Set(),t=new Set();root.traverse(n=>{if(n.isMesh){g.add(n.geometry);for(const a of Array.isArray(n.material)?n.material:[n.material]){m.add(a);for(const v of Object.values(a||{}))if(v?.isTexture)t.add(v);}}});g.forEach(v=>v?.dispose());m.forEach(v=>v?.dispose());t.forEach(v=>v?.dispose());}
function timedModel(loader,url,ms=16000){
 let late=false,timer;
 const p=loader.loadAsync(url).then(g=>{if(late){releaseModel(g.scene);throw Error("late result discarded");}return g;});
 return Promise.race([p,new Promise((_,reject)=>{timer=setTimeout(()=>{late=true;reject(Error("model timeout"));},ms);})]).finally(()=>clearTimeout(timer));
}
export function validateDimensions(actual,expected){return actual.every((v,i)=>Number.isFinite(v)&&v>0&&(expected?v/expected[i]>.45&&v/expected[i]<1.7:v>.05&&v<100));}
export function assetPlacements(){
 const placements={peak:[],ridge:[],cliff:[],outcrop:[],scree:[],boulder:[],log:[],mountainside:[]};
 // Two bounded detailed formations on the northern shoulders; never across the water opening.
 for(const side of [-1,1]){const z=FALLS.baseZ-38,x=riverX(z)+side*(riverHalfWidth(z)+55);placements.mountainside.push({x,z,y:heightAt(x,z)-8,yaw:side*.20,scale:1.0});}
 // Large eroded forms complement the continuous distant base, not radial horizon tiles.
 for(const [x,z,yaw,scale] of [[-2700,-2050,.12,.90],[2700,-2300,-.24,.83],[-400,-4400,.35,.92]])placements.peak.push({x,z,y:heightAt(x,z)-140,yaw,scale});
 for(const [x,z,yaw,scale] of [[-2600,-500,Math.PI*.47,.94],[2640,-550,-Math.PI*.46,.94],[-2650,-2450,.12,.80],[2650,-2450,-.18,.83]])placements.ridge.push({x,z,y:heightAt(x,z)-115,yaw,scale});
 // Overlap modular bedrock in irregular tiers on both shoulders, keeping the water opening.
 for(let i=0;i<12;i++){
  const f=(i+.5)/12,z=FALLS.crestZ+(FALLS.baseZ-FALLS.crestZ)*f,cy=riverY(z),center=riverX(z),w=riverHalfWidth(z);
  for(const side of [-1,1]){
   const scale=2.2+.40*Math.sin(i*1.7+side),width=36.23*scale;
   const x=center+side*(w+14+width*.52);
   placements.cliff.push({x,z:z+4+5*Math.sin(i*.93+side),y:heightAt(x,z+4+5*Math.sin(i*.93+side))-3,yaw:side*.10+.07*Math.sin(i*1.8),scale});
   const scale2=scale*1.19,x2=x+side*(width*.82);
   placements.cliff.push({x:x2,z:z-30-9*Math.cos(i*1.3),y:heightAt(x2,z-30-9*Math.cos(i*1.3))-4,yaw:side*.18,scale:scale2});
  }
 }
 let seed=80131;const rnd=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 for(let i=0;i<72;i++){
  const z=-590+rnd()*860,side=i%2?-1:1,x=side*(110+rnd()*220),s=slopeAt(x,z);
  if(s>.95||Math.abs(x-riverX(z))<riverHalfWidth(z)+12)continue;
  placements.outcrop.push({x,z,y:heightAt(x,z)-.35,yaw:rnd()*6.283,scale:.7+rnd()*1.5});
 }
 for(let i=0;i<22;i++){const side=i%2?-1:1,z=FALLS.baseZ+20+rnd()*120,x=riverX(z)+side*(riverHalfWidth(z)+20+rnd()*100);placements.scree.push({x,z,y:heightAt(x,z)-1.8,yaw:(side<0?.25:-.25)+rnd()*.35,scale:1.2+rnd()*1.4});}
 for(let i=0;i<112;i++){const z=-510+rnd()*970,side=i%2?-1:1,x=riverX(z)+side*(riverHalfWidth(z)+.2+rnd()*2.8);placements.boulder.push({x,z,y:heightAt(x,z)-.13,yaw:rnd()*6.283,scale:.65+rnd()*.85});}
 for(let i=0;i<32;i++){const z=-480+rnd()*1050,x=(i%2?-1:1)*(115+rnd()*170);if(slopeAt(x,z)>.32||Math.abs(x-roadX(z))<15||Math.abs(x-riverX(z))<riverHalfWidth(z)+10)continue;placements.log.push({x,z,y:heightAt(x,z)-.09,yaw:rnd()*6.283,scale:.72+rnd()*.45});}
 const glade=UPPER_SITES.clearing;
 for(let i=0;i<8;i++){const angle=1.0+i*.14,x=glade.x+38*Math.cos(angle),z=glade.z+38*Math.sin(angle);placements.boulder.push({x,z,y:heightAt(x,z)-.15,yaw:angle,scale:1.4+(i%3)*.35});}
 return placements;
}
// Normalize models to their bounding-box bottom, then ground that bottom using
// samples across the actual rotated footprint. Never use river height as rock support.
export function groundedPlacement(p,size,scale,key,terrain=heightAt){
 const halfX=size.x*scale*.5,halfZ=size.z*scale*.5,co=Math.cos(p.yaw),si=Math.sin(p.yaw);
 const embed=Math.max(.08,Math.min(120,size.y*scale*.10));
 let lowest=Infinity,highest=-Infinity,blocked=false;
 for(let i=0;i<=4;i++)for(let j=0;j<=4;j++){
  const u=(i/2-1)*halfX,v=(j/2-1)*halfZ,x=p.x+u*co+v*si,z=p.z-u*si+v*co;
  const h=terrain(x,z);lowest=Math.min(lowest,h);highest=Math.max(highest,h);
  if((key==="cliff"||key==="mountainside"||key==="scree")&&Math.abs(x-riverX(z))<riverHalfWidth(z)+7)blocked=true;
 }
 if(blocked||!Number.isFinite(lowest))return null;
 return {...p,y:Math.min(p.y,lowest-embed),scale,supportMin:lowest,supportMax:highest};
}
export async function loadApprovedLandscape(T,root,loader,mobile){
 const status={},models=[],instances=[],geometries=[],placements=assetPlacements();
 const mobileSpatial=mobile&&typeof location!=="undefined"&&new URLSearchParams(location.search).get("mobileSpatialQA")!=="0";
 let faceSurface=null;
 // Low LOD for large silhouettes on both profiles, higher only on small local assets.
 const loadOne=async ([key,entry])=>{
  if(spineReliefActive()&&["cliff","mountainside","peak","ridge"].includes(key)){status[key]={state:"retired-as-dominant-surface",reason:"real DTM now owns mountain geometry",instances:0};return;}
  let source=null,owned=[],batches=[];
  const url=modelUrl(entry,mobile?Math.max(1,entry.lod):entry.lod);
  try{
   const gltf=await timedModel(loader,url);source=gltf.scene;source.updateMatrixWorld(true);
   const box=new T.Box3().setFromObject(source),size=box.getSize(new T.Vector3()),center=box.getCenter(new T.Vector3());
   if(!validateDimensions([size.x,size.y,size.z],entry.dimensions))throw Error("Unexpected GLB bounds "+size.toArray().join(","));
   if(key==="cliff"||key==="mountainside"){
    try{
     faceSurface??=createCliffSurface();
     const shell=buildCliffShell(T,source,box,key,faceSurface);
     root.add(...shell.meshes);instances.push(...shell.meshes);geometries.push(...shell.geometries);models.push(source);
     status[key]={state:"loaded-runtime-validated-bounds",url,instances:shell.stats.tiles,trianglesPerModel:shell.stats.sourceTriangles,dimensions:size.toArray(),composition:shell.stats,grounding:"front surface registration, embedded backs"};
     return;
    }catch(e){console.warn("Igualda face composition fallback",key,e);status[key]={compositionFallback:String(e.message||e)};}
   }
   const spots=placements[key].map(p=>groundedPlacement(p,size,key==="mountainside"?p.scale*Math.min(2.8,38/Math.max(size.x,size.z)):p.scale,key)).filter(Boolean),dummy=new T.Object3D();let triangles=0,parts=0;
   if(!spots.length)throw Error("No safely grounded placements");
   const cells=cellsForPlacement(key,spots,{enabled:mobileSpatial});
   source.traverse(node=>{if(!node.isMesh||!node.geometry||node.isSkinnedMesh)return;parts++;
    const g=floatGeometry(T,node);g.translate(-center.x,-box.min.y,-center.z);owned.push(g);
    triangles+=Math.floor((g.index?.count??g.attributes.position.count)/3);
    for(const [cellIndex,cell] of cells.entries()){
     const mesh=new T.InstancedMesh(g,node.material,cell.length);
     mesh.name=(key==="mountainside"?"Poly Haven ":"Tevy ")+entry.slug+" · "+key+(cells.length>1?" · cell "+cellIndex:"");
     mesh.receiveShadow=true;mesh.castShadow=key==="boulder"||key==="log"||key==="outcrop";
     for(let i=0;i<cell.length;i++){const p=cell[i];dummy.position.set(p.x,p.y,p.z);dummy.rotation.set(0,p.yaw,0);dummy.scale.setScalar(p.scale);dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix);}
     mesh.instanceMatrix.needsUpdate=true;mesh.computeBoundingSphere();batches.push(mesh);
    }
   });
   if(!parts||!triangles||triangles>(key==="mountainside"?65000:60000))throw Error("Invalid or unexpectedly heavy GLB");
   root.add(...batches);instances.push(...batches);geometries.push(...owned);models.push(source);
   status[key]={...status[key],state:"loaded-runtime-validated-bounds",url,instances:spots.length,rejectedUnsupported:placements[key].length-spots.length,grounding:"actual GLB footprint and terrain sampler",trianglesPerModel:triangles,dimensions:size.toArray(),renderCells:cells.length};
  }catch(e){root.remove(...batches);batches.forEach(m=>m.dispose?.());owned.forEach(g=>g.dispose());if(source)releaseModel(source);status[key]={state:"not-loaded",url,reason:String(e.message||e)};console.warn("Approved landscape",key,e);}
 };
 const entries=Object.entries(APPROVED_MODELS);if(mobile){for(const entry of entries)await loadOne(entry);}else await Promise.all(entries.map(loadOne));
 return {status,dispose(){root.remove(...instances);instances.forEach(m=>m.dispose?.());geometries.forEach(g=>g.dispose());models.forEach(releaseModel);}};
}
