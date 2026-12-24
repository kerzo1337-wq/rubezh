# RUBEZH_ASSET_LIBRARY

Clean, asset-only 3D archive extracted from **GRAVEZ STUDIO | РУБЕЖ** for migration into an older, stable version of the project.
**No game loop, UI, HUD, AI, audio, input, rendering pipeline, post-processing, or character models/rigs/animations are included.**

---

## Contents Summary

- **Maps (`MAPS/MAP_PROMZONA/`)**: 1 full district map (`promzona_full_district.glb`, `promzona_tactical_cover.glb`), collision boxes (`collision_data.json`), layout/lighting configs, **9 equirectangular panoramic skyboxes** (1024×512 PNG), and **8 procedural signage/decal PNGs**.
- **Weapons & Equipment (`WEAPONS/`)**: **5 standalone GLB models** with embedded PBR textures, copied local PNG maps (`albedo`, `bump`, `roughness`), and per-asset material JSONs:
  - `KR-74M_Carbine/` — 89 meshes, 1676 triangles, 516.3 KB GLB
  - `PB-9_Suppressed/` — 31 meshes, 596 triangles, 256.9 KB GLB
  - `DP-7_Scanner/` — 13 meshes, 302 triangles, 192.3 KB GLB
  - `R-168_Radio/` — 13 meshes, 230 triangles, 155.6 KB GLB
  - `AI-4_Medkit/` — 7 meshes, 84 triangles, 71.7 KB GLB
- **Environment Sectors (`ENVIRONMENT/`)**: **14 sector GLBs** paired with their original TypeScript procedural geometry modules:
  - `Buildings/` (10 sectors: Factory Hall 04, Warehouse Complex, Garage District, Security & Perimeter, Rail Freight Yard, East Industrial Zone, Fuel Station, Dead Rail Station, West Industrial Zone, East & South Zones)
  - `Architecture/` (Connecting Passages + Tactical Overhaul cover source)
  - `Terrain/` (Terrain & Roads)
  - `Props/` (Environmental Props)
  - `Vegetation/` (Abandoned Overgrowth)
- **Shared Resources (`SHARED/`)**: **31 procedural PBR material families × 3 maps = 93 PNG files** (`SHARED/Textures/pbr/`), `geometryUtils.ts`, `proceduralAssets.ts`, and `weaponModels_source.ts`.
- **Review (`REVIEW/Unclassified_Assets/`)**: Ambiguous supporting references preserved for manual review (`ASSETS_MATERIALS_README.md`, `equipmentRegistry_metadata.ts`, `interactionSystem_props_reference.ts`).

---

## Important Integrity Disclosures

1. **Missing External 2048×2048 JPEGs**: `CORE/ASSET_MANAGER/materialRegistry.ts` references **40 external 2048×2048 JPEG files** (e.g., `1797754475012.jpg`), and `MAPS/MAP_PROMZONA/promzona.glb` was already absent from disk before this extraction. Because of this, the 14 Promzona sector GLBs and `promzona_full_district.glb` preserve full **mesh hierarchy, transforms, UVs, normals, and named material assignments**, **without** embedding those missing JPEGs. If you still have those 40 JPEGs in a backup or older branch, match them by filename using `SHARED/Materials/materialRegistry_missing_jpegs_ref.ts`.
2. **Embedded Textures Included**: `promzona_tactical_cover.glb`, all **5 weapon/equipment GLBs**, all **9 skyboxes**, and all **8 signage/decal textures** contain complete, real baked PNG imagery.
3. **Character Assets Excluded**: Zero player, enemy, friendly, NPC, or multiplayer character models, rigs, animations, or first-person hands are included. Pure character textures excluded: `ch_ripstop_slate`, `ch_camo_woodland`, `ch_camo_olive`, `ch_kevlar_vest`, `ch_leather_glove`. Retained solely because non-character assets depend on them: `ch_ripstop_olive` + `ch_webbing_strap` (**AI-4 Medkit**) and `gr_sandbag_burlap` (**sandbag cover props**).
4. **Skybox Minor Note**: `skyboxGenerator.ts` line 322 mixes channel `r` into `g` on the faint distant ridge band; source file is preserved unmodified.

---

## How to Inspect & Reuse

- **GLB inspection**: Open any `.glb` directly in Blender, Godot, Unity, or Three.js `GLTFLoader`.
- **Weapon integration**: Load `WEAPONS/<Name>/Model/*.glb`. Named anchors inside firearms include `muzzle_anchor`, `handling_bolt`, and `handling_mag`.
- **Map re-texturing**: Load `MAPS/MAP_PROMZONA/Models/promzona_full_district.glb` (or individual sector GLBs), then bind the 40 original 2048×2048 JPEG textures by material name using `SHARED/Materials/materialRegistry_missing_jpegs_ref.ts`.
- **Procedural reuse**: Copy `ENVIRONMENT/*/*.ts` + `SHARED/Common_Resources/geometryUtils.ts` + `SHARED/Materials/` into your Three.js project.
- **Full inventory**: See `ASSET_MANIFEST.json`.
