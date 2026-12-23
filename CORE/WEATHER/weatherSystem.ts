import * as THREE from 'three';
import { generatePanoramicSkybox } from '../../ENVIRONMENTS/PROMZONA/LIGHTING/skyboxGenerator';

export type WeatherProfileId =
  | 'clear_daylight'
  | 'warm_afternoon'
  | 'cold_overcast'
  | 'morning_mist'
  | 'dense_haze'
  | 'golden_sunset'
  | 'cloudy_evening'
  | 'clear_night'
  | 'cold_moonlit_night';

export interface WeatherProfile {
  id: WeatherProfileId;
  label: string;
  sunDirection: [number, number, number];
  sunColor: number;
  sunIntensity: number;
  hemiSky: number;
  hemiGround: number;
  hemiIntensity: number;
  fillColor: number;
  fillIntensity: number;
  fogColor: number;
  fogDensity: number;
  exposure: number;
  envIntensity: number;
  interiorLampMultiplier: number;
  yardLampMultiplier: number;
  windLevel: number;
}

export const WEATHER_PROFILES: Record<WeatherProfileId, WeatherProfile> = {
  clear_daylight: {
    id: 'clear_daylight',
    label: 'Clear Daylight',
    sunDirection: [95, 118, 68],
    sunColor: 0xfff3de,
    sunIntensity: 3.1,
    hemiSky: 0x9ac6ef,
    hemiGround: 0x6c6558,
    hemiIntensity: 1.24,
    fillColor: 0xa4c2de,
    fillIntensity: 0.6,
    fogColor: 0xc2cbd2,
    fogDensity: 0.0011,
    exposure: 1.04,
    envIntensity: 1.05,
    interiorLampMultiplier: 0.12,
    yardLampMultiplier: 0.0,
    windLevel: 0.35,
  },
  warm_afternoon: {
    id: 'warm_afternoon',
    label: 'Warm Afternoon',
    sunDirection: [120, 62, 78],
    sunColor: 0xffe0ad,
    sunIntensity: 3.2,
    hemiSky: 0x9ac0e3,
    hemiGround: 0x695e50,
    hemiIntensity: 1.18,
    fillColor: 0x9ab8d4,
    fillIntensity: 0.56,
    fogColor: 0xc3bfb5,
    fogDensity: 0.0016,
    exposure: 1.08,
    envIntensity: 1.0,
    interiorLampMultiplier: 0.15,
    yardLampMultiplier: 0.0,
    windLevel: 0.42,
  },
  cold_overcast: {
    id: 'cold_overcast',
    label: 'Cold Overcast Daylight',
    sunDirection: [-52, 94, 58],
    sunColor: 0xe6eef6,
    sunIntensity: 1.75,
    hemiSky: 0xbac8d4,
    hemiGround: 0x666662,
    hemiIntensity: 1.48,
    fillColor: 0xc2cdd6,
    fillIntensity: 0.72,
    fogColor: 0xb4bcc2,
    fogDensity: 0.0022,
    exposure: 1.08,
    envIntensity: 0.94,
    interiorLampMultiplier: 0.25,
    yardLampMultiplier: 0.0,
    windLevel: 0.68,
  },
  morning_mist: {
    id: 'morning_mist',
    label: 'Morning Mist',
    sunDirection: [-125, 38, 52],
    sunColor: 0xffd7b0,
    sunIntensity: 2.55,
    hemiSky: 0x9dbad4,
    hemiGround: 0x646662,
    hemiIntensity: 1.14,
    fillColor: 0x9eb6cb,
    fillIntensity: 0.56,
    fogColor: 0xcacdc9,
    fogDensity: 0.0033,
    exposure: 1.1,
    envIntensity: 0.9,
    interiorLampMultiplier: 0.22,
    yardLampMultiplier: 0.0,
    windLevel: 0.48,
  },
  dense_haze: {
    id: 'dense_haze',
    label: 'Dense Atmospheric Haze',
    sunDirection: [86, 76, -58],
    sunColor: 0xefe0c4,
    sunIntensity: 2.05,
    hemiSky: 0xbcbab2,
    hemiGround: 0x726d62,
    hemiIntensity: 1.32,
    fillColor: 0xc4bfb2,
    fillIntensity: 0.64,
    fogColor: 0xc4bfb3,
    fogDensity: 0.0052,
    exposure: 1.06,
    envIntensity: 0.84,
    interiorLampMultiplier: 0.35,
    yardLampMultiplier: 0.12,
    windLevel: 0.55,
  },
  golden_sunset: {
    id: 'golden_sunset',
    label: 'Golden Sunset',
    sunDirection: [-138, 22, -44],
    sunColor: 0xffa45e,
    sunIntensity: 2.45,
    hemiSky: 0x7c7492,
    hemiGround: 0x4c3f36,
    hemiIntensity: 0.98,
    fillColor: 0x8a7d94,
    fillIntensity: 0.52,
    fogColor: 0xb48466,
    fogDensity: 0.0024,
    exposure: 1.12,
    envIntensity: 0.82,
    interiorLampMultiplier: 0.55,
    yardLampMultiplier: 0.25,
    windLevel: 0.5,
  },
  cloudy_evening: {
    id: 'cloudy_evening',
    label: 'Cloudy Evening',
    sunDirection: [-110, 28, -64],
    sunColor: 0xd4a488,
    sunIntensity: 1.15,
    hemiSky: 0x5c6d84,
    hemiGround: 0x3b3d42,
    hemiIntensity: 0.96,
    fillColor: 0x6f7f94,
    fillIntensity: 0.48,
    fogColor: 0x6c6e74,
    fogDensity: 0.0029,
    exposure: 1.16,
    envIntensity: 0.7,
    interiorLampMultiplier: 0.8,
    yardLampMultiplier: 0.45,
    windLevel: 0.72,
  },
  clear_night: {
    id: 'clear_night',
    label: 'Clear Night',
    sunDirection: [86, 102, -96],
    sunColor: 0xa6c2ea,
    sunIntensity: 0.92,
    hemiSky: 0x3b537a,
    hemiGround: 0x262c34,
    hemiIntensity: 0.82,
    fillColor: 0x4e668c,
    fillIntensity: 0.42,
    fogColor: 0x243042,
    fogDensity: 0.0023,
    exposure: 1.24,
    envIntensity: 0.6,
    interiorLampMultiplier: 1.0,
    yardLampMultiplier: 0.75,
    windLevel: 0.3,
  },
  cold_moonlit_night: {
    id: 'cold_moonlit_night',
    label: 'Cold Moonlit Night',
    sunDirection: [-94, 82, 74],
    sunColor: 0xc2d8fa,
    sunIntensity: 1.18,
    hemiSky: 0x4e6b92,
    hemiGround: 0x2b333d,
    hemiIntensity: 0.94,
    fillColor: 0x627fa8,
    fillIntensity: 0.5,
    fogColor: 0x384658,
    fogDensity: 0.0028,
    exposure: 1.26,
    envIntensity: 0.68,
    interiorLampMultiplier: 1.0,
    yardLampMultiplier: 0.82,
    windLevel: 0.64,
  },
};

export interface WeatherLampRecord {
  light: THREE.Light;
  baseIntensity: number;
  emissiveMat?: THREE.MeshStandardMaterial;
  baseEmissive: number;
  kind: 'interior' | 'yard';
}

const _cA = new THREE.Color();
const _cB = new THREE.Color();
const _vA = new THREE.Vector3();
const _vB = new THREE.Vector3();

export class WeatherController {
  private scene: THREE.Scene;
  private renderer: THREE.WebGLRenderer;
  private isSoftwareGl: boolean;
  private pmrem: THREE.PMREMGenerator;
  private skyboxCache = new Map<WeatherProfileId, { bg: THREE.DataTexture; env: THREE.Texture; envTarget: THREE.WebGLRenderTarget }>();
  private lamps: WeatherLampRecord[] = [];

  public readonly sunLight: THREE.DirectionalLight;
  public readonly hemiLight: THREE.HemisphereLight;
  public readonly fillLight: THREE.DirectionalLight;

  private activeId: WeatherProfileId = 'morning_mist';
  private targetId: WeatherProfileId = 'morning_mist';
  private transitionT = 1;
  private transitionDuration = 4.5;
  private fogScale = 1.0;
  private shadowEnabled = true;

  private currentState = {
    sunDir: new THREE.Vector3(...WEATHER_PROFILES.morning_mist.sunDirection),
    sunColor: new THREE.Color(WEATHER_PROFILES.morning_mist.sunColor),
    sunIntensity: WEATHER_PROFILES.morning_mist.sunIntensity,
    hemiSky: new THREE.Color(WEATHER_PROFILES.morning_mist.hemiSky),
    hemiGround: new THREE.Color(WEATHER_PROFILES.morning_mist.hemiGround),
    hemiIntensity: WEATHER_PROFILES.morning_mist.hemiIntensity,
    fillColor: new THREE.Color(WEATHER_PROFILES.morning_mist.fillColor),
    fillIntensity: WEATHER_PROFILES.morning_mist.fillIntensity,
    fogColor: new THREE.Color(WEATHER_PROFILES.morning_mist.fogColor),
    fogDensity: WEATHER_PROFILES.morning_mist.fogDensity,
    exposure: WEATHER_PROFILES.morning_mist.exposure,
    envIntensity: WEATHER_PROFILES.morning_mist.envIntensity,
    interiorMult: WEATHER_PROFILES.morning_mist.interiorLampMultiplier,
    yardMult: WEATHER_PROFILES.morning_mist.yardLampMultiplier,
    windLevel: WEATHER_PROFILES.morning_mist.windLevel,
  };

  private fromState = {
    sunDir: this.currentState.sunDir.clone(),
    sunColor: this.currentState.sunColor.clone(),
    sunIntensity: this.currentState.sunIntensity,
    hemiSky: this.currentState.hemiSky.clone(),
    hemiGround: this.currentState.hemiGround.clone(),
    hemiIntensity: this.currentState.hemiIntensity,
    fillColor: this.currentState.fillColor.clone(),
    fillIntensity: this.currentState.fillIntensity,
    fogColor: this.currentState.fogColor.clone(),
    fogDensity: this.currentState.fogDensity,
    exposure: this.currentState.exposure,
    envIntensity: this.currentState.envIntensity,
    interiorMult: this.currentState.interiorMult,
    yardMult: this.currentState.yardMult,
    windLevel: this.currentState.windLevel,
  };

  constructor(
    scene: THREE.Scene,
    renderer: THREE.WebGLRenderer,
    isSoftwareGl: boolean,
    shadowSize = 2048
  ) {
    this.scene = scene;
    this.renderer = renderer;
    this.isSoftwareGl = isSoftwareGl;

    this.sunLight = new THREE.DirectionalLight(0xffd7b0, 2.55);
    this.sunLight.castShadow = !isSoftwareGl;
    this.sunLight.shadow.mapSize.set(shadowSize, shadowSize);
    this.sunLight.shadow.camera.near = 15;
    this.sunLight.shadow.camera.far = 460;
    const b = 155;
    this.sunLight.shadow.camera.left = -b;
    this.sunLight.shadow.camera.right = b;
    this.sunLight.shadow.camera.top = b;
    this.sunLight.shadow.camera.bottom = -b;
    this.sunLight.shadow.bias = -0.0006;
    this.sunLight.shadow.normalBias = 0.05;
    this.sunLight.target.position.set(0, 0, -10);
    scene.add(this.sunLight.target);
    scene.add(this.sunLight);

    this.hemiLight = new THREE.HemisphereLight(0x9dbad4, 0x646662, 1.14);
    this.hemiLight.position.set(0, 100, 0);
    scene.add(this.hemiLight);

    this.fillLight = new THREE.DirectionalLight(0x9eb6cb, 0.56);
    this.fillLight.position.set(-64, 30, -52);
    this.fillLight.castShadow = false;
    scene.add(this.fillLight);

    this.pmrem = new THREE.PMREMGenerator(renderer);
    this.pmrem.compileEquirectangularShader();

    this.setWeather('morning_mist', true);
  }

  private getSkybox(id: WeatherProfileId) {
    const existing = this.skyboxCache.get(id);
    if (existing) return existing;
    const tex = generatePanoramicSkybox(id, this.isSoftwareGl ? 320 : 640, this.isSoftwareGl ? 160 : 320);
    const envTarget = this.pmrem.fromEquirectangular(tex);
    const pair = { bg: tex, env: envTarget.texture, envTarget };
    this.skyboxCache.set(id, pair);
    return pair;
  }

  public clearLamps(): void {
    this.lamps = [];
  }

  public registerLamp(rec: WeatherLampRecord): void {
    this.lamps.push(rec);
  }

  public setFogScale(scale: number): void {
    this.fogScale = scale;
    this.applyCurrentToScene();
  }

  public setShadowsEnabled(enabled: boolean): void {
    this.shadowEnabled = enabled && !this.isSoftwareGl;
    this.sunLight.castShadow = this.shadowEnabled;
  }

  public getCurrentWindLevel(): number {
    return this.currentState.windLevel;
  }

  public getActiveWeatherId(): WeatherProfileId {
    return this.targetId;
  }

  public setWeather(id: WeatherProfileId, immediate = false, durationSec = 5.0): void {
    const p = WEATHER_PROFILES[id];
    if (!p) return;

    this.targetId = id;
    if (immediate) {
      this.activeId = id;
      this.transitionT = 1;
      this.currentState.sunDir.set(...p.sunDirection);
      this.currentState.sunColor.setHex(p.sunColor);
      this.currentState.sunIntensity = p.sunIntensity;
      this.currentState.hemiSky.setHex(p.hemiSky);
      this.currentState.hemiGround.setHex(p.hemiGround);
      this.currentState.hemiIntensity = p.hemiIntensity;
      this.currentState.fillColor.setHex(p.fillColor);
      this.currentState.fillIntensity = p.fillIntensity;
      this.currentState.fogColor.setHex(p.fogColor);
      this.currentState.fogDensity = p.fogDensity;
      this.currentState.exposure = p.exposure;
      this.currentState.envIntensity = p.envIntensity;
      this.currentState.interiorMult = p.interiorLampMultiplier;
      this.currentState.yardMult = p.yardLampMultiplier;
      this.currentState.windLevel = p.windLevel;

      const sky = this.getSkybox(id);
      this.scene.background = sky.bg;
      this.scene.environment = sky.env;
      this.applyCurrentToScene();
    } else {
      this.fromState = {
        sunDir: this.currentState.sunDir.clone(),
        sunColor: this.currentState.sunColor.clone(),
        sunIntensity: this.currentState.sunIntensity,
        hemiSky: this.currentState.hemiSky.clone(),
        hemiGround: this.currentState.hemiGround.clone(),
        hemiIntensity: this.currentState.hemiIntensity,
        fillColor: this.currentState.fillColor.clone(),
        fillIntensity: this.currentState.fillIntensity,
        fogColor: this.currentState.fogColor.clone(),
        fogDensity: this.currentState.fogDensity,
        exposure: this.currentState.exposure,
        envIntensity: this.currentState.envIntensity,
        interiorMult: this.currentState.interiorMult,
        yardMult: this.currentState.yardMult,
        windLevel: this.currentState.windLevel,
      };
      this.transitionT = 0;
      this.transitionDuration = Math.max(0.5, durationSec);
      const sky = this.getSkybox(id);
      this.scene.background = sky.bg;
      this.scene.environment = sky.env;
    }
  }

  public update(dt: number, auxPowerBoost = false): void {
    if (this.transitionT >= 1) return;
    this.transitionT = Math.min(1, this.transitionT + dt / this.transitionDuration);
    const s = this.transitionT * this.transitionT * (3 - 2 * this.transitionT);
    const target = WEATHER_PROFILES[this.targetId];

    _vA.copy(this.fromState.sunDir);
    _vB.set(...target.sunDirection);
    this.currentState.sunDir.lerpVectors(_vA, _vB, s);

    _cA.setHex(target.sunColor);
    this.currentState.sunColor.copy(this.fromState.sunColor).lerp(_cA, s);
    this.currentState.sunIntensity = THREE.MathUtils.lerp(this.fromState.sunIntensity, target.sunIntensity, s);

    _cA.setHex(target.hemiSky);
    this.currentState.hemiSky.copy(this.fromState.hemiSky).lerp(_cA, s);
    _cA.setHex(target.hemiGround);
    this.currentState.hemiGround.copy(this.fromState.hemiGround).lerp(_cA, s);
    this.currentState.hemiIntensity = THREE.MathUtils.lerp(this.fromState.hemiIntensity, target.hemiIntensity, s);

    _cA.setHex(target.fillColor);
    this.currentState.fillColor.copy(this.fromState.fillColor).lerp(_cA, s);
    this.currentState.fillIntensity = THREE.MathUtils.lerp(this.fromState.fillIntensity, target.fillIntensity, s);

    _cA.setHex(target.fogColor);
    this.currentState.fogColor.copy(this.fromState.fogColor).lerp(_cA, s);
    this.currentState.fogDensity = THREE.MathUtils.lerp(this.fromState.fogDensity, target.fogDensity, s);
    this.currentState.exposure = THREE.MathUtils.lerp(this.fromState.exposure, target.exposure, s);
    this.currentState.envIntensity = THREE.MathUtils.lerp(this.fromState.envIntensity, target.envIntensity, s);
    this.currentState.interiorMult = THREE.MathUtils.lerp(this.fromState.interiorMult, target.interiorLampMultiplier, s);
    this.currentState.yardMult = THREE.MathUtils.lerp(this.fromState.yardMult, target.yardLampMultiplier, s);
    this.currentState.windLevel = THREE.MathUtils.lerp(this.fromState.windLevel, target.windLevel, s);

    if (this.transitionT >= 1) {
      this.activeId = this.targetId;
    }
    this.applyCurrentToScene(auxPowerBoost);
  }

  public applyCurrentToScene(auxPowerBoost = false): void {
    this.sunLight.position.copy(this.currentState.sunDir);
    this.sunLight.color.copy(this.currentState.sunColor);
    this.sunLight.intensity = this.currentState.sunIntensity;

    this.hemiLight.color.copy(this.currentState.hemiSky);
    this.hemiLight.groundColor.copy(this.currentState.hemiGround);
    this.hemiLight.intensity = this.currentState.hemiIntensity;

    this.fillLight.color.copy(this.currentState.fillColor);
    this.fillLight.intensity = this.currentState.fillIntensity;

    this.scene.environmentIntensity = this.currentState.envIntensity;
    this.renderer.toneMappingExposure = this.currentState.exposure;

    if (this.scene.fog instanceof THREE.FogExp2) {
      this.scene.fog.color.copy(this.currentState.fogColor);
      this.scene.fog.density = this.currentState.fogDensity * this.fogScale;
    } else {
      this.scene.fog = new THREE.FogExp2(this.currentState.fogColor, this.currentState.fogDensity * this.fogScale);
    }

    for (const rec of this.lamps) {
      const mult = rec.kind === 'interior'
        ? Math.max(this.currentState.interiorMult, auxPowerBoost ? 1.1 : 0)
        : this.currentState.yardMult;
      rec.light.intensity = rec.baseIntensity * mult;
      rec.light.visible = rec.light.intensity > 0.05;
      if (rec.emissiveMat) {
        rec.emissiveMat.emissiveIntensity = rec.baseEmissive * mult;
      }
    }
  }

  public dispose(): void {
    this.skyboxCache.forEach(({ bg, envTarget }) => {
      bg.dispose();
      envTarget.dispose();
    });
    this.skyboxCache.clear();
    this.pmrem.dispose();
  }
}
