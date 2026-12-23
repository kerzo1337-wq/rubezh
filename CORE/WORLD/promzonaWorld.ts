import * as THREE from 'three';
import { MaterialLibrary, MATERIAL_REGISTRY } from '../ASSET_MANAGER/materialRegistry';
import { ProceduralSignage } from '../ASSET_MANAGER/proceduralAssets';
import { createRendererBundle, type RendererHandle } from '../RENDERER/createRenderer';
import { CameraController, type CameraMode } from '../CAMERA/cameraController';
import { QUALITY_PRESETS, type QualityPresetId } from '../CONFIG/renderConfig';
import { type CameraPresetId } from '../../ENVIRONMENTS/PROMZONA/CONFIG/districtLayout';
import { createLightingSystem, type LightingPresetId, type LightingSystemHandle } from '../../ENVIRONMENTS/PROMZONA/LIGHTING/lightingSystem';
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

export interface SceneTelemetry {
  fps: number;
  drawCalls: number;
  triangles: number;
  texturesLoaded: number;
  texturesTotal: number;
  cameraPos: [number, number, number];
  isSoftwareGl: boolean;
}

export interface PromzonaWorldCallbacks {
  onLoadProgress?: (loaded: number, total: number, lastLabel: string) => void;
  onTelemetry?: (stats: SceneTelemetry) => void;
  onReady?: () => void;
  onContextLost?: () => void;
  onContextRestored?: () => void;
}

export class PromzonaWorld {
  private handle: RendererHandle;
  private lighting: LightingSystemHandle;
  private mats: MaterialLibrary;
  private signage: ProceduralSignage;
  private cameraCtrl: CameraController;
  private callbacks: PromzonaWorldCallbacks;

  private qualityPreset: QualityPresetId = 'high';
  private lightingPreset: LightingPresetId = 'afternoon';

  // Loop management
  private frameId = 0;
  private preloadTimerId = 0;
  private disposed = false;
  private firstFrameDone = false;
  private lastTime = 0;
  private telemetryTimer = 0;
  private framesSinceSample = 0;
  private fpsAccumTime = 0;
  private currentFps = 60;
  private resizeObserver: ResizeObserver;
  private contextLostHandler: (e: Event) => void;
  private contextRestoredHandler: () => void;

  constructor(container: HTMLElement, callbacks: PromzonaWorldCallbacks = {}) {
    this.callbacks = callbacks;
    this.handle = createRendererBundle(container, this.qualityPreset);

    this.contextLostHandler = (e: Event) => {
      e.preventDefault();
      this.callbacks.onContextLost?.();
    };
    this.contextRestoredHandler = () => {
      this.callbacks.onContextRestored?.();
    };
    this.handle.renderer.domElement.addEventListener('webglcontextlost', this.contextLostHandler);
    this.handle.renderer.domElement.addEventListener('webglcontextrestored', this.contextRestoredHandler);

    const initPreset = QUALITY_PRESETS[this.qualityPreset];
    const effectiveAniso = Math.min(this.handle.maxAnisotropy, initPreset.anisotropyCap);
    this.mats = new MaterialLibrary(
      effectiveAniso,
      initPreset.envMapIntensity,
      callbacks.onLoadProgress,
      this.handle.isSoftwareGl ? 512 : 1024
    );
    this.signage = new ProceduralSignage();
    this.lighting = createLightingSystem(
      this.handle.scene,
      this.handle.renderer,
      this.handle.isSoftwareGl,
      initPreset.shadowMapSize
    );

    // Build all interconnected 5x-expanded PROMZONA sectors (10x architectural volume, non-working/abandoned)
    this.handle.scene.add(buildTerrainAndRoads(this.mats, this.signage));
    const factory = buildFactoryHall04(this.mats, this.signage);
    this.handle.scene.add(factory.group);
    this.handle.scene.add(buildWarehouseComplex(this.mats, this.signage, this.lighting));
    this.handle.scene.add(buildGarageDistrict(this.mats, this.signage));
    this.handle.scene.add(buildSecurityAndPerimeter(this.mats, this.signage, this.lighting));
    this.handle.scene.add(buildRailFreightYard(this.mats, this.signage));
    this.handle.scene.add(buildEastIndustrialZone(this.mats, this.signage));
    this.handle.scene.add(buildFuelStation(this.mats, this.signage, this.lighting));
    this.handle.scene.add(buildDeadRailStation(this.mats, this.signage));
    this.handle.scene.add(buildWestIndustrialZone(this.mats, this.signage));
    this.handle.scene.add(buildEastAndSouthZones(this.mats, this.signage));
    this.handle.scene.add(buildConnectingPassages(this.mats, this.signage));
    this.handle.scene.add(buildEnvironmentalProps(this.mats, this.signage, this.lighting).group);
    this.handle.scene.add(buildAbandonedOvergrowth(this.mats));

    // Apply initial lighting & camera immediately (no synchronous full-scene shader compile stall)
    this.lighting.applyPreset(this.lightingPreset, initPreset.fogScale);
    this.cameraCtrl = new CameraController(this.handle.camera, this.handle.renderer.domElement, this.handle.isSoftwareGl);

    // Preload any remaining unreferenced textures shortly after first frame paints
    this.preloadTimerId = window.setTimeout(() => {
      if (!this.disposed) this.mats.preloadAll();
    }, 150);

    // Responsive container resize observer
    this.resizeObserver = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (!entry) return;
      this.handle.resize(entry.contentRect.width, entry.contentRect.height);
    });
    this.resizeObserver.observe(container);

    // Render first frame immediately on next RAF so map appears right away
    this.lastTime = performance.now();
    this.frameId = requestAnimationFrame(() => this.tick());
  }

  private afterDraw(cb: () => void): void {
    const gl = this.handle.renderer.getContext() as WebGL2RenderingContext;
    if (!gl || typeof gl.fenceSync !== 'function') {
      this.frameId = window.setTimeout(cb, 80);
      return;
    }
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) {
        if (sync) gl.deleteSync(sync);
        return;
      }
      const state = sync ? gl.getSyncParameter(sync, gl.SYNC_STATUS) : gl.SIGNALED;
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 8);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 8);
  }

  private scheduleNextFrame(): void {
    if (this.disposed) return;
    if (this.handle.isSoftwareGl) {
      this.afterDraw(() => this.tick());
    } else {
      this.frameId = requestAnimationFrame(() => this.tick());
    }
  }

  private tick(): void {
    if (this.disposed) return;
    const now = performance.now();
    const dt = Math.min((now - this.lastTime) / 1000, 0.1);
    this.lastTime = now;

    this.cameraCtrl.update(dt);
    this.handle.renderer.render(this.handle.scene, this.handle.camera);

    if (!this.firstFrameDone) {
      this.firstFrameDone = true;
      this.callbacks.onReady?.();
    }

    // Periodic lightweight telemetry callback (every 0.6s)
    this.framesSinceSample += 1;
    this.fpsAccumTime += dt;
    this.telemetryTimer += dt;
    if (this.telemetryTimer >= 0.6) {
      if (this.fpsAccumTime > 0) {
        this.currentFps = Math.round(this.framesSinceSample / this.fpsAccumTime);
      }
      this.framesSinceSample = 0;
      this.fpsAccumTime = 0;
      this.telemetryTimer = 0;
      this.callbacks.onTelemetry?.({
        fps: this.currentFps,
        drawCalls: this.handle.renderer.info.render.calls,
        triangles: this.handle.renderer.info.render.triangles,
        texturesLoaded: this.mats.getLoadedCount(),
        texturesTotal: MATERIAL_REGISTRY.length,
        cameraPos: this.cameraCtrl.getPosition(),
        isSoftwareGl: this.handle.isSoftwareGl,
      });
    }

    this.scheduleNextFrame();
  }

  public setCameraPreset(id: CameraPresetId): void {
    this.cameraCtrl.goToPreset(id, false);
  }

  public setCameraMode(mode: CameraMode): void {
    this.cameraCtrl.setMode(mode);
  }

  public setLightingPreset(id: LightingPresetId): void {
    this.lightingPreset = id;
    const p = QUALITY_PRESETS[this.qualityPreset];
    this.lighting.applyPreset(id, p.fogScale);
  }

  public setQualityPreset(id: QualityPresetId): void {
    this.qualityPreset = id;
    const p = QUALITY_PRESETS[id];
    this.handle.applyQualityPreset(id, this.lighting.sunLight);
    this.mats.updateQuality(this.handle.maxAnisotropy, p.anisotropyCap, p.envMapIntensity);
    this.lighting.applyPreset(this.lightingPreset, p.fogScale);
  }

  public dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    window.clearTimeout(this.frameId);
    window.clearTimeout(this.preloadTimerId);
    this.resizeObserver.disconnect();
    this.handle.renderer.domElement.removeEventListener('webglcontextlost', this.contextLostHandler);
    this.handle.renderer.domElement.removeEventListener('webglcontextrestored', this.contextRestoredHandler);
    this.cameraCtrl.dispose();
    this.lighting.dispose();
    this.signage.dispose();
    this.mats.dispose();
    this.handle.dispose();
  }
}
