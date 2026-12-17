import {canLoadEncounter} from "./encounter-motion.mjs?v=west-private-v1";
import {compileEncounterPath,renderEncounterSnapshot} from "./encounter-behavior.mjs?v=west-behavior-v2";
import {withResourceDeadline} from "../core/optional-resource-deadline.mjs?v=mobile-npc-entry-v15-20261210";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import {MOBILE_RESOURCES} from "../core/mobile-render-resources.mjs?v=mobile-renderer-2-residency-20261203";
import {limitModelTextures,nearbySpecies,distantResidentSpecies} from "../core/mobile-memory.mjs?v=mobile-residency-v3";
import {verifyRig} from "../core/rig-compatibility.js?v=eragon-rig-equivalence-v1-20261202";
import {CombatAnimationDriver,loadCombatClips} from "../core/combat-animation.js?v=owner-motions-1";
import {COMBAT_CLIP_URLS,WORK_CLIP_URLS} from "../core/combat-animation-catalog.js?v=reactive-clips-20261201";
import { clone as cloneSkinnedModel } from "three/addons/utils/SkeletonUtils.js";
import { FAUNA_PROFILES, makeLife, harm, consume, injurySpeed, assessFear } from "./survival.js?v=birds-v1";
import { loadFaunaModel } from "./fauna-models.js?v=birds-v1";
import { tickBird } from "./bird-flight.js?v=birds-v1";
import { ObjectReservations } from "./object-actions.mjs?v=transport-pilot-v1";
import { createTransportSession } from "./transport-runtime.mjs?v=transport-basket-contact-v2";
import {releaseStation,restoreStationPose,tickStation} from "./station-runtime.mjs?v=bellows-pilot1-fire-contact-pilot1";
import {tickNpcFire,cancelNpcFire} from "./fire-runtime.mjs?v=fire-contact-pilot1";
const TRANSPORT_MODELS={workerMale:"npc-worker-male",adultFemale:"npc-villager-female",elderFemale:"npc-healer-elder",youngFemale:"npc-young-villager"};

const MODEL_URLS = {
  workerMale: new URL("../../assets/actors/npc-worker-male.glb?v=wardrobe-male-v3-20261201", import.meta.url).href,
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
    this.modelUrls=options.modelUrls||MODEL_URLS;
    this.regionalVisuals=options.modelUrls!=null;
    this.prepareAmbientClips=options.prepareAmbientClips;this.prepareAmbientVisual=options.prepareAmbientVisual;
    this.population = population || { actors: [] };
    this.ownerCounter=options.ownerCounter===true;
    this.lowMemory = options.lowMemory === true;
    this.onVisualProgress=options.onVisualProgress||(()=>{});this.humanClipStatus={};
    this.mobileFaunaLoaded=new Set();this.mobileFaunaFailed=new Set();this.mobileVisualBusy=false;this.mobileVisualClock=0;this.mobileStreaming=false;this.textureBudgets={};this.mobileEvictions=0;
    this.colliders = options.colliders || [];
    this.getActionObjects = options.getActionObjects || (()=>[]);
    this.objectReservations = new ObjectReservations();
    this.transportStats={loaded:0,completed:0,cancelled:0,errors:{}};
    this.heightAt = options.heightAt || (() => 0);
    this.visibleDistance = options.visibleDistance || 165;
    this.simulationDistance = options.simulationDistance || 112;
    this.root = new THREE.Group();
    this.root.name = "ELEA · shared autonomous NPCs";
    parent.add(this.root);
    this.disposed = false;
    this.farClock = 0;
    this.modelLibrary = new Map();this.rigCompatibility=new Map();this.combatClips=new Map();
    this.labelResources = [];
    this.faunaAbort = new AbortController();
    this.faunaErrors = {};
    this.birdDetailErrors = {};
    this.faunaLoaded = 0;
    this.foodConsumed = 0;
    this.faunaWalkable = this.population.faunaWalkable || (() => true);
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
    this.deferResidentModels = this.lowMemory && options.deferResidentModels === true;
    this.residentModels = this.deferResidentModels ? "pending" : "loading";
    this.residentPromise = null;
    this.ready = this.deferResidentModels ? Promise.resolve() : this.startResidentVisuals();
  }

  startResidentVisuals(origin) {
    if(this.residentPromise||this.disposed)return this.residentPromise;
    this.residentModels="loading";
    this.residentPromise=this._loadVisuals(origin).then(result=>{
      if(!this.disposed)this.residentModels=result.errors.length?"partial":"ready";
      return result;
    },error=>{
      if(!this.disposed)this.residentModels="failed";
      throw error;
    });
    return this.residentPromise;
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

    const animal = definition.kind === "animal",encounter=definition.kind==="encounter";
    group.visible = !animal&&!encounter;
    const label = animal||encounter ? null : this._label(definition);
    if (label) group.add(label);
    this.root.add(group);

    return {
      definition,
      animal,
      encounter,
      life: makeLife(definition),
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
      visible: !animal&&!encounter,
      mixer: null,
      clips: [],
      actions: new Map(),
      activeAction: null
    };
  }

  async _loadBatch(items,job){
    if(!this.lowMemory)return Promise.all(items.map(job));
    const results=[];
    for(const item of items){if(this.disposed)break;results.push(await job(item));await new Promise(resolve=>setTimeout(resolve,0));}
    return results;
  }

  startDeferredVisuals(){
    if(!this.deferredLoader||this.disposed)return;
    const loader=this.deferredLoader;this.deferredLoader=null;
    if(!this.lowMemory){this.faunaReady=this._loadFauna(loader);this.transportReady=this._loadTransportClips(loader);return;}
    this.mobileLoader=loader;
    this.mobileStreaming=true;
    this.mobileVisualBusy=true;
    this.transportReady=(async()=>{await this._loadHumanActionClips();if(!this.disposed)await this._loadTransportClips(loader);})().catch(error=>{this.transportStats.errors.mobile=String(error?.message||error);}).finally(()=>{this.mobileVisualBusy=false;});
    // The fauna loader is driven by proximity during gameplay, not by startup.
  }

  async _loadHumanActionClips(){
    for(const [key,rig] of this.rigCompatibility){
      if(this.disposed)break;
      if(!rig.ok)continue;
      this.humanClipStatus[key]="loading";
      try{
        const clips=(await this._loadBatch([COMBAT_CLIP_URLS[key],WORK_CLIP_URLS[key]],u=>loadCombatClips(this.T,u,{timeoutMs:12000}))).flat();
        if(this.disposed)break;
        this.combatClips.set(key,clips);
        for(const actor of this.actors)if(!actor.animal&&!actor.encounter&&actor.group.userData.modelKey===key)actor.combatAnimation?.install(clips);
        this.humanClipStatus[key]=clips.length?"installed":"unavailable";
      }catch(e){this.humanClipStatus[key]="unavailable: "+String(e.message||e);}
      await new Promise(resolve=>setTimeout(resolve,180));
    }
  }

  async _loadVisuals(origin) {
    const loader = new GLTFLoader();
    const entries = Object.entries(this.modelUrls),errors=[];
    const residents=this.actors.filter(a=>!a.animal&&!a.encounter);
    if(this.deferResidentModels&&origin){
      const localOrigin=this.root.worldToLocal(origin.clone());
      const distanceByKey=new Map();
      for(const actor of residents){
        const key=this.modelUrls[actor.definition.visualKey]?actor.definition.visualKey:"workerMale";
        const d=actor.group.position.distanceToSquared(localOrigin);
        distanceByKey.set(key,Math.min(distanceByKey.get(key)??Infinity,d));
      }
      entries.sort(([a],[b])=>(distanceByKey.get(a)??Infinity)-(distanceByKey.get(b)??Infinity));
    }
    const attach=(actor,key)=>{
      this.onVisualProgress(actor.definition.id,"attach");
      this._attachVisual(actor,key,this.modelLibrary.get(key));
    };
    const loaded = await this._loadBatch(entries,async ([key, url]) => {
      this.onVisualProgress(key,"model");
      let gltf;
      try{gltf=await withResourceDeadline(()=>loader.loadAsync(url),{ms:25000,label:"NPC "+key,onLate:v=>this._disposeModel(v)});}
      catch(error){
        if(!this.deferResidentModels&&!this.regionalVisuals)throw error;
        errors.push({key,message:String(error.message||error)});
        this.onVisualProgress(key,"unavailable");
        return null;
      }
      this.onVisualProgress(key,"rig");
      if(this.disposed){this._disposeModel(gltf);return key;}
      if(this.lowMemory)this.textureBudgets[key]=limitModelTextures(gltf.scene,MOBILE_RESOURCES.actorTexture);
      const rig=this.regionalVisuals?{ok:false,reason:"regional ambient rig with bundled clips"}:await verifyRig(gltf,key);
      if(this.disposed){this._disposeModel(gltf);return key;}
      this.rigCompatibility.set(key,rig);
      // Retain only the shared visual/animations; GLTFParser caches hold the original GLB buffers.
      this.modelLibrary.set(key,{scene:gltf.scene,animations:this.prepareAmbientClips?.(this.T,gltf)||gltf.animations});
      if(rig.ok&&!this.lowMemory){this.onVisualProgress(key,"action-clips");this.combatClips.set(key,(await this._loadBatch([COMBAT_CLIP_URLS[key],WORK_CLIP_URLS[key]],u=>loadCombatClips(this.T,u,{timeoutMs:12000}))).flat());}
      if(rig.ok&&this.lowMemory)this.humanClipStatus[key]="deferred";
      if(this.deferResidentModels)for(const actor of residents){
        const visualKey=this.modelUrls[actor.definition.visualKey]?actor.definition.visualKey:"workerMale";
        if(visualKey===key)attach(actor,key);
      }
      return key;
    });

    if(this.disposed)return {loadedVariants:[],actorCount:0,errors};
    for (const actor of residents) {
      if(this.deferResidentModels&&actor.visual)continue;
      const key = this.modelLibrary.has(actor.definition.visualKey)
        ? actor.definition.visualKey
        : "workerMale";
      const source = this.modelLibrary.get(key);
      if(source)attach(actor,key);
    }
    this.stats.status = "integrated-candidate-models-not-visually-approved";
    this.stats.modelsIntegrated = errors.length===0;
    this.stats.visualApproval = false;
    this.deferredLoader=loader;
    return { loadedVariants: loaded.filter(Boolean), actorCount: this.actors.length, errors };
  }

  async _loadTransportClips(loader){
    const keys=[...new Set(this.actors.filter(a=>!a.animal&&a.definition.transportTask).map(a=>a.group.userData.modelKey))];
    await this._loadBatch(keys,async key=>{
      try{
        const file=TRANSPORT_MODELS[key];if(!file)throw Error("No transport library");
        const gltf=await loader.loadAsync(new URL("../../assets/animations/npc-transport/"+file+".glb?v=transport-pilot-v1",import.meta.url).href);
        if(this.disposed){this._disposeModel(gltf);return;}
        for(const actor of this.actors.filter(a=>!a.animal&&a.group.userData.modelKey===key&&a.definition.transportTask)){
          for(const clip of gltf.animations){const name=clip.name.toLowerCase();if(!actor.actions.has(name))actor.actions.set(name,actor.mixer.clipAction(clip));}
          actor.transportClipsReady=true;
        }
        this.transportStats.loaded++;
        // The transport GLB is a clip carrier, not a second resident character.
        this._disposeModel(gltf);
      }catch(err){this.transportStats.errors[key]=String(err?.message||err);}
    });
  }

  _cancelTransport(actor,reason){
    if(!actor.transport)return;
    actor.transport.cancel(reason);actor.transport=null;actor.transportRetry=8;this.transportStats.cancelled++;
  }

  _tickTransport(actor,dt){
    const task=actor.definition.transportTask;if(!task||!actor.transportClipsReady)return false;
    actor.transportRetry=Math.max(0,(actor.transportRetry??0)-dt);
    if(!actor.transport&&actor.transportRetry<=0){
      const record=this.getActionObjects().find(r=>r.id===task.objectId);
      if(record)actor.transport=createTransportSession(this,actor,record,task,cloneSkinnedModel);
      else actor.transportDiagnostic={reason:'waiting-for-object',objectId:task.objectId};
      if(!actor.transport){actor.transportRetry=record?2:.3;return false;}
    }
    if(!actor.transport)return false;
    const session=actor.transport,state=session.tick(dt);
    if(state==="done"||state==="cancelled"){
      if(state==="done")this.transportStats.completed++;else{this.transportStats.cancelled++;this.transportStats.errors[actor.definition.id]=session.action.reason;}
      actor.transport=null;actor.transportRetry=task.cooldown||8;
    }
    return true;
  }

  async _loadFauna(loader,onlySpecies=null) {
    const species = onlySpecies||[...new Set(this.actors.filter(a=>a.animal).map(a=>a.definition.species))];
    await this._loadBatch(species,async sp => {
      try {
        const model = await loadFaunaModel(loader, sp, this.faunaAbort.signal);
        if (this.disposed) { this._disposeModel(model); return; }
        const key = "animal:"+sp;
        if(this.lowMemory)this.textureBudgets[key]=limitModelTextures(model.scene,MOBILE_RESOURCES.actorTexture);
        this.modelLibrary.set(key,{scene:model.scene,animations:model.animations});
        for(const actor of this.actors.filter(a=>a.definition.species===sp && a.animal&&!a.life.consumed)){
          this._attachVisual(actor,key,model);this.faunaLoaded++;
          if(actor.definition.bird)actor.birdDetail="low";
          if(actor.life.dead&&(!actor.definition.bird||actor.flightState?.mode==="dead"||actor.group.position.y<=this.heightAt(actor.group.position.x,actor.group.position.z)+.15))this._deathPose(actor);
        }
        if(this.lowMemory)this.mobileFaunaLoaded.add(sp);
        // Mobile uses the approved low-detail bird LOD; no species or behaviour removed.
        if(!this.lowMemory&&this.actors.some(a=>a.definition.bird&&a.definition.species===sp)){
          try {
            const high=await loadFaunaModel(loader,sp,this.faunaAbort.signal,"high");
            if(this.disposed){this._disposeModel(high);return;}
            this.modelLibrary.set(key+":high",{scene:high.scene,animations:high.animations});
          }catch(e){if(!this.disposed)this.birdDetailErrors[sp]=String(e?.message||e);}
        }
      }catch(e){if(!this.disposed){this.faunaErrors[sp]=String(e?.message||e);if(this.lowMemory)this.mobileFaunaFailed.add(sp);}}
    });
  }

  _evictMobileSpecies(species){
    const key="animal:"+species,model=this.modelLibrary.get(key);
    if(!model)return;
    for(const actor of this.actors){
      if(!actor.animal||actor.definition.species!==species||!actor.visual)continue;
      actor.mixer?.stopAllAction();if(actor.mixer)actor.mixer.uncacheRoot(actor.mixer.getRoot());
      const skeletons=new Set();actor.visual.traverse(o=>{if(o.isSkinnedMesh&&o.skeleton)skeletons.add(o.skeleton);});
      skeletons.forEach(skeleton=>skeleton.dispose());
      actor.group.remove(actor.visual);
      actor.visual=null;actor.mixer=null;actor.actions=new Map();actor.clips=[];actor.activeAction=null;
      actor.deathPosed=false;actor.visible=false;actor.group.visible=false;actor.birdDetail=null;
      actor.group.userData.visualStatus="streamed-out";
      this.faunaLoaded=Math.max(0,this.faunaLoaded-1);
    }
    this._disposeModel(model);this.modelLibrary.delete(key);
    this.mobileFaunaLoaded.delete(species);delete this.textureBudgets[key];this.mobileEvictions++;
  }

  _streamMobileFauna(dt,points){
    if(!this.mobileStreaming||this.mobileVisualBusy||this.disposed)return;
    this.mobileVisualClock+=dt;
    if(this.mobileVisualClock<.5)return;
    this.mobileVisualClock=0;
    for(const species of distantResidentSpecies(this.actors,points,this.visibleDistance+140,this.mobileFaunaLoaded))this._evictMobileSpecies(species);
    const [species]=nearbySpecies(this.actors,points,this.visibleDistance+60,this.mobileFaunaLoaded,this.mobileFaunaFailed);
    if(!species)return;
    this.mobileVisualBusy=true;
    this.faunaReady=this._loadFauna(this.mobileLoader,[species]).finally(()=>{this.mobileVisualBusy=false;});
  }

  _attachVisual(actor,key,source) {
      const visual = cloneSkinnedModel(source.scene);
      visual.name = "NPC model · " + key;
      this.prepareAmbientVisual?.(visual,actor.definition,this.labelResources);
      visual.updateMatrixWorld(true);

      const bounds = new this.T.Box3().setFromObject(visual);
      const size = bounds.getSize(new this.T.Vector3());
      const center = bounds.getCenter(new this.T.Vector3());
      if (!Number.isFinite(size.y) || size.y < (actor.encounter ? .001 : actor.definition.bird ? 0.035 : actor.animal ? 0.15 : 1.2)) {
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
      facing.rotation.y = actor.definition.facingYaw??Math.PI;
      if(Number.isFinite(actor.definition.heightM))facing.scale.setScalar(actor.definition.heightM/size.y);
      facing.add(visual);
      actor.group.add(facing);
      actor.visual = facing;
      actor.group.userData.visualStatus = "integrated-candidate-model";
      actor.group.userData.modelKey = key;

      if (actor.label) actor.label.position.y = Math.max(1.9, (actor.definition.heightM||size.y) + 0.28);
      actor.mixer = new this.T.AnimationMixer(visual);
      actor.clips = source.animations || [];
      for (const clip of actor.clips) {
        actor.actions.set(clip.name.toLowerCase(), actor.mixer.clipAction(clip));
      }
      if(actor.encounter||actor.definition.clipMap){for(const [alias,name] of Object.entries(actor.definition.clipMap||{})){const action=actor.actions.get(String(name).toLowerCase());if(action)actor.actions.set(alias.toLowerCase(),action);}}
      if(!actor.animal&&!actor.encounter){actor.combatAnimation=new CombatAnimationDriver(this.T,actor,visual);actor.combatAnimation.install(this.combatClips.get(key)||[]);}
      this._setAnimation(actor, "Idle", 0);
  }

  setEncounterClock(ms,records){
    if(Number.isFinite(ms)){this.encounterClock={ms,at:performance.now(),records:new Map((Array.isArray(records)?records:[]).filter(r=>typeof r?.id==="string").map(r=>[r.id,r]))};}
  }
  addEncounterActors(definitions,models){
    if(this.disposed||!this.encounterClock?.records?.size)return 0;
    this.removeEncounterActors();
    for(const [key,source] of models){
      this.modelLibrary.set(key,{scene:source.scene,animations:source.animations});
    }
    for(const def of definitions){
      if(!canLoadEncounter(def)||!models.has(def.visualKey)||this.actors.some(a=>a.definition.id===def.id))continue;
      const path=compileEncounterPath(def);if(!path||!this.encounterClock.records.has(def.id))continue;
      const actor=this._createActor(def,this.actors.length);actor.encounterPath=path;
      try{this._attachVisual(actor,def.visualKey,models.get(def.visualKey));this.actors.push(actor);}
      catch(e){actor.mixer?.stopAllAction();this.root.remove(actor.group);console.warn("Encounter attach failed",def.id,e);}
    }
    this.stats.total=this.actors.length;return this.actors.filter(a=>a.encounter).length;
  }
  removeEncounterActors(){
    for(const actor of this.actors.filter(a=>a.encounter)){actor.mixer?.stopAllAction();this.root.remove(actor.group);}
    this.actors=this.actors.filter(a=>!a.encounter);
    for(const [key,model] of this.modelLibrary){if(key.startsWith("encounter:")){this._disposeModel(model);this.modelLibrary.delete(key);}}
    this.stats.total=this.actors.length;
  }
  _tickEncounter(actor,dt,playerPos){
    const clock=this.encounterClock,record=clock?.records?.get(actor.definition.id);
    if(!record||!actor.visual){actor.visible=false;actor.group.visible=false;return false;}
    const age=Math.max(0,(performance.now()-clock.at)/1000);
    if(age>3){actor.visible=false;actor.group.visible=false;actor.encounterDistance=undefined;return false;}
    const p=renderEncounterSnapshot(actor.encounterPath,record,age,actor.encounterDistance,dt);
    if(!p){actor.visible=false;actor.group.visible=false;return false;}
    actor.encounterDistance=p.distance;
    actor.group.position.set(p.x,this.heightAt(p.x,p.z)+.04+p.height,p.z);
    const dist=playerPos?actor.group.position.distanceTo(playerPos):Infinity;
    actor.group.visible=actor.visible=dist<=75;
    actor.state=p.mode;actor.moving=p.moving;
    const turn=Math.atan2(Math.sin(p.yaw-actor.group.rotation.y),Math.cos(p.yaw-actor.group.rotation.y));
    actor.group.rotation.y+=turn*(1-Math.exp(-12*dt));
    if(actor.visible){
      this._setAnimation(actor,p.moving?"Walk":"Idle");
      actor.activeAction?.setEffectiveTimeScale(p.moving?Math.max(.65,Math.min(1.65,p.speed/(actor.definition.speed||.8))):1);
      actor.mixer?.update(dt);
    }
    return actor.visible;
  }
  _birdLOD(actor,distance) {
    if(!actor.definition.bird||actor.life.dead||!actor.visual)return;
    const key="animal:"+actor.definition.species;
    const near=actor.definition.species==="songbird"?6:actor.definition.groundBird?12:18;
    const wanted=distance<(actor.birdDetail==="high"?near*1.25:near)?"high":"low";
    if(wanted===actor.birdDetail)return;
    const source=this.modelLibrary.get(wanted==="high"?key+":high":key);
    if(!source)return;
    const old={visual:actor.visual,mixer:actor.mixer,actions:actor.actions,clips:actor.clips,activeAction:actor.activeAction};
    const clip=old.activeAction?.getClip()?.name||"Idle",time=old.activeAction?.time||0;
    actor.birdVariants??={};
    actor.birdVariants[actor.birdDetail]=old;
    actor.group.remove(old.visual);old.mixer?.stopAllAction();
    const cached=actor.birdVariants[wanted];
    if(cached){Object.assign(actor,cached);actor.group.add(cached.visual);actor.activeAction=null;}
    else {actor.actions=new Map();actor.activeAction=null;this._attachVisual(actor,key,source);}
    actor.birdDetail=wanted;
    if(actor.activeAction){actor.activeAction.stop();actor.activeAction=null;}
    this._setAnimation(actor,clip,0);
    if(actor.activeAction){const duration=actor.activeAction.getClip().duration;actor.activeAction.time=duration>0?time%duration:0;actor.mixer.update(0);}
  }

  _setAnimation(actor, name, fadeSeconds = 0.16) {
    const clip = String(name || "").toLowerCase();
    const next = actor.actions.get(clip) || (clip==="run"?actor.actions.get("gallop")||actor.actions.get("walk"):clip==="graze"?actor.actions.get("idle"):null);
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
    if(actor.animal){const t=actor.definition.territory;if(t&&Math.hypot(x-t.x,z-t.z)>t.radius)return true;if(!this.faunaWalkable(x,z,r))return true;}
    for (const box of this.colliders) {
      if (box?.active === false) continue;
      if (x > box.minX - r && x < box.maxX + r && z > box.minZ - r && z < box.maxZ + r) return true;
    }
    for (const other of this.actors) {
      if (other === actor || !other.visible || other.life.dead || ((actor.definition.bird||other.definition.bird)&&Math.abs(actor.group.position.y-other.group.position.y)>1.8)) continue;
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
    const sideX = -dz / step * actor.speed * injurySpeed(actor.life) * dt * 0.65;
    const sideZ = dx / step * actor.speed * injurySpeed(actor.life) * dt * 0.65;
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

  _clearPath(a,b) {
    const dx=b.x-a.x,dz=b.z-a.z;
    for(const q of this.colliders){
      if(q?.active===false)continue;
      let lo=0,hi=1,blocked=true;
      for(const [start,delta,min,max] of [[a.x,dx,q.minX,q.maxX],[a.z,dz,q.minZ,q.maxZ]]){
        if(!Number.isFinite(min)||!Number.isFinite(max)){blocked=false;break;}
        if(Math.abs(delta)<1e-8){if(start<min||start>max){blocked=false;break;}continue;}
        let t1=(min-start)/delta,t2=(max-start)/delta;if(t1>t2)[t1,t2]=[t2,t1];
        lo=Math.max(lo,t1);hi=Math.min(hi,t2);if(lo>hi){blocked=false;break;}
      }
      if(blocked&&hi>=0&&lo<=1)return false;
    }
    return true;
  }

  _deathPose(actor) {
    if(!actor.visual||actor.deathPosed)return;
    actor.deathPosed=true;
    actor.mixer?.stopAllAction();
    // Temporary non-graphic corpse pose; not a final death animation.
    actor.visual.rotation.z=Math.PI/2;
    actor.group.updateWorldMatrix(true,true);
    const box=new this.T.Box3().setFromObject(actor.visual);
    const origin=actor.group.getWorldPosition(new this.T.Vector3());
    if(Number.isFinite(box.min.y))actor.visual.position.y+=(origin.y-box.min.y)/actor.group.scale.y;
    if(actor.label)actor.label.visible=false;
  }

  damage(id,amount,source=null,sourcePosition=null) {
    const actor=this.actors.find(a=>a.definition.id===id);
    if(!actor||actor.encounter)return 0;
    const dealt=harm(actor.life,amount,source);
    if(dealt>0&&sourcePosition){
      const p=this.root.worldToLocal(new this.T.Vector3(sourcePosition.x,sourcePosition.y,sourcePosition.z));
      actor.life.threat={x:p.x,z:p.z};
    }
    if(actor.life.dead){this._cancelTransport(actor,"death");actor.state="dead";actor.moving=false;if(!actor.definition.bird||actor.group.position.y<=this.heightAt(actor.group.position.x,actor.group.position.z)+.15)this._deathPose(actor);}
    return dealt;
  }

  melee(attacker,amount=30) {
    if(!attacker?.root)return null;
    const world=attacker.root.getWorldPosition(new this.T.Vector3());
    const p=this.root.worldToLocal(world.clone());
    const yaw=attacker.root.rotation.y,fx=-Math.sin(yaw),fz=-Math.cos(yaw);
    const candidates=this.actors.filter(a=>{
      if(a.encounter||a.life.dead||!a.visual||!a.visible)return false;
      const q=a.group.position,dx=q.x-p.x,dz=q.z-p.z,d=Math.hypot(dx,dz);
      return d>0.05&&d<1.65+a.radius&&Math.abs(q.y-p.y)<1.3&&(dx*fx+dz*fz)/d>.55&&this._clearPath(p,q);
    }).sort((a,b)=>a.group.position.distanceToSquared(p)-b.group.position.distanceToSquared(p));
    const actor=candidates[0];if(!actor)return null;
    const dealt=this.damage(actor.definition.id,amount,"eragon",world);
    return dealt?{id:actor.definition.id,dead:actor.life.dead,dealt}:null;
  }

  feedingTargets(dragonProvider,onFeed) {
    return this.actors.filter(a=>a.animal).map(a=>({
      id:"feed-"+a.definition.id,action:"saphira.feed",label:"Alimentar Saphira",shortLabel:"ALIMENTAR",maxDistance:2.5,
      anchor:a.group,isAvailable:()=>a.life.dead&&!a.life.consumed&&!!this._nearFood(a.definition.id,dragonProvider()),
      perform:()=>onFeed(a.definition.id)
    }));
  }

  _nearFood(id,dragon) {
    if(!dragon?.root)return null;
    const p=this.root.worldToLocal(dragon.root.getWorldPosition(new this.T.Vector3()));
    const possible=this.actors.filter(a=>a.animal&&a.visual&&!a.life.consumed&&a.life.dead&&a.state!=="fall"&&(!a.definition.bird||a.group.position.y<=this.heightAt(a.group.position.x,a.group.position.z)+.2)&&(!id||a.definition.id===id)&&a.group.position.distanceTo(p)<3.2&&this._clearPath(p,a.group.position));
    possible.sort((a,b)=>a.group.position.distanceToSquared(p)-b.group.position.distanceToSquared(p));
    return possible[0]||null;
  }

  feed(dragon,id=null) {
    const actor=this._nearFood(id,dragon);
    if(!actor||!consume(actor.life))return null;
    actor.group.visible=false;actor.visible=false;actor.state="consumed";
    const nutrition=FAUNA_PROFILES[actor.definition.species]?.nutrition||0;
    this.foodConsumed+=nutrition;
    return {id:actor.definition.id,nutrition};
  }

  bite(dragon) {
    if(!dragon?.root)return 0;
    const p=this.root.worldToLocal(dragon.root.getWorldPosition(new this.T.Vector3()));
    const prey=this.actors.filter(a=>a.animal&&a.visual&&!a.life.dead&&a.group.position.distanceTo(p)<3.2&&this._clearPath(p,a.group.position)).sort((a,b)=>a.group.position.distanceToSquared(p)-b.group.position.distanceToSquared(p))[0];
    if(!prey)return 0;
    const world=dragon.root.getWorldPosition(new this.T.Vector3());
    return this.damage(prey.definition.id,55,"saphira",world);
  }

  _face(actor,dx,dz,dt) {
    if(Math.hypot(dx,dz)<1e-6)return;
    const yaw=Math.atan2(-dx,-dz);
    let delta=yaw-actor.group.rotation.y;
    while(delta>Math.PI)delta-=Math.PI*2;
    while(delta< -Math.PI)delta+=Math.PI*2;
    actor.group.rotation.y+=delta*(1-Math.exp(-8*dt));
  }

  _perceive(actor,dt,threats) {
    const life=actor.life,p=actor.group.position,profile=FAUNA_PROFILES[actor.definition.species];
    if(!profile&&!life.threat)return "calm";
    let stimulus=0,nearest=null;
    if(profile){
      for(const t of threats){
        const dist=p.distanceTo(t.position);
        const radius=(t.dragon?profile.dragon:profile.alert)*(t.fast?1.28:1);
        if(dist>=radius)continue;
        let intensity=dist<(t.dragon?profile.dragon*.6:profile.panic)?1:.22+.48*(1-dist/radius);
        if(!this._clearPath(p,t.position))intensity*=dist<5?.55:.12;
        if(intensity>stimulus){stimulus=intensity;nearest=t.position;}
      }
    }
    let herdFear=0;
    // Relay direct perception only; relayed fear cannot perpetuate itself indefinitely.
    if(actor.animal&&actor.definition.herd)for(const other of this.actors){
      if(other===actor||other.life.dead||!other.visual||other.definition.herd!==actor.definition.herd||p.distanceToSquared(other.group.position)>225)continue;
      if((other.directStimulus||0)>herdFear){herdFear=other.directStimulus;if(!nearest&&other.life.threat)life.threat=other.life.threat;}
    }
    actor.directStimulus=stimulus;
    if(nearest)life.threat={x:nearest.x,z:nearest.z};
    const state=assessFear(life,dt,stimulus,herdFear);
    if(state==="calm")life.threat=null;
    return state;
  }

  _fearTick(actor,dt,threats,perceived=null) {
    const life=actor.life,p=actor.group.position;
    const state=perceived??this._perceive(actor,dt,threats);
    if(state==="calm")return false;
    const threat=life.threat;
    if(!threat)return false;
    let dx=p.x-threat.x,dz=p.z-threat.z,dist=Math.hypot(dx,dz);
    if(dist<.01){dx=Math.cos(actor.phase);dz=Math.sin(actor.phase);dist=1;}
    actor.moving=false;
    if(state==="flee"){
      const angle=Math.atan2(dz,dx),speed=(actor.definition.fleeSpeed||3.2)*injurySpeed(life);
      for(const turn of [0,.45,-.45,.9,-.9,1.35,-1.35,Math.PI]){
        const x=Math.cos(angle+turn),z=Math.sin(angle+turn),step=speed*dt;
        if(this._blocked(actor,p.x+x*step,p.z+z*step))continue;
        p.x+=x*step;p.z+=z*step;this._face(actor,x,z,dt);actor.moving=true;break;
      }
      actor.state=actor.moving?"flee":"alert";
    }else{actor.state="alert";this._face(actor,-dx,-dz,dt);}
    this._setAnimation(actor,actor.moving?"Run":"Idle");
    actor.mixer?.update(dt);p.y=this.heightAt(p.x,p.z)+.04;
    return true;
  }

  _next(actor) {
    actor.routeIndex = (actor.routeIndex + 1) % actor.route.length;
    const node = actor.route[actor.routeIndex];
    actor.state = node.mode || "idle";
    actor.dwell = Math.max(0.5, node.dwell || 6);
  }

  async playCounterGive(player){
    if(!this.ownerCounter)return false;
    const actor=this.actors.find(a=>a.definition.id==="sloan"),T=this.T;
    if(!actor?.visual||!actor.combatAnimation||actor.group.userData.modelKey!=="workerMale")return false;
    const eligible=()=>{
      const p=actor.group.getWorldPosition(new T.Vector3());
      return !actor.life.dead&&!actor.life.threat&&!actor.moving&&!actor.counterGesture&&actor.group.visible&&Math.abs(player.y-p.y)<1.3&&player.distanceTo(p)<2.7;
    };
    if(!eligible())return false;
    const clips=await(this.counterPack??=loadCombatClips(T,new URL("../../assets/animations/owner/sloan.json.gz",import.meta.url),{timeoutMs:5000}));
    if(!eligible()||!actor.combatAnimation.install(clips).includes("owner-counter-give"))return false;
    actor.counterGesture={point:player.clone(),left:clips[0].duration};
    return true;
  }

  _tickActor(actor, dt, threats=[],combat=null,night=false) {
    restoreStationPose(actor);actor.fireWork?.restorePose();
    let perceived=null;
    if(actor.definition.bird){perceived=actor.life.dead?"dead":this._perceive(actor,dt,threats);if(tickBird(this,actor,dt,perceived,night))return;}
    const ca=combat?.actors.get(actor.definition.id);
    if(actor.life.dead){
      actor.counterGesture=null;
      releaseStation(actor,"death");cancelNpcFire(actor,"death");
      if(!actor.deathPosed&&ca?.mode==="dead"&&actor.combatAnimation?.sync(ca,combat.time)){actor.mixer?.update(dt);if(actor.label)actor.label.visible=false;}
      else if(!actor.deathPosed&&actor.combatAnimation?.active?.getClip().name!=="death")this._deathPose(actor);
      return;
    }
    const intent=ca&&!actor.animal?combat.npcIntent(ca.id):null;
    if(intent){
      actor.counterGesture=null;
      releaseStation(actor,"combat");cancelNpcFire(actor,"combat");this._cancelTransport(actor,"combat");actor.state=intent.mode;actor.moving=false;
      const p=actor.group.position;
      if(intent.speed&&Number.isFinite(intent.dx)&&Number.isFinite(intent.dz)){
        const x=p.x+intent.dx*intent.speed*dt,z=p.z+intent.dz*intent.speed*dt;
        if(combat.moveClear(ca,x,z)&&!this._blocked(actor,x,z)){p.x=x;p.z=z;p.y=this.heightAt(x,z)+.04;actor.moving=true;this._face(actor,intent.dx,intent.dz,dt);}
      }
      if(!actor.combatAnimation?.sync(ca,combat.time))this._setAnimation(actor,actor.moving?"Run":"Idle");actor.mixer?.update(dt);return;
    }
    const gesture=actor.counterGesture;
    if(gesture){
      gesture.left-=dt;
      if(gesture.left>0&&!actor.life.threat&&actor.combatAnimation.sync(null,0,{key:"owner-counter-give",serial:gesture})){
        const p=actor.group.getWorldPosition(new this.T.Vector3());
        this._face(actor,gesture.point.x-p.x,gesture.point.z-p.z,dt);
        actor.mixer?.update(dt);return;
      }
      actor.counterGesture=null;
    }
    const currentAction=actor.combatAnimation?.active?.getClip().name;
    if(currentAction&&(!["work-harvest","work-plant"].includes(currentAction)||actor.life.threat||actor.definition.transportTask||!ca))actor.combatAnimation.sync(null,0);
    if(this._fearTick(actor,dt,threats,perceived)){releaseStation(actor,'fear');cancelNpcFire(actor,'fear');this._cancelTransport(actor,'fear');return;}
    if(actor.visual&&!actor.animal&&tickNpcFire(this,actor,dt,night))return;
    if(!actor.animal&&this._tickTransport(actor,dt))return;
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
      const amount = Math.min(distance, actor.speed * injurySpeed(actor.life) * dt);
      const vx = dx / distance;
      const vz = dz / distance;
      const moved = this._move(actor, vx * amount, vz * amount, dt);
      actor.moving = moved;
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

    const task=ca&&!actor.moving&&actor.route[actor.routeIndex]===node&&node.mode==="work"&&["work-harvest","work-plant"].includes(node.activity)&&!ca.equipment&&actor.combatAnimation?.clips.has(node.activity)?{key:node.activity,serial:"route:"+actor.routeIndex+":"+node.activity,duration:null,loop:true}:null;
    if(!actor.combatAnimation?.sync(ca,combat?.time||0,task))this._setAnimation(actor, actor.moving ? "Walk" : actor.state==="graze"?"Graze":actor.state==="peck"?"Peck":actor.actions.has(String(actor.state).toLowerCase())?actor.state:"Idle");
    actor.mixer?.update(dt);
    p.y = this.heightAt(p.x, p.z) + (node.terrain === true ? 0.04 : 0.14);
    const atStation=!actor.animal&&!actor.moving&&actor.route[actor.routeIndex]===node&&node.station&&Math.abs(Math.atan2(Math.sin(actor.group.rotation.y-(node.yaw||0)),Math.cos(actor.group.rotation.y-(node.yaw||0))))<.08;
    if(atStation&&actor.visual){const record=this.getActionObjects().find(o=>o.id===node.station);tickStation(this.T,actor,record,dt);}
    else releaseStation(actor,'route');
  }

  // Visibility only: no animation, task cancellation or simulation during pre-entry.
  prepareEntryVisibility(playerRoot){
    if(!playerRoot)return 0;
    const p=this.root.worldToLocal(playerRoot.getWorldPosition(new this.T.Vector3()));let count=0;
    for(const a of this.actors){a.group.visible=!!a.visual&&!a.life.consumed&&!a.encounter&&a.group.position.distanceTo(p)<=this.visibleDistance;if(a.group.visible)count++;}
    return count;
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

    const threats=[];
    if(playerPos)threats.push({position:playerPos,fast:(context.player?.velocity?.length?.()||0)>3});
    if(context.saphira?.root){
      const position=this.root.worldToLocal(context.saphira.root.getWorldPosition(new this.T.Vector3()));
      threats.push({position,dragon:true});
    }
    if(this.lowMemory)this._streamMobileFauna(dt,threats.map(t=>t.position));
    let visible = 0;
    let moving = 0;
    let blocked = 0;
    for (const actor of this.actors) {
      if(actor.encounter){if(this._tickEncounter(actor,dt,playerPos)){visible++;if(actor.moving)moving++;}continue;}
      const distance = playerPos ? actor.group.position.distanceTo(playerPos) : 0;
      actor.visible = !!actor.visual && !actor.life.consumed && distance <= this.visibleDistance;
      if(!actor.visible)actor.directStimulus=0;
      actor.group.visible = actor.visible;
      const residentPending=this.deferResidentModels&&!actor.animal&&!actor.visual&&!actor.life.consumed&&distance<=this.visibleDistance;
      if (!actor.visible&&!residentPending){releaseStation(actor,'out-of-range');cancelNpcFire(actor,'out-of-range');this._cancelTransport(actor,'out-of-range');continue;}
      this._birdLOD(actor,distance);
      if(actor.visible)visible++;
      if (actor.blockedTime > 0) blocked++;
      if (distance <= this.simulationDistance || this.farClock >= 0.16) {
        this._tickActor(actor, distance > this.simulationDistance ? Math.min(this.farClock, 0.16) : dt, threats,context.combat||null,context.night===true);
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
      memory:{residentModels:this.residentModels,humanActionClips:{...this.humanClipStatus},lowMemory:this.lowMemory,textureBudgets:{...this.textureBudgets},residentModels:this.modelLibrary.size,evictedSpecies:this.mobileEvictions,streaming:this.mobileStreaming,busy:this.mobileVisualBusy,loadedSpecies:[...this.mobileFaunaLoaded],failedSpecies:[...this.mobileFaunaFailed]},
      transport:{...this.transportStats,errors:{...this.transportStats.errors}},
      fauna:{total:this.actors.filter(a=>a.animal).length,loaded:this.faunaLoaded,errors:{...this.faunaErrors},foodConsumed:this.foodConsumed},
      birds:{total:this.actors.filter(a=>a.definition.bird).length,loaded:this.actors.filter(a=>a.definition.bird&&a.visual).length,airborne:this.actors.filter(a=>a.definition.bird&&a.flightState&&["takeoff","flight","return","land","fall"].includes(a.flightState.mode)).length,detailErrors:{...this.birdDetailErrors}},
      actors: this.actors.map((actor) => ({
        id: actor.definition.id,
        name: actor.definition.displayName || actor.definition.id,
        visualKey: actor.group.userData.modelKey || actor.definition.visualKey || "workerMale",
        state: actor.state,
        activeClip:actor.activeAction?.getClip()?.name||null,
        actionAnimation:actor.combatAnimation?.snapshot().playing||null,
        kind:actor.encounter?"encounter":actor.animal?"animal":"human", species:actor.definition.species||null,
        health:actor.life.health,maxHealth:actor.life.maxHealth,fear:actor.life.fear,dead:actor.life.dead,consumed:actor.life.consumed,
        visible: actor.visible,
        bird:actor.definition.bird===true,flight:actor.flightState?.mode||null,detail:actor.birdDetail||null,
        station:actor.route.some(n=>n.station)?actor.stationDiagnostic||null:null,
        fire:actor.definition.fireTask?actor.fireDiagnostic||null:null,
        transport:actor.definition.transportTask?{clipsReady:!!actor.transportClipsReady,retry:actor.transportRetry??null,diagnostic:actor.transportDiagnostic||null,session:actor.transport?.action.state||null}:null,
        position: [actor.group.position.x, actor.group.position.y, actor.group.position.z]
      }))
    };
  }

  _disposeModel(gltf){
    const geometries=new Set(),materials=new Set(),textures=new Set();
    gltf.scene.traverse(o=>{if(!o.isMesh)return;if(o.geometry)geometries.add(o.geometry);for(const m of Array.isArray(o.material)?o.material:[o.material]){if(!m)continue;materials.add(m);for(const v of Object.values(m))if(v?.isTexture)textures.add(v);}});
    textures.forEach(t=>t.dispose());materials.forEach(m=>m.dispose());geometries.forEach(g=>g.dispose());
  }

  dispose() {
    if (this.disposed) return;
    this.disposed = true;
    this.faunaAbort.abort();
    for (const actor of this.actors){releaseStation(actor,'dispose');cancelNpcFire(actor,'dispose');this._cancelTransport(actor,'dispose');actor.mixer?.stopAllAction();for(const v of Object.values(actor.birdVariants||{}))v.mixer?.stopAllAction();}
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
