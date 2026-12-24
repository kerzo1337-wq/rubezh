import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { SoundEngine } from './audio';
import { LOCATIONS, SHELTER_UPGRADES, WEAPON_CONFIGS, WEAPON_ORDER, computeWeaponStats } from './data';
import { createCorpEnemy, createZombie, disposeZombie, type ZombieEntity } from './enemies';
import { createShelterTextures, type ShelterTextures } from './textures';
import type {
  EnemyBarOverlay,
  FloatingDamage,
  GamePhase,
  GameSettings,
  HudSnapshot,
  KillFeedItem,
  LocationId,
  PlayerSave,
  RadarDot,
  StealthState,
  WeaponId,
  ZombieKind,
} from './types';
import { applyAttachments, buildPlayerLegs, buildViewmodel, type PlayerLegsRig, type ViewmodelRig } from './weapons';
import { buildLocationWorld, type BuiltWorld } from './worldBuilder';

const GRAVITY = 24;
const PLAYER_EYE_STAND = 1.72;
const PLAYER_EYE_CROUCH = 1.12;
const PLAYER_RADIUS = 0.42;

const _v1 = new THREE.Vector3();
const _v2 = new THREE.Vector3();
const _v3 = new THREE.Vector3();
const _dir = new THREE.Vector3();
const _zAxis = new THREE.Vector3(0, 0, 1);
const _proj = new THREE.Vector3();

interface TracerFX {
  mesh: THREE.Mesh;
  life: number;
  maxLife: number;
}

interface ParticleFX {
  mesh: THREE.Mesh;
  vel: THREE.Vector3;
  life: number;
  maxLife: number;
  grav: number;
}

interface AcidProjectile {
  mesh: THREE.Mesh;
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  damage: number;
  life: number;
}

interface GrenadeObj {
  mesh: THREE.Mesh;
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  fuse: number;
  bounced: boolean;
}

interface KillCamState {
  from: THREE.Vector3;
  to: THREE.Vector3;
  rightVec: THREE.Vector3;
  windDrift: number;
  dropY: number;
  dist: number;
  progress: number;
  holding: boolean;
  holdTimer: number;
  impacted: boolean;
  target: ZombieEntity;
  isHead: boolean;
  damage: number;
  hitPoint: THREE.Vector3;
  bulletGroup: THREE.Group;
  trailMesh: THREE.Mesh;
  savedCamPos: THREE.Vector3;
  savedCamRot: THREE.Euler;
  savedFov: number;
}

export interface EngineCallbacks {
  onHudUpdate: (snap: HudSnapshot) => void;
  onSaveChange: (save: PlayerSave) => void;
  onPointerLockChange: (locked: boolean) => void;
  onContextLost: () => void;
}

export class ShelterEngine {
  private container: HTMLElement;
  private callbacks: EngineCallbacks;
  private settings: GameSettings;
  private save: PlayerSave;
  private sound = new SoundEngine();

  private renderer: THREE.WebGLRenderer;
  private gl: WebGLRenderingContext | WebGL2RenderingContext;
  private isSoftwareGl = false;
  private pmrem: THREE.PMREMGenerator;
  private envRT: THREE.WebGLRenderTarget;

  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private vmScene: THREE.Scene;
  private vmCamera: THREE.PerspectiveCamera;
  private hemiLight: THREE.HemisphereLight;
  private sunLight: THREE.DirectionalLight;

  private sharedTex: ShelterTextures;
  private world: BuiltWorld | null = null;
  private legsRig: PlayerLegsRig;
  private viewmodels: Record<WeaponId, ViewmodelRig>;

  private phase: GamePhase = 'menu';
  private location: LocationId = 'shelter';
  private disposed = false;
  private rafId = 0;
  private afterDrawTimer = 0;
  private lastTime = 0;
  private elapsed = 0;

  // Frame pacing / adaptive DPR
  private detectedHz = 60;
  private hzSamples: number[] = [];
  private hzLastTs = 0;
  private lastFrameRun = 0;
  private fpsAccum = 0;
  private fpsFrames = 0;
  private currentFps = 60;
  private adaptiveScale = 1.0;
  private lowFpsStreak = 0;
  private highFpsStreak = 0;
  private lastHudPush = 0;

  // Player state
  private playerPos = new THREE.Vector3(0, 0, 16.5);
  private playerVel = new THREE.Vector3();
  private yaw = 0;
  private pitch = 0;
  private grounded = true;
  private crouching = false;
  private sprinting = false;
  private eyeY = PLAYER_EYE_STAND;
  private bobTime = 0;
  private hp = 100;
  private maxHp = 100;
  private barricadeHp = 240;
  private barricadeMaxHp = 240;
  private grenades = 2;
  private medkits = 1;
  private baseFloorY = 0;

  // Weapon state
  private weaponId: WeaponId = 'ak74m';
  private ammoMap: Record<WeaponId, number> = { ak74m: 30, pm_sil: 12, ks23: 6, rpk: 60, svd: 10 };
  private reserveMap: Record<WeaponId, number> = { ak74m: 210, pm_sil: 96, ks23: 48, rpk: 300, svd: 60 };
  private scopeZoom: 4 | 8 = 4;
  private missionSvdAllowed = false;
  private reloading = false;
  private reloadTimer = 0;
  private reloadDuration = 1.3;
  private fireCooldown = 0;
  private muzzleFlashTimer = 0;
  private adsBlend = 0;
  private kickZ = 0;
  private kickPitch = 0;
  private recoilPitchVel = 0;
  private recoilYawVel = 0;
  private screenShake = 0;
  private spreadBloom = 0;
  private footstepTimer = 0;

  // Sniper ballistics, stealth, breath & kill-cam
  private windX = 0;
  private gravityFactor = 1;
  private targetDist = 0;
  private stealthLevel = 0;
  private stealthState: StealthState = 'hidden';
  private breathPct = 1;
  private holdingBreath = false;
  private touchBreath = false;
  private killCam: KillCamState | null = null;
  private swayTime = 0;

  // Input state
  private keys = new Set<string>();
  private mouseFire = false;
  private mouseAds = false;
  private touchMove = { x: 0, y: 0 };
  private touchFire = false;
  private touchAds = false;
  private pointerLocked = false;
  private semiConsumed = false;

  // Wave / Raid progression
  private zombies: ZombieEntity[] = [];
  private nextEnemyId = 1;
  private wave = 1;
  private pendingSpawns = 0;
  private spawnTimer = 0;
  private kills = 0;
  private headshots = 0;
  private sessionScrap = 0;
  private raidGoalCurrent = 0;
  private raidGoalTarget = 0;
  private combo = 0;
  private comboTimer = 0;
  private hitmarkerAt = 0;
  private hitmarkerHead = false;
  private hitmarkerKill = false;
  private damageFlashAt = 0;
  private bannerText: string | null = null;
  private bannerAt = 0;
  private killFeed: KillFeedItem[] = [];
  private floatingDamages: FloatingDamage[] = [];
  private nextUiId = 1;

  // VFX pools
  private tracers: TracerFX[] = [];
  private particles: ParticleFX[] = [];
  private bloodPools: THREE.Mesh[] = [];
  private acids: AcidProjectile[] = [];
  private grenadeObjs: GrenadeObj[] = [];
  private tracerGeo = new THREE.BoxGeometry(0.032, 0.032, 1);
  private particleGeo = new THREE.BoxGeometry(0.14, 0.14, 0.14);
  private bloodPoolGeo = new THREE.CircleGeometry(0.75, 9);
  private acidGeo = new THREE.OctahedronGeometry(0.22, 0);
  private grenadeGeo = new THREE.CylinderGeometry(0.09, 0.09, 0.2, 8);
  private raycaster = new THREE.Raycaster();
  private screenCenter = new THREE.Vector2(0, 0);

  // Bound event listeners
  private onResizeBound = () => this.resize();
  private onKeyDownBound = (e: KeyboardEvent) => this.handleKeyDown(e);
  private onKeyUpBound = (e: KeyboardEvent) => this.handleKeyUp(e);
  private onMouseMoveBound = (e: MouseEvent) => this.handleMouseMove(e);
  private onMouseDownBound = (e: MouseEvent) => this.handleMouseDown(e);
  private onMouseUpBound = (e: MouseEvent) => this.handleMouseUp(e);
  private onWheelBound = (e: WheelEvent) => this.handleWheel(e);
  private onPointerLockChangeBound = () => this.handlePointerLockChange();
  private onContextLostBound = (e: Event) => {
    e.preventDefault();
    this.callbacks.onContextLost();
  };
  private onVisibilityBound = () => {
    if (document.hidden && this.phase === 'playing') {
      this.setPaused(true);
    }
  };
  private onContextMenuBound = (e: MouseEvent) => e.preventDefault();

  constructor(container: HTMLElement, initialSettings: GameSettings, initialSave: PlayerSave, callbacks: EngineCallbacks) {
    this.container = container;
    this.settings = { ...initialSettings };
    this.save = initialSave;
    this.callbacks = callbacks;
    this.wave = initialSave.wave;
    this.weaponId = initialSave.weapons[initialSave.selectedWeapon]?.unlocked ? initialSave.selectedWeapon : 'ak74m';
    this.sound.setEnabled(this.settings.soundEnabled);

    const w = Math.max(1, container.clientWidth);
    const h = Math.max(1, container.clientHeight);

    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: 'high-performance',
      alpha: false,
      stencil: false,
    });
    this.renderer.autoClear = false;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.06;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.shadowMap.enabled = false;
    this.renderer.setSize(w, h);
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    container.appendChild(this.renderer.domElement);

    this.gl = this.renderer.getContext();
    try {
      const ext = this.gl.getExtension('WEBGL_debug_renderer_info');
      const rstr = ext ? String(this.gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) || '') : String(this.gl.getParameter(this.gl.RENDERER) || '');
      this.isSoftwareGl = /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(rstr);
    } catch {
      this.isSoftwareGl = false;
    }

    this.pmrem = new THREE.PMREMGenerator(this.renderer);
    this.envRT = this.pmrem.fromScene(new RoomEnvironment(), 0.04);

    // Warm crisp forest post-apocalyptic sky & fog
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x9bc4d8);
    this.scene.fog = new THREE.FogExp2(0xb2cad4, 0.0115);

    this.camera = new THREE.PerspectiveCamera(74, w / h, 0.1, 300);

    // Separate viewmodel scene so arms & gun never clip into walls!
    this.vmScene = new THREE.Scene();
    this.vmScene.environment = this.envRT.texture;
    this.vmCamera = new THREE.PerspectiveCamera(62, w / h, 0.03, 35);
    this.vmScene.add(new THREE.HemisphereLight(0xfff4de, 0x4c5848, 1.35));
    const vmKey = new THREE.DirectionalLight(0xfff0d0, 1.9);
    vmKey.position.set(1.5, 2.2, 1.4);
    this.vmScene.add(vmKey);

    this.hemiLight = new THREE.HemisphereLight(0xdff2ff, 0x4e5c3e, 1.15);
    this.sunLight = new THREE.DirectionalLight(0xfff1d6, 1.85);
    this.sunLight.position.set(28, 44, 24);
    this.scene.add(this.hemiLight, this.sunLight);

    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();
    this.sharedTex = createShelterTextures(maxAniso);

    // Visible first-person lower body legs & combat boots
    this.legsRig = buildPlayerLegs(this.sharedTex.camoSleeve);
    this.scene.add(this.legsRig.root);

    // Build all 5 detailed weapons
    this.viewmodels = {
      ak74m: buildViewmodel('ak74m', this.sharedTex.camoSleeve),
      pm_sil: buildViewmodel('pm_sil', this.sharedTex.camoSleeve),
      ks23: buildViewmodel('ks23', this.sharedTex.camoSleeve),
      rpk: buildViewmodel('rpk', this.sharedTex.camoSleeve),
      svd: buildViewmodel('svd', this.sharedTex.camoSleeve),
    };
    WEAPON_ORDER.forEach((id) => {
      const vm = this.viewmodels[id];
      vm.root.visible = id === this.weaponId;
      this.vmScene.add(vm.root);
    });

    this.syncAllWeaponAttachments();
    this.loadWorld('shelter');
    this.applyQualityDpr();
    this.bindEvents();
    this.pushHud(true);

    this.lastTime = performance.now();
    this.lastFrameRun = this.lastTime;
    this.scheduleNextTick();
  }

  private bindEvents(): void {
    window.addEventListener('resize', this.onResizeBound);
    window.addEventListener('keydown', this.onKeyDownBound);
    window.addEventListener('keyup', this.onKeyUpBound);
    window.addEventListener('mousemove', this.onMouseMoveBound);
    window.addEventListener('mousedown', this.onMouseDownBound);
    window.addEventListener('mouseup', this.onMouseUpBound);
    window.addEventListener('wheel', this.onWheelBound, { passive: true });
    document.addEventListener('pointerlockchange', this.onPointerLockChangeBound);
    document.addEventListener('visibilitychange', this.onVisibilityBound);
    this.renderer.domElement.addEventListener('webglcontextlost', this.onContextLostBound);
    this.renderer.domElement.addEventListener('contextmenu', this.onContextMenuBound);
  }

  private syncAllWeaponAttachments(): void {
    WEAPON_ORDER.forEach((id) => {
      const ws = this.save.weapons[id];
      if (!ws) return;
      applyAttachments(this.viewmodels[id], {
        optic: ws.attachments.optic && ws.equippedAttachments.optic,
        suppressor: ws.attachments.suppressor && ws.equippedAttachments.suppressor,
        extMag: ws.attachments.ext_mag && ws.equippedAttachments.ext_mag,
        laser: ws.attachments.laser && ws.equippedAttachments.laser,
      });
    });
  }

  private refillAllAmmo(): void {
    WEAPON_ORDER.forEach((id) => {
      const st = computeWeaponStats(id, this.save.weapons[id]);
      this.ammoMap[id] = st.magSize;
      this.reserveMap[id] = st.reserve;
    });
    const supply = Math.max(0, Math.min(3, this.save.shelter.supplyLevel || 0));
    this.grenades = 2 + supply;
    this.medkits = 1 + supply;
    this.maxHp = 100 + supply * 25;
  }

  private loadWorld(loc: LocationId): void {
    if (this.world) {
      this.scene.remove(this.world.root);
      this.world.dispose();
      this.world = null;
    }
    this.clearEntities();

    this.location = loc;
    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();
    this.world = buildLocationWorld(loc, this.save.shelter, maxAniso);
    this.scene.add(this.world.root);

    // Distinct atmospheric mood per location & contract
    const def = LOCATIONS.find((l) => l.id === loc)!;
    const fog = this.scene.fog as THREE.FogExp2;
    this.hemiLight.color.setHex(0xdff2ff);
    this.hemiLight.groundColor.setHex(0x4e5c3e);
    this.hemiLight.intensity = 1.15;
    this.renderer.toneMappingExposure = 1.06;

    if (loc === 'shelter') {
      const bright = this.save.shelter.spotlightLevel > 0;
      (this.scene.background as THREE.Color).setHex(bright ? 0xa3cce0 : 0x8fb8cc);
      fog.color.setHex(bright ? 0xb8d0d8 : 0xa5bfc9);
      fog.density = 0.0115;
      this.sunLight.color.setHex(0xfff1d6);
      this.sunLight.intensity = bright ? 2.0 : 1.8;
    } else if (loc === 'gas_station') {
      (this.scene.background as THREE.Color).setHex(0xe5b887);
      fog.color.setHex(0xdcb892);
      fog.density = 0.01;
      this.sunLight.color.setHex(0xffd7a1);
      this.sunLight.intensity = 1.95;
    } else if (def.kind === 'sniper') {
      const mood = def.mood ?? 'day';
      if (mood === 'day') {
        (this.scene.background as THREE.Color).setHex(0x88b4d2);
        fog.color.setHex(0xadc8dc);
        fog.density = 0.0032;
        this.sunLight.color.setHex(0xfff4df);
        this.sunLight.intensity = 2.05;
      } else if (mood === 'dusk') {
        (this.scene.background as THREE.Color).setHex(0xd49672);
        fog.color.setHex(0xc99c7c);
        fog.density = 0.0036;
        this.sunLight.color.setHex(0xffc288);
        this.sunLight.intensity = 1.9;
        this.hemiLight.color.setHex(0xffe0c4);
      } else if (mood === 'fog') {
        (this.scene.background as THREE.Color).setHex(0xa8bac0);
        fog.color.setHex(0xb4c4ca);
        fog.density = 0.0068;
        this.sunLight.color.setHex(0xedf4fa);
        this.sunLight.intensity = 1.5;
      } else if (mood === 'overcast') {
        (this.scene.background as THREE.Color).setHex(0x8fa1ad);
        fog.color.setHex(0x9fb0ba);
        fog.density = 0.004;
        this.sunLight.color.setHex(0xeaf0f5);
        this.sunLight.intensity = 1.65;
      } else {
        // Night with crisp moonlight & readable silhouettes
        (this.scene.background as THREE.Color).setHex(0x1f2d42);
        fog.color.setHex(0x273549);
        fog.density = 0.0044;
        this.sunLight.color.setHex(0xb8d0ff);
        this.sunLight.intensity = 1.35;
        this.hemiLight.color.setHex(0x7c9bc4);
        this.hemiLight.groundColor.setHex(0x222933);
        this.hemiLight.intensity = 1.15;
        this.renderer.toneMappingExposure = 1.2;
      }
    } else if (loc === 'assault_metro' || loc === 'assault_bunker' || loc === 'assault_archive' || loc === 'assault_hq') {
      (this.scene.background as THREE.Color).setHex(0x242a30);
      fog.color.setHex(0x282f36);
      fog.density = 0.015;
      this.sunLight.color.setHex(0xd8e6f5);
      this.sunLight.intensity = 1.1;
      this.hemiLight.color.setHex(0x9db0c4);
      this.hemiLight.groundColor.setHex(0x32383d);
      this.hemiLight.intensity = 1.25;
      this.renderer.toneMappingExposure = 1.18;
    } else if (loc === 'assault_lab') {
      (this.scene.background as THREE.Color).setHex(0x1f2c2a);
      fog.color.setHex(0x263834);
      fog.density = 0.014;
      this.sunLight.color.setHex(0xc8ffe8);
      this.sunLight.intensity = 1.2;
      this.hemiLight.color.setHex(0x9ae6ce);
      this.hemiLight.groundColor.setHex(0x2a3330);
      this.hemiLight.intensity = 1.3;
      this.renderer.toneMappingExposure = 1.18;
    } else if (loc === 'assault_factory') {
      (this.scene.background as THREE.Color).setHex(0x8c9ca8);
      fog.color.setHex(0x96a3ad);
      fog.density = 0.0085;
      this.sunLight.color.setHex(0xf0f4fa);
      this.sunLight.intensity = 1.7;
    } else {
      (this.scene.background as THREE.Color).setHex(0x9fb5c2);
      fog.color.setHex(0xaebfc9);
      fog.density = 0.009;
      this.sunLight.color.setHex(0xeef6ff);
      this.sunLight.intensity = 1.75;
    }

    this.camera.far = def.kind === 'sniper' ? 460 : 300;
    this.camera.updateProjectionMatrix();

    this.windX = def.kind === 'sniper' ? (def.windX ?? 0) : 0;
    this.gravityFactor = def.kind === 'sniper' ? (def.gravityFactor ?? 1) : 1;
    this.targetDist = def.kind === 'sniper' ? (def.targetDist ?? 60) : 0;
    this.stealthLevel = 0;
    this.stealthState = 'hidden';
    this.breathPct = 1;
    this.holdingBreath = false;
    this.touchBreath = false;

    this.baseFloorY = this.world.playerSpawn.y ?? 0;
    this.playerPos.set(this.world.playerSpawn.x, this.baseFloorY, this.world.playerSpawn.z);
    this.playerVel.set(0, 0, 0);
    this.yaw = this.world.playerSpawn.yaw;
    this.pitch = def.kind === 'sniper' ? -0.11 : 0;

    // Spawn pre-placed corporate guards & VIPs
    if (this.world.initialEnemies && this.world.initialEnemies.length > 0) {
      for (const sp of this.world.initialEnemies) {
        const z = createCorpEnemy(this.nextEnemyId++, sp.kind, sp.pos.clone(), sp.patrolOffset?.clone());
        this.scene.add(z.root);
        this.zombies.push(z);
      }
    }

    const bl = Math.max(0, Math.min(3, this.save.shelter.barricadeLevel - 1));
    this.barricadeMaxHp = SHELTER_UPGRADES.barricade.hpByLevel[bl];
    this.barricadeHp = this.barricadeMaxHp;
  }

  private clearEntities(): void {
    this.disposeKillCam();
    this.zombies.forEach((z) => {
      this.scene.remove(z.root);
      disposeZombie(z);
    });
    this.zombies = [];
    this.tracers.forEach((t) => {
      this.scene.remove(t.mesh);
      (t.mesh.material as THREE.Material).dispose();
    });
    this.tracers = [];
    this.particles.forEach((p) => {
      this.scene.remove(p.mesh);
      (p.mesh.material as THREE.Material).dispose();
    });
    this.particles = [];
    this.bloodPools.forEach((b) => {
      this.scene.remove(b);
      (b.material as THREE.Material).dispose();
    });
    this.bloodPools = [];
    this.acids.forEach((a) => {
      this.scene.remove(a.mesh);
      (a.mesh.material as THREE.Material).dispose();
    });
    this.acids = [];
    this.grenadeObjs.forEach((g) => {
      this.scene.remove(g.mesh);
      (g.mesh.material as THREE.Material).dispose();
    });
    this.grenadeObjs = [];
    this.floatingDamages = [];
    this.killFeed = [];
  }

  private disposeKillCam(): void {
    if (!this.killCam) return;
    const kc = this.killCam;
    this.scene.remove(kc.bulletGroup);
    kc.bulletGroup.traverse((o) => {
      if (o instanceof THREE.Mesh) {
        o.geometry.dispose();
        (o.material as THREE.Material).dispose();
      }
    });
    this.scene.remove(kc.trailMesh);
    kc.trailMesh.geometry.dispose();
    (kc.trailMesh.material as THREE.Material).dispose();
    this.camera.position.copy(kc.savedCamPos);
    this.camera.rotation.copy(kc.savedCamRot);
    this.camera.fov = kc.savedFov;
    this.camera.updateProjectionMatrix();
    this.killCam = null;
  }

  // ---- Public API called from React UI ----

  public applySettings(s: GameSettings): void {
    this.settings = { ...s };
    this.sound.setEnabled(s.soundEnabled);
    this.applyQualityDpr();
    this.pushHud(true);
  }

  public applySave(nextSave: PlayerSave): void {
    this.save = nextSave;
    this.wave = nextSave.wave;
    const supply = Math.max(0, Math.min(3, nextSave.shelter.supplyLevel || 0));
    this.maxHp = 100 + supply * 25;
    this.hp = Math.min(this.maxHp, this.hp);
    if (nextSave.weapons[nextSave.selectedWeapon]?.unlocked) {
      this.switchWeapon(nextSave.selectedWeapon);
    }
    this.syncAllWeaponAttachments();
    if (this.location === 'shelter' && this.phase !== 'playing') {
      this.loadWorld('shelter');
    } else {
      const bl = Math.max(0, Math.min(3, this.save.shelter.barricadeLevel - 1));
      this.barricadeMaxHp = SHELTER_UPGRADES.barricade.hpByLevel[bl];
      this.barricadeHp = Math.min(this.barricadeMaxHp, Math.max(this.barricadeHp, Math.round(this.barricadeMaxHp * 0.5)));
    }
    this.pushHud(true);
  }

  public startLocation(loc: LocationId): void {
    this.sound.unlock();
    this.sound.playWaveHorn();
    this.syncAllWeaponAttachments();
    const def = LOCATIONS.find((l) => l.id === loc)!;
    this.missionSvdAllowed = def.kind === 'sniper';
    this.scopeZoom = 4;
    this.touchAds = false;
    this.mouseAds = false;
    this.adsBlend = 0;

    this.loadWorld(loc);
    this.refillAllAmmo();
    this.hp = this.maxHp;
    this.reloading = false;
    this.kills = 0;
    this.headshots = 0;
    this.sessionScrap = 0;
    this.combo = 0;
    this.comboTimer = 0;
    this.phase = 'playing';

    if (def.kind === 'sniper') {
      this.weaponId = 'svd';
      WEAPON_ORDER.forEach((wid) => {
        this.viewmodels[wid].root.visible = wid === 'svd';
      });
      this.raidGoalCurrent = 0;
      this.raidGoalTarget = def.goalKills;
      this.pendingSpawns = 0;
      this.spawnTimer = 999;
      this.showBanner(def.vipName ? `ЦЕЛЬ: ${def.vipName.toUpperCase()}` : def.name.toUpperCase());
    } else if (def.kind === 'assault') {
      if (!this.save.weapons[this.weaponId]?.unlocked) {
        this.weaponId = 'ak74m';
      }
      WEAPON_ORDER.forEach((wid) => {
        this.viewmodels[wid].root.visible = wid === this.weaponId;
      });
      this.raidGoalCurrent = 0;
      this.raidGoalTarget = def.goalKills;
      this.pendingSpawns = Math.max(0, def.goalKills - this.zombies.filter((z) => z.alive).length);
      this.spawnTimer = 3.5;
      this.showBanner(def.name.toUpperCase());
    } else if (def.kind === 'defense') {
      if (!this.save.weapons[this.weaponId]?.unlocked) {
        this.weaponId = 'ak74m';
      }
      WEAPON_ORDER.forEach((wid) => {
        this.viewmodels[wid].root.visible = wid === this.weaponId;
      });
      this.wave = this.save.wave;
      this.raidGoalCurrent = 0;
      this.raidGoalTarget = 0;
      this.pendingSpawns = 7 + this.wave * 4;
      this.spawnTimer = 0.6;
      this.showBanner(`ВОЛНА ${this.wave}`);
    } else {
      this.raidGoalCurrent = 0;
      this.raidGoalTarget = def.goalKills;
      this.pendingSpawns = def.goalKills;
      this.spawnTimer = 0.4;
      this.showBanner(def.name.toUpperCase());
    }

    if (!this.settings.touchEnabled) {
      this.requestPointerLock();
    }
    this.pushHud(true);
  }

  public nextDefenseWave(): void {
    this.startLocation('shelter');
  }

  public setPaused(paused: boolean): void {
    if (paused && this.phase === 'playing') {
      this.phase = 'paused';
      this.mouseFire = false;
      this.mouseAds = false;
      if (document.pointerLockElement === this.renderer.domElement) {
        document.exitPointerLock();
      }
      this.pushHud(true);
    } else if (!paused && this.phase === 'paused') {
      this.phase = 'playing';
      this.lastTime = performance.now();
      if (!this.settings.touchEnabled) {
        this.requestPointerLock();
      }
      this.pushHud(true);
    }
  }

  public returnToMenu(): void {
    this.phase = 'menu';
    this.missionSvdAllowed = false;
    this.mouseFire = false;
    this.mouseAds = false;
    this.touchFire = false;
    this.touchAds = false;
    if (document.pointerLockElement === this.renderer.domElement) {
      document.exitPointerLock();
    }
    this.loadWorld('shelter');
    this.pushHud(true);
  }

  public requestPointerLock(): void {
    try {
      void this.renderer.domElement.requestPointerLock?.();
    } catch {
      // ignore inside restricted iframes
    }
  }

  public switchWeapon(id: WeaponId): void {
    const allowed = this.save.weapons[id]?.unlocked || (id === 'svd' && this.missionSvdAllowed);
    if (!allowed || this.weaponId === id) return;
    this.weaponId = id;
    if (this.save.weapons[id]?.unlocked) {
      this.save.selectedWeapon = id;
      this.callbacks.onSaveChange({ ...this.save });
    }
    this.reloading = false;
    this.reloadTimer = 0;
    WEAPON_ORDER.forEach((wid) => {
      this.viewmodels[wid].root.visible = wid === id;
    });
    this.pushHud(true);
  }

  public triggerReload(): void {
    if (this.phase !== 'playing' || this.reloading) return;
    const st = computeWeaponStats(this.weaponId, this.save.weapons[this.weaponId]);
    if (this.ammoMap[this.weaponId] >= st.magSize || this.reserveMap[this.weaponId] <= 0) return;
    this.reloading = true;
    this.reloadDuration = st.reloadSec;
    this.reloadTimer = st.reloadSec;
    this.sound.playReloadStart();
    this.pushHud(true);
  }

  public triggerMedkit(): void {
    if (this.phase !== 'playing' || this.medkits <= 0 || this.hp >= this.maxHp) return;
    this.medkits--;
    this.hp = Math.min(this.maxHp, this.hp + 55);
    this.sound.playMedkit();
    this.showBanner('+55 ЗДОРОВЬЯ');
    this.pushHud(true);
  }

  public toggleScopeZoom(): void {
    if (this.weaponId !== 'svd') return;
    this.scopeZoom = this.scopeZoom === 4 ? 8 : 4;
    this.pushHud(true);
  }

  public triggerGrenade(): void {
    if (this.phase !== 'playing' || this.grenades <= 0) return;
    this.grenades--;
    const mesh = new THREE.Mesh(this.grenadeGeo, new THREE.MeshLambertMaterial({ color: 0x3b4d35 }));
    const fwd = new THREE.Vector3(0, 0, -1).applyEuler(new THREE.Euler(this.pitch, this.yaw, 0, 'YXZ'));
    const startPos = this.camera.position.clone().addScaledVector(fwd, 0.7);
    mesh.position.copy(startPos);
    this.scene.add(mesh);
    this.grenadeObjs.push({
      mesh,
      pos: startPos,
      vel: fwd.multiplyScalar(17.5).add(new THREE.Vector3(0, 5.2, 0)),
      fuse: 1.55,
      bounced: false,
    });
    this.sound.playReloadStart();
    this.pushHud(true);
  }

  // ---- Touch Controls API ----
  public setMoveInput(x: number, y: number): void {
    this.touchMove.x = Math.max(-1, Math.min(1, x));
    this.touchMove.y = Math.max(-1, Math.min(1, y));
  }
  public addLookDelta(dx: number, dy: number): void {
    if (this.phase !== 'playing') return;
    const zoomScale = this.weaponId === 'svd' && this.adsBlend > 0.5 ? (this.scopeZoom === 8 ? 0.19 : 0.34) : this.adsBlend > 0.5 ? 0.58 : 1;
    const s = 0.0044 * this.settings.sensitivity * zoomScale;
    this.yaw -= dx * s;
    this.pitch = Math.max(-1.42, Math.min(1.42, this.pitch - dy * s));
  }
  public setFireInput(down: boolean): void {
    this.sound.unlock();
    this.touchFire = down;
    if (!down) this.semiConsumed = false;
  }
  public toggleAds(): void {
    this.touchAds = !this.touchAds;
  }
  public triggerJump(): void {
    if (this.phase === 'playing' && this.grounded) {
      this.playerVel.y = 8.4;
      this.grounded = false;
      this.crouching = false;
    }
  }
  public triggerSlideOrCrouch(): void {
    if (this.phase !== 'playing') return;
    this.crouching = !this.crouching;
  }
  public setHoldBreath(on: boolean): void {
    this.touchBreath = on;
  }
  public skipKillCam(): void {
    if (!this.killCam) return;
    const kc = this.killCam;
    if (!kc.impacted) {
      kc.impacted = true;
      this.damageZombie(kc.target, kc.damage, kc.isHead, kc.hitPoint);
    }
    this.disposeKillCam();
    if (this.phase === 'playing') {
      this.pushHud(true);
    }
  }

  // ---- Input Events ----
  private handleKeyDown(e: KeyboardEvent): void {
    if (e.code === 'Escape') {
      if (this.phase === 'playing') this.setPaused(true);
      else if (this.phase === 'paused') this.setPaused(false);
      return;
    }
    if (this.phase !== 'playing') return;
    if (this.killCam) {
      if (e.code === 'Space' || e.code === 'Enter') this.skipKillCam();
      return;
    }
    this.keys.add(e.code);
    if (e.code === 'KeyR') this.triggerReload();
    if (e.code === 'KeyG') this.triggerGrenade();
    if (e.code === 'KeyQ' || e.code === 'KeyH') this.triggerMedkit();
    if (e.code === 'KeyZ') this.toggleScopeZoom();
    if (e.code === 'KeyC' || e.code === 'ControlLeft') this.crouching = !this.crouching;
    if (e.code === 'Space' && this.grounded) {
      this.playerVel.y = 8.4;
      this.grounded = false;
      this.crouching = false;
    }
    if (e.code === 'Digit1') this.switchWeapon('ak74m');
    if (e.code === 'Digit2') this.switchWeapon('pm_sil');
    if (e.code === 'Digit3') this.switchWeapon('ks23');
    if (e.code === 'Digit4') this.switchWeapon('rpk');
    if (e.code === 'Digit5') this.switchWeapon('svd');
  }

  private handleKeyUp(e: KeyboardEvent): void {
    this.keys.delete(e.code);
  }

  private handleMouseMove(e: MouseEvent): void {
    if (this.phase !== 'playing' || !this.pointerLocked || this.killCam) return;
    const zoomScale = this.weaponId === 'svd' && this.adsBlend > 0.5 ? (this.scopeZoom === 8 ? 0.19 : 0.34) : this.adsBlend > 0.5 ? 0.58 : 1;
    const s = 0.0021 * this.settings.sensitivity * zoomScale;
    this.yaw -= e.movementX * s;
    this.pitch = Math.max(-1.42, Math.min(1.42, this.pitch - e.movementY * s));
  }

  private handleMouseDown(e: MouseEvent): void {
    if (this.phase !== 'playing') return;
    if ((e.target as HTMLElement)?.closest('button')) return;
    if (this.killCam) {
      this.skipKillCam();
      return;
    }
    this.sound.unlock();
    if (!this.settings.touchEnabled && !this.pointerLocked) {
      this.requestPointerLock();
    }
    if (e.button === 0) {
      this.mouseFire = true;
      this.semiConsumed = false;
    } else if (e.button === 2) {
      this.mouseAds = true;
    }
  }

  private handleMouseUp(e: MouseEvent): void {
    if (e.button === 0) {
      this.mouseFire = false;
      this.semiConsumed = false;
    } else if (e.button === 2) {
      this.mouseAds = false;
    }
  }

  private handleWheel(e: WheelEvent): void {
    if (this.phase !== 'playing') return;
    if (this.weaponId === 'svd' && this.adsBlend > 0.5) {
      this.toggleScopeZoom();
      return;
    }
    const unlocked = WEAPON_ORDER.filter((id) => this.save.weapons[id].unlocked || (id === 'svd' && this.missionSvdAllowed));
    if (unlocked.length <= 1) return;
    const idx = unlocked.indexOf(this.weaponId);
    const next = unlocked[(idx + (e.deltaY > 0 ? 1 : -1) + unlocked.length) % unlocked.length];
    this.switchWeapon(next);
  }

  private handlePointerLockChange(): void {
    this.pointerLocked = document.pointerLockElement === this.renderer.domElement;
    this.callbacks.onPointerLockChange(this.pointerLocked);
    if (!this.pointerLocked && this.phase === 'playing' && !this.settings.touchEnabled) {
      this.mouseFire = false;
      this.mouseAds = false;
    }
  }

  private resize(): void {
    const w = Math.max(1, this.container.clientWidth);
    const h = Math.max(1, this.container.clientHeight);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.vmCamera.aspect = w / h;
    this.vmCamera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
    this.applyQualityDpr();
  }

  private applyQualityDpr(): void {
    const baseDpr = this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, this.settings.quality === 'crisp' ? 2.0 : this.settings.quality === 'balanced' ? 1.5 : 1.0);
    this.renderer.setPixelRatio(Math.max(0.75, baseDpr * (this.isSoftwareGl ? 1 : this.adaptiveScale)));
  }

  private scheduleNextTick(): void {
    if (this.disposed) return;
    if (this.isSoftwareGl) {
      this.afterDraw(() => {
        if (!this.disposed) this.tick(performance.now());
      });
    } else {
      this.rafId = requestAnimationFrame((ts) => this.tick(ts));
    }
  }

  private afterDraw(fn: () => void): void {
    if (this.gl instanceof WebGL2RenderingContext) {
      const gl2 = this.gl;
      const fence = gl2.fenceSync(gl2.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl2.flush();
      const poll = () => {
        if (this.disposed) return;
        const status = fence ? gl2.clientWaitSync(fence, 0, 0) : gl2.ALREADY_SIGNALED;
        if (status === gl2.TIMEOUT_EXPIRED) {
          this.afterDrawTimer = window.setTimeout(poll, 16);
        } else {
          if (fence) gl2.deleteSync(fence);
          this.afterDrawTimer = window.setTimeout(fn, 80);
        }
      };
      this.afterDrawTimer = window.setTimeout(poll, 24);
    } else {
      this.gl.finish();
      this.afterDrawTimer = window.setTimeout(fn, 80);
    }
  }

  private tick(now: number): void {
    if (this.disposed) return;

    // Auto-detect display refresh rate
    if (this.hzLastTs > 0) {
      const d = now - this.hzLastTs;
      if (d > 4 && d < 32) {
        this.hzSamples.push(1000 / d);
        if (this.hzSamples.length > 40) this.hzSamples.shift();
        const avg = this.hzSamples.reduce((a, b) => a + b, 0) / this.hzSamples.length;
        this.detectedHz = avg > 105 ? 120 : avg > 78 ? 90 : 60;
      }
    }
    this.hzLastTs = now;

    // Explicit FPS cap pacing
    if (!this.isSoftwareGl && this.settings.fpsTarget !== 'auto') {
      const minInterval = 1000 / this.settings.fpsTarget;
      if (now - this.lastFrameRun < minInterval - 1.5) {
        this.scheduleNextTick();
        return;
      }
    }
    this.lastFrameRun = now;

    const dt = Math.min(0.05, Math.max(0.001, (now - this.lastTime) / 1000));
    this.lastTime = now;
    this.elapsed += dt;

    // FPS counter & gentle adaptive DPR
    this.fpsAccum += dt;
    this.fpsFrames++;
    if (this.fpsAccum >= 0.5) {
      this.currentFps = Math.round(this.fpsFrames / this.fpsAccum);
      const target = this.settings.fpsTarget === 'auto' ? this.detectedHz : this.settings.fpsTarget;
      if (!this.isSoftwareGl && this.phase === 'playing') {
        if (this.currentFps < target * 0.72) {
          this.lowFpsStreak++;
          this.highFpsStreak = 0;
          if (this.lowFpsStreak >= 2 && this.adaptiveScale > 0.76) {
            this.adaptiveScale = Math.max(0.75, this.adaptiveScale - 0.1);
            this.applyQualityDpr();
            this.lowFpsStreak = 0;
          }
        } else if (this.currentFps >= target * 0.94) {
          this.highFpsStreak++;
          this.lowFpsStreak = 0;
          if (this.highFpsStreak >= 4 && this.adaptiveScale < 1.0) {
            this.adaptiveScale = Math.min(1.0, this.adaptiveScale + 0.08);
            this.applyQualityDpr();
            this.highFpsStreak = 0;
          }
        }
      }
      this.fpsAccum = 0;
      this.fpsFrames = 0;
    }

    if (this.world) {
      this.world.clouds.forEach((c, i) => {
        c.position.x += dt * (0.9 + (i % 3) * 0.35);
        if (c.position.x > 85) c.position.x = -85;
      });
      if (this.world.campfireLight) {
        this.world.campfireLight.intensity = 8.2 + Math.sin(this.elapsed * 11) * 1.4 + Math.cos(this.elapsed * 19) * 0.8;
      }
    }

    if (this.phase === 'menu') {
      // Forest showcase orbit framing concrete barriers, wooden stakes, live ally, campfire & bunker
      this.legsRig.root.visible = false;
      const t = this.elapsed * 0.16;
      this.camera.position.set(Math.sin(t) * 6.8 + 1.2, 2.85 + Math.sin(t * 1.5) * 0.25, 16.2 + Math.cos(t) * 1.6);
      this.camera.lookAt(-0.4, 1.3, 6.5);
      if (this.world?.allies[0]) {
        this.world.allies[0].upperBody.position.y = 0.9 + Math.sin(this.elapsed * 2.1) * 0.02;
      }
      this.vmScene.visible = false;
    } else if (this.phase === 'playing') {
      if (this.killCam) {
        this.vmScene.visible = false;
        this.legsRig.root.visible = false;
        this.updateKillCam(dt);
        this.updateVfx(dt);
      } else {
        const scoped = this.weaponId === 'svd' && this.adsBlend > 0.72;
        this.vmScene.visible = !scoped;
        this.legsRig.root.visible = !scoped;
        this.updatePlayer(dt);
        this.updateWeapon(dt);
        this.updateStealth(dt);
        this.updateSpawning(dt);
        this.updateTurrets(dt);
        this.updateAllies(dt);
        this.updateMines();
        this.updateZombies(dt);
        this.updateGrenades(dt);
        this.updateAcids(dt);
        this.updateVfx(dt);
      }
    } else {
      this.vmScene.visible = this.phase === 'paused';
      this.updateVfx(dt);
    }

    // Two-pass crisp render: World then Viewmodel overlay
    this.renderer.clear();
    this.renderer.render(this.scene, this.camera);
    if (this.vmScene.visible) {
      this.renderer.clearDepth();
      this.renderer.render(this.vmScene, this.vmCamera);
    }

    if (now - this.lastHudPush >= 66) {
      this.pushHud(false);
      this.lastHudPush = now;
    }

    this.scheduleNextTick();
  }

  private updatePlayer(dt: number): void {
    const moveF = (this.keys.has('KeyW') ? 1 : 0) - (this.keys.has('KeyS') ? 1 : 0) - this.touchMove.y;
    const moveR = (this.keys.has('KeyD') ? 1 : 0) - (this.keys.has('KeyA') ? 1 : 0) + this.touchMove.x;
    const mag = Math.hypot(moveF, moveR);
    const nf = mag > 1 ? moveF / mag : moveF;
    const nr = mag > 1 ? moveR / mag : moveR;

    const adsNow = this.mouseAds || this.touchAds;
    this.sprinting = this.keys.has('ShiftLeft') && nf > 0.3 && !adsNow && !this.crouching;
    const speed = this.crouching ? 4.1 : adsNow ? 4.4 : this.sprinting ? 8.6 : 6.4;

    const sinY = Math.sin(this.yaw);
    const cosY = Math.cos(this.yaw);
    const wishX = (-sinY * nf + cosY * nr) * speed;
    const wishZ = (-cosY * nf - sinY * nr) * speed;

    this.playerVel.x += (wishX - this.playerVel.x) * Math.min(1, dt * 14);
    this.playerVel.z += (wishZ - this.playerVel.z) * Math.min(1, dt * 14);

    // Move & collide against world AABBs
    const nextX = this.playerPos.x + this.playerVel.x * dt;
    if (!this.collidesXZ(nextX, this.playerPos.z)) this.playerPos.x = nextX;
    else this.playerVel.x = 0;

    const nextZ = this.playerPos.z + this.playerVel.z * dt;
    if (!this.collidesXZ(this.playerPos.x, nextZ)) this.playerPos.z = nextZ;
    else this.playerVel.z = 0;

    // Arena bounds from worldBuilder
    const b = this.world?.bounds ?? { minX: -7.2, maxX: 7.2, minZ: 12.1, maxZ: 19.3 };
    this.playerPos.x = Math.max(b.minX, Math.min(b.maxX, this.playerPos.x));
    this.playerPos.z = Math.max(b.minZ, Math.min(b.maxZ, this.playerPos.z));

    // Jump & gravity relative to arena base floor (elevated rooftop for sniper!)
    this.playerVel.y -= GRAVITY * dt;
    this.playerPos.y += this.playerVel.y * dt;
    if (this.playerPos.y <= this.baseFloorY) {
      this.playerPos.y = this.baseFloorY;
      this.playerVel.y = 0;
      this.grounded = true;
    }

    const targetEye = this.crouching ? PLAYER_EYE_CROUCH : PLAYER_EYE_STAND;
    this.eyeY += (targetEye - this.eyeY) * Math.min(1, dt * 12);

    const hSpeed = Math.hypot(this.playerVel.x, this.playerVel.z);
    if (this.grounded && hSpeed > 0.6) {
      this.bobTime += dt * (this.sprinting ? 13.5 : 9.2);
      this.footstepTimer -= dt;
      if (this.footstepTimer <= 0) {
        this.sound.playFootstep(this.sprinting);
        this.footstepTimer = this.sprinting ? 0.29 : 0.42;
      }
    }

    // Recoil spring decay
    this.pitch = Math.max(-1.42, Math.min(1.42, this.pitch + this.recoilPitchVel * dt));
    this.yaw += this.recoilYawVel * dt;
    this.recoilPitchVel *= Math.exp(-16 * dt);
    this.recoilYawVel *= Math.exp(-16 * dt);
    this.screenShake *= Math.exp(-14 * dt);

    const shakeX = (Math.random() - 0.5) * this.screenShake * 0.08;
    const shakeY = (Math.random() - 0.5) * this.screenShake * 0.08;
    const bobY = this.grounded && hSpeed > 0.6 ? Math.sin(this.bobTime) * (this.sprinting ? 0.055 : 0.028) : 0;

    this.camera.position.set(this.playerPos.x + shakeX, this.playerPos.y + this.eyeY + bobY + shakeY, this.playerPos.z);
    this.camera.rotation.order = 'YXZ';
    this.camera.rotation.y = this.yaw;
    this.camera.rotation.x = this.pitch;
    this.camera.rotation.z = -nr * 0.022;

    // Sync visible lower-body legs & boots!
    this.legsRig.root.position.set(this.playerPos.x, this.playerPos.y, this.playerPos.z);
    this.legsRig.root.rotation.y = this.yaw;
    const stride = this.grounded && hSpeed > 0.6 ? Math.sin(this.bobTime) * 0.42 : 0;
    this.legsRig.leftLeg.rotation.x = stride;
    this.legsRig.rightLeg.rotation.x = -stride;
  }

  private collidesXZ(x: number, z: number, actorY = this.playerPos.y): boolean {
    if (!this.world) return false;
    for (let i = 0; i < this.world.colliders.length; i++) {
      const c = this.world.colliders[i];
      if (actorY >= c.maxY - 0.15) continue;
      if (actorY + 1.5 <= c.minY) continue;
      if (x + PLAYER_RADIUS > c.minX && x - PLAYER_RADIUS < c.maxX && z + PLAYER_RADIUS > c.minZ && z - PLAYER_RADIUS < c.maxZ) {
        return true;
      }
    }
    return false;
  }

  private updateWeapon(dt: number): void {
    const st = computeWeaponStats(this.weaponId, this.save.weapons[this.weaponId]);
    const rig = this.viewmodels[this.weaponId];

    const adsWant = this.mouseAds || this.touchAds;
    this.adsBlend += ((adsWant && !this.reloading ? 1 : 0) - this.adsBlend) * Math.min(1, dt * 15);
    const desiredAdsFov = this.weaponId === 'svd' ? (this.scopeZoom === 8 ? 9.5 : 18) : st.adsFov;
    const targetFov = 74 + (desiredAdsFov - 74) * this.adsBlend + (this.sprinting ? 4.5 : 0);
    if (Math.abs(this.camera.fov - targetFov) > 0.05) {
      this.camera.fov += (targetFov - this.camera.fov) * Math.min(1, dt * 14);
      this.camera.updateProjectionMatrix();
    }

    // Hold breath stabilization & gentle sniper breathing sway
    if (this.weaponId === 'svd' && adsWant && !this.reloading) {
      const breathKey = this.keys.has('ShiftLeft') || this.keys.has('ShiftRight') || this.touchBreath;
      if (breathKey && this.breathPct > 0.03) {
        this.holdingBreath = true;
        this.breathPct = Math.max(0, this.breathPct - dt * 0.24);
      } else {
        this.holdingBreath = false;
        this.breathPct = Math.min(1, this.breathPct + dt * 0.18);
      }
      this.swayTime += dt;
      const swayMult = this.holdingBreath ? 0.1 : 1.0;
      const zoomMult = this.scopeZoom === 8 ? 0.65 : 1.0;
      this.yaw += Math.sin(this.swayTime * 1.15) * 0.00055 * swayMult * zoomMult;
      this.pitch = Math.max(-1.42, Math.min(1.42, this.pitch + Math.cos(this.swayTime * 1.85) * 0.00062 * swayMult * zoomMult));
    } else {
      this.holdingBreath = false;
      this.breathPct = Math.min(1, this.breathPct + dt * 0.25);
    }

    if (this.reloading) {
      this.reloadTimer -= dt;
      if (this.reloadTimer <= 0) {
        const need = st.magSize - this.ammoMap[this.weaponId];
        const take = Math.min(need, this.reserveMap[this.weaponId]);
        this.ammoMap[this.weaponId] += take;
        this.reserveMap[this.weaponId] -= take;
        this.reloading = false;
        this.sound.playReloadDone();
      }
    }

    this.fireCooldown = Math.max(0, this.fireCooldown - dt);
    this.spreadBloom = Math.max(0, this.spreadBloom - dt * 0.08);
    this.kickZ *= Math.exp(-16 * dt);
    this.kickPitch *= Math.exp(-15 * dt);

    if (this.muzzleFlashTimer > 0) {
      this.muzzleFlashTimer -= dt;
      if (this.muzzleFlashTimer <= 0) rig.muzzleFlash.visible = false;
    }

    const firing = this.mouseFire || this.touchFire;
    if (firing && !this.reloading && this.fireCooldown <= 0) {
      if (st.auto || !this.semiConsumed) {
        if (this.ammoMap[this.weaponId] > 0) {
          this.fireWeapon();
          if (!st.auto) this.semiConsumed = true;
        } else {
          this.triggerReload();
        }
      }
    }

    // Viewmodel sway, recoil, reload tilt & shotgun pump cycle!
    const hSpeed = Math.hypot(this.playerVel.x, this.playerVel.z);
    const swayAmt = (1 - this.adsBlend * 0.78) * Math.min(1, hSpeed / 6);
    const swayX = Math.cos(this.bobTime * 0.5) * 0.011 * swayAmt;
    const swayY = Math.abs(Math.sin(this.bobTime * 0.5)) * -0.012 * swayAmt;
    const reloadTilt = this.reloading ? Math.sin((1 - this.reloadTimer / this.reloadDuration) * Math.PI) : 0;

    rig.root.position.lerpVectors(rig.hipPos, rig.adsPos, this.adsBlend);
    rig.root.position.x += swayX;
    rig.root.position.y += swayY - reloadTilt * 0.09;
    rig.root.position.z += this.kickZ;

    rig.root.rotation.set(
      THREE.MathUtils.lerp(rig.hipRot.x, rig.adsRot.x, this.adsBlend) + this.kickPitch - reloadTilt * 0.36,
      THREE.MathUtils.lerp(rig.hipRot.y, rig.adsRot.y, this.adsBlend) + reloadTilt * 0.25,
      THREE.MathUtils.lerp(rig.hipRot.z, rig.adsRot.z, this.adsBlend) + reloadTilt * 0.45
    );

    if (rig.bolt) rig.bolt.position.z = -0.04 + this.kickZ * 0.55;
    if (rig.pump) {
      const pumpBack = this.fireCooldown > 0.25 && this.fireCooldown < 0.55 ? Math.sin((this.fireCooldown - 0.25) / 0.3 * Math.PI) : 0;
      rig.pump.position.z = -0.29 + pumpBack * 0.1;
    }
    if (rig.magPivot) {
      rig.magPivot.position.y = (this.weaponId === 'pm_sil' ? -0.06 : -0.035) - reloadTilt * 0.18;
    }

    if (this.comboTimer > 0) {
      this.comboTimer -= dt;
      if (this.comboTimer <= 0) this.combo = 0;
    }
  }

  private fireWeapon(): void {
    const cfg = WEAPON_CONFIGS[this.weaponId];
    const st = computeWeaponStats(this.weaponId, this.save.weapons[this.weaponId]);
    const rig = this.viewmodels[this.weaponId];

    this.ammoMap[this.weaponId]--;
    this.fireCooldown = 60 / st.rpm;
    this.muzzleFlashTimer = 0.045;
    rig.muzzleFlash.visible = !st.hasSup;
    rig.muzzleFlash.rotation.z = Math.random() * Math.PI * 2;
    this.kickZ = st.kickZ;
    this.kickPitch = st.kickPitch;
    this.recoilPitchVel += st.recoilPitch * (14 + Math.random() * 4);
    this.recoilYawVel += (Math.random() - 0.5) * st.recoilYaw * 16;
    this.screenShake = Math.min(1, this.screenShake + (this.weaponId === 'ks23' ? 0.65 : this.weaponId === 'svd' ? 0.42 : 0.24));
    this.spreadBloom = Math.min(0.045, this.spreadBloom + 0.008);
    this.sound.playShot(this.weaponId, st.hasSup);

    // Alert nearby corporate enemies & update stealth on gunshot
    const def = LOCATIONS.find((l) => l.id === this.location)!;
    const hearRange = st.hasSup ? 30 : 88;
    if (def.kind === 'sniper') {
      this.stealthLevel = Math.min(100, this.stealthLevel + (st.hasSup ? 22 : 52));
    }
    for (const z of this.zombies) {
      if (z.alive && z.isHuman && !z.alerted && z.root.position.distanceTo(this.playerPos) < hearRange) {
        z.alerted = true;
      }
    }

    // Build raycast target list with ONLY visible world + live zombie meshes
    const targets: THREE.Object3D[] = [];
    if (this.world) {
      for (let i = 0; i < this.world.hitMeshes.length; i++) {
        const m = this.world.hitMeshes[i];
        if (m.visible && (!m.parent || m.parent.visible)) targets.push(m);
      }
    }
    for (let i = 0; i < this.zombies.length; i++) {
      const z = this.zombies[i];
      if (z.alive) targets.push(...z.hitMeshes);
    }

    const spread = THREE.MathUtils.lerp(st.spreadHip, st.spreadAds, this.adsBlend) + this.spreadBloom * (1 - this.adsBlend * 0.6);

    rig.muzzleWorldAnchor.getWorldPosition(_v1);
    const muzzleOrigin = this.camera.position.clone().add(
      new THREE.Vector3(0.22 * (1 - this.adsBlend), -0.14 * (1 - this.adsBlend * 0.4), -0.55).applyEuler(this.camera.rotation)
    );

    // Sniper mode uses curved ballistic march (gravity drop + crosswind deflection) + slow-mo VIP kill-cam!
    if (def.kind === 'sniper' && this.weaponId === 'svd') {
      this.screenCenter.set((Math.random() - 0.5) * 2 * spread, (Math.random() - 0.5) * 2 * spread);
      this.raycaster.setFromCamera(this.screenCenter, this.camera);
      const origin = this.raycaster.ray.origin.clone();
      const baseDir = this.raycaster.ray.direction.clone().normalize();
      const rightVec = new THREE.Vector3().crossVectors(baseDir, new THREE.Vector3(0, 1, 0)).normalize();

      const steps = 14;
      const segLen = st.range / steps;
      const arcPoint = (dist: number) => {
        const t = dist / 95;
        const drop = 0.42 * this.gravityFactor * t * t;
        const drift = this.windX * 0.085 * t * t;
        return origin.clone().addScaledVector(baseDir, dist).addScaledVector(rightVec, drift).add(new THREE.Vector3(0, -drop, 0));
      };

      let prev = origin.clone();
      let endPoint = arcPoint(st.range);
      for (let s = 1; s <= steps; s++) {
        const curr = arcPoint(s * segLen);
        const segVec = curr.clone().sub(prev);
        const dist = segVec.length();
        this.raycaster.set(prev, segVec.normalize());
        this.raycaster.far = dist + 0.05;
        const hits = this.raycaster.intersectObjects(targets, false);
        if (hits.length > 0) {
          const hit = hits[0];
          endPoint = hit.point.clone();
          const ud = hit.object.userData;
          if (ud?.enemyId) {
            const z = this.zombies.find((e) => e.id === ud.enemyId && e.alive);
            if (z) {
              const isHead = Boolean(ud.isHead);
              const dmg = Math.round(st.damage * (isHead ? st.headshotMult : 1));
              const totalDist = hit.point.distanceTo(origin);
              if (z.isVip && z.hp - dmg <= 0 && !this.killCam) {
                const t = totalDist / 95;
                this.startKillCam(
                  origin,
                  hit.point.clone(),
                  rightVec,
                  this.windX * 0.085 * t * t,
                  0.42 * this.gravityFactor * t * t,
                  totalDist,
                  z,
                  isHead,
                  dmg
                );
                return;
              }
              this.damageZombie(z, dmg, isHead, hit.point);
            }
          } else if (ud?.barrelId && this.world) {
            const barrel = this.world.barrels.find((b) => b.id === ud.barrelId && !b.exploded);
            if (barrel) {
              barrel.hp -= st.damage;
              this.spawnSparks(hit.point, 0xffaa33, 5);
              if (barrel.hp <= 0) this.explodeBarrel(barrel);
            }
          } else {
            this.spawnSparks(hit.point, 0xe8d9b8, 3);
          }
          break;
        }
        prev = curr;
      }
      this.spawnTracer(muzzleOrigin, endPoint, cfg.muzzleColor, 0.09);
      return;
    }

    for (let p = 0; p < st.pellets; p++) {
      this.screenCenter.set((Math.random() - 0.5) * 2 * spread, (Math.random() - 0.5) * 2 * spread);
      this.raycaster.setFromCamera(this.screenCenter, this.camera);
      this.raycaster.far = st.range;
      const hits = this.raycaster.intersectObjects(targets, false);

      let endPoint = _v2.copy(this.raycaster.ray.origin).addScaledVector(this.raycaster.ray.direction, st.range);
      if (hits.length > 0) {
        const hit = hits[0];
        endPoint.copy(hit.point);
        const ud = hit.object.userData;
        if (ud?.enemyId) {
          const z = this.zombies.find((e) => e.id === ud.enemyId && e.alive);
          if (z) {
            const isHead = Boolean(ud.isHead);
            const dmg = Math.round(st.damage * (isHead ? st.headshotMult : 1));
            this.damageZombie(z, dmg, isHead, hit.point);
          }
        } else if (ud?.barrelId && this.world) {
          const barrel = this.world.barrels.find((b) => b.id === ud.barrelId && !b.exploded);
          if (barrel) {
            barrel.hp -= st.damage;
            this.spawnSparks(hit.point, 0xffaa33, 5);
            if (barrel.hp <= 0) this.explodeBarrel(barrel);
          }
        } else {
          this.spawnSparks(hit.point, 0xe8d9b8, 3);
        }
      }

      if (p < 3) {
        this.spawnTracer(muzzleOrigin, endPoint, cfg.muzzleColor, 0.055);
      }
    }
  }

  private startKillCam(
    from: THREE.Vector3,
    to: THREE.Vector3,
    rightVec: THREE.Vector3,
    windDrift: number,
    dropY: number,
    dist: number,
    target: ZombieEntity,
    isHead: boolean,
    damage: number
  ): void {
    const bulletGroup = new THREE.Group();
    const brassMat = new THREE.MeshStandardMaterial({ color: 0xd4a442, metalness: 0.85, roughness: 0.25, emissive: 0x3b2606 });
    const copperMat = new THREE.MeshStandardMaterial({ color: 0xc97338, metalness: 0.82, roughness: 0.28, emissive: 0x2b1204 });
    const casing = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.036, 0.16, 10), brassMat);
    casing.rotation.x = Math.PI / 2;
    bulletGroup.add(casing);
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.031, 0.11, 10), copperMat);
    tip.rotation.x = Math.PI / 2;
    tip.position.z = 0.135;
    bulletGroup.add(tip);
    bulletGroup.position.copy(from);
    this.scene.add(bulletGroup);

    const trailMat = new THREE.MeshBasicMaterial({ color: 0xffe8b0, transparent: true, opacity: 0.32, depthWrite: false });
    const trailMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.048, 2.6, 8), trailMat);
    trailMesh.position.copy(from);
    this.scene.add(trailMesh);

    this.killCam = {
      from,
      to,
      rightVec: rightVec.clone(),
      windDrift,
      dropY,
      dist,
      progress: 0,
      holding: false,
      holdTimer: 0,
      impacted: false,
      target,
      isHead,
      damage,
      hitPoint: to.clone(),
      bulletGroup,
      trailMesh,
      savedCamPos: this.camera.position.clone(),
      savedCamRot: this.camera.rotation.clone(),
      savedFov: this.camera.fov,
    };
    this.camera.fov = 52;
    this.camera.updateProjectionMatrix();
    this.pushHud(true);
  }

  private updateKillCam(dt: number): void {
    const kc = this.killCam;
    if (!kc) return;

    const evalPos = (t: number) => {
      const p = _v1.lerpVectors(kc.from, kc.to, t);
      p.y -= kc.dropY * t * t;
      p.addScaledVector(kc.rightVec, kc.windDrift * t * t);
      return p;
    };

    if (!kc.holding) {
      // Dramatic slow-mo launch -> smooth cruise -> high-speed punch into target!
      const speed = kc.progress < 0.18 ? 0.14 : kc.progress < 0.55 ? 0.34 : 0.85;
      kc.progress = Math.min(1, kc.progress + dt * speed);
      const bp = evalPos(kc.progress).clone();
      const nextP = evalPos(Math.min(1, kc.progress + 0.02)).clone();
      const dir = nextP.sub(bp);
      if (dir.lengthSq() > 0.00001) dir.normalize();
      else dir.set(0, 0, -1);

      kc.bulletGroup.position.copy(bp);
      kc.bulletGroup.lookAt(bp.clone().add(dir));
      kc.bulletGroup.rotateZ(this.elapsed * 22);

      // Trail behind bullet
      kc.trailMesh.position.copy(bp).addScaledVector(dir, -1.35);
      kc.trailMesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);

      // Dynamic side-chase camera sweeping closer before impact
      const sideAmt = kc.progress < 0.72 ? 0.52 : THREE.MathUtils.lerp(0.52, 0.28, (kc.progress - 0.72) / 0.28);
      const backAmt = kc.progress < 0.72 ? 0.78 : THREE.MathUtils.lerp(0.78, 0.52, (kc.progress - 0.72) / 0.28);
      const camPos = bp.clone().addScaledVector(kc.rightVec, sideAmt).addScaledVector(dir, -backAmt).add(new THREE.Vector3(0, 0.12, 0));
      this.camera.position.copy(camPos);
      this.camera.lookAt(bp.clone().addScaledVector(dir, 1.4));

      if (kc.progress >= 1) {
        kc.holding = true;
        kc.holdTimer = 0.9;
        kc.bulletGroup.visible = false;
        kc.trailMesh.visible = false;
        if (!kc.impacted) {
          kc.impacted = true;
          this.damageZombie(kc.target, kc.damage, kc.isHead, kc.hitPoint);
          this.screenShake = 0.45;
        }
      }
    } else {
      kc.holdTimer -= dt;
      // Dramatic close-up orbit around impact point while gore settles
      const ang = (0.9 - kc.holdTimer) * 0.65;
      const orbitPos = kc.hitPoint
        .clone()
        .addScaledVector(kc.rightVec, Math.cos(ang) * 2.1)
        .addScaledVector(_v2.subVectors(kc.from, kc.to).normalize(), Math.sin(ang) * 1.4 + 1.4)
        .add(new THREE.Vector3(0, 0.35, 0));
      this.camera.position.copy(orbitPos);
      this.camera.lookAt(kc.hitPoint);
      if (kc.holdTimer <= 0) {
        this.disposeKillCam();
        this.pushHud(true);
      }
    }
  }

  private updateStealth(dt: number): void {
    const def = LOCATIONS.find((l) => l.id === this.location)!;
    if (def.kind !== 'sniper') {
      this.stealthLevel = 0;
      this.stealthState = 'hidden';
      return;
    }
    const alertedGuards = this.zombies.filter((z) => z.alive && z.isHuman && z.alerted).length;
    if (this.crouching) {
      // Crouching behind the concrete parapet hides your silhouette and cools suspicion!
      this.stealthLevel = Math.max(0, this.stealthLevel - dt * 18);
    } else if (alertedGuards > 0) {
      this.stealthLevel = Math.min(100, this.stealthLevel + dt * Math.min(14, 3 + alertedGuards * 2.2));
    } else {
      this.stealthLevel = Math.max(0, this.stealthLevel - dt * 10);
    }
    this.stealthState = this.stealthLevel >= 70 ? 'alert' : this.stealthLevel >= 30 ? 'suspicious' : 'hidden';
  }

  private damageZombie(z: ZombieEntity, dmg: number, isHead: boolean, hitPoint: THREE.Vector3): void {
    z.hp -= dmg;
    if (z.isHuman) z.alerted = true;
    z.hitFlashTimer = 0.09;
    z.materials.forEach((m) => m.emissive.setHex(0xffffff));

    const killed = z.hp <= 0;
    this.hitmarkerAt = performance.now();
    this.hitmarkerHead = isHead;
    this.hitmarkerKill = killed;
    this.sound.playHit(isHead, killed);
    // Juicy crimson blood spray on EVERY hit!
    this.spawnSparks(hitPoint, isHead ? 0xdc2626 : 0x7f1d1d, isHead ? 9 : 5);
    this.addFloatingDamage(hitPoint, isHead ? `${dmg}!` : `${dmg}`, isHead, killed);

    if (killed) {
      z.alive = false;
      const isBrutalKill = isHead || this.weaponId === 'ks23' || dmg >= 85 || z.kind === 'bomber';
      this.onZombieKilled(z, isHead);

      if (z.kind === 'bomber') {
        // Bomber detonates violently & clears nearby horde!
        const bp = z.root.position.clone().add(new THREE.Vector3(0, 1.0, 0));
        this.spawnGoreExplosion(z, bp, 1.4);
        z.root.visible = false;
        z.deathTimer = 0.01;
        this.doExplosion(bp, 6.2, 220);
      } else if (isBrutalKill) {
        // LITERAL GORE DISMEMBERMENT: head, limbs & meaty chunks fly everywhere + blood pool!
        this.spawnGoreExplosion(z, hitPoint, this.weaponId === 'ks23' ? 1.35 : 1.05);
        this.sound.playGoreSplat();
        z.root.visible = false;
        z.deathTimer = 0.01;
      } else {
        this.spawnBloodPool(z.root.position.x, z.root.position.z, 0.85);
        z.deathTimer = 1.6;
        z.deathVel.copy(z.root.position).sub(this.playerPos).setY(0).normalize().multiplyScalar(3.4);
        z.deathVel.y = 3.2;
        z.deathSpin = (Math.random() - 0.5) * 6;
      }
    }
  }

  private spawnBloodPool(x: number, z: number, scale: number): void {
    if (this.bloodPools.length >= 24) {
      const old = this.bloodPools.shift();
      if (old) {
        this.scene.remove(old);
        (old.material as THREE.Material).dispose();
      }
    }
    const mat = new THREE.MeshBasicMaterial({ color: 0x6e0d0d, transparent: true, opacity: 0.78, depthWrite: false });
    const pool = new THREE.Mesh(this.bloodPoolGeo, mat);
    pool.rotation.x = -Math.PI / 2;
    pool.position.set(x, 0.045, z);
    pool.scale.set(scale * (0.8 + Math.random() * 0.45), scale * (0.8 + Math.random() * 0.45), 1);
    this.scene.add(pool);
    this.bloodPools.push(pool);
  }

  private spawnGoreExplosion(z: ZombieEntity, center: THREE.Vector3, power: number): void {
    this.spawnBloodPool(z.root.position.x, z.root.position.z, 1.15 * power);
    const colors = [0x991b1b, 0x7f1d1d, 0xdc2626, z.skinHex, z.shirtHex, 0xe5e0d5];
    const gibCount = Math.round(14 * power);
    for (let i = 0; i < gibCount; i++) {
      const col = colors[i % colors.length];
      const mat = new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 1 });
      const mesh = new THREE.Mesh(this.particleGeo, mat);
      const isChunk = i < 6;
      mesh.position.copy(center).add(new THREE.Vector3((Math.random() - 0.5) * 0.4, (Math.random() - 0.5) * 0.4, (Math.random() - 0.5) * 0.4));
      if (isChunk) mesh.scale.set(1.3 + Math.random() * 0.9, 1.0 + Math.random() * 0.8, 1.1 + Math.random() * 0.8);
      else mesh.scale.setScalar(0.55 + Math.random() * 0.65);
      this.scene.add(mesh);
      this.particles.push({
        mesh,
        vel: new THREE.Vector3(
          (Math.random() - 0.5) * 11 * power,
          3.2 + Math.random() * 6.5 * power,
          (Math.random() - 0.5) * 11 * power
        ),
        life: isChunk ? 1.15 + Math.random() * 0.4 : 0.45 + Math.random() * 0.35,
        maxLife: isChunk ? 1.5 : 0.8,
        grav: 20,
      });
    }
  }

  private onZombieKilled(z: ZombieEntity, isHead: boolean): void {
    this.kills++;
    if (isHead) this.headshots++;
    this.combo++;
    this.comboTimer = 4.2;

    const bonus = Math.min(20, this.combo * 2) + (isHead ? 5 : 0);
    const earned = z.scrapReward + bonus;
    this.sessionScrap += earned;
    this.save.scrap += earned;
    this.save.totalKills++;
    this.callbacks.onSaveChange({ ...this.save });

    const label =
      z.kind === 'corp_vip'
        ? 'ЦЕЛЬ (ВИП)'
        : z.kind === 'corp_heavy'
        ? 'Тяжёлый боец'
        : z.kind === 'corp_guard'
        ? 'Охранник'
        : z.kind === 'brute'
        ? 'Громила'
        : z.kind === 'bomber'
        ? 'Подрывник'
        : z.kind === 'spitter'
        ? 'Кислотник'
        : z.kind === 'runner'
        ? 'Бегун'
        : 'Зомби';
    this.killFeed.unshift({ id: this.nextUiId++, text: `${label} +${earned} лом`, isHead, at: performance.now() });
    if (this.killFeed.length > 4) this.killFeed.pop();

    const def = LOCATIONS.find((l) => l.id === this.location)!;
    if (def.kind === 'sniper') {
      if (z.isVip) {
        this.raidGoalCurrent++;
        if (this.raidGoalCurrent >= this.raidGoalTarget) {
          this.completeRaid();
        }
      }
    } else if (def.kind !== 'defense') {
      this.raidGoalCurrent++;
      if (this.raidGoalCurrent >= this.raidGoalTarget) {
        this.completeRaid();
      }
    }
  }

  private completeRaid(): void {
    const def = LOCATIONS.find((l) => l.id === this.location)!;
    this.sessionScrap += def.rewardScrap;
    this.save.scrap += def.rewardScrap;
    if (!this.save.completedRaids.includes(this.location)) {
      this.save.completedRaids.push(this.location);
    }
    if (def.kind === 'sniper' && typeof def.sniperIndex === 'number') {
      this.save.sniperStage = Math.max(this.save.sniperStage, def.sniperIndex + 1);
    }
    if (def.kind === 'assault' && typeof def.assaultIndex === 'number') {
      this.save.assaultStage = Math.max(this.save.assaultStage, def.assaultIndex + 1);
    }
    this.save.storyStage = Math.max(this.save.storyStage, def.storyChapter + 1);
    this.callbacks.onSaveChange({ ...this.save });
    this.phase = 'raid_win';
    this.sound.playUpgrade();
    if (document.pointerLockElement === this.renderer.domElement) document.exitPointerLock();
    this.pushHud(true);
  }

  private explodeBarrel(barrel: { mesh: THREE.Group; colliderIdx: number; pos: THREE.Vector3; exploded: boolean }): void {
    if (barrel.exploded) return;
    barrel.exploded = true;
    barrel.mesh.visible = false;
    if (this.world && this.world.colliders[barrel.colliderIdx]) {
      this.world.colliders[barrel.colliderIdx] = { minX: 9999, maxX: 9999, minY: 9999, maxY: 9999, minZ: 9999, maxZ: 9999 };
    }
    this.doExplosion(barrel.pos, 7.2, 260);
  }

  private doExplosion(center: THREE.Vector3, radius: number, maxDmg: number): void {
    this.sound.playExplosion();
    this.screenShake = Math.min(1.5, this.screenShake + 1.0);
    this.spawnSparks(center, 0xff7b00, 22);
    this.spawnSparks(center, 0xffe066, 12);

    this.zombies.forEach((z) => {
      if (!z.alive) return;
      const d = z.root.position.distanceTo(center);
      if (d <= radius) {
        const dmg = Math.round(maxDmg * (1 - d / (radius * 1.15)));
        this.damageZombie(z, dmg, false, z.root.position.clone().add(new THREE.Vector3(0, 1.2, 0)));
      }
    });
  }

  private updateSpawning(dt: number): void {
    if (!this.world || this.phase !== 'playing') return;
    const def = LOCATIONS.find((l) => l.id === this.location)!;
    if (def.kind === 'sniper') return;

    const aliveCount = this.zombies.filter((z) => z.alive).length;
    if (this.pendingSpawns > 0 && aliveCount < 14 && this.world.spawnPoints.length > 0) {
      this.spawnTimer -= dt;
      if (this.spawnTimer <= 0) {
        const sp = this.world.spawnPoints[Math.floor(Math.random() * this.world.spawnPoints.length)];
        const pos = new THREE.Vector3(sp.x + (Math.random() - 0.5) * 2.5, sp.y || 0, sp.z + (Math.random() - 0.5) * 2);
        if (def.kind === 'assault') {
          const cKind = Math.random() > 0.72 ? 'corp_heavy' : 'corp_guard';
          const c = createCorpEnemy(this.nextEnemyId++, cKind, pos);
          c.alerted = true;
          this.scene.add(c.root);
          this.zombies.push(c);
          this.pendingSpawns--;
          this.spawnTimer = 2.6;
        } else {
          const r = Math.random();
          let kind: ZombieKind = 'walker';
          const w = this.location === 'shelter' ? this.wave : 3;
          if (w >= 2 && r > 0.66) kind = 'runner';
          if (w >= 2 && r > 0.82) kind = 'spitter';
          if (w >= 2 && r > 0.9) kind = 'bomber';
          if (w >= 3 && r > 0.94) kind = 'brute';
          const waveScale = 1 + (w - 1) * 0.14;
          const z = createZombie(this.nextEnemyId++, kind, pos, waveScale);
          this.scene.add(z.root);
          this.zombies.push(z);
          this.pendingSpawns--;
          this.spawnTimer = Math.max(0.55, 1.55 - w * 0.1);
        }
      }
    }

    if (this.location === 'shelter' && this.pendingSpawns === 0 && aliveCount === 0) {
      const waveBonus = 80 + this.wave * 35;
      this.sessionScrap += waveBonus;
      this.save.scrap += waveBonus;
      this.save.wave++;
      this.save.bestWave = Math.max(this.save.bestWave, this.save.wave);
      this.callbacks.onSaveChange({ ...this.save });
      this.phase = 'wave_clear';
      this.sound.playUpgrade();
      if (document.pointerLockElement === this.renderer.domElement) document.exitPointerLock();
      this.pushHud(true);
    }
  }

  private updateTurrets(dt: number): void {
    const turrets = this.world?.turrets;
    if (!turrets || turrets.length === 0) return;
    for (const t of turrets) {
      t.cooldown = Math.max(0, t.cooldown - dt);
      if (t.flash.visible && t.cooldown < t.fireRate - 0.045) t.flash.visible = false;

      let best: ZombieEntity | null = null;
      let bestDist = t.range;
      for (const z of this.zombies) {
        if (!z.alive) continue;
        const d = z.root.position.distanceTo(t.pos);
        if (d <= bestDist) {
          bestDist = d;
          best = z;
        }
      }
      if (!best) continue;

      const targetPos = _v1.copy(best.root.position).setY(best.root.position.y + 1.15);
      const wantYaw = Math.atan2(-(targetPos.x - t.pos.x), -(targetPos.z - t.pos.z));
      let diff = wantYaw - t.head.rotation.y;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      t.head.rotation.y += diff * Math.min(1, dt * 8);

      if (t.cooldown <= 0 && Math.abs(diff) < 0.35) {
        t.muzzle.getWorldPosition(_v2);
        t.flash.visible = true;
        t.flash.rotation.z = Math.random() * Math.PI * 2;
        this.spawnTracer(_v2, targetPos, 0xffd066, 0.06);
        this.sound.playTurretShot();
        this.damageZombie(best, t.damage, Math.random() < 0.14, targetPos);
        t.cooldown = t.fireRate;
      }
    }
  }

  private updateAllies(dt: number): void {
    const allies = this.world?.allies;
    if (!allies || allies.length === 0) return;
    const def = LOCATIONS.find((l) => l.id === this.location)!;
    const followPlayer = def.kind === 'assault';

    for (let idx = 0; idx < allies.length; idx++) {
      const ally = allies[idx];

      // In assault missions, squadmates dynamically flank and follow the player!
      if (followPlayer) {
        const side = idx % 2 === 0 ? -2.3 : 2.3;
        const fwdOffset = 1.9;
        const sinY = Math.sin(this.yaw);
        const cosY = Math.cos(this.yaw);
        const slotX = this.playerPos.x + cosY * side + sinY * fwdOffset;
        const slotZ = this.playerPos.z - sinY * side + cosY * fwdOffset;
        const fx = slotX - ally.pos.x;
        const fz = slotZ - ally.pos.z;
        const fDist = Math.hypot(fx, fz);
        if (fDist > 0.85) {
          const step = Math.min(fDist, 5.4 * dt);
          const nx = ally.pos.x + (fx / fDist) * step;
          const nz = ally.pos.z + (fz / fDist) * step;
          if (!this.collidesXZ(nx, ally.pos.z, 0)) ally.pos.x = nx;
          if (!this.collidesXZ(ally.pos.x, nz, 0)) ally.pos.z = nz;
          ally.root.position.set(ally.pos.x, 0, ally.pos.z);
          ally.upperBody.rotation.z = Math.sin(this.elapsed * 10 + idx * 2) * 0.04;
        } else {
          ally.upperBody.rotation.z *= Math.exp(-8 * dt);
        }
      }

      ally.upperBody.position.y = 0.9 + Math.sin(this.elapsed * 2.2 + idx) * 0.018;
      ally.recoil *= Math.exp(-14 * dt);
      ally.gunPivot.position.z = -0.08 + ally.recoil;
      if (ally.flashTimer > 0) {
        ally.flashTimer -= dt;
        if (ally.flashTimer <= 0) ally.flash.visible = false;
      }

      ally.cooldown = Math.max(0, ally.cooldown - dt);

      let best: ZombieEntity | null = null;
      let bestDist = ally.range;
      for (const z of this.zombies) {
        if (!z.alive) continue;
        const d = z.root.position.distanceTo(ally.pos);
        if (d < bestDist) {
          bestDist = d;
          best = z;
        }
      }
      if (!best) continue;

      const targetPos = _v1.copy(best.root.position).setY(best.root.position.y + 1.22);
      const wantYaw = Math.atan2(-(targetPos.x - ally.pos.x), -(targetPos.z - ally.pos.z));
      let diff = wantYaw - ally.yaw;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      ally.yaw += diff * Math.min(1, dt * 7.5);
      ally.upperBody.rotation.y = ally.yaw;

      if (ally.cooldown <= 0 && Math.abs(diff) < 0.35) {
        ally.muzzle.getWorldPosition(_v2);
        ally.flash.visible = true;
        ally.flash.rotation.z = Math.random() * Math.PI * 2;
        ally.flashTimer = 0.055;
        ally.recoil = ally.allyClass === 'shotgunner' ? 0.11 : ally.allyClass === 'sniper' ? 0.08 : 0.055;
        this.spawnTracer(_v2, targetPos, ally.allyClass === 'sniper' ? 0xfff8c5 : 0xffc857, ally.allyClass === 'sniper' ? 0.1 : 0.06);

        if (ally.allyClass === 'sniper') {
          this.sound.playSniperShot();
          this.damageZombie(best, ally.damage, true, targetPos);
        } else if (ally.allyClass === 'shotgunner') {
          this.sound.playShot('ks23', false);
          this.damageZombie(best, ally.damage, false, targetPos);
        } else {
          this.sound.playTurretShot();
          this.damageZombie(best, ally.damage, Math.random() < 0.16, targetPos);
        }

        ally.burstLeft--;
        if (ally.burstLeft <= 0) {
          ally.burstLeft = ally.burstCount;
          ally.cooldown = ally.allyClass === 'rifleman' ? 1.05 + Math.random() * 0.45 : ally.fireRate;
        } else {
          ally.cooldown = ally.fireRate;
        }
      }
    }
  }

  private updateMines(): void {
    if (!this.world || this.world.mines.length === 0) return;
    for (const m of this.world.mines) {
      if (!m.armed) continue;
      for (const z of this.zombies) {
        if (!z.alive) continue;
        if (z.root.position.distanceTo(m.pos) < 2.15) {
          m.armed = false;
          m.mesh.visible = false;
          this.sound.playMineBeep();
          this.doExplosion(m.pos, m.radius, m.damage);
          break;
        }
      }
    }
  }

  private updateZombies(dt: number): void {
    const barZ = this.world?.barricadeZ ?? null;
    for (let i = this.zombies.length - 1; i >= 0; i--) {
      const z = this.zombies[i];
      if (!z.alive) {
        const minY = z.patrolA ? z.patrolA.y : 0;
        z.deathTimer -= dt;
        z.deathVel.y -= GRAVITY * dt;
        z.root.position.addScaledVector(z.deathVel, dt);
        if (z.root.position.y < minY) z.root.position.y = minY;
        z.bodyPivot.rotation.x = Math.min(Math.PI / 2, z.bodyPivot.rotation.x + dt * 5.2);
        z.root.rotation.y += z.deathSpin * dt * 0.2;
        if (z.deathTimer <= 0) {
          this.scene.remove(z.root);
          disposeZombie(z);
          this.zombies.splice(i, 1);
        }
        continue;
      }

      if (z.hitFlashTimer > 0) {
        z.hitFlashTimer -= dt;
        if (z.hitFlashTimer <= 0) z.materials.forEach((m) => m.emissive.setHex(0x000000));
      }

      // Spin floating VIP indicator diamond
      if (z.vipMarker) {
        z.vipMarker.rotation.y += dt * 2.4;
        z.vipMarker.position.y = 0.85 + Math.sin(this.elapsed * 3.2 + z.id) * 0.09;
      }

      // Corporate human enemy AI: patrol + shoot back when alerted
      if (z.isHuman) {
        const pdx = this.playerPos.x - z.root.position.x;
        const pdz = this.playerPos.z - z.root.position.z;
        const pDist = Math.hypot(pdx, pdz);
        const detectDist = this.location.startsWith('sniper_') ? 28 : 24;
        if (!z.alerted && pDist < detectDist) z.alerted = true;

        if (!z.alerted && z.patrolA && z.patrolB && z.patrolA.distanceTo(z.patrolB) > 0.5) {
          const target = z.patrolDir === 1 ? z.patrolB : z.patrolA;
          const tdx = target.x - z.root.position.x;
          const tdz = target.z - z.root.position.z;
          const td = Math.hypot(tdx, tdz);
          if (td < 0.45) {
            z.patrolDir = z.patrolDir === 1 ? -1 : 1;
          } else {
            z.root.position.x += (tdx / td) * z.speed * 0.65 * dt;
            z.root.position.z += (tdz / td) * z.speed * 0.65 * dt;
            z.root.rotation.y = Math.atan2(tdx, tdz);
            z.walkPhase += dt * z.speed * 2.4;
            const sw = Math.sin(z.walkPhase) * 0.4;
            z.leftLeg.rotation.x = sw;
            z.rightLeg.rotation.x = -sw;
            z.leftShin.rotation.x = Math.max(0, -sw * 0.5);
            z.rightShin.rotation.x = Math.max(0, sw * 0.5);
          }
          continue;
        }

        z.root.rotation.y = Math.atan2(pdx, pdz);
        const fireRange = this.location.startsWith('sniper_') ? 115 : z.attackRange;

        // Guards reposition closer during assault
        if (!this.location.startsWith('sniper_') && pDist > 12) {
          const nx = z.root.position.x + (pdx / Math.max(0.01, pDist)) * z.speed * 0.8 * dt;
          const nz = z.root.position.z + (pdz / Math.max(0.01, pDist)) * z.speed * 0.8 * dt;
          if (!this.collidesXZ(nx, z.root.position.z, z.root.position.y)) z.root.position.x = nx;
          if (!this.collidesXZ(z.root.position.x, nz, z.root.position.y)) z.root.position.z = nz;
          z.walkPhase += dt * z.speed * 2.8;
          const sw = Math.sin(z.walkPhase) * 0.45;
          z.leftLeg.rotation.x = sw;
          z.rightLeg.rotation.x = -sw;
        } else {
          z.leftLeg.rotation.x *= 0.88;
          z.rightLeg.rotation.x *= 0.88;
        }

        // Shoot back at player
        z.shootTimer = (z.shootTimer ?? 1.0) - dt;
        if (!z.isVip && z.shootTimer <= 0 && pDist < fireRange) {
          z.shootTimer = this.location.startsWith('sniper_') ? 1.85 + Math.random() * 0.9 : z.attackCooldown + Math.random() * 0.4;
          const muzzle = z.gunMuzzle
            ? z.gunMuzzle.getWorldPosition(_v1)
            : _v1.copy(z.root.position).add(new THREE.Vector3(0, 1.35, 0));
          const aimJitter = this.location.startsWith('sniper_') ? 1.8 : 0.8;
          const to = _v2.copy(this.camera.position).add(new THREE.Vector3((Math.random() - 0.5) * aimJitter, (Math.random() - 0.5) * aimJitter * 0.6, (Math.random() - 0.5) * aimJitter));
          this.spawnTracer(muzzle, to, 0xffaa44, 0.08);
          this.sound.playEnemyShot(pDist);
          const hitChance = this.location.startsWith('sniper_') ? 0.34 : 0.48;
          if (Math.random() < hitChance) {
            this.hurtPlayer(Math.max(4, Math.round(z.attackDamage * (this.location.startsWith('sniper_') ? 0.65 : 0.85))));
          }
        }
        continue;
      }

      z.groanTimer -= dt;
      if (z.groanTimer <= 0 && Math.random() < 0.22) {
        this.sound.playZombieGroan();
        z.groanTimer = 4 + Math.random() * 6;
      }

      // Determine target: Barricade (in shelter mode!) or Player
      const attackingBarricade = this.location === 'shelter' && barZ !== null && z.root.position.z < barZ + 0.5 && this.barricadeHp > 0;
      const targetX = attackingBarricade ? Math.max(-7.2, Math.min(7.2, z.root.position.x)) : this.playerPos.x;
      const targetZ = attackingBarricade ? barZ - 0.85 : this.playerPos.z;
      const dx = targetX - z.root.position.x;
      const dz = targetZ - z.root.position.z;
      const dist = Math.hypot(dx, dz);

      z.root.rotation.y = Math.atan2(dx, dz);

      // Spitter ranged acid attack!
      const isSpitterRanged = z.kind === 'spitter' && dist < z.attackRange && dist > 3.5;
      if (isSpitterRanged) {
        z.attackTimer -= dt;
        if (z.attackTimer <= 0) {
          z.attackTimer = z.attackCooldown;
          this.spawnAcid(z.root.position.clone().add(new THREE.Vector3(0, 1.55, 0)), new THREE.Vector3(targetX, attackingBarricade ? 1.0 : 1.3, targetZ), z.attackDamage);
        }
      } else if (dist > (attackingBarricade ? 0.65 : z.attackRange * 0.85)) {
        const nx = dx / Math.max(0.01, dist);
        const nz = dz / Math.max(0.01, dist);
        z.root.position.x += nx * z.speed * dt;
        z.root.position.z += nz * z.speed * dt;

        // Soft zombie separation so hordes spread visibly instead of stacking into 1 blob
        for (let j = i - 1; j >= Math.max(0, i - 6); j--) {
          const o = this.zombies[j];
          if (!o.alive) continue;
          const sx = z.root.position.x - o.root.position.x;
          const sz = z.root.position.z - o.root.position.z;
          const sd = Math.hypot(sx, sz);
          const minD = z.radius + o.radius;
          if (sd > 0.01 && sd < minD) {
            const push = (minD - sd) * 0.5 * dt * 6;
            z.root.position.x += (sx / sd) * push;
            z.root.position.z += (sz / sd) * push;
          }
        }

        // Blinking detonator LED on Bomber zombies!
        if (z.bombLight) {
          z.bombLight.scale.setScalar(0.85 + Math.abs(Math.sin(this.elapsed * 14)) * 0.55);
        }

        // Articulated shambling gait with knee & elbow bending!
        z.walkPhase += dt * z.speed * 3.1;
        const swing = Math.sin(z.walkPhase) * 0.54;
        z.leftLeg.rotation.x = swing;
        z.rightLeg.rotation.x = -swing;
        z.leftShin.rotation.x = Math.max(0, -swing * 0.72);
        z.rightShin.rotation.x = Math.max(0, swing * 0.72);
        z.bodyPivot.position.y = 0.88 + Math.abs(Math.cos(z.walkPhase)) * 0.075;
        z.bodyPivot.rotation.z = Math.sin(z.walkPhase * 0.5) * 0.095;
        z.headPivot.rotation.z = Math.cos(z.walkPhase * 0.5) * 0.12;
        z.leftArm.rotation.x = -1.16 + Math.sin(z.walkPhase) * 0.22;
        z.rightArm.rotation.x = -1.16 - Math.sin(z.walkPhase) * 0.22;
        z.leftForearm.rotation.x = -0.35 + Math.sin(z.walkPhase + 0.8) * 0.25;
        z.rightForearm.rotation.x = -0.35 - Math.sin(z.walkPhase + 0.8) * 0.25;
      } else {
        // Attack lunge!
        z.attackTimer -= dt;
        z.leftArm.rotation.x = -1.5 + Math.sin(this.elapsed * 11) * 0.38;
        z.rightArm.rotation.x = -1.5 - Math.sin(this.elapsed * 11) * 0.38;
        z.leftForearm.rotation.x = -0.6;
        z.rightForearm.rotation.x = -0.6;
        if (z.attackTimer <= 0) {
          z.attackTimer = z.attackCooldown;
          if (attackingBarricade) {
            this.barricadeHp = Math.max(0, this.barricadeHp - z.attackDamage);
            this.sound.playBarricadeHit();
            this.screenShake = Math.min(0.6, this.screenShake + 0.18);
            if (this.barricadeHp <= 0) {
              this.triggerGameOver();
            }
          } else {
            this.hurtPlayer(z.attackDamage);
          }
        }
      }
    }
  }

  private spawnAcid(from: THREE.Vector3, to: THREE.Vector3, damage: number): void {
    const mat = new THREE.MeshBasicMaterial({ color: 0x84cc16 });
    const mesh = new THREE.Mesh(this.acidGeo, mat);
    mesh.position.copy(from);
    this.scene.add(mesh);
    const vel = to.clone().sub(from).multiplyScalar(1.0);
    vel.y += 4.2;
    this.acids.push({ mesh, pos: from, vel, damage, life: 2.2 });
  }

  private updateAcids(dt: number): void {
    for (let i = this.acids.length - 1; i >= 0; i--) {
      const a = this.acids[i];
      a.life -= dt;
      a.vel.y -= 9.5 * dt;
      a.pos.addScaledVector(a.vel, dt);
      a.mesh.position.copy(a.pos);
      a.mesh.rotation.x += dt * 8;
      if (this.location === 'shelter' && this.world?.barricadeZ !== null && this.barricadeHp > 0 && a.pos.z >= (this.world?.barricadeZ ?? 99)) {
        this.barricadeHp = Math.max(0, this.barricadeHp - a.damage);
        this.spawnSparks(a.pos, 0x84cc16, 6);
        this.sound.playBarricadeHit();
        if (this.barricadeHp <= 0) this.triggerGameOver();
        a.life = 0;
      } else if (a.pos.distanceTo(this.playerPos.clone().add(new THREE.Vector3(0, 1.2, 0))) < 1.2) {
        this.hurtPlayer(a.damage);
        a.life = 0;
      } else if (a.pos.y <= 0.1) {
        this.spawnSparks(a.pos, 0x84cc16, 5);
        a.life = 0;
      }
      if (a.life <= 0) {
        this.scene.remove(a.mesh);
        (a.mesh.material as THREE.Material).dispose();
        this.acids.splice(i, 1);
      }
    }
  }

  private updateGrenades(dt: number): void {
    for (let i = this.grenadeObjs.length - 1; i >= 0; i--) {
      const g = this.grenadeObjs[i];
      g.fuse -= dt;
      g.vel.y -= GRAVITY * 0.85 * dt;
      g.pos.addScaledVector(g.vel, dt);
      if (g.pos.y <= 0.12) {
        g.pos.y = 0.12;
        g.vel.y = Math.abs(g.vel.y) * 0.36;
        g.vel.x *= 0.65;
        g.vel.z *= 0.65;
        if (!g.bounced) {
          g.bounced = true;
          this.sound.playGrenadeBounce();
        }
      }
      g.mesh.position.copy(g.pos);
      g.mesh.rotation.x += dt * 10;
      g.mesh.rotation.z += dt * 7;
      if (g.fuse <= 0) {
        this.doExplosion(g.pos, 8.2, 310);
        this.scene.remove(g.mesh);
        (g.mesh.material as THREE.Material).dispose();
        this.grenadeObjs.splice(i, 1);
      }
    }
  }

  private hurtPlayer(dmg: number): void {
    this.hp = Math.max(0, this.hp - dmg);
    this.damageFlashAt = performance.now();
    this.screenShake = Math.min(1, this.screenShake + 0.45);
    this.sound.playPlayerHurt();
    if (this.hp <= 0) this.triggerGameOver();
  }

  private triggerGameOver(): void {
    this.phase = 'gameover';
    if (document.pointerLockElement === this.renderer.domElement) document.exitPointerLock();
    this.pushHud(true);
  }

  private spawnTracer(from: THREE.Vector3, to: THREE.Vector3, color: number, life: number): void {
    _dir.subVectors(to, from);
    const len = Math.max(0.2, Math.min(35, _dir.length()));
    const mat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.88 });
    const mesh = new THREE.Mesh(this.tracerGeo, mat);
    mesh.scale.set(1, 1, len);
    mesh.position.copy(from).addScaledVector(_dir.normalize(), len * 0.5);
    mesh.quaternion.setFromUnitVectors(_zAxis, _dir);
    this.scene.add(mesh);
    this.tracers.push({ mesh, life, maxLife: life });
  }

  private spawnSparks(pos: THREE.Vector3, color: number, count: number): void {
    for (let i = 0; i < count; i++) {
      const mat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 1 });
      const mesh = new THREE.Mesh(this.particleGeo, mat);
      mesh.position.copy(pos);
      const scale = 0.6 + Math.random() * 0.9;
      mesh.scale.setScalar(scale);
      this.scene.add(mesh);
      this.particles.push({
        mesh,
        vel: new THREE.Vector3((Math.random() - 0.5) * 8, 2 + Math.random() * 5, (Math.random() - 0.5) * 8),
        life: 0.35 + Math.random() * 0.25,
        maxLife: 0.6,
        grav: 16,
      });
    }
  }

  private addFloatingDamage(worldPos: THREE.Vector3, text: string, isCrit: boolean, isKill: boolean): void {
    _proj.copy(worldPos).project(this.camera);
    if (_proj.z > 1) return;
    const x = (_proj.x * 0.5 + 0.5) * 100;
    const y = (-_proj.y * 0.5 + 0.5) * 100;
    this.floatingDamages.push({ id: this.nextUiId++, x, y, text, isCrit, isKill, life: 0.7 });
    if (this.floatingDamages.length > 10) this.floatingDamages.shift();
  }

  private showBanner(text: string): void {
    this.bannerText = text;
    this.bannerAt = performance.now();
  }

  private updateVfx(dt: number): void {
    for (let i = this.tracers.length - 1; i >= 0; i--) {
      const t = this.tracers[i];
      t.life -= dt;
      (t.mesh.material as THREE.MeshBasicMaterial).opacity = Math.max(0, t.life / t.maxLife);
      if (t.life <= 0) {
        this.scene.remove(t.mesh);
        (t.mesh.material as THREE.Material).dispose();
        this.tracers.splice(i, 1);
      }
    }
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      p.vel.y -= p.grav * dt;
      p.mesh.position.addScaledVector(p.vel, dt);
      if (p.mesh.position.y < 0.08) {
        p.mesh.position.y = 0.08;
        p.vel.y = Math.abs(p.vel.y) * 0.28;
        p.vel.x *= 0.6;
        p.vel.z *= 0.6;
      }
      p.mesh.rotation.x += dt * 7;
      p.mesh.rotation.z += dt * 5;
      p.mesh.scale.multiplyScalar(0.985);
      (p.mesh.material as THREE.MeshBasicMaterial).opacity = Math.max(0, Math.min(1, (p.life / p.maxLife) * 1.4));
      if (p.life <= 0) {
        this.scene.remove(p.mesh);
        (p.mesh.material as THREE.Material).dispose();
        this.particles.splice(i, 1);
      }
    }
    for (let i = this.floatingDamages.length - 1; i >= 0; i--) {
      const f = this.floatingDamages[i];
      f.life -= dt;
      f.y -= dt * 11;
      if (f.life <= 0) this.floatingDamages.splice(i, 1);
    }
  }

  private pushHud(force: boolean): void {
    if (!force && this.disposed) return;
    const st = computeWeaponStats(this.weaponId, this.save.weapons[this.weaponId]);
    const def = LOCATIONS.find((l) => l.id === this.location)!;

    // Build relative radar dots rotated to player facing
    const radarDots: RadarDot[] = [];
    const cosY = Math.cos(this.yaw);
    const sinY = Math.sin(this.yaw);
    const radarScale = def.kind === 'sniper' ? 95 : 48;
    const projectRadar = (wx: number, wz: number) => {
      const dx = wx - this.playerPos.x;
      const dz = wz - this.playerPos.z;
      const rx = dx * cosY - dz * sinY;
      const rz = dx * sinY + dz * cosY;
      return { x: rx / radarScale, z: rz / radarScale };
    };
    const enemyBars: EnemyBarOverlay[] = [];
    let vipRemaining = 0;
    for (const z of this.zombies) {
      if (!z.alive) continue;
      if (z.isVip) vipRemaining++;
      const r = projectRadar(z.root.position.x, z.root.position.z);
      radarDots.push({ x: r.x, z: r.z, kind: z.kind, isVip: z.isVip });
      if (z.hp < z.maxHp || (z.isVip && def.kind === 'sniper')) {
        const yOff = z.root.position.y + (z.kind === 'brute' ? 2.55 : z.isVip ? 2.4 : 2.05);
        _v3.copy(z.root.position).setY(yOff).project(this.camera);
        if (_v3.z < 1 && _v3.x > -1 && _v3.x < 1 && _v3.y > -1 && _v3.y < 1) {
          enemyBars.push({
            id: z.id,
            x: (_v3.x * 0.5 + 0.5) * 100,
            y: (-_v3.y * 0.5 + 0.5) * 100,
            pct: Math.max(0, z.hp / z.maxHp),
            kind: z.kind,
            isVip: z.isVip,
            dist: Math.round(z.root.position.distanceTo(this.playerPos)),
          });
        }
      }
    }
    if (this.world) {
      for (const a of this.world.allies) {
        const r = projectRadar(a.pos.x, a.pos.z);
        radarDots.push({ x: r.x, z: r.z, kind: 'walker', isAlly: true });
      }
      for (const b of this.world.barrels) {
        if (b.exploded) continue;
        const r = projectRadar(b.pos.x, b.pos.z);
        radarDots.push({ x: r.x, z: r.z, kind: 'walker', isBarrel: true });
      }
    }

    const aliveCount = this.zombies.filter((z) => z.alive).length;
    const spreadRad = THREE.MathUtils.lerp(st.spreadHip, st.spreadAds, this.adsBlend) + this.spreadBloom;
    const objectiveLabel =
      def.kind === 'sniper'
        ? def.vipName || 'Цель'
        : def.kind === 'assault'
        ? 'Зачистка'
        : def.kind === 'raid'
        ? 'Рейд'
        : `Волна ${this.wave}`;

    // Rangefinder distance readout for sniper scope
    if (def.kind === 'sniper' && this.world && !this.killCam) {
      this.raycaster.setFromCamera(new THREE.Vector2(0, 0), this.camera);
      this.raycaster.far = 260;
      const targets: THREE.Object3D[] = [...this.world.hitMeshes];
      for (const z of this.zombies) {
        if (z.alive) targets.push(...z.hitMeshes);
      }
      const hits = this.raycaster.intersectObjects(targets, false);
      if (hits.length > 0) this.targetDist = Math.round(hits[0].distance);
    }

    this.callbacks.onHudUpdate({
      phase: this.phase,
      location: this.location,
      locationKind: def.kind,
      locationName: def.name,
      objectiveLabel,
      hp: Math.round(this.hp),
      maxHp: this.maxHp,
      barricadeHp: Math.round(this.barricadeHp),
      barricadeMaxHp: this.barricadeMaxHp,
      weaponId: this.weaponId,
      weaponName: WEAPON_CONFIGS[this.weaponId].name,
      hasOptic: st.hasOptic,
      ammo: this.ammoMap[this.weaponId],
      magSize: st.magSize,
      reserve: this.reserveMap[this.weaponId],
      reloading: this.reloading,
      reloadProgress: this.reloading ? 1 - this.reloadTimer / this.reloadDuration : 0,
      grenades: this.grenades,
      medkits: this.medkits,
      ads: this.adsBlend > 0.45,
      scopeZoom: this.weaponId === 'svd' ? this.scopeZoom : 1,
      sprinting: this.sprinting,
      spreadPx: Math.round(6 + spreadRad * 260),
      wave: this.wave,
      enemiesRemaining: aliveCount + this.pendingSpawns,
      vipRemaining,
      allyCount: this.world?.allies.length ?? 0,
      kills: this.kills,
      headshots: this.headshots,
      scrap: this.save.scrap,
      sessionScrap: this.sessionScrap,
      raidGoalCurrent: this.raidGoalCurrent,
      raidGoalTarget: this.raidGoalTarget,
      combo: this.combo,
      comboTimer: this.comboTimer,
      hitmarkerAt: this.hitmarkerAt,
      hitmarkerHead: this.hitmarkerHead,
      hitmarkerKill: this.hitmarkerKill,
      damageFlashAt: this.damageFlashAt,
      bannerText: this.bannerText,
      bannerAt: this.bannerAt,
      fps: this.currentFps,
      detectedHz: this.detectedHz,
      pointerLocked: this.pointerLocked,
      windX: this.windX,
      targetDist: this.targetDist,
      stealthLevel: Math.round(this.stealthLevel),
      stealthState: this.stealthState,
      holdingBreath: this.holdingBreath,
      breathPct: this.breathPct,
      killCamActive: Boolean(this.killCam),
      radarDots,
      floatingDamages: [...this.floatingDamages],
      enemyBars: enemyBars.slice(0, 8),
      killFeed: [...this.killFeed],
    });
  }

  public dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.rafId);
    window.clearTimeout(this.afterDrawTimer);
    window.removeEventListener('resize', this.onResizeBound);
    window.removeEventListener('keydown', this.onKeyDownBound);
    window.removeEventListener('keyup', this.onKeyUpBound);
    window.removeEventListener('mousemove', this.onMouseMoveBound);
    window.removeEventListener('mousedown', this.onMouseDownBound);
    window.removeEventListener('mouseup', this.onMouseUpBound);
    window.removeEventListener('wheel', this.onWheelBound);
    document.removeEventListener('pointerlockchange', this.onPointerLockChangeBound);
    document.removeEventListener('visibilitychange', this.onVisibilityBound);
    this.renderer.domElement.removeEventListener('webglcontextlost', this.onContextLostBound);
    this.renderer.domElement.removeEventListener('contextmenu', this.onContextMenuBound);

    this.clearEntities();
    if (this.world) this.world.dispose();
    this.legsRig.dispose();
    WEAPON_ORDER.forEach((id) => this.viewmodels[id].dispose());
    this.sharedTex.dispose();
    this.tracerGeo.dispose();
    this.particleGeo.dispose();
    this.bloodPoolGeo.dispose();
    this.acidGeo.dispose();
    this.grenadeGeo.dispose();
    this.envRT.dispose();
    this.pmrem.dispose();
    this.sound.dispose();
    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
