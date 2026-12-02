import assert from "node:assert/strict";
import {readFile,readdir,stat} from "node:fs/promises";
import {createHash} from "node:crypto";
import path from "node:path";
import {fileURLToPath} from "node:url";
import {activeRegion,PALANCAR} from "../src/core/region-preview.mjs";
import {PREPARED_BASE as interiorsBase,SPECS,validatePreparedEntry} from "../src/regions/palancar/elea/modules/garrow-props.js";
import {PREPARED_BASE as terrainBase} from "../src/regions/palancar/elea/modules/prepared-palancar.js";
import {SPINE_BASE} from "../src/regions/palancar/elea/modules/spine-relief.js";
const root=path.resolve(fileURLToPath(new URL("..",import.meta.url)));
const region=path.join(root,"src/regions/palancar");
const read=p=>readFile(p,"utf8");
const json=async p=>JSON.parse(await read(p));
let verified=0,bytes=0,modules=0;
async function checkFile(base,name,info){
 const file=path.resolve(base,name);
 assert.ok(file.startsWith(base+path.sep),"Package path escapes its root: "+name);
 const b=await readFile(file);assert.equal(b.length,info.bytes,file);
 assert.equal(createHash("sha256").update(b).digest("hex"),info.sha256,file);
 verified++;bytes+=b.length;
}
const base=path.join(region,"assets/prepared");
assert.equal(fileURLToPath(interiorsBase),base+"/interiors-v2/");
assert.equal(fileURLToPath(terrainBase),base+"/palancar-v1/");
assert.equal(fileURLToPath(SPINE_BASE),base+"/spine-v2/");
const interior=await json(base+"/interiors-v2/report.json");
assert.equal(interior.version,2);assert.equal(interior.status,"prepared");
assert.deepEqual(Object.keys(interior.assets).sort(),Object.keys(SPECS).sort());
for(const [k,s] of Object.entries(SPECS)){
 const info=interior.assets[k];assert.ok(validatePreparedEntry(info,s),k);
 assert.equal(info.license,"CC0",k);await checkFile(base+"/interiors-v2",k+".glb",info);
}
const terrain=await json(base+"/palancar-v1/preparation-report.json");
assert.equal(terrain.status,"prepared");
for(const [name,info] of Object.entries(terrain.outputs))await checkFile(base+"/palancar-v1",name,info);
const spine=await json(base+"/spine-v2/report.json");assert.equal(spine.status,"prepared");
for(const info of Object.values(spine.assets)){assert.ok(info.license&&info.attribution);await checkFile(base+"/spine-v2",info.file,info);}
const scene=activeRegion("");assert.equal(scene.id,PALANCAR);
const entry=new URL(scene.scene,new URL("../src/main.js",import.meta.url));
assert.equal(fileURLToPath(entry),region+"/elea/scene.js");assert.ok((await stat(fileURLToPath(entry))).isFile());
const manifest=await json(root+"/data/world-manifest.json");
const m=manifest.scenes.find(s=>s.id==="carvahall");assert.equal(m.repository,"eitaluis/ELEA");assert.equal(m.entryInElea,"src/regions/palancar/elea/scene.js");
const html=await read(root+"/index.html"),boot=await read(root+"/src/boot.js"),main=await read(root+"/src/main.js");
const bootV=html.match(/boot\.js\?v=([^"]+)/)?.[1];assert.ok(bootV);assert.equal(boot.match(/main\.js\?v=([^"]+)/)?.[1],bootV);
assert.equal(boot.match(/region-preview\.mjs\?v=([^"]+)/)?.[1],main.match(/region-preview\.mjs\?v=([^"]+)/)?.[1]);
assert.ok(boot.includes('activeRegion(location.search).scene'),"Preload must follow the same registry");
const banned=/https?:\/\/[^\s"'\x60]*eitaluis\/CARVAHALL|assets\/prepared\/garrow-v1\//i;
for(const s of [html,boot,main])assert.ok(!banned.test(s),"Retired production URL");
async function scan(dir){for(const e of await readdir(dir,{withFileTypes:true})){const p=path.join(dir,e.name);if(e.isDirectory())await scan(p);else if(/\.(?:js|mjs)$/.test(p)){
 const s=await read(p);assert.ok(!banned.test(s),"Retired dependency: "+p);modules++;
 // Static relative module specifiers: do not inspect external vendor assets.
 for(const match of s.matchAll(/(?:\bfrom\s*|\bimport\s*)(["'])(\.{1,2}\/[^"'\n]+)\1/g)){
  const target=path.resolve(dir,match[2].split("?")[0]);assert.ok((await stat(target)).isFile(),"Missing local module: "+target);
 }
}}}
await scan(region+"/elea");
console.log(JSON.stringify({status:"pass",preparedFiles:verified,preparedBytes:bytes,interiorModels:Object.keys(SPECS).length,localModules:modules,scene:scene.scene}));

// Import the actual versioned entry, not merely its filename. This catches missing named exports.
const sceneModule=await import(entry.href);
assert.equal(typeof sceneModule.createEleaScene,"function");
const topo=await import("../src/regions/palancar/elea/modules/topography-ristvak-v1.js");
const compat=await import("../src/regions/palancar/elea/modules/topography.js");
assert.equal(topo.heightAt,compat.heightAt,"Topology must have one shared state");
assert.ok(topo.RISTVAK_PATCH&&topo.RISTVAK_X.length&&topo.RISTVAK_Z.length);
console.log("Versioned scene import and shared topology exports passed");
