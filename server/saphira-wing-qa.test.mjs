import test from "node:test";
import assert from "node:assert/strict";
import {LOCAL_WING_QA,selectLocalWingQA,localWingQAChecksum} from "../src/player/saphira-wing-qa.mjs";
test("wing candidates are browser local only, pinned to rig, clips and hash",()=>{
 for(const c of LOCAL_WING_QA){
  const model={skins:[{joints:Array(c.joints).fill(0)}],animations:[{name:c.idle},{name:c.flex}]};
  assert.equal(selectLocalWingQA(model,c.bytes,false),null);
  assert.equal(selectLocalWingQA(model,c.bytes,true),c);
  assert.equal(selectLocalWingQA(model,c.bytes+1,true),null);
  assert.equal(selectLocalWingQA({...model,animations:[{name:c.idle}]},c.bytes,true),null);
  assert.equal(localWingQAChecksum(c,c.sha256),true);
  assert.equal(localWingQAChecksum(c,"0".repeat(64)),false);
 }
});
