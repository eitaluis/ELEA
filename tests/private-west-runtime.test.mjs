import test from "node:test";
import assert from "node:assert/strict";
import {createApi} from "../server/index.mjs";
import {createHash} from "node:crypto";
import {validateEncounterGlb} from "../server/private-encounters.mjs";
import {encounterPose} from "../src/npc/encounter-motion.mjs";
import {buildWestEncounterLayout,insideWest} from "../src/regions/palancar/west-encounters/layout.mjs";
import {prepareEncounterRoster,canAttemptCapture} from "../src/regions/palancar/west-encounters/contract.mjs";
import {PROTOCOL,RIDERS} from "../src/multiplayer/characters.mjs";
const ids=["pikachu","eevee","bulbasaur","bellsprout","rowlet","charmander"];
const counts=[2,2,2,3,2,1];
const layout=buildWestEncounterLayout({heightAt:()=>0,walkable:()=>true,woodland:()=>true});
const pack={enabled:true,status:"READY",species:ids.map((id,i)=>({id,group:i+1,count:counts[i],heightM:.4,speed:1,shortFlight:id==="rowlet",candidate:{visualApproved:true,rightsCleared:true,binaryVerified:true}}))};
test("all 12 shared routes are deterministic, bounded and capture is disabled",()=>{
 const authorization={privateSession:true,authorizedByServer:true},verifiedSpecies=new Set(ids);
 const defs=prepareEncounterRoster({pack,layout,authorization,verifiedSpecies});
 assert.equal(defs.length,12);
 assert.equal(prepareEncounterRoster({pack,layout,authorization:{},verifiedSpecies}).length,0);
 assert.equal(canAttemptCapture(),false);
 for(const d of defs)for(let t=0;t<180;t+=.25){
  const a=encounterPose(d,t),b=encounterPose(d,t);
  assert.deepEqual(a,b);assert.ok(insideWest([a.x,a.height,a.z],10));
  assert.ok(Math.hypot(a.x-d.territory.x,a.z-d.territory.z)<=d.territory.radius);
  assert.equal(d.capabilities.edible,false);
 }
});
test("hash and animation contract reject corrupt or incomplete bytes",()=>{
 const doc={asset:{version:"2.0"},meshes:[{}],animations:[{name:"Idle"},{name:"Walk"}]};
 let s=JSON.stringify(doc);s+=" ".repeat((4-s.length%4)%4);
 const data=Buffer.alloc(20+Buffer.byteLength(s));data.writeUInt32LE(0x46546c67,0);data.writeUInt32LE(2,4);data.writeUInt32LE(data.length,8);data.writeUInt32LE(Buffer.byteLength(s),12);data.writeUInt32LE(0x4e4f534a,16);data.write(s,20);
 const meta={id:"pikachu",bytes:data.length,sha256:createHash("sha256").update(data).digest("hex"),clips:{idle:"Idle",walk:"Walk"}};
 assert.equal(validateEncounterGlb(data,meta),true);
 assert.throws(()=>validateEncounterGlb(data,{...meta,id:"rowlet"}));
 assert.throws(()=>validateEncounterGlb(data,{...meta,sha256:"0".repeat(64)}));
});
test("private pack API requires an active room session, expires token on leave",async()=>{
 const invites=["A".repeat(40),"B".repeat(40),"C".repeat(40)];
 const server=createApi({invites,origins:["http://127.0.0.1"],privateEncounters:{list:()=>pack,load:()=>Buffer.from("fixture only")}});
 await new Promise(resolve=>server.listen(0,"127.0.0.1",resolve));
 const base="http://127.0.0.1:"+server.address().port;
 const post=(path,data,key)=>fetch(base+path,{method:"POST",headers:{"Content-Type":"application/json",...(key?{Authorization:"Bearer "+key}:{})},body:JSON.stringify(data)});
 try{
  assert.equal((await post("/api/private-encounters/list",{})).status,401);
  const join=await post("/api/join",{invite:invites[0],character:RIDERS[0].id,protocol:PROTOCOL});
  assert.equal(join.status,200);const {token,worldTime}=await join.json();assert.ok(Number.isFinite(worldTime));
  assert.equal((await post("/api/private-encounters/list",{},token)).status,200);
  assert.equal((await post("/api/private-encounters/model",{id:"pikachu"},token)).headers.get("cache-control"),"private, no-store");
  await post("/api/leave",{},token);
  assert.equal((await post("/api/private-encounters/list",{},token)).status,401);
 }finally{server.closeAllConnections();await new Promise(resolve=>server.close(resolve));}
});
