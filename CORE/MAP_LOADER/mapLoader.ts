import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MaterialLibrary } from '../ASSET_MANAGER/materialRegistry';
import { ProceduralSignage } from '../ASSET_MANAGER/proceduralAssets';
import { DISTRICT_BOUNDS, WALK_COLLIDERS, type CameraPreset, type ColliderBox } from '../../ENVIRONMENTS/PROMZONA/CONFIG/districtLayout';
import { buildTerrainAndRoads } from '../../ENVIRONMENTS/PROMZONA/BUILDINGS/terrainAndRoads';
import { buildFactoryHall04 } from '../../ENVIRONMENTS/PROMZONA/BUILDINGS/factoryHall04';
import { buildWarehouseComplex } from '../../ENVIRONMENTS/PROMZONA/BUILDINGS/warehouseComplex';
import { buildGarageDistrict } from '../../ENVIRONMENTS/PROMZONA/BUILDINGS/garageDistrict';
import { buildSecurityAndPerimeter } from '../../ENVIRONMENTS/PROMZONA/BUILDINGS/securityAndPerimeter';
import { buildRailFreightYard } from '../../ENVIRONMENTS/PROMZONA/BUILDINGS/railFreightYard';
import { buildEastIndustrialZone } from '../../ENVIRONMENTS/PROMZONA/BUILDINGS/eastIndustrialZone';
import { buildFuelStation } from '../../ENVIRONMENTS/PROMZONA/BUILDINGS/fuelStation';
import { buildDeadRailStation } from '../../ENVIRONMENTS/PROMZONA/BUILDINGS/deadRailStation';
import { buildWestIndustrialZone } from '../../ENVIRONMENTS/PROMZONA/BUILDINGS/westIndustrialZone';
import { buildEastAndSouthZones } from '../../ENVIRONMENTS/PROMZONA/BUILDINGS/eastAndSouthZones';
import { buildConnectingPassages } from '../../ENVIRONMENTS/PROMZONA/INTERIORS/connectingPassages';
import { buildEnvironmentalProps } from '../../ENVIRONMENTS/PROMZONA/PROPS/environmentalProps';
import { buildAbandonedOvergrowth } from '../../ENVIRONMENTS/PROMZONA/PROPS/abandonedOvergrowth';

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

    const [configRaw, metadata] = await Promise.all([
      this.fetchJson<PromzonaMapConfig>(`${baseDir}/map.config.json`, opts.signal).catch(() => null),
      this.fetchJson<PromzonaMapMetadata>(`${baseDir}/metadata.json`, opts.signal).catch(() => null),
    ]);

    const config: PromzonaMapConfig = configRaw ?? this.getFallbackConfig(mapId);

    const anisotropy = opts.anisotropyCap ?? 8;
    const envScale = opts.envIntensityScale ?? 0.9;

    // Fast procedural fallback when packaged GLB / metadata / sidecar JSON files are missing on disk
    const hasSidecars = Boolean(metadata);
    const [collidersRes, navmeshRes] = hasSidecars
      ? await Promise.all([
          this.fetchJson<PromzonaCollidersData>(config.collidersPath, opts.signal).catch(() => null),
          this.fetchJson<PromzonaNavmeshData>(config.navmeshPath, opts.signal).catch(() => null),
        ])
      : [null, null];

    if (!metadata || !collidersRes || !navmeshRes) {
      return this.buildProceduralPromzonaBundle(mapId, config, anisotropy, envScale, t0, opts.onProgress);
    }

    const colliders = collidersRes;
    const navmesh = navmeshRes;

    opts.onProgress?.({ percent: 25, stage: 'Downloading Promzona GLB geometry...', bytesLoaded: 0, bytesTotal: metadata.fileSizeBytes });

    let glbBuffer: ArrayBuffer;
    try {
      glbBuffer = await this.fetchBinaryWithProgress(config.glbPath, metadata.fileSizeBytes, opts.signal, (loaded, total) => {
        const pct = 25 + Math.round((loaded / Math.max(1, total)) * 55);
        opts.onProgress?.({
          percent: Math.min(80, pct),
          stage: `Streaming Promzona GLB (${(loaded / (1024 * 1024)).toFixed(1)} / ${(total / (1024 * 1024)).toFixed(1)} MB)`,
          bytesLoaded: loaded,
          bytesTotal: total,
        });
      });
      // Reject SPA HTML fallback responses before passing to GLTFLoader
      if (glbBuffer.byteLength < 12) throw new Error('GLB payload too small.');
      const magic = new TextDecoder().decode(new Uint8Array(glbBuffer, 0, 4));
      if (magic !== 'glTF') throw new Error('Invalid GLB header.');
    } catch {
      return this.buildProceduralPromzonaBundle(mapId, config, anisotropy, envScale, t0, opts.onProgress);
    }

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

  private buildProceduralPromzonaBundle(
    mapId: string,
    config: PromzonaMapConfig,
    anisotropy: number,
    envScale: number,
    t0: number,
    onProgress?: (progress: MapLoadProgress) => void
  ): LoadedMapBundle {
    onProgress?.({ percent: 35, stage: 'Building Promzona district geometry...', bytesLoaded: 0, bytesTotal: 0 });

    const mats = new MaterialLibrary(anisotropy, envScale, undefined, 512);
    const signage = new ProceduralSignage();
    const dummyLighting = {
      registerLamp: () => {},
      registerInteriorLamp: () => {},
      registerYardLamp: () => {},
    } as unknown as Parameters<typeof buildWarehouseComplex>[2];

    const root = new THREE.Group();
    root.name = `LOADED_${mapId}`;
    root.add(buildTerrainAndRoads(mats, signage));
    root.add(buildFactoryHall04(mats, signage).group);
    root.add(buildWarehouseComplex(mats, signage, dummyLighting));
    root.add(buildGarageDistrict(mats, signage));
    root.add(buildSecurityAndPerimeter(mats, signage, dummyLighting));
    root.add(buildRailFreightYard(mats, signage));
    root.add(buildEastIndustrialZone(mats, signage));
    root.add(buildFuelStation(mats, signage, dummyLighting));
    root.add(buildDeadRailStation(mats, signage));
    root.add(buildWestIndustrialZone(mats, signage));
    root.add(buildEastAndSouthZones(mats, signage));
    root.add(buildConnectingPassages(mats, signage));
    root.add(buildEnvironmentalProps(mats, signage, dummyLighting).group);
    root.add(buildAbandonedOvergrowth(mats));

    const materials = new Set<THREE.Material>();
    const textures = new Set<THREE.Texture>();
    const geometries = new Set<THREE.BufferGeometry>();
    const baseEnvByMat = new Map<THREE.Material, number>();
    let meshCount = 0;

    root.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        meshCount += 1;
        if (obj.geometry) geometries.add(obj.geometry);
        const n = obj.name.toLowerCase();
        const isGround = n.includes('terrain') || n.includes('asphalt') || n.includes('road') || n.includes('floor') || n.includes('puddle');
        obj.castShadow = !isGround;
        obj.receiveShadow = true;
        const ms = Array.isArray(obj.material) ? obj.material : [obj.material];
        for (const m of ms) {
          if (!m) continue;
          materials.add(m);
          if (m instanceof THREE.MeshStandardMaterial) {
            if (!baseEnvByMat.has(m)) baseEnvByMat.set(m, m.envMapIntensity ?? 0.8);
            m.envMapIntensity = (baseEnvByMat.get(m) ?? 0.8) * envScale;
            // Strip bumpMap/roughnessMap for lean crisp mobile performance
            if (m.bumpMap) m.bumpMap = null;
            if (m.roughnessMap) m.roughnessMap = null;
            if (m.map) {
              textures.add(m.map);
              m.map.anisotropy = anisotropy;
            }
          }
        }
      }
    });

    const colliders: PromzonaCollidersData = {
      version: '2.0.0',
      mapId,
      bounds: config.bounds ?? DISTRICT_BOUNDS,
      playerRadius: 0.42,
      playerEyeHeight: 1.72,
      crouchEyeHeight: 1.08,
      stepHeight: 0.46,
      staticBoxes: WALK_COLLIDERS.map((b, i) => ({
        id: `col_${String(i + 1).padStart(3, '0')}`,
        ...b,
        minY: 0,
        maxY: 22,
      })),
      elevatedPlatforms: [],
      ramps: [],
      surfaceZones: [],
    };

    const navmesh: PromzonaNavmeshData = {
      version: '2.0.0',
      mapId,
      nodes: [
        { id: 'n_gate', pos: [0, 0, 120], zone: 'gate' },
        { id: 'n_ave', pos: [0, 0, 62], zone: 'avenue' },
        { id: 'n_plaza', pos: [0, 0, 20], zone: 'plaza' },
        { id: 'n_b2', pos: [20, 0, -10], zone: 'warehouse_b2' },
        { id: 'n_turb', pos: [-110, 0, -10], zone: 'turbine' },
        { id: 'n_rail', pos: [-10, 0, -76], zone: 'station' },
      ],
      edges: [
        ['n_gate', 'n_ave'],
        ['n_ave', 'n_plaza'],
        ['n_plaza', 'n_b2'],
        ['n_plaza', 'n_turb'],
        ['n_plaza', 'n_rail'],
      ],
    };

    const metadata: PromzonaMapMetadata = {
      id: mapId,
      name: config.displayName,
      stage: '04',
      version: '2.0.0',
      sourceEnvironment: 'ENVIRONMENTS/PROMZONA',
      exportedAt: new Date().toISOString(),
      fileSizeBytes: 0,
      meshCount,
      instancedMeshCount: 0,
      approximateTriangles: 0,
      embeddedTextureCount: textures.size,
      validatedRoundTripMeshes: meshCount,
    };

    onProgress?.({ percent: 100, stage: 'Map ready', bytesLoaded: 0, bytesTotal: 0 });

    return {
      mapId,
      root,
      config,
      metadata,
      colliders,
      navmesh,
      validation: {
        valid: meshCount > 0,
        meshCount,
        materialCount: materials.size,
        textureCount: textures.size,
        missingTextures: 0,
        colliderCount: colliders.staticBoxes.length,
        navNodeCount: navmesh.nodes.length,
        loadTimeMs: Math.round(performance.now() - t0),
        errors: [],
      },
      updateQuality: (newAnisotropyCap: number, newEnvScale: number) => {
        textures.forEach((t) => {
          t.anisotropy = newAnisotropyCap;
          t.needsUpdate = true;
        });
        materials.forEach((m) => {
          if (m instanceof THREE.MeshStandardMaterial) {
            m.envMapIntensity = (baseEnvByMat.get(m) ?? 0.8) * newEnvScale;
          }
        });
      },
      dispose: () => {
        root.removeFromParent();
        geometries.forEach((g) => g.dispose());
        materials.forEach((m) => m.dispose());
        textures.forEach((t) => t.dispose());
        mats.dispose();
        signage.dispose();
        geometries.clear();
        materials.clear();
        textures.clear();
      },
    };
  }

  private getFallbackConfig(mapId: string): PromzonaMapConfig {
    return {
      mapId,
      displayName: 'Promzona Industrial District',
      glbPath: '/MAPS/MAP_PROMZONA/promzona.glb',
      collidersPath: '/MAPS/MAP_PROMZONA/collision/promzona.colliders.json',
      navmeshPath: '/MAPS/MAP_PROMZONA/navigation/promzona.navmesh.json',
      bounds: { ...DISTRICT_BOUNDS },
      spawns: [
        { id: 'south_gate', label: 'South Gate', position: [0.4, 0, 128.5], yaw: 0.08 },
        { id: 'central_plaza', label: 'Central Plaza', position: [4.0, 0, 24.0], yaw: 1.1 },
        { id: 'dead_station', label: 'Dead Station', position: [-36.0, 0, -68.0], yaw: -0.2 },
      ],
      cameraPresets: [],
      lamps: [
        { kind: 'interior', type: 'point', color: 16765830, baseIntensity: 1.6, distance: 18, decay: 1.8, position: [22.0, 6.2, -10.0] },
        { kind: 'interior', type: 'point', color: 16762210, baseIntensity: 1.4, distance: 22, decay: 1.8, position: [-114.0, 7.5, -10.0] },
        { kind: 'yard', type: 'point', color: 16764784, baseIntensity: 1.3, distance: 20, decay: 2.0, position: [4.0, 5.2, 120.0] },
      ],
      interactables: [
        { id: 'doc_quarantine_manifest', kind: 'document', title: 'Freight Manifest', subtitle: 'Sever Quarantine Gatehouse', prompt: 'Take Manifest', position: [4.2, 1.05, 118.2], logTitle: 'Manifest #04-B', logBody: 'Inbound sealed freight redirected to Depot B-2 prior to Sector KPP lockdown.' },
        { id: 'pickup_radio_gate', kind: 'pickup', title: 'R-168 Field Radio', subtitle: 'Encrypted Gatehouse Transceiver', prompt: 'Collect Radio', position: [5.6, 1.05, 120.0], equipmentId: 'eq_radio' },
        { id: 'pickup_trainer_carbine', kind: 'equipment_case', title: 'Armory Rack B-2', subtitle: 'Warehouse B-2 Weapons Station', prompt: 'Inspect Armory', position: [27.5, 1.1, -16.8], equipmentId: 'eq_rifle' },
        { id: 'switch_depot_breakers', kind: 'switch', title: 'Emergency Breaker B-2', subtitle: '36V Auxiliary Bus Power', prompt: 'Flip Breaker', position: [13.2, 1.4, -15.5], target: 'aux_power' },
        { id: 'term_dispatcher_console', kind: 'terminal', title: 'Dispatcher Console', subtitle: 'B-2 Ceramic Annex Telemetry', prompt: 'Extract Log', position: [30.8, 1.15, -4.5], logTitle: 'Sever Telemetry Log', logBody: 'Sub-relay offline after Turbine Hall surge. Manual cycle required at west bay.' },
        { id: 'switch_turbine_relay', kind: 'switch', title: 'West Turbine Sub-Relay', subtitle: 'Sector Grid Switch', prompt: 'Activate Relay', position: [-124.0, 1.4, -10.5], target: 'turbine_relay' },
        { id: 'crate_depot_crates', kind: 'crate', title: 'Sever Logistics Crate', subtitle: 'Warehouse B-2 Storage Bay', prompt: 'Open Crate', position: [21.5, 0.75, -18.5], equipmentId: 'eq_medkit' },
        { id: 'doc_rail_dispatch', kind: 'document', title: 'Station Master Timetable', subtitle: 'Dead Station Platform', prompt: 'Take Timetable', position: [-8.0, 1.1, -98.5], logTitle: 'Final Dispatch Order', logBody: 'Consist 14-K halted at North Siding.' },
        { id: 'pickup_scanner_depot', kind: 'pickup', title: 'DP-7 Env Scanner', subtitle: 'Diagnostic Dosimeter', prompt: 'Collect Scanner', position: [24.2, 1.0, -7.8], equipmentId: 'eq_scanner' },
      ],
    };
  }

  private async fetchJson<T>(url: string, signal?: AbortSignal): Promise<T> {
    const res = await fetch(url, { signal });
    if (!res.ok) {
      throw new Error(`Failed to fetch ${url} (HTTP ${res.status})`);
    }
    const ct = (res.headers.get('content-type') || '').toLowerCase();
    if (!ct.includes('json')) {
      throw new Error(`Expected JSON at ${url}, got ${ct || 'unknown'}`);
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
