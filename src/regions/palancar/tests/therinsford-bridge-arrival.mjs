import assert from "node:assert/strict";
import {SOUTH} from "../elea/modules/south-palancar.js";
import {roadX,heightAt,walkHeightAt,REGION_BOUNDS} from "../elea/modules/topography-ristvak-v1.js";
import {bridgeStructurePlan} from "../elea/modules/therinsford-bridge.js";
import {surveyUtgard} from "../elea/modules/utgard-review.js";
import {createRistvakTraversal} from "../elea/modules/ristvak-traversal.js";
import {buildRistvakGeometry} from "../elea/modules/ristvak-baen-model.js";
import {CollisionWorld} from "../../../core/collision.js";
import {createSurfaceNavigator} from "../../../core/stacked-surfaces.js";
const b=bridgeStructurePlan(roadX,walkHeightAt,heightAt),coll=new CollisionWorld();coll.setColliders(b.colliders);
let count=0;for(let i=0;i<=600;i++){const z=SOUTH.bridgeStart+i/10,x=roadX(z),y=walkHeightAt(x,z);assert(Number.isFinite(y));for(const dx of [-1,0,1]){const p={x:x+dx,y,z};coll.resolve(p,.34);assert(Math.hypot(p.x-x-dx,p.z-z)<.01);count++;}}
const survey=surveyUtgard(heightAt,REGION_BOUNDS);assert(survey);
const tr=createRistvakTraversal(survey,buildRistvakGeometry("near"));coll.setColliders(tr.colliders);
const nav=createSurfaceNavigator({heightAt,walkableSurfaces:tr.surfaces},coll);
for(const l of tr.zones[0].previewLevels)assert(nav.probe(l.position[0],l.position[2],l.position[1],1.71),l.id);
console.log(JSON.stringify({bridgeSamples:count,interiorLevels:2}));
