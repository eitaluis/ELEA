// One photographic transform for both boot and streamed regional profiles.
// It operates on profile values, not on the current frame's day/night output.
export function cinematicRegionProfile(T,profile,search="",interior=false){
 const mode=new URLSearchParams(search).get("render");
 if(!profile||mode==="classic"||mode==="direct"||interior)return profile;
 const tint=(color,target,amount)=>new T.Color(color).lerp(new T.Color(target),amount).getHex();
 return {...profile,
  sun:profile.sun?{...profile.sun,color:tint(profile.sun.color,0xffd49b,.46),intensity:profile.sun.intensity*1.38}:undefined,
  hemisphere:profile.hemisphere?{...profile.hemisphere,sky:tint(profile.hemisphere.sky,0x91afca,.36),ground:new T.Color(profile.hemisphere.ground).multiplyScalar(.80).getHex(),intensity:profile.hemisphere.intensity*.72}:undefined,
  exposure:Number.isFinite(profile.exposure)?profile.exposure*.96:profile.exposure,
  fog:profile.fog?{...profile.fog,color:tint(profile.fog.color,0x91a9b7,.28),near:profile.fog.near*.38,far:profile.fog.far*.76}:undefined};
}
// Shared photographic look. No extra textures, lights, targets or scene geometry.
export function createCinematicLook(T,scene,renderer,sun,hemisphere,{search=""}={}){
 const requested=new URLSearchParams(search).get("render"),enabled=requested!=="classic"&&requested!=="direct";
 let baseline=null,inside=null,active=false;
 function configure(profile={}){
  baseline={sunColor:sun.color.clone(),sunIntensity:sun.intensity,sky:hemisphere.color.clone(),ground:hemisphere.groundColor.clone(),hemi:hemisphere.intensity,exposure:renderer.toneMappingExposure,fog:scene.fog?{color:scene.fog.color.clone(),near:scene.fog.near,far:scene.fog.far}:null};
  inside=null;apply(false);
 }
 function apply(interior){
  if(!baseline||inside===!!interior)return;inside=!!interior;active=enabled&&!inside;
  sun.color.copy(baseline.sunColor);sun.intensity=baseline.sunIntensity;
  hemisphere.color.copy(baseline.sky);hemisphere.groundColor.copy(baseline.ground);hemisphere.intensity=baseline.hemi;
  renderer.toneMappingExposure=baseline.exposure;
  if(scene.fog&&baseline.fog){scene.fog.color.copy(baseline.fog.color);scene.fog.near=baseline.fog.near;scene.fog.far=baseline.fog.far;}
  if(!active)return;
  const p=cinematicRegionProfile(T,{sun:{color:baseline.sunColor.getHex(),intensity:baseline.sunIntensity},hemisphere:{sky:baseline.sky.getHex(),ground:baseline.ground.getHex(),intensity:baseline.hemi},exposure:baseline.exposure,fog:baseline.fog?{...baseline.fog,color:baseline.fog.color.getHex()}:undefined},search);
  sun.color.setHex(p.sun.color);sun.intensity=p.sun.intensity;
  hemisphere.color.setHex(p.hemisphere.sky);hemisphere.groundColor.setHex(p.hemisphere.ground);hemisphere.intensity=p.hemisphere.intensity;
  renderer.toneMappingExposure=p.exposure;
  if(scene.fog&&p.fog){scene.fog.color.setHex(p.fog.color);scene.fog.near=p.fog.near;scene.fog.far=p.fog.far;}
 }
 function dispose(){if(!baseline)return;apply(true);baseline=null;}
 return {configure,update:apply,dispose,snapshot:()=>({requested:requested||"default",active,mode:active?"warm-key-cool-fill-native":"regional-baseline",exposure:renderer.toneMappingExposure,sunIntensity:sun.intensity,hemisphereIntensity:hemisphere.intensity,fogNear:scene.fog?.near??null,fogFar:scene.fog?.far??null})};
}
