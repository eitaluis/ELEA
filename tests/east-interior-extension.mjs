import assert from "node:assert/strict";
import * as T from "three";
import {heightAt,interiorHeightAt,getInteriorData,forestLayout,forestColliders,interiorTestSpawns,trail,rootPaths} from "../src/regions/east/du-weldenvarden-west/scene.js";
import {createInteriorData,buildInteriorSurfaces,INTERIOR_BOUNDS,FIRST_INTERIOR_BOUNDS,SECOND_INTERIOR_BOUNDS} from "../src/regions/east/du-weldenvarden-west/interior-extension.mjs";
import {osilonPlotColliders,buildOsilonQA,buildOsilonMaterialStudy} from "../src/regions/east/du-weldenvarden-west/osilon-layout.mjs";
import {CollisionWorld} from "../src/core/collision.js";
import {safeTestPoint} from "../src/core/test-travel.js";
import {FOREST_QA_BOUNDS} from "../src/regions/east/du-weldenvarden-west/region-definition.mjs";
const data=getInteriorData(),trees=data.trees,old=forestLayout(),physics=new CollisionWorld();
physics.setColliders([...forestColliders([...old,...trees]),...osilonPlotColliders(data.osilon)]);
assert.equal(data.stage1Trees,354);assert(data.stage2Trees>150);assert.equal(data.stage2Trees,357);assert(data.stage3Trees>100);assert.equal(trees.length,data.stage1Trees+data.stage2Trees+data.stage3Trees);assert(trees.every(t=>t.h>=65&&t.h<=83&&t.radius>=4.1&&t.radius<=4.9));
assert(Number.isNaN(interiorHeightAt(1345,0)));assert(Number.isNaN(interiorHeightAt(300,193)));
const prior=createInteriorData({edgeHeight:heightAt,trail,existingTrees:old,rootPaths});
assert.deepEqual(data.trees.slice(0,354),prior.trees);assert.deepEqual(data.destinations.slice(0,2),prior.destinations);
for(let i=0;i<=256;i++)for(let j=0;j<=256;j++)assert.equal(data.at(i,j),prior.at(i,j),"Existing terrain changed");
const prior2=createInteriorData({edgeHeight:prior.heightAt,trail,existingTrees:[...old,...prior.trees],rootPaths,bounds:SECOND_INTERIOR_BOUNDS,seed:914036,spawnXs:[588,864],keyStart:58,labels:["Continuidade do interior","Floresta profunda"],shortLabels:["Continuidade do interior","Floresta profunda"]});
assert.deepEqual(data.trees.slice(354,711),prior2.trees);for(let i=0;i<=256;i++)for(let j=0;j<=256;j++)assert.equal(data.at(256+i,j),prior2.at(i,j));
let seam=0,grade=0;
for(let i=0;i<=1024;i++){const z=-192+384*i/1024;seam=Math.max(seam,Math.abs(heightAt(192,z)-data.heightAt(192,z)));}
assert(seam<1e-6);
for(let j=0;j<=256;j++){const z=-192+j*1.5;assert.equal(data.heightAt(FIRST_INTERIOR_BOUNDS[2],z),prior.heightAt(FIRST_INTERIOR_BOUNDS[2],z));}
const city={heightAt:interiorHeightAt,regionBounds:FOREST_QA_BOUNDS};
for(const d of interiorTestSpawns())assert(safeTestPoint(city,physics,d.position),d.id);
for(let x=140;x<1338;x+=1){
 const z=trail(x),y=interiorHeightAt(x,z),ny=interiorHeightAt(x+1,trail(x+1));
 assert(Number.isFinite(y)&&Number.isFinite(ny));grade=Math.max(grade,Math.abs(ny-y));
 assert(safeTestPoint(city,physics,[x,y,z]),"Blocked path x="+x);
}
assert(grade<.65);
for(const path of data.osilon.paths)for(let i=1;i<path.length;i++){const a=path[i-1],b=path[i],n=Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1]));for(let j=0;j<=n;j++){const x=a[0]+(b[0]-a[0])*j/n,z=a[1]+(b[1]-a[1])*j/n;assert(safeTestPoint(city,physics,[x,interiorHeightAt(x,z),z]),"Osilon path blocked");}}
const plotRoot=new T.Group(),plotGroup=buildOsilonQA(T,plotRoot,data.osilon,interiorHeightAt);assert.equal(plotGroup.children.length,4);for(const m of plotGroup.children)m.geometry.dispose();plotGroup.children[0].material.dispose();
const studyRoot=new T.Group(),qaMaterial=new T.MeshStandardMaterial(),study=buildOsilonMaterialStudy(T,studyRoot,data.osilon,interiorHeightAt,{wall:qaMaterial,roof:qaMaterial,trim:qaMaterial});assert.equal(study.children.length,2);for(let i=0;i<study.children.length;i++){const box=new T.Box3().setFromObject(study.children[i]),p=data.osilon.plots[i];assert(box.min.x>=p.x-p.width/2&&box.max.x<=p.x+p.width/2&&box.min.z>=p.z-p.depth/2&&box.max.z<=p.z+p.depth/2);assert(box.max.y<=interiorHeightAt(p.x,p.z)+p.height);study.children[i].traverse(m=>{if(m.geometry){assert(m.geometry.attributes.uv.count>0);assert(m.geometry.attributes.position.array.every(Number.isFinite));m.geometry.dispose();}});}qaMaterial.dispose();
const root=new T.Group(),material=new T.MeshStandardMaterial(),surfaces=buildInteriorSurfaces(T,root,material,data,()=>[.5,.5,.5]);
assert.equal(surfaces.length,6);
let meshError=0,cellSeam=0;
for(let c=0;c<surfaces.length;c++){const p=surfaces[c].mesh.geometry.attributes.position;for(let i=0;i<p.count;i++){meshError=Math.max(meshError,Math.abs(interiorHeightAt(p.getX(i),p.getZ(i))-p.getY(i)));if(c<surfaces.length-1&&i%129===128){const q=surfaces[c+1].mesh.geometry.attributes.position,j=Math.floor(i/129)*129;cellSeam=Math.max(cellSeam,Math.abs(p.getY(i)-q.getY(j)));assert.equal(p.getX(i),q.getX(j));assert.equal(p.getZ(i),q.getZ(j));}}}
assert(meshError<1e-6&&cellSeam===0);
for(const s of surfaces)s.mesh.geometry.dispose();material.dispose();
console.log("EAST_INTERIOR_QA "+JSON.stringify({bounds:INTERIOR_BOUNDS,trees:trees.length,seam,cellSeam,meshError,maxPathGrade:grade,keys:interiorTestSpawns().map(d=>d.key)}));
