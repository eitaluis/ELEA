import {ownerFlightCourse} from "../../core/owner-expedition-guide.mjs?v=owner-guide-3";
import {createOsilonPlan} from "./du-weldenvarden-west/osilon-layout.mjs?v=osilon-terraces-1";
// Explicit solo technical preview. Neither the provisional atlas placement nor
// the open corridor is production art. Reuse the actual regional scene factories.
import {makeEastLinkFlight} from "./east-link-flight.mjs?v=east-edge-continuity-v1";
import {createEastLink,createEastLinkStream} from "./east-link.mjs?v=forest-grove-view-v1";
import {createNearbyGroundCover} from "../../core/nearby-ground-cover.mjs?v=east-cover-qa-v1";
import {createPlainsCoverSampler,createPlainsStoneSampler,approachCoverDensity} from "./plains-cover.mjs?v=east-horizon-qa-v1";
import {PLAINS_LENGTH,PLAINS_STEP} from "./northern-plains.mjs?v=plains-exit-qa-v1";
import {createEleaScene as createWest} from "../palancar/elea/scene.js?v=boot-decorative-rock-v17-20261211-therinsford-bridge-v1-20261204-village-lights-v1-20261204-therinsford-homes-v1-20261204-village-light-batching-20261204-ristvak-summit-v1-20261204-mobile-view-stream-v13-20261210-boot-critical-path-v14-20261210-elea-mobile-v19-20261211b";
import {extendedHeightAt as forestHeight,interiorHeightAt,trail,createEleaScene as createForest} from "./du-weldenvarden-west/scene.js?v=osilon-terraces-1";
import {FOREST_ORIGIN,FOREST_BOUNDS,FOREST_QA_BOUNDS} from "./du-weldenvarden-west/region-definition.mjs?v=osilon-site-qa-v1";
const inside=(b,x,z)=>x>=b[0]&&x<=b[2]&&z>=b[1]&&z<=b[3];
const midpoint=a=>(a[0]+a[1])/2;
export function mountEastLink({T,worldRoot,root,west,forestFactory,forestSampler,forestOrigin=FOREST_ORIGIN,forestBounds=FOREST_BOUNDS,lowMemory=false,mountedEastQA=false,ownerExpedition=false,notify=()=>{},registerFoliage=()=>{}}){
 const wb=west.regionBounds,start=wb[3]-PLAINS_LENGTH;
 const plains={bounds:[wb[0],start,wb[2],wb[3]],zs:Array.from({length:PLAINS_LENGTH/PLAINS_STEP+1},(_,i)=>start+i*PLAINS_STEP),heightAt:west.heightAt};
 const link=createEastLink({plains,forest:{bounds:forestBounds,heightAt:forestSampler},forestOrigin});
 const fb=link.east.worldBounds(forestBounds);
 const corridorRoot=new T.Group();corridorRoot.name="Technical eastern corridor";root.add(corridorRoot);
 const road=west.root.getObjectByName("Graded rural road and TEMPORARY bridge deck");
 if(!road?.material)throw Error("Missing existing Palancar road material");
 const assets=west.sharedLandscapeAssets;
 const stream=createEastLinkStream(T,corridorRoot,assets?.meadowMaterial||road.material,link);
 const coverRoot=new T.Group();coverRoot.name="QA dry meadow cover · shared model instances";root.add(coverRoot);
 let forest=null,forestColliders=[],disposed=false;
 let flightRoute=null;
 // The forest owns every sample east of the seam, in both access modes.
 const containsCover=(x,z)=>(z>=start&&inside(wb,x,z))||(x>link.x0&&x<link.x1&&Number.isFinite(link.heightAt(x,z)));
 const coverDensity=x=>approachCoverDensity(x-link.x1);
 function excludeCover(x,z,margin){
  return inside(wb,x,z)&&(!west.plains||Math.abs(x-west.plains.roadX(z))<margin||Math.abs(x-west.plains.riverX(z))<west.plains.riverHalfWidth(z)+margin+3);
 }
 const cover=assets?.meadowAvailable&&assets.createMeadowField?createNearbyGroundCover({
  maxAdds:lowMemory?1:2,
  sampleCell:createPlainsCoverSampler({
   heightAt:(x,z)=>heightAt(x,z),
   contains:containsCover,density:coverDensity,
   exclude:(x,z)=>excludeCover(x,z,5)
  }),
  // Source material already participates in the shared foliage hook; do not retain disposable cell nodes in wind shadow registries.
  createField:spots=>assets.createMeadowField(coverRoot,spots)
 }):null;
 const stones=assets?.rockAvailable&&assets.createRockField?createNearbyGroundCover({cellSize:32,radius:65,hysteresis:16,maxAdds:1,sampleCell:createPlainsStoneSampler({heightAt:(x,z)=>heightAt(x,z),contains:containsCover,density:coverDensity,exclude:(x,z)=>excludeCover(x,z,6)}),createField:spots=>assets.createRockField(coverRoot,spots)}):null;
 // Technical orientation line only: the corridor has terrain, not an approved road.
 const routePoints=link.xs.map(x=>[x,midpoint(link.crossSection(x))]);
 const routeMeters=routePoints.reduce((sum,p,i)=>i?sum+Math.hypot(p[0]-routePoints[i-1][0],p[1]-routePoints[i-1][1]):0,0);
 const colliders=[...west.colliders],destinations=[...west.testDestinations],features=[...west.mapFeatures,{kind:"qa-route",points:routePoints}],points=[...(west.pointsOfInterest||[])];
 const ownerCourse=ownerExpedition?(()=>{
  const osilon=createOsilonPlan(trail),target=link.east.toWorld([osilon.x,0,osilon.z]);
  const course=ownerFlightCourse(link,target);
  points.push({id:"owner-east-gate",name:"Planícies · virada para o corredor leste",position:[course.west.x,west.heightAt(course.west.x,course.west.z),course.west.z],technical:true},
   {id:"owner-osilon-arrival",name:"Osilon · clareira de chegada",position:target,technical:true});
  return course;
 })():null;
 const status={mode:"solo-technical-preview",productionEnabled:false,walkRoute:{kind:"qa-route",meters:routeMeters,eastWestMeters:link.length,canonical:false,road:false,from:"plains-east-edge",to:"forest-west-edge"},forest:"unloaded",revision:0,sector:"palancar",resident:[],total:link.cells,forestError:null,environment:"spatial blend to existing forest profile",forestAtmosphereWeight:0,forestFogWeight:0,coverFadeMeters:480,groundCover:{status:cover?"approved-meadow-models":"source-unavailable",material:assets?.meadowMaterial?"approved-meadow-pbr":"existing-road-fallback",residentCells:0,instances:0},stoneCover:{status:stones?"approved-rock-models":"source-unavailable",residentCells:0,instances:0},companion:mountedEastQA?"private solo mounted candidate":"shared existing solo companion; no mounted flight validation"};
 const bounds=[wb[0],Math.min(wb[1],fb[1]),fb[2],Math.max(wb[3],fb[3])];
 function sectorAt(x,z){
  if(inside(wb,x,z))return "palancar";
  if(Number.isFinite(link.heightAt(x,z)))return "corridor";
  if(inside(fb,x,z))return "forest";return "unavailable";
 }
 function heightAt(x,z){
  const sector=sectorAt(x,z);
  if(sector==="palancar")return west.heightAt(x,z);
  if(sector==="corridor")return link.heightAt(x,z);
  if(sector==="forest"&&forest){const p=link.east.toLocal([x,0,z]),y=forest.heightAt(p[0],p[2]);return Number.isFinite(y)?y+forestOrigin[1]:NaN;}
  return NaN;
 }
 const addQA=(key,id,label,x,z)=>{const y=heightAt(x,z);if(!Number.isFinite(y))throw Error("Unsafe corridor QA position");destinations.push({key,id,label:label+" (blockout)",shortLabel:label,regionLabel:"Corredor leste · QA",position:[x,y,z],yaw:-Math.PI/2,technical:true});};
 addQA(45,"east-seam-west","Borda leste das planícies",link.x0-10,midpoint(link.crossSection(link.x0)));
 const middle=(link.x0+link.x1)/2;
 addQA(46,"east-link-mid","Centro do corredor",middle,midpoint(link.crossSection(middle)));
 addQA(47,"east-seam-forest","Chegada à floresta",link.x1-12,midpoint(link.crossSection(link.x1-12)));
 // Do not publish an invented canonical road. The global map reads the real heightfield and QA points.
 const keys=new Set(destinations.map(d=>d.key));if(keys.size!==destinations.length)throw Error("Duplicate corridor QA key");
 async function loadForest(){
  if(disposed||status.forest!=="unloaded")return;
  status.forest="loading";
  try{
   const candidate=await forestFactory();
   if(disposed){candidate.dispose();return;}
   try{
    const nextColliders=candidate.colliders.map(c=>link.east.worldCollider(c));
    // Region-local shortcut numbers can overlap (Therinsford already owns 21).
    const qaKeys=new Map([[21,51],[22,52],[23,53],[41,54],[42,55],[56,56],[57,57],[58,58],[59,59],[60,60],[61,61],[62,62]]);
    const nextDestinations=candidate.testDestinations.map(d=>({...link.east.worldDestination(d),key:qaKeys.get(d.key)}));
    if(nextDestinations.some(d=>!Number.isSafeInteger(d.key)))throw Error('Unregistered forest QA destination');
    if(nextDestinations.some(d=>keys.has(d.key)))throw Error("Duplicate forest destination");
    candidate.root.position.fromArray(forestOrigin);candidate.root.updateMatrixWorld(true);
    registerFoliage(candidate.root);
    colliders.push(...nextColliders);destinations.push(...nextDestinations);
    for(const d of nextDestinations)keys.add(d.key);
    features.push(...candidate.mapFeatures.map(f=>link.east.worldFeature(f)));
    points.push(...nextDestinations.map(d=>({id:d.id,name:d.label,position:d.position})));
    for(const p of candidate.pointsOfInterest||[])if(p.id?.startsWith("osilon-")&&!points.some(q=>q.id===p.id))points.push({...p,position:link.east.toWorld(p.position)});
    forest=candidate;
    forestColliders=nextColliders;
    if(mountedEastQA)for(const site of candidate.companionLandingSites||[]){
     const [x,y,z]=link.east.toWorld([site.x,candidate.heightAt(site.x,site.z),site.z]);
     if([x,y,z].every(Number.isFinite)&&!Number.isFinite(candidate.flightCanopyAt?.(site.x,site.z,28)))points.push({id:site.id||"dwv-mounted-clearing",name:site.label||"Clareira de pouso · Du Weldenvarden",position:[x,y,z]});
    }
    flightRoute=mountedEastQA?null:makeEastLinkFlight({link,heightAt,landingSite:candidate.companionLandingSites?.[0],forestOrigin});
    status.flightQA=mountedEastQA?"authorized mounted flight":flightRoute?"guided-proxy-route-available":"no-safe-route-declared";
    // Re-evaluate cells sampled while the forest was still unavailable.
    cover?.dispose();stones?.dispose();
    status.forestAssets={osilon:candidate.assetStatus?.osilon||null,interiorExtension:candidate.assetStatus?.interiorExtension||null,approachCover:candidate.assetStatus?.approachCover||null,treeParity:candidate.assetStatus?.treeParity||null,version:candidate.version||null,soilTransition:candidate.assetStatus?.replacementAssets?.soilTransition||"not-reported",meadowOwnership:candidate.assetStatus?.replacementAssets?.meadowOwnership||"not-reported",sourceTrunks:candidate.assetStatus?.sourceTreeMeshes?.active===true,trunkFit:candidate.assetStatus?.sourceTreeMeshes?.fit||null,edgeTrees:candidate.assetStatus?.westApproach?.edgeTrees??null};
    status.forest="ready";status.revision++;notify("Prévia da floresta carregada · passagem técnica disponível.");
   }catch(e){candidate.dispose();throw e;}
  }catch(e){status.forest="failed";status.forestError=String(e);notify("Falha na prévia da floresta. A passagem permanece bloqueada.");console.error(e);}
 }
 function flightCollidersAt(x,_z,radius){return x-radius<=link.x0?west.colliders:x+radius>=link.x1?forestColliders:[];}
 function flightCanopyAt(x,z,radius){
  if(!forest?.flightCanopyAt||x+radius<link.x1)return -Infinity;
  const p=link.east.toLocal([x,0,z]);
  return forest.flightCanopyAt(p[0],p[2],radius)+forestOrigin[1];
 }
 function update(dt,context){
  if(disposed)return;
  const p=context?.player?.root?.position;if(!p)return;
  stream.update(p.x,p.z);
  cover?.update(p.x,p.z,context.camera,dt);if(cover)Object.assign(status.groundCover,cover.snapshot());
  stones?.update(p.x,p.z,context.camera,dt);if(stones)Object.assign(status.stoneCover,stones.snapshot());
  const snapshot=stream.snapshot();status.resident=snapshot.resident;status.sector=sectorAt(p.x,p.z);
  const a=forest?Math.max(0,Math.min(1,(p.x-(link.x1-150))/(150+768))):0;status.forestAtmosphereWeight=a*a*(3-2*a);
  // Keep distant trees visible from the open plains; close the haze deeper inside the approach.
  const f=forest?Math.max(0,Math.min(1,(p.x-link.x1-100)/668)):0;status.forestFogWeight=f*f*(3-2*f);
  // Request only in the vicinity of the forest; retain it for this QA session
  // so its registered render materials remain valid. Palancar NPC state remains intact.
  if(p.x>=link.x1-4500)void loadForest();
  west.root.visible=p.x<link.x0+7200;
  west.update(dt,context);
  if(forest){
   forest.root.visible=p.x>link.x1-7200;
   const v=link.east.toLocal([p.x,p.y,p.z]);
   forest.update(dt,{...context,worldPlayer:context.player,player:{root:{position:{x:v[0],y:v[1],z:v[2]}}}});
  }
 }
 const audio={...west.audioProfile,
  surfaceAt(x,z,room){const s=sectorAt(x,z);if(s==="palancar")return west.audioProfile?.surfaceAt?.(x,z,room)||"dirt";return "dirt";},
  acousticAt(x,z){const s=sectorAt(x,z);if(s==="palancar")return west.audioProfile?.acousticAt?.(x,z)||{canopy:0,exposure:1,zone:"open"};
   if(s==="forest"&&forest){const p=link.east.toLocal([x,0,z]);return forest.audioProfile.acousticAt(p[0],p[2]);}return {canopy:0,exposure:1,zone:"open"};},
  waterAt(x,z,y){return sectorAt(x,z)==="palancar"?west.audioProfile?.waterAt?.(x,z,y)||null:null;}
 };
 return {...west,id:"east-link-qa",version:"0.1.0-runtime-technical-preview",root,colliders,testDestinations:destinations,pointsOfInterest:points,mapFeatures:features,regionBounds:bounds,heightAt,sectorAt,audioProfile:audio,ownerFlightCourse:ownerCourse,mountedFlightCanopyAt:mountedEastQA?flightCanopyAt:null,mountedFlightCollidersAt:mountedEastQA?flightCollidersAt:null,
  // This is not the guided-flight / private dragon test. Preserve existing
  // actors, stacked supports, NPC state, time, inventory, interactions.
  environmentTransition(){return {target:forest?.environmentProfile||null,weight:status.forestAtmosphereWeight,fogWeight:status.forestFogWeight,targetBase:(forest?.spawnPoints?.[0]?.position?.[1]??0)+forestOrigin[1]};},get flightTestRoute(){return flightRoute;},assetStatus:{...west.assetStatus,eastLinkQA:status},update,
  dispose(){if(disposed)return;disposed=true;cover?.dispose();stones?.dispose();stream.dispose();forest?.dispose();west.dispose();worldRoot.remove(root);}
 };
}
export async function createEleaScene(context){
 const T=context.THREE,root=new T.Group();root.name="ELEA · technical east connection";context.worldRoot.add(root);
 let west=null;
 try{
  west=await createWest({...context,worldRoot:root});
  return mountEastLink({T,worldRoot:context.worldRoot,root,west,forestSampler:context.extendForestQA?interiorHeightAt:forestHeight,forestBounds:context.extendForestQA?FOREST_QA_BOUNDS:FOREST_BOUNDS,
   forestFactory:()=>createForest({...context,worldRoot:root,onProgress:()=>{},sharedGround:{material:west.sharedLandscapeAssets?.meadowMaterial,origin:FOREST_ORIGIN,meadowFactory:west.sharedLandscapeAssets?.meadowAvailable?west.sharedLandscapeAssets.createMeadowField:null}}),lowMemory:context.lowMemory,mountedEastQA:context.mountedEastQA,ownerExpedition:context.ownerExpedition,notify:context.notify,registerFoliage:context.registerFoliage});
 }catch(e){west?.dispose();context.worldRoot.remove(root);throw e;}
}
