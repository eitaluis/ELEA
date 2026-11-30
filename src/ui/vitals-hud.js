const KEYS = Object.freeze(["eragonHealth", "saphiraHealth", "eragonMagic"]);

export class VitalsHud {
  constructor(root) {
    this.root = root;
    this.rows = new Map();
    if (!root) return;
    for (const key of KEYS) {
      this.rows.set(key, {
        fill: root.querySelector('[data-vital-fill="' + key + '"]'),
        value: root.querySelector('[data-vital-value="' + key + '"]')
      });
    }
  }

  update(snapshot) {
    if (!this.root || !snapshot) return;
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
    this.rows.clear();
  }
}
