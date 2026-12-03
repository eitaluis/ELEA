// Forge technical regression. No candidate mesh is loaded or approved by this test.
import assert from "node:assert/strict";
import {roadX,walkHeightAt} from "../elea/modules/topography-ristvak-v1.js";
import {therinsfordBuildings,therinsfordRoutes,clearOfBuildings} from "../elea/modules/therinsford-blockout.js";
const buildings=therinsfordBuildings(roadX),b=buildings.find(v=>v.kind==="smith");
assert(b);assert.equal(b.w,11);assert.equal(b.d,9);
let min=Infinity,max=-Infinity,groundSamples=0;
for(let dx=-b.w/2;dx<=b.w/2;dx+=.5)for(let dz=-b.d/2;dz<=b.d/2;dz+=.5){
 const y=walkHeightAt(b.x+dx,b.z+dz);assert(Number.isFinite(y));min=Math.min(min,y);max=Math.max(max,y);groundSamples++;
}
const floor=max+.015;assert(max-min<.25);
let threshold=0,doorSamples=0;
for(let dz=-b.door/2+.34;dz<=b.door/2-.34;dz+=.1){
 const x=b.x+b.side*(b.w/2+.05),z=b.z+dz;
 assert(clearOfBuildings(buildings,x,z,.34));
 threshold=Math.max(threshold,Math.abs(floor-walkHeightAt(x,z)));doorSamples++;
}
assert(threshold<.15);
const a=therinsfordRoutes(roadX).find(v=>v.id==="therinsford-smith");assert(a);
let routeSamples=0;
for(let i=0;i<a.route.length;i++){
 const p=a.route[i].position,q=a.route[(i+1)%a.route.length].position,n=Math.max(1,Math.ceil(Math.hypot(p[0]-q[0],p[2]-q[2])/.05));
 for(let j=0;j<=n;j++){
  assert(clearOfBuildings(buildings,p[0]+(q[0]-p[0])*j/n,p[2]+(q[2]-p[2])*j/n,.34));
  routeSamples++;
 }
}
// Supplier-declared extents only, not verified GLB or interior clearances.
// Tevy 9.39 X 7.34 Y 7.03 Z fits unrotated in the lot; if entrance needs 90° rotation it does not fit Z.
assert(9.39<=b.w&&7.03<=b.d);
assert(9.39>b.d);
console.log(JSON.stringify({groundSamples,doorSamples,routeSamples,foundationRelief:max-min,maxThreshold:threshold,modelEnvelopeOnly:"unrotated fits; quarter-turn needs new review"}));
