import type { CharacterProfile } from '../../../PLAYER/CONFIG/characterTypes';

export const FIGHTER_02_PROFILE: CharacterProfile = {
  id: 'und_fighter_02',
  callsign: 'ZOLA-2',
  fullName: 'Artyom Melnik',
  faction: 'underground',
  roleTitle: 'Boiler & Salvage Mechanic',
  summary: 'Heavy-set former TEC-02 mechanic wearing patched parka.',
  silhouetteNote: 'Knit beanie with dust goggles & frame rucksack.',
  headgear: 'beanie_goggles',
  rig: 'parka_rig',
  pack: 'frame_rucksack',
  pauldrons: false,
  kneepads: true,
  proportions: { heightScale: 1.02, shoulderWidth: 1.14, chestDepth: 1.12, armThickness: 1.12, legThickness: 1.08, headScale: 1.02 },
  palette: { jacket: 0x5b4636, trousers: 0x3a3530, vest: 0x332b24, leather: 0x281c14, skin: 0xc1987c, helmet: 0x624532, accent: 0xa65336, camoPattern: 'solid' },
};
