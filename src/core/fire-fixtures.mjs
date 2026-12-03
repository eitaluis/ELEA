// Approved Tevy wall torch and candle cluster only. Explicit fixture registration;
// no clock-triggered ignition. Shared bounded point-light pool; no shadow allocations.
export const FIRE_ASSETS=Object.freeze({
 torch:{file:"wall-torch-bracket",flames:["flame"],range:10,power:24},
 candle:{file:"candle-cluster",flames:["flames","glow"],range:5,power:7},
 handheld:{file:"handheld-torch",flames:["light"],range:8,power:17}
});
export function selectFireLights(records,position,limit=4,roomId=undefined){
 return records.filter(r=>r.lit&&r.visible!==false&&(roomId===undefined||(r.roomId??null)===roomId)&&r.position?.length===3&&r.position.every(Number.isFinite))
 .map(r=>({r,d:r.position.reduce((s,v,i)=>s+(v-position[i])**2,0)}))
 .filter(({r,d})=>d<=(r.range+12)**2).sort((a,b)=>a.d-b.d||String(a.r.id).localeCompare(String(b.r.id))).slice(0,limit).map(x=>x.r);
}
export function createFireFixtures(T,scene,{mobile=false,safe=false,renderer=null}={}){
 const records=new Map(),lights=[],models=new Map();let elapsed=0,disposed=false,loaderPromise=null,ktx2=null;
 const maxLights=safe?2:mobile?3:5;
 function register({id,kind,root,flameNodes,position,lit=false,audioProfile=null,roomId=null,marker=null,follow=null}){
  const spec=FIRE_ASSETS[kind];if(disposed||!spec||!id||records.has(id)||!root||!Array.isArray(flameNodes)||!flameNodes.length||!Array.isArray(position)||position.length!==3||!position.every(Number.isFinite))return false;
  const r={id,kind,root,flameNodes,position:[...position],lit:!!lit,range:spec.range,power:spec.power,audioProfile,roomId,marker,follow};
  records.set(id,r);for(const node of flameNodes)node.visible=r.lit;return true;
 }
 async function makeLoader(){
  if(!renderer||disposed)throw Error("Fire asset loader unavailable");
  if(!loaderPromise)loaderPromise=Promise.all([import("three/addons/loaders/GLTFLoader.js"),import("three/addons/loaders/KTX2Loader.js"),import("three/addons/libs/meshopt_decoder.module.js")]).then(([{GLTFLoader},{KTX2Loader},{MeshoptDecoder}])=>{
   if(disposed)throw Error("Fire service disposed");
   ktx2=new KTX2Loader().setTranscoderPath("https://unpkg.com/three@0.160.0/examples/jsm/libs/basis/").detectSupport(renderer);
   return new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).setKTX2Loader(ktx2);
  }).catch(e=>{loaderPromise=null;throw e;});
  return loaderPromise;
 }
 async function loadApproved(kind,loader=null){
  const spec=FIRE_ASSETS[kind];if(!spec||disposed)throw Error("Unknown fire asset");
  loader=loader||await makeLoader();if(disposed)throw Error("Fire service disposed");
  const lod=safe?2:mobile?1:0,key=kind+":"+lod;
  if(!models.has(key)){const url=new URL("../../assets/environment/day-night/"+spec.file+"-lod"+lod+".glb",import.meta.url).href;
   const pending=loader.loadAsync(url).then(g=>{if(disposed){g.scene.traverse(n=>{if(n.isMesh){n.geometry?.dispose();for(const m of Array.isArray(n.material)?n.material:[n.material])m?.dispose();}});throw Error("Disposed fire fixture load");}return g.scene;}).catch(e=>{models.delete(key);throw e;});models.set(key,pending);}
  const root=(await models.get(key)).clone(true),flameNodes=[];root.traverse(n=>{if(spec.flames.includes(n.name))flameNodes.push(n);});if(!flameNodes.length)throw Error("Approved asset missing separate flame nodes");
  flameNodes.forEach(n=>n.visible=false);return {root,flameNodes,lod};
 }
 // Floor/surface anchored models are fitted from their real geometry, not guessed origin.
 async function placeOnSurface({id,kind,parent,position,maxFootprint=.48,lit=false,roomId=null}){
  if(disposed||!parent||records.has(id)||!Array.isArray(position)||position.length!==3||!position.every(Number.isFinite))return null;
  const model=await loadApproved(kind);if(disposed)return null;
  const {root,flameNodes,lod}=model;root.updateMatrixWorld(true);
  const bbox=new T.Box3().setFromObject(root),size=bbox.getSize(new T.Vector3());
  if(bbox.isEmpty()||Math.max(size.x,size.z)>maxFootprint||size.y>1||size.y<.05)throw Error("Approved fire fixture exceeds surface envelope");
  root.position.set(position[0]-(bbox.min.x+bbox.max.x)*.5,position[1]-bbox.min.y,position[2]-(bbox.min.z+bbox.max.z)*.5);
  root.name=id;parent.add(root);root.updateWorldMatrix(true,true);
  const flameBounds=new T.Box3();for(const node of flameNodes)if(node.name!=="glow")flameBounds.expandByObject(node);
  if(flameBounds.isEmpty()){parent.remove(root);throw Error("Missing flame contact bounds");}
  const center=flameBounds.getCenter(new T.Vector3()),anchor=center.toArray();
  // Contact is a real flame vertex, not empty space between grouped flames.
  let best=Infinity,contactAnchor=null;const vertex=new T.Vector3();
  for(const node of flameNodes)if(node.name!=="glow")node.traverse(mesh=>{
    const pos=mesh.geometry?.attributes?.position;if(!mesh.isMesh||!pos)return;
    for(let i=0;i<pos.count;i++){vertex.fromBufferAttribute(pos,i);mesh.localToWorld(vertex);const d=vertex.distanceToSquared(center);if(d<best){best=d;contactAnchor=vertex.toArray();}}
  });
  if(kind==="candle"&&!contactAnchor){parent.remove(root);throw Error("Missing actual candle flame vertices");}
  if(!register({id,kind,root,flameNodes,position:anchor,lit,roomId})){parent.remove(root);return null;}
  return {id,root,lod,anchor,contactAnchor,size:size.toArray()};
 }
 // Tevy bracket's measured back plane is local Z=0, flame projects +Z.
 async function placeOnWall({id,parent,position,yaw=0,lit=false,roomId=null}){
  if(disposed||!parent||records.has(id)||!Array.isArray(position)||position.length!==3||!position.every(Number.isFinite)||!Number.isFinite(yaw))return null;
  const {root,flameNodes,lod}=await loadApproved("torch");if(disposed)return null;
  root.updateMatrixWorld(true);const box=new T.Box3().setFromObject(root),size=box.getSize(new T.Vector3());
  if(box.isEmpty()||size.x>.5||size.y>.9||size.z>.6||size.y<.15)throw Error("Approved wall torch outside measured mounting envelope");
  const flameBounds=new T.Box3();for(const n of flameNodes)flameBounds.expandByObject(n);
  if(flameBounds.isEmpty()||flameBounds.getCenter(new T.Vector3()).z<=box.min.z+.02)throw Error("Wall torch orientation invalid");
  const backing=new T.Vector3((box.min.x+box.max.x)*.5,0,box.min.z).applyAxisAngle(new T.Vector3(0,1,0),yaw);
  root.rotation.y=yaw;root.position.fromArray(position).sub(backing);root.name=id;parent.add(root);root.updateWorldMatrix(true,true);
  flameBounds.makeEmpty();for(const n of flameNodes)flameBounds.expandByObject(n);
  const anchor=flameBounds.getCenter(new T.Vector3()).toArray();
  if(!register({id,kind:"torch",root,flameNodes,position:anchor,lit,roomId})){parent.remove(root);return null;}
  return {id,root,lod,anchor,size:size.toArray()};
 }
 // The approved handheld model has baked emissive flame and an explicit light
 // marker; it is an already-burning portable source, never an unlit target.
 async function placePortable({id,parent,position,roomId=null,follow=null,audioProfile=null}){
  if(disposed||!parent||records.has(id)||!Array.isArray(position)||position.length!==3||!position.every(Number.isFinite))return null;
  const {root,flameNodes,lod}=await loadApproved("handheld");if(disposed)return null;
  root.updateMatrixWorld(true);const bbox=new T.Box3().setFromObject(root),size=bbox.getSize(new T.Vector3());
  if(bbox.isEmpty()||size.y<.4||size.y>.75||Math.max(size.x,size.z)>.3||flameNodes.length!==1)throw Error("Portable torch envelope invalid");
  root.position.set(position[0]-(bbox.min.x+bbox.max.x)*.5,position[1]-bbox.min.y,position[2]-(bbox.min.z+bbox.max.z)*.5);
  root.name=id;parent.add(root);root.updateWorldMatrix(true,true);
  const marker=flameNodes[0],anchor=marker.getWorldPosition(new T.Vector3()).toArray();
  if(!register({id,kind:"handheld",root,flameNodes,position:anchor,lit:true,roomId,marker,follow,audioProfile})){parent.remove(root);return null;}
  return {id,kind:"fire-source",root,object:root,lod,anchor,size:size.toArray(),marker,grip:[(bbox.min.x+bbox.max.x)*.5,bbox.min.y+.15,(bbox.min.z+bbox.max.z)*.5],isLit:()=>records.get(id)?.lit===true};
 }
 function isLit(id){return records.get(id)?.lit===true;}
 function setLit(id,lit){const r=records.get(id);if(!r||r.kind==="handheld"&&!lit)return false;r.lit=!!lit;r.flameNodes.forEach(n=>n.visible=r.lit);return true;}
 function unregister(id){const r=records.get(id);if(!r)return false;records.delete(id);for(const n of r.flameNodes)n.visible=false;return true;}
 function update(dt,position,roomId=undefined){if(disposed||!position)return;elapsed=(elapsed+Math.max(0,Math.min(.2,dt||0)))%100000;
  for(const r of records.values()){if(r.follow){const room=r.follow(r.root);if(room!==undefined)r.roomId=room;}if(r.marker&&r.root.parent)r.position=r.marker.getWorldPosition(new T.Vector3()).toArray();}
  const candidates=selectFireLights([...records.values()].map(r=>({...r,visible:r.root.visible!==false})),position,maxLights,roomId);
  if(candidates.length&&!lights.length){for(let i=0;i<maxLights;i++){const l=new T.PointLight(0xffab56,0,7,2);l.castShadow=false;l.name="ELEA local fire light";scene.add(l);lights.push(l);}}
  lights.forEach((l,i)=>{const r=candidates[i];if(!r){l.intensity=0;return;}const phase=r.position[0]*.13+r.position[2]*.31;l.position.fromArray(r.position);l.distance=r.range;l.intensity=r.power*(.93+.07*Math.sin(elapsed*8.1+phase)+.035*Math.sin(elapsed*13.7-phase));});
 }
 function dispose(){disposed=true;ktx2?.dispose();for(const l of lights)scene.remove(l);lights.length=0;for(const r of records.values())r.flameNodes.forEach(n=>n.visible=false);records.clear();const geometries=new Set(),materials=new Set(),textures=new Set();for(const p of models.values())p.then(root=>{root.traverse(n=>{if(!n.isMesh)return;if(n.geometry&&!geometries.has(n.geometry)){geometries.add(n.geometry);n.geometry.dispose();}for(const m of Array.isArray(n.material)?n.material:[n.material])if(m&&!materials.has(m)){materials.add(m);for(const value of Object.values(m))if(value?.isTexture&&!textures.has(value)){textures.add(value);value.dispose();}m.dispose();}});}).catch(()=>{});models.clear();}
 function audioSources(){return [...records.values()].filter(r=>r.audioProfile==="wood-fire"&&r.lit&&r.root.visible!==false).map(r=>({id:r.id,lit:true,visible:true,audioProfile:r.audioProfile,roomId:r.roomId,position:r.position}));}
 return {register,loadApproved,placeOnSurface,placeOnWall,placePortable,isLit,setLit,unregister,update,dispose,audioSources,snapshot:()=>({registered:records.size,fixtures:[...records.values()].map(r=>({id:r.id,kind:r.kind,lit:r.lit,position:r.position,roomId:r.roomId})),lit:[...records.values()].filter(r=>r.lit).length,lightPool:lights.length,activeLights:lights.filter(l=>l.intensity>0).length})};
}
