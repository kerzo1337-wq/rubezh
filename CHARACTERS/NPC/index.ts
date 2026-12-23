import type { CharacterProfile } from '../PLAYER/CONFIG/characterTypes';

/**
 * NPC archetype placeholder foundation for Stage 02.
 * Full autonomous NPC behavior & dialogue belong to Stage 03+ and are intentionally deferred.
 */
export interface NpcFoundationProfile {
  archetypeId: string;
  role: string;
  baseProfile: CharacterProfile;
}

export const NPC_ARCHETYPES: NpcFoundationProfile[] = [];
