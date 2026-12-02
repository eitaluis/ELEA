import assert from "node:assert/strict";
import {createMountainExposure} from "../elea/modules/mountain-exposure.js";
const bounds={minX:-1000,maxX:1000,minZ:-1000,maxZ:1000,step:25},sun=[-135,79,100];
const flat=createMountainExposure(()=>0,sun,bounds);assert.equal(flat.stats.shadowedSamples,0);assert.equal(flat.sample(0,0),1);
const ridge=(x,z)=>Math.max(0,360-Math.abs(x+200)*3);
const a=createMountainExposure(ridge,sun,bounds),b=createMountainExposure(ridge,sun,bounds);
assert.ok(a.stats.shadowedSamples>0);assert.ok(a.sample(-50,0)<a.sample(-400,0));assert.equal(a.sample(10000,0),1);
for(let x=-1000;x<=1000;x+=17)for(let z=-1000;z<=1000;z+=29){const v=a.sample(x,z);assert.ok(Number.isFinite(v)&&v>=0&&v<=1);assert.equal(v,b.sample(x,z));}
console.log(JSON.stringify(a.stats));
