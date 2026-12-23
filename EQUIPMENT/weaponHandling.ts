import type { EquipmentId } from './equipmentRegistry';

export type FireMode = 'auto' | 'semi';

export interface WeaponHandlingProfile {
  id: EquipmentId;
  supportedModes: FireMode[];
  defaultMode: FireMode;
  fireIntervalSec: number;
  damage: number;
  headshotMultiplier: number;
  magCapacity: number;
  reloadTacticalSec: number;
  reloadEmptySec: number;
  adsFovDelta: number;
  adsBlendSpeed: number;
  suppressed: boolean;
  noiseRadius: number;
  muzzleFlashScale: number;
  /** Camera recoil per shot in radians */
  camRecoilPitch: number;
  camRecoilYawSpread: number;
  camRecoilMaxPitch: number;
  camRecoilRecovery: number;
  /** Viewmodel physical kick */
  modelKickZ: number;
  modelKickPitch: number;
  modelKickRoll: number;
  /** Spread in radians (hip / ADS / moving multiplier) */
  hipSpread: number;
  adsSpread: number;
  moveSpreadMult: number;
  crouchRecoilMult: number;
  ejectsBrass: boolean;
  /** Deterministic horizontal sway pattern over burst shots */
  recoilPatternYaw: number[];
}

export const WEAPON_HANDLING_PROFILES: Record<string, WeaponHandlingProfile> = {
  eq_kr74: {
    id: 'eq_kr74',
    supportedModes: ['auto', 'semi'],
    defaultMode: 'auto',
    fireIntervalSec: 0.115,
    damage: 34,
    headshotMultiplier: 1.9,
    magCapacity: 30,
    reloadTacticalSec: 1.45,
    reloadEmptySec: 1.85,
    adsFovDelta: 15,
    adsBlendSpeed: 13.5,
    suppressed: false,
    noiseRadius: 46,
    muzzleFlashScale: 1.0,
    camRecoilPitch: 0.022,
    camRecoilYawSpread: 0.0085,
    camRecoilMaxPitch: 0.145,
    camRecoilRecovery: 13.5,
    modelKickZ: 0.044,
    modelKickPitch: 0.068,
    modelKickRoll: 0.026,
    hipSpread: 0.022,
    adsSpread: 0.0035,
    moveSpreadMult: 1.55,
    crouchRecoilMult: 0.72,
    ejectsBrass: true,
    recoilPatternYaw: [0, 0.002, 0.003, -0.001, -0.003, -0.004, 0.002, 0.004, 0.001, -0.002],
  },
  eq_pm9: {
    id: 'eq_pm9',
    supportedModes: ['semi'],
    defaultMode: 'semi',
    fireIntervalSec: 0.21,
    damage: 29,
    headshotMultiplier: 2.1,
    magCapacity: 12,
    reloadTacticalSec: 1.15,
    reloadEmptySec: 1.42,
    adsFovDelta: 9,
    adsBlendSpeed: 17,
    suppressed: true,
    noiseRadius: 11,
    muzzleFlashScale: 0.34,
    camRecoilPitch: 0.015,
    camRecoilYawSpread: 0.005,
    camRecoilMaxPitch: 0.095,
    camRecoilRecovery: 17.5,
    modelKickZ: 0.028,
    modelKickPitch: 0.056,
    modelKickRoll: 0.018,
    hipSpread: 0.014,
    adsSpread: 0.0025,
    moveSpreadMult: 1.32,
    crouchRecoilMult: 0.78,
    ejectsBrass: true,
    recoilPatternYaw: [0, -0.0015, 0.0015, -0.001, 0.002, -0.002],
  },
};

export function getWeaponHandling(id: EquipmentId): WeaponHandlingProfile | null {
  return WEAPON_HANDLING_PROFILES[id] ?? null;
}
