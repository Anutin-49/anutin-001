import * as THREE from 'three';

export interface ProceduralTextureSet {
  asphalt: THREE.CanvasTexture;
  sidewalk: THREE.CanvasTexture;
  grass: THREE.CanvasTexture;
  permeable: THREE.CanvasTexture;
  facadeWarm: THREE.CanvasTexture;
  facadeOffice: THREE.CanvasTexture;
  facadeShop: THREE.CanvasTexture;
  waterRipple: THREE.CanvasTexture;
  gaugeRuler: THREE.CanvasTexture;
  dispose: () => void;
}

function finalizeTexture(
  canvas: HTMLCanvasElement,
  maxAniso: number,
  repeatX = 1,
  repeatY = 1,
  isColor = true
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = Math.max(1, maxAniso);
  if (isColor) {
    tex.colorSpace = THREE.SRGBColorSpace;
  }
  tex.needsUpdate = true;
  return tex;
}

export function createProceduralTextures(maxAniso: number): ProceduralTextureSet {
  // 1. Road Asphalt with lane markings
  const roadCanvas = document.createElement('canvas');
  roadCanvas.width = 512;
  roadCanvas.height = 256;
  const rctx = roadCanvas.getContext('2d')!;
  rctx.fillStyle = '#2d343f';
  rctx.fillRect(0, 0, 512, 256);
  // Subtle aggregate grain
  for (let i = 0; i < 6500; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 256;
    const v = 38 + Math.floor(Math.random() * 24);
    rctx.fillStyle = `rgba(${v},${v + 3},${v + 7},0.45)`;
    rctx.fillRect(x, y, 2, 2);
  }
  // Subtle wet tire tracks
  rctx.fillStyle = 'rgba(18,24,32,0.28)';
  rctx.fillRect(0, 56, 512, 26);
  rctx.fillRect(0, 174, 512, 26);
  // White shoulder edge lines
  rctx.fillStyle = '#dce4ec';
  rctx.fillRect(0, 10, 512, 6);
  rctx.fillRect(0, 240, 512, 6);
  // Yellow dashed centerline
  rctx.fillStyle = '#eab308';
  for (let x = 8; x < 512; x += 64) {
    rctx.fillRect(x, 122, 36, 5);
    rctx.fillRect(x, 130, 36, 5);
  }
  const asphalt = finalizeTexture(roadCanvas, maxAniso, 4, 1, true);

  // 2. Sidewalk paving tiles
  const swCanvas = document.createElement('canvas');
  swCanvas.width = 256;
  swCanvas.height = 256;
  const sctx = swCanvas.getContext('2d')!;
  sctx.fillStyle = '#9aa3ae';
  sctx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 32) {
    for (let x = 0; x < 256; x += 32) {
      const shade = 148 + Math.floor(Math.random() * 18);
      sctx.fillStyle = `rgb(${shade},${shade + 2},${shade + 5})`;
      sctx.fillRect(x + 1, y + 1, 30, 30);
    }
  }
  // Subtle terracotta tactile edge feel
  sctx.fillStyle = 'rgba(100,116,139,0.22)';
  for (let i = 0; i < 600; i++) {
    sctx.fillRect(Math.random() * 256, Math.random() * 256, 2, 2);
  }
  const sidewalk = finalizeTexture(swCanvas, maxAniso, 12, 2, true);

  // 3. Urban Grass / Park ground
  const gCanvas = document.createElement('canvas');
  gCanvas.width = 256;
  gCanvas.height = 256;
  const gctx = gCanvas.getContext('2d')!;
  gctx.fillStyle = '#3d6e43';
  gctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 4500; i++) {
    const x = Math.random() * 256;
    const y = Math.random() * 256;
    const g = 90 + Math.floor(Math.random() * 48);
    gctx.fillStyle = `rgba(${46 + Math.floor(Math.random() * 26)},${g},${42 + Math.floor(Math.random() * 22)},0.45)`;
    gctx.fillRect(x, y, 2, 3);
  }
  const grass = finalizeTexture(gCanvas, maxAniso, 10, 10, true);

  // 4. Permeable interlocking pavers
  const pCanvas = document.createElement('canvas');
  pCanvas.width = 256;
  pCanvas.height = 256;
  const pctx = pCanvas.getContext('2d')!;
  pctx.fillStyle = '#155e75'; // porous gravel/water joint
  pctx.fillRect(0, 0, 256, 256);
  for (let row = 0; row < 8; row++) {
    const offset = row % 2 === 0 ? 0 : 16;
    for (let col = -1; col < 9; col++) {
      const x = col * 32 + offset;
      const y = row * 32;
      const shade = 128 + Math.floor(Math.random() * 24);
      pctx.fillStyle = `rgb(${shade - 12},${shade + 6},${shade + 12})`;
      pctx.fillRect(x + 3, y + 3, 26, 26);
      pctx.fillStyle = 'rgba(20, 184, 166, 0.35)';
      pctx.fillRect(x + 12, y + 12, 8, 8);
    }
  }
  const permeable = finalizeTexture(pCanvas, maxAniso, 2, 1.5, true);

  // 5. Warm Residential House Facade
  const fwCanvas = document.createElement('canvas');
  fwCanvas.width = 256;
  fwCanvas.height = 256;
  const fw = fwCanvas.getContext('2d')!;
  fw.fillStyle = '#e7dfd3';
  fw.fillRect(0, 0, 256, 256);
  // Plaster noise
  for (let i = 0; i < 1200; i++) {
    fw.fillStyle = 'rgba(180,165,145,0.18)';
    fw.fillRect(Math.random() * 256, Math.random() * 256, 3, 3);
  }
  // Windows
  for (let row = 0; row < 2; row++) {
    for (let col = 0; col < 3; col++) {
      const wx = 26 + col * 78;
      const wy = 40 + row * 108;
      fw.fillStyle = '#64748b';
      fw.fillRect(wx - 4, wy - 4, 52, 62);
      fw.fillStyle = row === 0 ? '#bae6fd' : '#334155';
      fw.fillRect(wx, wy, 44, 54);
      fw.fillStyle = 'rgba(255,255,255,0.22)';
      fw.fillRect(wx + 2, wy + 2, 18, 50);
      fw.fillStyle = '#e2e8f0';
      fw.fillRect(wx + 20, wy, 4, 54);
      fw.fillRect(wx, wy + 25, 44, 4);
    }
  }
  const facadeWarm = finalizeTexture(fwCanvas, maxAniso, 1, 1, true);

  // 6. Modern Commercial Office Tower Facade
  const foCanvas = document.createElement('canvas');
  foCanvas.width = 256;
  foCanvas.height = 256;
  const fo = foCanvas.getContext('2d')!;
  fo.fillStyle = '#334155';
  fo.fillRect(0, 0, 256, 256);
  for (let r = 0; r < 6; r++) {
    for (let c = 0; c < 4; c++) {
      const wx = 12 + c * 62;
      const wy = 14 + r * 40;
      const lit = (r * 7 + c * 3) % 5 === 0;
      fo.fillStyle = lit ? '#fde68a' : '#1e3a5f';
      fo.fillRect(wx, wy, 46, 26);
      fo.fillStyle = lit ? 'rgba(254,243,199,0.5)' : 'rgba(125,211,252,0.25)';
      fo.fillRect(wx + 2, wy + 2, 16, 22);
    }
    fo.fillStyle = '#475569';
    fo.fillRect(0, r * 40 + 6, 256, 5);
  }
  const facadeOffice = finalizeTexture(foCanvas, maxAniso, 1, 1, true);

  // 7. Thai Shophouse Facade
  const fsCanvas = document.createElement('canvas');
  fsCanvas.width = 256;
  fsCanvas.height = 256;
  const fs = fsCanvas.getContext('2d')!;
  fs.fillStyle = '#cbd5e1';
  fs.fillRect(0, 0, 256, 256);
  // Horizontal floor bands
  fs.fillStyle = '#94a3b8';
  fs.fillRect(0, 82, 256, 8);
  fs.fillRect(0, 168, 256, 8);
  // Upper windows
  for (let row = 0; row < 2; row++) {
    for (let col = 0; col < 2; col++) {
      const x = 28 + col * 114;
      const y = 18 + row * 86;
      fs.fillStyle = '#1e293b';
      fs.fillRect(x, y, 84, 52);
      fs.fillStyle = row === 0 && col === 1 ? '#fef08a' : '#38bdf8';
      fs.globalAlpha = 0.65;
      fs.fillRect(x + 4, y + 4, 76, 44);
      fs.globalAlpha = 1;
      fs.fillStyle = '#cbd5e1';
      fs.fillRect(x + 40, y + 4, 4, 44);
    }
  }
  // Ground floor shutter door
  fs.fillStyle = '#334155';
  fs.fillRect(28, 186, 200, 70);
  fs.fillStyle = '#475569';
  for (let y = 192; y < 252; y += 8) {
    fs.fillRect(34, y, 188, 3);
  }
  const facadeShop = finalizeTexture(fsCanvas, maxAniso, 1, 1, true);

  // 8. Water Ripple bump texture (linear space)
  const wCanvas = document.createElement('canvas');
  wCanvas.width = 256;
  wCanvas.height = 256;
  const wctx = wCanvas.getContext('2d')!;
  wctx.fillStyle = '#808080';
  wctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 42; i++) {
    const cx = Math.random() * 256;
    const cy = Math.random() * 256;
    const rad = 8 + Math.random() * 24;
    const grad = wctx.createRadialGradient(cx, cy, rad * 0.1, cx, cy, rad);
    grad.addColorStop(0, 'rgba(200,200,200,0.22)');
    grad.addColorStop(0.5, 'rgba(90,90,90,0.18)');
    grad.addColorStop(1, 'rgba(128,128,128,0)');
    wctx.fillStyle = grad;
    wctx.beginPath();
    wctx.arc(cx, cy, rad, 0, Math.PI * 2);
    wctx.fill();
  }
  const waterRipple = finalizeTexture(wCanvas, maxAniso, 6, 3, false);

  // 9. Flood Depth Gauge Ruler Texture
  const rgCanvas = document.createElement('canvas');
  rgCanvas.width = 128;
  rgCanvas.height = 512;
  const rg = rgCanvas.getContext('2d')!;
  rg.fillStyle = '#f8fafc';
  rg.fillRect(0, 0, 128, 512);
  // Colored zones: 0-25 green, 25-45 amber, 45-80 red
  rg.fillStyle = '#ef4444';
  rg.fillRect(0, 0, 28, 224);
  rg.fillStyle = '#f59e0b';
  rg.fillRect(0, 224, 28, 128);
  rg.fillStyle = '#22c55e';
  rg.fillRect(0, 352, 28, 160);
  rg.fillStyle = '#0f172a';
  rg.font = 'bold 28px monospace';
  for (let cm = 10; cm <= 70; cm += 10) {
    const y = 512 - (cm / 80) * 512;
    rg.fillRect(28, y - 2, 34, 4);
    rg.fillText(`${cm}`, 66, y + 9);
  }
  const gaugeRuler = finalizeTexture(rgCanvas, maxAniso, 1, 1, true);
  gaugeRuler.wrapS = THREE.ClampToEdgeWrapping;
  gaugeRuler.wrapT = THREE.ClampToEdgeWrapping;

  return {
    asphalt,
    sidewalk,
    grass,
    permeable,
    facadeWarm,
    facadeOffice,
    facadeShop,
    waterRipple,
    gaugeRuler,
    dispose: () => {
      asphalt.dispose();
      sidewalk.dispose();
      grass.dispose();
      permeable.dispose();
      facadeWarm.dispose();
      facadeOffice.dispose();
      facadeShop.dispose();
      waterRipple.dispose();
      gaugeRuler.dispose();
    },
  };
}
