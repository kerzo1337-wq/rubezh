import * as THREE from 'three';

export type WeatherSkyboxId =
  | 'clear_daylight'
  | 'warm_afternoon'
  | 'cold_overcast'
  | 'morning_mist'
  | 'dense_haze'
  | 'golden_sunset'
  | 'cloudy_evening'
  | 'clear_night'
  | 'cold_moonlit_night'
  | 'afternoon'
  | 'overcast'
  | 'dusk_shift';

export interface SkyboxSpec {
  zenith: [number, number, number];
  upperSky: [number, number, number];
  horizon: [number, number, number];
  groundBounce: [number, number, number];
  cloudLit: [number, number, number];
  cloudShadow: [number, number, number];
  sunColor: [number, number, number];
  sunDir: [number, number, number];
  cloudCoverage: number;
  cloudContrast: number;
  sunDiscStrength: number;
  hazeStrength: number;
  starsStrength: number;
}

const SKYBOX_SPECS: Record<string, SkyboxSpec> = {
  clear_daylight: {
    zenith: [32, 92, 174],
    upperSky: [88, 152, 218],
    horizon: [212, 224, 234],
    groundBounce: [112, 110, 102],
    cloudLit: [255, 255, 252],
    cloudShadow: [130, 148, 174],
    sunColor: [255, 244, 214],
    sunDir: [65, 72, 48],
    cloudCoverage: 0.3,
    cloudContrast: 1.08,
    sunDiscStrength: 1.25,
    hazeStrength: 0.18,
    starsStrength: 0,
  },
  warm_afternoon: {
    zenith: [40, 88, 152],
    upperSky: [96, 144, 194],
    horizon: [228, 214, 190],
    groundBounce: [116, 110, 98],
    cloudLit: [255, 246, 224],
    cloudShadow: [118, 134, 158],
    sunColor: [255, 228, 174],
    sunDir: [58, 36, 38],
    cloudCoverage: 0.44,
    cloudContrast: 1.12,
    sunDiscStrength: 1.3,
    hazeStrength: 0.32,
    starsStrength: 0,
  },
  cold_overcast: {
    zenith: [74, 96, 120],
    upperSky: [122, 144, 164],
    horizon: [192, 204, 214],
    groundBounce: [108, 112, 116],
    cloudLit: [224, 232, 240],
    cloudShadow: [106, 118, 132],
    sunColor: [236, 242, 248],
    sunDir: [-28, 62, 34],
    cloudCoverage: 0.72,
    cloudContrast: 0.92,
    sunDiscStrength: 0.35,
    hazeStrength: 0.4,
    starsStrength: 0,
  },
  morning_mist: {
    zenith: [58, 106, 158],
    upperSky: [124, 162, 196],
    horizon: [226, 220, 210],
    groundBounce: [122, 124, 122],
    cloudLit: [255, 242, 222],
    cloudShadow: [130, 146, 168],
    sunColor: [255, 220, 174],
    sunDir: [-68, 26, 28],
    cloudCoverage: 0.4,
    cloudContrast: 0.98,
    sunDiscStrength: 1.15,
    hazeStrength: 0.56,
    starsStrength: 0,
  },
  dense_haze: {
    zenith: [112, 120, 124],
    upperSky: [154, 158, 154],
    horizon: [200, 196, 188],
    groundBounce: [126, 122, 114],
    cloudLit: [218, 214, 202],
    cloudShadow: [138, 140, 136],
    sunColor: [246, 224, 188],
    sunDir: [45, 42, -32],
    cloudCoverage: 0.6,
    cloudContrast: 0.65,
    sunDiscStrength: 0.52,
    hazeStrength: 0.85,
    starsStrength: 0,
  },
  golden_sunset: {
    zenith: [34, 52, 98],
    upperSky: [118, 96, 134],
    horizon: [244, 152, 86],
    groundBounce: [94, 74, 62],
    cloudLit: [255, 190, 112],
    cloudShadow: [74, 76, 108],
    sunColor: [255, 168, 84],
    sunDir: [-82, 14, -26],
    cloudCoverage: 0.46,
    cloudContrast: 1.28,
    sunDiscStrength: 1.5,
    hazeStrength: 0.44,
    starsStrength: 0,
  },
  cloudy_evening: {
    zenith: [26, 38, 58],
    upperSky: [56, 70, 92],
    horizon: [122, 116, 118],
    groundBounce: [52, 54, 58],
    cloudLit: [154, 136, 128],
    cloudShadow: [46, 54, 70],
    sunColor: [212, 166, 134],
    sunDir: [-68, 16, -42],
    cloudCoverage: 0.74,
    cloudContrast: 0.95,
    sunDiscStrength: 0.35,
    hazeStrength: 0.62,
    starsStrength: 0.12,
  },
  clear_night: {
    zenith: [10, 18, 34],
    upperSky: [18, 30, 52],
    horizon: [44, 58, 80],
    groundBounce: [22, 26, 32],
    cloudLit: [64, 82, 108],
    cloudShadow: [16, 22, 34],
    sunColor: [186, 208, 240],
    sunDir: [48, 58, -56],
    cloudCoverage: 0.18,
    cloudContrast: 0.85,
    sunDiscStrength: 0.65,
    hazeStrength: 0.3,
    starsStrength: 0.95,
  },
  cold_moonlit_night: {
    zenith: [14, 24, 42],
    upperSky: [28, 44, 68],
    horizon: [66, 82, 102],
    groundBounce: [30, 36, 44],
    cloudLit: [112, 134, 164],
    cloudShadow: [26, 34, 48],
    sunColor: [198, 220, 250],
    sunDir: [-54, 46, 42],
    cloudCoverage: 0.44,
    cloudContrast: 0.92,
    sunDiscStrength: 1.05,
    hazeStrength: 0.46,
    starsStrength: 0.65,
  },
};

SKYBOX_SPECS.afternoon = SKYBOX_SPECS.warm_afternoon;
SKYBOX_SPECS.overcast = SKYBOX_SPECS.cold_overcast;
SKYBOX_SPECS.dusk_shift = SKYBOX_SPECS.golden_sunset;

function hash3(x: number, y: number, z: number): number {
  let h = (Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(z | 0, 2147483647)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

function noise3(x: number, y: number, z: number): number {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const iz = Math.floor(z);
  const fx = x - ix;
  const fy = y - iy;
  const fz = z - iz;
  const ux = fx * fx * (3 - 2 * fx);
  const uy = fy * fy * (3 - 2 * fy);
  const uz = fz * fz * (3 - 2 * fz);

  const n000 = hash3(ix, iy, iz);
  const n100 = hash3(ix + 1, iy, iz);
  const n010 = hash3(ix, iy + 1, iz);
  const n110 = hash3(ix + 1, iy + 1, iz);
  const n001 = hash3(ix, iy, iz + 1);
  const n101 = hash3(ix + 1, iy, iz + 1);
  const n011 = hash3(ix, iy + 1, iz + 1);
  const n111 = hash3(ix + 1, iy + 1, iz + 1);

  const nx00 = n000 + (n100 - n000) * ux;
  const nx10 = n010 + (n110 - n010) * ux;
  const nx01 = n001 + (n101 - n001) * ux;
  const nx11 = n011 + (n111 - n011) * ux;

  const nxy0 = nx00 + (nx10 - nx00) * uy;
  const nxy1 = nx01 + (nx11 - nx01) * uy;
  return nxy0 + (nxy1 - nxy0) * uz;
}

function fbm3(x: number, y: number, z: number): number {
  let val = 0;
  let amp = 0.52;
  let freq = 1.0;
  for (let i = 0; i < 3; i++) {
    val += amp * noise3(x * freq, y * freq, z * freq);
    freq *= 2.12;
    amp *= 0.48;
  }
  return val;
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

export function generatePanoramicSkybox(
  presetId: WeatherSkyboxId,
  width = 640,
  height = 320
): THREE.DataTexture {
  const spec = SKYBOX_SPECS[presetId] ?? SKYBOX_SPECS.warm_afternoon;
  const data = new Uint8Array(width * height * 4);
  const sunVec = new THREE.Vector3(...spec.sunDir).normalize();

  for (let py = 0; py < height; py++) {
    const v = py / (height - 1);
    const theta = v * Math.PI;
    const sinTheta = Math.sin(theta);
    const cosTheta = Math.cos(theta);

    for (let px = 0; px < width; px++) {
      const u = px / width;
      const phi = u * Math.PI * 2;
      const dx = sinTheta * Math.cos(phi);
      const dy = cosTheta;
      const dz = sinTheta * Math.sin(phi);

      let r: number;
      let g: number;
      let b: number;

      if (dy >= 0) {
        const tUpper = Math.pow(Math.min(1, dy), 0.42);
        const tZenith = Math.pow(Math.min(1, dy), 0.95);
        r = lerp(lerp(spec.horizon[0], spec.upperSky[0], tUpper), spec.zenith[0], tZenith);
        g = lerp(lerp(spec.horizon[1], spec.upperSky[1], tUpper), spec.zenith[1], tZenith);
        b = lerp(lerp(spec.horizon[2], spec.upperSky[2], tUpper), spec.zenith[2], tZenith);
      } else {
        const tGround = smoothstep(0.0, -0.22, dy);
        r = lerp(spec.horizon[0], spec.groundBounce[0], tGround);
        g = lerp(spec.horizon[1], spec.groundBounce[1], tGround);
        b = lerp(spec.horizon[2], spec.groundBounce[2], tGround);
      }

      if (spec.starsStrength > 0 && dy > 0.08) {
        const starVal = hash3(Math.round(dx * 220), Math.round(dy * 220), Math.round(dz * 220));
        if (starVal > 0.996) {
          const twinkle = (starVal - 0.996) * 250 * spec.starsStrength * smoothstep(0.08, 0.3, dy);
          r += 210 * twinkle;
          g += 224 * twinkle;
          b += 255 * twinkle;
        }
      }

      const sunDot = Math.max(0, dx * sunVec.x + dy * sunVec.y + dz * sunVec.z);
      const halo = Math.pow(sunDot, 7.0) * 0.28 + Math.pow(sunDot, 48.0) * 0.36;
      const disc = smoothstep(0.9986, 0.9996, sunDot) * 1.35;
      const sunFactor = (halo + disc) * spec.sunDiscStrength * smoothstep(-0.08, 0.08, dy);

      r += spec.sunColor[0] * sunFactor * 0.65;
      g += spec.sunColor[1] * sunFactor * 0.65;
      b += spec.sunColor[2] * sunFactor * 0.65;

      if (dy > 0.01) {
        const elevationFade = smoothstep(0.015, 0.16, dy) * (1.0 - smoothstep(0.75, 0.98, dy) * 0.25);
        const scale = 3.2;
        const nMain = fbm3(dx * scale + 1.7, dy * 6.8 + 0.4, dz * scale - 2.3);
        const nDetail = fbm3(dx * 7.2 - 3.1, dy * 13.0, dz * 7.2 + 4.2);
        const cloudShape = nMain * 0.72 + nDetail * 0.28;

        const threshold = 1.0 - spec.cloudCoverage;
        const density = smoothstep(threshold - 0.14, threshold + 0.22, cloudShape) * elevationFade;

        if (density > 0.005) {
          const lightBias = smoothstep(0.28, 0.72, nDetail) * 0.45 + Math.pow(sunDot, 3.0) * 0.45 + dy * 0.25;
          const litFactor = Math.max(0, Math.min(1, lightBias * spec.cloudContrast));
          const cr = lerp(spec.cloudShadow[0], spec.cloudLit[0], litFactor);
          const cg = lerp(spec.cloudShadow[1], spec.cloudLit[1], litFactor);
          const cb = lerp(spec.cloudShadow[2], spec.cloudLit[2], litFactor);

          const blend = Math.min(0.92, density * 0.92);
          r = lerp(r, cr, blend);
          g = lerp(g, cg, blend);
          b = lerp(b, cb, blend);
        }
      }

      const ridgeWave =
        0.018 +
        0.014 * Math.sin(phi * 3.0 + 0.4) +
        0.008 * Math.sin(phi * 7.0 - 1.2) +
        0.005 * Math.cos(phi * 13.0);
      if (dy > -0.01 && dy < ridgeWave) {
        const ridgeAlpha = smoothstep(ridgeWave, ridgeWave - 0.008, dy) * 0.35;
        r = lerp(r, spec.horizon[0] * 0.74, ridgeAlpha);
        g = lerp(r, spec.horizon[1] * 0.76, ridgeAlpha);
        b = lerp(b, spec.horizon[2] * 0.78, ridgeAlpha);
      }

      const hazeBand = Math.exp(-Math.abs(dy) * 11.0) * spec.hazeStrength * 0.45;
      r = lerp(r, spec.horizon[0], hazeBand);
      g = lerp(g, spec.horizon[1], hazeBand);
      b = lerp(b, spec.horizon[2], hazeBand);

      const idx = (py * width + px) * 4;
      data[idx] = Math.max(0, Math.min(255, Math.round(r)));
      data[idx + 1] = Math.max(0, Math.min(255, Math.round(g)));
      data[idx + 2] = Math.max(0, Math.min(255, Math.round(b)));
      data[idx + 3] = 255;
    }
  }

  const tex = new THREE.DataTexture(data, width, height, THREE.RGBAFormat);
  tex.flipY = true;
  tex.mapping = THREE.EquirectangularReflectionMapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.magFilter = THREE.LinearFilter;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.generateMipmaps = true;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.needsUpdate = true;
  return tex;
}
