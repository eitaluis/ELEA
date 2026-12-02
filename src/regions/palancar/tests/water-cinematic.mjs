import assert from "node:assert/strict";
import {FALLS,riverX,riverY,riverHalfWidth,heightAt,GRID_X,GRID_Z,meshX,riverSamples,PADS} from "../elea/modules/topography.js";
import {waterSection} from "../elea/modules/water.js";
assert.ok(Math.abs(riverY(FALLS.crestZ)-riverY(FALLS.baseZ)-805)<1);
for(const z of GRID_Z)for(let i=1;i<GRID_X.length;i++)assert.ok(meshX(GRID_X[i],z)>meshX(GRID_X[i-1],z));
for(let z=-2200;z<=18000;z+=10)for(const f of [-.75,-.5,0,.5,.75])assert.ok(heightAt(riverX(z)+riverHalfWidth(z)*f,z)<riverY(z)+.055);
for(const z of riverSamples().filter(z=>z>-850&&z<200)){let w=waterSection(z);assert.ok(w.left<riverX(z)&&w.right>riverX(z));}
for(const [x,z,hx,hz] of PADS)for(const dx of [-hx/2,0,hx/2])for(const dz of [-hz/2,0,hz/2])assert.ok(Math.abs(heightAt(x+dx,z+dz)-heightAt(x,z))<.015);
console.log("Water cinematic numeric checks passed");