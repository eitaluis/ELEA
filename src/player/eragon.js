import {analogSprintBlend,CarterGait,decodeCarterGround,fetchCarterGround,stepCarterGround} from "../core/eragon-carter-ground.mjs?v=20261211b";
import {createBlackDragonRiderPose} from "./black-dragon-v6-seat.mjs?v=black-dragon-v6-solo-pilot-v5";
import {advanceStackedVertical} from "../core/stacked-surfaces.js?v=stacked-surfaces-v1-20261202";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import {MOBILE_RESOURCES,uniqueGeometryBytes} from "../core/mobile-render-resources.mjs?v=mobile-renderer-2-residency-20261203";
import {limitModelTextures} from "../core/mobile-memory.mjs?v=mobile-residency-v2";
import {verifyRig} from "../core/rig-compatibility.js?v=eragon-rig-equivalence-v1-20261202";
import {CombatAnimationDriver,loadCombatClips} from "../core/combat-animation.js?v=owner-motions-1";
import {COMBAT_CLIP_URLS,WORK_CLIP_URLS} from "../core/combat-animation-catalog.js?v=reactive-clips-20261201";
import { injuryProfile, InjuryPose } from "../core/injury-feedback.js?v=injury-recovery-20261201";

const ERAGON_MODEL_URL = new URL("../../assets/actors/eragon.glb?v=inheritance-wardrobe-v1", import.meta.url).href;

export class EragonActor {
  constructor(THREE, scene, {lowMemory=false,ownerAnimations=false}={}) {
    this.lowMemory=lowMemory;
    this.ownerAnimations=ownerAnimations===true;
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
    this.velocity = new THREE.Vector3();
    this.model = null;
    this.visualRoot = null;
    this.mixer = null;
    this.clips = [];
    this.actions = new Map();
    this.activeAction = null;
    this.loadPromise = null;
    this.injury=injuryProfile(1);this.injuryPose=null;
    this.carterGround=null;this.carterGait=null;this.carterPackStatus="loading";this.disposed=false;
  }

  async load(onProgress = null) {
    if (this.loadPromise) return this.loadPromise;
    this.loading = true;
    this.loadPromise = (async () => {
      if (typeof onProgress === "function") onProgress("CARREGANDO MODELO 3D DE ERAGON", 0.15);
      const groundPack=fetchCarterGround().catch(error=>({error}));
      const loader = new GLTFLoader();
      let gltf;
      try{gltf=await loader.loadAsync(ERAGON_MODEL_URL);}catch(error){throw Error("Eragon GLB: "+String(error?.message||error),{cause:error});}
      const model = gltf.scene;
      if(this.lowMemory){this.textureBudget=limitModelTextures(model,MOBILE_RESOURCES.actorTexture);this.geometryBudget=uniqueGeometryBytes(model);}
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
      this.injuryPose=new InjuryPose(this.THREE,model);
      this.clips = gltf.animations || [];
      for (const clip of this.clips) this.actions.set(clip.name.toLowerCase(), this.mixer.clipAction(clip));
      this.rigCompatibility=await verifyRig(gltf,"eragon");
      this.combatAnimation=new CombatAnimationDriver(this.THREE,this,model);
      if(this.rigCompatibility.ok){
        const urls=[COMBAT_CLIP_URLS.eragon,WORK_CLIP_URLS.eragon];
        if(this.lowMemory){for(const url of urls)this.combatAnimation.install(await loadCombatClips(this.THREE,url));}
        else this.combatAnimation.install((await Promise.all(urls.map(u=>loadCombatClips(this.THREE,u)))).flat());
      }
      if(this.ownerAnimations&&this.rigCompatibility.ok){
        const clips=await loadCombatClips(this.THREE,new URL("../../assets/animations/owner/eragon.json.gz",import.meta.url),{timeoutMs:5000});
        for(const baked of clips){
          const tracks=baked.tracks.filter(track=>model.getObjectByName(track.name.split(".")[0])?.isBone);
          if(!tracks.length)continue;
          const clip=new this.THREE.AnimationClip(baked.name,baked.duration,tracks);
          if(clip.name.startsWith("owner-ninja-")){
            const action=this.mixer.clipAction(clip);
            if(clip.name==="owner-ninja-land")action.setLoop(this.THREE.LoopOnce,1).clampWhenFinished=true;
            this.actions.set(clip.name,action);
          }
          if(clip.name==="hit")this.combatAnimation.install([clip],true);
          if(clip.name.startsWith("owner-cast-")||clip.name==="owner-ward")(this.ownerCastingClips??=new Map()).set(clip.name,clip);
          if(clip.name==="owner-ward"){
            // Hold the braced end of the approved defensive clip while the existing guard is held.
            const time=clip.duration*.58;
            const tracks=clip.tracks.map(track=>{const q=Array.from(track.createInterpolant().evaluate(time));return new this.THREE.QuaternionKeyframeTrack(track.name,[0,1],[...q,...q]);});
            const guard=new this.THREE.AnimationClip("guard",1,tracks);
            this.combatAnimation.install([guard],true);
          }
        }
      }
      this.blackDragonRiderPose=createBlackDragonRiderPose(this.THREE,this);
      const restGroundHips=model.getObjectByName("Hips")?.position.clone();
      // Request during GLB load and finish initializing before the first
      // movement frame. A bounded fetch failure remains a playable fallback.
      try{
        if(!this.rigCompatibility.ok||!restGroundHips)throw Error("incompatible Eragon skeleton");
        const data=await groundPack;
        if(data.error)throw data.error;
        if(!this.disposed){
          for(const clip of decodeCarterGround(this.THREE,model,data,restGroundHips)){
            const action=this.mixer.clipAction(clip);
            if(clip.name==="carter-jump"||clip.name==="carter-land"){
              action.setLoop(this.THREE.LoopOnce,1);action.clampWhenFinished=true;
            }
            this.actions.set(clip.name,action);
          }
          this.carterGround={air:false,landing:0,name:null};
          this.carterGait=new CarterGait(this.actions);
          this.carterPackStatus="carter-v2";
        }
      }catch(error){
        this.carterPackStatus="native-fallback";
        console.warn("ELEA: movimentos do Carter indisponíveis; usando animações locais",error);
      }
      this._setAnimation(this.carterGait?"carter-idle":"Idle",0);
      this.loaded = true;
      this.loading = false;
      if (typeof onProgress === "function") onProgress("MODELO 3D DE ERAGON PRONTO", 1);
      return {
        height: this.height,
        triangleCount: 56332,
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
    if(!next||next===this.activeAction)return;
    if (this.activeAction) this.activeAction.fadeOut(fadeSeconds);
    next.reset();
    next.enabled = true;
    next.setEffectiveTimeScale(1);
    next.setEffectiveWeight(1);
    next.fadeIn(fadeSeconds);
    next.play();
    this.activeAction = next;
  }

  setHealthRatio(ratio){this.injury=injuryProfile(ratio);}

  setInteractionPose(pose) {
    this.injuryPose?.reset();
    // This export contains Idle/Walk/Run only. Sitting and lying poses remain
    // tracked by the global interaction system but need dedicated clips later.
    this.pose = pose === "sit" ? "sit" : pose === "lieDown" ? "lieDown" : null;
    if(this.pose){this.carterGait?.release(this.activeAction);this._setAnimation("Idle");}
  }

  attack() {
    return false;
  }

  reactToHit() {
    return false;
  }

  jump() {
    if (!this.loaded || !this.grounded || this.interactionLocked || this.injury.dead) return false;
    this.grounded = false;
    this.verticalVelocity = 4.3*this.injury.jump;
    return true;
  }

  setSprintArmed(value) {
    this.sprintArmed = Boolean(value);
  }

  update(deltaSeconds, controls = {}, cameraYaw = 0, groundHeightAt = null, navigation = null) {
    this.navigationHandled=false;
    this.injuryPose?.clear();
    if (!this.loaded || this.interactionLocked) {
      if(this.carterGround){this.carterGround.air=false;this.carterGround.landing=0;}
      this.carterGait?.release(this.activeAction);
      return;
    }
    if(this.injury.dead){controls={axisX:0,axisY:0,sprint:false,jump:false};this.velocity.set(0,0,0);}
    const dt = Math.min(Math.max(deltaSeconds, 0), 0.05);
    const readGroundHeight = () => {
      const height = typeof groundHeightAt === "function"
        ? groundHeightAt(this.root.position.x, this.root.position.z)
        : 0;
      return Number.isFinite(height) ? height : 0;
    };
    const previous={x:this.root.position.x,y:this.root.position.y,z:this.root.position.z};
    if (this.grounded&&!navigation?.active(previous.x,previous.z)) this.root.position.y = readGroundHeight();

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
    const touchSprint=this.carterGait&&this.injury.speed>=.999?analogSprintBlend(controls.touchForward):0;
    const speed=(controls.sprint?this.runSpeed:this.walkSpeed+(this.runSpeed-this.walkSpeed)*touchSprint)*this.injury.speed;
    const blend = 1 - Math.exp(-(moving ? 8.2 : 5.4) * dt);
    this.velocity.x += ((moving ? dirX * speed * magnitude : 0) - this.velocity.x) * blend;
    this.velocity.z += ((moving ? dirZ * speed * magnitude : 0) - this.velocity.z) * blend;
    if (!moving && this.velocity.length() < 0.025) this.velocity.set(0, 0, 0);

    this.root.position.x += this.velocity.x * dt;
    this.root.position.z += this.velocity.z * dt;
    const pos=this.root.position;
    this.navigationHandled=!!navigation&&(navigation.active(previous.x,previous.z)||navigation.active(pos.x,pos.z));
    if(this.navigationHandled){
      navigation.resolveHorizontal(pos,this.height);
      const support=navigation.support(pos.x,pos.z,pos.y,.30),feet=this.grounded&&Number.isFinite(support)&&pos.y-support<=.35?support:pos.y;
      if(!navigation.fits(pos.x,pos.z,feet,this.height)){pos.x=previous.x;pos.z=previous.z;this.velocity.set(0,0,0);}
    }else if(this.grounded)pos.y=readGroundHeight();

    const horizontalSpeed = Math.hypot(this.velocity.x, this.velocity.z);
    if (horizontalSpeed > 0.1) {
      const desiredYaw = Math.atan2(-this.velocity.x, -this.velocity.z);
      let angle = desiredYaw - this.root.rotation.y;
      while (angle > Math.PI) angle -= Math.PI * 2;
      while (angle < -Math.PI) angle += Math.PI * 2;
      this.root.rotation.y += angle * (1 - Math.exp(-10.5 * dt));
    }

    if(this.navigationHandled){
      const next=advanceStackedVertical(navigation,{x:pos.x,y:pos.y,z:pos.z,grounded:this.grounded,velocity:this.verticalVelocity},dt,{jump:!!controls.jump&&!this.injury.dead,jumpSpeed:4.3*this.injury.jump,height:this.height});
      pos.y=next.y;this.grounded=next.grounded;this.verticalVelocity=next.velocity;
    }else{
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
    const armedIdle=this.grounded&&!this.pose&&horizontalSpeed<=.1&&this.combatActor?.equipment?.id==="zarroc"?{key:"armed-idle",serial:"armed-idle",duration:null,loop:true}:null;
    const combatPlaying=this.combatAnimation?.sync(this.combatActor,this.combatTime||0,armedIdle);
    const sprint=!!controls.sprint||touchSprint>.02;
    if(this.carterGround){const previous=this.carterGround;
      this.carterGround=stepCarterGround(previous,{
      grounded:this.grounded,rising:this.verticalVelocity>0,blocked:combatPlaying||!!this.pose||this.injury.dead,
      speed:horizontalSpeed,sprint,dt
      });
      const ground=this.carterGround;
      if(ground.air&&this.actions.has("owner-ninja-air")){
        ground.airTime=(previous.airTime||0)+dt;
        if(ground.airTime>.19)ground.name="owner-ninja-air";
      }
      if(ground.name==="carter-land"&&this.actions.has("owner-ninja-land")){
        if(previous.air)ground.ownerLanding=.56;
        else ground.ownerLanding=Math.max(0,(previous.ownerLanding||0)-dt);
        if(ground.ownerLanding>0)ground.name="owner-ninja-land";
        else ground.landing=0,ground.name=null;
      }
    }
    const name=this.carterGround?.name,oneShot=name==="carter-jump"||name==="carter-land"||name?.startsWith("owner-ninja-");
    if(combatPlaying){
      this.carterGait?.release();
    }else if(this.carterGait&&!this.pose&&!this.injury.dead&&!oneShot){
      this.activeAction=this.carterGait.update(dt,horizontalSpeed,this.height,this.sprintArmed,this.activeAction);
    }else{
      this.carterGait?.release(this.activeAction);
      if(oneShot){
        this._setAnimation(name);
        this.activeAction?.setEffectiveTimeScale(name==="carter-jump"?1.12:name==="owner-ninja-land"?this.activeAction.getClip().duration/.56:1);
      }else{
        this._setAnimation(this.pose||horizontalSpeed<=.1?"Idle":sprint?"Run":"Walk");
        this.activeAction?.setEffectiveTimeScale(horizontalSpeed>.1?this.injury.cadence:1);
      }
    }
    this.mixer?.update(dt);
    if(!combatPlaying&&this.grounded&&!this.pose&&!this.injury.dead)this.injuryPose?.apply(this.injury.bend,dt);else this.injuryPose?.reset();
  }

  dispose() {
    this.disposed=true;
    this.carterGait?.release();
    this.injuryPose?.reset();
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
