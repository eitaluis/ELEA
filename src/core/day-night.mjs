export function mistVisibility(near,far,mist){const v=Math.max(0,Math.min(1,mist||0))**2;if(v===0)return {near,far};const blend=(a,b)=>1/((1-v)/Math.max(.1,a)+v/b);const n=blend(near,3),f=blend(far,42);return {near:Math.min(n,f*.5),far:f};}
// Small exterior readability correction; preserve the original indoor and daytime look.
export function nightLightingFactors({daylight:d,night:n,sunlight:s},{inside=false,overcast=0,flash=0}={}){
 const useSun=d>.15,fill=inside?.22:.29,probe=inside?.065:.085;
 return {useSun,sun:(useSun?s:n*(inside?.17:.20))*(1-.65*overcast),
  hemisphere:(fill+(1-fill)*d)*(1-.17*overcast)+flash*.70,
  probe:probe+(1-probe)*d,exposure:1+.12*n};
}
// Global day/night review. Uses Three.js r160 Sky (MIT) for normal profile;
// safe profile uses a single lightweight gradient shader. No extra render target.
// Stars/moon disc are original provisional production interpretation, not canonical astronomy.
export function createDayNight(T,scene,renderer,camera,sun,hemisphere,{safe=false,enabled=true}={}){
 let moonTexture=null,moonRequested=false,disposed=false;
 let sky=null,base=null,materials=new Map(),lastScan=-Infinity,lastProbeFactor=-1,root=null,state=null,clockEl=null,hudKey="",savedBackground=null,lightingFactors=null;
 const nightSun=new T.Color(0x9db9eb),twilightSun=new T.Color(0xffad68),nightSky=new T.Color(0x7188b1),nightGround=new T.Color(0x393b48),nightFog=new T.Color(0x111b2a),twilightFog=new T.Color(0x9b7c85),clear=new T.Color(0x101b2f),eye=new T.Vector3(),direction=new T.Vector3(),moon=new T.Vector3();
 const nightGLSL=`
 uniform float uEleaNight,uEleaDay,uEleaTwilight,uEleaMoonReady,uEleaOvercast,uEleaStormFlash;uniform vec3 uEleaMoon;uniform sampler2D uEleaMoonMap;
 float eleaHash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
 vec3 eleaNightSky(vec3 ray){
  float horizon=pow(1.-max(ray.y,0.),3.);
  vec3 c=mix(vec3(.005,.010,.027),vec3(.018,.028,.052),horizon);
  vec2 coord=vec2(atan(ray.z,ray.x)/6.283185+.5,asin(clamp(ray.y,-1.,1.))/3.141593+.5)*vec2(900.,450.);
  vec2 cell=floor(coord);float h=eleaHash(cell);
  vec2 q=fract(coord)-vec2(.35+.3*h,.35+.3*eleaHash(cell+17.));
  float star=(1.-smoothstep(.035,.14,length(q)))*step(.992,h)*smoothstep(.015,.18,ray.y);
  c+=star*vec3(.75,.87,1.0)*(.35+.65*h);
  float md=dot(ray,uEleaMoon);
  float disc=smoothstep(.99972,.99984,md)*smoothstep(-.025,.02,ray.y);
  vec3 moonColor=vec3(1.25,1.22,1.12);
  if(disc>.001&&uEleaMoonReady>.5){
   vec3 right=normalize(cross(vec3(0.,1.,0.),uEleaMoon));vec3 up=cross(uEleaMoon,right);
   vec2 p=vec2(dot(ray,right),dot(ray,up))/.021;float z=sqrt(max(0.,1.-dot(p,p)));
   vec2 uv=vec2(.5+atan(p.x,z)/6.283185,.5+asin(clamp(p.y,-1.,1.))/3.141593);
   moonColor=texture2D(uEleaMoonMap,uv).rgb*2.6;
  }
  c+=vec3(.55,.70,1.0)*pow(max(0.,md),420.)*.055+disc*moonColor;
  return c;
 }`;
 function uniforms(){return {uEleaOvercast:{value:0},uEleaStormFlash:{value:0},uEleaNight:{value:0},uEleaDay:{value:1},uEleaTwilight:{value:0},uEleaMoon:{value:new T.Vector3(0,1,0)},uEleaMoonReady:{value:0},uEleaMoonMap:{value:null}};}
 function makeSimple(){
  return new T.Mesh(new T.BoxGeometry(1,1,1),new T.ShaderMaterial({side:T.BackSide,depthWrite:false,uniforms:{...uniforms(),uEleaSun:{value:new T.Vector3(0,1,0)}},vertexShader:`varying vec3 vWorldPosition;void main(){vWorldPosition=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);gl_Position.z=gl_Position.w;}`,fragmentShader:`varying vec3 vWorldPosition;uniform vec3 uEleaSun;${nightGLSL}
 void main(){vec3 ray=normalize(vWorldPosition-cameraPosition);float h=clamp(ray.y,0.,1.);
 vec3 day=mix(vec3(.42,.61,.76),vec3(.09,.32,.64),pow(h,.45));
 float solar=max(0.,dot(ray,uEleaSun));day+=vec3(1.,.62,.24)*pow(solar,18.)*uEleaTwilight*.55;day+=vec3(3.,2.8,2.1)*smoothstep(.99988,.99995,solar);
 gl_FragColor=vec4(mix(mix(day,eleaNightSky(ray),1.-uEleaDay),mix(vec3(.014,.021,.035),vec3(.37,.43,.48),uEleaDay),uEleaOvercast*.67)+vec3(.38,.46,.60)*uEleaStormFlash,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }`}));
 }
 async function configure(regionRoot,profile={}){
  if(!enabled)return false;root=regionRoot;clockEl=document.getElementById("world-clock");savedBackground=scene.background;
  base={sun:sun.color.clone(),sunIntensity:sun.intensity,sky:hemisphere.color.clone(),ground:hemisphere.groundColor.clone(),hemi:hemisphere.intensity,exposure:renderer.toneMappingExposure,fog:scene.fog?.color.clone(),near:scene.fog?.near,far:scene.fog?.far,backgroundIntensity:scene.backgroundIntensity};
  try{
   if(safe)sky=makeSimple();else{
    const {Sky}=await import("three/addons/objects/Sky.js");sky=new Sky();const u=sky.material.uniforms;
    Object.assign(u,uniforms());u.turbidity.value=4.3;u.rayleigh.value=1.65;u.mieCoefficient.value=.004;u.mieDirectionalG.value=.76;
    const original="gl_FragColor = vec4( retColor, 1.0 );";
    if(!sky.material.fragmentShader.includes(original))throw Error("Sky r160 shader contract changed");
    sky.material.fragmentShader=nightGLSL+sky.material.fragmentShader.replace(original,"gl_FragColor = vec4(mix(mix(retColor,eleaNightSky(direction),1.-uEleaDay),mix(vec3(.014,.021,.035),vec3(.37,.43,.48),uEleaDay),uEleaOvercast*.67)+vec3(.38,.46,.60)*uEleaStormFlash,1.);");
   }
  }catch(e){console.warn("ELEA sky fallback",e);sky?.geometry.dispose();sky?.material.dispose();sky=makeSimple();}
  sky.name="ELEA shared dynamic sky · V9 review";sky.scale.setScalar(10000);sky.frustumCulled=false;sky.renderOrder=-1000;scene.add(sky);scene.background=clear.clone();scene.userData.eleaDynamicSky=true;
  // Hide only the previous procedural sky, not scenery; environment retains its PMREM probe.
  scene.traverse(n=>{if(n!==sky&&n.isSky)n.visible=false;});
  scanMaterials();return true;
 }
 function scanMaterials(){const seen=new Set();scene.traverse(n=>{for(const m of Array.isArray(n.material)?n.material:[n.material])if(m?.isMeshStandardMaterial&&Number.isFinite(m.envMapIntensity)){seen.add(m);if(!materials.has(m))materials.set(m,m.envMapIntensity);}});for(const m of materials.keys())if(!seen.has(m))materials.delete(m);}
 function update(s,inside=false,weather=null){
  if(!base||!sky||!s)return;state=s;
  const d=s.daylight,n=s.night,tw=s.twilight,u=sky.material.uniforms,overcast=weather?.overcast??0,mist=weather?.mist??0;
  const flash=inside||safe?0:Math.max(0,Math.min(.22,weather?.flash??0));
  u.uEleaOvercast.value=overcast;u.uEleaStormFlash.value=flash;
  if(!safe&&n>.05&&!moonRequested){moonRequested=true;new T.TextureLoader().load(new URL("../../assets/environment/day-night/moon-lroc-2k.jpg",import.meta.url).href,t=>{if(disposed||!sky){t.dispose();return;}moonTexture=t;t.colorSpace=T.SRGBColorSpace;sky.material.uniforms.uEleaMoonMap.value=t;sky.material.uniforms.uEleaMoonReady.value=1;},undefined,()=>{});}
  direction.fromArray(s.sun).normalize();moon.fromArray(s.moon).normalize();
  camera.getWorldPosition(eye);sky.position.copy(eye);u.uEleaDay.value=d;u.uEleaNight.value=n;u.uEleaTwilight.value=tw;u.uEleaMoon.value.copy(moon);
  if(u.sunPosition)u.sunPosition.value.copy(direction).multiplyScalar(450000);if(u.uEleaSun)u.uEleaSun.value.copy(direction);
  const factors=nightLightingFactors(s,{inside,overcast,flash}),useSun=factors.useSun;lightingFactors={...factors,inside};
  sun.color.copy(base.sun).lerp(twilightSun,tw*.7).lerp(nightSun,n);
  sun.intensity=base.sunIntensity*factors.sun;
  hemisphere.color.copy(base.sky).lerp(nightSky,1-d);hemisphere.groundColor.copy(base.ground).lerp(nightGround,1-d);
  hemisphere.intensity=base.hemi*factors.hemisphere;
  renderer.toneMappingExposure=base.exposure*factors.exposure;
  if(scene.fog&&base.fog){scene.fog.color.copy(base.fog).lerp(twilightFog,tw*.35).lerp(nightFog,1-d);const range=mistVisibility(base.near*(1-.16*tw),base.far*(.76+.24*d),inside?0:mist);scene.fog.near=range.near;scene.fog.far=range.far;}
  const now=performance.now();if(now-lastScan>4000){scanMaterials();lastScan=now;lastProbeFactor=-1;}
  const probeFactor=factors.probe;
  if(Math.abs(probeFactor-lastProbeFactor)>.003){for(const [material,intensity] of materials)material.envMapIntensity=intensity*probeFactor;lastProbeFactor=probeFactor;}
  const hours=Math.floor(s.hour),minutes=Math.floor((s.hour-hours)*60),label=s.hour<5||s.hour>=20?"Noite":s.hour<7?"Amanhecer":s.hour<17?"Dia":s.hour<19?"Entardecer":"Crepúsculo";
  const key=hours+":"+minutes+label;if(key!==hudKey){hudKey=key;if(clockEl){clockEl.hidden=false;clockEl.textContent=String(hours).padStart(2,"0")+":"+String(minutes).padStart(2,"0")+" · "+label;}}
  document.body.style.setProperty("--elea-night",String(1-d));
  document.body.classList.toggle("elea-night",d<.35);
  // The tracking shadow system uses this direction; retain one directional light and shadow map.
  return useSun?direction:moon;
 }
 function dispose(){disposed=true;moonTexture?.dispose();moonTexture=null;if(sky){scene.remove(sky);sky.geometry.dispose();sky.material.dispose();sky=null;}if(base){for(const [m,v] of materials)m.envMapIntensity=v;scene.background=savedBackground;scene.traverse(n=>{if(n.isSky)n.visible=true;});delete scene.userData.eleaDynamicSky;}materials.clear();if(clockEl)clockEl.hidden=true;document.body.classList.remove("elea-night");document.body.style.removeProperty("--elea-night");base=null;}
 return {configure,update,dispose,setRegionalBaseline(p){if(!base||!p)return false;Object.assign(base,p);return true;},snapshot:()=>({enabled:!!sky,sky:safe?"gradient-safe":"three-r160-sky",state,lightingFactors,environmentMaterials:materials.size,stormFlash:sky?.material.uniforms.uEleaStormFlash.value??0,fogNear:scene.fog?.near??null,fogFar:scene.fog?.far??null,moonTexture:!!moonTexture,reflectionMode:"existing-probe-intensity-only"})};
}
