import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
const p=fs.readFileSync("src/core/render-pipeline.js","utf8"),m=fs.readFileSync("src/main.js","utf8"),b=fs.readFileSync("src/boot.js","utf8"),h=fs.readFileSync("index.html","utf8");
test("atmosphere keeps single target, safe mode and interior gate",()=>{
 assert.equal((p.match(/new T.WebGLRenderTarget\(/g)||[]).length,1);
 assert(p.includes('if(mode==="direct"||mobile)'));
 assert(p.includes('mode==="classic"'));
 assert(p.includes("uOutdoor.value=inside?0:1"));
 assert(p.includes("min(fog,.58)"));
 assert(p.includes("sunDir.copy(sunWorld).sub(sunTarget)"));
 assert(m.includes("renderPipeline.setInterior(!!activeInterior"));
 assert(m.includes("mobile:mobileQuality,sun"));
});
test("cache chain matches",()=>{const t=s=>s.match(/(?:boot|main)\.js\?v=([\w-]+)/)?.[1];assert(t(h));assert.equal(t(h),t(b));});
