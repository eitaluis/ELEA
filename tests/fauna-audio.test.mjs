import assert from "node:assert/strict";
import {WorldAudio} from "../src/core/world-audio.js";
const w=new WorldAudio({Vector3:class{}});
const p={x:0,y:0,z:0},actor={definition:{id:"test",species:"owl"}};
let calls=[];w.emit=(type,o)=>{calls.push(o);return true;};
const run=(species,position,day,rain=0)=>{actor.definition.species=species;w.animalClock.set("test",0);return w._trackAnimalCall(actor,position,p,false,day,rain);};
for(const species of ["owl","eagle","hen","horse","rooster","songbird","goat"])w.samples.set("animal.call:"+species,{});
assert.equal(run("owl",{x:0,y:35,z:0},1),false);
assert.equal(run("owl",{x:0,y:35,z:0},0),true);
assert.equal(run("eagle",{x:45,y:65,z:0},1),true);
assert.equal(run("eagle",{x:45,y:65,z:0},0),false);
assert.equal(run("hen",{x:20,y:0,z:0},1),false);
assert.equal(run("hen",{x:4,y:0,z:0},1),true);
assert.equal(run("rooster",{x:4,y:0,z:0},0),false);
assert.equal(run("songbird",{x:4,y:0,z:0},1,.8),false);
assert.equal(run("horse",{x:4,y:0,z:0},0),true);
assert.equal(run("goat",{x:4,y:0,z:0},1),true);
assert.equal(run("deer",{x:4,y:0,z:0},1),false);
assert.equal(w.snapshot().animalCallVariants.owl,1);
assert.equal(w.snapshot().animalCallVariants.deer,0);

const recorded=new WorldAudio({Vector3:class{}});
recorded.context={state:"running",currentTime:0};
const loaded=[];
recorded.registerSample=async(id,url)=>{loaded.push({id,url});recorded.samples.set(id,{id,duration:1,length:32000,numberOfChannels:1});};
await recorded._loadBank();
assert.equal(recorded.sampleFailures.length,0);
for(const [species,count] of Object.entries({"hen":5,"rooster":1,"horse":1,"cow":1,"owl":2})){
  assert.equal(recorded.snapshot().animalCallVariants[species],count);
  assert(recorded._hasCall(species));
  assert.equal(loaded.filter(v=>v.id.startsWith("nature/"+species+"-")&&v.url.endsWith("/assets/audio/"+v.id+".ogg")).length,count);
  let prior=null;
  for(let j=0;j<20;j++){
    const sample=recorded._selectSample("animal.call","dirt",species);
    assert(sample.id.startsWith("nature/"+species+"-"));
    if(count>1)assert.notEqual(sample.id,prior);
    prior=sample.id;
  }
}
assert.equal(recorded._hasCall("donkey"),false);
assert.equal(recorded._hasCall("eagle"),false);
assert.equal(recorded._hasCall("deer"),false);
assert.equal(recorded.snapshot().animalCallVariants.goat,8);
assert.equal(recorded.snapshot().animalCallVariants.songbird,8);
