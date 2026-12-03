import {MEADOW_GROUND_BASE,meadowResolution} from "../../../../core/landscape-meadow.mjs?v=forest-parity-qa-v1";
import {createStreamingBudget} from "../../../../core/mobile-frame-budget.mjs?v=mobile-frame-v9";
import {selectResidentCells} from "../../../../core/spatial-residency.mjs?v=mobile-residency-v8";
import {createRegionalForest} from "./regional-forest.js?v=mobile-frame-v9-20261203";
import {regionalForestBiome} from "./forest-biome.js";
import {REGION_BOUNDS,slopeAt as regionalSlopeAt} from "./topography-ristvak-v1.js";
import {forestExclusion} from "./forest-layout.js?v=palancar-topology-cache-v1-20261202";
import {inTherinsfordReserve} from "./south-palancar.js";
import {bakeForestImpostor} from "./forest-impostor.js";
import {forestStatistics,FOREST_RANGE} from "./forest-layout.js?v=palancar-topology-cache-v1-20261202";
import {meadowSpots} from "./ground-cover.js?v=palancar-topology-cache-v1-20261202";
import {PREPARED_BASE} from "./prepared-palancar.js";
import {forestSpots} from "./forest-layout.js?v=palancar-topology-cache-v1-20261202";
import {loadApprovedLandscape} from "./approved-landscape-assets.js?v=palancar-topology-cache-v1-20261202";
import {riverX,riverHalfWidth,roadX,heightAt as regionalHeight,slopeAt} from "./topography-ristvak-v1.js";
import {createRuralField} from "./rural-layout.js?v=mobile-frame-v9-20261203";
import { applyDryMeadowPalette, applyDryGrassLevels } from "./autumn.js";
const MODEL_BASE = "https://tevy.dev/models";
const MATERIAL_BASE = "https://tevy.dev/materials";

const ASSETS = {
  spruce: [
    MODEL_BASE + "/norway-spruce/v1/lod0.glb",
    MODEL_BASE + "/norway-spruce/v1/lod1.glb",
    MODEL_BASE + "/norway-spruce/v1/lod2.glb"
  ],
  grass: [
    MODEL_BASE + "/grass-clump/v1/lod0.glb",
    MODEL_BASE + "/grass-clump/v1/lod1.glb",
    MODEL_BASE + "/grass-clump/v1/lod2.glb"
  ],
  meadowGrass: [
    MODEL_BASE + "/meadow-grass-patch/v1/lod0.glb",
    MODEL_BASE + "/meadow-grass-patch/v1/lod1.glb",
    MODEL_BASE + "/meadow-grass-patch/v1/lod2.glb"
  ],
  young: [0,1,2].map(l=>PREPARED_BASE+"tevy/models/young-spruce/v1/lod"+l+".glb"),
  granite: PREPARED_BASE + "tevy/materials/granite-rock/v1/",
  frost: PREPARED_BASE + "tevy/materials/frost-grass/v1/",
  meadow: MEADOW_GROUND_BASE,
  forest: MATERIAL_BASE + "/forest-floor/v1/",
  road: MATERIAL_BASE + "/dirt-road/v1/",
};

function seededRandom(seed = 91731) {
  let state = seed >>> 0;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

function setRepeat(texture, THREE, x, y, maxAnisotropy = 4) {
  // UVs are already expressed in real-world tile units; material repeat stays at 1.
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(x, y);
  texture.anisotropy = Math.max(1, maxAnisotropy);
  // Wrapping is a GPU sampler state. Without needsUpdate the texture can remain clamped.
  texture.needsUpdate = true;
  return texture;
}

async function loadPbrMaterial(THREE, ktx2, baseUrl, repeatX, repeatY, resolution, maxAnisotropy) {
  const [color, normal, orm] = await Promise.all([
    ktx2.loadAsync(baseUrl + "color-" + resolution + ".ktx2"),
    ktx2.loadAsync(baseUrl + "normal-" + resolution + ".ktx2"),
    ktx2.loadAsync(baseUrl + "orm-" + resolution + ".ktx2")
  ]);
  color.colorSpace = THREE.SRGBColorSpace;
  for (const texture of [color, normal, orm]) setRepeat(texture, THREE, repeatX, repeatY, maxAnisotropy);
  return new THREE.MeshStandardMaterial({
    map: color,
    normalMap: normal,
    aoMap: orm,
    roughnessMap: orm,
    metalnessMap: orm,
    roughness: 1,
    metalness: 0
  });
}

async function loadModelLevels(loader, urls, serial=true) {
  const load=async url=>{
    const gltf=await loader.loadAsync(url);
    gltf.scene.updateMatrixWorld(true);
    return {scene:gltf.scene};
  };
  // Each group contains at most three LODs. Preserve the existing serialized mobile path.
  const results=[];
  try{
    if(serial){for(const url of urls)results.push(await load(url));}
    else {
      const settled=await Promise.allSettled(urls.map(load));
      results.push(...settled.filter(v=>v.status==="fulfilled").map(v=>v.value));
      const failed=settled.find(v=>v.status==="rejected");if(failed)throw failed.reason;
    }
    return results;
  }catch(error){
    const resources=new Set();
    for(const result of results)result.scene.traverse(node=>{if(node.isMesh){resources.add(node.geometry);for(const mat of [].concat(node.material||[])){resources.add(mat);for(const v of Object.values(mat))if(v?.isTexture)resources.add(v);}}});
    for(const resource of resources)resource?.dispose?.();
    throw error;
  }
}

function makeLod(THREE, levels, distances, x, y, z, scale, rotationY = 0) {
  const lod = new THREE.LOD();
  levels.forEach((gltf, index) => {
    const object = gltf.scene.clone(true);
    object.traverse((node) => {
      if (node.isMesh) {
        node.castShadow = true;
        node.receiveShadow = true;
      }
    });
    lod.addLevel(object, distances[index] ?? distances[distances.length - 1]);
  });
  lod.position.set(x, y, z);
  lod.rotation.y = rotationY;
  lod.scale.setScalar(scale);
  return lod;
}

function addForestPatch(THREE, root, material, heightAt, centerX, centerZ, width, depth) {
  const nx = 36;
  const nz = 72;
  const positions = [];
  const uvs = [];
  const indices = [];
  for (let iz = 0; iz <= nz; iz += 1) {
    const v = iz / nz;
    const z = centerZ + (v - 0.5) * depth;
    for (let ix = 0; ix <= nx; ix += 1) {
      const u = ix / nx;
      const x = centerX + (u - 0.5) * width;
      positions.push(x, heightAt(x, z) + 0.035, z);
      // Meadow/forest materials are 2 m tiles; geometry UVs already carry world scale.
      uvs.push((x - centerX + width / 2) / 2, (z - centerZ + depth / 2) / 2);
    }
  }
  for (let iz = 0; iz < nz; iz += 1) {
    for (let ix = 0; ix < nx; ix += 1) {
      const a = iz * (nx + 1) + ix;
      const b = a + 1;
      const c = a + nx + 1;
      const d = c + 1;
      indices.push(a, c, b, b, c, d);
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setAttribute("uv2", new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  const mesh = new THREE.Mesh(geometry, material);
  mesh.name = "Carvahall · forest-floor PBR transition";
  mesh.receiveShadow = true;
  root.add(mesh);
  return { mesh, geometry };
}

function makeGroundSpots(heightAt, count = 92, seed = 46821) {
  const random = seededRandom(seed);
  const spots = [];
  const occupied = [
    [-25, -8, 12], [21, -18, 11], [23, 16, 11], [-36, 43, 12], [34, -49, 12],
    [-13, -40, 15], [-13, 39, 16], [22, 41, 12], [8, 7.5, 5]
  ];
  let attempts = 0;
  while (spots.length < count && attempts < count * 18) {
    attempts += 1;
    const x = (random() - 0.5) * 230;
    const z = (random() - 0.5) * 286;
    if (Math.abs(x - roadX(z)) < 5.5 || Math.abs(x-riverX(z)) < riverHalfWidth(z)+2) continue;
    if (occupied.some(([ox, oz, radius]) => Math.hypot(x - ox, z - oz) < radius)) continue;
    spots.push({
      x, z, y: heightAt(x, z) + 0.015,
      scale: 0.76 + random() * 0.55,
      yaw: random() * Math.PI * 2
    });
  }
  return spots;
}

function makeInstancedLodField(THREE, root, gltfLevels, spots, distances = [24, 64], maxDistance = Infinity, treeShadows = false, receiveShadows = treeShadows, lodCuts = null) {
  const batches = [];
  const allMeshes = [];
  for (const gltf of gltfLevels) {
    gltf.scene.updateMatrixWorld(true);
    const parts = [];
    gltf.scene.traverse((node) => {
      if (!node.isMesh) return;
      const mesh = new THREE.InstancedMesh(node.geometry, node.material, spots.length);
      mesh.name = "Carvahall meadow grass · instanced LOD";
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

// Spatial batches let Three frustum-cull whole forest cells rather than a single
// 6k-tree bounding sphere. Keep exactly the same placements and distances.
function makeForestCells(T,root,levels,spots,distances,maxDistance=620,cellSize=160,shadows=true,lodCuts=null,mobile=false,budget=null){
 const buckets=new Map();
 for(const p of spots){const k=Math.floor(p.x/cellSize)+":"+Math.floor(p.z/cellSize);if(!buckets.has(k))buckets.set(k,[]);buckets.get(k).push(p);}
 if(mobile){
  const descriptors=new Map([...buckets].map(([key,list])=>{const [x,z]=key.split(":").map(Number);return [key,{list,minX:x*cellSize,maxX:(x+1)*cellSize,minZ:z*cellSize,maxZ:(z+1)*cellSize}];}));
  const resident=new Map(),position=new T.Vector3();
  let elapsed=1;
  const drop=key=>{const cell=resident.get(key);if(!cell)return;for(const mesh of cell.meshes){root.remove(mesh);mesh.dispose?.();}resident.delete(key);};
  return {meshes:[],cellCount:descriptors.size,update(camera,dt=0){
   if(!camera)return;elapsed+=dt;if(elapsed<.15)return;elapsed=0;
   camera.getWorldPosition(position);root.worldToLocal(position);
   // Grass uses the existing distance; tree horizon cells are progressively materialized.
   const plan=selectResidentCells(descriptors,position,maxDistance,new Set(resident.keys()),{budget:1,hysteresis:cellSize});
   for(const key of plan.drop)drop(key);
   for(const key of plan.add)if(!budget||budget.take())resident.set(key,makeInstancedLodField(T,root,levels,descriptors.get(key).list,distances,maxDistance,shadows,true,lodCuts));
   for(const cell of resident.values())cell.update(camera,.22);
  },dispose(){for(const key of [...resident.keys()])drop(key);},snapshot(){return {totalCells:descriptors.size,residentCells:resident.size};}};
 }
 const cells=[...buckets.values()].map(list=>makeInstancedLodField(T,root,levels,list,distances,maxDistance,shadows,true,lodCuts));
 return {meshes:cells.flatMap(c=>c.meshes),update(camera,dt){for(const c of cells)c.update(camera,dt);},cellCount:cells.length};
}

export async function addCarvahallNaturalAssets(THREE, root, renderer, heightAt, onProgress = () => {}, worldScene = root.parent, {lowMemory} = {}) {
  const disposables = [];
  const lodObjects = [];
  const modelRoots = [];
  const modelInstances = [];
  const fieldInstances = [];
  const derivedLods=[];
  let ktx2 = null;
  let meadowMaterial = null;
  let forestMaterial = null;
  let roadMaterial = null;
  let meadowField = null;
  let forestField = null, youngField = null, approvedLandscape = null, graniteMaterial = null, frostMaterial = null;
  let ruralTrees=null,ruralGrass=null,clumpField=null;
  let sharedMeadowLevels=null;
  const status = {
    meadowGround: false, forestFloor: false, roadPbr: false, sky: false,
    spruce: false, grass: false, meadowGrass: false, ridge: false
  };

  const isMobile = lowMemory ?? ((typeof navigator !== "undefined" && navigator.maxTouchPoints > 0) ||
    (typeof window !== "undefined" && window.matchMedia("(max-width: 760px)").matches));
  let streamPriority=0;
  const streamBudget=isMobile?createStreamingBudget(.35):null;
  const resolution = meadowResolution(isMobile);
  const maxAnisotropy = Math.min(8, renderer?.capabilities?.getMaxAnisotropy?.() || 4);

  try {
    onProgress("CARREGANDO MATERIAIS PBR", 0.16);
    const [{ KTX2Loader }, { GLTFLoader }, { MeshoptDecoder }] = await Promise.all([
      import("https://unpkg.com/three@0.160.0/examples/jsm/loaders/KTX2Loader.js"),
      import("https://unpkg.com/three@0.160.0/examples/jsm/loaders/GLTFLoader.js"),
      import("https://unpkg.com/three@0.160.0/examples/jsm/libs/meshopt_decoder.module.js")
    ]);
    ktx2 = new KTX2Loader()
      .setTranscoderPath("https://unpkg.com/three@0.160.0/examples/jsm/libs/basis/")
      .setWorkerLimit(isMobile?1:4)
      .detectSupport(renderer);
    const loader = new GLTFLoader()
      .setKTX2Loader(ktx2)
      .setMeshoptDecoder(MeshoptDecoder);

    const settle=async jobs=>{if(!isMobile)return Promise.allSettled(jobs.map(job=>job()));const results=[];for(const job of jobs){try{results.push({status:"fulfilled",value:await job()});}catch(reason){results.push({status:"rejected",reason});}}return results;};
    const [meadowResult, forestResult, roadResult] = await settle([
      ()=>loadPbrMaterial(THREE, ktx2, ASSETS.meadow, 1, 1, resolution, maxAnisotropy),
      ()=>loadPbrMaterial(THREE, ktx2, ASSETS.forest, 1, 1, resolution, maxAnisotropy),
      ()=>loadPbrMaterial(THREE, ktx2, ASSETS.road, 1, 1, resolution, maxAnisotropy)
    ]);

    if (meadowResult.status === "fulfilled") {
      meadowMaterial = meadowResult.value;
      applyDryMeadowPalette(meadowMaterial);
      disposables.push(meadowMaterial);
      status.meadowGround = true;
    } else console.warn("Carvahall: Meadow Ground PBR falhou.", meadowResult.reason);

    if (forestResult.status === "fulfilled") {
      forestMaterial = forestResult.value;
      disposables.push(forestMaterial);
      status.forestFloor = true;
    } else console.warn("Carvahall: Spruce Forest Floor PBR falhou.", forestResult.reason);

    if (roadResult.status === "fulfilled") {
      roadMaterial = roadResult.value;
      disposables.push(roadMaterial);
      status.roadPbr = true;
    } else console.warn("Carvahall: Forest Gravel Road PBR falhou.", roadResult.reason);

    const loadApproved=()=>loadApprovedLandscape(THREE,root,loader,isMobile);
    const loadSurfaces=()=>settle([
      ()=>loadPbrMaterial(THREE,ktx2,ASSETS.granite,1,1,resolution,maxAnisotropy),
      ()=>loadPbrMaterial(THREE,ktx2,ASSETS.frost,1,1,resolution,maxAnisotropy)]);
    const approvedPromise=isMobile?null:loadApproved();
    const surfacePromise=isMobile?null:loadSurfaces();
    onProgress("CARREGANDO ÁRVORES E VEGETAÇÃO", 0.38);
    const treeLevelIndices = isMobile ? [1, 2] : [0, 1, 2];
    try {
      const treeLevels = await loadModelLevels(loader, treeLevelIndices.map((level) => ASSETS.spruce[level]),isMobile);
      modelRoots.push(...treeLevels.map((entry) => entry.scene));
      const spots=forestSpots();
      let youngLevels=null;
      try{youngLevels=await loadModelLevels(loader,treeLevelIndices.map(l=>ASSETS.young[l]),isMobile);modelRoots.push(...youngLevels.map(v=>v.scene));status.youngSpruce="loaded";}catch(e){status.youngSpruce="fallback-adult-size-variation: "+String(e.message||e);}
      const adults=spots.filter(p=>!p.young||!youngLevels).map(p=>({...p,scale:p.young?p.scale*.38:p.scale}));
      function forestLevels(levels){
        try{const derived=bakeForestImpostor(THREE,renderer,levels[isMobile?0:1]);derivedLods.push(derived);
          return {levels:[...levels,derived],cuts:isMobile?[12,40]:[15,43,125],range:isMobile?650:FOREST_RANGE,derived:true,coverage:derived.coverage};
        }catch(e){console.warn("Forest far LOD unavailable",e);return {levels,cuts:null,range:isMobile?350:620,derived:false,reason:String(e.message||e)};}
      }
      const adultLOD=forestLevels(treeLevels);
      forestField=makeForestCells(THREE,root,adultLOD.levels,adults,isMobile?[0,38]:[15,43],adultLOD.range,128,true,adultLOD.cuts,isMobile,streamBudget);
      fieldInstances.push(...forestField.meshes);
      let youngLOD=null;
      if(youngLevels){youngLOD=forestLevels(youngLevels);youngField=makeForestCells(THREE,root,youngLOD.levels,spots.filter(p=>p.young),isMobile?[0,38]:[15,43],youngLOD.range,128,true,youngLOD.cuts,isMobile,streamBudget);fieldInstances.push(...youngField.meshes);}
      status.forestInstances=spots.length;status.forestCells=forestField.cellCount+(youngField?.cellCount??0);status.forestLayout="zoned forest / continuous outer canopy";
      status.forestStatistics=forestStatistics(spots);
      status.forestFarLOD={adult:adultLOD.derived,young:youngLOD?.derived??null,adultRange:adultLOD.range,youngRange:youngLOD?.range??null,adultCoverage:adultLOD.coverage??null,youngCoverage:youngLOD?.coverage??null,adultFallback:adultLOD.reason??null,youngFallback:youngLOD?.reason??null};
      ruralTrees=createRegionalForest(THREE,root,adultLOD,youngLOD,makeInstancedLodField,{bounds:REGION_BOUNDS,heightAt,slopeAt:regionalSlopeAt,excluded:(x,z)=>forestExclusion(x,z)||inTherinsfordReserve(x,z,riverX(z)),biome:(x,z,y,s)=>regionalForestBiome(x,z,y,s,riverX(z),riverHalfWidth(z),roadX(z))},isMobile?[0,38]:[15,43],{mobile:isMobile,budget:streamBudget});
      status.regionalForestLayout='continuous canonical-zone interpretation / same approved adult-young spruce / streamed canopy';
      status.spruce = true;
    } catch (error) {
      console.warn("Carvahall: Norway Spruce não carregou.", error);
    }

    onProgress("FORMANDO CAMPOS DE CAPIM", 0.56);
    try {
      const grassLevelIndices = isMobile ? [2] : [0, 1, 2];
      const grassLevels = await loadModelLevels(loader, grassLevelIndices.map((level) => ASSETS.meadowGrass[level]),isMobile);
      applyDryGrassLevels(grassLevels);
      modelRoots.push(...grassLevels.map((entry) => entry.scene));
      sharedMeadowLevels=grassLevels;
      const meadow=meadowSpots(heightAt);
      // Same population on both devices; expensive LOD0 limited to close range.
      meadowField=makeForestCells(THREE,root,grassLevels,meadow,isMobile?[0,24]:[9,28],isMobile?45:90,32,false,null,isMobile,streamBudget);
      status.meadowInstances=meadow.length;status.meadowCells=meadowField.cellCount;
      status.meadowLayout="patchy late autumn cover, same placements on both device profiles";
      fieldInstances.push(...meadowField.meshes);
      ruralGrass=createRuralField(THREE,root,grassLevels,'grass',makeInstancedLodField,{budget:streamBudget});
      status.meadowGrass = true;
    } catch (error) {
      console.warn("Carvahall: Meadow Grass Patch não carregou.", error);
    }

    onProgress("DETALHANDO CAPIM E VEGETAÇÃO BAIXA", 0.68);
    try {
      const grassLevelIndices = isMobile ? [2] : [0, 1, 2];
      onProgress("CAPIM BAIXO: CARREGANDO MODELOS", .69);
      const grassLevels = await loadModelLevels(loader, grassLevelIndices.map((level) => ASSETS.grass[level]),isMobile);
      onProgress("CAPIM BAIXO: PREPARANDO INSTÂNCIAS", .70);
      applyDryGrassLevels(grassLevels);
      modelRoots.push(...grassLevels.map((entry) => entry.scene));
      const spots = makeGroundSpots(heightAt, 92);
      const distances = isMobile ? [0, 42] : [0, 22, 58];
      if(isMobile){clumpField=makeForestCells(THREE,root,grassLevels,spots,distances,65,32,false,null,true,streamBudget);}
      else for (let i = 0; i < spots.length; i += 1) {
        const spot = spots[i];
        const lod = makeLod(THREE, grassLevels, distances, spot.x, spot.y, spot.z, spot.scale, spot.yaw);
        lod.name = "Wild Grass Clump · field " + i;
        lod.userData.eleaFoliage=true;
        root.add(lod);
        lodObjects.push(lod);
      }
      status.grass = true;
    } catch (error) {
      console.warn("Carvahall: Wild Grass Clump não carregou.", error);
    }

    onProgress("CARREGANDO ELEMENTOS DE PAISAGEM", .76);
    approvedLandscape=await (approvedPromise||loadApproved());status.approvedLandscape=approvedLandscape.status;
    onProgress("CARREGANDO MATERIAIS DE ROCHA E GEADA", .86);
    const [graniteResult,frostResult]=await (surfacePromise||loadSurfaces());
    if(graniteResult.status==="fulfilled"){graniteMaterial=graniteResult.value;disposables.push(graniteMaterial);status.graniteRock="loaded-pbr";}else status.graniteRock="not-loaded: "+String(graniteResult.reason);
    if(frostResult.status==="fulfilled"){frostMaterial=frostResult.value;disposables.push(frostMaterial);status.frostGrass="loaded-pbr";}else status.frostGrass="not-loaded: "+String(frostResult.reason);
    status.ridge=approvedLandscape.status.ridge?.state==="retired-as-dominant-surface"?"real-dem-terrain":approvedLandscape.status.ridge?.state==="loaded-runtime-validated-bounds"?"asset-enhanced-continuous-terrain":"continuous-procedural-fallback";
    onProgress("AMBIENTE E HORIZONTE PRONTOS", 1);
  } catch (error) {
    console.warn("Carvahall: inicialização de loaders externos falhou; confira status dos assets.", error);
  }

  // Transcoding is complete; textures own their mipmaps. Do not keep the worker heap alive for the whole session.
  if(ktx2){ktx2.dispose();ktx2=null;}
  const previousStatus = { ...status };
  console.info("ELEA Carvahall environment asset status:", previousStatus);

  return {
    status,
    meadowMaterial,
    createSharedMeadowField(target,spots){if(!sharedMeadowLevels)return null;const field=makeInstancedLodField(THREE,target,sharedMeadowLevels,spots,[9,28],90,false,true);return {update:field.update,dispose(){for(const mesh of field.meshes){target.remove(mesh);mesh.dispose?.();}}};},
    forestMaterial,
    roadMaterial,
    graniteMaterial,
    frostMaterial,
    update(camera, dt = 0) {
      if (camera) {
        for (const lod of lodObjects) lod.update(camera);
        streamBudget?.begin(dt);
        // Rotate priority so nearby grass cannot starve trees or regional cells.
        const fields=[meadowField,forestField,youngField,clumpField,ruralTrees,ruralGrass];
        if(isMobile){const first=streamPriority++%fields.length;for(let i=0;i<fields.length;i++)fields[(first+i)%fields.length]?.update(camera,dt);}
        else for(const field of fields)field?.update(camera,dt);
        status.mobileCells={meadow:meadowField?.snapshot?.(),forest:forestField?.snapshot?.(),young:youngField?.snapshot?.(),clumps:clumpField?.snapshot?.()};
        status.ruralVegetation={trees:ruralTrees?.snapshot(),grass:ruralGrass?.snapshot()};
      }
    },
    dispose() {
      meadowField?.dispose?.();forestField?.dispose?.();youngField?.dispose?.();clumpField?.dispose?.();
      ruralTrees?.dispose();ruralGrass?.dispose();approvedLandscape?.dispose();
      for(const mesh of fieldInstances)mesh.dispose?.();
      for(const lod of derivedLods)lod.dispose();
      for (const item of disposables) {
        if (item?.isMaterial) {
          const textures = new Set([item.map, item.normalMap, item.aoMap, item.roughnessMap, item.metalnessMap].filter(Boolean));
          for (const texture of textures) texture.dispose?.();
        }
        item.dispose?.();
      }
      const modelTextures = new Set();
      for (const scene of modelRoots) {
        scene.traverse((node) => {
          if (node.isMesh) {
            node.geometry?.dispose?.();
            const mats = Array.isArray(node.material) ? node.material : [node.material];
            for (const mat of mats) {
              if (!mat) continue;
              for (const value of Object.values(mat)) {
                if (value?.isTexture) modelTextures.add(value);
              }
              mat.dispose?.();
            }
          }
        });
      }
      for (const texture of modelTextures) texture.dispose?.();
      if (ktx2) ktx2.dispose();
      root.remove(...lodObjects, ...modelInstances, ...fieldInstances);
    }
  };
}
