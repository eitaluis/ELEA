import { applyDryMeadowPalette } from "./autumn.js";

export function createCarvahallMaterials(THREE) {
  const textures = [];
  const makeTexture = (draw, size = 512) => {
    const canvas = document.createElement("canvas");
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext("2d");
    draw(ctx, size);
    const texture = new THREE.CanvasTexture(canvas);
    texture.wrapS = THREE.RepeatWrapping;
    texture.wrapT = THREE.RepeatWrapping;
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = 4;
    textures.push(texture);
    return texture;
  };

  const woodMap = makeTexture((ctx, s) => {
    ctx.fillStyle = "#755037";
    ctx.fillRect(0, 0, s, s);
    for (let i = 0; i < 160; i++) {
      const y = Math.random() * s;
      const hue = 20 + Math.random() * 18;
      ctx.strokeStyle = "hsla(" + hue + ", 28%, " + (18 + Math.random() * 24) + "%, " + (0.10 + Math.random() * 0.18) + ")";
      ctx.lineWidth = 1 + Math.random() * 4;
      ctx.beginPath();
      ctx.moveTo(0, y);
      for (let x = 0; x <= s; x += 40) ctx.lineTo(x, y + Math.sin(x * 0.018 + i) * (1 + Math.random() * 3));
      ctx.stroke();
    }
    for (let i = 0; i < 85; i++) {
      const x = Math.random() * s, y = Math.random() * s;
      ctx.strokeStyle = "rgba(36,22,14,.22)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.ellipse(x, y, 5 + Math.random() * 16, 2 + Math.random() * 5, Math.random(), 0, Math.PI * 2);
      ctx.stroke();
    }
  }, 512);
  woodMap.repeat.set(2.5, 1);

  const shingleMap = makeTexture((ctx, s) => {
    ctx.fillStyle = "#554537";
    ctx.fillRect(0, 0, s, s);
    const rowH = 42;
    for (let row = 0; row < s / rowH + 1; row++) {
      const offset = row % 2 ? -36 : 0;
      for (let x = offset; x < s + 40; x += 72) {
        const light = 25 + Math.random() * 17;
        ctx.fillStyle = "hsl(31, 22%, " + light + "%)";
        ctx.beginPath();
        ctx.moveTo(x + 2, row * rowH + 2);
        ctx.lineTo(x + 68, row * rowH + 2);
        ctx.lineTo(x + 64, row * rowH + rowH - 2);
        ctx.lineTo(x + 35, row * rowH + rowH + 4);
        ctx.lineTo(x + 3, row * rowH + rowH - 2);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = "rgba(25,19,14,.36)";
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.strokeStyle = "rgba(230,207,164,.10)";
        ctx.beginPath();
        ctx.moveTo(x + 8, row * rowH + 7);
        ctx.lineTo(x + 59, row * rowH + 7);
        ctx.stroke();
      }
    }
  }, 512);
  shingleMap.repeat.set(2.6, 2.1);

  const thatchMap = makeTexture((ctx, s) => {
    ctx.fillStyle = "#92764a";
    ctx.fillRect(0, 0, s, s);
    for (let i = 0; i < 620; i++) {
      const x = Math.random() * s, y = Math.random() * s;
      const len = 7 + Math.random() * 42;
      ctx.strokeStyle = "hsla(" + (35 + Math.random() * 19) + ", " + (26 + Math.random() * 30) + "%, " + (24 + Math.random() * 42) + "%, .55)";
      ctx.lineWidth = 1 + Math.random() * 2.2;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.quadraticCurveTo(x + 5, y + len * 0.45, x + (Math.random() - 0.5) * 8, y + len);
      ctx.stroke();
    }
    for (let y = 24; y < s; y += 55) {
      ctx.strokeStyle = "rgba(48,34,20,.25)";
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(s, y + 5); ctx.stroke();
    }
  }, 512);
  thatchMap.repeat.set(2.5, 2);

  const groundMap = makeTexture((ctx, s) => {
    ctx.fillStyle = "#8b825f";
    ctx.fillRect(0, 0, s, s);
    for (let i = 0; i < 18000; i++) {
      const x = Math.random() * s, y = Math.random() * s;
      const green = Math.random() > 0.48;
      ctx.fillStyle = green
        ? "rgba(64,83,48," + (0.06 + Math.random() * 0.18) + ")"
        : "rgba(180,151,98," + (0.04 + Math.random() * 0.13) + ")";
      ctx.fillRect(x, y, 1 + Math.random() * 3, 1 + Math.random() * 2);
    }
  }, 512);
  groundMap.repeat.set(1, 1);

  const dirtMap = makeTexture((ctx, s) => {
    ctx.fillStyle = "#796548";
    ctx.fillRect(0, 0, s, s);
    for (let i = 0; i < 9000; i++) {
      const x = Math.random() * s, y = Math.random() * s;
      ctx.fillStyle = Math.random() > 0.5 ? "rgba(42,32,21,.15)" : "rgba(204,174,124,.15)";
      ctx.fillRect(x, y, 1 + Math.random() * 5, 1 + Math.random() * 3);
    }
  }, 512);
  dirtMap.repeat.set(1, 1);

  const strawMap = makeTexture((ctx, s) => {
    ctx.fillStyle = "#a99a69";
    ctx.fillRect(0, 0, s, s);
    for (let i = 0; i < 900; i++) {
      const x = Math.random() * s, y = Math.random() * s;
      ctx.strokeStyle = "rgba(72,57,32," + (0.12 + Math.random() * 0.22) + ")";
      ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 10 + Math.random() * 35, y + 3 + Math.random() * 7); ctx.stroke();
    }
  }, 256);
  strawMap.repeat.set(6, 4);

  const mats = {
    terrain: new THREE.MeshStandardMaterial({ color: 0xc0ae7f, map: groundMap, roughness: 1 }),
    dirt: new THREE.MeshStandardMaterial({ color: 0x927750, map: dirtMap, roughness: 1 }),
    river: new THREE.MeshStandardMaterial({ color: 0x6f9695, roughness: 0.22, metalness: 0.02, transparent: true, opacity: 0.88 }),
    riverFoam: new THREE.MeshBasicMaterial({ color: 0xd5e2d9, transparent: true, opacity: 0.65 }),
    wood: new THREE.MeshStandardMaterial({ color: 0xffffff, map: woodMap, roughness: 0.94 }),
    darkWood: new THREE.MeshStandardMaterial({ color: 0x493426, map: woodMap, roughness: 0.97 }),
    plank: new THREE.MeshStandardMaterial({ color: 0xb08a5a, map: woodMap, roughness: 0.96 }),
    shingles: new THREE.MeshStandardMaterial({ color: 0xffffff, map: shingleMap, roughness: 1, side: THREE.DoubleSide }),
    thatch: new THREE.MeshStandardMaterial({ color: 0xffffff, map: thatchMap, roughness: 1, side: THREE.DoubleSide }),
    strawFloor: new THREE.MeshStandardMaterial({ color: 0xd0bd83, map: strawMap, roughness: 1 }),
    stone: new THREE.MeshStandardMaterial({ color: 0x8b8576, roughness: 1 }),
    stoneDark: new THREE.MeshStandardMaterial({ color: 0x4a4740, roughness: 1 }),
    iron: new THREE.MeshStandardMaterial({ color: 0x3b4140, roughness: 0.7, metalness: 0.58 }),
    glass: new THREE.MeshStandardMaterial({ color: 0x3c4e4d, roughness: 0.2, metalness: 0.1 }),
    leaf: new THREE.MeshStandardMaterial({ color: 0x566346, roughness: 1 }),
    leafLight: new THREE.MeshStandardMaterial({ color: 0x6e7950, roughness: 1 }),
    grass: new THREE.MeshStandardMaterial({ color: 0x8d925f, roughness: 1, side: THREE.DoubleSide }),
    mountain: new THREE.MeshStandardMaterial({ color: 0x777b70, roughness: 1 }),
    mountainFar: new THREE.MeshStandardMaterial({ color: 0x959b8b, roughness: 1 }),
    smoke: new THREE.MeshBasicMaterial({ color: 0xc8c6b9, transparent: true, opacity: 0.24, depthWrite: false }),
    sign: new THREE.MeshStandardMaterial({ color: 0x8d643d, map: woodMap, roughness: 1 })
  };
  applyDryMeadowPalette(mats.terrain);
  applyDryMeadowPalette(mats.grass, 0.90);
  return {
    ...mats,
    textures,
    dispose() {
      for (const texture of textures) texture.dispose();
      for (const material of Object.values(mats)) material.dispose();
    }
  };
}
