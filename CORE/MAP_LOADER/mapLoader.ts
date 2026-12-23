import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import type { CameraPreset, ColliderBox } from '../../ENVIRONMENTS/PROMZONA/CONFIG/districtLayout';

export type SurfaceKind = 'asphalt' | 'concrete' | 'metal' | 'wood' | 'gravel' | 'cobble' | 'dirt';

export interface StaticColliderBox extends ColliderBox {
  id: string;
  minY: number;
  maxY: number;
}

export interface ElevatedPlatform {
  id: string;
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  topY: number;
  surface: SurfaceKind;
}

export interface RampZone {
  id: string;
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  startY: number;
  endY: number;
  axis: 'x' | 'z';
  dir: 1 | -1;
}

export interface SurfaceZone {
  id: string;
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  surface: SurfaceKind;
}

export interface PromzonaCollidersData {
  version: string;
  mapId: string;
  bounds: {
    playableHalfX: number;
    playableMinZ: number;
    playableMaxZ: number;
    terrainSize: number;
  };
  playerRadius: number;
  playerEyeHeight: number;
  crouchEyeHeight: number;
  stepHeight: number;
  staticBoxes: StaticColliderBox[];
  elevatedPlatforms: ElevatedPlatform[];
  ramps: RampZone[];
  surfaceZones: SurfaceZone[];
}

export interface PromzonaNavmeshData {
  version: string;
  mapId: string;
  nodes: Array<{ id: string; pos: [number, number, number]; zone: string }>;
  edges: Array<[string, string]>;
}

export interface MapSpawnPoint {
  id: string;
  label: string;
  position: [number, number, number];
  yaw: number;
}

export interface MapLampConfig {
  kind: 'interior' | 'yard';
  type: 'point' | 'spot';
  color: number;
  baseIntensity: number;
  distance: number;
  decay: number;
  position: [number, number, number];
  emissiveMeshName?: string;
}

export interface InteractableConfig {
  id: string;
  kind: 'door' | 'switch' | 'terminal' | 'document' | 'crate' | 'equipment_case' | 'pickup';
  title: string;
  subtitle: string;
  prompt: string;
  position: [number, number, number];
  hingeOffset?: [number, number, number];
  size?: [number, number, number];
  openAngle?: number;
  colliderBox?: ColliderBox;
  target?: string;
  equipmentId?: string;
  logTitle?: string;
  logBody?: string;
}

export interface PromzonaMapConfig {
  mapId: string;
  displayName: string;
  glbPath: string;
  collidersPath: string;
  navmeshPath: string;
  bounds: {
    playableHalfX: number;
    playableMinZ: number;
    playableMaxZ: number;
    terrainSize: number;
  };
  spawns: MapSpawnPoint[];
  cameraPresets: CameraPreset[];
  lamps: MapLampConfig[];
  interactables: InteractableConfig[];
}

export interface PromzonaMapMetadata {
  id: string;
  name: string;
  stage: string;
  version: string;
  sourceEnvironment: string;
  exportedAt: string;
  fileSizeBytes: number;
  meshCount: number;
  instancedMeshCount: number;
  approximateTriangles: number;
  embeddedTextureCount: number;
  validatedRoundTripMeshes: number;
}

export interface MapLoadProgress {
  percent: number;
  stage: string;
  bytesLoaded: number;
  bytesTotal: number;
}

export interface MapValidationReport {
  valid: boolean;
  meshCount: number;
  materialCount: number;
  textureCount: number;
  missingTextures: number;
  colliderCount: number;
  navNodeCount: number;
  loadTimeMs: number;
  errors: string[];
}

export interface LoadedMapBundle {
  mapId: string;
  root: THREE.Group;
  config: PromzonaMapConfig;
  metadata: PromzonaMapMetadata;
  colliders: PromzonaCollidersData;
  navmesh: PromzonaNavmeshData;
  validation: MapValidationReport;
  updateQuality: (anisotropyCap: number, envIntensityScale: number) => void;
  dispose: () => void;
}

const KNOWN_MAPS: Record<string, string> = {
  MAP_PROMZONA: '/MAPS/MAP_PROMZONA',
};

export class MapLoader {
  private gltfLoader: GLTFLoader;

  constructor() {
    this.gltfLoader = new GLTFLoader();
  }

  public async loadMap(
    mapId: string,
    opts: {
      anisotropyCap?: number;
      envIntensityScale?: number;
      onProgress?: (progress: MapLoadProgress) => void;
      signal?: AbortSignal;
    } = {}
  ): Promise<LoadedMapBundle> {
    const baseDir = KNOWN_MAPS[mapId];
    if (!baseDir) {
      throw new Error(`MapLoader: unregistered map "${mapId}".`);
    }

    const t0 = performance.now();
    opts.onProgress?.({ percent: 5, stage: 'Loading map configuration...', bytesLoaded: 0, bytesTotal: 0 });

    const [config, metadata] = await Promise.all([
      this.fetchJson<PromzonaMapConfig>(`${baseDir}/map.config.json`, opts.signal),
      this.fetchJson<PromzonaMapMetadata>(`${baseDir}/metadata.json`, opts.signal),
    ]);

    opts.onProgress?.({ percent: 15, stage: 'Loading collision & navigation...', bytesLoaded: 0, bytesTotal: 0 });

    const [colliders, navmesh] = await Promise.all([
      this.fetchJson<PromzonaCollidersData>(config.collidersPath, opts.signal),
      this.fetchJson<PromzonaNavmeshData>(config.navmeshPath, opts.signal),
    ]);

    opts.onProgress?.({ percent: 25, stage: 'Downloading Promzona GLB geometry...', bytesLoaded: 0, bytesTotal: metadata.fileSizeBytes });

    const glbBuffer = await this.fetchBinaryWithProgress(config.glbPath, metadata.fileSizeBytes, opts.signal, (loaded, total) => {
      const pct = 25 + Math.round((loaded / Math.max(1, total)) * 55);
      opts.onProgress?.({
        percent: Math.min(80, pct),
        stage: `Streaming Promzona GLB (${(loaded / (1024 * 1024)).toFixed(1)} / ${(total / (1024 * 1024)).toFixed(1)} MB)`,
        bytesLoaded: loaded,
        bytesTotal: total,
      });
    });

    opts.onProgress?.({ percent: 84, stage: 'Parsing GLB & binding textures...', bytesLoaded: glbBuffer.byteLength, bytesTotal: glbBuffer.byteLength });

    const gltf = await this.gltfLoader.parseAsync(glbBuffer, `${baseDir}/`);
    const root = gltf.scene;
    root.name = `LOADED_${mapId}`;

    const materials = new Set<THREE.Material>();
    const textures = new Set<THREE.Texture>();
    const geometries = new Set<THREE.BufferGeometry>();
    const baseEnvByMat = new Map<THREE.Material, number>();

    let meshCount = 0;
    let missingTextures = 0;
    const errors: string[] = [];

    const anisotropy = opts.anisotropyCap ?? 8;
    const envScale = opts.envIntensityScale ?? 0.9;

    root.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        meshCount += 1;
        if (obj.geometry) geometries.add(obj.geometry);

        // Preserve Stage 01 cast/receive shadow parity: terrain/floors receive, buildings/props cast & receive
        const isGround =
          obj.name.includes('terrain') ||
          obj.name.includes('asphalt') ||
          obj.name.includes('road') ||
          obj.name.includes('floor') ||
          obj.name.includes('puddle');
        obj.castShadow = !isGround;
        obj.receiveShadow = true;

        const matList = Array.isArray(obj.material) ? obj.material : [obj.material];
        for (const m of matList) {
          if (!m) continue;
          materials.add(m);
          if (m instanceof THREE.MeshStandardMaterial) {
            if (!baseEnvByMat.has(m)) {
              baseEnvByMat.set(m, m.envMapIntensity ?? 0.8);
            }
            m.envMapIntensity = (baseEnvByMat.get(m) ?? 0.8) * envScale;
            if (m.map) {
              textures.add(m.map);
              m.map.anisotropy = anisotropy;
              m.map.colorSpace = THREE.SRGBColorSpace;
            } else if (m.userData?.rubezhAssetKey) {
              missingTextures += 1;
            }
          } else if (m instanceof THREE.MeshBasicMaterial && m.map) {
            textures.add(m.map);
            m.map.anisotropy = anisotropy;
          }
        }
      }
    });

    if (meshCount === 0) {
      errors.push('GLB scene contains 0 meshes.');
    }
    if (missingTextures > 0) {
      errors.push(`${missingTextures} materials missing expected embedded textures.`);
    }
    if (colliders.staticBoxes.length === 0) {
      errors.push('Collision dataset contains 0 static boxes.');
    }

    const validation: MapValidationReport = {
      valid: errors.length === 0 && meshCount > 0,
      meshCount,
      materialCount: materials.size,
      textureCount: textures.size,
      missingTextures,
      colliderCount: colliders.staticBoxes.length + colliders.elevatedPlatforms.length,
      navNodeCount: navmesh.nodes.length,
      loadTimeMs: Math.round(performance.now() - t0),
      errors,
    };

    if (!validation.valid) {
      throw new Error(`Map validation failed for ${mapId}: ${errors.join(' ')}`);
    }

    opts.onProgress?.({ percent: 100, stage: 'Map ready', bytesLoaded: glbBuffer.byteLength, bytesTotal: glbBuffer.byteLength });

    const updateQuality = (newAnisotropyCap: number, newEnvScale: number) => {
      textures.forEach((t) => {
        t.anisotropy = newAnisotropyCap;
        t.needsUpdate = true;
      });
      materials.forEach((m) => {
        if (m instanceof THREE.MeshStandardMaterial) {
          const baseEnv = baseEnvByMat.get(m) ?? 0.8;
          m.envMapIntensity = baseEnv * newEnvScale;
        }
      });
    };

    const dispose = () => {
      root.removeFromParent();
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
      textures.forEach((t) => t.dispose());
      geometries.clear();
      materials.clear();
      textures.clear();
    };

    return {
      mapId,
      root,
      config,
      metadata,
      colliders,
      navmesh,
      validation,
      updateQuality,
      dispose,
    };
  }

  private async fetchJson<T>(url: string, signal?: AbortSignal): Promise<T> {
    const res = await fetch(url, { signal });
    if (!res.ok) {
      throw new Error(`Failed to fetch ${url} (HTTP ${res.status})`);
    }
    return (await res.json()) as T;
  }

  private async fetchBinaryWithProgress(
    url: string,
    expectedBytes: number,
    signal: AbortSignal | undefined,
    onProgress: (loaded: number, total: number) => void
  ): Promise<ArrayBuffer> {
    const res = await fetch(url, { signal });
    if (!res.ok) {
      throw new Error(`Failed to download map asset ${url} (HTTP ${res.status})`);
    }
    const headerLen = Number(res.headers.get('content-length') || 0);
    const total = headerLen > 0 ? headerLen : Math.max(1, expectedBytes);

    if (!res.body) {
      const buf = await res.arrayBuffer();
      onProgress(buf.byteLength, buf.byteLength);
      return buf;
    }

    const reader = res.body.getReader();
    const chunks: Uint8Array[] = [];
    let loaded = 0;

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if (value) {
        chunks.push(value);
        loaded += value.byteLength;
        onProgress(loaded, total);
      }
    }

    const combined = new Uint8Array(loaded);
    let offset = 0;
    for (const chunk of chunks) {
      combined.set(chunk, offset);
      offset += chunk.byteLength;
    }
    return combined.buffer;
  }
}
