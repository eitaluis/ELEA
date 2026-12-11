import test from "node:test";import assert from "node:assert/strict";import {climbQASample,CLIMB_QA_ROWS,createSequenceRehearsal,sequenceQACamera,SEQUENCE_QA_STAGES} from "../src/core/black-dragon-sequence-qa.mjs";
test("13 measured contact poses interpolate to exact endpoints",()=>{assert.equal(CLIMB_QA_ROWS.length,13);assert.deepEqual(climbQASample(0).hips,CLIMB_QA_ROWS[0].slice(0,3));assert.deepEqual(climbQASample(1).hips,CLIMB_QA_ROWS.at(-1).slice(0,3));for(let i=0;i<=120;i++){const s=climbQASample(i/120);assert.equal(s.contacts.length,4);assert.ok([...s.hips,...s.contacts.flat()].every(Number.isFinite));}});
test("sequence goes through every stage in both directions and aborts unsafe samples",()=>{for(const direction of ["up","down"]){const seen=new Set(),ends=[];let finished=0;const p=createSequenceRehearsal({direction,apply:(n,u)=>{seen.add(n);ends.push(u);return true;},finish:()=>finished++});for(let i=0;i<300;i++)p.update(.05);assert.deepEqual([...seen],direction==="up"?["approaching","lowering","gripping","climbing","settling","rising"]:["rising","settling","climbing","gripping","lowering","approaching"]);assert.equal(finished,1);assert.equal(p.snapshot().releaseAllowed,false);assert.equal(p.snapshot().phase,"done");assert.ok(ends.every(x=>x>=0&&x<=1));}const p=createSequenceRehearsal({direction:"up",apply:()=>true,safe:()=>false});assert.equal(p.update(.1),"abort");});

test("QA camera stage boundaries are continuous in both directions",()=>{
 for(const direction of ["up","down"]){
  const stages=SEQUENCE_QA_STAGES.map(([phase])=>phase);if(direction==="down")stages.reverse();
  for(let i=1;i<stages.length;i++){
   const before=sequenceQACamera({phase:stages[i-1],direction,progress:1},30);
   const next=sequenceQACamera({phase:stages[i],direction,progress:0},30);
   assert.deepEqual(before,next,`${direction}: ${stages[i-1]} → ${stages[i]}`);
  }
  const rising=sequenceQACamera({phase:"rising",direction,progress:direction==="up"?1:0},34);
  assert.deepEqual(rising,{distance:34,yawOffset:Math.PI/2});
 }
});
test("QA camera retargeting is reversible, finite, and opt-in",()=>{
 assert.equal(sequenceQACamera(null),null);
 assert.equal(sequenceQACamera({phase:"unknown",direction:"up",progress:0}),null);
 assert.equal(sequenceQACamera({phase:"__proto__",direction:"up",progress:0}),null);
 assert.equal(sequenceQACamera({phase:"climbing",direction:"side",progress:0}),null);
 assert.deepEqual(sequenceQACamera({phase:"rising",direction:"up",progress:Infinity},NaN),{distance:14,yawOffset:0});
 for(const [phase] of SEQUENCE_QA_STAGES)for(let i=0;i<=20;i++){
  const up=sequenceQACamera({phase,direction:"up",progress:i/20});
  const down=sequenceQACamera({phase,direction:"down",progress:1-i/20});
  assert.ok(Math.abs(up.distance-down.distance)<1e-10);
  assert.ok(Math.abs(up.yawOffset-down.yawOffset)<1e-10);
 }
});
