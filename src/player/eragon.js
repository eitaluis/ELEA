import { GLTFLoader } from "https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/loaders/GLTFLoader.js";

const ERAGON_MODEL_URL = "https://raw.githubusercontent.com/eitaluis/CARVAHALL/main/assets/characters/generated/low/eragon.glb";

function normalizeName(value) {
  return String(value || "").toLowerCase().replace(/[^a-z0-9]/g, "");
}

export class EragonActor {
  constructor(THREE, scene, meshoptDecoder) {
    this.THREE = THREE;
    this.scene = scene;
    this.meshoptDecoder = meshoptDecoder;
    this.root = new THREE.Group();
    this.root.name = "Eragon — personagem compartilhado de ELEA";
    this.root.rotation.y = Math.PI;
    this.scene.add(this.root);
    this.mixer = null;
    this.actions = {};
    this.currentAction = null;
    this.model = null;
    this.loaded = false;
    this.grounded = true;
    this.verticalVelocity = 0;
    this.height = 1.72;
    this.walkSpeed = 1.5;
    this.runSpeed = 3.7;
  }

  async load() {
    const loader = new GLTFLoader();
    loader.setCrossOrigin("anonymous");
    if (this.meshoptDecoder) loader.setMeshoptDecoder(this.meshoptDecoder);
    const gltf = await loader.loadAsync(ERAGON_MODEL_URL);
    if (!gltf?.scene) throw new Error("O arquivo de Eragon não contém uma cena GLB.");

    const model = gltf.scene;
    model.name = "Eragon · Ara 3D · 15 anos";
    model.updateMatrixWorld(true);
    const bounds = new this.THREE.Box3().setFromObject(model);
    const measuredHeight = bounds.max.y - bounds.min.y;
    if (!Number.isFinite(measuredHeight) || measuredHeight < 1.1 || measuredHeight > 2.5) {
      throw new Error("A altura do modelo de Eragon está fora da escala humana: " + measuredHeight);
    }
    let meshCount = 0;
    let triangleCount = 0;
    model.traverse((object) => {
      if (!object.isMesh || !object.geometry?.attributes?.position) return;
      meshCount += 1;
      triangleCount += object.geometry.index ? object.geometry.index.count / 3 : object.geometry.attributes.position.count / 3;
      object.castShadow = true;
      object.receiveShadow = true;
    });
    if (!meshCount) throw new Error("O GLB de Eragon não contém malhas visíveis.");

    model.position.y -= bounds.min.y;
    this.root.add(model);
    this.model = model;
    this.height = measuredHeight;
    this.root.position.set(0, 0, 0);
    this.mixer = new this.THREE.AnimationMixer(model);

    const clips = gltf.animations || [];
    const findClip = (name) => clips.find((clip) => normalizeName(clip.name) === name) ||
      clips.find((clip) => normalizeName(clip.name).includes(name));
    const required = ["idle", "walk", "run", "jump"];
    for (const name of required) {
      const clip = findClip(name);
      if (!clip) throw new Error("Animação " + name + " ausente no GLB de Eragon. Encontradas: " + clips.map((c) => c.name).join(", "));
      this.actions[name] = this.mixer.clipAction(clip);
    }
    this.actions.jump.setLoop(this.THREE.LoopOnce, 1);
    this.actions.jump.clampWhenFinished = true;
    this._play("idle");
    this.loaded = true;
    this.stats = { height: measuredHeight, meshes: meshCount, triangles: Math.round(triangleCount), clips: clips.map((clip) => clip.name) };
    return this.stats;
  }

  _play(name) {
    const next = this.actions[name];
    if (!next || this.currentAction === next) return;
    next.reset();
    next.enabled = true;
    next.setEffectiveWeight(1);
    next.setEffectiveTimeScale(1);
    next.fadeIn(0.18).play();
    if (this.currentAction) this.currentAction.fadeOut(0.18);
    this.currentAction = next;
  }

  update(deltaSeconds, controls, cameraYaw) {
    if (!this.loaded) return;
    const dt = Math.min(deltaSeconds, 0.05);
    let forward = Number(controls.forward) - Number(controls.backward);
    let strafe = Number(controls.right) - Number(controls.left);
    let length = Math.hypot(forward, strafe);
    if (length > 1) { forward /= length; strafe /= length; length = 1; }

    let dx = Math.sin(cameraYaw) * forward + Math.cos(cameraYaw) * strafe;
    let dz = -Math.cos(cameraYaw) * forward + Math.sin(cameraYaw) * strafe;
    const directionLength = Math.hypot(dx, dz);
    if (directionLength > 0.001) {
      dx /= directionLength;
      dz /= directionLength;
      const speed = controls.sprint ? this.runSpeed : this.walkSpeed;
      this.root.position.x += dx * speed * dt;
      this.root.position.z += dz * speed * dt;
      this.root.rotation.y = Math.atan2(dx, dz);
    }

    if (controls.jump && this.grounded) {
      this.verticalVelocity = 4.6;
      this.grounded = false;
      this._play("jump");
    }
    if (!this.grounded) {
      this.verticalVelocity -= 15.5 * dt;
      this.root.position.y += this.verticalVelocity * dt;
      if (this.root.position.y <= 0) {
        this.root.position.y = 0;
        this.verticalVelocity = 0;
        this.grounded = true;
      }
    }

    if (this.grounded) {
      if (length < 0.08) this._play("idle");
      else this._play(controls.sprint ? "run" : "walk");
    }
    this.mixer.update(dt);
  }

  dispose() {
    this.scene.remove(this.root);
    this.mixer?.stopAllAction();
  }
}
