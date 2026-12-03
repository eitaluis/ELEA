import {riverX,riverY,riverHalfWidth,FALLS,riverSamples,heightAt} from "./topography-ristvak-v1.js";
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
// Geometry follows the actual triangulated riverbank, not an arbitrary ribbon width.
export function waterSection(z){
 const center=riverX(z),level=riverY(z)+.055,w=riverHalfWidth(z);
 const edge=sign=>{let a=0,b=w+9;for(let i=0;i<18;i++){const d=(a+b)*.5;if(heightAt(center+sign*d,z)<level)a=d;else b=d;}return center+sign*(b+.06);};
 return {left:edge(-1),right:edge(1),level};
}
// Detached water, with wind displacement tapering to zero at the river seams.
export function fallSection(z){
 const a=FALLS.crestZ,b=FALLS.baseZ,f=clamp((z-a)/(b-a),0,1),base=waterSection(z);
 const taper=Math.sin(f*Math.PI),shift=taper*(21+6*Math.sin(f*7.1));
 const zz=z+shift,center=riverX(zz)+taper*2.2*Math.sin(f*12.8),baseCenter=(base.left+base.right)*.5;
 const half=(base.right-base.left)*.5*(1-.27*taper+.08*taper*Math.sin(f*16.7)),cx=baseCenter*(1-taper)+center*taper;
 return {z:zz,left:cx-half,right:cx+half,level:base.level};
}
// Shared evaluator prevents cracks where the free fall joins the river.
export function waterVertex(z,u,fall=false,sec=fall?fallSection(z):waterSection(z)){
 const f=clamp((z-FALLS.crestZ)/(FALLS.baseZ-FALLS.crestZ),0,1);
 const taper=fall?Math.sin(f*Math.PI):0;
 const ripple=.012*Math.sin(u*Math.PI)*Math.sin(z*.91+u*15);
 const bump=ripple+taper*Math.sin(u*Math.PI)*(.48*Math.sin(u*19+z*.039)+.19*Math.cos(u*37-z*.081));
 const y=sec.level+bump,zz=fall?sec.z:z,x=sec.left+(sec.right-sec.left)*u;
 return {x,y,z:zz,depth:Math.max(0,y-heightAt(x,zz)),u,v:fall?-y*.025:z*.32};
}
export function buildWater(T,root,foamTexture=null,extension=null,{mobile=false}={}){
 const extensionSection=z=>{const cx=extension.riverX(z),level=extension.riverY(z)+.055,w=extension.riverHalfWidth(z);const edge=sign=>{let a=0,b=w+9;for(let i=0;i<18;i++){const d=(a+b)*.5;if(extension.heightAt(cx+sign*d,z)<level)a=d;else b=d;}return cx+sign*(b+.06);};return {left:edge(-1),right:edge(1),level};};
 const geos=[],mats=[],meshes=[],time={value:0},size=128,data=new Uint8Array(size*size*4);
 const params=typeof location!=="undefined"?new URLSearchParams(location.search):null,classic=params?.get("render")==="classic";
 const reflectionPreview=!mobile&&!classic&&params?.get("reflections")==="1";
 const reflectionUniforms=reflectionPreview?{uLocalReflection:{value:null},uReflectionMatrix:{value:new T.Matrix4()},uReflectionCenter:{value:new T.Vector3()},uReflectionWeight:{value:0}}:null;
 function reflectionSite(x,y,z){
  if(z>=FALLS.crestZ-22&&z<=FALLS.baseZ+22)return null;
  const extra=extension&&z>extension.start;if(extra&&z>extension.end)return null;
  const cx=extra?extension.riverX(z):riverX(z),level=(extra?extension.riverY(z):riverY(z))+.055;
  if(![cx,level].every(Number.isFinite)||Math.abs(x-cx)>36||y-level<.3||y-level>22||(!extra&&Math.abs(riverY(z+8)-riverY(z-8))>.55))return null;
  return {x:cx,y:level,z};
 }
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){const u=x/size*Math.PI*2,v=y/size*Math.PI*2,i=(y*size+x)*4;const dx=.11*Math.sin(u*4+v*3+2.2*Math.sin(v*3-u*2))+.07*Math.sin(u*9-v*7+1.8*Math.cos(u*2+v*5))+.035*Math.cos(u*17+v*13),dy=.11*Math.cos(u*4+v*3+2.2*Math.sin(v*3-u*2))-.08*Math.cos(u*9-v*7+1.8*Math.cos(u*2+v*5))+.04*Math.sin(u*17+v*13);data[i]=128+dx*127;data[i+1]=128+dy*127;data[i+2]=248;data[i+3]=255;}
 const norm=new T.DataTexture(data,size,size,T.RGBAFormat);norm.wrapS=norm.wrapT=T.RepeatWrapping;norm.magFilter=T.LinearFilter;norm.minFilter=T.LinearMipmapLinearFilter;norm.generateMipmaps=true;norm.needsUpdate=true;
 function material(fall){
  const m=new T.MeshStandardMaterial({color:fall?0xd9e5df:0x38544e,roughness:fall?.62:.25,metalness:0,normalMap:norm,normalScale:new T.Vector2(.85,.85),transparent:!fall,depthWrite:fall,side:T.DoubleSide,envMapIntensity:fall?.24:(classic?.72:.95)});
  if(!fall)m.userData.eleaRainWater=true;
  if(!fall&&reflectionPreview)m.userData.eleaWaterReflection={uniforms:reflectionUniforms,sample:reflectionSite};
  m.onBeforeCompile=s=>{
   s.uniforms.uFlowTime=time;
   if(!fall&&reflectionPreview)Object.assign(s.uniforms,reflectionUniforms);
   if(foamTexture)s.uniforms.uFoamMask={value:foamTexture};
   s.vertexShader="attribute float waterDepth; varying vec3 vWaterPos; varying vec2 vWaterUV; varying float vWaterDepth;\n"+s.vertexShader;
   s.vertexShader=s.vertexShader.replace("#include <begin_vertex>","#include <begin_vertex>\nvWaterPos=position;vWaterUV=uv;vWaterDepth=waterDepth;");
   s.fragmentShader=(foamTexture?"uniform sampler2D uFoamMask;\n":"")+"uniform float uFlowTime; varying vec3 vWaterPos; varying vec2 vWaterUV; varying float vWaterDepth;\n"+s.fragmentShader;
   if(!fall&&reflectionPreview){
    s.vertexShader="varying vec3 vReflectionWorld;\n"+s.vertexShader;
    s.vertexShader=s.vertexShader.replace("#include <begin_vertex>","#include <begin_vertex>\nvReflectionWorld=(modelMatrix*vec4(position,1.)).xyz;");
    s.fragmentShader="uniform sampler2D uLocalReflection;uniform mat4 uReflectionMatrix;uniform vec3 uReflectionCenter;uniform float uReflectionWeight;varying vec3 vReflectionWorld;\n"+s.fragmentShader;
    s.fragmentShader=s.fragmentShader.replace("#include <opaque_fragment>",`if(uReflectionWeight>.001){
      vec4 project=uReflectionMatrix*vec4(vReflectionWorld,1.);
      vec2 reflectedUV=project.xy/max(project.w,.0001)+normal.xy*.009;
      float edgeFade=smoothstep(.01,.09,min(min(reflectedUV.x,reflectedUV.y),min(1.-reflectedUV.x,1.-reflectedUV.y)));
      float localFade=(1.-smoothstep(10.,28.,length(vReflectionWorld.xz-uReflectionCenter.xz)))*(1.-smoothstep(.12,.65,abs(vReflectionWorld.y-uReflectionCenter.y)));
      float weight=uReflectionWeight*edgeFade*localFade*(.12+.70*fresnel)*(1.-foam);
      if(project.w>0.&&weight>.001)outgoingLight=mix(outgoingLight,texture2D(uLocalReflection,clamp(reflectedUV,0.,1.)).rgb,weight);
    }
    #include <opaque_fragment>`);
   }
   s.fragmentShader=s.fragmentShader.replace("#include <common>",`#include <common>
 float waterHash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
 float waterNoise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(waterHash(i),waterHash(i+vec2(1,0)),f.x),mix(waterHash(i+vec2(0,1)),waterHash(i+vec2(1,1)),f.x),f.y);}
 `);
 s.fragmentShader=s.fragmentShader.replace("#include <color_fragment>",`#include <color_fragment>
    float across=vWaterUV.x;float d=max(0.0,vWaterDepth);
    vec2 flow=vec2(vWaterPos.x*.7,vWaterPos.z*.56-uFlowTime*.8);
    float drop=max(0.,${(riverY(FALLS.crestZ)+.055).toFixed(3)}-vWaterPos.y);
    float travel=(sqrt(36.+19.62*drop)-6.)/9.81;
    float advect=travel-uFlowTime;
    float drift=waterNoise(vec2(across*3.7,advect*.83))-.5;
    float streak=waterNoise(vec2(across*15.+drift*2.3,advect*2.6));
    float eddies=waterNoise(vec2(across*7.+drift,advect*1.12+17.));
    float bubbles=waterNoise(vec2(across*31.+drift*3.,advect*6.2));
    float waves=${mobile?"waterNoise(flow)":"waterNoise(flow+vec2(waterNoise(flow*.47)*1.8,0.))"};
    float fine=${mobile?"waves":"waterNoise(flow*2.7+vec2(17.3,-uFlowTime*.21))"};
    float edge=1.0-smoothstep(.06,.42,d);
    float foam=${fall?"smoothstep(.28,.78,streak*.50+eddies*.33+bubbles*.17)*.72":"edge*smoothstep(.32,.73,waves*fine)*.63 + smoothstep(.65,.89,waves*fine)*.045"};
    ${foamTexture?`float mask=texture2D(uFoamMask,${fall?"vec2(across*3.+drift*.28,advect*.82)":"vWaterPos.xz*.20-vec2(0.,uFlowTime*.20)"}).r;foam=clamp(foam*(.40+.60*mask)+${fall?".18":".14*edge"}*mask,0.,1.);`:""}
    vec3 waterColor=${fall?"mix(vec3(.11,.19,.22),vec3(.58,.70,.72),clamp(streak*.35+eddies*.45+bubbles*.20,0.,1.))":"mix(vec3(.095,.15,.105),vec3(.017,.052,.052),smoothstep(.03,2.3,d))"};
    diffuseColor.rgb=mix(waterColor,vec3(.79,.87,.84),foam);
    diffuseColor.a=${fall?"1.0":"mix(.28,.91,smoothstep(.02,1.6,d))"};
   `);
   if(!fall&&!classic){
    // Existing PBR environment reflection: flowing roughness, foam suppresses gloss.
    s.fragmentShader=s.fragmentShader.replace("#include <roughnessmap_fragment>",`#include <roughnessmap_fragment>
      roughnessFactor=clamp(mix(.14,.30,smoothstep(.22,.80,waves*.72+fine*.28))+.42*foam,.12,.76);
    `);
   }
   s.fragmentShader=s.fragmentShader.replace("#include <normal_fragment_maps>",`#ifdef USE_NORMALMAP_TANGENTSPACE
    vec2 nUV=${fall?"vec2(vWaterUV.x*4.+drift*.4,advect*.78)":"vec2(vWaterPos.x*.31,vWaterPos.z*.21)"};
    vec3 n1=texture2D(normalMap,nUV+${fall?"vec2(.022,0.)":"vec2(.022,-.13)"}*uFlowTime).xyz*2.0-1.0;
    vec3 n2=${mobile?"n1":`texture2D(normalMap,nUV*2.33+${fall?"vec2(-.038,0.)":"vec2(-.038,-.21)"}*uFlowTime).xyz*2.0-1.0`};
    vec3 mapN=normalize(vec3((n1.xy*.7+n2.xy*.3)*normalScale,max(.25,n1.z)));
    normal=normalize(tbn*mapN);
    #endif
    ${fall?"":"float fresnel=pow(1.0-clamp(dot(normal,normalize(vViewPosition)),0.0,1.0),4.0);diffuseColor.a=mix(diffuseColor.a,.98,fresnel*.75);"}
   `);
  };
  m.customProgramCacheKey=()=> (fall?"igualda-freefall-v7":classic?"anora-natural-flow-v5":"anora-pbr-reflection-v8")+Boolean(foamTexture)+(mobile?"-mobile":"")+(!fall&&reflectionPreview?"-local-reflection":"");mats.push(m);return m;
 }
 const rows=riverSamples(),river=material(false),falls=material(true);
 function strip(name,zs,mat,fall){
  if(zs.length<2)return;
  const p=[],uv=[],depth=[],idx=[],cols=mobile?8:16;
  for(let i=0;i<zs.length;i++){const z=zs[i],extra=!fall&&extension&&z>extension.start,sec=fall?fallSection(z):extra?extensionSection(z):waterSection(z);
   for(let k=0;k<=cols;k++){const q=waterVertex(z,k/cols,fall,sec);
    p.push(q.x,q.y,q.z);uv.push(q.u,q.v);depth.push(extra?Math.max(0,q.y-extension.heightAt(q.x,q.z)):q.depth);}
   if(i)for(let k=0;k<cols;k++){const a=(i-1)*(cols+1)+k,b=a+1,c=a+cols+1,d=c+1;idx.push(a,c,b,b,c,d);}
  }
  const g=new T.BufferGeometry();g.setAttribute("position",new T.Float32BufferAttribute(p,3));g.setAttribute("uv",new T.Float32BufferAttribute(uv,2));g.setAttribute("waterDepth",new T.Float32BufferAttribute(depth,1));g.setIndex(idx);g.computeVertexNormals();const m=new T.Mesh(g,mat);m.name=name;m.userData.eleaReflectionExclude=true;m.receiveShadow=true;root.add(m);geos.push(g);meshes.push(m);
 }
 const a=FALLS.crestZ,b=FALLS.baseZ;
 strip("Anora upper river",[...rows.filter(z=>z<a),a],river,false);
 const fallRows=[...new Set([a,...rows.filter(z=>z>a&&z<b),...Array.from({length:91},(_,i)=>a+(b-a)*i/90),b])].sort((x,y)=>x-y);
 strip("Igualda sculpted cascade",fallRows,falls,true);
 // One sheet avoids overlap with the old secondary curtain.
 const lower=[b,...rows.filter(z=>z>b),...(extension?extension.zs.slice(1):[])];for(let i=0;i<lower.length-1;i+=160)strip("Anora downstream reach "+i,lower.slice(i,i+161),river,false);
 // World-space, soft turbulent spray. No solid billboards or white wall.
 let seed=7813;const rnd=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296),mg=new T.BufferGeometry(),p=[],sizes=[],phases=[];
 for(let i=0;i<230;i++){const z=b+2+rnd()*45,scale=.35+rnd()*.65;p.push(riverX(z)+(rnd()-.5)*48,riverY(z)+1+rnd()*26,z);sizes.push(12+scale*33);phases.push(rnd()*6.283);}
 mg.setAttribute("position",new T.Float32BufferAttribute(p,3));mg.setAttribute("mistSize",new T.Float32BufferAttribute(sizes,1));mg.setAttribute("phase",new T.Float32BufferAttribute(phases,1));
 const mm=new T.ShaderMaterial({transparent:true,depthWrite:false,fog:true,uniforms:{...T.UniformsUtils.clone(T.UniformsLib.fog),uTime:time},vertexShader:`uniform float uTime; attribute float mistSize;attribute float phase;varying float vFade;
 #include <fog_pars_vertex>
 void main(){vec3 p=position;float cycle=fract(uTime*.07+phase/6.283);p.y+=cycle*18.;p.x+=sin(uTime*.27+phase)*5.;p.z+=cycle*8.;vFade=sin(cycle*3.14159);vec4 mvPosition=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*mvPosition;gl_PointSize=clamp(mistSize*650./max(1.,-mvPosition.z),2.,110.);
 #include <fog_vertex>
 }`,fragmentShader:`varying float vFade;
 #include <fog_pars_fragment>
 void main(){float r=length(gl_PointCoord-.5)*2.;float alpha=pow(max(0.,1.-r),2.1)*.24*vFade;gl_FragColor=vec4(.70,.78,.79,alpha);
 #include <fog_fragment>
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }`});const mist=new T.Points(mg,mm);mist.name="Igualda turbulent plunge spray";mist.userData.eleaReflectionExclude=true;root.add(mist);meshes.push(mist);geos.push(mg);mats.push(mm);
 return {stats:{revision:classic?"seam-continuous-advected-foam-v7":"anora-pbr-reflection-v8",reflection:classic?"previous-environment-map":"animated-roughness-pmrem",cascadeRevision:"seam-continuous-advected-foam-v7",localReflectionPreview:!!reflectionPreview,fallRows:fallRows.length,fallColumns:mobile?9:17,foamMask:!!foamTexture,fallHeight:riverY(a)-riverY(b)},update(dt){time.value=(time.value+Math.max(0,Math.min(.1,dt||0)))%10000;},dispose(){root.remove(...meshes);geos.forEach(g=>g.dispose());mats.forEach(m=>m.dispose());norm.dispose();foamTexture?.dispose();}};
}
