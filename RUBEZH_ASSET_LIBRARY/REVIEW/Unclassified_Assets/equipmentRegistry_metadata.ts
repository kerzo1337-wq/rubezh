import * as THREE from 'three';
import {
  buildReconstructedKr74,
  buildReconstructedMedkit,
  buildReconstructedPb9,
  buildReconstructedRadio,
  buildReconstructedScanner,
} from './weaponModels';

export type EquipmentId =
  | 'eq_kr74'
  | 'eq_pm9'
  | 'eq_scanner'
  | 'eq_radio'
  | 'eq_medkit'
  | 'eq_unarmed';

export type EquipmentCategory = 'carbine' | 'sidearm' | 'utility' | 'comms' | 'medical';

export interface EquipmentDefinition {
  id: EquipmentId;
  name: string;
  shortLabel: string;
  category: EquipmentCategory;
  description: string;
  handPose: 'empty' | 'rifle_two_hand' | 'pistol_grip' | 'palm_device' | 'medkit_hold';
  canFire: boolean;
  fireCooldown: number;
  damage: number;
  magCapacity: number;
  audioCue: 'carbine' | 'sidearm' | 'scanner' | 'radio' | 'medkit' | 'empty';
  swatchHex: string;
  buildModel: () => THREE.Group;
}

const buildKr74CarbineModel = buildReconstructedKr74;
const buildPm9SidearmModel = buildReconstructedPb9;
const buildRadioModel = buildReconstructedRadio;
const buildScannerModel = buildReconstructedScanner;
const buildMedkitModel = buildReconstructedMedkit;

export const EQUIPMENT_DEFINITIONS: EquipmentDefinition[] = [
  {
    id: 'eq_kr74',
    name: 'KR-74M Carbine',
    shortLabel: 'KR-74M',
    category: 'carbine',
    description: 'Standardized 5.45mm Promzona security carbine with polymer furniture and bakelite magazine.',
    handPose: 'rifle_two_hand',
    canFire: true,
    fireCooldown: 0.125,
    damage: 34,
    magCapacity: 30,
    audioCue: 'carbine',
    swatchHex: '#94623d',
    buildModel: buildKr74CarbineModel,
  },
  {
    id: 'eq_pm9',
    name: 'PB-9 Suppressed',
    shortLabel: 'PB-9',
    category: 'sidearm',
    description: 'Compact suppressed 9mm patrol sidearm tuned for close-quarters warehouse clearing.',
    handPose: 'pistol_grip',
    canFire: true,
    fireCooldown: 0.24,
    damage: 28,
    magCapacity: 12,
    audioCue: 'sidearm',
    swatchHex: '#5a636c',
    buildModel: buildPm9SidearmModel,
  },
  {
    id: 'eq_scanner',
    name: 'DP-7 Env Scanner',
    shortLabel: 'Scanner',
    category: 'utility',
    description: 'Diagnostic dosimeter and signal tracker that pings mission objectives and hostile patrols.',
    handPose: 'palm_device',
    canFire: false,
    fireCooldown: 0.65,
    damage: 0,
    magCapacity: 0,
    audioCue: 'scanner',
    swatchHex: '#4ba892',
    buildModel: buildScannerModel,
  },
  {
    id: 'eq_radio',
    name: 'R-168 Field Radio',
    shortLabel: 'Radio',
    category: 'comms',
    description: 'Encrypted sector transceiver tuned to Promzona command and checkpoint frequencies.',
    handPose: 'palm_device',
    canFire: false,
    fireCooldown: 0.8,
    damage: 0,
    magCapacity: 0,
    audioCue: 'radio',
    swatchHex: '#5288a8',
    buildModel: buildRadioModel,
  },
  {
    id: 'eq_medkit',
    name: 'AI-4 Trauma Kit',
    shortLabel: 'Medkit',
    category: 'medical',
    description: 'Field trauma dressing pouch capable of restoring 40 HP during combat.',
    handPose: 'medkit_hold',
    canFire: false,
    fireCooldown: 1.2,
    damage: 0,
    magCapacity: 2,
    audioCue: 'medkit',
    swatchHex: '#b84b3e',
    buildModel: buildMedkitModel,
  },
  {
    id: 'eq_unarmed',
    name: 'Hands Free',
    shortLabel: 'Unarmed',
    category: 'utility',
    description: 'Holstered stance for silent traversal and unencumbered terrain movement.',
    handPose: 'empty',
    canFire: false,
    fireCooldown: 0.35,
    damage: 0,
    magCapacity: 0,
    audioCue: 'empty',
    swatchHex: '#4b5344',
    buildModel: () => new THREE.Group(),
  },
];

export function getEquipmentDefinition(id: EquipmentId): EquipmentDefinition {
  return EQUIPMENT_DEFINITIONS.find((e) => e.id === id) ?? EQUIPMENT_DEFINITIONS[0];
}
