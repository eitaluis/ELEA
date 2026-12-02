// Technical far LOD from the approved model's actual geometry and textures.
export function bakeForestImpostor(T,renderer,gltf){
 const model=gltf.scene.clone(true);model.updateMatrixWorld(true);
 const box=new T.Box3().setFromObject(model),size=box.getSize(new T.Vector3()),center=box.getCenter(new T.Vector3());
 if(![size.x,size.y,size.z].every(v=>Number.isFinite(v)&&v>0))throw Error("Invalid tree bounds");
 const width=Math.max(size.x,size.z)*1.16,height=size.y*1.12;
 const target=new T.WebGLRenderTarget(256,512,{minFilter:T.LinearMipmapLinearFilter,magFilter:T.LinearFilter,depthBuffer:true,stencilBuffer:false});
 target.texture.generateMipmaps=true;target.texture.name="Approved tree derived far LOD";
 const scene=new T.Scene();scene.add(model);
 scene.add(new T.HemisphereLight(0xd5e4ef,0x92836b,1.55));
 const sun=new T.DirectionalLight(0xfff1d9,1.55);sun.position.set(-3,5,4);scene.add(sun);
 const cam=new T.OrthographicCamera(-width/2,width/2,height/2,-height/2,.1,Math.max(100,size.z*12));
 cam.position.set(center.x,center.y,center.z+Math.max(10,size.z*4));cam.lookAt(center);
 const previous=renderer.getRenderTarget(),clear=renderer.getClearColor(new T.Color()),alpha=renderer.getClearAlpha(),auto=renderer.autoClear,shadow=renderer.shadowMap.enabled;
 const viewport=renderer.getViewport(new T.Vector4()),scissor=renderer.getScissor(new T.Vector4()),scissorTest=renderer.getScissorTest();
 let coverage=0;
 try{
  renderer.shadowMap.enabled=false;renderer.autoClear=true;renderer.setScissorTest(false);
  renderer.setRenderTarget(target);renderer.setClearColor(0x000000,0);renderer.clear();renderer.render(scene,cam);
  const gl=renderer.getContext();
  if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw Error("Tree impostor framebuffer incomplete");
  const pixels=new Uint8Array(256*512*4);renderer.readRenderTargetPixels(target,0,0,256,512,pixels);
  let count=0;for(let i=3;i<pixels.length;i+=4)if(pixels[i]>32)count++;
  coverage=count/(256*512);
  if(coverage<.012||coverage>.96)throw Error("Invalid tree raster coverage "+coverage);
 }catch(e){target.dispose();throw e;}
 finally{renderer.setRenderTarget(previous);renderer.setViewport(viewport);renderer.setScissor(scissor);renderer.setScissorTest(scissorTest);renderer.setClearColor(clear,alpha);renderer.autoClear=auto;renderer.shadowMap.enabled=shadow;}
 const pos=[],uv=[],indices=[],bottom=center.y-height*.5,top=center.y+height*.5;
 for(const axis of [0,1]){
  const a=pos.length/3,h=width/2;
  for(const [u,v] of [[-h,bottom],[h,bottom],[-h,top],[h,top]])pos.push(axis?center.x:center.x+u,v,axis?center.z+u:center.z);
  uv.push(0,0,1,0,0,1,1,1);indices.push(a,a+1,a+2,a+1,a+3,a+2);
 }
 const geometry=new T.BufferGeometry();geometry.setAttribute("position",new T.Float32BufferAttribute(pos,3));geometry.setAttribute("uv",new T.Float32BufferAttribute(uv,2));geometry.setIndex(indices);geometry.computeVertexNormals();
 const material=new T.MeshBasicMaterial({map:target.texture,alphaTest:.22,side:T.DoubleSide,depthWrite:true,transparent:false});
 const lodScene=new T.Group();lodScene.add(new T.Mesh(geometry,material));lodScene.updateMatrixWorld(true);
 return {scene:lodScene,coverage,triangles:4,dispose(){geometry.dispose();material.dispose();target.dispose();}};
}
