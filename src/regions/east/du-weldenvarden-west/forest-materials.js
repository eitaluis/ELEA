// Replacement assets approved on 02/12/2026. The manifest is the only activation gate.
// Missing downloads never masquerade as the approved asset; diagnostics report fallback.
const base=new URL("../../../../assets/regions/east/du-weldenvarden/",import.meta.url);
export const assetURL=(name,v2=false)=>new URL((v2?"v2/":"")+name,base).href;
export async function forestMaterials(T,owned,sharedGround=null){
 const status={active:[],fallback:[],pending:[]};let records=new Map();
 try{const r=await fetch(assetURL("manifest.json",true),{cache:"no-cache"});if(r.ok){const m=await r.json();records=new Map(m.assets.map(a=>[a.id,a]));status.pending=m.pending||[];}}catch(e){console.warn("Forest replacement manifest unavailable",e);}
 const loader=new T.TextureLoader();
 async function texture(name,v2,colour=false){
  const t=await loader.loadAsync(assetURL(name,v2));owned.add(t);t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=4;if(colour)t.colorSpace=T.SRGBColorSpace;return t;
 }
 async function pbr(id,fallback){
  const v2=records.has(id),selected=v2?id:fallback;
  const maps=await Promise.all(["diff","nor_gl","rough"].map(k=>texture(selected+"_"+k+".jpg",v2,k==="diff")));
  (v2?status.active:status.fallback).push(selected);
  const m=new T.MeshStandardMaterial({map:maps[0],normalMap:maps[1],roughnessMap:maps[2],roughness:1,metalness:0});owned.add(m);return m;
 }
 const bark=await pbr("pine_bark","knotted_pine_bark");
 const variants=[bark];
 for(const id of ["bark_brown_02","tree_bark_03"])variants.push(records.has(id)?await pbr(id,"knotted_pine_bark"):bark);
 const primary=records.has("forrest_ground_03")?"forrest_ground_03":records.has("ground024")?"ground024":records.has("forest_leaves_02")?"forest_leaves_02":"forrest_ground_03";
 const ground=await pbr(primary,"forest_floor");
 const additional=[];
 for(const id of ["ground024","forest_leaves_02","forrest_ground_03"]){if(id===primary||!records.has(id))continue;additional.push(await texture(id+"_diff.jpg",true,true));status.active.push(id);}
 // Blend the approved color maps over continuous world-space UVs; retain the base
 // material's normal and roughness maps. No new external requests in the game.
 if(additional.length){
  const a=additional[0],b=additional[1]||a;
  ground.onBeforeCompile=shader=>{
   shader.uniforms.eleaGroundA={value:a};shader.uniforms.eleaGroundB={value:b};
   shader.fragmentShader="uniform sampler2D eleaGroundA; uniform sampler2D eleaGroundB;\n"+shader.fragmentShader;
   shader.fragmentShader=shader.fragmentShader.replace("#include <map_fragment>",`float wA=smoothstep(-.35,.65,sin(vMapUv.x*.49+sin(vMapUv.y*.21))*cos(vMapUv.y*.37));
   float wB=smoothstep(.05,.8,cos(vMapUv.x*.31-vMapUv.y*.22)*sin(vMapUv.y*.43));
   vec4 baseGround=texture2D(map,vMapUv);
   vec3 mixGround=mix(mix(baseGround.rgb,texture2D(eleaGroundA,vMapUv*.83).rgb,wA*.8),texture2D(eleaGroundB,vMapUv*1.13).rgb,wB*.75);
   diffuseColor*=vec4(mixGround,baseGround.a);`);
  };
  ground.customProgramCacheKey=()=>"elea-forest-ground-v2";
 }
 // Borrow (do not own/dispose) the meadow albedo already loaded by Palancar.
 // Fade on the existing 768 m approach only. Preserve forest normal/roughness.
 if(sharedGround?.material?.map&&Array.isArray(sharedGround.origin)&&sharedGround.origin.length===3&&sharedGround.origin.every(Number.isFinite)){
  const meadow=sharedGround.material,texture=meadow.map,origin=sharedGround.origin;
  texture.updateMatrix();
  const before=ground.onBeforeCompile,key=ground.customProgramCacheKey.call(ground);
  ground.onBeforeCompile=function(shader,renderer){
   before.call(this,shader,renderer);
   shader.uniforms.eleaMeadowMap={value:texture};
   shader.uniforms.eleaMeadowMatrix={value:texture.matrix};
   shader.uniforms.eleaMeadowTint={value:meadow.color};
   shader.uniforms.eleaMeadowOrigin={value:new T.Vector2(origin[0],origin[2])};
   shader.vertexShader="varying vec2 vEleaLocalGround;\n"+shader.vertexShader;
   shader.vertexShader=shader.vertexShader.replace("#include <begin_vertex>","#include <begin_vertex>\nvEleaLocalGround=position.xz;");
   shader.fragmentShader="varying vec2 vEleaLocalGround; uniform sampler2D eleaMeadowMap; uniform mat3 eleaMeadowMatrix; uniform vec3 eleaMeadowTint; uniform vec2 eleaMeadowOrigin;\n"+shader.fragmentShader;
   shader.fragmentShader=shader.fragmentShader.replace("#include <color_fragment>",`#include <color_fragment>
    float eleaForestShare=smoothstep(-960.,-192.,vEleaLocalGround.x);
    vec2 meadowUV=(eleaMeadowMatrix*vec3((vEleaLocalGround+eleaMeadowOrigin)/2.,1.)).xy;
    diffuseColor.rgb=mix(texture2D(eleaMeadowMap,meadowUV).rgb*eleaMeadowTint,diffuseColor.rgb,eleaForestShare);`);
  };
  ground.customProgramCacheKey=()=>key+"|east-meadow-approach-v1";
  status.soilTransition="borrowed-meadow-albedo-to-forest";
 }else status.soilTransition="forest-only";
 let foliage=null;
 if(records.has("fir_tree_01")){foliage=await texture("fir_tree_01_twig.png",true,true);foliage.wrapS=foliage.wrapT=T.ClampToEdgeWrapping;status.active.push("fir_tree_01");}
 else status.fallback.push("procedural needle texture");
 return {bark,variants,ground,foliage,records,status};
}
