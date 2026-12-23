export type CameraPresetId =
  | 'main_gate'
  | 'factory_yard'
  | 'dead_station'
  | 'warehouse_interior'
  | 'power_complex'
  | 'east_chem_sector'
  | 'fuel_garages'
  | 'elevated_overview';

export interface CameraPreset {
  id: CameraPresetId;
  label: string;
  category: 'Street' | 'Interior' | 'Overview' | 'Sightline';
  position: [number, number, number];
  target: [number, number, number];
  fov?: number;
  note: string;
}

export interface ColliderBox {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

/**
 * Single source of truth for the 5x-expanded PROMZONA Mega-Industrial District.
 * Playable compound: 320m (X: -160..+160) x 270m (Z: -145..+125) = 86,400 m2 (>5x previous),
 * outer terrain 2200x2200m.
 */
export const DISTRICT_BOUNDS = {
  playableHalfX: 158,
  playableMinZ: -143,
  playableMaxZ: 138,
  terrainSize: 2200,
};

export const CAMERA_PRESETS: CameraPreset[] = [
  {
    id: 'main_gate',
    label: 'South Gate',
    category: 'Street',
    position: [2.2, 2.4, 134.0],
    target: [-6.0, 8.5, 10.0],
    fov: 58,
    note: 'Entering the overgrown decommissioned Sever Corp checkpoint toward the sprawling 320×270m abandoned complex.',
  },
  {
    id: 'factory_yard',
    label: 'Central Plaza',
    category: 'Street',
    position: [10.5, 2.2, 22.0],
    target: [-30.0, 8.5, -18.0],
    fov: 60,
    note: 'Central square looking past cold Hall 04 toward the towering West Turbine Mega-Hall and dead smokestacks.',
  },
  {
    id: 'dead_station',
    label: 'Dead Station',
    category: 'Sightline',
    position: [-36.0, 3.0, -96.5],
    target: [28.0, 5.5, -104.0],
    fov: 60,
    note: 'Derelict non-working rail freight station with stalled locomotive, tankers, boarded dispatch house, and 32m silos.',
  },
  {
    id: 'warehouse_interior',
    label: 'Depot Interior',
    category: 'Interior',
    position: [13.2, 1.9, -4.0],
    target: [28.0, 3.2, -14.5],
    fov: 64,
    note: 'Inside unpowered Warehouse B-2: overhead 10T bridge crane, forklift, racks, and vintage ceramic office.',
  },
  {
    id: 'power_complex',
    label: 'Power & TЭЦ',
    category: 'Sightline',
    position: [-64.0, 6.0, -24.0],
    target: [-122.0, 15.0, -80.0],
    fov: 62,
    note: 'West heavy sector: 62m Turbine Hall, coal conveyor skybridges, cold TЭЦ-02 boiler block, and 38m Cooling Towers.',
  },
  {
    id: 'east_chem_sector',
    label: 'East Chem & Docks',
    category: 'Sightline',
    position: [62.0, 3.8, 46.0],
    target: [112.0, 11.0, 12.0],
    fov: 60,
    note: 'East chemical cracking pipe-frame complex, 62m High-Bay Terminal B-4, 24m water tower, and 8-story dormitory.',
  },
  {
    id: 'fuel_garages',
    label: 'Closed АЗС & Auto',
    category: 'Street',
    position: [-20.5, 2.0, 40.5],
    target: [-48.5, 2.6, 28.0],
    fov: 60,
    note: 'Boarded-up closed АЗС-04 fueling depot, overgrown concrete apron, 8-bay garages, and Auto Repair Workshop.',
  },
  {
    id: 'elevated_overview',
    label: 'District Aerial',
    category: 'Overview',
    position: [168.0, 102.0, 162.0],
    target: [-6.0, 8.0, -12.0],
    fov: 52,
    note: 'Full 320m × 270m mega-district overview confirming 10× architectural volume, dead rail station, and 360° skybox.',
  },
];

/**
 * AABB collision volumes for smooth first-person walk exploration across the 5x expanded mega-compound.
 */
export const WALK_COLLIDERS: ColliderBox[] = [
  // Core Factory Hall 04 + Smokestack
  { minX: -28.6, maxX: -5.4, minZ: -26.6, maxZ: -10.4 },
  { minX: -30.5, maxX: -25.2, minZ: -31.5, maxZ: -26.2 },
  // Warehouse B-2 walls (west bay & SE door open)
  { minX: 11.4, maxX: 34.6, minZ: -22.6, maxZ: -21.2 },
  { minX: 33.4, maxX: 34.6, minZ: -22.6, maxZ: 5.6 },
  { minX: 11.4, maxX: 22.4, minZ: 4.4, maxZ: 5.6 },
  { minX: 26.2, maxX: 34.6, minZ: 4.4, maxZ: 5.6 },
  { minX: 11.4, maxX: 12.6, minZ: -22.6, maxZ: -11.4 },
  { minX: 11.4, maxX: 12.6, minZ: -4.0, maxZ: 5.6 },
  // Garage Cooperative Row (8 bays) & Substation
  { minX: -36.0, maxX: -24.8, minZ: 1.8, maxZ: 29.5 },
  { minX: -29.8, maxX: -21.2, minZ: -8.6, maxZ: -1.6 },
  // Auto Repair Shop (open on East face)
  { minX: -62.2, maxX: -46.0, minZ: 1.8, maxZ: 3.0 },
  { minX: -62.2, maxX: -60.8, minZ: 1.8, maxZ: 18.2 },
  { minX: -62.2, maxX: -46.0, minZ: 17.0, maxZ: 18.2 },
  // Closed Fuel Station island
  { minX: -52.5, maxX: -45.5, minZ: 40.5, maxZ: 43.5 },
  // East Water Tower & HV Transformer enclosure
  { minX: 47.6, maxX: 56.4, minZ: -22.4, maxZ: -13.6 },
  { minX: 43.8, maxX: 60.2, minZ: 3.8, maxZ: 20.2 },
  // North fuel silos & inner rail cars
  { minX: 1.5, maxX: 14.5, minZ: -34.2, maxZ: -27.0 },
  { minX: -30.5, maxX: -14.5, minZ: -53.8, maxZ: -50.2 },
  { minX: 20.5, maxX: 35.5, minZ: -53.8, maxZ: -50.2 },
  // East cargo container stacks
  { minX: 44.8, maxX: 51.2, minZ: 39.8, maxZ: 45.6 },
  { minX: 55.8, maxX: 62.0, minZ: 39.3, maxZ: 45.8 },

  // --- NEW 5X / 10X EXPANSION COLLIDERS ---
  // Dead Station Building & North Freight Terminal Г-1 & Sheds & Silos
  { minX: -24.2, maxX: 12.2, minZ: -96.2, maxZ: -81.8 },
  { minX: 75.5, maxX: 126.5, minZ: -97.5, maxZ: -79.5 },
  { minX: 129.0, maxX: 157.0, minZ: -97.5, maxZ: -79.0 },
  { minX: 33.5, maxX: 64.5, minZ: -69.5, maxZ: -56.5 },
  { minX: 75.5, maxX: 128.5, minZ: -69.5, maxZ: -56.5 },
  // Dead Station Stalled Trains (Z = -102 and -108)
  { minX: -56.0, maxX: -10.0, minZ: -103.8, maxZ: -100.2 },
  { minX: 8.0, maxX: 67.0, minZ: -109.8, maxZ: -106.2 },
  // West Turbine Hall (walls along Z:-34..+14, leaving central E-W aisle Z:-14..-6 walkable!)
  { minX: -146.5, maxX: -83.5, minZ: -34.5, maxZ: -32.5 },
  { minX: -146.5, maxX: -83.5, minZ: 12.5, maxZ: 14.5 },
  { minX: -146.5, maxX: -144.5, minZ: -34.5, maxZ: -14.0 },
  { minX: -146.5, maxX: -144.5, minZ: -6.0, maxZ: 14.5 },
  { minX: -85.5, maxX: -83.5, minZ: -34.5, maxZ: -14.0 },
  { minX: -85.5, maxX: -83.5, minZ: -6.0, maxZ: 14.5 },
  // West TЭЦ Boiler Complex, Coal Bunker & NW Cooling Towers
  { minX: -146.5, maxX: -87.5, minZ: -124.5, maxZ: -79.5 },
  { minX: -122.5, maxX: -97.5, minZ: -69.5, maxZ: -56.5 },
  // West 6-Story Admin Block & SW Hangars
  { minX: -142.5, maxX: -93.5, minZ: 23.5, maxZ: 54.5 },
  { minX: -144.5, maxX: -110.5, minZ: 68.5, maxZ: 92.5 },
  { minX: -106.5, maxX: -76.5, minZ: 68.5, maxZ: 90.5 },
  { minX: -144.5, maxX: -84.5, minZ: 100.5, maxZ: 112.5 },
  // East Terminal B-4, Chem Complex & SE Dormitory/Canteen
  { minX: 81.5, maxX: 144.5, minZ: -34.5, maxZ: 10.5 },
  { minX: 81.5, maxX: 138.5, minZ: 15.5, maxZ: 56.5 },
  { minX: 77.5, maxX: 138.5, minZ: 67.5, maxZ: 110.5 },
  // South Weighbridge Shed & Warehouses & SE Concrete Plant
  { minX: -54.5, maxX: -24.5, minZ: 71.5, maxZ: 90.5 },
  { minX: 18.5, maxX: 62.5, minZ: 72.5, maxZ: 110.5 },
  // New South Perimeter Wall & Guardhouse at Z = 125 (open gate X: -7.5..+7.5)
  { minX: 7.5, maxX: 14.5, minZ: 121.5, maxZ: 128.5 },
  { minX: -160.0, maxX: -7.5, minZ: 124.4, maxZ: 125.6 },
  { minX: 14.5, maxX: 160.0, minZ: 124.4, maxZ: 125.6 },
];
