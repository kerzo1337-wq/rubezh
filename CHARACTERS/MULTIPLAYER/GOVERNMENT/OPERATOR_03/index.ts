import type { CharacterProfile } from '../../../PLAYER/CONFIG/characterTypes';

export const OPERATOR_03_PROFILE: CharacterProfile = {
  id: 'gov_operator_03',
  callsign: 'MAYAK-3',
  fullName: 'Lt. Irina Sorokina',
  faction: 'government',
  roleTitle: 'Signal & Comms Coordinator',
  summary: 'Agile communications officer carrying sector relay antenna.',
  silhouetteNote: 'Comms helmet, whip-antenna pack & wrist telemetry.',
  headgear: 'helmet_comms',
  rig: 'recon_harness',
  pack: 'comms_antenna',
  pauldrons: false,
  kneepads: true,
  proportions: { heightScale: 0.96, shoulderWidth: 0.92, chestDepth: 0.93, armThickness: 0.92, legThickness: 0.95, headScale: 0.98 },
  palette: { jacket: 0x424c54, trousers: 0x313840, vest: 0x262c32, leather: 0x24201c, skin: 0xd2ae96, helmet: 0x37414a, accent: 0x5288a8, camoPattern: 'urban_slate' },
};
