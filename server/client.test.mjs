import test from "node:test";
import assert from "node:assert/strict";
import {PrivateSession} from "../src/multiplayer/client.mjs";
import {createApi} from "./index.mjs";
test("three independent clients join, exchange and leave",async t=>{
  const invites=["a".repeat(43),"b".repeat(43),"c".repeat(43)];
  const api=createApi({invites,origins:["http://localhost:8787"]});
  await new Promise(r=>api.listen(0,"127.0.0.1",r));
  const base="http://127.0.0.1:"+api.address().port;
  let latest=[];const clients=invites.map((_,i)=>new PrivateSession({base,onSnapshot:s=>latest[i]=s}));
  t.after(async()=>{await Promise.all(clients.map(c=>c.close()));await new Promise(r=>api.close(r));});
  await Promise.all(clients.map((c,i)=>c.join(invites[i],["eragon","arya","murtagh"][i])));
  clients[0].openDoor("door-a");
  clients.forEach((c,i)=>c.start(()=>({scene:"palancar",rider:{position:[i,1,2],yaw:0},dragon:{position:[i,3,4],yaw:0}})));
  const deadline=Date.now()+4000;
  while(Date.now()<deadline&&!latest.every(s=>s?.players?.length===3&&s.players.every(p=>p.state)&&s.doors.includes("door-a")))await new Promise(r=>setTimeout(r,50));
  assert.equal(latest.length,3);
  for(const s of latest){assert.equal(s.players.length,3);assert.ok(s.players.every(p=>p.state));assert.deepEqual(s.doors,["door-a"]);}
  await clients[2].close();
  const end=Date.now()+2000;while(Date.now()<end&&latest[0].players.length!==2)await new Promise(r=>setTimeout(r,50));
  assert.equal(latest[0].players.length,2);
});

test("client joins the forest with regional state and does not receive Palancar peers",async t=>{const invites=["a".repeat(43),"b".repeat(43),"c".repeat(43)];const api=createApi({invites,origins:["http://localhost:8787"]});await new Promise(r=>api.listen(0,"127.0.0.1",r));const base="http://127.0.0.1:"+api.address().port;const a=new PrivateSession({base}),b=new PrivateSession({base});t.after(async()=>{await Promise.all([a.close(),b.close()]);await new Promise(r=>api.close(r));});await a.join(invites[0],"eragon");const forest="du-weldenvarden-west";const joined=await b.join(invites[1],"arya",forest);assert.deepEqual(joined.players.map(p=>p.character),["arya"]);const state={scene:forest,rider:{position:[1,2,3],yaw:0},dragon:{position:[4,5,6],yaw:0}};const snap=await b.request("/api/sync",{seq:0,state,doors:["test-forest"]});assert.deepEqual(snap.doors,["test-forest"]);assert.deepEqual(snap.players.map(p=>p.character),["arya"]);assert.equal(snap.players[0].state.scene,forest);});


test("private client sends the loaded actor version in the join handshake",async()=>{
 let body;const c=new PrivateSession({base:"https://example.test",fetcher:async(_,options)=>{body=JSON.parse(options.body);return new Response(JSON.stringify({token:"test",id:"test",players:[]}));}});
 await c.join("test-invite","eragon","palancar","V24");assert.equal(body.saphiraVersion,"V24");assert.equal(body.protocol,1);
});
