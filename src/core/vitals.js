const DEFAULTS = Object.freeze({
  eragon: { max: 100, initial: 100, regenerationPerSecond: 1.5, regenerationDelay: 5 },
  saphira: { max: 100, initial: 100, regenerationPerSecond: 1.5, regenerationDelay: 4.2 },
  magic: { max: 100, initial: 100, regenerationPerSecond: 5.8, regenerationDelay: 0.9 }
});

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

export class VitalsController {
  constructor(overrides = {}) {
    this.elapsed = 0;
    this.maxForegroundStep=clamp(Number(overrides.maxForegroundStep)||.1,.1,.2);
    this.resources = {};
    for (const key of Object.keys(DEFAULTS)) {
      const config = { ...DEFAULTS[key], ...(overrides[key] || {}) };
      this.resources[key] = {
        current: clamp(Number(config.initial), 0, Number(config.max)),
        max: Math.max(1, Number(config.max)),
        regenerationPerSecond: Math.max(0, Number(config.regenerationPerSecond)),
        regenerationDelay: Math.max(0, Number(config.regenerationDelay)),
        lastUseAt: -Infinity,
        lastSource: null
      };
    }
  }

  _key(entity) {
    if (entity === "eragon" || entity === "eragonHealth") return "eragon";
    if (entity === "saphira" || entity === "saphiraHealth") return "saphira";
    if (entity === "magic" || entity === "eragonMagic") return "magic";
    return null;
  }

  damage(entity, amount, source = null) {
    const key = this._key(entity);
    const resource = key && this.resources[key];
    const requested=Number(amount);
    if (!resource || key === "magic" || resource.current<=0 || !Number.isFinite(requested) || requested<=0) return 0;
    const value=key==="eragon"&&this.damageModifier?this.damageModifier(key,requested):requested;
    if(!Number.isFinite(value)||value<=0)return 0;
    const applied = Math.min(resource.current, value);
    if (applied <= 0) return 0;
    resource.current = clamp(resource.current - applied, 0, resource.max);
    resource.lastUseAt = this.elapsed;
    resource.lastSource = source;
    return applied;
  }

  heal(entity, amount, source = null) {
    const key = this._key(entity);
    const resource = key && this.resources[key];
    const value = Number(amount);
    if (!resource || key === "magic" || resource.current <= 0 || !Number.isFinite(value) || value <= 0) return 0;
    const restored = Math.min(resource.max - resource.current, value);
    resource.current = clamp(resource.current + restored, 0, resource.max);
    resource.lastSource = source;
    return restored;
  }

  spendMagic(amount, source = null) {
    const resource = this.resources.magic;
    const value = Number(amount);
    if (!Number.isFinite(value) || value <= 0 || resource.current + 1e-6 < value) return false;
    resource.current = clamp(resource.current - value, 0, resource.max);
    resource.lastUseAt = this.elapsed;
    resource.lastSource = source;
    return true;
  }

  restoreMagic(amount, source = null) {
    const resource = this.resources.magic;
    const value = Number(amount);
    if (!Number.isFinite(value) || value <= 0) return 0;
    const restored = Math.min(resource.max - resource.current, value);
    resource.current = clamp(resource.current + restored, 0, resource.max);
    resource.lastSource = source;
    return restored;
  }

  ratio(entity){const r=this.resources[this._key(entity)];return r?clamp(r.current/r.max,0,1):1;}
  update(deltaSeconds) {
    const dt=clamp(Number(deltaSeconds)||0,0,this.maxForegroundStep);
    const before=this.elapsed;this.elapsed+=dt;
    for(const [key,resource] of Object.entries(this.resources)){
      if(resource.current>=resource.max||(key!=="magic"&&resource.current<=0))continue;
      const eligible=Math.max(0,this.elapsed-Math.max(before,resource.lastUseAt+resource.regenerationDelay));
      resource.current=Math.min(resource.max,resource.current+resource.regenerationPerSecond*eligible);
    }
  }

  snapshot() {
    const makeSnapshot = (resource) => ({
      current: resource.current,
      max: resource.max,
      ratio: resource.max > 0 ? clamp(resource.current / resource.max, 0, 1) : 0,
      regenerationPerSecond: resource.regenerationPerSecond,
      regenerationDelay: resource.regenerationDelay,
      lastSource: resource.lastSource
    });
    return {
      eragonHealth: makeSnapshot(this.resources.eragon),
      saphiraHealth: makeSnapshot(this.resources.saphira),
      eragonMagic: makeSnapshot(this.resources.magic)
    };
  }
}
