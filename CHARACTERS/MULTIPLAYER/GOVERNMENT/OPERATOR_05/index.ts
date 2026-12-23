import type { CharacterProfile } from '../../../PLAYER/CONFIG/characterTypes';

export const OPERATOR_05_PROFILE: CharacterProfile = {
  id: 'gov_operator_05',
  callsign: 'VEKTOR-5',
  fullName: 'Maj. Oleg Tarasov',
  faction: 'government',
  roleTitle: 'Perimeter Reconnaissance Officer',
  summary: 'Long-range observer patrolling elevated catwalks and rail sidings.',
  silhouetteNote: 'Beret & comms rig, slender recon frame.',
  headgear: 'beret_comms',
  rig: 'recon_harness',
  pack: 'hip_pouches',
  pauldrons: false,
  kneepads: false,
  proportions: { heightScale: 1.04, shoulderWidth: 0.96, chestDepth: 0.94, armThickness: 0.94, legThickness: 0.96, headScale: 0.99 },
  palette: { jacket: 0x444b3d, trousers: 0x32372d, vest: 0x292d25, leather: 0x281e17, skin: 0xc79e82, helmet: 0x6e2b25, accent: 0x8f342d, camoPattern: 'olive_fleck' },
};
