import assert from 'node:assert/strict';
import * as T from 'three';
import {CollisionWorld} from '../src/core/collision.js';
import {getInteriorData,interiorHeightAt as h,forestColliders,forestLayout} from '../src/regions/east/du-weldenvarden-west/scene.js';
import {buildOsilonDistrict,osilonDistrictPlan} from '../src/regions/east/du-weldenvarden-west/osilon-district.mjs';
import {buildOsilonTerraces,osilonTerracePlan} from '../src/regions/east/du-weldenvarden-west/osilon-terraces.mjs';
const d=getInteriorData(),p=osilonTerracePlan(d.osilon,h),root=new T.Group(),owned=new Set();
const ram=buildOsilonDistrict(T,root,osilonDistrictPlan(d.osilon,h),h,owned,{});
const t=buildOsilonTerraces(T,root,p,h,owned,true),w=new CollisionWorld();
w.setColliders([...forestColliders([...forestLayout(),...d.trees]),...ram.colliders,...t.colliders]);
let maxGrade=0,meters=0;
const clear=(x,z)=>{const o={x,z,y:h(x,z)};w.resolve(o,.32,1.82);assert(Math.hypot(o.x-x,o.z-z)<.001,`obstructed ${(x-p.x).toFixed(2)},${(z-p.z).toFixed(2)}`);};
function verify(path,grade=true){
 for(let i=1;i<path.length;i++){
  const [a,b]=path[i-1],[c,d]=path[i],l=Math.hypot(c-a,d-b),N=Math.ceil(l/.23);
  if(grade)meters+=l;
  let py=h(a,b);
  for(let j=0;j<=N;j++){
   const x=a+(c-a)*j/N,z=b+(d-b)*j/N,y=h(x,z);
   clear(x,z);if(grade)maxGrade=Math.max(maxGrade,Math.abs(y-py)/(l/N));py=y;
  }
 }
}
for(const path of p.paths)verify(path);
for(const a of p.residents)verify([...a.route,a.route[0]].map(({position:[x,,z]})=>[x,z]),false);
for(const {position:[x,,z]} of p.landmarks)clear(x,z);
assert(maxGrade<.72,`grade ${maxGrade}`);
assert(t.draws<=16);
assert(Number.isFinite(t.canopyAt(p.x-6,p.z+111,1)));
assert(!Number.isFinite(t.canopyAt(p.x,p.z,28)));
console.log(JSON.stringify({newDistricts:1,paths:p.paths.length,landmarks:p.landmarks.length,residents:p.residents.length,meters,maxGrade,lowMemoryDraws:t.draws}));
for(const o of owned)o.dispose();
