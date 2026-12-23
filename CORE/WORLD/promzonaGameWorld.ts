import * as THREE from 'three';
import { createRendererBundle, type RendererHandle } from '../RENDERER/createRenderer';
import { MapLoader, type LoadedMapBundle, type MapLoadProgress } from '../MAP_LOADER/mapLoader';
import { createInitialGameplayState, type GameplaySnapshot } from '../GAMEPLAY/gameState';
import { PlayerMovementController } from '../GAMEPLAY/playerMovement';
import { InteractionSystem } from '../GAMEPLAY/interactionSystem';
import { SpatialAudioEngine } from '../AUDIO/spatialAudio';
import { UnifiedInputManager } from '../INPUT/inputManager';
import { getEquipmentDefinition, type EquipmentId } from '../../EQUIPMENT/equipmentRegistry';
import { getWeaponHandling, type FireMode } from '../../EQUIPMENT/weaponHandling';
import { loadCharacterProfileById } from '../../CHARACTERS/MULTIPLAYER/characterRegistry';
import { FirstPersonViewmodel } from '../../CHARACTERS/PLAYER/VIEWMODEL/firstPersonViewmodel';
import { WeatherController, type WeatherProfileId } from '../WEATHER/weatherSystem';
import { VfxAndPostSystem } from '../VFX/vfxSystem';
import { EnemyManager, type BossHudInfo } from '../AI/enemyController';
import { MissionManager, type MissionRuntimeSnapshot } from '../CAMPAIGN/missionManager';
import { type GameSettings, createDefaultSettings } from '../CONFIG/settingsConfig';
import type { MissionCheckpointSave } from '../SAVE/saveSystem';
import { computePlayerStealth } from '../STEALTH/stealthSystem';
import { buildPromzonaTacticalOverhaul, type TacticalOverhaulResult } from '../../ENVIRONMENTS/PROMZONA/STAGE04/promzonaTacticalOverhaul';

export type WorldRunMode = 'menu' | 'playing' | 'paused' | 'ended';

export interface HudCombatFeedback {
  hitmarkerAt: number;
  headshotHit: boolean;
  damageFlashAt: number;
  scannerReadout: string | null;
  toastMessage: string | null;
  toastAt: number;
  fireMode: FireMode;
  stealthVisibility: number;
  stealthConcealment: 'hidden' | 'low' | 'exposed';
  maxAwareness: number;
  isSpotted: boolean;
  detectionAngleRad: number;
  activeBoss: BossHudInfo | null;
}

export interface PromzonaGameWorldCallbacks {
  onMapProgress?: (progress: MapLoadProgress) => void;
  onMapError?: (message: string) => void;
  onReady?: () => void;
  onStateChange?: (snapshot: GameplaySnapshot) => void;
  onMissionChange?: (mission: MissionRuntimeSnapshot) => void;
  onCombatFeedback?: (feedback: HudCombatFeedback) => void;
  onCheckpointSave?: (checkpoint: MissionCheckpointSave) => void;
  onMissionComplete?: (mission: MissionRuntimeSnapshot) => void;
  onGameOver?: (mission: MissionRuntimeSnapshot) => void;
  onPauseRequested?: () => void;
  onContextLost?: () => void;
  onContextRestored?: () => void;
}

const _raycaster = new THREE.Raycaster();
const _camDir = new THREE.Vector3();
const _muzzlePos = new THREE.Vector3();
const _hitImpact = new THREE.Vector3();
const _cameraRight = new THREE.Vector3();
const _eyeOffset = new THREE.Vector3();
const _distractPos = new THREE.Vector3();
const _hitNormal = new THREE.Vector3();
const _camEuler = new THREE.Euler(0, 0, 0, 'YXZ');

export class PromzonaGameWorld {
  public readonly handle: RendererHandle;
  public readonly weather: WeatherController;
  public readonly vfx: VfxAndPostSystem;
  public readonly mapLoader: MapLoader;
  public readonly audio: SpatialAudioEngine;
  public readonly input: UnifiedInputManager;
  public readonly enemies: EnemyManager;
  public readonly missions: MissionManager;

  public mapBundle: LoadedMapBundle | null = null;
  public tacticalOverhaul: TacticalOverhaulResult | null = null;
  public movement: PlayerMovementController | null = null;
  public interactions: InteractionSystem | null = null;
  public viewmodel: FirstPersonViewmodel | null = null;

  private callbacks: PromzonaGameWorldCallbacks;
  private settings: GameSettings = createDefaultSettings();
  private state: GameplaySnapshot = createInitialGameplayState();
  private abortController: AbortController | null = null;
  private mode: WorldRunMode = 'menu';

  private cullMeshes: Array<{ obj: THREE.Object3D; center: THREE.Vector3 }> = [];
  private fireCooldownTimer = 0;
  private reloadTimer = 0;
  private firingHeld = false;
  private distractCooldown = 0;
  private burstShotIndex = 0;
  private fireModes: Record<string, FireMode> = { eq_kr74: 'auto', eq_pm9: 'semi' };
  private damageRecoilPitch = 0;
  private shotRecoilPitch = 0;
  private shotRecoilYaw = 0;
  private menuDriftPhase = 0;
  private prevWasSpotted = false;
  private prevWasSuspicious = false;

  private feedback: HudCombatFeedback = {
    hitmarkerAt: 0,
    headshotHit: false,
    damageFlashAt: 0,
    scannerReadout: null,
    toastMessage: null,
    toastAt: 0,
    fireMode: 'auto',
    stealthVisibility: 0.7,
    stealthConcealment: 'exposed',
    maxAwareness: 0,
    isSpotted: false,
    detectionAngleRad: 0,
    activeBoss: null,
  };

  private frameId = 0;
  private disposed = false;
  private lastTickMs = 0;
  private lastRenderMs = 0;
  private stateEmitTimer = 0;
  private cullTimer = 0;

  private resizeObserver: ResizeObserver;
  private contextLostHandler: (e: Event) => void;
  private contextRestoredHandler: () => void;

  constructor(container: HTMLElement, initialSettings: GameSettings, callbacks: PromzonaGameWorldCallbacks = {}) {
    this.callbacks = callbacks;
    this.settings = initialSettings;

    this.handle = createRendererBundle(container, initialSettings.graphics.overallQuality);
    this.handle.scene.add(this.handle.camera);

    this.contextLostHandler = (e: Event) => {
      e.preventDefault();
      this.callbacks.onContextLost?.();
    };
    this.contextRestoredHandler = () => {
      this.callbacks.onContextRestored?.();
    };
    this.handle.renderer.domElement.addEventListener('webglcontextlost', this.contextLostHandler);
    this.handle.renderer.domElement.addEventListener('webglcontextrestored', this.contextRestoredHandler);

    this.weather = new WeatherController(this.handle.scene, this.handle.renderer, this.handle.isSoftwareGl, 2048);
    this.vfx = new VfxAndPostSystem(this.handle.renderer, this.handle.scene, this.handle.camera, this.handle.isSoftwareGl);
    this.mapLoader = new MapLoader();
    this.audio = new SpatialAudioEngine();
    this.enemies = new EnemyManager();
    this.handle.scene.add(this.enemies.group);
    this.missions = new MissionManager();

    this.input = new UnifiedInputManager(this.handle.renderer.domElement, {
      onInteract: () => this.triggerInteract(),
      onInspect: () => this.triggerEquipmentInspect(),
      onReloadCycle: () => this.triggerReload(),
      onFireModeToggle: () => this.toggleFireMode(),
      onDistract: () => this.throwDistraction(),
      onSelectSlot: (idx) => this.selectEquipmentByIndex(idx),
      onFirePressed: (held) => this.setFiringHeld(held),
      onAimChange: (aiming) => this.setAiming(aiming),
      onPause: () => this.callbacks.onPauseRequested?.(),
      onPointerLockChange: (locked) => {
        this.state.camera.pointerLocked = locked;
        this.emitState();
      },
    });

    this.applySettings(initialSettings);

    this.resizeObserver = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (!entry) return;
      this.handle.resize(entry.contentRect.width, entry.contentRect.height);
      this.vfx.resize(entry.contentRect.width, entry.contentRect.height);
    });
    this.resizeObserver.observe(container);

    this.lastTickMs = performance.now();
    this.lastRenderMs = this.lastTickMs;
    this.frameId = requestAnimationFrame((now) => this.tick(now));

    void this.initWorldResources();
  }

  private async initWorldResources(): Promise<void> {
    await this.loadCharacterById(this.state.player.characterId);
    await this.loadMapAsset('MAP_PROMZONA');
  }

  public async loadMapAsset(mapId = 'MAP_PROMZONA'): Promise<void> {
    this.abortController?.abort();
    const ctrl = new AbortController();
    this.abortController = ctrl;

    try {
      const texAniso = this.settings.graphics.textureQuality === 'high' ? 8 : this.settings.graphics.textureQuality === 'medium' ? 4 : 1;
      const envScale = this.settings.graphics.lightingQuality === 'low' ? 0.65 : 0.95;

      const bundle = await this.mapLoader.loadMap(mapId, {
        anisotropyCap: Math.min(this.handle.maxAnisotropy, texAniso),
        envIntensityScale: envScale,
        signal: ctrl.signal,
        onProgress: (p) => this.callbacks.onMapProgress?.(p),
      });

      if (this.disposed || ctrl.signal.aborted) {
        bundle.dispose();
        return;
      }

      this.interactions?.dispose();
      this.tacticalOverhaul?.dispose();
      this.weather.clearLamps();
      this.mapBundle?.dispose();

      this.mapBundle = bundle;
      this.handle.scene.add(bundle.root);

      // Stage 04 tactical density overhaul with exact shared colliders
      this.tacticalOverhaul = buildPromzonaTacticalOverhaul();
      this.handle.scene.add(this.tacticalOverhaul.group);

      this.indexCullableObjects(bundle.root);
      this.registerMapLamps(bundle);

      this.movement = new PlayerMovementController(bundle.colliders);
      for (const box of this.tacticalOverhaul.colliders) {
        this.movement.setDynamicCollider(box.id, box);
      }
      this.enemies.setColliders(bundle.colliders);
      this.enemies.setExtraColliders(this.tacticalOverhaul.colliders);

      this.interactions = new InteractionSystem(bundle.config.interactables);
      this.handle.scene.add(this.interactions.group);
      for (const dyn of this.interactions.getInitialDynamicColliders()) {
        this.movement.setDynamicCollider(dyn.id, dyn.box);
      }

      this.state.environment.mapReady = true;
      this.weather.applyCurrentToScene(this.state.interaction.auxiliaryPowerOn);
      this.emitState();
      this.callbacks.onReady?.();
    } catch (err) {
      if ((err as Error)?.name === 'AbortError' || this.disposed) return;
      const msg = err instanceof Error ? err.message : 'Failed to load MAP_PROMZONA asset.';
      this.callbacks.onMapError?.(msg);
    }
  }

  private indexCullableObjects(root: THREE.Object3D): void {
    this.cullMeshes = [];
    const box = new THREE.Box3();
    root.traverse((obj) => {
      if (obj instanceof THREE.Mesh && obj.geometry) {
        const name = obj.name.toLowerCase();
        if (name.includes('terrain') || name.includes('road') || name.includes('sky')) return;
        box.setFromObject(obj);
        const size = box.getSize(new THREE.Vector3());
        if (size.length() < 18) {
          this.cullMeshes.push({ obj, center: box.getCenter(new THREE.Vector3()) });
        }
      }
    });
  }

  private registerMapLamps(bundle: LoadedMapBundle): void {
    const emissiveMats = new Map<string, THREE.MeshStandardMaterial>();
    bundle.root.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        const ms = Array.isArray(obj.material) ? obj.material : [obj.material];
        for (const m of ms) {
          if (m instanceof THREE.MeshStandardMaterial && m.name) {
            emissiveMats.set(m.name, m);
          }
        }
      }
    });

    for (const lcfg of bundle.config.lamps) {
      const pt = new THREE.PointLight(lcfg.color, 0, lcfg.distance, lcfg.decay);
      pt.position.set(...lcfg.position);
      pt.castShadow = false;
      bundle.root.add(pt);
      const eMat = lcfg.emissiveMeshName ? emissiveMats.get(lcfg.emissiveMeshName) : undefined;
      this.weather.registerLamp({
        light: pt,
        baseIntensity: lcfg.baseIntensity,
        emissiveMat: eMat,
        baseEmissive: lcfg.kind === 'interior' ? 1.5 : 1.6,
        kind: lcfg.kind,
      });
    }
  }

  public async loadCharacterById(characterId: string): Promise<void> {
    const profile = await loadCharacterProfileById(characterId);
    if (this.disposed) return;

    if (!this.viewmodel) {
      this.viewmodel = new FirstPersonViewmodel(profile);
      this.viewmodel.root.visible = this.mode === 'playing';
      this.handle.camera.add(this.viewmodel.root);
    } else {
      this.viewmodel.applyProfile(profile);
    }

    this.viewmodel.setVisualRecoilScale(this.settings.gameplay.visualRecoilScale ?? 1.0);
    this.state.player.characterId = profile.id;
    this.state.player.callsign = profile.callsign;
    this.state.player.faction = profile.faction;
    this.viewmodel.setEquipment(this.state.equipment.equippedId);
    this.emitState();
  }

  public setMode(mode: WorldRunMode): void {
    this.mode = mode;
    const playing = mode === 'playing';
    this.input.setEnabled(playing);
    if (this.viewmodel) {
      this.viewmodel.root.visible = playing;
    }
    if (!playing) {
      this.firingHeld = false;
      this.state.equipment.aiming = false;
      this.viewmodel?.setAiming(false);
    } else {
      this.audio.unlock();
    }
    this.emitState();
  }

  public startMission(
    missionId: string,
    opts?: {
      checkpoint?: MissionCheckpointSave | null;
      overrideWeather?: WeatherProfileId;
    }
  ): void {
    if (!this.mapBundle || !this.movement) return;
    this.audio.unlock();

    const interactPosMap = new Map<string, [number, number, number]>();
    for (const ic of this.mapBundle.config.interactables) {
      interactPosMap.set(ic.id, ic.position);
    }

    const cp = opts?.checkpoint && opts.checkpoint.missionId === missionId ? opts.checkpoint : null;
    const def = this.missions.startMission(
      missionId,
      cp?.completedObjectives ?? [],
      cp?.discoveredIntel ?? [],
      interactPosMap
    );

    const spawnPos = cp?.playerPosition ?? def.spawnPosition;
    const spawnYaw = cp?.playerYaw ?? def.spawnYaw;

    this.movement.teleport(...spawnPos);
    this.state.camera.yaw = spawnYaw;
    this.state.camera.pitch = 0;
    this.state.movement.position = [...spawnPos];
    this.state.player.health = cp ? cp.playerHealth : 100;
    this.state.player.maxHealth = 100;
    this.state.player.lastDamageAt = 0;
    this.state.equipment.ammoInMag = { eq_kr74: 30, eq_pm9: 12 };
    this.state.equipment.reserveAmmo = { eq_kr74: 150, eq_pm9: 48 };
    this.state.equipment.medkitCharges = 2;
    this.state.equipment.aiming = false;
    this.state.equipment.reloading = false;
    this.state.interaction.activeLog = null;
    this.reloadTimer = 0;
    this.fireCooldownTimer = 0;
    this.shotRecoilPitch = 0;
    this.shotRecoilYaw = 0;
    this.damageRecoilPitch = 0;
    this.burstShotIndex = 0;
    this.prevWasSpotted = false;
    this.prevWasSuspicious = false;

    if (cp?.equippedId && cp.equippedId !== this.state.equipment.equippedId) {
      this.selectEquipment(cp.equippedId);
    } else {
      this.selectEquipment('eq_kr74');
    }

    const weatherId = opts?.overrideWeather ?? def.initialWeather;
    this.setWeather(weatherId, true);

    this.enemies.spawnSquad(def.enemies);
    this.syncPlayCameraImmediate();
    this.setMode('playing');
    this.showToast(this.settings.system.language === 'ru' ? def.titleRu : def.titleEn);
    this.emitState();
    this.emitMissionState();
  }

  private showToast(msg: string): void {
    this.feedback.toastMessage = msg;
    this.feedback.toastAt = performance.now();
    this.callbacks.onCombatFeedback?.({ ...this.feedback });
  }

  public setWeather(weatherId: WeatherProfileId, immediate = false): void {
    this.state.environment.weatherId = weatherId;
    this.weather.setWeather(weatherId, immediate, 5.0);
    this.emitState();
  }

  public applySettings(next: GameSettings): void {
    this.settings = next;
    this.state.environment.qualityPreset = next.graphics.overallQuality;

    this.handle.applyGraphicsSettings(next.graphics, this.weather.sunLight);
    this.weather.setShadowsEnabled(next.graphics.shadowQuality !== 'off');
    this.weather.setFogScale(next.graphics.viewDistance < 700 ? 1.15 : 1.0);
    this.vfx.applySettings(next.graphics);
    this.viewmodel?.setVisualRecoilScale(next.gameplay.visualRecoilScale ?? 1.0);

    const aniso = next.graphics.textureQuality === 'high' ? 8 : next.graphics.textureQuality === 'medium' ? 4 : 1;
    const envScale = next.graphics.lightingQuality === 'low' ? 0.65 : 0.95;
    this.mapBundle?.updateQuality(Math.min(this.handle.maxAnisotropy, aniso), envScale);

    this.input.settings = {
      mouseSensitivity: next.controls.mouseSensitivity,
      touchSensitivity: next.controls.touchSensitivity,
      invertY: next.controls.invertY,
      autoSprint: next.controls.autoSprint,
      bindings: { ...next.controls.bindings },
    };

    this.audio.setVolumes(next.audio);
    this.state.camera.fov = next.gameplay.fov;
  }

  public selectEquipment(id: EquipmentId): void {
    this.audio.unlock();
    if (!this.state.equipment.inventory.includes(id)) {
      this.state.equipment.inventory.push(id);
    }
    this.state.equipment.equippedId = id;
    this.state.equipment.reloading = false;
    this.reloadTimer = 0;
    this.burstShotIndex = 0;
    this.setAiming(false);
    this.viewmodel?.setEquipment(id);
    const prof = getWeaponHandling(id);
    this.feedback.fireMode = this.fireModes[id] ?? prof?.defaultMode ?? 'semi';
    this.audio.playSpatialEffect('equip');
    this.callbacks.onCombatFeedback?.({ ...this.feedback });
    this.emitState();
  }

  public selectEquipmentByIndex(idx: number): void {
    const id = this.state.equipment.inventory[idx];
    if (id) this.selectEquipment(id);
  }

  public toggleFireMode(): void {
    const eqId = this.state.equipment.equippedId;
    const prof = getWeaponHandling(eqId);
    if (!prof || prof.supportedModes.length < 2) return;
    const cur = this.fireModes[eqId] ?? prof.defaultMode;
    const next: FireMode = cur === 'auto' ? 'semi' : 'auto';
    this.fireModes[eqId] = next;
    this.feedback.fireMode = next;
    this.audio.playUiCue('click');
    this.showToast(next === 'auto' ? 'AUTO' : 'SEMI');
  }

  public throwDistraction(): void {
    if (this.mode !== 'playing' || !this.movement || this.distractCooldown > 0) return;
    this.distractCooldown = 3.5;
    this.audio.unlock();
    this.handle.camera.getWorldDirection(_camDir);
    _distractPos.copy(this.handle.camera.position).addScaledVector(_camDir, 14);
    _distractPos.y = Math.max(0.1, this.movement.position.y);
    this.audio.playDistractionClink();
    this.enemies.notifyDistraction(_distractPos, 22);
    this.viewmodel?.triggerAction('open_door', 0.45);
    this.showToast(this.settings.system.language === 'ru' ? 'Бросок болта (отвлечение)' : 'Bolt tossed (distraction)');
  }

  public setAiming(aiming: boolean): void {
    const def = getEquipmentDefinition(this.state.equipment.equippedId);
    const active = aiming && def.canFire && this.mode === 'playing';
    this.state.equipment.aiming = active;
    this.viewmodel?.setAiming(active);
    this.emitState();
  }

  public setFiringHeld(held: boolean): void {
    this.firingHeld = held;
    if (!held) this.burstShotIndex = 0;
    if (held && this.mode === 'playing') {
      this.tryUseOrFireEquipped();
    }
  }

  private tryUseOrFireEquipped(): void {
    if (this.mode !== 'playing' || this.fireCooldownTimer > 0 || this.reloadTimer > 0) return;
    const eqId = this.state.equipment.equippedId;
    const def = getEquipmentDefinition(eqId);
    const handling = getWeaponHandling(eqId);

    if (def.canFire && handling) {
      const mag = this.state.equipment.ammoInMag[eqId] ?? 0;
      if (mag <= 0) {
        this.audio.playDryFire();
        this.viewmodel?.triggerDryFire();
        this.fireCooldownTimer = 0.25;
        if ((this.state.equipment.reserveAmmo[eqId] ?? 0) > 0) {
          this.triggerReload();
        }
        return;
      }

      const recoilScale = this.settings.gameplay.visualRecoilScale ?? 1.0;
      const crouchMult = this.state.movement.isCrouching ? handling.crouchRecoilMult : 1.0;

      this.fireCooldownTimer = handling.fireIntervalSec;
      this.state.equipment.ammoInMag[eqId] = mag - 1;
      this.viewmodel?.triggerFire();

      const patternIdx = this.burstShotIndex % handling.recoilPatternYaw.length;
      const patternYaw = handling.recoilPatternYaw[patternIdx] ?? 0;
      this.burstShotIndex += 1;

      this.shotRecoilPitch = Math.min(
        handling.camRecoilMaxPitch * recoilScale,
        this.shotRecoilPitch + handling.camRecoilPitch * crouchMult * recoilScale
      );
      this.shotRecoilYaw += (patternYaw + (Math.random() - 0.5) * handling.camRecoilYawSpread) * crouchMult * recoilScale;

      this.viewmodel?.getMuzzleWorldPosition(_muzzlePos);
      if (!handling.suppressed) {
        this.vfx.spawnMuzzleFlash(_muzzlePos);
      }
      if (handling.ejectsBrass) {
        _cameraRight.set(Math.cos(this.state.camera.yaw), 0, -Math.sin(this.state.camera.yaw));
        this.vfx.spawnShellCasing(this.handle.camera.position.clone().addScaledVector(_cameraRight, 0.24).add(new THREE.Vector3(0, -0.14, 0)), _cameraRight);
      }
      this.audio.playWeaponFire(handling.suppressed ? 'sidearm' : 'carbine');

      if (this.movement) {
        this.enemies.notifyPlayerNoise(this.movement.position, handling.noiseRadius);
      }

      // Dynamic spread based on stance & ADS
      const baseSpread = this.state.equipment.aiming ? handling.adsSpread : handling.hipSpread;
      const spread = baseSpread * (this.state.movement.isMoving ? handling.moveSpreadMult : 1.0) * crouchMult;
      this.handle.camera.getWorldDirection(_camDir);
      _camDir.x += (Math.random() - 0.5) * spread;
      _camDir.y += (Math.random() - 0.5) * spread;
      _camDir.z += (Math.random() - 0.5) * spread;
      _camDir.normalize();
      _raycaster.set(this.handle.camera.position, _camDir);
      _raycaster.far = 165;

      const hitRes = this.enemies.raycastShot(_raycaster, handling.damage, handling.headshotMultiplier);
      if (hitRes.hit && hitRes.hitPoint) {
        this.vfx.spawnTracer(_muzzlePos, hitRes.hitPoint, 0xffe49e);
        this.vfx.spawnBloodBurst(hitRes.hitPoint, Boolean(hitRes.isHeadshot));
        this.audio.playSpatialEffect('hit', hitRes.hitPoint);
        this.feedback.hitmarkerAt = performance.now();
        this.feedback.headshotHit = Boolean(hitRes.isHeadshot);
        if (hitRes.killed) {
          this.missions.recordEnemyKill(Boolean(hitRes.isHeadshot));
          this.emitMissionState();
        }
        this.callbacks.onCombatFeedback?.({ ...this.feedback });
      } else {
        const targets: THREE.Object3D[] = [];
        if (this.mapBundle) targets.push(this.mapBundle.root);
        if (this.tacticalOverhaul) targets.push(this.tacticalOverhaul.group);
        const envHits = targets.length > 0 ? _raycaster.intersectObjects(targets, true) : [];
        if (envHits.length > 0 && envHits[0].distance > 0.8 && envHits[0].distance < 110) {
          const hit = envHits[0];
          _hitImpact.copy(hit.point);
          this.vfx.spawnTracer(_muzzlePos, _hitImpact, handling.suppressed ? 0xd9e8d2 : 0xffe099);
          const objName = (hit.object.name || '').toLowerCase();
          const hitMat = (hit.object as THREE.Mesh).material;
          const matName = !Array.isArray(hitMat) && hitMat ? (hitMat.name || '').toLowerCase() : '';
          const isMetal = /metal|steel|container|iron|rail|pipe|gate|tank|crane|gantry|grating|rust|corrugat|diamond|door|fence/.test(
            `${objName} ${matName}`
          );
          if (hit.face) {
            _hitNormal.copy(hit.face.normal).transformDirection(hit.object.matrixWorld);
          } else {
            _hitNormal.set(0, 1, 0);
          }
          if (isMetal) {
            this.vfx.spawnMetalSparks(_hitImpact, _hitNormal, 10);
            this.audio.playRicochet(_hitImpact, true);
          } else {
            this.vfx.spawnImpact(_hitImpact, 6);
            this.vfx.spawnMetalSparks(_hitImpact, _hitNormal, 3);
            this.audio.playRicochet(_hitImpact, false);
          }
        } else {
          _hitImpact.copy(this.handle.camera.position).addScaledVector(_camDir, 75);
          this.vfx.spawnTracer(_muzzlePos, _hitImpact, handling.suppressed ? 0xd9e8d2 : 0xffe099);
        }
      }

      if (this.state.equipment.ammoInMag[eqId] === 0 && (this.state.equipment.reserveAmmo[eqId] ?? 0) > 0) {
        this.triggerReload();
      }
      this.emitState();
    } else if (eqId === 'eq_medkit') {
      if (this.state.equipment.medkitCharges > 0 && this.state.player.health < this.state.player.maxHealth) {
        this.fireCooldownTimer = def.fireCooldown;
        this.state.equipment.medkitCharges -= 1;
        this.state.player.health = Math.min(this.state.player.maxHealth, this.state.player.health + 40);
        this.viewmodel?.triggerAction('use_equipment', 0.9);
        this.audio.playSpatialEffect('medkit');
        this.showToast('+40 HP');
        this.emitState();
      }
    } else if (eqId === 'eq_scanner') {
      this.fireCooldownTimer = def.fireCooldown;
      this.viewmodel?.triggerAction('use_equipment', 0.65);
      this.audio.playSpatialEffect('scanner');
      const pPos = this.movement?.position;
      if (pPos) {
        const targets = this.enemies.getScannerTargets();
        let nearest = Infinity;
        for (const t of targets) {
          const d = t.pos.distanceTo(pPos);
          if (d < nearest) nearest = d;
        }
        const objPos = this.missions.getNearestActiveObjectivePos();
        const objDist = objPos ? Math.round(Math.hypot(objPos[0] - pPos.x, objPos[2] - pPos.z)) : null;
        this.feedback.scannerReadout =
          targets.length > 0
            ? `HOSTILES ${targets.length} · ${Math.round(nearest)}m${objDist !== null ? ` · OBJ ${objDist}m` : ''}`
            : `CLEAR${objDist !== null ? ` · OBJ ${objDist}m` : ''}`;
        this.feedback.toastAt = performance.now();
        this.callbacks.onCombatFeedback?.({ ...this.feedback });
      }
    } else if (eqId === 'eq_radio') {
      this.fireCooldownTimer = def.fireCooldown;
      this.viewmodel?.triggerAction('use_equipment', 0.75);
      this.audio.playSpatialEffect('radio');
      this.showToast(`${this.state.player.callsign} // UPLINK OK`);
    }
  }

  public triggerReload(): void {
    const eqId = this.state.equipment.equippedId;
    const def = getEquipmentDefinition(eqId);
    const handling = getWeaponHandling(eqId);
    if (!def.canFire || !handling || this.reloadTimer > 0) return;

    const currentMag = this.state.equipment.ammoInMag[eqId] ?? 0;
    const reserve = this.state.equipment.reserveAmmo[eqId] ?? 0;
    if (currentMag >= handling.magCapacity || reserve <= 0) return;

    const dur = currentMag === 0 ? handling.reloadEmptySec : handling.reloadTacticalSec;
    this.reloadTimer = dur;
    this.state.equipment.reloading = true;
    this.setAiming(false);
    this.viewmodel?.triggerAction('reload_style', dur);
    this.audio.playSpatialEffect('reload');
    this.emitState();
  }

  public triggerEquipmentInspect(): void {
    if (this.mode !== 'playing') return;
    this.audio.unlock();
    this.viewmodel?.triggerAction('inspect_equipment', 1.65);
    this.audio.playSpatialEffect('inspect');
  }

  public triggerInteract(): void {
    if (this.mode !== 'playing' || !this.interactions || !this.movement) return;
    this.audio.unlock();
    const target = this.state.interaction.activePrompt;
    if (!target) return;

    const outcome = this.interactions.trigger(target.id);
    if (!outcome) return;

    this.state.interaction.interactedCount += 1;

    if (outcome.kind === 'door') {
      this.movement.setDynamicCollider(outcome.id, outcome.colliderBox ?? null);
      this.viewmodel?.triggerAction('open_door', 0.8);
      this.audio.playSpatialEffect('door', outcome.position);
      this.enemies.notifyPlayerNoise(outcome.position, 14);
    } else if (outcome.kind === 'switch') {
      this.state.interaction.auxiliaryPowerOn = !this.state.interaction.auxiliaryPowerOn;
      this.weather.applyCurrentToScene(this.state.interaction.auxiliaryPowerOn);
      this.viewmodel?.triggerAction('use_control', 0.75);
      this.audio.playSpatialEffect('switch', outcome.position);
    } else if (outcome.kind === 'terminal' || outcome.kind === 'document') {
      this.state.interaction.activeLog = {
        id: outcome.id,
        title: outcome.logTitle ?? outcome.title,
        body: outcome.logBody ?? '',
      };
      this.viewmodel?.triggerAction('use_control', 0.75);
      this.audio.playSpatialEffect(outcome.kind, outcome.position);
    } else if (outcome.kind === 'crate' || outcome.kind === 'equipment_case' || outcome.kind === 'pickup') {
      this.viewmodel?.triggerAction('pickup', 0.8);
      this.audio.playSpatialEffect('crate', outcome.position);
      if (outcome.equipmentId) {
        this.selectEquipment(outcome.equipmentId);
      }
      this.state.equipment.reserveAmmo.eq_kr74 = Math.min(210, (this.state.equipment.reserveAmmo.eq_kr74 ?? 90) + 30);
      this.state.equipment.reserveAmmo.eq_pm9 = Math.min(72, (this.state.equipment.reserveAmmo.eq_pm9 ?? 24) + 12);
      this.state.equipment.medkitCharges = Math.min(3, this.state.equipment.medkitCharges + 1);
    }

    const missionEvt = this.missions.onInteract(outcome.id);
    this.handleMissionEvent(missionEvt);
    this.emitState();
    this.emitMissionState();
  }

  private handleMissionEvent(evt: {
    newlyCompletedObjective?: { titleEn: string; titleRu: string };
    newWeather?: WeatherProfileId;
    reachedCheckpoint?: string;
    missionCompleted?: boolean;
  }): void {
    if (evt.newWeather) {
      this.setWeather(evt.newWeather, false);
    }
    if (evt.newlyCompletedObjective) {
      this.audio.playUiCue('objective');
      this.showToast(
        this.settings.system.language === 'ru'
          ? evt.newlyCompletedObjective.titleRu
          : evt.newlyCompletedObjective.titleEn
      );
    }
    if (evt.reachedCheckpoint && this.movement) {
      const def = this.missions.getDefinition();
      this.callbacks.onCheckpointSave?.({
        missionId: def.id,
        checkpointId: evt.reachedCheckpoint,
        playerPosition: [this.movement.position.x, this.movement.position.y, this.movement.position.z],
        playerYaw: this.state.camera.yaw,
        playerHealth: this.state.player.health,
        completedObjectives: this.missions.getCompletedObjectiveIds(),
        discoveredIntel: this.missions.getDiscoveredIntelIds(),
        equippedId: this.state.equipment.equippedId,
        savedAt: new Date().toISOString(),
      });
    }
    if (evt.missionCompleted) {
      this.setMode('ended');
      this.callbacks.onMissionComplete?.(this.missions.getSnapshot(this.settings.system.language, this.enemies.getAliveSummaries().length));
    }
  }

  public dismissLogModal(): void {
    this.state.interaction.activeLog = null;
    this.emitState();
  }

  private syncPlayCameraImmediate(): void {
    if (!this.movement) return;
    const p = this.movement.position;
    const eyeY = p.y + (this.state.movement.isCrouching ? 1.08 : 1.72);
    this.handle.camera.position.set(p.x, eyeY, p.z);
    _camEuler.set(this.state.camera.pitch, this.state.camera.yaw, 0, 'YXZ');
    this.handle.camera.quaternion.setFromEuler(_camEuler);
  }

  private tick(nowMs: number): void {
    if (this.disposed) return;

    const fpsLimit = this.settings.graphics.fpsLimit;
    if (fpsLimit > 0) {
      const minFrameMs = 1000 / fpsLimit;
      if (nowMs - this.lastRenderMs < minFrameMs - 0.6) {
        this.frameId = requestAnimationFrame((t) => this.tick(t));
        return;
      }
    }
    this.lastRenderMs = nowMs;

    const dt = Math.min((nowMs - this.lastTickMs) / 1000, 0.08);
    this.lastTickMs = nowMs;

    this.weather.update(dt, this.state.interaction.auxiliaryPowerOn);

    if (this.mode === 'menu') {
      this.menuDriftPhase += dt * 0.09;
      const r = 68;
      const cx = Math.sin(this.menuDriftPhase) * r;
      const cz = Math.cos(this.menuDriftPhase) * r - 12;
      this.handle.camera.position.set(cx, 24 + Math.sin(this.menuDriftPhase * 1.6) * 4, cz);
      this.handle.camera.lookAt(-6, 6, -12);
    } else if (this.mode === 'playing' && this.movement) {
      if (this.fireCooldownTimer > 0) {
        this.fireCooldownTimer = Math.max(0, this.fireCooldownTimer - dt);
      }
      if (this.distractCooldown > 0) {
        this.distractCooldown = Math.max(0, this.distractCooldown - dt);
      }
      if (this.reloadTimer > 0) {
        this.reloadTimer -= dt;
        if (this.reloadTimer <= 0) {
          this.reloadTimer = 0;
          this.state.equipment.reloading = false;
          const eqId = this.state.equipment.equippedId;
          const handling = getWeaponHandling(eqId);
          if (handling) {
            const cur = this.state.equipment.ammoInMag[eqId] ?? 0;
            const res = this.state.equipment.reserveAmmo[eqId] ?? 0;
            const needed = Math.max(0, handling.magCapacity - cur);
            const load = Math.min(needed, res);
            this.state.equipment.ammoInMag[eqId] = cur + load;
            this.state.equipment.reserveAmmo[eqId] = res - load;
          }
          this.emitState();
        }
      }

      const eqId = this.state.equipment.equippedId;
      const curMode = this.fireModes[eqId] ?? getWeaponHandling(eqId)?.defaultMode ?? 'semi';
      if (this.firingHeld && curMode === 'auto' && getEquipmentDefinition(eqId).canFire) {
        this.tryUseOrFireEquipped();
      }

      const frameIn = this.input.consumeFrameInput();
      const sensScale = this.state.equipment.aiming ? 0.58 : 1.0;
      this.state.camera.yaw -= frameIn.lookDeltaX * sensScale;
      this.state.camera.pitch = THREE.MathUtils.clamp(
        this.state.camera.pitch - frameIn.lookDeltaY * sensScale,
        -1.35,
        1.35
      );

      const step = this.movement.step(dt, {
        moveX: frameIn.moveX,
        moveZ: frameIn.moveZ,
        sprint: frameIn.sprint && !this.state.equipment.aiming,
        crouch: frameIn.crouch,
        jumpPressed: frameIn.jumpPressed,
        yaw: this.state.camera.yaw,
      });

      if (step.justJumped) this.viewmodel?.triggerAction('jump', 0.45);
      if (step.justLanded) {
        this.audio.playLanding(step.landingSpeed);
        if (step.landingSpeed > 4.5) this.enemies.notifyPlayerNoise(step.position, 14);
      }

      const stealth = computePlayerStealth({
        isCrouching: step.isCrouching,
        isMoving: step.isMoving,
        isSprinting: step.isSprinting,
        indoors: step.indoors,
        weatherId: this.state.environment.weatherId,
        auxiliaryPowerOn: this.state.interaction.auxiliaryPowerOn,
        speed: step.speed,
      });

      if (step.footstepTriggered) {
        this.audio.playFootstep(step.surface, step.isSprinting, step.isCrouching);
        if (stealth.noiseRadius >= 8) {
          this.enemies.notifyPlayerNoise(step.position, stealth.noiseRadius);
        }
      }
      this.audio.setAcousticEnvironment(
        step.indoors,
        step.position,
        this.state.camera.yaw,
        this.weather.getCurrentWindLevel()
      );

      const recRecovery = getWeaponHandling(eqId)?.camRecoilRecovery ?? 14;
      this.shotRecoilPitch = THREE.MathUtils.damp(this.shotRecoilPitch, 0, recRecovery, dt);
      this.shotRecoilYaw = THREE.MathUtils.damp(this.shotRecoilYaw, 0, recRecovery, dt);
      this.damageRecoilPitch = THREE.MathUtils.damp(this.damageRecoilPitch, 0, 12, dt);

      const adsFov = getWeaponHandling(eqId)?.adsFovDelta ?? 12;
      const targetFov = this.settings.gameplay.fov - (this.state.equipment.aiming ? adsFov : 0);
      if (Math.abs(this.handle.camera.fov - targetFov) > 0.05) {
        this.handle.camera.fov = THREE.MathUtils.damp(this.handle.camera.fov, targetFov, 14, dt);
        this.handle.camera.updateProjectionMatrix();
      }

      const reduceMotion = this.settings.gameplay.reducedMotion || !this.settings.graphics.motionEffects;
      const bobScale = reduceMotion ? 0 : 1;

      _camEuler.set(
        THREE.MathUtils.clamp(this.state.camera.pitch + this.shotRecoilPitch + this.damageRecoilPitch, -1.4, 1.4),
        this.state.camera.yaw + this.shotRecoilYaw,
        0,
        'YXZ'
      );
      this.handle.camera.quaternion.setFromEuler(_camEuler);
      _cameraRight.set(Math.cos(this.state.camera.yaw), 0, -Math.sin(this.state.camera.yaw));
      _eyeOffset.set(0, step.eyeHeight + step.bobOffset.y * bobScale, 0);
      this.handle.camera.position
        .copy(step.position)
        .add(_eyeOffset)
        .addScaledVector(_cameraRight, step.bobOffset.x * bobScale);

      this.state.movement.position = [
        Number(step.position.x.toFixed(2)),
        Number(step.position.y.toFixed(2)),
        Number(step.position.z.toFixed(2)),
      ];
      this.state.movement.speed = Number(step.speed.toFixed(2));
      this.state.movement.isMoving = step.isMoving;
      this.state.movement.isSprinting = step.isSprinting;
      this.state.movement.isCrouching = step.isCrouching;
      this.state.movement.isGrounded = step.isGrounded;
      this.state.movement.surface = step.surface;
      this.state.movement.indoors = step.indoors;
      this.state.player.stance = !step.isGrounded ? 'airborne' : step.isCrouching ? 'crouch' : 'stand';

      if (this.mapBundle) {
        let bestDist = Infinity;
        let bestZone = this.state.movement.zoneName;
        for (const n of this.mapBundle.navmesh.nodes) {
          const d = (n.pos[0] - step.position.x) ** 2 + (n.pos[2] - step.position.z) ** 2;
          if (d < bestDist) {
            bestDist = d;
            bestZone = n.zone;
          }
        }
        this.state.movement.zoneName = bestZone;
      }

      if (this.interactions) {
        this.state.interaction.activePrompt = this.interactions.findBestTarget(this.handle.camera, step.position);
      }

      this.viewmodel?.update(dt, {
        yaw: this.state.camera.yaw,
        pitch: this.state.camera.pitch,
        speed: step.speed,
        isMoving: step.isMoving,
        isSprinting: step.isSprinting,
        isCrouching: step.isCrouching,
        isGrounded: step.isGrounded,
      });

      const aiRes = this.enemies.update(dt, step.position, this.state.camera.yaw, stealth.visibility, step.isCrouching);

      // Update stealth telemetry for minimal HUD arc & audio cues
      this.feedback.stealthVisibility = stealth.visibility;
      this.feedback.stealthConcealment = stealth.concealment;
      this.feedback.maxAwareness = aiRes.maxAwareness;
      this.feedback.isSpotted = aiRes.isSpotted;
      this.feedback.detectionAngleRad = aiRes.detectionAngleRad;
      this.feedback.activeBoss = aiRes.activeBoss;

      if (aiRes.isSpotted && !this.prevWasSpotted) {
        this.audio.playUiCue('alert');
      } else if (aiRes.maxAwareness > 0.32 && !this.prevWasSuspicious && !aiRes.isSpotted) {
        this.audio.playUiCue('suspicion');
      }
      this.prevWasSpotted = aiRes.isSpotted;
      this.prevWasSuspicious = aiRes.maxAwareness > 0.32;

      for (const shot of aiRes.shotsFired) {
        this.audio.playWeaponFire('carbine', shot.origin);
        this.vfx.spawnTracer(shot.origin, shot.target, 0xffaa66);
        this.vfx.spawnMetalSparks(shot.target, undefined, 4);
        if (shot.hitPlayer && shot.damageToPlayer > 0) {
          this.state.player.health = Math.max(0, this.state.player.health - shot.damageToPlayer);
          this.state.player.lastDamageAt = performance.now();
          this.damageRecoilPitch = 0.04 * (this.settings.gameplay.visualRecoilScale ?? 1.0);
          this.viewmodel?.triggerAction('damage_react', 0.4);
          this.feedback.damageFlashAt = performance.now();
          this.callbacks.onCombatFeedback?.({ ...this.feedback });
          if (this.state.player.health <= 0) {
            this.missions.markFailed();
            this.setMode('ended');
            this.callbacks.onGameOver?.(this.missions.getSnapshot(this.settings.system.language, aiRes.aliveCount));
            break;
          }
        }
      }

      const aliveList = this.enemies.getAliveSummaries();
      const missionEvt = this.missions.tick(dt, step.position, aliveList);
      this.handleMissionEvent(missionEvt);
    }

    this.interactions?.update(dt);
    this.vfx.update(dt, this.handle.camera.position, this.weather.getCurrentWindLevel());

    this.cullTimer += dt;
    if (this.cullTimer >= 0.25 && this.cullMeshes.length > 0) {
      this.cullTimer = 0;
      const maxDistSq = Math.min(this.settings.graphics.viewDistance, 650) ** 2;
      const cx = this.handle.camera.position.x;
      const cz = this.handle.camera.position.z;
      for (let i = 0; i < this.cullMeshes.length; i++) {
        const entry = this.cullMeshes[i];
        const dx = entry.center.x - cx;
        const dz = entry.center.z - cz;
        entry.obj.visible = dx * dx + dz * dz <= maxDistSq;
      }
    }

    this.vfx.render();

    this.stateEmitTimer += dt;
    if (this.stateEmitTimer >= 0.14) {
      this.stateEmitTimer = 0;
      this.emitState();
      this.callbacks.onCombatFeedback?.({ ...this.feedback });
      if (this.mode === 'playing') {
        this.emitMissionState();
      }
    }

    this.frameId = requestAnimationFrame((t) => this.tick(t));
  }

  private emitState(): void {
    this.callbacks.onStateChange?.({
      ...this.state,
      player: { ...this.state.player },
      movement: { ...this.state.movement },
      animation: { ...this.state.animation },
      equipment: {
        ...this.state.equipment,
        inventory: [...this.state.equipment.inventory],
        ammoInMag: { ...this.state.equipment.ammoInMag },
        reserveAmmo: { ...this.state.equipment.reserveAmmo },
      },
      interaction: { ...this.state.interaction },
      camera: { ...this.state.camera },
      environment: { ...this.state.environment },
    });
  }

  private emitMissionState(): void {
    const alive = this.enemies.getAliveSummaries().length;
    this.callbacks.onMissionChange?.(this.missions.getSnapshot(this.settings.system.language, alive));
  }

  public getStateSnapshot(): GameplaySnapshot {
    return this.state;
  }

  public dispose(): void {
    this.disposed = true;
    this.abortController?.abort();
    cancelAnimationFrame(this.frameId);
    this.resizeObserver.disconnect();
    this.handle.renderer.domElement.removeEventListener('webglcontextlost', this.contextLostHandler);
    this.handle.renderer.domElement.removeEventListener('webglcontextrestored', this.contextRestoredHandler);
    this.input.dispose();
    this.audio.dispose();
    this.enemies.dispose();
    this.interactions?.dispose();
    this.viewmodel?.dispose();
    this.tacticalOverhaul?.dispose();
    this.mapBundle?.dispose();
    this.weather.dispose();
    this.vfx.dispose();
    this.handle.dispose();
  }
}
