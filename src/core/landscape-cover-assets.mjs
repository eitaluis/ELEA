// Shared approved grass and stone field creation. The region owns placement.
export function makeInstancedLodField(THREE, root, gltfLevels, spots, distances = [24, 64], maxDistance = Infinity, treeShadows = false, receiveShadows = treeShadows, lodCuts = null) {
  const batches = [];
  const allMeshes = [];
  for (const gltf of gltfLevels) {
    gltf.scene.updateMatrixWorld(true);
    const parts = [];
    gltf.scene.traverse((node) => {
      if (!node.isMesh) return;
      const mesh = new THREE.InstancedMesh(node.geometry, node.material, spots.length);
      mesh.name = "ELEA ground cover · instanced LOD";
      mesh.userData.eleaFoliage=true;
      mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      mesh.count = 0;
      mesh.castShadow = treeShadows && batches.length===0;
      mesh.receiveShadow = receiveShadows;
      mesh.frustumCulled = true;
      root.add(mesh);
      allMeshes.push(mesh);
      parts.push({ mesh, sourceMatrix: node.matrixWorld.clone() });
    });
    batches.push(parts);
  }

  const dummy = new THREE.Object3D();
  const instanceMatrix=new THREE.Matrix4();
  const cameraPosition = new THREE.Vector3();
  const previousGroups=gltfLevels.map(()=>null);
  let elapsed = 1;
  const previousPosition=new THREE.Vector3(Infinity,Infinity,Infinity);
  const update = (camera, dt = 0) => {
    elapsed += Math.max(0, Number(dt) || 0);
    if (!camera || elapsed < 0.22) return;
    elapsed = 0;
    camera.getWorldPosition(cameraPosition);
    root.worldToLocal(cameraPosition);
    if(previousPosition.distanceToSquared(cameraPosition)<.25)return;
    previousPosition.copy(cameraPosition);

    const groups = gltfLevels.map(() => []);
    for (const spot of spots) {
      const dx = spot.x - cameraPosition.x;
      const dy = spot.y - cameraPosition.y;
      const dz = spot.z - cameraPosition.z;
      const distance = Math.hypot(dx, dy, dz);
      if(distance>maxDistance)continue;
      let level;
      if(lodCuts){level=lodCuts.findIndex(cut=>distance<cut);if(level<0)level=gltfLevels.length-1;}
      else if (gltfLevels.length === 3) level = distance < distances[0] ? 0 : distance < distances[1] ? 1 : 2;
      else level = gltfLevels.length===1?0:distance < distances[1] ? 0 : 1;
      groups[level].push(spot);
    }

    batches.forEach((parts, level) => {
      const list=groups[level],prev=previousGroups[level];
      if(prev&&prev.length===list.length&&prev.every((p,i)=>p===list[i]))return;
      previousGroups[level]=list;
      for (const part of parts) {
        const mesh = part.mesh;
        mesh.count = list.length;
        for (let i = 0; i < list.length; i += 1) {
          const spot = list[i];
          dummy.position.set(spot.x, spot.y, spot.z);
          dummy.rotation.set(0, spot.yaw, 0);
          dummy.scale.set(spot.scale,spot.scale*(spot.scaleY??1),spot.scale);
          dummy.updateMatrix();
          instanceMatrix.copy(dummy.matrix).multiply(part.sourceMatrix);
          mesh.setMatrixAt(i, instanceMatrix);
        }
        mesh.instanceMatrix.needsUpdate = true;
        mesh.computeBoundingSphere();
      }
    });
  };
  return { update, meshes: allMeshes };
}


// Apply only to locality-owned meadow/grass materials, never actors, buildings,
// spruce or water. Keep normal/ORM maps, UV scale, alpha and LODs unchanged.
const toned = new WeakSet();
export function applyDryMeadowPalette(material, strength = 0.84) {
  if (!material?.isMaterial || toned.has(material)) return;
  if (!material.isMeshStandardMaterial && !material.isMeshBasicMaterial) return;
  toned.add(material);
  const amount = Math.max(0, Math.min(1, strength)).toFixed(3);
  const original = material.onBeforeCompile;
  const cacheKey = material.customProgramCacheKey();
  material.onBeforeCompile = function(shader, renderer) {
    original.call(this, shader, renderer);
    shader.fragmentShader = shader.fragmentShader.replace("#include <color_fragment>", `#include <color_fragment>
      float eleaMeadowLuma = dot(diffuseColor.rgb, vec3(0.2126, 0.7152, 0.0722));
      vec3 eleaDryMeadow = eleaMeadowLuma * vec3(1.22, 1.07, 0.76);
      diffuseColor.rgb = mix(diffuseColor.rgb, eleaDryMeadow, ${amount});
    `);
  };
  material.customProgramCacheKey = () => cacheKey + "|elea-dry-meadow-" + amount;
  material.needsUpdate = true;
}

export function applyDryGrassLevels(levels) {
  for (const level of levels) {
    level.scene.traverse(node => {
      if (!node.isMesh) return;
      for (const material of (Array.isArray(node.material) ? node.material : [node.material])) {
        applyDryMeadowPalette(material, 0.76);
      }
    });
  }
}

export const MEADOW_GRASS_URLS=Object.freeze([0,1,2].map(l=>"https://tevy.dev/models/meadow-grass-patch/v1/lod"+l+".glb"));
export function meadowGrassURLs(lowMemory){return lowMemory?[MEADOW_GRASS_URLS[2]]:[...MEADOW_GRASS_URLS];}
export function createMeadowField(T,target,levels,spots){
 const field=makeInstancedLodField(T,target,levels,spots,[9,28],90,false,true);
 return {update:field.update,dispose(){for(const mesh of field.meshes){target.remove(mesh);mesh.dispose?.();}}};
}
export async function loadMeadowGrass(T,renderer,lowMemory){
 if(!renderer)return null;
 const [{KTX2Loader},{GLTFLoader},{MeshoptDecoder}]=await Promise.all([import("three/addons/loaders/KTX2Loader.js"),import("three/addons/loaders/GLTFLoader.js"),import("three/addons/libs/meshopt_decoder.module.js")]);
 const ktx=new KTX2Loader().setTranscoderPath("https://unpkg.com/three@0.160.0/examples/jsm/libs/basis/").setWorkerLimit(1).detectSupport(renderer);
 const loader=new GLTFLoader().setKTX2Loader(ktx).setMeshoptDecoder(MeshoptDecoder),levels=[],owned=new Set();
 const collect=g=>g.scene.traverse(n=>{if(!n.isMesh)return;owned.add(n.geometry);for(const m of [].concat(n.material||[])){owned.add(m);for(const t of Object.values(m))if(t?.isTexture)owned.add(t);}});
 const dispose=()=>{for(const r of owned)r.dispose?.();owned.clear();};
 try{
  for(const url of meadowGrassURLs(lowMemory)){
   let expired=false,timer;
   try{
    const g=await Promise.race([loader.loadAsync(url).then(g=>{if(expired){const resources=new Set();g.scene.traverse(n=>{if(n.isMesh){resources.add(n.geometry);for(const m of [].concat(n.material||[])){resources.add(m);for(const t of Object.values(m))if(t?.isTexture)resources.add(t);}}});for(const r of resources)r.dispose?.();throw Error("Late meadow grass discarded");}return g;}),new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error("Meadow grass timeout")),24000);})]);
    collect(g);levels.push({scene:g.scene});
   }finally{expired=true;clearTimeout(timer);}
  }
  applyDryGrassLevels(levels);
  return {createField:(target,spots)=>createMeadowField(T,target,levels,spots),dispose};
 }catch(e){dispose();throw e;}finally{ktx.dispose();}
}
export function normalizeRockTemplates(T,model,owned){
 model.updateMatrixWorld(true);const parts=[];model.traverse(n=>{if(n.isMesh&&n.geometry&&!n.isSkinnedMesh)parts.push(n);});
 return parts.slice(0,12).map(part=>{const g=part.geometry.clone().applyMatrix4(part.matrixWorld);g.computeBoundingBox();const b=g.boundingBox,size=b.getSize(new T.Vector3()),c=b.getCenter(new T.Vector3()),s=1/Math.max(size.x,size.y,size.z,.001);g.translate(-c.x,-b.min.y,-c.z);g.scale(s,s,s);owned.add(g);return {geometry:g,material:part.material};});
}
export function createRockField(T,target,templates,spots){
 if(!templates.length)return null;
 const meshes=[],dummy=new T.Object3D();
 for(let k=0;k<templates.length;k++){const part=templates[k],list=spots.filter(p=>p.variant%templates.length===k);if(!list.length)continue;
 const mesh=new T.InstancedMesh(part.geometry,part.material,list.length);mesh.name="QA shared Rock Moss Set 01";mesh.receiveShadow=true;mesh.castShadow=false;
 list.forEach((p,i)=>{dummy.position.set(p.x,p.y,p.z);dummy.rotation.set(0,p.yaw,0);dummy.scale.setScalar(p.scale);dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix);});mesh.instanceMatrix.needsUpdate=true;mesh.computeBoundingSphere();target.add(mesh);meshes.push(mesh);
 }
 return {update(){},dispose(){for(const mesh of meshes){target.remove(mesh);mesh.dispose();}}};
}
