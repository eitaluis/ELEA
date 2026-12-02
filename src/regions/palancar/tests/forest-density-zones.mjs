import assert from "node:assert/strict";
import {forestSpots,forestStatistics,forestExclusion} from "../elea/modules/forest-layout.js";
import {heightAt} from "../elea/modules/topography.js";
const spots=forestSpots(),stats=forestStatistics(spots);
assert.ok(spots.length>10000&&spots.length<50000);assert.deepEqual(spots,forestSpots());
assert.ok(stats.zones.slope.total>stats.zones.edge.total);
assert.ok(spots.some(p=>Math.abs(p.x)>920||p.z<-1600));
for(const p of spots){assert.ok(!forestExclusion(p.x,p.z));assert.ok(Number.isFinite(p.y));assert.equal(p.y,heightAt(p.x,p.z));}
console.log(JSON.stringify(stats));