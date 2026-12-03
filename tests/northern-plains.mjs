import assert from "node:assert/strict";
import * as T from "three";
import {createNorthernPlains,PLAINS_LENGTH} from "../src/regions/east/northern-plains.mjs";
import {REGION_BOUNDS,GRID_X,meshX,walkHeightAt,roadX,riverX,riverY,riverHalfWidth,surfaceWeights} from "../src/regions/palancar/elea/modules/topography-ristvak-v1.js";
import {buildCarvahallLandscape} from "../src/regions/palancar/elea/modules/landscape.js";
import {CollisionWorld} from "../src/core/collision.js";
import {safeTestPoint} from "../src/core/test-travel.js";
const data=createNorthernPlains({bounds:REGION_BOUNDS,columns:GRID_X,meshX,heightAt:walkHeightAt,roadX,riverX,riverY,riverHalfWidth,surfaceWeights});
assert.equal(data.start,36000);assert.equal(data.end,37200);assert.equal(data.end-data.start,PLAINS_LENGTH);
let seamError=0,grade=0,previous=null;
for(let x=-3600;x<=3600;x+=3){seamError=Math.max(seamError,Math.abs(data.heightAt(x,data.start)-walkHeightAt(x,data.start)));}
assert(seamError<.001);
assert.equal(data.roadX(data.start),roadX(data.start));assert.equal(data.riverX(data.start),riverX(data.start));assert.equal(data.riverY(data.start),riverY(data.start));
for(let z=data.start;z<=data.end;z++){
 const x=data.roadX(z),y=data.heightAt(x,z);assert(Number.isFinite(y));
 assert(y>data.riverY(z)+.5);if(previous)grade=Math.max(grade,Math.abs(y-previous.y)/Math.hypot(x-previous.x,z-previous.z));previous={x,y,z};
 assert(data.heightAt(data.riverX(z),z)<data.riverY(z));
}
assert(grade<.6);
assert.deepEqual(data.destinations.map(d=>d.key),[43,44]);
assert.deepEqual(data.fork.branches.map(b=>b.bearing),["north","east","south"]);
assert(data.fork.branches.every(b=>b.status==="reserved"));
assert(Number.isNaN(data.heightAt(0,data.end+1)));
const collision=new CollisionWorld(),city={regionBounds:[REGION_BOUNDS[0],REGION_BOUNDS[1],REGION_BOUNDS[2],data.end],heightAt:(x,z)=>z>data.start?data.heightAt(x,z):walkHeightAt(x,z)};
for(const d of data.destinations)assert(safeTestPoint(city,collision,d.position));
const root=new T.Group(),materials=Object.fromEntries(["dirt","stone","grass","leaf"].map(id=>[id,new T.MeshStandardMaterial()]));
const landscape=buildCarvahallLandscape(T,root,materials);
const resident=()=>root.children.filter(n=>n.name.startsWith("Northern plains technical terrain "));
assert.equal(resident().length,0);
landscape.update(.016,{player:{root:{position:{z:data.end-200}}}});
assert.equal(resident().length,3);
let meshError=0,seamMeshError=0;
const meshes=resident().sort((a,b)=>Number(a.name.split(" ").at(-1))-Number(b.name.split(" ").at(-1)));
for(let c=0;c<meshes.length;c++){
 const p=meshes[c].geometry.attributes.position,cols=data.xs.length;
 for(let i=0;i<p.count;i++){
  const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
  meshError=Math.max(meshError,Math.abs(y-landscape.heightAt(x,z)));
  if(c<meshes.length-1&&i>=p.count-cols){const j=i-(p.count-cols),b=meshes[c+1].geometry.attributes.position;assert.equal(x,b.getX(j));assert.equal(z,b.getZ(j));assert.equal(y,b.getY(j));}
 }
}
assert(meshError<.002);
const old=root.children.find(n=>n.name.startsWith("TEMPORARY Palancar south terrain ")&&n.geometry?.attributes.position.array.at(-1)===data.start);
assert(old,"Old terrain seam cell not resident");
const a=old.geometry.attributes.position,b=meshes[0].geometry.attributes.position,cols=data.xs.length;
for(let i=0;i<cols;i++){
 assert.equal(a.getX(a.count-cols+i),b.getX(i));assert.equal(a.getZ(a.count-cols+i),b.getZ(i));seamMeshError=Math.max(seamMeshError,Math.abs(a.getY(a.count-cols+i)-b.getY(i)));
}
assert(seamMeshError<.001);
const road=root.children.find(n=>n.name==="Graded rural road and TEMPORARY bridge deck");
assert(road&&road.geometry.attributes.position.array.at(-1)===data.end);
const water=root.children.filter(n=>n.name.startsWith("Anora downstream reach "));
assert(water.some(n=>n.geometry.attributes.position.array.at(-1)===data.end));
landscape.update(.016,{player:{root:{position:{z:0}}}});
assert.equal(resident().length,0);
landscape.dispose();Object.values(materials).forEach(m=>m.dispose());
console.log("NORTHERN_PLAINS_QA "+JSON.stringify({length:PLAINS_LENGTH,columns:data.xs.length,cells:3,seamError,seamMeshError,meshError,maximumRoadGrade:grade,destinations:data.destinations.map(d=>d.key),fork:data.fork,streaming:"load-and-unload-passed",connectedToForest:false}));
