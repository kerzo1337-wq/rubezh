import type { CharacterProfile } from '../../../PLAYER/CONFIG/characterTypes';

export const FIGHTER_01_PROFILE: CharacterProfile = {
  id: 'und_fighter_01',
  callsign: 'KORT-1',
  fullName: 'Ilya Savitsky',
  faction: 'underground',
  roleTitle: 'District Runner & Pathfinder',
  summary: 'Fast underground courier navigating perimeter breaches.',
  silhouetteNote: 'Hood & mask, field coat, slung duffel.',
  headgear: 'hood_mask',
  rig: 'field_coat',
  pack: 'slung_duffel',
  pauldrons: false,
  kneepads: false,
  proportions: { heightScale: 0.98, shoulderWidth: 0.95, chestDepth: 0.95, armThickness: 0.94, legThickness: 0.95, headScale: 0.99 },
  palette: { jacket: 0x5c4f41, trousers: 0x363432, vest: 0x3e352b, leather: 0x2d2118, skin: 0xc9a388, helmet: 0x4d4237, accent: 0xc27b3a, camoPattern: 'woodland_worn' },
};
