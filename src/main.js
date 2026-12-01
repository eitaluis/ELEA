import {createEnvironmentSky} from "./core/environment.js?v=palancar-v2-6fb910f";
import * as THREE from "three";
import { bindSceneEquipment } from "./core/equipment.js?v=reactive-animations-20261201g";
import { CombatSystem } from "./core/combat.js?v=reactive-animations-20261201g";
import { CompanionRecall } from "./core/companion-recall.js?v=reactive-animations-20261201g";
import { InputController } from "./core/input.js?v=reactive-animations-20261201g";
import { InteractionSystem } from "./core/interactions.js?v=carvahall-poses-20261130b";
import { VitalsController } from "./core/vitals.js?v=reactive-animations-20261201g";
import { VitalsHud } from "./ui/vitals-hud.js?v=elea-vitals-20261130a";
import { EragonActor } from "./player/eragon.js?v=reactive-animations-20261201g";
import { createSaphira } from "./player/saphira.js?v=reactive-animations-20261201g";
import { CollisionWorld } from "./core/collision.js?v=elea-carvahall-collision-20261130a";
import { NpcRuntime } from "./npc/npc-runtime.js?v=reactive-animations-20261201g";

const CARVAHALL_SCENE_URL = "https://cdn.jsdelivr.net/gh/eitaluis/CARVAHALL@302321b8227570a41a623ecc73c0f643e4fa7609/elea/scene.js";

const canvas = document.getElementById("world");
const loading = document.getElementById("loading");
const loadingTitle = document.getElementById("loading-title");
const loadingMessage = document.getElementById("loading-message");
const loadingStatus = document.getElementById("loading-status");
const loadingProgress = document.getElementById("loading-progress");
const startButton = document.getElementById("start-button");
const errorMessage = document.getElementById("error-message");
const worldNotice = document.getElementById("world-notice");

const renderer = new THREE.WebGLRenderer({
  canvas,
  antialias: true,
  alpha: false,
  powerPreference: "high-performance"
});
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.35));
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

const input = new InputController();
const eragon = new EragonActor(THREE, scene);
const vitals = new VitalsController();
const vitalsHud = new VitalsHud(document.getElementById("vitals-hud"));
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
let recall = null;
let combat = null;
let equipment = null;
let started = false;
let animationRunning = false;
let animationFrameId = null;
let cameraYaw = 0;
let cameraPitch = 0.16;
// Close third-person control calibration; final framing awaits in-game QA.
const cameraDistance = 3.4;
const clock = new THREE.Clock();

function setLoading(progress, status, title, message) {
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

async function prepareWorld() {
  try {
    // Start the remote locality request while the local actors are being prepared.
    const cityModulePromise = import(CARVAHALL_SCENE_URL).then(
      (module) => ({ module }),
      (error) => ({ error })
    );

    setLoading(10, "CARREGANDO MODELOS 3D", "Preparando Carvahall", "Carregando Eragon com rig e animações. Saphira segue temporariamente em proxy enquanto seu modelo próprio é desenvolvido.");
    const [eragonStats, companion] = await Promise.all([
      eragon.load((label, fraction) => {
        const progress = Number.isFinite(fraction) ? Math.min(30, 10 + Math.round(fraction * 20)) : 20;
        setLoading(progress, String(label || "MODELO 3D").toUpperCase(), "Preparando Carvahall", "Modelo de Eragon com malha, materiais, rig e clipes Idle/Walk/Run.");
      }),
      createSaphira(THREE, scene)
    ]);
    saphira = companion;

    setLoading(36, "ERAGON 3D PRONTO", "Carregando o cenário", "Eragon usa modelo humano rigado. Saphira ainda aguarda seu modelo de dragão próprio.");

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

    if (city.npcPopulation?.actors?.length) {
      npcs = new NpcRuntime(THREE, city.root || scene, city.npcPopulation, {
        colliders: city.colliders || [],
        heightAt: city.heightAt,
        visibleDistance: city.npcPopulation.settings?.visibleDistance,
        simulationDistance: city.npcPopulation.settings?.simulationDistance
      });
      await npcs.ready;
    }

    const skyStatus=await applyEnvironmentProfile(city.environmentProfile);
    if(city.assetStatus){city.assetStatus.sky=skyStatus?.status==="loaded-hdr-pmrem";city.assetStatus.hdrEnvironment=skyStatus;}
    interactions.replaceSource("carvahall", city.interactables || []);
    collisionWorld.setColliders(city.colliders || []);
    const spawn = city.spawnPoints?.[0]?.position;
    if (Array.isArray(spawn) && spawn.length >= 3) {
      eragon.root.position.set(Number(spawn[0]) || 0, Number(spawn[1]) || 0, Number(spawn[2]) || 0);
    }
    if (saphira?.root && typeof city.heightAt === "function") {
      saphira.root.position.y = city.heightAt(saphira.root.position.x, saphira.root.position.z);
    }

    // Global systems; local scene supplies collision and actor data only.
    combat = new CombatSystem({ vitals, colliders: city.colliders || [], notify: showNotice });
    combat.register("eragon", { kind:"player", name:"Eragon", root:eragon.root,
      hasClip:key=>eragon.combatAnimation?.clips.has(key)||false,
      canAttack: () => !eragon.interactionLocked && eragon.grounded,
      canMove: () => !eragon.interactionLocked && eragon.grounded,
      heightAt: city.heightAt,
      onMotion:()=>eragon.velocity.set(0,0,0),
      onAttack:()=>eragon.velocity.set(0,0,0),
      onHit:()=>showNotice("Eragon · ferido") });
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
        isIdle:()=>!a.moving,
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
      bounds:city.walkableSurfaces?.find(x=>x.type==="terrain")?.bounds || null,
      occupied:(x,z,r)=>(npcs?.actors || []).some(a=>Math.hypot(a.group.position.x-x,a.group.position.z-z)<r+a.radius),
      canMove:()=>!combat.ended && vitals.snapshot().saphiraHealth.current>0,
      notify:showNotice });
    // One warm-up render compiles the scene before the player enters, without running an idle frame loop.
    updateCamera(0.016, true);
    renderer.render(scene, camera);

    setLoading(100, "CENA E MODELOS 3D CARREGADOS", "Carvahall está aberto", "Eragon e 12 habitantes usam modelos humanos Ara rigados. Saphira continua em proxy temporário; falta o modelo de dragão.");
    startButton.disabled = false;
    startButton.textContent = "ENTRAR NO MUNDO";
    loadingMessage.textContent =
      "Eragon 3D: " + eragonStats.height.toFixed(2) + " m · Idle/Walk/Run. " +
      "Use WASD e E para abrir portas, sentar, deitar e interagir com objetos.";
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
  startAnimation();
  loading.classList.add("is-hidden");
  input.requestPointerLock(canvas);
});

canvas.addEventListener("click", () => {
  if (started && !input.mobile && !document.pointerLockElement) input.requestPointerLock(canvas);
});

function updateCamera(dt, snap = false) {
  const target = eragon.root.position.clone().add(new THREE.Vector3(0, eragon.height * 0.64, 0));
  const horizontal = cameraDistance * Math.cos(cameraPitch);
  const desired = new THREE.Vector3(
    target.x + Math.sin(cameraYaw) * horizontal,
    target.y + 0.58 + Math.sin(cameraPitch) * cameraDistance,
    target.z + Math.cos(cameraYaw) * horizontal
  );
  if (snap) camera.position.copy(desired);
  else camera.position.lerp(desired, 1 - Math.exp(-10.5 * dt));
  camera.lookAt(target);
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
  animationFrameId = requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), 0.05);

  if (started && !combat?.ended) {
    const look = input.consumeLook();
    cameraYaw -= look.x * 0.0026;
    cameraPitch = THREE.MathUtils.clamp(cameraPitch - look.y * 0.0021, -0.16, 0.82);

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
    if(dropButton)dropButton.hidden=!actor?.equipment;
    const guarding=combat?.setGuard("eragon",controls.guard && !eragon.interactionLocked && eragon.grounded);
    if(guarding) {
      controls.sprint=false;controls.jump=false;
      controls.axisX*=.45;controls.axisY*=.45;
    }
    if(actor?.motion || actor?.pending || (actor?.hasClip?.(actor.animation?.key)&&combat.animationLocked(actor))){controls.axisX=0;controls.axisY=0;controls.sprint=false;controls.jump=false;eragon.velocity.set(0,0,0);}
    eragon.update(dt, controls, cameraYaw, city?.heightAt);
    if(guarding)eragon.root.rotation.y=cameraYaw;
    collisionWorld.resolve(eragon.root.position, 0.34);
    if (eragon.grounded && typeof city?.heightAt === "function") {
      eragon.root.position.y = city.heightAt(eragon.root.position.x, eragon.root.position.z);
    }
    interactions.update(eragon.root.position, {
      actor: eragon,
      actors: { eragon, saphira },
      resources: vitals
    });

    if (controls.recall) recall?.request();
    if (controls.attack && !guarding && combat && !eragon.interactionLocked && eragon.grounded) {
      if (!actor.pending && !actor.motion && !combat.animationLocked(actor) && combat.time >= actor.cooldown) {
        eragon.root.rotation.y = cameraYaw;
        combat.requestAttack("eragon");
      }
    }
    if (controls.interact && !actor?.motion && !actor?.pending && !combat?.animationLocked(actor)) {
      // E emite a ação contextual comum; cada localidade registra seus próprios alvos.
      window.dispatchEvent(new CustomEvent("elea:interact", {
        detail: { actor: eragon, position: eragon.root.position.clone() }
      }));
    }
  }

  if (!combat?.ended) {
    saphira?.update(dt);
    recall?.update(dt);
    combat?.step(dt);
    // Saphira may return to protect Eragon after hearing a witnessed attack.
    const companion = combat?.actors.get("saphira");
    const threat = combat?.actors.get(companion?.target);
    if (companion?.mode === "defend" && threat && combat.distance(companion, threat)>4.5 &&
        ["idle","arrived","blocked"].includes(recall?.state)) recall?.request();
    city?.update(dt, { player: eragon, camera });
    npcs?.update(dt, { player: eragon, camera, combat });
  }
  if (!combat?.ended) vitals.update(dt);
  else {
    const actor=combat?.actors.get("eragon");
    if(actor?.mode==="dead"&&eragon.combatAnimation?.sync(actor,combat.time))eragon.mixer?.update(dt);
  }
  vitalsHud.update(vitals.snapshot());
  updateCamera(dt);
  renderer.render(scene, camera);
}

window.addEventListener("resize", () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.35));
  renderer.setSize(window.innerWidth, window.innerHeight);
});

window.addEventListener("contextmenu", (event) => event.preventDefault());

window.addEventListener("elea:interact", (event) => {
  if (!started || combat?.ended) return;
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
    const id = entity === "eragonHealth" ? "eragon" : entity === "saphiraHealth" ? "saphira" : entity;
    const applied = combat?.actors.has(id) ? combat.damage(id, amount, typeof source === "string" ? source : null) : vitals.damage(entity, amount, source);
    if (applied > 0 && entity === "eragon") eragon.reactToHit(direction);
    return applied;
  },
  heal: (entity, amount, source = null) => vitals.heal(entity, amount, source),
  spendMagic: (amount, source = null) => vitals.spendMagic(amount, source),
  restoreMagic: (amount, source = null) => vitals.restoreMagic(amount, source)
};

window.ELEA_RUNTIME = {
  version: "0.7.1-palancar-v2-reactive-prototype",
  activeScene: "carvahall-first-autonomous-population",
  getActors: () => ({ eragon: eragon.root, saphira: saphira?.root || null, npcs: npcs?.root || null }),
  npcDiagnostics: { snapshot: () => npcs?.snapshot() || null },
  combatDiagnostics: { snapshot: () => combat?.snapshot() || null },
  companionDiagnostics: { snapshot: () => recall?.snapshot() || null },
  equipmentDiagnostics: { snapshot: () => equipment?.snapshot() || [] },
  combatAnimationDiagnostics: { snapshot: () => ({eragon:eragon.combatAnimation?.snapshot()||null,npcs:(npcs?.actors||[]).map(a=>({id:a.definition.id,...a.combatAnimation?.snapshot()}))}) },
  actorDiagnostics: { snapshot: () => ({ eragon: { loaded: eragon.loaded, height: eragon.height, animations: eragon.clips.map((clip) => clip.name) }, saphira: saphira?.stats || null }) },
  environmentDiagnostics: { snapshot: () => city?.assetStatus ? { ...city.assetStatus } : null },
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
      attack: () => combat?.requestAttack('eragon') || false,
      dodge: (dx,dz) => combat?.requestDodge("eragon",dx,dz) || false,
      drop: () => combat?.drop("eragon") || false,
      jump: () => eragon.jump(),
      setSprintArmed: (value) => eragon.setSprintArmed(value)
    },
    saphira: {
      recall: () => recall?.request() || false,
      takeoff: () => saphira?.takeoff() || false,
      land: () => saphira?.land() || false,
      roar: () => combat?.roar('saphira') || false,
      bite: () => combat?.requestAttack('saphira') || false,
      walk: () => saphira?.walk() || false
    }
  },
  dispose: () => {
    stopAnimation();
    equipment?.dispose();equipment=null;
    recall = null;
    combat = null;
    interactions.dispose();
    vitalsHud.dispose();
    eragon.dispose();
    saphira?.dispose();
    npcs?.dispose();
    npcs = null;
    interactions.unregisterSource("carvahall");
    collisionWorld.clear();
    city?.dispose();
    environmentSky.dispose();
    renderer.dispose();
    window.clearTimeout(noticeTimer);
  }
};

prepareWorld();
