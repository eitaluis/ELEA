import assert from "node:assert/strict";
import {arrivalTerrainPlan} from "../elea/modules/landscape.js";
import {GRID_Z,CORE_END_Z,RISTVAK_PATCH} from "../elea/modules/topography-ristvak-v1.js";
const rows=GRID_Z.filter(z=>z>=CORE_END_Z),cells=[];
for(let i=0;i<rows.length-1;i+=50)cells.push({min:rows[i],max:rows[Math.min(i+50,rows.length-1)],mesh:null});
cells.push({min:RISTVAK_PATCH.minZ,max:RISTVAK_PATCH.maxZ,mesh:null});
const gap=(c,z)=>Math.max(c.min-z,z-c.max,0);
for(const z of [16065,26674,26856,26915,26830,27098,29700,31208,31400,34800,35500]){
 const mock=cells.map(c=>({...c,mesh:gap(c,16065)===0?{}:null}));
 const p=arrivalTerrainPlan(mock,z,60);
 assert(p.arrival);
 assert(mock.filter(c=>!c.mesh&&gap(c,z)<=80).every(c=>p.add.includes(c)));
 assert(p.add.every(c=>gap(c,z)<=1100));
}
assert(arrivalTerrainPlan(cells,26856,26855).add.length<=1);
assert(!arrivalTerrainPlan(cells,26856,null).arrival);
console.log("35 arrival residency checks; normal walking retains one-cell budget.");
