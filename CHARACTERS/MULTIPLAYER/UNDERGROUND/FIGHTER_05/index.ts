import type { CharacterProfile } from '../../../PLAYER/CONFIG/characterTypes';

export const FIGHTER_05_PROFILE: CharacterProfile = {
  id: 'und_fighter_05',
  callsign: 'TUMAN-5',
  fullName: 'Nikolai Orlov',
  faction: 'underground',
  roleTitle: 'Rail Yard Lookout',
  summary: 'Tall, lean observer stationed near the Dead Station sidings.',
  silhouetteNote: 'Field cap + respirator, weathered coat, hip pouches.',
  headgear: 'cap_respirator',
  rig: 'field_coat',
  pack: 'hip_pouches',
  pauldrons: false,
  kneepads: false,
  proportions: { heightScale: 1.07, shoulderWidth: 0.95, chestDepth: 0.93, armThickness: 0.92, legThickness: 0.94, headScale: 1.0 },
  palette: { jacket: 0x625a48, trousers: 0x393731, vest: 0x423d31, leather: 0x2e231a, skin: 0xc59d82, helmet: 0x4b463a, accent: 0x8d4936, camoPattern: 'woodland_worn' },
};
