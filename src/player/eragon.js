import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { CombatAnimationDriver, loadCombatClips } from "../core/combat-animation.js?v=reactive-animations-20261201i";
import { COMBAT_CLIP_URLS } from "../core/combat-animation-catalog.js?v=reactive-animations-20261201i";
import { loadEragonLocomotion, locomotionState } from "../core/eragon-locomotion.js?v=carter-locomotion-20261201a";

const ERAGON_MODEL_URL = new URL("../../assets/actors/eragon.glb", import.meta.url).href;

export class EragonActor {
  constructor(THREE, scene) {
    this.THREE = THREE;
    this.scene = scene;
    this.root = new THREE.Group();
    this.root.name = "Eragon · Ara GLB candidate";
    this.root.position.set(0, 0, 43);
    this.scene.add(this.root);

    this.loaded = false;
    this.loading = false;
    this.interactionLocked = false;
    this.pose = null;
    this.height = 1.71;
    this.walkSpeed = 1.5;
    this.runSpeed = 3.7;
    this.sprintArmed = false;
    this.grounded = true;
    this.verticalVelocity = 0;
    this.airTime=0;this.landTime=0;this.locomotionSource="embedded";
    this.velocity = new THREE.Vector3();
    this.model = null;
    this.visualRoot = null;
    this.mixer = null;
    this.clips = [];
    this.actions = new Map();
    this.activeAction = null;
    this.loadPromise = null;
    this.combatAnimation = null;
    this.combatActor = null;
    this.combatTime = 0;
  }

  async load(onProgress = null) {
    if (this.loadPromise) return this.loadPromise;
    this.loading = true;
    this.loadPromise = (async () => {
      if (typeof onProgress === "function") onProgress("CARREGANDO MODELO 3D DE ERAGON", 0.15);
      const loader = new GLTFLoader();
      const gltf = await loader.loadAsync(ERAGON_MODEL_URL);
      const model = gltf.scene;
      model.name = "Eragon_Carvahall_period";
      model.updateMatrixWorld(true);

      const bounds = new this.THREE.Box3().setFromObject(model);
      const size = bounds.getSize(new this.THREE.Vector3());
      const center = bounds.getCenter(new this.THREE.Vector3());
      if (!Number.isFinite(size.y) || size.y < 1.2) {
        throw new Error("O GLB de Eragon foi carregado, mas sua altura é inválida.");
      }

      // Ara exports face local +Z; ELEA's actor controller faces local -Z.
      // Keep locomotion in the shared root and rotate only the visual model.
      model.position.set(-center.x, -bounds.min.y, -center.z);
      model.traverse((object) => {
        if (!object.isMesh) return;
        object.castShadow = true;
        object.receiveShadow = true;
        // Verified in the current Eragon GLB: these primitives are weighted only to WeaponR.
        const embeddedKnife=new Set(["Blade steel","Gunmetal","Polymer"]);
        const mats=Array.isArray(object.material)?object.material:[object.material];
        if(mats.length&&mats.every(mat=>embeddedKnife.has(mat?.name)))object.visible=false;
        if (object.material) {
          const materials = Array.isArray(object.material) ? object.material : [object.material];
          for (const material of materials) material.needsUpdate = true;
        }
      });

      const visualRoot = new this.THREE.Group();
      visualRoot.name = "Eragon · visual facing correction";
      visualRoot.rotation.y = Math.PI;
      visualRoot.add(model);
      this.root.add(visualRoot);

      this.model = model;
      this.visualRoot = visualRoot;
      this.height = size.y;
      this.mixer = new this.THREE.AnimationMixer(model);
      this.clips = gltf.animations || [];
      const locomotion=await loadEragonLocomotion(this.THREE,model);
      if(locomotion.length){this.clips=[...this.clips,...locomotion];this.locomotionSource="carter-quaternius";}
      for (const clip of this.clips) this.actions.set(clip.name.toLowerCase(), this.mixer.clipAction(clip));
      this.combatAnimation = new CombatAnimationDriver(this.THREE,this,model);
      this.combatAnimation.install(await loadCombatClips(this.THREE,COMBAT_CLIP_URLS.eragon));
      this._setAnimation("Idle", 0);
      this.loaded = true;
      this.loading = false;
      if (typeof onProgress === "function") onProgress("MODELO 3D DE ERAGON PRONTO", 1);
      return {
        height: this.height,
        triangleCount: 42948,
        status: "integrated-candidate-model",
        finalAsset: false,
        visualApproval: false,
        animations: this.clips.map((clip) => clip.name)
      };
    })().catch((error) => {
      this.loading = false;
      this.loadPromise = null;
      throw error;
    });
    return this.loadPromise;
  }

  _setAnimation(name, fadeSeconds = 0.18) {
    if (!this.mixer) return;
    const next = this.actions.get(String(name || "").toLowerCase());
    if (!next || next === this.activeAction) return;
    if (this.activeAction) this.activeAction.fadeOut(fadeSeconds);
    next.reset();
    next.enabled = true;
    const key=String(name||"").toLowerCase();
    const once=key==="carterjump"||key==="carterland";
    next.setLoop(once?this.THREE.LoopOnce:this.THREE.LoopRepeat,once?1:Infinity);
    next.clampWhenFinished=once;
    next.setEffectiveTimeScale(key==="carterjump"?next.getClip().duration/.34:key==="carterland"?next.getClip().duration/.38:1);
    next.setEffectiveWeight(1);
    next.fadeIn(fadeSeconds);
    next.play();
    this.activeAction = next;
  }

  setInteractionPose(pose) {
    // This export contains Idle/Walk/Run only. Sitting and lying poses remain
    // tracked by the global interaction system but need dedicated clips later.
    this.pose = pose === "sit" ? "sit" : pose === "lieDown" ? "lieDown" : null;
    if (this.pose) this._setAnimation("Idle");
  }

  attack() {
    return false;
  }

  reactToHit() {
    return false;
  }

  jump() {
    if (!this.loaded || !this.grounded || this.interactionLocked) return false;
    this.grounded = false;
    this.airTime=0;this.landTime=0;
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
    this.landTime=Math.max(0,this.landTime-dt);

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
      this.airTime+=dt;
      this.verticalVelocity -= 9.8 * dt;
      this.root.position.y += this.verticalVelocity * dt;
      const groundY = readGroundHeight();
      if (this.root.position.y <= groundY) {
        this.root.position.y = groundY;
        this.verticalVelocity = 0;
        this.grounded = true;
        this.landTime=.38;
      }
    }

    if(this.combatAnimation?.sync(this.combatActor,this.combatTime)){
      // Combat driver takes precedence over locomotion.
    }else{
      const state=locomotionState({grounded:this.grounded,airTime:this.airTime,landTime:this.landTime,speed:horizontalSpeed,sprint:controls.sprint,pose:this.pose});
      const fallback=this.pose||horizontalSpeed<=.1?"Idle":controls.sprint?"Run":"Walk";
      this._setAnimation(this.actions.has(state.toLowerCase())?state:fallback, (state==="CarterJump"||state==="CarterLand")?.08:.15);
    }
    this.mixer?.update(dt);
  }

  dispose() {
    this.scene.remove(this.root);
    this.mixer?.stopAllAction();
    this.root.traverse((object) => {
      if (!object.isMesh) return;
      object.geometry?.dispose();
      const materials = Array.isArray(object.material) ? object.material : [object.material];
      for (const material of materials) {
        if (!material) continue;
        for (const value of Object.values(material)) {
          if (value?.isTexture) value.dispose();
        }
        material.dispose();
      }
    });
    this.actions.clear();
    this.clips.length = 0;
    this.model = null;
    this.visualRoot = null;
  }
}
