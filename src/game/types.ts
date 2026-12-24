export type GamePhase = 'menu' | 'playing' | 'paused' | 'wave_clear' | 'raid_win' | 'gameover';

export type AssaultLocationId =
  | 'assault_factory'
  | 'assault_metro'
  | 'assault_bunker'
  | 'assault_lab'
  | 'assault_archive'
  | 'assault_hq';

export type LocationId =
  | 'shelter'
  | 'gas_station'
  | 'bridge'
  | AssaultLocationId
  | `sniper_${number}`;

export type WeaponId = 'pm_sil' | 'ak74m' | 'ks23' | 'rpk' | 'svd';

export type AttachmentId = 'optic' | 'suppressor' | 'ext_mag' | 'laser';

export type ZombieKind =
  | 'walker'
  | 'runner'
  | 'brute'
  | 'spitter'
  | 'bomber'
  | 'corp_guard'
  | 'corp_heavy'
  | 'corp_vip';

export type AllyClass = 'rifleman' | 'shotgunner' | 'sniper';

export type HudButtonId = 'fire' | 'ads' | 'reload' | 'jump' | 'crouch' | 'grenade';

export interface HudButtonPos {
  right: number;
  bottom: number;
  scale: number;
}

export type HudLayout = Record<HudButtonId, HudButtonPos>;

export type FpsTarget = 'auto' | 60 | 90 | 120;

export type QualityPreset = 'low' | 'balanced' | 'crisp';

export type CrosshairStyle = 'cross' | 'dot' | 'circle' | 'tshape';

export interface CrosshairSettings {
  style: CrosshairStyle;
  color: string;
  size: number;
  gap: number;
  thickness: number;
  centerDot: boolean;
}

export interface GameSettings {
  fpsTarget: FpsTarget;
  quality: QualityPreset;
  sensitivity: number;
  soundEnabled: boolean;
  touchEnabled: boolean;
  floatingJoystick: boolean;
  showFps: boolean;
  crosshair: CrosshairSettings;
}

export interface WeaponSaveState {
  unlocked: boolean;
  dmgLevel: number;
  rateLevel: number;
  reloadLevel: number;
  attachments: Record<AttachmentId, boolean>;
  equippedAttachments: Record<AttachmentId, boolean>;
}

export interface ShelterSaveState {
  barricadeLevel: number; // 1..4
  turretLevel: number; // 0..3 (close-range auto defense)
  supplyLevel: number; // 0..3
  minesLevel: number; // 0..3
  spotlightLevel: number; // 0..2
  unlockedAllies: AllyClass[];
  selectedAlly: AllyClass | 'none';
}

export interface PlayerSave {
  scrap: number;
  wave: number;
  bestWave: number;
  totalKills: number;
  storyStage: number;
  sniperStage: number; // 0..30
  assaultStage: number; // 0..6
  completedRaids: LocationId[];
  shelter: ShelterSaveState;
  weapons: Record<WeaponId, WeaponSaveState>;
  selectedWeapon: WeaponId;
}

export interface AABB {
  minX: number;
  maxX: number;
  minY: number;
  maxY: number;
  minZ: number;
  maxZ: number;
  isWalkableTop?: boolean;
}

export interface RadarDot {
  x: number;
  z: number;
  kind: ZombieKind;
  isBarrel?: boolean;
  isLoot?: boolean;
  isVip?: boolean;
  isAlly?: boolean;
}

export interface FloatingDamage {
  id: number;
  x: number;
  y: number;
  text: string;
  isCrit: boolean;
  isKill: boolean;
  life: number;
}

export interface EnemyBarOverlay {
  id: number;
  x: number;
  y: number;
  pct: number;
  kind: ZombieKind;
  isVip?: boolean;
  dist?: number;
}

export interface KillFeedItem {
  id: number;
  text: string;
  isHead: boolean;
  at: number;
}

export type StealthState = 'hidden' | 'suspicious' | 'alert';

export interface HudSnapshot {
  phase: GamePhase;
  location: LocationId;
  locationKind: 'defense' | 'raid' | 'sniper' | 'assault';
  locationName: string;
  objectiveLabel: string;
  hp: number;
  maxHp: number;
  barricadeHp: number;
  barricadeMaxHp: number;
  weaponId: WeaponId;
  weaponName: string;
  hasOptic: boolean;
  ammo: number;
  magSize: number;
  reserve: number;
  reloading: boolean;
  reloadProgress: number;
  grenades: number;
  medkits: number;
  ads: boolean;
  scopeZoom: number;
  sprinting: boolean;
  spreadPx: number;
  wave: number;
  enemiesRemaining: number;
  vipRemaining: number;
  allyCount: number;
  kills: number;
  headshots: number;
  scrap: number;
  sessionScrap: number;
  raidGoalCurrent: number;
  raidGoalTarget: number;
  combo: number;
  comboTimer: number;
  hitmarkerAt: number;
  hitmarkerHead: boolean;
  hitmarkerKill: boolean;
  damageFlashAt: number;
  bannerText: string | null;
  bannerAt: number;
  fps: number;
  detectedHz: number;
  pointerLocked: boolean;
  windX: number; // m/s crosswind for sniper ballistics
  targetDist: number; // rangefinder meters at crosshair
  stealthLevel: number; // 0..100
  stealthState: StealthState;
  holdingBreath: boolean;
  breathPct: number; // 0..1
  killCamActive: boolean;
  radarDots: RadarDot[];
  floatingDamages: FloatingDamage[];
  enemyBars: EnemyBarOverlay[];
  killFeed: KillFeedItem[];
}

export const DEFAULT_CROSSHAIR: CrosshairSettings = {
  style: 'cross',
  color: '#fbbf24',
  size: 8,
  gap: 6,
  thickness: 2,
  centerDot: true,
};

export const DEFAULT_SETTINGS: GameSettings = {
  fpsTarget: 'auto',
  quality: 'balanced',
  sensitivity: 1.0,
  soundEnabled: true,
  touchEnabled: false,
  floatingJoystick: false,
  showFps: true,
  crosshair: { ...DEFAULT_CROSSHAIR },
};
