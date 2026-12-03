import {patchFoliageWind,canWindNode} from "./foliage-wind.mjs?v=cinematic-wind-v8-20261202";
// Original shared cinematic enhancement; no additional render targets or downloaded assets.
// Clouds are a projected procedural layer, not true volumetric ray marching.
// Foliage transmission and sky/ground bounce are bounded approximations, not physical GI.
export function foliageCandidate(node,material,region){
 if(!node?.isMesh||!material?.isMeshStandardMaterial||!material.map||!(material.alphaTest>0))return false;
 if(material.userData?.eleaFoliage===true)return true;
 for(let n=node;n;n=n.parent){if(n.userData?.eleaFoliage===true)return true;}
 // Transitional compatibility for older already-approved assets; not region-specific.
 return /leaf|leaves|needle|foliage|grass/i.test(material.name||"");
}
export function createLivingLight(T,scene,camera,sun,hemisphere,{mobile=false,search="",manageHemisphere=true}={}){
 const params=new URLSearchParams(search),classic=params.get("render")==="classic",volumeRequested=params.get("clouds")==="volume",cloudOverride=params.get("clouds")==="1"||volumeRequested,volume=volumeRequested&&!mobile;
 const windTime={value:0},windStrength={value:0},leafWet={value:0};
 const wetAllowed=!classic&&["rain","dynamic","storm"].includes(params.get("weather"));let windBase=0,coverageBase=.52;
 const windAllowed=!classic&&params.get("wind")!=="0";
 const original=new Map(),windDepths=new Map(),windNodes=new Map();let mesh=null,baseIntensity=hemisphere.intensity,inside=false,elapsed=0,cloudStatus="not-configured",enabled=false;
 const lightPosition=new T.Vector3(),lightTarget=new T.Vector3(),cameraPosition=new T.Vector3(),cloudNight=new T.Color(0x283750),cloudShade=new T.Color(0x111928),stormColor=new T.Color(0xc3d6f7);
 function applyFoliage(root,region){
  if(classic)return;
  const blocked=new Set();root?.traverse(node=>{for(const m of Array.isArray(node.material)?node.material:[node.material])if(foliageCandidate(node,m,region)&&!canWindNode(node,m)&&!windNodes.has(node))blocked.add(m);});
  root?.traverse(node=>{
   for(const m of Array.isArray(node.material)?node.material:[node.material]){
    if(!foliageCandidate(node,m,region))continue;
    const animate=windAllowed&&canWindNode(node,m)&&!blocked.has(m);
    if(original.has(m)){
     if(animate&&original.get(m).wind&&!windNodes.has(node))attachDepth(node,m);
     continue;
    }
    const before=m.onBeforeCompile,key=m.customProgramCacheKey,baseKey=key.call(m);
    const strength=mobile?".27":".42";
    m.onBeforeCompile=function(shader,renderer){
      before.call(this,shader,renderer);
      if(animate)patchFoliageWind(shader,windTime,windStrength);
      if(wetAllowed&&shader.fragmentShader.includes("#include <metalnessmap_fragment>")){
       shader.uniforms.uEleaLeafWet=leafWet;shader.fragmentShader="uniform float uEleaLeafWet;\n"+shader.fragmentShader;
       shader.fragmentShader=shader.fragmentShader.replace("#include <metalnessmap_fragment>","diffuseColor.rgb*=mix(vec3(1.),vec3(.83,.88,.86),uEleaLeafWet);roughnessFactor=mix(roughnessFactor,min(roughnessFactor,.39),uEleaLeafWet*.56);\n#include <metalnessmap_fragment>");
      }
      const chunk="#include <lights_fragment_end>";
      if(!shader.fragmentShader.includes(chunk))return;
      // Keep alpha cutouts, existing PBR maps, dry meadow hook, normals and shadows.
      // Bounded modulation of existing indirect light, not self-emission.
      shader.fragmentShader=shader.fragmentShader.replace(chunk,chunk+`
       #if NUM_DIR_LIGHTS > 0
        vec3 eleaLeafSun = normalize(directionalLights[0].direction);
        vec3 eleaLeafEye = normalize(vViewPosition);
        float eleaLeafBack = pow(max(0.,dot(-eleaLeafEye,eleaLeafSun)),2.);
        float eleaLeafEdge = 1.-abs(dot(normal,eleaLeafSun));
        float eleaTransmit=${strength}*eleaLeafBack*(.35+.65*eleaLeafEdge);
        // Warm transmitted fill is bounded by existing diffuse light, never emissive.
        reflectedLight.indirectDiffuse *= 1.+vec3(1.0,.86,.58)*eleaTransmit;
       #endif
      `);
    };
    m.customProgramCacheKey=function(){return baseKey+"|elea-leaf-v8-"+strength+(animate?"-wind":"")+(wetAllowed?"-wet-v14":"");};
    original.set(m,{before,key,wind:animate});m.needsUpdate=true;if(animate)attachDepth(node,m);
   }
  });
 }
 function attachDepth(node,m){
  if(windNodes.has(node))return;
  let depth=windDepths.get(m);
  if(!depth){
   depth=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,map:m.map,alphaMap:m.alphaMap,alphaTest:m.alphaTest,side:m.side});
   depth.onBeforeCompile=shader=>patchFoliageWind(shader,windTime,windStrength);
   depth.customProgramCacheKey=()=>"elea-foliage-wind-depth-v8";windDepths.set(m,depth);
  }
  windNodes.set(node,node.customDepthMaterial);node.customDepthMaterial=depth;
 }
 function cloudLayer(profile){
  coverageBase=profile.cloudCoverage??.52;
  const geometry=new T.SphereGeometry(4400,32,16);
  const material=new T.ShaderMaterial({
   side:T.BackSide,transparent:true,depthWrite:false,depthTest:true,fog:false,toneMapped:true,
   uniforms:{uTime:{value:0},uEye:{value:new T.Vector3()},uSun:{value:new T.Vector3(0,1,0)},uHeight:{value:(profile.cloudBase??0)+Math.max(300,profile.cloudHeight??650)},uCoverage:{value:profile.cloudCoverage??.52},uLight:{value:new T.Color(0xffecd6)},uShade:{value:new T.Color(0x8495a7)},uOpacity:{value:cloudOverride?.64:.87},uThickness:{value:Math.max(100,Math.min(420,profile.cloudThickness??230))}},
   vertexShader:`varying vec3 vRay;void main(){vRay=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
   fragmentShader:`varying vec3 vRay;
    uniform float uTime,uHeight,uCoverage,uOpacity,uThickness;uniform vec3 uEye,uSun,uLight,uShade;
    float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
    float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
    float fbm(vec2 p){float n=.55*noise(p);p=p*2.03+17.;n+=.27*noise(p);p=p*2.09+13.;n+=.13*noise(p);
    ${mobile?"":"p=p*2.07+7.;n+=.065*noise(p);"} return n;}
    float volumeDensity(vec3 p,float h){
      float envelope=smoothstep(0.,.20,h)*(1.-smoothstep(.68,1.,h));
      vec2 drift=vec2(uTime*.007,uTime*.003);
      float field=fbm(p.xz*.00165+drift+vec2(h*.21,-h*.16));
      float detail=noise(p.xz*.008+vec2(h*4.3,h*2.7));
      return max(0.,(field-uCoverage+.06)*5.+(detail-.5)*.30)*envelope;
    }
    void main(){
      vec3 ray=normalize(vRay);if(ray.y<.045)discard;
      float above=uHeight-uEye.y;if(above<=0.)discard;
      ${volume?`
      // Bounded volume integration in a 3D density slab, viewed from below.
      float start=above/ray.y,stepLength=min(uThickness/ray.y/8.,450.);
      vec3 sum=vec3(0.);float trans=1.;
      for(int j=0;j<8;j++){
        vec3 pos=uEye+ray*(start+(float(j)+.5)*stepLength);
        float h=(pos.y-uHeight)/uThickness;
        float den=volumeDensity(pos,h);
        if(den>.001){
          float shade=volumeDensity(pos+uSun*80.,clamp(h+uSun.y*80./uThickness,0.,1.));
          float lit=clamp(.82-shade*.65+h*.22,.15,1.);
          float a=1.-exp(-den*stepLength*.012);
          sum+=trans*a*mix(uShade,uLight,lit);trans*=1.-a;
        }
      }
      float alpha=(1.-trans)*smoothstep(.045,.19,ray.y)*uOpacity;
      if(alpha<.012)discard;
      gl_FragColor=vec4(sum/max(1.-trans,.001),alpha);
      `:`
      float t=above/max(ray.y,.045);
      vec2 p=(uEye.xz+ray.xz*t)*.00165+vec2(uTime*.007,uTime*.003);
      float field=fbm(p);
      float opacity=smoothstep(uCoverage,uCoverage+.17,field)*smoothstep(.045,.19,ray.y)*uOpacity;
      if(opacity<.012)discard;
      float lit=clamp(.5+(field-fbm(p+uSun.xz*.28))*3.,0.,1.);
      vec3 c=mix(uShade,uLight,lit);
      gl_FragColor=vec4(c,opacity);
      `}
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`
  });
  mesh=new T.Mesh(geometry,material);mesh.name="ELEA procedural cloud layer (candidate)";mesh.frustumCulled=false;mesh.renderOrder=-10;scene.add(mesh);
 }
 function configure(root,region,profile={},skyStatus){
  baseIntensity=hemisphere.intensity;enabled=!classic;
  windBase=windAllowed?Math.max(0,Math.min(.14,profile.wind?.strength??(mobile?.045:.075))):0;windStrength.value=windBase;
  if(classic){cloudStatus="classic-disabled";return;}
  applyFoliage(root,region);
  // Preserve actual HDR panoramas by default: do not paint a second sky over them.
  if(skyStatus?.status==="loaded-hdr-pmrem"&&!cloudOverride)cloudStatus="existing-hdri-preserved";
  else{cloudLayer(profile);cloudStatus=volume?"volumetric-slab-preview":"procedural-moving-layer";}
  update(0,false);
 }
 function update(dt,isInside,timeState=null,weather=null){
  if(!enabled)return;
  inside=!!isInside;
  // Reuse the existing hemisphere rather than adding lights or changing PBR exposure.
  if(manageHemisphere)hemisphere.intensity=baseIntensity*(inside?1:1.10);
  elapsed=(elapsed+Math.max(0,Math.min(.1,dt||0)))%100000;windTime.value=elapsed;windStrength.value=Math.min(.14,windBase*(weather?.wind??1));leafWet.value=wetAllowed?(weather?.wetness??0):0;
  if(!mesh)return;
  mesh.visible=!inside;if(inside)return;
  camera.getWorldPosition(cameraPosition);mesh.position.copy(cameraPosition);
  sun.getWorldPosition(lightPosition);sun.target.getWorldPosition(lightTarget);
  mesh.material.uniforms.uSun.value.copy(lightPosition).sub(lightTarget).normalize();
  mesh.material.uniforms.uEye.value.copy(cameraPosition);
  mesh.material.uniforms.uTime.value=elapsed;
  mesh.material.uniforms.uCoverage.value=Math.max(.18,coverageBase-.30*(weather?.overcast??0));
  if(timeState){const u=mesh.material.uniforms;u.uLight.value.setHex(0xffecd6).lerp(cloudNight,timeState.night).lerp(stormColor,(weather?.flash??0)*.9);u.uShade.value.setHex(0x8495a7).lerp(cloudShade,timeState.night).lerp(stormColor,(weather?.flash??0)*.7);}
 }
 function dispose(){
  if(mesh){scene.remove(mesh);mesh.geometry.dispose();mesh.material.dispose();mesh=null;}
  for(const [m,{before,key}] of original){m.onBeforeCompile=before;m.customProgramCacheKey=key;m.needsUpdate=true;}
  for(const [node,depth] of windNodes)node.customDepthMaterial=depth;
  for(const depth of windDepths.values())depth.dispose();windNodes.clear();windDepths.clear();
  original.clear();if(enabled&&manageHemisphere)hemisphere.intensity=baseIntensity;enabled=false;
 }
 function cloudState(){return mesh&&!inside?{height:mesh.material.uniforms.uHeight.value,time:elapsed,coverage:mesh.material.uniforms.uCoverage.value,strength:volume?.12:mobile?.12:.20}:null;}
 return {configure,update,dispose,cloudState,registerFoliage(root){applyFoliage(root);},snapshot:()=>({clouds:cloudStatus,foliageMaterials:original.size,wetFoliageMaterials:wetAllowed?original.size:0,leafWetness:leafWet.value,windMaterials:windDepths.size,windMeshes:windNodes.size,windStrength:windStrength.value,windTime:windTime.value,indirectSkyGroundApproximation:manageHemisphere&&enabled&&!inside,cloudOctaves:mobile?3:4,volumeRequested,volumeSteps:volume?8:0})};
}
