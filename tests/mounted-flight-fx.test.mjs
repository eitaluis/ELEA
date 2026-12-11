import test from 'node:test';
import assert from 'node:assert/strict';
import {flightSpeedFXLevel} from '../src/core/mounted-flight-fx.mjs';
const speed=(s,v=0)=>({phase:'airborne',speed:s,vertical:v,donorMotion:true});
test('subtle, progressive at speed and amplified in descent',()=>{
 assert.equal(flightSpeedFXLevel(speed(45)),0);
 assert.ok(flightSpeedFXLevel(speed(124))>flightSpeedFXLevel(speed(88)));
 assert.ok(flightSpeedFXLevel(speed(124,-59))>flightSpeedFXLevel(speed(124,-15)));
 assert.ok(flightSpeedFXLevel(speed(124,-59))<=.31);
 assert.ok(flightSpeedFXLevel(speed(124,-59),{mobile:true})<=.20);
});
test('disabled for reduced motion, pause and other modes; never shows on ground or landing',()=>{
 assert.equal(flightSpeedFXLevel(speed(132,-60),{reduced:true}),0);
 assert.equal(flightSpeedFXLevel(speed(132,-60),{enabled:false}),0);
 assert.equal(flightSpeedFXLevel(speed(110,-42),{enabled:false}),0);
 for(const phase of ['landing','braking','takeoff','grounded'])assert.equal(flightSpeedFXLevel({...speed(130,-59),phase}),0);
 assert.equal(flightSpeedFXLevel(speed(NaN,NaN)),0);
});
