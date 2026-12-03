// The forest owns its approach vegetation, regardless of the entry route.
// Use the same atlas-space seed lattice as the adjoining corridor, but return
// region-local instance positions. This is a QA composition of approved assets.
import {createNearbyGroundCover} from "../../../core/nearby-ground-cover.mjs?v=east-cover-qa-v1";
import {createPlainsCoverSampler,createPlainsStoneSampler,approachCoverDensity} from "../plains-cover.mjs?v=east-horizon-qa-v1";
import {FOREST_ORIGIN,FOREST_BOUNDS} from "./region-definition.mjs?v=forest-parity-qa-v1";
const [ox,oy,oz]=FOREST_ORIGIN,[xmin,zmin,,zmax]=FOREST_BOUNDS;
export function createApproachCoverSamplers({heightAt,roadPoints,colliders}){
 function pathDistance(x,z){let best=Infinity;for(let i=1;i<roadPoints.length;i++){const [ax,az]=roadPoints[i-1],[bx,bz]=roadPoints[i],dx=bx-ax,dz=bz-az,t=Math.max(0,Math.min(1,((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz||1)));best=Math.min(best,Math.hypot(x-ax-dx*t,z-az-dz*t));}return best;}
 const contains=(x,z)=>x>=xmin+ox&&x<xmin+ox+480&&z>=zmin+oz&&z<=zmax+oz;
 const exclude=(x,z,margin)=>{x-=ox;z-=oz;return pathDistance(x,z)<margin||colliders.some(b=>x>b.minX-.5&&x<b.maxX+.5&&z>b.minZ-.5&&z<b.maxZ+.5);};
 const params={contains,density:x=>approachCoverDensity(x-ox-xmin),heightAt:(x,z)=>{const h=heightAt(x-ox,z-oz);return Number.isFinite(h)?h+oy:NaN;}};
 const local=sampler=>(ix,iz,size)=>{if(ox%size||oz%size)throw Error("Forest cover cell grid must align with atlas");return sampler(ix+ox/size,iz+oz/size,size).map(p=>({...p,x:p.x-ox,y:p.y-oy,z:p.z-oz}));};
 return {grass:local(createPlainsCoverSampler({...params,exclude:(x,z)=>exclude(x,z,5)})),stones:local(createPlainsStoneSampler({...params,exclude:(x,z)=>exclude(x,z,6)}))};
}
export function approachCoverSignature(samplers){
 let h=2166136261,grass=0,stones=0;const view=new DataView(new ArrayBuffer(4));
 for(let i=-30;i<-15;i++)for(let j=-6;j<6;j++)for(const kind of ["grass","stones"]){
  const list=samplers[kind](i,j,32);if(kind==="grass")grass+=list.length;else stones+=list.length;
  for(const p of list)for(const n of [p.x,p.y,p.z,p.scale,p.scaleY??1,p.yaw,p.variant??0]){view.setFloat32(0,n,true);h=Math.imul(h^view.getUint32(0,true),16777619)>>>0;}
 }
 return {hash:h.toString(16).padStart(8,"0"),grass,stones,fadeMeters:480};
}
export function createApproachCover({samplers,grassFactory,stoneFactory,lowMemory=false}){
 const grass=grassFactory?createNearbyGroundCover({sampleCell:samplers.grass,createField:grassFactory,maxAdds:lowMemory?1:2}):null;
 const stones=stoneFactory?createNearbyGroundCover({sampleCell:samplers.stones,createField:stoneFactory,maxAdds:1}):null;
 const signature=approachCoverSignature(samplers);
 return {signature,update(x,z,camera,dt){grass?.update(x,z,camera,dt);stones?.update(x,z,camera,dt);},snapshot(){return {signature,grass:{status:grass?"approved-meadow-models":"source-unavailable",...grass?.snapshot()},stones:{status:stones?"approved-rock-models":"source-unavailable",...stones?.snapshot()}};},dispose(){grass?.dispose();stones?.dispose();}};
}
