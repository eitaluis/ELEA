import test from "node:test";
import assert from "node:assert/strict";
import {LOCAL_MAGIC,LOCAL_PACK_BYTES,LOCAL_REVIEW_SPECIES,validateHostedRelease,splitHostedReviewPack,verifyHostedReviewPack} from "../src/regions/palancar/west-encounters/hosted-format.mjs";
import {prepareEncounterRoster} from "../src/regions/palancar/west-encounters/contract.mjs";
import {buildWestEncounterLayout} from "../src/regions/palancar/west-encounters/layout.mjs";
test("disabled or insufficient public release fails closed",()=>{
 assert.equal(validateHostedRelease({enabled:false}),null);
 const fixture={enabled:true,status:"READY",format:LOCAL_MAGIC,species:LOCAL_REVIEW_SPECIES};
 assert.throws(()=>validateHostedRelease(fixture));
 const release=validateHostedRelease({...fixture,species:fixture.species.map(s=>({...s,visualApproved:true,rightsCleared:true,rightsEvidence:"TEST FIXTURE ONLY",credit:"fixture"}))});
 const layout=buildWestEncounterLayout({heightAt:()=>0,walkable:()=>true,woodland:()=>true});
 const verifiedSpecies=new Set(release.species.map(s=>s.id));
 assert.equal(prepareEncounterRoster({pack:release,layout,verifiedSpecies,authorization:{publicReleaseVerified:true}}).length,12);
 assert.equal(prepareEncounterRoster({pack:release,layout,verifiedSpecies,authorization:{}}).length,0);
});
test("hosted pack framing and tampering",async()=>{
 const b=new ArrayBuffer(LOCAL_PACK_BYTES);new Uint8Array(b).set(new TextEncoder().encode(LOCAL_MAGIC));
 assert.equal(splitHostedReviewPack(b).length,6);
 assert.throws(()=>splitHostedReviewPack(b.slice(0,-1)));
 await assert.rejects(()=>verifyHostedReviewPack(b),/Integridade/);
});
