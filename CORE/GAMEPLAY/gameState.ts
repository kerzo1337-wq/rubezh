import type { LightingPresetId } from '../../ENVIRONMENTS/PROMZONA/LIGHTING/lightingSystem';
import type { QualityPresetId } from '../CONFIG/renderConfig';
import type { EquipmentId } from '../../EQUIPMENT/equipmentRegistry';
import type { SurfaceKind } from '../MAP_LOADER/mapLoader';
import type { WeatherProfileId } from '../WEATHER/weatherSystem';

export type AnimationClipId =
  | 'idle'
  | 'walk'
  | 'run'
  | 'crouch'
  | 'start_move'
  | 'stop_move'
  | 'turn'
  | 'direction_change'
  | 'jump'
  | 'land'
  | 'look_around'
  | 'examine'
  | 'open_door'
  | 'pickup'
  | 'use_control'
  | 'communicate'
  | 'startle'
  | 'stagger'
  | 'balance'
  | 'recovery'
  | 'falling'
  | 'get_up'
  | 'hold_equipment'
  | 'switch_equipment'
  | 'inspect_equipment'
  | 'reload_style'
  | 'use_equipment'
  | 'fire_equipment'
  | 'damage_react';

export interface ActivePromptInfo {
  id: string;
  title: string;
  subtitle: string;
  prompt: string;
  kind: string;
  distance: number;
}

export interface DocumentLogEntry {
  id: string;
  title: string;
  body: string;
}

export interface PlayerState {
  characterId: string;
  callsign: string;
  faction: 'independent' | 'government' | 'underground';
  stance: 'stand' | 'crouch' | 'airborne';
  health: number;
  maxHealth: number;
  lastDamageAt: number;
}

export interface MovementState {
  position: [number, number, number];
  velocity: [number, number, number];
  speed: number;
  isMoving: boolean;
  isSprinting: boolean;
  isCrouching: boolean;
  isGrounded: boolean;
  surface: SurfaceKind;
  zoneName: string;
  indoors: boolean;
}

export interface AnimationState {
  locomotionClip: AnimationClipId;
  overrideClip: AnimationClipId | null;
  blendWeight: number;
  phase: number;
}

export interface EquipmentState {
  inventory: EquipmentId[];
  equippedId: EquipmentId;
  ammoInMag: Record<string, number>;
  reserveAmmo: Record<string, number>;
  medkitCharges: number;
  aiming: boolean;
  switching: boolean;
  inspecting: boolean;
  reloading: boolean;
}

export interface InteractionState {
  activePrompt: ActivePromptInfo | null;
  activeLog: DocumentLogEntry | null;
  auxiliaryPowerOn: boolean;
  interactedCount: number;
}

export interface CameraState {
  fov: number;
  yaw: number;
  pitch: number;
  pointerLocked: boolean;
}

export interface EnvironmentState {
  mapId: string;
  mapReady: boolean;
  lightingPreset: LightingPresetId;
  weatherId: WeatherProfileId;
  qualityPreset: QualityPresetId;
}

export interface GameplaySnapshot {
  player: PlayerState;
  movement: MovementState;
  animation: AnimationState;
  equipment: EquipmentState;
  interaction: InteractionState;
  camera: CameraState;
  environment: EnvironmentState;
}

export function createInitialGameplayState(): GameplaySnapshot {
  return {
    player: {
      characterId: 'player_nomad_01',
      callsign: 'KORSAR-1',
      faction: 'independent',
      stance: 'stand',
      health: 100,
      maxHealth: 100,
      lastDamageAt: 0,
    },
    movement: {
      position: [0.4, 0, 130.0],
      velocity: [0, 0, 0],
      speed: 0,
      isMoving: false,
      isSprinting: false,
      isCrouching: false,
      isGrounded: true,
      surface: 'asphalt',
      zoneName: 'South Gate KPP',
      indoors: false,
    },
    animation: {
      locomotionClip: 'idle',
      overrideClip: null,
      blendWeight: 1,
      phase: 0,
    },
    equipment: {
      inventory: ['eq_kr74', 'eq_pm9', 'eq_scanner', 'eq_radio', 'eq_medkit', 'eq_unarmed'],
      equippedId: 'eq_kr74',
      ammoInMag: { eq_kr74: 30, eq_pm9: 12 },
      reserveAmmo: { eq_kr74: 150, eq_pm9: 48 },
      medkitCharges: 2,
      aiming: false,
      switching: false,
      inspecting: false,
      reloading: false,
    },
    interaction: {
      activePrompt: null,
      activeLog: null,
      auxiliaryPowerOn: false,
      interactedCount: 0,
    },
    camera: {
      fov: 70,
      yaw: 0.08,
      pitch: 0,
      pointerLocked: false,
    },
    environment: {
      mapId: 'MAP_PROMZONA',
      mapReady: false,
      lightingPreset: 'morning_mist',
      weatherId: 'morning_mist',
      qualityPreset: 'high',
    },
  };
}
