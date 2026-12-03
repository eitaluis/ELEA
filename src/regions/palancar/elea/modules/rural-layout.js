import {regionalFieldMask} from "./forest-biome.js";
import {inTherinsfordReserve} from "./south-palancar.js";
import {roadX,riverX,riverHalfWidth,heightAt,slopeAt,garrowRoadAnchor,roadSamples,GARROW_DISTANCE_METERS,REGION_BOUNDS} from "./topography-ristvak-v1.js";
// Temporary land-use data only. Canon fixes the house distance and barn separation,
// not field geometry, tree count or the compass bearing of the farm buildings.
export function farmLayout(){
 const [,anchorZ]=garrowRoadAnchor();
 const houseX=-27, accessZ=anchorZ;
 // Distance to house center via the main-road polyline and straight side path.
 // Find junction such that main-road length + branch length = canonical 10 miles.
 const rows=roadSamples().filter(z=>z>=0);let distance=0,prev=0,junctionZ=0;
 for(const z of rows){if(z<=0)continue;const seg=Math.hypot(roadX(z)-roadX(prev),z-prev);
 const end=distance+seg+Math.abs(houseX-roadX(z));
 if(end>=GARROW_DISTANCE_METERS){let lo=0,hi=1;for(let i=0;i<40;i++){const f=(lo+hi)/2,xx=roadX(prev)+(roadX(z)-roadX(prev))*f;if(distance+seg*f+Math.abs(houseX-xx)<GARROW_DISTANCE_METERS)lo=f;else hi=f;}junctionZ=prev+(z-prev)*(lo+hi)/2;break;}
 distance+=seg;prev=z;}
 const house=[houseX,junctionZ],barn=[houseX,junctionZ+30.48];
 return {house,barn,junction:[roadX(junctionZ),junctionZ],referenceAccessZ:accessZ,field:{minX:-50,maxX:-15,minZ:junctionZ+50,maxZ:junctionZ+200},distanceMeters:GARROW_DISTANCE_METERS,barnSeparationMeters:30.48};
}
export const FARM=farmLayout();
export function inFarmReserve(x,z){return x>-55&&x<10&&Math.abs(z-FARM.house[1])<245;}
export function fieldMask(x,z){return regionalFieldMask(x,z,roadX(z),riverX(z),riverHalfWidth(z),FARM.house[1]);}
export function ruralSpots(ix,iz,kind){
 const size=kind==="tree"?256:64;
 let state=(Math.imul(ix,73856093)^Math.imul(iz,19349663)^(kind==="tree"?0x6473:0x5a2b))>>>0;
 const rand=()=>((state=(Math.imul(state,1664525)+1013904223)>>>0)/4294967296);
 const spots=[],n=kind==="tree"?240:120;
 for(let i=0;i<n;i++){const x=(ix+rand())*size,z=(iz+rand())*size;
 if(z<750||z>=REGION_BOUNDS[3]-5||Math.abs(x)>3590||inTherinsfordReserve(x,z,riverX(z)))continue;
 const dr=Math.abs(x-roadX(z)),dw=Math.abs(x-riverX(z))-riverHalfWidth(z);
 if(dr<(kind==="tree"?10:4.5)||dw<3||inFarmReserve(x,z)||fieldMask(x,z))continue;
 const y=heightAt(x,z),s=slopeAt(x,z);if(s>(kind==="tree"?1.1:.45)||y>620)continue;
 if(kind==="tree"){const riparian=dw<22,flank=Math.abs(x)>115;const cluster=Math.sin(x*.021+Math.sin(z*.012)*2)+Math.cos(z*.019-x*.01);
 if(!riparian&&(!flank||cluster<-.15))continue;}
 spots.push({x,z,y:y+.012,scale:kind==="tree"?.60+rand()*.70:.82+rand()*.34,yaw:rand()*Math.PI*2});
 }
 return spots;
}
// Cells are generated deterministically and own only instance buffers, not shared GLB assets.
export function createRuralField(THREE,root,levels,kind,makeField,{budget=null}={}){
 const size=kind==="tree"?256:64,radius=kind==="tree"?780:155, cells=new Map();
 let previous="",elapsed=1;
 function drop(cell){for(const mesh of cell.meshes){root.remove(mesh);mesh.dispose?.();}}
 return {update(camera,dt=0){if(!camera)return;elapsed+=dt;if(elapsed<.25)return;elapsed=0;
 const p=camera.getWorldPosition(new THREE.Vector3());root.worldToLocal(p);
 const cx=Math.floor(p.x/size),cz=Math.floor(p.z/size),key=cx+":"+cz;
 if(key!==previous||budget){previous=key;const span=Math.ceil(radius/size),desired=new Set();
 if(p.z>750-radius)for(let j=-span;j<=span;j++)for(let i=-span;i<=span;i++){
 const ix=cx+i,iz=cz+j,dx=Math.max(ix*size-p.x,p.x-(ix+1)*size,0),dz=Math.max(iz*size-p.z,p.z-(iz+1)*size,0);
 if(Math.hypot(dx,dz)>radius)continue;const k=ix+":"+iz;desired.add(k);
 if(!cells.has(k)&&(!budget||budget.take())){const spots=ruralSpots(ix,iz,kind);if(spots.length)cells.set(k,makeField(THREE,root,levels,spots,kind==="tree"?[44,105]:[23,62],radius+size));}
 }
 for(const [k,cell] of cells)if(!desired.has(k)){drop(cell);cells.delete(k);}
 }
 for(const cell of cells.values())cell.update(camera,.25);
 },dispose(){for(const cell of cells.values())drop(cell);cells.clear();},snapshot(){return {cells:cells.size,instances:[...cells.values()].reduce((n,c)=>n+c.meshes.reduce((m,v)=>m+v.count,0),0)};}};
}
