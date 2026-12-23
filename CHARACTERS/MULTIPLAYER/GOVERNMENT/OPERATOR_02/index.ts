import type { CharacterProfile } from '../../../PLAYER/CONFIG/characterTypes';

export const OPERATOR_02_PROFILE: CharacterProfile = {
  id: 'gov_operator_02',
  callsign: 'SHIELD-2',
  fullName: 'Sgt. Dmitri Volkov',
  faction: 'government',
  roleTitle: 'Heavy Breacher Specialist',
  summary: 'Broad-shouldered close-entry specialist with layered pauldrons.',
  silhouetteNote: 'Wide breacher rig with amber trim & goggles helmet.',
  headgear: 'helmet_goggles',
  rig: 'heavy_breacher',
  pack: 'breacher_kit',
  pauldrons: true,
  kneepads: true,
  proportions: { heightScale: 1.06, shoulderWidth: 1.18, chestDepth: 1.14, armThickness: 1.16, legThickness: 1.12, headScale: 1.02 },
  palette: { jacket: 0x3b423c, trousers: 0x2d322e, vest: 0x242824, leather: 0x1e1c18, skin: 0xc49c82, helmet: 0x2e342f, accent: 0xb97b38, camoPattern: 'solid' },
};
