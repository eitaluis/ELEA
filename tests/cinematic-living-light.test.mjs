import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
const windUrl="data:text/javascript;base64,"+Buffer.from(fs.readFileSync("src/core/foliage-wind.mjs","utf8")).toString("base64");
const source=fs.readFileSync("src/core/living-light.js","utf8").replace(/\.\/foliage-wind\.mjs\?v=[\w-]+/,windUrl);
const {foliageCandidate,createLivingLight}=await import("data:text/javascript;base64,"+Buffer.from(source).toString("base64"));
test("only regional alpha-cutout PBR vegetation qualifies",()=>{
 const mat={isMeshStandardMaterial:true,map:{},alphaTest:.4,vertexColors:true,side:2};
 const leaf={isMesh:true,userData:{eleaFoliage:true}};
 assert(foliageCandidate(leaf,mat,"palancar"));
 assert(!foliageCandidate(leaf,{...mat,alphaTest:0},"palancar"));
 assert(!foliageCandidate({isMesh:true,name:"House"},mat,"palancar"));
 assert(foliageCandidate({isMesh:true},{...mat,userData:{eleaFoliage:true}},"du-weldenvarden-west"));
 assert(foliageCandidate(leaf,mat,"future-region"));
 assert(!foliageCandidate({isMesh:true},mat,"unknown"));
});
test("HDR preserved, classic bypass and indoor bounce restored",()=>{
 class V{constructor(){}}
 const T={Vector3:V},hemisphere={intensity:.5};
 const root={traverse(){}};
 const fx=createLivingLight(T,{}, {}, {},hemisphere);
 fx.configure(root,"palancar",{}, {status:"loaded-hdr-pmrem"});
 assert.equal(fx.snapshot().clouds,"existing-hdri-preserved");
 assert.equal(hemisphere.intensity,.55);
 fx.update(0,true);assert.equal(hemisphere.intensity,.5);
 fx.dispose();assert.equal(hemisphere.intensity,.5);
 const classic=createLivingLight(T,{}, {}, {},hemisphere,{search:"?render=classic"});
 classic.configure(root,"palancar");assert.equal(classic.snapshot().clouds,"classic-disabled");assert.equal(hemisphere.intensity,.5);
});
