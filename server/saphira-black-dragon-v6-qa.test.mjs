import test from "node:test";
import assert from "node:assert/strict";
import {LOCAL_BLACK_DRAGON_V6_QA as c,selectLocalWingQA,localWingQAChecksum} from "../src/player/saphira-wing-qa.mjs";
import {nativeVariant} from "../src/player/saphira-native-contract.mjs";
const d={skins:[{joints:Array.from({length:c.joints},(_,i)=>i)}],animations:Object.values(c.clips).map(name=>({name}))};
test("Black Dragon V6 is exact and browser-only opt-in",()=>{assert.equal(selectLocalWingQA(d,c.bytes,true,true),null);assert.equal(selectLocalWingQA(d,c.bytes,false,true,true),null);assert.equal(selectLocalWingQA(d,c.bytes,true,true,true),c);assert.equal(selectLocalWingQA(d,c.bytes+1,true,true,true),null);assert.equal(selectLocalWingQA({...d,animations:d.animations.slice(1)},c.bytes,true,true,true),null);assert.equal(selectLocalWingQA({...d,skins:[{joints:[0]}]},c.bytes,true,true,true),null);assert.equal(localWingQAChecksum(c,c.sha256),true);assert.equal(localWingQAChecksum(c,"0".repeat(64)),false);assert.equal(nativeVariant(c.version),null);});
