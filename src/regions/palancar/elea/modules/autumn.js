// Approved late-autumn palette, before the first snowfall (Eragon, Palancar Valley).
// Local data only. ELEA owns the shared lighting/fog application.
export const CARVAHALL_AUTUMN = Object.freeze({
  id: "carvahall-late-autumn-before-snow",
  fog: Object.freeze({ color: 0x9aafc3, near: 145, far: 2850 }),
  fallbackSky: 0xa3b5c1,
  hemisphere: Object.freeze({ sky: 0xa1c2ea, ground: 0x88765f, intensity: .82 }),
  sun: Object.freeze({ color: 0xffe7ca, intensity: 2.45, position: Object.freeze([-135, 79, 100]) }),
  exposure: .87,
  hdrSunIntensity: 1.70,
  hdrHemisphereIntensity: .36,
  cinematic: Object.freeze({contrast:1.13,saturation:1.04,vignette:.075,ao:.36,bloom:.07,splitTone:.16})
});

export {applyDryMeadowPalette,applyDryGrassLevels} from "../../../../core/landscape-cover-assets.mjs?v=forest-cover-parity-v1";
