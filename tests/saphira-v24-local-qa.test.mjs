import test from "node:test";
import assert from "node:assert/strict";
import {LOCAL_V24_QA,selectLocalWingQA,localWingQAChecksum} from "../src/player/saphira-wing-qa.mjs";
const d={skins:[{joints:Array.from({length:41},(_,i)=>i)}],animations:Object.values(LOCAL_V24_QA.clips).map(name=>({name}))};
test("V24 is explicit local-only opt-in",()=>{assert.equal(selectLocalWingQA(d,12407212,true),null);assert.equal(selectLocalWingQA(d,12407212,false,true),null);assert.equal(selectLocalWingQA(d,12407212,true,true),LOCAL_V24_QA);});
test("reject mismatched metadata or digest",()=>{assert.equal(selectLocalWingQA(d,12407211,true,true),null);assert.equal(selectLocalWingQA({...d,animations:d.animations.slice(1)},12407212,true,true),null);assert.equal(selectLocalWingQA({...d,skins:[{joints:[1]}]},12407212,true,true),null);assert.equal(localWingQAChecksum(LOCAL_V24_QA,"bad"),false);assert.equal(localWingQAChecksum(LOCAL_V24_QA,LOCAL_V24_QA.sha256),true);});
