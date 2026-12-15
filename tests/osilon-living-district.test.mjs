import assert from 'node:assert/strict';
import * as T from 'three';
import {CollisionWorld} from '../src/core/collision.js';
import {safeTestPoint} from '../src/core/test-travel.js';
import {getInteriorData,interiorHeightAt,forestLayout,forestColliders,trail} from '../src/regions/east/du-weldenvarden-west/scene.js';
import {FOREST_QA_BOUNDS} from '../src/regions/east/du-weldenvarden-west/region-definition.mjs';
import {forestFlightCanopy} from '../src/regions/east/mounted-airspace.mjs';
import {buildOsilonDistrict,osilonDistrictPlan} from '../src/regions/east/du-weldenvarden-west/osilon-district.mjs';
const data=getInteriorData(),heightAt=interiorHeightAt,plan=osilonDistrictPlan(data.osilon,heightAt);
const stage=new T.Group(), owned=new Set(),base=new T.MeshStandardMaterial();
const district=buildOsilonDistrict(T,stage,plan,heightAt,owned,{wall:base});
const trees=[...forestLayout(),...data.trees], boxes=[...forestColliders(trees),...district.colliders];
const physics=new CollisionWorld();physics.setColliders(boxes);
const city={heightAt,regionBounds:FOREST_QA_BOUNDS};
const clear=(x,z,r=.3)=>!!safeTestPoint(city,physics,[x,heightAt(x,z),z],r);
const meters=(a,b)=>Math.hypot(b[0]-a[0],b[1]-a[1]);
const samples=(p)=>{
 for(let i=1;i<p.length;i++){const a=p[i-1],b=p[i],n=Math.ceil(meters(a,b)*4);
  for(let j=0;j<=n;j++){const x=a[0]+(b[0]-a[0])*(j/n||0),z=a[1]+(b[1]-a[1])*(j/n||0);assert(clear(x,z),`blocked at ${x.toFixed(2)}, ${z.toFixed(2)} on ${JSON.stringify(p)}`);}
 }
};
assert.equal(district.buildings,4);assert.equal(plan.residents.length,4);
for(const path of plan.paths)samples(path);
for(const actor of plan.residents)samples([...actor.route,actor.route[0]].map(n=>[n.position[0],n.position[2]]));
for(const b of plan.buildings){
 const [x,y,z]=b.position;
 assert(clear(x,z));assert(!clear(x+b.r,z));assert(district.canopyAt(x,z,1)>y+4);
}
const cx=plan.x,cz=plan.z,canopy=forestFlightCanopy(trees,heightAt);
assert(!Number.isFinite(canopy(cx,cz,28)));assert(!Number.isFinite(district.canopyAt(cx,cz,28)));assert(clear(cx,cz,11));
for(let x=962;x<cx;x++)assert(clear(x,trail(x)));
assert(district.group.children.filter(m=>m.isMesh).length<=25);
for(const v of owned)v.dispose?.();
console.log(JSON.stringify({buildings:district.buildings,residents:plan.residents.length,paths:plan.paths.length,doors:4,groundLandingClearance:11,airLandingClearance:28,architectureDraws:district.group.children.filter(m=>m.isMesh).length}));
