import * as THREE from 'three';

function makeCanvas(size = 256): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  return [c, c.getContext('2d')!];
}

function rng(seed: number): () => number {
  let s = seed * 9301 + 49297;
  return () => {
    s = (s * 9301 + 49297) % 233280;
    return s / 233280;
  };
}

function grain(ctx: CanvasRenderingContext2D, size: number, count: number, seed: number, alpha = 0.08): void {
  const rand = rng(seed);
  for (let i = 0; i < count; i++) {
    const x = Math.floor(rand() * size);
    const y = Math.floor(rand() * size);
    const w = 1 + Math.floor(rand() * 7);
    const h = 1 + Math.floor(rand() * 7);
    ctx.fillStyle = rand() > 0.5 ? `rgba(0,0,0,${alpha * (0.4 + rand())})` : `rgba(255,248,225,${alpha * 0.65 * rand()})`;
    ctx.fillRect(x, y, w, h);
  }
}

function tex(c: HTMLCanvasElement, rx = 1, ry = 1, aniso = 4): THREE.CanvasTexture {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = THREE.RepeatWrapping;
  t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(rx, ry);
  t.anisotropy = Math.min(4, aniso);
  return t;
}

export interface ShelterTextures {
  forestFloor: THREE.CanvasTexture;
  mudRoad: THREE.CanvasTexture;
  woodPlanks: THREE.CanvasTexture;
  stakeWood: THREE.CanvasTexture;
  pineBark: THREE.CanvasTexture;
  pineNeedles: THREE.CanvasTexture;
  autumnFoliage: THREE.CanvasTexture;
  concrete: THREE.CanvasTexture;
  concreteDark: THREE.CanvasTexture;
  asphalt: THREE.CanvasTexture;
  corrugatedRust: THREE.CanvasTexture;
  corrugatedOlive: THREE.CanvasTexture;
  hazard: THREE.CanvasTexture;
  camoSleeve: THREE.CanvasTexture;
  crateWood: THREE.CanvasTexture;
  dispose: () => void;
}

export function createShelterTextures(maxAniso = 4): ShelterTextures {
  // 1. Lush rich forest floor: moss, soil, pine needles, twigs & fallen autumn leaves
  const [cF, gF] = makeCanvas(512);
  gF.fillStyle = '#3f4f2c';
  gF.fillRect(0, 0, 512, 512);
  const rF = rng(11);
  for (let i = 0; i < 650; i++) {
    const x = rF() * 512;
    const y = rF() * 512;
    const rad = 8 + rF() * 26;
    const pick = rF();
    gF.fillStyle =
      pick < 0.3
        ? 'rgba(46,66,30,0.45)'
        : pick < 0.58
        ? 'rgba(78,94,46,0.38)'
        : pick < 0.8
        ? 'rgba(66,54,34,0.38)'
        : 'rgba(130,86,38,0.32)';
    gF.beginPath();
    gF.ellipse(x, y, rad, rad * 0.72, rF() * Math.PI, 0, Math.PI * 2);
    gF.fill();
  }
  // Tiny pine needles & fallen leaves speckles
  for (let i = 0; i < 900; i++) {
    const x = rF() * 512;
    const y = rF() * 512;
    gF.fillStyle = rF() < 0.16 ? '#a86e2e' : rF() < 0.5 ? '#586c36' : '#2f3d1f';
    gF.fillRect(x, y, 2 + rF() * 5, 1 + rF() * 3);
  }
  grain(gF, 512, 900, 12, 0.08);
  const forestFloor = tex(cF, 18, 18, maxAniso);

  // 2. Muddy forest trail with gravel, ruts & dark puddle streaks
  const [cM, gM] = makeCanvas(256);
  const mg = gM.createLinearGradient(0, 0, 256, 0);
  mg.addColorStop(0, '#4a5233');
  mg.addColorStop(0.14, '#5e4c36');
  mg.addColorStop(0.5, '#6d5840');
  mg.addColorStop(0.86, '#5c4934');
  mg.addColorStop(1, '#4a5233');
  gM.fillStyle = mg;
  gM.fillRect(0, 0, 256, 256);
  gM.fillStyle = 'rgba(42,32,22,0.45)';
  gM.fillRect(48, 0, 32, 256);
  gM.fillRect(176, 0, 32, 256);
  const rM = rng(19);
  for (let i = 0; i < 240; i++) {
    gM.fillStyle = rM() > 0.5 ? 'rgba(135,124,105,0.45)' : 'rgba(38,30,20,0.45)';
    gM.fillRect(rM() * 256, rM() * 256, 2 + rM() * 5, 2 + rM() * 4);
  }
  grain(gM, 256, 480, 17, 0.09);
  const mudRoad = tex(cM, 1, 9, maxAniso);

  // 3. Weathered wood planks
  const [cW, gW] = makeCanvas(256);
  gW.fillStyle = '#7e5633';
  gW.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 32) {
    gW.fillStyle = y % 64 === 0 ? 'rgba(52,32,16,0.28)' : 'rgba(255,224,180,0.06)';
    gW.fillRect(0, y, 256, 30);
    gW.fillStyle = 'rgba(24,14,8,0.6)';
    gW.fillRect(0, y + 30, 256, 2);
  }
  grain(gW, 256, 260, 29, 0.09);
  const woodPlanks = tex(cW, 2, 1, maxAniso);

  // 4. Split sharpened stake bark/wood
  const [cS, gS] = makeCanvas(128);
  gS.fillStyle = '#6c492a';
  gS.fillRect(0, 0, 128, 128);
  for (let x = 0; x < 128; x += 6) {
    gS.fillStyle = x % 12 === 0 ? 'rgba(34,20,10,0.34)' : 'rgba(190,148,96,0.16)';
    gS.fillRect(x, 0, 3, 128);
  }
  grain(gS, 128, 180, 31, 0.1);
  const stakeWood = tex(cS, 1, 1, maxAniso);

  // 5. Rough pine bark with deep vertical fissures
  const [cB, gB] = makeCanvas(256);
  gB.fillStyle = '#4c3525';
  gB.fillRect(0, 0, 256, 256);
  const rB = rng(41);
  for (let x = 0; x < 256; x += 8) {
    gB.fillStyle = rB() > 0.5 ? '#352216' : '#634632';
    gB.fillRect(x, 0, 4 + rB() * 5, 256);
  }
  for (let i = 0; i < 65; i++) {
    gB.fillStyle = rB() > 0.4 ? 'rgba(22,14,8,0.5)' : 'rgba(92,108,58,0.28)'; // moss specks on bark!
    gB.fillRect(rB() * 256, rB() * 256, 4 + rB() * 14, 14 + rB() * 34);
  }
  grain(gB, 256, 240, 42, 0.09);
  const pineBark = tex(cB, 1, 2, maxAniso);

  // 6. Textured deep pine needles
  const [cPN, gPN] = makeCanvas(256);
  gPN.fillStyle = '#254227';
  gPN.fillRect(0, 0, 256, 256);
  const rP = rng(51);
  for (let i = 0; i < 720; i++) {
    const x = rP() * 256;
    const y = rP() * 256;
    gPN.fillStyle = rP() < 0.35 ? '#1b321e' : rP() < 0.72 ? '#2f5731' : '#45713f';
    gPN.fillRect(x, y, 3 + rP() * 12, 2 + rP() * 5);
  }
  const pineNeedles = tex(cPN, 2, 2, maxAniso);

  // 7. Rich autumn birch/maple foliage texture
  const [cAF, gAF] = makeCanvas(256);
  gAF.fillStyle = '#a86924';
  gAF.fillRect(0, 0, 256, 256);
  const rA = rng(57);
  for (let i = 0; i < 480; i++) {
    const p = rA();
    gAF.fillStyle = p < 0.3 ? '#8a481e' : p < 0.65 ? '#c4832b' : '#dfb14b';
    gAF.fillRect(rA() * 256, rA() * 256, 6 + rA() * 14, 5 + rA() * 12);
  }
  const autumnFoliage = tex(cAF, 1, 1, maxAniso);

  // 8. Old cracked mossy Soviet concrete (bunker & jersey barriers!)
  const makeConcrete = (top: string, mid: string, bot: string, seed: number) => {
    const [cC, gC] = makeCanvas(512);
    const cg = gC.createLinearGradient(0, 0, 0, 512);
    cg.addColorStop(0, top);
    cg.addColorStop(0.68, mid);
    cg.addColorStop(1, bot);
    gC.fillStyle = cg;
    gC.fillRect(0, 0, 512, 512);
    const rc = rng(seed);
    // Rain drip streaks
    for (let i = 0; i < 24; i++) {
      const sx = rc() * 512;
      const sg = gC.createLinearGradient(0, 0, 0, 220 + rc() * 220);
      sg.addColorStop(0, 'rgba(28,30,26,0.34)');
      sg.addColorStop(1, 'rgba(28,30,26,0)');
      gC.fillStyle = sg;
      gC.fillRect(sx, 0, 4 + rc() * 14, 340);
    }
    // Panel seam & formwork tie holes
    gC.strokeStyle = 'rgba(24,28,24,0.48)';
    gC.lineWidth = 5;
    gC.strokeRect(4, 4, 248, 504);
    gC.strokeRect(260, 4, 248, 504);
    gC.fillStyle = 'rgba(20,22,20,0.5)';
    for (const hx of [52, 200, 308, 456]) {
      for (const hy of [110, 260, 410]) {
        gC.beginPath();
        gC.arc(hx, hy, 5, 0, Math.PI * 2);
        gC.fill();
      }
    }
    // Cracks
    gC.strokeStyle = 'rgba(18,20,18,0.55)';
    gC.lineWidth = 2.5;
    for (let k = 0; k < 5; k++) {
      let cx = rc() * 512;
      let cy = rc() * 400;
      gC.beginPath();
      gC.moveTo(cx, cy);
      for (let s = 0; s < 5; s++) {
        cx += (rc() - 0.5) * 38;
        cy += 16 + rc() * 26;
        gC.lineTo(cx, cy);
      }
      gC.stroke();
    }
    // Moss creeping up from base
    for (let i = 0; i < 60; i++) {
      gC.fillStyle = 'rgba(66,86,44,0.36)';
      gC.beginPath();
      gC.ellipse(rc() * 512, 470 + rc() * 42, 14 + rc() * 26, 8 + rc() * 22, 0, 0, Math.PI * 2);
      gC.fill();
    }
    grain(gC, 512, 950, seed + 1, 0.1);
    return tex(cC, 2, 1, maxAniso);
  };
  const concrete = makeConcrete('#949991', '#777c73', '#4f5747', 43);
  const concreteDark = makeConcrete('#6f746d', '#555a53', '#3a4236', 47);

  // 9. Cracked highway asphalt
  const [cA, gA] = makeCanvas(256);
  gA.fillStyle = '#3d4247';
  gA.fillRect(0, 0, 256, 256);
  grain(gA, 256, 420, 53, 0.09);
  gA.strokeStyle = 'rgba(18,20,24,0.58)';
  gA.lineWidth = 2;
  gA.beginPath();
  gA.moveTo(22, 30);
  gA.lineTo(74, 80);
  gA.lineTo(118, 70);
  gA.lineTo(156, 130);
  gA.stroke();
  const asphalt = tex(cA, 2, 8, maxAniso);

  // 10. Corrugated rust & olive steel
  const makeCorrugated = (base: string, light: string, dark: string, seed: number) => {
    const [c, g] = makeCanvas(256);
    g.fillStyle = base;
    g.fillRect(0, 0, 256, 256);
    for (let x = 0; x < 256; x += 24) {
      g.fillStyle = light;
      g.fillRect(x, 0, 8, 256);
      g.fillStyle = dark;
      g.fillRect(x + 12, 0, 8, 256);
    }
    const rg = g.createLinearGradient(0, 170, 0, 256);
    rg.addColorStop(0, 'rgba(54,30,18,0)');
    rg.addColorStop(1, 'rgba(54,30,18,0.52)');
    g.fillStyle = rg;
    g.fillRect(0, 170, 256, 86);
    grain(g, 256, 180, seed, 0.08);
    return tex(c, 1, 1, maxAniso);
  };
  const corrugatedRust = makeCorrugated('#8f402a', '#ad5338', '#6f2e1d', 61);
  const corrugatedOlive = makeCorrugated('#4a583f', '#5d6e50', '#37422e', 71);

  // 11. Hazard chevron
  const [cH, gH] = makeCanvas(128);
  gH.fillStyle = '#eab308';
  gH.fillRect(0, 0, 128, 128);
  gH.fillStyle = '#1b1f24';
  for (let i = -128; i < 256; i += 32) {
    gH.beginPath();
    gH.moveTo(i, 0);
    gH.lineTo(i + 16, 0);
    gH.lineTo(i - 112, 128);
    gH.lineTo(i - 128, 128);
    gH.closePath();
    gH.fill();
  }
  grain(gH, 128, 160, 77, 0.14);
  const hazard = tex(cH, 2, 1, maxAniso);

  // 12. Forest camo sleeve & gear
  const [cCam, gCam] = makeCanvas(128);
  gCam.fillStyle = '#47563f';
  gCam.fillRect(0, 0, 128, 128);
  const rCam = rng(83);
  for (let i = 0; i < 32; i++) {
    gCam.fillStyle = i % 3 === 0 ? '#2b3426' : i % 2 === 0 ? '#675e42' : '#3a4a33';
    gCam.fillRect(rCam() * 116, rCam() * 116, 18 + rCam() * 20, 14 + rCam() * 18);
  }
  grain(gCam, 128, 90, 84, 0.08);
  const camoSleeve = tex(cCam, 1, 1, maxAniso);

  // 13. Stenciled supply crate
  const [cCr, gCr] = makeCanvas(256);
  gCr.fillStyle = '#926a3f';
  gCr.fillRect(0, 0, 256, 256);
  gCr.strokeStyle = '#5a3b1e';
  gCr.lineWidth = 24;
  gCr.strokeRect(12, 12, 232, 232);
  gCr.beginPath();
  gCr.moveTo(22, 22);
  gCr.lineTo(234, 234);
  gCr.stroke();
  gCr.fillStyle = 'rgba(20,24,20,0.58)';
  gCr.fillRect(142, 44, 64, 14);
  grain(gCr, 256, 140, 91, 0.09);
  const crateWood = tex(cCr, 1, 1, maxAniso);

  const all = [
    forestFloor,
    mudRoad,
    woodPlanks,
    stakeWood,
    pineBark,
    pineNeedles,
    autumnFoliage,
    concrete,
    concreteDark,
    asphalt,
    corrugatedRust,
    corrugatedOlive,
    hazard,
    camoSleeve,
    crateWood,
  ];
  return {
    forestFloor,
    mudRoad,
    woodPlanks,
    stakeWood,
    pineBark,
    pineNeedles,
    autumnFoliage,
    concrete,
    concreteDark,
    asphalt,
    corrugatedRust,
    corrugatedOlive,
    hazard,
    camoSleeve,
    crateWood,
    dispose: () => all.forEach((t) => t.dispose()),
  };
}
