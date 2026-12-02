import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {createHash} from "node:crypto";
import {decodeSpineRaster,SPINE_META} from "../elea/modules/spine-relief.js";
import {setSpineRelief,spineReliefActive,setPreparedTerrain,heightAt,riverX,riverY,riverHalfWidth,roadX,PADS,FALLS,UPPER_SITES,gridXAt,GRID_X,CORE_END_Z,terrainVertexHeight,meshX,garrowRoadAnchor} from "../elea/modules/topography.js";
import {decodeHeightmap} from "../elea/modules/prepared-palancar.js";
import {upperDestinations,upperFlightRoute} from "../elea/modules/upper-spine.js";
import {fallSection,waterVertex} from "../elea/modules/water.js";
const dir=process.argv[2],old=await readFile(process.argv[3]+"/Terrain001-height.u16le");
const data={};for(const [k,m] of Object.entries(SPINE_META)){const b=await readFile(dir+"/"+m.file);assert.equal(b.length,m.bytes);assert.equal(createHash("sha256").update(b).digest("hex"),m.sha256);data[k]=decodeSpineRaster(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength));}
setPreparedTerrain(decodeHeightmap(old.buffer.slice(old.byteOffset,old.byteOffset+old.byteLength)));
const protectedPoints=[];
for(let z=-2200;z<=18000;z+=10){for(const f of [-.75,-.5,0,.5,.75])protectedPoints.push([riverX(z)+riverHalfWidth(z)*f,z]);if(z>=-630)protectedPoints.push([roadX(z),z]);}
for(const [x,z,hx,hz] of PADS)for(const dx of [-hx/2,0,hx/2])for(const dz of [-hz/2,0,hz/2])protectedPoints.push([x+dx,z+dz]);
const before=protectedPoints.map(([x,z])=>heightAt(x,z)),farm=garrowRoadAnchor(),outer=[];
for(let z=-3200;z<=900;z+=100)for(let x=-3200;x<=3200;x+=100)if(Math.abs(x)>350)outer.push([x,z,heightAt(x,z)]);
setSpineRelief(data);assert.ok(spineReliefActive());assert.ok(gridXAt(0).length>GRID_X.length);assert.equal(gridXAt(CORE_END_Z),GRID_X);
for(let i=0;i<before.length;i++){const [x,z]=protectedPoints[i];assert.ok(Math.abs(heightAt(x,z)-before[i])<.00001,"protected "+x+","+z);}
let changed=0,left=0,right=0;for(const [x,z,y] of outer){const v=heightAt(x,z);assert.ok(Number.isFinite(v));if(Math.abs(v-y)>15){changed++;if(x<0)left++;else right++;}}
assert.ok(left>300&&right>300,"Both mountain flanks must change");
assert.deepEqual(garrowRoadAnchor(),farm);assert.ok(Math.abs(riverY(FALLS.crestZ)-riverY(FALLS.baseZ)-805)<1);
for(let z=FALLS.crestZ;z<=FALLS.baseZ;z++){const p=fallSection(z);assert.ok(p.level>=heightAt((p.left+p.right)/2,p.z)-.1,"fall buried "+z);}
for(const p of upperDestinations())for(const dx of [-1,1])for(const dz of [-1,1])assert.ok(Math.abs(heightAt(p.x+dx,p.z+dz)-p.position[1])<1.5,"upper arrival "+p.id);
let seamChecks=0,fallSamples=0,minimumCenterClearance=Infinity;
for(const z of [FALLS.crestZ,FALLS.baseZ])for(let i=0;i<=16;i++){
 const a=waterVertex(z,i/16,false),b=waterVertex(z,i/16,true);
 for(const k of ["x","y","z"])assert.ok(Math.abs(a[k]-b[k])<1e-6,"water seam "+k+" "+z);
 seamChecks++;
}
for(let i=0;i<=90;i++){
 const z=FALLS.crestZ+(FALLS.baseZ-FALLS.crestZ)*i/90;
 const section=fallSection(z);
 for(let j=0;j<=16;j++){
  const p=waterVertex(z,j/16,true,section);
  assert.ok([p.x,p.y,p.z,p.depth,p.u,p.v].every(Number.isFinite));
  if(j===8){const clearance=p.y-heightAt(p.x,p.z);minimumCenterClearance=Math.min(minimumCenterClearance,clearance);assert.ok(clearance>=-.1,"water center intersects terrain "+z);}
  fallSamples++;
 }
}
console.log(JSON.stringify({seamChecks,fallSamples,minimumCenterClearance}));
const route=upperFlightRoute();assert.ok(route.points.every(p=>p.every(Number.isFinite)));
const seam=gridXAt(0);for(const n of seam){const x=meshX(n,CORE_END_Z);assert.ok(Math.abs(terrainVertexHeight(x,CORE_END_Z)-heightAt(x,CORE_END_Z))<.00001,"seam");}
console.log(JSON.stringify({protectedPoints:before.length,changed,left,right,northColumns:seam.length,southColumns:GRID_X.length,fallHeight:FALLS.height,files:2}));
