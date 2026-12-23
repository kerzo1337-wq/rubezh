import type { CharacterProfile } from '../../../PLAYER/CONFIG/characterTypes';

export const OPERATOR_04_PROFILE: CharacterProfile = {
  id: 'gov_operator_04',
  callsign: 'BARYER-4',
  fullName: 'Sgt. Pavel Kolesnikov',
  faction: 'government',
  roleTitle: 'Biohazard Medical Support',
  summary: 'Containment field medic assigned to Sever quarantine checkpoints.',
  silhouetteNote: 'Sealed hood over respirator & medical pack.',
  headgear: 'hood_respirator',
  rig: 'plate_carrier',
  pack: 'med_bag',
  pauldrons: false,
  kneepads: true,
  proportions: { heightScale: 1.0, shoulderWidth: 1.01, chestDepth: 1.02, armThickness: 1.0, legThickness: 1.0, headScale: 1.0 },
  palette: { jacket: 0x4a5458, trousers: 0x394144, vest: 0x2c3235, leather: 0x23201d, skin: 0xc29b80, helmet: 0x414a4e, accent: 0xb84b3e, camoPattern: 'solid' },
};
