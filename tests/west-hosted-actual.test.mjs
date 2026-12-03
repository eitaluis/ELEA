import test from "node:test";
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {createHash} from "node:crypto";
import {createHostedEncounters} from "../server/hosted-encounters.mjs";
import {createApi} from "../server/index.mjs";
import {PROTOCOL,RIDERS} from "../src/multiplayer/characters.mjs";
test("uploaded real pack, room roster, all six binary downloads",async()=>{
 const manifest=JSON.parse(await readFile(new URL("../data/west-encounters/release.json",import.meta.url),"utf8"));
 const bytes=await readFile(new URL("../data/west-encounters/pack.bin",import.meta.url));
 assert.equal(createHash("sha256").update(bytes).digest("hex"),manifest.packSha256);
 const service=await createHostedEncounters(),pack=service.list();
 assert.equal(pack.layout.validated,true);assert.equal(pack.layout.slots.length,12);assert.equal(pack.species.length,6);
 const invites=["A".repeat(40),"B".repeat(40),"C".repeat(40)];
 const server=createApi({invites,origins:["http://127.0.0.1"],privateEncounters:service});
 await new Promise(resolve=>server.listen(0,"127.0.0.1",resolve));
 const base="http://127.0.0.1:"+server.address().port;
 const post=(p,body,key)=>fetch(base+p,{method:"POST",headers:{"Content-Type":"application/json",...(key?{Authorization:"Bearer "+key}:{})},body:JSON.stringify(body)});
 try{
  assert.equal((await post("/api/private-encounters/list",{})).status,401);
  const join=await post("/api/join",{invite:invites[0],character:RIDERS[0].id,protocol:PROTOCOL});
  assert.equal(join.status,200);const session=await join.json();assert.equal(session.encounters.length,12);
  for(const species of pack.species){
   const result=await post("/api/private-encounters/model",{id:species.id},session.token);
   assert.equal(result.status,200);const b=Buffer.from(await result.arrayBuffer());
   assert.equal(createHash("sha256").update(b).digest("hex"),species.sha256);
  }
 }finally{server.closeAllConnections();await new Promise(resolve=>server.close(resolve));}
});
