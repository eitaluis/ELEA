import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
const read=p=>fs.readFileSync(p,"utf8");
const p=read("src/core/render-pipeline.js"),w=read("src/regions/palancar/elea/modules/water.js");
test("atmosphere preserves bounded single-target pipeline",()=>{
 assert.equal((p.match(/new T.WebGLRenderTarget\(/g)||[]).length,1);
 assert(p.includes("meanAirDensity(eye.y,hit.y)"));
 assert(p.includes("min(fog,.58)"));
 assert(p.includes("uOutdoor>.5"));
 assert(p.includes("u.uSunDirection.value.copy(sunDir)"));
});
test("water enhancement preserves classic and cascade",()=>{
 assert(w.includes("if(!fall&&!classic)"));
 assert(w.includes("roughnessFactor=clamp"));
 assert(w.includes("+.42*foam"));
 assert(w.includes("igualda-freefall-v7"));
 assert(w.includes("anora-natural-flow-v5"));
 assert(w.includes("anora-pbr-reflection-v8"));
});
