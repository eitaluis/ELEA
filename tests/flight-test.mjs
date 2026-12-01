import assert from "node:assert/strict";
import {createGuidedFlight} from "../src/core/flight-test.js";
const f=createGuidedFlight();assert.equal(f.start({}),false);const r={technical:true,id:"test",points:[[0,2,0],[0,100,0],[0,100,-100],[0,3,-100]],landing:[0,0,-100]};
assert.equal(f.start(r),true);assert.equal(f.start(r),false);let last;
for(let i=0;i<1000&&f.active;i++){last=f.update(.05);assert.ok(last.position.every(Number.isFinite));}
assert.equal(last.done,true);assert.deepEqual(last.landing,r.landing);assert.equal(f.active,false);assert.equal(f.update(.05),null);assert.equal(f.start(r),true);f.cancel();assert.equal(f.active,false);
console.log("Guided flight state-machine tests passed; no browser QA");