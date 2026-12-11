import {planVillageLights,createVillageLights} from "./village-lights.mjs?v=village-lights-v1-20261204-village-light-batching-20261204";
import {buildBridgeStructure} from "./therinsford-bridge.js?v=therinsford-bridge-v1-20261204";
import {buildTherinsford,therinsfordBuildings} from "./therinsford-blockout.js?v=therinsford-stable-v3-20261203-therinsford-homes-v1-20261204";
import {fetchSpineRelief} from "./spine-relief.js";
import {southDestinations} from "./south-palancar.js?v=palancar-arrival-v1-20261203";
import {upperDestinations,upperFlightRoute} from "./upper-spine.js?v=palancar-topology-cache-v1-20261202";
import {loadPolyHavenEnvironment,prefetchPolyHavenMetadata} from "./polyhaven.js?v=forest-cover-parity-v1-boot-decorative-rock-v17-poly-rock-detail-qa1-parity1";
import {REGION_BOUNDS,setPreparedTerrain,setSpineRelief,roadX,riverX,riverHalfWidth,heightAt as terrainHeightAt} from "./topography-ristvak-v1.js";
import {fetchPreparedTerrain,PREPARED_BASE,PREPARED_SHA} from "./prepared-palancar.js";
import {createGarrowFarm,farmTestDestinations,farmPlan} from "./garrow-farm.js?v=palancar-arrival-v1-20261203";
import { createCarvahallMaterials } from "./materials.js";
import { buildCarvahallLandscape } from "./landscape.js?v=therinsford-bridge-v1-20261204-elea-mobile-v19-20261211b";
import { buildCarvahallArchitecture } from "./architecture.js?v=mobile-renderer-2-integrated-20261203-fire-placement-v1-fire-contact-pilot1-fire-qa2-homecandles-v1-elea-mobile-v19-20261211b";
import { addCarvahallNaturalAssets } from "./natural-assets.js?v=forest-cover-parity-v1-mobile-view-stream-v13-20261210-boot-critical-path-v14-20261210-elea-mobile-v19-20261211b";

export async function buildCarvahallBlockout(THREE, root, notify = () => {}, renderer = null, onProgress = () => {}, worldScene = root.parent, {lowMemory,fireFixtures,firePreview=false,deferRocks=false,skipSky=false} = {}) {
  const materials = createCarvahallMaterials(THREE);
  onProgress("CARREGANDO RELEVO DO VALE",.02);
  const polyOptions={skipSky,deferRocks};
  const polyMetadata=renderer?prefetchPolyHavenMetadata(polyOptions):null;
  const terrainPromise=renderer?Promise.all([fetchPreparedTerrain(),fetchSpineRelief()]):Promise.resolve([{values:null,status:"not-requested-no-renderer"},{data:null,status:"not-requested-no-renderer"}]);
  // Foam texture is an optional color mask; it never affects collision.
  let foamTexture=null,foamStatus="not-requested";
  const foamPromise=(async()=>{if(renderer){
   let late=false,timer;
   try{const pending=new THREE.TextureLoader().loadAsync(PREPARED_BASE+"Foam001-mask.png").then(texture=>{if(late){texture.dispose();throw Error("late foam");}return texture;});
    foamTexture=await Promise.race([pending,new Promise((_,reject)=>{timer=setTimeout(()=>{late=true;reject(Error("foam timeout"));},10000);})]);
    foamTexture.colorSpace=THREE.NoColorSpace;foamTexture.wrapS=foamTexture.wrapT=THREE.RepeatWrapping;foamTexture.needsUpdate=true;foamStatus="prepared-mask-loaded";
   }catch(e){foamStatus="procedural-fallback: "+String(e.message||e);}finally{clearTimeout(timer);}
  }
  })();
  const [prepared,spine]=await terrainPromise;setPreparedTerrain(prepared.values);setSpineRelief(spine.data);await foamPromise;
  const mobile=lowMemory??(typeof navigator!=="undefined"&&(navigator.maxTouchPoints>0||(typeof window!=="undefined"&&window.matchMedia("(max-width: 760px)").matches)));
  onProgress("CONSTRUINDO TERRENO E RIOS",.07);
  const landscape = buildCarvahallLandscape(THREE, root, materials,foamTexture,renderer,{mobile});
  const loadNatural=()=>addCarvahallNaturalAssets(THREE,root,renderer,landscape.heightAt,onProgress,worldScene,{lowMemory:mobile}),loadPoly=()=>loadPolyHavenEnvironment(THREE,root,renderer,mobile?"mobile":"desktop",onProgress,polyMetadata,polyOptions);
  const [naturalAssets,poly]=renderer?(mobile?[await loadNatural(),await loadPoly()]:await Promise.all([loadNatural(),loadPoly()])):[{status:{},update(){},dispose(){}},{status:{},surfaceMaterials:{},metrics:{},skyFile:null,dispose(){}}];
  const granite=naturalAssets.graniteMaterial,frost=naturalAssets.frostMaterial;
  landscape.setSurfaceMaterials({...poly.surfaceMaterials,...(!poly.surfaceMaterials.cliff?.map&&granite?{cliff:{map:granite.map,normalMap:granite.normalMap,roughnessMap:granite.roughnessMap,orm:true,tile:2}}:{}),...(poly.surfaceMaterials.cliff?.map&&granite?{granite:{map:granite.map}}:{}),...(frost?{frost:{map:frost.map}}:{})});
  if(poly.rocksLoaded)landscape.disableFallbackRocks();

  if (naturalAssets.meadowMaterial) landscape.setGroundMaterial(naturalAssets.meadowMaterial);
  if (naturalAssets.roadMaterial) landscape.setRoadMaterial(naturalAssets.roadMaterial);
  if (naturalAssets.status?.spruce) landscape.disableFallbackTrees();
  if (naturalAssets.status?.grass || naturalAssets.status?.meadowGrass) landscape.disableFallbackGrass();
  if (naturalAssets.status?.ridge) landscape.disableFallbackMountains();

  onProgress("MONTANDO CASAS E INTERIORES",.94);
  const architecture = buildCarvahallArchitecture(THREE, root, materials, notify, landscape.heightAt,renderer,{fireFixtures,firePreview,mobile});
  const garrow=createGarrowFarm(THREE,root,landscape.heightAt,renderer,notify,{mobile});
  const therinsford=buildTherinsford(THREE,root,materials,landscape.heightAt,roadX,notify,renderer);
  const bridge=buildBridgeStructure(THREE,root,materials,roadX,landscape.heightAt,terrainHeightAt);
  const baseColliders=[...architecture.colliders,...garrow.colliders,...therinsford.colliders,...bridge.colliders];
  const lightingPlan=planVillageLights({carvahall:architecture.structures,therinsford:therinsfordBuildings(roadX).map(b=>({...b,floorY:therinsford.interiorZones.find(r=>r.id===b.id)?.floorY??therinsford.heightAt(b.x,b.z)})),farm:farmPlan(),roadX,riverX,riverHalfWidth,heightAt:therinsford.heightAt,colliders:baseColliders});
  const villageLights=renderer&&fireFixtures?createVillageLights(THREE,root,fireFixtures,materials.darkWood,lightingPlan,{mobile}):null;

  return {
    colliders: [...baseColliders,...(villageLights?.colliders||[])],
    interactables: [...architecture.interactables,...garrow.interactables,...therinsford.interactables],
    combatItems:architecture.combatItems,
    getNpcActionObjects:()=>[...architecture.getNpcActionObjects(),...garrow.getNpcActionObjects()],
    testDestinations:[...farmTestDestinations(landscape.heightAt),...upperDestinations(),...southDestinations(roadX,riverX,landscape.heightAt),...therinsford.testDestinations,...landscape.plains.destinations],
    flightTestRoute:upperFlightRoute(),
    interiorZones:[...architecture.interiorZones,...garrow.interiorZones,...therinsford.interiorZones],
    pointsOfInterest: [...architecture.pointsOfInterest,...landscape.pointsOfInterest,...landscape.plains.destinations.map(d=>({id:d.id,name:d.label,category:"technical",position:d.position,status:"technical-blockout"}))],
    plains:landscape.plains,
    sharedLandscapeAssets:{meadowMaterial:naturalAssets.meadowMaterial||null,createMeadowField:naturalAssets.createSharedMeadowField?.bind(naturalAssets)||null,meadowAvailable:!!naturalAssets.status?.meadowGrass,get rockAvailable(){return !!poly.rocksLoaded;},createRockField:poly.createRockField?.bind(poly)||null},
    walkableSurfaces: [
      { id: "palancar-valley-rolling-ground", type: "terrain", bounds: [REGION_BOUNDS[0],REGION_BOUNDS[1],REGION_BOUNDS[2],landscape.plains.end], heightAt: therinsford.heightAt }
    ],
    heightAt: therinsford.heightAt,
    assetStatus: {spineRelief:{status:spine.status,sourceCommit:spine.sourceCommit,reason:spine.reason??null},preparedPackage:{sha:PREPARED_SHA,terrain:prepared.status,foam:foamStatus},...naturalAssets.status,polyHaven:poly.status,polyHavenFiles:poly.metrics,topography:landscape.stats,garrow:garrow.status,therinsford:therinsford.status,therinsfordBridge:bridge.status,villageFurniture:architecture.furnitureStatus,staticArchitecture:architecture.staticBatch,firePilot:architecture.firePilot,get villageLights(){return villageLights?.snapshot()||{planned:lightingPlan.specs.length,rejected:lightingPlan.rejected,notRequested:true};},get ruralVegetation(){return naturalAssets.status.ruralVegetation;},get regionalForest(){return naturalAssets.status.ruralVegetation?.trees;}},
    skyFile: poly.skyFile,
    async startDeferredDecorativeAssets(){
      if(await poly.startDeferredRocks?.())landscape.disableFallbackRocks();
    },
    update(dt, context = {}) {
      landscape.update(dt, context);
      architecture.update(dt, context);
      garrow.update(dt,context);
      therinsford.update(dt,context);
      villageLights?.update(dt,context);
      naturalAssets.update(context.camera, dt);
      poly.update?.(context.camera,dt);
    },
    dispose() {
      villageLights?.dispose();
      bridge.dispose();
      therinsford.dispose();
      garrow.dispose();
      architecture.dispose();
      landscape.dispose();
      naturalAssets.dispose();
      poly.dispose();
      materials.dispose();
      root.clear();
    }
  };
}
