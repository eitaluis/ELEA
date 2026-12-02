// Original lightweight wind shader, no assets, extra pass or geometry change.
export function patchFoliageWind(shader,time,strength){
 const chunk="#include <begin_vertex>";
 if(!shader.vertexShader?.includes(chunk))return false;
 shader.uniforms.uEleaWindTime=time;shader.uniforms.uEleaWindStrength=strength;
 shader.vertexShader="uniform float uEleaWindTime;uniform float uEleaWindStrength;\n"+shader.vertexShader;
 shader.vertexShader=shader.vertexShader.replace(chunk,chunk+`
  mat4 eleaPlantMatrix=modelMatrix;
  #ifdef USE_INSTANCING
   eleaPlantMatrix=modelMatrix*instanceMatrix;
  #endif
  vec3 eleaAnchor=eleaPlantMatrix[3].xyz;
  float eleaPhase=dot(eleaAnchor.xz,vec2(.19,.13));
  float eleaGust=.65*sin(uEleaWindTime*1.25+eleaPhase)+.35*sin(uEleaWindTime*2.13+eleaPhase*.67+position.y*.24);
  float eleaBend=smoothstep(0.,.38,abs(position.y));
  vec3 eleaX=eleaPlantMatrix[0].xyz,eleaZ=eleaPlantMatrix[2].xyz;
  vec3 eleaDir=vec3(.85,0.,.52);
  float eleaDX=dot(eleaX,eleaDir)/max(dot(eleaX,eleaX),.001);
  float eleaDZ=dot(eleaZ,eleaDir)/max(dot(eleaZ,eleaZ),.001);
  transformed.xz+=vec2(eleaDX,eleaDZ)*eleaGust*eleaBend*uEleaWindStrength;
 `);
 return true;
}
export function canWindNode(node,material){
 return !!node?.isMesh&&!node.isSkinnedMesh&&!node.morphTargetInfluences&&!node.customDepthMaterial&&!Array.isArray(node.material)&&!!material?.map&&material.alphaTest>0&&!!node.geometry?.attributes?.position;
}
