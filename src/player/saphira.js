// Abstract neutral companion placeholder. It does not define Saphira's final anatomy or scale.
export async function createSaphira(THREE, scene) {
  const root = new THREE.Group();
  root.name = "Companion scale marker · temporary";
  root.position.set(12, 0, 33);
  const material = new THREE.MeshStandardMaterial({
    color: 0x858d8a,
    roughness: 1,
    metalness: 0
  });
  const geometries = [];

  const add = (geometry, x, y, z, rotation = null) => {
    geometries.push(geometry);
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(x, y, z);
    if (rotation) mesh.rotation.set(rotation.x, rotation.y, rotation.z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    root.add(mesh);
    return mesh;
  };

  const body = add(new THREE.CapsuleGeometry(0.75, 3.4, 3, 8), 0, 1.4, 0, new THREE.Euler(0, 0, Math.PI / 2));
  body.scale.set(1, 1, 1.35);
  add(new THREE.SphereGeometry(0.62, 8, 6), 2.05, 1.65, 0);
  add(new THREE.CylinderGeometry(0.12, 0.2, 2.2, 6), -2.55, 1.15, 0, new THREE.Euler(0, 0, Math.PI / 2));
  add(new THREE.ConeGeometry(0.12, 0.72, 5), 2.48, 2.18, 0);
  add(new THREE.ConeGeometry(0.12, 0.72, 5), 2.48, 2.18, 0.38);
  add(new THREE.ConeGeometry(0.12, 0.72, 5), 2.48, 2.18, -0.38);

  const wing = new THREE.BufferGeometry();
  wing.setAttribute("position", new THREE.Float32BufferAttribute([
    0, 1.75, 0,
    -0.8, 2.15, -5.6,
    0.7, 1.55, -2.5,
    0, 1.75, 0,
    0.8, 2.15, 5.6,
    0.7, 1.55, 2.5
  ], 3));
  wing.setIndex([0, 1, 2, 3, 5, 4]);
  wing.computeVertexNormals();
  const wingMesh = add(wing, 0, 0, 0);
  wingMesh.material.side = THREE.DoubleSide;

  // Only the temporary proxy is rotated to match the shared -Z forward axis.
  const proxyVisual = new THREE.Group();
  proxyVisual.rotation.y = Math.PI / 2;
  for (const child of [...root.children]) proxyVisual.add(child);
  root.add(proxyVisual);
  scene.add(root);
  return {
    root,
    stats: { status: "temporary-neutral-proxy", finalAsset: false, boneCount: 0 },
    clips: [],
    takeoff: () => false,
    land: () => false,
    roar: () => false,
    bite: () => false,
    walk: () => false,
    update() {},
    dispose() {
      scene.remove(root);
      for (const geometry of geometries) geometry.dispose();
      material.dispose();
    }
  };
}
