export function createEmptyCarvahall(THREE, scene) {
  const root = new THREE.Group();
  root.name = "Carvahall — espaço inicial vazio";

  // Piso provisório para testar movimento e escala. Não representa o terreno canônico.
  const floorGeometry = new THREE.PlaneGeometry(4000, 4000, 1, 1);
  const floorMaterial = new THREE.MeshStandardMaterial({
    color: 0x85877f,
    roughness: 1,
    metalness: 0
  });
  const floor = new THREE.Mesh(floorGeometry, floorMaterial);
  floor.name = "Piso neutro provisório — não canônico";
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -0.08;
  floor.receiveShadow = true;
  root.add(floor);

  scene.add(root);
  return {
    id: "carvahall-empty",
    root,
    update() {},
    dispose() {
      scene.remove(root);
      floorGeometry.dispose();
      floorMaterial.dispose();
    }
  };
}
