import assert from 'node:assert/strict';
import test from 'node:test';
import {regionalMusicZone,wingCrossing,buildDragonFoley,buildRegionalMusic} from '../src/core/regional-flight-audio.mjs';

test('regional score only follows recognized regions or mounted route sectors',()=>{
 assert.equal(regionalMusicZone('palancar'),'palancar');
 assert.equal(regionalMusicZone('du-weldenvarden-west'),'forest');
 assert.equal(regionalMusicZone('east-link-qa','forest'),'forest');
 assert.equal(regionalMusicZone('east-link-qa','palancar'),'palancar');
 assert.equal(regionalMusicZone('east-link-qa','corridor'),null);
 assert.equal(regionalMusicZone('palancar','unavailable'),null);
 assert.equal(regionalMusicZone('future-region'),null);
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
 assert.equal(buildRegionalMusic('unknown'),null);
});
