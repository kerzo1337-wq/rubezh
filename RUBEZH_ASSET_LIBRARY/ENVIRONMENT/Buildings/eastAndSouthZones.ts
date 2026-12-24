import * as THREE from 'three';
import { MaterialLibrary } from '../../../CORE/ASSET_MANAGER/materialRegistry';
import { ProceduralSignage } from '../../../CORE/ASSET_MANAGER/proceduralAssets';
import { createGroundedCylinder, createScaledBox, makeMesh } from '../../../CORE/ASSET_MANAGER/geometryUtils';

/**
 * EAST CHEMICAL WORKS, HIGH-BAY LOGISTICS, PANEL DORMITORY & SOUTH CONSTRUCTION/WEIGHBRIDGE SECTORS:
 * - East High-Bay Depot Terminal B-4 (X: 82..144, Z: -42..+6 -> 62x48x16m, 47,616 m3) + Elevated Skybridge
 * - East Chemical & Cracking Pipe-Frame Complex ("ХИМЦЕХ-3", X: 82..138, Z: 16..56)
 * - SE 8-Story Concrete Shift Dormitory + Canteen ("ОБЩЕЖИТИЕ / СТОЛОВАЯ", X: 78..138, Z: 68..110)
 * - South Weighbridge & Freight Sheds ("ВЕСОВАЯ №1", X: -54..-14, Z: 70..108)
 * - SE Abandoned Precast Concrete Plant & Unfinished Tower ("ЖБИ-02", X: 18..62, Z: 72..110) + 30m Tower Crane
 */
export function buildEastAndSouthZones(mats: MaterialLibrary, signage: ProceduralSignage): THREE.Group {
  const group = new THREE.Group();
  group.name = 'east_and_south_sectors';

  const brickRed = mats.get('brick_red_weathered');
  const brickPale = mats.get('brick_silicate_pale');
  const cinder = mats.get('block_cinder_grey');
  const precast = mats.get('concrete_precast_panel');
  const mossy = mats.get('concrete_dark_mossy');
  const smoothConc = mats.get('concrete_slab_smooth');
  const plasterCream = mats.get('plaster_cream_aged');
  const plasterOlive = mats.get('plaster_olive_grey');
  const plasterTeal = mats.get('concrete_peeling_teal');
  const tireFloor = mats.get('concrete_tire_marked');
  const corrugated = mats.get('metal_corrugated');
  const riveted = mats.get('metal_riveted_bluegrey');
  const charcoal = mats.get('metal_charcoal_matte');
  const rust = mats.get('metal_rust_heavy');
  const galv = mats.get('metal_galvanized');
  const olive = mats.get('metal_olive_painted');
  const slateMetal = mats.get('metal_slate_matte');
  const grating = mats.get('metal_grating');
  const osb = mats.get('wood_osb_chipboard');
  const planks = mats.get('wood_planks_light');
  const hazardMat = signage.createHazardStripeMaterial(4, true);

  const deadGlass = new THREE.MeshStandardMaterial({ color: 0x1c2429, roughness: 0.32, metalness: 0.45 });
  const dummy = new THREE.Object3D();

  // ------------------------------------------------------------------
  // 1. EAST HIGH-BAY TERMINAL B-4 (X: 82..144, Z: -34..+10 -> 62x44x16m)
  // ------------------------------------------------------------------
  const b4 = new THREE.Group();
  b4.name = 'east_highbay_terminal_b4';
  const bx0 = 82.0;
  const bx1 = 144.0;
  const bz0 = -34.0;
  const bz1 = 10.0;
  const bW = bx1 - bx0; // 62m
  const bD = bz1 - bz0; // 48m
  const bH = 15.6;
  const bcx = (bx0 + bx1) * 0.5;
  const bcz = (bz0 + bz1) * 0.5;

  b4.add(makeMesh(createScaledBox(bW + 0.6, 3.8, bD + 0.6, 5.4, true), precast, { x: bcx, y: -0.2, z: bcz }));
  b4.add(makeMesh(createScaledBox(bW, bH - 3.6, bD, 4.2, true), riveted, { x: bcx, y: 3.6, z: bcz }));
  b4.add(makeMesh(createScaledBox(bW + 1.2, 0.45, bD + 1.2, 4.0, true), slateMetal, { x: bcx, y: bH, z: bcz }));
  // Rooftop mechanical penthouse + dual chiller towers
  b4.add(makeMesh(createScaledBox(22.0, 3.4, 14.0, 3.6, true), corrugated, { x: bcx, y: bH + 0.4, z: bcz }));
  for (const cx of [bcx - 18, bcx + 18]) {
    b4.add(makeMesh(createGroundedCylinder(1.6, 1.8, 3.2, 12, 2.0), galv, { x: cx, y: bH + 0.4, z: bcz + 10 }));
  }
  // 6 Freight Loading Bays along West face (facing East Logistics Ring Road)
  for (let i = 0; i < 6; i++) {
    const dz = bz0 + 5.5 + i * 7.2;
    b4.add(makeMesh(createScaledBox(0.45, 4.4, 4.2, 2.2, true), charcoal, { x: bx0 - 0.12, y: 0.2, z: dz }));
    b4.add(makeMesh(createScaledBox(0.28, 3.9, 3.8, 2.2, true), i === 4 ? osb : rust, { x: bx0 - 0.2, y: 0.25, z: dz }));
    b4.add(makeMesh(createScaledBox(0.55, 0.35, 4.6, 2.0, true), hazardMat, { x: bx0 - 0.2, y: 4.3, z: dz }));
  }
  // Elevated Enclosed Conveyor Skybridge linking Terminal B-4 North -> Freight Shed Г-2
  b4.add(makeMesh(createScaledBox(4.8, 3.2, 26.0, 3.0, true), corrugated, { x: 94.0, y: 9.8, z: -46.0 }));
  b4.add(makeMesh(createScaledBox(0.4, 10.2, 0.4, 2.2, true), charcoal, { x: 92.0, y: 0, z: -48.0 }));
  b4.add(makeMesh(createScaledBox(0.4, 10.2, 0.4, 2.2, true), charcoal, { x: 96.0, y: 0, z: -48.0 }));

  const b4Sign = signage.createSignMaterial('ТЕРМИНАЛ В-4', 'EAST LOGISTICS · SEALED', {
    bg: '#23282c',
    fg: '#eae3d4',
    accent: '#a23828',
    emblem: 'shield',
  });
  const b4Face = new THREE.Mesh(new THREE.PlaneGeometry(9.6, 1.8), b4Sign);
  b4Face.position.set(bx0 - 0.42, 11.4, bcz);
  b4Face.rotation.y = -Math.PI / 2;
  b4.add(b4Face);
  group.add(b4);

  // ------------------------------------------------------------------
  // 2. EAST CHEMICAL & CRACKING PIPE-FRAME COMPLEX ("ХИМЦЕХ-3", X: 82..138, Z: 16..56)
  // ------------------------------------------------------------------
  const chem = new THREE.Group();
  chem.name = 'east_chemical_complex';
  chem.add(makeMesh(createScaledBox(56.0, 0.25, 40.0, 5.0, true), tireFloor, { cast: false, receive: true, x: 110.0, y: -0.05, z: 36.0 }));

  // 3-tier Open Steel Process Structure (X: 86..118, Z: 20..42, H = 18m)
  for (let gx = 86; gx <= 118; gx += 8) {
    for (let gz = 20; gz <= 42; gz += 7.3) {
      chem.add(makeMesh(createScaledBox(0.32, 18.0, 0.32, 2.4, true), charcoal, { x: gx, y: 0, z: gz }));
    }
  }
  for (const ty of [5.8, 11.8, 17.8]) {
    chem.add(makeMesh(createScaledBox(33.0, 0.24, 23.0, 2.6, true), grating, { x: 102.0, y: ty, z: 31.0 }));
  }

  // 4 Towering Vertical Distillation / Cracking Columns (up to 26m!)
  for (const [cx, cz, rad, h, mat] of [
    [92.0, 26.0, 1.9, 25.0, riveted],
    [98.0, 26.0, 1.6, 22.0, galv],
    [106.0, 26.0, 2.2, 26.5, rust],
    [114.0, 26.0, 1.5, 20.0, olive],
  ] as const) {
    chem.add(makeMesh(createGroundedCylinder(rad, rad, h, 16, 3.2), mat, { x: cx, y: 0.2, z: cz }));
    chem.add(makeMesh(createGroundedCylinder(rad * 0.45, rad, 1.2, 14, 2.0), charcoal, { x: cx, y: h + 0.2, z: cz }));
  }

  // Twin Spherical Pressure Gas Holders on Steel Tripod Legs (X: 126..136, Z: 28..48)
  for (const sz of [27.0, 44.0]) {
    chem.add(makeMesh(createScaledBox(7.2, 0.5, 7.2, 2.4, true), smoothConc, { x: 128.0, y: 0, z: sz }));
    chem.add(makeMesh(new THREE.SphereGeometry(4.2, 18, 14), galv, { x: 128.0, y: 6.4, z: sz }));
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      chem.add(makeMesh(createScaledBox(0.28, 6.2, 0.28, 1.8, true), rust, { x: 128.0 + Math.cos(a) * 3.6, y: 0.4, z: sz + Math.sin(a) * 3.6 }));
    }
  }

  // 3 Horizontal Chemical Storage Tanks on Concrete Saddles (Z = 50)
  for (const tx of [92.0, 104.0, 116.0]) {
    chem.add(makeMesh(createScaledBox(1.2, 1.6, 3.2, 2.2, true), smoothConc, { x: tx - 3.0, y: 0, z: 50.0 }));
    chem.add(makeMesh(createScaledBox(1.2, 1.6, 3.2, 2.2, true), smoothConc, { x: tx + 3.0, y: 0, z: 50.0 }));
    chem.add(makeMesh(createGroundedCylinder(1.65, 1.65, 9.2, 16, 2.8), rust, { x: tx - 4.6, y: 2.8, z: 50.0, rz: -Math.PI / 2 }));
  }

  // Overhead Steam Pipe Rack crossing East Logistics Ring Road (X: 54..84, Z: 22)
  for (const py of [6.4, 7.1]) {
    chem.add(makeMesh(createGroundedCylinder(0.28, 0.28, 30.0, 12, 3.0), galv, { x: 54.0, y: py, z: 22.0, rz: -Math.PI / 2 }));
  }
  chem.add(makeMesh(createScaledBox(0.35, 7.4, 2.2, 2.2, true), charcoal, { x: 64.0, y: 0, z: 22.0 }));
  chem.add(makeMesh(createScaledBox(0.35, 7.4, 2.2, 2.2, true), charcoal, { x: 76.0, y: 0, z: 22.0 }));

  group.add(chem);

  // ------------------------------------------------------------------
  // 3. SE 8-STORY SOVIET PANEL DORMITORY & CANTEEN ("ОБЩЕЖИТИЕ / СТОЛОВАЯ")
  // X: 78..138, Z: 68..110 (Height 26m!)
  // ------------------------------------------------------------------
  const dorm = new THREE.Group();
  dorm.name = 'se_dormitory_block';
  // Main 8-Story Panel Block (X: 98..136, Z: 70..92 -> 38x22x26m)
  const dW = 38.0;
  const dD = 22.0;
  const dH = 26.2;
  const dcx = 117.0;
  const dcz = 81.0;

  dorm.add(makeMesh(createScaledBox(dW + 0.6, 2.2, dD + 0.6, 4.4, true), mossy, { x: dcx, y: -0.2, z: dcz }));
  dorm.add(makeMesh(createScaledBox(dW, dH - 2.0, dD, 5.2, true), precast, { x: dcx, y: 2.0, z: dcz }));
  dorm.add(makeMesh(createScaledBox(dW + 0.8, 0.5, dD + 0.8, 4.0, true), slateMetal, { x: dcx, y: dH, z: dcz }));
  dorm.add(makeMesh(createScaledBox(8.0, 2.8, 7.0, 3.0, true), cinder, { x: dcx, y: dH + 0.4, z: dcz }));

  // Instanced Recessed Windows & Balconies across 8 stories
  const dWinGeo = createScaledBox(1.8, 1.5, 0.16, 1.6, true);
  const dBalcGeo = createScaledBox(3.4, 1.05, 1.15, 2.4, true);
  const dWinInst = new THREE.InstancedMesh(dWinGeo, deadGlass, 128);
  const dBalcInst = new THREE.InstancedMesh(dBalcGeo, plasterCream, 32);
  dBalcInst.castShadow = true;
  dBalcInst.receiveShadow = true;

  let wIdx = 0;
  let bIdx = 0;
  for (let floor = 0; floor < 8; floor++) {
    const wy = 3.2 + floor * 2.95;
    for (let col = 0; col < 8; col++) {
      const wx = 100.5 + col * 4.7;
      dummy.position.set(wx, wy, dcz + dD * 0.5 + 0.04);
      dummy.rotation.set(0, 0, 0);
      dummy.updateMatrix();
      dWinInst.setMatrixAt(wIdx++, dummy.matrix);

      dummy.position.set(wx, wy, dcz - dD * 0.5 - 0.04);
      dummy.updateMatrix();
      dWinInst.setMatrixAt(wIdx++, dummy.matrix);
    }
    if (floor > 0 && floor < 7) {
      for (const bx of [104.0, 114.0, 124.0, 132.0]) {
        if (bIdx < 32) {
          dummy.position.set(bx, wy - 0.55, dcz - dD * 0.5 - 0.55);
          dummy.updateMatrix();
          dBalcInst.setMatrixAt(bIdx++, dummy.matrix);
        }
      }
    }
  }
  dWinInst.instanceMatrix.needsUpdate = true;
  dBalcInst.instanceMatrix.needsUpdate = true;
  dBalcInst.computeBoundingSphere();
  dorm.add(dWinInst, dBalcInst);

  // Adjacent 2-Story Canteen ("СТОЛОВАЯ") at X: 78..98, Z: 74..106
  dorm.add(makeMesh(createScaledBox(20.0, 7.6, 30.0, 4.2, true), plasterOlive, { x: 88.0, y: 0, z: 90.0 }));
  dorm.add(makeMesh(createScaledBox(20.8, 0.35, 30.8, 3.4, true), slateMetal, { x: 88.0, y: 7.6, z: 90.0 }));
  dorm.add(makeMesh(createScaledBox(0.25, 2.8, 18.0, 2.4, true), deadGlass, { x: 78.0, y: 2.2, z: 90.0 }));
  // Boarded canteen front entrance
  dorm.add(makeMesh(createScaledBox(0.12, 0.25, 6.4, 1.8, true), planks, { x: 77.8, y: 1.6, z: 90.0, rx: 0.06 }));
  dorm.add(makeMesh(createScaledBox(0.12, 0.25, 6.4, 1.8, true), osb, { x: 77.8, y: 2.4, z: 90.0, rx: -0.05 }));

  const canteenSign = signage.createSignMaterial('СТОЛОВАЯ №2', 'PLANT CANTEEN & DORMITORY · CLOSED', {
    bg: '#24292e',
    fg: '#ebe3d4',
    accent: '#a23828',
    emblem: 'none',
  });
  const cFace = new THREE.Mesh(new THREE.PlaneGeometry(6.5, 1.25), canteenSign);
  cFace.position.set(77.8, 6.2, 90.0);
  cFace.rotation.y = -Math.PI / 2;
  dorm.add(cFace);
  group.add(dorm);

  // ------------------------------------------------------------------
  // 4. SOUTH WEIGHBRIDGE & CUSTOMS WAREHOUSES ("ВЕСОВАЯ №1", X: -56..-14, Z: 70..108)
  // ------------------------------------------------------------------
  const weigh = new THREE.Group();
  weigh.name = 'south_weighbridge_yard';
  // Steel Truck Scale Deck on ground
  weigh.add(makeMesh(createScaledBox(4.2, 0.14, 16.0, 3.0, true), rust, { x: -12.0, y: 0.02, z: 88.0 }));
  weigh.add(makeMesh(createScaledBox(4.6, 0.22, 0.4, 1.6, true), hazardMat, { x: -12.0, y: 0.04, z: 80.0 }));
  weigh.add(makeMesh(createScaledBox(4.6, 0.22, 0.4, 1.6, true), hazardMat, { x: -12.0, y: 0.04, z: 96.0 }));
  // Brick Weigh-Master Shed
  weigh.add(makeMesh(createScaledBox(7.2, 4.0, 6.4, 3.0, true), brickRed, { x: -18.5, y: 0, z: 88.0 }));
  weigh.add(makeMesh(createScaledBox(7.8, 0.28, 7.0, 2.8, true), slateMetal, { x: -18.5, y: 4.0, z: 88.0 }));
  // Twin Precast Customs Warehouses
  weigh.add(makeMesh(createScaledBox(28.0, 9.2, 18.0, 4.4, true), precast, { x: -40.0, y: 0, z: 81.0 }));
  weigh.add(makeMesh(createScaledBox(28.8, 0.35, 18.8, 3.6, true), corrugated, { x: -40.0, y: 9.2, z: 81.0 }));
  weigh.add(makeMesh(createScaledBox(26.0, 7.6, 14.0, 4.0, true), plasterTeal, { x: -40.0, y: 0, z: 102.0 }));
  weigh.add(makeMesh(createScaledBox(26.8, 0.3, 14.8, 3.4, true), slateMetal, { x: -40.0, y: 7.6, z: 102.0 }));
  group.add(weigh);

  // ------------------------------------------------------------------
  // 5. SE ABANDONED PRECAST CONCRETE PLANT & UNFINISHED TOWER ("ЖБИ-02", X: 18..62, Z: 72..110)
  // ------------------------------------------------------------------
  const jbi = new THREE.Group();
  jbi.name = 'se_concrete_plant_jbi02';
  // Concrete mixing batch building + 3 aggregate hoppers
  jbi.add(makeMesh(createScaledBox(18.0, 14.5, 14.0, 4.0, true), mossy, { x: 28.0, y: 0, z: 82.0 }));
  jbi.add(makeMesh(createScaledBox(18.6, 0.38, 14.6, 3.2, true), corrugated, { x: 28.0, y: 14.5, z: 82.0 }));
  for (const hx of [22.0, 28.0, 34.0]) {
    jbi.add(makeMesh(createGroundedCylinder(2.4, 2.4, 8.0, 14, 2.6), rust, { x: hx, y: 10.0, z: 92.0 }));
    jbi.add(makeMesh(createGroundedCylinder(0.6, 2.4, 3.2, 14, 2.0), charcoal, { x: hx, y: 6.8, z: 92.0 }));
  }

  // Unfinished 4-Story Reinforced Concrete Skeleton Frame (exposed columns & slabs!)
  for (const cx of [44.0, 52.0, 60.0]) {
    for (const cz of [78.0, 86.0, 94.0, 102.0]) {
      jbi.add(makeMesh(createScaledBox(0.55, 15.2, 0.55, 2.4, true), precast, { x: cx, y: 0, z: cz }));
    }
  }
  for (const fy of [3.8, 7.6, 11.4, 15.0]) {
    jbi.add(makeMesh(createScaledBox(17.5, 0.32, 25.5, 4.4, true), smoothConc, { x: 52.0, y: fy, z: 90.0 }));
  }

  // Frozen 30m Rusted Construction Tower Crane towering above the unfinished frame!
  const cranePaint = new THREE.MeshStandardMaterial({ color: 0xa67428, roughness: 0.7, metalness: 0.42 });
  jbi.add(makeMesh(createScaledBox(4.2, 0.9, 4.2, 2.6, true), smoothConc, { x: 40.0, y: 0, z: 98.0 }));
  jbi.add(makeMesh(createScaledBox(1.5, 29.0, 1.5, 2.8, true), cranePaint, { x: 40.0, y: 0.8, z: 98.0 }));
  // Horizontal jib boom + counter-jib + concrete counterweight
  jbi.add(makeMesh(createScaledBox(34.0, 1.35, 1.35, 3.0, true), cranePaint, { x: 48.0, y: 28.5, z: 98.0, ry: -0.38 }));
  jbi.add(makeMesh(createScaledBox(3.4, 2.2, 2.2, 2.2, true), precast, { x: 34.5, y: 27.6, z: 100.2, ry: -0.38 }));
  jbi.add(makeMesh(createScaledBox(1.6, 1.9, 1.6, 1.8, true), rust, { x: 41.2, y: 26.8, z: 97.4, ry: -0.38 }));
  // Hanging idle hook cable
  jbi.add(makeMesh(createGroundedCylinder(0.03, 0.03, 10.5, 6, 1.0), galv, { x: 55.5, y: 18.0, z: 91.8 }));
  jbi.add(makeMesh(createScaledBox(0.6, 0.6, 0.4, 1.2, true), hazardMat, { x: 55.5, y: 17.5, z: 91.8 }));

  group.add(jbi);

  return group;
}
