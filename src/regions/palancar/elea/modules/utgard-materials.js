// Approved 02/12/2026. Only overlays the existing Utgard relief; no change to height or collision.
import {metadata,choose,bounded} from "./polyhaven.js?v=palancar-topology-cache-v1-20261202";
export const UTGARD_PACKAGE=new URL("../../assets/prepared/utgard-v1/",import.meta.url).href;
export function validateUtgardPackage(report){
 if(report?.version!==1||report?.status!=="prepared")throw Error("Invalid Utgard package");
 const files={};for(const [key,id] of [["rock","dark_rock"],["snow","snow_02"]]){
  const a=report.assets?.[key];if(a?.id!==id)throw Error("Invalid approved asset "+key);
  const channels={};let bytes=0;for(const slot of ["map","normalMap","roughnessMap"]){
   const f=a.channels?.[slot];if(!f||f.file!==id+"-"+slot+".jpg"||!Number.isInteger(f.size)||f.size<=0||!(/^[a-f0-9]{64}$/).test(f.sha256)||f.width!==1024||f.height!==1024)throw Error("Invalid channel "+key+" "+slot);
   channels[slot]={...f,url:UTGARD_PACKAGE+f.file};bytes+=f.size;
  }
  if(bytes>4194304||bytes!==a.bytes)throw Error("Utgard package byte budget");
  files[key]={id,bytes,channels};
 }
 return files;
}
async function localFetch(url,kind,ms=30000){
 const ctrl=new AbortController(),timer=setTimeout(()=>ctrl.abort(),ms);
 try{const res=await fetch(url,{signal:ctrl.signal,cache:"no-cache"});if(!res.ok)throw Error("HTTP "+res.status);return await res[kind]();}finally{clearTimeout(timer);}
}
async function verifiedTexture(T,f){
 const raw=await localFetch(f.url,"arrayBuffer");
 if(raw.byteLength!==f.size)throw Error("Utgard byte mismatch");
 if(globalThis.crypto?.subtle){const hex=Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",raw)),n=>n.toString(16).padStart(2,"0")).join("");if(hex!==f.sha256)throw Error("Utgard checksum mismatch");}
 const url=URL.createObjectURL(new Blob([raw],{type:"image/jpeg"}));
 try{return await new T.TextureLoader().loadAsync(url);}finally{URL.revokeObjectURL(url);}
}
export function utgardWeight(relief){const t=Math.max(0,Math.min(1,(relief-18)/112));return t*t*(3-2*t);}
export function utgardChunk(min,max){return max>=29100&&min<=33700;}
export function utgardNear(z){return Number.isFinite(z)&&z>=25000&&z<=36000;}
export function configureUtgardOverlay(mat,maps){
 const uniforms={};
 for(const [prefix,m] of Object.entries(maps))for(const slot of ["map","normalMap","roughnessMap"])uniforms[prefix+"_"+slot]={value:m[slot]};
 mat.onBeforeCompile=s=>{
  Object.assign(s.uniforms,uniforms);
  s.vertexShader="attribute float utgardWeight; varying float vUtgardWeight; varying vec3 vUtgardP; varying vec3 vUtgardN;\n"+s.vertexShader;
  s.vertexShader=s.vertexShader.replace("#include <begin_vertex>","#include <begin_vertex>\nvUtgardWeight=utgardWeight;vUtgardP=position;vUtgardN=normal;");
  s.fragmentShader="varying float vUtgardWeight; varying vec3 vUtgardP; varying vec3 vUtgardN;\n"+Object.keys(uniforms).map(k=>"uniform sampler2D "+k+";").join("\n")+"\n"+s.fragmentShader;
  const tri=(name,scale,channel="rgb")=>`(texture2D(${name},up.zy/${scale}).${channel}*uw.x+texture2D(${name},up.xz/${scale}).${channel}*uw.y+texture2D(${name},up.xy/${scale}).${channel}*uw.z)`;
  s.fragmentShader=s.fragmentShader.replace("#include <color_fragment>",`#include <color_fragment>
   if(vUtgardWeight<.003)discard;
   vec3 un=normalize(vUtgardN),up=vUtgardP,uw=pow(abs(un),vec3(3.));uw/=max(.001,uw.x+uw.y+uw.z);
   float ravine=pow(abs(sin(up.x*.025+up.z*.013)),5.);
   float snowMask=smoothstep(380.,850.,up.y)*smoothstep(.18,.68,un.y)*smoothstep(.20,.82,ravine+.20*smoothstep(1100.,1500.,up.y));
   float closeDetail=1.-smoothstep(65.,240.,length(vViewPosition));
   vec3 rockFine=${tri("rock_map","2.4")};
   vec3 snowFine=${tri("snow_map","2.0")};
   vec3 rockLarge=texture2D(rock_map,up.xz/28.).rgb;
   vec3 snowLarge=texture2D(snow_map,up.xz/18.).rgb;
   diffuseColor.rgb=mix(mix(rockLarge,rockFine,.30+.70*closeDetail),mix(snowLarge,snowFine,.35+.65*closeDetail),snowMask);
   diffuseColor.a*=clamp(vUtgardWeight,0.,1.);
  `);
  s.fragmentShader=s.fragmentShader.replace("#include <roughnessmap_fragment>",`#include <roughnessmap_fragment>
   roughnessFactor=mix(${tri("rock_roughnessMap","2.4","r")},${tri("snow_roughnessMap","2.0","r")},snowMask);
  `);
  const detail=(key,tile)=>`vec3 ${key}X=texture2D(${key}_normalMap,up.zy/${tile}).xyz*2.-1.;vec3 ${key}Y=texture2D(${key}_normalMap,up.xz/${tile}).xyz*2.-1.;vec3 ${key}Z=texture2D(${key}_normalMap,up.xy/${tile}).xyz*2.-1.;vec3 ${key}D=vec3(0.,${key}X.y,${key}X.x)*uw.x+vec3(${key}Y.x,0.,${key}Y.y)*uw.y+vec3(${key}Z.x,${key}Z.y,0.)*uw.z;`;
  s.fragmentShader=s.fragmentShader.replace("#include <normal_fragment_maps>",`#include <normal_fragment_maps>
   if(closeDetail>.001){${detail("rock","2.4")}${detail("snow","2.0")}vec3 ud=mix(rockD,snowD,snowMask);ud-=un*dot(un,ud);normal=normalize(mat3(viewMatrix)*normalize(un+ud*.48*closeDetail));}
  `);
 };
 mat.customProgramCacheKey=()=>"palancar-utgard-pbr-overlay-v1";
 mat.needsUpdate=true;
}
export function createUtgardMaterialStream(T,renderer){
 const status={state:renderer?"idle":"not-requested-no-renderer",sources:["dark_rock","snow_02"],resolution:"1k",files:null,transferBytes:null};
 let material=null,generation=0,inside=false,closed=false,owned=[];
 function release(){generation++;material?.dispose();material=null;for(const t of owned)t.dispose();owned=[];}
 async function load(g){
  const textures=[];let files={},local=false;try{
   try{files=validateUtgardPackage(await localFetch(UTGARD_PACKAGE+"report.json","json",30000));local=true;}catch(e){status.packageWarning=String(e.message||e);}
   if(g!==generation||closed)throw Error("cancelled");
   if(!local){
   const definitions=[["rock","dark_rock"],["snow","snow_02"]];
   for(const [key,id] of definitions){
    const d=await metadata(id);if(g!==generation||closed)throw Error("cancelled");
    let albedo;try{albedo=choose(d,"diffuse","1k",["jpg","png"]);}catch{albedo=choose(d,"diff","1k",["jpg","png"]);}
    const channels=[["map",albedo],["normalMap",choose(d,"nor_gl","1k",["jpg","png"])],["roughnessMap",choose(d,"rough","1k",["jpg","png"])]];
    const bytes=channels.reduce((sum,[,f])=>sum+Number(f.size),0);if(!Number.isFinite(bytes)||bytes<=0||bytes>4*1024*1024||channels.some(([,f])=>!Number.isFinite(Number(f.size))||Number(f.size)<=0))throw Error(id+" exceeds or lacks verified 1K transfer budget");
    files[key]={id,bytes,channels:Object.fromEntries(channels.map(([slot,f])=>[slot,{url:f.url,size:f.size,md5:f.md5??null}]))};
   }
   }
   status.delivery=local?"prepared-local":"provider-fallback";
   status.files=files;status.transferBytes=files.rock.bytes+files.snow.bytes;
   const maps={rock:{},snow:{}};
   for(const key of ["rock","snow"])for(const [slot,f] of Object.entries(files[key].channels)){
    if(g!==generation||closed)throw Error("cancelled");
    let expired=false,t;const raw=(local?verifiedTexture(T,f):new T.TextureLoader().loadAsync(f.url)).then(v=>{if(expired||g!==generation||closed){v.dispose();throw Error("late texture discarded");}return v;});
    try{t=await bounded(raw,local?45000:18000);}catch(e){expired=true;throw e;}
    textures.push(t);
    if(t.image?.width!==1024||t.image?.height!==1024)throw Error("Unexpected texture resolution "+key+" "+slot);
    t.colorSpace=slot==="map"?T.SRGBColorSpace:T.NoColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=Math.min(4,renderer.capabilities.getMaxAnisotropy?.()||1);t.needsUpdate=true;maps[key][slot]=t;
   }
   if(g!==generation||closed)throw Error("cancelled");
   const m=new T.MeshStandardMaterial({color:0xffffff,roughness:1,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1});
   configureUtgardOverlay(m,maps);material=m;owned=textures;status.state="textures-loaded-awaiting-render-qa";status.gpuTextureBytesEstimate=33554432;delete status.error;
  }catch(e){for(const t of textures)t.dispose();if(g===generation&&!closed){status.state="fallback";status.error=String(e.message||e);}}
 }
 return {status,get material(){return material;},update(z){
  if(!renderer||closed)return;const near=utgardNear(z);
  if(near&&!inside){inside=true;status.state="loading";delete status.error;delete status.packageWarning;void load(++generation);}
  if(!near&&inside){inside=false;release();status.state="unloaded";status.files=null;status.transferBytes=null;status.gpuTextureBytesEstimate=0;}
 },dispose(){closed=true;release();status.state="disposed";}};
}
