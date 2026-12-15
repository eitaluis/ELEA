import {test} from "node:test";
import assert from "node:assert/strict";
import {ownerFlightCourse,guideHeading} from "../src/core/owner-expedition-guide.mjs";
const link={x0:3600,x1:95040,crossSection:x=>{const t=(x-3600)/(95040-3600);return [36600*(1-t)-192,36600*(1-t)+192];}};
const course=ownerFlightCourse(link,[97248,0,5.16520759]);
test("guide starts from actual Carvahall start, turns at plains, tracks corridor center and the tested Osilon clearing",()=>{
 const start=course.next({x:24,z:101.57},false);
 assert.equal(start.phase,"plains");assert.deepEqual(start.target,{x:3564,z:36600});
 for(const x of [3600,11000,45000,87000,94600]){
  const n=course.next({x,z:course.west.z},false);assert.equal(n.phase,"corridor");
  const [a,b]=link.crossSection(n.target.x);assert.equal(n.target.z,(a+b)/2);
 }
 assert.equal(course.next({x:95020,z:7},false).phase,"wait");
 assert.equal(course.next({x:95020,z:7},true).phase,"forest");
 assert.deepEqual(course.next({x:96900,z:5},true).target,course.osilon);
 assert.equal(course.next({x:97248,z:5.16520759},true).phase,"landing");
});
test("wayfinding camera arrow has no movement effect and points correctly from actual spin convention",()=>{
 const p={x:0,z:0};
 assert.equal(Math.round(guideHeading(p,{x:10,z:0},0).angle),90);
 assert.equal(Math.round(guideHeading(p,{x:-10,z:0},0).angle),-90);
 assert.equal(Math.round(guideHeading(p,{x:0,z:-10},0).angle),0);
 assert.equal(guideHeading(p,p,0).distance,0);
});
