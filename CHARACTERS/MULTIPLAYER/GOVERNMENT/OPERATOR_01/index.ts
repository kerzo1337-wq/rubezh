import type { CharacterProfile } from '../../../PLAYER/CONFIG/characterTypes';

export const OPERATOR_01_PROFILE: CharacterProfile = {
  id: 'gov_operator_01',
  callsign: 'SOKOL-1',
  fullName: 'Capt. Viktor Gromov',
  faction: 'government',
  roleTitle: 'State Containment Assault Lead',
  summary: 'Senior Sever perimeter commander in slate-charcoal armor.',
  silhouetteNote: 'Ballistic visor helmet & heavy ceramic plate carrier.',
  headgear: 'helmet_visor',
  rig: 'plate_carrier',
  pack: 'assault_pack',
  pauldrons: true,
  kneepads: true,
  proportions: { heightScale: 1.03, shoulderWidth: 1.08, chestDepth: 1.06, armThickness: 1.06, legThickness: 1.04, headScale: 1.0 },
  palette: { jacket: 0x353e46, trousers: 0x262d34, vest: 0x1e242a, leather: 0x201d1a, skin: 0xc8a186, helmet: 0x293038, accent: 0xc89b52, camoPattern: 'urban_slate' },
};
