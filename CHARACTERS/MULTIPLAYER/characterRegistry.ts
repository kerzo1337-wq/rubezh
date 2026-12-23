import type { CharacterProfile, FactionId } from '../PLAYER/CONFIG/characterTypes';
import { PLAYER_DEFAULT_PROFILE } from '../PLAYER/MODEL/playerProfile';

export interface CharacterRosterEntry {
  id: string;
  callsign: string;
  fullName: string;
  faction: FactionId;
  roleTitle: string;
  summary: string;
  silhouetteNote: string;
  swatchHex: string;
  accentHex: string;
  loadProfile: () => Promise<CharacterProfile>;
}

export const CHARACTER_ROSTER: CharacterRosterEntry[] = [
  {
    id: PLAYER_DEFAULT_PROFILE.id,
    callsign: PLAYER_DEFAULT_PROFILE.callsign,
    fullName: PLAYER_DEFAULT_PROFILE.fullName,
    faction: 'independent',
    roleTitle: PLAYER_DEFAULT_PROFILE.roleTitle,
    summary: PLAYER_DEFAULT_PROFILE.summary,
    silhouetteNote: PLAYER_DEFAULT_PROFILE.silhouetteNote,
    swatchHex: '#4b5344',
    accentHex: '#c89b52',
    loadProfile: async () => PLAYER_DEFAULT_PROFILE,
  },
  // 5 Government Security Operators (lazy dynamic imports)
  {
    id: 'gov_operator_01',
    callsign: 'SOKOL-1',
    fullName: 'Capt. Viktor Gromov',
    faction: 'government',
    roleTitle: 'State Containment Assault Lead',
    summary: 'Senior Sever perimeter commander in slate-charcoal armor.',
    silhouetteNote: 'Ballistic visor helmet & heavy ceramic plate carrier.',
    swatchHex: '#353e46',
    accentHex: '#c89b52',
    loadProfile: async () => (await import('./GOVERNMENT/OPERATOR_01/index')).OPERATOR_01_PROFILE,
  },
  {
    id: 'gov_operator_02',
    callsign: 'SHIELD-2',
    fullName: 'Sgt. Dmitri Volkov',
    faction: 'government',
    roleTitle: 'Heavy Breacher Specialist',
    summary: 'Broad-shouldered close-entry specialist with layered pauldrons.',
    silhouetteNote: 'Wide breacher rig with amber trim & goggles helmet.',
    swatchHex: '#3b423c',
    accentHex: '#b97b38',
    loadProfile: async () => (await import('./GOVERNMENT/OPERATOR_02/index')).OPERATOR_02_PROFILE,
  },
  {
    id: 'gov_operator_03',
    callsign: 'MAYAK-3',
    fullName: 'Lt. Irina Sorokina',
    faction: 'government',
    roleTitle: 'Signal & Comms Coordinator',
    summary: 'Agile communications officer carrying sector relay antenna.',
    silhouetteNote: 'Comms helmet, whip-antenna pack & wrist telemetry.',
    swatchHex: '#424c54',
    accentHex: '#5288a8',
    loadProfile: async () => (await import('./GOVERNMENT/OPERATOR_03/index')).OPERATOR_03_PROFILE,
  },
  {
    id: 'gov_operator_04',
    callsign: 'BARYER-4',
    fullName: 'Sgt. Pavel Kolesnikov',
    faction: 'government',
    roleTitle: 'Biohazard Medical Support',
    summary: 'Containment field medic assigned to Sever quarantine checkpoints.',
    silhouetteNote: 'Sealed hood over respirator & medical pack.',
    swatchHex: '#4a5458',
    accentHex: '#b84b3e',
    loadProfile: async () => (await import('./GOVERNMENT/OPERATOR_04/index')).OPERATOR_04_PROFILE,
  },
  {
    id: 'gov_operator_05',
    callsign: 'VEKTOR-5',
    fullName: 'Maj. Oleg Tarasov',
    faction: 'government',
    roleTitle: 'Perimeter Reconnaissance Officer',
    summary: 'Long-range observer patrolling elevated catwalks and rail sidings.',
    silhouetteNote: 'Beret & comms rig, slender recon frame.',
    swatchHex: '#444b3d',
    accentHex: '#8f342d',
    loadProfile: async () => (await import('./GOVERNMENT/OPERATOR_05/index')).OPERATOR_05_PROFILE,
  },
  // 5 Underground Fighters (lazy dynamic imports)
  {
    id: 'und_fighter_01',
    callsign: 'KORT-1',
    fullName: 'Ilya Savitsky',
    faction: 'underground',
    roleTitle: 'District Runner & Pathfinder',
    summary: 'Fast underground courier navigating perimeter breaches.',
    silhouetteNote: 'Hood & mask, field coat, slung duffel.',
    swatchHex: '#5c4f41',
    accentHex: '#c27b3a',
    loadProfile: async () => (await import('./UNDERGROUND/FIGHTER_01/index')).FIGHTER_01_PROFILE,
  },
  {
    id: 'und_fighter_02',
    callsign: 'ZOLA-2',
    fullName: 'Artyom Melnik',
    faction: 'underground',
    roleTitle: 'Boiler & Salvage Mechanic',
    summary: 'Heavy-set former TEC-02 mechanic wearing patched parka.',
    silhouetteNote: 'Knit beanie with dust goggles & frame rucksack.',
    swatchHex: '#5b4636',
    accentHex: '#a65336',
    loadProfile: async () => (await import('./UNDERGROUND/FIGHTER_02/index')).FIGHTER_02_PROFILE,
  },
  {
    id: 'und_fighter_03',
    callsign: 'VETER-3',
    fullName: 'Sergei Rudenko',
    faction: 'underground',
    roleTitle: 'Depot Guard Veteran',
    summary: 'Former watchman in mismatched surplus vest and half-respirator.',
    silhouetteNote: 'Field cap + respirator & surplus chest vest.',
    swatchHex: '#494f43',
    accentHex: '#b08a46',
    loadProfile: async () => (await import('./UNDERGROUND/FIGHTER_03/index')).FIGHTER_03_PROFILE,
  },
  {
    id: 'und_fighter_04',
    callsign: 'ISKRA-4',
    fullName: 'Marina Belova',
    faction: 'underground',
    roleTitle: 'Chem-Sector Scavenger',
    summary: 'Chemical-zone specialist in sealed teal-slate parka & respirator.',
    silhouetteNote: 'Sealed hood + twin canister respirator.',
    swatchHex: '#405456',
    accentHex: '#c29248',
    loadProfile: async () => (await import('./UNDERGROUND/FIGHTER_04/index')).FIGHTER_04_PROFILE,
  },
  {
    id: 'und_fighter_05',
    callsign: 'TUMAN-5',
    fullName: 'Nikolai Orlov',
    faction: 'underground',
    roleTitle: 'Rail Yard Lookout',
    summary: 'Tall, lean observer stationed near the Dead Station sidings.',
    silhouetteNote: 'Field cap + respirator, weathered coat, hip pouches.',
    swatchHex: '#625a48',
    accentHex: '#8d4936',
    loadProfile: async () => (await import('./UNDERGROUND/FIGHTER_05/index')).FIGHTER_05_PROFILE,
  },
];

export async function loadCharacterProfileById(id: string): Promise<CharacterProfile> {
  const entry = CHARACTER_ROSTER.find((c) => c.id === id) ?? CHARACTER_ROSTER[0];
  return entry.loadProfile();
}
