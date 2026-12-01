// Shared environment lifecycle. Locality supplies its own approved HDR metadata and profile.
// Three r160: RGBELoader + explicit PMREM, not a JPEG masquerading as HDR.
export function createEnvironmentSky(THREE,renderer,scene,sun,hemisphere){
 let hdr=null,pmremTarget=null,fallback=null;
 function dispose(){if(scene.environment===pmremTarget?.texture)scene.environment=null;if(scene.background===hdr)scene.background=null;hdr?.dispose();pmremTarget?.dispose();hdr=pmremTarget=null;if(fallback){scene.remove(fallback);fallback.geometry.dispose();fallback.material.dispose();fallback=null;}}
 async function apply(profile={}){
  dispose();
  scene.background=new THREE.Color(profile.fallbackSky??0xa3b5c1);
  scene.backgroundIntensity=1;
  let reason="asset metadata unavailable";
  if(profile.hdrFile?.url){
   let expired=false,timer;
   try{
    const {RGBELoader}=await import("three/addons/loaders/RGBELoader.js");
    const pending=new RGBELoader().setDataType(THREE.HalfFloatType).loadAsync(profile.hdrFile.url).then(t=>{if(expired){t.dispose();throw Error("late HDR discarded");}return t;});
    hdr=await Promise.race([pending,new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error("HDR download timeout")),24000);})]);
    clearTimeout(timer);hdr.mapping=THREE.EquirectangularReflectionMapping;
    // Approximate the photographed sun direction from the brightest upper-sky sample.
    const {data,width,height}=hdr.image||{};
    if(data&&width&&height&&THREE.DataUtils?.fromHalfFloat){
     let max=-1,bx=0,by=0;const step=Math.max(1,Math.floor(width/1024));
     for(let y=0;y<height*.5;y+=step)for(let x=0;x<width;x+=step){const i=(y*width+x)*4;const lum=.2126*THREE.DataUtils.fromHalfFloat(data[i])+.7152*THREE.DataUtils.fromHalfFloat(data[i+1])+.0722*THREE.DataUtils.fromHalfFloat(data[i+2]);if(Number.isFinite(lum)&&lum>max){max=lum;bx=x;by=y;}}
     if(max>0){const theta=(by+.5)/height*Math.PI,phi=((bx+.5)/width-.5)*Math.PI*2;sun.position.set(Math.sin(theta)*Math.cos(phi),Math.cos(theta),Math.sin(theta)*Math.sin(phi)).multiplyScalar(160);sun.shadow.camera.far=300;sun.shadow.camera.updateProjectionMatrix();}
    }
    const generator=new THREE.PMREMGenerator(renderer);
    try{generator.compileEquirectangularShader();pmremTarget=generator.fromEquirectangular(hdr);}finally{generator.dispose();}
    scene.background=hdr;scene.environment=pmremTarget.texture;scene.backgroundIntensity=.90;
    sun.intensity=profile.hdrSunIntensity??1;hemisphere.intensity=profile.hdrHemisphereIntensity??.55;
    return {status:"loaded-hdr-pmrem",asset:profile.hdrFile.id,bytes:profile.hdrFile.size??null,md5:profile.hdrFile.md5??null};
   }catch(e){expired=true;clearTimeout(timer);reason=String(e.message||e);console.warn("ELEA HDR fallback",e);dispose();scene.background=new THREE.Color(profile.fallbackSky??0xa3b5c1);}
  }
  // Temporary physically-inspired sky while approved HDR is unavailable.
  try{const {Sky}=await import("three/addons/objects/Sky.js");fallback=new Sky();fallback.name="TEMPORARY procedural sky · HDR fallback";fallback.scale.setScalar(6000);const u=fallback.material.uniforms;u.turbidity.value=4.3;u.rayleigh.value=1.65;u.mieCoefficient.value=.004;u.mieDirectionalG.value=.76;u.sunPosition.value.copy(sun.position).normalize();scene.add(fallback);
    // The same sky can provide ambient specular reflections even when the remote HDR file fails.
    const skyScene=new THREE.Scene();const probe=fallback.clone();probe.scale.setScalar(1);skyScene.add(probe);
    const generator=new THREE.PMREMGenerator(renderer);try{pmremTarget=generator.fromScene(skyScene,.04,.1,10);scene.environment=pmremTarget.texture;}finally{generator.dispose();skyScene.remove(probe);}
  }catch(e){console.warn("ELEA procedural sky or PMREM unavailable",e);}
  return {status:fallback?"fallback-procedural-sky":"fallback-solid-color",reason,proceduralReflections:!!pmremTarget};
 }
 return {apply,dispose};
}
