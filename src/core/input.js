export class InputController {
  constructor() {
    this.enabled = false;
    this.keys = new Set();
    this.moveX = 0;
    this.moveY = 0;
    this.sprintTouch = false;
    this.guardTouch = false;
    this.guardMouse = false;
    this.jumpPulse = false;
    this.attackPulse = false;
    this.recallPulse = false;
    this.dodgePulse = false;
    this.dropPulse = false;
    this.interactPulse = false;
    this.lookX = 0;
    this.lookY = 0;
    this.mobile = window.matchMedia("(hover: none) and (pointer: coarse)").matches || navigator.maxTouchPoints > 0;
    this.movePointer = null;
    this.lookPointer = null;
    this._bindKeyboard();
    this._bindPointerLock();
    this._bindTouch();
  }

  _bindKeyboard() {
    window.addEventListener("keydown", (event) => {
      if (["Space", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(event.code)) event.preventDefault();
      if (!event.repeat) {
        if (event.code === "Space") this.jumpPulse = true;
        if (event.code === "KeyF") this.attackPulse = true;
        if (event.code === "KeyQ") this.recallPulse = true;
        if (event.code === "KeyC") this.dodgePulse = true;
        if (event.code === "KeyG") this.dropPulse = true;
        if (event.code === "KeyE") this.interactPulse = true;
      }
      this.keys.add(event.code);
    }, { passive: false });

    window.addEventListener("keyup", (event) => this.keys.delete(event.code));
    window.addEventListener("blur", () => {
      this.keys.clear();
      this.sprintTouch = false;
      this.guardTouch = false;
      this.guardMouse = false;
      this.moveX = 0;
      this.moveY = 0;
      this.jumpPulse = false;
      this.attackPulse = false;
      this.recallPulse = false;
    this.dodgePulse = false;
    this.dropPulse = false;
      this.interactPulse = false;
    });
  }

  _bindPointerLock() {
    document.addEventListener("mousedown", event=>{
      if(!this.enabled||!document.pointerLockElement)return;
      if(event.button===0)this.attackPulse=true;
      if(event.button===2)this.guardMouse=true;
    });
    document.addEventListener("mouseup", event=>{if(event.button===2)this.guardMouse=false;});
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
    const recall = document.getElementById("recall-tap");
    const dodge = document.getElementById("dodge-tap");
    const drop = document.getElementById("drop-tap");
    const guard = document.getElementById("guard-hold");
    guard?.addEventListener("pointerdown",event=>{event.preventDefault();this.guardTouch=true;guard.setPointerCapture?.(event.pointerId);guard.classList.add("active");});
    for(const type of ["pointerup","pointercancel","lostpointercapture"])guard?.addEventListener(type,()=>{this.guardTouch=false;guard.classList.remove("active");});
    const interact = document.getElementById("interact-tap");

    const updatePad = (event) => {
      if (!pad) return;
      const rect = pad.getBoundingClientRect();
      const dx = event.clientX - (rect.left + rect.width / 2);
      const dy = event.clientY - (rect.top + rect.height / 2);
      const limit = rect.width * 0.34;
      const length = Math.hypot(dx, dy);
      const scale = length > limit ? limit / length : 1;
      const x = dx * scale;
      const y = dy * scale;
      this.moveX = x / limit;
      this.moveY = y / limit;
      if (thumb) thumb.style.transform = "translate(" + x + "px," + y + "px)";
    };

    const resetPad = () => {
      this.movePointer = null;
      this.moveX = 0;
      this.moveY = 0;
      if (thumb) thumb.style.transform = "translate(0,0)";
    };

    pad?.addEventListener("pointerdown", (event) => {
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

    ["pointerup", "pointercancel", "lostpointercapture"].forEach((type) => pad?.addEventListener(type, resetPad));

    look?.addEventListener("pointerdown", (event) => {
      if (!this.enabled) return;
      event.preventDefault();
      this.lookPointer = event.pointerId;
      this.lastLookX = event.clientX;
      this.lastLookY = event.clientY;
      look.setPointerCapture?.(event.pointerId);
    });

    look?.addEventListener("pointermove", (event) => {
      if (event.pointerId !== this.lookPointer) return;
      event.preventDefault();
      this.lookX += event.clientX - this.lastLookX;
      this.lookY += event.clientY - this.lastLookY;
      this.lastLookX = event.clientX;
      this.lastLookY = event.clientY;
    });

    ["pointerup", "pointercancel", "lostpointercapture"].forEach((type) => look?.addEventListener(type, () => { this.lookPointer = null; }));

    const holdStart = (event) => {
      event.preventDefault();
      this.sprintTouch = true;
      run?.classList.add("active");
    };
    const holdEnd = (event) => {
      event.preventDefault();
      this.sprintTouch = false;
      run?.classList.remove("active");
    };
    run?.addEventListener("pointerdown", holdStart);
    ["pointerup", "pointercancel", "lostpointercapture"].forEach((type) => run?.addEventListener(type, holdEnd));

    const pulse = (button, type) => {
      button?.addEventListener("pointerdown", (event) => {
        event.preventDefault();
        if (type === "jump") this.jumpPulse = true;
        if (type === "attack") this.attackPulse = true;
        if (type === "recall") this.recallPulse = true;
        if (type === "dodge") this.dodgePulse = true;
        if (type === "drop") this.dropPulse = true;
        if (type === "interact") this.interactPulse = true;
        button.classList.add("active");
        button.setPointerCapture?.(event.pointerId);
      });
      ["pointerup", "pointercancel", "lostpointercapture"].forEach((eventType) => {
        button?.addEventListener(eventType, () => button.classList.remove("active"));
      });
    };

    pulse(jump, "jump");
    pulse(attack, "attack");
    pulse(recall, "recall");
    pulse(dodge, "dodge");
    pulse(drop, "drop");
    pulse(interact, "interact");
  }

  setInteractionAvailable(available) {
    const button = document.getElementById("interact-tap");
    if (button) button.hidden = !available;
  }

  requestPointerLock(canvas) {
    if (!this.mobile && canvas?.requestPointerLock) canvas.requestPointerLock();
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
      this.recallPulse = false;
    this.dodgePulse = false;
    this.dropPulse = false;
      this.interactPulse = false;
      return {
        forward: false, backward: false, left: false, right: false,
        axisX: 0, axisY: 0, sprint: false, jump: false, attack: false, guard: false, recall: false, dodge: false, drop: false, interact: false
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
      sprint: down("ShiftLeft", "ShiftRight") || this.sprintTouch,
      jump: this.jumpPulse,
      attack: this.attackPulse,
      guard: down("KeyB") || this.guardTouch || this.guardMouse,
      recall: this.recallPulse,
      dodge: this.dodgePulse,
      drop: this.dropPulse,
      interact: this.interactPulse
    };

    this.jumpPulse = false;
    this.attackPulse = false;
    this.recallPulse = false;
    this.dodgePulse = false;
    this.dropPulse = false;
    this.interactPulse = false;
    return state;
  }
}
