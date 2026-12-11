import assert from "node:assert/strict";
import * as T from "three";
import {PRIVATE_ORIGIN,privateEastMountedRequested,privateIntegratedFlightRequested,privateV6SoloPilot,entryChoice} from "../src/core/private-game-entry.mjs";
import {activeRegion,EAST_LINK_QA} from "../src/core/region-preview.mjs";
import {mountEastLink} from "../src/regions/east/east-link-scene.mjs";
import {forestFlightCanopy} from "../src/regions/east/mounted-airspace.mjs";
import {createNorthernPlains} from "../src/regions/east/northern-plains.mjs";
import {REGION_BOUNDS,GRID_X,meshX,walkHeightAt,roadX,riverX,riverY,riverHalfWidth,surfaceWeights} from "../src/regions/palancar/elea/modules/topography-ristvak-v1.js";
import {interiorHeightAt,getInteriorData,forestColliders,forestLayout,heightAt,trail,testSpawns,approachTestSpawns,interiorTestSpawns,COMPANION_ARRIVAL} from "../src/regions/east/du-weldenvarden-west/scene.js";
import {FOREST_QA_BOUNDS,FOREST_ORIGIN} from "../src/regions/east/du-weldenvarden-west/region-definition.mjs";
import {osilonPlotColliders} from "../src/regions/east/du-weldenvarden-west/osilon-layout.mjs";
import {createMountedFlightPilot,proxyAirFloor} from "../src/core/mounted-flight-pilot.js";
import {approachTreeLayout,createApproachData} from "../src/regions/east/west-approach.mjs";
import {CollisionWorld} from "../src/core/collision.js";
import {safeTestPoint} from "../src/core/test-travel.js";
import {CompanionRecall} from "../src/core/companion-recall.js";

const combined=process.env.ELEA_BUNDLE_QA==="1";
const path=combined?"/?mode=solo&flightPilot=1":"/?mode=solo&eastMountedQA=1", url=PRIVATE_ORIGIN+path;
assert.equal(privateIntegratedFlightRequested(url),combined);
assert(!privateIntegratedFlightRequested("https://eitaluis.github.io/ELEA/?mode=solo&flightPilot=1"));
assert(!privateIntegratedFlightRequested(PRIVATE_ORIGIN+"/?flightPilot=1"));
assert(!privateIntegratedFlightRequested(PRIVATE_ORIGIN+"/?mode=solo&flightPilot=1&publicPreview=1"));
assert(privateEastMountedRequested(url));
assert.equal(activeRegion(new URL(url).search,{mountedEastQA:true}).id,EAST_LINK_QA);
assert(privateV6SoloPilot(url,entryChoice(url,{character:"saphira",online:true,invite:"test-placeholder"})));
for(const suffix of ["&saphira=V24","&publicPreview=1","&eastLinkQA=1","&region=du-weldenvarden-west","&interiorPreview=1","&saphiraPreview=1","&motionQA=1"]){
 assert(!privateEastMountedRequested(url+suffix),suffix);
}
assert(!privateEastMountedRequested("https://eitaluis.github.io/ELEA"+path));
assert(!privateEastMountedRequested("http://127.0.0.1:8080"+path));
assert(!privateEastMountedRequested(PRIVATE_ORIGIN+"/?eastMountedQA=1"));

const plains=createNorthernPlains({bounds:REGION_BOUNDS,columns:GRID_X,meshX,heightAt:walkHeightAt,roadX,riverX,riverY,riverHalfWidth,surfaceWeights});
const world=new T.Group(),root=new T.Group(),westRoot=new T.Group(),forestRoot=new T.Group();
world.add(root);root.add(westRoot);
const road=new T.Mesh(new T.PlaneGeometry(),new T.MeshStandardMaterial());road.name="Graded rural road and TEMPORARY bridge deck";westRoot.add(road);
const west={root:westRoot,regionBounds:[REGION_BOUNDS[0],REGION_BOUNDS[1],REGION_BOUNDS[2],plains.end],heightAt:(x,z)=>z>plains.start?plains.heightAt(x,z):walkHeightAt(x,z),colliders:[],testDestinations:[],mapFeatures:[],update(){},dispose(){road.geometry.dispose();road.material.dispose();}};
const interior=getInteriorData(),trees=[...forestLayout(),...approachTreeLayout(createApproachData(heightAt,trail)),...interior.trees];
const forest={root:forestRoot,companionLandingSites:[COMPANION_ARRIVAL,{id:"osilon-mounted-clearing",x:interior.osilon.x,z:interior.osilon.z}],heightAt:interiorHeightAt,flightCanopyAt:forestFlightCanopy(trees,interiorHeightAt),colliders:[...forestColliders(trees),...osilonPlotColliders(interior.osilon)],testDestinations:[...testSpawns(),...approachTestSpawns(),...interiorTestSpawns()],mapFeatures:[],update(){},dispose(){}};
const makeCity=forestFactory=>mountEastLink({T,worldRoot:world,root,west,mountedEastQA:true,forestSampler:interiorHeightAt,forestBounds:FOREST_QA_BOUNDS,forestFactory});
let load, requests=0;
const city=makeCity(()=>{requests++;return new Promise(r=>{load=r;});});
const status=city.assetStatus.eastLinkQA,rider=new T.Vector3(),dragon=new T.Group();
const groundRadius=26,airRadius=28;
const airFloor=(x,z)=>{
 const floor=proxyAirFloor({heightAt:city.heightAt,bounds:city.regionBounds,colliders:city.mountedFlightCollidersAt(x,z,airRadius)},x,z,airRadius);
 return Number.isFinite(floor)?Math.max(floor,city.mountedFlightCanopyAt(x,z,airRadius)+20):null;
};
const physics=new CollisionWorld();physics.setColliders(city.colliders);
const recall=new CompanionRecall({root:dragon,playerRoot:{position:rider},heightAt:city.heightAt,colliders:city.colliders,bounds:city.regionBounds,groundSafe:(x,z,r)=>!!safeTestPoint(city,physics,[x,city.heightAt(x,z),z],(city.sectorAt(x,z)==="forest") ? .5 : r)});
const clearGround=(x,z)=>recall.clear(x,z,false,groundRadius)&&!Number.isFinite(city.mountedFlightCanopyAt(x,z,airRadius));
const exitPoint=()=>{
 const p=dragon.position,yaw=dragon.rotation.y,y=city.heightAt(p.x,p.z);
 for(const angle of [Math.PI/2,-Math.PI/2,Math.PI/4,-Math.PI/4,3*Math.PI/4,-3*Math.PI/4,0,Math.PI]){
  const x=p.x+Math.cos(angle-yaw)*(groundRadius+2),z=p.z+Math.sin(angle-yaw)*(groundRadius+2);
  const out=safeTestPoint(city,physics,[x,city.heightAt(x,z),z],.5);
  if(out&&Math.abs(out.y-y)<2)return out;
 }
 return null;
};
let steps=0,releaseCount=0,notices=[];
const pilot=createMountedFlightPilot({root:dragon,heightAt:city.heightAt,airFloor,clearGround,exitPoint,proxyOnly:false,fastSolo:true,follow:()=>rider.copy(dragon.position).add(new T.Vector3(0,3,0)),onRelease:p=>{releaseCount++;rider.set(p.x,p.y,p.z);},notify:m=>notices.push(m)});
const xy=(x,z)=>[x,city.heightAt(x,z),z];
const westApproach=city.mapFeatures[0].points[0];
const westCandidates=[];
for(let x=3100;x<3500;x+=45)for(let z=36920;z<37170;z+=30)if(clearGround(x,z)&&Number.isFinite(airFloor(x,z)))westCandidates.push([x,z]);
assert(westCandidates.length,"No clearance near the plains seam");
const [wx,wz]=westCandidates.sort((a,b)=>Math.hypot(a[0]-3400,a[1]-36600)-Math.hypot(b[0]-3400,b[1]-36600))[0];
dragon.position.fromArray(xy(wx,wz));
assert(pilot.mount());
function step(c={},delta=.10){
 const before=dragon.position.clone();
 pilot.update(delta,c);steps++;
 assert(Number.isFinite(city.heightAt(dragon.position.x,dragon.position.z)));
 assert(dragon.position.distanceTo(before)<delta*200);
 if(pilot.snapshot().phase==="airborne"){const f=airFloor(dragon.position.x,dragon.position.z);assert(Number.isFinite(f)&&dragon.position.y>=f-.05);}
}
function turn(targetX,targetZ,limit,fast=true){
 for(let i=0;i<limit;i++){
  const p=dragon.position,dist=Math.hypot(targetX-p.x,targetZ-p.z);
  if(dist<(fast?30:.4))return;
  const desired=Math.atan2(p.z-targetZ,targetX-p.x),diff=Math.atan2(Math.sin(desired-dragon.rotation.y),Math.cos(desired-dragon.rotation.y));
  const throttle=fast?1:Math.min(.18, dist/100);
  step({axisX:-diff*5,axisY:Math.abs(diff)<(fast?.33:.16)?throttle:0,sprint:fast,climbHeld:!pilot.grounded&&dist>250&&p.y<165,jump:pilot.grounded});
 }
 assert.fail("Unable to follow target "+[targetX,targetZ]+" from "+dragon.position.toArray()+" / "+pilot.snapshot().phase+" / "+notices.slice(-3));
}
const trace=city.mapFeatures[0].points;
const track=trace.filter((_p,i)=>i%8===0&&i>0&&i<trace.length-8);
for(const [x,z] of track){turn(x,z,1500);if(!requests&&x>91000)city.update(.016,{player:{root:{position:rider}}});}
assert.equal(requests,1);assert.equal(status.forest,"loading");
assert.equal(airFloor(95040,0),null);
load(forest);await Promise.resolve();await Promise.resolve();
assert.equal(status.forest,"ready");assert.equal(city.flightTestRoute,null);
assert(city.pointsOfInterest.some(p=>p.id==="dwv-mounted-clearing"));assert(city.pointsOfInterest.some(p=>p.id==="osilon-mounted-clearing"));
assert.deepEqual(westApproach,[3600,36600]);
const [ox,oy,oz]=FOREST_ORIGIN;
turn(ox-470,0,1500);assert(dragon.position.x>95040);
const landing=COMPANION_ARRIVAL,osilon=interior.osilon;
for(const p of [landing,osilon]){
 turn(ox+p.x,oz+p.z,1500);
 turn(ox+p.x,oz+p.z,1500,false);
 for(let i=0;i<65;i++)step();
 assert(clearGround(dragon.position.x,dragon.position.z),JSON.stringify({actual:dragon.position.toArray(),target:p,canopy:city.mountedFlightCanopyAt(dragon.position.x,dragon.position.z,28)}));
 assert(pilot.exit(),"landing request refused");
 for(let i=0;i<160&&!pilot.grounded;i++)step();
 assert(pilot.grounded,"did not land");
 assert(Math.abs(dragon.position.y-city.heightAt(dragon.position.x,dragon.position.z))<.02);
 assert(pilot.exit(),"safe dismount refused");
 assert(!pilot.active);assert(pilot.mount());
}
turn(ox-470,0,1800);
for(const [x,z] of [...track].reverse())turn(x,z,1600);
turn(wx,wz,1500);assert(dragon.position.x<3600);assert.equal(requests,1);
assert(!Number.isFinite(airFloor(50000,-5000)));
assert(!Number.isFinite(airFloor(96500,200)));
console.log("PRIVATE_EAST_MOUNTED_RUNTIME_QA "+JSON.stringify({combined,steps,meters:status.walkRoute.meters,crossedBothWays:true,releasedAtBoth:releaseCount,missingForestBlocked:true,continuousPositions:true,authorizedBrowser:false,privateAssetAccess:false}));
city.dispose();
