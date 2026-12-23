import { createDefaultSettings, type GameSettings } from '../CONFIG/settingsConfig';
import type { EquipmentId } from '../../EQUIPMENT/equipmentRegistry';

export const SAVE_VERSION = 2;
const STORAGE_KEY = 'rubezh_game_save_v2';

export interface PlayerProfileSave {
  callsign: string;
  characterId: string;
  rankTitle: string;
  missionsCompleted: number;
  objectivesCleared: number;
  intelRecovered: number;
}

export interface MissionCheckpointSave {
  missionId: string;
  checkpointId: string;
  playerPosition: [number, number, number];
  playerYaw: number;
  playerHealth: number;
  completedObjectives: string[];
  discoveredIntel: string[];
  equippedId: EquipmentId;
  savedAt: string;
}

export interface CampaignSave {
  activeMissionId: string;
  unlockedMissions: string[];
  completedMissions: string[];
  checkpoint: MissionCheckpointSave | null;
}

export interface RubezhSaveData {
  version: number;
  updatedAt: string;
  settings: GameSettings;
  profile: PlayerProfileSave;
  campaign: CampaignSave;
  unlockedEquipment: EquipmentId[];
}

export function createDefaultSaveData(): RubezhSaveData {
  return {
    version: SAVE_VERSION,
    updatedAt: new Date().toISOString(),
    settings: createDefaultSettings(),
    profile: {
      callsign: 'KORSAR-1',
      characterId: 'player_nomad_01',
      rankTitle: 'Sector Scout',
      missionsCompleted: 0,
      objectivesCleared: 0,
      intelRecovered: 0,
    },
    campaign: {
      activeMissionId: 'mission_01_breach',
      unlockedMissions: ['mission_01_breach'],
      completedMissions: [],
      checkpoint: null,
    },
    unlockedEquipment: ['eq_kr74', 'eq_pm9', 'eq_scanner', 'eq_radio', 'eq_medkit', 'eq_unarmed'],
  };
}

function isObject(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}

export function loadSaveData(): { data: RubezhSaveData; recoveredFromError: boolean } {
  const fallback = createDefaultSaveData();
  if (typeof window === 'undefined' || !window.localStorage) {
    return { data: fallback, recoveredFromError: false };
  }

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return { data: fallback, recoveredFromError: false };
    const parsed: unknown = JSON.parse(raw);
    if (!isObject(parsed)) {
      return { data: fallback, recoveredFromError: true };
    }

    const sIn = isObject(parsed.settings) ? parsed.settings : {};
    const defS = fallback.settings;
    const settings: GameSettings = {
      graphics: { ...defS.graphics, ...(isObject(sIn.graphics) ? sIn.graphics : {}) },
      controls: {
        ...defS.controls,
        ...(isObject(sIn.controls) ? sIn.controls : {}),
        bindings: {
          ...defS.controls.bindings,
          ...(isObject(sIn.controls) && isObject(sIn.controls.bindings) ? sIn.controls.bindings : {}),
        },
      },
      audio: { ...defS.audio, ...(isObject(sIn.audio) ? sIn.audio : {}) },
      gameplay: { ...defS.gameplay, ...(isObject(sIn.gameplay) ? sIn.gameplay : {}) },
      system: { ...defS.system, ...(isObject(sIn.system) ? sIn.system : {}) },
    };

    const profile: PlayerProfileSave = {
      ...fallback.profile,
      ...(isObject(parsed.profile) ? parsed.profile : {}),
    };

    const campIn = isObject(parsed.campaign) ? parsed.campaign : {};
    const campaign: CampaignSave = {
      activeMissionId: typeof campIn.activeMissionId === 'string' ? campIn.activeMissionId : fallback.campaign.activeMissionId,
      unlockedMissions: Array.isArray(campIn.unlockedMissions) && campIn.unlockedMissions.length > 0
        ? (campIn.unlockedMissions as string[])
        : fallback.campaign.unlockedMissions,
      completedMissions: Array.isArray(campIn.completedMissions) ? (campIn.completedMissions as string[]) : [],
      checkpoint: isObject(campIn.checkpoint) ? (campIn.checkpoint as unknown as MissionCheckpointSave) : null,
    };

    const unlockedEquipment = Array.isArray(parsed.unlockedEquipment) && parsed.unlockedEquipment.length > 0
      ? (parsed.unlockedEquipment as EquipmentId[]).filter((id) => (id as string) !== 'eq_flashlight')
      : fallback.unlockedEquipment;

    return {
      data: {
        version: SAVE_VERSION,
        updatedAt: typeof parsed.updatedAt === 'string' ? parsed.updatedAt : new Date().toISOString(),
        settings,
        profile,
        campaign,
        unlockedEquipment,
      },
      recoveredFromError: false,
    };
  } catch {
    // Preserve raw corrupted payload under backup key instead of silently wiping user data
    try {
      const corrupt = window.localStorage.getItem(STORAGE_KEY);
      if (corrupt) {
        window.localStorage.setItem(`${STORAGE_KEY}_corrupt_backup`, corrupt);
      }
    } catch {
      // ignore storage quota errors
    }
    return { data: fallback, recoveredFromError: true };
  }
}

export function persistSaveData(data: RubezhSaveData): boolean {
  if (typeof window === 'undefined' || !window.localStorage) return false;
  try {
    const next: RubezhSaveData = {
      ...data,
      version: SAVE_VERSION,
      updatedAt: new Date().toISOString(),
    };
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    return true;
  } catch {
    return false;
  }
}

export function resetSaveData(preserveSettings = true): RubezhSaveData {
  const existing = loadSaveData().data;
  const fresh = createDefaultSaveData();
  if (preserveSettings) {
    fresh.settings = existing.settings;
  }
  persistSaveData(fresh);
  return fresh;
}
