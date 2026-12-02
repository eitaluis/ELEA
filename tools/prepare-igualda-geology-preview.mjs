import fs from "node:fs";
import path from "node:path";
import assert from "node:assert/strict";
import {createHash} from "node:crypto";
import {execFileSync} from "node:child_process";
const variant=process.argv[2];
assert.ok(["baseline","shoulders"].includes(variant));
const sourcePin="47ac92d1149f845e95a5c784af3f980770419c52",spinePin="e0ecf59c4d3f7e08de88c62faa6794391b38b124",terrainPin="e8ce041dca89748067d77d335e0c68c3292b2926";
const source="qa-palancar-source",spine="qa-spine-source",terrain="qa-terrain-source",dest="src/regions/palancar";
for(const [dir,sha] of [[source,sourcePin],[spine,spinePin],[terrain,terrainPin]])assert.equal(execFileSync("git",["-C",dir,"rev-parse","HEAD"],{encoding:"utf8"}).trim(),sha);
const write=(p,s)=>fs.writeFileSync(p,s);
const read=p=>fs.readFileSync(p,"utf8");
const replace=(p,a,b)=>{const s=read(p);assert.equal(s.split(a).length,2,"Expected exactly one anchor: "+p+" "+a);write(p,s.replace(a,b));};
assert.ok(!fs.existsSync(dest+"/elea"),"Internal migration already exists; do not overwrite it");
fs.cpSync(source+"/elea",dest+"/elea",{recursive:true,errorOnExist:true});
fs.cpSync(source+"/tests",dest+"/tests",{recursive:true,errorOnExist:true});
fs.mkdirSync(dest+"/assets/prepared/spine-v2",{recursive:true});
const report=JSON.parse(read(spine+"/assets/prepared/spine-v2/report.json"));assert.equal(report.status,"prepared");
for(const m of Object.values(report.assets)){
 const b=fs.readFileSync(spine+"/assets/prepared/spine-v2/"+m.file);
 assert.equal(b.length,m.bytes);assert.equal(createHash("sha256").update(b).digest("hex"),m.sha256);
 fs.writeFileSync(dest+"/assets/prepared/spine-v2/"+m.file,b);
}
fs.copyFileSync(spine+"/assets/prepared/spine-v2/report.json",dest+"/assets/prepared/spine-v2/report.json");
replace(dest+"/elea/modules/spine-relief.js",'export const SPINE_BASE="https://cdn.jsdelivr.net/gh/eitaluis/CARVAHALL@"+SPINE_SHA+"/assets/prepared/spine-v2/";','export const SPINE_BASE=new URL("../../assets/prepared/spine-v2/",import.meta.url).href;');
if(variant==="shoulders"){
 const p=dest+"/elea/modules/spine-relief.js";
 write(p,'import {igualdaShoulderWeight} from "../../experiments/igualda-shoulders.mjs";\n'+read(p));
 replace(p,"riverWidth,roadDistance){","riverWidth,roadDistance,data=null){");
 replace(p,"return Math.max(north,side)*region*channel*road;","const baseline=Math.max(north,side)*region*channel*road;\n return data?igualdaShoulderWeight(baseline,x,z,riverDistance,riverWidth,roadDistance,data.kartverket,sampleRaster):baseline;");
 const t=dest+"/elea/modules/topography.js",s=read(t),anchor="spineWeight(x,z,d,w,Math.abs(x-roadX(z)))";
 assert.equal(s.split(anchor).length,3);
 write(t,s.replaceAll(anchor,"spineWeight(x,z,d,w,Math.abs(x-roadX(z)),spineRelief)"));
}
const old="https://cdn.jsdelivr.net/gh/eitaluis/CARVAHALL@"+sourcePin+"/elea/scene.js";
replace("src/main.js",'"'+old+'"','new URL("./regions/palancar/elea/scene.js",import.meta.url).href');
replace("index.html",old,"./src/regions/palancar/elea/scene.js");
const testDir=dest+"/tests",dataDir=dest+"/assets/prepared/spine-v2",oldDir=terrain+"/assets/prepared/palancar-v1";
for(const [test,args] of [["terrain-materials.mjs",[]],["mountain-exposure.mjs",[]],["real-spine-relief.mjs",[dataDir,oldDir]]]){
 execFileSync(process.execPath,["--experimental-default-type=module",testDir+"/"+test,...args],{stdio:"inherit"});
}
console.log("PREVIEW",JSON.stringify({variant,sourcePin,spinePin,terrainPin,localScene:dest+"/elea/scene.js",verifiedRasterBytes:Object.values(report.assets).reduce((n,m)=>n+m.bytes,0)}));
