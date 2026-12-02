import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {createHash} from "node:crypto";
import {decodeHeightmap,TERRAIN_SHA256,PREPARED_BASE} from "../elea/modules/prepared-palancar.js";
import {heightAt,setPreparedTerrain,riverX,riverY,riverHalfWidth,PADS,FALLS,garrowRoadAnchor} from "../elea/modules/topography.js";
import {assetPlacements,APPROVED_MODELS,modelUrl} from "../elea/modules/approved-landscape-assets.js";
const dir=process.argv[2]??"assets/prepared/palancar-v1";
const bytes=await readFile(dir+"/Terrain001-height.u16le");
assert.equal(createHash("sha256").update(bytes).digest("hex"),TERRAIN_SHA256);
const terrain=decodeHeightmap(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength));
const protectedPoints=[];
for(let z=-2200;z<=18000;z+=10){for(const f of [-.75,-.5,0,.5,.75])protectedPoints.push([riverX(z)+riverHalfWidth(z)*f,z]);if(z>=-630)protectedPoints.push([0,z]);}
for(const [x,z,hx,hz] of PADS)for(const dx of [-hx/2,0,hx/2])for(const dz of [-hz/2,0,hz/2])protectedPoints.push([x+dx,z+dz]);
const before=protectedPoints.map(([x,z])=>heightAt(x,z));
const farm=garrowRoadAnchor();
let changed=0;const outer=[];
for(let z=-3200;z<-800;z+=150)for(let x=-2000;x<=2000;x+=150)outer.push([x,z,heightAt(x,z)]);
setPreparedTerrain(terrain);
for(let i=0;i<protectedPoints.length;i++){const [x,z]=protectedPoints[i];assert.ok(Math.abs(heightAt(x,z)-before[i])<.00001,"protected height "+x+","+z);}
for(const [x,z,y] of outer){const next=heightAt(x,z);assert.ok(Number.isFinite(next));if(Math.abs(next-y)>1)changed++;}
assert.ok(changed>100,"real terrain not applied");
assert.deepEqual(garrowRoadAnchor(),farm);
assert.ok(Math.abs(riverY(FALLS.crestZ)-riverY(FALLS.baseZ)-805)<1);
const report=JSON.parse(await readFile(dir+"/preparation-report.json","utf8"));
assert.equal(report.status,"prepared");
for(const [path,info] of Object.entries(report.outputs)){const binary=await readFile(dir+"/"+path);assert.equal(binary.length,info.bytes);assert.equal(createHash("sha256").update(binary).digest("hex"),info.sha256);}
for(const entry of Object.values(APPROVED_MODELS)){const relative=modelUrl(entry).slice(PREPARED_BASE.length);assert.ok(report.outputs[relative],"missing model: "+relative);}
assert.equal(assetPlacements().mountainside.length,2);
console.log(JSON.stringify({protectedPoints:protectedPoints.length,changedOuterPoints:changed,validatedFiles:Object.keys(report.outputs).length,status:"pass"}));
