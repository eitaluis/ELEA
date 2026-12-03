// Shared rain review: bounded GPU line segments, no texture or render target.
// Existing terrain materials are modulated only if explicitly tagged by the region.
export const rainBudget=mobile=>mobile?420:1000;
export function patchWetGround(shader,wetness){
 if(!shader.fragmentShader.includes("#include <metalnessmap_fragment>"))return false;
 shader.uniforms.uEleaWetGround=wetness;
 shader.fragmentShader="uniform float uEleaWetGround;\n"+shader.fragmentShader;
 // After locality map/color/roughness hooks: preserve photographed detail and existing normal maps.
 shader.fragmentShader=shader.fragmentShader.replace("#include <metalnessmap_fragment>",`
 diffuseColor.rgb*=mix(vec3(1.),vec3(.69,.74,.79),uEleaWetGround);
 roughnessFactor=mix(roughnessFactor,min(roughnessFactor,.34),uEleaWetGround*.70);
 #include <metalnessmap_fragment>
 `);return true;
}
export function patchRainWater(shader,rain,time){
 const vertex="#include <begin_vertex>",fragment="#include <emissivemap_fragment>";
 if(!shader.vertexShader?.includes(vertex)||!shader.fragmentShader?.includes(fragment))return false;
 shader.uniforms.uEleaRippleRain=rain;shader.uniforms.uEleaRippleTime=time;
 shader.vertexShader="varying vec3 vEleaRainWorld;\n"+shader.vertexShader.replace(vertex,vertex+"\nvEleaRainWorld=(modelMatrix*vec4(transformed,1.)).xyz;");
 shader.fragmentShader=`varying vec3 vEleaRainWorld;uniform float uEleaRippleRain,uEleaRippleTime;
 float eleaDropHash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
 vec2 eleaDropSlope(vec2 p,float offset){
  vec2 cell=floor(p),q=fract(p)-vec2(.5);float seed=eleaDropHash(cell+offset);
  q-=vec2(seed-.5,eleaDropHash(cell+offset+37.)-.5)*.18;
  float radius=length(q),phase=fract(uEleaRippleTime*(.85+seed*.25)+seed);
  float edge=radius-(.025+phase*.30);
  float wave=cos(edge*75.)*exp(-edge*edge*1300.)*(1.-phase)*smoothstep(.02,.09,phase)*(1.-smoothstep(.32,.40,radius));
  return q/max(.025,radius)*wave;
 }
 `+shader.fragmentShader;
 shader.fragmentShader=shader.fragmentShader.replace(fragment,`
 if(uEleaRippleRain>.001){
  float fade=1.-smoothstep(9.,38.,length(vViewPosition));
  vec2 ripple=(eleaDropSlope(vEleaRainWorld.xz*1.65,0.)+eleaDropSlope(vEleaRainWorld.xz*2.15+vec2(.37,.61),17.))*.105*uEleaRippleRain*fade;
  normal=normalize(normal-mat3(viewMatrix)*vec3(ripple.x,0.,ripple.y));
  roughnessFactor=clamp(roughnessFactor+.08*uEleaRippleRain*fade,0.,1.);
 }
 #include <emissivemap_fragment>
 `);return true;
}
export function createRainWeather(T,scene,camera,{mobile=false,enabled=false}={}){
 let mesh=null,root=null,elapsed=0,drift=0,lastScan=-Infinity,inside=false;
 const wetness={value:0},rainAmount={value:0},rippleTime={value:0},patched=new Map(),eye=new T.Vector3(),count=rainBudget(mobile);
 function scan(){
  if(!root)return;
  const seen=new Set();root.traverse(n=>{for(const mat of Array.isArray(n.material)?n.material:[n.material]){
   const kind=mat?.userData?.eleaRainWater===true?"water":mat?.userData?.eleaWetGround===true&&!mat.transparent?"ground":null;
   if(!mat?.isMeshStandardMaterial||!kind||seen.has(mat))continue;seen.add(mat);
   const prior=patched.get(mat);if(prior&&mat.onBeforeCompile===prior.hook)continue;
   // Localities may replace their compile hook when textures finish streaming.
   const before=mat.onBeforeCompile,key=mat.customProgramCacheKey;
   const hook=function(shader,renderer){before.call(this,shader,renderer);if(kind==="water")patchRainWater(shader,rainAmount,rippleTime);else patchWetGround(shader,wetness);};
   mat.onBeforeCompile=hook;mat.customProgramCacheKey=function(){return key.call(this)+"|elea-rain-v14-"+kind;};mat.needsUpdate=true;
   patched.set(mat,{before,key,hook,kind});
  }});
  for(const [mat,entry] of patched)if(!seen.has(mat)){if(mat.onBeforeCompile===entry.hook){mat.onBeforeCompile=entry.before;mat.customProgramCacheKey=entry.key;mat.needsUpdate=true;}patched.delete(mat);}
 }
 function configure(city){
  if(!enabled)return;root=city.root;scan();
  const geo=new T.BufferGeometry(),positions=new Float32Array(count*6),seeds=new Float32Array(count*8);
  let rng=26317;const random=()=>{rng=(Math.imul(rng,1664525)+1013904223)>>>0;return rng/4294967296;};
  for(let i=0;i<count;i++){const x=random(),y=random(),z=random();for(let k=0;k<2;k++){const j=(i*2+k)*4;seeds.set([x,y,z,k],j);}}
  geo.setAttribute("position",new T.BufferAttribute(positions,3));geo.setAttribute("rainSeed",new T.BufferAttribute(seeds,4));
  const material=new T.ShaderMaterial({transparent:true,depthWrite:false,depthTest:true,uniforms:{uTime:{value:0},uDrift:{value:0},uEye:{value:eye},uRain:{value:0},uWind:{value:1},uDay:{value:1}},
   vertexShader:`attribute vec4 rainSeed;uniform vec3 uEye;uniform float uTime,uDrift,uRain,uWind;varying float vAlpha;
    void main(){float speed=10.+rainSeed.x*6.;vec3 span=vec3(36.,24.,36.);
    vec3 v=mod(rainSeed.xyz*span+vec3(uDrift*1.25,-uTime*speed,uDrift*.75)-uEye+span*.5,span)-span*.5;
    float edge=1.-smoothstep(11.,17.,length(v.xz));float vertical=1.-smoothstep(8.,11.5,abs(v.y));
    vAlpha=edge*vertical*smoothstep(.8,2.8,length(v))*uRain*(.22+.18*rainSeed.y);
    vec3 tail=vec3(-uWind*.035,.32+rainSeed.z*.20,-uWind*.021)*rainSeed.w;
    gl_Position=projectionMatrix*viewMatrix*vec4(uEye+v+tail,1.);
    }`,
   fragmentShader:`uniform float uDay;varying float vAlpha;void main(){
    gl_FragColor=vec4(mix(vec3(.21,.28,.39),vec3(.65,.73,.80),uDay),vAlpha);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    }`});
  mesh=new T.LineSegments(geo,material);mesh.name="ELEA shared rain preview";mesh.frustumCulled=false;mesh.visible=false;mesh.userData.eleaReflectionExclude=true;scene.add(mesh);
 }
 function update(dt,weather,time,isInside){
  inside=!!isInside;if(!mesh)return;
  wetness.value=Math.max(0,Math.min(1,weather?.wetness??0));
  const step=Math.max(0,Math.min(.1,dt||0));elapsed+=step;drift+=step*(weather?.wind??1);const u=mesh.material.uniforms;
  // Integrate wind velocity instead of multiplying elapsed time by changing wind.
  rainAmount.value=weather?.rain??0;rippleTime.value=elapsed;u.uTime.value=elapsed;u.uDrift.value=drift;u.uRain.value=weather?.rain??0;u.uWind.value=weather?.wind??1;u.uDay.value=time?.daylight??1;
  camera.getWorldPosition(eye);mesh.visible=!inside&&u.uRain.value>.01;
  if(elapsed-lastScan>3){scan();lastScan=elapsed;}
 }
 function dispose(){if(mesh){scene.remove(mesh);mesh.geometry.dispose();mesh.material.dispose();mesh=null;}for(const [mat,entry] of patched){if(mat.onBeforeCompile===entry.hook){mat.onBeforeCompile=entry.before;mat.customProgramCacheKey=entry.key;mat.needsUpdate=true;}}patched.clear();root=null;}
 return {configure,update,dispose,snapshot:()=>({enabled:!!mesh,visible:!!mesh&&mesh.visible,segments:mesh?count:0,wetMaterials:[...patched.values()].filter(v=>v.kind==="ground").length,rippleMaterials:[...patched.values()].filter(v=>v.kind==="water").length,wetness:wetness.value,inside})};
}
