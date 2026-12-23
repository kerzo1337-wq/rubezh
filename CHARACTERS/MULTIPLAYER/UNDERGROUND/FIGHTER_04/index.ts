import type { CharacterProfile } from '../../../PLAYER/CONFIG/characterTypes';

export const FIGHTER_04_PROFILE: CharacterProfile = {
  id: 'und_fighter_04',
  callsign: 'ISKRA-4',
  fullName: 'Marina Belova',
  faction: 'underground',
  roleTitle: 'Chem-Sector Scavenger',
  summary: 'Chemical-zone specialist in sealed teal-slate parka & respirator.',
  silhouetteNote: 'Sealed hood + twin canister respirator.',
  headgear: 'hood_respirator',
  rig: 'parka_rig',
  pack: 'med_bag',
  pauldrons: false,
  kneepads: true,
  proportions: { heightScale: 0.95, shoulderWidth: 0.9, chestDepth: 0.92, armThickness: 0.9, legThickness: 0.94, headScale: 0.97 },
  palette: { jacket: 0x405456, trousers: 0x2c3638, vest: 0x353c3d, leather: 0x201d19, skin: 0xd0ac94, helmet: 0x394b4d, accent: 0xc29248, camoPattern: 'solid' },
};
