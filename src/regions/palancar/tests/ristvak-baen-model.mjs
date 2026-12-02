import assert from "node:assert/strict";
import {buildRistvakGeometry,surveyRistvakFoundation,auditRistvakStairs,proposeRistvakStairAlignment} from "../elea/modules/ristvak-baen-model.js";
import {walkHeightAt} from "../elea/modules/topography.js";
for(const lod of ["near","far"]){const v=buildRistvakGeometry(lod);assert(v.triangles<=(lod==="near"?30000:6000));assert.equal(v.positions.length/3,v.uvs.length/2);assert.equal(v.positions.length,v.colors.length);assert(v.positions.every(Number.isFinite)&&v.uvs.every(Number.isFinite));assert.equal(Math.max(...v.positions.filter((_,i)=>i%3===1)),26);assert(v.groups.wall&&v.groups.roof&&v.groups.floor);}
assert(surveyRistvakFoundation(()=>2400,0,0).valid);assert(!surveyRistvakFoundation((x,z)=>2400+x*3,0,0).valid);assert.equal(surveyRistvakFoundation(()=>NaN,0,0),null);
const s=surveyRistvakFoundation(walkHeightAt,-1144,31208);assert(s&&s.valid&&s.relief<.10);console.log("Ristvak geometry and refined summit foundation passed.");

const audit=auditRistvakStairs(),candidate=proposeRistvakStairAlignment();assert(audit.exitGap&&!audit.ready);assert(candidate.ready&&!candidate.exitGap&&candidate.minHeadroom>=1.9);assert.equal(candidate.status,"proposed-not-integrated");
import {validateRistvakPackage} from "../elea/modules/ristvak-baen-material.js";
const id="medieval_blocks_03",fixture={version:1,status:"prepared",assets:{tower:{id,bytes:300,channels:Object.fromEntries(["map","normalMap","roughnessMap"].map(k=>[k,{file:id+"-"+k+".jpg",size:100,sha256:"a".repeat(64),width:1024,height:1024}]))}}};assert.equal(validateRistvakPackage(fixture).bytes,300);for(const change of [r=>r.assets.tower.id="other",r=>r.assets.tower.bytes=301,r=>r.assets.tower.channels.map.file="../a.jpg",r=>r.assets.tower.channels.map.width=2048,r=>r.assets.tower.channels.map.sha256="bad"]){const copy=JSON.parse(JSON.stringify(fixture));change(copy);assert.throws(()=>validateRistvakPackage(copy));}
