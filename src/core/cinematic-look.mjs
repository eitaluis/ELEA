// Shared photographic look. No extra textures, lights, targets or scene geometry.
export function createCinematicLook(T,scene,renderer,sun,hemisphere,{search=""}={}){
 const requested=new URLSearchParams(search).get("render"),enabled=requested!=="classic"&&requested!=="direct";
 let baseline=null,inside=null,active=false;
 const warm=new T.Color(0xffd49b),cool=new T.Color(0x91afca),haze=new T.Color(0x91a9b7);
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
  sun.color.lerp(warm,.46);sun.intensity*=1.38;
  hemisphere.color.lerp(cool,.36);hemisphere.intensity*=.72;
  hemisphere.groundColor.multiplyScalar(.80);renderer.toneMappingExposure*=.96;
  if(scene.fog&&baseline.fog){scene.fog.color.lerp(haze,.28);scene.fog.near*=.38;scene.fog.far*=.76;}
 }
 function dispose(){if(!baseline)return;apply(true);baseline=null;}
 return {configure,update:apply,dispose,snapshot:()=>({requested:requested||"default",active,mode:active?"warm-key-cool-fill-native":"regional-baseline",exposure:renderer.toneMappingExposure,sunIntensity:sun.intensity,hemisphereIntensity:hemisphere.intensity,fogNear:scene.fog?.near??null,fogFar:scene.fog?.far??null})};
}
