// Shared Three.js r160 renderer. Linear HDR intermediate targets; OutputPass owns the final transform.
export function createRenderPipeline(T,renderer,scene,camera,{mobile=false}={}){
 let composer=null,passes=[],grade=null,bloom=null,fxaa=null,scale=mobile?.78:1,profile={},status="direct-render",reason=null,lastFrame=0,averageMs=0,slowFrames=0,sampleCount=0,renderMs=0,drawCalls=0,triangles=0,disposed=false;
 const size=new T.Vector2();
 let validateGpu=true;
 const requestedMode=new URLSearchParams(window.location.search).get('render');
 const cinematicRequested=requestedMode==='cinematic';
 function makeDepth(){const depth=new T.DepthTexture(1,1,T.UnsignedIntType);depth.minFilter=T.NearestFilter;depth.magFilter=T.NearestFilter;return depth;}
 function free(){
  for(const p of passes)p.dispose?.();passes=[];composer?.dispose();composer=null;grade=bloom=fxaa=null;
 }
 function resize(){
  if(!composer)return;
  renderer.getSize(size);
  const ratio=Math.min(renderer.getPixelRatio(),mobile?1:1.25)*scale;
  composer.setPixelRatio(ratio);composer.setSize(size.x,size.y);validateGpu=true;
  if(grade)grade.uniforms.uPixel.value.set(1/(size.x*ratio),1/(size.y*ratio));
  if(fxaa)fxaa.uniforms.resolution.value.set(1/(size.x*ratio),1/(size.y*ratio));
 }
 function configure(p={}){
  profile=p;
  if(grade){grade.uniforms.uContrast.value=p.contrast??1.04;grade.uniforms.uSaturation.value=p.saturation??1.03;grade.uniforms.uVignette.value=p.vignette??.04;grade.uniforms.uAO.value=(p.ao??.20)*(mobile?.60:1);}
  if(bloom){bloom.strength=p.bloom??.10;bloom.enabled=!mobile&&scale>.7&&bloom.strength>0;}
 }
 async function initialize(p={}){
  free();if(disposed)return;reason=null;
  if(!cinematicRequested){status='direct-render-safe';reason='Cinematic pipeline temporarily opt-in pending browser QA';return;}
  if(!renderer.capabilities.isWebGL2||!renderer.extensions.has("EXT_color_buffer_float")){reason="HDR render targets unsupported";status="direct-render-fallback";return;}
  try{
   const [{EffectComposer},{RenderPass},{ShaderPass},{OutputPass},bloomModule,{FXAAShader}]=await Promise.all([
    import("three/addons/postprocessing/EffectComposer.js"),import("three/addons/postprocessing/RenderPass.js"),import("three/addons/postprocessing/ShaderPass.js"),import("three/addons/postprocessing/OutputPass.js"),mobile?Promise.resolve(null):import("three/addons/postprocessing/UnrealBloomPass.js"),import("three/addons/shaders/FXAAShader.js")]);
   if(disposed)return;
   const target=new T.WebGLRenderTarget(1,1,{type:T.HalfFloatType,depthBuffer:true,stencilBuffer:false});
   target.depthTexture=makeDepth();
   composer=new EffectComposer(renderer,target);
   // r160 clones DepthTexture with the same Source; WebGLTextures then aliases the GPU texture.
   // Separate attachments so grade never samples the depth texture of its output framebuffer.
   composer.renderTarget2.depthTexture=makeDepth();
   if(composer.renderTarget1.depthTexture.source===composer.renderTarget2.depthTexture.source)throw Error('Composer depth attachments are aliased');
   const rp=new RenderPass(scene,camera);
   grade=new ShaderPass({
    uniforms:{tDiffuse:{value:null},uDepth:{value:null},uPixel:{value:new T.Vector2(1,1)},uNear:{value:camera.near},uFar:{value:camera.far},uContrast:{value:1.04},uSaturation:{value:1.03},uVignette:{value:.04},uAO:{value:.20},uSamples:{value:mobile?4:8}},
    vertexShader:`varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`uniform sampler2D tDiffuse,uDepth;uniform vec2 uPixel;uniform float uNear,uFar,uContrast,uSaturation,uVignette,uAO;uniform int uSamples;varying vec2 vUv;
     float linearZ(float z){return (uNear*uFar)/max(.00001,uFar-z*(uFar-uNear));}
     void main(){
      vec3 c=texture2D(tDiffuse,vUv).rgb;
      float d=texture2D(uDepth,vUv).r;float z=linearZ(d);
      if(d<.99999&&z<65.0){
       float occ=0.;float radius=clamp(20./max(1.,z),2.,9.);
       for(int i=0;i<8;i++){if(i>=uSamples)break;float a=float(i)*2.399963;vec2 off=vec2(cos(a),sin(a))*uPixel*radius*(.55+.45*float(i+1)/8.);
        float n=linearZ(texture2D(uDepth,clamp(vUv+off,0.,1.)).r);float delta=z-n;
        occ+=smoothstep(.035,.16,delta)*(1.-smoothstep(.18,.85+z*.035,delta));}
       c*=1.-clamp(occ/float(uSamples)*uAO*(1.-smoothstep(35.,65.,z)),0.,.28);
      }
      float lum=dot(c,vec3(.2126,.7152,.0722));c=mix(vec3(lum),c,uSaturation);
      // Gentle contrast in linear light without crushing HDR highlights.
      c=max(vec3(0.),c*(1.+(uContrast-1.)*(1.-exp(-lum*3.)))-(uContrast-1.)*.015);
      vec2 q=(vUv-.5)*2.;c*=1.-uVignette*smoothstep(.35,1.5,dot(q,q));
      gl_FragColor=vec4(c,1.);
     }`
   });
   grade.material.depthTest=false;grade.material.depthWrite=false;
   const renderGrade=grade.render.bind(grade);
   grade.render=(r,w,b,dt,mask)=>{grade.uniforms.uDepth.value=b.depthTexture;grade.uniforms.uNear.value=camera.near;grade.uniforms.uFar.value=camera.far;renderGrade(r,w,b,dt,mask);};
   if(bloomModule) bloom=new bloomModule.UnrealBloomPass(new T.Vector2(1,1),.10,.25,1.35);
   fxaa=new ShaderPass(FXAAShader);fxaa.material.depthTest=false;fxaa.material.depthWrite=false;
   const output=new OutputPass();
   passes=[rp,grade,bloom,fxaa,output].filter(Boolean);for(const p of passes)composer.addPass(p);
   configure(p);resize();status=mobile?"cinematic-mobile":"cinematic-desktop";
  }catch(e){free();reason=String(e.message||e);status="direct-render-fallback";console.warn("ELEA cinematic initialization",e);}
 }
 function render(dt=0){
  const now=performance.now();
  if(lastFrame&&dt>0){const elapsed=now-lastFrame;if(elapsed<180){averageMs=averageMs?averageMs*.94+elapsed*.06:elapsed;sampleCount++;if(sampleCount>90&&averageMs>43)slowFrames++;else slowFrames=Math.max(0,slowFrames-1);if(composer&&slowFrames>45&&scale>.62){scale=Math.max(.62,scale-.15);slowFrames=0;configure(profile);resize();}}}
  lastFrame=now;
  const previous=renderer.info.autoReset;renderer.info.autoReset=false;renderer.info.reset();
  try{if(composer){
    const previousTarget=renderer.getRenderTarget();
    // WebGL errors often do not throw. Check after warm-up and render-target resize only.
    try{
     composer.render(dt);
     if(validateGpu){validateGpu=false;const gl=renderer.getContext();const error=gl.getError();if(error!==gl.NO_ERROR)throw Error('WebGL error after cinematic render: 0x'+error.toString(16));}
    }catch(e){reason=String(e.message||e);status="direct-render-fallback";renderer.setRenderTarget(previousTarget);free();renderer.setRenderTarget(null);renderer.render(scene,camera);console.warn("ELEA cinematic rendering fallback",e);}
   }else {renderer.setRenderTarget(null);renderer.render(scene,camera);}
  }finally{renderMs=performance.now()-now;drawCalls=renderer.info.render.calls;triangles=renderer.info.render.triangles;renderer.info.autoReset=previous;}
 }
 return {initialize,configure,render,resize,snapshot:()=>({status,reason,scale,bloom:!!bloom?.enabled,contactAO:!!grade,postAA:!!fxaa,avgFrameMs:averageMs||null,cpuRenderSubmitMs:renderMs,drawCalls,triangles}),dispose(){disposed=true;free();}};
}
// Keep the existing light's direction, but focus a small shadow volume around the active player.
export function createTrackingShadows(T,scene,sun,mobile=false){
 const direction=new T.Vector3(),focus=new T.Vector3(),last=new T.Vector3(Infinity,Infinity,Infinity);
 scene.add(sun.target);
 function configure(){
  direction.copy(sun.position).sub(sun.target.position).normalize().multiplyScalar(155);
  const extent=mobile?29:42;const c=sun.shadow.camera;
  sun.shadow.mapSize.set(mobile?1024:2048,mobile?1024:2048);c.left=-extent;c.right=extent;c.top=extent;c.bottom=-extent;c.near=1;c.far=310;c.updateProjectionMatrix();
  sun.shadow.bias=-.00012;sun.shadow.normalBias=.028;sun.shadow.radius=2;last.set(Infinity,Infinity,Infinity);
 }
 function update(position){
  if(!position||last.distanceToSquared(position)<.64)return;
  last.copy(position);focus.copy(position);sun.target.position.copy(focus);sun.position.copy(focus).add(direction);sun.target.updateMatrixWorld();sun.updateMatrixWorld();
 }
 return {configure,update,dispose(){scene.remove(sun.target);}};
}
