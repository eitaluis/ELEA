import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { verifyRig } from "../core/rig-compatibility.js?v=rig-safe-20261201";
import { clone as cloneSkinnedModel } from "three/addons/utils/SkeletonUtils.js";
import { CombatAnimationDriver, loadCombatClips } from "../core/combat-animation.js?v=work-actions-20261201b";
import { COMBAT_CLIP_URLS, WORK_CLIP_URLS } from "../core/combat-animation-catalog.js?v=work-actions-20261201b";

const MODEL_URLS = {
  workerMale: new URL("../../assets/actors/npc-worker-male.glb", import.meta.url).href,
  adultFemale: new URL("../../assets/actors/npc-villager-female.glb", import.meta.url).href,
  elderFemale: new URL("../../assets/actors/npc-healer-elder.glb", import.meta.url).href,
  youngFemale: new URL("../../assets/actors/npc-young-villager.glb", import.meta.url).href
};

/**
 * Single shared ELEA NPC engine. Localities provide only roster, visual keys
 * and routes. Actor meshes are shared Ara GLB archetypes; each actor gets its
 * own skeleton clone and AnimationMixer while geometry/materials are shared.
 */
export class NpcRuntime {
  constructor(THREE, parent, population, options = {}) {
    this.T = THREE;
    this.population = population || { actors: [] };
    this.colliders = options.colliders || [];
    this.heightAt = options.heightAt || (() => 0);
    this.visibleDistance = options.visibleDistance || 165;
    this.simulationDistance = options.simulationDistance || 112;
    this.root = new THREE.Group();
    this.root.name = "ELEA · shared autonomous NPCs";
    parent.add(this.root);
    this.disposed = false;
    this.farClock = 0;
    this.modelLibrary = new Map();
    this.rigCompatibility=new Map();
    this.labelResources = [];
    this.actors = (this.population.actors || [])
      .slice(0, this.population.settings?.maxActors || 24)
      .map((definition, index) => this._createActor(definition, index));
    this.stats = {
      status: "loading-integrated-candidate-models",
      periodId: this.population.periodId || "unspecified",
      total: this.actors.length,
      visible: 0,
      moving: 0,
      blocked: 0,
      modelsIntegrated: false,
      finalModelsIntegrated: false,
      visualApproval: false
    };
    this.ready = this._loadVisuals();
  }

  _label(definition) {
    if (typeof document === "undefined") return null;
    const canvas = document.createElement("canvas");
    canvas.width = 256;
    canvas.height = 64;
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;
    ctx.fillStyle = "rgba(25,28,26,.86)";
    ctx.fillRect(2, 2, 252, 60);
    ctx.strokeStyle = "rgba(220,213,190,.75)";
    ctx.strokeRect(3, 3, 250, 58);
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = "#f3f0e7";
    ctx.font = "bold 21px Georgia";
    ctx.fillText(definition.displayName || definition.id, 128, 22, 240);
    ctx.fillStyle = "#d4d8d3";
    ctx.font = "13px Arial";
    ctx.fillText(definition.profession || "Morador", 128, 44, 240);
    const texture = new this.T.CanvasTexture(canvas);
    texture.colorSpace = this.T.SRGBColorSpace;
    const material = new this.T.SpriteMaterial({
      map: texture,
      transparent: true,
      depthWrite: false
    });
    this.labelResources.push(texture, material);
    const sprite = new this.T.Sprite(material);
    sprite.scale.set(1.8, 0.45, 1);
    sprite.position.set(0, 2.02, 0);
    return sprite;
  }

  _createActor(definition, index) {
    const T = this.T;
    const group = new T.Group();
    group.name = "NPC · " + (definition.displayName || definition.id);
    group.userData.npcId = definition.id;
    group.userData.identityType = definition.identityType || "anonymous";
    group.userData.visualKey = definition.visualKey || "workerMale";
    group.userData.visualStatus = "loading-integrated-glb-candidate";

    const route = Array.isArray(definition.route) && definition.route.length
      ? definition.route
      : [{ position: definition.spawn || [0, 0, 0], dwell: 8, mode: "idle", terrain: true }];
    const start = route[0].position || [0, 0, 0];
    group.position.set(
      start[0] || 0,
      this.heightAt(start[0] || 0, start[2] || 0) + (route[0].terrain === true ? 0.04 : 0.14),
      start[2] || 0
    );
    group.scale.setScalar(definition.scale || 1);
    group.rotation.y = route[0].yaw || 0;

    const label = this._label(definition);
    if (label) group.add(label);
    this.root.add(group);

    return {
      definition,
      group,
      label,
      visual: null,
      route,
      routeIndex: 0,
      state: route[0].mode || "idle",
      dwell: (route[0].dwell || 6) * (0.8 + (index % 5) * 0.07),
      speed: Math.max(0.25, definition.speed || 0.7),
      radius: definition.radius || 0.28,
      phase: index * 1.73,
      time: index * 0.39,
      blockedTime: 0,
      moving: false,
      visible: true,
      mixer: null,
      clips: [],
      actions: new Map(),
      activeAction: null
    };
  }

  async _loadVisuals() {
    const loader = new GLTFLoader();
    const entries = Object.entries(MODEL_URLS);
    const loaded = await Promise.all(entries.map(async ([key, url]) => {
      const gltf = await loader.loadAsync(url);
      this.modelLibrary.set(key, gltf);
      this.rigCompatibility.set(key,await verifyRig(gltf,key));
      return key;
    }));

    const combatClips = new Map(await Promise.all(entries.map(async ([key])=>[key,this.rigCompatibility.get(key)?.ok?(await Promise.all([COMBAT_CLIP_URLS[key],WORK_CLIP_URLS[key]].map(url=>loadCombatClips(this.T,url)))).flat():[]])));
    for (const actor of this.actors) {
      const key = this.modelLibrary.has(actor.definition.visualKey)
        ? actor.definition.visualKey
        : "workerMale";
      const source = this.modelLibrary.get(key);
      const visual = cloneSkinnedModel(source.scene);
      visual.name = "NPC model · " + key;
      visual.updateMatrixWorld(true);

      const bounds = new this.T.Box3().setFromObject(visual);
      const size = bounds.getSize(new this.T.Vector3());
      const center = bounds.getCenter(new this.T.Vector3());
      if (!Number.isFinite(size.y) || size.y < 1.2) {
        throw new Error("Modelo de NPC inválido: " + key);
      }

      // Ara models face +Z; the shared ELEA locomotion convention faces -Z.
      visual.position.set(-center.x, -bounds.min.y, -center.z);
      visual.traverse((object) => {
        if (!object.isMesh) return;
        object.castShadow = true;
        object.receiveShadow = true;
      });
      const facing = new this.T.Group();
      facing.name = "NPC · facing correction";
      facing.rotation.y = Math.PI;
      facing.add(visual);
      actor.group.add(facing);
      actor.visual = facing;
      actor.group.userData.visualStatus = "integrated-candidate-model";
      actor.group.userData.modelKey = key;

      if (actor.label) actor.label.position.y = Math.max(1.9, size.y + 0.28);
      actor.mixer = new this.T.AnimationMixer(visual);
      actor.clips = source.animations || [];
      for (const clip of actor.clips) {
        actor.actions.set(clip.name.toLowerCase(), actor.mixer.clipAction(clip));
      }
      actor.combatAnimation = new CombatAnimationDriver(this.T,actor,visual);
      actor.combatAnimation.install(combatClips.get(key)||[]);
      this._setAnimation(actor, "Idle", 0);
    }

    this.stats.status = "integrated-candidate-models-not-visually-approved";
    this.stats.modelsIntegrated = true;
    this.stats.visualApproval = false;
    return { loadedVariants: loaded, actorCount: this.actors.length };
  }

  _setAnimation(actor, name, fadeSeconds = 0.16) {
    const next = actor.actions.get(String(name || "").toLowerCase());
    if (!next || next === actor.activeAction) return;
    if (actor.activeAction) actor.activeAction.fadeOut(fadeSeconds);
    next.reset();
    next.enabled = true;
    next.setEffectiveTimeScale(1);
    next.setEffectiveWeight(1);
    next.fadeIn(fadeSeconds);
    next.play();
    actor.activeAction = next;
  }

  _blocked(actor, x, z) {
    const r = actor.radius;
    for (const box of this.colliders) {
      if (box?.active === false) continue;
      if (x > box.minX - r && x < box.maxX + r && z > box.minZ - r && z < box.maxZ + r) return true;
    }
    for (const other of this.actors) {
      if (other === actor) continue;
      const dx = x - other.group.position.x;
      const dz = z - other.group.position.z;
      const min = r + other.radius + 0.12;
      if (dx * dx + dz * dz < min * min) return true;
    }
    return false;
  }

  _move(actor, dx, dz, dt) {
    const p = actor.group.position;
    const step = Math.hypot(dx, dz);
    if (step < 0.0001) return false;
    const x = p.x + dx;
    const z = p.z + dz;
    if (!this._blocked(actor, x, z)) {
      p.x = x;
      p.z = z;
      actor.blockedTime = 0;
      return true;
    }
    const sideX = -dz / step * actor.speed * dt * 0.65;
    const sideZ = dx / step * actor.speed * dt * 0.65;
    for (const sign of [1, -1]) {
      if (!this._blocked(actor, p.x + sideX * sign, p.z + sideZ * sign)) {
        p.x += sideX * sign;
        p.z += sideZ * sign;
        actor.blockedTime += dt;
        return true;
      }
    }
    actor.blockedTime += dt;
    return false;
  }

  _next(actor) {
    actor.routeIndex = (actor.routeIndex + 1) % actor.route.length;
    const node = actor.route[actor.routeIndex];
    actor.state = node.mode || "idle";
    actor.dwell = Math.max(0.5, node.dwell || 6);
  }

  _tickActor(actor, dt, combat = null) {
    const intent = combat?.npcIntent(actor.definition.id);
    const combatActor = combat?.actors.get(actor.definition.id);
    if (intent) {
      const combatPlaying = actor.combatAnimation?.sync(combatActor,combat?.time||0);
      actor.activity=null;
      actor.state = intent.mode;
      actor.moving = false;
      if(intent.mode==="dead") {if(combatPlaying)actor.mixer?.update(dt);else actor.mixer?.stopAllAction();return;}
      if(intent.mode==="hit"||intent.mode==="dodge"){if(!combatPlaying)this._setAnimation(actor,"Idle");actor.mixer?.update(dt);return;}
      if (intent.dx || intent.dz) {
        actor.moving = this._move(actor, intent.dx * intent.speed * dt, intent.dz * intent.speed * dt, dt);
        if (actor.moving) actor.group.rotation.y = Math.atan2(-intent.dx, -intent.dz);
      }
      actor.group.position.y = this.heightAt(actor.group.position.x, actor.group.position.z) + .04;
      if(!combatPlaying)this._setAnimation(actor, actor.moving ? (actor.actions.has("run") ? "Run" : "Walk") : "Idle");
      actor.mixer?.update(dt);
      return;
    }
    const node = actor.route[actor.routeIndex];
    const target = node.position || [0, 0, 0];
    const p = actor.group.position;
    actor.time += dt;
    const dx = target[0] - p.x;
    const dz = target[2] - p.z;
    const distance = Math.hypot(dx, dz);

    if (distance > 0.16) {
      actor.moving = true;
      actor.state = "walk";
      const amount = Math.min(distance, actor.speed * dt);
      const vx = dx / distance;
      const vz = dz / distance;
      const moved = this._move(actor, vx * amount, vz * amount, dt);
      if (moved) {
        const yaw = Math.atan2(-vx, -vz);
        let delta = yaw - actor.group.rotation.y;
        while (delta > Math.PI) delta -= Math.PI * 2;
        while (delta < -Math.PI) delta += Math.PI * 2;
        actor.group.rotation.y += delta * (1 - Math.exp(-8 * dt));
      }
      if (actor.blockedTime > 4) {
        actor.routeIndex = (actor.routeIndex - 1 + actor.route.length) % actor.route.length;
        actor.blockedTime = 0;
      }
    } else {
      actor.moving = false;
      actor.state = node.mode || "idle";
      p.x = target[0];
      p.z = target[2];
      if (Number.isFinite(node.yaw)) {
        let delta = node.yaw - actor.group.rotation.y;
        while (delta > Math.PI) delta -= Math.PI * 2;
        while (delta < -Math.PI) delta += Math.PI * 2;
        actor.group.rotation.y += delta * (1 - Math.exp(-5 * dt));
      }
      actor.dwell -= dt;
      if (actor.dwell <= 0) this._next(actor);
    }

    const task=!actor.moving&&actor.route[actor.routeIndex]===node&&node.mode==="work"&&["work-harvest","work-plant"].includes(node.activity)&&!combatActor?.equipment&&actor.combatAnimation?.clips.has(node.activity)
      ? {key:node.activity,serial:"route:"+actor.routeIndex+":"+node.activity,duration:null,loop:true}:null;
    actor.activity=task?.key||null;
    const playing=actor.combatAnimation?.sync(combatActor,combat?.time||0,task);
    if(!playing)this._setAnimation(actor, actor.moving ? "Walk" : "Idle");
    actor.mixer?.update(dt);
    p.y = this.heightAt(p.x, p.z) + (node.terrain === true ? 0.04 : 0.14);
  }

  update(dt, context = {}) {
    if (this.disposed) return;
    dt = Math.min(Math.max(Number(dt) || 0, 0), 0.05);
    this.farClock += dt;
    let playerPos = null;
    const playerRoot = context.player?.root;
    if (playerRoot?.getWorldPosition) {
      playerPos = playerRoot.getWorldPosition(new this.T.Vector3());
      this.root.worldToLocal(playerPos);
    } else if (context.player?.position) {
      playerPos = context.player.position.clone();
      this.root.worldToLocal(playerPos);
    }

    let visible = 0;
    let moving = 0;
    let blocked = 0;
    for (const actor of this.actors) {
      const distance = playerPos ? actor.group.position.distanceTo(playerPos) : 0;
      actor.visible = distance <= this.visibleDistance;
      actor.group.visible = actor.visible;
      if (actor.visible) visible++;
      if (actor.blockedTime > 0) blocked++;
      if (context.combat?.actors.get(actor.definition.id)?.mode !== undefined && context.combat.actors.get(actor.definition.id).mode !== 'routine') {
        this._tickActor(actor, dt, context.combat);
      } else if (distance <= this.simulationDistance || this.farClock >= 0.16) {
        this._tickActor(actor, distance > this.simulationDistance ? Math.min(this.farClock, 0.16) : dt, context.combat);
      }
      if (actor.moving) moving++;
    }
    if (this.farClock >= 0.16) this.farClock = 0;
    Object.assign(this.stats, { visible, moving, blocked });
  }

  snapshot() {
    return {
      ...this.stats,
      rigCompatibility:Object.fromEntries(this.rigCompatibility),
      actors: this.actors.map((actor) => ({
        id: actor.definition.id,
        name: actor.definition.displayName || actor.definition.id,
        visualKey: actor.group.userData.modelKey || actor.definition.visualKey || "workerMale",
        state: actor.state,
        activity: actor.activity||null,
        animation: actor.combatAnimation?.snapshot().playing||actor.activeAction?.getClip().name||null,
        visible: actor.visible,
        position: [actor.group.position.x, actor.group.position.y, actor.group.position.z]
      }))
    };
  }

  dispose() {
    if (this.disposed) return;
    this.disposed = true;
    for (const actor of this.actors) actor.mixer?.stopAllAction();
    this.root.parent?.remove(this.root);
    this.root.clear();
    for (const resource of this.labelResources) resource.dispose();

    const geometries = new Set();
    const materials = new Set();
    const textures = new Set();
    for (const gltf of this.modelLibrary.values()) {
      gltf.scene.traverse((object) => {
        if (!object.isMesh) return;
        if (object.geometry) geometries.add(object.geometry);
        const list = Array.isArray(object.material) ? object.material : [object.material];
        for (const material of list) {
          if (!material) continue;
          materials.add(material);
          for (const value of Object.values(material)) {
            if (value?.isTexture) textures.add(value);
          }
        }
      });
    }
    textures.forEach((texture) => texture.dispose());
    materials.forEach((material) => material.dispose());
    geometries.forEach((geometry) => geometry.dispose());
    this.modelLibrary.clear();
    this.actors.length = 0;
  }
}
