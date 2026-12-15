import assert from "node:assert/strict";
import {createDrogonAbilityClock,drogonConeTargets} from "../src/core/drogon-abilities.mjs";
const c=createDrogonAbilityClock();
assert(!c.request("bite",true));assert(c.request("fire",true));assert(!c.request("bite",false));assert(!c.request("fire",false));
let impacts=0,visual=0;
for(let i=0;i<36;i++){const s=c.update(.1);impacts+=Number(s?.impact||0);visual+=Number(s?.active||0);}
assert.equal(impacts,1);assert(visual>12);assert(!c.request("fire",true));assert(c.request("bite",false));
c.stop();assert.equal(c.update(.1),null);
const origin={x:0,y:6,z:0},forward={x:1,y:0,z:0},point=(x,y,z)=>({x,y,z});
const candidates=[
 {id:"hostile",hostile:true,position:point(17,6,1)},
 {id:"civilian",hostile:false,position:point(4,6,0)},
 {id:"outside",hostile:true,position:point(20,6,13)},
 {id:"backward",hostile:true,position:point(-5,6,0)},
 {id:"above",hostile:true,position:point(8,16,0)},
 {id:"blocked",hostile:true,position:point(11,6,0)}
];
assert.deepEqual(drogonConeTargets({origin,forward,candidates,kind:"fire",clear:(a,b)=>b.x!==11}).map(p=>p.id),["hostile"]);
assert.deepEqual(drogonConeTargets({origin,forward,candidates,kind:"bite"}),[]);
console.log("Drogon abilities: single impact, bounded cones, cooldown, active effects, civilian protection, surface blocker and ground-only bite logic.");
