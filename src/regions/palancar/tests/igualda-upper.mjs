import assert from "node:assert/strict";
import {heightAt,FALLS} from "../elea/modules/topography.js";
import {fallSection} from "../elea/modules/water.js";
import {assetPlacements,groundedPlacement,APPROVED_MODELS} from "../elea/modules/approved-landscape-assets.js";
import {upperDestinations,upperFlightRoute} from "../elea/modules/upper-spine.js";
for(const [k,arr] of Object.entries(assetPlacements()))for(const p of arr){const [x,y,z]=APPROVED_MODELS[k].dimensions??[12,11,9];const g=groundedPlacement(p,{x,y,z},p.scale,k);if(g)assert.ok(g.y<g.supportMin);}
for(const p of upperDestinations())for(const dx of [-1,1])for(const dz of [-1,1])assert.ok(Math.abs(heightAt(p.x+dx,p.z+dz)-p.position[1])<1.5);
for(const p of upperFlightRoute().points)assert.ok(p.every(Number.isFinite));
for(let z=FALLS.crestZ;z<=FALLS.baseZ;z++){const q=fallSection(z);assert.ok(q.level>=heightAt((q.left+q.right)*.5,q.z)-.1);}
console.log("Igualda technical tests passed; WebGL not tested");