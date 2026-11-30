/**
 * Single shared ELEA NPC engine. Localities provide only roster and routes.
 * Grey human-like actors are temporary technical proxies, not final character art.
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
    this.geometries = {
      torso: new THREE.CapsuleGeometry(0.19, 0.56, 3, 7),
      head: new THREE.SphereGeometry(0.14, 10, 8),
      limb: new THREE.CylinderGeometry(0.047, 0.058, 0.62, 7),
      hand: new THREE.SphereGeometry(0.055, 8, 6),
      foot: new THREE.BoxGeometry(0.13, 0.08, 0.23)
    };
    this.material = new THREE.MeshStandardMaterial({ color: 0x969b97, roughness: 1, metalness: 0 });
    this.labelResources = [];
    this.actors = (this.population.actors || []).slice(0, this.population.settings?.maxActors || 24)
      .map((definition, index) => this._createActor(definition, index));
    this.stats = { status: "temporary-technical-proxies", periodId: this.population.periodId || "unspecified", total: this.actors.length, visible: 0, moving: 0, blocked: 0, finalModelsIntegrated: false };
  }

  _mesh(parent, geometry, x, y, z) {
    const mesh = new this.T.Mesh(geometry, this.material);
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  }

  _label(definition) {
    if (typeof document === "undefined") return null;
    const canvas = document.createElement("canvas");
    canvas.width = 256; canvas.height = 64;
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;
    ctx.fillStyle = "rgba(25,28,26,.86)";
    ctx.fillRect(2, 2, 252, 60);
    ctx.strokeStyle = "rgba(220,213,190,.75)";
    ctx.strokeRect(3, 3, 250, 58);
    ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.fillStyle = "#f3f0e7"; ctx.font = "bold 21px Georgia";
    ctx.fillText(definition.displayName || definition.id, 128, 22, 240);
    ctx.fillStyle = "#d4d8d3"; ctx.font = "13px Arial";
    ctx.fillText(definition.profession || "Morador", 128, 44, 240);
    const texture = new this.T.CanvasTexture(canvas);
    texture.colorSpace = this.T.SRGBColorSpace;
    const material = new this.T.SpriteMaterial({ map: texture, transparent: true, depthWrite: false });
    this.labelResources.push(texture, material);
    const sprite = new this.T.Sprite(material);
    sprite.scale.set(1.8, 0.45, 1);
    sprite.position.set(0, 2.02, 0);
    return sprite;
  }

  _createActor(definition, index) {
    const T = this.T;
    const group = new T.Group();
    group.name = "NPC proxy · " + (definition.displayName || definition.id);
    group.userData.npcId = definition.id;
    group.userData.identityType = definition.identityType || "anonymous";
    group.userData.visualStatus = "temporary-neutral-technical-proxy";

    const torso = this._mesh(group, this.geometries.torso, 0, 1.06, 0);
    const head = this._mesh(group, this.geometries.head, 0, 1.56, 0);
    const armLeft = new T.Group(); armLeft.position.set(-0.23, 1.34, 0); group.add(armLeft);
    const armRight = new T.Group(); armRight.position.set(0.23, 1.34, 0); group.add(armRight);
    for (const arm of [armLeft, armRight]) {
      this._mesh(arm, this.geometries.limb, 0, -0.28, 0);
      this._mesh(arm, this.geometries.hand, 0, -0.59, 0);
    }
    const legLeft = new T.Group(); legLeft.position.set(-0.11, 0.75, 0); group.add(legLeft);
    const legRight = new T.Group(); legRight.position.set(0.11, 0.75, 0); group.add(legRight);
    for (const leg of [legLeft, legRight]) {
      this._mesh(leg, this.geometries.limb, 0, -0.30, 0);
      this._mesh(leg, this.geometries.foot, 0, -0.62, -0.06);
    }
    const label = this._label(definition);
    if (label) group.add(label);

    const route = Array.isArray(definition.route) && definition.route.length
      ? definition.route : [{ position: definition.spawn || [0, 0, 0], dwell: 8, mode: "idle" }];
    const start = route[0].position || [0, 0, 0];
    group.position.set(start[0] || 0, this.heightAt(start[0] || 0, start[2] || 0) + (route[0].terrain === true ? 0.04 : 0.14), start[2] || 0);
    group.scale.setScalar(definition.scale || 1);
    group.rotation.y = route[0].yaw || 0;
    this.root.add(group);
    return {
      definition, group, head, torso, armLeft, armRight, legLeft, legRight, route,
      routeIndex: 0, state: route[0].mode || "idle",
      dwell: (route[0].dwell || 6) * (0.8 + (index % 5) * 0.07),
      speed: Math.max(0.25, definition.speed || 0.7),
      radius: definition.radius || 0.28,
      phase: index * 1.73, time: index * 0.39,
      blockedTime: 0, moving: false, visible: true
    };
  }

  _blocked(actor, x, z) {
    const r = actor.radius;
    for (const box of this.colliders) {
      if (box?.active === false) continue;
      if (x > box.minX - r && x < box.maxX + r && z > box.minZ - r && z < box.maxZ + r) return true;
    }
    for (const other of this.actors) {
      if (other === actor || !other.visible) continue;
      const dx = x - other.group.position.x, dz = z - other.group.position.z;
      const min = r + other.radius + 0.12;
      if (dx * dx + dz * dz < min * min) return true;
    }
    return false;
  }

  _move(actor, dx, dz, dt) {
    const p = actor.group.position;
    const step = Math.hypot(dx, dz);
    if (step < 0.0001) return false;
    const x = p.x + dx, z = p.z + dz;
    if (!this._blocked(actor, x, z)) {
      p.x = x; p.z = z; actor.blockedTime = 0; return true;
    }
    const sideX = -dz / step * actor.speed * dt * 0.65;
    const sideZ = dx / step * actor.speed * dt * 0.65;
    for (const sign of [1, -1]) {
      if (!this._blocked(actor, p.x + sideX * sign, p.z + sideZ * sign)) {
        p.x += sideX * sign; p.z += sideZ * sign; actor.blockedTime += dt; return true;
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

  _tickActor(actor, dt) {
    const node = actor.route[actor.routeIndex];
    const target = node.position || [0, 0, 0];
    const p = actor.group.position;
    actor.time += dt;
    const dx = target[0] - p.x, dz = target[2] - p.z;
    const distance = Math.hypot(dx, dz);
    if (distance > 0.16) {
      actor.moving = true; actor.state = "walk";
      const amount = Math.min(distance, actor.speed * dt);
      const vx = dx / distance, vz = dz / distance;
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
      actor.moving = false; actor.state = node.mode || "idle";
      p.x = target[0]; p.z = target[2];
      // Indoor floors and outdoor paths both follow the locality heightfield; only the foot offset differs.
      if (Number.isFinite(node.yaw)) {
        let delta = node.yaw - actor.group.rotation.y;
        while (delta > Math.PI) delta -= Math.PI * 2;
        while (delta < -Math.PI) delta += Math.PI * 2;
        actor.group.rotation.y += delta * (1 - Math.exp(-5 * dt));
      }
      actor.dwell -= dt;
      if (actor.dwell <= 0) this._next(actor);
    }
    const walk = actor.moving ? 1 : 0;
    const swing = Math.sin(actor.time * 7.2 + actor.phase) * 0.43 * walk;
    actor.legLeft.rotation.x = swing; actor.legRight.rotation.x = -swing;
    actor.armLeft.rotation.x = -swing * 0.62 + (actor.state === "work" ? Math.sin(actor.time * 2.8) * 0.09 : 0);
    actor.armRight.rotation.x = swing * 0.62 + (actor.state === "work" ? Math.sin(actor.time * 2.8 + 1) * 0.09 : 0);
    actor.torso.position.y = 1.06 + Math.sin(actor.time * 1.5 + actor.phase) * (walk ? 0.018 : 0.01);
    actor.head.rotation.y = Math.sin(actor.time * 0.55 + actor.phase) * 0.08;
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
    let visible = 0, moving = 0, blocked = 0;
    for (const actor of this.actors) {
      const distance = playerPos ? actor.group.position.distanceTo(playerPos) : 0;
      actor.visible = distance <= this.visibleDistance;
      actor.group.visible = actor.visible;
      if (!actor.visible) continue;
      visible++;
      if (actor.blockedTime > 0) blocked++;
      if (distance <= this.simulationDistance || this.farClock >= 0.16) {
        this._tickActor(actor, distance > this.simulationDistance ? Math.min(this.farClock, 0.16) : dt);
      }
      if (actor.moving) moving++;
    }
    if (this.farClock >= 0.16) this.farClock = 0;
    Object.assign(this.stats, { visible, moving, blocked });
  }

  snapshot() {
    return {
      ...this.stats,
      actors: this.actors.map((actor) => ({
        id: actor.definition.id, name: actor.definition.displayName || actor.definition.id,
        state: actor.state, visible: actor.visible,
        position: [actor.group.position.x, actor.group.position.y, actor.group.position.z]
      }))
    };
  }

  dispose() {
    if (this.disposed) return;
    this.disposed = true;
    this.root.parent?.remove(this.root);
    this.root.clear();
    Object.values(this.geometries).forEach((geometry) => geometry.dispose());
    this.material.dispose();
    this.labelResources.forEach((resource) => resource.dispose());
    this.actors.length = 0;
  }
}
