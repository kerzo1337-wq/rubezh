import type { CharacterProfile } from '../../../PLAYER/CONFIG/characterTypes';

export const FIGHTER_03_PROFILE: CharacterProfile = {
  id: 'und_fighter_03',
  callsign: 'VETER-3',
  fullName: 'Sergei Rudenko',
  faction: 'underground',
  roleTitle: 'Depot Guard Veteran',
  summary: 'Former watchman in mismatched surplus vest and half-respirator.',
  silhouetteNote: 'Field cap + respirator & surplus chest vest.',
  headgear: 'cap_respirator',
  rig: 'surplus_vest',
  pack: 'assault_pack',
  pauldrons: false,
  kneepads: true,
  proportions: { heightScale: 1.01, shoulderWidth: 1.04, chestDepth: 1.03, armThickness: 1.03, legThickness: 1.02, headScale: 1.0 },
  palette: { jacket: 0x494f43, trousers: 0x3b3830, vest: 0x585341, leather: 0x2a2018, skin: 0xbe9578, helmet: 0x404439, accent: 0xb08a46, camoPattern: 'olive_fleck' },
};
