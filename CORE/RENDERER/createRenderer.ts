import * as THREE from 'three';
import {
  DEFAULT_RENDER_CONFIG,
  QUALITY_PRESETS,
  type QualityPresetId,
  detectSoftwareWebGLFromContext,
} from '../CONFIG/renderConfig';
import type { GraphicsSettings } from '../CONFIG/settingsConfig';

export interface RendererHandle {
  renderer: THREE.WebGLRenderer;
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  isSoftwareGl: boolean;
  maxAnisotropy: number;
  applyQualityPreset: (presetId: QualityPresetId, sunLight?: THREE.DirectionalLight) => void;
  applyGraphicsSettings: (gfx: GraphicsSettings, sunLight?: THREE.DirectionalLight) => void;
  resize: (width: number, height: number) => void;
  dispose: () => void;
}

export function createRendererBundle(
  container: HTMLElement,
  initialPreset: QualityPresetId = 'high'
): RendererHandle {
  const preset = QUALITY_PRESETS[initialPreset];

  const renderer = new THREE.WebGLRenderer({
    antialias: true,
    powerPreference: 'high-performance',
    stencil: false,
  });

  const isSoftwareGl = detectSoftwareWebGLFromContext(renderer.getContext());

  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = DEFAULT_RENDER_CONFIG.baseExposure + preset.exposureOffset;

  const dpr = isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, Math.min(1.5, preset.pixelRatioCap));
  renderer.setPixelRatio(dpr);
  renderer.setSize(Math.max(1, container.clientWidth), Math.max(1, container.clientHeight));

  renderer.shadowMap.enabled = !isSoftwareGl && preset.shadowsEnabled;
  renderer.shadowMap.type = THREE.PCFShadowMap;

  renderer.domElement.style.display = 'block';
  renderer.domElement.style.width = '100%';
  renderer.domElement.style.height = '100%';
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#9db0c0');
  scene.fog = new THREE.FogExp2('#b7b9b5', 0.0029);
  scene.environmentIntensity = preset.envMapIntensity;

  const aspect = Math.max(1, container.clientWidth) / Math.max(1, container.clientHeight);
  const camera = new THREE.PerspectiveCamera(
    DEFAULT_RENDER_CONFIG.fov,
    aspect,
    DEFAULT_RENDER_CONFIG.near,
    DEFAULT_RENDER_CONFIG.far
  );

  const maxAnisotropy = renderer.capabilities.getMaxAnisotropy();

  const applyQualityPreset = (presetId: QualityPresetId, sunLight?: THREE.DirectionalLight) => {
    const p = QUALITY_PRESETS[presetId];
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, p.pixelRatioCap));
    renderer.toneMappingExposure = DEFAULT_RENDER_CONFIG.baseExposure + p.exposureOffset;
    scene.environmentIntensity = p.envMapIntensity;

    const enableShadows = !isSoftwareGl && p.shadowsEnabled;
    renderer.shadowMap.enabled = enableShadows;
    if (sunLight) {
      sunLight.castShadow = enableShadows;
      if (enableShadows && sunLight.shadow.mapSize.x !== p.shadowMapSize) {
        sunLight.shadow.mapSize.set(p.shadowMapSize, p.shadowMapSize);
        if (sunLight.shadow.map) {
          sunLight.shadow.map.dispose();
          sunLight.shadow.map = null;
        }
      }
    }
    renderer.shadowMap.needsUpdate = true;
  };

  const applyGraphicsSettings = (gfx: GraphicsSettings, sunLight?: THREE.DirectionalLight) => {
    const p = QUALITY_PRESETS[gfx.overallQuality];
    const baseDpr = isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2.0);
    const scaledDpr = Math.max(0.5, Math.min(2.2, baseDpr * gfx.resolutionScale));
    renderer.setPixelRatio(isSoftwareGl ? 1 : scaledDpr);
    scene.environmentIntensity = p.envMapIntensity;

    camera.far = Math.max(240, Math.min(2200, gfx.viewDistance));
    camera.updateProjectionMatrix();

    const wantShadows = !isSoftwareGl && gfx.shadowQuality !== 'off';
    renderer.shadowMap.enabled = wantShadows;
    const targetShadowSize = gfx.shadowQuality === 'low' ? 1024 : gfx.shadowQuality === 'medium' ? 1536 : 2048;
    if (sunLight) {
      sunLight.castShadow = wantShadows;
      if (wantShadows && sunLight.shadow.mapSize.x !== targetShadowSize) {
        sunLight.shadow.mapSize.set(targetShadowSize, targetShadowSize);
        if (sunLight.shadow.map) {
          sunLight.shadow.map.dispose();
          sunLight.shadow.map = null;
        }
      }
    }
    renderer.shadowMap.needsUpdate = true;
  };

  const resize = (width: number, height: number) => {
    const w = Math.max(1, width);
    const h = Math.max(1, height);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h, false);
  };

  const dispose = () => {
    renderer.dispose();
    if (renderer.domElement.parentElement === container) {
      container.removeChild(renderer.domElement);
    }
  };

  return {
    renderer,
    scene,
    camera,
    isSoftwareGl,
    maxAnisotropy,
    applyQualityPreset,
    applyGraphicsSettings,
    resize,
    dispose,
  };
}
