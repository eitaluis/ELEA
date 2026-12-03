// Same approved spruce models and canopy LODs, streamed across the continuous valley.
// Book-derived zones, numerical densities/coordinates are production interpretation.
export const REGIONAL_CELL=256,REGIONAL_SPACING=8;
export function outsideCoreForest(x,z){return z>=750||z<-1906.5||Math.abs(x)>1856.5;}
const randFor=(ix,iz)=>{let seed=(Math.imul(ix,73856093)^Math.imul(iz,19349663)^0x738a)>>>0;return ()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);};
export function regionalForestSpots(ix,iz,env){
 const rnd=randFor(ix,iz),out=[];
 for(let j=0;j<REGIONAL_CELL/REGIONAL_SPACING;j++)for(let i=0;i<REGIONAL_CELL/REGIONAL_SPACING;i++){
  const x=ix*REGIONAL_CELL+(i+.5)*REGIONAL_SPACING+(rnd()-.5)*3.2,z=iz*REGIONAL_CELL+(j+.5)*REGIONAL_SPACING+(rnd()-.5)*3.2;
  const roll=rnd(),youngRoll=rnd(),scaleRoll=rnd(),yaw=rnd()*Math.PI*2;
  const [minX,minZ,maxX,maxZ]=env.bounds;
  if(!outsideCoreForest(x,z)||x<minX+5||x>maxX-5||z<minZ+5||z>maxZ-5||env.excluded(x,z))continue;
  const y=env.heightAt(x,z),s=env.slopeAt(x,z),biome=env.biome(x,z,y,s);
  if(roll>=biome.density)continue;
  const young=youngRoll<(biome.zone==="edge"?.29:.22);
  out.push({x,z,y,scale:.72+scaleRoll*(young?.64:.67),yaw,young,zone:biome.zone});
 }
 return out;
}
// Only nearby cells allocate full model LODs. Distant cells use the same placements
// in the approved baked impostor (or lowest mesh when baking is unavailable).
export function createRegionalForest(T,root,adult,young,makeField,env,distances,{mobile=false,budget:sharedBudget=null}={}){
 const cells=new Map(),range=adult.range,near=190;let elapsed=1,previous="",pending=0,disposed=false,cached={cells:0,fullCells:0,placements:0,visibleMeshInstances:0,pending:0,range,spacing:REGIONAL_SPACING,zones:{}};
 const cellDistance=(ix,iz,p)=>Math.hypot(Math.max(ix*REGIONAL_CELL-p.x,p.x-(ix+1)*REGIONAL_CELL,0),Math.max(iz*REGIONAL_CELL-p.z,p.z-(iz+1)*REGIONAL_CELL,0));
 function drop(c){for(const f of c.fields)for(const m of f.meshes){root.remove(m);m.dispose?.();}c.fields=[];}
 function build(c,full){drop(c);c.full=full;
  const group=(lod,spots)=>{if(!spots.length)return;const levels=full?lod.levels:[lod.levels.at(-1)];c.fields.push(makeField(T,root,levels,spots,distances,range,full,true,full?lod.cuts:null));};
  const useYoung=young&&(full||young.derived||!adult.derived);
  const adults=c.spots.filter(p=>!p.young||!useYoung).map(p=>p.young?{...p,scale:p.scale*.38}:p);
  group(adult,adults);if(useYoung)group(young,c.spots.filter(p=>p.young));
 }
 return {update(camera,dt=0){if(disposed||!camera)return;elapsed+=dt;if(elapsed<.20)return;elapsed=0;
  const p=camera.getWorldPosition(new T.Vector3());root.worldToLocal(p);
  const cx=Math.floor(p.x/REGIONAL_CELL),cz=Math.floor(p.z/REGIONAL_CELL),key=cx+":"+cz;
  if(key!==previous){previous=key;
    for(const [k,c] of cells)if(cellDistance(c.ix,c.iz,p)>range+REGIONAL_CELL){drop(c);cells.delete(k);}
  }
  const desired=[],span=Math.ceil(range/REGIONAL_CELL)+1;
  for(let j=-span;j<=span;j++)for(let i=-span;i<=span;i++){const ix=cx+i,iz=cz+j,d=cellDistance(ix,iz,p),k=ix+":"+iz;if(d<=range+96)desired.push({ix,iz,k,d});}
  desired.sort((a,b)=>a.d-b.d);
  let budget=mobile?1:10;pending=0;
  for(const q of desired){let c=cells.get(q.k);const full=q.d<=(c?.full?250:near);
   if(!c){if(budget<=0||sharedBudget&&!sharedBudget.take()){pending++;continue;}budget--;c={ix:q.ix,iz:q.iz,spots:regionalForestSpots(q.ix,q.iz,env),fields:[],full,zones:{}};for(const spot of c.spots)c.zones[spot.zone]=(c.zones[spot.zone]||0)+1;cells.set(q.k,c);if(c.spots.length)build(c,full);}
   else if(c.spots.length&&c.full!==full&&budget>0&&(!sharedBudget||sharedBudget.take())){budget--;build(c,full);}
  }
  for(const c of cells.values())for(const f of c.fields)f.update(camera,.25);
  const zones={};let placements=0,visibleInstances=0,fullCells=0;for(const c of cells.values()){placements+=c.spots.length;if(c.full&&c.spots.length)fullCells++;for(const [zone,num] of Object.entries(c.zones))zones[zone]=(zones[zone]||0)+num;for(const f of c.fields)visibleInstances+=f.meshes.reduce((a,v)=>a+v.count,0);}cached={cells:cells.size,fullCells,placements,visibleMeshInstances:visibleInstances,pending,range,spacing:REGIONAL_SPACING,zones};
 },dispose(){disposed=true;for(const c of cells.values())drop(c);cells.clear();cached={cells:0,fullCells:0,placements:0,visibleMeshInstances:0,pending:0,range,spacing:REGIONAL_SPACING,zones:{}};},snapshot(){return cached;}};
}
