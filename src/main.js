import {bindOwnerGuide} from "./core/owner-expedition-guide.mjs?v=owner-guide-3";
import {createDrogonEncounterFX} from "./core/drogon-encounter.mjs?v=drogon-roar-1";
import {ownerExpeditionAuthorized,ownerExpeditionInvite,clearOwnerExpeditionInvite} from "./core/owner-expedition.mjs?v=owner-expedition-1";
import {attachAncientMagic} from "./magic/ancient-magic.js?v=owner-motions-1";
import {setMobileHudFlags} from "./ui/mobile-hud.mjs?v=mobile-hud-v1";
import {createSequenceRehearsal,climbQASample,sequenceQACamera} from "./core/black-dragon-sequence-qa.mjs?v=v7-rehearsal-camera-v3";
import {createRegionalEnvironment,blendRegionalCinema} from "./core/regional-environment.mjs?v=forest-light-parity-v1-cinematic-baseline-v17-20261203";
import {createSurfaceNavigator} from "./core/stacked-surfaces.js?v=stacked-surfaces-v1-20261202";
import {createCinematicLook,cinematicRegionProfile} from "./core/cinematic-look.mjs?v=forest-light-parity-v1";
import {createEleaRenderer,safeGraphicsSearch,offerSafeGraphicsRetry,useSafeGraphics} from "./core/webgl-startup.mjs?v=mobile-safe-boot-v4-20261202";
import {privateGameExpected,privateSoloRequested,privateIntegratedFlightRequested,privateEastMountedRequested,privateV24Requested,privateV6SoloPilot,loadCurrentPrivateSaphira,companionAccess,publicSoloPreview,entryChoice} from "./core/private-game-entry.mjs?v=private-expedition-20261211a-east-mounted-solo-v1-saphira-entry-version-v2";
import {bootJournal} from "./core/boot-journal.mjs?v=mobile-responsiveness-v16-20261211";
import {uniqueGeometryBytes} from "./core/mobile-render-resources.mjs?v=mobile-renderer-2-residency-20261203";
import {MOBILE_RENDER_PROFILE,createMobileRenderPolicy} from "./core/mobile-render-profile.mjs?v=mobile-responsiveness-v16";
import {frameCheckpoint} from "./core/mobile-frame-budget.mjs?v=mobile-frame-v9";
import {mobileEntryPhase,deferredEntryReady,mobileFramePacer} from "./core/mobile-entry.mjs?v=mobile-entry-v16";
import {applyEntryView} from "./core/mobile-entry-guard.mjs?v=mobile-entry-guard-v12-20261203";
import {createMobileGpuWarmup} from "./core/mobile-gpu-warmup.mjs?v=mobile-resident-v11-20261203";
import {createInteriorLightingPreview} from "./core/interior-lighting-preview.js?v=interior-preview-9760b8f";
import {createGuidedFlight} from "./core/flight-test.js?v=igualda-upper-v1";
import {createMountedFlightPilot,proxyAirFloor,mountReach,withinMountReach,mountedCameraDistance,mountedLookFrame} from "./core/mounted-flight-pilot.js?v=drogon-planagem-1-drogon-speed-1-drogon-orbit-controls-1-saphira-bge-v7-sequence-qa-v1";
import {createMountedFlightFX} from "./core/mounted-flight-fx.mjs?v=drogon-speed-1-private-expedition-20261211a";
import {createLocalWaterReflection} from "./core/local-water-reflection.js?v=day-night-v9-20261202";
import {createAmbientParticles} from "./core/ambient-particles.js?v=forest-light-parity-v1";
import {createFireFixtures} from "./core/fire-fixtures.mjs?v=forge-audio-v1-20261202-fire-placement-v1-fire-contact-pilot1-torch-v1-village-lights-v1-20261204-brazier-verified-v1";
import {createRainWeather} from "./core/rain-weather.mjs?v=weather-puddle-preview-v15-20261203";
import {createWorldWeather} from "./core/world-weather.mjs?v=storm-preview-v16-20261203";
import {createWorldTime} from "./core/world-time.mjs?v=day-night-fast-fire-v10-20261202";
import {createDayNight} from "./core/day-night.mjs?v=storm-preview-v16-20261203-fire-placement-v1-night-readability-v1-20261204";
import {createLivingLight} from "./core/living-light.js?v=storm-preview-v16-20261203";
import {createEnvironmentSky} from "./core/environment.js?v=mobile-safe-boot-v4-20261202";
import {createRenderPipeline,createTrackingShadows} from "./core/render-pipeline.js?v=mist-rain-response-v14-20261202";
import * as THREE from "three";
import {bindSceneEquipment} from "./core/scene-equipment.js?v=forge-pickup-20261201";
import {CompanionDefense} from "./core/companion-defense.js?v=saphira-native-recall-20261202";
import {CompanionRecall} from "./core/companion-recall.js?v=saphira-v24-ground-motion-v1-20261204";
import {createReactiveWorld} from "./core/reactive-world.js?v=west-behavior-v2-20261202-torch-v1";
import {PrivateSession} from "./multiplayer/client.mjs?v=saphira-v24-private-presence-v1-20261204";
import {RemoteActors,selectLocalActor} from "./multiplayer/actors.mjs?v=inventory-shared-v1-20261203-torch-v1";
import {createLobby} from "./multiplayer/lobby.mjs?v=owner-expedition-1-elea-ui-a-v1-20261203";
import { RiderInventory } from "./core/rider-inventory.js?v=inventory-shared-v1-20261203-torch-v1";
import {mapDirectoryMetadata} from "./regions/map-directory.mjs?v=map-directory-v1-20261203-map-atlas-v2-20261203-map-atlas-frames-v3-20261203";
import { bindQuickMenu } from "./ui/quick-menu.js?v=ristvak-inspection-v1-20261204-east-walk-trace-v1-flight-map-v1-bge-v7-mobile-hud-v1";
import {inspectionLevels} from "./core/interior-inspection.mjs?v=ristvak-inspection-v1-20261204";
import {activeRegion,otherRegion,connectedRegionPreview,previewURL,regionPreviewAllowed,FOREST,EAST_LINK_QA} from "./core/region-preview.mjs?v=owner-guide-3-owner-expedition-1-osilon-terraces-1-east-mounted-solo-v1-boot-decorative-rock-v17-20261211-therinsford-bridge-v1-20261204-village-lights-v1-20261204-therinsford-homes-v1-20261204-village-light-batching-20261204-east-walk-trace-v1-forest-depth-v2-ristvak-summit-v1-20261204-osilon-site-qa-v1-osilon-pack-a-qa-v1-mobile-view-stream-v13-20261210-boot-critical-path-v14-20261210-elea-mobile-v19-20261211b-forest-cache-sync-20261211c";
import {roomAt,indoorFrame,exteriorRoomLimit,canReachInterior,indoorHeadroom} from "./core/interior-camera.js?v=stacked-surfaces-v1-20261202";
import {safeTestPoint,testKey,shortcutLabel,elevatedTestView} from "./core/test-travel.js?v=utgard-view-v2-20261202";
import { InputController } from "./core/input.js?v=drogon-abilities-1-saphira-flight-control-v2-mobile-ground-camera-v1-carter-ground-v2";
import { WorldAudio } from "./core/world-audio.js?v=drogon-roar-1-fauna-recordings-v2-20261204-regional-flight-foley-only-20261211b";
import { InteractionSystem } from "./core/interactions.js?v=interaction-guard-mount-v1-20261202";
import { VitalsController } from "./core/vitals.js?v=injury-recovery-20261201-magic-1";
import { VitalsHud } from "./ui/vitals-hud.js?v=regional-hud-20261201";
import { EragonActor } from "./player/eragon.js?v=owner-motions-1";
import { createSaphira } from "./player/saphira.js?v=elea-clean-proxy-20261130b";
import { CollisionWorld } from "./core/collision.js?v=stacked-surfaces-v1-20261202";
import { NpcRuntime } from "./npc/npc-runtime.js?v=owner-motions-1";

const ownerExpedition=ownerExpeditionAuthorized();
const integratedFlightQA=ownerExpedition||privateIntegratedFlightRequested(location.href);
const mountedEastQA=ownerExpedition||privateEastMountedRequested(location.href);
const currentRegion=activeRegion(location.search,{mountedEastQA});
const eastPreview=currentRegion.id===FOREST;
const eastLinkQA=currentRegion.id===EAST_LINK_QA;
let eastLinkRevision=0;
const REGION_SCENE_URL=currentRegion.scene;
document.getElementById("active-location").textContent=currentRegion.label;

const canvas = document.getElementById("world");
let mountedFlightFX=null,drogonFX=null;
const loading = document.getElementById("loading");
const loadingTitle = document.getElementById("loading-title");
const loadingMessage = document.getElementById("loading-message");
const loadingStatus = document.getElementById("loading-status");
const loadingProgress = document.getElementById("loading-progress");
const startButton = document.getElementById("start-button");
const errorMessage = document.getElementById("error-message");
const worldNotice = document.getElementById("world-notice");

const input = new InputController();
const mobileDevice = input.mobile || (navigator.maxTouchPoints>0 && /iPhone|iPad|iPod|Android/i.test(navigator.userAgent));
const safeRequested=useSafeGraphics(location.search,mobileDevice);
const mobilePixelRatio = safeRequested?MOBILE_RENDER_PROFILE.pixelRatio:.75;
document.body.classList.toggle("input-mobile", input.mobile);
const bootStarted = performance.now();
const bootTimings = {};
const loadingCard=document.querySelector(".loading-card");
const markLoadingPhase=phase=>{loadingCard.dataset.phase=String(phase);};
bootJournal.mark("webgl-create");
const graphics=createEleaRenderer(THREE,canvas,{mobile:mobileDevice,safeRequested,onAttempt:attempt=>bootJournal.mark("webgl-attempt",attempt)});
const renderer=graphics.renderer;
const mobileQuality=mobileDevice||graphics.safe;
const mobileRenderPolicy=mobileQuality?createMobileRenderPolicy({...MOBILE_RENDER_PROFILE,pixelRatio:mobilePixelRatio}):null;
const effectSearch=safeGraphicsSearch(location.search,graphics.safe);
bootJournal.mark("webgl-ready",graphics.mode);
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, mobileQuality ? mobilePixelRatio : 1.35));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
renderer.shadowMap.enabled = !graphics.safe;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const scene = new THREE.Scene();
const interiorPreview=!eastPreview&&new URLSearchParams(location.search).get("interiorPreview")==="1";
const saphiraLocalQA=!eastPreview&&new URLSearchParams(location.search).get("saphiraPreview")==="1";
let saphiraPreviewController=null;
let motionLabPanel=null;
let privateSoloCompanionAvailable=false,privateSaphiraAvailable=false,serverSaphiraVersion=null,nativeSaphiraFactory=null,nativeSaphiraInstance=null,nativeSaphiraPlacement=null;
const interiorLighting=createInteriorLightingPreview(THREE,scene,interiorPreview);
// Blue fallback remains visible until the cloud panorama has loaded.
scene.background = new THREE.Color(0x91b7d0);
scene.fog = new THREE.Fog(0xb4c9d5, 1350, 5600);

const camera = new THREE.PerspectiveCamera(62, window.innerWidth / window.innerHeight, 0.1, mobileQuality?MOBILE_RENDER_PROFILE.far:7200);
camera.position.set(0, 3.2, 5.4);

const hemisphere = new THREE.HemisphereLight(0xa9cce2, 0x5a624b, 1.72);
scene.add(hemisphere);
const sun = new THREE.DirectionalLight(0xffedcf, 2.5);
sun.position.set(110, 150, 80);
sun.castShadow = true;
sun.shadow.mapSize.set(1024, 1024);
sun.shadow.camera.near = 1;
sun.shadow.camera.far = 260;
sun.shadow.camera.left = -70;
sun.shadow.camera.right = 70;
sun.shadow.camera.top = 70;
sun.shadow.camera.bottom = -70;
scene.add(sun);
const environmentSky=createEnvironmentSky(THREE,renderer,scene,sun,hemisphere,{safe:graphics.safe});
const renderPipeline=createRenderPipeline(THREE,renderer,scene,camera,{mobile:mobileQuality,sun,forceSafe:graphics.safe});
const localWaterReflection=createLocalWaterReflection(THREE,renderer,scene,camera,{mobile:mobileQuality,search:effectSearch});
const cinematicLook=createCinematicLook(THREE,scene,renderer,sun,hemisphere,{search:effectSearch});
const livingLight=createLivingLight(THREE,scene,camera,sun,hemisphere,{mobile:mobileQuality,search:effectSearch,manageHemisphere:false});
const ambientParticles=createAmbientParticles(THREE,scene,camera,renderer,{mobile:mobileQuality,search:effectSearch});
let timeStorage=null;try{timeStorage=sessionStorage;}catch{}
const worldTime=createWorldTime(location.search,timeStorage);
const fireFixtures=createFireFixtures(THREE,scene,{mobile:mobileQuality,safe:graphics.safe,renderer});
const dayNight=createDayNight(THREE,scene,renderer,camera,sun,hemisphere,{safe:graphics.safe,enabled:new URLSearchParams(location.search).get("cycle")!=="0"});
const regionalEnvironment=createRegionalEnvironment(THREE,scene,renderer,sun,hemisphere);
let regionalCinemaWeight=-1,regionalCinemaTarget=null,regionalCinemaProfile=null,regionalLightTarget=null,regionalLightSource=null,regionalLightIndoor=null;
const trackingShadows=createTrackingShadows(THREE,scene,sun,mobileQuality);
const regionalAudioStudy=integratedFlightQA||new URLSearchParams(location.search).get("audioStudy")==="1";
const audio = new WorldAudio(THREE,{mobile:mobileQuality,regionalStudy:regionalAudioStudy});

// Shared renderer/lighting system; locality declares its own profile.
async function applyEnvironmentProfile(profile) {
  if (!profile) return;
  if (profile.fog) scene.fog = new THREE.Fog(profile.fog.color, profile.fog.near, profile.fog.far);
  if (scene.background?.isColor && Number.isInteger(profile.fallbackSky)) scene.background.setHex(profile.fallbackSky);
  if (profile.hemisphere) {
    hemisphere.color.setHex(profile.hemisphere.sky);
    hemisphere.groundColor.setHex(profile.hemisphere.ground);
    hemisphere.intensity = profile.hemisphere.intensity;
  }
  if (profile.sun) {
    sun.color.setHex(profile.sun.color);
    sun.intensity = profile.sun.intensity;
    sun.position.fromArray(profile.sun.position);
    // Cover the settlement around the origin with the lower-angle light.
    sun.shadow.camera.far = Math.max(260, sun.position.length() + 120);
    sun.shadow.camera.updateProjectionMatrix();
  }
  if (Number.isFinite(profile.exposure)) renderer.toneMappingExposure = profile.exposure;
  return await environmentSky.apply(profile);
}

const eragon = new EragonActor(THREE, scene,{lowMemory:mobileQuality,ownerAnimations:ownerExpedition});
const lobby=createLobby({startButton});
let multiplayer=null,remoteActors=null,selectedRider="eragon",joining=false,disposed=false,onlineAvailable=false;
const openDoors=new Set();
const isOnline=()=>!!multiplayer;
const actorState=root=>({position:root.position.toArray(),yaw:Math.atan2(Math.sin(root.rotation.y),Math.cos(root.rotation.y))});
// GitHub Pages remains a solo client; the HTTPS Node host exposes the private room.
const publicSolo=publicSoloPreview(location.href);
const worldWeather=createWorldWeather(location.search,{safe:graphics.safe,solo:publicSolo,reducedMotion:window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches??false});
const rainWeather=createRainWeather(THREE,scene,camera,{mobile:mobileQuality,enabled:["rain","dynamic","storm"].includes(worldWeather.snapshot().mode)});
const publicSaphira=false; // legacy diagnostic field: public solo never requests a private model
const firePreview=publicSolo&&!publicSaphira&&new URLSearchParams(location.search).get("firePreview")==="1";
const nativeGameRequired=privateGameExpected(location.href);
const privateSolo=privateSoloRequested(location.href),privateV24=privateV24Requested(location.href);
// Higher clarity is an explicit private-mobile option. Normal mobile entry
// keeps the lighter buffer and the measured startup envelope.
const privateClarityQA=mobileQuality&&privateSolo&&new URLSearchParams(location.search).get("render")!=="direct"&&(new URLSearchParams(location.search).get("visualMobile")==="nitido"||new URLSearchParams(location.search).get("mobileClarityQA")==="1");
let qaFogBefore=null,qaFogApplied=null,qaEnvironmentFog=null;
function qaRestoreEnvironmentFog(){
 const f=scene.fog;
 if(!f||!qaFogBefore||qaFogBefore.object!==f)return;
 // Never replace a fresh environment writer that ran after our last guard.
 if(f.near===qaFogApplied.near&&f.far===qaFogApplied.far){
  f.near=qaFogBefore.near;f.far=qaFogBefore.far;
 }
}
function applyTrackedEntryGuard(frame){
 const requested=mobileRenderPolicy.snapshot().far;
 if(!privateClarityQA)return applyEntryView(camera,scene,frame,requested);
 qaRestoreEnvironmentFog();
 const f=scene.fog;
 if(f){qaFogBefore={object:f,near:f.near,far:f.far};qaEnvironmentFog={near:f.near,far:f.far};}
 const limit=applyEntryView(camera,scene,frame,requested);
 if(f)qaFogApplied={near:f.near,far:f.far};
 return limit;
}
function qaApplyPrivateClarity(frame,indoors){
 if(!privateClarityQA||frame<120||indoors||!nativeSaphiraInstance)return false;
 // An experimental constant tier, not an adaptive/product promise. Preserve
 // the actual environment fog from this frame and clip only to the view.
 const far=Math.min(525,350+(frame-119)*7);
 if(camera.far!==far){camera.far=far;camera.updateProjectionMatrix();}
 const f=scene.fog;
 if(f&&Number.isFinite(f.near)&&Number.isFinite(f.far)){
  qaFogBefore={object:f,near:f.near,far:f.far};
  qaEnvironmentFog={near:f.near,far:f.far};
  f.far=Math.min(f.far,far*.94);
  f.near=Math.min(f.near,f.far*.45);
  qaFogApplied={near:f.near,far:f.far};
 }
 if(renderer.getPixelRatio()!==.68){renderer.setPixelRatio(.68);renderPipeline.resize();}
 return true;
}

const deferResidentModels=mobileQuality&&(publicSolo||privateSolo)&&!interiorPreview&&!saphiraLocalQA;
let residentHydration=null,residentHydrationComplete=!deferResidentModels,decorativeStarted=false;
const assetBase=document.baseURI;
const probeServer=(timeout=2500)=>fetch(new URL("./health",assetBase),{cache:"no-store",signal:AbortSignal.timeout(timeout)})
  .then(async response=>{if(!response.ok)return null;const data=await response.json();return data.protocol===1?data:null;}).catch(()=>null);
const serverProbe=publicSolo?Promise.resolve(null):probeServer(nativeGameRequired?65000:2500);
function applyNetworkSnapshot(snapshot){
  npcs?.setEncounterClock(snapshot.worldTime,snapshot.encounters);
  worldTime.sync(snapshot.worldTime);
  remoteActors?.apply(snapshot.players,multiplayer?.id);
  const own=snapshot.players?.find(p=>p.id===multiplayer?.id)?.inventory;
  if(inventory.networkAction&&own)void inventory.applyReplica(own).catch(error=>console.warn("Inventory replica:",error.message));
  for(const id of snapshot.doors||[]){
    if(openDoors.has(id))continue;
    const target=(city?.interactables||[]).find(t=>String(t.id)===id&&t.action==="door.open");
    if(!target||typeof target.setOpen!=="function")continue;
    const result=target.setOpen(true,{actor:eragon,actors:{eragon,saphira},resources:vitals,network:true});
    if(result!==false){target.isOpen=true;openDoors.add(id);}
  }
}
function stopOnline(){
  stopHostedSolo();
  westPackAbort?.abort();westPackAbort=null;westPackModule=null;westPackAttempted=false;
  npcs?.removeEncounterActors();
  const session=multiplayer;multiplayer=null;if(session)inventory.bindNetwork(null);void session?.close();
  remoteActors?.dispose();remoteActors=null;
  const el=document.getElementById("multiplayer-status");if(el)el.hidden=true;
}
function networkLost(){
  stopOnline();stopAnimation();audio.setPlaying(false);started=false;input.enabled=false;input.reset();
  document.exitPointerLock?.();loading.classList.remove("is-hidden");
  setLoading(100,"CONEXÃO ENCERRADA","Sessão desconectada","Recarregue para entrar novamente.");startButton.disabled=true;
}
function networkStatus(status,count){
  const el=document.getElementById("multiplayer-status");
  if(el){el.hidden=false;el.textContent=status==="online"?`Sessão privada · ${count}/3`:"Reconectando…";}
}
const ancientMagicRequested=ownerExpedition||new URLSearchParams(location.search).get("ancientMagic")==="1";
const vitals = new VitalsController(ancientMagicRequested?{eragon:{regenerationPerSecond:4,regenerationDelay:1.6},magic:{regenerationPerSecond:8,regenerationDelay:.95},maxForegroundStep:.2}:{});
let ancientMagic=null,ownerGuide=null;
const vitalsHud = new VitalsHud(document.getElementById("vitals-hud"),document.getElementById("injury-edge"));
const interactions = new InteractionSystem({
  promptElement: document.getElementById("interaction-prompt"),
  onAvailabilityChange: (available, target) => {
    // The dedicated touch control already presents the flight pilot's stage
    // (mount, land, or leave). Keep the prompt and desktop interaction alive.
    const dedicatedMountTarget = input.mobile && (target?.id === "flight-pilot-mount-near" ||
      target?.id === "flight-pilot-land" || target?.id === "flight-pilot-dismount");
    if(input.mobile)document.body.toggleAttribute?.("data-mobile-target-mount",available&&target?.id==="flight-pilot-mount-near");
    const showTouchInteraction = available && !dedicatedMountTarget;
    input.setInteractionAvailable(showTouchInteraction);
    const button = document.getElementById("interact-tap");
    if (button) button.textContent = showTouchInteraction ? (target?.shortLabel || "INTERAGIR") : "INTERAGIR";
  }
});
const collisionWorld = new CollisionWorld();
let city = null, surfaceNavigation = null;
let npcs = null;
let westPackAbort=null,westPackModule=null,westPackAttempted=false;
let hostedSoloSession=null,hostedSoloAbort=null,hostedSoloAttempts=0,hostedSoloRetryAt=0;
function stopHostedSolo(){
 hostedSoloAbort?.abort();hostedSoloAbort=null;hostedSoloSession?.dispose();hostedSoloSession=null;hostedSoloAttempts=0;hostedSoloRetryAt=0;
}
function updateHostedSolo(){
 if(!started||isOnline()||!npcs||!city?.prepareWestEncounterLayout||eastPreview||interiorPreview||saphiraLocalQA)return;
 if(hostedSoloSession){hostedSoloSession.advance(eragon.root.position.toArray(),saphira?.root?.position?.toArray());return;}
 const p=eragon.root.position,now=performance.now();
 const status=value=>{if(city.assetStatus)city.assetStatus.westEncounters=value;};
 const inZone=p.x>=-530&&p.x<=-125&&p.z>=-350&&p.z<=350;
 if(!inZone){if(!hostedSoloAbort){hostedSoloAttempts=0;hostedSoloRetryAt=0;status({status:"waiting-for-west-forest",count:0});}return;}
 if(hostedSoloAbort||hostedSoloAttempts>=3||now<hostedSoloRetryAt)return;
 const attempt=++hostedSoloAttempts,controller=new AbortController();hostedSoloAbort=controller;
 status({status:"loading",count:0,attempt});
 void import("./regions/palancar/west-encounters/hosted-solo-client.js?v=west-solo-retry-v1").then(m=>m.loadHostedSolo({city,npcs,signal:controller.signal,solo:!isOnline()})).then(session=>{
  if(controller.signal.aborted||disposed){session?.dispose();return;}
  if(!session)throw Error("Carregador não ativou o pacote de encontros.");
  hostedSoloSession=session;status({status:"hosted-active",count:session.count,attempt});
 }).catch(e=>{
  if(!controller.signal.aborted&&!disposed){hostedSoloRetryAt=performance.now()+15000;console.warn("West encounter release:",e.message);status({status:"unavailable",count:0,error:String(e.message||e),attempt,retry:attempt<3});}
 }).finally(()=>{if(hostedSoloAbort===controller)hostedSoloAbort=null;});
}
function updateWestPack(){
  if(!multiplayer?.token||!westPackModule||westPackAttempted||!westPackModule.nearWest(eragon.root.position))return;
  westPackAttempted=true;
  const session=multiplayer,controller=new AbortController();westPackAbort=controller;
  void westPackModule.loadPrivateWest({session,city,npcs,signal:controller.signal}).catch(error=>{if(!controller.signal.aborted)console.warn('Optional west encounter pack:',error.message);});
}
let combat=null,recall=null,defense=null,equipment=null,mountedFlightPilot=null,mountCommand=null,mountAccess=null,ownerLandingClear=null;
const companionActive=()=>started&&input.enabled&&selectedRider==="eragon"&&!mountedFlightPilot?.active&&!guidedFlight.active&&!saphiraLocalQA&&!interiorPreview&&!document.hidden&&(!isOnline()||!!nativeSaphiraInstance);
const reactiveActive=()=>companionActive()&&!isOnline();
const companionReady=()=>!!nativeSaphiraInstance?nativeSaphiraInstance.capabilities?.recall===true:saphira?.stats?.status==="temporary-neutral-proxy";
function recallSaphira(){
 if(nativeSaphiraInstance?.mountAssistActive())return false;
 if(!companionActive()||quickMenu.open()||combat?.ended||vitals.ratio("eragon")<=0||vitals.ratio("saphira")<=0)return false;
 if(!companionReady()){showNotice("Saphira: movimentos interativos ainda em calibração.");return false;}
 const requested=recall?.request()||false;
 if(requested&&["pose","compact-pilot"].includes(nativeSaphiraInstance?.capabilities.flightMode)&&recall?.inProgress())showNotice("Saphira ouviu · deslocamento aéreo experimental, sem batimento.");
 return requested;
}
// Existing calibrated H12 pose exposed via the shared E/touch interaction, not a rider mount.
function registerNativeMountAssist(){
 interactions.unregisterSource("saphira-mount-assist");
 if(!nativeSaphiraInstance?.capabilities.mountAssist||isOnline())return;
 const radius=nativeSaphiraInstance.capabilities.radius;
 const active=()=>companionActive()&&!isOnline()&&!quickMenu.open()&&!recall?.inProgress()&&!defense?.targetId&&!activeInterior&&!eragon.interactionLocked&&!interactions.poseState&&eragon.grounded&&!combat?.ended&&vitals.ratio("eragon")>0&&vitals.ratio("saphira")>0;
 const safelyOutside=()=>{const p=eragon.root.position,d=saphira.root.position,distance=Math.hypot(p.x-d.x,p.z-d.z);return distance>=radius+1&&distance<=radius+22;};
 const assistState=()=>nativeSaphiraInstance?.snapshot().mountAssist?.state;
 const groundOK=()=>{const p=saphira.root.position;return recall?.clear(p.x,p.z,false,radius)===true;};
 const available=()=>active()&&safelyOutside()&&groundOK();
 const anchor=()=>saphira.root.position;
 interactions.replaceSource("saphira-mount-assist",[
  {id:"saphira-assist-lower",action:"use",label:"Preparar montaria (teste)",shortLabel:"ABAIXAR",prompt:"Saphira · preparar montaria (teste) · E",getPosition:anchor,maxDistance:radius+22,priority:-10,isAvailable:()=>available()&&!nativeSaphiraInstance.mountAssistActive(),perform:()=>{
   if(!available()||nativeSaphiraInstance.mountAssistActive())return false;
   const p=eragon.root.position,d=saphira.root.position,yaw=saphira.root.rotation.y;
   const localZ=Math.sin(yaw)*(p.x-d.x)+Math.cos(yaw)*(p.z-d.z);
   try{const result=nativeSaphiraInstance.previewCalibratedMountAssist(localZ>=0?"right":"left",true);showNotice(result.ok?(privateV24?"Saphira abaixa · QA V24. Montaria do cavaleiro ainda não disponível.":"Saphira abaixa · assistência técnica. Levante-a antes de montar."):"Pose não validada neste local.");return result.ok;}catch(e){showNotice("Assistência indisponível nesta pose.");return false;}
  }},
  {id:"saphira-assist-raise",action:"use",label:"Saphira levantar",shortLabel:"LEVANTAR",prompt:"Saphira · levantar · E",getPosition:anchor,maxDistance:radius+22,priority:-10,isAvailable:()=>active()&&safelyOutside()&&assistState()==="held",perform:()=>active()&&safelyOutside()&&nativeSaphiraInstance.raiseMountAssist()}
 ]);
}
function proxyFlightButtons(active){
 const labels={"run-hold":active?"ACELERAR":"CORRER","jump-tap":active?"SUBIR":"PULAR","attack-tap":active?"DESCER":"ATAQUE"};
 for(const [id,label] of Object.entries(labels)){const b=document.getElementById(id);if(b)b.textContent=label;}
 if(active){for(const id of ["guard-hold","dodge-tap","recall-tap","stow-tap"]){const b=document.getElementById(id);if(b)b.hidden=true;}const b=document.getElementById("attack-tap");if(b)b.hidden=false;}
}
function installMountedFlightPilot(){
 interactions.unregisterSource("proxy-mounted-flight");mountedFlightPilot=null;mountCommand=null;mountAccess=null;
 const freeOrbit=nativeSaphiraInstance?.capabilities.version==="DrogonPrivate";
 const v6=["BlackDragonV6","BlackDragonV7","DrogonPrivate"].includes(nativeSaphiraInstance?.capabilities.version);
 const native=nativeSaphiraInstance?.capabilities?.mountPilot===true&&(!v6||!isOnline());
 if(saphiraLocalQA||interiorPreview||(eastLinkQA&&(!mountedEastQA||!native||nativeSaphiraInstance.capabilities.version!=="BlackDragonV7"&&!(ownerExpedition&&nativeSaphiraInstance.capabilities.version==="DrogonPrivate")))||!saphira?.root||(!native&&!publicSolo))return;
 const sequenceQA=nativeSaphiraInstance?.capabilities.sequenceQA===true&&!isOnline(),motionQA=nativeSaphiraInstance?.capabilities.motionQA===true&&!isOnline();
 const root=saphira.root,groundRadius=native?nativeSaphiraInstance.capabilities.radius:5.8,airRadius=native?Math.max(v6?28:44,groundRadius):5.8,sideDistance=native?groundRadius+2:7;
 const occupied=(x,z,r)=>(npcs?.actors||[]).some(a=>!a.life.dead&&Math.hypot(a.group.position.x-x,a.group.position.z-z)<r+a.radius)||[...(remoteActors?.peers.values()||[])].some(p=>Math.hypot(p.rider.root.position.x-x,p.rider.root.position.z-z)<r+.34||Math.hypot(p.dragon.root.position.x-x,p.dragon.root.position.z-z)<r+6);
 const flightCanopy=(x,z,r)=>city.mountedFlightCanopyAt?.(x,z,r)??-Infinity;
 const flightFloor=(x,z)=>{const floor=proxyAirFloor({heightAt:city.heightAt,bounds:city.regionBounds,colliders:city.mountedFlightCollidersAt?.(x,z,airRadius)||city.colliders||[]},x,z,airRadius);return Number.isFinite(floor)?Math.max(floor,flightCanopy(x,z,airRadius)+20):null;};
 const groundBlockReason=(x,z)=>{if(mountedEastQA&&Number.isFinite(flightCanopy(x,z,airRadius)))return "há copas no raio de pouso; procure uma clareira.";if(recall?.clear(x,z,false,groundRadius)!==true)return `terreno, limites ou colisores dentro do raio de segurança (${groundRadius.toFixed(1)} m).`;if(occupied(x,z,groundRadius))return "há personagens ou criaturas na área de pouso.";return null;};
  const clearGround=(x,z)=>groundBlockReason(x,z)===null;if(ownerExpedition)ownerLandingClear=clearGround;
 const reachRadius=native?Math.max(v6?36:0,groundRadius,airRadius):groundRadius;
 const nearby=()=>withinMountReach(eragon.root.position,root.position,reachRadius,native);
 const flank=()=>{if(!sequenceQA)return null;const p=nativeSaphiraInstance.sequencePoint([2.25,0,-.95]);if(!p)return null;const out=safeTestPoint(city,collisionWorld,[p.x,city.heightAt(p.x,p.z),p.z],.34);return out&&!occupied(out.x,out.z,.8)&&Math.abs(out.y-root.position.y)<.3?out:null;};
 const exitPoint=()=>{
  if(sequenceQA)return flank();
  const p=root.position,yaw=root.rotation.y,y=city.heightAt(p.x,p.z);
  for(const angle of [Math.PI/2,-Math.PI/2,Math.PI/4,-Math.PI/4,3*Math.PI/4,-3*Math.PI/4,0,Math.PI]){
   const x=p.x+Math.cos(angle-yaw)*sideDistance,z=p.z+Math.sin(angle-yaw)*sideDistance;
   const out=safeTestPoint(city,collisionWorld,[x,city.heightAt(x,z),z],.5);
   if(out&&!occupied(out.x,out.z,.8)&&Math.abs(out.y-y)<2)return out;
  }
  return null;
 };
 const reason=()=>{
  if(!companionActive()||quickMenu.open())return "Montaria: controle indisponível neste momento.";
  if(inventory.torchEquipped||inventory.torchBusy)return "Montaria: guarde a tocha antes de montar.";
  if(native?!nativeSaphiraInstance?.capabilities?.mountPilot:!!(isOnline()||nativeSaphiraInstance||privateSaphiraAvailable))return "Montaria: modelo incompatível.";
  if(nativeSaphiraInstance?.capabilities.version==="BlackDragonV7"&&new URLSearchParams(location.search).get("mountAssistQA")==="1")return "QA de assistência: use E para abaixar/levantar; volte ao solo normal para montar.";
  if(nativeSaphiraInstance?.mountAssistActive())return "Montaria: levante Saphira antes de montar.";
  if(recall?.inProgress())return "Montaria: aguarde Saphira pousar.";
  if(defense?.targetId||combat?.ended||vitals.ratio("eragon")<=0||vitals.ratio("saphira")<=0)return "Montaria: indisponível durante combate.";
  const ca=combat?.actors.get("eragon");if(!isOnline()&&(ca?.guarding||ca?.motion||combat?.animationLocked(ca)))return "Montaria: termine a ação atual.";
  if(activeInterior||roomAt(city?.interiorZones,eragon.root.position))return "Montaria: saia do interior.";
  if(eragon.interactionLocked||interactions.poseState||!eragon.grounded)return "Montaria: Eragon precisa estar livre e em solo.";
  if(motionQA)return "Laboratório de movimentos · retorne ao solo normal para montar.";
  if(sequenceQA){const target=flank();if(!target||!eragon.blackDragonRiderPose?.climbReady)return "Sequência QA: flanco ou rig indisponível.";if(Math.hypot(eragon.root.position.x-target.x,eragon.root.position.z-target.z)>1.2)return "Sequência QA: aproxime-se do ombro (lado direito do GLB) para escalar.";}
  if(!nearby())return "Montaria: aproxime-se de Saphira ou chame com Q.";
  if(!canReachInterior(city?.interiorZones||[],eragon.root.position,root.position,"mount"))return "Montaria: há um obstáculo entre Eragon e Saphira.";
  return null;
 };
 const allowed=()=>reason()===null;
 const seatPoint=new THREE.Vector3(),lastSeatLocal=new THREE.Vector3();let hasSeat=false,seatWarning=false;
 const makeTransition=(direction,out=null)=>{if(!sequenceQA)return null;const rider=eragon.blackDragonRiderPose,native=nativeSaphiraInstance,start=eragon.root.position.clone(),ground=out?new THREE.Vector3(out.x,out.y,out.z):start.clone(),toWorld=a=>native.sequencePoint(a),yaw=()=>root.rotation.y,seat=()=>native.pilotSeatPoint(new THREE.Vector3());
 const pose=(u)=>{const sample=climbQASample(u);return rider.climb(sample,toWorld,yaw());};
 const standAt=(p)=>rider.stand(p,yaw());
 const stage=(name,u)=>{const contact=flank();if(!contact)return false;const target=new THREE.Vector3(contact.x,contact.y,contact.z);
 if(name==="approaching"){if(!native.samplePilotAssist(0))return false;const p=ground.clone().lerp(target,u),safe=safeTestPoint(city,collisionWorld,[p.x,city.heightAt(p.x,p.z),p.z],.34);if(!safe||Math.hypot(p.x-safe.x,p.z-safe.z)>.05)return false;p.y=safe.y;return ground.distanceTo(target)>.08?rider.walkQA(p,yaw(),u):standAt(p);}
 if(name==="lowering")return native.samplePilotAssist(2.5*u)&&standAt(target);
 if(name==="gripping")return native.samplePilotAssist(2.5)&&rider.blendClimb(target,yaw(),climbQASample(0),toWorld,u);
 if(name==="climbing")return native.samplePilotAssist(2.5)&&pose(u);
 if(name==="settling"){if(!native.samplePilotAssist(2.5)||!pose(1))return false;const p=seat();return !!p&&rider.blendSeat(p,yaw()-Math.PI/2,u);}
 if(name==="rising"){if(!native.samplePilotAssist(2.5*(1-u)))return false;const p=seat();return !!p&&rider.seat(p,yaw()-Math.PI/2);}return false;};
 const seq=createSequenceRehearsal({direction,apply:stage,safe:()=>clearGround(root.position.x,root.position.z)&&!!flank(),finish:()=>native.finishPilotAssist()});
 return {...seq,abort(){native.finishPilotAssist();if(direction==="down"){const p=seat();if(p)rider.seat(p,yaw()-Math.PI/2);return null;}return start;}};};
 mountedFlightPilot=createMountedFlightPilot({
  root,heightAt:city.heightAt,airFloor:flightFloor,clearGround,exitPoint,groundBlockReason,proxyOnly:!native,freeOrbit,companionLabel:freeOrbit?"Drogon":"Saphira",groundLocomotion:!isOnline()&&nativeSaphiraInstance?.capabilities.groundGait===true,fastSolo:!isOnline()&&(v6||publicSolo),makeMountTransition:()=>makeTransition("up"),makeDismountTransition:out=>makeTransition("down",out),
  canMount:()=>{if(!native)return true;const ok=nativeSaphiraInstance.preparePilotSeat();if(!ok){showNotice("Saphira: não foi possível localizar o ponto do dorso.");return false;}if(v6&&!eragon.blackDragonRiderPose?.begin()){nativeSaphiraInstance.releasePilotSeat();showNotice("Saphira: rig de Eragon incompatível.");return false;}hasSeat=false;seatWarning=false;return true;},
  onMount:()=>{defense?.reset();recall?.reset();pendingTestJump=null;eragon.velocity.set(0,0,0);eragon.verticalVelocity=0;eragon.grounded=false;eragon.interactionLocked=true;if(!v6)eragon._setAnimation?.("Idle",0);if(!sequenceQA){cameraYaw=root.rotation.y-Math.PI/2;cameraPitch=.20;}input.reset();proxyFlightButtons(true);},
  follow:()=>{if(native){const p=nativeSaphiraInstance.pilotSeatPoint(seatPoint);if(v6){if(p){lastSeatLocal.copy(p);root.worldToLocal(lastSeatLocal);hasSeat=true;seatWarning=false;}else if(hasSeat){seatPoint.copy(lastSeatLocal);root.localToWorld(seatPoint);if(!seatWarning){showNotice("Assento experimental: referência temporária durante transição.");seatWarning=true;}}if(p||hasSeat)eragon.blackDragonRiderPose.follow(seatPoint,root.rotation.y-Math.PI/2,mountedFlightPilot?.attitude);}else if(p)eragon.root.position.copy(p);}else eragon.root.position.set(root.position.x,root.position.y+2.2,root.position.z);if(!v6)eragon.root.rotation.y=root.rotation.y-Math.PI/2;},
  onRelease:p=>{if(v6){eragon.blackDragonRiderPose?.end();nativeSaphiraInstance.releasePilotSeat();}eragon.root.position.set(p.x,p.y,p.z);eragon.interactionLocked=false;eragon.grounded=true;eragon.verticalVelocity=0;eragon.velocity.set(0,0,0);proxyFlightButtons(false);input.reset();updateCamera(.016,!sequenceQA);},notify:showNotice
 });
 mountAccess=()=>({native,reason:mountedFlightPilot.active?null:reason(),distance:Math.hypot(eragon.root.position.x-root.position.x,eragon.root.position.z-root.position.z),reach:mountReach(reachRadius,native),flightMode:nativeSaphiraInstance?.capabilities.flightMode||null});
 mountCommand=()=>{if(mountedFlightPilot.active)return mountedFlightPilot.exit();const blocked=reason();if(blocked){showNotice(blocked);return false;}return mountedFlightPilot.mount();};
 const targets=[{id:"flight-pilot-mount-near",action:"mount",label:"Montaria experimental",shortLabel:"MONTAR",prompt:nativeSaphiraInstance?.capabilities.version==="DrogonPrivate"?"Montar Drogon · E":native?"Montar Saphira · teste · E":"Montar · teste com proxy · E",getPosition:()=>root.position,maxDistance:mountReach(reachRadius,native),priority:1,isAvailable:allowed,perform:()=>mountCommand()}];
 targets.push({id:"flight-pilot-land",action:"dismount",label:"Pousar",shortLabel:"POUSAR",prompt:"Pousar · E",getPosition:()=>eragon.root.position,maxDistance:1,priority:100,isAvailable:()=>mountedFlightPilot.active&&!mountedFlightPilot.grounded,perform:()=>mountedFlightPilot.exit()});
 targets.push({id:"flight-pilot-dismount",action:"dismount",label:"Desmontar",shortLabel:"SAIR",prompt:"Desmontar · E",getPosition:()=>eragon.root.position,maxDistance:1,priority:100,isAvailable:()=>mountedFlightPilot.active&&mountedFlightPilot.grounded,perform:()=>mountedFlightPilot.exit()});
 interactions.replaceSource("proxy-mounted-flight",targets);
}
function dodgeEragon(axisX=0,axisY=0){
 if(!reactiveActive()||quickMenu.open()||!combat||combat.ended)return false;
 if(Math.hypot(axisX,axisY)<.08){axisX=0;axisY=-1;}
 return combat.requestDodge("eragon",Math.cos(cameraYaw)*axisX-Math.sin(cameraYaw)*axisY,-Math.sin(cameraYaw)*axisX-Math.cos(cameraYaw)*axisY);
}
function attackNpc(){
 if(!reactiveActive()||quickMenu.open()||!combat||combat.ended)return false;
 return combat.playerAttack(cameraYaw);
}
function feedSaphira(id=null){
 if(isOnline()||saphiraLocalQA||nativeSaphiraInstance)return false;
 const meal=npcs?.feed(saphira,id);
 if(!meal)return false;
 vitals.heal("saphira",meal.nutrition,"fauna");
 showNotice("Saphira alimentada · teste de sobrevivência");
 return true;
}
function biteSaphira(){
 if(isOnline()||saphiraLocalQA||nativeSaphiraInstance)return false;
 if(!saphira?.root||recall?.inProgress()||defense?.targetId)return false;
 // Proxy remains stationary and cannot play a bite: no false claim of final hunt animation.
 const played=saphira.bite();
 if(!played&&saphira.stats?.status!=="temporary-neutral-proxy")return false;
 const dealt=npcs?.bite(saphira)||0;
 return dealt>0;
}
let noticeTimer = 0;
let saphira = null;
let started = false;
let frameStage = 'prepare', renderedFrames = 0, frameError = null;
const framePacer=mobileFramePacer(MOBILE_RENDER_PROFILE.maxFps);
let mobileResourceSnapshot=null;
let entryFrames=0,entryElapsed=0,deferredEntryStarted=false,deferredNpcStarted=false,mobileWarmup=null,mobileWarmupDone=false;
let animationRunning = false;
let animationFrameId = null;
let pendingTestJump=null;
const guidedFlight=createGuidedFlight();
const jumpSelect=document.getElementById('test-destination');
const jumpPanel=document.getElementById('test-travel');
const inventory=new RiderInventory({THREE,eragon,fireFixtures,getRoomId:p=>roomAt(city?.interiorZones||[],p)?.id||null,canManage:()=>{
 const a=combat?.actors.get("eragon");
 const ready=companionActive()&&vitals.ratio("eragon")>0&&eragon.grounded&&!eragon.interactionLocked&&!interactions.poseState;
 return ready&&(isOnline()?!!inventory.networkAction:!!a&&!combat.ended&&!a.pending&&!a.motion&&!a.guarding&&!a.pickupAction&&a.mode!=="stagger"&&!combat.animationLocked(a));
}});
const quickMenu=bindQuickMenu({input,inventory,canOpen:which=>started&&animationRunning&&input.enabled&&(!mountedFlightPilot?.active||(which==="map"||which==="mobile-menu")&&!isOnline()),destinations:()=>mountedFlightPilot?.active?[]:listTestDestinations(),travel:requestTestJump,inspectionLevels:listInspectionLevels,inspectLevel:requestInteriorInspection,regionOptions:listRegionPreviews,openRegion:requestRegionPreview,mapData:()=>city?{id:currentRegion.id+(eastLinkQA?":"+eastLinkRevision:""),label:currentRegion.label,bounds:city.regionBounds,heightAt:city.heightAt,features:city.mapFeatures||[],points:city.pointsOfInterest||[],zones:city.interiorZones||[],...mapDirectoryMetadata(currentRegion.id),destinations:city.testDestinations||[],position:city.root.worldToLocal(eragon.root.getWorldPosition(new THREE.Vector3())).toArray(),yaw:eragon.root.rotation.y}:null});
function listRegionPreviews(){if(interiorPreview||saphiraLocalQA||eastLinkQA)return [];const target=otherRegion(currentRegion.id),disabled=isOnline()||!!mountedFlightPilot?.active;return [{...target,disabled},...(publicSolo?[{...connectedRegionPreview(),disabled}]:[])];}
function requestRegionPreview(id){
 if(eastLinkQA||(id!==otherRegion(currentRegion.id).id&&!(publicSolo&&id===EAST_LINK_QA)))return false;
 const a=combat?.actors.get("eragon");
 const allowed=regionPreviewAllowed({online:isOnline(),interior:interiorPreview,saphira:saphiraLocalQA,ready:started&&animationRunning&&input.enabled&&vitals.ratio("eragon")>0,busy:joining||disposed||guidedFlight.active||!!nativeSaphiraInstance?.mountAssistActive()||!!recall?.inProgress()||eragon.interactionLocked||!!interactions.poseState||!!(a&&combat?.animationLocked(a))});
 if(!allowed){showNotice("Conclua a ação ou inicie uma sessão solo de teste antes de trocar de região.");return false;}
 worldTime.persist();input.reset();const next=new URL(previewURL(location.href,id));if(regionalAudioStudy)next.searchParams.set("audioStudy","1");if(privateV24&&id!==EAST_LINK_QA)next.searchParams.set("saphira","V24");location.assign(next.href);return true;
}
let cameraYaw = 0;
let cameraPitch = 0.16;
// Negative pitch looks up; positive pitch looks down. Avoid the exact vertical pole.
const CAMERA_MIN_PITCH = -1.52;
const CAMERA_MAX_PITCH = 1.45;
const CAMERA_MIN_ORBIT_PITCH = -0.16;
// Close third-person control calibration; final framing awaits in-game QA.
const cameraDistance = 3.4;
let activeInterior=null,interiorCameraMode='outside';
let previousModelVisibility=true;
function setIndoorCameraMode(mode){if(mode===interiorCameraMode)return;if(mode==='eye'&&eragon.model){previousModelVisibility=eragon.model.visible;eragon.model.visible=false;}else if(interiorCameraMode==='eye'&&eragon.model)eragon.model.visible=previousModelVisibility;interiorCameraMode=mode;}
const clock = new THREE.Clock();

function setLoading(progress, status, title, message) {
  const previous = parseFloat(loadingProgress.style.width) || 0;
  loadingProgress.style.width = Math.max(previous,progress) + "%";
  loadingStatus.textContent = status;
  if (title) loadingTitle.textContent = title;
  if (message) loadingMessage.textContent = message;
}

function showError(message) {
  errorMessage.textContent = message;
  errorMessage.classList.add("visible");
}

function showNotice(message) {
  if (!worldNotice) return;
  worldNotice.textContent = message;
  worldNotice.classList.add("visible");
  window.clearTimeout(noticeTimer);
  noticeTimer = window.setTimeout(() => worldNotice.classList.remove("visible"), 3400);
}

function listTestDestinations(){
 if(saphiraLocalQA||mountedEastQA)return []; // No QA teleports in the mounted expedition.
 const destinations=[...(city?.testDestinations||[])];
 if(!isOnline()&&!privateSaphiraAvailable&&city?.flightTestRoute?.technical){const [x,,z]=city.flightTestRoute.points[0];destinations.push({key:9,id:"guided-flight",label:city.flightTestRoute.label||"Voo técnico · Igualda (proxy)",position:[x,city.heightAt(x,z),z]});}
 const seen=new Set();return destinations.filter(d=>Number.isSafeInteger(d.key)&&d.key>=1&&(!d.soloOnly||!isOnline())&&!seen.has(d.key)&&safeTestPoint(city,collisionWorld,d.position)&&(seen.add(d.key),true)).sort((a,b)=>a.key-b.key);
}
function registerTestDestinations(){
 if(!jumpSelect)return;
 jumpSelect.replaceChildren(new Option("Destinos de teste",""));
 for(const d of listTestDestinations())jumpSelect.add(new Option(shortcutLabel(d.key)+" · "+d.label,String(d.key)));
 quickMenu.refresh();
}
function requestTestJump(key){
 if(nativeSaphiraInstance?.mountAssistActive()||mountedFlightPilot?.active){if(mountedFlightPilot?.active)showNotice("Pouse e desmonte antes de viajar para um ponto de teste.");return false;}
 if(!started||!input.enabled||!animationRunning||quickMenu.open()||vitals.ratio('eragon')<=0||guidedFlight.active||(isOnline()&&Number(key)===9))return false;
 if(!listTestDestinations().some(d=>d.key===Number(key))){showNotice("Destino indisponível: terreno, colisão ou modo de teste.");return false;}
 if(eragon.interactionLocked||interactions.poseState){showNotice("Levante-se antes de saltar para outro lugar.");return false;}
 pendingTestJump=Number(key);return true;
}
function handleTestKey(event){if(ownerExpedition){if(ancientMagic?.useNumber(event))event.preventDefault();return;}const key=testKey(event);if(key!==null&&requestTestJump(key))event.preventDefault();}
function handleTestSelect(){const key=Number(jumpSelect.value);jumpSelect.value="";if(key)requestTestJump(key);}
window.addEventListener("keydown",handleTestKey);
jumpSelect?.addEventListener("change",handleTestSelect);
// QA placement only, never available in production/online gameplay.
function inspectionSessionReady(){
 return started&&animationRunning&&input.enabled&&!isOnline()&&selectedRider==="eragon"&&!guidedFlight.active&&!mountedFlightPilot?.active&&!nativeSaphiraInstance?.mountAssistActive()&&!recall?.inProgress()&&!eragon.interactionLocked&&!interactions.poseState&&vitals.ratio("eragon")>0;
}
function listInspectionLevels(){
 return inspectionLevels({enabled:interiorPreview&&inspectionSessionReady(),zones:city?.interiorZones||[],points:city?.pointsOfInterest||[],validate:(room,level)=>{
  const [x,y,z]=level.position,q=surfaceNavigation?.probe(x,z,y,eragon.height);
  return !!q&&roomAt([room],q)?.id===room.id;
 }});
}
function requestInteriorInspection(id,levelId){
 if(!listInspectionLevels().some(v=>v.roomId===id&&v.levelId===levelId)){showNotice("Inspeção indisponível neste estado.");return false;}
 const q=probeInterior(id,levelId);
 showNotice(q?"Inspeção técnica · interior":"Ponto interno indisponível.");
 return !!q;
}
function probeInterior(id,levelId=null){
 if((!interiorPreview&&!(firePreview&&id==="seven-sheaves"))||!inspectionSessionReady())return null;
 const room=city?.interiorZones?.find(r=>r.id===id);if(!room)return null;
 const [x0,z0,x1,z1]=room.bounds,cx=(x0+x1)/2,cz=(z0+z1)/2,points=[];
 for(let x=x0+.62;x<x1-.62;x+=.35)for(let z=z0+.62;z<z1-.62;z+=.35)points.push([x,z]);
 points.sort((a,b)=>Math.hypot(a[0]-cx,a[1]-cz)-Math.hypot(b[0]-cx,b[1]-cz));
 const level=levelId===null?null:room.previewLevels?.find(v=>v.id===levelId);if(levelId!==null&&!level)return null;
 const targetY=level?.position[1]??room.floorY;
 if(level){points.length=0;points.push([level.position[0],level.position[2]]);}else if(room.previewPoint)points.unshift([room.previewPoint[0],room.previewPoint[2]]);
 for(const [x,z] of points){const q=room.previewPoint?surfaceNavigation?.probe(x,z,targetY,eragon.height):safeTestPoint(city,collisionWorld,[x,targetY,z]);if(!q||roomAt([room],q)?.id!==id)continue;
 input.reset();audio.resetTracking();eragon.velocity.set(0,0,0);eragon.verticalVelocity=0;eragon.grounded=true;eragon.root.position.set(q.x,q.y,q.z);cameraYaw=0;cameraPitch=.16;eragon.root.rotation.y=0;updateCamera(.016,true);
 return [q.x,q.y,q.z];}
 return null;
}

function performTestJump(){
 if(pendingTestJump===null)return;
 const key=pendingTestJump;pendingTestJump=null;
 audio.resetTracking();
 const d=listTestDestinations().find(v=>v.key===key);
 const a=combat?.actors.get("eragon");
 if(!d||vitals.ratio('eragon')<=0||eragon.interactionLocked||interactions.poseState||(reactiveActive()&&combat?.animationLocked(a)))return;
 const target=safeTestPoint(city,collisionWorld,d.position);if(!target)return;
 if(recall?.inProgress()){showNotice("Aguarde Saphira concluir o chamado antes do salto de teste.");return;}
 defense?.reset();recall?.reset();
 if(key===9){
  const route=city.flightTestRoute;if(!route||!saphira?.root||!safeTestPoint(city,collisionWorld,route.landing))return;
  if(route.companionLanding&&!safeTestPoint(city,collisionWorld,route.companionLanding,5.8)){showNotice("Clareira de pouso indisponível.");return;}
  if(!guidedFlight.start(route))return;
  input.reset();eragon.velocity.set(0,0,0);eragon.verticalVelocity=0;eragon.grounded=false;
  const p=route.points[0];saphira.root.position.set(...p);eragon.root.position.set(p[0],p[1]+2,p[2]);
  showNotice("Voo guiado de teste · proxy de Saphira, sem montaria final");return;
 }
 input.reset();eragon.velocity.set(0,0,0);eragon.verticalVelocity=0;eragon.grounded=true;
 eragon.root.position.set(target.x,target.y,target.z);
 const view=d.lookAt?elevatedTestView([target.x,target.y,target.z],d.lookAt,{distance:cameraDistance,actorHeight:eragon.height,minPitch:CAMERA_MIN_PITCH,minOrbitPitch:CAMERA_MIN_ORBIT_PITCH}):null;
 cameraYaw=view?.yaw??(Number.isFinite(d.yaw)?d.yaw:0);cameraPitch=view?.pitch??.16;eragon.root.rotation.y=cameraYaw;
 // Move the companion with the player without changing health, roster or world state.
 if(d.keepCompanion){/* Summit QA is on foot; do not simulate an unvalidated dragon landing. */}
 else if(nativeSaphiraInstance){const placement=nativeSaphiraPlacement?.(city,target,(point,radius)=>safeTestPoint(city,collisionWorld,point,radius));if(placement)saphira.root.position.set(placement.ground.x,placement.ground.y,placement.ground.z);else showNotice("Saphira permaneceu na clareira anterior.");}
 else if(saphira?.root){let companion=null;for(const [dx,dz] of [[8,8],[8,-8],[-8,8],[-8,-8],[5,0],[0,5]]){const x=target.x+dx,z=target.z+dz;const candidate=safeTestPoint(city,collisionWorld,[x,city.heightAt(x,z),z],.8);if(candidate&&Math.abs(candidate.y-target.y)<3){companion=candidate;break;}}
 if(companion)saphira.root.position.set(companion.x,companion.y,companion.z);else saphira.root.position.set(target.x,target.y,target.z+1.5);}
 updateCamera(.016,true);
 // The normal frame immediately updates region cells, population and shadows before render.
 showNotice("Salto de teste · "+d.label+(d.keepCompanion?" · Saphira permanece no ponto anterior.":""));
 // The regional title stays stable; the world notice identifies the test destination.
}
async function prepareWorld() {
  bootJournal.mark("prepare-world");
  try {
    // Start the remote locality request while the local actors are being prepared.
    const cityModulePromise = import(REGION_SCENE_URL).then(
      (module) => ({ module }),
      (error) => ({ error })
    );

    setLoading(10,"CARREGANDO PERSONAGENS","Preparando sua jornada","Carregando o mundo e os personagens.");
    const loadActors = () => Promise.all([
      eragon.load((label, fraction) => {
        const progress = Number.isFinite(fraction) ? Math.min(30, 10 + Math.round(fraction * 20)) : 20;
        if(Number(loadingCard.dataset.phase||0)<1)setLoading(progress,"CARREGANDO PERSONAGENS","Preparando sua jornada","Preparando Eragon para a exploração.");
      }),
      createSaphira(THREE, scene)
    ]).then(result => { bootTimings.actorsMs = performance.now() - bootStarted; return { result }; }, error => ({ error }));

    const actorsPromise = mobileQuality ? null : loadActors();
    setLoading(55,"CARREGANDO REGIÃO","Preparando sua jornada","Carregando o ambiente de exploração.");
    const localityResult = await cityModulePromise;
    bootTimings.regionImportMs=performance.now()-bootStarted;
    if (localityResult.error) throw localityResult.error;
    const locality = localityResult.module;
    bootJournal.mark("locality-build");
    markLoadingPhase(1);
    const localityStarted=performance.now();
    city = await locality.createEleaScene({
      THREE,
      worldRoot: scene,
      registerFoliage:root=>livingLight.registerFoliage(root),
      fireFixtures,
      firePreview,
      lowMemory:mobileQuality,
      deferDecorativeAssets:deferResidentModels&&!eastPreview&&!eastLinkQA,
      skipHdrMetadata:mobileDevice&&graphics.safe&&!eastPreview&&!eastLinkQA,
      extendForestQA:mountedEastQA||publicSolo&&(eastPreview||eastLinkQA),mountedEastQA,ownerExpedition,
      interiorPreview,
      player: eragon,
      renderer,
      notify: showNotice,
      onProgress: (label, fraction) => {
        if(Number(fraction)>=.15)markLoadingPhase(2);
        bootJournal.mark("locality-progress",String(label||"").slice(0,100));
        const progress = 55 + Math.round(Math.max(0, Math.min(1, Number(fraction) || 0)) * 38);
        setLoading(progress,String(label||"CARREGANDO AMBIENTE").toUpperCase(),"Preparando sua jornada","Preparando terreno, vegetação e construções.");
      }
    });

    markLoadingPhase(3);
    bootTimings.localityMs = performance.now() - bootStarted;
    bootTimings.regionBuildMs=performance.now()-localityStarted;
    audio.setProfile(city.audioProfile || null);
    if(mobileQuality)bootJournal.mark("player-models");
    const actorMobileResult = mobileQuality ? await loadActors() : null;
    if(actorMobileResult?.error)throw actorMobileResult.error;
    setLoading(94,deferResidentModels?"PREPARANDO HABITANTES":"CARREGANDO HABITANTES","Preparando sua jornada",deferResidentModels?"Preparando as rotinas. Os modelos dos moradores aparecem durante a exploração.":"Carregando os modelos básicos dos NPCs.");
    const loadNpcs = async () => {
    if(mobileQuality)bootJournal.mark("npc-models");
    if (city.npcPopulation?.actors?.length) {
      npcs = new NpcRuntime(THREE, city.root || scene, city.npcPopulation, {
        colliders: city.colliders || [],
        getActionObjects: city.getNpcActionObjects,
        lowMemory: mobileQuality,
        deferResidentModels,ownerCounter:ownerExpedition,
        onVisualProgress:(key,stage)=>{if(mobileQuality&&!deferResidentModels){bootJournal.mark("npc-models",{key,stage});setLoading(94,"HABITANTES: "+key,"Preparando sua jornada",stage==="rig"?"Verificando rig":stage==="attach"?"Posicionando habitantes":"Carregando modelo básico");}},
        heightAt: city.heightAt,
        visibleDistance: city.npcPopulation.settings?.visibleDistance,
        simulationDistance: city.npcPopulation.settings?.simulationDistance
      });
      await npcs.ready;
    }
    bootTimings.npcsMs = performance.now() - bootStarted;
    };
    const loadSky = () => applyEnvironmentProfile(city.environmentProfile).then(result => { bootTimings.environmentMs = performance.now() - bootStarted; return result; });
    let actorResult,skyStatus;
    if(mobileQuality){
      actorResult=actorMobileResult;
      await loadNpcs();
      bootJournal.mark("environment-hdr");
      setLoading(95,"PREPARANDO ILUMINAÇÃO","Preparando sua jornada","Configurando céu e iluminação regional.");
      skyStatus=await loadSky();
    }else{
      [actorResult,,skyStatus]=await Promise.all([actorsPromise,loadNpcs(),loadSky()]);
    }
    if (actorResult.error) throw actorResult.error;
    const [eragonStats, companion] = actorResult.result;
    saphira = companion;
    bootJournal.mark("render-setup");
    setLoading(95,"CONFIGURANDO RENDERIZAÇÃO","Preparando sua jornada","Preparando luz, câmera e controles.");
    regionalEnvironment.captureInterior();
    cinematicLook.configure(city.environmentProfile?.cinematic);
    regionalEnvironment.capture();
    trackingShadows.configure();
    bootJournal.mark("render-sky");
    const dynamicSky=await dayNight.configure(city.root,city.environmentProfile);
    bootJournal.mark("render-effects");
    livingLight.configure(city.root,currentRegion.id,{cloudBase:city.spawnPoints?.[0]?.position?.[1]??0,...city.environmentProfile?.cinematic},dynamicSky?{status:"dynamic-sky"}:skyStatus);
    const regionalCinema=city.environmentProfile?.cinematic||{};
    const fogBase=city.spawnPoints?.[0]?.position?.[1]??0;
    await renderPipeline.initialize({...regionalCinema,heightFog:{base:fogBase,...regionalCinema.heightFog}});
    ambientParticles.configure(city,regionalCinema);
    rainWeather.configure(city);
    localWaterReflection.configure(city.root);
    if(city.assetStatus){city.assetStatus.sky=skyStatus?.status==="loaded-hdr-pmrem";city.assetStatus.hdrEnvironment=skyStatus;}
    interactions.replaceSource(city.id, city.interactables || []);
    interactions.replaceSource("fauna-survival",npcs?.feedingTargets(()=>saphira,feedSaphira)||[]);
    collisionWorld.setColliders(city.colliders || []);
     surfaceNavigation=createSurfaceNavigator(city,collisionWorld);
    registerTestDestinations();
    const spawn = city.spawnPoints?.[0]?.position;
    if (Array.isArray(spawn) && spawn.length >= 3) {
      eragon.root.position.set(Number(spawn[0]) || 0, Number(spawn[1]) || 0, Number(spawn[2]) || 0);
    }
    if (saphira?.root && typeof city.heightAt === "function") {
      if(eastPreview){const origin=eragon.root.position;const candidate=[[0,7],[0,-7],[8,0],[-8,0]].map(([dx,dz])=>safeTestPoint(city,collisionWorld,[origin.x+dx,city.heightAt(origin.x+dx,origin.z+dz),origin.z+dz],5.8)).find(Boolean);if(!candidate)throw Error("Sem clareira segura para Saphira na prévia");saphira.root.position.set(candidate.x,candidate.y,candidate.z);}
      else saphira.root.position.y = city.heightAt(saphira.root.position.x, saphira.root.position.z);
    }

    combat=createReactiveWorld({vitals,city,npcs,eragon,saphira,inventory,notify:showNotice,active:reactiveActive,reachCheck:(p,q)=>canReachInterior(city?.interiorZones||[],p,q,"talk")});
    combat.walkableCheck=(a,x,z)=>{
      const p=a.root.position,y=city.heightAt(x,z);
      return Number.isFinite(y)&&Math.abs(y-p.y)<.65&&canReachInterior(city?.interiorZones||[],p,{x,y,z},"talk");
    };
    if(saphira?.root)recall=new CompanionRecall({root:saphira.root,playerRoot:eragon.root,heightAt:city.heightAt,colliders:city.colliders||[],bounds:city.regionBounds,
      radius:5.8,headingOffset:Math.PI/2,
      // The recall blocker check already tests the circular footprint.
      groundSafe:(x,z,r)=>!!safeTestPoint(city,collisionWorld,[x,city.heightAt(x,z),z],(mountedEastQA&&city.sectorAt(x,z)==="forest") ? .5 : r),
      occupied:(x,z,r)=>Math.hypot(eragon.root.position.x-x,eragon.root.position.z-z)<r+.34||
        (npcs?.actors||[]).some(a=>!a.life.dead&&Math.hypot(a.group.position.x-x,a.group.position.z-z)<r+a.radius)||
        [...(remoteActors?.peers.values()||[])].some(p=>Math.hypot(p.rider.root.position.x-x,p.rider.root.position.z-z)<r+.34),
      canMove:()=>companionActive()&&!nativeSaphiraInstance?.mountAssistActive()&&!quickMenu.open()&&!combat?.ended&&vitals.ratio("saphira")>0&&vitals.ratio("eragon")>0&&companionReady(),notify:showNotice});
    // Palancar's old marker spawn (12,33) was ~29.5 m from Eragon's entry (0,60).
    // Keep the existing proxy only; native authorized placement and explicit QA remain unchanged.
    if(publicSolo&&!eastPreview&&!eastLinkQA&&!interiorPreview&&!saphiraLocalQA)recall?.placeInitialProxy();
    installMountedFlightPilot();
    if(recall)defense=new CompanionDefense({combat,recall,active:()=>reactiveActive()&&!quickMenu.open()&&companionReady()&&!["V24","BlackDragonV6","BlackDragonV7"].includes(nativeSaphiraInstance?.capabilities.version),notify:showNotice});
    equipment=bindSceneEquipment({THREE,city,combat,interactions,npcs,notify:showNotice,active:reactiveActive});
    // One warm-up render compiles the scene before the player enters, without running an idle frame loop.
    updateCamera(0.016, true);
    if(!mobileQuality){
      city?.update(0.016,{player:eragon,camera});
      const initialTime=worldTime.snapshot();
      const initialWeather=worldWeather.update(initialTime.hour);
      trackingShadows.update(eragon.root.position,dayNight.update(initialTime,false,initialWeather));
      renderPipeline.setTimeState(dynamicSky?initialTime:null,initialWeather);
      livingLight.update(0,false,dynamicSky?initialTime:null,initialWeather);
      ambientParticles.update(0,false,initialWeather);
      rainWeather.update(0,initialWeather,initialTime,false);
      renderPipeline.setCloudState(livingLight.cloudState());
      bootJournal.mark("warmup-render");
      renderPipeline.render();
      bootJournal.mark("warmup-complete");
    }else bootJournal.mark("warmup-deferred","mobile: first render after entry");
    // Keep the loading screen and native Saphira request free of deferred fauna downloads.

    setLoading(96,"FINALIZANDO A ENTRADA","Preparando sua jornada","Ambiente e personagens preparados. Verificando os requisitos de entrada.");
    bootTimings.sceneReadyMs = performance.now() - bootStarted;
    bootJournal.mark("ready-to-enter");
    let serverStatus=await serverProbe;
    if(nativeGameRequired&&!serverStatus){setLoading(96,"CONECTANDO AO SERVIDOR","Conectando a Alagaësia","O servidor gratuito pode precisar de um tempo para reativar. Sua jornada será preparada após a conexão.");serverStatus=await probeServer(65000);}
    const access=companionAccess({eastPreview,interiorPreview,saphiraLocalQA,serverStatus,publicSolo,privateSolo});
    onlineAvailable=!publicSolo&&!privateSolo&&access.online;privateSaphiraAvailable=!publicSolo&&access.privateSaphira;
    serverSaphiraVersion=serverStatus?.saphiraVersion||null;
    privateSoloCompanionAvailable=serverStatus?.privateSoloCompanion===true&&privateSolo&&!publicSolo&&!privateV24&&!eastPreview&&(!mountedEastQA||ownerExpedition)&&!saphiraLocalQA&&location.origin==="https://elea-private-pilot-uom8.onrender.com"&&new URLSearchParams(location.search).get("drogon")!=="0";
    if(nativeGameRequired&&!privateSaphiraAvailable&&!(ownerExpedition&&privateSoloCompanionAvailable))throw Error("Servidor privado de Saphira indisponível. Recarregue para tentar novamente; o jogo não iniciará com o marcador cinza.");
    if(!publicSolo&&(onlineAvailable||privateSaphiraAvailable||ownerExpedition))lobby.show({privateSaphira:privateSaphiraAvailable,onlineAllowed:onlineAvailable,publicSolo,ownerExpedition});
    registerTestDestinations();
    bootTimings.readyMs=performance.now()-bootStarted;
    markLoadingPhase(4);
    setLoading(100,"TUDO PRONTO",eastPreview?"Du Weldenvarden está pronto":"Carvahall está pronto");
    startButton.disabled = false;
    startButton.textContent = "ENTRAR NO MUNDO";
    loadingMessage.textContent =
      (input.mobile ? "Use o direcional, arraste para olhar e toque nas ações. Explore na horizontal." : "Explore com WASD, olhe com o mouse e interaja com E. H abre os controles.");
    if(saphiraLocalQA){
      startButton.disabled=true;
      try{
        const {installLocalSaphiraPreview}=await import("./player/saphira-local-preview.js?v=black-dragon-v7-local-qa-v1");
        if(!disposed)saphiraPreviewController=installLocalSaphiraPreview({
          THREE,actor:saphira,player:eragon,city,startButton,
          safePoint:(point,radius)=>safeTestPoint(city,collisionWorld,point,radius),
          onPlaced:({ground,player})=>{
            eragon.root.position.set(player.x,player.y,player.z);
            eragon.root.rotation.y=Math.atan2(player.x-ground.x,player.z-ground.z);
            cameraYaw=eragon.root.rotation.y;cameraPitch=.16;
            eragon.velocity.set(0,0,0);eragon.verticalVelocity=0;eragon.grounded=true;
            audio.resetTracking();updateCamera(.016,true);
          }
        });
      }catch(error){startButton.disabled=false;console.warn("Local Saphira QA unavailable:",error);showError("Prévia local indisponível. O jogo padrão permanece acessível.");}
    }
  } catch (error) {
    setLoading(100, "NÃO FOI POSSÍVEL CARREGAR", eastPreview?"Falha ao preparar Du Weldenvarden":"Falha ao preparar Carvahall", "Verifique a conexão e recarregue a página. Não foi possível carregar um dos recursos locais.");
    const stage=bootJournal.snapshot().current.stage;
    bootJournal.mark("world-load-error",stage+": "+String(error?.message||error).slice(0,180));
    showError(stage+": "+(error?.message||String(error)));
    startButton.disabled = true;
    offerSafeGraphicsRetry(startButton,location.href);
  }
}

startButton.addEventListener("click", async () => {
  if(startButton.disabled||joining||disposed||started)return;
  bootJournal.mark("enter-world");
  const choice=entryChoice(location.href,ownerExpedition?{character:"eragon",online:false,invite:ownerExpeditionInvite()}:(onlineAvailable||privateSaphiraAvailable)?lobby.values():{character:"eragon",online:false,invite:""});
  joining=true;lobby.busy(true);
  // Resume the AudioContext within the user gesture on desktop or mobile.
  if(!mobileQuality)void audio.unlock().catch(error=>console.warn("Audio unavailable:",error));
  try{
    let placement=null,nativeModule=null;
    if(privateSoloCompanionAvailable&&!choice.online&&choice.character==="eragon"&&choice.invite){
      try{
        const candidate=await import("./player/drogon-private.js?v=drogon-planagem-1-drogon-roar-1-drogon-abilities-1-owner-solo-v1");
        const floorSafe=(p,r)=>{
          const out=safeTestPoint(city,collisionWorld,p,r);if(!out||r<30)return out;
          const clear=recall?.clear(out.x,out.z,false,r)===true;
          const unoccupied=!(npcs?.actors||[]).some(a=>!a.life.dead&&Math.hypot(a.group.position.x-out.x,a.group.position.z-out.z)<r+a.radius+5);
          const air=proxyAirFloor({heightAt:city.heightAt,bounds:city.regionBounds,colliders:city.colliders||[]},out.x,out.z,Math.max(28,r));
          return clear&&unoccupied&&Number.isFinite(air)?out:null;
        };
        const review=await candidate.loadPrivateDrogon(THREE,{actor:saphira,city,origin:eragon.root.position,safePoint:floorSafe,invite:choice.invite});
        if(disposed){review.instance.dispose();return;}
        nativeSaphiraInstance=review.instance;
        recall?.configure(review.instance.capabilities.recallConfig);
        defense?.reset();
        eragon.root.position.set(review.placement.player.x,review.placement.player.y,review.placement.player.z);
        eragon.grounded=true;
        cameraYaw=Math.atan2(review.placement.player.x-review.placement.ground.x,review.placement.player.z-review.placement.ground.z);
        eragon.root.rotation.y=cameraYaw;cameraPitch=.16;updateCamera(.016,true);
        interactions.unregisterSource("fauna-survival");
        installMountedFlightPilot();
      }catch(e){
        nativeSaphiraInstance?.dispose();nativeSaphiraInstance=null;
        // A different invite, disabled feature, unavailable asset or absent clearing keeps stock Saphira.
      }
    }
    if(ownerExpedition&&!nativeSaphiraInstance)throw Error("Não foi possível preparar Drogon para a expedição. Tente entrar de novo ou volte ao solo normal.");
    if(!nativeSaphiraInstance&&!publicSolo&&privateSaphiraAvailable){
      if(!choice.invite)throw Error("Informe seu convite individual para carregar Saphira.");
      if(mobileQuality)setLoading(100,"PREPARANDO SAPHIRA","Carregando Saphira","Conferindo seu convite e carregando o dragão. A próxima etapa é abrir o mundo.");
      lobby.status(privateV24?"Carregando Saphira V24 · QA solo privado…":serverSaphiraVersion==="V24"?"Carregando Saphira V24…":serverSaphiraVersion==="BlackDragonV7"?"Carregando Saphira V7 · movimentos BGE · Dennis Haupt…":serverSaphiraVersion==="BlackDragonV6"?"Carregando Saphira Black Dragon V6 · Dennis Haupt…":"Carregando Saphira do servidor…");
      nativeModule=await import("./player/saphira-native.js?v=private-expedition-20261211a");
      bootJournal.mark("native-saphira");
      const loaded=await loadCurrentPrivateSaphira({probe:()=>probeServer(65000),explicitVersion:privateV24?"V24":null,onVersion:version=>{serverSaphiraVersion=version;lobby.status("Carregando Saphira · "+version+"…");},load:version=>nativeModule.loadNativeSaphira(THREE,{invite:choice.invite,mobile:mobileQuality,assetBase,variant:privateV24?"V24":undefined,expectedVersion:version,qa:privateV24,allowV6Pilot:privateV6SoloPilot(location.href,choice),allowAssistQA:privateV6SoloPilot(location.href,choice)&&new URLSearchParams(location.search).get("mountAssistQA")==="1",allowSequenceQA:privateV6SoloPilot(location.href,choice)&&new URLSearchParams(location.search).get("mountSequenceQA")==="1",allowMotionQA:privateV6SoloPilot(location.href,choice)&&new URLSearchParams(location.search).get("motionQA")==="1"})});
      if(disposed){loaded.dispose();return;}
      if(mountedEastQA&&loaded.stats.version!=="BlackDragonV7"){loaded.dispose();throw Error("A expedição leste requer a versão privada autorizada BlackDragonV7.");}
      nativeSaphiraFactory=loaded;
      nativeSaphiraPlacement=(city,origin,safePoint)=>nativeModule.placeNativeSaphira(city,origin,safePoint,loaded.placementRadius());
      if(choice.character==="eragon"){
        const baseSafe=(point,radius)=>safeTestPoint(city,collisionWorld,point,radius);
        // Prefer a clearing that the actual mounted pilot can also use. Preserve normal entry if none fits.
        const mountSafe=(point,radius)=>{
          const candidate=baseSafe(point,radius);
          if(!candidate||radius<36)return candidate;
          if(!recall?.clear(candidate.x,candidate.z,false,radius))return null;
          if((npcs?.actors||[]).some(a=>!a.life.dead&&Math.hypot(a.group.position.x-candidate.x,a.group.position.z-candidate.z)<radius+a.radius))return null;
          return Number.isFinite(proxyAirFloor({heightAt:city.heightAt,bounds:city.regionBounds,colliders:city.colliders||[]},candidate.x,candidate.z,Math.max(44,radius)))?candidate:null;
        };
        placement=(loaded.stats.version==="H12"||["BlackDragonV6","BlackDragonV7"].includes(loaded.stats.version)&&privateV6SoloPilot(location.href,choice))?nativeSaphiraPlacement(city,eragon.root.position,mountSafe):null;
        if(!placement)placement=nativeSaphiraPlacement(city,eragon.root.position,baseSafe);
        if(!placement)throw Error("Não foi encontrada uma clareira para Saphira adulta.");
      }
    }
    if(choice.online&&onlineAvailable&&!publicSolo&&!privateSolo){
      if(!choice.invite)throw Error("Informe seu convite individual.");
      remoteActors=new RemoteActors(THREE,scene,eragon,saphira,nativeSaphiraFactory,fireFixtures,p=>roomAt(city?.interiorZones||[],p)?.id||null);
      multiplayer=new PrivateSession({onSnapshot:applyNetworkSnapshot,onStatus:networkStatus,onLost:networkLost});
      const joined=await multiplayer.join(choice.invite,choice.character,currentRegion.id,nativeSaphiraFactory?.stats?.version);
      const ownInventory=joined.players?.find(p=>p.id===joined.id)?.inventory;
      if(choice.character==="eragon"&&ownInventory){const session=multiplayer;inventory.bindNetwork((action,item)=>session.inventoryAction(action,item));void inventory.applyReplica(ownInventory);}
      if(disposed){stopOnline();return;}
      const session=multiplayer;if(!eastPreview)void import('./regions/palancar/west-encounters/private-client.js?v=west-release-v2').then(m=>{if(multiplayer===session&&!disposed)westPackModule=m;}).catch(e=>console.warn('Optional encounter module:',e.message));
      lobby.clearInvite();
    }
    selectedRider=choice.character;
    // Keep the normal solo character untouched; temporary pilot identities are not final art.
    if(onlineAvailable)selectLocalActor(THREE,eragon,saphira,selectedRider);
    if(placement&&nativeModule){
      nativeSaphiraInstance=nativeModule.attachNativeSaphira(saphira,nativeSaphiraFactory,placement);
      recall?.configure(nativeSaphiraInstance.capabilities.recallConfig);
      defense?.reset();
      eragon.root.position.set(placement.player.x,placement.player.y,placement.player.z);
      cameraYaw=Math.atan2(placement.player.x-placement.ground.x,placement.player.z-placement.ground.z);
      eragon.root.rotation.y=cameraYaw;cameraPitch=.16;updateCamera(.016,true);
      interactions.unregisterSource("fauna-survival");
      registerNativeMountAssist();
      installMountedFlightPilot();
      if(nativeSaphiraInstance.capabilities.motionQA){motionLabPanel?.remove();motionLabPanel=document.createElement("div");motionLabPanel.style.cssText="position:fixed;z-index:100;top:90px;left:12px;max-width:calc(100vw - 24px);padding:10px;background:#16222de8;color:white;border:1px solid #789;border-radius:8px;font:13px sans-serif";const label=document.createElement("div");label.textContent="V7 · inspeção de movimentos (sem combate ou montaria)";const select=document.createElement("select");const names=["idle","fly","glide","hover","assist","wings","fold","walk","run","fire","jaw","neck","tail","claw","foot","brow","tongue","muzzle","digit","knee","body"];for(const name of names){const o=document.createElement("option");o.value=name;o.textContent=name+(["tail","foot","digit","body"].includes(name)?" · deformação pendente":"");select.append(o);}const play=document.createElement("button"),stop=document.createElement("button");play.textContent="Reproduzir";stop.textContent="Parar";play.onclick=()=>{if(!started||isOnline()||recall?.inProgress()||mountedFlightPilot?.active||!recall?.clear(saphira.root.position.x,saphira.root.position.z,false,nativeSaphiraInstance.capabilities.radius)){showNotice("QA: aguarde Saphira em uma clareira.");return;}if(!nativeSaphiraInstance.startMotionStudy(select.value))showNotice("Clipe indisponível.");};stop.onclick=()=>nativeSaphiraInstance?.stopMotionStudy();motionLabPanel.append(label,select,play,stop);document.body.append(motionLabPanel);}
    }
    if(multiplayer){
      const origin=eragon.root.position.clone();
      const offsets=selectedRider==="eragon"?[[0,0]]:selectedRider==="arya"?[[2,0],[-2,0],[0,2]]:[[-2,0],[2,0],[0,-2]];
      for(const [dx,dz] of offsets){const x=origin.x+dx,z=origin.z+dz,p=safeTestPoint(city,collisionWorld,[x,city.heightAt(x,z),z]);if(p){eragon.root.position.set(p.x,p.y,p.z);break;}}
      if(!nativeSaphiraInstance)for(const [dx,dz] of offsets.map(([x,z])=>[x*4+8,z*4+8])){const x=eragon.root.position.x+dx,z=eragon.root.position.z+dz,p=safeTestPoint(city,collisionWorld,[x,city.heightAt(x,z),z],.8);if(p){saphira.root.position.set(p.x,p.y,p.z);break;}}
      registerTestDestinations();
      multiplayer.start(()=>({scene:currentRegion.id,rider:{...actorState(eragon.root),...(mountedFlightPilot?.active&&nativeSaphiraInstance?{mounted:true}:{})},dragon:{...actorState(saphira.root),...(selectedRider==="eragon"&&nativeSaphiraInstance?{animation:nativeSaphiraInstance.snapshot().animation==="fly"?"fly":"idle"}:{})}}));
    }
  }catch(e){motionLabPanel?.remove();motionLabPanel=null;stopOnline();interactions.unregisterSource("saphira-mount-assist");interactions.unregisterSource("proxy-mounted-flight");mountedFlightPilot=null;mountCommand=null;mountAccess=null;nativeSaphiraInstance?.dispose();nativeSaphiraInstance=null;nativeSaphiraFactory?.dispose();nativeSaphiraFactory=null;nativeSaphiraPlacement=null;recall?.configure({radius:5.8,nearDistance:10,rings:[7,10,14,19,25,32,40],walkLimit:16,cruiseHeight:20,headingOffset:Math.PI/2,replanDistance:5,temporaryProxy:true});if(mobileQuality)setLoading(100,"TENTE ENTRAR NOVAMENTE","Entrada disponível","Confira a mensagem abaixo e tente novamente.");lobby.status(e.message);lobby.busy(false);joining=false;return;}
  clearOwnerExpeditionInvite();lobby.clearInvite();lobby.hide();joining=false;
  started = true;
  if(ancientMagicRequested&&!isOnline()&&!interiorPreview&&!saphiraLocalQA&&(!mountedEastQA||ownerExpedition)&&selectedRider==="eragon"){
    const ready=()=>started&&input.enabled&&!document.hidden&&!quickMenu.open()&&!isOnline()&&selectedRider==="eragon";
    ancientMagic=attachAncientMagic(THREE,{
      app:document.getElementById("app"),hud:document.getElementById("vitals-hud"),scene,city,actor:eragon,resources:vitals,input,
      region:ownerExpedition?"palancar":currentRegion.id,cinematic:ownerExpedition,low:mobileQuality,notify:showNotice,ready,
      allowed:()=>{const a=combat?.actors.get("eragon");return ready()&&eragon.grounded&&!eragon.interactionLocked&&!eragon.pose&&!interactions.poseState&&!guidedFlight.active&&!mountedFlightPilot?.active&&!a?.guarding&&!a?.pending&&!a?.motion&&!combat?.animationLocked(a)&&!inventory.torchEquipped&&!inventory.torchBusy&&vitals.ratio("eragon")>0;},
      canReach:(from,to)=>canReachInterior(city?.interiorZones||[],from,to,"talk"),
      safe:(point,radius)=>safeTestPoint(city,collisionWorld,point,radius)
    });
  }
  if(ownerExpedition&&city.ownerFlightCourse)ownerGuide=bindOwnerGuide(document.getElementById("app"),city.ownerFlightCourse);
  audio.setPlaying(true);
  input.enabled = true;
  if (input.mobile) document.body.classList.add("playing-mobile");
  // Do not render even once in portrait/background; wait for a visible landscape.
  if(input.mobile&&(document.hidden||window.matchMedia("(orientation: portrait)").matches)){
    loading.classList.add("is-hidden");quickMenu.show();syncOrientation();return;
  }
  bootJournal.mark("first-frame-render");
  clock.start();
  if(mobileQuality){
    input.enabled=false;
    setLoading(100,"ENTRANDO NO MUNDO","Preparando a primeira imagem","Inicializando o cenário em etapas.");
    startAnimation();
    return;
  }
  animationRunning = true;
  animate();
  if (!animationRunning || !renderedFrames) return;
  loading.classList.add("is-hidden");
  quickMenu.show();
  syncOrientation();
  input.requestPointerLock(canvas);
});

canvas.addEventListener("click", () => {
  if (started && !quickMenu.open() && !input.mobile && !document.pointerLockElement) input.requestPointerLock(canvas);
});

function stepMountedFrame(dt,elapsedReal=dt){
  const motion=mountedFlightPilot.snapshot();
  const look=mountedLookFrame({freeOrbit:motion.freeOrbit,look:input.consumeLook(),axisState:input.getState(),cameraYaw,cameraPitch});
  cameraYaw=look.yaw;cameraPitch=look.pitch;
  mountedFlightPilot.update(motion.fastSolo?Math.min(elapsedReal,.20):dt,look.controls);
    if(nativeSaphiraInstance?.capabilities?.abilities){if(look.controls.dragonFire)nativeSaphiraInstance.requestAbility("fire");if(look.controls.dragonBite)nativeSaphiraInstance.requestAbility("bite");}
  return look.controls;
}

function updateCamera(dt, snap = false) {
  if(mountedFlightPilot?.active){activeInterior=null;setIndoorCameraMode("outside");if(camera.near!==.1){camera.near=.1;camera.updateProjectionMatrix();}
   const motion=mountedFlightPilot.snapshot(),p=eragon.root.position,native=!!nativeSaphiraInstance;
   const baseDist=mountedCameraDistance({native,speed:motion.speed,grounded:mountedFlightPilot.grounded,fastSolo:motion.fastSolo});
   const rail=sequenceQACamera(motion.sequence,mountedCameraDistance({native,grounded:true})),dist=rail?.distance??baseDist;
   const pitch=Math.max(.1,cameraPitch),desired=new THREE.Vector3(p.x+Math.sin(cameraYaw)*dist*Math.cos(pitch),p.y+4+dist*Math.sin(pitch),p.z+Math.cos(cameraYaw)*dist*Math.cos(pitch));
   const targetFov=motion.fastSolo?62+12*THREE.MathUtils.clamp(motion.speed/110,0,1):62;const nextFov=snap?targetFov:THREE.MathUtils.lerp(camera.fov,targetFov,1-Math.exp(-4*dt));if(Math.abs(nextFov-camera.fov)>.01){camera.fov=nextFov;camera.updateProjectionMatrix();}
   const ground=city.heightAt(desired.x,desired.z);if(Number.isFinite(ground))desired.y=Math.max(desired.y,ground+2);if(snap)camera.position.copy(desired);else camera.position.lerp(desired,1-Math.exp(-7*dt));camera.lookAt(p.x,p.y+.5,p.z);return;
  }
  if(Math.abs(camera.fov-62)>.01){camera.fov=snap?62:THREE.MathUtils.lerp(camera.fov,62,1-Math.exp(-5*dt));camera.updateProjectionMatrix();}
  if(guidedFlight.active){const p=eragon.root.position,h=guidedFlight.snapshot().heading;setIndoorCameraMode("outside");camera.position.set(p.x-h[0]*14,p.y+7,p.z-h[1]*14);camera.lookAt(p.x+h[0]*15,p.y-1,p.z+h[1]*15);return;}
  const zones=city?.interiorZones||[],p=eragon.root.position,room=roomAt(zones,p);
  const changed=room?.id!==activeInterior?.id;
  activeInterior=room;
  if(room){
    const frame=indoorFrame(room,p,eragon.height,cameraYaw,cameraPitch);
    setIndoorCameraMode(frame.mode);
    if(camera.near!==.05){camera.near=.05;camera.updateProjectionMatrix();}
    // Direct constrained placement, avoiding interpolation through walls at room entry/corners.
    camera.position.set(frame.position.x,frame.position.y,frame.position.z);
    camera.lookAt(frame.look.x,frame.look.y,frame.look.z);
    return;
  }
  if(camera.near!==.1){camera.near=.1;camera.updateProjectionMatrix();}
  snap=snap||changed;
  // Closer shoulder-height mobile framing, like Carter; desktop and
  // guided/mounted/interior cameras above retain their authored positions.
  const mobileGround=input.mobile;
  const orbitDistance=mobileGround?(innerHeight>innerWidth?3.35:3.2):cameraDistance;
  const focusRatio=mobileGround ? .56 : .64;
  const target = eragon.root.position.clone().add(new THREE.Vector3(0, eragon.height * focusRatio, 0));
  // Keep the physical camera at the existing low orbit instead of sinking into
  // the ground when the player looks high above Eragon.
  const orbitPitch = Math.max(CAMERA_MIN_ORBIT_PITCH, cameraPitch);
  const horizontal = orbitDistance * Math.cos(orbitPitch);
  const desired = new THREE.Vector3(
    target.x + Math.sin(cameraYaw) * horizontal,
    target.y + (mobileGround ? .46 : .58) + Math.sin(orbitPitch) * orbitDistance,
    target.z + Math.cos(cameraYaw) * horizontal
  );
  const safe=exteriorRoomLimit(zones,target,desired);
  desired.set(safe.x,safe.y,safe.z);
  if (snap) camera.position.copy(desired);
  else {camera.position.lerp(desired, 1 - Math.exp(-(mobileGround?8.5:10.5) * dt));const fixed=exteriorRoomLimit(zones,target,camera.position);camera.position.set(fixed.x,fixed.y,fixed.z);}
  if(camera.position.distanceTo(target)<.70){
    setIndoorCameraMode('eye');camera.near=.05;camera.updateProjectionMatrix();
    camera.position.copy(p).add(new THREE.Vector3(0,eragon.height*.86,0));
    const e=THREE.MathUtils.clamp(-cameraPitch,-1.2,1.2);
    camera.lookAt(camera.position.clone().add(new THREE.Vector3(-Math.sin(cameraYaw)*Math.cos(e),Math.sin(e),-Math.cos(cameraYaw)*Math.cos(e))));return;
  }
  setIndoorCameraMode('outside');
  if (cameraPitch >= CAMERA_MIN_ORBIT_PITCH) {
    camera.lookAt(target);
  } else {
    // Blend continuously from the actor-facing direction to an almost vertical
    // view of the sky, while retaining horizontal yaw and a stable world-up.
    const direction = target.clone().sub(camera.position);
    const horizontalLength = Math.hypot(direction.x, direction.z);
    const baseElevation = Math.atan2(direction.y, horizontalLength);
    const t = (CAMERA_MIN_ORBIT_PITCH - cameraPitch) / (CAMERA_MIN_ORBIT_PITCH - CAMERA_MIN_PITCH);
    const elevation = THREE.MathUtils.lerp(baseElevation, Math.PI / 2 - 0.035, t);
    const x = horizontalLength > 1e-6 ? direction.x / horizontalLength : -Math.sin(cameraYaw);
    const z = horizontalLength > 1e-6 ? direction.z / horizontalLength : -Math.cos(cameraYaw);
    camera.lookAt(camera.position.clone().add(new THREE.Vector3(
      x * Math.cos(elevation), Math.sin(elevation), z * Math.cos(elevation)
    )));
  }
}

function unlockDrogonAudio(event){
 if(!started||disposed||!nativeSaphiraInstance?.capabilities?.abilities||event.repeat||event.target?.matches?.("input,select,textarea,[contenteditable=true]")||document.querySelector("dialog[open]")||new URLSearchParams(location.search).has("noaudio"))return;
 if(!["KeyE","KeyR","KeyW","Space","KeyZ","KeyX"].includes(event.code))return;
 if(audio.context?.state==="running")return;
 // Safe-profile desktop may never have a pointer event after joining; the first actual control is also a valid user gesture.
 void audio.unlock({deferSamples:mobileQuality}).catch(error=>console.warn("Drogon audio unavailable:",error));
}
window.addEventListener("keydown",unlockDrogonAudio);
function unlockMobileAudio(){if(disposed||!started)return;bootJournal.mark("entry-audio-unlock");void audio.unlock({deferSamples:true}).then(()=>{if(deferredEntryStarted)return Promise.resolve(residentHydration).then(()=>{if(!disposed)return audio.startSamples();});}).catch(error=>console.warn("Mobile audio:",error));}

function startAnimation() {
  if (animationRunning) return;
  animationRunning = true;
  framePacer.reset();
  animationFrameId = requestAnimationFrame(animate);
}

function stopAnimation() {
  animationRunning = false;
  if (animationFrameId !== null) cancelAnimationFrame(animationFrameId);
  animationFrameId = null;
}

function animate() {
  if (!animationRunning) return;
  if(mobileQuality&&!framePacer.run(performance.now())){animationFrameId=requestAnimationFrame(animate);return;}
  try {
  const elapsedReal=clock.getDelta(),dt=Math.min(elapsedReal,0.05);
  if(mobileQuality){
    if(!mobileWarmupDone){
      if(!mobileWarmup){
        bootJournal.mark("entry-gpu-plan");
        updateCamera(.016,true);
        applyTrackedEntryGuard(0);
        const visibleNpcs=npcs?.prepareEntryVisibility(eragon.root)||0;
        bootJournal.mark("entry-gpu-visibility",{visibleNpcs});
        mobileWarmup=createMobileGpuWarmup(THREE,scene,camera);
      }
      frameStage="entry-gpu-batch";
      bootJournal.mark(frameStage,{...mobileWarmup.snapshot(),gpu:{textures:renderer.info.memory.textures,geometries:renderer.info.memory.geometries}});
      if(mobileWarmup.step(()=>renderPipeline.render(0))){
        animationFrameId=requestAnimationFrame(animate);return;
      }
      bootJournal.mark("entry-gpu-batches-complete",mobileWarmup.snapshot());
      mobileWarmup=null;mobileWarmupDone=true;
      animationFrameId=requestAnimationFrame(animate);return;
    }
    const phase=mobileEntryPhase(entryFrames);
    if(phase!=="simulation"){
      frameStage="entry-"+phase;bootJournal.mark(frameStage);
      if(phase==="locality-stream")city?.update(0,{player:eragon,camera});
      else{
        updateCamera(.016,true);
        const indoors=!!activeInterior;
        const timeState=worldTime.snapshot();
        const direction=dayNight.update(timeState,indoors,worldWeather.update(timeState.hour));
        trackingShadows.update(eragon.root.position,direction);
        renderPipeline.setInterior(indoors);
        applyTrackedEntryGuard(entryFrames);
        bootJournal.mark("entry-visible-submit",{frame:entryFrames,far:camera.far,textures:renderer.info.memory.textures,geometries:renderer.info.memory.geometries});
        renderPipeline.render(0);
        renderedFrames++;
      }
      entryFrames++;
      bootJournal.mark(frameStage+"-complete",{geometries:renderer.info.memory.geometries,textures:renderer.info.memory.textures,triangles:renderer.info.render.triangles,calls:renderer.info.render.calls});
      animationFrameId=requestAnimationFrame(animate);return;
    }
    if(entryFrames===3){
      bootJournal.mark("entry-first-simulation");
      input.enabled=true;
    }
    entryElapsed+=Math.min(elapsedReal,.1);
  }
  if(started&&!isOnline()&&!guidedFlight.active&&quickMenu.isMapOpen()){
    mountedFlightFX?.reset();frameStage='map-paused';animationFrameId=requestAnimationFrame(animate);return;
  }
  const localCombat=reactiveActive()&&!quickMenu.open()?combat:null;
  if(!localCombat)combat?.setGuard("eragon",false);
  if(input.mobile){
    const actor=localCombat?.actors.get("eragon");
    setMobileHudFlags(document.body,{mounted:!!mountedFlightPilot?.active,mountNear:document.body.hasAttribute("data-mobile-target-mount"),menuLocked:!!mountedFlightPilot?.active&&isOnline(),combat:!!localCombat&&!localCombat.ended&&Boolean(defense?.targetId||actor?.pending||actor?.motion||actor?.guarding)});
  }
  frameStage = 'player/input';
  input.setGroundLookMode(!guidedFlight.active&&!mountedFlightPilot?.active);

  if(guidedFlight.active){
    const sample=guidedFlight.update(dt);
    if(sample){
      const [x,y,z]=sample.position,[dx,dz]=sample.heading;
      saphira.root.position.set(x,y,z);saphira.root.rotation.y=Math.atan2(-dz,dx);
      eragon.root.position.set(x,y+2,z);eragon.root.rotation.y=Math.atan2(-dx,-dz);
      eragon.velocity.set(0,0,0);eragon.verticalVelocity=0;
      if(sample.done){const [lx,ly,lz]=sample.landing;eragon.root.position.set(lx,ly,lz);eragon.grounded=true;const route=city.flightTestRoute,landing=route?.companionLanding||[lx+7,city.heightAt(lx+7,lz),lz];saphira.root.position.set(...landing);cameraYaw=0;cameraPitch=.16;input.reset();updateCamera(.016,true);showNotice(route?.completionNotice||"Travessia técnica concluída · clareira superior");}
    }
  }else if(started&&mountedFlightPilot?.active){
    const controls=stepMountedFrame(dt,elapsedReal);
    const mountButton=document.getElementById("mount-tap");
    // update() can finish the dismount in this very frame. Don't turn the
    // on-foot camera back to the dragon or consume a second mount command.
    if(mountedFlightPilot.active){
      const motion=mountedFlightPilot.snapshot(),rail=sequenceQACamera(motion.sequence);
      if(!motion.freeOrbit){const targetYaw=saphira.root.rotation.y-(rail?.yawOffset??Math.PI/2),yawDiff=targetYaw-cameraYaw;cameraYaw+=Math.atan2(Math.sin(yawDiff),Math.cos(yawDiff))*(1-Math.exp(-7*dt));}
      if(mountButton){mountButton.hidden=false;mountButton.textContent=motion.phase==="mounting"?"MONTANDO":motion.phase==="dismounting"?"DESCENDO":mountedFlightPilot.grounded?"SAIR":motion.phase==="braking"?"FREANDO":motion.phase==="landing"?"POUSANDO":"POUSAR";}
      if(controls.mount)mountCommand?.();
    }else if(mountButton){mountButton.hidden=!mountCommand;mountButton.textContent="MONTAR";}
    interactions.update(eragon.root.position,{actor:eragon,actors:{eragon,saphira},resources:vitals});
    if(mountedFlightPilot.active&&controls.interact)window.dispatchEvent(new CustomEvent("elea:interact",{detail:{actor:eragon,position:eragon.root.position.clone()}}));
  }else if (started && !quickMenu.open()) {
    performTestJump();
    if(!guidedFlight.active){
    const look = input.consumeGroundLook();
    cameraYaw += look.yaw;
    cameraPitch = THREE.MathUtils.clamp(cameraPitch + look.pitch, CAMERA_MIN_PITCH, CAMERA_MAX_PITCH);

    const controls = input.getState();
    const mountButton=document.getElementById("mount-tap");if(mountButton){mountButton.hidden=!mountCommand;mountButton.textContent="MONTAR";}
    if(controls.mount){if(mountCommand?.()) {frameStage="mounted-entry";animationFrameId=requestAnimationFrame(animate);return;}else if(!mountCommand)showNotice("Montaria indisponível neste modo ou modelo.");}
    const attackButton=document.getElementById("attack-tap");if(attackButton)attackButton.hidden=inventory.torchEquipped||!reactiveActive()||!!combat?.ended;
    const ca=localCombat?.actors.get("eragon");
    const available=!!localCombat&&!localCombat.ended;
    for(const [id,show] of [["guard-hold",available&&!inventory.torchEquipped],["dodge-tap",available&&!inventory.torchEquipped],["recall-tap",companionActive()&&!!recall&&companionReady()],["stow-tap",(available||isOnline()&&inventory.canManage())&&(inventory.owned||inventory.torchEquipped||!!ca?.equipment)]]){
      const b=document.getElementById(id);if(b)b.hidden=!show;
    }
    const stow=document.getElementById("stow-tap");if(stow)stow.textContent=inventory.torchEquipped?"GUARDAR TOCHA":ca?.equipment&&!ca.equipment.carriedBy?"DEVOLVER":inventory.equipped?"GUARDAR":"SACAR";
    if(available){
      localCombat.setGuard("eragon",controls.guard);
      if(ca.guarding){eragon.root.rotation.y=cameraYaw;controls.axisX=controls.axisY=0;controls.sprint=controls.jump=false;eragon.velocity.set(0,0,0);}
      if(controls.dodge)dodgeEragon(controls.axisX,controls.axisY);
      if(controls.stow){if(inventory.torchEquipped)inventory.setTorchEquipped(false);else if(ca.equipment&&!ca.equipment.carriedBy)localCombat.drop("eragon");else if(inventory.owned)inventory.setEquipped(!inventory.equipped);}
    }
    if(isOnline()&&controls.stow&&(inventory.owned||inventory.torchEquipped)&&inventory.canManage())void Promise.resolve(inventory.torchEquipped?inventory.setTorchEquipped(false):inventory.setEquipped(!inventory.equipped)).catch(error=>showNotice(error.message));
    if(controls.recall)recallSaphira();
    eragon.combatActor=localCombat?.ended&&ca?.mode!=="dead"?null:ca||null;eragon.combatTime=localCombat?.time||0;
    eragon.setSprintArmed(inventory.equipped||!!ca?.equipment);
    if(ca&&!localCombat.ended&&(ca.pending||ca.motion||localCombat.animationLocked(ca))){controls.axisX=0;controls.axisY=0;controls.sprint=false;controls.jump=false;eragon.velocity.set(0,0,0);}
    const roomBeforeMove=roomAt(city?.interiorZones,eragon.root.position);
    eragon.setHealthRatio(selectedRider==="eragon"?vitals.ratio("eragon"):1);
    const beforeEastMove=eastLinkQA?{position:eragon.root.position.clone(),grounded:eragon.grounded,verticalVelocity:eragon.verticalVelocity}:null;
    ancientMagic?.before(dt,controls);
    eragon.update(dt, controls, cameraYaw, city?.heightAt,surfaceNavigation);
    if(!eragon.interactionLocked&&!eragon.navigationHandled)collisionWorld.resolve(eragon.root.position, 0.34);
    // Technical region boundary: prevent walking beyond available terrain.
    if (city?.regionBounds?.length === 4) {
      const [minX,minZ,maxX,maxZ] = city.regionBounds;
      const p = eragon.root.position;
      p.x = THREE.MathUtils.clamp(p.x,minX + 1,maxX - 1);
      p.z = THREE.MathUtils.clamp(p.z,minZ + 1,maxZ - 1);
    }
    if(beforeEastMove&&!Number.isFinite(city.heightAt(eragon.root.position.x,eragon.root.position.z))){eragon.root.position.copy(beforeEastMove.position);eragon.grounded=beforeEastMove.grounded;eragon.verticalVelocity=beforeEastMove.verticalVelocity;eragon.velocity.set(0,0,0);}
    if (eragon.grounded && !eragon.navigationHandled && typeof city?.heightAt === "function") {
      const ground = city.heightAt(eragon.root.position.x, eragon.root.position.z);
      if (Number.isFinite(ground)) eragon.root.position.y = ground;
    }
    const playerPos=eragon.root.position;
    const roomAfterMove=roomAt(city?.interiorZones,playerPos)||((roomBeforeMove&&playerPos.x>roomBeforeMove.bounds[0]&&playerPos.x<roomBeforeMove.bounds[2]&&playerPos.z>roomBeforeMove.bounds[1]&&playerPos.z<roomBeforeMove.bounds[3])?roomBeforeMove:null);
    if(roomAfterMove&&!eragon.grounded&&!eragon.interactionLocked&&!eragon.navigationHandled){const capped=indoorHeadroom(roomAfterMove,city.heightAt(playerPos.x,playerPos.z),eragon.height,playerPos.y);if(capped<playerPos.y){playerPos.y=capped;eragon.verticalVelocity=Math.min(0,eragon.verticalVelocity);}}
    interactions.update(eragon.root.position, {
      actor: eragon,
      actors: { eragon, saphira },
      resources: vitals,
      canReach:(target,position)=>canReachInterior(city?.interiorZones||[],eragon.root.position,position,target.action)
    });

    if(controls.attack)attackNpc();
    if (controls.interact && vitals.ratio('eragon')>0&&!ca?.guarding&&!localCombat?.animationLocked(ca)) {
      // E emite a ação contextual comum; cada localidade registra seus próprios alvos.
      window.dispatchEvent(new CustomEvent("elea:interact", {
        detail: { actor: eragon, position: eragon.root.position.clone() }
      }));
    }
    }
  }

  ancientMagic?.after(dt);
  frameStage = 'saphira';
  saphira?.update(dt);
  saphiraPreviewController?.update(dt);
  if(!guidedFlight.active&&!mountedFlightPilot?.active)recall?.update(dt);
  const mountedMotion=mountedFlightPilot?.active?mountedFlightPilot.snapshot():null;
  if(ownerGuide){
   const p=mountedMotion?saphira.root.position:eragon.root.position;
   const d=Math.hypot(p.x-city.ownerFlightCourse.osilon.x,p.z-city.ownerFlightCourse.osilon.z);
   ownerGuide.update({p,yaw:cameraYaw,active:!!mountedMotion,phase:mountedMotion?.phase,forestReady:city.assetStatus.eastLinkQA.forest==="ready",
    alt:p.y-city.heightAt(p.x,p.z),landingClear:d<16&&mountedMotion?.phase==="airborne"?ownerLandingClear?.(p.x,p.z):null,
    menu:quickMenu.open()||ancientMagic?.isOpen(),ready:started&&input.enabled&&!document.hidden});
  }
  const flightSpeedFxEnabled=!!mountedMotion&&(integratedFlightQA||mountedMotion.freeOrbit);
  if(mountedMotion?.freeOrbit)mountedMotion.flowSide=Math.cos(saphira.root.rotation.y-cameraYaw);
  if(flightSpeedFxEnabled&&!mountedFlightFX)mountedFlightFX=createMountedFlightFX({canvas,mobile:mobileQuality||input.mobile});
  mountedFlightFX?.update(dt,mountedMotion,flightSpeedFxEnabled&&!quickMenu.open());
  const nativeVersion=nativeSaphiraInstance?.capabilities.version;
  nativeSaphiraInstance?.setRecallState(mountedMotion?mountedFlightPilot.flightState:(recall?.state||"idle"),
   ["BlackDragonV6","BlackDragonV7","DrogonPrivate"].includes(nativeVersion)&&mountedMotion
    ?{mounted:true,transition:["mounting","dismounting"].includes(mountedMotion.phase),phase:mountedMotion.phase,
     speed:mountedMotion.speed,vertical:mountedMotion.vertical,visualState:mountedMotion.visualState,wingRate:mountedMotion.wingRate,
     ...mountedFlightPilot.attitude,height:saphira.root.position.y-city.heightAt(saphira.root.position.x,saphira.root.position.z)}
    :nativeVersion==="V24"?recall?.groundSnapshot():null);
  nativeSaphiraInstance?.update(mountedMotion?.fastSolo?Math.min(elapsedReal,.20):dt);
  if(nativeSaphiraInstance?.capabilities?.abilities){
   drogonFX??=createDrogonEncounterFX({T:THREE,scene,audio,lowMemory:mobileQuality||input.mobile,world:()=>city,combat:()=>combat});
   drogonFX.tick(mountedMotion?.fastSolo?Math.min(elapsedReal,.12):dt,nativeSaphiraInstance,mountedMotion);
  }
  if(nativeSaphiraInstance&&mountedFlightPilot?.active)mountedFlightPilot.refreshRider();
  if (!guidedFlight.active && !mountedFlightPilot?.active && !recall?.inProgress() && saphira?.root && typeof city?.heightAt === "function") {
    const y=city.heightAt(saphira.root.position.x,saphira.root.position.z);if(!eastLinkQA||Number.isFinite(y))saphira.root.position.y=y;
  }
  frameStage = 'locality';
  if(mobileQuality&&frameCheckpoint(entryFrames))bootJournal.mark('entry-locality-update',{frame:entryFrames});
  city?.update(dt, { player: eragon, camera });
  if(eastLinkQA&&city.assetStatus.eastLinkQA.revision!==eastLinkRevision){eastLinkRevision=city.assetStatus.eastLinkQA.revision;registerTestDestinations();}
  frameStage = 'npcs';
  if(mobileQuality&&frameCheckpoint(entryFrames))bootJournal.mark('entry-npc-update',{frame:entryFrames});
  if(localCombat&&!localCombat.ended&&!guidedFlight.active&&!mountedFlightPilot?.active){defense?.update();localCombat.step(dt);defense?.update();}
  if(!reactiveActive()||!quickMenu.open())npcs?.update(dt, { player: eragon, saphira, camera, combat:guidedFlight.active||localCombat?.ended?null:localCombat,night:worldTime.snapshot().night>.5 });
  updateWestPack();
  updateHostedSolo();
  remoteActors?.update(dt);
  frameStage = 'hud';
  if(started&&input.enabled&&!quickMenu.open()&&!document.hidden&&!ancientMagic?.isOpen())vitals.update(ancientMagic?Math.min(elapsedReal,.2):dt);
  vitalsHud.update(vitals.snapshot(),dt,started&&selectedRider==="eragon");
  frameStage = 'camera/shadows';
  updateCamera(dt);
  interiorLighting.update(guidedFlight.active?null:activeInterior);
  if (![...camera.position.toArray(), ...eragon.root.position.toArray()].every(Number.isFinite)) throw new Error('Posição inválida de câmera ou jogador');
  frameStage = 'render';
  if (renderer.getContext().isContextLost()) throw new Error('Contexto WebGL perdido');
  const indoors=!!activeInterior&&!guidedFlight.active;
  if(privateClarityQA)qaRestoreEnvironmentFog();
  cinematicLook.update(indoors);
  const timeState=worldTime.update(started?elapsedReal:0,isOnline());
  const weatherState=worldWeather.update(timeState.hour,started?elapsedReal:0);
  const dragonAudioMotion=nativeSaphiraInstance?.snapshot();
  const baselineDragonAudio=dragonAudioMotion?.flight&&dragonAudioMotion.animation==="fly"&&(recall?.state==="fly"||mountedFlightPilot?.flightState==="fly")&&!guidedFlight.active&&!nativeSaphiraInstance?.mountAssistActive()&&saphira?.root
    ?{native:true,airborne:true,actorId:"saphira",position:saphira.root.position}:null;
  // Native clip time drives foley, while mounted movement drives wind.
  const recallAudioPhase={takeoff:"takeoff",fly:"airborne",land:"landing"}[recall?.state]||"grounded";
  const audioPhase=mountedMotion?.phase??recallAudioPhase;
  const dragonAudioSource=regionalAudioStudy&&dragonAudioMotion?.flight&&!guidedFlight.active&&!nativeSaphiraInstance?.mountAssistActive()&&saphira?.root
    ?{native:true,actorId:"saphira",mounted:!!mountedMotion,phase:audioPhase,
      airborne:["takeoff","airborne","braking","landing"].includes(audioPhase),animation:dragonAudioMotion.animation,cycle:dragonAudioMotion.version==="BlackDragonV7"?dragonAudioMotion.audioWingPhase:null,
      speed:mountedMotion?.speed,frameSeconds:mountedMotion?.fastSolo?Math.min(elapsedReal,.20):dt,position:saphira.root.position}:baselineDragonAudio;
  audio.update(dt,{camera,player:eragon,npcs,interior:activeInterior,guidedFlight:guidedFlight.active,daylight:timeState.daylight,fireSources:fireFixtures.audioSources(),weather:weatherState,dragon:dragonAudioSource});
  if(city?.environmentTransition){
    const blend=city.environmentTransition();
    if(blend.target!==regionalLightSource||indoors!==regionalLightIndoor){regionalLightSource=blend.target;regionalLightIndoor=indoors;regionalLightTarget=cinematicRegionProfile(THREE,blend.target,effectSearch,indoors);}
    const baseline=regionalEnvironment.sample(regionalLightTarget,blend.weight,dt,blend.fogWeight,indoors);
    if(!dayNight.setRegionalBaseline(baseline))regionalEnvironment.apply(baseline);
    const w=regionalEnvironment.snapshot().weight;
    if(blend.target!==regionalCinemaTarget||Math.abs(w-regionalCinemaWeight)>=.02||(w!==regionalCinemaWeight&&(w===0||w===1))){
      regionalCinemaTarget=blend.target;regionalCinemaWeight=w;
      regionalCinemaProfile=blendRegionalCinema(THREE,city.environmentProfile?.cinematic,blend.target?.cinematic,w,city.spawnPoints?.[0]?.position?.[1]??0,blend.targetBase??0);
      renderPipeline.configure(regionalCinemaProfile);
      ambientParticles.setRegionalProfile(regionalCinemaProfile);
    }
  }
  // On isolated scenes the same baseline contract is needed at doorways.
  if(!city?.environmentTransition&&regionalLightIndoor!==indoors){
    regionalLightIndoor=indoors;
    const baseline=regionalEnvironment.sample(null,0,dt,0,indoors);
    if(!dayNight.setRegionalBaseline(baseline))regionalEnvironment.apply(baseline);
  }
  const timeDirection=dayNight.update(timeState,indoors,weatherState);
  trackingShadows.update(eragon.root.position,timeDirection);
  renderPipeline.setTimeState(timeDirection?timeState:null,weatherState);
  livingLight.update(dt,indoors,timeDirection?timeState:null,weatherState);
  ambientParticles.update(dt,indoors,weatherState);
  rainWeather.update(dt,weatherState,timeState,indoors);
  renderPipeline.setCloudState(livingLight.cloudState());
  localWaterReflection.update(dt,!!activeInterior&&!guidedFlight.active);
  renderPipeline.setInterior(!!activeInterior&&!guidedFlight.active);
  fireFixtures.update(dt,camera.position.toArray(),indoors?activeInterior.id:null);
  if(mobileQuality&&frameCheckpoint(entryFrames))bootJournal.mark("entry-render-submit",{frame:entryFrames,previousTriangles:renderer.info.render.triangles,previousCalls:renderer.info.render.calls,textures:renderer.info.memory.textures,geometries:renderer.info.memory.geometries});
  const privateClarityActive=qaApplyPrivateClarity(entryFrames,indoors);
  if(mobileRenderPolicy&&!privateClarityActive)applyTrackedEntryGuard(entryFrames);
  renderPipeline.render(dt);
  if(mobileRenderPolicy){const metrics=renderPipeline.snapshot();const quality=mobileRenderPolicy.sample({triangles:metrics.triangles,calls:metrics.drawCalls,cpuMs:metrics.cpuRenderSubmitMs,frameMs:elapsedReal*1000});const ratio=Math.min(window.devicePixelRatio||1,quality.ratio);if(!privateClarityActive&&renderer.getPixelRatio()!==ratio){renderer.setPixelRatio(ratio);renderPipeline.resize();}}
  renderedFrames++;
  if(mobileQuality&&frameCheckpoint(entryFrames))bootJournal.mark("entry-render-complete",{frame:entryFrames,triangles:renderer.info.render.triangles,calls:renderer.info.render.calls,textures:renderer.info.memory.textures,geometries:renderer.info.memory.geometries});
  if(mobileQuality){
    entryFrames++;
    if(entryFrames===4){
      bootJournal.mark("first-playable-frame",{revision:"mobile-responsiveness-v16",frame:entryFrames,triangles:renderer.info.render.triangles,calls:renderer.info.render.calls,textures:renderer.info.memory.textures,geometries:renderer.info.memory.geometries});
      loading.classList.add("is-hidden");quickMenu.show();syncOrientation();
      if(!new URLSearchParams(location.search).has("noaudio"))window.addEventListener("pointerdown",unlockMobileAudio,{once:true,capture:true});
    }
    if(deferResidentModels&&!residentHydration&&deferredEntryReady(entryFrames,entryElapsed)){
      residentHydration=Promise.resolve(npcs?.startResidentVisuals(eragon.root.position))
        .then(result=>{if(result?.errors.length)console.warn("Alguns moradores não carregaram:",result.errors);})
        .catch(error=>console.warn("Modelos dos moradores:",error))
        .finally(()=>{residentHydrationComplete=true;});
      bootJournal.mark("entry-resident-models");
    }
    if(!deferredEntryStarted&&deferredEntryReady(entryFrames,entryElapsed)){
      deferredEntryStarted=true;
      bootJournal.mark("entry-deferred-audio");
      void Promise.resolve(residentHydration).then(()=>{if(!disposed)return audio.startSamples();}).catch(error=>console.warn("Deferred audio:",error));
    }
    // Keep asset decode and the initial audio bank from starting on the same frame.
    if(deferredEntryStarted&&entryElapsed>=4&&!deferredNpcStarted&&residentHydrationComplete&&audio.samplesReady()){
      deferredNpcStarted=true;
      bootJournal.mark("entry-deferred-npcs");
      npcs?.startDeferredVisuals();
    }
    if(deferResidentModels&&!decorativeStarted&&residentHydrationComplete&&entryElapsed>=6&&(audio.samplesReady()||entryElapsed>=8)&&city?.startDeferredDecorativeAssets){
      decorativeStarted=true;
      void city.startDeferredDecorativeAssets().catch(error=>console.warn("Decoração complementar:",error));
    }
    if(entryFrames===60||entryFrames%120===0)mobileResourceSnapshot=uniqueGeometryBytes(scene);
    if(entryFrames===60)bootJournal.mark("entry-stable-frames",{frames:renderedFrames,geometries:renderer.info.memory.geometries,textures:renderer.info.memory.textures});
  }else if(renderedFrames===1){bootTimings.firstFrameMs=performance.now()-bootStarted;bootJournal.mark("first-playable-frame",{bootTimings:{...bootTimings}});setTimeout(()=>{if(!disposed&&started)npcs?.startDeferredVisuals();},1000);}
  frameStage = 'presented';
  animationFrameId = requestAnimationFrame(animate);
  } catch (error) {
    frameError = {stage:frameStage,message:error?.message || String(error)};
    bootJournal.mark('frame-error',frameError.stage);
    console.error('ELEA frame failure',frameError,error);
    stopAnimation();
    stopOnline();
    audio.setPlaying(false);
    started = false;
    input.enabled = false;
    loading.classList.remove('is-hidden');
    setLoading(100,'FALHA NO FRAME','Não foi possível entrar no mundo',frameError.stage+': '+frameError.message);
    startButton.disabled = true;
    showError(frameError.stage+': '+frameError.message);
    offerSafeGraphicsRetry(startButton,location.href);
  }
}

function syncOrientation() {
  if (!input.mobile) return;
  const portrait = window.matchMedia("(orientation: portrait)").matches;
  const suspended = portrait || document.hidden;
  document.body.classList.toggle("mobile-portrait", portrait);
  if (!started) return;
  input.enabled = !suspended&&(!mobileQuality||entryFrames>=3);
  if (suspended) { input.reset(); stopAnimation(); clock.stop(); audio.setPlaying(false); }
  else if (!animationRunning) { if(!renderedFrames)bootJournal.mark("first-frame-render");clock.start(); audio.setPlaying(true); startAnimation(); }
}
document.addEventListener("visibilitychange", syncOrientation);
function onResize(){
  syncOrientation();
  camera.aspect=window.innerWidth/window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,mobileQuality?mobileRenderPolicy.snapshot().ratio:1.35));
  renderer.setSize(window.innerWidth,window.innerHeight);
  renderPipeline.resize();
}
window.addEventListener("resize",onResize);
syncOrientation();
canvas.addEventListener('webglcontextlost', event => {
  event.preventDefault();
  stopAnimation();
  stopOnline();
  audio.setPlaying(false);
  started = false;
  input.enabled = false;
  frameError = {stage:'webgl',message:'Contexto gráfico perdido. Recarregue a página.'};
  bootJournal.mark('webgl-context-lost');
  loading.classList.remove('is-hidden');
  setLoading(100,'CONTEXTO WEBGL PERDIDO','Falha gráfica',frameError.message);
  startButton.disabled = true;
  showError(frameError.message);
  offerSafeGraphicsRetry(startButton,location.href);
});

window.addEventListener("contextmenu", (event) => event.preventDefault());
window.addEventListener("pagehide",()=>{stopHostedSolo();audio.setPlaying(false);if(isOnline()){stopOnline();stopAnimation();started=false;input.enabled=false;input.reset();}});

window.addEventListener("elea:interact", (event) => {
  if(vitals.ratio("eragon")<=0||(reactiveActive()&&combat?.animationLocked(combat.actors.get("eragon"))))return;
  const detail = event.detail || {};
  const actionContext={...detail,actor:eragon,actors:{eragon,saphira},resources:vitals,canReach:(target,position)=>canReachInterior(city?.interiorZones||[],eragon.root.position,position,target.action)};
  const target=interactions.validateCurrent(actionContext);
  if(!target)return;
  if(multiplayer&&target?.action==="door.open"){multiplayer.openDoor(String(target.id));audio.emit("interaction.door",{position:target.position||eragon.root.position});return;}
  if(multiplayer&&target&&!["sit","lie-down","__pose-exit"].includes(target.action)&&!(nativeSaphiraInstance?.capabilities.mountPilot&&["mount","dismount"].includes(target.action)&&target.id.startsWith("flight-pilot-"))){showNotice("Interação indisponível no piloto online.");return;}
  const played = interactions.activate(actionContext);
  if(played!==false&&target){
    if(ownerExpedition&&!isOnline()&&target.id==="sloan-counter-inspect")void npcs?.playCounterGive(eragon.root.position.clone());
    const type=target.action==="door.open"||target.action==="door.toggle"?"interaction.door":target.action==="sit"||target.action==="lie-down"?"interaction.furniture":"interaction.object";
    audio.emit(type,{position:target.position||eragon.root.position});
  }
});

const resourceApi = {
  snapshot: () => vitals.snapshot(),
  damage: (entity, amount, source = null, direction = "front") => {
    if(isOnline())return 0;
    const id=entity==="eragonHealth"?"eragon":entity==="saphiraHealth"?"saphira":entity;
    if(reactiveActive()&&combat?.actors.has(id))return combat.damage(id,amount,typeof source==="string"?source:null);
    if(!["eragon","saphira","eragonHealth","saphiraHealth"].includes(entity))return npcs?.damage(entity,amount,source,source==="saphira"?saphira?.root?.position:source==="eragon"?eragon.root.position:null)||0;
    const applied = vitals.damage(entity, amount, source);
    if(applied>0&&(entity==="eragon"||entity==="eragonHealth")){
      eragon.setHealthRatio(vitals.ratio("eragon"));eragon.reactToHit(direction);
      if(vitals.ratio("eragon")<=0){input.reset();eragon.velocity.set(0,0,0);showNotice("Eragon caiu. Recarregue para reiniciar o teste.");}
    }
    return applied;
  },
  heal: (entity, amount, source = null) => vitals.heal(entity, amount, source),
  spendMagic: (amount, source = null) => vitals.spendMagic(amount, source),
  restoreMagic: (amount, source = null) => vitals.restoreMagic(amount, source)
};

window.ELEA_RUNTIME = {
  version: "0.8.5-crossplay-pilot",
  multiplayer:{snapshot:()=>({available:onlineAvailable,online:isOnline(),character:selectedRider,peers:remoteActors?.peers.size||0,doors:[...openDoors]})},
  activeScene: eastLinkQA?"east-link-qa":eastPreview?"du-weldenvarden-west-preview":"carvahall-first-autonomous-population",
  interiorDiagnostics:{...((interiorPreview||firePreview)?{probe:probeInterior}:{}),snapshot:()=>({room:activeInterior?.id||null,mode:interiorCameraMode,lighting:interiorLighting.snapshot(),zones:(city?.interiorZones||[]).map(r=>({id:r.id,kind:r.kind,profile:r.profile,detailStatus:r.detailStatus,bounds:r.bounds,floorY:r.floorY,ceilingY:r.ceilingY,previewPlan:r.previewPlan||null,previewLevels:r.previewLevels||null}))})},
  inventory:{snapshot:()=>inventory.snapshot(),attachmentDiagnostics:()=>inventory.attachmentDiagnostics()},
  equipmentDiagnostics:{snapshot:()=>equipment?.snapshot()||[]},
  companionDiagnostics:{snapshot:()=>({...(recall?.snapshot()||{}),defense:defense?.snapshot()||null})},
  locomotionDiagnostics:{snapshot:()=>({pack:eragon.carterPackStatus,clip:eragon.activeAction?.getClip().name||null,armed:eragon.sprintArmed})},
  combatDiagnostics:{snapshot:()=>({enabled:reactiveActive(),state:combat?.snapshot()||null,eragonRig:eragon.rigCompatibility||null,eragonClips:eragon.combatAnimation?.snapshot()||null})},
  flightDiagnostics:{snapshot:()=>({...guidedFlight.snapshot(),access:mountAccess?.()||{reason:"No mounted pilot installed",version:nativeSaphiraInstance?.capabilities.version||null},mounted:mountedFlightPilot?.snapshot()||null,drogonAbilities:drogonFX?.snapshot()||null,view:mountedFlightPilot?.active?{yaw:cameraYaw,pitch:cameraPitch,heading:saphira.root.rotation.y}:null,mountedProxy:!nativeSaphiraInstance?mountedFlightPilot?.snapshot()||null:null})},
  testTravel:{destinations:()=>listTestDestinations().map(({key,id,label,position,lookAt})=>({key,id,label,position:[...position],...(lookAt?{lookAt:[...lookAt]}:{})})),jump:requestTestJump},
  getActors: () => ({ eragon: eragon.root, saphira: saphira?.root || null, npcs: npcs?.root || null }),
  saphiraPreview:{snapshot:()=>saphiraPreviewController?.snapshot()||{active:false,localOnly:true},setClip:key=>saphiraPreviewController?.setClip(key)===true},
  saphiraNative:{inspectMountRig:()=>{if(isOnline()||!nativeSaphiraInstance)return null;return {rig:nativeSaphiraInstance.inspectMountRig(),clips:nativeSaphiraFactory?.stats?.clips||[],riderClips:eragon.clips.map(c=>c.name)};},
    previewMountAssist:profile=>{if(new URLSearchParams(location.search).get('mountAssistQA')!=='1'||isOnline()||!nativeSaphiraInstance||!started||guidedFlight.active||recall?.inProgress()||defense?.targetId||activeInterior||eragon.interactionLocked||vitals.ratio('saphira')<=0)return {ok:false,reason:'requires-authorized-idle-solo-mountAssistQA'};try{return nativeSaphiraInstance.previewMountAssist(profile);}catch(e){return {ok:false,reason:String(e.message||e)};}},
    previewCalibratedMountAssist:(side="left")=>{if(new URLSearchParams(location.search).get('mountAssistQA')!=='1'||isOnline()||!nativeSaphiraInstance||!started||guidedFlight.active||recall?.inProgress()||defense?.targetId||activeInterior||eragon.interactionLocked||interactions.poseState||vitals.ratio('saphira')<=0||vitals.ratio('eragon')<=0)return {ok:false,reason:'requires-authorized-idle-solo-mountAssistQA'};if((privateV24||nativeSaphiraInstance.capabilities.version==="BlackDragonV7")&&!recall?.clear(saphira.root.position.x,saphira.root.position.z,false,nativeSaphiraInstance.capabilities.radius))return {ok:false,reason:"V24-ground-not-flat-or-clear"};try{return nativeSaphiraInstance.previewCalibratedMountAssist(side);}catch(e){return {ok:false,reason:String(e.message||e)};}},
    previewDeepMountAssist:(side="left")=>{if(new URLSearchParams(location.search).get('mountAssistQA')!=='1'||isOnline()||!nativeSaphiraInstance||!started||guidedFlight.active||recall?.inProgress()||defense?.targetId||activeInterior||eragon.interactionLocked||interactions.poseState||vitals.ratio('saphira')<=0||vitals.ratio('eragon')<=0)return {ok:false,reason:'requires-authorized-idle-solo-mountAssistQA'};if((privateV24||nativeSaphiraInstance.capabilities.version==="BlackDragonV7")&&!recall?.clear(saphira.root.position.x,saphira.root.position.z,false,nativeSaphiraInstance.capabilities.radius))return {ok:false,reason:"V24-ground-not-flat-or-clear"};try{return nativeSaphiraInstance.previewCalibratedMountAssist(side,true);}catch(e){return {ok:false,reason:String(e.message||e)};}},
    raiseMountAssist:()=>nativeSaphiraInstance?.raiseMountAssist()||false,
    cancelMountAssist:()=>nativeSaphiraInstance?.cancelMountAssist(),
    surveySummit:()=>{if(isOnline()||!nativeSaphiraFactory||!nativeSaphiraInstance||guidedFlight.active||recall?.inProgress())return {state:'requires-idle-authorized-solo-H12',releaseAllowed:false};try{const envelope=nativeSaphiraFactory.measureEnvelope();return {state:'sampled-private-bounds',envelope,terrain:city?.surveySummitLanding?.(envelope.safetyRadius)||null,releaseAllowed:false};}catch(e){return {state:'measurement-failed',error:String(e.message||e),releaseAllowed:false};}},snapshot:()=>({configured:privateSaphiraAvailable,version:nativeSaphiraFactory?.stats?.version||null,loaded:!!nativeSaphiraFactory,local:!!nativeSaphiraInstance,motion:nativeSaphiraInstance?.snapshot()||null,remote:[...(remoteActors?.peers.values()||[])].filter(p=>!!p.dragonVisual).length})},
  npcDiagnostics: { snapshot: () => npcs?.snapshot() || null,
    ...(firePreview?{advanceFireQA(seconds=10){
      if(!started||isOnline()||!worldTime.snapshot().fixed||worldTime.snapshot().night<.5||activeInterior?.id!=="seven-sheaves"||!npcs||!Number.isFinite(seconds)||seconds<=0||seconds>15)return {ok:false,reason:"requires fixed-night solo Seven Sheaves review"};
      const target="seven-sheaves-interior-torch",source="seven-sheaves-portable-source";
      const objects=city.getNpcActionObjects?.()||[];
      if(!objects.some(o=>o.id===source)||!objects.some(o=>o.id===target))return {ok:false,reason:"objects not loaded"};
      const rows=[];const actor=npcs.actors.find(a=>a.definition.id==="morn");
      if(!actor?.visual)return {ok:false,reason:"Morn not loaded"};
      for(let i=0;i<Math.ceil(seconds*30);i++){
        npcs.update(1/30,{player:eragon,saphira,camera,combat:combat?.ended?null:combat,night:true});
        if(i%30===0||actor.fireDiagnostic?.phase==="done")rows.push({step:i,position:actor.group.position.toArray(),routeIndex:actor.routeIndex,fire:actor.fireDiagnostic?{...actor.fireDiagnostic}:null});
        if(actor.fireDiagnostic?.phase==="done")break;
      }
      fireFixtures.update(1/30,camera.position.toArray(),activeInterior.id);
      return {ok:true,rows,actor:npcs.snapshot().actors.find(a=>a.id==="morn"),fixtures:fireFixtures.snapshot()};
    }}:{}) },
  audio:{snapshot:()=>audio.snapshot(),setVolume:value=>audio.setVolume(value),setMuted:value=>audio.setMuted(value),emit:(type,options)=>audio.emit(type,options),registerSample:(id,url)=>audio.registerSample(id,url)},
  actorDiagnostics: { snapshot: () => ({ eragon: { loaded: eragon.loaded, height: eragon.height, animations: eragon.clips.map((clip) => clip.name) }, saphira: saphira?.stats || null }) },
  environmentDiagnostics: { snapshot: () => city?.assetStatus ? { ...city.assetStatus, regionalEnvironment:{...regionalEnvironment.snapshot(),cinema:regionalCinemaProfile}, rendering:{...renderPipeline.snapshot(),livingLight:livingLight.snapshot(),cinematicLook:cinematicLook.snapshot(),worldTime:worldTime.snapshot(),weather:worldWeather.snapshot(),rainWeather:rainWeather.snapshot(),dayNight:dayNight.snapshot(),fireFixtures:fireFixtures.snapshot(),waterReflection:localWaterReflection.snapshot(),ambientParticles:ambientParticles.snapshot()} } : null },
  renderDiagnostics: {snapshot:()=>({bootJournal:bootJournal.snapshot(),graphicsStartup:{mode:graphics.mode,safe:graphics.safe,attempts:graphics.attempts},publicSolo,privateSolo,ownerExpedition,publicSaphira,...renderPipeline.snapshot(),livingLight:livingLight.snapshot(),cinematicLook:cinematicLook.snapshot(),worldTime:worldTime.snapshot(),weather:worldWeather.snapshot(),rainWeather:rainWeather.snapshot(),dayNight:dayNight.snapshot(),fireFixtures:fireFixtures.snapshot(),waterReflection:localWaterReflection.snapshot(),ambientParticles:ambientParticles.snapshot(),mobile:mobileQuality,mobileRenderPolicy:mobileRenderPolicy?.snapshot()||null,pixelRatio:renderer.getPixelRatio(),bootTimings:{...bootTimings},memory:{resources:mobileResourceSnapshot,eragonGeometry:eragon.geometryBudget||null,geometries:renderer.info.memory.geometries,textures:renderer.info.memory.textures,eragonTextureBudget:eragon.textureBudget||null,npcResidentModels:npcs?.modelLibrary.size||0},frameStage,renderedFrames,entryFrames,entryElapsed,deferredEntryStarted,residentModels:npcs?.residentModels||null,frameError,contextLost:renderer.getContext().isContextLost(),camera:camera.position.toArray(),cameraDirection:camera.getWorldDirection(new THREE.Vector3()).toArray(),player:eragon.root.position.toArray(),clarityFixture:{enabled:privateClarityQA,actualFar:camera.far,canvas:[canvas.width,canvas.height],css:[canvas.clientWidth,canvas.clientHeight],fog:scene.fog?[scene.fog.near,scene.fog.far]:null,environment:qaEnvironmentFog,regional:regionalEnvironment.snapshot().fog,dayNight:dayNight.snapshot().enabled}})},
  setInteractionAvailable: (available) => input.setInteractionAvailable(available),
  interactions: {
    register: (target, sourceId = "global") => interactions.registerTarget(target, sourceId),
    registerMany: (targets, sourceId = "global") => interactions.registerMany(targets, sourceId),
    replaceSource: (sourceId, targets) => interactions.replaceSource(sourceId, targets),
    unregister: (id, sourceId = "global") => interactions.unregisterTarget(id, sourceId),
    unregisterSource: (sourceId) => interactions.unregisterSource(sourceId),
    registerAction: (name, handler) => interactions.registerAction(name, handler),
    getCurrent: () => interactions.getCurrentTarget()
  },
  vitals: resourceApi,
  ancientMagic: {snapshot:()=>ancientMagic?.snapshot()||null},
  ownerGuide:{snapshot:()=>ownerGuide?.snapshot()||null},
  actions: {
    eragon: {
      attack: attackNpc,
      dodge:dodgeEragon,
      jump: () => eragon.jump(),
      setSprintArmed: (value) => eragon.setSprintArmed(value)
    },
    saphira: {
      recall:recallSaphira,
      takeoff: () => saphira?.takeoff() || false,
      land: () => saphira?.land() || false,
      roar: () => saphira?.roar() || false,
      bite: biteSaphira,
      feed: feedSaphira,
      walk: () => saphira?.walk() || false
    }
  },
  dispose: () => {
    disposed=true;motionLabPanel?.remove();motionLabPanel=null;stopOnline();lobby.dispose();
    stopAnimation();
    mountedFlightFX?.dispose();mountedFlightFX=null;drogonFX?.dispose();drogonFX=null;quickMenu.dispose();equipment?.dispose();equipment=null;inventory.dispose();combat=null;recall=null;defense=null;
    pendingTestJump=null;guidedFlight.cancel();
    window.removeEventListener('keydown',handleTestKey);
    jumpSelect?.removeEventListener('change',handleTestSelect);
    if(jumpPanel)jumpPanel.hidden=true;
    interactions.dispose();
    ownerGuide?.dispose();ownerGuide=null;
    ancientMagic?.dispose();ancientMagic=null;
    vitalsHud.dispose();
    audio.dispose();
    eragon.dispose();
    saphiraPreviewController?.dispose();saphiraPreviewController=null;
    nativeSaphiraInstance?.dispose();nativeSaphiraInstance=null;
    nativeSaphiraFactory?.dispose();nativeSaphiraFactory=null;
    saphira?.dispose();
    npcs?.dispose();
    npcs = null;
    interactions.unregisterSource(city?.id||"carvahall");
    collisionWorld.clear();
    worldTime.persist();fireFixtures.dispose();dayNight.dispose();
    rainWeather.dispose();ambientParticles.dispose();
    localWaterReflection.dispose();
    livingLight.dispose();
    cinematicLook.dispose();
    city?.dispose();
    renderPipeline.dispose();
    trackingShadows.dispose();
    interiorLighting.dispose();
    environmentSky.dispose();
    window.removeEventListener('resize',onResize);
    document.removeEventListener('visibilitychange',syncOrientation);
    window.removeEventListener('pointerdown',unlockMobileAudio,true);
    window.removeEventListener('keydown',unlockDrogonAudio);
    started = false;
    input.enabled = false;
    input.reset();
    renderer.dispose();
    window.clearTimeout(noticeTimer);
  }
};

prepareWorld();
