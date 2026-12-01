// One scene target and one fullscreen pass; no composer depth aliasing.
export function createRenderPipeline(T,renderer,scene,camera,{mobile=false}={}){
 let target=null,material=null,geometry=null,quadScene=null,quadCamera=null,scale=mobile?.78:1;
 let profile={},status="direct-render",reason=null,lastFrame=0,averageMs=0,slowFrames=0,sampleCount=0,renderMs=0,drawCalls=0,triangles=0,disposed=false,validateGpu=true,rendered=false;
 const size=new T.Vector2(),mode=new URLSearchParams(window.location.search).get("render"),canvas=renderer.domElement,originalFilter=canvas.style.filter;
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
  u.uContrast.value=p.contrast??1.12;u.uSaturation.value=p.saturation??1.06;u.uVignette.value=p.vignette??.08;
  u.uAO.value=(p.ao??.28)*(mobile?.65:1);u.uBloom.value=mobile?0:(p.bloom??.10);u.uSplitTone.value=p.splitTone??.16;
 }
 async function initialize(p={}){
  free();profile=p;cssGrade(false);if(disposed)return;reason=null;
  if(mode==="direct"||(mobile&&mode!=="cinematic")){status=mobile?"direct-render-mobile-safe":"direct-render-requested";reason=mobile?"Mobile memory budget; cinematic opt-in":null;return;}
  if(!renderer.capabilities.isWebGL2||!renderer.extensions.has("EXT_color_buffer_float")){fallback("HDR render target unsupported");return;}
  try{
   target=new T.WebGLRenderTarget(1,1,{type:T.HalfFloatType,depthBuffer:true,stencilBuffer:false,minFilter:T.LinearFilter,magFilter:T.LinearFilter});
   target.texture.name="ELEA linear cinematic scene";
   target.depthTexture=new T.DepthTexture(1,1,T.UnsignedIntType);target.depthTexture.minFilter=T.NearestFilter;target.depthTexture.magFilter=T.NearestFilter;
   material=new T.ShaderMaterial({
    depthWrite:false,depthTest:false,toneMapped:true,
    uniforms:{uScene:{value:target.texture},uDepth:{value:target.depthTexture},uPixel:{value:new T.Vector2(1,1)},uNear:{value:camera.near},uFar:{value:camera.far},uContrast:{value:1.12},uSaturation:{value:1.06},uVignette:{value:.08},uAO:{value:.28},uBloom:{value:.10},uSplitTone:{value:.16},uSamples:{value:mobile?4:8}},
    vertexShader:`varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}`,
    fragmentShader:`uniform sampler2D uScene,uDepth;uniform vec2 uPixel;uniform float uNear,uFar,uContrast,uSaturation,uVignette,uAO,uBloom,uSplitTone;uniform int uSamples;varying vec2 vUv;
    float eleaLum(vec3 c){return dot(c,vec3(.2126,.7152,.0722));}
    float linearZ(float d){return uNear*uFar/max(.00001,uFar-d*(uFar-uNear));}
    vec3 sceneAt(vec2 uv){return texture2D(uScene,clamp(uv,0.,1.)).rgb;}
    vec3 bright(vec3 c){return c*smoothstep(1.1,2.8,eleaLum(c));}
    void main(){
      vec3 c=sceneAt(vUv);float d=texture2D(uDepth,vUv).r,z=linearZ(d);
      if(d<.99999&&z<55.){
       float occ=0.,radius=clamp(22./max(1.,z),2.,9.);
       for(int i=0;i<8;i++){if(i>=uSamples)break;float angle=float(i)*2.399963;vec2 off=vec2(cos(angle),sin(angle))*uPixel*radius*(.55+.45*float(i+1)/8.);
        float n=linearZ(texture2D(uDepth,clamp(vUv+off,0.,1.)).r),delta=z-n;
        occ+=smoothstep(.028,.13,delta)*(1.-smoothstep(.16,.78+z*.03,delta));}
       c*=1.-clamp(occ/float(uSamples)*uAO*(1.-smoothstep(28.,55.,z)),0.,.32);
      }
      if(uBloom>.001){vec2 r=uPixel*3.5;vec3 glow=bright(sceneAt(vUv+vec2(r.x,0.)))+bright(sceneAt(vUv-vec2(r.x,0.)))+bright(sceneAt(vUv+vec2(0.,r.y)))+bright(sceneAt(vUv-vec2(0.,r.y)));c+=glow*uBloom*.25;}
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
 return {initialize,configure,render,resize,snapshot:()=>({status,reason,scale,postRendered:rendered,bloom:!!target&&!mobile,contactAO:!!target,postAA:false,avgFrameMs:averageMs||null,cpuRenderSubmitMs:renderMs,drawCalls,triangles}),dispose(){disposed=true;free();cssGrade(false);}};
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
 function update(position){
  if(!position||last.distanceToSquared(position)<.64)return;
  last.copy(position);focus.copy(position);sun.target.position.copy(focus);sun.position.copy(focus).add(direction);sun.target.updateMatrixWorld();sun.updateMatrixWorld();
 }
 return {configure,update,dispose(){scene.remove(sun.target);}};
}
