import assert from "node:assert/strict";
import * as T from "three";
import {mountEastLink} from "../src/regions/east/east-link-scene.mjs";
import {activeRegion,previewURL,connectedRegionPreview,EAST_LINK_QA,PALANCAR,FOREST} from "../src/core/region-preview.mjs";
import {createNorthernPlains} from "../src/regions/east/northern-plains.mjs";
import {REGION_BOUNDS,GRID_X,meshX,walkHeightAt,roadX,riverX,riverY,riverHalfWidth,surfaceWeights} from "../src/regions/palancar/elea/modules/topography-ristvak-v1.js";
import {extendedHeightAt,forestColliders,forestLayout,testSpawns,approachTestSpawns,COMPANION_ARRIVAL} from "../src/regions/east/du-weldenvarden-west/scene.js";
import {createGuidedFlight} from "../src/core/flight-test.js";
import {CollisionWorld} from "../src/core/collision.js";
import {safeTestPoint} from "../src/core/test-travel.js";
assert.equal(activeRegion("?eastLinkQA=1").id,PALANCAR);
assert.equal(activeRegion("?publicPreview=1&eastLinkQA=1").id,EAST_LINK_QA);
assert.equal(activeRegion("?publicPreview=1&eastLinkQA=1&region=du-weldenvarden-west").id,FOREST);
assert.equal(activeRegion("?publicPreview=1&eastLinkQA=1&interiorPreview=1").id,PALANCAR);
const plains=createNorthernPlains({bounds:REGION_BOUNDS,columns:GRID_X,meshX,heightAt:walkHeightAt,roadX,riverX,riverY,riverHalfWidth,surfaceWeights});
const world=new T.Group(),root=new T.Group(),westRoot=new T.Group(),forestRoot=new T.Group();world.add(root);root.add(westRoot);
const road=new T.Mesh(new T.PlaneGeometry(),new T.MeshStandardMaterial());road.name="Graded rural road and TEMPORARY bridge deck";westRoot.add(road);
let westUpdates=0,forestUpdates=0,disposedWest=0,disposedForest=0,requests=0,forestPos=null,resolve;
const west={root:westRoot,regionBounds:[REGION_BOUNDS[0],REGION_BOUNDS[1],REGION_BOUNDS[2],plains.end],heightAt:(x,z)=>z>plains.start?plains.heightAt(x,z):walkHeightAt(x,z),colliders:[],testDestinations:[...plains.destinations,{key:21,id:"therinsford",position:[0,0,0]}],mapFeatures:[],npcPopulation:{actors:[]},walkableSurfaces:[],spawnPoints:[{position:[0,0,60]}],update(){westUpdates++;},dispose(){disposedWest++;road.geometry.dispose();road.material.dispose();root.remove(westRoot);}};
const forest={root:forestRoot,companionLandingSites:[COMPANION_ARRIVAL],heightAt:extendedHeightAt,colliders:forestColliders(forestLayout()),testDestinations:[...testSpawns(),...approachTestSpawns()],mapFeatures:[],audioProfile:{acousticAt:()=>({canopy:1,exposure:0,zone:"woodland"})},update(dt,ctx){forestUpdates++;forestPos=ctx.player.root.position;},dispose(){disposedForest++;root.remove(forestRoot);}};
const pending=new Promise(r=>resolve=r);
const city=mountEastLink({T,worldRoot:world,root,west,forestSampler:extendedHeightAt,forestFactory:()=>{requests++;return pending;}});
const physics=new CollisionWorld();physics.setColliders(city.colliders);
const status=city.assetStatus.eastLinkQA;
const player={root:{position:new T.Vector3(0,0,60)}};
const move=(x,z)=>{player.root.position.set(x,city.heightAt(x,z),z);city.update(.016,{player});};
assert.equal(status.forest,"unloaded");assert.equal(city.npcPopulation,west.npcPopulation);assert.equal(city.spawnPoints,west.spawnPoints);
for(const key of [45,46,47]){const d=city.testDestinations.find(d=>d.key===key);assert(safeTestPoint(city,physics,d.position));}
move(3599,36600);assert.equal(status.sector,"palancar");move(3601,36600);assert.equal(status.sector,"corridor");assert(status.resident.length>0);assert.equal(requests,0);
const trace=city.mapFeatures.find(f=>f.kind==="qa-route");
assert(trace&&trace.points.length>1000);assert.equal(status.walkRoute.road,false);assert.equal(status.walkRoute.canonical,false);
assert.deepEqual(trace.points[0],[3600,36600]);assert.deepEqual(trace.points.at(-1),[95040,0]);
let traceMeters=0,maxTraceGrade=0,traceSamples=0,last=null;
// Check all corridor cells, at <=16m spacing, not merely the two seams.
for(let i=1;i<trace.points.length;i++){
 const [ax,az]=trace.points[i-1],[bx,bz]=trace.points[i],len=Math.hypot(bx-ax,bz-az),n=Math.ceil(len/16);
 traceMeters+=len;
 for(let j=0;j<=n;j++){
  const x=ax+(bx-ax)*j/n,z=az+(bz-az)*j/n,y=city.heightAt(x,z);
  assert(Number.isFinite(y),"Gap in technical route at "+x+","+z);traceSamples++;
  if(last){const d=Math.hypot(x-last.x,z-last.z);if(d>1e-6)maxTraceGrade=Math.max(maxTraceGrade,Math.abs(y-last.y)/d);}
  last={x,y,z};
 }
}
assert(Math.abs(traceMeters-status.walkRoute.meters)<1e-5);assert(maxTraceGrade<.3);
console.log("EAST_WALK_ROUTE_QA "+JSON.stringify({traceMeters,traceSamples,maxTraceGrade,terrainOnly:true,fullPlayerWalk:false}));
const d=city.testDestinations.find(d=>d.key===47);move(d.position[0],d.position[2]);move(d.position[0]+1,d.position[2]);assert.equal(status.forest,"loading");assert.equal(requests,1);
assert.equal(city.flightTestRoute,null);assert(Number.isNaN(city.heightAt(95041,0)));assert(!city.testDestinations.some(d=>d.key===51));assert(Number.isNaN(city.heightAt(50000,-1000)));
root.add(forestRoot);resolve(forest);await pending;await Promise.resolve();
assert.equal(status.forest,"ready");assert.equal(status.revision,1);assert.equal(city.colliders,physics.colliders);assert.equal(city.colliders[0].minX,forest.colliders[0].minX+96000);
for(const key of [51,52,53,54,55]){const d=city.testDestinations.find(d=>d.key===key);assert(d&&safeTestPoint(city,physics,d.position));}
const route=city.flightTestRoute;assert(route?.technical&&route.companionLanding);assert(safeTestPoint(city,physics,route.landing));assert(safeTestPoint(city,physics,route.companionLanding,5.8));
const guided=createGuidedFlight();assert(guided.start(route));let crossed=false,landed=false;
for(let i=0;i<2000&&guided.active;i++){
 const sample=guided.update(.1),[x,y,z]=sample.position;assert([x,y,z].every(Number.isFinite));assert(Number.isFinite(city.heightAt(x,z)));assert(y>=city.heightAt(x,z)-.001);
 if(x>95040&&y>city.heightAt(x,z)+100)crossed=true;
 if(sample.done){assert.deepEqual(sample.landing,route.landing);landed=true;}
}
assert(crossed&&landed&&!guided.active);
console.log("EAST_GUIDED_FLIGHT_QA "+JSON.stringify({route:route.id,crossed,landed,clearance:route.clearance,landing:route.landing,companionLanding:route.companionLanding,mounted:false}));
move(95039,0);assert.equal(status.sector,"corridor");assert(status.forestAtmosphereWeight>0&&status.forestFogWeight===0);move(95041,0);assert.equal(status.sector,"forest");assert.equal(forestPos.x,-959);assert(Number.isFinite(city.heightAt(95041,0)));assert.equal(forestRoot.position.x,96000);assert.equal(status.forestFogWeight,0);move(95580,-8.930543124190292);assert(status.forestFogWeight>0&&status.forestFogWeight<1);move(96140,4.081732211598299);assert.equal(status.forestFogWeight,1);
move(3601,36600);assert.equal(status.sector,"corridor");move(3599,36600);assert.equal(status.sector,"palancar");assert.equal(requests,1);assert(westUpdates>0&&forestUpdates>0);
city.dispose();city.dispose();assert.equal(disposedWest,1);assert.equal(disposedForest,1);assert.equal(world.children.length,0);
console.log("EAST_LINK_RUNTIME_QA "+JSON.stringify({lazyRequests:requests,westUpdates,forestUpdates,keys:[45,46,47,51,52,53,54,55],sharedCollisionArray:true,unavailableTerrainBlocked:true,sceneContract:true,browserValidated:false}));

assert.equal(connectedRegionPreview().id,EAST_LINK_QA);
const publicLink=new URL(previewURL('https://eitaluis.github.io/ELEA/?hour=10.5',EAST_LINK_QA));assert.equal(activeRegion(publicLink.search).id,EAST_LINK_QA);assert.equal(publicLink.searchParams.get('hour'),'10.5');

const localGrove=testSpawns().find(d=>d.key===23);assert(localGrove.lookAt&&localGrove.lookAt[0]<localGrove.position[0]);
// The atlas origin must be applied to both the actor and the camera target.
const {createRegionFrame}=await import("../src/core/region-frame.mjs");const frame=createRegionFrame("forest",[96000,0,0]);
const globalGrove=frame.worldDestination(localGrove);assert.deepEqual(frame.toLocal(globalGrove.lookAt),localGrove.lookAt);assert.deepEqual(frame.toLocal(globalGrove.position),localGrove.position);
console.log("EAST_GROVE_VIEW_QA "+JSON.stringify({local:localGrove.lookAt,global:globalGrove.lookAt,facesInterior:true}));
