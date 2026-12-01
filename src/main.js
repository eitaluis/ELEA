import {createEnvironmentSky} from "./core/environment.js?v=cinematic-slate-v2";
import {createRenderPipeline,createTrackingShadows} from "./core/render-pipeline.js?v=cinematic-single-pass-v2";
import * as THREE from "three";
import { CombatSystem } from "./core/combat.js?v=temporary-memory-20261201";
import { CompanionRecall } from "./core/companion-recall.js?v=reactive-merged-20261201b";
import { bindSceneEquipment } from "./core/equipment.js?v=work-actions-20261201b";
import { RiderInventory } from "./core/rider-inventory.js?v=reactive-merged-20261201b";
import { bindQuickMenu } from "./ui/quick-menu.js?v=reactive-merged-20261201b";
import {roomAt,indoorFrame,exteriorRoomLimit,canReachInterior,indoorHeadroom} from "./core/interior-camera.js?v=palancar-interiors-c09af4a";
import {safeTestPoint,testKey} from "./core/test-travel.js?v=garrow-jumps-99963cd";
import { InputController } from "./core/input.js?v=reactive-merged-20261201b";
import { InteractionSystem } from "./core/interactions.js?v=palancar-interiors-e4cdc19";
import { VitalsController } from "./core/vitals.js?v=injury-recovery-20261201";
import { VitalsHud } from "./ui/vitals-hud.js?v=injury-recovery-20261201";
import { EragonActor } from "./player/eragon.js?v=injury-recovery-20261201";
import { createSaphira } from "./player/saphira.js?v=reactive-merged-20261201b";
import { CollisionWorld } from "./core/collision.js?v=elea-carvahall-collision-20261130a";
import { NpcRuntime } from "./npc/npc-runtime.js?v=rig-safe-20261201";

const CARVAHALL_SCENE_URL = "https://cdn.jsdelivr.net/gh/eitaluis/CARVAHALL@7c94c7ee621e5e729162d486805c50237758de07/elea/scene.js";

const canvas = document.getElementById("world");
const loading = document.getElementById("loading");
const loadingTitle = document.getElementById("loading-title");
const loadingMessage = document.getElementById("loading-message");
const loadingStatus = document.getElementById("loading-status");
const loadingProgress = document.getElementById("loading-progress");
const startButton = document.getElementById("start-button");
const errorMessage = document.getElementById("error-message");
const worldNotice = document.getElementById("world-notice");

const input = new InputController();
const mobileQuality = input.mobile;
document.body.classList.toggle("input-mobile", input.mobile);
const bootStarted = performance.now();
const bootTimings = {};
const renderer = new THREE.WebGLRenderer({
  canvas,
  antialias: !mobileQuality,
  alpha: false,
  powerPreference: mobileQuality ? "default" : "high-performance"
});
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, mobileQuality ? 1 : 1.35));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const scene = new THREE.Scene();
// Blue fallback remains visible until the cloud panorama has loaded.
scene.background = new THREE.Color(0x91b7d0);
scene.fog = new THREE.Fog(0xb4c9d5, 1350, 5600);

const camera = new THREE.PerspectiveCamera(62, window.innerWidth / window.innerHeight, 0.1, 7200);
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
const environmentSky=createEnvironmentSky(THREE,renderer,scene,sun,hemisphere);
const renderPipeline=createRenderPipeline(THREE,renderer,scene,camera,{mobile:mobileQuality});
const trackingShadows=createTrackingShadows(THREE,scene,sun,mobileQuality);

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

const eragon = new EragonActor(THREE, scene);
const vitals = new VitalsController();
const vitalsHud = new VitalsHud(document.getElementById("vitals-hud"),document.getElementById("injury-edge"));
const interactions = new InteractionSystem({
  promptElement: document.getElementById("interaction-prompt"),
  onAvailabilityChange: (available, target) => {
    input.setInteractionAvailable(available);
    const button = document.getElementById("interact-tap");
    if (button) button.textContent = available ? (target?.shortLabel || "INTERAGIR") : "INTERAGIR";
  }
});
const collisionWorld = new CollisionWorld();
let city = null;
let npcs = null;
let noticeTimer = 0;
let saphira = null;
let combat=null,recall=null,equipment=null;
let started = false;
let frameStage = 'prepare', renderedFrames = 0, frameError = null;
let animationRunning = false;
let animationFrameId = null;
let pendingTestJump=null;
const jumpSelect=document.getElementById('test-destination');
const jumpPanel=document.getElementById('test-travel');
const inventory=new RiderInventory({THREE,eragon});
const quickMenu=bindQuickMenu({input,inventory,canOpen:()=>started&&animationRunning&&input.enabled&&!combat?.ended,destinations:listTestDestinations,travel:requestTestJump});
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
  if (progress < previous) return;
  loadingProgress.style.width = progress + "%";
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
 return (city?.testDestinations||[]).filter(d=>Number.isInteger(d.key)&&d.key>=1&&d.key<=9&&safeTestPoint(city,collisionWorld,d.position));
}
function registerTestDestinations(){
 if(!jumpSelect)return;
 jumpSelect.replaceChildren(new Option("Destinos de teste · 1–6",""));
 for(const d of listTestDestinations())jumpSelect.add(new Option(d.key+" · "+d.label,String(d.key)));
 quickMenu.refresh();
}
function requestTestJump(key){
 if(!started||!input.enabled||!animationRunning||quickMenu.open()||combat?.ended)return false;
 const actor=combat?.actors.get("eragon");if(actor&&(actor.pending||actor.motion||combat.animationLocked(actor)))return false;
 if(!listTestDestinations().some(d=>d.key===Number(key)))return false;
 if(eragon.interactionLocked||interactions.poseState){showNotice("Levante-se antes de saltar para outro lugar.");return false;}
 pendingTestJump=Number(key);return true;
}
function handleTestKey(event){const key=testKey(event);if(key!==null&&requestTestJump(key))event.preventDefault();}
function handleTestSelect(){const key=Number(jumpSelect.value);jumpSelect.value="";if(key)requestTestJump(key);}
window.addEventListener("keydown",handleTestKey);
jumpSelect?.addEventListener("change",handleTestSelect);
function performTestJump(){
 if(pendingTestJump===null)return;
 const key=pendingTestJump;pendingTestJump=null;
 const a=combat?.actors.get("eragon");if(a&&(a.pending||a.motion||combat.animationLocked(a)))return;
 const d=listTestDestinations().find(v=>v.key===key);
 if(!d||eragon.interactionLocked||interactions.poseState)return;
 const target=safeTestPoint(city,collisionWorld,d.position);if(!target)return;
 input.reset();eragon.velocity.set(0,0,0);eragon.verticalVelocity=0;eragon.grounded=true;
 if(recall){recall.state="idle";recall.destination=null;recall.lastRequest=-Infinity;}
 eragon.root.position.set(target.x,target.y,target.z);
 cameraYaw=Number.isFinite(d.yaw)?d.yaw:0;cameraPitch=.16;eragon.root.rotation.y=cameraYaw;
 // Move the companion with the player without changing health, roster or world state.
 if(saphira?.root){let companion=null;for(const [dx,dz] of [[8,8],[8,-8],[-8,8],[-8,-8],[5,0],[0,5]]){const x=target.x+dx,z=target.z+dz;const candidate=safeTestPoint(city,collisionWorld,[x,city.heightAt(x,z),z],.8);if(candidate&&Math.abs(candidate.y-target.y)<3){companion=candidate;break;}}
 if(companion)saphira.root.position.set(companion.x,companion.y,companion.z);else { /* Preserve existing safe companion position when no free point is found. */ }}
 updateCamera(.016,true);
 // The normal frame immediately updates region cells, population and shadows before render.
 showNotice("Salto de teste · "+d.label);
 const label=document.getElementById("active-location");if(label)label.textContent=d.label.toUpperCase();
}
async function prepareWorld() {
  try {
    // Start the remote locality request while the local actors are being prepared.
    const cityModulePromise = import(CARVAHALL_SCENE_URL).then(
      (module) => ({ module }),
      (error) => ({ error })
    );

    setLoading(10, "CARREGANDO MODELOS 3D", "Preparando Carvahall", "Carregando Eragon com rig e animações. Saphira segue temporariamente em proxy enquanto seu modelo próprio é desenvolvido.");
    const actorsPromise = Promise.all([
      eragon.load((label, fraction) => {
        const progress = Number.isFinite(fraction) ? Math.min(30, 10 + Math.round(fraction * 20)) : 20;
        setLoading(progress, String(label || "MODELO 3D").toUpperCase(), "Preparando Carvahall", "Modelo de Eragon com malha, materiais, rig e clipes Idle/Walk/Run.");
      }),
      createSaphira(THREE, scene)
    ]).then(result => { bootTimings.actorsMs = performance.now() - bootStarted; return { result }; }, error => ({ error }));

    setLoading(55, "CARREGANDO CENA INDEPENDENTE", "Montando o povoado", "Carvahall está em um repositório próprio e é carregado por uma versão fixada do módulo da cidade.");
    const localityResult = await cityModulePromise;
    if (localityResult.error) throw localityResult.error;
    const locality = localityResult.module;
    city = await locality.createEleaScene({
      THREE,
      worldRoot: scene,
      player: eragon,
      renderer,
      notify: showNotice,
      onProgress: (label, fraction) => {
        const progress = 55 + Math.round(Math.max(0, Math.min(1, Number(fraction) || 0)) * 38);
        setLoading(progress, String(label || "CARREGANDO AMBIENTE").toUpperCase(), "Montando Carvahall", "Preparando terreno irregular, materiais PBR e vegetação com níveis de detalhe para desktop e mobile.");
      }
    });

    bootTimings.localityMs = performance.now() - bootStarted;
    const npcPromise = (async () => {
    if (city.npcPopulation?.actors?.length) {
      npcs = new NpcRuntime(THREE, city.root || scene, city.npcPopulation, {
        colliders: city.colliders || [],
        heightAt: city.heightAt,
        visibleDistance: city.npcPopulation.settings?.visibleDistance,
        simulationDistance: city.npcPopulation.settings?.simulationDistance
      });
      await npcs.ready;
    }
    bootTimings.npcsMs = performance.now() - bootStarted;
    })();
    const skyPromise = applyEnvironmentProfile(city.environmentProfile).then(result => { bootTimings.environmentMs = performance.now() - bootStarted; return result; });
    const [actorResult, , skyStatus] = await Promise.all([actorsPromise, npcPromise, skyPromise]);
    if (actorResult.error) throw actorResult.error;
    const [eragonStats, companion] = actorResult.result;
    saphira = companion;
    trackingShadows.configure();
    await renderPipeline.initialize(city.environmentProfile?.cinematic);
    if(city.assetStatus){city.assetStatus.sky=skyStatus?.status==="loaded-hdr-pmrem";city.assetStatus.hdrEnvironment=skyStatus;}
    interactions.replaceSource("carvahall", city.interactables || []);
    collisionWorld.setColliders(city.colliders || []);
    registerTestDestinations();
    const spawn = city.spawnPoints?.[0]?.position;
    if (Array.isArray(spawn) && spawn.length >= 3) {
      eragon.root.position.set(Number(spawn[0]) || 0, Number(spawn[1]) || 0, Number(spawn[2]) || 0);
    }
    if (saphira?.root && typeof city.heightAt === "function") {
      saphira.root.position.y = city.heightAt(saphira.root.position.x, saphira.root.position.z);
    }

    // Global systems; local scene supplies collision and actor data only.
    combat = new CombatSystem({ vitals, colliders: city.colliders || [], notify: showNotice });
    combat.bounds=city.regionBounds;combat.reachCheck=(p,q)=>canReachInterior(city?.interiorZones||[],p,q,"talk");
    combat.register("eragon", { kind:"player", name:"Eragon", root:eragon.root,
      hasClip:key=>eragon.combatAnimation?.clips.has(key)||false,
      canAttack: () => !eragon.interactionLocked && eragon.grounded,
      canMove: () => !eragon.interactionLocked && eragon.grounded,
      heightAt: city.heightAt,
      onMotion:()=>eragon.velocity.set(0,0,0),
      onAttack:()=>eragon.velocity.set(0,0,0),
      onHit:()=>showNotice("Eragon · ferido") });
    if(!inventory.bindCombat(combat))throw Error("Falha ao registrar Zar’roc");
    combat.register("saphira", { kind:"dragon", name:"Saphira", root:saphira.root, radius:2,
      canAttack: () => (!recall || ["idle","arrived","blocked"].includes(recall.state)) && Math.abs(saphira.root.position.y-city.heightAt(saphira.root.position.x,saphira.root.position.z))<.5,
      onHit:()=>showNotice("Saphira · ferida") });
    // Generic test temperament; named profiles must be supplied by each locality.
    for (const a of npcs?.actors || []) {
      const id=a.definition.id;
      const seed=Array.from(id).reduce((n,c)=>(Math.imul(n,31)+c.charCodeAt(0))>>>0,7);
      combat.register(id,{ root:a.group, name:a.definition.displayName || id, radius:a.radius,
        courage:.25+(seed%70)/100, heightAt:city.heightAt, groundOffset:.04, ...(a.definition.combat || {}),
        hasClip:key=>a.combatAnimation?.clips.has(key)||false,
        isIdle:()=>!a.moving&&a.state!=="work"&&!a.activity,
        onHit:(amount,source)=>{if(source?.id==="eragon")showNotice((a.definition.displayName||id)+" · atingido");},
        onDeath:()=>{if(a.label)a.label.visible=false;showNotice((a.definition.displayName||id)+" · caiu");} });
    }
    equipment = bindSceneEquipment({THREE,combat,interactions,city,notify:showNotice});
    // NPC social interaction reuses the existing contextual interaction contract.
    interactions.replaceSource("npc-social",(npcs?.actors || []).map(a=>({
      id:"npc-greet-"+a.definition.id, action:"talk", label:"Cumprimentar "+a.definition.displayName,
      shortLabel:"SAUDAR", getPosition:()=>a.group, maxDistance:2,
      isAvailable:()=>!combat.ended && combat.actors.get(a.definition.id)?.mode==="routine" &&
        combat.clear(combat.actors.get("eragon"),combat.actors.get(a.definition.id)),
      perform:()=>combat.social("eragon",a.definition.id)
    })));
    recall = new CompanionRecall({ root:saphira.root, playerRoot:eragon.root,
      heightAt:city.heightAt, colliders:city.colliders || [],
      bounds:city.regionBounds || null,
      occupied:(x,z,r)=>(npcs?.actors || []).some(a=>Math.hypot(a.group.position.x-x,a.group.position.z-z)<r+a.radius),
      canMove:()=>!combat.ended && vitals.snapshot().saphiraHealth.current>0,
      notify:showNotice });
    // One warm-up render compiles the scene before the player enters, without running an idle frame loop.
    updateCamera(0.016, true);
    city?.update(0.016,{player:eragon,camera});
    trackingShadows.update(eragon.root.position);
    renderPipeline.render();

    setLoading(100, "CENA E MODELOS 3D CARREGADOS", "Carvahall está aberto", "Eragon e "+(city.npcPopulation?.actors?.length||0)+" habitantes usam modelos humanos Ara rigados. Saphira continua em proxy temporário; falta o modelo de dragão.");
    bootTimings.readyMs = performance.now() - bootStarted;
    startButton.disabled = false;
    startButton.textContent = "ENTRAR NO MUNDO";
    loadingMessage.textContent =
      "Eragon 3D: " + eragonStats.height.toFixed(2) + " m · Idle/Walk/Run. " +
      (input.mobile ? "Vire o celular na horizontal. Use o direcional, arraste para olhar e toque na ação contextual." : "Use WASD e E para abrir portas, sentar, deitar e interagir com objetos.");
  } catch (error) {
    setLoading(100, "NÃO FOI POSSÍVEL CARREGAR", "Falha ao preparar Carvahall", "Verifique a conexão e recarregue a página. Não foi possível carregar um dos modelos GLB locais.");
    showError(error?.message || String(error));
    startButton.disabled = true;
  }
}

startButton.addEventListener("click", () => {
  if (startButton.disabled) return;
  started = true;
  input.enabled = true;
  if (input.mobile) document.body.classList.add("playing-mobile");
  clock.start();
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

function updateCamera(dt, snap = false) {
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
  const target = eragon.root.position.clone().add(new THREE.Vector3(0, eragon.height * 0.64, 0));
  // Keep the physical camera at the existing low orbit instead of sinking into
  // the ground when the player looks high above Eragon.
  const orbitPitch = Math.max(CAMERA_MIN_ORBIT_PITCH, cameraPitch);
  const horizontal = cameraDistance * Math.cos(orbitPitch);
  const desired = new THREE.Vector3(
    target.x + Math.sin(cameraYaw) * horizontal,
    target.y + 0.58 + Math.sin(orbitPitch) * cameraDistance,
    target.z + Math.cos(cameraYaw) * horizontal
  );
  const safe=exteriorRoomLimit(zones,target,desired);
  desired.set(safe.x,safe.y,safe.z);
  if (snap) camera.position.copy(desired);
  else {camera.position.lerp(desired, 1 - Math.exp(-10.5 * dt));const fixed=exteriorRoomLimit(zones,target,camera.position);camera.position.set(fixed.x,fixed.y,fixed.z);}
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

function startAnimation() {
  if (animationRunning) return;
  animationRunning = true;
  animationFrameId = requestAnimationFrame(animate);
}

function stopAnimation() {
  animationRunning = false;
  if (animationFrameId !== null) cancelAnimationFrame(animationFrameId);
  animationFrameId = null;
}

function animate() {
  if (!animationRunning) return;
  try {
  const dt = Math.min(clock.getDelta(), 0.05);
  frameStage = 'player/input';

  if (started && input.enabled && !quickMenu.open() && !combat?.ended) {
    performTestJump();
    const look = input.consumeLook();
    cameraYaw -= look.x * 0.0026;
    cameraPitch = THREE.MathUtils.clamp(cameraPitch + look.y * 0.0021, CAMERA_MIN_PITCH, CAMERA_MAX_PITCH);

    const controls = input.getState();
    const actor=combat?.actors.get("eragon");
    eragon.combatActor=actor;eragon.combatTime=combat?.time||0;
    if(controls.dodge&&actor) {
      const x=controls.axisX*Math.cos(cameraYaw)-controls.axisY*Math.sin(cameraYaw);
      const z=-controls.axisX*Math.sin(cameraYaw)-controls.axisY*Math.cos(cameraYaw);
      const moving=Math.hypot(x,z)>.1;
      combat.requestDodge("eragon",moving?x:Math.sin(cameraYaw),moving?z:Math.cos(cameraYaw));
    }
    if(controls.drop)combat?.drop("eragon");
    const dropButton=document.getElementById("drop-tap");
    if(dropButton){dropButton.hidden=!actor?.equipment;dropButton.textContent=actor?.equipment?.carriedBy?"GUARDAR":"SOLTAR";}
    const guarding=combat?.setGuard("eragon",controls.guard && !eragon.interactionLocked && eragon.grounded);
    if(guarding) {
      controls.sprint=false;controls.jump=false;
      controls.axisX*=.45;controls.axisY*=.45;
    }
    if(actor?.motion || actor?.pending || (actor?.hasClip?.(actor.animation?.key)&&combat.animationLocked(actor))){controls.axisX=0;controls.axisY=0;controls.sprint=false;controls.jump=false;eragon.velocity.set(0,0,0);}

    const roomBeforeMove=roomAt(city?.interiorZones,eragon.root.position);
    eragon.setHealthRatio(vitals.ratio("eragon"));
    eragon.update(dt, controls, cameraYaw, city?.heightAt);
    if(guarding)eragon.root.rotation.y=cameraYaw;
    if(!eragon.interactionLocked)collisionWorld.resolve(eragon.root.position, 0.34);
    // Technical region boundary: prevent walking beyond available terrain.
    if (city?.regionBounds?.length === 4) {
      const [minX,minZ,maxX,maxZ] = city.regionBounds;
      const p = eragon.root.position;
      p.x = THREE.MathUtils.clamp(p.x,minX + 1,maxX - 1);
      p.z = THREE.MathUtils.clamp(p.z,minZ + 1,maxZ - 1);
    }
    if (eragon.grounded && typeof city?.heightAt === "function") {
      const ground = city.heightAt(eragon.root.position.x, eragon.root.position.z);
      if (Number.isFinite(ground)) eragon.root.position.y = ground;
    }
    const playerPos=eragon.root.position;
    const roomAfterMove=roomAt(city?.interiorZones,playerPos)||((roomBeforeMove&&playerPos.x>roomBeforeMove.bounds[0]&&playerPos.x<roomBeforeMove.bounds[2]&&playerPos.z>roomBeforeMove.bounds[1]&&playerPos.z<roomBeforeMove.bounds[3])?roomBeforeMove:null);
    if(roomAfterMove&&!eragon.grounded&&!eragon.interactionLocked){const capped=indoorHeadroom(roomAfterMove,city.heightAt(playerPos.x,playerPos.z),eragon.height,playerPos.y);if(capped<playerPos.y){playerPos.y=capped;eragon.verticalVelocity=Math.min(0,eragon.verticalVelocity);}}
    interactions.update(eragon.root.position, {
      actor: eragon,
      actors: { eragon, saphira },
      resources: vitals,
      canReach:(target,position)=>canReachInterior(city?.interiorZones||[],eragon.root.position,position,target.action)
    });

    if(controls.recall)recall?.request();
    if(controls.attack&&!guarding&&combat&&!eragon.interactionLocked&&eragon.grounded)combat.playerAttack(cameraYaw);
    if (controls.interact && !actor?.motion && !actor?.pending && !combat?.animationLocked(actor)) {
      // E emite a ação contextual comum; cada localidade registra seus próprios alvos.
      window.dispatchEvent(new CustomEvent("elea:interact", {
        detail: { actor: eragon, position: eragon.root.position.clone() }
      }));
    }
  }

  if(started&&input.enabled&&!quickMenu.open()&&!combat?.ended){
    frameStage='saphira';saphira?.update(dt);recall?.update(dt);combat?.step(dt);
    const companion=combat?.actors.get("saphira"),threat=combat?.actors.get(companion?.target);
    if(companion?.mode==="defend"&&threat&&combat.distance(companion,threat)>4.5&&["idle","arrived","blocked"].includes(recall?.state))recall.request();
    frameStage='locality';city?.update(dt,{player:eragon,camera});
    frameStage='npcs';npcs?.update(dt,{player:eragon,camera,combat});
    vitals.update(dt);
  }else if(combat?.ended){
    const a=combat.actors.get("eragon");
    if(a?.mode==="dead"){eragon.injuryPose?.reset();if(eragon.combatAnimation?.sync(a,combat.time))eragon.mixer?.update(dt);}
  }
  frameStage='hud';
  vitalsHud.update(vitals.snapshot(),dt,started);
  frameStage = 'camera/shadows';
  updateCamera(dt);
  if (![...camera.position.toArray(), ...eragon.root.position.toArray()].every(Number.isFinite)) throw new Error('Posição inválida de câmera ou jogador');
  trackingShadows.update(eragon.root.position);
  frameStage = 'render';
  if (renderer.getContext().isContextLost()) throw new Error('Contexto WebGL perdido');
  renderPipeline.render(dt);
  renderedFrames++;
  frameStage = 'presented';
  animationFrameId = requestAnimationFrame(animate);
  } catch (error) {
    frameError = {stage:frameStage,message:error?.message || String(error)};
    console.error('ELEA frame failure',frameError,error);
    stopAnimation();
    started = false;
    input.enabled = false;
    loading.classList.remove('is-hidden');
    setLoading(100,'FALHA NO FRAME','Não foi possível entrar no mundo',frameError.stage+': '+frameError.message);
    startButton.disabled = true;
    showError(frameError.stage+': '+frameError.message);
  }
}

function syncOrientation() {
  if (!input.mobile) return;
  const portrait = window.matchMedia("(orientation: portrait)").matches;
  const suspended = portrait || document.hidden;
  document.body.classList.toggle("mobile-portrait", portrait);
  if (!started) return;
  input.enabled = !suspended;
  if (suspended) { input.reset(); stopAnimation(); clock.stop(); }
  else if (!animationRunning) { clock.start(); startAnimation(); }
}
document.addEventListener("visibilitychange", syncOrientation);
function onResize(){
  if (input.mobile) input.reset();
  syncOrientation();
  camera.aspect=window.innerWidth/window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,mobileQuality?1:1.35));
  renderer.setSize(window.innerWidth,window.innerHeight);
  renderPipeline.resize();
}
window.addEventListener("resize",onResize);
syncOrientation();
canvas.addEventListener('webglcontextlost', event => {
  event.preventDefault();
  stopAnimation();
  started = false;
  input.enabled = false;
  frameError = {stage:'webgl',message:'Contexto gráfico perdido. Recarregue a página.'};
  loading.classList.remove('is-hidden');
  setLoading(100,'CONTEXTO WEBGL PERDIDO','Falha gráfica',frameError.message);
  startButton.disabled = true;
  showError(frameError.message);
});

window.addEventListener("contextmenu", (event) => event.preventDefault());

window.addEventListener("elea:interact", (event) => {
  if(!started||quickMenu.open()||combat?.ended)return;
  const detail = event.detail || {};
  interactions.activate({
    ...detail,
    actor: detail.actor || eragon,
    actors: { eragon, saphira },
    resources: vitals
  });
});

const resourceApi = {
  snapshot: () => vitals.snapshot(),
  damage: (entity, amount, source = null, direction = "front") => {
    const id=entity==="eragonHealth"?"eragon":entity==="saphiraHealth"?"saphira":entity;
    const applied=combat?.actors.has(id)?combat.damage(id,amount,typeof source==="string"?source:null):vitals.damage(entity,amount,source);
    if (applied > 0 && entity === "eragon") eragon.reactToHit(direction);
    return applied;
  },
  heal: (entity, amount, source = null) => vitals.heal(entity, amount, source),
  spendMagic: (amount, source = null) => vitals.spendMagic(amount, source),
  restoreMagic: (amount, source = null) => vitals.restoreMagic(amount, source)
};

window.ELEA_RUNTIME = {
  version: "0.9.0-reactive-inventory-preview",
  activeScene: "carvahall-first-autonomous-population",
  interiorDiagnostics:{snapshot:()=>({room:activeInterior?.id||null,mode:interiorCameraMode,zones:(city?.interiorZones||[]).map(r=>({id:r.id,kind:r.kind,profile:r.profile,detailStatus:r.detailStatus}))})},
  inventory:{snapshot:()=>inventory.snapshot()},
  combatDiagnostics:{snapshot:()=>combat?.snapshot()||null},
  companionDiagnostics:{snapshot:()=>recall?.snapshot()||null},
  equipmentDiagnostics:{snapshot:()=>equipment?.snapshot()||[]},
  combatAnimationDiagnostics:{snapshot:()=>({eragon:eragon.combatAnimation?.snapshot()||null,rigCompatibility:eragon.rigCompatibility||null,npcs:(npcs?.actors||[]).map(a=>({id:a.definition.id,...a.combatAnimation?.snapshot()}))})},
  testTravel:{destinations:()=>listTestDestinations().map(({key,id,label,position})=>({key,id,label,position:[...position]})),jump:requestTestJump},
  getActors: () => ({ eragon: eragon.root, saphira: saphira?.root || null, npcs: npcs?.root || null }),
  npcDiagnostics: { snapshot: () => npcs?.snapshot() || null },
  actorDiagnostics: { snapshot: () => ({ eragon: { loaded: eragon.loaded, height: eragon.height, animations: eragon.clips.map((clip) => clip.name) }, saphira: saphira?.stats || null }) },
  environmentDiagnostics: { snapshot: () => city?.assetStatus ? { ...city.assetStatus, rendering:renderPipeline.snapshot() } : null },
  renderDiagnostics: {snapshot:()=>({...renderPipeline.snapshot(),mobile:mobileQuality,pixelRatio:renderer.getPixelRatio(),bootTimings:{...bootTimings},frameStage,renderedFrames,frameError,contextLost:renderer.getContext().isContextLost(),camera:camera.position.toArray(),player:eragon.root.position.toArray()})},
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
  actions: {
    eragon: {
      attack: () => started&&!quickMenu.open()&&combat?.playerAttack(cameraYaw)||false,
      jump: () => eragon.jump(),
      setSprintArmed: (value) => eragon.setSprintArmed(value)
    },
    saphira: {
      recall:()=>started&&!quickMenu.open()&&recall?.request()||false,
      takeoff: () => saphira?.takeoff() || false,
      land: () => saphira?.land() || false,
      roar: () => saphira?.roar() || false,
      bite: () => saphira?.bite() || false,
      walk: () => saphira?.walk() || false
    }
  },
  dispose: () => {
    stopAnimation();
    quickMenu.dispose();equipment?.dispose();inventory.dispose();combat=null;recall=null;
    pendingTestJump=null;
    window.removeEventListener('keydown',handleTestKey);
    jumpSelect?.removeEventListener('change',handleTestSelect);
    if(jumpPanel)jumpPanel.hidden=true;
    interactions.dispose();
    vitalsHud.dispose();
    eragon.dispose();
    saphira?.dispose();
    npcs?.dispose();
    npcs = null;
    interactions.unregisterSource("carvahall");
    collisionWorld.clear();
    city?.dispose();
    renderPipeline.dispose();
    trackingShadows.dispose();
    environmentSky.dispose();
    window.removeEventListener('resize',onResize);
    document.removeEventListener('visibilitychange',syncOrientation);
    started = false;
    input.enabled = false;
    input.reset();
    renderer.dispose();
    window.clearTimeout(noticeTimer);
  }
};

prepareWorld();
