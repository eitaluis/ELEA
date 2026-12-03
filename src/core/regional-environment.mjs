// Blend the already configured global lights/fog, without recreating sky, HDR,
// renderer, shadow map or world clock. Region supplies only a target and weight.
export function createRegionalEnvironment(T,scene,renderer,sun,hemisphere){
 let baseline=null,interiorBaseline=null,weight=0,fogWeight=0;
 const fields=["sun","sky","ground","fog"],numbers=["sunIntensity","hemi","exposure","near","far"];
 function readBaseline(){return {sun:sun.color.clone(),sky:hemisphere.color.clone(),ground:hemisphere.groundColor.clone(),fog:scene.fog?.color.clone(),sunIntensity:sun.intensity,hemi:hemisphere.intensity,exposure:renderer.toneMappingExposure,near:scene.fog?.near,far:scene.fog?.far};}
 function captureInterior(){interiorBaseline=readBaseline();return interiorBaseline;}
 function capture(){baseline=readBaseline();weight=0;fogWeight=0;return baseline;}
 function sample(target,amount,dt,fogAmount=amount,inside=false){
  if(!baseline)return null;
  const a=target?Math.max(0,Math.min(1,amount||0)):0;
  const f=target?Math.max(0,Math.min(1,fogAmount||0)):0;
  const ease=1-Math.exp(-Math.max(0,Math.min(.1,dt||0))*2.4);
  weight+=(a-weight)*ease;fogWeight+=(f-fogWeight)*ease;
  if(Math.abs(f-fogWeight)<.00001)fogWeight=f;
  if(Math.abs(a-weight)<.00001)weight=a;
  const origin=inside&&interiorBaseline?interiorBaseline:baseline;
  const out={...origin},colors={sun:target?.sun?.color,sky:target?.hemisphere?.sky,ground:target?.hemisphere?.ground,fog:target?.fog?.color},values={sunIntensity:target?.sun?.intensity,hemi:target?.hemisphere?.intensity,exposure:target?.exposure,near:target?.fog?.near,far:target?.fog?.far};
  for(const k of fields)if(origin[k]){out[k]=origin[k].clone();if(Number.isInteger(colors[k]))out[k].lerp(new T.Color(colors[k]),k==="fog"?fogWeight:weight);}
  for(const k of numbers)if(Number.isFinite(origin[k])&&Number.isFinite(values[k]))out[k]=origin[k]+(values[k]-origin[k])*((k==="near"||k==="far")?fogWeight:weight);
  return out;
 }
 function apply(p){if(!p)return;sun.color.copy(p.sun);sun.intensity=p.sunIntensity;hemisphere.color.copy(p.sky);hemisphere.groundColor.copy(p.ground);hemisphere.intensity=p.hemi;renderer.toneMappingExposure=p.exposure;if(scene.fog&&p.fog){scene.fog.color.copy(p.fog);scene.fog.near=p.near;scene.fog.far=p.far;}}
 return {captureInterior,capture,sample,apply,snapshot:()=>({weight,fogWeight,configured:!!baseline})};
}

// Match renderer defaults at both endpoints, not arbitrary interpolated values.
export function blendRegionalCinema(T,from={},to={},weight=0,fromBase=0,toBase=0){
 const t=Math.max(0,Math.min(1,weight)),mix=(a,b,d)=>(a??d)+((b??d)-(a??d))*t;
 const a=from.heightFog||{},b=to.heightFog||{},ar=from.godRays||{},br=to.godRays||{};
 const ap=from.particles||{},bp=to.particles||{};
 const color=(a,b,d)=>new T.Color(a??d).lerp(new T.Color(b??d),t).getHex();
 return {...from,...(t===1?to:{}),
  contrast:mix(from.contrast,to.contrast,1.12),saturation:mix(from.saturation,to.saturation,1.06),vignette:mix(from.vignette,to.vignette,.08),ao:mix(from.ao,to.ao,.28),bloom:mix(from.bloom,to.bloom,.10),splitTone:mix(from.splitTone,to.splitTone,.32),
  heightFog:{base:mix(a.base??fromBase,b.base??toBase,0),density:mix(a.density,b.density,.0022),falloff:mix(a.falloff,b.falloff,.022),color:color(a.color,b.color,0x9aafc3)},
  godRays:{strength:mix(ar.strength,br.strength,.14)},
  particles:{enabled:t===1?bp.enabled!==false:ap.enabled!==false||bp.enabled!==false,density:mix(ap.enabled===false?0:ap.density,bp.enabled===false?0:bp.density,.60),color:color(ap.color,bp.color,0xd5c6a0)}
 };
}
