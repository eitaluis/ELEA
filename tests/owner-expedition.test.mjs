import assert from "node:assert/strict";
import {test} from "node:test";
import {ownerExpeditionRequested,verifyOwnerExpedition,ownerExpeditionAuthorized,ownerExpeditionInvite,clearOwnerExpeditionInvite} from "../src/core/owner-expedition.mjs";
import {activeRegion} from "../src/core/region-preview.mjs";
const base="https://elea-private-pilot-uom8.onrender.com/",owner=base+"?mode=solo&ownerExpedition=1",fixture="LocalFixture_0123";
test("only explicit same-host solo request can offer owner expedition; no front-end flag grants authority",async()=>{
 for(const href of [base,base+"?mode=solo",base+"?mode=online&ownerExpedition=1","https://eitaluis.github.io/ELEA/?mode=solo&ownerExpedition=1",owner+"&publicPreview=1",owner+"&region=du-weldenvarden-west",owner+"&flightPilot=1",owner+"&drogon=0"])assert.equal(ownerExpeditionRequested(href),false,href);
 assert.ok(ownerExpeditionRequested(owner));
 assert.equal(ownerExpeditionAuthorized(),false);
 assert.equal(activeRegion(new URL(owner).search,{mountedEastQA:ownerExpeditionAuthorized()}).id,"palancar");
 let called=false;
 const malformed=await verifyOwnerExpedition(owner,"bad",{fetcher:()=>{called=true;}});assert.equal(malformed.ok,false);assert.equal(called,false);
 for(const denied of [new Response('{"ownerExpedition":false}',{status:200}),new Response('',{status:404})]){
  assert.equal((await verifyOwnerExpedition(owner,fixture,{fetcher:async()=>denied})).ok,false);
  assert.equal(ownerExpeditionAuthorized(),false);assert.equal(ownerExpeditionInvite(),"");
 }
 assert.deepEqual(await verifyOwnerExpedition(owner,fixture,{fetcher:async(url,opts)=>{
  assert.equal(url,"/api/private-assets/drogon");assert.equal(opts.mode,"same-origin");assert.equal(opts.cache,"no-store");assert.equal(opts.credentials,"omit");assert.equal(opts.redirect,"error");
  assert.deepEqual(JSON.parse(opts.body),{mode:"solo",part:"expedition",invite:fixture});
  return new Response('{"ownerExpedition":true}');
 }}),{ok:true});
 assert.ok(ownerExpeditionAuthorized());assert.equal(ownerExpeditionInvite(),fixture);
 assert.equal(activeRegion(new URL(owner).search,{mountedEastQA:ownerExpeditionAuthorized()}).id,"east-link-qa");
 clearOwnerExpeditionInvite();assert.equal(ownerExpeditionInvite(),"");
});
