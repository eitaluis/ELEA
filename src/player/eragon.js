export class EragonActor {
  constructor(THREE, scene) {
    this.THREE = THREE;
    this.scene = scene;
    this.root = new THREE.Group();
    this.root.name = "Eragon — blockout técnico provisório";
    this.scene.add(this.root);
    this.loaded = false;
    this.grounded = true;
    this.verticalVelocity = 0;
    this.height = 1.72; // escala de teste, não é especificação final ou canônica
    this.walkSpeed = 1.5;
    this.runSpeed = 3.7;
    this.limbs = {};
    this.materials = [];
    this.geometries = [];
  }
  _material(color) {
    const material = new this.THREE.MeshStandardMaterial({ color, roughness: 0.9, metalness: 0 });
    this.materials.push(material);
    return material;
  }
  _capsule(radius, length, material) {
    const geometry = new this.THREE.CapsuleGeometry(radius, length, 4, 8);
    this.geometries.push(geometry);
    return new this.THREE.Mesh(geometry, material);
  }
  async load() {
    const T = this.THREE;
    const cloth = this._material(0x777e7a);
    const dark = this._material(0x555d5a);
    const neutral = this._material(0x979d97);
    const torso = this._capsule(0.28, 0.56, cloth);
    torso.position.y = 1.05;
    this.root.add(torso);
    const headGeometry = new T.SphereGeometry(0.145, 16, 12);
    this.geometries.push(headGeometry);
    const head = new T.Mesh(headGeometry, neutral);
    head.position.y = 1.57;
    this.root.add(head);
    const neck = this._capsule(0.085, 0.08, neutral);
    neck.position.y = 1.39;
    this.root.add(neck);
    [-1, 1].forEach((side) => {
      const armPivot = new T.Group();
      armPivot.position.set(side * 0.34, 1.27, 0);
      const arm = this._capsule(0.075, 0.48, cloth);
      arm.position.y = -0.25;
      armPivot.add(arm);
      this.root.add(armPivot);
      this.limbs[side < 0 ? "leftArm" : "rightArm"] = armPivot;
      const legPivot = new T.Group();
      legPivot.position.set(side * 0.18, 0.68, 0);
      const leg = this._capsule(0.095, 0.43, dark);
      leg.position.y = -0.25;
      legPivot.add(leg);
      const footGeometry = new T.BoxGeometry(0.15, 0.09, 0.25);
      this.geometries.push(footGeometry);
      const foot = new T.Mesh(footGeometry, dark);
      foot.position.set(0, -0.49, -0.055);
      legPivot.add(foot);
      this.root.add(legPivot);
      this.limbs[side < 0 ? "leftLeg" : "rightLeg"] = legPivot;
    });
    this.loaded = true;
    return { proxy: true, height: this.height, note: "silhueta técnica temporária; modelo final ainda não selecionado" };
  }
  update(deltaSeconds, controls, cameraYaw) {
    if (!this.loaded) return;
    const dt = Math.min(deltaSeconds, 0.05);
    let forward = Number(controls.forward) - Number(controls.backward);
    let strafe = Number(controls.right) - Number(controls.left);
    let length = Math.hypot(forward, strafe);
    if (length > 1) { forward /= length; strafe /= length; length = 1; }
    const dx0 = Math.sin(cameraYaw) * forward + Math.cos(cameraYaw) * strafe;
    const dz0 = -Math.cos(cameraYaw) * forward + Math.sin(cameraYaw) * strafe;
    const magnitude = Math.hypot(dx0, dz0);
    if (magnitude > 0.001) {
      const dx = dx0 / magnitude;
      const dz = dz0 / magnitude;
      const speed = controls.sprint ? this.runSpeed : this.walkSpeed;
      this.root.position.x += dx * speed * dt;
      this.root.position.z += dz * speed * dt;
      this.root.rotation.y = Math.atan2(dx, dz);
    }
    if (controls.jump && this.grounded) {
      this.verticalVelocity = 4.6;
      this.grounded = false;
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
    const moving = length > 0.08 && this.grounded;
    const swing = moving ? Math.sin(performance.now() * 0.009 * (controls.sprint ? 1.4 : 1)) * 0.42 : 0;
    this.limbs.leftLeg.rotation.x = swing;
    this.limbs.rightLeg.rotation.x = -swing;
    this.limbs.leftArm.rotation.x = -swing * 0.8;
    this.limbs.rightArm.rotation.x = swing * 0.8;
  }
  dispose() {
    this.scene.remove(this.root);
    this.geometries.forEach((geometry) => geometry.dispose());
    this.materials.forEach((material) => material.dispose());
  }
}