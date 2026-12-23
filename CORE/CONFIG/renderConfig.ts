export type QualityPresetId = 'low' | 'medium' | 'high' | 'ultra';

export interface QualityPreset {
  id: QualityPresetId;
  label: string;
  description: string;
  pixelRatioCap: number;
  shadowMapSize: number;
  shadowsEnabled: boolean;
  anisotropyCap: number;
  fogScale: number;
  lodBias: number;
  envMapIntensity: number;
  particlesEnabled: boolean;
  exposureOffset: number;
}

export const QUALITY_PRESETS: Record<QualityPresetId, QualityPreset> = {
  low: {
    id: 'low',
    label: 'Mobile / Low',
    description: 'Optimized DPR, reduced shadow map, lower anisotropy for mobile GPUs.',
    pixelRatioCap: 1.0,
    shadowMapSize: 512,
    shadowsEnabled: false,
    anisotropyCap: 2,
    fogScale: 1.15,
    lodBias: 0.65,
    envMapIntensity: 0.65,
    particlesEnabled: false,
    exposureOffset: 0.05,
  },
  medium: {
    id: 'medium',
    label: 'Medium',
    description: 'Balanced shadows and texture filtering for laptops and integrated graphics.',
    pixelRatioCap: 1.5,
    shadowMapSize: 1024,
    shadowsEnabled: true,
    anisotropyCap: 4,
    fogScale: 1.05,
    lodBias: 0.85,
    envMapIntensity: 0.8,
    particlesEnabled: true,
    exposureOffset: 0.0,
  },
  high: {
    id: 'high',
    label: 'High',
    description: 'Crisp 2048 shadows, high anisotropic filtering, full atmospheric detail.',
    pixelRatioCap: 2.0,
    shadowMapSize: 2048,
    shadowsEnabled: true,
    anisotropyCap: 8,
    fogScale: 1.0,
    lodBias: 1.0,
    envMapIntensity: 0.9,
    particlesEnabled: true,
    exposureOffset: 0.0,
  },
  ultra: {
    id: 'ultra',
    label: 'Ultra',
    description: 'Maximum shadow sharpness, full anisotropy, extended LOD range.',
    pixelRatioCap: 2.0,
    shadowMapSize: 4096,
    shadowsEnabled: true,
    anisotropyCap: 16,
    fogScale: 0.92,
    lodBias: 1.35,
    envMapIntensity: 1.0,
    particlesEnabled: true,
    exposureOffset: 0.02,
  },
};

export interface RenderConfig {
  fov: number;
  near: number;
  far: number;
  eyeHeight: number;
  walkSpeed: number;
  sprintSpeed: number;
  baseExposure: number;
}

export const DEFAULT_RENDER_CONFIG: RenderConfig = {
  fov: 70,
  near: 0.04,
  far: 1850,
  eyeHeight: 1.72,
  walkSpeed: 8.4,
  sprintSpeed: 16.5,
  baseExposure: 1.08,
};

/**
 * Detect software WebGL rasterizers (SwiftShader, llvmpipe, WARP) from the GPU renderer string.
 * Used strictly for rendering cost (pixel ratio, shadow pass, antialias), never for altering
 * scene composition or geometry so headless verification matches GPU users.
 */
export function detectSoftwareWebGLFromContext(gl: WebGLRenderingContext | WebGL2RenderingContext | null): boolean {
  try {
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return false;
  }
}

export function detectSoftwareWebGL(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    const isSoft = detectSoftwareWebGLFromContext(gl);
    gl?.getExtension('WEBGL_lose_context')?.loseContext();
    return isSoft;
  } catch {
    return false;
  }
}
