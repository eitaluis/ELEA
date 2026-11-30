import { createCharacter as createAraCharacter } from "ara3d";

const ERAGON_MODEL_URL = "https://raw.githubusercontent.com/eitaluis/CARVAHALL/main/assets/characters/generated/medium/eragon.glb";
const ERAGON_MOTION_PACK_URL = new URL("../../assets/animations/carter-movement.ara-pack.json?v=20261130-elea-shared-motions1", import.meta.url).href;

const CLIPS = Object.freeze({
  sprintFree: "carter-moves/sprint_loop",
  sprintArmed: "carter-moves/sprint_shield_loop",
  ninjaJump: "carter-moves/ninjajump_start",
  jumpLand: "carter-moves/jump_land",
  meleeCombo: "carter-moves/melee_combo"
});

export class EragonActor {
  constructor(THREE, scene) {
    this.THREE = THREE;
    this.scene = scene;
    this.root = new THREE.Group();
    this.root.name = "Eragon — personagem compartilhado de ELEA";
    this.scene.add(this.root);
    this.hero = null;
    this.model = null;
    this.mixer = null;
    this.locomotion = null;
    this.currentAction = null;
    this.currentActionName = null;
    this.loaded = false;
    this.grounded = true;
    this.verticalVelocity = 0;
    this.height = 1.5;
    this.walkSpeed = 1.5;
    this.runSpeed = 3.7;
    this.sprintArmed = false;
    this.velocity = new THREE.Vector3();
    this._finishedHandler = (event) => this._onAnimationFinished(event);
    this.stats = null;
  }

  async load(onProgress = null) {
    const hero = await createAraCharacter({ model: ERAGON_MODEL_URL }, {
      rootMotion: false,
      packs: [ERAGON_MOTION_PACK_URL],
      animations: [
        "idle", "walk", "run",
        CLIPS.sprintFree, CLIPS.sprintArmed,
        CLIPS.ninjaJump, CLIPS.jumpLand, CLIPS.meleeCombo
      ],
      detail: "low",
      onProgress: (label, fraction) => {
        if (typeof onProgress === "function") onProgress(label, fraction);
      }
    });

    if (!hero?.scene || typeof hero.clip !== "function") {
      hero?.dispose?.();
      throw new Error("Ara 3D não conseguiu importar o GLB aprovado de Eragon.");
    }

    const required = [
      "idle", "walk", CLIPS.sprintFree, CLIPS.sprintArmed,
      CLIPS.ninjaJump, CLIPS.jumpLand, CLIPS.meleeCombo
    ];
    const missing = required.filter((id) => !hero.clip(id));
    if (missing.length) {
      hero.dispose?.();
      throw new Error("O pack de animações de Eragon está incompleto: " + missing.join(", "));
    }

    this.hero = hero;
    this.model = hero.scene;
    this.model.name = "Eragon · Ara 3D · modelo aprovado em CARVAHALL";
    this.model.rotation.y = Math.PI;
    this.root.add(this.model);
    this.height = Number.isFinite(hero.height) ? hero.height : 1.5;
    const scale = this.height / 1.75;
    this.walkSpeed = 1.5 * scale;
    this.runSpeed = 3.7 * scale;
    this.mixer = new this.THREE.AnimationMixer(this.model);
    this.mixer.addEventListener("finished", this._finishedHandler);
    this._createLocomotion();

    this.loaded = true;
    this.stats = {
      height: this.height,
      importedModel: ERAGON_MODEL_URL,
      pack: ERAGON_MOTION_PACK_URL,
      animations: required,
      notes: hero.notes || null
    };
    return this.stats;
  }

  _createLocomotion() {
    if (!this.hero || !this.mixer) return;
    this.locomotion?.stop?.();
    const runClip = this.sprintArmed ? CLIPS.sprintArmed : CLIPS.sprintFree;
    this.locomotion = this.hero.locomotion(this.mixer, {
      run: runClip,
      smoothing: 0.18
    });
    this.locomotion.speed = this.velocity.length();
    this.currentAction = null;
    this.currentActionName = null;
  }

  _playOneShot(clipId, actionName, fade = 0.14) {
    const clip = this.hero?.clip(clipId);
    if (!clip || !this.mixer) return false;

    this.locomotion?.stop?.();
    this.locomotion = null;

    const next = this.mixer.clipAction(clip);
    next.reset();
    next.enabled = true;
    next.setEffectiveWeight(1);
    next.setEffectiveTimeScale(1);
    next.setLoop(this.THREE.LoopOnce, 1);
    next.clampWhenFinished = true;
    next.fadeIn(fade).play();

    if (this.currentAction && this.currentAction !== next) this.currentAction.fadeOut(fade);
    this.currentAction = next;
    this.currentActionName = actionName;
    return true;
  }

  _onAnimationFinished(event) {
    if (event.action !== this.currentAction) return;
    if (this.currentActionName === "ninja-jump") return;
    if (this.currentActionName === "attack" || this.currentActionName === "jump-land" || this.currentActionName === "hit") {
      this.currentAction.fadeOut(0.08);
      this.currentAction = null;
      this.currentActionName = null;
      if (this.grounded) this._createLocomotion();
    }
  }

  attack() {
    if (!this.loaded || !this.grounded || this.currentActionName === "attack" || this.currentActionName === "hit") return false;
    return this._playOneShot(CLIPS.meleeCombo, "attack", 0.12);
  }

  reactToHit(direction = "front") {
    if (!this.loaded || !this.grounded) return false;
    const side = ["front", "back", "left", "right"].includes(String(direction)) ? String(direction) : "front";
    const clipId = "hit_" + side;
    if (!this.hero?.clip(clipId)) return false;
    return this._playOneShot(clipId, "hit", 0.10);
  }

  jump() {
    if (!this.loaded || !this.grounded || this.currentActionName === "attack") return false;
    if (!this._playOneShot(CLIPS.ninjaJump, "ninja-jump", 0.16)) return false;
    this.grounded = false;
    this.verticalVelocity = 4.6;
    return true;
  }

  land() {
    if (!this.loaded || this.grounded) return false;
    this.grounded = true;
    this.verticalVelocity = 0;
    this.root.position.y = 0;
    return this._playOneShot(CLIPS.jumpLand, "jump-land", 0.10);
  }

  setSprintArmed(value) {
    const next = Boolean(value);
    if (next === this.sprintArmed) return;
    this.sprintArmed = next;
    if (this.grounded && !this.currentActionName) this._createLocomotion();
  }

  update(deltaSeconds, controls, cameraYaw) {
    if (!this.loaded) return;
    const dt = Math.min(Math.max(deltaSeconds, 0), 0.05);

    const forwardInput = Number.isFinite(controls.axisY)
      ? controls.axisY
      : Number(controls.forward) - Number(controls.backward);
    const strafeInput = Number.isFinite(controls.axisX)
      ? controls.axisX
      : Number(controls.right) - Number(controls.left);

    // O eixo frontal acompanha a direção para a qual a câmera olha:
    // W avança para longe da câmera e S recua em direção a ela.
    const forwardX = -Math.sin(cameraYaw);
    const forwardZ = -Math.cos(cameraYaw);
    const rightX = Math.cos(cameraYaw);
    const rightZ = -Math.sin(cameraYaw);

    let dirX = forwardX * forwardInput + rightX * strafeInput;
    let dirZ = forwardZ * forwardInput + rightZ * strafeInput;
    const inputLength = Math.hypot(dirX, dirZ);
    const inputMagnitude = Math.min(1, inputLength);
    if (inputLength > 1) {
      dirX /= inputLength;
      dirZ /= inputLength;
    }

    const moving = inputMagnitude > 0.025;
    const targetSpeed = controls.sprint ? this.runSpeed : this.walkSpeed;
    const targetVX = moving ? dirX * targetSpeed * inputMagnitude : 0;
    const targetVZ = moving ? dirZ * targetSpeed * inputMagnitude : 0;
    const response = moving ? 8.2 : 5.4;
    const blend = 1 - Math.exp(-response * dt);

    // Aceleração e desaceleração graduais evitam o corte brusco ao soltar A/D.
    this.velocity.x += (targetVX - this.velocity.x) * blend;
    this.velocity.z += (targetVZ - this.velocity.z) * blend;

    if (!moving && this.velocity.length() < 0.025) {
      this.velocity.x = 0;
      this.velocity.z = 0;
    }

    this.root.position.x += this.velocity.x * dt;
    this.root.position.z += this.velocity.z * dt;
    const actualSpeed = Math.hypot(this.velocity.x, this.velocity.z);

    if (actualSpeed > 0.10) {
      const desiredYaw = Math.atan2(-this.velocity.x, -this.velocity.z);
      let angle = desiredYaw - this.root.rotation.y;
      while (angle > Math.PI) angle -= Math.PI * 2;
      while (angle < -Math.PI) angle += Math.PI * 2;
      this.root.rotation.y += angle * (1 - Math.exp(-10.5 * dt));
    }

    if (controls.attack) this.attack();
    if (controls.jump) this.jump();

    if (!this.grounded) {
      this.verticalVelocity -= 9.8 * dt;
      this.root.position.y += this.verticalVelocity * dt;
      if (this.root.position.y <= 0) this.land();
    }

    if (this.locomotion) this.locomotion.speed = actualSpeed;
    this.mixer.update(dt);
    this.hero.update(dt);
  }

  dispose() {
    this.mixer?.removeEventListener("finished", this._finishedHandler);
    this.mixer?.stopAllAction();
    this.locomotion?.stop?.();
    this.hero?.dispose?.();
    this.scene.remove(this.root);
  }
}
