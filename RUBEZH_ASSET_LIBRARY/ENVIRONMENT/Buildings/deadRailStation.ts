import * as THREE from 'three';
import { MaterialLibrary } from '../../../CORE/ASSET_MANAGER/materialRegistry';
import { ProceduralSignage } from '../../../CORE/ASSET_MANAGER/proceduralAssets';
import { createGroundedCylinder, createScaledBox, makeMesh } from '../../../CORE/ASSET_MANAGER/geometryUtils';

/**
 * NORTH DEAD RAILWAY STATION ("Ж/Д СТАНЦИЯ РУБЕЖ-ТОВАРНАЯ · НЕ РАБОТАЕТ"),
 * Stalled Diesel Shunter Locomotive + Tankers + Derelict Boxcars on Z=-102 & Z=-108,
 * 70m Freight Terminal Г-1 (35,700 m3), and 6 Towering 32m Grain/Cement Elevator Silos.
 */
export function buildDeadRailStation(mats: MaterialLibrary, signage: ProceduralSignage): THREE.Group {
  const group = new THREE.Group();
  group.name = 'dead_rail_station_sector';

  const brickRed = mats.get('brick_red_weathered');
  const brickDark = mats.get('brick_dark_sooty');
  const precast = mats.get('concrete_precast_panel');
  const smoothConc = mats.get('concrete_slab_smooth');
  const mossyConc = mats.get('concrete_dark_mossy');
  const plasterTeal = mats.get('concrete_peeling_teal');
  const plasterBeige = mats.get('concrete_peeling_beige');
  const corrugated = mats.get('metal_corrugated');
  const riveted = mats.get('metal_riveted_bluegrey');
  const charcoal = mats.get('metal_charcoal_matte');
  const rust = mats.get('metal_rust_heavy');
  const galv = mats.get('metal_galvanized');
  const olive = mats.get('metal_olive_painted');
  const slateMetal = mats.get('metal_slate_matte');
  const grating = mats.get('metal_grating');
  const planks = mats.get('wood_planks_light');
  const osb = mats.get('wood_osb_chipboard');
  const darkTimber = mats.get('wood_dark_charred');
  const hazardMat = signage.createHazardStripeMaterial(4, true);

  const deadGlass = new THREE.MeshStandardMaterial({ color: 0x1e262b, roughness: 0.35, metalness: 0.45 });

  // ------------------------------------------------------------------
  // 1. DERELICT BRICK STATION HOUSE & SIGNAL TOWER (X: -24..+12, Z: -96..-82)
  // ------------------------------------------------------------------
  const st = new THREE.Group();
  st.name = 'dead_station_building';
  const sx = -6.0;
  const sz = -89.0;
  const sW = 36.0;
  const sD = 14.0;

  // Raised concrete platform bordering Track 1 (Z = -102)
  st.add(makeMesh(createScaledBox(68.0, 0.95, 5.2, 4.6, true), mossyConc, { x: sx, y: -0.05, z: -98.2 }));
  st.add(makeMesh(createScaledBox(68.2, 0.16, 5.35, 4.0, true), smoothConc, { x: sx, y: 0.88, z: -98.2 }));

  // Station plinth + 2-story weathered brick & peeling plaster main mass
  st.add(makeMesh(createScaledBox(sW + 0.5, 1.4, sD + 0.5, 4.2, true), mossyConc, { x: sx, y: -0.1, z: sz }));
  st.add(makeMesh(createScaledBox(sW, 6.8, sD, 3.4, true), brickRed, { x: sx, y: 1.2, z: sz }));
  st.add(makeMesh(createScaledBox(sW + 0.45, 0.65, sD + 0.45, 3.6, true), plasterBeige, { x: sx, y: 7.9, z: sz }));
  st.add(makeMesh(createScaledBox(sW + 0.85, 0.35, sD + 0.85, 3.2, true), slateMetal, { x: sx, y: 8.5, z: sz }));

  // East 13m Signal Control Tower overlooking the dead rail yard
  const twX = sx + 14.2;
  st.add(makeMesh(createScaledBox(7.2, 12.8, 7.2, 3.2, true), brickDark, { x: twX, y: 0, z: sz }));
  st.add(makeMesh(createScaledBox(7.6, 2.2, 7.6, 2.8, true), deadGlass, { x: twX, y: 10.6, z: sz }));
  st.add(makeMesh(createScaledBox(8.2, 0.35, 8.2, 3.0, true), slateMetal, { x: twX, y: 12.8, z: sz }));
  // Rusted radio mast on tower
  st.add(makeMesh(createGroundedCylinder(0.08, 0.14, 5.2, 8, 1.6), rust, { x: twX, y: 13.1, z: sz }));

  // Platform rusted canopy & stanchions
  st.add(makeMesh(createScaledBox(42.0, 0.22, 4.4, 3.0, true), corrugated, { x: sx - 2.0, y: 4.5, z: -97.6, rx: -0.07 }));
  for (let px = sx - 20.0; px <= sx + 16.0; px += 6.0) {
    st.add(makeMesh(createScaledBox(0.24, 3.8, 0.24, 2.0, true), rust, { x: px, y: 0.9, z: -98.8 }));
  }

  // Boarded-up ground windows & dark upper windows along North & South station facades
  for (let wx = sx - 14.0; wx <= sx + 8.0; wx += 4.5) {
    for (const wz of [sz - sD * 0.5 - 0.05, sz + sD * 0.5 + 0.05]) {
      st.add(makeMesh(createScaledBox(2.2, 1.85, 0.16, 2.0, true), deadGlass, { x: wx, y: 2.0, z: wz }));
      st.add(makeMesh(createScaledBox(2.2, 1.85, 0.16, 2.0, true), deadGlass, { x: wx, y: 5.0, z: wz }));
      // Nailed wooden planks across ground-floor windows
      st.add(makeMesh(createScaledBox(2.45, 0.24, 0.09, 1.6, true), planks, { x: wx, y: 2.45, z: wz + (wz < sz ? -0.1 : 0.1), rz: 0.08 }));
      st.add(makeMesh(createScaledBox(2.35, 0.24, 0.09, 1.6, true), osb, { x: wx, y: 3.05, z: wz + (wz < sz ? -0.1 : 0.1), rz: -0.07 }));
    }
  }

  // Abandoned wooden platform benches (one tilted/broken)
  for (const [bx, tilt] of [
    [-16.0, 0],
    [-4.0, 0.14],
    [6.0, 0],
  ]) {
    st.add(makeMesh(createScaledBox(2.6, 0.12, 0.65, 1.8, true), planks, { x: bx, y: 1.48, z: -96.8, rz: tilt }));
    st.add(makeMesh(createScaledBox(0.14, 0.45, 0.55, 1.2, true), charcoal, { x: bx - 1.0, y: 1.04, z: -96.8 }));
    st.add(makeMesh(createScaledBox(0.14, 0.45, 0.55, 1.2, true), charcoal, { x: bx + 1.0, y: 1.04, z: -96.8 }));
  }

  // Closed Station Signboard ("СТАНЦИЯ РУБЕЖ · НЕ РАБОТАЕТ")
  const stSign = signage.createSignMaterial('СТАНЦИЯ РУБЕЖ', 'CLOSED · RAIL TRAFFIC SUSPENDED', {
    bg: '#23282c',
    fg: '#ddd6c7',
    accent: '#a23828',
    emblem: 'none',
  });
  const stFace = new THREE.Mesh(new THREE.PlaneGeometry(8.8, 1.5), stSign);
  stFace.position.set(sx - 3.0, 6.2, sz - sD * 0.5 - 0.18);
  stFace.rotation.y = Math.PI;
  st.add(stFace);
  const stFaceSouth = new THREE.Mesh(new THREE.PlaneGeometry(8.8, 1.5), stSign);
  stFaceSouth.position.set(sx - 3.0, 6.2, sz + sD * 0.5 + 0.18);
  st.add(stFaceSouth);

  // Dead Unlit Railway Signal Gantry spanning Track 1 & Track 2 at X = 14.5
  st.add(makeMesh(createScaledBox(0.38, 8.6, 0.38, 2.2, true), rust, { x: 14.5, y: 0, z: -98.8 }));
  st.add(makeMesh(createScaledBox(0.38, 8.6, 0.38, 2.2, true), rust, { x: 14.5, y: 0, z: -111.4 }));
  st.add(makeMesh(createScaledBox(0.42, 0.55, 13.4, 2.4, true), charcoal, { x: 14.5, y: 8.2, z: -105.1 }));
  for (const szSig of [-102.0, -108.0]) {
    st.add(makeMesh(createScaledBox(0.36, 1.35, 0.45, 1.4, true), charcoal, { x: 14.2, y: 6.7, z: szSig }));
  }

  group.add(st);

  // ------------------------------------------------------------------
  // 2. STALLED DERELICT DIESEL SHUNTER LOCOMOTIVE & TANKERS (Z = -102)
  // ------------------------------------------------------------------
  const buildShunterLoco = (lx: number, lz: number) => {
    const loco = new THREE.Group();
    loco.name = 'abandoned_diesel_locomotive';
    loco.position.set(lx, 0.48, lz);
    const L = 14.8;
    const W = 3.05;
    const locoRustGreen = new THREE.MeshStandardMaterial({ color: 0x3b4d42, roughness: 0.78, metalness: 0.32 });

    // Heavy frame + yellow/black hazard buffer skirts + couplers
    loco.add(makeMesh(createScaledBox(L + 0.8, 0.44, W, 2.6, true), charcoal, { y: 0.86 }));
    loco.add(makeMesh(createScaledBox(0.28, 0.65, W, 1.8, true), hazardMat, { x: -L * 0.5 - 0.3, y: 0.55 }));
    loco.add(makeMesh(createScaledBox(0.28, 0.65, W, 1.8, true), hazardMat, { x: L * 0.5 + 0.3, y: 0.55 }));
    // Twin 3-axle rail bogies
    for (const bx of [-4.6, 4.6]) {
      loco.add(makeMesh(createScaledBox(3.4, 0.42, 2.25, 2.0, true), rust, { x: bx, y: 0.3 }));
      for (const ax of [-1.15, 0, 1.15]) {
        loco.add(makeMesh(createGroundedCylinder(0.45, 0.45, 1.95, 14, 1.2), charcoal, { x: bx + ax, y: 0.45, z: -0.97, rx: Math.PI / 2 }));
      }
    }
    // Long louvered engine hood + radiator grilles + dead exhaust stack
    loco.add(makeMesh(createScaledBox(9.6, 2.15, 2.1, 2.8, true), locoRustGreen, { x: -2.0, y: 1.3 }));
    for (let rx = -5.8; rx <= 1.8; rx += 1.2) {
      loco.add(makeMesh(createScaledBox(0.75, 1.45, 2.16, 1.8, true), rust, { x: rx, y: 1.65 }));
    }
    loco.add(makeMesh(createGroundedCylinder(0.2, 0.24, 0.65, 10, 1.2), charcoal, { x: -3.2, y: 3.45 }));
    // Raised Operator Cab on East end with dark/dead windows & walkways
    loco.add(makeMesh(createScaledBox(3.4, 2.85, 2.95, 2.6, true), locoRustGreen, { x: 4.5, y: 1.3 }));
    loco.add(makeMesh(createScaledBox(3.5, 0.85, 2.65, 2.0, true), deadGlass, { x: 4.5, y: 3.0 }));
    loco.add(makeMesh(createScaledBox(3.6, 0.22, 3.1, 2.2, true), slateMetal, { x: 4.5, y: 4.15 }));
    // Side handrail posts along hood walkways
    for (let hx = -6.8; hx <= 2.4; hx += 1.8) {
      loco.add(makeMesh(createScaledBox(0.05, 0.95, 0.05, 1.0, true), rust, { x: hx, y: 1.3, z: -1.42 }));
      loco.add(makeMesh(createScaledBox(0.05, 0.95, 0.05, 1.0, true), rust, { x: hx, y: 1.3, z: 1.42 }));
    }
    group.add(loco);
  };
  buildShunterLoco(-20.0, -102.0);

  const buildTankCar = (tx: number, tz: number) => {
    const tc = new THREE.Group();
    tc.position.set(tx, 0.48, tz);
    tc.add(makeMesh(createScaledBox(12.8, 0.3, 2.7, 2.4, true), charcoal, { y: 0.72 }));
    for (const bx of [-4.2, 4.2]) {
      tc.add(makeMesh(createScaledBox(2.4, 0.35, 2.2, 2.0, true), rust, { x: bx, y: 0.28 }));
      for (const ax of [-0.78, 0.78]) {
        tc.add(makeMesh(createGroundedCylinder(0.42, 0.42, 1.95, 14, 1.2), charcoal, { x: bx + ax, y: 0.42, z: -0.97, rx: Math.PI / 2 }));
      }
    }
    tc.add(makeMesh(createGroundedCylinder(1.42, 1.42, 11.4, 18, 3.0), rust, { x: -5.7, y: 2.38, rz: -Math.PI / 2 }));
    tc.add(makeMesh(createGroundedCylinder(0.48, 0.48, 0.55, 12, 1.4), charcoal, { y: 3.72 }));
    group.add(tc);
  };
  buildTankCar(-35.0, -102.0);
  buildTankCar(-48.8, -102.0);

  // Derelict boxcar string on Track 2 (Z = -108)
  const boxRustMat = new THREE.MeshStandardMaterial({ color: 0x67392e, roughness: 0.85, metalness: 0.25 });
  for (const [bx, mat] of [
    [16.0, boxRustMat],
    [30.5, olive],
    [45.0, boxRustMat],
    [59.5, riveted],
  ] as const) {
    const bc = new THREE.Group();
    bc.position.set(bx, 0.48, -108.0);
    bc.add(makeMesh(createScaledBox(13.2, 0.3, 2.85, 2.4, true), charcoal, { y: 0.72 }));
    for (const bogX of [-4.4, 4.4]) {
      bc.add(makeMesh(createScaledBox(2.4, 0.34, 2.2, 2.0, true), rust, { x: bogX, y: 0.28 }));
      for (const ax of [-0.78, 0.78]) {
        bc.add(makeMesh(createGroundedCylinder(0.42, 0.42, 1.95, 12, 1.2), charcoal, { x: bogX + ax, y: 0.42, z: -0.97, rx: Math.PI / 2 }));
      }
    }
    bc.add(makeMesh(createScaledBox(12.6, 3.1, 2.85, 2.8, true), mat, { y: 1.02 }));
    bc.add(makeMesh(createScaledBox(12.8, 0.22, 2.95, 2.4, true), galv, { y: 4.12 }));
    group.add(bc);
  }

  // ------------------------------------------------------------------
  // 3. MASSIVE NORTH FREIGHT TERMINAL Г-1 (X: 76..126, Z: -97..-80) + FREIGHT SHED Г-0 (X: 34..64, Z: -70..-57)
  // Cleanly respects both north_station_avenue (Z=-74) and east_logistics_ring (X=+70)!
  // ------------------------------------------------------------------
  const term = new THREE.Group();
  term.name = 'north_freight_terminal_g1';
  const tx0 = 76.0;
  const tx1 = 126.0;
  const tz0 = -97.0;
  const tz1 = -80.0;
  const tW = tx1 - tx0;
  const tD = tz1 - tz0;
  const tH = 14.8;
  const tcx = (tx0 + tx1) * 0.5;
  const tcz = (tz0 + tz1) * 0.5;

  term.add(makeMesh(createScaledBox(tW + 0.6, 3.4, tD + 0.6, 5.4, true), precast, { x: tcx, y: -0.2, z: tcz }));
  term.add(makeMesh(createScaledBox(tW, tH - 3.2, tD, 4.2, true), corrugated, { x: tcx, y: 3.2, z: tcz }));
  term.add(makeMesh(createScaledBox(tW + 1.2, 0.45, tD + 1.2, 4.2, true), slateMetal, { x: tcx, y: tH, z: tcz }));

  // Elevated Clerestory Roof Monitors & Exterior Pilasters (Instanced)
  for (let i = 0; i < 4; i++) {
    const rx = tx0 + 6.5 + i * 12.2;
    term.add(makeMesh(createScaledBox(7.8, 2.1, tD - 2.4, 3.4, true), corrugated, { x: rx, y: tH + 0.4, z: tcz }));
    term.add(makeMesh(createScaledBox(8.2, 0.25, tD - 2.0, 3.0, true), slateMetal, { x: rx, y: tH + 2.5, z: tcz }));
  }
  const pilGeo = createScaledBox(0.85, tH + 0.4, 0.65, 3.4, true);
  const pilInst = new THREE.InstancedMesh(pilGeo, precast, 12);
  pilInst.castShadow = true;
  pilInst.receiveShadow = true;
  const d = new THREE.Object3D();
  for (let i = 0; i < 6; i++) {
    const px = tx0 + 4.5 + i * 8.2;
    d.position.set(px, 0, tz0 - 0.15);
    d.updateMatrix();
    pilInst.setMatrixAt(i, d.matrix);
    d.position.set(px, 0, tz1 + 0.15);
    d.updateMatrix();
    pilInst.setMatrixAt(i + 6, d.matrix);
  }
  pilInst.instanceMatrix.needsUpdate = true;
  pilInst.computeBoundingSphere();
  term.add(pilInst);

  // Freight Roll-Up Doors along South facade facing north_station_avenue
  for (const dx of [84.0, 96.0, 108.0, 118.0]) {
    term.add(makeMesh(createScaledBox(5.0, 4.8, 0.45, 2.4, true), charcoal, { x: dx, y: 0.05, z: tz1 + 0.2 }));
    term.add(makeMesh(createScaledBox(4.4, 4.2, 0.25, 2.4, true), dx === 96.0 ? darkTimber : riveted, { x: dx, y: 0.1, z: tz1 + 0.34 }));
    term.add(makeMesh(createScaledBox(5.4, 0.4, 0.55, 2.0, true), hazardMat, { x: dx, y: 4.6, z: tz1 + 0.25 }));
  }
  for (let wx = tx0 + 6; wx <= tx1 - 6; wx += 9) {
    term.add(makeMesh(createScaledBox(5.4, 2.2, 0.25, 2.0, true), deadGlass, { x: wx, y: 9.8, z: tz1 + 0.24 }));
    term.add(makeMesh(createScaledBox(5.4, 2.2, 0.25, 2.0, true), deadGlass, { x: wx, y: 9.8, z: tz0 - 0.24 }));
  }

  // Secondary Freight Sheds Г-0 & Г-2 South of north_station_avenue (Z: -69..-57)
  for (const [fx, fz, fw, fd, fh, fmat] of [
    [49.0, -63.0, 30.0, 12.0, 9.6, brickRed],
    [102.0, -63.0, 52.0, 12.0, 11.2, plasterTeal],
  ] as const) {
    term.add(makeMesh(createScaledBox(fw, fh, fd, 4.2, true), fmat, { x: fx, y: 0, z: fz }));
    term.add(makeMesh(createScaledBox(fw + 0.8, 0.35, fd + 0.8, 3.4, true), slateMetal, { x: fx, y: fh, z: fz }));
  }

  const termSign = signage.createSignMaterial('ТЕРМИНАЛ Г-1', 'NORTH RAIL FREIGHT · CLOSED', {
    bg: '#23282c',
    fg: '#e6dfd0',
    accent: '#a23828',
    emblem: 'hex',
  });
  const termFace = new THREE.Mesh(new THREE.PlaneGeometry(10.5, 1.9), termSign);
  termFace.position.set(tcx, 13.2, tz1 + 0.42);
  term.add(termFace);
  group.add(term);

  // ------------------------------------------------------------------
  // 4. 6 TOWERING 32M CONCRETE GRAIN/CEMENT ELEVATOR SILOS (X: 130..154, Z: -96..-80)
  // ------------------------------------------------------------------
  const siloGroup = new THREE.Group();
  siloGroup.name = 'north_elevator_silos';
  for (const sxPos of [134.0, 143.0, 152.0]) {
    for (const szPos of [-93.0, -83.5]) {
      siloGroup.add(makeMesh(createGroundedCylinder(4.1, 4.3, 26.5, 16, 4.0), precast, { x: sxPos, y: -0.2, z: szPos }));
      siloGroup.add(makeMesh(createGroundedCylinder(4.35, 4.35, 0.45, 16, 2.4), mossyConc, { x: sxPos, y: 25.8, z: szPos }));
    }
  }
  siloGroup.add(makeMesh(createScaledBox(27.0, 4.8, 17.0, 4.2, true), corrugated, { x: 143.0, y: 26.2, z: -88.2 }));
  siloGroup.add(makeMesh(createScaledBox(8.6, 6.2, 8.6, 3.2, true), plasterTeal, { x: 134.0, y: 26.4, z: -88.2 }));
  siloGroup.add(makeMesh(createScaledBox(9.2, 0.4, 9.2, 2.8, true), slateMetal, { x: 134.0, y: 32.5, z: -88.2 }));
  siloGroup.add(makeMesh(createScaledBox(18.0, 2.4, 2.8, 2.8, true), rust, { x: 122.0, y: 20.5, z: -88.0, rz: 0.46 }));

  group.add(siloGroup);

  return group;
}
