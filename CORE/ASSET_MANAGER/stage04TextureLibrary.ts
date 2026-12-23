import * as THREE from 'three';

export type Stage04TextureCategory =
  | 'weapon_metal'
  | 'weapon_polymer_wood'
  | 'character_gear'
  | 'industrial_concrete'
  | 'industrial_metal'
  | 'masonry_plaster'
  | 'ground_paving'
  | 'interior_wood_tile'
  | 'hazard_signage';

export interface ProceduralPbrSpec {
  id: string;
  label: string;
  category: Stage04TextureCategory;
  baseHex: string;
  accentHex: string;
  roughBase: number; // 0..1
  roughVar: number;
  metalness: number;
  bumpScale: number;
  pattern:
    | 'brushed'
    | 'blued_steel'
    | 'scratched_metal'
    | 'parkerized'
    | 'brass_worn'
    | 'polymer_stipple'
    | 'rubber_knurl'
    | 'bakelite'
    | 'wood_walnut'
    | 'wood_plank'
    | 'plywood'
    | 'ripstop'
    | 'camo_slate'
    | 'camo_olive'
    | 'camo_woodland'
    | 'leather_grain'
    | 'canvas_webbing'
    | 'kevlar_weave'
    | 'concrete_panel'
    | 'concrete_raw'
    | 'concrete_moss'
    | 'plaster_peeling'
    | 'brick_running'
    | 'brick_sooty'
    | 'cinderblock'
    | 'asphalt'
    | 'sidewalk_slab'
    | 'cobble'
    | 'gravel_dirt'
    | 'corrugated'
    | 'rust_heavy'
    | 'painted_steel'
    | 'diamond_plate'
    | 'grating'
    | 'ceramic_tile'
    | 'hazard_stripe'
    | 'glass_dirty';
  size?: number;
}

/**
 * 36 distinct procedural PBR material families × 3 maps (albedo, bump/height, roughness) = 108 usable maps.
 * Generated locally via Canvas2D with deterministic PRNG (zero external downloads, zero 404s).
 * Cached globally so shared weapons, characters, and tactical props reuse GPU textures.
 */
export const STAGE04_TEXTURE_SPECS: ProceduralPbrSpec[] = [
  // Weapon Metals (6)
  { id: 'wp_blued_steel', label: 'Blued Receiver Steel', category: 'weapon_metal', baseHex: '#353c45', accentHex: '#596370', roughBase: 0.36, roughVar: 0.16, metalness: 0.86, bumpScale: 0.008, pattern: 'blued_steel', size: 256 },
  { id: 'wp_parkerized_steel', label: 'Parkerized Phosphate Steel', category: 'weapon_metal', baseHex: '#3f444a', accentHex: '#636b73', roughBase: 0.48, roughVar: 0.18, metalness: 0.78, bumpScale: 0.011, pattern: 'parkerized', size: 256 },
  { id: 'wp_brushed_bolt', label: 'Brushed Bolt Carrier Steel', category: 'weapon_metal', baseHex: '#8d949b', accentHex: '#bec4ca', roughBase: 0.24, roughVar: 0.1, metalness: 0.94, bumpScale: 0.006, pattern: 'brushed', size: 256 },
  { id: 'wp_scratched_receiver', label: 'Worn Stamped Receiver Metal', category: 'weapon_metal', baseHex: '#31363d', accentHex: '#737c86', roughBase: 0.42, roughVar: 0.2, metalness: 0.82, bumpScale: 0.012, pattern: 'scratched_metal', size: 256 },
  { id: 'wp_suppressor_coat', label: 'Matte Anodized Suppressor', category: 'weapon_metal', baseHex: '#2f3338', accentHex: '#4f555c', roughBase: 0.52, roughVar: 0.14, metalness: 0.72, bumpScale: 0.014, pattern: 'rubber_knurl', size: 256 },
  { id: 'wp_brass_worn', label: 'Worn Machined Brass', category: 'weapon_metal', baseHex: '#b88f4c', accentHex: '#e2c282', roughBase: 0.32, roughVar: 0.15, metalness: 0.88, bumpScale: 0.006, pattern: 'brass_worn', size: 256 },

  // Weapon Polymer & Wood (5)
  { id: 'wp_polymer_dark', label: 'Matte Textured Rifle Polymer', category: 'weapon_polymer_wood', baseHex: '#35383c', accentHex: '#4b4f54', roughBase: 0.72, roughVar: 0.14, metalness: 0.08, bumpScale: 0.012, pattern: 'polymer_stipple', size: 256 },
  { id: 'wp_polymer_olive', label: 'OD Tactical Polymer', category: 'weapon_polymer_wood', baseHex: '#4b5040', accentHex: '#666c58', roughBase: 0.74, roughVar: 0.14, metalness: 0.06, bumpScale: 0.012, pattern: 'polymer_stipple', size: 256 },
  { id: 'wp_rubber_grip', label: 'Checkered Grip Rubber', category: 'weapon_polymer_wood', baseHex: '#292b2e', accentHex: '#3d4045', roughBase: 0.84, roughVar: 0.12, metalness: 0.04, bumpScale: 0.018, pattern: 'rubber_knurl', size: 256 },
  { id: 'wp_bakelite_mag', label: 'AG-4 Bakelite Magazine', category: 'weapon_polymer_wood', baseHex: '#8a4626', accentHex: '#b5663a', roughBase: 0.46, roughVar: 0.18, metalness: 0.06, bumpScale: 0.01, pattern: 'bakelite', size: 256 },
  { id: 'wp_wood_furniture', label: 'Laminated Birch Rifle Stock', category: 'weapon_polymer_wood', baseHex: '#7c4c2a', accentHex: '#a36c41', roughBase: 0.56, roughVar: 0.16, metalness: 0.02, bumpScale: 0.014, pattern: 'wood_walnut', size: 256 },

  // Character & Gear (7)
  { id: 'ch_ripstop_olive', label: 'Olive Ripstop Uniform', category: 'character_gear', baseHex: '#4c5340', accentHex: '#626b54', roughBase: 0.86, roughVar: 0.1, metalness: 0.02, bumpScale: 0.015, pattern: 'ripstop', size: 256 },
  { id: 'ch_ripstop_slate', label: 'Urban Slate Ripstop', category: 'character_gear', baseHex: '#434b53', accentHex: '#5a646e', roughBase: 0.84, roughVar: 0.12, metalness: 0.03, bumpScale: 0.015, pattern: 'camo_slate', size: 256 },
  { id: 'ch_camo_woodland', label: 'Weathered Woodland Fabric', category: 'character_gear', baseHex: '#564d3b', accentHex: '#73654b', roughBase: 0.88, roughVar: 0.1, metalness: 0.02, bumpScale: 0.016, pattern: 'camo_woodland', size: 256 },
  { id: 'ch_camo_olive', label: 'Flecked Olive Field Cloth', category: 'character_gear', baseHex: '#434c3c', accentHex: '#646e56', roughBase: 0.86, roughVar: 0.1, metalness: 0.02, bumpScale: 0.016, pattern: 'camo_olive', size: 256 },
  { id: 'ch_kevlar_vest', label: 'Cordura Kevlar Plate Carrier', category: 'character_gear', baseHex: '#33383d', accentHex: '#4b5158', roughBase: 0.78, roughVar: 0.14, metalness: 0.08, bumpScale: 0.018, pattern: 'kevlar_weave', size: 256 },
  { id: 'ch_leather_glove', label: 'Tactical Goatskin Glove', category: 'character_gear', baseHex: '#333437', accentHex: '#4f5155', roughBase: 0.62, roughVar: 0.16, metalness: 0.06, bumpScale: 0.016, pattern: 'leather_grain', size: 256 },
  { id: 'ch_webbing_strap', label: 'Canvas Tactical Webbing', category: 'character_gear', baseHex: '#5c5544', accentHex: '#756d57', roughBase: 0.88, roughVar: 0.1, metalness: 0.03, bumpScale: 0.016, pattern: 'canvas_webbing', size: 256 },

  // Industrial Concrete & Masonry (6)
  { id: 'in_concrete_panel', label: 'Precast Concrete Barrier', category: 'industrial_concrete', baseHex: '#8d8f8b', accentHex: '#6b6e6a', roughBase: 0.88, roughVar: 0.12, metalness: 0.02, bumpScale: 0.026, pattern: 'concrete_panel', size: 256 },
  { id: 'in_concrete_raw', label: 'Poured Bunker Concrete', category: 'industrial_concrete', baseHex: '#7c7e79', accentHex: '#5f615d', roughBase: 0.9, roughVar: 0.12, metalness: 0.02, bumpScale: 0.024, pattern: 'concrete_raw', size: 256 },
  { id: 'in_concrete_moss', label: 'Damp Mossy Retaining Wall', category: 'industrial_concrete', baseHex: '#696d62', accentHex: '#4b5742', roughBase: 0.84, roughVar: 0.14, metalness: 0.02, bumpScale: 0.028, pattern: 'concrete_moss', size: 256 },
  { id: 'in_plaster_peeling', label: 'Peeling Institutional Plaster', category: 'masonry_plaster', baseHex: '#a39d8e', accentHex: '#6c726c', roughBase: 0.88, roughVar: 0.14, metalness: 0.0, bumpScale: 0.024, pattern: 'plaster_peeling', size: 256 },
  { id: 'in_brick_red', label: 'Weathered Clay Brick', category: 'masonry_plaster', baseHex: '#824b3c', accentHex: '#5f3d33', roughBase: 0.9, roughVar: 0.1, metalness: 0.02, bumpScale: 0.032, pattern: 'brick_running', size: 256 },
  { id: 'in_cinderblock', label: 'Industrial Cinderblock', category: 'masonry_plaster', baseHex: '#848682', accentHex: '#606360', roughBase: 0.92, roughVar: 0.1, metalness: 0.0, bumpScale: 0.034, pattern: 'cinderblock', size: 256 },

  // Industrial Metals (5)
  { id: 'mt_corrugated_container', label: 'Corrugated Shipping Steel', category: 'industrial_metal', baseHex: '#47595f', accentHex: '#73513a', roughBase: 0.62, roughVar: 0.22, metalness: 0.66, bumpScale: 0.042, pattern: 'corrugated', size: 256 },
  { id: 'mt_container_rust_red', label: 'Oxide Red Container Steel', category: 'industrial_metal', baseHex: '#6e3f35', accentHex: '#4b2d27', roughBase: 0.66, roughVar: 0.22, metalness: 0.62, bumpScale: 0.042, pattern: 'corrugated', size: 256 },
  { id: 'mt_container_olive', label: 'Drab Olive Freight Steel', category: 'industrial_metal', baseHex: '#4e5644', accentHex: '#6b4d38', roughBase: 0.64, roughVar: 0.22, metalness: 0.62, bumpScale: 0.042, pattern: 'corrugated', size: 256 },
  { id: 'mt_rust_heavy', label: 'Heavy Oxidized Plate', category: 'industrial_metal', baseHex: '#6a442d', accentHex: '#3f3834', roughBase: 0.82, roughVar: 0.16, metalness: 0.48, bumpScale: 0.03, pattern: 'rust_heavy', size: 256 },
  { id: 'mt_diamond_plate', label: 'Industrial Tread Plate', category: 'industrial_metal', baseHex: '#5a6066', accentHex: '#7a8086', roughBase: 0.44, roughVar: 0.18, metalness: 0.84, bumpScale: 0.028, pattern: 'diamond_plate', size: 256 },

  // Ground, Wood, Interiors & Signage (7)
  { id: 'gr_asphalt_worn', label: 'Cracked Service Asphalt', category: 'ground_paving', baseHex: '#3d4044', accentHex: '#5a5e63', roughBase: 0.86, roughVar: 0.12, metalness: 0.03, bumpScale: 0.02, pattern: 'asphalt', size: 256 },
  { id: 'gr_sidewalk_slab', label: 'Concrete Sidewalk Slabs', category: 'ground_paving', baseHex: '#898b86', accentHex: '#656862', roughBase: 0.88, roughVar: 0.12, metalness: 0.02, bumpScale: 0.022, pattern: 'sidewalk_slab', size: 256 },
  { id: 'gr_sandbag_burlap', label: 'Weathered Sandbag Burlap', category: 'character_gear', baseHex: '#92856a', accentHex: '#6c624d', roughBase: 0.94, roughVar: 0.08, metalness: 0.0, bumpScale: 0.026, pattern: 'canvas_webbing', size: 256 },
  { id: 'wd_pallet_pine', label: 'Shipping Pallet Timber', category: 'interior_wood_tile', baseHex: '#876d4f', accentHex: '#634f38', roughBase: 0.86, roughVar: 0.12, metalness: 0.0, bumpScale: 0.024, pattern: 'wood_plank', size: 256 },
  { id: 'wd_crate_plywood', label: 'Stenciled Crate Plywood', category: 'interior_wood_tile', baseHex: '#947c5b', accentHex: '#6d583d', roughBase: 0.84, roughVar: 0.12, metalness: 0.0, bumpScale: 0.018, pattern: 'plywood', size: 256 },
  { id: 'mt_grating_catwalk', label: 'Catwalk Steel Grating', category: 'industrial_metal', baseHex: '#42474c', accentHex: '#25292d', roughBase: 0.48, roughVar: 0.18, metalness: 0.84, bumpScale: 0.04, pattern: 'grating', size: 256 },
  { id: 'hz_chevron_worn', label: 'Worn Hazard Chevron Paint', category: 'hazard_signage', baseHex: '#c49135', accentHex: '#25282b', roughBase: 0.72, roughVar: 0.18, metalness: 0.18, bumpScale: 0.015, pattern: 'hazard_stripe', size: 256 },
];

export interface PbrTextureMaps {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
}

// Deterministic fast PRNG so every session yields identical PBR textures
function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hashString(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  const n = parseInt(clean, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

class Stage04TextureLibraryImpl {
  private mapCache = new Map<string, PbrTextureMaps>();
  private matCache = new Map<string, THREE.MeshStandardMaterial>();

  public getTotalTextureMapCount(): number {
    return STAGE04_TEXTURE_SPECS.length * 3;
  }

  public getMaps(id: string): PbrTextureMaps {
    const existing = this.mapCache.get(id);
    if (existing) return existing;
    const spec = STAGE04_TEXTURE_SPECS.find((s) => s.id === id) ?? STAGE04_TEXTURE_SPECS[0];
    const built = this.generateMaps(spec);
    this.mapCache.set(id, built);
    return built;
  }

  public getMaterial(
    id: string,
    opts?: {
      color?: number;
      roughness?: number;
      metalness?: number;
      bumpScale?: number;
      repeatX?: number;
      repeatY?: number;
      doubleSide?: boolean;
      emissive?: number;
      emissiveIntensity?: number;
      envMapIntensity?: number;
    }
  ): THREE.MeshStandardMaterial {
    const key = opts ? `${id}:${JSON.stringify(opts)}` : id;
    const cached = this.matCache.get(key);
    if (cached) return cached;

    const spec = STAGE04_TEXTURE_SPECS.find((s) => s.id === id) ?? STAGE04_TEXTURE_SPECS[0];
    const maps = this.getMaps(spec.id);

    let mapTex = maps.map;
    let bumpTex = maps.bumpMap;
    let roughTex = maps.roughnessMap;

    if (opts?.repeatX !== undefined || opts?.repeatY !== undefined) {
      const rx = opts.repeatX ?? 1;
      const ry = opts.repeatY ?? 1;
      mapTex = maps.map.clone();
      mapTex.repeat.set(rx, ry);
      mapTex.needsUpdate = true;
    }

    const mat = new THREE.MeshStandardMaterial({
      name: `s4_${spec.id}`,
      map: mapTex,
      roughness: opts?.roughness ?? Math.max(0.28, spec.roughBase),
      metalness: opts?.metalness ?? spec.metalness * 0.7,
      color: new THREE.Color(opts?.color ?? 0xffffff),
      emissive: new THREE.Color(opts?.emissive ?? 0x000000),
      emissiveIntensity: opts?.emissiveIntensity ?? 0,
      envMapIntensity: opts?.envMapIntensity ?? (spec.metalness > 0.5 ? 0.85 : 0.45),
      side: opts?.doubleSide ? THREE.DoubleSide : THREE.FrontSide,
    });
    this.matCache.set(key, mat);
    return mat;
  }

  private generateMaps(spec: ProceduralPbrSpec): PbrTextureMaps {
    const size = spec.size ?? 256;
    const rng = mulberry32(hashString(spec.id));

    const albC = document.createElement('canvas');
    const bmpC = document.createElement('canvas');
    const rghC = document.createElement('canvas');
    albC.width = bmpC.width = rghC.width = size;
    albC.height = bmpC.height = rghC.height = size;

    const aCtx = albC.getContext('2d')!;
    const bCtx = bmpC.getContext('2d')!;
    const rCtx = rghC.getContext('2d')!;

    const base = hexToRgb(spec.baseHex);
    const acc = hexToRgb(spec.accentHex);
    const rBaseByte = Math.round(THREE.MathUtils.clamp(spec.roughBase, 0.08, 0.99) * 255);

    aCtx.fillStyle = spec.baseHex;
    aCtx.fillRect(0, 0, size, size);
    bCtx.fillStyle = 'rgb(128,128,128)';
    bCtx.fillRect(0, 0, size, size);
    rCtx.fillStyle = `rgb(${rBaseByte},${rBaseByte},${rBaseByte})`;
    rCtx.fillRect(0, 0, size, size);

    const drawNoiseSpecks = (count: number, alphaMax: number, wMax = 3) => {
      for (let i = 0; i < count; i++) {
        const x = rng() * size;
        const y = rng() * size;
        const w = 1 + rng() * wMax;
        const h = 1 + rng() * wMax;
        const dark = rng() > 0.45;
        const al = rng() * alphaMax;
        aCtx.fillStyle = dark ? `rgba(0,0,0,${al.toFixed(3)})` : `rgba(255,255,255,${(al * 0.6).toFixed(3)})`;
        aCtx.fillRect(x, y, w, h);
        const bv = dark ? 110 - Math.round(rng() * 40) : 148 + Math.round(rng() * 35);
        bCtx.fillStyle = `rgb(${bv},${bv},${bv})`;
        bCtx.fillRect(x, y, w, h);
        const rv = THREE.MathUtils.clamp(rBaseByte + Math.round((rng() - 0.5) * spec.roughVar * 255), 18, 250);
        rCtx.fillStyle = `rgb(${rv},${rv},${rv})`;
        rCtx.fillRect(x, y, w, h);
      }
    };

    switch (spec.pattern) {
      case 'brushed':
      case 'blued_steel':
      case 'parkerized':
      case 'brass_worn': {
        for (let y = 0; y < size; y++) {
          const streak = (rng() - 0.5) * 0.14;
          aCtx.fillStyle = streak > 0 ? `rgba(${acc[0]},${acc[1]},${acc[2]},${streak.toFixed(3)})` : `rgba(0,0,0,${(-streak).toFixed(3)})`;
          aCtx.fillRect(0, y, size, 1);
          const bv = Math.round(128 + (rng() - 0.5) * 28);
          bCtx.fillStyle = `rgb(${bv},${bv},${bv})`;
          bCtx.fillRect(0, y, size, 1);
        }
        drawNoiseSpecks(spec.pattern === 'parkerized' ? 1400 : 500, 0.11, 2);
        // Subtle edge wear streaks
        for (let i = 0; i < 24; i++) {
          const x = rng() * size;
          const y = rng() * size;
          const len = 10 + rng() * 38;
          aCtx.strokeStyle = `rgba(${acc[0]},${acc[1]},${acc[2]},0.22)`;
          aCtx.lineWidth = 1;
          aCtx.beginPath();
          aCtx.moveTo(x, y);
          aCtx.lineTo(x + len, y + (rng() - 0.5) * 6);
          aCtx.stroke();
          rCtx.strokeStyle = 'rgb(65,65,65)';
          rCtx.beginPath();
          rCtx.moveTo(x, y);
          rCtx.lineTo(x + len, y + (rng() - 0.5) * 6);
          rCtx.stroke();
        }
        break;
      }
      case 'scratched_metal': {
        drawNoiseSpecks(900, 0.12, 3);
        for (let i = 0; i < 75; i++) {
          const x = rng() * size;
          const y = rng() * size;
          const ang = rng() * Math.PI * 2;
          const len = 6 + rng() * 30;
          const x2 = x + Math.cos(ang) * len;
          const y2 = y + Math.sin(ang) * len;
          aCtx.strokeStyle = i % 3 === 0 ? `rgba(${acc[0]},${acc[1]},${acc[2]},0.42)` : 'rgba(18,20,24,0.3)';
          aCtx.lineWidth = i % 5 === 0 ? 1.5 : 0.8;
          aCtx.beginPath();
          aCtx.moveTo(x, y);
          aCtx.lineTo(x2, y2);
          aCtx.stroke();
          bCtx.strokeStyle = i % 3 === 0 ? 'rgb(88,88,88)' : 'rgb(160,160,160)';
          bCtx.beginPath();
          bCtx.moveTo(x, y);
          bCtx.lineTo(x2, y2);
          bCtx.stroke();
          rCtx.strokeStyle = 'rgb(70,70,70)';
          rCtx.beginPath();
          rCtx.moveTo(x, y);
          rCtx.lineTo(x2, y2);
          rCtx.stroke();
        }
        break;
      }
      case 'polymer_stipple': {
        for (let i = 0; i < 2400; i++) {
          const x = rng() * size;
          const y = rng() * size;
          const r = 1 + rng() * 1.4;
          const hi = rng() > 0.5;
          aCtx.fillStyle = hi ? `rgba(${acc[0]},${acc[1]},${acc[2]},0.22)` : 'rgba(0,0,0,0.25)';
          aCtx.fillRect(x, y, r, r);
          bCtx.fillStyle = hi ? 'rgb(185,185,185)' : 'rgb(82,82,82)';
          bCtx.fillRect(x, y, r, r);
        }
        break;
      }
      case 'rubber_knurl': {
        const step = 12;
        for (let y = 0; y < size; y += step) {
          for (let x = 0; x < size; x += step) {
            aCtx.fillStyle = 'rgba(0,0,0,0.32)';
            aCtx.fillRect(x + 2, y + 2, step - 4, step - 4);
            aCtx.fillStyle = `rgba(${acc[0]},${acc[1]},${acc[2]},0.26)`;
            aCtx.beginPath();
            aCtx.moveTo(x + step * 0.5, y + 1);
            aCtx.lineTo(x + step - 1, y + step * 0.5);
            aCtx.lineTo(x + step * 0.5, y + step - 1);
            aCtx.lineTo(x + 1, y + step * 0.5);
            aCtx.closePath();
            aCtx.fill();

            bCtx.fillStyle = 'rgb(210,210,210)';
            bCtx.beginPath();
            bCtx.moveTo(x + step * 0.5, y + 1);
            bCtx.lineTo(x + step - 1, y + step * 0.5);
            bCtx.lineTo(x + step * 0.5, y + step - 1);
            bCtx.lineTo(x + 1, y + step * 0.5);
            bCtx.closePath();
            bCtx.fill();
          }
        }
        break;
      }
      case 'bakelite': {
        for (let i = 0; i < 65; i++) {
          const x = rng() * size;
          const y = rng() * size;
          aCtx.strokeStyle = i % 2 === 0 ? `rgba(${acc[0]},${acc[1]},${acc[2]},0.26)` : 'rgba(42,18,8,0.22)';
          aCtx.lineWidth = 2 + rng() * 5;
          aCtx.beginPath();
          aCtx.ellipse(x, y, 16 + rng() * 48, 4 + rng() * 14, (rng() - 0.5) * 0.4, 0, Math.PI * 2);
          aCtx.stroke();
        }
        drawNoiseSpecks(500, 0.08, 2);
        break;
      }
      case 'wood_walnut':
      case 'wood_plank':
      case 'plywood': {
        const planks = spec.pattern === 'wood_plank' ? 4 : 1;
        const pw = size / planks;
        for (let p = 0; p < planks; p++) {
          const x0 = p * pw;
          if (planks > 1) {
            const shade = (rng() - 0.5) * 28;
            aCtx.fillStyle = `rgb(${THREE.MathUtils.clamp(base[0] + shade, 20, 240)},${THREE.MathUtils.clamp(base[1] + shade * 0.9, 20, 240)},${THREE.MathUtils.clamp(base[2] + shade * 0.8, 20, 240)})`;
            aCtx.fillRect(x0, 0, pw, size);
          }
          for (let i = 0; i < 42; i++) {
            const gx = x0 + rng() * pw;
            aCtx.strokeStyle = i % 2 === 0 ? `rgba(${acc[0]},${acc[1]},${acc[2]},0.22)` : 'rgba(28,16,8,0.18)';
            aCtx.lineWidth = 1 + rng() * 2.5;
            aCtx.beginPath();
            aCtx.moveTo(gx, 0);
            aCtx.bezierCurveTo(gx + (rng() - 0.5) * 14, size * 0.35, gx + (rng() - 0.5) * 14, size * 0.7, gx, size);
            aCtx.stroke();
            bCtx.strokeStyle = i % 2 === 0 ? 'rgb(146,146,146)' : 'rgb(104,104,104)';
            bCtx.stroke();
          }
          if (planks > 1) {
            aCtx.fillStyle = 'rgba(20,14,10,0.65)';
            aCtx.fillRect(x0, 0, 2, size);
            bCtx.fillStyle = 'rgb(30,30,30)';
            bCtx.fillRect(x0, 0, 3, size);
          }
        }
        drawNoiseSpecks(320, 0.08, 2);
        break;
      }
      case 'ripstop':
      case 'kevlar_weave':
      case 'canvas_webbing': {
        const step = spec.pattern === 'ripstop' ? 8 : 6;
        for (let i = 0; i < size; i += step) {
          aCtx.strokeStyle = spec.pattern === 'canvas_webbing' ? 'rgba(0,0,0,0.18)' : 'rgba(0,0,0,0.14)';
          aCtx.lineWidth = 1;
          aCtx.beginPath();
          aCtx.moveTo(i, 0);
          aCtx.lineTo(i, size);
          aCtx.moveTo(0, i);
          aCtx.lineTo(size, i);
          aCtx.stroke();

          bCtx.strokeStyle = 'rgb(168,168,168)';
          bCtx.beginPath();
          bCtx.moveTo(i, 0);
          bCtx.lineTo(i, size);
          bCtx.moveTo(0, i);
          bCtx.lineTo(size, i);
          bCtx.stroke();
        }
        if (spec.pattern === 'kevlar_weave') {
          for (let y = 0; y < size; y += 8) {
            for (let x = 0; x < size; x += 8) {
              if (((x + y) / 8) % 2 === 0) {
                aCtx.fillStyle = `rgba(${acc[0]},${acc[1]},${acc[2]},0.22)`;
                aCtx.fillRect(x, y, 4, 4);
              }
            }
          }
        }
        drawNoiseSpecks(450, 0.09, 2);
        break;
      }
      case 'camo_slate':
      case 'camo_olive':
      case 'camo_woodland': {
        const palette =
          spec.pattern === 'camo_slate'
            ? ['rgba(28,34,40,0.45)', 'rgba(116,126,136,0.28)', 'rgba(62,72,82,0.34)']
            : spec.pattern === 'camo_olive'
            ? ['rgba(38,44,32,0.45)', 'rgba(104,98,68,0.3)', 'rgba(72,82,60,0.35)']
            : ['rgba(44,38,26,0.45)', 'rgba(92,82,56,0.36)', 'rgba(56,66,46,0.38)'];
        for (let i = 0; i < 46; i++) {
          aCtx.fillStyle = palette[i % palette.length];
          aCtx.beginPath();
          aCtx.ellipse(rng() * size, rng() * size, 12 + rng() * 28, 8 + rng() * 18, rng() * Math.PI, 0, Math.PI * 2);
          aCtx.fill();
        }
        for (let i = 0; i < size; i += 8) {
          aCtx.strokeStyle = 'rgba(0,0,0,0.1)';
          aCtx.beginPath();
          aCtx.moveTo(i, 0);
          aCtx.lineTo(i, size);
          aCtx.moveTo(0, i);
          aCtx.lineTo(size, i);
          aCtx.stroke();
        }
        drawNoiseSpecks(400, 0.09, 2);
        break;
      }
      case 'leather_grain': {
        for (let i = 0; i < 950; i++) {
          const x = rng() * size;
          const y = rng() * size;
          const r = 2 + rng() * 4;
          aCtx.strokeStyle = i % 2 === 0 ? 'rgba(0,0,0,0.18)' : `rgba(${acc[0]},${acc[1]},${acc[2]},0.16)`;
          aCtx.beginPath();
          aCtx.arc(x, y, r, 0, Math.PI * 2);
          aCtx.stroke();
          bCtx.strokeStyle = i % 2 === 0 ? 'rgb(96,96,96)' : 'rgb(160,160,160)';
          bCtx.beginPath();
          bCtx.arc(x, y, r, 0, Math.PI * 2);
          bCtx.stroke();
        }
        break;
      }
      case 'concrete_panel':
      case 'sidewalk_slab': {
        const div = spec.pattern === 'concrete_panel' ? 2 : 3;
        const step = size / div;
        drawNoiseSpecks(1200, 0.12, 4);
        aCtx.strokeStyle = 'rgba(30,32,30,0.52)';
        aCtx.lineWidth = 3;
        bCtx.strokeStyle = 'rgb(42,42,42)';
        bCtx.lineWidth = 4;
        for (let i = 0; i <= div; i++) {
          const p = i * step;
          aCtx.beginPath();
          aCtx.moveTo(p, 0);
          aCtx.lineTo(p, size);
          aCtx.moveTo(0, p);
          aCtx.lineTo(size, p);
          aCtx.stroke();
          bCtx.beginPath();
          bCtx.moveTo(p, 0);
          bCtx.lineTo(p, size);
          bCtx.moveTo(0, p);
          bCtx.lineTo(size, p);
          bCtx.stroke();
        }
        break;
      }
      case 'concrete_raw':
      case 'concrete_moss':
      case 'plaster_peeling': {
        drawNoiseSpecks(1500, 0.14, 5);
        for (let i = 0; i < 32; i++) {
          const x = rng() * size;
          const y = rng() * size;
          aCtx.fillStyle = `rgba(${acc[0]},${acc[1]},${acc[2]},${spec.pattern === 'concrete_raw' ? '0.16' : '0.32'})`;
          aCtx.beginPath();
          aCtx.ellipse(x, y, 10 + rng() * 34, 8 + rng() * 24, rng() * Math.PI, 0, Math.PI * 2);
          aCtx.fill();
        }
        break;
      }
      case 'brick_running':
      case 'brick_sooty':
      case 'cinderblock': {
        const rows = spec.pattern === 'cinderblock' ? 6 : 10;
        const cols = spec.pattern === 'cinderblock' ? 3 : 4;
        const bh = size / rows;
        const bw = size / cols;
        aCtx.fillStyle = '#928e84';
        aCtx.fillRect(0, 0, size, size);
        bCtx.fillStyle = 'rgb(60,60,60)';
        bCtx.fillRect(0, 0, size, size);
        for (let r = 0; r < rows; r++) {
          const off = (r % 2) * (bw * 0.5);
          for (let c = -1; c <= cols; c++) {
            const bx = c * bw + off + 2;
            const by = r * bh + 2;
            const v = (rng() - 0.5) * 32;
            aCtx.fillStyle = `rgb(${THREE.MathUtils.clamp(base[0] + v, 20, 230)},${THREE.MathUtils.clamp(base[1] + v * 0.85, 20, 230)},${THREE.MathUtils.clamp(base[2] + v * 0.8, 20, 230)})`;
            aCtx.fillRect(bx, by, bw - 4, bh - 4);
            bCtx.fillStyle = 'rgb(192,192,192)';
            bCtx.fillRect(bx, by, bw - 4, bh - 4);
          }
        }
        drawNoiseSpecks(500, 0.1, 2);
        break;
      }
      case 'asphalt': {
        drawNoiseSpecks(2400, 0.2, 2);
        aCtx.strokeStyle = 'rgba(18,20,22,0.55)';
        aCtx.lineWidth = 1.5;
        for (let i = 0; i < 6; i++) {
          let x = rng() * size;
          let y = rng() * size;
          aCtx.beginPath();
          aCtx.moveTo(x, y);
          for (let s = 0; s < 5; s++) {
            x += (rng() - 0.5) * 44;
            y += (rng() - 0.5) * 44;
            aCtx.lineTo(x, y);
          }
          aCtx.stroke();
        }
        break;
      }
      case 'corrugated': {
        const ribs = 16;
        const rw = size / ribs;
        for (let i = 0; i < ribs; i++) {
          const x = i * rw;
          const grad = aCtx.createLinearGradient(x, 0, x + rw, 0);
          grad.addColorStop(0, 'rgba(0,0,0,0.32)');
          grad.addColorStop(0.5, 'rgba(255,255,255,0.14)');
          grad.addColorStop(1, 'rgba(0,0,0,0.32)');
          aCtx.fillStyle = grad;
          aCtx.fillRect(x, 0, rw, size);

          const bGrad = bCtx.createLinearGradient(x, 0, x + rw, 0);
          bGrad.addColorStop(0, 'rgb(45,45,45)');
          bGrad.addColorStop(0.5, 'rgb(228,228,228)');
          bGrad.addColorStop(1, 'rgb(45,45,45)');
          bCtx.fillStyle = bGrad;
          bCtx.fillRect(x, 0, rw, size);
        }
        // Subtle vertical rust streaks
        for (let i = 0; i < 20; i++) {
          aCtx.fillStyle = `rgba(${acc[0]},${acc[1]},${acc[2]},0.22)`;
          aCtx.fillRect(rng() * size, rng() * size * 0.6, 3 + rng() * 10, 24 + rng() * 90);
        }
        break;
      }
      case 'rust_heavy': {
        drawNoiseSpecks(1400, 0.2, 4);
        for (let i = 0; i < 42; i++) {
          aCtx.fillStyle = `rgba(${acc[0]},${acc[1]},${acc[2]},0.36)`;
          aCtx.beginPath();
          aCtx.ellipse(rng() * size, rng() * size, 8 + rng() * 26, 6 + rng() * 20, rng() * Math.PI, 0, Math.PI * 2);
          aCtx.fill();
        }
        break;
      }
      case 'diamond_plate': {
        drawNoiseSpecks(400, 0.1, 2);
        const step = 24;
        for (let y = 0; y < size; y += step) {
          for (let x = 0; x < size; x += step) {
            const alt = ((x + y) / step) % 2 === 0;
            aCtx.save();
            aCtx.translate(x + step * 0.5, y + step * 0.5);
            aCtx.rotate(alt ? Math.PI / 4 : -Math.PI / 4);
            aCtx.fillStyle = `rgba(${acc[0]},${acc[1]},${acc[2]},0.62)`;
            aCtx.fillRect(-7, -2.2, 14, 4.4);
            aCtx.restore();

            bCtx.save();
            bCtx.translate(x + step * 0.5, y + step * 0.5);
            bCtx.rotate(alt ? Math.PI / 4 : -Math.PI / 4);
            bCtx.fillStyle = 'rgb(230,230,230)';
            bCtx.fillRect(-7, -2.5, 14, 5);
            bCtx.restore();
          }
        }
        break;
      }
      case 'grating': {
        aCtx.fillStyle = spec.accentHex;
        aCtx.fillRect(0, 0, size, size);
        bCtx.fillStyle = 'rgb(25,25,25)';
        bCtx.fillRect(0, 0, size, size);
        for (let i = 0; i < size; i += 16) {
          aCtx.fillStyle = spec.baseHex;
          aCtx.fillRect(i, 0, 5, size);
          aCtx.fillRect(0, i, size, 4);
          bCtx.fillStyle = 'rgb(215,215,215)';
          bCtx.fillRect(i, 0, 5, size);
          bCtx.fillRect(0, i, size, 4);
        }
        break;
      }
      case 'hazard_stripe': {
        aCtx.fillStyle = spec.accentHex;
        for (let x = -size; x < size * 2; x += 64) {
          aCtx.beginPath();
          aCtx.moveTo(x, 0);
          aCtx.lineTo(x + 32, 0);
          aCtx.lineTo(x - 64, size);
          aCtx.lineTo(x - 96, size);
          aCtx.closePath();
          aCtx.fill();
        }
        drawNoiseSpecks(600, 0.16, 4);
        break;
      }
      default: {
        drawNoiseSpecks(900, 0.14, 3);
      }
    }

    const mkTex = (c: HTMLCanvasElement, isColor: boolean): THREE.CanvasTexture => {
      const t = new THREE.CanvasTexture(c);
      if (isColor) t.colorSpace = THREE.SRGBColorSpace;
      t.wrapS = THREE.RepeatWrapping;
      t.wrapT = THREE.RepeatWrapping;
      t.generateMipmaps = true;
      t.minFilter = THREE.LinearMipmapLinearFilter;
      t.magFilter = THREE.LinearFilter;
      t.anisotropy = 4;
      t.needsUpdate = true;
      return t;
    };

    return {
      map: mkTex(albC, true),
      bumpMap: mkTex(bmpC, false),
      roughnessMap: mkTex(rghC, false),
    };
  }

  public dispose(): void {
    this.matCache.forEach((m) => m.dispose());
    this.mapCache.forEach((set) => {
      set.map.dispose();
      set.bumpMap.dispose();
      set.roughnessMap.dispose();
    });
    this.matCache.clear();
    this.mapCache.clear();
  }
}

export const Stage04Textures = new Stage04TextureLibraryImpl();
