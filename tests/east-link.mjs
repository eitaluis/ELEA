import assert from "node:assert/strict";
import * as T from "three";
import {createRegionFrame} from "../src/core/region-frame.mjs";
import {createEastLink,createEastLinkStream} from "../src/regions/east/east-link.mjs";
import {createNorthernPlains} from "../src/regions/east/northern-plains.mjs";
import {REGION_BOUNDS,GRID_X,meshX,walkHeightAt,roadX,riverX,riverY,riverHalfWidth,surfaceWeights} from "../src/regions/palancar/elea/modules/topography-ristvak-v1.js";
import {extendedHeightAt,approachTestSpawns,forestColliders,forestLayout} from "../src/regions/east/du-weldenvarden-west/scene.js";
const plains=createNorthernPlains({bounds:REGION_BOUNDS,columns:GRID_X,meshX,heightAt:walkHeightAt,roadX,riverX,riverY,riverHalfWidth,surfaceWeights});
const forest={bounds:[-960,-192,192,192],heightAt:extendedHeightAt};
// Deliberately a QA placement, not a canonical distance or production origin.
const origin=[96000,0,0],link=createEastLink({plains,forest,forestOrigin:origin});
const frame=createRegionFrame("test",[120,8,-44]);assert.deepEqual(frame.toLocal(frame.toWorld([5,2,3])),[5,2,3]);assert.deepEqual(frame.worldBounds([-1,-2,3,4]),[119,-46,123,-40]);
assert.deepEqual(frame.worldCollider({minX:0,maxX:1,minZ:2,maxZ:3,minY:4,maxY:5}),{minX:120,maxX:121,minZ:-42,maxZ:-41,minY:12,maxY:13});
assert(Number.isNaN(frame.worldHeight(()=>NaN)(0,0)));assert.throws(()=>createRegionFrame("bad",[0,NaN,1]));
const spawn=approachTestSpawns()[0],worldSpawn=link.east.worldDestination(spawn);assert.deepEqual(link.east.toLocal(worldSpawn.position),spawn.position);
const firstCollider=forestColliders(forestLayout())[0];assert.equal(link.east.worldCollider(firstCollider).minX,firstCollider.minX+origin[0]);
assert.deepEqual(link.east.worldFeature({kind:"road",points:[[-960,0],[-192,1]]}).points,[[95040,0],[95808,1]]);
let seamWest=0,seamEast=0;
for(let i=0;i<=2000;i++){
 const v=i/2000,zW=36000+1200*v,zE=-192+384*v;
 seamWest=Math.max(seamWest,Math.abs(link.heightAt(link.x0,zW)-plains.heightAt(link.x0,zW)));
 seamEast=Math.max(seamEast,Math.abs(link.heightAt(link.x1,zE)-forest.heightAt(-960,zE)));
}
assert(seamWest<1e-7&&seamEast<1e-7);
assert(Number.isNaN(link.heightAt(link.x0-1,36600)));
assert(Number.isNaN(link.heightAt(link.x1,193)));
let last=null,maximumGrade=0;
for(let i=0;i<link.xs.length;i++){
 const x=link.xs[i],section=link.crossSection(x),z=(section[0]+section[1])/2,y=link.heightAt(x,z);
 assert(Number.isFinite(y));if(last)maximumGrade=Math.max(maximumGrade,Math.abs(y-last.y)/Math.hypot(x-last.x,z-last.z));last={x,y,z};
}
assert(maximumGrade<.3);
const root=new T.Group(),mat=new T.MeshStandardMaterial(),stream=createEastLinkStream(T,root,mat,link);
let maxResident=0,maxRayError=0,maxMeshSeam=0;
const ray=new T.Raycaster();
for(const id of [0,1,Math.floor(link.cells/2),link.cells-2,link.cells-1]){
 const a=link.xs[id*32],b=link.xs[(id+1)*32],x=(a+b)/2,section=link.crossSection(x),z=(section[0]+section[1])/2;
 stream.update(x,z);maxResident=Math.max(maxResident,root.children.length);assert(stream.snapshot().resident.includes(id));root.updateMatrixWorld(true);
 for(const t of [.17,.48,.83]){
  const X=a+(b-a)*t,j=id*32+Math.floor(32*t),u=(X-link.xs[j])/(link.xs[j+1]-link.xs[j]),l=link.crossSection(link.xs[j]),r=link.crossSection(link.xs[j+1]),Z=(l[0]+l[1])*(1-u)/2+(r[0]+r[1])*u/2;
  const Y=link.heightAt(X,Z);ray.set(new T.Vector3(X,Y+100,Z),new T.Vector3(0,-1,0));const hit=ray.intersectObjects(root.children,false)[0];assert(hit,"Missing rendered corridor surface");maxRayError=Math.max(maxRayError,Math.abs(hit.point.y-Y));
 }
 if(id<link.cells-1){
  const m=link.buildCell(T,id,mat),n=link.buildCell(T,id+1,mat),p=m.geometry.attributes.position,q=n.geometry.attributes.position,c=link.vs.length;
  for(let k=0;k<c;k++){const i=p.count-c+k;maxMeshSeam=Math.max(maxMeshSeam,Math.abs(p.getX(i)+m.position.x-q.getX(k)-n.position.x),Math.abs(p.getY(i)-q.getY(k)),Math.abs(p.getZ(i)-q.getZ(k)));}
  m.geometry.dispose();n.geometry.dispose();
 }
}
assert(maxResident<=6);assert(maxRayError<.03);assert(maxMeshSeam<.001);
stream.update(-100000,-100000);assert.equal(root.children.length,0);stream.dispose();mat.dispose();
console.log("EAST_LINK_QA "+JSON.stringify({qaForestOrigin:origin,length:link.length,cells:link.cells,columns:link.vs.length,seamWest,seamEast,maxMeshSeam,maxRayError,maximumGrade,maxResident,liveTravel:false}));
