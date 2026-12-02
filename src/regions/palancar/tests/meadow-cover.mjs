import assert from "node:assert/strict";
import {meadowSpots} from "../elea/modules/ground-cover.js";
import {roadX,riverX,riverHalfWidth,PADS,heightAt} from "../elea/modules/topography.js";
import {fieldMask} from "../elea/modules/rural-layout.js";
const spots=meadowSpots(heightAt);
assert.ok(spots.length>=2500);
assert.deepEqual(spots,meadowSpots(heightAt));
for(const p of spots){assert.ok(Math.abs(p.x-roadX(p.z))>=4.3);assert.ok(Math.abs(p.x-riverX(p.z))>=riverHalfWidth(p.z)+1.7);assert.ok(!fieldMask(p.x,p.z));assert.ok(!PADS.some(([a,b,hx,hz])=>Math.abs(p.x-a)<hx+2.4&&Math.abs(p.z-b)<hz+2.4));assert.ok(Math.abs(p.y-heightAt(p.x,p.z)-.005)<1e-6);}
console.log("Meadow placement passed:",spots.length);