import * as THREE from "three";
import { InputController } from "./core/input.js?v=elea-character-actions-20261130a";
import { InteractionSystem } from "./core/interactions.js?v=elea-global-interactions-20261130a";
import { VitalsController } from "./core/vitals.js?v=elea-vitals-20261130a";
import { VitalsHud } from "./ui/vitals-hud.js?v=elea-vitals-20261130a";
import { EragonActor } from "./player/eragon.js?v=elea-vitals-hit-reaction-20261130a";
import { createSaphira } from "./player/saphira.js?v=elea-character-actions-20261130b";
import { createEmptyCarvahall } from "./scenes/carvahall/empty.js?v=20261130-cleanslate1";

const canvas = document.getElementById("world");
const loading = document.getElementById("loading");
const loadingTitle = document.getElementById("loading-title");
const loadingMessage = document.getElementById("loading-message");
const loadingStatus = document.getElementById("loading-status");
const loadingProgress = document.getElementById("loading-progress");
const startButton = document.getElementById("start-button");
const errorMessage = document.getElementById("error-message");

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
scene.background = new THREE.Color(0xaab5b1);
scene.fog = new THREE.Fog(0xaab5b1, 260, 1050);

const camera = new THREE.PerspectiveCamera(62, window.innerWidth / window.innerHeight, 0.1, 2200);
camera.position.set(0, 3.2, 5.4);

scene.add(new THREE.HemisphereLight(0xeaf0ed, 0x77756c, 1.85));
const sun = new THREE.DirectionalLight(0xffe3bd, 2.25);
sun.position.set(-80, 120, 70);
sun.castShadow = true;
sun.shadow.mapSize.set(1024, 1024);
sun.shadow.camera.near = 1;
sun.shadow.camera.far = 260;
sun.shadow.camera.left = -70;
sun.shadow.camera.right = 70;
sun.shadow.camera.top = 70;
sun.shadow.camera.bottom = -70;
scene.add(sun);

const emptyScene = createEmptyCarvahall(THREE, scene);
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
interactions.replaceSource("carvahall-bootstrap", emptyScene.interactables || emptyScene.getInteractables?.() || []);
let saphira = null;
let started = false;
let cameraYaw = 0;
let cameraPitch = 0.16;
const cameraDistance = 4.85;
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

async function prepareWorld() {
  try {
    setLoading(12, "IMPORTANDO ERAGON · ARA 3D", "Preparando os personagens", "O modelo aprovado de CARVAHALL está sendo importado pelo Ara 3D para receber o mesmo pack de movimentos da Casa Brooklin.");

    const eragonStats = await eragon.load((label, fraction) => {
      const progress = Number.isFinite(fraction) ? Math.min(58, 12 + Math.round(fraction * 46)) : 20;
      setLoading(progress, String(label || "PREPARANDO RIG E ANIMAÇÕES").toUpperCase(), "Importando Eragon", "Preservando o modelo e aplicando o pack de animações compartilhado.");
    });

    setLoading(64, "CARREGANDO SAPHIRA · RIG E CLIPES", "Saphira está chegando", "O modelo azul-safira aprovado será preservado. Decolagem e pouso receberão transições de voo; os clipes existentes serão mapeados para as ações.");

    try {
      saphira = await createSaphira(THREE, scene);
      setLoading(100, "ERAGON + SAPHIRA PRONTOS", "Carvahall está aberto", "Cenário ainda vazio. Personagens e movimentos estão conectados ao runtime compartilhado.");
      startButton.disabled = false;
      startButton.textContent = "ENTRAR NO MUNDO";
      loadingMessage.textContent =
        "Eragon: " + eragonStats.height.toFixed(2) + " m · corrida, salto e ataque. " +
        "Saphira: " + saphira.stats.boneCount + " ossos · clipes " + saphira.clips.join(", ") + ".";
    } catch (dragonError) {
      setLoading(100, "ERAGON PRONTO · SAPHIRA INDISPONÍVEL", "Eragon está pronto", "Saphira não carregou nesta tentativa. Você ainda pode entrar e continuar o teste de Eragon.");
      showError("Saphira: " + (dragonError.message || String(dragonError)));
      startButton.disabled = false;
      startButton.textContent = "ENTRAR COM ERAGON";
    }
  } catch (error) {
    setLoading(100, "FALHA AO CARREGAR ERAGON", "Não foi possível iniciar", "Confira a conexão e tente recarregar a página.");
    showError("Eragon: " + (error.message || String(error)));
    loadingTitle.textContent = "Falha ao carregar Eragon";
  }
}

startButton.addEventListener("click", () => {
  if (startButton.disabled) return;
  started = true;
  input.enabled = true;
  if (input.mobile) document.body.classList.add("playing-mobile");
  loading.classList.add("is-hidden");
  input.requestPointerLock(canvas);
});

canvas.addEventListener("click", () => {
  if (started && !input.mobile && !document.pointerLockElement) input.requestPointerLock(canvas);
});

function updateCamera(dt) {
  const target = eragon.root.position.clone().add(new THREE.Vector3(0, eragon.height * 0.64, 0));
  const horizontal = cameraDistance * Math.cos(cameraPitch);
  const desired = new THREE.Vector3(
    target.x + Math.sin(cameraYaw) * horizontal,
    target.y + 0.58 + Math.sin(cameraPitch) * cameraDistance,
    target.z + Math.cos(cameraYaw) * horizontal
  );
  camera.position.lerp(desired, 1 - Math.exp(-10.5 * dt));
  camera.lookAt(target);
}

function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), 0.05);

  if (started) {
    const look = input.consumeLook();
    cameraYaw -= look.x * 0.0026;
    cameraPitch = THREE.MathUtils.clamp(cameraPitch - look.y * 0.0021, -0.16, 0.82);

    const controls = input.getState();
    eragon.update(dt, controls, cameraYaw);
    interactions.update(eragon.root.position, {
      actor: eragon,
      actors: { eragon, saphira },
      resources: vitals
    });

    if (controls.interact) {
      // E emite a ação contextual comum; cada localidade registra seus próprios alvos.
      window.dispatchEvent(new CustomEvent("elea:interact", {
        detail: { actor: eragon, position: eragon.root.position.clone() }
      }));
    }
  }

  saphira?.update(dt);
  emptyScene.update(dt);
  vitals.update(dt);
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
    const applied = vitals.damage(entity, amount, source);
    if (applied > 0 && entity === "eragon") eragon.reactToHit(direction);
    return applied;
  },
  heal: (entity, amount, source = null) => vitals.heal(entity, amount, source),
  spendMagic: (amount, source = null) => vitals.spendMagic(amount, source),
  restoreMagic: (amount, source = null) => vitals.restoreMagic(amount, source)
};

window.ELEA_RUNTIME = {
  version: "0.2.0-global-interactions-vitals",
  activeScene: "carvahall-empty-blockout",
  getActors: () => ({ eragon: eragon.root, saphira: saphira?.root || null }),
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
      attack: () => eragon.attack(),
      jump: () => eragon.jump(),
      setSprintArmed: (value) => eragon.setSprintArmed(value)
    },
    saphira: {
      takeoff: () => saphira?.takeoff() || false,
      land: () => saphira?.land() || false,
      roar: () => saphira?.roar() || false,
      bite: () => saphira?.bite() || false,
      walk: () => saphira?.walk() || false
    }
  },
  dispose: () => {
    interactions.dispose();
    vitalsHud.dispose();
    eragon.dispose();
    saphira?.dispose();
    emptyScene.dispose();
    renderer.dispose();
  }
};

prepareWorld();
animate();
