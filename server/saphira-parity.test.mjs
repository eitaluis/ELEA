import test from "node:test";
import assert from "node:assert/strict";
import {privateSoloEntryURL,privateGameRedirect,privateGameExpected,privateSoloRequested,privateV6SoloPilot,entryChoice,publicSoloPreview,publicSaphiraRequested,companionAccess,PRIVATE_ORIGIN} from "../src/core/private-game-entry.mjs";
import {previewURL,FOREST} from "../src/core/region-preview.mjs";
test("Pages defaults to public solo without redirect",()=>{
 const base="https://eitaluis.github.io/ELEA/";
 for(const q of ["","?region=du-weldenvarden-west","?publicPreview=1","?render=direct","?mode=solo"]){assert.equal(privateGameRedirect(base+q),null);assert.equal(publicSoloPreview(base+q),true);assert.equal(privateGameExpected(base+q),false);}
 assert.equal(privateGameExpected(PRIVATE_ORIGIN+"/"),true);
 assert.equal(privateGameExpected(PRIVATE_ORIGIN+"/?publicPreview=1"),false);
 assert.equal(privateSoloRequested(PRIVATE_ORIGIN+"/?mode=solo"),true);
 assert.equal(privateSoloRequested(base+"?mode=solo"),false);
 assert.equal(privateSoloRequested(PRIVATE_ORIGIN+"/"),false);
});
test("private solo H12 is independent of multiplayer",()=>{
 const serverStatus={protocol:1,privateSaphira:true};
 assert.deepEqual(companionAccess({serverStatus}),{online:true,privateSaphira:true});
 assert.deepEqual(companionAccess({privateSolo:true,serverStatus}),{online:false,privateSaphira:true});
 assert.deepEqual(companionAccess({privateSolo:true,eastPreview:true,serverStatus}),{online:false,privateSaphira:true});
 assert.deepEqual(companionAccess({eastPreview:true,serverStatus}),{online:false,privateSaphira:true});
 assert.deepEqual(companionAccess({publicSolo:true,serverStatus}),{online:false,privateSaphira:false});
 assert.deepEqual(companionAccess({interiorPreview:true,serverStatus}),{online:false,privateSaphira:false});
 assert.deepEqual(companionAccess({privateSolo:true,serverStatus:null}),{online:false,privateSaphira:false});
 assert.deepEqual(companionAccess({privateSolo:true,serverStatus:{protocol:1,privateSaphira:false}}),{online:false,privateSaphira:false});
});
test("private solo remains solo across regions without retaining secrets",()=>{
 const next=new URL(previewURL(PRIVATE_ORIGIN+"/?mode=solo&invite=not-a-real-code",FOREST));
 assert.equal(next.origin,PRIVATE_ORIGIN);assert.equal(next.searchParams.get("mode"),"solo");
 assert.equal(next.searchParams.get("region"),FOREST);assert.equal(next.searchParams.has("invite"),false);
 assert.equal(privateSoloRequested(next.href),true);
});

test("all Pages paths remain invite-free; private authorization cannot leak into public solo",()=>{const base="https://eitaluis.github.io/ELEA/";for(const q of ["","?region=du-weldenvarden-west","?gpu=safe","?render=direct","?mode=online","?publicPreview=1","?interiorPreview=1","?saphiraPreview=1"]){assert(!publicSaphiraRequested(base+q));assert.equal(privateGameRedirect(base+q),null);}const serverStatus={protocol:1,privateSaphira:true};assert.deepEqual(companionAccess({publicSolo:true,publicSaphira:true,serverStatus}),{online:false,privateSaphira:false});assert.deepEqual(companionAccess({publicSolo:true,serverStatus:null}),{online:false,privateSaphira:false});assert(!publicSaphiraRequested(previewURL(base,FOREST)));});

test("explicit private solo link preserves forest and strips QA or secrets",()=>{
 const base="https://eitaluis.github.io/ELEA/";
 assert.equal(privateSoloEntryURL(base),PRIVATE_ORIGIN+"/?mode=solo");
 assert.equal(privateSoloEntryURL(base+"?region=du-weldenvarden-west&invite=secret"),PRIVATE_ORIGIN+"/?mode=solo&region=du-weldenvarden-west");
 for(const q of ["?saphiraPreview=1","?interiorPreview=1","?eastLinkQA=1"])assert.equal(privateSoloEntryURL(base+q),null);
 assert.equal(privateSoloEntryURL(PRIVATE_ORIGIN+"/"),null);
 assert.equal(privateGameRedirect(base),null);
});

test("forest multiplayer only enabled when the current host advertises it",()=>{const serverStatus={protocol:1,privateSaphira:true,multiplayerRegions:["palancar","du-weldenvarden-west"]};assert.deepEqual(companionAccess({eastPreview:true,serverStatus}),{online:true,privateSaphira:true});assert.deepEqual(companionAccess({eastPreview:true,privateSolo:true,serverStatus}),{online:false,privateSaphira:true});assert.deepEqual(companionAccess({eastPreview:true,publicSolo:true,serverStatus}),{online:false,privateSaphira:false});});


test("explicit V24 link is opt-in and never carries authorization",()=>{
 const base="https://eitaluis.github.io/ELEA/";
 assert.equal(privateSoloEntryURL(base,"V24"),PRIVATE_ORIGIN+"/?mode=solo&saphira=V24");
 const u=new URL(privateSoloEntryURL(base+"?region=du-weldenvarden-west&invite=secret","V24"));
 assert.equal(u.searchParams.get("region"),"du-weldenvarden-west");assert.equal(u.searchParams.get("saphira"),"V24");assert.equal(u.searchParams.has("invite"),false);
 for(const q of ["?saphiraPreview=1","?interiorPreview=1","?eastLinkQA=1"])assert.equal(privateSoloEntryURL(base+q,"V24"),null);
 assert.equal(privateSoloEntryURL(PRIVATE_ORIGIN+"/","V24"),null);
 assert.equal(privateSoloEntryURL(base,"V18"),PRIVATE_ORIGIN+"/?mode=solo");
 assert.equal(privateGameRedirect(base),null);
});

test("V6 experimental pilot accepts both authorized private solo entry paths but never online/public/QA",()=>{
 const solo={character:"eragon",online:false},online={character:"eragon",online:true};
 assert.equal(privateV6SoloPilot(PRIVATE_ORIGIN+"/",solo),true);
 assert.equal(privateV6SoloPilot(PRIVATE_ORIGIN+"/?mode=solo",entryChoice(PRIVATE_ORIGIN+"/?mode=solo",online)),true);
 assert.equal(privateV6SoloPilot(PRIVATE_ORIGIN+"/?region=du-weldenvarden-west",solo),true);
 assert.equal(privateV6SoloPilot(PRIVATE_ORIGIN+"/",online),false);
 assert.equal(privateV6SoloPilot(PRIVATE_ORIGIN+"/",{character:"arya",online:false}),false);
 assert.equal(privateV6SoloPilot(PRIVATE_ORIGIN+"/",{character:"eragon"}),false);
 for(const q of ["?publicPreview=1","?interiorPreview=1","?saphiraPreview=1","?eastLinkQA=1","?mode=solo&saphira=V24"])assert.equal(privateV6SoloPilot(PRIVATE_ORIGIN+"/"+q,solo),false);
 assert.equal(privateV6SoloPilot("https://eitaluis.github.io/ELEA/?mode=solo",solo),false);
});

import {loadCurrentPrivateSaphira} from "../src/core/private-game-entry.mjs";
test("entry refreshes version and recovers one deployment conflict without retrying auth failures",async()=>{const versions=["BlackDragonV6","BlackDragonV7"],calls=[];const result=await loadCurrentPrivateSaphira({probe:async()=>({protocol:1,privateSaphira:true,saphiraVersion:versions.shift()}),load:async version=>{calls.push(version);if(version==="BlackDragonV6")throw Object.assign(Error("changed"),{status:409});return version;}});assert.equal(result,"BlackDragonV7");assert.deepEqual(calls,["BlackDragonV6","BlackDragonV7"]);let loads=0;await assert.rejects(loadCurrentPrivateSaphira({probe:async()=>({protocol:1,privateSaphira:true,saphiraVersion:"BlackDragonV7"}),load:async()=>{loads++;throw Object.assign(Error("unauthorized"),{status:403});}}),{status:403});assert.equal(loads,1);await assert.rejects(loadCurrentPrivateSaphira({probe:async()=>({protocol:1,privateSaphira:false}),load:async()=>{throw Error("must not load");}}),/indisponível/);});
test("explicit V24 QA remains pinned through refresh",async()=>{assert.equal(await loadCurrentPrivateSaphira({probe:async()=>({protocol:1,privateSaphira:true,saphiraVersion:"BlackDragonV7"}),explicitVersion:"V24",load:async v=>v}),"V24");});
