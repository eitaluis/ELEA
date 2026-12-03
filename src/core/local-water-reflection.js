// Experimental local reflection; one opt-in target, no recursive water render.
// Mirrored camera + oblique clipping, based on standard Reflector technique (Three r160, MIT).
export function createLocalWaterReflection(T,renderer,scene,camera,{mobile=false,search=""}={}){
 const params=new URLSearchParams(search),requested=params.get("reflections")==="1"&&params.get("render")!=="classic";
 let root=null,water=null,providers=[],target=null,status=requested?"awaiting-water":"disabled",lastCapture=-Infinity,frames=0,hidden=[],failed=false,lastMs=0;
 const eye=new T.Vector3(),forward=new T.Vector3(),up=new T.Vector3(),anchor=new T.Vector3(),local=new T.Vector3(),mirror=new T.PerspectiveCamera(),plane=new T.Plane(),normal=new T.Vector3(0,1,0),clip=new T.Vector4(),q=new T.Vector4(),projection=new T.Matrix4();
 function configure(regionRoot){
  root=regionRoot;if(!requested||mobile){status=mobile&&requested?"mobile-pmrem-fallback":"disabled";return;}
  root?.traverse(n=>{if(n.isMesh){for(const m of Array.isArray(n.material)?n.material:[n.material]){const p=m?.userData?.eleaWaterReflection;if(p&&!providers.includes(p))providers.push(p);}}});
  scene.traverse(n=>{if(n.userData?.eleaReflectionExclude===true)hidden.push(n);});
  status=providers.length?"ready-local-preview":"no-water";
 }
 function disable(reason){if(water)water.uniforms.uReflectionWeight.value=0;status=reason;}
 function update(dt,isInside){
  if(!providers.length||mobile||!requested||failed)return;
  if(isInside){disable("interior-pmrem");return;}
  if(!scene.background?.isTexture&&!scene.userData.eleaDynamicSky){disable("procedural-sky-pmrem");return;}
  camera.updateMatrixWorld();camera.getWorldPosition(eye);local.copy(eye);root.worldToLocal(local);
  let site=null,next=null,best=Infinity;
  for(const p of providers){const v=p.sample(local.x,local.y,local.z);if(!v||![v.x,v.y,v.z].every(Number.isFinite))continue;const d=(v.x-local.x)**2+(v.y-local.y)**2+(v.z-local.z)**2;if(d<best){best=d;site=v;next=p;}}
  if(!site){disable("outside-local-reach");return;}
  if(next!==water){if(water)water.uniforms.uReflectionWeight.value=0;water=next;lastCapture=-Infinity;}
  const now=performance.now();if(now-lastCapture<800)return;
  lastCapture=now;anchor.set(site.x,site.y,site.z);root.localToWorld(anchor);
  camera.getWorldDirection(forward);up.set(0,1,0).applyQuaternion(camera.quaternion);forward.y*=-1;up.y*=-1;
  mirror.position.copy(eye);mirror.position.y=2*anchor.y-eye.y;mirror.up.copy(up);mirror.lookAt(mirror.position.clone().add(forward));
  mirror.near=camera.near;mirror.far=240;mirror.fov=camera.fov;mirror.aspect=camera.aspect;mirror.zoom=camera.zoom;mirror.updateProjectionMatrix();mirror.updateMatrixWorld();
  projection.copy(mirror.projectionMatrix);
  plane.setFromNormalAndCoplanarPoint(normal,anchor).applyMatrix4(mirror.matrixWorldInverse);
  clip.set(plane.normal.x,plane.normal.y,plane.normal.z,plane.constant);
  const e=mirror.projectionMatrix.elements;
  q.set((Math.sign(clip.x)+e[8])/e[0],(Math.sign(clip.y)+e[9])/e[5],-1,(1+e[10])/e[14]);
  const divisor=clip.dot(q);if(Math.abs(divisor)<.00001){disable("invalid-clip-plane");return;}
  clip.multiplyScalar(2/divisor);e[2]=clip.x;e[6]=clip.y;e[10]=clip.z+1-.001;e[14]=clip.w;mirror.projectionMatrixInverse.copy(mirror.projectionMatrix).invert();
  try{
   if(!target){if(!renderer.capabilities.isWebGL2||!renderer.extensions.has("EXT_color_buffer_float")){disable("hdr-target-unsupported");failed=true;return;}target=new T.WebGLRenderTarget(320,Math.max(128,Math.min(320,Math.round(320/camera.aspect))),{type:T.HalfFloatType,depthBuffer:true,stencilBuffer:false});target.texture.name="ELEA local water reflection preview";}
   const previous=renderer.getRenderTarget(),auto=renderer.shadowMap.autoUpdate,visible=hidden.map(n=>n.visible);
   try{hidden.forEach(n=>n.visible=false);renderer.shadowMap.autoUpdate=false;renderer.setRenderTarget(target);renderer.state.buffers.depth.setMask(true);renderer.clear();renderer.render(scene,mirror);}
   finally{hidden.forEach((n,i)=>n.visible=visible[i]);renderer.shadowMap.autoUpdate=auto;renderer.setRenderTarget(previous);}
   water.uniforms.uReflectionMatrix.value.set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1).multiply(projection).multiply(mirror.matrixWorldInverse);
   water.uniforms.uReflectionCenter.value.copy(anchor);water.uniforms.uLocalReflection.value=target.texture;water.uniforms.uReflectionWeight.value=.65;frames++;status="captured";lastMs=performance.now()-now;
   if(lastMs>100){disable("capture-budget-exceeded");failed=true;target.dispose();target=null;water.uniforms.uLocalReflection.value=null;}
  }catch(e){disable("capture-failed");failed=true;target?.dispose();target=null;water.uniforms.uLocalReflection.value=null;console.warn("ELEA local reflection fallback",e);}
 }
 function dispose(){if(water){water.uniforms.uReflectionWeight.value=0;water.uniforms.uLocalReflection.value=null;}target?.dispose();target=null;hidden=[];root=water=null;providers=[];}
 return {configure,update,dispose,snapshot:()=>({status,requested,providers:providers.length,frames,lastCaptureCpuMs:lastMs,target:target?[target.width,target.height]:null})};
}
