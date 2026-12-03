// Regression: sample full cyclic routes, not only their authored waypoints.
// Technical blockout only: no claim of runtime movement or visual QA.
import assert from "node:assert/strict";
import {roadX} from "../elea/modules/topography-ristvak-v1.js";
import {therinsfordBuildings,therinsfordRoutes,haberthHorseCandidates,clearOfBuildings} from "../elea/modules/therinsford-blockout.js";
const buildings=therinsfordBuildings(roadX);
const humans=therinsfordRoutes(roadX), horses=haberthHorseCandidates(roadX);
assert.equal(humans.length,13);
assert.equal(horses.length,3);
let samples=0;
for(const [actors,radius,step] of [[humans,.34,.1],[horses,.85,.05]]){
 for(const actor of actors){
  assert(actor.route.length>=2);
  for(let i=0;i<actor.route.length;i++){
   const p=actor.route[i].position,q=actor.route[(i+1)%actor.route.length].position;
   assert(p.every(Number.isFinite)&&q.every(Number.isFinite));
   const n=Math.max(1,Math.ceil(Math.hypot(q[0]-p[0],q[2]-p[2])/step));
   for(let j=0;j<=n;j++){
    const t=j/n,x=p[0]+(q[0]-p[0])*t,z=p[2]+(q[2]-p[2])*t;
    assert(clearOfBuildings(buildings,x,z,actor.radius??radius),`${actor.id}: segment ${i} at ${x},${z}`);
    samples++;
   }
  }
 }
}
console.log(`Therinsford: ${samples} route samples; ${humans.length} NPCs and ${horses.length} horses; static building clearance only.`);
