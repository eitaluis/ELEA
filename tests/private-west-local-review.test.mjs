import test from "node:test";
import assert from "node:assert/strict";
import {LOCAL_REVIEW_SPECIES,LOCAL_PACK_BYTES,LOCAL_MAGIC,localReviewAllowed,splitLocalReviewPack,verifyLocalReviewPack} from "../src/regions/palancar/west-encounters/local-review-format.mjs";
import {prepareLocalReviewRoster,prepareEncounterRoster} from "../src/regions/palancar/west-encounters/contract.mjs";
import {buildWestEncounterLayout} from "../src/regions/palancar/west-encounters/layout.mjs";
test("opt-in local review requires solo and does not relax hosted release gate",()=>{
 const allowed={requested:true,solo:true,online:false,regionReady:true};
 assert.equal(localReviewAllowed(allowed),true);
 for(const k of ["requested","solo","regionReady"])assert.equal(localReviewAllowed({...allowed,[k]:false}),false);
 assert.equal(localReviewAllowed({...allowed,online:true}),false);
 const layout=buildWestEncounterLayout({heightAt:()=>0,walkable:()=>true,woodland:()=>true});
 const verifiedSpecies=new Set(LOCAL_REVIEW_SPECIES.map(s=>s.id));
 const roster=prepareLocalReviewRoster({layout,verifiedSpecies,localOnly:true});
 assert.equal(roster.length,12);assert.ok(roster.every(r=>r.reviewOnly&&!r.shortFlight&&!r.capabilities.captureEnabled));
 assert.equal(prepareLocalReviewRoster({layout,verifiedSpecies}).length,0);
 assert.equal(prepareEncounterRoster({layout,verifiedSpecies,authorization:{privateSession:true,authorizedByServer:true},pack:{enabled:true,status:"READY",species:LOCAL_REVIEW_SPECIES}}).length,0);
});
test("exact local pack framing, truncation and tampering",async()=>{
 const b=new ArrayBuffer(LOCAL_PACK_BYTES);new Uint8Array(b).set(new TextEncoder().encode(LOCAL_MAGIC));
 const parts=splitLocalReviewPack(b);assert.equal(parts.length,6);
 assert.equal(parts.reduce((n,p)=>n+p.bytes.byteLength,8),LOCAL_PACK_BYTES);
 assert.throws(()=>splitLocalReviewPack(b.slice(0,-1)));
 await assert.rejects(()=>verifyLocalReviewPack(b),/Integridade/);
});
