import assert from "node:assert/strict";
import {configureTerrainMaterials} from "../elea/modules/terrain-materials.js";
const slots=["soil","forest","bank","cliff","granite","frost"];
let cases=0;
for(let mask=0;mask<64;mask++)for(const mode of [0,1,2,3]){
 const maps={};for(let j=0;j<slots.length;j++)if(mask&(1<<j))maps[slots[j]]={map:{id:slots[j]}};
 if(maps.cliff&&mode&1)maps.cliff.normalMap={id:"normal"};
 if(maps.cliff&&mode&2)maps.cliff.roughnessMap={id:"rough"};
 const mat={};configureTerrainMaterials(mat,maps);
 const shader={uniforms:{},vertexShader:"#include <begin_vertex>",fragmentShader:"#include <common>\nvoid main(){\n#include <map_fragment>\n#include <color_fragment>\n#include <roughnessmap_fragment>\n#include <normal_fragment_maps>\n}"};
 mat.onBeforeCompile(shader);
 const f=shader.fragmentShader;
 assert.ok(f.includes("rockMask")&&f.includes("rockFinePos")&&f.includes("fineWeight")&&f.includes("vLandExposure"));
 assert.ok(shader.vertexShader.includes("terrainExposure"));if(maps.cliff)assert.ok(f.includes("rockLarge")&&f.includes("rockMacro"));
 assert.ok(!f.includes("float fissure")&&!f.includes("float bed=")&&!f.includes("reliefN"));
 assert.ok(f.indexOf("#include <color_fragment>")<f.indexOf("vec3 rockBase="));
 assert.ok(!f.includes("undefined")&&!f.includes("NaN"));
 for(const k of slots){assert.equal(Boolean(shader.uniforms["land_"+k]),Boolean(maps[k]));if(!maps[k])assert.ok(!f.includes("texture2D(land_"+k+","));}
 assert.equal(Boolean(shader.uniforms.cliffNormal),Boolean(maps.cliff?.normalMap));
 assert.equal(Boolean(shader.uniforms.cliffRough),Boolean(maps.cliff?.roughnessMap));
 assert.ok(mat.customProgramCacheKey().startsWith("palancar-real-rock-v8-"));
 cases++;
}
console.log("Terrain material injection permutations passed:",cases,"; GPU compilation not tested.");
