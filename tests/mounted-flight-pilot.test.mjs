import assert from "node:assert/strict";
import {createMountedFlightPilot,proxyAirFloor,mountReach,withinMountReach,MOUNTED_FLIGHT_SPEED,mountedFlightVisual,mountedCameraDistance,MOUNTED_VERTICAL,BGE_GROUND_SPEED,SOLO_FLIGHT_SPEED,SOLO_VERTICAL,soloWingRate} from "../src/core/mounted-flight-pilot.js";
const bounds=[-100,-100,100,100],heightAt=(x,z)=>x>45&&x<60?30:0;
const floor=(x,z)=>proxyAirFloor({heightAt,bounds,colliders:[]},x,z);
assert.equal(floor(0,0),20);assert.equal(floor(98,0),null);assert.equal(floor(47,0),50);
assert.equal(proxyAirFloor({heightAt,bounds,colliders:[{minX:1,maxX:2,minZ:-1,maxZ:1}]},0,0),70);
assert.equal(proxyAirFloor({heightAt,bounds,colliders:[{minX:1,maxX:2,minZ:-1,maxZ:1,maxY:40}]},0,0),60);
assert.equal(proxyAirFloor({heightAt:()=>NaN,bounds},0,0),null);
const root={position:{x:0,y:0,z:0},rotation:{y:0}};let blocked=false,released=0,followed=0,mounted=0;
const pilot=createMountedFlightPilot({root,heightAt,airFloor:floor,clearGround:()=>!blocked,exitPoint:()=>blocked?null:{x:0,y:0,z:7},onMount:()=>mounted++,onRelease:()=>released++,follow:()=>followed++});
assert.equal(pilot.exit(),false);assert.ok(pilot.mount());assert.equal(mounted,1);assert.equal(pilot.mount(),false);
pilot.update(.05,{jump:true});assert.equal(pilot.snapshot().phase,"takeoff");assert.equal(pilot.exit(),false);
for(let i=0;i<600&&pilot.snapshot().phase!=="airborne";i++)pilot.update(.05,{});
assert.equal(pilot.snapshot().phase,"airborne");assert.ok(root.position.y>=22-.06);
for(let i=0;i<400;i++){pilot.update(.05,{axisY:1});assert.ok(root.position.y>=floor(root.position.x,root.position.z)-.06);assert.ok(root.position.x<=94.2);}
assert.ok(root.position.x>45);
blocked=true;assert.equal(pilot.exit(),false);assert.equal(pilot.snapshot().phase,"airborne");
blocked=false;assert.ok(pilot.exit());pilot.update(.05,{});blocked=true;pilot.update(.05,{});assert.equal(pilot.snapshot().phase,"takeoff");blocked=false;
for(let i=0;i<800&&pilot.snapshot().phase!=="airborne";i++)pilot.update(.05,{});
assert.equal(pilot.snapshot().phase,"airborne");assert.ok(pilot.exit());for(let i=0;i<2000&&!pilot.grounded;i++)pilot.update(.05,{});
assert.ok(pilot.grounded);assert.ok(pilot.exit());assert.equal(released,1);assert.equal(pilot.active,false);assert.ok(followed>20);
console.log("Proxy mount/flight: takeoff, steering, ridge, boundary, blocked landing, recovery, safe exit.");

const nativeRoot={position:{x:0,y:0,z:0},rotation:{y:0}};let permitted=false;
const native=createMountedFlightPilot({root:nativeRoot,heightAt,airFloor:floor,clearGround:()=>true,exitPoint:()=>({x:0,y:0,z:10}),canMount:()=>permitted,proxyOnly:false});
assert.equal(native.mount(),false);permitted=true;assert.ok(native.mount());assert.equal(native.snapshot().proxyOnly,false);assert.equal(native.flightState,"idle");native.update(.05,{jump:true});assert.equal(native.flightState,"takeoff");for(let i=0;i<600&&native.snapshot().phase!=="airborne";i++)native.update(.05,{});assert.equal(native.flightState,"fly");assert.ok(native.exit());assert.equal(native.flightState,"land");

// Regression: actual H12 spawn puts Eragon radius+5 away, not on an exact 10m lateral point.
const dragon={x:0,y:0,z:0};assert.equal(mountReach(36,true),46);
assert.ok(withinMountReach({x:41,y:1,z:0},dragon,36,true));assert.ok(withinMountReach({x:0,y:0,z:-41},dragon,36,true));assert.equal(withinMountReach({x:47,y:0,z:0},dragon,36,true),false);assert.equal(withinMountReach({x:NaN,y:0,z:0},dragon,36,true),false);assert.ok(withinMountReach({x:7,y:0,z:0},dragon,5.8,false));
let notices=[];const rejected=createMountedFlightPilot({root:{position:{...dragon},rotation:{y:0}},heightAt:()=>0,airFloor:()=>20,clearGround:()=>false,exitPoint:()=>null,notify:m=>notices.push(m)});assert.equal(rejected.mount(),false);assert.ok(notices[0].includes("clareira"));assert.equal(rejected.active,false);

// Regression: landing and dismount are distinct.
{
 const root={position:{x:0,y:0,z:0},rotation:{y:0}};let exitSafe=true,groundSafe=true,released=0;const messages=[];
 const pilot=createMountedFlightPilot({root,heightAt:()=>0,airFloor:()=>20,clearGround:()=>groundSafe,exitPoint:()=>exitSafe?{x:0,y:0,z:8}:null,groundBlockReason:()=>"obstáculo no terreno",notify:m=>messages.push(m),onRelease:()=>released++});
 assert.ok(pilot.mount());pilot.update(.05,{jump:true});
 for(let i=0;i<1000&&pilot.snapshot().phase!=="airborne";i++)pilot.update(.05,{});
 assert.equal(pilot.snapshot().phase,"airborne");
 groundSafe=false;assert.equal(pilot.exit(),false);assert.match(messages.at(-1),/obstáculo/);assert.equal(pilot.snapshot().lastLandingBlock,"obstáculo no terreno");
 groundSafe=true;exitSafe=false;assert.ok(pilot.exit());
 for(let i=0;i<2000&&!pilot.grounded;i++)pilot.update(.05,{});
 assert.ok(pilot.grounded);assert.equal(pilot.snapshot().lastLandingBlock,null);assert.equal(pilot.exit(),false);assert.equal(released,0);
 exitSafe=true;assert.ok(pilot.exit());assert.equal(released,1);
}

// Approved speed profile and distinct motion intent: same input/physics in every existing pilot.
{
 const root={position:{x:0,y:0,z:0},rotation:{y:0}},pilot=createMountedFlightPilot({root,heightAt:()=>0,airFloor:()=>20,clearGround:()=>true,exitPoint:()=>({x:0,y:0,z:8})});
 assert.deepEqual(MOUNTED_FLIGHT_SPEED,{cruise:45,sprint:70,acceleration:14,braking:20});assert.ok(pilot.mount());pilot.update(.05,{jump:true});assert.equal(pilot.visualState,"hover");
 for(let i=0;i<1000&&pilot.snapshot().phase!=="airborne";i++)pilot.update(.05,{});
 assert.equal(pilot.visualState,"hover");
 for(let i=0;i<100;i++)pilot.update(.05,{axisY:1});assert.equal(pilot.snapshot().speed,45);assert.equal(pilot.visualState,"glide");
 for(let i=0;i<100;i++)pilot.update(.05,{axisY:1,sprint:true});assert.equal(pilot.snapshot().speed,70);assert.equal(pilot.visualState,"fly");
 for(let i=0;i<100;i++)pilot.update(.05,{axisY:-1});assert.equal(pilot.snapshot().speed,0);assert.equal(pilot.visualState,"hover");
 assert.ok(pilot.exit());assert.equal(pilot.visualState,"hover");for(let i=0;i<2000&&!pilot.grounded;i++)pilot.update(.05,{});
 assert.ok(pilot.grounded);assert.equal(pilot.visualState,"idle");assert.ok(pilot.exit());
 assert.equal(mountedFlightVisual("airborne",45,false),"fly");
 assert.ok(mountedCameraDistance({native:true,speed:70})>mountedCameraDistance({native:true,speed:0}));
 assert.equal(mountedCameraDistance({native:true,speed:70}),42);
}

{
 const r={position:{x:0,y:0,z:0},rotation:{y:0}},p=createMountedFlightPilot({root:r,heightAt:()=>0,airFloor:()=>20,clearGround:()=>true,exitPoint:()=>({x:0,y:0,z:8})});
 assert.ok(p.mount());p.update(.05,{jump:true});
 for(let i=0;i<1200&&p.snapshot().phase!=="airborne";i++)p.update(.05,{});
 for(let i=0;i<2400;i++)p.update(.05,{climbHeld:true});
 assert.ok(r.position.y>1400&&r.position.y<=MOUNTED_VERTICAL.ceiling+.01);
 for(let i=0;i<200;i++)p.update(.05,{descendHeld:true});assert.ok(r.position.y<1250);
 let y=r.position.y;p.update(.05,{steerX:30});assert.ok(p.attitude.bank>0);assert.ok(r.rotation.y<0);
 for(let i=0;i<20;i++)p.update(.05,{});assert.ok(Math.abs(p.attitude.bank)<.01);
 assert.ok(p.exit());let maxDescent=0;for(let i=0;i<2400&&!p.grounded;i++){p.update(.05,{});maxDescent=Math.max(maxDescent,-p.snapshot().vertical);}
 assert.ok(p.grounded);assert.ok(maxDescent>25);assert.equal(r.position.y,0);
}

{
 const root={position:{x:0,y:0,z:0},rotation:{y:0}};
 let blocked=false;const pilot=createMountedFlightPilot({root,heightAt:()=>0,airFloor:()=>20,clearGround:()=>!blocked,exitPoint:()=>({x:0,y:0,z:8}),groundLocomotion:true});
 assert.ok(pilot.mount());for(let i=0;i<20;i++)pilot.update(.05,{axisY:1});
 assert.ok(Math.abs(root.position.x-BGE_GROUND_SPEED.walk)<1e-8);assert.equal(pilot.visualState,"walk");
 for(let i=0;i<20;i++)pilot.update(.05,{axisY:1,sprint:true});
 assert.ok(Math.abs(root.position.x-BGE_GROUND_SPEED.walk-BGE_GROUND_SPEED.run)<1e-8);assert.equal(pilot.visualState,"run");
 blocked=true;const x=root.position.x;pilot.update(.05,{axisY:1});assert.equal(root.position.x,x);assert.equal(pilot.visualState,"idle");
 blocked=false;pilot.update(.05,{jump:true,axisY:1});assert.equal(pilot.snapshot().phase,"takeoff");assert.equal(pilot.visualState,"hover");
}

{
 const root={position:{x:0,y:0,z:0},rotation:{y:0}},p=createMountedFlightPilot({root,heightAt:()=>0,airFloor:()=>20,clearGround:()=>true,exitPoint:()=>({x:0,y:0,z:8}),fastSolo:true});
 assert.ok(p.mount());p.update(.2,{jump:true});for(let i=0;i<200&&!p.grounded&&p.snapshot().phase!=="airborne";i++)p.update(.2,{});
 assert.equal(p.snapshot().phase,"airborne");const visuals=new Set();
 for(let i=0;i<60;i++){p.update(.2,{axisY:1});visuals.add(p.visualState);}
 assert.equal(p.snapshot().speed,SOLO_FLIGHT_SPEED.cruise);assert.ok(visuals.has("fly")&&visuals.has("glide"));assert.ok(root.position.x>500);
 for(let i=0;i<40;i++)p.update(.2,{axisY:1,sprint:true});assert.equal(p.snapshot().speed,SOLO_FLIGHT_SPEED.sprint);assert.ok(p.snapshot().wingRate>1.7);
 assert.ok(p.exit());assert.equal(p.snapshot().phase,"braking");let previous=p.snapshot().speed;
 for(let i=0;i<30&&p.snapshot().phase==="braking";i++){p.update(.2,{});assert.ok(p.snapshot().speed<=previous);previous=p.snapshot().speed;}
 assert.equal(p.snapshot().phase,"landing");for(let i=0;i<300&&!p.grounded;i++)p.update(.2,{});assert.ok(p.grounded);assert.ok(p.exit());
 assert.equal(soloWingRate("hover",0,0,"takeoff"),1.65);assert.equal(soloWingRate("glide"),1);
}

{
 const root={position:{x:0,y:0,z:0},rotation:{y:0}},pilot=createMountedFlightPilot({root,heightAt:()=>0,airFloor:()=>20,clearGround:()=>true,exitPoint:()=>({x:0,y:0,z:8}),fastSolo:true});
 assert.ok(pilot.mount());pilot.update(.05,{jump:true});
 for(let i=0;i<300&&pilot.snapshot().phase==="takeoff";i++){pilot.update(.05,{climbHeld:true,axisY:1});assert.equal(root.position.x,0);}
 assert.equal(pilot.snapshot().phase,"airborne");assert.ok(root.position.y>=20.5);assert.ok(pilot.snapshot().vertical>1);
 const y=root.position.y;pilot.update(.05,{climbHeld:true,axisY:1});assert.ok(root.position.y>y);assert.ok(root.position.x>0);
}

{
 const root={position:{x:0,y:0,z:0},rotation:{y:0}},calls=[];let n=0;const transition=()=>({update(){return ++n>=3?"done":"pending"},snapshot:()=>({phase:"test"}),abort:()=>({x:0,y:0,z:8})});
 const pilot=createMountedFlightPilot({root,heightAt:()=>0,airFloor:()=>20,clearGround:()=>true,exitPoint:()=>({x:0,y:0,z:8}),makeMountTransition:()=>{n=0;return transition();},makeDismountTransition:()=>{n=0;return transition();},follow:()=>calls.push("follow"),onRelease:()=>calls.push("release")});
 assert.ok(pilot.mount());assert.equal(pilot.snapshot().phase,"mounting");pilot.refreshRider();assert.equal(calls.length,0);assert.equal(pilot.exit(),false);
 for(let i=0;i<3;i++)pilot.update(.05,{jump:true});assert.ok(pilot.grounded);assert.deepEqual(calls,["follow"]);
 assert.ok(pilot.exit());assert.equal(pilot.snapshot().phase,"dismounting");for(let i=0;i<3;i++)pilot.update(.05,{});assert.equal(pilot.active,false);assert.equal(calls.at(-1),"release");
}
