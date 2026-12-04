import test from "node:test";
import assert from "node:assert/strict";
import {createV24Assist} from "../src/player/saphira-v24-assist.mjs";
import {privateV24Requested,PRIVATE_ORIGIN} from "../src/core/private-game-entry.mjs";
import {CompanionRecall} from "../src/core/companion-recall.js";
test("V24 selection is restricted to explicit private solo",()=>{
 assert.equal(privateV24Requested(PRIVATE_ORIGIN+"/?mode=solo&saphira=V24"),true);
 for(const href of [PRIVATE_ORIGIN+"/?saphira=V24",PRIVATE_ORIGIN+"/?mode=solo&saphira=V24&publicPreview=1","https://eitaluis.github.io/ELEA/?mode=solo&saphira=V24",PRIVATE_ORIGIN+"/?mode=solo&saphira=V24&saphiraPreview=1"])assert.equal(privateV24Requested(href),false);
});
test("assist holds exact plateau, raises and restores once",()=>{
 for(const side of ["left","right"]){let t=-1,restored=0;const a=createV24Assist({side,sample:s=>t=s,restore:()=>restored++});
 assert.equal(t,0);assert.equal(a.raise(),false);
 for(let i=0;i<35;i++)a.update(.1);
 assert.equal(a.snapshot().state,"held");assert.equal(t,3.2);a.update(.1);assert.equal(t,3.2);
 assert.equal(a.raise(),true);assert.equal(t,6.8);for(let i=0;i<35;i++)a.update(.1);
 assert.equal(a.active(),false);assert.equal(restored,1);a.dispose();assert.equal(restored,1);}
});
function ground(){
 const root={position:{x:0,y:0,z:0},rotation:{y:0}},playerRoot={position:{x:25,y:0,z:0}};
 const r=new CompanionRecall({root,playerRoot,radius:1,rings:[10],nearDistance:2,walkLimit:35,walkSpeed:1.6,groundOnly:true,temporaryProxy:false,headingOffset:Math.PI/2});
 return {root,r};
}
test("V24 walks in flat clearing without entering flight states",()=>{
 const {root,r}=ground();assert.equal(r.request(),true);
 for(let i=0;i<1000&&r.inProgress();i++){assert.equal(r.state,"walk");r.update(.05);assert.equal(root.position.y,0);}
 assert.equal(r.state,"arrived");assert.ok(root.position.x>10);
});
test("V24 never flies around blocked path or steep terrain",()=>{
 const {root,r}=ground();assert.equal(r.request(),true);r.occupied=()=>true;r.update(.05);assert.equal(r.state,"blocked");assert.equal(root.position.y,0);
 const b=ground();b.r.heightAt=x=>x*.9;assert.equal(b.r.request(),false);assert.equal(b.r.state,"blocked");
 b.r.configure({temporaryProxy:true});assert.equal(b.r.groundOnly,false);assert.equal(b.r.walkSpeed,4.4);
});


test("public marker starts at a nearby clear point without moving native actors",()=>{
 const {root,r}=ground();r.temporaryProxy=true;r.groundOnly=false;r.rings=[7,10];r.occupied=(x,z,radius)=>Math.hypot(x-25,z)<radius+.34;
 assert.equal(r.placeInitialProxy(),true);assert.ok(Math.hypot(root.position.x-25,root.position.z)<=10.01);assert.equal(root.position.y,0);assert.equal(r.state,"idle");assert.equal(r.destination,null);
 const native=ground();assert.equal(native.r.placeInitialProxy(),false);assert.deepEqual(native.root.position,{x:0,y:0,z:0});
 const blocked=ground();blocked.r.temporaryProxy=true;blocked.r.occupied=()=>true;assert.equal(blocked.r.placeInitialProxy(),false);assert.deepEqual(blocked.root.position,{x:0,y:0,z:0});
 r.state="walk";const before={...root.position};assert.equal(r.placeInitialProxy(),false);assert.deepEqual(root.position,before);
});


test("V24 ground motion accelerates, stops when paused and never walks during a turn",()=>{
 const {root,r}=ground();let allowed=true;r.canMove=()=>allowed;root.rotation.y=Math.PI;assert.equal(r.request(),true);r.update(.05);assert.equal(r.groundSnapshot().speed,0);assert.equal(r.groundSnapshot().turning,true);
 for(let i=0;i<150&&r.groundSnapshot().speed===0;i++)r.update(.05);
 assert.ok(r.groundSnapshot().speed>0&&r.groundSnapshot().speed<=1.6);allowed=false;const before={...root.position};r.update(.05);assert.deepEqual(root.position,before);assert.deepEqual(r.groundSnapshot(),{speed:0,turning:false});allowed=true;r.update(.05);assert.ok(r.groundSnapshot().speed<=.091);
 for(let i=0;i<1000&&r.inProgress();i++)r.update(.05);assert.equal(r.state,"arrived");assert.equal(r.groundSnapshot().speed,0);
});
test("V24 ground path blocks without stale destination or motion",()=>{
 const {r}=ground();assert.equal(r.request(),true);r.occupied=()=>true;r.update(.05);assert.equal(r.state,"blocked");assert.equal(r.destination,null);assert.equal(r.groundSnapshot().speed,0);assert.equal(r.flightVelocity.horizontal,0);
});
