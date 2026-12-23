import * as THREE from 'three';

export interface ProceduralCharacterTextureSet {
  fabricAlbedo: THREE.CanvasTexture;
  leatherGrain: THREE.CanvasTexture;
  skinTone: THREE.CanvasTexture;
  armorMetal: THREE.CanvasTexture;
  dispose: () => void;
}

function makeFabricCanvas(baseHex: number, pattern: 'solid' | 'olive_fleck' | 'urban_slate' | 'woodland_worn'): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  const col = new THREE.Color(baseHex);
  ctx.fillStyle = `#${col.getHexString()}`;
  ctx.fillRect(0, 0, 256, 256);

  // Ripstop woven crosshatch
  ctx.strokeStyle = 'rgba(0,0,0,0.09)';
  ctx.lineWidth = 1;
  for (let i = 0; i < 256; i += 8) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, 256);
    ctx.moveTo(0, i);
    ctx.lineTo(256, i);
    ctx.stroke();
  }

  if (pattern !== 'solid') {
    const blotches = pattern === 'urban_slate' ? ['rgba(26,32,38,0.28)', 'rgba(130,140,148,0.18)'] : ['rgba(36,42,28,0.26)', 'rgba(105,92,68,0.22)'];
    for (let i = 0; i < 42; i++) {
      ctx.fillStyle = blotches[i % blotches.length];
      const x = (i * 59 + 17) % 256;
      const y = (i * 97 + 23) % 256;
      const rx = 12 + (i % 18);
      const ry = 8 + (i % 14);
      ctx.beginPath();
      ctx.ellipse(x, y, rx, ry, (i % 5) * 0.4, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  return c;
}

function makeNoiseCanvas(baseHex: number, variance: number): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  const col = new THREE.Color(baseHex);
  ctx.fillStyle = `#${col.getHexString()}`;
  ctx.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 650; i++) {
    const x = (i * 37 + 11) % 128;
    const y = (i * 73 + 19) % 128;
    const alpha = ((i % 7) / 7) * variance;
    ctx.fillStyle = i % 2 === 0 ? `rgba(0,0,0,${alpha.toFixed(3)})` : `rgba(255,255,255,${(alpha * 0.5).toFixed(3)})`;
    ctx.fillRect(x, y, 2, 2);
  }
  return c;
}

export function createCharacterTextures(
  jacketColor: number,
  pattern: 'solid' | 'olive_fleck' | 'urban_slate' | 'woodland_worn',
  skinColor: number,
  leatherColor: number
): ProceduralCharacterTextureSet {
  const fabricAlbedo = new THREE.CanvasTexture(makeFabricCanvas(jacketColor, pattern));
  fabricAlbedo.colorSpace = THREE.SRGBColorSpace;
  fabricAlbedo.wrapS = THREE.RepeatWrapping;
  fabricAlbedo.wrapT = THREE.RepeatWrapping;
  fabricAlbedo.repeat.set(2, 2);

  const leatherGrain = new THREE.CanvasTexture(makeNoiseCanvas(leatherColor, 0.14));
  leatherGrain.colorSpace = THREE.SRGBColorSpace;

  const skinTone = new THREE.CanvasTexture(makeNoiseCanvas(skinColor, 0.05));
  skinTone.colorSpace = THREE.SRGBColorSpace;

  const armorMetal = new THREE.CanvasTexture(makeNoiseCanvas(0x3a4046, 0.12));
  armorMetal.colorSpace = THREE.SRGBColorSpace;

  return {
    fabricAlbedo,
    leatherGrain,
    skinTone,
    armorMetal,
    dispose: () => {
      fabricAlbedo.dispose();
      leatherGrain.dispose();
      skinTone.dispose();
      armorMetal.dispose();
    },
  };
}
