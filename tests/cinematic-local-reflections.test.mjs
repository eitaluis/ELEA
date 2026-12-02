import test from "node:test";import assert from "node:assert/strict";import fs from "node:fs";
const read=p=>fs.readFileSync(p,"utf8");
test("reflection preview remains opt-in, local and mobile safe",()=>{const p=read("src/core/local-water-reflection.js"),w=read("src/regions/palancar/elea/modules/water.js");assert(p.includes('params.get("reflections")==="1"'));assert(p.includes("!requested||mobile"));assert(p.includes("now-lastCapture<800"));assert(p.includes("finally{hidden.forEach"));assert(w.includes("FALLS.crestZ-22")&&w.includes("cascadeRevision"));});
