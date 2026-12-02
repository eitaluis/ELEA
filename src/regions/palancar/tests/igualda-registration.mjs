import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {createHash} from "node:crypto";
import {decodeSpineRaster,SPINE_META} from "../elea/modules/spine-relief.js";
import {decodeHeightmap} from "../elea/modules/prepared-palancar.js";
import {createIgualdaRegistration} from "../elea/modules/igualda-registration.js";
import * as topo from "../elea/modules/topography.js";
import {fallSection,waterVertex} from "../elea/modules/water.js";
const mode=process.argv[2]??"registered";
const assets=new URL("../assets/prepared/",import.meta.url);
const data={};
for(const [key,m] of Object.entries(SPINE_META)){
 const b=await readFile(new URL("spine-v2/"+m.file,assets));
 assert.equal(createHash("sha256").update(b).digest("hex"),m.sha256);
 data[key]=decodeSpineRaster(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength));
}
const old=await readFile(new URL("palancar-v1/Terrain001-height.u16le",assets));
topo.setPreparedTerrain(decodeHeightmap(old.buffer.slice(old.byteOffset,old.byteOffset+old.byteLength)));
topo.setSpineRelief(data);
const {FALLS,riverX,riverY,riverHalfWidth,roadX,heightAt}=topo;
const c={crestX:riverX(FALLS.crestZ),baseX:riverX(FALLS.baseZ),crestZ:FALLS.crestZ,baseZ:FALLS.baseZ,crestY:riverY(FALLS.crestZ),baseY:riverY(FALLS.baseZ)};
const registration=createIgualdaRegistration(data.kartverket,c);
assert.ok(Math.abs(registration.height(c.crestX,c.crestZ)-c.crestY)<1e-6);
assert.ok(Math.abs(registration.height(c.baseX,c.baseZ)-c.baseY)<1e-6);
if(mode==="registered")assert.equal(topo.igualdaRegistrationStats()?.revision,"registered-datum-escarpment-v10-preview");
else assert.equal(topo.igualdaRegistrationStats,undefined);
let checks=2;
for(let z=-1400;z<=-200;z+=10)for(let d=0;d<=950;d+=10){
 const x=riverX(z)+d,w=riverHalfWidth(z),road=Math.abs(x-roadX(z));
 const a=registration.blend(200,x,z,d,w,road);
 assert.ok(Number.isFinite(a));checks++;
 if(d<=w+18||z<=-1160||z>=-420||d>=850||(z>=-630&&road<=35)){assert.equal(a,200);checks++;}
}
const mean=a=>a.reduce((n,v)=>n+v,0)/a.length;
const samples=[];
for(const z of [-850,-790,-755,-725,-695,-655,-625,-580,-500]){
 const offsets=[-300,-200,-140,-100,-70,-35,0,35,70,100,140,200,300];
 samples.push({z,river:riverY(z),heights:offsets.map(d=>Math.round(heightAt(riverX(z)+d,z)*10)/10)});
}
const flankToe=[];
for(const z of [-655,-625,-600])for(const d of [-200,-140,-100,100,140,200])flankToe.push(heightAt(riverX(z)+d,z));
let clearance=Infinity;
for(let i=0;i<=135;i++){
 const z=FALLS.crestZ+(FALLS.baseZ-FALLS.crestZ)*i/135,section=fallSection(z);
 const q=waterVertex(z,.5,true,section);clearance=Math.min(clearance,q.y-heightAt(q.x,q.z));
 assert.ok(q.y-heightAt(q.x,q.z)>=-.1,"fall clearance "+z);checks++;
}
console.log("IGUALDA_REGISTRATION "+JSON.stringify({mode,checks,source:registration.stats,meanToe:mean(flankToe),minimumFallCenterClearance:clearance,samples}));
