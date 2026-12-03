// Approved Mossy Rock / Granite Rock PBR. Fix the terrain material composition,
// not the source textures or the physical geography.
export function configureTerrainMaterials(groundMat,maps={}, {mobile=false}={}){
 if(mobile){configureMobileTerrain(groundMat,maps);return;}
 const names=["soil","forest","bank","cliff","granite","frost"].filter(k=>maps[k]?.map);
 const cliffNormal=maps.cliff?.normalMap,cliffRough=maps.cliff?.roughnessMap;
 const tile=Number.isFinite(maps.cliff?.tile)?maps.cliff.tile:3;
 const unit=tile.toFixed(1),macro=(tile*9.5).toFixed(2),roughChannel=maps.cliff?.orm?"g":"r";
 groundMat.onBeforeCompile=s=>{
  s.vertexShader="attribute float terrainExposure; varying float vLandExposure; attribute vec4 terrainWeights; varying vec4 vLandWeights; varying vec3 vLandPosition; varying vec3 vLandNormal;\n"+s.vertexShader;
  s.vertexShader=s.vertexShader.replace("#include <begin_vertex>","#include <begin_vertex>\nvLandExposure=terrainExposure;vLandWeights=terrainWeights;vLandPosition=position;vLandNormal=normal;");
  s.fragmentShader="varying float vLandExposure; varying vec4 vLandWeights; varying vec3 vLandPosition; varying vec3 vLandNormal;\n"+names.map(k=>"uniform sampler2D land_"+k+";").join("\n")+(cliffNormal?"\nuniform sampler2D cliffNormal;":"")+(cliffRough?"\nuniform sampler2D cliffRough;":"")+"\n"+s.fragmentShader;
  const channel={soil:"x",forest:"y",bank:"z"},tiles={soil:3,forest:3.2,bank:2};
  const lines=names.map(k=>{s.uniforms["land_"+k]={value:maps[k].map};if(k==="cliff"||k==="granite")return "";if(k==="soil")return "vec2 soilUV=vLandPosition.xz/3.;vec2 soilUV2=mat2(.83,-.56,.56,.83)*soilUV*.73+vec2(13.4,7.2);vec3 soilCol=mix(texture2D(land_soil,soilUV).rgb,texture2D(land_soil,soilUV2).rgb,.36);float earthMask=smoothstep(.24,.82,landNoise(vec3(vLandPosition.xz*.14,11.))+landNoise(vec3(vLandPosition.xz*.43,31.))*.19);diffuseColor.rgb=mix(diffuseColor.rgb,soilCol,clamp(vLandWeights.x*(1.-rockMask)*earthMask*1.22,0.,.92));";if(k==="frost")return "float frostMask=smoothstep(.83,.99,sin(vLandPosition.x*.16+vLandPosition.z*.11)*cos(vLandPosition.z*.13-vLandPosition.x*.07))*.26*(1.-rockMask)*(1.-vLandWeights.z)*(1.-vLandWeights.y);diffuseColor.rgb=mix(diffuseColor.rgb,texture2D(land_frost,vLandPosition.xz/2.).rgb,frostMask);";return "diffuseColor.rgb=mix(diffuseColor.rgb,texture2D(land_"+k+",vLandPosition.xz/"+tiles[k].toFixed(1)+").rgb,vLandWeights."+channel[k]+"*(1.-rockMask));";});
 s.fragmentShader=s.fragmentShader.replace("#include <common>",`#include <common>
 float landHash(vec3 p){p=fract(p*.1031);p+=dot(p,p.yzx+33.33);return fract((p.x+p.y)*p.z);}
 float landNoise(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(landHash(i),landHash(i+vec3(1,0,0)),f.x),mix(landHash(i+vec3(0,1,0)),landHash(i+vec3(1,1,0)),f.x),f.y),mix(mix(landHash(i+vec3(0,0,1)),landHash(i+vec3(1,0,1)),f.x),mix(landHash(i+vec3(0,1,1)),landHash(i+vec3(1,1,1)),f.x),f.y),f.z);}
 `);

  const rockSetup=`
 vec3 rn=normalize(vLandNormal);
 vec3 rp=vLandPosition;
 vec3 rw=pow(abs(rn),vec3(3.0));rw/=max(.001,rw.x+rw.y+rw.z);
 float cliffSlope=smoothstep(.28,.76,1.-rn.y)*smoothstep(32.,125.,rp.y);
 float rockMask=clamp(max(vLandWeights.w,cliffSlope),0.,1.);
 float rockDistance=length(vViewPosition);
 float fineWeight=1.-smoothstep(55.,230.,rockDistance);
 float largeWeight=smoothstep(130.,950.,rockDistance);
 float broad=landNoise(rp*vec3(.011,.008,.013));
 float macroNoise=landNoise(rp*vec3(.029,.021,.033)+vec3(13.2,7.1,0.));
 // Exact north-channel planform from the locality; only visual moisture.
 float riverCenter=-58.+2.5*sin(rp.z*.018)+sin(rp.z*.049)+smoothstep(165.,500.,abs(rp.z))*27.*sin(rp.z*.008);
 float fallBand=smoothstep(-845.,-790.,rp.z)*(1.-smoothstep(-655.,-580.,rp.z));
 float wet=fallBand*(1.-smoothstep(10.,62.,abs(rp.x-riverCenter)))*(.72+.28*broad);
 vec3 rockFinePos=rp+vec3(macroNoise*.6,broad*.7,macroNoise*.4);
 vec3 rockMidPos=rp+vec3(landNoise(rp*.012+vec3(17.))*18.,landNoise(rp*.015+vec3(37.))*24.,landNoise(rp*.014+vec3(71.))*18.);
 vec3 rockLargePos=rp+vec3(47.,12.,93.);
 float strata=landNoise(rp*vec3(.022,.011,.025)+vec3(0.,17.,4.));
 float weathering=landNoise(rp*vec3(.006,.009,.007)+vec3(91.,2.,47.));
 `;
 const meadowVariation=`
 float meadowZone=(1.-rockMask)*(1.-vLandWeights.y)*(1.-vLandWeights.z);
 float meadowMacro=landNoise(vec3(vLandPosition.xz*.12,91.));
 float meadowFine=landNoise(vec3(vLandPosition.xz*.47,17.));
 #ifdef USE_MAP
 vec2 variedUV=mat2(.80,-.60,.60,.80)*vMapUv*.72+vec2(21.5,8.7);
 vec3 variedMeadow=texture2D(map,variedUV).rgb;
 float variedMix=.20+.36*meadowMacro;
 diffuseColor.rgb=mix(diffuseColor.rgb,variedMeadow,variedMix*meadowZone);
 #endif
 float meadowLuma=dot(diffuseColor.rgb,vec3(.2126,.7152,.0722));
 vec3 straw=meadowLuma*vec3(1.33,1.16,.81);
 float meadowTone=(.30+.32*meadowMacro)*meadowZone;
 diffuseColor.rgb=mix(diffuseColor.rgb,straw,meadowTone)*(1.+meadowZone*(.05+.14*meadowMacro+.08*meadowFine));
 `;

  s.fragmentShader=s.fragmentShader.replace("#include <map_fragment>","#include <map_fragment>\n"+rockSetup+"\n"+meadowVariation+"\n"+lines.join("\n"));
  const tri=(name,pos,scale,rotate=false)=>{
   const uv=axis=>rotate?"(mat2(.80,-.60,.60,.80)*"+pos+"."+axis+"/"+scale+"+vec2(7.3,13.9))":pos+"."+axis+"/"+scale;
   return "texture2D("+name+","+uv("zy")+").rgb*rw.x+texture2D("+name+","+uv("xz")+").rgb*rw.y+texture2D("+name+","+uv("xy")+").rgb*rw.z";
  };
  // Real photo albedo owns the rock color. Macro sample only breaks tile repetition.
  // No contour-line/fissure drawing or artificial flat slate overlay.
  const rockColor=`
 if(rockMask>.001){
 vec3 rockBase=${names.includes("cliff")?tri("land_cliff","rockFinePos",unit):names.includes("granite")?tri("land_granite","rockFinePos","2.0"):"mix(vec3(.09,.11,.12),vec3(.25,.29,.30),broad)"};
 ${names.includes("cliff")?`vec3 rockMacro=${tri("land_cliff","rockMidPos",macro,true)};vec3 rockLarge=${tri("land_cliff","rockLargePos",(tile*31).toFixed(2))};rockBase=mix(rockMacro,rockBase,.16+.70*fineWeight);rockBase=mix(rockBase,rockLarge,(.22+.33*largeWeight)*(.75+.25*strata));`:""}
 ${names.includes("granite")&&names.includes("cliff")?`vec3 graniteCol=${tri("land_granite","rockMidPos","32.0",true)};float drySide=smoothstep(38.,180.,abs(rp.x-riverCenter));rockBase=mix(rockBase,graniteCol,drySide*(.28+.32*broad));`:""}
 // Slight cool slate bias; Mossy Rock keeps its photographed moss.
 rockBase*=vec3(.84,.91,.98)*mix(.68,1.14,strata)*mix(.72,1.10,weathering);
 rockBase*=mix(vec3(1.),vec3(.63,.75,.79),wet*.80);
 // Apply after vertex color: avoid multiplying the photographed stone by
 // the terrain's procedural beige/gray vertex palette a second time.
 diffuseColor.rgb=mix(diffuseColor.rgb,rockBase,rockMask);
 }
 // Terrain horizon is an ambient/irradiance approximation, not a second shadow map.
 diffuseColor.rgb*=mix(1.,mix(.60,1.,vLandExposure),max(rockMask,vLandWeights.y*.75));
 `;
 s.fragmentShader=s.fragmentShader.replace("#include <color_fragment>","#include <color_fragment>\n"+rockColor);
 const normalCode=`
 if(rockMask>.001){
 vec3 baseRockNormal=normalize(mat3(viewMatrix)*rn);
 ${cliffNormal?`vec3 cx=texture2D(cliffNormal,rockFinePos.zy/${unit}).xyz*2.-1.;vec3 cy=texture2D(cliffNormal,rockFinePos.xz/${unit}).xyz*2.-1.;vec3 cz=texture2D(cliffNormal,rockFinePos.xy/${unit}).xyz*2.-1.;
 vec3 detail=vec3(0.,cx.y,cx.x)*rw.x+vec3(cy.x,0.,cy.y)*rw.y+vec3(cz.x,cz.y,0.)*rw.z;
 detail-=rn*dot(rn,detail);
 baseRockNormal=normalize(mat3(viewMatrix)*normalize(rn+detail*(.12+.60*fineWeight)));`:""}
 // Remove the meadow normal from fully rocky pixels. Use genuine PBR detail.
 normal=normalize(mix(normal,baseRockNormal,rockMask));
 }
 `;
 s.fragmentShader=s.fragmentShader.replace("#include <normal_fragment_maps>","#include <normal_fragment_maps>\n"+normalCode);
 const roughCode=`
 float rockR=${cliffRough?`texture2D(cliffRough,rockFinePos.zy/${unit}).${roughChannel}*rw.x+texture2D(cliffRough,rockFinePos.xz/${unit}).${roughChannel}*rw.y+texture2D(cliffRough,rockFinePos.xy/${unit}).${roughChannel}*rw.z`:"0.83"};
 roughnessFactor=mix(roughnessFactor,mix(clamp(rockR,.48,.96),.31,wet*.78),rockMask);
 `;
 s.fragmentShader=s.fragmentShader.replace("#include <roughnessmap_fragment>","#include <roughnessmap_fragment>\n"+roughCode);
 if(cliffNormal)s.uniforms.cliffNormal={value:cliffNormal};
 if(cliffRough)s.uniforms.cliffRough={value:cliffRough};
 };
 groundMat.customProgramCacheKey=()=>"palancar-real-rock-v8-"+names.join("-")+Boolean(cliffNormal)+Boolean(cliffRough)+tile+Boolean(maps.cliff?.orm);
 groundMat.needsUpdate=true;
}

// Existing approved surface albedos and vertex weights, single planar sample per
// surface; no triplanar/multi-scale rock normal sampling or per-pixel noise.
function configureMobileTerrain(groundMat,maps){
 const names=["soil","forest","bank","cliff"].filter(k=>maps[k]?.map);
 const rock=maps.cliff?.map||maps.granite?.map||null;
 const channels={soil:"x",forest:"y",bank:"z"};
 groundMat.onBeforeCompile=s=>{
  s.vertexShader="attribute float terrainExposure; attribute vec4 terrainWeights; varying vec4 vMobileWeights; varying float vMobileExposure; varying vec3 vMobilePosition;\n"+s.vertexShader;
  s.vertexShader=s.vertexShader.replace("#include <begin_vertex>","#include <begin_vertex>\nvMobileWeights=terrainWeights;vMobileExposure=terrainExposure;vMobilePosition=position;");
  const surfaceNames=names.filter(k=>k!=="cliff");
  s.fragmentShader="varying vec4 vMobileWeights; varying float vMobileExposure; varying vec3 vMobilePosition;\n"+surfaceNames.map(k=>"uniform sampler2D mobile_"+k+";").join("\n")+(rock?"\nuniform sampler2D mobileRock;":"")+"\n"+s.fragmentShader;
  for(const k of surfaceNames)s.uniforms["mobile_"+k]={value:maps[k].map};
  if(rock)s.uniforms.mobileRock={value:rock};
  const mix=surfaceNames.map(k=>"diffuseColor.rgb=mix(diffuseColor.rgb,texture2D(mobile_"+k+",vMobilePosition.xz/3.).rgb,clamp(vMobileWeights."+channels[k]+"*(1.-vMobileWeights.w),0.,1.));").join("\n");
  const rockMix=rock?"diffuseColor.rgb=mix(diffuseColor.rgb,texture2D(mobileRock,vMobilePosition.xz/3.).rgb,clamp(vMobileWeights.w,0.,1.));":"";
  s.fragmentShader=s.fragmentShader.replace("#include <color_fragment>","#include <color_fragment>\n"+mix+"\n"+rockMix+"\ndiffuseColor.rgb*=mix(.75,1.,vMobileExposure);");
 };
 groundMat.customProgramCacheKey=()=>"palancar-mobile-single-sample-v1-"+names.join("-")+Boolean(rock);
 groundMat.needsUpdate=true;
}
