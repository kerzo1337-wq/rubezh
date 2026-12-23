import * as THREE from 'three';
import { MaterialLibrary } from '../../../CORE/ASSET_MANAGER/materialRegistry';
import { ProceduralSignage } from '../../../CORE/ASSET_MANAGER/proceduralAssets';
import { createGroundedCylinder, createScaledBox, makeMesh } from '../../../CORE/ASSET_MANAGER/geometryUtils';

/**
 * WEST HEAVY INDUSTRY & DECOMMISSIONED POWER COMPLEX:
 * - Giant Walk-In Turbine & Foundry Mega-Hall ("ЦЕХ №1 — ТЯЖМАШ", 62x50x19m, 58,900 m3)
 * - Decommissioned Thermal Power Plant Boiler Block ("ТЭЦ-02 · ОСТАНОВЛЕНА", 58x54x24m, 75,168 m3) + Coal Skybridge
 * - Twin Walkable 38m Hyperboloid Concrete Cooling Towers
 * - 6-Story Brutalist R&D / Factory Admin Block ("НИИ-07", 48x30x22m, 31,680 m3)
 * - SW Hangar City (2 large hangars) + 12-Bay Abandoned Brick Garage Row
 */
export function buildWestIndustrialZone(mats: MaterialLibrary, signage: ProceduralSignage): THREE.Group {
  const group = new THREE.Group();
  group.name = 'west_industrial_zone';

  const brickRed = mats.get('brick_red_weathered');
  const brickDark = mats.get('brick_dark_sooty');
  const brickPale = mats.get('brick_silicate_pale');
  const cinder = mats.get('block_cinder_grey');
  const precast = mats.get('concrete_precast_panel');
  const mossy = mats.get('concrete_dark_mossy');
  const smoothConc = mats.get('concrete_slab_smooth');
  const plasterTeal = mats.get('concrete_peeling_teal');
  const plasterOlive = mats.get('plaster_olive_grey');
  const plasterCream = mats.get('plaster_cream_aged');
  const tireFloor = mats.get('concrete_tire_marked');
  const corrugated = mats.get('metal_corrugated');
  const riveted = mats.get('metal_riveted_bluegrey');
  const charcoal = mats.get('metal_charcoal_matte');
  const rust = mats.get('metal_rust_heavy');
  const galv = mats.get('metal_galvanized');
  const olive = mats.get('metal_olive_painted');
  const slateMetal = mats.get('metal_slate_matte');
  const osb = mats.get('wood_osb_chipboard');
  const planks = mats.get('wood_planks_light');
  const hazardMat = signage.createHazardStripeMaterial(4, true);

  const deadGlass = new THREE.MeshStandardMaterial({ color: 0x1c252b, roughness: 0.3, metalness: 0.5, envMapIntensity: 0.9 });

  // ------------------------------------------------------------------
  // 1. GIANT WALK-IN TURBINE & FOUNDRY MEGA-HALL (X: -146..-84, Z: -34..+14)
  // Open East-West walk-through aisle along Z: -14..-6!
  // ------------------------------------------------------------------
  const hall = new THREE.Group();
  hall.name = 'west_turbine_mega_hall';
  const hx0 = -146.0;
  const hx1 = -84.0;
  const hz0 = -34.0;
  const hz1 = 14.0;
  const hW = hx1 - hx0; // 62m
  const hD = hz1 - hz0; // 48m
  const hH = 18.5;
  const hcx = (hx0 + hx1) * 0.5;
  const hcz = (hz0 + hz1) * 0.5;

  // Interior floor slab
  hall.add(makeMesh(createScaledBox(hW + 0.6, 0.24, hD + 0.6, 5.4, true), tireFloor, { cast: false, receive: true, x: hcx, y: -0.1, z: hcz }));
  // North & South solid perimeter walls (plinth + brick + upper corrugated)
  for (const wz of [hz0 + 0.45, hz1 - 0.45]) {
    hall.add(makeMesh(createScaledBox(hW, 3.6, 0.9, 4.6, true), mossy, { x: hcx, y: -0.1, z: wz }));
    hall.add(makeMesh(createScaledBox(hW, 10.4, 0.8, 3.8, true), brickRed, { x: hcx, y: 3.5, z: wz }));
    hall.add(makeMesh(createScaledBox(hW, 4.8, 0.8, 3.4, true), corrugated, { x: hcx, y: 13.8, z: wz }));
  }
  // West & East walls split around walk-through bay (Z: -14..-6)
  for (const wx of [hx0 + 0.45, hx1 - 0.45]) {
    hall.add(makeMesh(createScaledBox(0.9, hH, 20.0, 4.2, true), brickRed, { x: wx, y: 0, z: -24.0 }));
    hall.add(makeMesh(createScaledBox(0.9, hH, 20.0, 4.2, true), brickRed, { x: wx, y: 0, z: 4.0 }));
    hall.add(makeMesh(createScaledBox(0.95, hH - 6.8, 8.2, 3.4, true), corrugated, { x: wx, y: 6.8, z: -10.0 }));
    hall.add(makeMesh(createScaledBox(1.1, 0.55, 8.6, 2.4, true), hazardMat, { x: wx, y: 6.5, z: -10.0 }));
  }
  // Flat deck + 4 Sawtooth Skylight Roof Monitors (reaching 22.8m)
  hall.add(makeMesh(createScaledBox(hW + 1.4, 0.45, hD + 1.4, 4.4, true), slateMetal, { x: hcx, y: hH, z: hcz }));
  for (let i = 0; i < 4; i++) {
    const sx = hx0 + 8.5 + i * 15.0;
    hall.add(makeMesh(createScaledBox(10.5, 3.4, hD - 3.0, 3.6, true), corrugated, { x: sx, y: hH + 0.4, z: hcz }));
    hall.add(makeMesh(createScaledBox(11.0, 0.3, hD - 2.6, 3.2, true), slateMetal, { x: sx, y: hH + 3.8, z: hcz }));
  }

  // Instanced precast pilasters + exterior dark tall windows
  const pilGeo = createScaledBox(1.1, hH + 0.4, 0.85, 3.6, true);
  const pilInst = new THREE.InstancedMesh(pilGeo, precast, 16);
  pilInst.castShadow = true;
  pilInst.receiveShadow = true;
  const dummy = new THREE.Object3D();
  for (let i = 0; i < 8; i++) {
    const px = hx0 + 4.5 + i * 7.6;
    dummy.position.set(px, 0, hz0 - 0.15);
    dummy.updateMatrix();
    pilInst.setMatrixAt(i, dummy.matrix);
    dummy.position.set(px, 0, hz1 + 0.15);
    dummy.updateMatrix();
    pilInst.setMatrixAt(i + 8, dummy.matrix);
  }
  pilInst.instanceMatrix.needsUpdate = true;
  pilInst.computeBoundingSphere();
  hall.add(pilInst);

  for (let i = 0; i < 6; i++) {
    const wx = hx0 + 8.2 + i * 9.0;
    hall.add(makeMesh(createScaledBox(5.2, 6.2, 0.2, 2.2, true), deadGlass, { x: wx, y: 7.2, z: hz1 + 0.05 }));
    hall.add(makeMesh(createScaledBox(5.2, 6.2, 0.2, 2.2, true), deadGlass, { x: wx, y: 7.2, z: hz0 - 0.05 }));
  }

  // Interior Massive Rusted Turbine Units & Overhead Crane Girders visible inside!
  for (const tx of [-132, -115, -98]) {
    hall.add(makeMesh(createScaledBox(8.5, 2.4, 5.2, 3.0, true), mossy, { x: tx, y: 0.12, z: -22.5 }));
    hall.add(makeMesh(createGroundedCylinder(2.1, 2.3, 7.6, 16, 2.8), riveted, { x: tx - 3.8, y: 4.1, z: -22.5, rz: -Math.PI / 2 }));
    hall.add(makeMesh(createGroundedCylinder(1.6, 1.6, 5.2, 14, 2.4), rust, { x: tx - 2.6, y: 3.9, z: 2.5, rz: -Math.PI / 2 }));
  }
  // Overhead yellow-rust crane bridge inside Turbine Hall
  hall.add(makeMesh(createScaledBox(60, 0.85, 0.65, 3.0, true), charcoal, { x: hcx, y: 12.6, z: -17.0 }));
  hall.add(makeMesh(createScaledBox(60, 0.85, 0.65, 3.0, true), charcoal, { x: hcx, y: 12.6, z: -3.0 }));
  hall.add(makeMesh(createScaledBox(1.8, 1.1, 14.8, 2.8, true), rust, { x: -112.0, y: 13.4, z: -10.0 }));

  // Twin Cold Dead 42m Smokestacks flanking West wall (NO smoke!)
  for (const sz of [-34.0, 14.0]) {
    hall.add(makeMesh(createScaledBox(5.6, 6.2, 5.6, 3.2, true), brickDark, { x: -149.5, y: -0.2, z: sz }));
    hall.add(makeMesh(createGroundedCylinder(1.35, 2.6, 36.0, 16, 4.0), brickDark, { x: -149.5, y: 6.0, z: sz }));
    hall.add(makeMesh(createGroundedCylinder(1.5, 1.6, 2.8, 16, 2.2), rust, { x: -149.5, y: 38.5, z: sz }));
  }

  const hall1Sign = signage.createSignMaterial('ЦЕХ №1 · ТЯЖМАШ', 'TURBINE & FOUNDRY HALL · DECOMMISSIONED', {
    bg: '#24292e',
    fg: '#e8e0cf',
    accent: '#a23828',
    emblem: 'hex',
  });
  const h1Face = new THREE.Mesh(new THREE.PlaneGeometry(10.8, 2.1), hall1Sign);
  h1Face.position.set(hx1 + 0.16, 11.2, -10.0);
  h1Face.rotation.y = Math.PI / 2;
  hall.add(h1Face);
  group.add(hall);

  // ------------------------------------------------------------------
  // 2. DECOMMISSIONED ТЭЦ-02 POWER PLANT BOILER BLOCK (X: -146..-88, Z: -124..-80)
  // ------------------------------------------------------------------
  const tec = new THREE.Group();
  tec.name = 'west_tec_power_plant';
  const bx0 = -146.0;
  const bx1 = -88.0;
  const bz0 = -124.0;
  const bz1 = -80.0;
  const bW = bx1 - bx0; // 58m
  const bD = bz1 - bz0; // 54m
  const bcx = (bx0 + bx1) * 0.5;
  const bcz = (bz0 + bz1) * 0.5;

  // Lower Turbine Hall wing (16m) + Towering Boiler Core (25m) + Penthouse (29.5m)
  tec.add(makeMesh(createScaledBox(bW, 15.8, bD, 4.8, true), brickDark, { x: bcx, y: -0.2, z: bcz }));
  tec.add(makeMesh(createScaledBox(bW - 14.0, 24.5, bD - 14.0, 4.4, true), corrugated, { x: bcx - 3.0, y: 0.0, z: bcz }));
  tec.add(makeMesh(createScaledBox(22.0, 5.2, 26.0, 3.6, true), riveted, { x: bcx - 4.0, y: 24.4, z: bcz }));
  tec.add(makeMesh(createScaledBox(bW + 0.8, 0.45, bD + 0.8, 4.0, true), slateMetal, { x: bcx, y: 15.6, z: bcz }));

  // Vertical tall turbine-bay windows on East facade facing road
  for (let wz = bz0 + 6.0; wz <= bz1 - 6.0; wz += 7.5) {
    tec.add(makeMesh(createScaledBox(0.25, 10.5, 4.2, 2.4, true), deadGlass, { x: bx1 + 0.06, y: 3.4, z: wz }));
  }
  // Overhead Coal Conveyor Skybridge spanning South from Boiler Roof to Coal Bunker
  tec.add(makeMesh(createScaledBox(4.2, 2.8, 32.0, 3.0, true), rust, { x: -94.0, y: 16.5, z: -64.0, rx: -0.32 }));
  tec.add(makeMesh(createScaledBox(24.0, 11.0, 12.0, 3.6, true), brickDark, { x: -110.0, y: 0.0, z: -63.0 }));

  // ------------------------------------------------------------------
  // 3. TWIN WALKABLE 38M HYPERBOLOID COOLING TOWERS (NW Sector)
  // ------------------------------------------------------------------
  const towerMat = precast;
  for (const [cx, cz] of [
    [-134.0, -132.0],
    [-102.0, -132.0],
  ]) {
    const ct = new THREE.Group();
    ct.position.set(cx, 0, cz);
    // Dark mossy water basin ring + V-struts
    ct.add(makeMesh(createGroundedCylinder(14.5, 15.0, 1.4, 24, 4.2), mossy, { y: -0.2 }));
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * Math.PI * 2;
      ct.add(makeMesh(createScaledBox(0.55, 5.6, 0.55, 2.4, true), smoothConc, { x: Math.cos(a) * 13.0, y: 0.8, z: Math.sin(a) * 13.0 }));
    }
    const shellGeo = new THREE.LatheGeometry(
      [
        new THREE.Vector2(13.6, 5.8),
        new THREE.Vector2(10.8, 16.0),
        new THREE.Vector2(8.6, 28.0),
        new THREE.Vector2(9.8, 38.5),
      ],
      24
    );
    const shell = new THREE.Mesh(shellGeo, towerMat);
    shell.castShadow = true;
    shell.receiveShadow = true;
    ct.add(shell);
    tec.add(ct);
  }
  group.add(tec);

  // ------------------------------------------------------------------
  // 4. 6-STORY BRUTALIST R&D / ADMIN BLOCK ("НИИ-07 · ЗАВОДОУПРАВЛЕНИЕ")
  // X: -142..-94 (48m), Z: 24..54 (30m), Height: 22m (31,680 m3)
  // ------------------------------------------------------------------
  const adm = new THREE.Group();
  adm.name = 'west_6story_admin_block';
  const ax0 = -142.0;
  const ax1 = -94.0;
  const az0 = 24.0;
  const az1 = 54.0;
  const aW = ax1 - ax0;
  const aD = az1 - az0;
  const aH = 21.8;
  const acx = (ax0 + ax1) * 0.5;
  const acz = (az0 + az1) * 0.5;

  adm.add(makeMesh(createScaledBox(aW + 0.6, 2.4, aD + 0.6, 4.6, true), mossy, { x: acx, y: -0.2, z: acz }));
  adm.add(makeMesh(createScaledBox(aW, aH - 2.0, aD, 4.8, true), plasterCream, { x: acx, y: 2.0, z: acz }));
  adm.add(makeMesh(createScaledBox(aW + 0.8, 0.55, aD + 0.8, 4.0, true), slateMetal, { x: acx, y: aH, z: acz }));
  // Rooftop elevator penthouse + antenna masts
  adm.add(makeMesh(createScaledBox(12.0, 3.6, 9.0, 3.2, true), cinder, { x: acx - 8.0, y: aH + 0.5, z: acz }));
  adm.add(makeMesh(createGroundedCylinder(0.08, 0.14, 7.5, 8, 1.8), rust, { x: acx - 8.0, y: aH + 4.0, z: acz }));

  // Instanced Horizontal Floor Spandrels & Dark Window Ribbons (6 floors!)
  const winBandGeo = createScaledBox(aW - 3.0, 1.55, aD + 0.18, 2.4, true);
  const spandrelGeo = createScaledBox(aW + 0.4, 0.42, aD + 0.55, 4.2, true);
  for (let floor = 0; floor < 6; floor++) {
    const fy = 2.6 + floor * 3.15;
    adm.add(makeMesh(spandrelGeo, precast, { x: acx, y: fy - 0.35, z: acz }));
    adm.add(makeMesh(winBandGeo, deadGlass, { x: acx, y: fy + 0.12, z: acz }));
  }
  // Vertical Concrete Sun-Fin Mullions (InstancedMesh)
  const finGeo = createScaledBox(0.38, aH - 2.6, 0.65, 3.0, true);
  const finInst = new THREE.InstancedMesh(finGeo, precast, 22);
  finInst.castShadow = true;
  finInst.receiveShadow = true;
  for (let i = 0; i < 11; i++) {
    const fx = ax0 + 2.4 + i * 4.3;
    dummy.position.set(fx, 2.4, az0 - 0.16);
    dummy.updateMatrix();
    finInst.setMatrixAt(i, dummy.matrix);
    dummy.position.set(fx, 2.4, az1 + 0.16);
    dummy.updateMatrix();
    finInst.setMatrixAt(i + 11, dummy.matrix);
  }
  finInst.instanceMatrix.needsUpdate = true;
  finInst.computeBoundingSphere();
  adm.add(finInst);

  // Ground Entrance Portico facing East road + Boarded Ground Windows
  adm.add(makeMesh(createScaledBox(3.4, 0.35, 11.0, 3.2, true), smoothConc, { x: ax1 + 1.5, y: 3.4, z: acz }));
  adm.add(makeMesh(createScaledBox(0.35, 3.4, 0.35, 2.0, true), charcoal, { x: ax1 + 2.9, y: 0, z: acz - 4.8 }));
  adm.add(makeMesh(createScaledBox(0.35, 3.4, 0.35, 2.0, true), charcoal, { x: ax1 + 2.9, y: 0, z: acz + 4.8 }));
  adm.add(makeMesh(createScaledBox(12.0, 0.28, 0.12, 2.0, true), planks, { x: acx - 10.0, y: 1.55, z: az0 - 0.2, rz: 0.04 }));
  adm.add(makeMesh(createScaledBox(12.0, 0.28, 0.12, 2.0, true), osb, { x: acx + 8.0, y: 1.65, z: az0 - 0.2, rz: -0.03 }));

  const admSign = signage.createSignMaterial('НИИ-07 · КОРПУС А', 'RESEARCH & DESIGN INSTITUTE · VACATED', {
    bg: '#23282c',
    fg: '#e6dfd0',
    accent: '#a23828',
    emblem: 'hex',
  });
  const admFace = new THREE.Mesh(new THREE.PlaneGeometry(8.2, 1.5), admSign);
  admFace.position.set(ax1 + 3.25, 4.45, acz);
  admFace.rotation.y = Math.PI / 2;
  adm.add(admFace);
  group.add(adm);

  // ------------------------------------------------------------------
  // 5. SOUTH-WEST LOGISTICS HANGARS & 12-BAY ABANDONED BRICK GARAGE ROW
  // ------------------------------------------------------------------
  const buildSimpleHangar = (x0: number, z0: number, w: number, d: number, h: number, wallMat: THREE.Material) => {
    const hg = new THREE.Group();
    const cx = x0 + w * 0.5;
    const cz = z0 + d * 0.5;
    hg.add(makeMesh(createScaledBox(w, 2.4, d, 4.4, true), precast, { x: cx, y: -0.1, z: cz }));
    hg.add(makeMesh(createScaledBox(w, h - 2.3, d, 3.6, true), wallMat, { x: cx, y: 2.3, z: cz }));
    hg.add(makeMesh(createScaledBox(w + 0.8, 0.35, d + 0.8, 3.4, true), corrugated, { x: cx, y: h, z: cz }));
    hg.add(makeMesh(createScaledBox(5.2, 4.2, 0.3, 2.4, true), rust, { x: cx, y: 0.1, z: z0 - 0.08 }));
    group.add(hg);
  };
  buildSimpleHangar(-144.0, 69.0, 33.0, 23.0, 9.8, plasterTeal);
  buildSimpleHangar(-106.0, 69.0, 29.0, 21.0, 8.6, brickPale);

  // 12-bay abandoned garage row along SW perimeter (X: -144..-85, Z: 101..112)
  for (let i = 0; i < 12; i++) {
    const gx = -141.5 + i * 4.8;
    group.add(makeMesh(createScaledBox(4.7, 3.6, 11.0, 3.2, true), i % 2 === 0 ? brickRed : cinder, { x: gx, y: 0, z: 106.5 }));
    group.add(makeMesh(createScaledBox(4.8, 0.18, 11.6, 2.8, true), corrugated, { x: gx, y: 3.6, z: 106.5, rx: 0.06 }));
    // Door panels (some missing/ajar!)
    if (i !== 3 && i !== 8) {
      group.add(makeMesh(createScaledBox(3.1, 2.6, 0.18, 2.0, true), i % 3 === 0 ? rust : olive, { x: gx, y: 0.1, z: 100.9 }));
    } else {
      group.add(makeMesh(createScaledBox(1.4, 2.5, 0.15, 1.8, true), planks, { x: gx - 0.7, y: 0.1, z: 100.4, ry: -0.65 }));
    }
  }

  return group;
}
