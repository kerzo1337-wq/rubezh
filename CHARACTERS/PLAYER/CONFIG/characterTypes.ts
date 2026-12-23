export type FactionId = 'independent' | 'government' | 'underground';

export type HeadgearKind =
  | 'helmet_visor'
  | 'helmet_goggles'
  | 'helmet_comms'
  | 'hood_mask'
  | 'beanie_goggles'
  | 'cap_respirator'
  | 'beret_comms'
  | 'hood_respirator';

export type RigKind =
  | 'plate_carrier'
  | 'heavy_breacher'
  | 'recon_harness'
  | 'field_coat'
  | 'parka_rig'
  | 'surplus_vest';

export type PackKind =
  | 'assault_pack'
  | 'breacher_kit'
  | 'comms_antenna'
  | 'med_bag'
  | 'slung_duffel'
  | 'frame_rucksack'
  | 'hip_pouches'
  | 'none';

export interface BodyProportions {
  heightScale: number;
  shoulderWidth: number;
  chestDepth: number;
  armThickness: number;
  legThickness: number;
  headScale: number;
}

export interface CharacterPalette {
  jacket: number;
  trousers: number;
  vest: number;
  leather: number;
  skin: number;
  helmet: number;
  accent: number;
  camoPattern: 'solid' | 'olive_fleck' | 'urban_slate' | 'woodland_worn';
}

export interface CharacterProfile {
  id: string;
  callsign: string;
  fullName: string;
  faction: FactionId;
  roleTitle: string;
  summary: string;
  silhouetteNote: string;
  headgear: HeadgearKind;
  rig: RigKind;
  pack: PackKind;
  pauldrons: boolean;
  kneepads: boolean;
  proportions: BodyProportions;
  palette: CharacterPalette;
}
