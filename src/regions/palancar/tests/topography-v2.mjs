import assert from "node:assert/strict";
import {heightAt,riverX,riverY,riverHalfWidth,FALLS,PADS,GRID_X,GRID_Z,meshX} from "../elea/modules/topography.js";
assert.ok(Math.abs(riverY(FALLS.crestZ)-riverY(FALLS.baseZ)-805)<1);
for(let z=-2200;z<=2200;z+=4)for(const t of [-.75,-.5,0,.5,.75])assert.ok(heightAt(riverX(z)+t*riverHalfWidth(z),z)<riverY(z)+.1);
for(let z=-150;z<=150;z+=2){assert.ok(heightAt(riverX(z),z)<riverY(z)-1);assert.ok(heightAt(riverX(z)+riverHalfWidth(z)+8,z)>riverY(z));assert.ok(riverY(z+2)<riverY(z));}
for(const [x,z,hx,hz] of PADS)for(const dx of [-hx/2,0,hx/2])for(const dz of [-hz/2,0,hz/2])assert.ok(Math.abs(heightAt(x+dx,z+dz)-heightAt(x,z))<.015);
for(const z of GRID_Z)for(let i=1;i<GRID_X.length;i++)assert.ok(meshX(GRID_X[i],z)>meshX(GRID_X[i-1],z));
console.log("Palancar V2 channel-aligned terrain checks passed");
