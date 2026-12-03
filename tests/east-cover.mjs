import assert from "node:assert/strict";
import {createNearbyGroundCover} from "../src/core/nearby-ground-cover.mjs";
import {createPlainsCoverSampler,createPlainsStoneSampler,approachCoverDensity,plainsPatch} from "../src/regions/east/plains-cover.mjs";
const sample=createPlainsCoverSampler({heightAt:(x,z)=>.1*Math.sin(x/30),contains:(x,z)=>Math.abs(x)<400&&Math.abs(z)<400,exclude:(x,z)=>Math.abs(z)<5});
const spots=sample(0,0,32);
assert(spots.length>0);assert.deepEqual(spots,sample(0,0,32));assert(spots.every(p=>p.z>=5&&Number.isFinite(p.y)));
assert.equal(sample(50,50,32).length,0);
let created=0,disposed=0;
const stream=createNearbyGroundCover({sampleCell:sample,maxAdds:2,createField:spots=>{created++;assert(spots.length>0);return {update(){},dispose(){disposed++;}};}});
for(let i=0;i<30;i++)stream.update(10,10,{},.23);
const initial=stream.snapshot();assert(initial.instances>0&&initial.residentCells<=36);
for(let i=0;i<30;i++)stream.update(280,280,{},.23);
assert(disposed>0);assert(stream.snapshot().residentCells<=36);
stream.update(10000,10000,{},.23);assert.equal(stream.snapshot().residentCells,0);assert.equal(created,disposed);
stream.dispose();
console.log("EAST_COVER_QA "+JSON.stringify({sample:spots.length,initial,created,disposed,deterministic:true,routeClear:true}));

const stoneSample=createPlainsStoneSampler({heightAt:(x,z)=>.1*Math.sin(x/30),contains:(x,z)=>Math.abs(x)<400&&Math.abs(z)<400,exclude:(x,z)=>Math.abs(z)<6});
let total=0;
for(let i=-4;i<=4;i++)for(let j=-4;j<=4;j++){const stones=stoneSample(i,j,32);assert.deepEqual(stones,stoneSample(i,j,32));assert(stones.every(p=>Math.abs(p.z)>=6&&p.scale>=.09&&p.scale<=.23&&Number.isFinite(p.y)&&p.variant>=0&&p.variant<12));total+=stones.length;}
assert(total>0);assert.equal(stoneSample(50,50,32).length,0);
let rockCreated=0,rockDisposed=0;
const stoneStream=createNearbyGroundCover({sampleCell:stoneSample,maxAdds:1,createField:spots=>{rockCreated++;return {update(){},dispose(){rockDisposed++;}};}});
for(let i=0;i<40;i++)stoneStream.update(20,20,{},.23);
const rocks=stoneStream.snapshot();assert(rocks.instances>0&&rocks.residentCells<=36);
stoneStream.dispose();assert.equal(rockCreated,rockDisposed);
console.log("EAST_STONE_QA "+JSON.stringify({samples:total,rocks,rockCreated,rockDisposed,routeClear:true}));

assert.equal(approachCoverDensity(-20),1);assert.equal(approachCoverDensity(0),1);assert.equal(approachCoverDensity(240),.5);assert.equal(approachCoverDensity(480),0);assert.equal(approachCoverDensity(700),0);
const fade=createPlainsCoverSampler({heightAt:()=>0,contains:()=>true,density:()=>0});assert.equal(fade(0,0,32).length,0);
console.log("EAST_COVER_FADE_QA "+JSON.stringify({length:480,continuous:true}));

const patchValues=Array.from({length:200},(_,i)=>plainsPatch(i*13.17,i*7.93));assert(patchValues.every(v=>Number.isFinite(v)&&v>=0&&v<=1));assert(Math.max(...patchValues)-Math.min(...patchValues)>.35);
assert.deepEqual(patchValues,Array.from({length:200},(_,i)=>plainsPatch(i*13.17,i*7.93)));
assert(Math.abs(plainsPatch(46-.00001,13)-plainsPatch(46+.00001,13))<.0001);
console.log("EAST_PATCH_QA "+JSON.stringify({min:Math.min(...patchValues),max:Math.max(...patchValues),deterministic:true,continuous:true}));
