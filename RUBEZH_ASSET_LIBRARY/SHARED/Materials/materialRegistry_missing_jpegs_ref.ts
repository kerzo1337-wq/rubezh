import * as THREE from 'three';

export type TextureCategory =
  | '01_ARCHITECTURE'
  | '02_GROUND'
  | '03_METALS'
  | '04_WOOD_INTERIORS'
  | '05_ENVIRONMENT'
  | '06_SPECIALIZED';

export interface MaterialSourceRecord {
  id: string;
  label: string;
  category: TextureCategory;
  sourceFile: string;
  sourcePath: string; // Alias served from ASSETS/TEXTURES/<category>/<filename>
  resolution: string;
  format: 'JPEG';
  visualDescription: string;
  /** Authentic supplied maps only. Never claim derived bump relief is an authored normal map. */
  sourceMaps: {
    albedo: boolean;
    normal: boolean;
    roughness: boolean;
    metalness: boolean;
  };
  /** Calibrated physically plausible scalar response */
  roughness: number;
  metalness: number;
  /** Optional subtle runtime bump relief driven by albedo luminance (explicitly disclosed) */
  bumpScale: number;
  envMapIntensity: number;
  /** World-space meters per single 1x1 texture repeat */
  tileMeters: number;
  tint?: number;
  doubleSide?: boolean;
  usedIn: string[];
}

/**
 * Complete registry of all 40 real supplied 2048x2048 JPEG textures found in the repository root.
 * Visually audited via contact sheets before assignment.
 * Original root JPEG files are preserved unmodified and aliased through /ASSETS/TEXTURES/<category>/.
 */
export const MATERIAL_REGISTRY: MaterialSourceRecord[] = [
  // ------------------------------------------------------------------
  // 01_ARCHITECTURE (10 supplied textures)
  // ------------------------------------------------------------------
  {
    id: 'brick_red_weathered',
    label: 'Red Clay Brick',
    category: '01_ARCHITECTURE',
    sourceFile: '1797754475012.jpg',
    sourcePath: '/ASSETS/TEXTURES/01_ARCHITECTURE/1797754475012.jpg',
    resolution: '2048x2048',
    format: 'JPEG',
    visualDescription: 'Weathered red-terracotta running-bond clay brick with recessed lime mortar.',
    sourceMaps: { albedo: true, normal: false, roughness: false, metalness: false },
    roughness: 0.9,
    metalness: 0.02,
    bumpScale: 0.04,
    envMapIntensity: 0.45,
    tileMeters: 3.2,
    usedIn: ['Factory Hall 04 main facade', 'Window spandrels', 'North courtyard walls'],
  },
  {
    id: 'plaster_cream_aged',
    label: 'Aged Cream Plaster',
    category: '01_ARCHITECTURE',
    sourceFile: '1797754478636.jpg',
    sourcePath: '/ASSETS/TEXTURES/01_ARCHITECTURE/1797754478636.jpg',
    resolution: '2048x2048',
    format: 'JPEG',
    visualDescription: 'Warm pale beige stucco plaster with hairline cracks and subtle staining.',
    sourceMaps: { albedo: true, normal: false, roughness: false, metalness: false },
    roughness: 0.88,
    metalness: 0.0,
    bumpScale: 0.018,
    envMapIntensity: 0.4,
    tileMeters: 4.5,
    usedIn: ['Warehouse office interior walls', 'Guardhouse upper fascia', 'Garage #4 walls'],
  },
  {
    id: 'concrete_precast_panel',
    label: 'Precast Concrete Panel',
    category: '01_ARCHITECTURE',
    sourceFile: '1797754481489.jpg',
    sourcePath: '/ASSETS/TEXTURES/01_ARCHITECTURE/1797754481489.jpg',
    resolution: '2048x2048',
    format: 'JPEG',
    visualDescription: '3x3 grid precast industrial concrete panels with chamfered seams and tie-bolt recesses.',
    sourceMaps: { albedo: true, normal: false, roughness: false, metalness: false },
    roughness: 0.86,
    metalness: 0.04,
    bumpScale: 0.032,
    envMapIntensity: 0.5,
    tileMeters: 6.0,
    usedIn: ['Perimeter fence walls', 'Warehouse B-2 lower base', 'Factory structural pilasters'],
  },
  {
    id: 'plaster_olive_grey',
    label: 'Olive-Grey Plaster',
    category: '01_ARCHITECTURE',
    sourceFile: '1797754483609.jpg',
    sourcePath: '/ASSETS/TEXTURES/01_ARCHITECTURE/1797754483609.jpg',
    resolution: '2048x2048',
    format: 'JPEG',
    visualDescription: 'Weathered olive-slate painted exterior concrete with muted scuffing.',
    sourceMaps: { albedo: true, normal: false, roughness: false, metalness: false },
    roughness: 0.84,
    metalness: 0.02,
    bumpScale: 0.02,
    envMapIntensity: 0.48,
    tileMeters: 4.2,
    usedIn: ['Garage #3 facade', 'West corridor blast walls', 'Security gatehouse base'],
  },
  {
    id: 'brick_dark_sooty',
    label: 'Sooty Industrial Brick',
    category: '01_ARCHITECTURE',
    sourceFile: '1797754488696.jpg',
    sourcePath: '/ASSETS/TEXTURES/01_ARCHITECTURE/1797754488696.jpg',
    resolution: '2048x2048',
    format: 'JPEG',
    visualDescription: 'Dark smoked brown-charcoal brickwork suited to boiler houses and chimneys.',
    sourceMaps: { albedo: true, normal: false, roughness: false, metalness: false },
    roughness: 0.92,
    metalness: 0.03,
    bumpScale: 0.045,
    envMapIntensity: 0.4,
    tileMeters: 3.0,
    usedIn: ['Hall 04 smokestack', 'Boiler substation building', 'Chimney pedestal'],
  },
  {
    id: 'block_cinder_grey',
    label: 'Concrete Block Masonry',
    category: '01_ARCHITECTURE',
    sourceFile: '1797754491163.jpg',
    sourcePath: '/ASSETS/TEXTURES/01_ARCHITECTURE/1797754491163.jpg',
    resolution: '2048x2048',
    format: 'JPEG',
    visualDescription: 'Rough pale-grey cinderblock masonry with weathered mortar joints.',
    sourceMaps: { albedo: true, normal: false, roughness: false, metalness: false },
    roughness: 0.93,
    metalness: 0.0,
    bumpScale: 0.04,
    envMapIntensity: 0.42,
    tileMeters: 3.4,
    usedIn: ['Garage #2 structure', 'Rear service walls', 'Loading dock foundation wall'],
  },
  {
    id: 'brick_silicate_pale',
    label: 'Pale Silicate Brick',
    category: '01_ARCHITECTURE',
    sourceFile: '1797754493094.jpg',
    sourcePath: '/ASSETS/TEXTURES/01_ARCHITECTURE/1797754493094.jpg',
    resolution: '2048x2048',
    format: 'JPEG',
    visualDescription: 'Light cream-white silicate brick characteristic of post-Soviet utility buildings.',
    sourceMaps: { albedo: true, normal: false, roughness: false, metalness: false },
    roughness: 0.89,
    metalness: 0.0,
    bumpScale: 0.034,
    envMapIntensity: 0.44,
    tileMeters: 3.2,
    usedIn: ['Garage #1 facade', 'Substation annex piers', 'Warehouse office exterior'],
  },
  {
    id: 'concrete_peeling_beige',
    label: 'Peeling Painted Concrete',
    category: '01_ARCHITECTURE',
    sourceFile: '1797754496127.jpg',
    sourcePath: '/ASSETS/TEXTURES/01_ARCHITECTURE/1797754496127.jpg',
    resolution: '2048x2048',
    format: 'JPEG',
    visualDescription: 'Heavily flaking beige limewash paint revealing raw pitted concrete underneath.',
    sourceMaps: { albedo: true, normal: false, roughness: false, metalness: false },
    roughness: 0.91,
    metalness: 0.0,
    bumpScale: 0.038,
    envMapIntensity: 0.4,
    tileMeters: 4.0,
    usedIn: ['Garage #5 exterior', 'West passage side wall', 'Abandoned interior bay'],
  },
  {
    id: 'concrete_dark_mossy',
    label: 'Damp Mossy Concrete',
    category: '01_ARCHITECTURE',
    sourceFile: '1797754497714.jpg',
    sourcePath: '/ASSETS/TEXTURES/01_ARCHITECTURE/1797754497714.jpg',
    resolution: '2048x2048',
    format: 'JPEG',
    visualDescription: 'Dark water-stained concrete with subtle moss patina along damp base joints.',
    sourceMaps: { albedo: true, normal: false, roughness: false, metalness: false },
    roughness: 0.82,
    metalness: 0.04,
    bumpScale: 0.03,
    envMapIntensity: 0.55,
    tileMeters: 4.4,
    usedIn: ['Building plinths & foundations', 'Drainage retaining walls', 'Garage #6 rear'],
  },
  {
    id: 'concrete_peeling_teal',
    label: 'Peeling Teal Industrial Wall',
    category: '01_ARCHITECTURE',
    sourceFile: '1797754621964.jpg',
    sourcePath: '/ASSETS/TEXTURES/01_ARCHITECTURE/1797754621964.jpg',
    resolution: '2048x2048',
    format: 'JPEG',
    visualDescription: 'Classic muted seafoam-teal institutional paint chipping back to plaster.',
    sourceMaps: { albedo: true, normal: false, roughness: false, metalness: false },
    roughness: 0.78,
    metalness: 0.04,
    bumpScale: 0.028,
    envMapIntensity: 0.55,
    tileMeters: 3.8,
    usedIn: ['Warehouse B-2 interior dado wall', 'Garage #4 accent wall', 'Breezeway shelter back'],
  },

  // ------------------------------------------------------------------
  // 02_GROUND (10 supplied textures)
  // ------------------------------------------------------------------
  {
    id: 'asphalt_fine',
    label: 'Fine Dark Asphalt',
    category: '02_GROUND',
    sourceFile: '1797754583531.jpg',
    sourcePath: '/ASSETS/TEXTURES/02_GROUND/1797754583531.jpg',
    resolution: '2048x2048',
    format: 'JPEG',
    visualDescription: 'Dense charcoal service road asphalt with fine aggregate sparkle.',
    sourceMaps: { albedo: true, normal: false, roughness: false, metalness: false },
    roughness: 0.86,
    metalness: 0.03,
    bumpScale: 0.022,
    envMapIntensity: 0.55,
    tileMeters: 5.5,
    usedIn: ['Main North-South service road', 'Approach entry road'],
  },
  {
    id: 'asphalt_cracked',
    label: 'Cracked Aged Asphalt',
    category: '02_GROUND',
    sourceFile: '1797754590620.jpg',
    sourcePath: '/ASSETS/TEXTURES/02_GROUND/1797754590620.jpg',
    resolution: '2048x2048',
    format: 'JPEG',
    visualDescription: 'Weathered grey asphalt criss-crossed with deep expansion cracks.',
    sourceMaps: { albedo: true, normal: false, roughness: false, metalness: false },
    roughness: 0.9,
    metalness: 0.02,
    bumpScale: 0.036,
    envMapIntensity: 0.45,
    tileMeters: 5.2,
    usedIn: ['Central factory yard plaza', 'South checkpoint apron'],
  },
  {
    id: 'concrete_slabs',
    label: 'Concrete Paving Slabs',
    category: '02_GROUND',
    sourceFile: '1797754592642.jpg',
    sourcePath: '/ASSETS/TEXTURES/02_GROUND/1797754592642.jpg',
    resolution: '2048x2048',
    format: 'JPEG',
    visualDescription: '3x3 square grey pedestrian concrete slabs with chipped expansion seams.',
    sourceMaps: { albedo: true, normal: false, roughness: false, metalness: false },
    roughness: 0.88,
    metalness: 0.02,
    bumpScale: 0.03,
    envMapIntensity: 0.48,
    tileMeters: 4.5,
    usedIn: ['Sidewalks & walkways', 'East covered breezeway floor', 'Curbs'],
  },
  {
    id: 'cobblestone_worn',
    label: 'Worn Cobblestone Paving',
    category: '02_GROUND',
    sourceFile: '1797754594199.jpg',
    sourcePath: '/ASSETS/TEXTURES/02_GROUND/1797754594199.jpg',
    resolution: '2048x2048',
    format: 'JPEG',
    visualDescription: 'Rounded grey-brown basalt cobblestones set in sandy industrial mortar.',
    sourceMaps: { albedo: true, normal: false, roughness: false, metalness: false },
    roughness: 0.82,
    metalness: 0.05,
    bumpScale: 0.048,
    envMapIntensity: 0.58,
    tileMeters: 3.0,
    usedIn: ['Garage district alley', 'Hall 04 entrance apron', 'Drainage border strip'],
  },
  {
    id: 'concrete_tire_marked',
    label: 'Tire-Marked Concrete Floor',
    category: '02_GROUND',
    sourceFile: '1797754615758.jpg',
    sourcePath: '/ASSETS/TEXTURES/02_GROUND/1797754615758.jpg',
    resolution: '2048x2048',
    format: 'JPEG',
    visualDescription: 'Dusty pale industrial slab floor with rubber forklift skid and tire tracks.',
    sourceMaps: { albedo: true, normal: false, roughness: false, metalness: false },
    roughness: 0.78,
    metalness: 0.04,
    bumpScale: 0.02,
    envMapIntensity: 0.58,
    tileMeters: 5.5,
    usedIn: ['Warehouse B-2 interior floor', 'Loading dock apron'],
  },
  {
    id: 'dirt_compacted',
    label: 'Compacted Industrial Dirt',
    category: '02_GROUND',
    sourceFile: '1797754616569.jpg',
    sourcePath: '/ASSETS/TEXTURES/02_GROUND/1797754616569.jpg',
    resolution: '2048x2048',
    format: 'JPEG',
    visualDescription: 'Dry ochre-brown packed earth scattered with small gravel and pebbles.',
    sourceMaps: { albedo: true, normal: false, roughness: false, metalness: false },
    roughness: 0.96,
    metalness: 0.0,
    bumpScale: 0.032,
    envMapIntensity: 0.3,
    tileMeters: 6.5,
    usedIn: ['Outer district terrain', 'Rail spur embankment', 'North storage yard'],
  },
  {
    id: 'concrete_slab_smooth',
    label: 'Poured Smooth Concrete',
    category: '02_GROUND',
    sourceFile: '1797754617684.jpg',
    sourcePath: '/ASSETS/TEXTURES/02_GROUND/1797754617684.jpg',
    resolution: '2048x2048',
    format: 'JPEG',
    visualDescription: 'Light neutral troweled concrete slab for structural caps, sills, and barriers.',
    sourceMaps: { albedo: true, normal: false, roughness: false, metalness: false },
    roughness: 0.84,
    metalness: 0.03,
    bumpScale: 0.016,
    envMapIntensity: 0.52,
    tileMeters: 3.5,
    usedIn: ['Jersey barriers', 'Window sills & lintels', 'Bollards', 'Roof parapets'],
  },
  {
    id: 'tile_quarry_ochre',
    label: 'Ochre Quarry Floor Tile',
    category: '02_GROUND',
    sourceFile: '1797754619351.jpg',
    sourcePath: '/ASSETS/TEXTURES/02_GROUND/1797754619351.jpg',
    resolution: '2048x2048',
    format: 'JPEG',
    visualDescription: 'Square unglazed amber-ochre industrial ceramic tiles with dark grout.',
    sourceMaps: { albedo: true, normal: false, roughness: false, metalness: false },
    roughness: 0.72,
    metalness: 0.04,
    bumpScale: 0.025,
    envMapIntensity: 0.62,
    tileMeters: 2.8,
    usedIn: ['Guardhouse interior floor', 'Warehouse entry vestibule'],
  },
  {
    id: 'stone_flagstone',
    label: 'Irregular Flagstone Paving',
    category: '02_GROUND',
    sourceFile: '1797754620887.jpg',
    sourcePath: '/ASSETS/TEXTURES/02_GROUND/1797754620887.jpg',
    resolution: '2048x2048',
    format: 'JPEG',
    visualDescription: 'Fitted warm-grey polygonal stone slabs with recessed earth mortar.',
    sourceMaps: { albedo: true, normal: false, roughness: false, metalness: false },
    roughness: 0.88,
    metalness: 0.02,
    bumpScale: 0.042,
    envMapIntensity: 0.45,
    tileMeters: 3.6,
    usedIn: ['West service terrace', 'Drainage embankment edge'],
  },
  {
    id: 'concrete_dark_stained',
    label: 'Dark Stained Industrial Floor',
    category: '02_GROUND',
    sourceFile: '1797754697209.jpg',
    sourcePath: '/ASSETS/TEXTURES/02_GROUND/1797754697209.jpg',
    resolution: '2048x2048',
    format: 'JPEG',
    visualDescription: 'Oil-darkened charcoal concrete slab for flat roofs, ramps, and garage pits.',
    sourceMaps: { albedo: true, normal: false, roughness: false, metalness: false },
    roughness: 0.76,
    metalness: 0.06,
    bumpScale: 0.024,
    envMapIntensity: 0.6,
    tileMeters: 4.5,
    usedIn: ['Garage interiors', 'Substation roof', 'Loading ramp'],
  },

  // ------------------------------------------------------------------
  // 03_METALS (9 supplied textures)
  // ------------------------------------------------------------------
  {
    id: 'metal_rust_heavy',
    label: 'Heavy Rusted Steel',
    category: '03_METALS',
    sourceFile: '1797754699510.jpg',
    sourcePath: '/ASSETS/TEXTURES/03_METALS/1797754699510.jpg',
    resolution: '2048x2048',
    format: 'JPEG',
    visualDescription: 'Oxidized iron plate with deep burnt-orange rust blooms over dark mill scale.',
    sourceMaps: { albedo: true, normal: false, roughness: false, metalness: false },
    roughness: 0.82,
    metalness: 0.55,
    bumpScale: 0.036,
    envMapIntensity: 0.72,
    tileMeters: 2.6,
    usedIn: ['Overhead steam pipe flanges', 'Rusted oil drums', 'Garage #3 door', 'I-beam weathering'],
  },
  {
    id: 'metal_olive_painted',
    label: 'Olive-Green Painted Steel',
    category: '03_METALS',
    sourceFile: '1797754701070.jpg',
    sourcePath: '/ASSETS/TEXTURES/03_METALS/1797754701070.jpg',
    resolution: '2048x2048',
    format: 'JPEG',
    visualDescription: 'Muted military/industrial olive-green enamel steel with subtle edge wear.',
    sourceMaps: { albedo: true, normal: false, roughness: false, metalness: false },
    roughness: 0.54,
    metalness: 0.52,
    bumpScale: 0.016,
    envMapIntensity: 0.85,
    tileMeters: 2.8,
    usedIn: ['Garage #1 & #5 doors', 'Cargo shipping container A', 'Utility cabinets'],
  },
  {
    id: 'metal_galvanized',
    label: 'Galvanized Zinc Sheet',
    category: '03_METALS',
    sourceFile: '1797754701760.jpg',
    sourcePath: '/ASSETS/TEXTURES/03_METALS/1797754701760.jpg',
    resolution: '2048x2048',
    format: 'JPEG',
    visualDescription: 'Spangled weathered zinc galvanized sheet metal for ducts and flashing.',
    sourceMaps: { albedo: true, normal: false, roughness: false, metalness: false },
    roughness: 0.42,
    metalness: 0.82,
    bumpScale: 0.014,
    envMapIntensity: 1.05,
    tileMeters: 2.5,
    usedIn: ['Rooftop HVAC ducts', 'Rain gutters & downspouts', 'Pipe insulation cladding'],
  },
  {
    id: 'metal_charcoal_matte',
    label: 'Charcoal Blackened Steel',
    category: '03_METALS',
    sourceFile: '1797754703373.jpg',
    sourcePath: '/ASSETS/TEXTURES/03_METALS/1797754703373.jpg',
    resolution: '2048x2048',
    format: 'JPEG',
    visualDescription: 'Dark matte structural steel for beams, trusses, window mullions, and railings.',
    sourceMaps: { albedo: true, normal: false, roughness: false, metalness: false },
    roughness: 0.48,
    metalness: 0.78,
    bumpScale: 0.012,
    envMapIntensity: 0.95,
    tileMeters: 2.4,
    usedIn: ['Structural H-beams', 'Window frames', 'Pipe bridge trusses', 'Handrails'],
  },
  {
    id: 'metal_riveted_bluegrey',
    label: 'Riveted Blue-Grey Plate',
    category: '03_METALS',
    sourceFile: '1797754705692.jpg',
    sourcePath: '/ASSETS/TEXTURES/03_METALS/1797754705692.jpg',
    resolution: '2048x2048',
    format: 'JPEG',
    visualDescription: 'Heavy bolted blue-slate steel bulkhead plates with vertical rust drips.',
    sourceMaps: { albedo: true, normal: false, roughness: false, metalness: false },
    roughness: 0.56,
    metalness: 0.76,
    bumpScale: 0.028,
    envMapIntensity: 0.95,
    tileMeters: 3.4,
    usedIn: ['North fuel silos', 'Warehouse corner armor plates', 'Security sliding gate'],
  },
  {
    id: 'metal_brushed_aluminum',
    label: 'Brushed Steel / Aluminum',
    category: '03_METALS',
    sourceFile: '1797754706211.jpg',
    sourcePath: '/ASSETS/TEXTURES/03_METALS/1797754706211.jpg',
    resolution: '2048x2048',
    format: 'JPEG',
    visualDescription: 'Bright directionally brushed stainless/aluminum sheet metal.',
    sourceMaps: { albedo: true, normal: false, roughness: false, metalness: false },
    roughness: 0.28,
    metalness: 0.92,
    bumpScale: 0.008,
    envMapIntensity: 1.25,
    tileMeters: 2.0,
    usedIn: ['Control box bezels', 'Lamp reflectors', 'Industrial door kickplates'],
  },
  {
    id: 'metal_corrugated',
    label: 'Corrugated Metal Siding',
    category: '03_METALS',
    sourceFile: '1797754707179.jpg',
    sourcePath: '/ASSETS/TEXTURES/03_METALS/1797754707179.jpg',
    resolution: '2048x2048',
    format: 'JPEG',
    visualDescription: 'Ribbed galvanized corrugated cladding with authentic rust staining at seam base.',
    sourceMaps: { albedo: true, normal: false, roughness: false, metalness: false },
    roughness: 0.52,
    metalness: 0.74,
    bumpScale: 0.055,
    envMapIntensity: 0.98,
    tileMeters: 3.0,
    usedIn: ['Warehouse B-2 upper walls', 'Sawtooth roof', 'Garage roofs', 'Breezeway canopy'],
  },
  {
    id: 'metal_grating',
    label: 'Industrial Floor Grating',
    category: '03_METALS',
    sourceFile: '1797754708791.jpg',
    sourcePath: '/ASSETS/TEXTURES/03_METALS/1797754708791.jpg',
    resolution: '2048x2048',
    format: 'JPEG',
    visualDescription: 'Heavy cross-barred dark steel catwalk mesh and trench drainage grating.',
    sourceMaps: { albedo: true, normal: false, roughness: false, metalness: false },
    roughness: 0.48,
    metalness: 0.85,
    bumpScale: 0.06,
    envMapIntensity: 0.95,
    tileMeters: 1.2,
    usedIn: ['West corridor catwalk platform', 'Courtyard drainage trench covers', 'Substation vents'],
  },
  {
    id: 'metal_slate_matte',
    label: 'Matte Dark Slate Metal',
    category: '03_METALS',
    sourceFile: '1797754710027.jpg',
    sourcePath: '/ASSETS/TEXTURES/03_METALS/1797754710027.jpg',
    resolution: '2048x2048',
    format: 'JPEG',
    visualDescription: 'Low-sheen dark graphite painted metal panels for trim and roof membranes.',
    sourceMaps: { albedo: true, normal: false, roughness: false, metalness: false },
    roughness: 0.62,
    metalness: 0.48,
    bumpScale: 0.014,
    envMapIntensity: 0.78,
    tileMeters: 3.2,
    usedIn: ['Factory roof fascia', 'Light pole shafts', 'Guardhouse roof cap', 'Roll-up door trim'],
  },

  // ------------------------------------------------------------------
  // 04_WOOD_INTERIORS (10 supplied textures)
  // ------------------------------------------------------------------
  {
    id: 'wood_planks_light',
    label: 'Weathered Vertical Planks',
    category: '04_WOOD_INTERIORS',
    sourceFile: '1797754872501.jpg',
    sourcePath: '/ASSETS/TEXTURES/04_WOOD_INTERIORS/1797754872501.jpg',
    resolution: '2048x2048',
    format: 'JPEG',
    visualDescription: 'Light-brown weathered vertical softwood planks with visible seams.',
    sourceMaps: { albedo: true, normal: false, roughness: false, metalness: false },
    roughness: 0.86,
    metalness: 0.0,
    bumpScale: 0.028,
    envMapIntensity: 0.38,
    tileMeters: 2.2,
    usedIn: ['Shipping pallets', 'Exterior notice board backing', 'Breezeway bench slats'],
  },
  {
    id: 'wood_dark_charred',
    label: 'Dark Stained Timber Planks',
    category: '04_WOOD_INTERIORS',
    sourceFile: '1797754876026.jpg',
    sourcePath: '/ASSETS/TEXTURES/04_WOOD_INTERIORS/1797754876026.jpg',
    resolution: '2048x2048',
    format: 'JPEG',
    visualDescription: 'Deep espresso-charred vertical timber boards for heavy sleepers and fencing.',
    sourceMaps: { albedo: true, normal: false, roughness: false, metalness: false },
    roughness: 0.88,
    metalness: 0.0,
    bumpScale: 0.03,
    envMapIntensity: 0.35,
    tileMeters: 2.4,
    usedIn: ['Railroad track sleepers', 'North yard timber shed', 'Old dock bumpers'],
  },
  {
    id: 'wood_painted_blue_peeling',
    label: 'Peeling Blue-Teal Wood',
    category: '04_WOOD_INTERIORS',
    sourceFile: '1797754878176.jpg',
    sourcePath: '/ASSETS/TEXTURES/04_WOOD_INTERIORS/1797754878176.jpg',
    resolution: '2048x2048',
    format: 'JPEG',
    visualDescription: 'Flaking dusty blue-teal paint over weathered vertical timber boarding.',
    sourceMaps: { albedo: true, normal: false, roughness: false, metalness: false },
    roughness: 0.82,
    metalness: 0.0,
    bumpScale: 0.032,
    envMapIntensity: 0.42,
    tileMeters: 2.3,
    usedIn: ['Abandoned wooden kiosk/shed', 'Garage #2 accent cladding', 'Storage partition'],
  },
  {
    id: 'wood_parquet_oak',
    label: 'Oak Plank Flooring',
    category: '04_WOOD_INTERIORS',
    sourceFile: '1797754883668.jpg',
    sourcePath: '/ASSETS/TEXTURES/04_WOOD_INTERIORS/1797754883668.jpg',
    resolution: '2048x2048',
    format: 'JPEG',
    visualDescription: 'Staggered warm medium-oak interior floor strips.',
    sourceMaps: { albedo: true, normal: false, roughness: false, metalness: false },
    roughness: 0.68,
    metalness: 0.0,
    bumpScale: 0.018,
    envMapIntensity: 0.5,
    tileMeters: 2.4,
    usedIn: ['Warehouse office desk top', 'Upper mezzanine floor'],
  },
  {
    id: 'wood_plywood_pine',
    label: 'Raw Knotty Plywood',
    category: '04_WOOD_INTERIORS',
    sourceFile: '1797754885832.jpg',
    sourcePath: '/ASSETS/TEXTURES/04_WOOD_INTERIORS/1797754885832.jpg',
    resolution: '2048x2048',
    format: 'JPEG',
    visualDescription: 'Pale raw pine plywood sheet with swirling knots and grain.',
    sourceMaps: { albedo: true, normal: false, roughness: false, metalness: false },
    roughness: 0.85,
    metalness: 0.0,
    bumpScale: 0.016,
    envMapIntensity: 0.36,
    tileMeters: 2.0,
    usedIn: ['Boarded-up broken windows', 'Warehouse shelving boards', 'Cable spools'],
  },
  {
    id: 'wood_walnut_grain',
    label: 'Medium Walnut Wood',
    category: '04_WOOD_INTERIORS',
    sourceFile: '1797754889766.jpg',
    sourcePath: '/ASSETS/TEXTURES/04_WOOD_INTERIORS/1797754889766.jpg',
    resolution: '2048x2048',
    format: 'JPEG',
    visualDescription: 'Warm vertical brown hardwood grain suitable for workbenches and doors.',
    sourceMaps: { albedo: true, normal: false, roughness: false, metalness: false },
    roughness: 0.72,
    metalness: 0.0,
    bumpScale: 0.016,
    envMapIntensity: 0.45,
    tileMeters: 1.8,
    usedIn: ['Interior office door', 'Garage workbench', 'Guardhouse desk'],
  },
  {
    id: 'wood_timber_dark_h',
    label: 'Aged Dark Timber',
    category: '04_WOOD_INTERIORS',
    sourceFile: '1797754895479.jpg',
    sourcePath: '/ASSETS/TEXTURES/04_WOOD_INTERIORS/1797754895479.jpg',
    resolution: '2048x2048',
    format: 'JPEG',
    visualDescription: 'Horizontal aged dark-brown structural beam timber.',
    sourceMaps: { albedo: true, normal: false, roughness: false, metalness: false },
    roughness: 0.84,
    metalness: 0.0,
    bumpScale: 0.024,
    envMapIntensity: 0.38,
    tileMeters: 2.6,
    usedIn: ['Heavy shipping timber stacks', 'Structural crate framing'],
  },
  {
    id: 'wood_floor_warm',
    label: 'Varnished Wood Strips',
    category: '04_WOOD_INTERIORS',
    sourceFile: '1797754896845.jpg',
    sourcePath: '/ASSETS/TEXTURES/04_WOOD_INTERIORS/1797754896845.jpg',
    resolution: '2048x2048',
    format: 'JPEG',
    visualDescription: 'Warm satin-finished brown wooden floor planks.',
    sourceMaps: { albedo: true, normal: false, roughness: false, metalness: false },
    roughness: 0.56,
    metalness: 0.0,
    bumpScale: 0.014,
    envMapIntensity: 0.58,
    tileMeters: 2.4,
    usedIn: ['Warehouse office raised platform', 'Interior shelving accents'],
  },
  {
    id: 'wood_osb_chipboard',
    label: 'OSB Chipboard',
    category: '04_WOOD_INTERIORS',
    sourceFile: '1797754903408.jpg',
    sourcePath: '/ASSETS/TEXTURES/04_WOOD_INTERIORS/1797754903408.jpg',
    resolution: '2048x2048',
    format: 'JPEG',
    visualDescription: 'Raw oriented strand board (OSB) packing crate paneling.',
    sourceMaps: { albedo: true, normal: false, roughness: false, metalness: false },
    roughness: 0.9,
    metalness: 0.0,
    bumpScale: 0.028,
    envMapIntensity: 0.32,
    tileMeters: 1.8,
    usedIn: ['Freight crates inside Depot B-2', 'Yard shipping stacks', 'Temporary patching'],
  },
  {
    id: 'wood_veneer_aged',
    label: 'Aged Smooth Plywood',
    category: '04_WOOD_INTERIORS',
    sourceFile: '1797754906908.jpg',
    sourcePath: '/ASSETS/TEXTURES/04_WOOD_INTERIORS/1797754906908.jpg',
    resolution: '2048x2048',
    format: 'JPEG',
    visualDescription: 'Subtly scuffed medium-brown smooth plywood veneer.',
    sourceMaps: { albedo: true, normal: false, roughness: false, metalness: false },
    roughness: 0.78,
    metalness: 0.0,
    bumpScale: 0.012,
    envMapIntensity: 0.44,
    tileMeters: 2.2,
    usedIn: ['Crate lids', 'Cabinet interiors', 'Interior wall panelling'],
  },

  // ------------------------------------------------------------------
  // 06_SPECIALIZED (1 supplied texture)
  // ------------------------------------------------------------------
  {
    id: 'tile_vintage_ceramic',
    label: 'Vintage Patterned Ceramic Tile',
    category: '06_SPECIALIZED',
    sourceFile: '1797754995506.jpg',
    sourcePath: '/ASSETS/TEXTURES/06_SPECIALIZED/1797754995506.jpg',
    resolution: '2048x2048',
    format: 'JPEG',
    visualDescription: 'Faded terracotta-and-slate ornamental ceramic tile evoking pre-decline civic interiors.',
    sourceMaps: { albedo: true, normal: false, roughness: false, metalness: false },
    roughness: 0.64,
    metalness: 0.04,
    bumpScale: 0.022,
    envMapIntensity: 0.65,
    tileMeters: 1.8,
    usedIn: ['Warehouse B-2 dispatcher office floor', 'Historical entry threshold'],
  },
];

export const CATEGORY_SUMMARY: Array<{
  category: TextureCategory;
  label: string;
  count: number;
  note: string;
}> = [
  { category: '01_ARCHITECTURE', label: 'Architecture', count: 10, note: 'Bricks, precast concrete, plasters' },
  { category: '02_GROUND', label: 'Ground & Paving', count: 10, note: 'Asphalt, cobblestones, slabs, earth' },
  { category: '03_METALS', label: 'Metals', count: 9, note: 'Rust, corrugated, riveted, grating' },
  { category: '04_WOOD_INTERIORS', label: 'Wood & Interiors', count: 10, note: 'Planks, plywood, OSB, dark timber' },
  { category: '05_ENVIRONMENT', label: 'Environment', count: 0, note: 'Reserved for foliage/decal packs (Stage 02+)' },
  { category: '06_SPECIALIZED', label: 'Specialized', count: 1, note: 'Vintage patterned civic ceramic tile' },
];

export class MaterialLibrary {
  private loader: THREE.TextureLoader;
  private textures = new Map<string, THREE.Texture>();
  private materials = new Map<string, THREE.MeshStandardMaterial>();
  private baseMaterials = new Map<string, THREE.MeshStandardMaterial>();
  private loadedCount = 0;
  private anisotropyCap = 8;
  private envIntensityScale = 0.9;
  private maxTextureSize = 1024;
  private onProgress?: (loaded: number, total: number, lastLabel: string) => void;

  private fetchQueue: Array<{ rec: MaterialSourceRecord; tex: THREE.Texture }> = [];
  private queuedIds = new Set<string>();
  private activeFetches = 0;
  private readonly maxConcurrentFetches = 4;
  private uploadQueue: Array<{ rec: MaterialSourceRecord; tex: THREE.Texture; image: TexImageSource }> = [];
  private uploadRafId = 0;
  private disposed = false;

  constructor(
    anisotropyCap = 8,
    envIntensityScale = 0.9,
    onProgress?: (loaded: number, total: number, lastLabel: string) => void,
    maxTextureSize = 1024
  ) {
    this.loader = new THREE.TextureLoader();
    this.anisotropyCap = anisotropyCap;
    this.envIntensityScale = envIntensityScale;
    this.maxTextureSize = maxTextureSize;
    this.onProgress = onProgress;
  }

  private scheduleUploadFlush(): void {
    if (this.uploadRafId || this.disposed || this.uploadQueue.length === 0) return;
    this.uploadRafId = requestAnimationFrame(() => {
      this.uploadRafId = 0;
      if (this.disposed) {
        this.uploadQueue = [];
        return;
      }
      // Upload up to 3 textures per frame to prevent frame spikes on GPU
      const batch = this.uploadQueue.splice(0, 3);
      for (const item of batch) {
        item.tex.image = item.image;
        item.tex.needsUpdate = true;
        this.loadedCount += 1;
        this.onProgress?.(this.loadedCount, MATERIAL_REGISTRY.length, item.rec.label);
      }
      if (this.uploadQueue.length > 0) {
        this.scheduleUploadFlush();
      }
    });
  }

  private pumpFetchQueue(): void {
    if (this.disposed) return;
    while (this.activeFetches < this.maxConcurrentFetches && this.fetchQueue.length > 0) {
      const job = this.fetchQueue.shift()!;
      this.activeFetches += 1;
      this.loadSingleTexture(job.rec, job.tex).finally(() => {
        this.activeFetches -= 1;
        this.pumpFetchQueue();
      });
    }
  }

  private async loadSingleTexture(rec: MaterialSourceRecord, tex: THREE.Texture): Promise<void> {
    if (this.disposed) return;

    const fetchImage = async (url: string): Promise<TexImageSource> => {
      const res = await fetch(url);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const blob = await res.blob();
      if (typeof createImageBitmap === 'function') {
        return createImageBitmap(blob, {
          resizeWidth: this.maxTextureSize,
          resizeHeight: this.maxTextureSize,
          resizeQuality: 'high',
        });
      }
      return await new Promise<HTMLImageElement>((resolve, reject) => {
        const objUrl = URL.createObjectURL(blob);
        const img = new Image();
        img.onload = () => {
          URL.revokeObjectURL(objUrl);
          resolve(img);
        };
        img.onerror = (err) => {
          URL.revokeObjectURL(objUrl);
          reject(err);
        };
        img.src = objUrl;
      });
    };

    try {
      let image: TexImageSource;
      try {
        image = await fetchImage(rec.sourcePath);
      } catch {
        image = await fetchImage(`/${rec.sourceFile}`);
      }
      if (this.disposed) {
        if ('close' in image && typeof (image as ImageBitmap).close === 'function') {
          (image as ImageBitmap).close();
        }
        return;
      }
      this.uploadQueue.push({ rec, tex, image });
      this.scheduleUploadFlush();
    } catch {
      // Fallback via standard TextureLoader if fetch/bitmap failed
      if (this.disposed) return;
      this.loader.load(`/${rec.sourceFile}`, (fallbackTex) => {
        if (this.disposed) {
          fallbackTex.dispose();
          return;
        }
        if (fallbackTex.image) {
          this.uploadQueue.push({ rec, tex, image: fallbackTex.image });
          this.scheduleUploadFlush();
        }
      });
    }
  }

  private getOrLoadTexture(rec: MaterialSourceRecord): THREE.Texture {
    const existing = this.textures.get(rec.id);
    if (existing) return existing;

    // Leave image undefined and version=0 until real JPEG decodes so WebGL2 texStorage2D
    // allocates directly at full resolution instead of locking into a 2x2 immutable placeholder.
    const tex = new THREE.Texture();
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.generateMipmaps = true;
    tex.minFilter = THREE.LinearMipmapLinearFilter;
    tex.magFilter = THREE.LinearFilter;
    tex.anisotropy = this.anisotropyCap;
    this.textures.set(rec.id, tex);

    if (!this.queuedIds.has(rec.id)) {
      this.queuedIds.add(rec.id);
      this.fetchQueue.push({ rec, tex });
      this.pumpFetchQueue();
    }

    return tex;
  }

  /**
   * Returns a cached MeshStandardMaterial using the real supplied 2048x2048 albedo texture.
   * For surfaces that use world-space box UVs, we leave repeat at (1, 1) so texel density
   * stays crisp and consistent across varying wall dimensions.
   */
  public get(id: string, opts?: { color?: number; roughness?: number; metalness?: number; bumpScale?: number; doubleSide?: boolean }): THREE.MeshStandardMaterial {
    const key = opts ? `${id}:${JSON.stringify(opts)}` : id;
    const cached = this.materials.get(key);
    if (cached) return cached;

    const rec = MATERIAL_REGISTRY.find((r) => r.id === id);
    if (!rec) {
      throw new Error(`MaterialLibrary: unknown material id "${id}"`);
    }

    const map = this.getOrLoadTexture(rec);
    const mat = new THREE.MeshStandardMaterial({
      name: rec.id,
      map,
      bumpMap: map,
      bumpScale: opts?.bumpScale ?? rec.bumpScale,
      color: new THREE.Color(opts?.color ?? rec.tint ?? 0xffffff),
      roughness: opts?.roughness ?? rec.roughness,
      metalness: opts?.metalness ?? rec.metalness,
      envMapIntensity: rec.envMapIntensity * this.envIntensityScale,
      side: (opts?.doubleSide ?? rec.doubleSide) ? THREE.DoubleSide : THREE.FrontSide,
    });

    this.materials.set(key, mat);
    if (!opts) this.baseMaterials.set(id, mat);
    return mat;
  }

  /**
   * Preload any remaining registry textures in the background via the staggered queue.
   */
  public preloadAll(): void {
    for (const rec of MATERIAL_REGISTRY) {
      this.get(rec.id);
    }
  }

  public getRecord(id: string): MaterialSourceRecord | undefined {
    return MATERIAL_REGISTRY.find((r) => r.id === id);
  }

  public updateQuality(maxDeviceAnisotropy: number, anisotropyCap: number, envIntensityScale: number): void {
    const effective = Math.max(1, Math.min(maxDeviceAnisotropy, anisotropyCap));
    this.anisotropyCap = effective;
    this.envIntensityScale = envIntensityScale;

    this.textures.forEach((tex) => {
      tex.anisotropy = effective;
      if (tex.image) tex.needsUpdate = true;
    });

    this.materials.forEach((mat) => {
      const rec = MATERIAL_REGISTRY.find((r) => r.id === mat.name);
      if (rec) {
        mat.envMapIntensity = rec.envMapIntensity * envIntensityScale;
      }
    });
  }

  public getLoadedCount(): number {
    return this.loadedCount;
  }

  public dispose(): void {
    this.disposed = true;
    if (this.uploadRafId) {
      cancelAnimationFrame(this.uploadRafId);
      this.uploadRafId = 0;
    }
    this.fetchQueue = [];
    for (const item of this.uploadQueue) {
      if ('close' in item.image && typeof (item.image as ImageBitmap).close === 'function') {
        (item.image as ImageBitmap).close();
      }
    }
    this.uploadQueue = [];
    this.materials.forEach((mat) => mat.dispose());
    this.textures.forEach((tex) => {
      const img = tex.image;
      if (img && typeof img === 'object' && 'close' in img && typeof (img as ImageBitmap).close === 'function') {
        (img as ImageBitmap).close();
      }
      tex.dispose();
    });
    this.materials.clear();
    this.baseMaterials.clear();
    this.textures.clear();
  }
}
