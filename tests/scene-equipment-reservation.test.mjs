import assert from "node:assert/strict";
import {CombatSystem} from "../src/core/combat.js";
import {VitalsController} from "../src/core/vitals.js";
import {ObjectReservations} from "../src/npc/object-actions.mjs";
const r=(x,z,y=0)=>({position:{x,y,z},rotation:{y:0}});
const create=()=>{const c=new CombatSystem({vitals:new VitalsController(),rng:()=>1}),res=new ObjectReservations();
const a=c.register("eragon",{kind:"player",root:r(0,0),hasClip:k=>k==="pickup"});c.register("npc",{root:r(0,-1),hasClip:k=>k==="pickup"});
let fail=false,held=false;const item=r(0,-.5,1.25);
c.registerItem("tool",{root:item,profile:{damage:22,reach:1.9,windup:.34,recovery:.95},pickup:{distance:.85,minHeight:.9,maxHeight:1.65,contact:.733,duration:2},onReserve:a=>res.reserve("tool",a.id),onRelease:a=>res.release("tool",a.id),onTake:()=>{if(fail)return false;held=true;return true;},onDrop:()=>{held=false;return true;}});
return {c,res,a,fail(){fail=true;},held:()=>held}};
const tick=(c,n)=>{for(let i=0;i<n;i++)c.step(.05);};
{
 const {c,res,a,held}=create();assert.ok(res.reserve("tool","transport-npc"));assert.equal(c.take("eragon","tool"),false);assert.ok(res.release("tool","transport-npc"));
 assert.ok(c.take("eragon","tool"));assert.ok(res.owns("tool","eragon"));assert.equal(c.take("npc","tool"),false);
 tick(c,15);assert.ok(held());assert.ok(res.owns("tool","eragon"));assert.equal(a.equipment.id,"tool");
 tick(c,30);assert.ok(c.drop("eragon"));assert.equal(held(),false);assert.equal(res.owners.size,0);
}
{
 const {c,res,a}=create();assert.ok(c.take("eragon","tool"));c.damage("eragon",10);assert.equal(res.owners.size,0);assert.equal(a.equipment,null);
}
{
 const {c,res,a,fail}=create();assert.ok(c.take("eragon","tool"));fail();tick(c,16);assert.equal(res.owners.size,0);assert.equal(a.equipment,null);
}
console.log("Shared equipment reservation: 3 scenarios passed.");
