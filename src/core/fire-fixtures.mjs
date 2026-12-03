// Approved Tevy wall torch and candle cluster only. Explicit fixture registration;
// no clock-triggered ignition. Shared bounded point-light pool; no shadow allocations.
export const FIRE_ASSETS=Object.freeze({
 torch:{file:"wall-torch-bracket",flames:["flame"],range:7,power:10},
 candle:{file:"candle-cluster",flames:["flames","glow"],range:4,power:4}
});
export function selectFireLights(records,position,limit=4){
 return records.filter(r=>r.lit&&r.visible!==false&&r.position?.length===3&&r.position.every(Number.isFinite))
 .map(r=>({r,d:r.position.reduce((s,v,i)=>s+(v-position[i])**2,0)}))
 .filter(({r,d})=>d<=(r.range+12)**2).sort((a,b)=>a.d-b.d||String(a.r.id).localeCompare(String(b.r.id))).slice(0,limit).map(x=>x.r);
}
export function createFireFixtures(T,scene,{mobile=false,safe=false}={}){
 const records=new Map(),lights=[],models=new Map();let elapsed=0,disposed=false;
 const maxLights=safe?2:mobile?3:5;
 function register({id,kind,root,flameNodes,position,lit=false}){
  const spec=FIRE_ASSETS[kind];if(disposed||!spec||!id||records.has(id)||!root||!Array.isArray(flameNodes)||!flameNodes.length||!Array.isArray(position)||position.length!==3||!position.every(Number.isFinite))return false;
  const r={id,kind,root,flameNodes,position:[...position],lit:!!lit,range:spec.range,power:spec.power};
  records.set(id,r);for(const node of flameNodes)node.visible=r.lit;return true;
 }
 async function loadApproved(kind,loader){
  const spec=FIRE_ASSETS[kind];if(!spec||disposed)throw Error("Unknown fire asset");
  const lod=safe?2:mobile?1:0,key=kind+":"+lod;
  if(!models.has(key)){const url=new URL("../../assets/environment/day-night/"+spec.file+"-lod"+lod+".glb",import.meta.url).href;
   const pending=loader.loadAsync(url).then(g=>{if(disposed){g.scene.traverse(n=>{if(n.isMesh){n.geometry?.dispose();for(const m of Array.isArray(n.material)?n.material:[n.material])m?.dispose();}});throw Error("Disposed fire fixture load");}return g.scene;}).catch(e=>{models.delete(key);throw e;});models.set(key,pending);}
  const root=(await models.get(key)).clone(true),flameNodes=[];root.traverse(n=>{if(spec.flames.includes(n.name))flameNodes.push(n);});if(!flameNodes.length)throw Error("Approved asset missing separate flame nodes");
  flameNodes.forEach(n=>n.visible=false);return {root,flameNodes,lod};
 }
 function setLit(id,lit){const r=records.get(id);if(!r)return false;r.lit=!!lit;r.flameNodes.forEach(n=>n.visible=r.lit);return true;}
 function unregister(id){const r=records.get(id);if(!r)return false;records.delete(id);for(const n of r.flameNodes)n.visible=false;return true;}
 function update(dt,position){if(disposed||!position)return;elapsed=(elapsed+Math.max(0,Math.min(.2,dt||0)))%100000;
  const candidates=selectFireLights([...records.values()].map(r=>({...r,visible:r.root.visible!==false})),position,maxLights);
  if(candidates.length&&!lights.length){for(let i=0;i<maxLights;i++){const l=new T.PointLight(0xffab56,0,7,2);l.castShadow=false;l.name="ELEA local fire light";scene.add(l);lights.push(l);}}
  lights.forEach((l,i)=>{const r=candidates[i];if(!r){l.intensity=0;return;}const phase=r.position[0]*.13+r.position[2]*.31;l.position.fromArray(r.position);l.distance=r.range;l.intensity=r.power*(.93+.07*Math.sin(elapsed*8.1+phase)+.035*Math.sin(elapsed*13.7-phase));});
 }
 function dispose(){disposed=true;for(const l of lights)scene.remove(l);lights.length=0;for(const r of records.values())r.flameNodes.forEach(n=>n.visible=false);records.clear();const geometries=new Set(),materials=new Set(),textures=new Set();for(const p of models.values())p.then(root=>{root.traverse(n=>{if(!n.isMesh)return;if(n.geometry&&!geometries.has(n.geometry)){geometries.add(n.geometry);n.geometry.dispose();}for(const m of Array.isArray(n.material)?n.material:[n.material])if(m&&!materials.has(m)){materials.add(m);for(const value of Object.values(m))if(value?.isTexture&&!textures.has(value)){textures.add(value);value.dispose();}m.dispose();}});}).catch(()=>{});models.clear();}
 return {register,loadApproved,setLit,unregister,update,dispose,snapshot:()=>({registered:records.size,lit:[...records.values()].filter(r=>r.lit).length,lightPool:lights.length,activeLights:lights.filter(l=>l.intensity>0).length})};
}
