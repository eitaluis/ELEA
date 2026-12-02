import { CARVAHALL_AUTUMN } from "./modules/autumn.js";
import { CARVAHALL_AUDIO_PROFILE } from "./audio-profile.js";
import { buildCarvahallBlockout } from "./modules/settlement.js";
import { CARVAHALL_NPC_POPULATION } from "./npc-population.js";

export async function createEleaScene(context) {
  if (!context?.THREE || !context?.worldRoot) {
    throw new Error("Carvahall precisa de THREE e worldRoot do runtime ELEA.");
  }
  const { THREE, worldRoot } = context;
  const root = new THREE.Group();
  root.name = "Carvahall · vila modular original";
  worldRoot.add(root);
  const local = await buildCarvahallBlockout(THREE, root, context.notify || (() => {}), context.renderer || null, context.onProgress || (() => {}), worldRoot);

  return {
    id: "carvahall",
    version: "0.13.0-therinsford-technical-blockout",
    environmentProfile: {...CARVAHALL_AUTUMN,hdrFile:local.skyFile},
    audioProfile: CARVAHALL_AUDIO_PROFILE,
    root,
    colliders: local.colliders,
    interactables: local.interactables,
    walkableSurfaces: local.walkableSurfaces,
    pointsOfInterest: local.pointsOfInterest,
    portals: [],
    testDestinations:local.testDestinations,
    flightTestRoute:local.flightTestRoute,
    interiorZones:local.interiorZones,
    spawnPoints: [{ id: "south-village-entry", position: [0, local.heightAt(0, 60), 60], yaw: Math.PI }],
    heightAt: local.heightAt,
    regionBounds: local.walkableSurfaces[0].bounds,
    assetStatus: local.assetStatus,
    npcPopulation: CARVAHALL_NPC_POPULATION,
    // Lazy nonvisual preparation only; no public NPCs or map markers.
    prepareWestEncounterLayout: async () => (await import("../west-encounters/scene-layout.mjs?v=west-prep-v1")).prepareWestEncounterLayout({terrainHeight:local.heightAt,colliders:local.colliders}),
    getNpcActionObjects:local.getNpcActionObjects,
    combatItems:local.combatItems,
    update: local.update,
    dispose() {
      local.dispose();
      worldRoot.remove(root);
    }
  };
}
