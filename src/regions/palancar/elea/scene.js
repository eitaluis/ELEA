import {scanRistvakLanding} from "./modules/ristvak-access-survey.js?v=saphira-envelope-qa-v1-20261202";
import {roadX,riverX,REGION_BOUNDS} from "./modules/topography-ristvak-v1.js";
import {buildUtgardReview} from "./modules/utgard-review.js?v=utgard-view-v2-20261202";
import { CARVAHALL_AUTUMN } from "./modules/autumn.js";
import { CARVAHALL_AUDIO_PROFILE } from "./audio-profile.js?v=palancar-topology-cache-v1-20261202";
import { buildCarvahallBlockout } from "./modules/settlement.js?v=mobile-entry-v5-20261202";
import { CARVAHALL_NPC_POPULATION } from "./npc-population.js?v=station-audio-v1-20261202";

export async function createEleaScene(context) {
  if (!context?.THREE || !context?.worldRoot) {
    throw new Error("Carvahall precisa de THREE e worldRoot do runtime ELEA.");
  }
  const { THREE, worldRoot } = context;
  const root = new THREE.Group();
  root.name = "Carvahall · vila modular original";
  worldRoot.add(root);
  const local = await buildCarvahallBlockout(THREE, root, context.notify || (() => {}), context.renderer || null, context.onProgress || (() => {}), worldRoot, {lowMemory:context.lowMemory,fireFixtures:context.fireFixtures,firePreview:context.firePreview});

  const utgard=buildUtgardReview(THREE,root,local.heightAt,local.walkableSurfaces[0].bounds,context.renderer||null,!!context.interiorPreview);
  local.assetStatus.utgard=utgard.status;
  return {
    id: "carvahall",
    version: "0.17.0-stacked-interior-preview",
    environmentProfile: {...CARVAHALL_AUTUMN,hdrFile:local.skyFile},
    audioProfile: CARVAHALL_AUDIO_PROFILE,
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
    mapFeatures:[{kind:"water",points:Array.from({length:241},(_,i)=>{const z=-2200+(REGION_BOUNDS[3]+2200)*i/240;return [riverX(z),z];})},{kind:"road",points:Array.from({length:241},(_,i)=>{const z=-130+(REGION_BOUNDS[3]+130)*i/240;return [roadX(z),z];})}],
    assetStatus: local.assetStatus,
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
