import {scanRistvakLanding} from "./modules/ristvak-access-survey.js?v=saphira-envelope-qa-v1-20261202";
import {roadX,riverX,REGION_BOUNDS} from "./modules/topography-ristvak-v1.js";
import {buildUtgardReview} from "./modules/utgard-review.js?v=utgard-view-v2-20261202-ristvak-summit-v1-20261204";
import { CARVAHALL_AUTUMN } from "./modules/autumn.js?v=forest-cover-parity-v1";
import { CARVAHALL_AUDIO_PROFILE } from "./audio-profile.js?v=palancar-topology-cache-v1-20261202";
import { buildCarvahallBlockout } from "./modules/settlement.js?v=therinsford-bridge-v1-20261204-village-lights-v1-20261204-therinsford-homes-v1-20261204-village-light-batching-20261204-mobile-view-stream-v13-20261210-boot-decorative-rock-v17-20261211-elea-mobile-v19-20261211a";
import { CARVAHALL_NPC_POPULATION } from "./npc-population.js?v=therinsford-stable-v3-20261203-fire-contact-pilot1-therinsford-homes-v1-20261204";

export async function createEleaScene(context) {
  if (!context?.THREE || !context?.worldRoot) {
    throw new Error("Carvahall precisa de THREE e worldRoot do runtime ELEA.");
  }
  const { THREE, worldRoot } = context;
  const root = new THREE.Group();
  root.name = "Carvahall · vila modular original";
  worldRoot.add(root);
  const local = await buildCarvahallBlockout(THREE, root, context.notify || (() => {}), context.renderer || null, context.onProgress || (() => {}), worldRoot, {lowMemory:context.lowMemory,fireFixtures:context.fireFixtures,firePreview:context.firePreview,deferRocks:context.deferDecorativeAssets,skipSky:context.skipHdrMetadata});

  const utgard=buildUtgardReview(THREE,root,local.heightAt,local.walkableSurfaces[0].bounds,context.renderer||null,!!context.interiorPreview);
  local.assetStatus.utgard=utgard.status;
  const plains=local.plains;
  const regionalAudio={...CARVAHALL_AUDIO_PROFILE,acousticAt(x,z){return z>plains.start?{canopy:0,exposure:.85,zone:"open"}:CARVAHALL_AUDIO_PROFILE.acousticAt(x,z);},surfaceAt(x,z,room=null){if(z<=plains.start||room)return CARVAHALL_AUDIO_PROFILE.surfaceAt(x,z,room);return Math.abs(x-plains.roadX(z))<3.4||Math.abs(x-plains.riverX(z))<plains.riverHalfWidth(z)+6?"gravel":"dirt";},waterAt(x,z,y){if(z<=plains.start)return CARVAHALL_AUDIO_PROFILE.waterAt(x,z,y);return Math.abs(x-plains.riverX(z))<125?{x:plains.riverX(z),y,z,waterfall:false}:null;}};
  return {
    id: "carvahall",
    version: "0.18.0-plains-exit-blockout",
    environmentProfile: {...CARVAHALL_AUTUMN,hdrFile:local.skyFile},
    audioProfile: regionalAudio,
    root,
    colliders: [...local.colliders,...utgard.colliders],
    interactables: local.interactables,
    walkableSurfaces: [...local.walkableSurfaces,...utgard.walkableSurfaces],
    pointsOfInterest: [...local.pointsOfInterest,...utgard.points],
    portals: [],
    testDestinations:[...local.testDestinations,...utgard.destinations.filter(d=>!local.testDestinations.some(v=>v.key===d.key))],
    flightTestRoute:local.flightTestRoute,
    interiorZones:[...local.interiorZones,...utgard.interiorZones],
    spawnPoints: [{ id: "south-village-entry", position: [0, local.heightAt(0, 60), 60], yaw: Math.PI }],
    heightAt: local.heightAt,
    regionBounds: local.walkableSurfaces[0].bounds,
    mapFeatures:[{kind:"water",points:[...Array.from({length:241},(_,i)=>{const z=-2200+(REGION_BOUNDS[3]+2200)*i/240;return [riverX(z),z];}),...plains.riverPoints.slice(1)]},{kind:"road",points:[...Array.from({length:241},(_,i)=>{const z=-130+(REGION_BOUNDS[3]+130)*i/240;return [roadX(z),z];}),...plains.roadPoints.slice(1)]}],
    assetStatus: local.assetStatus,
    sharedLandscapeAssets:local.sharedLandscapeAssets,
    startDeferredDecorativeAssets:local.startDeferredDecorativeAssets,
    plains:local.plains,
    // Explicit offline diagnostics only; no destination or landing registration.
    surveySummitLanding:radius=>scanRistvakLanding(local.heightAt,local.walkableSurfaces[0].bounds,utgard.status.survey,{radius,searchRadius:320,grid:8,drop:180}),
    npcPopulation: CARVAHALL_NPC_POPULATION,
    // Lazy nonvisual preparation only; no public NPCs or map markers.
    prepareWestEncounterLayout: async candidate => (await import("../west-encounters/scene-layout.mjs?v=west-behavior-v2")).prepareWestEncounterLayout({terrainHeight:local.heightAt,colliders:[...local.colliders,...utgard.colliders],candidate}),
    getNpcActionObjects:local.getNpcActionObjects,
    combatItems:local.combatItems,
    update(dt,context){local.update(dt,context);utgard.update(context);},
    dispose() {
      utgard.dispose();
      local.dispose();
      worldRoot.remove(root);
    }
  };
}
