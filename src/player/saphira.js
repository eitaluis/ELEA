export function createSaphira(THREE, scene) {
  const root = new THREE.Group();
  root.name = "Saphira — blockout técnico provisório";
  root.position.set(-5, 0, -3.5);
  scene.add(root);
  const material = new THREE.MeshStandardMaterial({
    color: 0x777e7a, roughness: 0.9, metalness: 0, side: THREE.DoubleSide
  });
  const geometries = [];
  const addMesh = (geometry, parent, position, scale, rotation) => {
    geometries.push(geometry);
    const mesh = new THREE.Mesh(geometry, material);
    if (position) mesh.position.set(...position);
    if (scale) mesh.scale.set(...scale);
    if (rotation) mesh.rotation.set(...rotation);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  };
  // Blockout geométrico para teste. Não determina anatomia, cor ou proporção canônica.
  addMesh(new THREE.SphereGeometry(1, 20, 14), root, [0, 1.7, 0], [0.85, 0.7, 2.1]);
  addMesh(new THREE.CapsuleGeometry(0.27, 1.0, 5, 10), root, [0, 2.15, -1.65], [1, 1, 1], [-0.42, 0, 0]);
  addMesh(new THREE.SphereGeometry(0.36, 16, 12), root, [0, 2.55, -2.25], [1.15, 0.8, 1]);
  addMesh(new THREE.ConeGeometry(0.18, 1.8, 8), root, [0, 1.25, 2.45], [1, 1, 1], [Math.PI / 2, 0, 0]);
  for (const side of [-1, 1]) {
    const wing = new THREE.Shape();
    wing.moveTo(0, 0);
    wing.quadraticCurveTo(side * 1.3, 1.15, side * 4.2, 2.2);
    wing.quadraticCurveTo(side * 3.65, 0.45, side * 3.1, -0.65);
    wing.quadraticCurveTo(side * 1.3, -0.3, 0, 0);
    addMesh(new THREE.ShapeGeometry(wing, 12), root, [0, 2.0, 0.15], null, null);
    const legGeometry = new THREE.CapsuleGeometry(0.13, 0.55, 4, 8);
    addMesh(legGeometry, root, [side * 0.62, 0.8, -0.7], null, [0.1, 0, side * -0.35]);
    addMesh(legGeometry.clone(), root, [side * 0.62, 0.8, 0.95], null, [-0.1, 0, side * -0.35]);
  }
  let elapsed = 0;
  return {
    root,
    stats: { proxy: true, note: "blockout neutro; design definitivo não selecionado" },
    clips: [],
    update(dt) { elapsed += Math.min(dt, 0.05); root.position.y = Math.sin(elapsed * 1.6) * 0.035; },
    dispose() {
      scene.remove(root);
      geometries.forEach((geometry) => geometry.dispose());
      material.dispose();
    }
  };
}