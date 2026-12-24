import * as THREE from 'three';
import { MaterialLibrary } from '../../../CORE/ASSET_MANAGER/materialRegistry';
import { ProceduralSignage } from '../../../CORE/ASSET_MANAGER/proceduralAssets';
import { createGroundedCylinder, createScaledBox, makeMesh } from '../../../CORE/ASSET_MANAGER/geometryUtils';

/**
 * G. EAST INDUSTRIAL SECTOR
 * - 24m Brick & Riveted Steel Water Tower ("ВОДОНАПОРНАЯ БАШНЯ", X: 52.0, Z: -18.0)
 * - Fenced High-Voltage Power Transformer Substation (X: 44..60, Z: 4..20)
 * - East Cargo Container Staging Maze (X: 42..64, Z: 29..47) for rich tactical cover & sightlines
 */
export function buildEastIndustrialZone(mats: MaterialLibrary, signage: ProceduralSignage): THREE.Group {
  const group = new THREE.Group();
  group.name = 'east_industrial_zone';

  const brickRed = mats.get('brick_red_weathered');
  const brickDark = mats.get('brick_dark_sooty');
  const precast = mats.get('concrete_precast_panel');
  const mossy = mats.get('concrete_dark_mossy');
  const smoothConc = mats.get('concrete_slab_smooth');
  const riveted = mats.get('metal_riveted_bluegrey');
  const corrugated = mats.get('metal_corrugated');
  const charcoal = mats.get('metal_charcoal_matte');
  const galv = mats.get('metal_galvanized');
  const rust = mats.get('metal_rust_heavy');
  const olive = mats.get('metal_olive_painted');
  const grating = mats.get('metal_grating');
  const darkFloor = mats.get('concrete_dark_stained');
  const hazardMat = signage.createHazardStripeMaterial(4, true);

  // ------------------------------------------------------------------
  // 1. 24M INDUSTRIAL WATER TOWER ("ВОДОНАПОРНАЯ БАШНЯ") at (52.0, -18.0)
  // ------------------------------------------------------------------
  const wt = new THREE.Group();
  wt.name = 'industrial_water_tower';
  wt.position.set(52.0, 0, -18.0);

  // Heavy octagonal-style concrete plinth + arched brick entrance
  wt.add(makeMesh(createGroundedCylinder(3.9, 4.2, 2.2, 8, 3.6), mossy, { y: -0.2 }));
  wt.add(makeMesh(createGroundedCylinder(4.1, 4.1, 0.35, 8, 3.2), smoothConc, { y: 2.0 }));
  // Steel entrance door on West side facing Warehouse
  wt.add(makeMesh(createScaledBox(0.32, 2.3, 1.35, 2.0, true), rust, { x: -3.72, y: 0.1, z: 0 }));

  // Tapered 8-sided weathered red brick shaft (Y: 2.3..14.8)
  wt.add(makeMesh(createGroundedCylinder(2.75, 3.45, 12.6, 8, 3.2), brickRed, { y: 2.3 }));
  // Recessed dark vertical window slits on shaft (placed flush against tapered octagon faces)
  const slitMat = new THREE.MeshStandardMaterial({ color: 0x1e252a, roughness: 0.3, metalness: 0.5 });
  const octApothem = Math.cos(Math.PI / 8);
  for (let a = 0; a < 4; a++) {
    const ang = (a * Math.PI) / 2;
    for (const wy of [5.8, 10.2]) {
      const t = (wy + 0.95 - 2.3) / 12.6;
      const shaftRadius = THREE.MathUtils.lerp(3.45, 2.75, t);
      const faceDist = shaftRadius * octApothem - 0.04;
      wt.add(
        makeMesh(createScaledBox(0.55, 1.9, 0.22, 1.4, true), slitMat, {
          x: Math.sin(ang) * faceDist,
          y: wy,
          z: Math.cos(ang) * faceDist,
          ry: ang,
        })
      );
    }
  }

  // Corbelled concrete & steel gallery collar + catwalk balcony at Y = 14.9
  wt.add(makeMesh(createGroundedCylinder(3.85, 2.95, 1.25, 12, 3.0), smoothConc, { y: 14.85 }));
  wt.add(makeMesh(createGroundedCylinder(4.15, 4.15, 0.16, 16, 2.2), grating, { y: 16.1 }));
  // Balcony safety handrail posts
  for (let i = 0; i < 16; i++) {
    const ang = (i / 16) * Math.PI * 2;
    wt.add(makeMesh(createGroundedCylinder(0.035, 0.035, 1.05, 6, 1.0), rust, { x: Math.cos(ang) * 4.0, y: 16.2, z: Math.sin(ang) * 4.0 }));
  }

  // Riveted Blue-Grey Cylindrical Water Tank Drum (Y: 16.25..21.4)
  wt.add(makeMesh(createGroundedCylinder(3.65, 3.65, 5.15, 18, 3.4), riveted, { y: 16.25 }));
  for (const ry of [16.5, 18.8, 21.1]) {
    wt.add(makeMesh(createGroundedCylinder(3.72, 3.72, 0.18, 18, 2.0), rust, { y: ry }));
  }

  // Conical Corrugated Roof + Lantern Cupola + Lightning Rod (Y: 21.4..25.8)
  wt.add(makeMesh(createGroundedCylinder(0.65, 3.95, 2.6, 16, 3.0), corrugated, { y: 21.4 }));
  wt.add(makeMesh(createGroundedCylinder(0.62, 0.62, 0.95, 12, 1.6), charcoal, { y: 23.7 }));
  wt.add(makeMesh(createGroundedCylinder(0.06, 0.78, 0.65, 12, 1.4), rust, { y: 24.65 }));
  wt.add(makeMesh(createGroundedCylinder(0.025, 0.035, 1.6, 6, 1.0), galv, { y: 25.2 }));

  // External Caged Steel Ladder climbing South-West flank
  for (const lz of [-0.22, 0.22]) {
    wt.add(makeMesh(createGroundedCylinder(0.03, 0.03, 15.8, 6, 1.0), charcoal, { x: -3.45, y: 0.4, z: lz, rz: -0.05 }));
  }
  for (let ly = 0.8; ly < 16.0; ly += 0.5) {
    wt.add(makeMesh(createScaledBox(0.04, 0.04, 0.48, 1.0, true), rust, { x: -3.45 + ly * 0.04, y: ly, z: 0 }));
  }

  // Vertical insulated water supply riser pipe descending into trench
  wt.add(makeMesh(createGroundedCylinder(0.24, 0.24, 16.4, 12, 2.4), galv, { x: -2.4, y: 0, z: 2.3 }));
  group.add(wt);

  // ------------------------------------------------------------------
  // 2. FENCED HV POWER TRANSFORMER SUBSTATION (X: 44..60, Z: 4..20)
  // ------------------------------------------------------------------
  const sub = new THREE.Group();
  sub.name = 'east_hv_substation';
  const sx0 = 44.0;
  const sz0 = 4.0;
  const sW = 16.0;
  const sD = 16.0;
  const scx = sx0 + sW * 0.5;
  const scz = sz0 + sD * 0.5;

  // Concrete containment pad
  sub.add(makeMesh(createScaledBox(sW, 0.22, sD, 4.4, true), darkFloor, { cast: false, receive: true, x: scx, y: 0, z: scz }));
  // Low concrete curb perimeter + steel fence posts + open maintenance gate on West
  for (const [fx, fz, w, d] of [
    [scx, sz0 + 0.16, sW, 0.28],
    [scx, sz0 + sD - 0.16, sW, 0.28],
    [sx0 + sW - 0.16, scz, 0.28, sD],
    [sx0 + 0.16, sz0 + 2.4, 0.28, 4.8],
    [sx0 + 0.16, sz0 + sD - 2.4, 0.28, 4.8],
  ]) {
    sub.add(makeMesh(createScaledBox(w, 0.45, d, 3.0, true), smoothConc, { x: fx, y: 0.12, z: fz }));
  }
  // Fence corner & interval steel posts + top rail
  for (let x = sx0; x <= sx0 + sW; x += 4.0) {
    sub.add(makeMesh(createScaledBox(0.12, 2.55, 0.12, 1.6, true), charcoal, { x, y: 0.2, z: sz0 + 0.16 }));
    sub.add(makeMesh(createScaledBox(0.12, 2.55, 0.12, 1.6, true), charcoal, { x, y: 0.2, z: sz0 + sD - 0.16 }));
  }
  for (let z = sz0 + 4.0; z < sz0 + sD; z += 4.0) {
    sub.add(makeMesh(createScaledBox(0.12, 2.55, 0.12, 1.6, true), charcoal, { x: sx0 + sW - 0.16, y: 0.2, z }));
  }
  sub.add(makeMesh(createScaledBox(sW, 0.08, 0.08, 2.0, true), charcoal, { x: scx, y: 2.65, z: sz0 + 0.16 }));
  sub.add(makeMesh(createScaledBox(sW, 0.08, 0.08, 2.0, true), charcoal, { x: scx, y: 2.65, z: sz0 + sD - 0.16 }));
  sub.add(makeMesh(createScaledBox(0.08, 0.08, sD, 2.0, true), charcoal, { x: sx0 + sW - 0.16, y: 2.65, z: scz }));

  // Twin Detailed Industrial Power Transformers (radiator cooling fins, conservator tank, ceramic HV bushings)
  for (const tz of [8.2, 15.8]) {
    const tr = new THREE.Group();
    tr.position.set(52.5, 0.22, tz);
    // Main tank housing
    tr.add(makeMesh(createScaledBox(3.4, 2.65, 2.35, 2.6, true), olive));
    // Radiator cooling fin banks on North & South faces
    for (let fx = -1.25; fx <= 1.25; fx += 0.35) {
      tr.add(makeMesh(createScaledBox(0.1, 2.0, 2.85, 1.8, true), charcoal, { x: fx, y: 0.32 }));
    }
    // Top cylindrical oil conservator drum
    tr.add(makeMesh(createGroundedCylinder(0.42, 0.42, 2.6, 12, 1.8), galv, { x: -1.3, y: 3.15, z: 0, rz: -Math.PI / 2 }));
    // 3 Ceramic high-voltage insulator bushings
    for (const bx of [-0.85, 0, 0.85]) {
      tr.add(makeMesh(createGroundedCylinder(0.1, 0.16, 1.05, 10, 1.0), brickDark, { x: bx, y: 2.65, z: 0.55 }));
    }
    sub.add(tr);
  }
  // Overhead steel portal frame & busbars connecting transformers
  for (const pz of [6.0, 12.0, 18.0]) {
    sub.add(makeMesh(createScaledBox(0.2, 5.2, 0.2, 2.0, true), charcoal, { x: 48.0, y: 0.2, z: pz }));
    sub.add(makeMesh(createScaledBox(0.2, 5.2, 0.2, 2.0, true), charcoal, { x: 57.0, y: 0.2, z: pz }));
    sub.add(makeMesh(createScaledBox(9.6, 0.2, 0.2, 2.0, true), charcoal, { x: 52.5, y: 5.2, z: pz }));
  }
  for (const bx of [50.0, 52.5, 55.0]) {
    sub.add(makeMesh(createGroundedCylinder(0.045, 0.045, 12.4, 8, 2.0), galv, { x: bx, y: 5.15, z: 5.8, rx: Math.PI / 2 }));
  }
  // High-Voltage gate placard
  const subSign = signage.createSignMaterial('ОПАСНО · 35 kV', 'SUBSTATION SECTOR E-2 · AUTHORIZED ONLY', {
    bg: '#b9832f',
    fg: '#1a1c1e',
    accent: '#202224',
    emblem: 'none',
    width: 512,
    height: 192,
  });
  const subPlaque = new THREE.Mesh(new THREE.PlaneGeometry(1.75, 0.65), subSign);
  subPlaque.position.set(sx0 + 0.01, 1.75, sz0 + 2.4);
  subPlaque.rotation.y = -Math.PI / 2;
  sub.add(subPlaque);

  group.add(sub);

  // ------------------------------------------------------------------
  // 3. EAST CARGO CONTAINER STAGING YARD (X: 44..64, Z: 38..50)
  // Stacked 2-high containers creating rich tactical lanes & vertical silhouettes
  // ------------------------------------------------------------------
  const buildStageContainer = (x: number, y: number, z: number, ry: number, mat: THREE.Material) => {
    const cg = new THREE.Group();
    cg.position.set(x, y, z);
    cg.rotation.y = ry;
    const L = 6.0;
    const W = 2.44;
    const H = 2.58;
    cg.add(makeMesh(createScaledBox(L, H, W, 2.8, true), mat));
    cg.add(makeMesh(createScaledBox(L + 0.08, 0.14, W + 0.08, 2.4, true), charcoal, { y: 0 }));
    cg.add(makeMesh(createScaledBox(L + 0.08, 0.14, W + 0.08, 2.4, true), charcoal, { y: H - 0.14 }));
    for (const px of [-L * 0.5, L * 0.5]) {
      for (const pz of [-W * 0.5, W * 0.5]) {
        cg.add(makeMesh(createScaledBox(0.18, H, 0.18, 2.0, true), charcoal, { x: px, y: 0, z: pz }));
      }
    }
    group.add(cg);
  };

  buildStageContainer(48.0, 0.04, 41.2, 0.06, olive);
  buildStageContainer(48.0, 0.04, 44.2, -0.02, riveted);
  buildStageContainer(48.1, 2.62, 41.25, 0.02, rust); // Double-stacked!
  buildStageContainer(57.2, 0.04, 42.5, 1.48, corrugated);
  buildStageContainer(60.5, 0.04, 42.6, 1.54, olive);
  // Concrete wheel stops around container pad
  group.add(makeMesh(createScaledBox(4.5, 0.55, 0.45, 2.0, true), hazardMat, { x: 43.2, y: 0.04, z: 39.2, ry: 0.5 }));

  return group;
}
