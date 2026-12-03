// One scene target and one fullscreen pass; no composer depth aliasing.
export function createRenderPipeline(T,renderer,scene,camera,{mobile=false,sun=null,forceSafe=false}={}){
 let target=null,material=null,geometry=null,quadScene=null,quadCamera=null,scale=mobile?.78:1;
 let profile={},status="direct-render",reason=null,lastFrame=0,averageMs=0,slowFrames=0,sampleCount=0,renderMs=0,drawCalls=0,triangles=0,disposed=false,validateGpu=true,rendered=false;
 const size=new T.Vector2(),mode=new URLSearchParams(window.location.search).get("render"),canvas=renderer.domElement,originalFilter=canvas.style.filter;
 const sunWorld=new T.Vector3(),sunTarget=new T.Vector3(),sunDir=new T.Vector3(),sunView=new T.Vector3(),cameraWorld=new T.Vector3();
 const classic=mode==="classic";
 let fogBase=0,inside=false,shaftVisible=false;
 function cssGrade(enabled){canvas.style.filter=enabled?`contrast(${Math.min(1.10,profile.contrast??1.06)}) saturate(${Math.min(1.08,profile.saturation??1.04)})`:originalFilter;}
 function free(){target?.dispose();material?.dispose();geometry?.dispose();target=material=geometry=quadScene=quadCamera=null;rendered=false;}
 function fallback(message){renderer.setRenderTarget(null);free();reason=message;status="direct-render-graded-fallback";cssGrade(true);}
 function resize(){
  if(!target)return;
  renderer.getSize(size);const ratio=Math.min(renderer.getPixelRatio(),mobile?1:1.25)*scale;
  const w=Math.max(1,Math.round(size.x*ratio)),h=Math.max(1,Math.round(size.y*ratio));
  target.setSize(w,h);material.uniforms.uPixel.value.set(1/w,1/h);validateGpu=true;rendered=false;
 }
 function configure(p={}){
  profile=p;if(!material){if(status==="direct-render-graded-fallback")cssGrade(true);return;}
  const u=material.uniforms;
  u.uContrast.value=classic?1:(p.contrast??1.12);u.uSaturation.value=classic?1:(p.saturation??1.06);u.uVignette.value=classic?0:(p.vignette??.08);
  u.uAO.value=classic?0:(p.ao??.28)*(mobile?.65:1);u.uBloom.value=classic||mobile?0:(p.bloom??.10);u.uSplitTone.value=classic?0:Math.max(.32,p.splitTone??.32);
  const h=p.heightFog||{},r=p.godRays||{};
  fogBase=Number.isFinite(h.base)?h.base:0;
  u.uFogDensity.value=classic?0:Math.max(0,Math.min(.012,h.density??.0022));
  u.uFogFalloff.value=Math.max(.001,Math.min(.1,h.falloff??.022));
  u.uFogBase.value=fogBase;
  u.uFogColor.value.set(h.color??scene.fog?.color??0x9aafc3);
  u.uShaftStrength.value=classic?0:Math.max(0,Math.min(.25,r.strength??.14))*(mobile?.55:1);
  u.uShaftColor.value.copy(sun?.color??new T.Color(0xffe4ba));
 }
 async function initialize(p={}){
  free();profile=p;cssGrade(false);if(disposed)return;reason=null;
  if(forceSafe){status="direct-render-gpu-safe";reason="Safe WebGL context: optional cinematic buffers disabled";return;}
  if(mode==="direct"||mobile){status=mobile?"direct-render-mobile-safe":"direct-render-requested";reason=mobile?"Mobile memory budget; native cinematic lighting without HDR target":null;return;}
  if(!renderer.capabilities.isWebGL2||!renderer.extensions.has("EXT_color_buffer_float")){fallback("HDR render target unsupported");return;}
  try{
   target=new T.WebGLRenderTarget(1,1,{type:T.HalfFloatType,depthBuffer:true,stencilBuffer:false,minFilter:T.LinearFilter,magFilter:T.LinearFilter});
   target.texture.name="ELEA linear cinematic scene";
   target.depthTexture=new T.DepthTexture(1,1,T.UnsignedIntType);target.depthTexture.minFilter=T.NearestFilter;target.depthTexture.magFilter=T.NearestFilter;
   material=new T.ShaderMaterial({
    depthWrite:false,depthTest:false,toneMapped:true,
    uniforms:{uScene:{value:target.texture},uDepth:{value:target.depthTexture},uPixel:{value:new T.Vector2(1,1)},uNear:{value:camera.near},uFar:{value:camera.far},uContrast:{value:1.12},uSaturation:{value:1.06},uVignette:{value:.08},uAO:{value:.28},uBloom:{value:.10},uSplitTone:{value:.16},uSamples:{value:mobile?4:8},uInvProjection:{value:new T.Matrix4()},uCameraWorld:{value:new T.Matrix4()},uFogColor:{value:new T.Color()},uFogDensity:{value:0},uWeatherMist:{value:0},uFogFalloff:{value:.022},uFogBase:{value:0},uOutdoor:{value:1},uSunUv:{value:new T.Vector2()},uShaftStrength:{value:0},uShaftVisible:{value:0},uShaftColor:{value:new T.Color()},uSunDirection:{value:new T.Vector3(0,1,0)},uCloud:{value:new T.Vector4(0,0,.52,0)},uShaftSamples:{value:mobile?4:8}},
    vertexShader:`varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}`,
    fragmentShader:`uniform sampler2D uScene,uDepth;uniform vec2 uPixel;uniform float uNear,uFar,uContrast,uSaturation,uVignette,uAO,uBloom,uSplitTone;uniform int uSamples,uShaftSamples;uniform mat4 uInvProjection,uCameraWorld;uniform vec3 uFogColor,uShaftColor,uSunDirection;uniform vec4 uCloud;uniform float uFogDensity,uWeatherMist,uFogFalloff,uFogBase,uOutdoor,uShaftStrength,uShaftVisible;uniform vec2 uSunUv;varying vec2 vUv;
    float eleaLum(vec3 c){return dot(c,vec3(.2126,.7152,.0722));}
    float linearZ(float d){return uNear*uFar/max(.00001,uFar-d*(uFar-uNear));}
    vec3 sceneAt(vec2 uv){return texture2D(uScene,clamp(uv,0.,1.)).rgb;}
    vec3 bright(vec3 c){return c*smoothstep(1.1,2.8,eleaLum(c));}
    // Integral of the clamped exponential density across the complete camera ray.
    float densityPrimitive(float h){
      return h<=0.?h:(1.-exp(-h*uFogFalloff))/uFogFalloff;
    }
    float meanAirDensity(float a,float b){
      a-=uFogBase;b-=uFogBase;
      float dy=b-a;
      if(abs(dy)<.1)return exp(-max(0.,(a+b)*.5)*uFogFalloff);
      return clamp((densityPrimitive(b)-densityPrimitive(a))/dy,0.,1.);
    }
    vec3 worldAt(vec2 uv,float depth){
      vec4 v=uInvProjection*vec4(uv*2.-1.,depth*2.-1.,1.);
      return (uCameraWorld*vec4(v.xyz/max(v.w,.000001),1.)).xyz;
    }
    float cloudHash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
    float cloudNoise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(cloudHash(i),cloudHash(i+vec2(1,0)),f.x),mix(cloudHash(i+vec2(0,1)),cloudHash(i+vec2(1,1)),f.x),f.y);}
    float cloudField(vec2 p){float n=.55*cloudNoise(p);p=p*2.03+17.;n+=.27*cloudNoise(p);p=p*2.09+13.;n+=.13*cloudNoise(p);${mobile?"":"p=p*2.07+7.;n+=.065*cloudNoise(p);"}return n;}
    void main(){
      vec3 c=sceneAt(vUv);float d=texture2D(uDepth,vUv).r,z=linearZ(d);
      // Project the moving sky layer along sunlight onto visible world surfaces.
      // Screen-space attenuation, not a physical direct-light shadow map.
      if(uOutdoor>.5&&uCloud.w>0.&&d<1.&&uSunDirection.y>.10){
        vec3 hit=worldAt(vUv,d);float above=uCloud.x-hit.y;
        if(above>0.&&z<1800.){
          vec2 cp=(hit.xz+uSunDirection.xz*(above/uSunDirection.y))*.00165+vec2(uCloud.y*.007,uCloud.y*.003);
          float cloudShadow=smoothstep(uCloud.z,uCloud.z+.17,cloudField(cp));
          c*=1.-cloudShadow*uCloud.w*(1.-smoothstep(1000.,1800.,z));
        }
      }
      if(uOutdoor>.5&&(uFogDensity>0.||uWeatherMist>0.)&&d<1.&&z>2.){
        vec3 eye=uCameraWorld[3].xyz,hit=worldAt(vUv,d);
        vec3 deltaWorld=hit-eye;
        float distanceWorld=max(length(deltaWorld),.001);
        float density=meanAirDensity(eye.y,hit.y);
        float optical=uFogDensity*density*min(distanceWorld,3000.)*smoothstep(8.,60.,z);
        // Local weather haze is distinct from the large-scale terrain altitude layer.
        optical+=uWeatherMist*.010*min(distanceWorld,180.)*(.45+.55*density)*smoothstep(2.,16.,z);
        float fog=1.-exp(-optical);
        // Bounded directional scattering inspired by Rayleigh + forward Mie phase.
        // Not a full physical atmosphere solver; no additional buffers.
        float mu=clamp(dot(deltaWorld/distanceWorld,uSunDirection),-1.,1.);
        float rayleigh=.75*(1.+mu*mu);
        float g=.65;
        float mie=(1.-g*g)/pow(max(.12,1.+g*g-2.*g*mu),1.5);
        vec3 air=mix(uFogColor*(.86+.14*rayleigh),uShaftColor*.78,min(.23,mie*.045));
        air=mix(air,uFogColor,uWeatherMist*.65);
        c=mix(c,air,min(fog,.58+uWeatherMist*.12));
      }
      if(uAO>.001&&d<.99999&&z<70.){
       // Two metric-scaled rings; existing depth target and eight taps, no extra render pass.
       float occ=0.,weight=0.,radius=clamp(.48/(max(z,.5)*uPixel.y),2.,22.);
       for(int i=0;i<8;i++){if(i>=uSamples)break;
        float angle=float(i)*2.399963;float ring=mod(float(i),2.)<.5?.42:1.;
        vec2 off=vec2(cos(angle),sin(angle))*uPixel*radius*ring;
        vec2 uv=clamp(vUv+off,0.,1.);float nd=texture2D(uDepth,uv).r;
        float n=linearZ(nd),delta=z-n,reach=.32+ring*.95;
        float sampleWeight=nd<.99999?1.:0.;
        occ+=sampleWeight*smoothstep(.025,.12,delta)*(1.-smoothstep(reach*.55,reach,delta));weight+=sampleWeight;
       }
       c*=1.-clamp(occ/max(weight,1.)*uAO*1.45*(1.-smoothstep(35.,70.,z)),0.,.40);
      }
      if(uBloom>.001){vec2 r=uPixel*3.5;vec3 glow=bright(sceneAt(vUv+vec2(r.x,0.)))+bright(sceneAt(vUv-vec2(r.x,0.)))+bright(sceneAt(vUv+vec2(0.,r.y)))+bright(sceneAt(vUv-vec2(0.,r.y)));c+=glow*uBloom*.25;}
      // Screen-space solar shafts: depth-masked sky samples, not physical volumetric scattering.
      if(uOutdoor>.5&&uShaftVisible>.5&&uShaftStrength>.001){
        vec2 delta=uSunUv-vUv;float radial=1.-smoothstep(.06,.72,length(delta));
        if(radial>.001){
          float light=0.,weights=0.;
          for(int i=0;i<8;i++){if(i>=uShaftSamples)break;
            float t=(float(i)+.5)/float(uShaftSamples);
            vec2 uv=vUv+delta*t*.94;
            float w=1.-t*.55;
            if(all(greaterThanEqual(uv,vec2(0.)))&&all(lessThanEqual(uv,vec2(1.)))){
              float sky=step(.9999998,texture2D(uDepth,uv).r);
              light+=sky*w;
            }
            weights+=w;
          }
          c+=uShaftColor*radial*(light/max(weights,.001))*uShaftStrength;
        }
      }
      float lum=eleaLum(c);c=mix(vec3(lum),c,uSaturation);
      float shadow=1.-smoothstep(.06,.48,lum),highlight=smoothstep(.22,1.15,lum);
      c*=mix(vec3(1.),vec3(.83,.96,1.13),shadow*uSplitTone);
      c*=mix(vec3(1.),vec3(1.13,1.035,.84),highlight*uSplitTone);
      c=max(vec3(0.),c*(1.+(uContrast-1.)*(1.-exp(-lum*3.)))-(uContrast-1.)*.028);
      vec2 q=(vUv-.5)*2.;c*=1.-uVignette*smoothstep(.33,1.45,dot(q,q));
      gl_FragColor=vec4(c,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`
   });
   geometry=new T.PlaneGeometry(2,2);const quad=new T.Mesh(geometry,material);quad.frustumCulled=false;quadScene=new T.Scene();quadScene.add(quad);quadCamera=new T.Camera();
   configure(p);resize();status=mobile?"cinematic-single-pass-mobile":"cinematic-single-pass-desktop";
  }catch(e){fallback(String(e.message||e));console.warn("ELEA cinematic init",e);}
 }
 function updateAtmosphere(){
  if(!material)return;
  const u=material.uniforms;
  camera.updateMatrixWorld();
  u.uInvProjection.value.copy(camera.projectionMatrixInverse);
  u.uCameraWorld.value.copy(camera.matrixWorld);
  u.uOutdoor.value=inside?0:1;
  shaftVisible=false;
  if(sun){
    sun.getWorldPosition(sunWorld);sun.target.getWorldPosition(sunTarget);
    sunDir.copy(sunWorld).sub(sunTarget).normalize();
    u.uSunDirection.value.copy(sunDir);
  }
  if(sun&&!inside&&u.uShaftStrength.value>0){
    camera.getWorldPosition(cameraWorld);
    sunView.copy(cameraWorld).addScaledVector(sunDir,1000).applyMatrix4(camera.matrixWorldInverse);
    if(sunView.z<-.1){
      sunView.applyMatrix4(camera.projectionMatrix);
      shaftVisible=Math.abs(sunView.x)<1.2&&Math.abs(sunView.y)<1.2;
      u.uSunUv.value.set(sunView.x*.5+.5,sunView.y*.5+.5);
    }
  }
  u.uShaftVisible.value=shaftVisible?1:0;
 }
 function render(dt=0){
  const now=performance.now();
  if(lastFrame&&dt>0){const elapsed=now-lastFrame;if(elapsed<180){averageMs=averageMs?averageMs*.94+elapsed*.06:elapsed;sampleCount++;if(sampleCount>90&&averageMs>43)slowFrames++;else slowFrames=Math.max(0,slowFrames-1);if(target&&slowFrames>45&&scale>.62){scale=Math.max(.62,scale-.14);slowFrames=0;resize();}}}
  lastFrame=now;
  const previous=renderer.info.autoReset;renderer.info.autoReset=false;renderer.info.reset();
  try{
   if(target){
    try{
     const gl=renderer.getContext();
     if(validateGpu)for(let i=0;i<8&&gl.getError()!==gl.NO_ERROR;i++){}
     updateAtmosphere();
     renderer.setRenderTarget(target);
     if(validateGpu&&gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw Error("Cinematic framebuffer incomplete");
     renderer.clear();renderer.render(scene,camera);
     renderer.setRenderTarget(null);renderer.clear();renderer.render(quadScene,quadCamera);
     if(validateGpu){validateGpu=false;const error=gl.getError();if(error!==gl.NO_ERROR)throw Error("Cinematic WebGL error 0x"+error.toString(16));if(renderer.info.programs?.some(p=>p.diagnostics?.runnable===false))throw Error("Shader program reported a compile/link failure");}
     rendered=true;
    }catch(e){fallback(String(e.message||e));renderer.render(scene,camera);console.warn("ELEA cinematic fallback",e);}
   }else{renderer.setRenderTarget(null);renderer.render(scene,camera);}
  }finally{renderMs=performance.now()-now;drawCalls=renderer.info.render.calls;triangles=renderer.info.render.triangles;renderer.info.autoReset=previous;}
 }
 return {initialize,configure,render,resize,setTimeState(s,weather=null){if(!material||!s)return;const u=material.uniforms;u.uFogColor.value.copy(scene.fog?.color??new T.Color(0x9aafc3));u.uShaftColor.value.copy(sun?.color??new T.Color(0xffe4ba));u.uShaftStrength.value=classic?0:Math.max(0,Math.min(.25,profile.godRays?.strength??.14))*s.sunlight*(1-.85*(weather?.overcast??0));u.uFogDensity.value=classic?0:Math.max(0,Math.min(.012,profile.heightFog?.density??.0022));u.uWeatherMist.value=classic?0:Math.max(0,Math.min(1,weather?.mist??0));u.uSplitTone.value=classic?0:Math.max(.32,profile.splitTone??.32)*(.5+.5*s.daylight);},setCloudState(c){if(material)material.uniforms.uCloud.value.set(c?.height??0,c?.time??0,c?.coverage??.52,classic?0:(c?.strength??0));},setInterior(value){inside=!!value;},snapshot:()=>({status,reason,scale,postRendered:rendered,bloom:!!target&&!mobile&&!classic,contactAO:!!target&&!classic,aoModel:target&&!classic?"two-ring-depth-contact-v7":"disabled",heightFog:!!target&&!classic,weatherMist:material?.uniforms.uWeatherMist.value??0,atmosphereModel:target&&!classic?"integrated-height-density-directional-scatter":"disabled",solarShafts:!!target&&!classic,shaftVisible,cloudShadows:!!material&&material.uniforms.uCloud.value.w>0&&!inside,interior:inside,postAA:false,avgFrameMs:averageMs||null,cpuRenderSubmitMs:renderMs,drawCalls,triangles}),dispose(){disposed=true;free();cssGrade(false);}};
}
// Keep the existing light's direction, but focus a small shadow volume around the active player.
export function createTrackingShadows(T,scene,sun,mobile=false){
 const direction=new T.Vector3(),focus=new T.Vector3(),last=new T.Vector3(Infinity,Infinity,Infinity);
 scene.add(sun.target);
 function configure(){
  direction.copy(sun.position).sub(sun.target.position).normalize().multiplyScalar(155);
  const extent=mobile?23:32;const c=sun.shadow.camera;
  sun.shadow.mapSize.set(mobile?512:2048,mobile?512:2048);c.left=-extent;c.right=extent;c.top=extent;c.bottom=-extent;c.near=1;c.far=310;c.updateProjectionMatrix();
  sun.shadow.bias=-.00012;sun.shadow.normalBias=.018;sun.shadow.radius=2;last.set(Infinity,Infinity,Infinity);
 }
 function update(position,newDirection=null){
  const changed=!!newDirection&&direction.clone().normalize().distanceToSquared(newDirection)>.000001;
  if(newDirection)direction.copy(newDirection).normalize().multiplyScalar(155);
  if(!position||(!changed&&last.distanceToSquared(position)<.64))return;
  last.copy(position);focus.copy(position);sun.target.position.copy(focus);sun.position.copy(focus).add(direction);sun.target.updateMatrixWorld();sun.updateMatrixWorld();
 }
 return {configure,update,dispose(){scene.remove(sun.target);}};
}
