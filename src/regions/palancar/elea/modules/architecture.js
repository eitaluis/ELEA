import {createHouseholdCandles,householdTableSurface} from "../../../../core/household-candles.mjs?v=household-candles-v3";
import {makeStaticBoxBatches} from "../../../../core/mobile-render-resources.mjs?v=mobile-renderer-2-residency-20261203";
import {INTERIOR_PREVIEW,homePreview,splitWall,previewLightSources} from "./interior-preview.js";
import {TAVERN_STORAGE,FORGE_TOOLS,homeStorage,footprint} from "./approved-interior-layout.js";
import {COMMERCIAL} from "./commercial-navigation.js";
import {createInteriorProps} from "./garrow-props.js?v=mobile-renderer-2-integrated-20261203";
export function buildCarvahallArchitecture(THREE, root, materials, notify, heightAt = () => 0, renderer = null, {fireFixtures,firePreview=false,mobile=false} = {}) {
  const groundAt = (x, z) => Number(heightAt(x, z)) || 0;
  const groundPoint = (x, z) => new THREE.Vector3(x, groundAt(x, z), z);
  const geometries = [],staticBoxes=[];
  const materialsOwned = [];
  const colliders = [];
  const interactables = [];
  const combatItems = [];
  const pointsOfInterest = [];
  const structures = [];
  // Reuse the exact approved bed/table assets at the existing furniture coordinates.
  // No new visual design or source asset; originals remain until successful load.
  const approvedFurniture={table:{points:[],fallback:[]},bed:{points:[],fallback:[],longAxis:"z"}};
  const propColliders={};
  function addApprovedProp(id,cx,cz,p){
    const x=cx+p.x,z=cz+p.z,key=p.key;
    const list=approvedFurniture[key]||(approvedFurniture[key]={points:[],fallback:[],onLoaded(){for(const c of propColliders[key]||[])c.active=true;},onUnloaded(){for(const c of propColliders[key]||[])c.active=false;}});
    const placement={x,z,y:groundAt(x,z)+(p.solid ? .16 : p.y),limits:p.limits,yaw:p.yaw||0};
    list.points.push(placement);
    if(p.solid){const [w,d]=footprint(p);addBoxCollider(id,x,z,w,d);const c=colliders.at(-1);c.active=false;(propColliders[key]||(propColliders[key]=[])).push(c);if(key==='sack'||key==='basket'){placement.actionId=id;placement.actionCollider=c;}}
  }
  const recordFurniture=(key,objects,x,z,limits,yaw=0)=>{const p=approvedFurniture[key];p.points.push({x,z,y:groundAt(x,z)+.16,limits,yaw});p.fallback.push(...objects);};
  const smokeSystems = [];
  const logInstances = [];
  const logGeometry = new THREE.CylinderGeometry(1, 1, 1, 10, 1, false);
  geometries.push(logGeometry);
  const logQuaternionX = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), Math.PI / 2);
  const logQuaternionZ = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), Math.PI / 2);
  const dummyMatrix = new THREE.Matrix4();
  const dummyPosition = new THREE.Vector3();
  const dummyScale = new THREE.Vector3();

  const addMesh = (name, geometry, material, position, rotation = null, parent = root) => {
    geometries.push(geometry);
    const mesh = new THREE.Mesh(geometry, material);
    mesh.name = name;
    mesh.position.copy(position);
    if (parent === root) mesh.position.y += groundAt(position.x, position.z);
    if (rotation) mesh.rotation.set(rotation.x, rotation.y, rotation.z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    parent.add(mesh);
    if(mobile&&parent===root&&/-(floorboard-\d+|floor-underlay|door-jamb-left|door-jamb-right|door-lintel)$/.test(name))staticBoxes.push(mesh);
    return mesh;
  };

  const box = (name, x, y, z, sx, sy, sz, material, parent = root, rotation = null) =>
    addMesh(name, new THREE.BoxGeometry(sx, sy, sz), material, new THREE.Vector3(x, y, z), rotation, parent);

  const cylinder = (name, x, y, z, rt, rb, h, material, segments = 12, parent = root, rotation = null) =>
    addMesh(name, new THREE.CylinderGeometry(rt, rb, h, segments), material, new THREE.Vector3(x, y, z), rotation, parent);

  const log = (x, y, z, length, axis = "x", tone = null) => {
    const quaternion = axis === "x" ? logQuaternionX : logQuaternionZ;
    logInstances.push({
      position: new THREE.Vector3(x, y + groundAt(x, z), z),
      quaternion,
      scale: new THREE.Vector3(0.19, length, 0.19),
      tone
    });
  };

  const addBoxCollider = (id, x, z, sx, sz) => {
    colliders.push({
      id,
      minX: x - sx / 2,
      maxX: x + sx / 2,
      minZ: z - sz / 2,
      maxZ: z + sz / 2,
      active: true
    });
  };

  function addFloorboards(id, cx, cz, width, depth) {
    const boardCount = Math.max(7, Math.round(width / 0.55));
    for (let i = 0; i < boardCount; i++) {
      const x = cx - width / 2 + (i + 0.5) * width / boardCount;
      box(id + "-floorboard-" + i, x, 0.10, cz, width / boardCount - 0.025, 0.12, depth, materials.plank);
    }
    box(id + "-floor-underlay", cx, 0.015, cz, width + 0.15, 0.08, depth + 0.15, materials.darkWood);
  }

  function addWindow(id, x, y, z, parent = root, rotationY = 0) {
    const group = new THREE.Group();
    group.name = id + "-window";
    group.position.set(x, y + (parent === root ? groundAt(x, z) : 0), z);
    group.rotation.y = rotationY;
    parent.add(group);
    if(!INTERIOR_PREVIEW)box(id + "-dark-glass", 0, 0, 0, 0.92, 0.76, 0.08, materials.glass, group);
    box(id + "-frame-top", 0, 0.43, 0, 1.12, 0.12, 0.18, materials.darkWood, group);
    box(id + "-frame-bottom", 0, -0.43, 0, 1.12, 0.12, 0.18, materials.darkWood, group);
    box(id + "-frame-left", -0.5, 0, 0, 0.12, 0.82, 0.18, materials.darkWood, group);
    box(id + "-frame-right", 0.5, 0, 0, 0.12, 0.82, 0.18, materials.darkWood, group);
    box(id + "-mullion-v", 0, 0, 0.055, 0.055, 0.76, 0.08, materials.darkWood, group);
    box(id + "-mullion-h", 0, 0, 0.055, 0.98, 0.055, 0.08, materials.darkWood, group);
    return group;
  }

  function addSmoke(id, x, z, topY) {
    const group = new THREE.Group();
    group.name = id + "-chimney-smoke";
    group.position.set(x, topY + groundAt(x, z), z);
    root.add(group);
    const puffs = [];
    for (let i = 0; i < 4; i++) {
      const puff = new THREE.Mesh(new THREE.SphereGeometry(0.28 + i * 0.045, 8, 6), materials.smoke);
      puff.position.set((Math.random() - 0.5) * 0.25, i * 0.52, (Math.random() - 0.5) * 0.18);
      puff.scale.set(1.0, 1.25, 0.9);
      group.add(puff);
      geometries.push(puff.geometry);
      puffs.push(puff);
    }
    smokeSystems.push({
      group,
      puffs,
      time: Math.random() * 4,
      update(dt) {
        this.time += dt;
        puffs.forEach((puff, i) => {
          const phase = (this.time * 0.32 + i * 0.24) % 1;
          puff.position.y = phase * 2.4;
          puff.position.x = Math.sin(this.time * 0.45 + i) * (0.1 + phase * 0.28);
          const scale = 0.7 + phase * 0.8;
          puff.scale.set(scale, scale * 1.18, scale);
          puff.material.opacity = 0.18 * (1 - phase * 0.6);
        });
      }
    });
    return group;
  }

  function addSign(id, text, x, y, z, width, parent = root) {
    const canvas = document.createElement("canvas");
    canvas.width = 512; canvas.height = 128;
    const ctx = canvas.getContext("2d");
    ctx.fillStyle = "#543922"; ctx.fillRect(0, 0, 512, 128);
    ctx.strokeStyle = "#c6a879"; ctx.lineWidth = 8; ctx.strokeRect(8, 8, 496, 112);
    ctx.fillStyle = "#e8d6ad"; ctx.font = "bold 46px Georgia"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.fillText(text, 256, 66);
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    materialsOwned.push(texture);
    const signMat = new THREE.MeshStandardMaterial({ map: texture, roughness: 0.8 });
    materialsOwned.push(signMat);
    const plate = box(id + "-sign-board", x, y, z, width, 0.78, 0.16, materials.darkWood, parent);
    plate.material = signMat;
    const face = new THREE.Mesh(new THREE.PlaneGeometry(width * 0.94, 0.68), signMat);
    face.position.set(x, y + (parent === root ? groundAt(x, z) : 0), z + 0.091);
    parent.add(face);
    geometries.push(face.geometry);
    return { plate, face };
  }

  function addDoor(id, cx, cz, depth, doorWidth, parent, doorY = 0) {
    const frontZ = cz + depth / 2;
    const hingeX = cx - doorWidth / 2;
    const pivot = new THREE.Group();
    pivot.name = id + "-door-hinge";
    pivot.position.set(hingeX, doorY + groundAt(cx, frontZ), frontZ + 0.015);
    parent.add(pivot);

    box(id + "-door-leaf", doorWidth / 2, 1.025, 0, doorWidth, 2.05, 0.16, materials.darkWood, pivot);
    const planks = Math.max(3, Math.round(doorWidth / 0.25));
    for (let i = 0; i < planks; i++) {
      box(id + "-door-plank-" + i, ((i + 0.5) / planks) * doorWidth, 1.025, 0.094,
        doorWidth / planks - 0.025, 1.95, 0.025, materials.plank, pivot);
    }
    box(id + "-door-crossbar-upper", doorWidth * 0.50, 1.575, 0.13, doorWidth * 0.88, 0.12, 0.08, materials.darkWood, pivot);
    box(id + "-door-crossbar-lower", doorWidth * 0.50, 0.475, 0.13, doorWidth * 0.88, 0.12, 0.08, materials.darkWood, pivot);
    cylinder(id + "-door-handle", doorWidth - 0.13, 1.02, 0.19, 0.07, 0.07, 0.09, materials.iron, 8, pivot,
      new THREE.Euler(0, 0, Math.PI / 2));

    const collider = {
      id: id + "-door-leaf-collider",
      minX: cx - doorWidth / 2,
      maxX: cx + doorWidth / 2,
      minZ: frontZ - 0.1,
      maxZ: frontZ + 0.1,
      active: true
    };
    colliders.push(collider);

    const target = {
      id: id + "-door-open",
      action: "door.open",
      label: "Abrir porta",
      shortLabel: "ABRIR",
      prompt: "Abrir porta · E",
      position: groundPoint(cx, frontZ + 1.0),
      maxDistance: 2.65,
      enabled: true,
      setOpen(open) {
        if (!open || pivot.userData.opening || pivot.userData.opened) return false;
        pivot.userData.opening = true;
        target.enabled = false;
        return true;
      }
    };
    interactables.push(target);

    return {
      pivot,
      collider,
      requestOpen:()=>target.setOpen(true),
      isOpen:()=>collider.active===false,
      update(dt) {
        if (!pivot.userData.opening) return;
        pivot.rotation.y = Math.min(Math.PI * 0.48, pivot.rotation.y + dt * 2.8);
        if (Math.abs(pivot.rotation.y) > 1.42) collider.active = false;
        if (Math.abs(pivot.rotation.y) >= Math.PI * 0.48) {
          pivot.userData.opening = false;
          pivot.userData.opened = true;
        }
      }
    };
  }

  function addChair(id, x, z, yaw = 0, previewApproach = null) {
    const group = new THREE.Group();
    group.name = id;
    group.position.set(x, groundAt(x, z), z);
    group.rotation.y = yaw;
    root.add(group);
    box(id + "-seat", 0, 0.48, 0, 0.76, 0.15, 0.72, materials.plank, group);
    box(id + "-back", 0, 0.88, -0.29, 0.76, 0.72, 0.12, materials.wood, group);
    for (const dx of [-0.28, 0.28]) for (const dz of [-0.25, 0.25]) {
      box(id + "-leg", dx, 0.24, dz, 0.11, 0.48, 0.11, materials.darkWood, group);
    }
    if(id.startsWith("carvahall-home-"))addBoxCollider(id+"-furniture",x,z,.76,.72);
    const approach=previewApproach??(id.startsWith("seven-sheaves-")?-.90:.76);
    const anchor = new THREE.Object3D();
    anchor.position.set(x + Math.sin(yaw) * approach,
      groundAt(x + Math.sin(yaw) * approach, z + Math.cos(yaw) * approach),
      z + Math.cos(yaw) * approach);
    anchor.rotation.y = yaw;
    root.add(anchor);
    interactables.push({
      id: id + "-sit",
      action: "sit",
      label: "Sentar",
      shortLabel: "SENTAR",
      prompt: "Sentar · E",
      position: groundPoint(x + Math.sin(yaw) * approach, z + Math.cos(yaw) * approach),
      anchor,
      posePosition:[x,groundAt(x,z)+.55,z],
      yaw,
      maxDistance: 1.45
    });
    return group;
  }

  function addBed(id, x, z, yaw = 0, approachSide = -1) {
    const group = new THREE.Group();
    group.name = id;
    group.position.set(x, groundAt(x, z), z);
    group.rotation.y = yaw;
    root.add(group);
    box(id + "-frame", 0, 0.24, 0, 1.55, 0.42, 2.25, materials.darkWood, group);
    box(id + "-mattress", 0, 0.49, 0, 1.46, 0.22, 2.15, materials.strawFloor, group);
    box(id + "-blanket", 0, 0.63, 0.28, 1.36, 0.08, 1.18, materials.plank, group);
    box(id + "-pillow", 0, 0.65, -0.81, 0.78, 0.16, 0.42, materials.strawFloor, group);
    recordFurniture("bed",[group],x,z,[1.55,.94,2.25],yaw);
    addBoxCollider(id+"-furniture",x,z,1.55,2.25);
    const anchor = new THREE.Object3D();
    anchor.position.set(x, groundAt(x, z), z);
    anchor.rotation.y = yaw;
    root.add(anchor);
    interactables.push({
      id: id + "-lie",
      action: "lie-down",
      label: "Deitar",
      shortLabel: "DEITAR",
      prompt: "Deitar na cama · E",
      position: groundPoint(x+approachSide*1.20,z),
      posePosition:[x,groundAt(x,z)+.65,z],
      yaw,
      maxDistance: 1.45
    });
    return group;
  }

  function addTable(id, x, z, sx = 1.45, sz = 0.95) {
    const fallback=[box(id + "-table-top", x, 0.78, z, sx, 0.15, sz, materials.plank)];
    for (const dx of [-sx * 0.39, sx * 0.39]) for (const dz of [-sz * 0.35, sz * 0.35]) {
      fallback.push(box(id + "-table-leg", x + dx, 0.39, z + dz, 0.12, 0.78, 0.12, materials.darkWood));
    }
    recordFurniture("table",fallback,x,z,[sx,.82,sz]);
    if(id.startsWith("carvahall-home-"))approvedFurniture.table.points.at(-1).candleRoom=id.slice(0,-6);
    // Commercial colliders are declared in commercial-navigation.js.
    if(id.startsWith("carvahall-home-"))addBoxCollider(id+"-furniture",x,z,sx,sz);
  }

  function addBench(id, x, z, yaw = 0) {
    const group = new THREE.Group();
    group.position.set(x, groundAt(x, z), z); group.rotation.y = yaw; root.add(group);
    box(id + "-seat", 0, 0.46, 0, 1.65, 0.14, 0.55, materials.plank, group);
    for (const x0 of [-0.62, 0.62]) box(id + "-leg", x0, 0.23, 0, 0.15, 0.46, 0.15, materials.darkWood, group);
    const anchor = new THREE.Object3D();
    anchor.position.set(x + Math.sin(yaw) * 0.67,
      groundAt(x + Math.sin(yaw) * 0.67, z + Math.cos(yaw) * 0.67),
      z + Math.cos(yaw) * 0.67);
    anchor.rotation.y = yaw;
    root.add(anchor);
    interactables.push({ id: id + "-sit", action: "sit", label: "Sentar", shortLabel: "SENTAR",
      prompt: "Sentar no banco · E", position: groundPoint(x + Math.sin(yaw) * 0.67, z + Math.cos(yaw) * 0.67), anchor, yaw, maxDistance: 2.0 });
  }

  function addWindowPair(id, x, z, width, depth, front = true) {
    const frontZ = front ? z + depth / 2 + 0.09 : z - depth / 2 - 0.09;
    addWindow(id + "-front-window-a", x - width * 0.3, 1.58, frontZ, root);
    addWindow(id + "-front-window-b", x + width * 0.3, 1.58, frontZ, root);
  }

  function roofQuad(id, vertices, material, uRepeat, vRepeat, parent) {
    const geo = new THREE.BufferGeometry();
    const v = new Float32Array(vertices.flat());
    geo.setAttribute("position", new THREE.BufferAttribute(v, 3));
    geo.setAttribute("uv", new THREE.Float32BufferAttribute([0,0,uRepeat,0,uRepeat,vRepeat,0,vRepeat], 2));
    geo.setIndex([0,1,2,0,2,3]);
    geo.computeVertexNormals();
    return addMesh(id, geo, material, new THREE.Vector3(), null, parent);
  }

  function addRoof(id, cx, cz, width, depth, wallY, rise, roofType, parent) {
    const group = new THREE.Group();
    group.name = id + "-roof";
    if (parent === root) group.position.y = groundAt(cx, cz);
    parent.add(group);
    const eave = wallY + 0.05;
    const ridge = wallY + rise;
    const halfW = width / 2 + 0.82;
    const frontZ = cz + depth / 2 + 0.92;
    const backZ = cz - depth / 2 - 0.92;
    const mat = roofType === "thatch" ? materials.thatch : materials.shingles;
    roofQuad(id + "-roof-front", [
      [cx - halfW, ridge, cz], [cx + halfW, ridge, cz],
      [cx + halfW, eave, frontZ], [cx - halfW, eave, frontZ]
    ], mat, 3.1, 2.0, group);
    roofQuad(id + "-roof-back", [
      [cx + halfW, ridge, cz], [cx - halfW, ridge, cz],
      [cx - halfW, eave, backZ], [cx + halfW, eave, backZ]
    ], mat, 3.1, 2.0, group);

    // Seal the actual ends of the ridge (X axis). Roofs remain present in play.
    for (const x of [cx - width / 2, cx + width / 2]) {
      const geo = new THREE.BufferGeometry();
      geo.setAttribute("position", new THREE.Float32BufferAttribute([
        x, wallY, cz - depth / 2,
        x, wallY, cz + depth / 2,
        x, ridge, cz
      ], 3));
      geo.setIndex([0,1,2]); geo.computeVertexNormals();
      const gable = addMesh(id + "-gable-" + x, geo, materials.wood, new THREE.Vector3(), null, group);
      gable.material.side = THREE.DoubleSide;
    }

    const beamY = wallY + 0.04;
    box(id + "-front-eave-beam", cx, beamY, frontZ, width + 1.6, 0.22, 0.24, materials.darkWood, group);
    box(id + "-back-eave-beam", cx, beamY, backZ, width + 1.6, 0.22, 0.24, materials.darkWood, group);
    cylinder(id + "-ridge-cap", cx, ridge + 0.07, cz, 0.17, 0.17, width + 1.7, materials.darkWood, 10, group,
      new THREE.Euler(0, 0, Math.PI / 2));
    return group;
  }

  function addChimney(id, x, y, z, parent = root) {
    const chimney = new THREE.Group();
    chimney.name = id + "-stone-chimney";
    chimney.position.set(x, y + groundAt(x, z), z);
    parent.add(chimney);
    box(id + "-chimney-base", 0, 0.8, 0, 1.15, 1.7, 1.05, materials.stone, chimney);
    for (let i = 0; i < 7; i++) {
      const sx = 0.78 + (i % 2) * 0.08;
      box(id + "-stone-course-" + i, (i % 2 ? -0.12 : 0.12), 1.68 + i * 0.24, 0,
        sx, 0.24, 0.82, i % 3 ? materials.stone : materials.stoneDark, chimney);
    }
    box(id + "-chimney-cap", 0, 3.45, 0, 1.05, 0.24, 1.0, materials.stoneDark, chimney);
    const smoke = addSmoke(id, x, z, y + 3.75);
    return { chimney, smoke };
  }

  function addPorch(id, cx, cz, width, depth) {
    const porchDepth = 1.85;
    const frontZ = cz + depth / 2 + porchDepth / 2 - 0.04;
    const porchWidth = width * 0.82;
    const plankCount = Math.max(6, Math.round(porchWidth / 0.5));
    for (let i = 0; i < plankCount; i++) {
      const x = cx - porchWidth / 2 + (i + 0.5) * porchWidth / plankCount;
      box(id + "-porch-deck-" + i, x, 0.16, frontZ, porchWidth / plankCount - 0.025, 0.22, porchDepth, materials.plank);
    }
    for (const x of [cx - porchWidth / 2 + 0.18, cx + porchWidth / 2 - 0.18]) {
      box(id + "-porch-post", x, 1.36, frontZ + 0.55, 0.22, 2.55, 0.22, materials.darkWood);
      box(id + "-porch-bracket", x + (x < cx ? 0.28 : -0.28), 2.25, frontZ - 0.08, 0.65, 0.16, 0.16, materials.wood,
        root, new THREE.Euler(0, 0, x < cx ? -0.25 : 0.25));
    }
    box(id + "-porch-header", cx, 2.62, frontZ + 0.55, porchWidth, 0.2, 0.22, materials.darkWood);
    box(id + "-porch-railing-left", cx - porchWidth / 2 + 0.12, 0.66, frontZ + 1.45, 0.13, 0.9, 0.13, materials.wood);
    box(id + "-porch-railing-right", cx + porchWidth / 2 - 0.12, 0.66, frontZ + 1.45, 0.13, 0.9, 0.13, materials.wood);
    box(id + "-porch-step", cx, 0.12, frontZ + 1.08, 2.1, 0.22, 0.72, materials.darkWood);
    addBench(id + "-porch-bench", cx - porchWidth * 0.25, frontZ + 0.64, Math.PI);
  }

  function addCabin(config) {
    const {
      id, label, x, z, width, depth, roofType = "shingle", doorWidth = 1.5,
      porch = true, kind = "home", interior = true, sign = null
    } = config;
    const wallY = 2.72;
    const radius = 0.19;
    const courses = 8;
    const frontZ = z + depth / 2;
    const backZ = z - depth / 2;
    const leftX = x - width / 2;
    const rightX = x + width / 2;
    const frontSide = (width - doorWidth) / 2;
    const frontLeftCenter = x - doorWidth / 2 - frontSide / 2;
    const frontRightCenter = x + doorWidth / 2 + frontSide / 2;

    addFloorboards(id, x, z, width, depth);

    // Horizontal logs, with a real opening at the entrance rather than a door painted on a box.
    for (let course = 0; course < courses; course++) {
      const y = 0.36 + course * 0.325;
      const windowCourse=INTERIOR_PREVIEW&&course>=3&&course<=5;
      const cutLogs=(lo,hi,zz,holes)=>{for(const [l,r] of splitWall(lo,hi,holes))log((l+r)/2,y,zz,r-l,"x",course%3);};
      const backHoles=[-.3,.3].map(k=>[x+width*k-.46,x+width*k+.46]);
      const frontHoles=[-.29,.29].map(k=>[x+width*k-.46,x+width*k+.46]);
      if(windowCourse)cutLogs(x-width/2-.31,x+width/2+.31,backZ,backHoles);else log(x, y, backZ, width + 0.62, "x", course % 3);
      log(leftX, y, z, depth + 0.48, "z", course % 3);
      log(rightX, y, z, depth + 0.48, "z", course % 3);
      if(windowCourse){cutLogs(x-width/2-.31,x+width/2+.31,frontZ,[...frontHoles,[x-doorWidth/2,x+doorWidth/2]]);}
      else if (y > 2.12) {
        log(x, y, frontZ, width + 0.62, "x", course % 3);
      } else {
        log(frontLeftCenter, y, frontZ, frontSide + 0.24, "x", course % 3);
        log(frontRightCenter, y, frontZ, frontSide + 0.24, "x", course % 3);
      }
    }

    // End-grain corner caps and lintel.
    for (const xx of [leftX, rightX]) {
      for (const zz of [frontZ, backZ]) {
        cylinder(id + "-corner-peg", xx, 1.72, zz, 0.12, 0.12, 0.52, materials.darkWood, 8);
      }
    }
    box(id + "-door-jamb-left", x - doorWidth / 2 - 0.13, 1.05, frontZ + 0.04, 0.22, 2.18, 0.24, materials.darkWood);
    box(id + "-door-jamb-right", x + doorWidth / 2 + 0.13, 1.05, frontZ + 0.04, 0.22, 2.18, 0.24, materials.darkWood);
    box(id + "-door-lintel", x, 2.18, frontZ + 0.04, doorWidth + 0.45, 0.25, 0.26, materials.darkWood);

    const door = addDoor(id, x, z, depth, doorWidth, root, 0);
    const roof = addRoof(id, x, z, width, depth, wallY, 1.05, roofType, root);
    const chimneyParts = addChimney(id, x + width * 0.29, 0.75, z - depth * 0.21);
    addWindowPair(id, x, z, width, depth, false);

    // Dark-framed front windows are set beside the entrance.
    addWindow(id + "-front-left", x - width * 0.29, 1.55, frontZ + 0.13);
    addWindow(id + "-front-right", x + width * 0.29, 1.55, frontZ + 0.13);

    if (porch) addPorch(id, x, z, width, depth);
    if (sign) addSign(id, sign, x, 3.22, frontZ + 0.99, Math.min(4.5, width * 0.62));

    // Collision volumes match the log walls and retain the clear doorway.
    addBoxCollider(id + "-back", x, backZ, width + 0.35, 0.45);
    addBoxCollider(id + "-left", leftX, z, 0.45, depth + 0.35);
    addBoxCollider(id + "-right", rightX, z, 0.45, depth + 0.35);
    addBoxCollider(id + "-front-left", frontLeftCenter, frontZ, Math.max(0.2, frontSide - 0.08), 0.45);
    addBoxCollider(id + "-front-right", frontRightCenter, frontZ, Math.max(0.2, frontSide - 0.08), 0.45);

    const building = { id, x, z, width, depth, roof, chimney: chimneyParts.chimney, smoke: chimneyParts.smoke, door, kind, frontZ };
    structures.push(building);
    pointsOfInterest.push({ id, name: label, category: kind, position: [x, groundAt(x, z + depth / 2 + 2.6), z + depth / 2 + 2.6] });

    if (interior && kind === "home") {
      const candidate=INTERIOR_PREVIEW?homePreview(id,width,depth):null;
      if(candidate){
        const t=candidate.table,c=candidate.chair,b=candidate.bed,s=candidate.chest,h=candidate.hearth;
        addTable(id+"-table",x+t[0],z+t[1],t[2],t[3]);
        addChair(id+"-chair",x+c[0],z+c[1],c[2],.90);
        addBed(id+"-bed",x+b[0],z+b[1],Math.PI,1);
        box(id+"-hearth",x+h[0],.54,z+h[1],1.05,1,.82,materials.stone);
        box(id+"-hearth-opening",x+h[0],.44,z+h[1]+.42,.56,.58,.08,materials.stoneDark);
        box(id+"-shelf",x+s[0],1.56,z+s[1],1.22,.12,.32,materials.darkWood);
        box(id+"-chest",x+s[0],.38,z+s[1],1.05,.72,.68,materials.wood);
        addBoxCollider(id+"-chest-furniture",x+s[0],z+s[1],1.05,.68);
        addBoxCollider(id+"-hearth-furniture",x+h[0],z+h[1],1.05,.82);
        homeStorage(id,width,depth).forEach((p,i)=>addApprovedProp(id+"-approved-"+i,x,z,p.solid?p:{...p,x:s[0],z:s[1]}));
        interactables.push({id:id+"-hearth-inspect",action:"inspect",label:"Examinar lareira",shortLabel:"LAREIRA",prompt:"Examinar a lareira · E",position:groundPoint(x+h[0],z+h[1]+.90),maxDistance:1.8,onInteract(){notify("Lareira doméstica — prévia técnica de planta.");return true;}});
        building.previewPlan=candidate;
      }else{
      addTable(id + "-table", x - width * 0.18, z - depth * 0.08, 1.35, 0.9);
      addChair(id + "-chair", x + width * 0.22, z + depth * 0.08, Math.PI);
      addBed(id + "-bed", x + width * 0.22, z - depth * 0.28, Math.PI);
      box(id + "-hearth", x - width * 0.29, 0.54, z - depth * 0.29, 1.05, 1.0, 0.82, materials.stone);
      box(id + "-hearth-opening", x - width * 0.29, 0.44, z - depth * 0.29 + 0.42, 0.56, 0.58, 0.08, materials.stoneDark);
      box(id + "-shelf", x - width * 0.30, 1.56, z + depth * 0.20, 1.22, 0.12, 0.32, materials.darkWood);
      box(id + "-chest", x - width * 0.30, 0.38, z + depth * 0.19, 1.05, 0.72, 0.68, materials.wood);
      addBoxCollider(id+"-chest-furniture",x-width*.30,z+depth*.19,1.05,.68);
      addBoxCollider(id+"-hearth-furniture",x-width*.29,z-depth*.29,1.05,.82);
      homeStorage(id,width,depth).forEach((p,i)=>addApprovedProp(id+"-approved-"+i,x,z,p));
      interactables.push({
        id: id + "-hearth-inspect", action: "inspect", label: "Examinar lareira", shortLabel: "LAREIRA",
        prompt: "Examinar a lareira · E", position: groundPoint(x - width * 0.29, z - depth * 0.29 + .90),
        maxDistance: 1.8, onInteract() { notify("Lareira doméstica e espaço de cozinha — composição interpretativa para uma casa rural de Carvahall."); return true; }
      });
      }
    }

    if (porch) {
      interactables.push({
        id: id + "-porch-inspect", action: "inspect", label: "Examinar varanda", shortLabel: "VARANDA",
        prompt: "Examinar a varanda · E", position: groundPoint(x, frontZ + 1.8),
        maxDistance: 2.1, onInteract() { notify("Varanda larga de madeira, ponto de conversa e negócios descrito para as casas de Carvahall."); return true; }
      });
    }

    return building;
  }

  function addBlacksmithInterior(x, z) {
    box("horst-forge-stone-hearth", x - 2.65, 0.63, z - 2.55, 2.15, 1.26, 1.15, materials.stone);
    box("horst-forge-fire-opening", x - 2.65, 0.6, z - 1.94, 1.25, 0.78, 0.1, materials.stoneDark);
    // Coal mound.
    for (let i = 0; i < 10; i++) {
      const coal = new THREE.Mesh(new THREE.DodecahedronGeometry(0.18 + Math.random() * 0.12, 0), materials.iron);
      coal.position.set(x - 2.9 + Math.random() * 0.55, 0.72 + Math.random() * 0.13, z - 1.95 + Math.random() * 0.3);
      coal.castShadow = true; root.add(coal); geometries.push(coal.geometry);
    }
    box("horst-anvil-stump", x + 1.25, 0.45, z + 0.25, 0.8, 0.9, 0.8, materials.darkWood);
    box("horst-anvil-body", x + 1.25, 1.03, z + 0.25, 1.0, 0.25, 0.5, materials.iron);
    cylinder("horst-quench-barrel", x - 0.85, 0.48, z + 0.42, 0.44, 0.48, 0.9, materials.stoneDark, 12);
    box("horst-workbench", x - 1.65, 0.76, z - 0.55, 2.0, 0.16, 0.8, materials.plank);
    // Tool rack and distinct tool silhouettes.
    box("horst-tool-rack", x + 3.65, 1.92, z - 0.65, 0.16, 1.4, 0.14, materials.darkWood);
    for (let i = 0; i < 6; i++) {
      const tool = cylinder("horst-hanging-tool-" + i, x + 3.2 + i * 0.19, 1.75 + (i % 2) * 0.18, z - 0.52, 0.045, 0.045, 0.85, materials.iron, 6);
      tool.rotation.z = (i - 2.5) * 0.09;
      const head=box("horst-tool-head-" + i, x + 3.2 + i * 0.19, 2.12 + (i % 2) * 0.18, z - 0.52, 0.32, 0.12, 0.14, materials.iron);
      if(i===2){
        // Existing technical tool, exactly the same geometry and world transforms.
        const item=new THREE.Group();item.name="horst-tool-test";
        item.position.copy(tool.position);item.position.y-=.36;root.add(item);
        root.updateMatrixWorld(true);item.attach(tool);item.attach(head);
        combatItems.push({id:"horst-tool-test",label:"Ferramenta da forja (teste)",object3D:item,
          visualStatus:"existing-technical-blockout",profile:{damage:22,reach:1.9,windup:.34,recovery:.95},
          pickup:{distance:.85,minHeight:.9,maxHeight:1.65,contact:.733,duration:2},gripRotation:[0,Math.PI/2,0]});
      }
    }
    const bellows = new THREE.Group();
    bellows.position.set(x - 3.65, 0.86 + groundAt(x - 3.65, z + 1.2), z + 1.2);
    root.add(bellows);
    box("horst-bellows-body", 0, 0, 0, 1.15, 0.52, 0.72, materials.plank, bellows);
    const handle = box("horst-bellows-handle", 0.12, 0.58, 0.36, 0.16, 0.92, 0.16, materials.darkWood, bellows);
    let pumpTimer = 0, npcOwner = null;
    const station = Object.freeze({
      id:"horst-bellows-work",kind:"station",object:handle,
      // Existing handle, world-space grip at upper half of its shaft.
      grip:[0,.22,0],
      claim(owner){if(pumpTimer>0||npcOwner&&npcOwner!==owner)return false;npcOwner=owner;return true;},
      stroke(owner,value){if(npcOwner!==owner)return false;handle.rotation.x=Math.max(-.36,Math.min(.36,value));return true;},
      release(owner){if(npcOwner===owner){npcOwner=null;handle.rotation.x=0;}}
    });
    interactables.push({
      id: "horst-forge-pump", action: "use", label: "Bombear fole", shortLabel: "FOLE",
      prompt: "Bombear o fole · E", position: groundPoint(x - 3.65, z + 2.23), maxDistance: 2.4,
      onInteract() { if(npcOwner)return false; pumpTimer = 1.8; notify("O fole alimenta o braseiro com ar. A animação final de ofício será refinada depois."); return true; }
    });
    interactables.push({
      id: "horst-anvil-inspect", action: "inspect", label: "Examinar bigorna", shortLabel: "BIGORNA",
      prompt: "Examinar a bigorna · E", position: groundPoint(x + 1.25, z + 1.25), maxDistance: 1.9,
      onInteract() { notify("Bigorna, ferramentas suspensas e recipiente de salmoura: objetos descritos na forja de Horst em Eragon."); return true; }
    });
    return {
      station,
      update(dt) {
        if(npcOwner)return;
        pumpTimer = Math.max(0, pumpTimer - dt);
        const phase = pumpTimer > 0 ? pumpTimer / 1.8 : 0;
        handle.rotation.x = pumpTimer > 0 ? Math.sin((1 - phase) * Math.PI * 8) * 0.36 : handle.rotation.x * 0.82;
      }
    };
  }

  function addTavernInterior(x, z) {
    box("seven-sheaves-long-bar", x - 3.25, 0.67, z - 2.6, 4.7, 1.28, 0.82, materials.darkWood);
    box("seven-sheaves-bar-top", x - 3.25, 1.34, z - 2.6, 4.95, 0.12, 0.98, materials.plank);
    addTable("seven-sheaves-table-a", x + 1.0, z - 2.45, 1.65, 1.05);
    addTable("seven-sheaves-table-b", x + 1.1, z + 1.6, 1.55, 1.0);
    addChair("seven-sheaves-chair-a", x + 1.0, z - 1.22, Math.PI);
    addChair("seven-sheaves-chair-b", x + 0.1, z + 1.6, Math.PI / 2);
    addChair("seven-sheaves-chair-c", x + 2.1, z + 1.6, -Math.PI / 2);
    box("seven-sheaves-fireplace", x + 4.15, 1.0, z - 2.9, 1.0, 1.9, 0.8, materials.stone);
    box("seven-sheaves-fire-opening", x + 4.15, 0.65, z - 2.45, 0.62, 0.75, 0.12, materials.stoneDark);
    for (let i = 0; i < 6; i++) {
      cylinder("seven-sheaves-carving-stave-" + i, x + 4.4, 0.24, z + 1.0 + i * 0.17, 0.045, 0.045, 0.72, materials.wood, 6);
    }
    interactables.push({
      id: "seven-sheaves-bar", action: "inspect", label: "Examinar balcão", shortLabel: "BALCÃO",
      prompt: "Examinar o balcão · E", position: groundPoint(x - 3.25, z - 1.65), maxDistance: 2.0,
      onInteract() { notify("Balcão comprido e baixo e mesas de carvalho — elementos descritos na Seven Sheaves."); return true; }
    });
  }

  function addButcherInterior(x, z) {
    // Customer room occupies the front half; the working/back room remains reachable through a real opening.
    box("sloan-fireplace-stone", x - 2.65, 0.98, z + 0.65, 1.5, 1.95, 0.75, materials.stone);
    box("sloan-fireplace-opening", x - 2.65, 0.62, z + 1.07, 0.9, 0.75, 0.08, materials.stoneDark);
    box("sloan-shop-counter", x + 2.45, 0.68, z + 0.75, 3.45, 1.28, 0.78, materials.plank);
    box("sloan-counter-top", x + 2.45, 1.34, z + 0.75, 3.58, 0.14, 0.92, materials.darkWood);

    const partitionZ = z - 0.9;
    const partitionDoorWidth = 1.2;
    const partitionDoorX = x + 0.35;
    const wallLeft = x - 4.1;
    const wallRight = x + 4.1;
    const doorLeft = partitionDoorX - partitionDoorWidth / 2;
    const doorRight = partitionDoorX + partitionDoorWidth / 2;
    const leftLength = doorLeft - wallLeft;
    const rightLength = wallRight - doorRight;
    box("sloan-backroom-partition-left", wallLeft + leftLength / 2, 1.2, partitionZ,
      leftLength, 2.4, 0.18, materials.darkWood);
    box("sloan-backroom-partition-right", doorRight + rightLength / 2, 1.2, partitionZ,
      rightLength, 2.4, 0.18, materials.darkWood);
    box("sloan-backroom-doorway-header", partitionDoorX, 2.34, partitionZ,
      partitionDoorWidth, 0.18, 0.2, materials.wood);
    addBoxCollider("sloan-backroom-partition-left-collider", wallLeft + leftLength / 2, partitionZ, leftLength, 0.28);
    addBoxCollider("sloan-backroom-partition-right-collider", doorRight + rightLength / 2, partitionZ, rightLength, 0.28);

    box("sloan-backroom-worktable", x + 1.7, 0.72, z - 2.55, 2.0, 0.16, 0.95, materials.plank);
    box("sloan-backroom-wrapping-shelf", x - 2.45, 1.42, z - 2.55, 1.4, 0.14, 0.35, materials.darkWood);

    // Straw is scattered through the customer room, leaving the rear work surface clear.
    for (let i = 0; i < 28; i++) {
      const straw = box("sloan-floor-straw-" + i,
        x - 3.1 + Math.random() * 6.0, 0.18 + Math.random() * 0.025,
        z - 0.5 + Math.random() * 3.8, 0.34 + Math.random() * 0.24, 0.018, 0.025,
        materials.strawFloor);
      straw.rotation.y = Math.random() * Math.PI;
    }
    interactables.push({
      id: "sloan-counter-inspect", action: "inspect", label: "Examinar balcão", shortLabel: "BALCÃO",
      prompt: "Examinar o balcão · E", position: groundPoint(x + 2.45, z + 1.65), maxDistance: 2.1,
      onInteract() { notify("O açougue de Sloan tem salão aquecido, balcão e cômodo dos fundos, conforme a descrição do primeiro livro."); return true; }
    });
    interactables.push({
      id: "sloan-backroom-inspect", action: "inspect", label: "Examinar área de preparo", shortLabel: "PREPARO",
      prompt: "Examinar a área de preparo · E", position: groundPoint(x + 1.7, z - 1.60), maxDistance: 2.0,
      onInteract() { notify("Área dos fundos para cortar e embrulhar a carne, conforme a cena do açougue no primeiro livro."); return true; }
    });
  }

  // Homes are deliberately spaced apart. Their exact coordinates are a production layout, not a map measurement from the novel.
  const houses = [
    addCabin({ id: "carvahall-home-west", label: "Casa de morador — oeste", x: -25, z: -8, width: 8.6, depth: 7.3, roofType: "thatch" }),
    addCabin({ id: "carvahall-home-east", label: "Casa de morador — leste", x: 21, z: -18, width: 7.8, depth: 6.8, roofType: "shingle" }),
    addCabin({ id: "carvahall-home-south", label: "Casa de morador — sul", x: 23, z: 16, width: 8.1, depth: 7.0, roofType: "thatch" }),
    addCabin({ id: "carvahall-home-northwest", label: "Casa de morador — noroeste", x: -36, z: 43, width: 8.8, depth: 7.5, roofType: "shingle" }),
    addCabin({ id: "carvahall-home-southeast", label: "Casa de morador — sudeste", x: 34, z: -49, width: 8.0, depth: 7.0, roofType: "thatch" })
  ];

  const forge = addCabin({
    id: "horst-forge", label: "Forja de Horst", x: -13, z: -40, width: 11.5, depth: 9.0,
    roofType: "shingle", doorWidth: 1.55, kind: "workshop", sign: "FORJA DE HORST"
  });
  const tavern = addCabin({
    id: "seven-sheaves", label: "Seven Sheaves", x: -13, z: 39, width: 13.0, depth: 10.0,
    roofType: "shingle", doorWidth: 1.55, kind: "tavern", sign: "SEVEN SHEAVES"
  });
  const butcher = addCabin({
    id: "sloan-butchery", label: "Açougue de Sloan", x: 22, z: 41, width: 8.5, depth: 7.8,
    roofType: "thatch", doorWidth: 1.55, kind: "shop", sign: "AÇOUGUE"
  });

  const forgeActions = addBlacksmithInterior(forge.x, forge.z);
  addTavernInterior(tavern.x, tavern.z);
  // Approved Tevy fixtures mounted at actual log walls, away from windows/doorways.
  // An already-burning source is an initial world condition, NOT a clock ignition.
  // Other torches remain unlit until a real NPC action is available.
  const firePilot={state:fireFixtures&&renderer?"waiting-near-tavern":"not-requested",id:"seven-sheaves-bar-candles",owner:"morn",preview:!!firePreview};
  const firePlacements=new Map();let fireDisposed=false;
  // No additional asset or timer ignition: reuse the approved cluster and
  // register only after its actual supporting table has loaded.
  const householdCandles=fireFixtures&&renderer?createHouseholdCandles({
    place:spec=>fireFixtures.placeOnSurface({...spec,parent:root}),
    remove:model=>{fireFixtures.unregister(model.id);root.remove(model.root);},
    isLit:id=>fireFixtures.isLit(id),setLit:(id,lit)=>fireFixtures.setLit(id,lit)
  }):null;
  Object.defineProperty(firePilot,"households",{enumerable:true,get:()=>householdCandles?.snapshot()||[]});
  approvedFurniture.table.onLoaded=(_height,items)=>{
    if(!householdCandles)return;
    items.forEach((table,i)=>{
      const roomId=approvedFurniture.table.points[i]?.candleRoom;if(!roomId)return;
      table.updateWorldMatrix(true,true);
      const bounds=new THREE.Box3().setFromObject(table);
      const surface=householdTableSurface(bounds.min.toArray(),bounds.max.toArray());
      if(surface)householdCandles.attach(roomId,surface);
    });
  };
  const homeSourceId="carvahall-home-west-portable-source";
  const homeSourceRoom="carvahall-home-west";
  const homeSourceStatus=firePilot.homeSource={id:homeSourceId,state:"waiting",technical:true};
  let cachedHomeTask=null,cachedHomeTarget=null;
  const clearStance=([x,z])=>!colliders.some(c=>c?.active!==false&&x>=c.minX-.305&&x<=c.maxX+.305&&z>=c.minZ-.305&&z<=c.maxZ+.305);
  function stanceNear(box,anchor){
    if(!box||!anchor?.every(Number.isFinite))return null;
    const [x,,z]=anchor,margin=.36;
    const options=[[x,box.maxZ+margin,0],[x,box.minZ-margin,Math.PI],[box.maxX+margin,z,Math.PI/2],[box.minX-margin,z,-Math.PI/2]];
    return options.filter(clearStance).sort((a,b)=>Math.hypot(a[0]-x,a[1]-z)-Math.hypot(b[0]-x,b[1]-z))[0]||null;
  }
  function westFireTask(){
    const source=firePlacements.get(homeSourceId),target=householdCandles?.targets().find(t=>t.roomId===homeSourceRoom);
    if(!source||!target)return null;
    if(cachedHomeTarget===target.object)return cachedHomeTask;
    cachedHomeTarget=target.object;
    const sourceAnchor=source.object.localToWorld(new THREE.Vector3(...source.grip)).toArray();
    const hearthBox=colliders.find(c=>c.id===homeSourceRoom+"-hearth-furniture");
    // Elain's existing rig: the right shoulder is about 0.15 m to +X
    // when facing -Z. Align the pickup to the near hearth edge.
    // 97 original Idle keys: estimated reach 0.514 m; aligned pickup
    // distance 0.478–0.500 m on a flat reference, versus 0.620–0.642 m.
    const aligned=hearthBox?[sourceAnchor[0]-.15,hearthBox.maxZ+.32,0]:null;
    const sourceStance=aligned&&clearStance(aligned)?aligned:null;
    const targetStance=stanceNear(colliders.find(c=>c.id===homeSourceRoom+"-table-furniture"),target.anchor);
    cachedHomeTask=sourceStance&&targetStance?{sourceId:source.id,targetId:target.id,sourceStance,targetStance,navigate:true,tiltRadians:Math.PI*75/180}:null;
    homeSourceStatus.contactStances=cachedHomeTask?{source:sourceStance,target:targetStance}:null;
    return cachedHomeTask;
  }
  const householdRecords=houses.map(h=>({
    id:h.id,kind:"household",bounds:[h.x-h.width/2,h.z-h.depth/2,h.x+h.width/2,h.frontZ],
    outside:[h.x,h.frontZ+.95],inside:[h.x,h.frontZ-.95],
    settle:[h.x,h.z+h.depth*.12],
    requestOpen:h.door.requestOpen,isOpen:h.door.isOpen,
    get fireTask(){return h.id===homeSourceRoom?westFireTask():null;}
  }));
  approvedFurniture.table.onUnloaded=()=>{householdCandles?.clear();cachedHomeTarget=null;cachedHomeTask=null;};
  const portableId="seven-sheaves-portable-source";
  firePilot.portable={state:"waiting",id:portableId};
  const candleX=tavern.x-3.25,candleZ=tavern.z-2.6;
  const initialSources=new Set(["horst-forge","seven-sheaves","sloan-butchery","carvahall-home-west","carvahall-home-south"]);
  const wallFixtures=structures.map(b=>{
    const x=b.x+1.45,z=b.frontZ+.195;
    return {id:b.id+"-entrance-torch",state:"waiting",kind:"torch",position:[x,groundAt(x,z)+1.65,z],yaw:0,lit:initialSources.has(b.id)};
  });
  // Interior fixture on the back wall of the Seven Sheaves; reserved for the future ignition task.
  const ix=tavern.x-3.25,iz=tavern.z-tavern.depth/2+.195;
  wallFixtures.push({id:"seven-sheaves-interior-torch",state:"waiting",kind:"torch",position:[ix,groundAt(ix,iz)+1.15,iz],yaw:0,lit:false,roomId:tavern.id});
  firePilot.torches=wallFixtures.map(({id,state,lit,roomId})=>({id,state,lit,roomId:roomId??null}));
  function loadFirePilot(player){
   if(!fireFixtures||!renderer||fireDisposed)return;
   if(homeSourceStatus.state==="waiting"&&Math.hypot(player.x-houses[0].x,player.z-houses[0].z)<=55){
    const hearth=root.getObjectByName(homeSourceRoom+"-hearth");
    if(hearth){hearth.updateWorldMatrix(true,true);const bb=new THREE.Box3().setFromObject(hearth);
     if(!bb.isEmpty()&&bb.max.x-bb.min.x>=.35&&bb.max.z-bb.min.z>=.35){
      const center=bb.getCenter(new THREE.Vector3());const position=[center.x,bb.max.y,bb.max.z-.08];homeSourceStatus.state="loading";
      void fireFixtures.placePortable({id:homeSourceId,parent:root,position,roomId:homeSourceRoom}).then(model=>{
       if(!model){homeSourceStatus.state="unavailable";return;}
       if(fireDisposed){fireFixtures.unregister(model.id);root.remove(model.root);return;}
       firePlacements.set(model.id,model);Object.assign(homeSourceStatus,{state:"registered",anchor:model.anchor,lod:model.lod});
      }).catch(e=>{if(!fireDisposed){homeSourceStatus.state="failed";homeSourceStatus.reason=String(e.message||e);}});
     }else homeSourceStatus.state="invalid-support";
    }else homeSourceStatus.state="missing-hearth";
   }
   if(firePilot.state==="waiting-near-tavern"&&Math.hypot(player.x-tavern.x,player.z-tavern.z)<=55){
    firePilot.state="loading";
    void fireFixtures.placeOnSurface({id:firePilot.id,kind:"candle",parent:root,position:[candleX,groundAt(candleX,candleZ)+1.40,candleZ],maxFootprint:.48,lit:true,roomId:tavern.id}).then(model=>{
     if(!model){firePilot.state="unavailable";return;}
     if(fireDisposed){fireFixtures.unregister(model.id);root.remove(model.root);return;}
     firePlacements.set(model.id,model);Object.assign(firePilot,{state:"registered",lod:model.lod,anchor:model.anchor,size:model.size});
    }).catch(e=>{if(!fireDisposed){firePilot.state="failed";firePilot.reason=String(e.message||e);}});
   }
   if(firePilot.portable.state==="waiting"&&Math.hypot(player.x-tavern.x,player.z-tavern.z)<=55){
    firePilot.portable.state="loading";
    const x=candleX+.65,z=candleZ-.40;
    void fireFixtures.placePortable({id:portableId,parent:root,position:[x,groundAt(x,z)+1.40,z],roomId:tavern.id}).then(model=>{
     if(!model){firePilot.portable.state="unavailable";return;}
     if(fireDisposed){fireFixtures.unregister(model.id);root.remove(model.root);return;}
     firePlacements.set(model.id,model);Object.assign(firePilot.portable,{state:"registered",anchor:model.anchor,lod:model.lod});
    }).catch(e=>{if(!fireDisposed){firePilot.portable.state="failed";firePilot.portable.reason=String(e.message||e);}});
   }
   for(let i=0;i<wallFixtures.length;i++){
    const f=wallFixtures[i],status=firePilot.torches[i];if(status.state!=="waiting"||Math.hypot(player.x-f.position[0],player.z-f.position[2])>115)continue;
    status.state="loading";
    void fireFixtures.placeOnWall({...f,parent:root}).then(model=>{
     if(!model){status.state="unavailable";return;}
     if(fireDisposed){fireFixtures.unregister(model.id);root.remove(model.root);return;}
     firePlacements.set(model.id,model);Object.assign(status,{state:"registered",lod:model.lod,anchor:model.anchor,size:model.size});
    }).catch(e=>{if(!fireDisposed){status.state="failed";status.reason=String(e.message||e);}});
   }
  }
  addButcherInterior(butcher.x, butcher.z);
  TAVERN_STORAGE.forEach((p,i)=>addApprovedProp("seven-sheaves-approved-barrel-"+i,tavern.x,tavern.z,p));
  FORGE_TOOLS.forEach((p,i)=>addApprovedProp("horst-approved-tool-"+i,forge.x,forge.z,p));
  // No new meshes: align collision to existing fixed furniture.
  for(const [key,b] of [["forge",forge],["tavern",tavern],["butcher",butcher]]){
    const c=COMMERCIAL[key];
    if(b.x!==c.center[0]||b.z!==c.center[1]||b.width!==c.size[0]||b.depth!==c.size[1])throw Error("Commercial navigation layout mismatch "+key);
    for(const [id,x,z,w,d] of c.solids)addBoxCollider(b.id+"-furniture-"+id,b.x+x,b.z+z,w,d);
  }

  // Fisk's hand-cranked well: the source describes the bucket and crank, not a canonical masonry design.
  const wellX = 8.0, wellZ = 7.5;
  cylinder("fisk-well-stone-ring", wellX, 0.46, wellZ, 1.12, 1.18, 0.86, materials.stone, 18);
  cylinder("fisk-well-dark-opening", wellX, 0.91, wellZ, 0.78, 0.82, 0.09, materials.stoneDark, 18);
  for (const x of [wellX - 1.02, wellX + 1.02]) {
    box("fisk-well-post", x, 1.58, wellZ, 0.22, 3.15, 0.22, materials.darkWood);
  }
  box("fisk-well-crossbeam", wellX, 3.03, wellZ, 2.45, 0.23, 0.25, materials.darkWood);
  cylinder("fisk-well-spindle", wellX + 1.14, 2.25, wellZ, 0.16, 0.16, 0.42, materials.iron, 10, root,
    new THREE.Euler(Math.PI / 2, 0, Math.PI / 2));
  const crank = new THREE.Group(); crank.position.set(wellX + 1.35, 2.2 + groundAt(wellX + 1.35, wellZ), wellZ); root.add(crank);
  box("fisk-well-crank-arm", 0, 0.18, 0, 0.12, 0.9, 0.12, materials.iron, crank);
  box("fisk-well-crank-handle", 0.32, 0.56, 0, 0.72, 0.12, 0.12, materials.darkWood, crank);
  const rope = cylinder("fisk-well-rope", wellX, 1.65, wellZ, 0.035, 0.035, 1.5, materials.darkWood, 6);
  const bucket = cylinder("fisk-well-bucket", wellX, 0.25, wellZ, 0.23, 0.19, 0.42, materials.iron, 10);
  let wellTimer = 0;
  let wellRunning = false;
  interactables.push({
    id: "fisk-well-draw-water", action: "use", label: "Puxar água", shortLabel: "ÁGUA",
    prompt: "Girar a manivela · E", position: groundPoint(wellX + 1.65, wellZ + 0.8), maxDistance: 2.35,
    onInteract() {
      if (!wellRunning) { wellRunning = true; wellTimer = 2.4; notify("Você gira a manivela e puxa o balde do poço."); }
      return true;
    }
  });
  pointsOfInterest.push({ id: "fisk-well", name: "Poço de Fisk", category: "well", position: [wellX, groundAt(wellX, wellZ), wellZ] });

  // Shared horizontal-log batch minimizes draw calls without sacrificing the round timber silhouette.
  const logs = new THREE.InstancedMesh(logGeometry, materials.wood, logInstances.length);
  logs.name = "Carvahall-built-log-wall-modules";
  logInstances.forEach((item, i) => {
    dummyMatrix.compose(item.position, item.quaternion, item.scale);
    logs.setMatrixAt(i, dummyMatrix);
    if (logs.setColorAt) {
      const shades = [0x8d6846, 0xa27b50, 0x755238, 0x98704a];
      logs.setColorAt(i, new THREE.Color(shades[item.tone ?? (i % shades.length)]));
    }
  });
  logs.instanceMatrix.needsUpdate = true;
  logs.castShadow = true; logs.receiveShadow = true;
  root.add(logs);

  const staticBatch=mobile?makeStaticBoxBatches(THREE,root,staticBoxes):null;
  const interiorProps=renderer?createInteriorProps(THREE,root,approvedFurniture,renderer,{mobile}):null;
  const decorUpdate = {
    update(dt, context = {}) {
      const p=context.player?.root?.position;
      if(p){interiorProps?.update(Math.hypot(p.x,p.z)<145);loadFirePilot(p);}
      for (const building of structures) building.door?.update(dt);
      for (const smoke of smokeSystems) smoke.update(dt);
      forgeActions.update(dt);
      if (wellRunning) {
        const t = Math.max(0, wellTimer / 2.4);
        wellTimer = Math.max(0, wellTimer - dt);
        const phase = 1 - t;
        crank.rotation.z = -phase * Math.PI * 3.0;
        bucket.position.y = 0.25 + Math.sin(phase * Math.PI) * 1.0;
        rope.scale.y = 1 - Math.sin(phase * Math.PI) * 0.42;
        if (wellTimer <= 0) {
          wellRunning = false;
          crank.rotation.z = 0;
          bucket.position.y = 0.25;
          rope.scale.y = 1;
        }
      }
      // No cutaway roof mode during normal gameplay. ELEA constrains the indoor camera.
    },
    dispose() {
      fireDisposed=true;for(const model of firePlacements.values()){fireFixtures?.unregister(model.id);root.remove(model.root);}firePlacements.clear();
      householdCandles?.dispose();interiorProps?.dispose();staticBatch?.dispose();
      for (const geo of geometries) geo.dispose();
      for (const mat of materialsOwned) mat.dispose();
      root.remove(logs);
    }
  };

  return {
    colliders,
    interactables,
    combatItems,
    pointsOfInterest,
    structures,
    furnitureStatus:interiorProps?.status||{},staticBatch:staticBatch?.snapshot()||null,
    firePilot,
    getNpcActionObjects:()=>{
      const items=[...(interiorProps?.getNpcActionObjects()||[]),forgeActions.station,...householdRecords,...(householdCandles?.targets()||[])];
       const householdSource=firePlacements.get(homeSourceId);if(householdSource)items.push(householdSource);
      const source=firePlacements.get(portableId),target=firePlacements.get("seven-sheaves-interior-torch");
      if(source)items.push(source);
      if(target)items.push({id:target.id,kind:"fire-target",object:target.root,anchor:target.anchor,isLit:()=>fireFixtures.isLit(target.id),ignite:()=>{const ok=fireFixtures.setLit(target.id,true);if(ok){const status=firePilot.torches.find(t=>t.id===target.id);if(status)status.lit=true;}return ok;}});
      return items;
    },
    interiorZones: structures.map(b => ({id:b.id,kind:b.kind,bounds:[b.x-b.width/2,b.z-b.depth/2,b.x+b.width/2,b.z+b.depth/2],floorY:groundAt(b.x,b.z),ceilingY:groundAt(b.x,b.z)+2.65,wallInset:.28,cameraBlockers:colliders.filter(c=>(c.id.startsWith(b.id+'-')||b.id==='sloan-butchery'&&c.id.startsWith('sloan-backroom-'))&&c.id.includes('partition')),profile:b.kind==='home'?b.id:b.kind,previewLights:INTERIOR_PREVIEW?previewLightSources(b.kind,b.x,b.z,b.width,b.depth,groundAt(b.x,b.z),b.previewPlan?.hearth):[],previewPlan:b.previewPlan||null,detailStatus:b.kind==='home'?'approved-props-varied-final-layout-pending':'approved-props-and-existing-layout-visual-QA-pending'})),
    update: decorUpdate.update,
    dispose: decorUpdate.dispose
  };
}
