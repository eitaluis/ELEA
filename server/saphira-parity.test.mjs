import test from "node:test";
import assert from "node:assert/strict";
import {privateGameRedirect,privateGameExpected,privateSoloRequested,publicSoloPreview,publicSaphiraRequested,companionAccess,PRIVATE_ORIGIN} from "../src/core/private-game-entry.mjs";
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

test("normal Pages uses authorized H12 without multiplayer; explicit QA remains isolated",()=>{const base="https://eitaluis.github.io/ELEA/";for(const q of ["","?region=du-weldenvarden-west","?gpu=safe","?render=direct"]){assert(publicSaphiraRequested(base+q));assert.equal(privateGameRedirect(base+q),null);}for(const q of ["?publicPreview=1","?interiorPreview=1","?saphiraPreview=1"])assert(!publicSaphiraRequested(base+q));assert(!publicSaphiraRequested(PRIVATE_ORIGIN+"/"));const serverStatus={protocol:1,privateSaphira:true};assert.deepEqual(companionAccess({publicSolo:true,publicSaphira:true,serverStatus}),{online:false,privateSaphira:true});assert.deepEqual(companionAccess({publicSolo:true,publicSaphira:true,serverStatus:null}),{online:false,privateSaphira:false});assert(publicSaphiraRequested(previewURL(base,FOREST)));});
