import test from "node:test";
import assert from "node:assert/strict";
import {privateGameRedirect,privateGameExpected,companionAccess,PRIVATE_ORIGIN} from "../src/core/private-game-entry.mjs";
test("normal Pages opens private game and keeps region; public/QA previews remain explicit",()=>{
 assert.equal(privateGameRedirect("https://eitaluis.github.io/ELEA/?region=du-weldenvarden-west"),PRIVATE_ORIGIN+"/?region=du-weldenvarden-west");
 assert.equal(privateGameRedirect("https://eitaluis.github.io/ELEA/?publicPreview=1"),null);
 assert.equal(privateGameRedirect("https://eitaluis.github.io/ELEA/?saphiraPreview=1"),null);
 assert.equal(privateGameRedirect(PRIVATE_ORIGIN+"/"),null);
 assert.equal(privateGameExpected(PRIVATE_ORIGIN+"/?region=du-weldenvarden-west"),true);
});
test("private solo forest access does not require multiplayer",()=>{
 const serverStatus={protocol:1,privateSaphira:true};
 assert.deepEqual(companionAccess({serverStatus}),{online:true,privateSaphira:true});
 assert.deepEqual(companionAccess({eastPreview:true,serverStatus}),{online:false,privateSaphira:true});
 assert.deepEqual(companionAccess({interiorPreview:true,serverStatus}),{online:false,privateSaphira:false});
 assert.deepEqual(companionAccess({serverStatus:null}),{online:false,privateSaphira:false});
});
