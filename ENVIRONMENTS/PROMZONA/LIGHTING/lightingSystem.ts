import * as THREE from 'three';
import { generatePanoramicSkybox } from './skyboxGenerator';

export type LightingPresetId = 'afternoon' | 'overcast' | 'morning_mist' | 'dusk_shift';

export interface LightingPreset {
  id: LightingPresetId;
  label: string;
  description: string;
  sunDirection: [number, number, number];
  sunColor: number;
  sunIntensity: number;
  hemiSky: number;
  hemiGround: number;
  hemiIntensity: number;
  fillColor: number;
  fillIntensity: number;
  fogColor: string;
  fogDensity: number;
  exposure: number;
  envIntensity: number;
  interiorLampMultiplier: number;
  yardLampMultiplier: number;
}

export const LIGHTING_PRESETS: Record<LightingPresetId, LightingPreset> = {
  afternoon: {
    id: 'afternoon',
    label: 'Golden Afternoon',
    description: 'Rich low-angle golden sun casting long dramatic shadows across the silent 320m abandoned industrial zone.',
    sunDirection: [120, 62, 78],
    sunColor: 0xffe0ad,
    sunIntensity: 3.2,
    hemiSky: 0x9ac0e3,
    hemiGround: 0x695e50,
    hemiIntensity: 1.18,
    fillColor: 0x9ab8d4,
    fillIntensity: 0.56,
    fogColor: '#c3bfb5',
    fogDensity: 0.0017,
    exposure: 1.08,
    envIntensity: 1.02,
    interiorLampMultiplier: 0.0,
    yardLampMultiplier: 0.0,
  },
  overcast: {
    id: 'overcast',
    label: 'Overcast Daylight',
    description: 'Diffused Eastern European storm-cloud skybox making brick, rust, moss, and peeling paint pop.',
    sunDirection: [-52, 94, 58],
    sunColor: 0xebf1f7,
    sunIntensity: 1.7,
    hemiSky: 0xbdcbd6,
    hemiGround: 0x686762,
    hemiIntensity: 1.5,
    fillColor: 0xc8d2da,
    fillIntensity: 0.72,
    fogColor: '#b8c0c5',
    fogDensity: 0.0022,
    exposure: 1.08,
    envIntensity: 0.95,
    interiorLampMultiplier: 0.0,
    yardLampMultiplier: 0.0,
  },
  morning_mist: {
    id: 'morning_mist',
    label: 'Morning Mist',
    description: 'Crisp pale dawn sun cutting through atmospheric fog between cold cooling towers and rail tracks.',
    sunDirection: [-125, 38, 52],
    sunColor: 0xffd7b0,
    sunIntensity: 2.6,
    hemiSky: 0x9dbad4,
    hemiGround: 0x646662,
    hemiIntensity: 1.12,
    fillColor: 0x9eb6cb,
    fillIntensity: 0.55,
    fogColor: '#cacdc9',
    fogDensity: 0.0033,
    exposure: 1.1,
    envIntensity: 0.9,
    interiorLampMultiplier: 0.0,
    yardLampMultiplier: 0.0,
  },
  dusk_shift: {
    id: 'dusk_shift',
    label: 'Dead Dusk',
    description: 'Amber-violet twilight over an unpowered, decommissioned station with cold dead streetlamps and faint battery glow.',
    sunDirection: [-135, 18, -42],
    sunColor: 0xffa064,
    sunIntensity: 1.55,
    hemiSky: 0x526b8c,
    hemiGround: 0x3b3632,
    hemiIntensity: 0.88,
    fillColor: 0x6b82a1,
    fillIntensity: 0.48,
    fogColor: '#565056',
    fogDensity: 0.0026,
    exposure: 1.18,
    envIntensity: 0.72,
    interiorLampMultiplier: 0.45,
    yardLampMultiplier: 0.0,
  },
};

export interface LightingSystemHandle {
  sunLight: THREE.DirectionalLight;
  hemiLight: THREE.HemisphereLight;
  fillLight: THREE.DirectionalLight;
  registerInteriorLamp: (light: THREE.Light, baseIntensity: number, emissiveMat?: THREE.MeshStandardMaterial, baseEmissive?: number) => void;
  registerYardLamp: (light: THREE.Light, baseIntensity: number, emissiveMat?: THREE.MeshStandardMaterial, baseEmissive?: number) => void;
  applyPreset: (id: LightingPresetId, fogScale?: number) => void;
  dispose: () => void;
}

export function createLightingSystem(
  scene: THREE.Scene,
  renderer: THREE.WebGLRenderer,
  isSoftwareGl: boolean,
  initialShadowSize = 2048
): LightingSystemHandle {
  // Primary sunlit directional key (sole shadow-casting light covering the 320m mega-district)
  const sunLight = new THREE.DirectionalLight(0xffe0ad, 3.2);
  sunLight.position.set(120, 62, 78);
  sunLight.castShadow = !isSoftwareGl;
  sunLight.shadow.mapSize.set(initialShadowSize, initialShadowSize);
  sunLight.shadow.camera.near = 15;
  sunLight.shadow.camera.far = 460;
  const shadowBounds = 160;
  sunLight.shadow.camera.left = -shadowBounds;
  sunLight.shadow.camera.right = shadowBounds;
  sunLight.shadow.camera.top = shadowBounds;
  sunLight.shadow.camera.bottom = -shadowBounds;
  sunLight.shadow.bias = -0.0006;
  sunLight.shadow.normalBias = 0.05;
  sunLight.target.position.set(0, 0, -10);
  scene.add(sunLight.target);
  scene.add(sunLight);

  // Cool sky / warm earth hemisphere fill
  const hemiLight = new THREE.HemisphereLight(0x9ac0e3, 0x695e50, 1.15);
  hemiLight.position.set(0, 100, 0);
  scene.add(hemiLight);

  // Opposite sky bounce fill so shaded masonry & undersides retain crisp architectural detail
  const fillLight = new THREE.DirectionalLight(0x9ab8d4, 0.54);
  fillLight.position.set(-64, 30, -52);
  fillLight.castShadow = false;
  scene.add(fillLight);

  // Skybox & PMREM cache per lighting preset so switching skyboxes is smooth and zero-leak
  const skyboxCache = new Map<LightingPresetId, { bg: THREE.DataTexture; env: THREE.Texture; envTarget: THREE.WebGLRenderTarget }>();
  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();

  const getSkyboxPair = (id: LightingPresetId) => {
    const existing = skyboxCache.get(id);
    if (existing) return existing;
    const tex = generatePanoramicSkybox(id, isSoftwareGl ? 384 : 640, isSoftwareGl ? 192 : 320);
    const envTarget = pmrem.fromEquirectangular(tex);
    const pair = { bg: tex, env: envTarget.texture, envTarget };
    skyboxCache.set(id, pair);
    return pair;
  };

  interface LampRecord {
    light: THREE.Light;
    baseIntensity: number;
    emissiveMat?: THREE.MeshStandardMaterial;
    baseEmissive: number;
  }

  const interiorLamps: LampRecord[] = [];
  const yardLamps: LampRecord[] = [];

  const registerInteriorLamp = (
    light: THREE.Light,
    baseIntensity: number,
    emissiveMat?: THREE.MeshStandardMaterial,
    baseEmissive = 1.6
  ) => {
    interiorLamps.push({ light, baseIntensity, emissiveMat, baseEmissive });
  };

  const registerYardLamp = (
    light: THREE.Light,
    baseIntensity: number,
    emissiveMat?: THREE.MeshStandardMaterial,
    baseEmissive = 1.8
  ) => {
    yardLamps.push({ light, baseIntensity, emissiveMat, baseEmissive });
  };

  const applyPreset = (id: LightingPresetId, fogScale = 1.0) => {
    const p = LIGHTING_PRESETS[id];
    sunLight.position.set(...p.sunDirection);
    sunLight.color.setHex(p.sunColor);
    sunLight.intensity = p.sunIntensity;

    hemiLight.color.setHex(p.hemiSky);
    hemiLight.groundColor.setHex(p.hemiGround);
    hemiLight.intensity = p.hemiIntensity;

    fillLight.color.setHex(p.fillColor);
    fillLight.intensity = p.fillIntensity;

    // Apply panoramic skybox + IBL sky reflections
    const { bg, env } = getSkyboxPair(id);
    scene.background = bg;
    scene.backgroundIntensity = 1.0;
    scene.backgroundBlurriness = 0.0;
    scene.environment = env;
    scene.environmentIntensity = p.envIntensity;

    renderer.toneMappingExposure = p.exposure;

    const fogColor = new THREE.Color(p.fogColor);
    if (scene.fog instanceof THREE.FogExp2) {
      scene.fog.color.copy(fogColor);
      scene.fog.density = p.fogDensity * fogScale;
    } else {
      scene.fog = new THREE.FogExp2(fogColor, p.fogDensity * fogScale);
    }

    for (const rec of interiorLamps) {
      rec.light.intensity = rec.baseIntensity * p.interiorLampMultiplier;
      rec.light.visible = rec.light.intensity > 0.05;
      if (rec.emissiveMat) {
        rec.emissiveMat.emissiveIntensity = rec.baseEmissive * p.interiorLampMultiplier;
      }
    }

    for (const rec of yardLamps) {
      rec.light.intensity = rec.baseIntensity * p.yardLampMultiplier;
      rec.light.visible = rec.light.intensity > 0.05;
      if (rec.emissiveMat) {
        rec.emissiveMat.emissiveIntensity = rec.baseEmissive * p.yardLampMultiplier;
      }
    }
  };

  const dispose = () => {
    skyboxCache.forEach(({ bg, envTarget }) => {
      bg.dispose();
      envTarget.dispose();
    });
    skyboxCache.clear();
    pmrem.dispose();
  };

  return {
    sunLight,
    hemiLight,
    fillLight,
    registerInteriorLamp,
    registerYardLamp,
    applyPreset,
    dispose,
  };
}
