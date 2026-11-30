import { GLTFLoader } from "https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/loaders/GLTFLoader.js";

const SAPHIRA_MODEL_URL = "https://raw.githubusercontent.com/eitaluis/CARVAHALL/main/assets/dragons/fire-dragon.glb";
const SAPHIRA_FALLBACK_URL = "https://vinish-models.pages.dev/dragons/fire-dragon.glb";
const ADULT_WINGSPAN_METERS = 30.48;

function normalizeName(value) {
  return String(value || "").toLowerCase().replace(/[^a-z0-9]/g, "");
}

function rethemeSaphira(THREE, model) {
  const cache = new Map();
  let meshCount = 0;
  let triangleCount = 0;
  let boneCount = 0;

  model.traverse((object) => {
    if (object.isBone) boneCount += 1;
    if (!object.isMesh || !object.geometry) return;
    meshCount += 1;
    triangleCount += object.geometry.index
      ? object.geometry.index.count / 3
      : (object.geometry.attributes.position ? object.geometry.attributes.position.count / 3 : 0);
    object.castShadow = true;
    object.receiveShadow = false;

    const source = Array.isArray(object.material) ? object.material : [object.material];
    const revised = source.map((original) => {
      if (!original) return original;
      if (cache.has(original.uuid)) return cache.get(original.uuid);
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
      cache.set(original.uuid, material);
      return material;
    });
    object.material = Array.isArray(object.material) ? revised : revised[0];
  });

  return {
    meshCount,
    triangleCount: Math.round(triangleCount),
    boneCount,
    adultWingspanMeters: ADULT_WINGSPAN_METERS
  };
}

export async function createSaphira(THREE, scene) {
  const loader = new GLTFLoader();
  loader.setCrossOrigin("anonymous");
  let gltf = null;
  let lastError = null;

  for (const source of [SAPHIRA_MODEL_URL, SAPHIRA_FALLBACK_URL]) {
    try {
      gltf = await loader.loadAsync(source);
      break;
    } catch (error) {
      lastError = error;
    }
  }
  if (!gltf?.scene) throw lastError || new Error("Não foi possível carregar o GLB de Saphira.");

  const dragon = gltf.scene;
  dragon.name = "Saphira — Fire Dragon rigado";
  dragon.updateMatrixWorld(true);
  const originalBounds = new THREE.Box3().setFromObject(dragon);
  const originalSize = originalBounds.getSize(new THREE.Vector3());
  if (originalBounds.isEmpty() || !Number.isFinite(originalSize.x) || Math.max(originalSize.x, originalSize.y, originalSize.z) < 0.1) {
    throw new Error("O modelo de Saphira está vazio ou fora de escala.");
  }

  const bones = [];
  dragon.traverse((object) => { if (object.isBone) bones.push(object); });
  const head = bones.find((bone) => /head/i.test(bone.name));
  const tailBones = bones.filter((bone) => /tail/i.test(bone.name));
  let heading = new THREE.Vector3(0, 0, 1);
  if (head && tailBones.length) {
    const headPosition = head.getWorldPosition(new THREE.Vector3());
    let farthest = null;
    let farthestDistance = -1;
    for (const bone of tailBones) {
      const position = bone.getWorldPosition(new THREE.Vector3());
      const distance = headPosition.distanceTo(position);
      if (distance > farthestDistance) {
        farthestDistance = distance;
        farthest = position;
      }
    }
    if (farthest && farthestDistance > 0.1) {
      heading.copy(headPosition).sub(farthest).setY(0).normalize();
    }
  }
  if (heading.lengthSq() < 0.1) heading.set(0, 0, 1);

  const center = originalBounds.getCenter(new THREE.Vector3());
  dragon.position.sub(center);
  const pivot = new THREE.Group();
  pivot.name = "Saphira — escala adulta e orientação";
  pivot.add(dragon);
  pivot.rotation.y = -Math.atan2(heading.x, heading.z);
  pivot.updateMatrixWorld(true);

  // O eixo X do GLB é a envergadura, como no baseline de CARVAHALL.
  const scale = ADULT_WINGSPAN_METERS / Math.max(0.1, originalSize.x);
  pivot.scale.setScalar(scale);
  pivot.updateMatrixWorld(true);
  const centeredBounds = new THREE.Box3().setFromObject(pivot);
  pivot.position.y = -centeredBounds.min.y;

  const root = new THREE.Group();
  root.name = "Saphira — personagem compartilhado de ELEA";
  root.position.set(7, 0, -7);
  root.add(pivot);
  scene.add(root);

  const stats = rethemeSaphira(THREE, dragon);
  const mixer = new THREE.AnimationMixer(dragon);
  const clips = gltf.animations || [];
  const byName = new Map(clips.map((clip) => [normalizeName(clip.name), clip]));
  const clipMap = {
    idle: byName.get("idle") || null,
    walk: byName.get("walk") || null,
    fly: byName.get("fly") || null,
    roar: byName.get("roar") || null,
    attack: byName.get("attack") || null
  };
  if (!clipMap.idle) throw new Error("O GLB de Saphira não contém a animação Idle.");

  const actionCache = new Map();
  let currentAction = null;
  let currentActionName = "idle";
  let oneShot = false;
  let flightState = "grounded";
  let flightElapsed = 0;
  let transitionStartY = 0;
  let transitionTargetY = 0;
  let flightHoverElapsed = 0;

  function actionFor(name) {
    const clip = clipMap[name];
    if (!clip) return null;
    if (!actionCache.has(name)) actionCache.set(name, mixer.clipAction(clip));
    return actionCache.get(name);
  }

  function play(name, loop = true, fade = 0.22) {
    const next = actionFor(name);
    if (!next) return false;
    if (currentAction === next) return true;

    next.reset();
    next.enabled = true;
    next.setEffectiveWeight(1);
    next.setEffectiveTimeScale(1);
    next.setLoop(loop ? THREE.LoopRepeat : THREE.LoopOnce, loop ? Infinity : 1);
    next.clampWhenFinished = !loop;
    next.fadeIn(fade).play();
    if (currentAction) currentAction.fadeOut(fade);
    currentAction = next;
    currentActionName = name;
    oneShot = !loop;
    return true;
  }

  mixer.addEventListener("finished", (event) => {
    if (!oneShot || event.action !== currentAction) return;
    oneShot = false;
    if (flightState === "grounded") play("idle", true, 0.14);
    else if (flightState === "flying") play("fly", true, 0.14);
  });

  const groundY = root.position.y;

  function takeoff() {
    if (flightState !== "grounded" || oneShot) return false;
    flightState = "takeoff";
    flightElapsed = 0;
    transitionStartY = root.position.y;
    transitionTargetY = groundY + Math.max(8.0, ADULT_WINGSPAN_METERS * 0.45);
    play("fly", true, 0.16);
    return true;
  }

  function land() {
    if (flightState !== "flying" && flightState !== "takeoff") return false;
    flightState = "landing";
    flightElapsed = 0;
    transitionStartY = root.position.y;
    transitionTargetY = groundY;
    play("fly", true, 0.18);
    return true;
  }

  function roar() {
    if (flightState === "takeoff" || flightState === "landing") return false;
    return play("roar", false, 0.10);
  }

  function bite() {
    if (flightState === "takeoff" || flightState === "landing") return false;
    return play("attack", false, 0.10);
  }

  function walk() {
    if (flightState !== "grounded" || oneShot) return false;
    return play("walk", true, 0.18);
  }

  function update(deltaSeconds) {
    const dt = Math.min(Math.max(deltaSeconds, 0), 0.05);

    if (flightState === "takeoff" || flightState === "landing") {
      flightElapsed += dt;
      const duration = flightState === "takeoff" ? 2.0 : 2.3;
      const t = THREE.MathUtils.clamp(flightElapsed / duration, 0, 1);
      const eased = flightState === "takeoff"
        ? 1 - Math.pow(1 - t, 3)
        : t * t * (3 - 2 * t);
      root.position.y = THREE.MathUtils.lerp(transitionStartY, transitionTargetY, eased);

      if (t >= 1) {
        if (flightState === "takeoff") {
          flightState = "flying";
          flightHoverElapsed = 0;
          play("fly", true, 0.18);
        } else {
          root.position.y = groundY;
          flightState = "grounded";
          play("idle", true, 0.18);
        }
      }
    } else if (flightState === "flying") {
      flightHoverElapsed += dt;
      root.position.y = transitionTargetY + Math.sin(flightHoverElapsed * 1.1) * 0.10;
    }

    mixer.update(dt);
  }

  play("idle", true, 0.2);
  return {
    root,
    stats: {
      ...stats,
      clips: clips.map((clip) => clip.name),
      dimensionsMeters: originalSize.toArray().map((value) => Number((value * scale).toFixed(2)))
    },
    clips: clips.map((clip) => clip.name),
    play, takeoff, land, roar, bite, walk, update,
    get state() { return flightState; },
    get activeAnimation() { return currentActionName; },
    dispose() {
      mixer.stopAllAction();
      scene.remove(root);
      root.traverse((object) => {
        if (!object.isMesh) return;
        const materials = Array.isArray(object.material) ? object.material : [object.material];
        materials.forEach((material) => material?.dispose?.());
        object.geometry?.dispose?.();
      });
    }
  };
}
