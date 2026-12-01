import {injuryCue} from "../core/injury-feedback.js?v=injury-recovery-20261201";
const KEYS = Object.freeze(["eragonHealth", "saphiraHealth", "eragonMagic"]);

export class VitalsHud {
  constructor(root,injuryEdge=null) {
    this.injuryEdge=injuryEdge;this.previousHealth=null;this.pulse=0;
    this.motionPreference=typeof matchMedia==='function'?matchMedia('(prefers-reduced-motion: reduce)'):null;
    this.root = root;
    this.fullTime=0;
    this.rows = new Map();
    if (!root) return;
    for (const key of KEYS) {
      this.rows.set(key, {
        fill: root.querySelector('[data-vital-fill="' + key + '"]'),
        value: root.querySelector('[data-vital-value="' + key + '"]')
      });
    }
  }

  update(snapshot,dt=.016,injuryEnabled=true) {
    if (!snapshot) return;
    if(this.injuryEdge){
      const ratio=injuryEnabled?snapshot.eragonHealth?.ratio:1;
      const cue=injuryCue(this.previousHealth,ratio,this.pulse,dt,this.motionPreference?.matches===true);
      this.previousHealth=ratio;this.pulse=injuryEnabled?cue.pulse:0;
      this.injuryEdge.style.opacity=injuryEnabled?cue.opacity.toFixed(3):'0';
    }
    if (!this.root) return;
    const full=KEYS.every(key=>Number(snapshot[key]?.ratio)>=1);
    this.fullTime=full?Math.min(3,this.fullTime+Math.max(0,dt)):0;
    this.root.classList.toggle("vitals-resting",this.fullTime>=3);
    for (const key of KEYS) {
      const resource = snapshot[key];
      const row = this.rows.get(key);
      if (!resource || !row) continue;
      const ratio = Math.max(0, Math.min(1, Number(resource.ratio) || 0));
      if (row.fill) {
        row.fill.style.width = (ratio * 100).toFixed(1) + "%";
        row.fill.setAttribute("aria-valuenow", String(Math.round(resource.current)));
        row.fill.setAttribute("aria-valuemax", String(resource.max));
      }
      if (row.value) {
        row.value.textContent = Math.ceil(resource.current) + " / " + resource.max;
      }
    }
  }

  dispose() {
    if(this.injuryEdge)this.injuryEdge.style.opacity='0';
    this.injuryEdge=null;this.rows.clear();
  }
}
