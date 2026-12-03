function readPosition(target, scratch = { x: 0, y: 0, z: 0 }) {
  let source = target?.getPosition?.() ?? target?.position ?? target?.object3D ?? target?.anchor;
  if (typeof source === "function") source = source();
  if (source?.getWorldPosition || source?.matrixWorld) {
    source.updateWorldMatrix?.(true, false);
    const elements = source.matrixWorld?.elements;
    if (elements && elements.length >= 16) {
      return { x: elements[12], y: elements[13], z: elements[14] };
    }
    if (source.position && Number.isFinite(source.position.x) && Number.isFinite(source.position.z)) {
      return { x: source.position.x, y: Number(source.position.y) || 0, z: source.position.z };
    }
  }
  if (Array.isArray(source)) { if(source.length<3||!source.slice(0,3).every(Number.isFinite))return null; return {x:source[0],y:source[1],z:source[2]}; }
  if (source && Number.isFinite(source.x) && Number.isFinite(source.z)) {
    return { x: source.x, y: Number(source.y) || 0, z: source.z };
  }
  return null;
}

function invokeLocal(target, context) {
  if (typeof target.perform === "function") return target.perform(context);
  if (typeof target.onInteract === "function") return target.onInteract(context);
  return false;
}

function delegated(actionName) {
  return (target, context) => {
    const action = context.playerActions?.[actionName];
    if (typeof action === "function") {
      const result = action(target, context);
      if (result !== false && result !== undefined) return result;
    }
    return invokeLocal(target, context);
  };
}

export class InteractionSystem {
  constructor({ promptElement = null, onAvailabilityChange = null, defaultDistance = 2.4 } = {}) {
    this.promptElement = promptElement;
    this.onAvailabilityChange = onAvailabilityChange;
    this.defaultDistance = Math.max(0.1, defaultDistance);
    this.entries = new Map();
    this.sources = new Map();
    this.actions = new Map();
    this.currentTarget = null;
    this.available = false;
    this.poseState = null;
    this.poseExitTarget = {
      id: "__elea-pose-exit",
      label: "Levantar",
      shortLabel: "LEVANTAR",
      prompt: "Levantar · E",
      action: "__pose-exit"
    };

    this.registerAction("door.toggle", (target, context) => {
      const nextOpen = !Boolean(target.isOpen);
      let result;
      if (typeof target.setOpen === "function") result = target.setOpen(nextOpen, context);
      else if (typeof target.toggle === "function") result = target.toggle(context);
      else return invokeLocal(target, context);
      if (result === false) return false;
      target.isOpen = nextOpen;
      return result === undefined ? true : result;
    });
    this.registerAction("door.open", (target, context) => {
      if (typeof target.setOpen === "function") {
        const result = target.setOpen(true, context);
        if (result === false) return false;
        target.isOpen = true;
        return true;
      }
      return invokeLocal(target, context);
    });
    this.registerAction("door.close", (target, context) => {
      if (typeof target.setOpen === "function") {
        const result = target.setOpen(false, context);
        if (result === false) return false;
        target.isOpen = false;
        return true;
      }
      return invokeLocal(target, context);
    });

    this.registerAction("sit", (target, context) => this._enterPose(target, "sit", context));
    this.registerAction("lie-down", (target, context) => this._enterPose(target, "lieDown", context));
    for (const name of ["mount", "dismount", "inspect", "talk", "take", "use"]) {
      this.registerAction(name, delegated(name));
    }
  }

  registerAction(name, handler) {
    if (!name || typeof handler !== "function") throw new TypeError("Ação de interação inválida.");
    this.actions.set(String(name), handler);
    return () => this.actions.delete(String(name));
  }


  _enterPose(target, pose, context = {}) {
    const actor = context.actor;
    const position = readPosition(target);
    if (!actor?.root || !position || this.poseState) return false;

    const anchor = target.anchor || target.object3D || null;
    this.poseState = {
      actor,
      position: actor.root.position.clone(),
      yaw: actor.root.rotation.y,
      pose: actor.pose || null,
      targetId: target.id
    };

    actor.velocity?.set?.(0, 0, 0);
    // Approach anchors are not seat/mattress anchors. Only use an elevated pose anchor with an actual supported clip.
    const hasPoseAnchor=target.posePosition!==undefined;
    const posePosition=hasPoseAnchor&&actor.supportsInteractionPose?.(pose)===true?readPosition({position:target.posePosition}):null;
    if(posePosition&&[posePosition.x,posePosition.y,posePosition.z].every(Number.isFinite))actor.root.position.set(posePosition.x,posePosition.y,posePosition.z);
    else if(!hasPoseAnchor)actor.root.position.set(position.x,position.y||0,position.z);
    if (Number.isFinite(anchor?.rotation?.y)) actor.root.rotation.y = anchor.rotation.y;
    else if (Number.isFinite(target.yaw)) actor.root.rotation.y = target.yaw;
    actor.setInteractionPose?.(pose);
    actor.interactionLocked = true;
    this._setCurrent(this.poseExitTarget);
    return true;
  }

  _exitPose() {
    if (!this.poseState) return false;
    const { actor, position, yaw, pose } = this.poseState;
    actor.root.position.copy(position);
    actor.root.rotation.y = yaw;
    actor.setInteractionPose?.(pose);
    actor.interactionLocked = false;
    actor.velocity?.set?.(0, 0, 0);
    this.poseState = null;
    this._setCurrent(null);
    return true;
  }

  registerTarget(target, sourceId = "global") {
    if (!target || !target.id || !target.action) {
      throw new TypeError("Todo interactable precisa de id e action.");
    }
    const source = String(sourceId || "global");
    const key = source + "::" + String(target.id);
    this.entries.set(key, { target, sourceId: source });
    if (!this.sources.has(source)) this.sources.set(source, new Set());
    this.sources.get(source).add(key);
    return () => this.unregisterTarget(target.id, source);
  }

  registerMany(targets = [], sourceId = "global") {
    return (Array.isArray(targets) ? targets : []).map((target) => this.registerTarget(target, sourceId));
  }

  replaceSource(sourceId, targets = []) {
    const source = String(sourceId || "global");
    const previous = this.sources.get(source);
    if (previous) {
      for (const key of previous) this.entries.delete(key);
      this.sources.delete(source);
    }
    this.registerMany(targets, source);
    this._setCurrent(null);
  }

  unregisterTarget(id, sourceId = "global") {
    const source = String(sourceId || "global");
    const key = source + "::" + String(id);
    const removed = this.entries.delete(key);
    const sourceEntries = this.sources.get(source);
    sourceEntries?.delete(key);
    if (sourceEntries && sourceEntries.size === 0) this.sources.delete(source);
    if (this.currentTarget?.id === id) this._setCurrent(null);
    return removed;
  }

  unregisterSource(sourceId) {
    const source = String(sourceId || "global");
    const previous = this.sources.get(source);
    if (!previous) return false;
    for (const key of previous) this.entries.delete(key);
    this.sources.delete(source);
    this._setCurrent(null);
    return true;
  }

  _setCurrent(target) {
    const changed = this.currentTarget?.id !== target?.id || this.currentTarget !== target;
    this.currentTarget = target || null;
    const available = Boolean(target);
    const availabilityChanged = this.available !== available;
    if (availabilityChanged) {
      this.available = available;
      this.onAvailabilityChange?.(available, this.currentTarget);
    } else if (changed && available) {
      this.onAvailabilityChange?.(true, target);
    }
    if (this.promptElement) {
      this.promptElement.textContent = target
        ? (typeof target.prompt === "function" ? target.prompt() : target.prompt || ((target.label || "Interagir") + " · E"))
        : "";
      if (document.body.classList.contains("input-mobile")) this.promptElement.textContent = this.promptElement.textContent.replace(/\s*[·•–-]\s*E\s*$/i, "");
      this.promptElement.classList.toggle("visible", available);
    }
  }

  // One guard for selection and activation: no stale disabled, distant or occluded target.
  targetDistance(target,playerPosition,context={}){
    if(!target||target.enabled===false||!playerPosition||![playerPosition.x,playerPosition.y,playerPosition.z].every(Number.isFinite))return null;
    const targetContext={...context,playerPosition,target};
    if(typeof target.isAvailable==="function"&&!target.isAvailable(targetContext))return null;
    const position=readPosition(target);
    if(!position||![position.x,position.y,position.z].every(Number.isFinite))return null;
    if(typeof context.canReach==="function"&&!context.canReach(target,position))return null;
    const distance=Math.hypot(position.x-playerPosition.x,position.y-playerPosition.y,position.z-playerPosition.z);
    const limit=Number.isFinite(target.maxDistance)?target.maxDistance:this.defaultDistance;
    return distance<=limit?distance:null;
  }

  validateCurrent(context={}){
    if(this.poseState)return this.poseExitTarget;
    const target=this.currentTarget,position=context.actor?.root?.position??context.playerPosition??context.position;
    if(!target||this.targetDistance(target,position,context)===null){this._setCurrent(null);return null;}
    return target;
  }

  update(playerPosition, context = {}) {
    if (this.poseState) {
      this._setCurrent(this.poseExitTarget);
      return this.poseExitTarget;
    }
    if (!playerPosition || !Number.isFinite(playerPosition.x) || !Number.isFinite(playerPosition.z)) {
      this._setCurrent(null);
      return null;
    }
    const candidates = [];
    for (const entry of this.entries.values()) {
      const target = entry.target;
      const distance=this.targetDistance(target,playerPosition,context);
      if(distance===null)continue;
      candidates.push({ target, distance, priority: Number(target.priority) || 0 });
    }
    candidates.sort((a, b) => b.priority - a.priority || a.distance - b.distance);
    this._setCurrent(candidates[0]?.target || null);
    return this.currentTarget;
  }

  activate(context = {}) {
    if (this.poseState) return this._exitPose();
    const target = this.validateCurrent(context);
    if (!target) return false;
    const action = this.actions.get(target.action);
    const actionContext = { ...context, target, interaction: target.action };
    const result = action ? action(target, actionContext) : invokeLocal(target, actionContext);
    if (result && typeof result.then === "function") {
      result.catch((error) => console.error("Falha na interação " + target.id + ":", error));
    }
    if(target.enabled===false&&!this.poseState)this._setCurrent(null);
    return result === undefined ? true : result;
  }

  getCurrentTarget() {
    return this.currentTarget;
  }

  dispose() {
    this._exitPose();
    this.entries.clear();
    this.sources.clear();
    this.actions.clear();
    this._setCurrent(null);
  }
}
