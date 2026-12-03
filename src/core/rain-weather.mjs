// Shared rain review: bounded GPU line segments, no texture or render target.
// Existing terrain materials are modulated only if explicitly tagged by the region.
export const rainBudget=mobile=>mobile?420:1000;
export const PUDDLE_LIMIT=10;
function siteSeed(x,z){let v=Math.imul(x,374761393)^Math.imul(z,668265263);v=Math.imul(v^(v>>>13),1274126177);return ((v^(v>>>16))>>>0)/4294967296;}
// Candidate sites on sampled shallow terrain, not a hydrological simulation.
export function puddleSites(heightAt,bounds,eye,interiors=[],limit=PUDDLE_LIMIT){
 if(typeof heightAt!=="function"||!Array.isArray(bounds)||bounds.length!==4||!eye.every(Number.isFinite))return [];
 const step=3.5,cx=Math.floor(eye[0]/step),cz=Math.floor(eye[2]/step),sites=[];
 for(let i=cx-4;i<=cx+4;i++)for(let j=cz-4;j<=cz+4;j++){
  if(siteSeed(i,j)>.58)continue;
  const x=(i+.20+.60*siteSeed(i+17,j))*step,z=(j+.20+.60*siteSeed(i,j+23))*step,r=.42+.70*siteSeed(i+5,j-9);
  const distance=Math.hypot(x-eye[0],z-eye[2]);if(distance>15||x-r<bounds[0]||x+r>bounds[2]||z-r<bounds[1]||z+r>bounds[3])continue;
  if(interiors.some(v=>Array.isArray(v.bounds)&&x+r>=v.bounds[0]&&x-r<=v.bounds[2]&&z+r>=v.bounds[1]&&z-r<=v.bounds[3]))continue;
  const y=heightAt(x,z),samples=[[r,0],[-r,0],[0,r],[0,-r],[r*.7,r*.7],[-r*.7,-r*.7]].map(([dx,dz])=>heightAt(x+dx,z+dz));
  if(!Number.isFinite(y)||!samples.every(Number.isFinite)||Math.abs(y-eye[1])>7)continue;
  const spread=Math.max(y,...samples)-Math.min(y,...samples),mean=samples.reduce((a,b)=>a+b,0)/samples.length;
  if(spread>r*.13||y>mean+.025)continue;
  sites.push({x,y,z,r,distance});
 }
 return sites.sort((a,b)=>a.distance-b.distance||a.x-b.x||a.z-b.z).slice(0,limit);
}
export function patchPuddleGround(shader,sites,rain,time){
 const v="#include <begin_vertex>",f="#include <metalnessmap_fragment>",n="#include <emissivemap_fragment>";
 if(!shader.vertexShader?.includes(v)||!shader.fragmentShader?.includes(f)||!shader.fragmentShader.includes(n)||!shader.uniforms.uEleaWetGround)return false;
 shader.uniforms.uEleaPuddles=sites;shader.uniforms.uEleaPuddleRain=rain;shader.uniforms.uEleaPuddleTime=time;
 shader.vertexShader="varying vec3 vEleaPuddleWorld;\n"+shader.vertexShader.replace(v,v+"\nvEleaPuddleWorld=(modelMatrix*vec4(transformed,1.)).xyz;");
 shader.fragmentShader=`varying vec3 vEleaPuddleWorld;
 uniform vec4 uEleaPuddles[10];uniform float uEleaPuddleRain,uEleaPuddleTime;
 `+shader.fragmentShader;
 shader.fragmentShader=shader.fragmentShader.replace(f,`
 float eleaPool=0.;vec2 eleaPoolOffset=vec2(0.);float eleaPoolPhase=0.;
 if(uEleaWetGround>.32&&length(vViewPosition)<17.){
  for(int i=0;i<10;i++){
   vec4 site=uEleaPuddles[i];if(site.w<=0.)continue;
   vec2 off=(vEleaPuddleWorld.xz-site.xz)/site.w;
   float rad=length(off),edge=1.+.10*sin(off.x*8.+off.y*4.)+.07*cos(off.y*11.-off.x*3.);
   float candidate=(1.-smoothstep(.78*edge,edge,rad))*(1.-smoothstep(.07,.23,abs(vEleaPuddleWorld.y-site.y)));
   if(candidate>eleaPool){eleaPool=candidate;eleaPoolOffset=off;eleaPoolPhase=dot(site.xz,vec2(.13,.27));}
  }
  eleaPool*=smoothstep(.32,.72,uEleaWetGround)*(1.-smoothstep(9.,16.,length(vViewPosition)));
  diffuseColor.rgb*=mix(vec3(1.),vec3(.61,.67,.72),eleaPool*.75);
  roughnessFactor=mix(roughnessFactor,min(roughnessFactor,.16),eleaPool*.85);
 }
 ${f}
 `);
 shader.fragmentShader=shader.fragmentShader.replace(n,`
 if(eleaPool>.001){
  float phase=fract(uEleaPuddleTime*1.2+eleaPoolPhase);
  float radius=length(eleaPoolOffset),ring=radius-(.05+.82*phase);
  float wave=cos(ring*64.)*exp(-ring*ring*680.)*(1.-phase)*smoothstep(.02,.10,phase);
  vec2 slope=eleaPoolOffset/max(.06,radius)*wave*.065*uEleaPuddleRain;
  vec3 wetNormal=normalize(mat3(viewMatrix)*vec3(-slope.x,1.,-slope.y));
  normal=normalize(mix(normal,wetNormal,eleaPool*.78));
 }
 ${n}
 `);return true;
}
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
 let mesh=null,splashes=null,root=null,city=null,elapsed=0,drift=0,lastScan=-Infinity,inside=false,siteCount=0;
 const poolUniform={value:Array.from({length:PUDDLE_LIMIT},()=>new T.Vector4(0,0,0,0))};
 const localEye=new T.Vector3(),siteWorld=new T.Vector3(),lastSiteEye=new T.Vector3(Infinity,Infinity,Infinity);
 const wetness={value:0},rainAmount={value:0},rippleTime={value:0},patched=new Map(),eye=new T.Vector3(),count=rainBudget(mobile);
 function scan(){
  if(!root)return;
  const seen=new Set();root.traverse(n=>{for(const mat of Array.isArray(n.material)?n.material:[n.material]){
   const kind=mat?.userData?.eleaRainWater===true?"water":mat?.userData?.eleaWetGround===true&&!mat.transparent?"ground":null;
   if(!mat?.isMeshStandardMaterial||!kind||seen.has(mat))continue;seen.add(mat);
   const prior=patched.get(mat);if(prior&&mat.onBeforeCompile===prior.hook)continue;
   // Localities may replace their compile hook when textures finish streaming.
   const before=mat.onBeforeCompile,key=mat.customProgramCacheKey;
   const hook=function(shader,renderer){before.call(this,shader,renderer);if(kind==="water")patchRainWater(shader,rainAmount,rippleTime);else if(patchWetGround(shader,wetness))patchPuddleGround(shader,poolUniform,rainAmount,rippleTime);};
   mat.onBeforeCompile=hook;mat.customProgramCacheKey=function(){return key.call(this)+"|elea-rain-v15-"+kind;};mat.needsUpdate=true;
   patched.set(mat,{before,key,hook,kind});
  }});
  for(const [mat,entry] of patched)if(!seen.has(mat)){if(mat.onBeforeCompile===entry.hook){mat.onBeforeCompile=entry.before;mat.customProgramCacheKey=entry.key;mat.needsUpdate=true;}patched.delete(mat);}
 }
 function configure(region){
  if(!enabled)return;city=region;root=city.root;scan();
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
  const sg=new T.BufferGeometry(),positions2=new T.BufferAttribute(new Float32Array(PUDDLE_LIMIT*3*3),3),seeds2=new T.BufferAttribute(new Float32Array(PUDDLE_LIMIT*3),1);
  positions2.setUsage(T.DynamicDrawUsage);sg.setAttribute("position",positions2);sg.setAttribute("splashSeed",seeds2);
  for(let i=0;i<seeds2.count;i++)seeds2.setX(i,siteSeed(i+11,83));
  sg.setDrawRange(0,0);
  const sm=new T.ShaderMaterial({transparent:true,depthWrite:false,depthTest:true,uniforms:{uTime:rippleTime,uRain:rainAmount,uWet:wetness,uDay:{value:1}},
   vertexShader:`attribute float splashSeed;uniform float uTime,uRain,uWet;varying float vAlpha;
    void main(){float a=splashSeed*6.283185,p=fract(uTime*1.65+splashSeed*13.);
     vec3 q=position+vec3(cos(a)*p*.12,4.*p*(1.-p)*.10,sin(a)*p*.12);
     vec4 mv=viewMatrix*vec4(q,1.);float distance=length(mv.xyz);
     vAlpha=(1.-p)*smoothstep(.01,.12,p)*uRain*smoothstep(.32,.72,uWet)*(1.-smoothstep(6.,12.,distance))*.50;
     gl_PointSize=clamp(9./max(distance,1.),1.,2.3);gl_Position=projectionMatrix*mv;}`,
   fragmentShader:`uniform float uDay;varying float vAlpha;void main(){float a=1.-smoothstep(.18,.5,length(gl_PointCoord-.5));gl_FragColor=vec4(mix(vec3(.27,.35,.45),vec3(.75,.82,.84),uDay),vAlpha*a);
   #include <tonemapping_fragment>
   #include <colorspace_fragment>
   }`});
  splashes=new T.Points(sg,sm);splashes.name="ELEA wet ground micro splash preview";splashes.frustumCulled=false;splashes.visible=false;splashes.userData.eleaReflectionExclude=true;scene.add(splashes);
 }
 function updateSites(){
  if(!city||!splashes)return;
  localEye.copy(eye);root.worldToLocal(localEye);
  if(localEye.distanceToSquared(lastSiteEye)<2.25)return;
  lastSiteEye.copy(localEye);
  const sites=puddleSites(city.heightAt,city.regionBounds,localEye.toArray(),city.interiorZones||[]);
  siteCount=sites.length;
  const pos=splashes.geometry.attributes.position;
  for(let i=0;i<PUDDLE_LIMIT;i++){
   const site=sites[i],u=poolUniform.value[i];
   if(!site){u.set(0,0,0,0);continue;}
   siteWorld.set(site.x,site.y,site.z);root.localToWorld(siteWorld);u.set(siteWorld.x,siteWorld.y,siteWorld.z,site.r);
   for(let k=0;k<3;k++){const a=siteSeed(i*3+k,91)*Math.PI*2,rad=site.r*.38;pos.setXYZ(i*3+k,siteWorld.x+Math.cos(a)*rad,siteWorld.y+.035,siteWorld.z+Math.sin(a)*rad);}
  }
  pos.needsUpdate=true;splashes.geometry.setDrawRange(0,siteCount*3);
 }
 function update(dt,weather,time,isInside){
  inside=!!isInside;if(!mesh)return;
  wetness.value=Math.max(0,Math.min(1,weather?.wetness??0));
  const step=Math.max(0,Math.min(.1,dt||0));elapsed+=step;drift+=step*(weather?.wind??1);const u=mesh.material.uniforms;
  // Integrate wind velocity instead of multiplying elapsed time by changing wind.
  rainAmount.value=weather?.rain??0;rippleTime.value=elapsed;u.uTime.value=elapsed;u.uDrift.value=drift;u.uRain.value=weather?.rain??0;u.uWind.value=weather?.wind??1;u.uDay.value=time?.daylight??1;
  camera.getWorldPosition(eye);mesh.visible=!inside&&u.uRain.value>.01;
  if(wetness.value>.32&&!inside)updateSites();
  if(splashes){splashes.material.uniforms.uDay.value=time?.daylight??1;splashes.visible=mesh.visible&&wetness.value>.32&&siteCount>0;}
  if(elapsed-lastScan>3){scan();lastScan=elapsed;}
 }
 function dispose(){if(splashes){scene.remove(splashes);splashes.geometry.dispose();splashes.material.dispose();splashes=null;}city=null;siteCount=0;if(mesh){scene.remove(mesh);mesh.geometry.dispose();mesh.material.dispose();mesh=null;}for(const [mat,entry] of patched){if(mat.onBeforeCompile===entry.hook){mat.onBeforeCompile=entry.before;mat.customProgramCacheKey=entry.key;mat.needsUpdate=true;}}patched.clear();root=null;}
 return {configure,update,dispose,snapshot:()=>({enabled:!!mesh,visible:!!mesh&&mesh.visible,segments:mesh?count:0,wetMaterials:[...patched.values()].filter(v=>v.kind==="ground").length,rippleMaterials:[...patched.values()].filter(v=>v.kind==="water").length,wetness:wetness.value,puddleSites:siteCount,puddleLimit:PUDDLE_LIMIT,splashVisible:!!splashes&&splashes.visible,puddleMode:"sampled-shallow-terrain-ibl",inside})};
}
