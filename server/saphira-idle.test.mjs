import test from "node:test";
import assert from "node:assert/strict";
import {idleAngles,breathAt,chestOffset} from "../src/player/saphira-idle.mjs";
test("periodic finite idle without leg or root motion",()=>{
 for(const name of ["Head1","Neck4","Tail9"]){
  const first=idleAngles(name,0),last=idleAngles(name,16);
  assert.ok(first.every((v,i)=>Math.abs(v-last[i])<1e-9));
  assert.ok(Array.from({length:81},(_,i)=>idleAngles(name,i/5)).flat().every(Number.isFinite));
  assert.notDeepEqual(idleAngles(name,4),first);
 }
 assert.equal(idleAngles("L_FrontLeg1",0),null);assert.equal(idleAngles("Pelvis1",0),null);
 assert.equal(breathAt(0),0);assert.ok(Math.abs(breathAt(16))<1e-12);
});
test("rib morph is zero at feet, skull and wing influences",()=>{
 for(const a of [[1,0,0,1],[1,6,-12,1],[20,7,0,0]])assert.ok(chestOffset(...a).every(v=>Math.abs(v)<1e-12));
 const d=chestOffset(2,6,0,1);assert.ok(d[0]>.04&&d[0]<.05);
 assert.ok(chestOffset(-2,6,0,1)[0]===-d[0]);
});