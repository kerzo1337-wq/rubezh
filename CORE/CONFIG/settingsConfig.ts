import type { QualityPresetId } from './renderConfig';
import type { InputBindings } from '../INPUT/inputManager';

export type FpsLimitOption = 30 | 45 | 60 | 90 | 120 | 0; // 0 = Uncapped
export type LanguageCode = 'en' | 'ru';
export type ColorGradingMode = 'neutral' | 'cold_industrial' | 'warm_film';
export type TouchLayoutPreset = 'standard' | 'compact' | 'left_handed';

export interface GraphicsSettings {
  overallQuality: QualityPresetId;
  resolutionScale: number; // 0.55 .. 1.25
  textureQuality: 'low' | 'medium' | 'high';
  shadowQuality: 'off' | 'low' | 'medium' | 'high';
  lightingQuality: 'low' | 'medium' | 'high';
  effectsQuality: 'low' | 'medium' | 'high';
  postProcessing: boolean;
  ambientOcclusion: boolean;
  antiAliasing: boolean;
  viewDistance: number; // 240 .. 1850
  fpsLimit: FpsLimitOption;
  motionEffects: boolean;
  bloom: boolean;
  colorGrading: ColorGradingMode;
  atmosphericParticles: boolean;
}

export interface ControlsSettings {
  touchSensitivity: number;
  cameraSensitivity: number;
  mouseSensitivity: number;
  invertY: boolean;
  layoutPreset: TouchLayoutPreset;
  buttonSize: number; // 0.8 .. 1.3
  buttonOpacity: number; // 0.35 .. 1.0
  autoSprint: boolean;
  bindings: InputBindings;
}

export interface AudioSettings {
  master: number;
  music: number;
  effects: number;
  weapons?: number;
  footsteps?: number;
  environment: number;
  interface: number;
  voice: number;
  muted: boolean;
}

export interface GameplaySettings {
  fov: number; // 55 .. 95
  hudVisibility: 'full' | 'minimal';
  aimAssist: boolean;
  reducedMotion: boolean;
  visualRecoilScale?: number; // 0 .. 1.3
  subtitles: boolean;
}

export interface SystemSettings {
  language: LanguageCode;
  autoDetectApplied: boolean;
}

export interface GameSettings {
  graphics: GraphicsSettings;
  controls: ControlsSettings;
  audio: AudioSettings;
  gameplay: GameplaySettings;
  system: SystemSettings;
}

export function detectRecommendedQuality(): { quality: QualityPresetId; fpsLimit: FpsLimitOption; resolutionScale: number } {
  if (typeof navigator === 'undefined') {
    return { quality: 'medium', fpsLimit: 60, resolutionScale: 1.0 };
  }
  const isMobile = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent) || (window.matchMedia?.('(pointer: coarse)').matches ?? false);
  const cores = navigator.hardwareConcurrency || 4;
  const mem = (navigator as unknown as { deviceMemory?: number }).deviceMemory ?? 4;

  if (isMobile) {
    if (cores >= 8 && mem >= 6) {
      return { quality: 'medium', fpsLimit: 90, resolutionScale: 0.9 };
    }
    return { quality: 'low', fpsLimit: 60, resolutionScale: 0.78 };
  }
  if (cores >= 8 && mem >= 8) {
    return { quality: 'high', fpsLimit: 120, resolutionScale: 1.0 };
  }
  return { quality: 'medium', fpsLimit: 60, resolutionScale: 1.0 };
}

export function createDefaultSettings(): GameSettings {
  const rec = detectRecommendedQuality();
  const isHigh = rec.quality === 'high' || rec.quality === 'ultra';
  return {
    graphics: {
      overallQuality: rec.quality,
      resolutionScale: rec.resolutionScale,
      textureQuality: rec.quality === 'low' ? 'medium' : 'high',
      shadowQuality: rec.quality === 'low' ? 'off' : rec.quality === 'medium' ? 'medium' : 'high',
      lightingQuality: rec.quality === 'low' ? 'low' : 'high',
      effectsQuality: rec.quality === 'low' ? 'low' : 'medium',
      postProcessing: isHigh,
      ambientOcclusion: isHigh,
      antiAliasing: true,
      viewDistance: rec.quality === 'low' ? 680 : 1450,
      fpsLimit: rec.fpsLimit,
      motionEffects: true,
      bloom: isHigh,
      colorGrading: 'cold_industrial',
      atmosphericParticles: rec.quality !== 'low',
    },
    controls: {
      touchSensitivity: 0.0045,
      cameraSensitivity: 0.0028,
      mouseSensitivity: 0.0024,
      invertY: false,
      layoutPreset: 'standard',
      buttonSize: 1.0,
      buttonOpacity: 0.82,
      autoSprint: true,
      bindings: {
        forward: 'KeyW',
        backward: 'KeyS',
        left: 'KeyA',
        right: 'KeyD',
        sprint: 'ShiftLeft',
        crouch: 'KeyC',
        jump: 'Space',
        interact: 'KeyE',
        inspect: 'KeyF',
        reloadCycle: 'KeyR',
      },
    },
    audio: {
      master: 0.8,
      music: 0.55,
      effects: 0.85,
      weapons: 0.88,
      footsteps: 0.78,
      environment: 0.72,
      interface: 0.65,
      voice: 0.85,
      muted: false,
    },
    gameplay: {
      fov: 70,
      hudVisibility: 'minimal',
      aimAssist: true,
      reducedMotion: false,
      visualRecoilScale: 1.0,
      subtitles: true,
    },
    system: {
      language: 'en',
      autoDetectApplied: true,
    },
  };
}

export function applyPresetToGraphics(base: GraphicsSettings, preset: QualityPresetId): GraphicsSettings {
  if (preset === 'low') {
    return {
      ...base,
      overallQuality: 'low',
      resolutionScale: 0.75,
      textureQuality: 'low',
      shadowQuality: 'off',
      lightingQuality: 'low',
      effectsQuality: 'low',
      postProcessing: false,
      ambientOcclusion: false,
      antiAliasing: false,
      viewDistance: 620,
      bloom: false,
      atmosphericParticles: false,
    };
  }
  if (preset === 'medium') {
    return {
      ...base,
      overallQuality: 'medium',
      resolutionScale: 0.9,
      textureQuality: 'medium',
      shadowQuality: 'medium',
      lightingQuality: 'medium',
      effectsQuality: 'medium',
      postProcessing: false,
      ambientOcclusion: false,
      antiAliasing: true,
      viewDistance: 1050,
      bloom: false,
      atmosphericParticles: true,
    };
  }
  if (preset === 'high') {
    return {
      ...base,
      overallQuality: 'high',
      resolutionScale: 1.0,
      textureQuality: 'high',
      shadowQuality: 'high',
      lightingQuality: 'high',
      effectsQuality: 'high',
      postProcessing: true,
      ambientOcclusion: true,
      antiAliasing: true,
      viewDistance: 1500,
      bloom: true,
      atmosphericParticles: true,
    };
  }
  return {
    ...base,
    overallQuality: 'ultra',
    resolutionScale: 1.15,
    textureQuality: 'high',
    shadowQuality: 'high',
    lightingQuality: 'high',
    effectsQuality: 'high',
    postProcessing: true,
    ambientOcclusion: true,
    antiAliasing: true,
    viewDistance: 1850,
    bloom: true,
    atmosphericParticles: true,
  };
}
