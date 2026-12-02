import fs from "node:fs";
import crypto from "node:crypto";
import assert from "node:assert/strict";
import {heightAt,forestLayout,forestColliders,testSpawns} from "../src/regions/east/du-weldenvarden-west/scene.js";
import {sampleTerrainHeight} from "../src/regions/east/terrain-prototype.mjs";
const trees=forestLayout(),colliders=forestColliders(trees);
assert(trees.length>100);
const heights=trees.map(t=>t.h);
assert(Math.max(...heights)>55 && Math.min(...heights)>25);
assert.deepEqual(trees,forestLayout());
for(let x=-192;x<=192;x+=2)for(let z=-192;z<=192;z+=2)assert(Math.abs(heightAt(x,z)-sampleTerrainHeight(x,z))<1e-8);
assert(Number.isNaN(heightAt(193,0)));
const safe=(x,z,r)=>Number.isFinite(heightAt(x,z))&&!colliders.some(b=>x>b.minX-r&&x<b.maxX+r&&z>b.minZ-r&&z<b.maxZ+r);
for(const d of testSpawns()){const [x,y,z]=d.position;assert(safe(x,z,.34));assert.equal(y,heightAt(x,z));assert([[0,7],[0,-7],[8,0],[-8,0]].some(([dx,dz])=>safe(x+dx,z+dz,5.8)));for(const dx of [-1,1])for(const dz of [-1,1])assert(Math.abs(heightAt(x+dx,z+dz)-y)<1.5);}
const dir="assets/regions/east/du-weldenvarden/",manifest=JSON.parse(fs.readFileSync(dir+"manifest.json"));
let bytes=0,models={};
for(const a of manifest.assets)for(const f of a.files){const data=fs.readFileSync(dir+f.name);assert.equal(data.length,f.bytes);assert.equal(crypto.createHash("sha256").update(data).digest("hex"),f.sha256);bytes+=f.bytes;if(f.name.endsWith(".glb")){assert.equal(data.toString("ascii",0,4),"glTF");const size=data.readUInt32LE(12),doc=JSON.parse(data.toString("utf8",20,20+size));assert(doc.meshes.length>0);models[f.name]=doc.meshes.reduce((sum,m)=>sum+m.primitives.reduce((s,p)=>s+(doc.accessors[p.indices??p.attributes.POSITION].count/3),0),0);}}
assert.equal(Object.keys(models).length,3);
console.log(JSON.stringify({trees:trees.length,minHeight:Math.min(...heights),maxHeight:Math.max(...heights),spawns:testSpawns().map(x=>x.key),bytes,models},null,2));
