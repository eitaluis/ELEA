export class InputController {
  constructor() {
    this.enabled = false;
    this.keys = new Set();
    this.moveX = 0;
    this.moveY = 0;
    this.sprintTouch = false;
    this.jumpPulse = false;
    this.attackPulse = false;
    this.climbTouch=null;this.descendTouch=null;
    this.guardTouch=null;this.guardMouse=false;this.dodgePulse=false;this.recallPulse=false;this.stowPulse=false;
    this.interactPulse = false;this.mountPulse=false;this.fireDragonPulse=this.biteDragonPulse=false;
    this.lookX = 0;
    this.lookY = 0;
    this.touchLookX=0;this.touchLookY=0;
    this.groundLookMode=true;this.lookFinger=null;
    this.mobile = window.matchMedia("(pointer: coarse)").matches || (navigator.maxTouchPoints > 0 && window.matchMedia("(any-hover: none)").matches);
    this.movePointer = null;
    this.lookPointer = null;
    this._bindKeyboard();
    this._bindPointerLock();
    this._bindTouch();
  }

  _bindKeyboard() {
    window.addEventListener("keydown", (event) => {
      if(!this.enabled||document.querySelector("dialog[open]")||event.target?.matches?.("input,select,textarea,[contenteditable=true]"))return;
      if (["Space", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(event.code)) event.preventDefault();
      if (!event.repeat) {
        if (event.code === "Space") this.jumpPulse = true;
        if (event.code === "KeyF") this.attackPulse = true;
        if(event.code==="KeyC")this.dodgePulse=true;
        if(event.code==="KeyQ")this.recallPulse=true;
        if(event.code==="KeyG")this.stowPulse=true;
        if (event.code === "KeyE") this.interactPulse = true;
        if(event.code==="KeyR")this.mountPulse=true;
        if(event.code==="KeyX")this.fireDragonPulse=true;
        if(event.code==="KeyZ")this.biteDragonPulse=true;
      }
      this.keys.add(event.code);
    }, { passive: false });

    window.addEventListener("keyup", (event) => this.keys.delete(event.code));
    window.addEventListener("blur", () => this.reset());
    document.addEventListener("visibilitychange", () => { if (document.hidden) this.reset(); });
  }

  _bindPointerLock() {
    document.addEventListener("mousedown",e=>{if(!this.enabled||!document.pointerLockElement||document.querySelector("dialog[open]"))return;if(e.button===0)this.attackPulse=true;if(e.button===2)this.guardMouse=true;});
    document.addEventListener("mouseup",e=>{if(e.button===2)this.guardMouse=false;});
    document.addEventListener("pointerlockchange",()=>{if(!document.pointerLockElement)this.guardMouse=false;});
    document.addEventListener("mousemove", (event) => {
      if (document.pointerLockElement) {
        this.lookX += event.movementX;
        this.lookY += event.movementY;
      }
    });
  }

  _bindTouch() {
    const pad = document.getElementById("move-pad");
    const thumb = document.getElementById("move-thumb");
    const look = document.getElementById("look-zone");
    const run = document.getElementById("run-hold");
    const jump = document.getElementById("jump-tap");
    const attack = document.getElementById("attack-tap");
    const interact = document.getElementById("interact-tap");

    const updatePad = (event) => {
      if (!pad) return;
      const rect = pad.getBoundingClientRect();
      if (!rect.width) return;
      const dx = event.clientX - (rect.left + rect.width / 2);
      const dy = event.clientY - (rect.top + rect.height / 2);
      const limit = rect.width * 0.34;
      const length = Math.hypot(dx, dy);
      const scale = length > limit ? limit / length : 1;
      const x = dx * scale;
      const y = dy * scale;
      const strength = Math.min(1, length / limit);
      const adjusted = strength <= 0.10 ? 0 : (strength - 0.10) / 0.90;
      this.moveX = length ? dx / length * adjusted : 0;
      this.moveY = length ? dy / length * adjusted : 0;
      if (thumb) thumb.style.transform = "translate(" + x + "px," + y + "px)";
    };

    const resetPad = () => {
      this.movePointer = null;
      this.moveX = 0;
      this.moveY = 0;
      if (thumb) thumb.style.transform = "translate(0,0)";
    };

    pad?.addEventListener("pointerdown", (event) => {
      if (!this.enabled || this.movePointer !== null) return;
      event.preventDefault();
      this.movePointer = event.pointerId;
      pad.setPointerCapture?.(event.pointerId);
      updatePad(event);
    });

    pad?.addEventListener("pointermove", (event) => {
      if (event.pointerId !== this.movePointer) return;
      event.preventDefault();
      updatePad(event);
    });

    ["pointerup", "pointercancel", "lostpointercapture"].forEach((type) => pad?.addEventListener(type, event => { if (event.pointerId === this.movePointer) resetPad(); }));

    // On foot, prefer an independent native touch ID for camera. A secondary
    // touch can lose Pointer Events ownership on mobile while the stick is held.
    // The original Pointer Events path remains entirely intact when mounted.
    const nativeGround=()=>this.mobile&&this.groundLookMode&&
      (typeof window.TouchEvent==="function"||"ontouchstart" in window);
    const inGroundLookHalf=x=>!this.mobile||!this.groundLookMode||x>=window.innerWidth*.5;
    const addGroundTouch=(dx,dy)=>{this.touchLookX+=dx;this.touchLookY+=dy;};
    look?.addEventListener("touchstart",event=>{
      if(!this.enabled||!nativeGround()||this.lookFinger)return;
      for(let i=0;i<event.changedTouches.length;i++){
        const finger=event.changedTouches[i];
        if(!inGroundLookHalf(finger.clientX)||(finger.target&&finger.target!==look&&!look.contains(finger.target)))continue;
        this.lookFinger={id:finger.identifier,x:finger.clientX,y:finger.clientY};
        if(event.cancelable)event.preventDefault();
        break;
      }
    },{passive:false});
    window.addEventListener("touchmove",event=>{
      const active=this.lookFinger;
      if(!this.enabled||!nativeGround()||!active)return;
      for(let i=0;i<event.changedTouches.length;i++){
        const finger=event.changedTouches[i];
        if(finger.identifier!==active.id)continue;
        addGroundTouch(finger.clientX-active.x,finger.clientY-active.y);
        active.x=finger.clientX;active.y=finger.clientY;
        if(event.cancelable)event.preventDefault();
        break;
      }
    },{passive:false});
    const finishTouchLook=event=>{
      if(!this.lookFinger)return;
      for(let i=0;i<event.changedTouches.length;i++){
        const finger=event.changedTouches[i];
        if(finger.identifier===this.lookFinger.id){this.lookFinger=null;break;}
      }
    };
    for(const event of ["touchend","touchcancel"])window.addEventListener(event,finishTouchLook,{passive:true});

    look?.addEventListener("pointerdown", (event) => {
      if (!this.enabled || this.lookPointer !== null ||
          (event.pointerType==="touch"&&nativeGround()) || !inGroundLookHalf(event.clientX)) return;
      event.preventDefault();
      this.lookPointer = event.pointerId;
      this.lastLookX = event.clientX;
      this.lastLookY = event.clientY;
      look.setPointerCapture?.(event.pointerId);
    });

    look?.addEventListener("pointermove", (event) => {
      if (event.pointerId !== this.lookPointer) return;
      event.preventDefault();
      const dx=event.clientX-this.lastLookX,dy=event.clientY-this.lastLookY;
      if(this.mobile&&this.groundLookMode&&event.pointerType==="touch")addGroundTouch(dx,dy);
      else {this.lookX+=dx;this.lookY+=dy;}
      this.lastLookX = event.clientX;
      this.lastLookY = event.clientY;
    });

    ["pointerup", "pointercancel", "lostpointercapture"].forEach((type) => look?.addEventListener(type, event => { if (event.pointerId === this.lookPointer) this.lookPointer = null; }));

    run?.addEventListener("click", () => {
      if (!this.enabled) return;
      this.sprintTouch = !this.sprintTouch;
      run.classList.toggle("active", this.sprintTouch);
      run.setAttribute("aria-pressed", String(this.sprintTouch));
    });

    const pulse = (button, type) => {
      button?.addEventListener("pointerdown", (event) => {
        if (!this.enabled || button.hidden) return;
        event.preventDefault();
        if (type === "jump"){this.jumpPulse=true;this.climbTouch=event.pointerId;}
        if (type === "attack"){this.attackPulse=true;this.descendTouch=event.pointerId;}
        if(type==="dodge")this.dodgePulse=true;
        if(type==="recall")this.recallPulse=true;
        if(type==="stow")this.stowPulse=true;
        if (type === "interact") this.interactPulse = true;
        if(type==="mount")this.mountPulse=true;
        if(type==="dragon-fire")this.fireDragonPulse=true;
        if(type==="dragon-bite")this.biteDragonPulse=true;
        button.classList.add("active");
        button.setPointerCapture?.(event.pointerId);
      });
      ["pointerup", "pointercancel", "lostpointercapture"].forEach((eventType) => {
        button?.addEventListener(eventType, event => {if(type==="jump"&&this.climbTouch===event.pointerId)this.climbTouch=null;if(type==="attack"&&this.descendTouch===event.pointerId)this.descendTouch=null;button.classList.remove("active");});
      });
    };

    pulse(jump, "jump");
    pulse(attack, "attack");
    pulse(interact, "interact");
    pulse(document.getElementById("mount-tap"),"mount");
    pulse(document.getElementById("drogon-fire-tap"),"dragon-fire");
    pulse(document.getElementById("drogon-bite-tap"),"dragon-bite");
    pulse(document.getElementById("dodge-tap"),"dodge");
    pulse(document.getElementById("recall-tap"),"recall");
    pulse(document.getElementById("stow-tap"),"stow");
    const guard=document.getElementById("guard-hold");
    guard?.addEventListener("pointerdown",e=>{if(!this.enabled||guard.hidden||this.guardTouch!==null)return;e.preventDefault();this.guardTouch=e.pointerId;guard.setPointerCapture?.(e.pointerId);guard.classList.add("active");guard.setAttribute("aria-pressed","true");});
    for(const type of ["pointerup","pointercancel","lostpointercapture"])guard?.addEventListener(type,e=>{if(this.guardTouch!==e.pointerId)return;this.guardTouch=null;guard.classList.remove("active");guard.setAttribute("aria-pressed","false");});
  }

  reset() {
    this.keys.clear();this.climbTouch=this.descendTouch=null;
    this.moveX = this.moveY = this.lookX = this.lookY = 0;
    this.sprintTouch = this.jumpPulse = this.attackPulse = this.interactPulse = false;
    this.guardTouch=null;this.guardMouse=this.dodgePulse=this.recallPulse=this.stowPulse=this.mountPulse=this.fireDragonPulse=this.biteDragonPulse=false;
    document.getElementById("guard-hold")?.setAttribute("aria-pressed","false");
    this.movePointer = this.lookPointer = null;
    this.lookFinger=null;this.touchLookX=this.touchLookY=0;
    const thumb = document.getElementById("move-thumb");
    if (thumb) thumb.style.transform = "translate(0,0)";
    document.getElementById("run-hold")?.setAttribute("aria-pressed", "false");
    document.querySelectorAll(".touch-actions button.active").forEach(button => button.classList.remove("active"));
  }

  setInteractionAvailable(available) {
    const button = document.getElementById("interact-tap");
    if (button) button.hidden = !available;
  }

  requestPointerLock(canvas) {
    if (!this.mobile && canvas?.requestPointerLock) canvas.requestPointerLock();
  }

  setGroundLookMode(ground) {
    if(this.groundLookMode===ground)return;
    this.groundLookMode=ground;
    // A drag from the other mode never steers the new owner. This does not
    // reset the joystick or change either mounted/ground movement authority.
    this.lookFinger=null;this.lookPointer=null;
    this.lookX=this.lookY=this.touchLookX=this.touchLookY=0;
  }

  consumeGroundLook() {
    const mouse=this.consumeLook();
    const gesture={yaw:-(mouse.x*.0026+this.touchLookX*.006),
      pitch:mouse.y*.0021+this.touchLookY*.004};
    this.touchLookX=this.touchLookY=0;
    return gesture;
  }

  consumeLook() {
    const look = { x: this.lookX, y: this.lookY };
    this.lookX = 0;
    this.lookY = 0;
    return look;
  }

  getState() {
    if (!this.enabled) {
      this.jumpPulse = false;
      this.attackPulse = false;
      this.interactPulse = false;
      this.guardTouch=null;this.guardMouse=this.dodgePulse=this.recallPulse=this.stowPulse=this.mountPulse=this.fireDragonPulse=this.biteDragonPulse=false;
      return {
        forward: false, backward: false, left: false, right: false,
        axisX: 0, axisY: 0, sprint: false, jump: false, attack: false, interact: false,guard:false,dodge:false,recall:false,stow:false,mount:false
      };
    }

    const down = (...codes) => codes.some((code) => this.keys.has(code));
    const keyY = Number(down("KeyW", "ArrowUp")) - Number(down("KeyS", "ArrowDown"));
    const keyX = Number(down("KeyD", "ArrowRight")) - Number(down("KeyA", "ArrowLeft"));
    const axisY = Math.max(-1, Math.min(1, keyY - this.moveY));
    const axisX = Math.max(-1, Math.min(1, keyX + this.moveX));

    const state = {
      forward: axisY > 0.08,
      backward: axisY < -0.08,
      left: axisX < -0.08,
      right: axisX > 0.08,
      axisX,
      axisY,
      touchForward:Math.max(0,-this.moveY),
      sprint: down("ShiftLeft", "ShiftRight") || this.sprintTouch,
      jump: this.jumpPulse,
      attack: this.attackPulse,
      climbHeld:down("Space")||this.climbTouch!==null,
      descendHeld:down("KeyF")||this.descendTouch!==null,
      guard:down("KeyB")||this.guardMouse||this.guardTouch!==null,dodge:this.dodgePulse,recall:this.recallPulse,stow:this.stowPulse,
      interact: this.interactPulse,mount:this.mountPulse,dragonFire:this.fireDragonPulse,dragonBite:this.biteDragonPulse
    };

    this.jumpPulse = false;
    this.attackPulse = false;
    this.interactPulse = false;
    this.dodgePulse=this.recallPulse=this.stowPulse=this.mountPulse=this.fireDragonPulse=this.biteDragonPulse=false;
    return state;
  }
}
