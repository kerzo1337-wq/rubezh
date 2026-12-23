import * as THREE from 'three';
import { CAMPAIGN_MISSIONS, getMissionById, SKIRMISH_MISSION, type MissionDefinition, type MissionObjectiveDef } from './campaignData';
import type { WeatherProfileId } from '../WEATHER/weatherSystem';
import type { LanguageCode } from '../CONFIG/settingsConfig';

export interface ActiveObjectiveStatus {
  id: string;
  title: string;
  detail: string;
  optional: boolean;
  completed: boolean;
  targetPos?: [number, number, number];
}

export interface MissionRuntimeSnapshot {
  missionId: string;
  isSkirmish: boolean;
  sectorTag: string;
  missionTitle: string;
  objectives: ActiveObjectiveStatus[];
  primaryCompleted: number;
  primaryTotal: number;
  elapsedSeconds: number;
  enemiesRemaining: number;
  enemiesNeutralized: number;
  headshots: number;
  outcome: 'active' | 'completed' | 'failed';
  checkpointMessage: string | null;
}

export interface MissionEventResult {
  newlyCompletedObjective?: MissionObjectiveDef;
  newWeather?: WeatherProfileId;
  reachedCheckpoint?: string;
  missionCompleted?: boolean;
}

export class MissionManager {
  private def: MissionDefinition = CAMPAIGN_MISSIONS[0];
  private completedIds = new Set<string>();
  private discoveredIntelIds = new Set<string>();
  private elapsedSeconds = 0;
  private enemiesNeutralized = 0;
  private headshots = 0;
  private outcome: 'active' | 'completed' | 'failed' = 'active';
  private checkpointMessage: string | null = null;
  private interactablePositions = new Map<string, [number, number, number]>();

  public startMission(
    missionId: string,
    completedSeed: string[] = [],
    discoveredIntelSeed: string[] = [],
    interactablePositions?: Map<string, [number, number, number]>
  ): MissionDefinition {
    this.def = getMissionById(missionId);
    this.completedIds = new Set(completedSeed);
    this.discoveredIntelIds = new Set(discoveredIntelSeed);
    this.elapsedSeconds = 0;
    this.enemiesNeutralized = 0;
    this.headshots = 0;
    this.outcome = 'active';
    this.checkpointMessage = null;
    if (interactablePositions) {
      this.interactablePositions = interactablePositions;
    }
    return this.def;
  }

  public getDefinition(): MissionDefinition {
    return this.def;
  }

  public getCompletedObjectiveIds(): string[] {
    return Array.from(this.completedIds);
  }

  public getDiscoveredIntelIds(): string[] {
    return Array.from(this.discoveredIntelIds);
  }

  public recordEnemyKill(isHeadshot: boolean): void {
    this.enemiesNeutralized += 1;
    if (isHeadshot) this.headshots += 1;
  }

  public markFailed(): void {
    this.outcome = 'failed';
  }

  public tick(
    dt: number,
    playerPos: THREE.Vector3,
    aliveEnemies: Array<{ id: string; priority: boolean; position: [number, number, number] }>
  ): MissionEventResult {
    if (this.outcome !== 'active') return {};
    this.elapsedSeconds += dt;

    const result: MissionEventResult = {};
    for (const obj of this.def.objectives) {
      if (this.completedIds.has(obj.id)) continue;

      if (obj.kind === 'reach_zone' && obj.zoneCenter) {
        // Require earlier mandatory objectives before final extraction
        const priorPending = this.def.objectives.some(
          (other) => other !== obj && !other.optional && !this.completedIds.has(other.id)
        );
        if (!priorPending) {
          const dx = playerPos.x - obj.zoneCenter[0];
          const dz = playerPos.z - obj.zoneCenter[2];
          const r = obj.zoneRadius ?? 8.0;
          if (dx * dx + dz * dz <= r * r) {
            this.completeObjective(obj, result);
          }
        }
      } else if (obj.kind === 'eliminate_all') {
        if (aliveEnemies.length === 0) {
          this.completeObjective(obj, result);
        }
      } else if (obj.kind === 'eliminate_priority') {
        const remainingPriority = aliveEnemies.filter((e) => e.priority).length;
        if (remainingPriority === 0) {
          this.completeObjective(obj, result);
        }
      }
    }

    if (this.checkMissionCompletion()) {
      this.outcome = 'completed';
      result.missionCompleted = true;
    }

    return result;
  }

  public onInteract(targetId: string): MissionEventResult {
    if (this.outcome !== 'active') return {};
    this.discoveredIntelIds.add(targetId);

    const result: MissionEventResult = {};
    for (const obj of this.def.objectives) {
      if (this.completedIds.has(obj.id)) continue;
      if (obj.kind === 'interact' && obj.targetId === targetId) {
        this.completeObjective(obj, result);
      }
    }

    if (this.checkMissionCompletion()) {
      this.outcome = 'completed';
      result.missionCompleted = true;
    }
    return result;
  }

  private completeObjective(obj: MissionObjectiveDef, out: MissionEventResult): void {
    this.completedIds.add(obj.id);
    out.newlyCompletedObjective = obj;
    if (obj.checkpointId) {
      this.checkpointMessage = obj.checkpointId;
      out.reachedCheckpoint = obj.checkpointId;
    }
    if (obj.weatherTransitionOnComplete) {
      out.newWeather = obj.weatherTransitionOnComplete;
    }
  }

  private checkMissionCompletion(): boolean {
    const primary = this.def.objectives.filter((o) => !o.optional);
    return primary.length > 0 && primary.every((o) => this.completedIds.has(o.id));
  }

  public getNearestActiveObjectivePos(): [number, number, number] | null {
    for (const obj of this.def.objectives) {
      if (this.completedIds.has(obj.id) || obj.optional) continue;
      if (obj.zoneCenter) return obj.zoneCenter;
      if (obj.targetId && this.interactablePositions.has(obj.targetId)) {
        return this.interactablePositions.get(obj.targetId) ?? null;
      }
    }
    return null;
  }

  public getSnapshot(lang: LanguageCode, aliveCount: number): MissionRuntimeSnapshot {
    const primary = this.def.objectives.filter((o) => !o.optional);
    const primaryCompleted = primary.filter((o) => this.completedIds.has(o.id)).length;
    return {
      missionId: this.def.id,
      isSkirmish: this.def.id === SKIRMISH_MISSION.id,
      sectorTag: this.def.sectorTag,
      missionTitle: lang === 'ru' ? this.def.titleRu : this.def.titleEn,
      objectives: this.def.objectives.map((o) => ({
        id: o.id,
        title: lang === 'ru' ? o.titleRu : o.titleEn,
        detail: lang === 'ru' ? o.detailRu : o.detailEn,
        optional: Boolean(o.optional),
        completed: this.completedIds.has(o.id),
        targetPos: o.zoneCenter ?? (o.targetId ? this.interactablePositions.get(o.targetId) : undefined),
      })),
      primaryCompleted,
      primaryTotal: primary.length,
      elapsedSeconds: Math.round(this.elapsedSeconds),
      enemiesRemaining: aliveCount,
      enemiesNeutralized: this.enemiesNeutralized,
      headshots: this.headshots,
      outcome: this.outcome,
      checkpointMessage: this.checkpointMessage,
    };
  }
}
