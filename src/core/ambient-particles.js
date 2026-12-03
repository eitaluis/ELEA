// Shared natural airborne motes. Stable world-space cells; one draw, no texture or target.
export function particleSeed(x,z,i=0){let h=Math.imul(x+8192,374761393)^Math.imul(z+8192,668265263)^Math.imul(i+1,1274126177);h=Math.imul(h^(h>>>13),1274126177);return ((h^(h>>>16))>>>0)/4294967296;}
export function createAmbientParticles(T,scene,camera,renderer,{mobile=false,search=""}={}){
 const params=new URLSearchParams(search),allowed=params.get("render")!=="classic"&&params.get("particles")!=="0";
 const cell=4,radius=4,maxCount=(radius*2+1)**2*2;
 let mesh=null,region=null,clock=0,lastX=Infinity,lastZ=Infinity,count=0,density=.6,inside=false;
 const local=new T.Vector3(),world=new T.Vector3(),eye=new T.Vector3();
 function configure(city,profile={}){
  region=city;const p=profile.particles||{};density=Math.max(0,Math.min(1,p.density??.60));
  if(!allowed||p.enabled===false||density===0||typeof city?.heightAt!=="function")return;
  const geo=new T.BufferGeometry(),pos=new T.BufferAttribute(new Float32Array(maxCount*3),3),seed=new T.BufferAttribute(new Float32Array(maxCount),1);
  pos.setUsage(T.DynamicDrawUsage);seed.setUsage(T.DynamicDrawUsage);geo.setAttribute("position",pos);geo.setAttribute("moteSeed",seed);geo.setDrawRange(0,0);
  const mat=new T.ShaderMaterial({transparent:true,depthWrite:false,depthTest:true,toneMapped:true,
   uniforms:{uTime:{value:0},uTint:{value:new T.Color(p.color??0xd5c6a0)},uPixelRatio:{value:renderer.getPixelRatio()},uAlpha:{value:mobile?.22:.30}},
   vertexShader:`uniform float uTime,uPixelRatio;attribute float moteSeed;varying float vAlpha;
    void main(){
      float a=moteSeed*6.283;vec3 p=position+vec3(sin(uTime*.19+a)*.35,sin(uTime*.31+a*2.)*.22,cos(uTime*.17+a)*.35);
      vec4 mv=modelViewMatrix*vec4(p,1.);float d=length(mv.xyz);
      vAlpha=smoothstep(1.8,4.5,d)*(1.-smoothstep(12.,19.,d))*(.45+.55*moteSeed);
      gl_PointSize=clamp(12./max(d,1.),1.2,3.6)*uPixelRatio;gl_Position=projectionMatrix*mv;
    }`,
   fragmentShader:`uniform vec3 uTint;uniform float uAlpha;varying float vAlpha;
    void main(){float r=length(gl_PointCoord-.5)*2.;float a=pow(max(0.,1.-r),1.7)*vAlpha*uAlpha;if(a<.003)discard;gl_FragColor=vec4(uTint,a);
     #include <tonemapping_fragment>
     #include <colorspace_fragment>
    }`});
  mesh=new T.Points(geo,mat);mesh.name="ELEA shared atmospheric motes";mesh.frustumCulled=false;mesh.userData.eleaReflectionExclude=true;scene.add(mesh);
 }
 function update(dt,isInside,weather=null){
  inside=!!isInside;if(!mesh)return;mesh.visible=!inside&&(weather?.rain??0)<.15;if(!mesh.visible)return;
  clock=(clock+Math.max(0,Math.min(.1,dt||0)))%100000;
  mesh.material.uniforms.uTime.value=clock;mesh.material.uniforms.uPixelRatio.value=renderer.getPixelRatio();
  camera.getWorldPosition(eye);local.copy(eye);region.root?.worldToLocal(local);
  const cx=Math.floor(local.x/cell),cz=Math.floor(local.z/cell);if(cx===lastX&&cz===lastZ)return;lastX=cx;lastZ=cz;
  const pos=mesh.geometry.attributes.position,seed=mesh.geometry.attributes.moteSeed;count=0;
  for(let x=cx-radius;x<=cx+radius;x++)for(let z=cz-radius;z<=cz+radius;z++)for(let i=0;i<(mobile?1:2);i++){
    if(particleSeed(x,z,i*5)>density)continue;
    const px=(x+particleSeed(x,z,i*5+1))*cell,pz=(z+particleSeed(x,z,i*5+2))*cell,ground=region.heightAt(px,pz);
    if(!Number.isFinite(ground))continue;
    world.set(px,ground+.65+particleSeed(x,z,i*5+3)*3.3,pz);region.root?.localToWorld(world);
    pos.setXYZ(count,world.x,world.y,world.z);seed.setX(count,particleSeed(x,z,i*5+4));count++;
  }
  mesh.geometry.setDrawRange(0,count);pos.needsUpdate=true;seed.needsUpdate=true;
 }
 function setRegionalProfile(profile={}){const p=profile.particles||{},next=p.enabled===false?0:Math.max(0,Math.min(1,p.density??.60));if(next!==density){density=next;lastX=lastZ=Infinity;}if(mesh)mesh.material.uniforms.uTint.value.set(p.color??0xd5c6a0);}
 function dispose(){if(mesh){scene.remove(mesh);mesh.geometry.dispose();mesh.material.dispose();mesh=null;}region=null;count=0;lastX=lastZ=Infinity;}
 return {configure,update,setRegionalProfile,dispose,snapshot:()=>({enabled:!!mesh,visible:!!mesh&&mesh.visible,count,density,mode:"world-cell-motes"})};
}
