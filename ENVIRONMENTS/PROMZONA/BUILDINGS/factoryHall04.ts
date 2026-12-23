import * as THREE from 'three';
import { MaterialLibrary } from '../../../CORE/ASSET_MANAGER/materialRegistry';
import { ProceduralSignage } from '../../../CORE/ASSET_MANAGER/proceduralAssets';
import { createGroundedCylinder, createScaledBox, makeMesh } from '../../../CORE/ASSET_MANAGER/geometryUtils';

export interface FactoryHandle {
  group: THREE.Group;
  smokestackTip: THREE.Vector3;
  beaconMat: THREE.MeshStandardMaterial;
}

/**
 * Hero Building: FACTORY HALL 04 ("ЦЕХ №4 — ВОЛГА-КОМБИНАТ")
 * Positioned at X: -28.5..-5.5 (23m wide), Z: -26.5..-10.5 (16m deep), Height ~12.4m + sawtooth bays + 29m smokestack.
 * Multi-part architecture: recessed steel multi-pane windows, precast pilasters, concrete plinth,
 * lintels, sills, gutters, downspouts, steel doors, rooftop HVAC, and overhead pipe bridge gantry.
 */
export function buildFactoryHall04(mats: MaterialLibrary, signage: ProceduralSignage): FactoryHandle {
  const group = new THREE.Group();
  group.name = 'factory_hall_04';

  const brickRed = mats.get('brick_red_weathered');
  const brickDark = mats.get('brick_dark_sooty');
  const precast = mats.get('concrete_precast_panel');
  const mossy = mats.get('concrete_dark_mossy');
  const smoothConc = mats.get('concrete_slab_smooth');
  const corrugated = mats.get('metal_corrugated');
  const charcoal = mats.get('metal_charcoal_matte');
  const galv = mats.get('metal_galvanized');
  const rust = mats.get('metal_rust_heavy');
  const slateMetal = mats.get('metal_slate_matte');
  const oliveSteel = mats.get('metal_olive_painted');
  const riveted = mats.get('metal_riveted_bluegrey');

  // Dusty industrial glass (subtle reflection, dark interior backing, zero expensive transmission pass)
  const glassMat = new THREE.MeshStandardMaterial({
    color: 0x26323a,
    roughness: 0.22,
    metalness: 0.65,
    envMapIntensity: 1.35,
  });
  const warmWindowMat = new THREE.MeshStandardMaterial({
    color: 0x1c2429,
    roughness: 0.32,
    metalness: 0.45,
    envMapIntensity: 0.9,
  });

  const cx = -17.0;
  const cz = -18.5;
  const W = 23.0;
  const D = 16.0;
  const H = 11.4;

  // 1. Damp concrete foundation plinth (sinks to -0.20 so zero ground gap)
  group.add(makeMesh(createScaledBox(W + 0.5, 2.35, D + 0.5, 4.4, true), mossy, { x: cx, y: -0.2, z: cz, name: 'hall04_plinth' }));
  // Precast stone coping belt ledge separating plinth from brickwork
  group.add(makeMesh(createScaledBox(W + 0.68, 0.28, D + 0.68, 3.6, true), smoothConc, { x: cx, y: 2.12, z: cz }));

  // 2. Main red weathered clay brick shell
  group.add(makeMesh(createScaledBox(W, H - 2.2, D, 3.2, true), brickRed, { x: cx, y: 2.2, z: cz, name: 'hall04_brick_shell' }));

  // 3. Upper precast frieze cornice & dark slate roof parapet cap
  group.add(makeMesh(createScaledBox(W + 0.55, 0.95, D + 0.55, 5.2, true), precast, { x: cx, y: H - 0.1, z: cz }));
  group.add(makeMesh(createScaledBox(W + 0.85, 0.36, D + 0.85, 3.2, true), slateMetal, { x: cx, y: H + 0.82, z: cz }));

  // 4. Structural precast concrete pilasters along South/North and East/West walls (true architectural relief)
  const pilasterX = [-27.6, -22.3, -17.0, -11.7, -6.4];
  for (const px of pilasterX) {
    // South face
    group.add(makeMesh(createScaledBox(0.95, H + 0.8, 0.55, 4.8, true), precast, { x: px, y: 0.0, z: cz + D * 0.5 + 0.16 }));
    // North face
    group.add(makeMesh(createScaledBox(0.95, H + 0.8, 0.55, 4.8, true), precast, { x: px, y: 0.0, z: cz - D * 0.5 - 0.16 }));
  }
  const pilasterZ = [-25.6, -20.8, -16.2, -11.4];
  for (const pz of pilasterZ) {
    group.add(makeMesh(createScaledBox(0.55, H + 0.8, 0.95, 4.8, true), precast, { x: cx + W * 0.5 + 0.16, y: 0.0, z: pz }));
    group.add(makeMesh(createScaledBox(0.55, H + 0.8, 0.95, 4.8, true), precast, { x: cx - W * 0.5 - 0.16, y: 0.0, z: pz }));
  }

  // 5. Recessed Multi-Pane Industrial Steel Windows (South, East, North facades)
  const buildWindowBay = (x: number, y: number, z: number, width: number, height: number, rotY = 0, lit = false) => {
    const wg = new THREE.Group();
    wg.position.set(x, y, z);
    wg.rotation.y = rotY;

    // Concrete lintel & projecting sloped sill
    wg.add(makeMesh(createScaledBox(width + 0.45, 0.34, 0.36, 3.0, true), smoothConc, { y: height }));
    wg.add(makeMesh(createScaledBox(width + 0.35, 0.22, 0.46, 3.0, true), smoothConc, { y: -0.2, z: 0.06 }));

    // Outer steel frame
    wg.add(makeMesh(createScaledBox(width, 0.12, 0.22, 2.2, true), charcoal, { y: 0 }));
    wg.add(makeMesh(createScaledBox(width, 0.12, 0.22, 2.2, true), charcoal, { y: height - 0.12 }));
    wg.add(makeMesh(createScaledBox(0.12, height, 0.22, 2.2, true), charcoal, { x: -width * 0.5 + 0.06 }));
    wg.add(makeMesh(createScaledBox(0.12, height, 0.22, 2.2, true), charcoal, { x: width * 0.5 - 0.06 }));

    // Glass pane set slightly behind frame
    const pane = new THREE.Mesh(new THREE.PlaneGeometry(width - 0.16, height - 0.16), lit ? warmWindowMat : glassMat);
    pane.position.set(0, height * 0.5, -0.02);
    wg.add(pane);

    // Steel mullions (vertical & horizontal grid)
    const cols = width > 3.2 ? 4 : 3;
    const rows = height > 3.5 ? 4 : 2;
    for (let c = 1; c < cols; c++) {
      const mx = -width * 0.5 + (width / cols) * c;
      wg.add(makeMesh(createScaledBox(0.07, height - 0.12, 0.12, 2.0, true), charcoal, { x: mx, y: 0.06, z: 0.02 }));
    }
    for (let r = 1; r < rows; r++) {
      const my = (height / rows) * r;
      wg.add(makeMesh(createScaledBox(width - 0.12, 0.07, 0.12, 2.0, true), charcoal, { y: my - 0.035, z: 0.02 }));
    }

    group.add(wg);
  };

  // South windows (facing central yard)
  const bayXs = [-24.95, -19.65, -14.35, -9.05];
  bayXs.forEach((bx, i) => {
    buildWindowBay(bx, 5.2, cz + D * 0.5 + 0.08, 3.6, 4.4, 0, i === 2);
    if (i < 2) {
      // Lower workshop windows with diagonal wooden plank barricades
      buildWindowBay(bx, 2.55, cz + D * 0.5 + 0.08, 3.1, 1.9, 0, false);
      group.add(makeMesh(createScaledBox(3.15, 0.22, 0.09, 1.8, true), mats.get('wood_planks_light'), { x: bx, y: 3.1, z: cz + D * 0.5 + 0.24, rz: 0.08 }));
      group.add(makeMesh(createScaledBox(3.05, 0.22, 0.09, 1.8, true), mats.get('wood_osb_chipboard'), { x: bx, y: 3.7, z: cz + D * 0.5 + 0.24, rz: -0.06 }));
    }
  });
  // East windows (facing main road)
  buildWindowBay(cx + W * 0.5 + 0.08, 5.2, -23.2, 3.2, 4.4, Math.PI / 2, true);
  buildWindowBay(cx + W * 0.5 + 0.08, 5.2, -18.5, 3.2, 4.4, Math.PI / 2, false);
  buildWindowBay(cx + W * 0.5 + 0.08, 5.2, -13.8, 3.2, 4.4, Math.PI / 2, false);
  // North windows (facing rail spur)
  bayXs.forEach((bx, i) => {
    buildWindowBay(bx, 5.2, cz - D * 0.5 - 0.08, 3.6, 4.4, Math.PI, i === 1);
  });

  // 6. Recessed double steel factory entrance door + concrete stoop & canopy (South-East bay)
  const doorGroup = new THREE.Group();
  doorGroup.position.set(-9.05, 0, cz + D * 0.5 + 0.05);
  // Concrete steps & apron
  doorGroup.add(makeMesh(createScaledBox(4.4, 0.24, 1.8, 3.2, true), smoothConc, { z: 0.9 }));
  // Steel canopy roof on angled struts
  doorGroup.add(makeMesh(createScaledBox(4.6, 0.16, 2.1, 2.8, true), slateMetal, { y: 4.15, z: 1.05, rx: 0.08 }));
  doorGroup.add(makeMesh(createScaledBox(0.11, 1.35, 0.11, 2.0, true), charcoal, { x: -1.9, y: 3.15, z: 0.8, rx: 0.85 }));
  doorGroup.add(makeMesh(createScaledBox(0.11, 1.35, 0.11, 2.0, true), charcoal, { x: 1.9, y: 3.15, z: 0.8, rx: 0.85 }));
  // Recessed steel door frame + twin leaves + push bars
  doorGroup.add(makeMesh(createScaledBox(3.1, 3.55, 0.36, 2.4, true), charcoal, { y: 0.22 }));
  doorGroup.add(makeMesh(createScaledBox(1.42, 3.32, 0.18, 2.4, true), oliveSteel, { x: -0.74, y: 0.24, z: 0.14 }));
  doorGroup.add(makeMesh(createScaledBox(1.42, 3.32, 0.18, 2.4, true), oliveSteel, { x: 0.74, y: 0.24, z: 0.14 }));
  // Kickplates in brushed aluminum
  doorGroup.add(makeMesh(createScaledBox(1.26, 0.42, 0.04, 1.8, true), mats.get('metal_brushed_aluminum'), { x: -0.74, y: 0.3, z: 0.24 }));
  doorGroup.add(makeMesh(createScaledBox(1.26, 0.42, 0.04, 1.8, true), mats.get('metal_brushed_aluminum'), { x: 0.74, y: 0.3, z: 0.24 }));
  // Door handles
  doorGroup.add(makeMesh(createScaledBox(0.08, 0.45, 0.14, 1.0, true), charcoal, { x: -0.18, y: 1.2, z: 0.27 }));
  doorGroup.add(makeMesh(createScaledBox(0.08, 0.45, 0.14, 1.0, true), charcoal, { x: 0.18, y: 1.2, z: 0.27 }));
  // Hazard stripe base threshold
  doorGroup.add(makeMesh(createScaledBox(4.36, 0.22, 0.1, 1.0, true), signage.createHazardStripeMaterial(4, true), { y: 0.02, z: 1.78 }));
  group.add(doorGroup);

  // Small personnel side steel door on South-West bay
  const sideDoor = new THREE.Group();
  sideDoor.position.set(-14.35, 0, cz + D * 0.5 + 0.06);
  sideDoor.add(makeMesh(createScaledBox(1.45, 2.48, 0.28, 2.0, true), charcoal, { y: 0.12 }));
  sideDoor.add(makeMesh(createScaledBox(1.2, 2.28, 0.16, 2.0, true), rust, { y: 0.16, z: 0.1 }));
  sideDoor.add(makeMesh(createScaledBox(1.8, 0.14, 0.95, 2.4, true), slateMetal, { y: 2.75, z: 0.5, rx: 0.1 }));
  group.add(sideDoor);

  // 7. Rainwater downspouts with wall brackets along South facade
  for (const dx of [-27.0, -17.0, -6.9]) {
    const pipe = makeMesh(createGroundedCylinder(0.09, 0.09, H + 0.2, 10, 2.2), galv, {
      x: dx + 0.65,
      y: 0.08,
      z: cz + D * 0.5 + 0.28,
    });
    group.add(pipe);
    // Angled shoe elbow at bottom
    group.add(makeMesh(createScaledBox(0.18, 0.28, 0.42, 1.0, true), galv, { x: dx + 0.65, y: 0.08, z: cz + D * 0.5 + 0.44, rx: 0.55 }));
  }

  // 8. Sawtooth North-Light Roof Bays (iconic industrial factory silhouette!)
  const sawCount = 3;
  const bayWidth = (W - 2.0) / sawCount;
  for (let i = 0; i < sawCount; i++) {
    const bx = cx - W * 0.5 + 1.0 + bayWidth * (i + 0.5);
    const shape = new THREE.Shape();
    shape.moveTo(-bayWidth * 0.5, 0);
    shape.lineTo(bayWidth * 0.5, 0);
    shape.lineTo(-bayWidth * 0.34, 3.1);
    shape.closePath();

    const sawGeo = new THREE.ExtrudeGeometry(shape, { depth: D - 1.4, bevelEnabled: false });
    sawGeo.translate(0, 0, -(D - 1.4) * 0.5);
    sawGeo.computeVertexNormals();
    const sawMesh = makeMesh(sawGeo, corrugated, { x: bx, y: H + 0.8, z: cz });
    group.add(sawMesh);

    // Skylight glass ribbon on the steep face of each sawtooth
    const skyRibbon = makeMesh(createScaledBox(0.16, 2.55, D - 2.2, 3.0, true), glassMat, {
      x: bx - bayWidth * 0.41,
      y: H + 1.0,
      z: cz,
      rz: -0.34,
    });
    group.add(skyRibbon);
  }

  // Rooftop galvanized HVAC ducts & cyclone collector unit
  const hvacBase = makeMesh(createScaledBox(3.4, 1.65, 2.2, 2.6, true), galv, { x: -10.5, y: H + 0.9, z: -23.0 });
  group.add(hvacBase);
  group.add(makeMesh(createGroundedCylinder(0.85, 0.85, 3.1, 14, 2.4), riveted, { x: -14.2, y: H + 0.9, z: -23.8 }));
  group.add(makeMesh(createGroundedCylinder(0.32, 0.85, 1.2, 14, 2.4), rust, { x: -14.2, y: H + 4.0, z: -23.8 }));
  group.add(makeMesh(createScaledBox(0.68, 0.62, 6.2, 2.2, true), galv, { x: -10.5, y: H + 1.25, z: -19.2 }));

  // 9. Iconic 29m Tapered Dark-Brick Smokestack (North-West corner)
  const sx = -27.8;
  const sz = -28.8;
  // Square brick pedestal
  group.add(makeMesh(createScaledBox(4.8, 4.6, 4.8, 3.0, true), brickDark, { x: sx, y: -0.2, z: sz, name: 'smokestack_pedestal' }));
  group.add(makeMesh(createScaledBox(5.2, 0.45, 5.2, 3.2, true), smoothConc, { x: sx, y: 4.35, z: sz }));
  // Tapered main flue
  const flueGeo = createGroundedCylinder(1.12, 2.15, 24.5, 18, 3.2);
  group.add(makeMesh(flueGeo, brickDark, { x: sx, y: 4.6, z: sz, name: 'smokestack_flue' }));
  // Iron reinforcement bands + weathered crown collar
  for (const by of [8.5, 13.5, 18.5, 23.5, 27.2]) {
    const t = (by - 4.6) / 24.5;
    const rad = THREE.MathUtils.lerp(2.15, 1.12, t) + 0.08;
    group.add(makeMesh(createGroundedCylinder(rad, rad, 0.28, 18, 2.0), rust, { x: sx, y: by, z: sz }));
  }
  // White/ochre weathered aviation warning collar near top
  const warnCollar = new THREE.Mesh(
    createGroundedCylinder(1.24, 1.32, 2.1, 18, 2.0),
    new THREE.MeshStandardMaterial({ color: 0xb0533c, roughness: 0.85, metalness: 0.1 })
  );
  warnCollar.position.set(sx, 25.0, sz);
  group.add(warnCollar);

  // Unpowered dead aviation beacon housing on chimney crown
  const beaconMat = new THREE.MeshStandardMaterial({
    color: 0x5c241e,
    emissive: 0x000000,
    emissiveIntensity: 0.0,
    roughness: 0.45,
  });
  group.add(makeMesh(new THREE.SphereGeometry(0.24, 12, 10), beaconMat, { cast: false, receive: false, x: sx + 1.05, y: 29.2, z: sz }));

  // 10. Hero Fictional Signage ("ВОЛГА-КОМБИНАТ / ЦЕХ №4")
  const mainSign = signage.createSignMaterial('ВОЛГА-КОМБИНАТ', 'HALL 04 · MACHINE & FOUNDRY SECTOR', {
    bg: '#262d32',
    fg: '#eae3d4',
    accent: '#c79240',
    emblem: 'hex',
  });
  const signBacking = makeMesh(createScaledBox(9.2, 2.25, 0.24, 2.0, true), charcoal, { x: -17.0, y: 9.85, z: cz + D * 0.5 + 0.5 });
  const signFace = new THREE.Mesh(new THREE.PlaneGeometry(8.9, 1.98), mainSign);
  signFace.position.set(-17.0, 10.97, cz + D * 0.5 + 0.64);
  group.add(signBacking, signFace);

  // Side stencil sign facing main road
  const eastSign = signage.createSignMaterial('ЦЕХ №4', 'VOLGA-KOMBINAT · RESTRICTED ACCESS', {
    bg: '#2b3236',
    fg: '#e4ddd0',
    accent: '#b87638',
    emblem: 'hex',
  });
  const eastFace = new THREE.Mesh(new THREE.PlaneGeometry(6.8, 1.55), eastSign);
  eastFace.position.set(cx + W * 0.5 + 0.44, 10.4, -18.5);
  eastFace.rotation.y = Math.PI / 2;
  group.add(eastFace);

  // 11. Overhead Steel Pipe Bridge Gantry crossing main road from Hall 04 East -> Warehouse B-2 West
  const bridgeGroup = new THREE.Group();
  bridgeGroup.name = 'pipe_bridge_gantry';
  const spanX0 = -5.5;
  const spanX1 = 12.0;
  const spanLen = spanX1 - spanX0;
  const midX = (spanX0 + spanX1) * 0.5;
  const bridgeZ = -17.5;
  const bridgeY = 6.2;

  // Lower & upper steel truss chords
  bridgeGroup.add(makeMesh(createScaledBox(spanLen, 0.22, 0.22, 2.4, true), charcoal, { x: midX, y: bridgeY, z: bridgeZ - 0.85 }));
  bridgeGroup.add(makeMesh(createScaledBox(spanLen, 0.22, 0.22, 2.4, true), charcoal, { x: midX, y: bridgeY, z: bridgeZ + 0.85 }));
  bridgeGroup.add(makeMesh(createScaledBox(spanLen, 0.2, 0.2, 2.4, true), charcoal, { x: midX, y: bridgeY + 1.45, z: bridgeZ - 0.85 }));
  bridgeGroup.add(makeMesh(createScaledBox(spanLen, 0.2, 0.2, 2.4, true), charcoal, { x: midX, y: bridgeY + 1.45, z: bridgeZ + 0.85 }));

  // Vertical posts & diagonal braces
  for (let i = 0; i <= 6; i++) {
    const px = spanX0 + (spanLen / 6) * i;
    bridgeGroup.add(makeMesh(createScaledBox(0.14, 1.5, 0.14, 2.0, true), charcoal, { x: px, y: bridgeY, z: bridgeZ - 0.85 }));
    bridgeGroup.add(makeMesh(createScaledBox(0.14, 1.5, 0.14, 2.0, true), charcoal, { x: px, y: bridgeY, z: bridgeZ + 0.85 }));
    bridgeGroup.add(makeMesh(createScaledBox(0.14, 0.14, 1.85, 2.0, true), charcoal, { x: px, y: bridgeY, z: bridgeZ }));
    if (i < 6) {
      const diagX = px + spanLen / 12;
      bridgeGroup.add(makeMesh(createScaledBox(0.09, 2.85, 0.09, 2.0, false), rust, { x: diagX, y: bridgeY + 0.78, z: bridgeZ + 0.85, rz: 1.09 }));
      bridgeGroup.add(makeMesh(createScaledBox(0.09, 2.85, 0.09, 2.0, false), rust, { x: diagX, y: bridgeY + 0.78, z: bridgeZ - 0.85, rz: -1.09 }));
    }
  }

  // Insulated galvanized steam pipes + rusted bolted flanges running inside the truss
  for (const [pz, rad, mat] of [
    [-0.42, 0.34, galv],
    [0.24, 0.24, rust],
    [0.58, 0.16, oliveSteel],
  ] as const) {
    const pipe = makeMesh(createGroundedCylinder(rad, rad, spanLen + 0.6, 14, 2.8), mat, {
      x: midX - spanLen * 0.5 - 0.3,
      y: bridgeY + 0.58,
      z: bridgeZ + pz,
      rz: -Math.PI / 2,
    });
    bridgeGroup.add(pipe);
  }
  // Support stanchion on road shoulder (clear of road lane)
  bridgeGroup.add(makeMesh(createScaledBox(0.42, bridgeY + 0.15, 0.42, 2.2, true), charcoal, { x: 6.2, y: 0, z: bridgeZ - 0.85 }));
  bridgeGroup.add(makeMesh(createScaledBox(0.42, bridgeY + 0.15, 0.42, 2.2, true), charcoal, { x: 6.2, y: 0, z: bridgeZ + 0.85 }));
  bridgeGroup.add(makeMesh(createScaledBox(0.85, 0.45, 2.6, 2.8, true), smoothConc, { x: 6.2, y: 0, z: bridgeZ }));

  // Overhead sector clearance sign hanging on south face of gantry
  const bridgeSign = signage.createSignMaterial('SECTOR 04 · 4.8M MAX', 'DEPOT B-2 →', {
    bg: '#23282c',
    fg: '#e8e0cf',
    accent: '#c58f3f',
    emblem: 'arrow',
  });
  const bSign = new THREE.Mesh(new THREE.PlaneGeometry(5.2, 1.05), bridgeSign);
  bSign.position.set(midX - 0.5, bridgeY + 0.72, bridgeZ + 0.99);
  bridgeGroup.add(bSign);

  group.add(bridgeGroup);

  // 12. Smokestack Vertical Maintenance Ladder & Safety Cage Rings
  const ladderX = sx + 1.88;
  for (const lz of [sz - 0.24, sz + 0.24]) {
    group.add(makeMesh(createGroundedCylinder(0.032, 0.032, 23.5, 6, 1.0), charcoal, { x: ladderX, y: 4.5, z: lz }));
  }
  for (let ly = 5.0; ly < 27.6; ly += 0.55) {
    const t = (ly - 4.6) / 24.5;
    const radShift = THREE.MathUtils.lerp(0.18, -0.82, t);
    group.add(makeMesh(createScaledBox(0.05, 0.04, 0.52, 1.0, true), rust, { x: ladderX + radShift, y: ly, z: sz }));
    if (ly > 7.5 && Math.round(ly * 2) % 3 === 0) {
      group.add(makeMesh(createGroundedCylinder(0.42, 0.42, 0.06, 12, 1.0), charcoal, { x: ladderX + radShift + 0.36, y: ly, z: sz }));
    }
  }

  // 13. East Exterior Steel Fire-Escape Balcony & Staircase (X = cx + W*0.5 = -5.5)
  const fireGroup = new THREE.Group();
  fireGroup.name = 'hall04_fire_escape';
  const grateMat = mats.get('metal_grating');
  const wallX = cx + W * 0.5 + 0.1;
  // Upper landing at Y = 5.0, Z: -14..-11
  fireGroup.add(makeMesh(createScaledBox(1.65, 0.14, 3.2, 1.2, true), grateMat, { x: wallX + 0.85, y: 5.0, z: -12.6 }));
  fireGroup.add(makeMesh(createScaledBox(0.12, 5.0, 0.12, 1.6, true), charcoal, { x: wallX + 1.6, y: 0, z: -14.1 }));
  fireGroup.add(makeMesh(createScaledBox(0.12, 5.0, 0.12, 1.6, true), charcoal, { x: wallX + 1.6, y: 0, z: -11.1 }));
  // Guardrail around landing
  fireGroup.add(makeMesh(createScaledBox(0.06, 1.05, 3.2, 1.2, true), rust, { x: wallX + 1.64, y: 5.05, z: -12.6 }));
  fireGroup.add(makeMesh(createScaledBox(1.65, 0.06, 0.06, 1.2, true), rust, { x: wallX + 0.85, y: 6.05, z: -14.15 }));
  // Descending steel stair treads South->North from landing down to ground
  for (let s = 0; s < 14; s++) {
    const t = s / 14;
    fireGroup.add(
      makeMesh(createScaledBox(1.1, 0.06, 0.34, 1.0, true), grateMat, {
        x: wallX + 0.65,
        y: 5.0 - t * 4.9,
        z: -14.2 - s * 0.38,
      })
    );
  }
  fireGroup.add(makeMesh(createScaledBox(0.08, 0.18, 7.2, 2.0, false), charcoal, { x: wallX + 1.18, y: 2.5, z: -16.8, rx: 0.75 }));
  group.add(fireGroup);

  // 14. South Wall Steam Manifold with Red Handwheel Valves, Pressure Boxes & Fire Shield Cabinet
  const valveRedMat = new THREE.MeshStandardMaterial({ color: 0xa13426, roughness: 0.45, metalness: 0.45 });
  const manZ = cz + D * 0.5 + 0.32;
  group.add(makeMesh(createGroundedCylinder(0.14, 0.14, 4.8, 12, 2.0), galv, { x: -24.5, y: 1.55, z: manZ, rz: -Math.PI / 2 }));
  group.add(makeMesh(createGroundedCylinder(0.11, 0.11, 4.8, 12, 2.0), rust, { x: -24.5, y: 1.98, z: manZ, rz: -Math.PI / 2 }));
  for (const vx of [-23.4, -21.8, -20.5]) {
    group.add(makeMesh(createGroundedCylinder(0.18, 0.18, 0.06, 12, 1.0), valveRedMat, { x: vx, y: 1.55, z: manZ + 0.24, rx: Math.PI / 2 }));
    group.add(makeMesh(createGroundedCylinder(0.08, 0.08, 0.22, 10, 1.0), charcoal, { x: vx, y: 1.55, z: manZ + 0.1, rx: Math.PI / 2 }));
  }
  // Wall-mounted red industrial fire-hose cabinet beside main entrance door
  group.add(makeMesh(createScaledBox(0.85, 1.05, 0.26, 1.4, true), valveRedMat, { x: -12.0, y: 1.1, z: cz + D * 0.5 + 0.18 }));
  group.add(makeMesh(createScaledBox(0.24, 0.36, 0.05, 1.0, true), glassMat, { x: -12.0, y: 1.55, z: cz + D * 0.5 + 0.32 }));

  // Wall-mounted industrial floodlight housings along South & East cornices
  for (const fx of [-24.95, -19.65, -14.35, -9.05]) {
    group.add(makeMesh(createScaledBox(0.48, 0.26, 0.36, 1.2, true), charcoal, { x: fx, y: 9.8, z: cz + D * 0.5 + 0.32, rx: 0.35 }));
  }

  return {
    group,
    smokestackTip: new THREE.Vector3(sx, 29.4, sz),
    beaconMat,
  };
}
