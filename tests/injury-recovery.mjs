import assert from "node:assert/strict";
import {VitalsController} from "../src/core/vitals.js";
import {injuryProfile,injuryCue} from "../src/core/injury-feedback.js";
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-6);
const advance=(v,t)=>{for(let i=0;i<Math.round(t*20);i++)v.update(.05);};
{
 const v=new VitalsController();assert.equal(v.damage("eragon",70),70);
 advance(v,4.9);near(v.snapshot().eragonHealth.current,30);
 advance(v,.1);near(v.snapshot().eragonHealth.current,30);
 advance(v,10);near(v.snapshot().eragonHealth.current,45);
 v.damage("eragon",10);advance(v,4.9);near(v.snapshot().eragonHealth.current,35);
 advance(v,50);near(v.snapshot().eragonHealth.current,100);
 assert.equal(v.damage("eragon",100),100);advance(v,120);near(v.snapshot().eragonHealth.current,0);
 assert.equal(v.heal("eragon",20),0);assert.equal(v.damage("eragon",1),0);
}
{
 const h=injuryProfile(1),l=injuryProfile(.5),c=injuryProfile(.1);
 assert.equal(h.speed,1);assert.equal(h.cadence,1);assert.equal(h.jump,1);assert.equal(h.bend,0);assert.equal(h.edge,0);
 assert.ok(h.speed>l.speed&&l.speed>c.speed);assert.ok(c.bend>l.bend&&l.bend>0);assert.ok(c.edge>l.edge);assert.equal(injuryProfile(0).speed,0);
 assert.equal(injuryProfile(NaN).speed,1);assert.equal(injuryProfile(3).speed,1);
}
{
 const h=injuryCue(1,.6,0,.05),l=injuryCue(.6,.6,h.pulse,.1);
 assert.ok(h.opacity>l.opacity);assert.ok(l.opacity>injuryProfile(.6).edge);
 let pulse=l.pulse;for(let i=0;i<100;i++)pulse=injuryCue(.6,.6,pulse,.1).pulse;
 near(injuryCue(.6,1,pulse,.1).opacity,0);assert.equal(injuryCue(1,.2,0,.05,true).pulse,0);
 assert.ok(injuryCue(1,0,0,.05).opacity<=.65);
}
console.log("Injury and recovery tests passed.");
