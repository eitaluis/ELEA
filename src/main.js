import * as THREE from "three";
import { MeshoptDecoder } from "https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/libs/meshopt_decoder.module.js";
import { InputController } from "./core/input.js";
import { EragonActor } from "./player/eragon.js";
import { createSaphira } from "./player/saphira.js";
import { createEmptyCarvahall } from "./scenes/carvahall/empty.js";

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
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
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
camera.position.set(0, 4, 8);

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
const eragon = new EragonActor(THREE, scene, MeshoptDecoder);
let saphira = null;
let started = false;
let cameraYaw = 0;
let cameraPitch = 0.16;
const cameraDistance = 11.4;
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
    setLoading(18, "CARREGANDO ERAGON · ARA 3D", "Preparando Carvahall", "O cenário permanece vazio nesta primeira etapa. Estamos carregando apenas os dois personagens compartilhados.");
    const eragonStats = await eragon.load();
    setLoading(58, "ERAGON PRONTO · CARREGANDO SAPHIRA", "Os personagens estão chegando", "Eragon foi carregado. Agora estamos preparando Saphira na escala adulta já definida no projeto CARVAHALL.");
    try {
      saphira = await createSaphira(THREE, scene);
      setLoading(100, "ERAGON + SAPHIRA PRONTOS", "Carvahall está aberto", "O ambiente está deliberadamente vazio: sem vila, terreno detalhado, floresta, rio ou montanhas.");
      startButton.disabled = false;
      startButton.textContent = "ENTRAR NO MUNDO";
      const status = document.getElementById("loading-message");
      status.textContent = "Eragon (" + eragonStats.height.toFixed(2) + " m) e Saphira (envergadura de referência: 30,48 m) estão carregados.";
    } catch (dragonError) {
      setLoading(100, "ERAGON PRONTO · SAPHIRA INDISPONÍVEL", "Eragon está pronto", "Saphira não carregou nesta tentativa. Você ainda pode entrar e continuar o teste do personagem.");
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

function updateCamera() {
  const target = eragon.root.position.clone().add(new THREE.Vector3(0, 1.12, 0));
  const distance = cameraDistance;
  camera.position.set(
    target.x + Math.sin(cameraYaw) * distance,
    target.y + 2.15 + cameraPitch * distance,
    target.z + Math.cos(cameraYaw) * distance
  );
  camera.lookAt(target);
}

function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), 0.05);
  if (started) {
    const look = input.consumeLook();
    cameraYaw -= look.x * 0.0026;
    cameraPitch = THREE.MathUtils.clamp(cameraPitch - look.y * 0.0021, -0.16, 0.82);
    eragon.update(dt, input.getState(), cameraYaw);
  }
  saphira?.update(dt);
  emptyScene.update(dt);
  updateCamera();
  renderer.render(scene, camera);
}

window.addEventListener("resize", () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
  renderer.setSize(window.innerWidth, window.innerHeight);
});

window.addEventListener("contextmenu", (event) => event.preventDefault());
window.ELEA_RUNTIME = {
  version: "0.1.0-bootstrap",
  activeScene: "carvahall-empty",
  getActors: () => ({ eragon: eragon.root, saphira: saphira?.root || null }),
  dispose: () => {
    eragon.dispose();
    saphira?.dispose();
    emptyScene.dispose();
    renderer.dispose();
  }
};

prepareWorld();
animate();
