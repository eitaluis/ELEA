import test from "node:test";
import assert from "node:assert/strict";
import {createHash} from "node:crypto";
import {createApi} from "./index.mjs";
import {privateAssetConfig,createPrivateSaphira,SAPHIRA_H12,SAPHIRA_V18,SAPHIRA_V24} from "./private-saphira.mjs";
const invites=["a".repeat(43),"b".repeat(43),"c".repeat(43)];
const config={repo:"owner/private-assets",ref:"a".repeat(40),token:"test-only",slots:[1,2,3]};
const bytes=Buffer.alloc(20);bytes.writeUInt32LE(0x46546c67,0);bytes.writeUInt32LE(2,4);bytes.writeUInt32LE(bytes.length,8);
const meta={file:"fixture.glb",size:bytes.length,sha256:createHash("sha256").update(bytes).digest("hex")};
test("private source is disabled until configured explicitly",()=>{assert.equal(privateAssetConfig({}),null);assert.equal(privateAssetConfig({ELEA_SAPHIRA_PRIVATE_ENABLED:"1"}),null);});
test("authenticated model endpoint verifies hash, caches source and rejects unauthorized requests",async t=>{
 let calls=0;
 const privateSaphira=createPrivateSaphira({invites,config,manifest:{desktop:meta,mobile:meta},fetcher:async(url,options)=>{calls++;assert.match(url,/^https:\/\/api.github.com\/repos\/owner\/private-assets\/contents\/fixture.glb\?ref=/);assert.equal(options.headers.Authorization,"Bearer test-only");return new Response(bytes);}});
 const api=createApi({invites,origins:["http://localhost:8787"],privateSaphira});
 await new Promise(r=>api.listen(0,"127.0.0.1",r));t.after(()=>new Promise(r=>api.close(r)));
 const base="http://127.0.0.1:"+api.address().port;
 const post=(body)=>fetch(base+"/api/private-assets/saphira",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(body)});
 assert.equal((await (await fetch(base+"/health")).json()).privateSaphira,true);
 assert.equal((await fetch(base+"/api/private-assets/saphira")).status,404);
 assert.equal((await post({invite:"invalid",quality:"desktop"})).status,403);
 assert.equal(calls,0);
 for(const invite of [invites[0],invites[1]]){
  const r=await post({invite,quality:"desktop"});assert.equal(r.status,200);assert.match(r.headers.get("cache-control"),/no-store/);assert.deepEqual(Buffer.from(await r.arrayBuffer()),bytes);
 }
 assert.equal(calls,1);
 assert.equal((await post({invite:invites[2],quality:"bogus"})).status,400);
});
test("mismatched model never returned",async()=>{const s=createPrivateSaphira({invites,config,manifest:{desktop:{...meta,sha256:"0".repeat(64)}},fetcher:async()=>new Response(bytes)});await assert.rejects(s.load({invite:invites[0],quality:"desktop"}),{status:503});});
test("non-authorized invitation slots are rejected",()=>{const s=createPrivateSaphira({invites,config:{...config,slots:[1]}});assert.equal(s.authorize(invites[0]),0);assert.throws(()=>s.authorize(invites[1]),{status:403});});

test("Pages CORS grants no anonymous model or multiplayer access",async t=>{const privateSaphira=createPrivateSaphira({invites,config,manifest:{desktop:meta,mobile:meta},fetcher:async()=>new Response(bytes)});const api=createApi({invites,origins:["http://localhost:8787"],privateSaphira});await new Promise(r=>api.listen(0,"127.0.0.1",r));t.after(()=>new Promise(r=>api.close(r)));const base="http://127.0.0.1:"+api.address().port,origin="https://eitaluis.github.io";const health=await fetch(base+"/health",{headers:{Origin:origin}});assert.equal(health.status,200);assert.equal(health.headers.get("access-control-allow-origin"),origin);const pre=await fetch(base+"/api/private-assets/saphira",{method:"OPTIONS",headers:{Origin:origin,"Access-Control-Request-Method":"POST","Access-Control-Request-Headers":"content-type"}});assert.equal(pre.status,204);assert.equal(pre.headers.get("access-control-allow-origin"),origin);const post=(path,invite,from=origin)=>fetch(base+path,{method:"POST",headers:{Origin:from,"Content-Type":"application/json"},body:JSON.stringify({invite,quality:"desktop"})});assert.equal((await post("/api/private-assets/saphira","invalid")).status,403);assert.equal((await post("/api/private-assets/saphira",invites[0],"https://untrusted.example")).status,403);assert.equal((await post("/api/join",invites[0])).status,403);const ok=await post("/api/private-assets/saphira",invites[0]);assert.equal(ok.status,200);assert.equal(ok.headers.get("access-control-allow-origin"),origin);assert.deepEqual(Buffer.from(await ok.arrayBuffer()),bytes);});

test("short passwords authorize the same protected model and preserve slot restrictions",async()=>{const values=["Qa8-test","Hb9-test","Nc7-test"];const s=createPrivateSaphira({invites:values,config:{...config,slots:[1]},manifest:{desktop:meta,mobile:meta},fetcher:async()=>new Response(bytes)});assert.deepEqual(await s.load({invite:values[0],quality:"desktop"}),bytes);assert.throws(()=>s.authorize(values[1]),{status:403});assert.throws(()=>s.authorize("bad"),{status:403});});

test("native variant is explicit and fail-closed; V18 uses one exact file on both qualities",()=>{
 const env={ELEA_SAPHIRA_PRIVATE_ENABLED:"1",ELEA_SAPHIRA_PRIVATE_REPO:"owner/private-assets",ELEA_SAPHIRA_PRIVATE_REF:"a".repeat(40),ELEA_SAPHIRA_PRIVATE_TOKEN:"test",ELEA_SAPHIRA_ALLOWED_SLOTS:"1,2,3"};
 assert.equal(privateAssetConfig(env).version,"H12");assert.equal(privateAssetConfig({...env,ELEA_SAPHIRA_VARIANT:"V18"}).version,"V18");assert.equal(privateAssetConfig({...env,ELEA_SAPHIRA_VARIANT:"V19"}),null);
 assert.equal(createPrivateSaphira({invites,config}).version,"H12");assert.equal(createPrivateSaphira({invites,config:{...config,version:"V18"}}).version,"V18");assert.equal(SAPHIRA_V18.desktop,SAPHIRA_V18.mobile);assert.notEqual(SAPHIRA_V18.desktop.sha256,SAPHIRA_H12.desktop.sha256);
});


test("V24 remains explicit, separately pinned, authorized and fails closed",async()=>{
 const calls=[];const fetcher=async url=>{calls.push(url);return new Response(bytes);};const manifest={desktop:meta,mobile:meta};
 const off=createPrivateSaphira({invites,config,manifest,fetcher});await assert.rejects(off.load({invite:invites[0],quality:"desktop",variant:"V24"}),{status:404});assert.equal(calls.length,0);
 const candidateRef="b".repeat(40);const s=createPrivateSaphira({invites,config:{...config,slots:[1],candidateRef},manifest,fetcher});assert.equal(s.version,"H12");assert.equal(s.candidateV24,true);assert.equal(SAPHIRA_V24.desktop,SAPHIRA_V24.mobile);
 await assert.rejects(s.load({invite:invites[1],quality:"mobile",variant:"V24"}),{status:403});assert.equal(calls.length,0);
 await assert.rejects(s.load({invite:invites[0],quality:"desktop",variant:"other"}),{status:400});assert.equal(calls.length,0);
 await assert.rejects(s.load({invite:invites[0],quality:"desktop",variant:"V24"}),{status:503});assert.match(calls[0],new RegExp("Saphira_V24_neck_mount_QA.glb\\?ref="+candidateRef));
 assert.deepEqual(await s.load({invite:invites[0],quality:"desktop"}),bytes);assert.match(calls[1],new RegExp("fixture.glb\\?ref="+config.ref));
});


test("configured V24 pin becomes the standard authorized model and uses the same exact file in both modes/qualities",async()=>{
 const candidateRef="b".repeat(40),env={ELEA_SAPHIRA_PRIVATE_ENABLED:"1",ELEA_SAPHIRA_PRIVATE_REPO:"owner/private-assets",ELEA_SAPHIRA_PRIVATE_REF:"a".repeat(40),ELEA_SAPHIRA_PRIVATE_TOKEN:"test",ELEA_SAPHIRA_ALLOWED_SLOTS:"1",ELEA_SAPHIRA_VARIANT:"H12",ELEA_SAPHIRA_V24_REF:candidateRef};
 const c=privateAssetConfig(env);assert.equal(c.version,"V24");assert.equal(c.candidateRef,candidateRef);
 assert.equal(privateAssetConfig({...env,ELEA_SAPHIRA_VARIANT:"V24",ELEA_SAPHIRA_V24_REF:""}),null);
 const calls=[];const s=createPrivateSaphira({invites,config:c,fetcher:async url=>{calls.push(url);return new Response(bytes);}});assert.equal(s.version,"V24");
 await assert.rejects(s.load({invite:invites[1],quality:"desktop"}),{status:403});assert.equal(calls.length,0);
 for(const quality of ["desktop","mobile"])await assert.rejects(s.load({invite:invites[0],quality}),{status:503});
 assert.equal(calls.length,2);for(const url of calls)assert.match(url,new RegExp("Saphira_V24_neck_mount_QA.glb\\?ref="+candidateRef));
 assert.equal(createPrivateSaphira({invites,config:{...config,version:"V24"}}),null);
});
