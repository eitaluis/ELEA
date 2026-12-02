import assert from "node:assert/strict";
import {forestSpots} from "../elea/modules/forest-layout.js";
import {assetPlacements,validateDimensions,APPROVED_MODELS} from "../elea/modules/approved-landscape-assets.js";
import {riverX,riverHalfWidth,roadX,PADS} from "../elea/modules/topography.js";
import {fieldMask,inFarmReserve} from "../elea/modules/rural-layout.js";
const spots=forestSpots();assert.deepEqual(spots,forestSpots());assert.ok(spots.length>=2000);
for(const p of spots){assert.ok(Number.isFinite(p.y));assert.ok(Math.abs(p.x-roadX(p.z))>=12);assert.ok(Math.abs(p.x-riverX(p.z))>=riverHalfWidth(p.z)+3.5);assert.ok(!fieldMask(p.x,p.z)&&!inFarmReserve(p.x,p.z));assert.ok(!PADS.some(([x,z,hx,hz])=>Math.abs(p.x-x)<hx+8&&Math.abs(p.z-z)<hz+8));}
for(const [key,arr] of Object.entries(assetPlacements())){assert.ok(arr.length>0);assert.ok(arr.every(p=>[p.x,p.y,p.z,p.yaw,p.scale].every(Number.isFinite)));assert.ok(validateDimensions(APPROVED_MODELS[key].dimensions??[10,10.5,10],APPROVED_MODELS[key].dimensions));assert.ok(!validateDimensions([0,1,1],APPROVED_MODELS[key].dimensions));}
console.log("Asset layout checks passed; GLB binaries and WebGL are NOT tested.");
