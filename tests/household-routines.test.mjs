import test from "node:test";
import assert from "node:assert/strict";
import {planHouseholdPath,householdWalk} from "../src/npc/household-navigation.mjs";
import {tickHousehold} from "../src/npc/household-runtime.mjs";

const wall=(minX,minZ,maxX,maxZ,active=true)=>({minX,minZ,maxX,maxZ,active});
test("bounded path routes around furniture rather than crossing it",()=>{
 const obstacle=wall(-.5,-1,.5,1),route=planHouseholdPath([-2,0],[2,0],[obstacle]);
 assert(route&&route.length>=2);
 assert.deepEqual(route.at(-1),[2,0]);
 let from=[-2,0];
 for(const to of route){
  for(let i=0;i<=100;i++){
   const x=from[0]+(to[0]-from[0])*i/100,z=from[1]+(to[1]-from[1])*i/100;
   assert(!(x>-.805&&x<.805&&z>-1.305&&z<1.305),"route intersects expanded furniture");
  }
  from=to;
 }
});
function fixture(){
 const door=wall(-.7,-.12,.7,.12);
 const colliders=[wall(-3,-.12,-.7,.12),wall(.7,-.12,3,.12),wall(-3,-4,-2.8,0),wall(2.8,-4,3,0),wall(-3,-4,3,-3.8),door,wall(-2.1,-2.8,-.9,-2)];
 const home={id:"house",kind:"household",bounds:[-3,-4,3,0],outside:[0,.95],inside:[0,-.95],settle:[0,-1.5],fireTask:null,requests:0,isOpen:()=>!door.active,requestOpen(){this.requests++;door.active=false;}};
 const actor={definition:{id:"resident",household:"house"},group:{position:{x:0,y:0,z:2}},radius:.28,speed:1.1,route:[{position:[0,0,2],dwell:2}],routeIndex:0,life:{dead:false}};
 const runtime={colliders,getActionObjects:()=>[home],heightAt:()=>0,_face(){},_setAnimation(){},_blocked(a,x,z){return colliders.some(c=>c.active!==false&&x>c.minX-a.radius&&x<c.maxX+a.radius&&z>c.minZ-a.radius&&z<c.maxZ+a.radius);},_move(a,dx,dz){const p=a.group.position;if(this._blocked(a,p.x+dx,p.z+dz))return false;p.x+=dx;p.z+=dz;return true;}};
 return {runtime,actor,home,door,colliders};
}
test("closed entrance prevents a route through an enclosed room",()=>{
 const {door,colliders}=fixture();assert.equal(planHouseholdPath([0,2],[0,-1.5],colliders),null);
 door.active=false;assert.deepEqual(planHouseholdPath([0,2],[0,-1.5],colliders),[[0,-1.5]]);
});
test("night opens real door once, enters, idles, and resumes day route without teleport",()=>{
 const {runtime,actor,home,door}=fixture();assert.equal(tickHousehold(runtime,actor,.05,false),false);
 const stages=new Set();
 function run(n,night){for(let i=0;i<n;i++){const p=actor.group.position,old=[p.x,p.z];tickHousehold(runtime,actor,.05,night);assert(Math.hypot(p.x-old[0],p.z-old[1])<=actor.speed*.05+.0351);assert(!runtime._blocked(actor,p.x,p.z));stages.add(actor.householdState?.stage||"day");}}
 run(240,true);assert.equal(actor.householdState.stage,"home");assert.equal(home.requests,1);assert.equal(door.active,false);
 assert(stages.has("door")&&stages.has("entry")&&stages.has("settle"));
 run(240,false);assert.equal(actor.householdState,null);assert(Math.abs(actor.group.position.z-2)<.05);assert.equal(home.requests,1);assert.equal(door.active,false);
});
test("night routine does not ignite if a real source or target is missing",()=>{
 const {runtime,actor,home}=fixture();
 home.fireTask={sourceId:"source",targetId:"candles"};
 let ignitions=0;const target={id:"candles",kind:"fire-target",isLit:()=>false,ignite:()=>{ignitions++;return true;}};
 runtime.getActionObjects=()=>[home,target];
 for(let i=0;i<300;i++)tickHousehold(runtime,actor,.05,true);
 assert.equal(actor.householdState.stage,"home");assert.equal(ignitions,0);assert(!actor.fireWork);
});
