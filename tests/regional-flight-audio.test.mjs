import assert from 'node:assert/strict';
import test from 'node:test';
import {wingCrossing,buildDragonFoley,RegionalFlightAudio} from '../src/core/regional-flight-audio.mjs';

test('flight foley exposes no regional music playback',()=>{
 const audio=new RegionalFlightAudio();
 assert.equal(audio.updateMusic,undefined);
 assert.equal(audio.snapshot().musicVoices,undefined);
});

test('wing markers cross only once as a native animation advances',()=>{
 assert.equal(wingCrossing(null,.43,.38),false);
 assert.equal(wingCrossing(.22,.43,.38),true);
 assert.equal(wingCrossing(.43,.51,.38),false);
 assert.equal(wingCrossing(.51,.50,.38),false);
 assert.equal(wingCrossing(.96,.04,.38),false);
 assert.equal(wingCrossing(.96,.13,.08),true);
});

test('original takes are bounded, finite and deterministic',()=>{
 for(const name of ['wingbeat','takeoff','land']){
  const a=buildDragonFoley(name),b=buildDragonFoley(name);
  assert.equal(a.rate,16000);assert.deepEqual(a.samples,b.samples);
  assert.ok(a.samples.every(s=>Number.isFinite(s)&&Math.abs(s)<=.681));
  assert.ok(a.samples.some(s=>Math.abs(s)>.66));
  assert.ok(Math.abs(a.samples.at(-1))<.001);
 }
});
