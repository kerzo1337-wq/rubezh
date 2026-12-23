import type { CharacterProfile } from '../CONFIG/characterTypes';

export const PLAYER_DEFAULT_PROFILE: CharacterProfile = {
  id: 'player_nomad_01',
  callsign: 'KORSAR-1',
  fullName: 'Aleksei Voronov',
  faction: 'independent',
  roleTitle: 'District Recon Specialist',
  summary: 'Independent Promzona perimeter scout equipped with tactical rig, olive field parka, and patrol pack.',
  silhouetteNote: 'Ballistic visor helmet, modular chest rig, assault pack, reinforced kneepads.',
  headgear: 'helmet_visor',
  rig: 'plate_carrier',
  pack: 'assault_pack',
  pauldrons: false,
  kneepads: true,
  proportions: {
    heightScale: 1.0,
    shoulderWidth: 1.0,
    chestDepth: 1.0,
    armThickness: 1.0,
    legThickness: 1.0,
    headScale: 1.0,
  },
  palette: {
    jacket: 0x4b5344,
    trousers: 0x353b38,
    vest: 0x2d322d,
    leather: 0x2b231d,
    skin: 0xc9a388,
    helmet: 0x363d39,
    accent: 0xc89b52,
    camoPattern: 'olive_fleck',
  },
};
