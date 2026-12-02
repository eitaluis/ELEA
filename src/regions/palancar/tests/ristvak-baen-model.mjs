import assert from "node:assert/strict";
import {buildRistvakGeometry,surveyRistvakFoundation} from "../elea/modules/ristvak-baen-model.js";
import {walkHeightAt} from "../elea/modules/topography.js";
for(const lod of ["near","far"]){const v=buildRistvakGeometry(lod);assert(v.triangles<=(lod==="near"?30000:6000));assert.equal(v.positions.length/3,v.uvs.length/2);assert.equal(v.positions.length,v.colors.length);assert(v.positions.every(Number.isFinite)&&v.uvs.every(Number.isFinite));assert.equal(Math.max(...v.positions.filter((_,i)=>i%3===1)),26);assert(v.groups.wall&&v.groups.roof&&v.groups.floor);}
assert(surveyRistvakFoundation(()=>2400,0,0).valid);assert(!surveyRistvakFoundation((x,z)=>2400+x*3,0,0).valid);assert.equal(surveyRistvakFoundation(()=>NaN,0,0),null);
const s=surveyRistvakFoundation(walkHeightAt,-1144,31208);assert(s&&!s.valid&&s.relief>20);console.log("Ristvak geometry and foundation guard passed; current summit requires local grading.");
