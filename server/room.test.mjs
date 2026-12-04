import test from "node:test";
import assert from "node:assert/strict";
import {createRoom,validateInvites,sanitizeState} from "./room.mjs";
import {createApi} from "./index.mjs";
const invites=["a".repeat(43),"b".repeat(43),"c".repeat(43)];
const join=(room,i,character)=>room.join({invite:invites[i],character,protocol:1});
const state={scene:"palancar",rider:{position:[1,2,3],yaw:0},dragon:{position:[4,5,6],yaw:0}};
test("private room, exclusive rider and invite, no credential leaks",()=>{
  let time=0;const room=createRoom({invites,now:()=>time,ttl:1000});
  assert.throws(()=>room.join({invite:"invalid",character:"eragon",protocol:1}),{status:403});
  const a=join(room,0,"eragon");
  assert.throws(()=>join(room,0,"arya"),{status:409});
  assert.throws(()=>join(room,1,"eragon"),{status:409});
  const b=join(room,1,"arya"),c=join(room,2,"murtagh");
  assert.equal(room.snapshot().players.length,3);
  assert.throws(()=>room.sync("wrong",{seq:0,state}),{status:401});
  const result=room.sync(a.token,{seq:0,state});
  assert.equal(result.players.find(p=>p.id===a.id).state.rider.position[0],1);
  assert.ok(!JSON.stringify(result).includes(a.token));
  assert.throws(()=>room.sync(a.token,{seq:0,state}),{status:409});
  time=100;assert.throws(()=>room.sync(a.token,{seq:1,state:{...state,rider:{position:[Infinity,0,0],yaw:0}}}),{status:400});
  room.sync(a.token,{seq:1,state});
  room.leave(b.token);assert.equal(room.snapshot().players.length,2);
  join(room,1,"arya");time=1200;assert.equal(room.snapshot().players.length,0);
  assert.throws(()=>room.sync(c.token,{seq:1,state}),{status:401});
});
test("HTTP auth, CORS, three clients and shared transforms",async t=>{
  const api=createApi({invites,origins:["https://example.test"]});
  await new Promise(resolve=>api.listen(0,"127.0.0.1",resolve));
  t.after(()=>new Promise(resolve=>api.close(resolve)));
  const url="http://127.0.0.1:"+api.address().port;
  const post=async(path,body,token,origin="https://example.test")=>{
    const headers={"Content-Type":"application/json",Origin:origin};
    if(token)headers.Authorization="Bearer "+token;
    const res=await fetch(url+path,{method:"POST",headers,body:JSON.stringify(body)});
    return {status:res.status,body:await res.json()};
  };
  assert.equal((await post("/api/join",{invite:invites[0],character:"eragon",protocol:1},null,"https://other.test")).status,403);
  assert.equal((await post("/api/sync",{seq:0,state})).status,401);
  const [a,b,c]=await Promise.all(["eragon","arya","murtagh"].map((character,i)=>post("/api/join",{invite:invites[i],character,protocol:1})));
  for(const r of [a,b,c])assert.equal(r.status,200);
  await post("/api/sync",{seq:0,state},a.body.token);
  const response=await post("/api/sync",{seq:0,state},b.body.token);
  assert.equal(response.body.players.length,3);
  assert.deepEqual(response.body.players.find(p=>p.id===a.body.id).state,state);
  assert.equal((await post("/api/leave",{},c.body.token)).status,200);
});

test("doors stay open and late joiners see them",()=>{
  const room=createRoom({invites});const a=join(room,0,"eragon");
  room.sync(a.token,{seq:0,state,doors:["horst-door"]});
  const b=join(room,1,"arya");assert.deepEqual(b.doors,["horst-door"]);
  room.sync(b.token,{seq:0,state,doors:["horst-door"]});assert.equal(room.snapshot().doors.length,1);
});
test("static frontend excludes server and dotfiles",async t=>{
  const api=createApi({invites,origins:["http://localhost:8787"]});
  await new Promise(resolve=>api.listen(0,"127.0.0.1",resolve));
  t.after(()=>new Promise(resolve=>api.close(resolve)));
  const url="http://127.0.0.1:"+api.address().port;
  const index=await fetch(url+"/");assert.equal(index.status,200);assert.match(await index.text(),/id="start-button"/);
  const mod=await fetch(url+"/src/multiplayer/characters.mjs");assert.equal(mod.status,200);assert.match(mod.headers.get("content-type"),/javascript/);
  for(const path of ["/server/.env","/server/room.mjs","/.git/config","/src/%2e%2e/server/.env"])assert.equal((await fetch(url+path)).status,404);
});

test("host-generated base64 invites are accepted",()=>{
 const values=["A".repeat(42)+"+/","B".repeat(43)+"=","C".repeat(43)+"="];
 const room=createRoom({invites:values});assert.equal(room.join({invite:values[0],character:"eragon",protocol:1}).character,"eragon");
});

test("short private passwords and legacy codes share the same validation",()=>{const values=["Qa8-test","Hb9-test","Nc7-test"];assert.equal(createRoom({invites:values}).join({invite:values[0],character:"eragon",protocol:1}).character,"eragon");for(const bad of [["short",values[1],values[2]],[values[0],values[0],values[2]],[values[0],values[1],"white space"],[values[0],values[1]]])assert.throws(()=>validateInvites(bad));});
test("five wrong passwords trigger shared join and asset cooldown",async t=>{const values=["Qa8-test","Hb9-test","Nc7-test"];const api=createApi({invites:values,origins:["http://localhost:8787"]});await new Promise(r=>api.listen(0,"127.0.0.1",r));t.after(()=>new Promise(r=>api.close(r)));const base="http://127.0.0.1:"+api.address().port;const post=(path,invite)=>fetch(base+path,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({invite,character:"eragon",protocol:1,quality:"desktop"})});for(let i=0;i<5;i++)assert.equal((await post("/api/join","wrongpass")).status,403);const blocked=await post("/api/private-assets/saphira",values[0]);assert.equal(blocked.status,429);assert.ok(Number(blocked.headers.get("retry-after"))>0);assert.equal((await post("/api/join",values[0])).status,429);});

test("dragon animation state is optional, validated and visible to other clients",()=>{const room=createRoom({invites});const a=join(room,0,"eragon");const b=join(room,1,"arya");const flying={...state,dragon:{...state.dragon,animation:"fly"}};room.sync(a.token,{seq:0,state:flying});assert.equal(room.sync(b.token,{seq:0,state}).players.find(p=>p.id===a.id).state.dragon.animation,"fly");assert.throws(()=>sanitizeState({...state,dragon:{...state.dragon,animation:"unknown"}}),{status:400});assert.deepEqual(sanitizeState(state),state);});

test("regional sessions isolate peers, doors and Palancar encounters",()=>{const calls=[];const room=createRoom({invites,now:()=>100,encounterSimulation:{advance(players){calls.push(players.map(p=>p.character));return [];}}});const a=join(room,0,"eragon");const forest="du-weldenvarden-west";const b=room.join({invite:invites[1],character:"arya",protocol:1,region:forest});const c=room.join({invite:invites[2],character:"murtagh",protocol:1,region:forest});const f={...state,scene:forest};assert.equal(b.players.length,1);assert.equal(c.players.length,2);assert.throws(()=>room.sync(b.token,{seq:0,state}),{status:409});const bs=room.sync(b.token,{seq:0,state:f,doors:["forest-door"]});assert.deepEqual(bs.players.map(p=>p.character),["arya","murtagh"]);assert.deepEqual(bs.doors,["forest-door"]);assert.equal(bs.encounters,undefined);const as=room.sync(a.token,{seq:0,state,doors:["palancar-door"]});assert.deepEqual(as.players.map(p=>p.character),["eragon"]);assert.deepEqual(as.doors,["palancar-door"]);assert.deepEqual(calls.at(-1),["eragon"]);assert.throws(()=>sanitizeState({...state,scene:"east-link-qa"}),{status:400});room.leave(b.token);assert.throws(()=>room.join({invite:invites[1],character:"arya",protocol:1,region:"east-link-qa"}),{status:400});assert.equal(room.join({invite:invites[1],character:"arya",protocol:1,region:"palancar"}).players.length,2);});

test("experimental mounted flag is optional, bounded and Eragon-only",()=>{
 const mounted={...state,rider:{position:[4,13,6],yaw:0,mounted:true},dragon:{position:[4,5,6],yaw:0,animation:"fly"}};
 assert.equal(sanitizeState(mounted).rider.mounted,true);
 assert.throws(()=>sanitizeState({...mounted,rider:{...mounted.rider,mounted:"true"}}),{status:400});
 assert.throws(()=>sanitizeState({...mounted,rider:{...mounted.rider,position:[100,13,6]}}),{status:400});
 assert.throws(()=>sanitizeState({...mounted,rider:{...mounted.rider,position:[4,50,6]}}),{status:400});
 let time=0;const room=createRoom({invites,now:()=>time}),a=join(room,0,"eragon"),b=join(room,1,"arya");
 room.sync(a.token,{seq:0,state:mounted});assert.equal(room.sync(b.token,{seq:0,state}).players.find(p=>p.id===a.id).state.rider.mounted,true);
 time=100;assert.throws(()=>room.sync(b.token,{seq:1,state:mounted}),{status:400});
});


test("V24 private room rejects stale actor version and blocks uncalibrated mount/flight while sharing idle transforms",()=>{
 const room=createRoom({invites,saphiraVersion:"V24",now:()=>100});
 assert.throws(()=>join(room,0,"eragon"),{status:409});
 const a=room.join({invite:invites[0],character:"eragon",protocol:1,saphiraVersion:"V24"}),b=room.join({invite:invites[1],character:"arya",protocol:1,saphiraVersion:"V24"});
 assert.throws(()=>room.sync(a.token,{seq:0,state:{...state,dragon:{...state.dragon,animation:"fly"}}}),{status:400});
 assert.throws(()=>room.sync(a.token,{seq:0,state:{...state,rider:{position:[4,13,6],yaw:0,mounted:true}}}),{status:400});
 const idle={...state,dragon:{...state.dragon,animation:"idle"}};room.sync(a.token,{seq:0,state:idle});
 assert.deepEqual(room.sync(b.token,{seq:0,state}).players.find(p=>p.id===a.id).state,idle);
});
