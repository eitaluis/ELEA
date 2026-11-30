// Neutral mannequin proxy. It is temporary technical geometry, not Eragon's final design.
export class EragonActor {
  constructor(THREE, scene) {
    this.THREE = THREE;
    this.scene = scene;
    this.root = new THREE.Group();
    this.root.name = "Player scale proxy · temporary";
    this.root.position.set(0, 0, 43);
    this.scene.add(this.root);

    this.loaded = false;
    this.interactionLocked = false;
    this.pose = null;
    this.height = 1.78; // Temporary scale reference only; not a canonical character measurement.
    this.walkSpeed = 1.5;
    this.runSpeed = 3.7;
    this.sprintArmed = false;
    this.grounded = true;
    this.verticalVelocity = 0;
    this.velocity = new THREE.Vector3();
    this.geometries = [];
    this.material = new THREE.MeshStandardMaterial({
      color: 0x8d9591,
      roughness: 1,
      metalness: 0
    });

    this.poses = {
      stand: this._buildPose("stand"),
      sit: this._buildPose("sit"),
      lieDown: this._buildPose("lieDown")
    };
    this.root.add(this.poses.stand, this.poses.sit, this.poses.lieDown);
    this.setInteractionPose(null);
  }

  _mesh(group, geometry, position, rotation = null) {
    this.geometries.push(geometry);
    const mesh = new this.THREE.Mesh(geometry, this.material);
    mesh.position.copy(position);
    if (rotation) mesh.rotation.set(rotation.x, rotation.y, rotation.z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);
    return mesh;
  }

  _buildPose(name) {
    const T = this.THREE;
    const group = new T.Group();
    group.name = "Neutral proxy pose · " + name;
    const v = (x, y, z) => new T.Vector3(x, y, z);
    const cylinder = (x, y, z, length, radius = 0.105, rz = 0) =>
      this._mesh(group, new T.CylinderGeometry(radius, radius, length, 8), v(x, y, z), v(0, 0, rz));
    const sphere = (x, y, z, radius) =>
      this._mesh(group, new T.SphereGeometry(radius, 10, 8), v(x, y, z));

    if (name === "stand") {
      cylinder(0, 1.04, 0, 0.76, 0.24);
      sphere(0, 1.62, 0, 0.20);
      cylinder(-0.13, 0.39, 0, 0.72, 0.10, -0.025);
      cylinder(0.13, 0.39, 0, 0.72, 0.10, 0.025);
      cylinder(-0.34, 1.05, 0, 0.68, 0.075, -0.12);
      cylinder(0.34, 1.05, 0, 0.68, 0.075, 0.12);
    } else if (name === "sit") {
      cylinder(0, 0.98, 0.08, 0.66, 0.23);
      sphere(0, 1.48, 0.08, 0.20);
      this._mesh(group, new T.BoxGeometry(0.22, 0.18, 0.52), v(-0.13, 0.49, -0.26));
      this._mesh(group, new T.BoxGeometry(0.22, 0.18, 0.52), v(0.13, 0.49, -0.26));
      cylinder(-0.13, 0.25, -0.48, 0.46, 0.09);
      cylinder(0.13, 0.25, -0.48, 0.46, 0.09);
      cylinder(-0.31, 0.94, 0.02, 0.60, 0.075, -0.08);
      cylinder(0.31, 0.94, 0.02, 0.60, 0.075, 0.08);
    } else {
      this._mesh(group, new T.BoxGeometry(0.52, 0.34, 1.45), v(0, 0.66, 0.02));
      sphere(0, 0.72, -0.79, 0.20);
      this._mesh(group, new T.BoxGeometry(0.17, 0.15, 0.68), v(-0.31, 0.66, -0.08));
      this._mesh(group, new T.BoxGeometry(0.17, 0.15, 0.68), v(0.31, 0.66, -0.08));
      this._mesh(group, new T.BoxGeometry(0.21, 0.15, 0.72), v(-0.14, 0.44, 0.86));
      this._mesh(group, new T.BoxGeometry(0.21, 0.15, 0.72), v(0.14, 0.44, 0.86));
    }
    return group;
  }

  async load(onProgress = null) {
    this.loaded = true;
    if (typeof onProgress === "function") onProgress("PROXY TÉCNICO PRONTO", 1);
    return {
      height: this.height,
      status: "temporary-neutral-proxy",
      finalAsset: false
    };
  }

  setInteractionPose(pose) {
    const key = pose === "sit" ? "sit" : pose === "lieDown" ? "lieDown" : "stand";
    this.pose = key === "stand" ? null : key;
    for (const [name, group] of Object.entries(this.poses)) {
      group.visible = name === key;
    }
  }

  attack() {
    return false; // Final combat animation awaits its own research and approval.
  }

  reactToHit() {
    return false;
  }

  jump() {
    if (!this.loaded || !this.grounded || this.interactionLocked) return false;
    this.grounded = false;
    this.verticalVelocity = 4.3;
    return true;
  }

  setSprintArmed(value) {
    this.sprintArmed = Boolean(value);
  }

  update(deltaSeconds, controls = {}, cameraYaw = 0, groundHeightAt = null) {
    if (!this.loaded || this.interactionLocked) return;
    const dt = Math.min(Math.max(deltaSeconds, 0), 0.05);
    const readGroundHeight = () => {
      const height = typeof groundHeightAt === "function"
        ? groundHeightAt(this.root.position.x, this.root.position.z)
        : 0;
      return Number.isFinite(height) ? height : 0;
    };
    if (this.grounded) this.root.position.y = readGroundHeight();
    const forwardInput = Number.isFinite(controls.axisY)
      ? controls.axisY
      : Number(controls.forward) - Number(controls.backward);
    const strafeInput = Number.isFinite(controls.axisX)
      ? controls.axisX
      : Number(controls.right) - Number(controls.left);

    const forwardX = -Math.sin(cameraYaw);
    const forwardZ = -Math.cos(cameraYaw);
    const rightX = Math.cos(cameraYaw);
    const rightZ = -Math.sin(cameraYaw);
    let dirX = forwardX * forwardInput + rightX * strafeInput;
    let dirZ = forwardZ * forwardInput + rightZ * strafeInput;
    const magnitudeRaw = Math.hypot(dirX, dirZ);
    const magnitude = Math.min(1, magnitudeRaw);
    if (magnitudeRaw > 1) {
      dirX /= magnitudeRaw;
      dirZ /= magnitudeRaw;
    }

    const moving = magnitude > 0.025;
    const speed = controls.sprint ? this.runSpeed : this.walkSpeed;
    const blend = 1 - Math.exp(-(moving ? 8.2 : 5.4) * dt);
    this.velocity.x += ((moving ? dirX * speed * magnitude : 0) - this.velocity.x) * blend;
    this.velocity.z += ((moving ? dirZ * speed * magnitude : 0) - this.velocity.z) * blend;
    if (!moving && this.velocity.length() < 0.025) this.velocity.set(0, 0, 0);

    this.root.position.x += this.velocity.x * dt;
    this.root.position.z += this.velocity.z * dt;
    if (this.grounded) this.root.position.y = readGroundHeight();

    const horizontalSpeed = Math.hypot(this.velocity.x, this.velocity.z);
    if (horizontalSpeed > 0.1) {
      const desiredYaw = Math.atan2(-this.velocity.x, -this.velocity.z);
      let angle = desiredYaw - this.root.rotation.y;
      while (angle > Math.PI) angle -= Math.PI * 2;
      while (angle < -Math.PI) angle += Math.PI * 2;
      this.root.rotation.y += angle * (1 - Math.exp(-10.5 * dt));
    }

    if (controls.jump) this.jump();

    if (!this.grounded) {
      this.verticalVelocity -= 9.8 * dt;
      this.root.position.y += this.verticalVelocity * dt;
      const groundY = readGroundHeight();
      if (this.root.position.y <= groundY) {
        this.root.position.y = groundY;
        this.verticalVelocity = 0;
        this.grounded = true;
      }
    }
  }

  dispose() {
    this.scene.remove(this.root);
    for (const geometry of this.geometries) geometry.dispose();
    this.material.dispose();
  }
}
