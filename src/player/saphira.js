import { GLTFLoader } from "https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/loaders/GLTFLoader.js";

const SAPHIRA_MODEL_URLS = [
  "https://raw.githubusercontent.com/eitaluis/CARVAHALL/main/assets/dragons/fire-dragon.glb",
  "https://vinish-models.pages.dev/dragons/fire-dragon.glb"
];
const ADULT_WINGSPAN_METERS = 30.48;

function normalizeName(value) {
  return String(value || "").toLowerCase().replace(/[^a-z0-9]/g, "");
}

function recolorSaphira(THREE, root) {
  const materials = new Map();
  let meshCount = 0;
  let triangleCount = 0;
  let boneCount = 0;
  root.traverse((object) => {
    if (object.isBone) boneCount += 1;
    if (!object.isMesh || !object.geometry) return;
    meshCount += 1;
    triangleCount += object.geometry.index ? object.geometry.index.count / 3 :
      (object.geometry.attributes.position ? object.geometry.attributes.position.count / 3 : 0);
    object.castShadow = true;
    object.receiveShadow = false;
    const source = Array.isArray(object.material) ? object.material : [object.material];
    const revised = source.map((original) => {
      if (!original) return original;
      if (materials.has(original.uuid)) return materials.get(original.uuid);
      const material = original.clone();
      const label = normalizeName((original.name || "") + " " + (object.name || ""));
      if (/claw|tooth|fang|ivory|talon/.test(label)) {
        material.color.set("#eee5d2");
        material.emissive = new THREE.Color("#30291e");
        material.emissiveIntensity = 0.04;
        material.roughness = 0.58;
      } else if (/eye|iris/.test(label)) {
        material.map = null;
        material.color.set("#a6ecff");
        material.emissive = new THREE.Color("#55cfff");
        material.emissiveIntensity = 0.8;
        material.roughness = 0.14;
      } else if (/horn/.test(label)) {
        material.color.set("#536f95");
        material.emissive = new THREE.Color("#142b4c");
        material.emissiveIntensity = 0.08;
        material.roughness = 0.46;
      } else if (/plate|spike/.test(label)) {
        material.color.set("#a9cce8");
        material.emissive = new THREE.Color("#18375d");
        material.emissiveIntensity = 0.10;
        material.roughness = 0.42;
      } else if (/belly|throat|chest|underside|jawbottom/.test(label)) {
        material.color.set("#a4c6df");
        material.emissive = new THREE.Color("#173b60");
        material.emissiveIntensity = 0.12;
        material.roughness = 0.44;
      } else if (/wing|membrane/.test(label)) {
        material.color.set("#3975c5");
        material.emissive = new THREE.Color("#17427f");
        material.emissiveIntensity = 0.30;
        material.roughness = 0.38;
        material.side = THREE.DoubleSide;
      } else if (/tongue/.test(label)) {
        material.color.set("#a94c61");
        material.roughness = 0.55;
      } else {
        material.color.set("#5798ee");
        material.emissive = new THREE.Color("#1a4a8d");
        material.emissiveIntensity = 0.30;
        material.roughness = 0.32;
        material.metalness = 0.04;
      }
      if (material.map) material.map.colorSpace = THREE.SRGBColorSpace;
      if (material.normalMap) material.normalScale.set(0.9, 0.9);
      material.needsUpdate = true;
      materials.set(original.uuid, material);
      return material;
    });
    object.material = Array.isArray(object.material) ? revised : revised[0];
  });
  return { meshCount, triangleCount: Math.round(triangleCount), boneCount, adultWingspanMeters: ADULT_WINGSPAN_METERS };
}

export async function createSaphira(THREE, scene) {
  const loader = new GLTFLoader();
  loader.setCrossOrigin("anonymous");
  let gltf = null;
  let lastError = null;
  for (const url of SAPHIRA_MODEL_URLS) {
    try {
      gltf = await loader.loadAsync(url);
      break;
    } catch (error) {
      lastError = error;
    }
  }
  if (!gltf?.scene) throw lastError || new Error("Não foi possível carregar o modelo de Saphira.");

  const dragon = gltf.scene;
  dragon.name = "Saphira — dragão adulto";
  dragon.updateMatrixWorld(true);
  const initialBounds = new THREE.Box3().setFromObject(dragon);
  const initialSize = initialBounds.getSize(new THREE.Vector3());
  if (initialBounds.isEmpty() || !Number.isFinite(initialSize.x) || Math.max(initialSize.x, initialSize.y, initialSize.z) < 0.1) {
    throw new Error("O GLB de Saphira está vazio ou fora de escala.");
  }

  const bones = [];
  dragon.traverse((object) => { if (object.isBone) bones.push(object); });
  const head = bones.find((bone) => /head/i.test(bone.name));
  const spine = bones.find((bone) => /^spine$/i.test(bone.name)) ||
    bones.find((bone) => /spine/i.test(bone.name) && !/tail/i.test(bone.name));
  const tails = bones.filter((bone) => /tail/i.test(bone.name));
  let heading = new THREE.Vector3(0, 0, 1);
  if (head && tails.length) {
    const headPosition = head.getWorldPosition(new THREE.Vector3());
    let farthest = null;
    let farthestDistance = -1;
    for (const bone of tails) {
      const position = bone.getWorldPosition(new THREE.Vector3());
      const distance = headPosition.distanceTo(position);
      if (distance > farthestDistance) { farthestDistance = distance; farthest = position; }
    }
    if (farthest && farthestDistance > 0.1) heading.copy(headPosition).sub(farthest).setY(0).normalize();
  }
  if (heading.lengthSq() < 0.1) heading.set(0, 0, 1);

  const yaw = -Math.atan2(heading.x, heading.z);
  const center = initialBounds.getCenter(new THREE.Vector3());
  dragon.position.sub(center);
  const pivot = new THREE.Group();
  pivot.name = "Saphira — escala adulta e orientação";
  pivot.add(dragon);
  pivot.rotation.y = yaw;
  pivot.updateMatrixWorld(true);

  const boundsAfterRotation = new THREE.Box3().setFromObject(pivot);
  const adultScale = ADULT_WINGSPAN_METERS / Math.max(0.1, initialSize.x);
  pivot.scale.setScalar(adultScale);
  pivot.position.y = -boundsAfterRotation.min.y * adultScale;

  const root = new THREE.Group();
  root.name = "Saphira — personagem compartilhado de ELEA";
  root.position.set(10, 0, -14);
  root.add(pivot);
  scene.add(root);

  const stats = recolorSaphira(THREE, dragon);
  const mixer = new THREE.AnimationMixer(dragon);
  const clips = gltf.animations || [];
  const idle = clips.find((clip) => normalizeName(clip.name) === "idle") ||
    clips.find((clip) => normalizeName(clip.name).includes("idle"));
  if (!idle) throw new Error("O rig de Saphira não possui a animação Idle.");
  const idleAction = mixer.clipAction(idle);
  idleAction.play();

  return {
    root,
    stats,
    clips: clips.map((clip) => clip.name),
    update(deltaSeconds) { mixer.update(Math.min(deltaSeconds, 0.05)); },
    dispose() { mixer.stopAllAction(); scene.remove(root); }
  };
}
