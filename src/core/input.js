export class InputController {
  constructor() {
    this.enabled = false;
    this.keys = new Set();
    this.moveX = 0;
    this.moveY = 0;
    this.sprintTouch = false;
    this.jumpPulse = false;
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
      if (event.code === "Space" && !event.repeat) this.jumpPulse = true;
      this.keys.add(event.code);
    }, { passive: false });
    window.addEventListener("keyup", (event) => this.keys.delete(event.code));
    window.addEventListener("blur", () => {
      this.keys.clear();
      this.sprintTouch = false;
      this.moveX = 0;
      this.moveY = 0;
    });
  }

  _bindPointerLock() {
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

    const updatePad = (event) => {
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

    const holdStart = (event) => { event.preventDefault(); this.sprintTouch = true; run?.classList.add("active"); };
    const holdEnd = (event) => { event.preventDefault(); this.sprintTouch = false; run?.classList.remove("active"); };
    run?.addEventListener("pointerdown", holdStart);
    ["pointerup", "pointercancel", "lostpointercapture"].forEach((type) => run?.addEventListener(type, holdEnd));
    jump?.addEventListener("pointerdown", (event) => { event.preventDefault(); this.jumpPulse = true; jump.classList.add("active"); });
    ["pointerup", "pointercancel", "lostpointercapture"].forEach((type) => jump?.addEventListener(type, () => jump?.classList.remove("active")));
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
    if (!this.enabled) return { forward: false, backward: false, left: false, right: false, sprint: false, jump: false };
    const down = (...codes) => codes.some((code) => this.keys.has(code));
    const mobileMoving = Math.abs(this.moveX) > 0.08 || Math.abs(this.moveY) > 0.08;
    const state = {
      forward: down("KeyW", "ArrowUp") || (mobileMoving && this.moveY < -0.08),
      backward: down("KeyS", "ArrowDown") || (mobileMoving && this.moveY > 0.08),
      left: down("KeyA", "ArrowLeft") || (mobileMoving && this.moveX < -0.08),
      right: down("KeyD", "ArrowRight") || (mobileMoving && this.moveX > 0.08),
      sprint: down("ShiftLeft", "ShiftRight") || this.sprintTouch,
      jump: this.jumpPulse
    };
    this.jumpPulse = false;
    return state;
  }
}
