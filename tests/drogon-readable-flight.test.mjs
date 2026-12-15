import assert from "node:assert/strict";
import {createMountedFlightPilot} from "../src/core/mounted-flight-pilot.js";
const make=(freeOrbit)=>{
 const root={position:{x:0,y:0,z:0},rotation:{y:0}};
 const d=createMountedFlightPilot({root,heightAt:()=>0,airFloor:()=>10,clearGround:()=>true,exitPoint:()=>({x:1,y:0,z:0}),groundLocomotion:true,freeOrbit,fastSolo:true});
 const step=(n,c={})=>Array.from({length:n},()=>{d.update(.05,c);return d.snapshot()});
 assert(d.mount());step(180,{climbHeld:true});step(50);assert.equal(d.snapshot().phase,"airborne");
 return {d,step};
};
function longest(seq,key){let max=0,t=0;for(const s of seq){t=s.visualState===key?t+.05:0;max=Math.max(max,t);}return +max.toFixed(2);}
const owner=make(true),legacy=make(false);
const fresh=owner.step(420,{axisY:1}),baseline=legacy.step(420,{axisY:1});
assert(longest(fresh,"glide")>=3.85);assert(longest(baseline,"glide")<=1.55);
assert.equal(owner.step(40,{axisY:1,axisX:-1}).at(-1).visualState,"fly");
assert.equal(owner.step(140,{axisY:1,sprint:true}).at(-1).visualState,"fly");
assert.equal(owner.d.snapshot().speed,135);
const touch=owner.step(350,{axisY:.64});
assert(longest(touch,"glide")>=3.85);
assert(owner.d.exit());owner.step(700);
assert.equal(owner.d.snapshot().phase,"grounded");assert(owner.d.exit());
console.log(JSON.stringify({ownerLongest:longest(fresh,"glide"),legacyLongest:longest(baseline,"glide"),touchLongest:longest(touch,"glide"),landing:"grounded",ownerCaps:[100,135]}));
