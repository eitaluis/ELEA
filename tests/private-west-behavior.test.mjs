import test from "node:test";
import assert from "node:assert/strict";
import {createRoom} from "../server/room.mjs";
import {buildWestEncounterLayout,verifyWestEncounterLayout,insideWest} from "../src/regions/palancar/west-encounters/layout.mjs";
import {prepareWestEncounterLayout} from "../src/regions/palancar/west-encounters/scene-layout.mjs";
import {prepareEncounterRoster} from "../src/regions/palancar/west-encounters/contract.mjs";
import {compileEncounterPath,sampleEncounterPath,renderEncounterSnapshot,createEncounterSimulation} from "../src/npc/encounter-behavior.mjs";
const flat={heightAt:()=>0,walkable:()=>true,woodland:()=>true};
const layout=buildWestEncounterLayout(flat);
const ids=["pikachu","eevee","bulbasaur","bellsprout","rowlet","charmander"],counts=[2,2,2,3,2,1];
const pack={enabled:true,status:"READY",species:ids.map((id,i)=>({id,group:i+1,count:counts[i],heightM:.5,speed:.8,candidate:{visualApproved:true,rightsCleared:true,binaryVerified:true}}))};
const defs=prepareEncounterRoster({pack,layout,authorization:{privateSession:true,authorizedByServer:true},verifiedSpecies:new Set(ids)});
const player=(rider,dragon=[999,99,999])=>({state:{rider:{position:rider},dragon:{position:dragon}}});
test("current analytical Palancar layout is valid; changed terrain or obstacles reject it",()=>{
 const current=prepareWestEncounterLayout();
 assert.equal(current.validated,true,JSON.stringify(current.unplaced));assert.equal(current.slots.length,12);
 assert.equal(prepareWestEncounterLayout({candidate:current}).validated,true);
 assert.equal(verifyWestEncounterLayout(layout,{...flat,walkable:()=>false}).validated,false);
 assert.equal(verifyWestEncounterLayout(layout,{...flat,heightAt:()=>10}).validated,false);
});
test("path interpolation is continuous at corners and cannot shortcut through obstacles",()=>{
 const path=compileEncounterPath({route:[[0,0,0],[2.5,0,0],[2.5,0,2.5],[0,0,2.5]].map(position=>({position}))});
 assert.equal(sampleEncounterPath(path,2).x,2);
 assert.equal(sampleEncounterPath(path,2.5,-1).x,2.5);
 assert.equal(sampleEncounterPath(path,0,-1).z,0);
 assert.ok(Math.hypot(sampleEncounterPath(path,2.4999).x-sampleEncounterPath(path,2.5001).x,sampleEncounterPath(path,2.4999).z-sampleEncounterPath(path,2.5001).z)<.001);
});
test("72,000 sampled authoritative/render poses stay in all twelve territories; all states occur",()=>{
 assert.equal(defs.length,12);
 const sim=createEncounterSimulation(defs),paths=new Map(defs.map(d=>[d.id,compileEncounterPath(d)])),prev=new Map(),modes=new Set();
 for(let i=0;i<3000;i++){
  const focus=defs[Math.floor(i/500)%defs.length],p=focus.route[0].position,phase=i%500;
  const players=phase<100?[]:phase<200?[player([p[0]+5,p[1],p[2]])]:phase<350?[player(p,[p[0]+1,p[1],p[2]+1]),player([p[0]+3,p[1],p[2]+4])]:[];
  for(const r of sim.advance(players,1000000+i*125)){
   const d=defs.find(d=>d.id===r.id),path=paths.get(r.id);modes.add(r.mode);
   const pos=sampleEncounterPath(path,r.distance,r.direction),rp=renderEncounterSnapshot(path,r,.125,prev.get(r.id),.05);
   for(const q of [pos,rp]){assert.ok(insideWest([q.x,q.y,q.z],10));assert.ok(Math.hypot(q.x-d.territory.x,q.z-d.territory.z)<=8);}
   prev.set(r.id,rp.distance);
  }
 }
 for(const m of ["idle","patrol","observe","alert","flee","recover"])assert.ok(modes.has(m),m);
});
test("both authenticated riders receive common encounter state; no pack means no encounter snapshots",()=>{
 let stamp=1000000;const invites=["A".repeat(40),"B".repeat(40),"C".repeat(40)];
 const room=createRoom({invites,now:()=>stamp,encounterSimulation:createEncounterSimulation(defs)});
 const a=room.join({invite:invites[0],character:"eragon",protocol:1}),b=room.join({invite:invites[1],character:"arya",protocol:1});
 assert.equal(a.encounters.length,12);assert.deepEqual(a.encounters,b.encounters);
 const target=sampleEncounterPath(compileEncounterPath(defs[0]),b.encounters[0].distance);
 const state={scene:"palancar",rider:{position:[target.x+.1,target.y,target.z],yaw:0},dragon:{position:[999,99,999],yaw:0}};
 stamp+=125;const first=room.sync(a.token,{seq:0,state});
 const second=room.sync(b.token,{seq:0,state});
 assert.deepEqual(first.encounters,second.encounters);
 assert.ok(["flee","alert"].includes(second.encounters[0].mode));
 assert.throws(()=>room.sync("invalid",{seq:1,state}));
 assert.equal(createRoom({invites,now:()=>stamp}).snapshot().encounters,undefined);
});
