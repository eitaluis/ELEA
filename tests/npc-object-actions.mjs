import assert from "node:assert/strict";
import {TransportAction,ObjectReservations,transportClips as C} from "../src/npc/object-actions.mjs";
function fixture(){
 const events=[];let clock=0,move="moving",grab=true;
 const reservations=new ObjectReservations(),clips=Object.fromEntries(Object.values(C).map(n=>[n,3.4]));
 const adapter={available:()=>true,approach:()=>"arrived",play:n=>{events.push(n);clock=0;return true;},clipTime:()=>clock,grab:()=>{events.push("grab");return grab;},moveTo:()=>move,canDeposit:()=>true,deposit:()=>{events.push("deposit");return true;},abortCarry:()=>events.push("restore"),finish:()=>events.push("finish")};
 return{events,make:actorId=>new TransportAction({actorId,objectId:"basket",destination:"station-b",adapter,reservations,clips}),clock:v=>clock=v,move:v=>move=v,grab:v=>grab=v};
}
{const f=fixture(),a=f.make("a"),b=f.make("b");assert(a.start());assert(!b.start());a.tick(.05);f.clock(1.49);a.tick(.05);assert(!f.events.includes("grab"));f.clock(1.51);a.tick(.05);a.tick(.05);assert.equal(f.events.filter(x=>x==="grab").length,1);f.clock(3.4);a.tick(.05);assert.equal(a.state,"carry");a.tick(.05);assert(f.events.includes(C.walk));f.move("arrived");a.tick(.05);assert.equal(a.state,"putdown");f.clock(1.59);a.tick(.05);assert(!f.events.includes("deposit"));f.clock(1.61);a.tick(.05);a.tick(.05);assert.equal(f.events.filter(x=>x==="deposit").length,1);f.clock(3.4);a.tick(.05);assert.equal(a.state,"done");assert(b.start());}
{const f=fixture(),a=f.make("a");a.start();a.tick(.05);f.clock(1.6);a.tick(.05);a.cancel("unload");assert.equal(a.state,"cancelled");assert(f.events.includes("restore"));assert(f.make("b").start());}
{const f=fixture(),a=f.make("a");a.start();a.tick(.05);f.grab(false);f.clock(1.6);a.tick(.05);assert.equal(a.reason,"missed-grip");assert(!f.events.includes("restore"));assert(f.make("b").start());}
{const f=fixture(),a=f.make("a");a.start();a.tick(.05);f.clock(3.4);a.tick(.05);f.move("blocked");a.tick(.05);assert.equal(a.reason,"blocked");assert(f.events.includes("restore"));}
console.log("NPC transport: reservation, contact, release, cancellation OK");
