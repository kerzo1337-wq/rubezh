import * as THREE from 'three';
import { MaterialLibrary } from '../../../CORE/ASSET_MANAGER/materialRegistry';
import { ProceduralSignage } from '../../../CORE/ASSET_MANAGER/proceduralAssets';
import { createGroundedCylinder, createScaledBox, makeMesh } from '../../../CORE/ASSET_MANAGER/geometryUtils';
import { LightingSystemHandle } from '../LIGHTING/lightingSystem';

/**
 * Accessible Walk-In Building: WAREHOUSE COMPLEX / DEPOT B-2 ("СКЛАД Б-2")
 * Footprint X: 12..34 (22m wide), Z: -22..5 (27m deep), Height 9.2m.
 * West wall has an OPEN 6.6m wide roll-up bay door (Z: -10.8..-4.2) leading right into
 * a richly lit, detailed interior featuring steel H-beam trusses, racking, OSB crates,
 * wooden pallets, steel drums, pendant sodium lamps, and a glazed dispatcher office annex
 * floored with the vintage patterned ceramic tile (06_SPECIALIZED).
 */
export function buildWarehouseComplex(
  mats: MaterialLibrary,
  signage: ProceduralSignage,
  lighting: LightingSystemHandle
): THREE.Group {
  const group = new THREE.Group();
  group.name = 'warehouse_complex_b2';

  const precast = mats.get('concrete_precast_panel');
  const corrugated = mats.get('metal_corrugated');
  const riveted = mats.get('metal_riveted_bluegrey');
  const charcoal = mats.get('metal_charcoal_matte');
  const galv = mats.get('metal_galvanized');
  const rust = mats.get('metal_rust_heavy');
  const olive = mats.get('metal_olive_painted');
  const slateMetal = mats.get('metal_slate_matte');
  const smoothConc = mats.get('concrete_slab_smooth');
  const tealWall = mats.get('concrete_peeling_teal');
  const creamPlaster = mats.get('plaster_cream_aged');
  const tireFloor = mats.get('concrete_tire_marked');
  const vintageTile = mats.get('tile_vintage_ceramic');
  const osb = mats.get('wood_osb_chipboard');
  const planks = mats.get('wood_planks_light');
  const plywood = mats.get('wood_plywood_pine');
  const walnut = mats.get('wood_walnut_grain');
  const darkTimber = mats.get('wood_dark_charred');
  const parquet = mats.get('wood_parquet_oak');

  const glassMat = new THREE.MeshStandardMaterial({
    color: 0x3a4d56,
    transparent: true,
    opacity: 0.42,
    roughness: 0.14,
    metalness: 0.3,
    envMapIntensity: 1.3,
    depthWrite: false,
  });

  const x0 = 12.0;
  const x1 = 34.0;
  const z0 = -22.0;
  const z1 = 5.0;
  const W = x1 - x0;
  const D = z1 - z0;
  const H = 8.8;
  const cx = (x0 + x1) * 0.5;
  const cz = (z0 + z1) * 0.5;
  const t = 0.48; // Wall thickness

  // 1. Interior slab floor (raised slightly above exterior apron to avoid Z-fighting)
  group.add(makeMesh(createScaledBox(W + 0.4, 0.24, D + 0.4, 5.2, true), tireFloor, { cast: false, receive: true, x: cx, y: -0.1, z: cz, name: 'warehouse_floor' }));

  // 2. Exterior/Interior split walls (precast concrete base 3.2m + corrugated siding above)
  const addLayeredWall = (x: number, z: number, w: number, d: number, innerMat = tealWall) => {
    // Lower precast exterior + interior dado band
    group.add(makeMesh(createScaledBox(w, 3.2, d, 5.2, true), precast, { x, y: 0, z }));
    // Subtle inner dado liner if wide enough
    if (w > d) {
      group.add(makeMesh(createScaledBox(w - 0.1, 2.8, 0.08, 3.8, true), innerMat, { x, y: 0.14, z: z + (z < cz ? d * 0.5 + 0.03 : -d * 0.5 - 0.03) }));
    } else {
      group.add(makeMesh(createScaledBox(0.08, 2.8, d - 0.1, 3.8, true), innerMat, { x: x + (x < cx ? w * 0.5 + 0.03 : -w * 0.5 - 0.03), y: 0.14, z }));
    }
    // Upper corrugated steel cladding
    group.add(makeMesh(createScaledBox(w, H - 3.2, d, 3.0, true), corrugated, { x, y: 3.2, z }));
  };

  // North, East solid walls
  addLayeredWall(cx, z0 + t * 0.5, W, t);
  addLayeredWall(x1 - t * 0.5, cz, t, D);

  // South wall split to create an OPEN South-East Cargo/Personnel Entrance (X: 22.6..26.0)
  addLayeredWall(17.3, z1 - t * 0.5, 10.6, t);
  addLayeredWall(30.0, z1 - t * 0.5, 8.0, t);
  group.add(makeMesh(createScaledBox(3.4, H - 3.6, t + 0.1, 3.0, true), corrugated, { x: 24.3, y: 3.6, z: z1 - t * 0.5 }));
  group.add(makeMesh(createScaledBox(3.8, 0.36, 0.65, 2.4, true), signage.createHazardStripeMaterial(3, true), { x: 24.3, y: 3.55, z: z1 - t * 0.5 }));
  // Concrete entry ramp outside South-East doorway
  group.add(makeMesh(createScaledBox(3.4, 0.22, 2.2, 2.8, true), smoothConc, { x: 24.3, y: -0.04, z: z1 + 1.0, rx: 0.08 }));

  // West wall segments leaving OPEN main roll-up bay (Z: -11.2..-4.0)
  // North segment (-22..-11.2 = 10.8m)
  addLayeredWall(x0 + t * 0.5, -16.6, t, 10.8);
  // South segment (-4.0..5.0 = 9.0m)
  addLayeredWall(x0 + t * 0.5, 0.5, t, 9.0);
  // Header lintel above open bay
  group.add(makeMesh(createScaledBox(t + 0.16, H - 4.75, 7.2, 3.0, true), corrugated, { x: x0 + t * 0.5, y: 4.75, z: -7.6 }));
  // Heavy riveted blue-grey steel bay portal surround
  group.add(makeMesh(createScaledBox(0.72, 4.85, 0.52, 2.8, true), riveted, { x: x0 + 0.24, y: 0, z: -11.15 }));
  group.add(makeMesh(createScaledBox(0.72, 4.85, 0.52, 2.8, true), riveted, { x: x0 + 0.24, y: 0, z: -4.05 }));
  group.add(makeMesh(createScaledBox(0.76, 0.45, 7.62, 2.8, true), signage.createHazardStripeMaterial(6, true), { x: x0 + 0.22, y: 4.68, z: -7.6 }));

  // Partially raised slatted roll-up steel door tucked under the lintel
  group.add(makeMesh(createScaledBox(0.16, 0.85, 6.72, 2.4, true), olive, { x: x0 + 0.55, y: 3.92, z: -7.6 }));
  // Rolled drum housing inside
  group.add(makeMesh(createGroundedCylinder(0.32, 0.32, 6.8, 12, 2.4), charcoal, { x: x0 + 0.72, y: 4.95, z: -11.0, rx: Math.PI / 2 }));

  // Second CLOSED roll-up freight bay on North-West section (for architectural rhythm)
  const bay2Z = -16.8;
  group.add(makeMesh(createScaledBox(0.24, 4.5, 4.6, 2.6, true), charcoal, { x: x0 - 0.04, y: 0.14, z: bay2Z }));
  group.add(makeMesh(createScaledBox(0.16, 4.25, 4.2, 2.6, true), riveted, { x: x0 - 0.12, y: 0.14, z: bay2Z }));
  for (let sy = 0.6; sy < 4.2; sy += 0.52) {
    group.add(makeMesh(createScaledBox(0.19, 0.06, 4.22, 2.0, true), charcoal, { x: x0 - 0.14, y: sy, z: bay2Z }));
  }

  // Riveted blue-grey steel armor corner wraps
  for (const [bx, bz] of [
    [x0, z0],
    [x1, z0],
    [x0, z1],
    [x1, z1],
  ]) {
    group.add(makeMesh(createScaledBox(0.95, H + 0.2, 0.95, 3.0, true), riveted, { x: bx, y: 0, z: bz }));
  }

  // 3. Gently pitched overhanging roof with dark fascia & exposed steel roof trusses inside
  group.add(makeMesh(createScaledBox(W + 1.4, 0.38, D + 1.4, 3.6, true), slateMetal, { x: cx, y: H, z: cz }));
  // Elevated central roof monitor / clerestory ventilation ridge
  group.add(makeMesh(createScaledBox(5.8, 1.35, D - 3.6, 3.0, true), corrugated, { x: cx, y: H + 0.36, z: cz }));
  group.add(makeMesh(createScaledBox(6.4, 0.26, D - 3.0, 3.0, true), slateMetal, { x: cx, y: H + 1.7, z: cz }));
  // Ventilation cowls along clerestory
  for (const vz of [-15.5, -8.5, -1.5]) {
    group.add(makeMesh(createGroundedCylinder(0.45, 0.52, 0.9, 12, 2.0), galv, { x: cx, y: H + 1.9, z: vz }));
    group.add(makeMesh(createGroundedCylinder(0.68, 0.68, 0.18, 12, 2.0), rust, { x: cx, y: H + 2.75, z: vz }));
  }

  // Interior structural H-beams & overhead steel trusses (every 6.5m along Z)
  for (const tz of [-19.5, -13.0, -6.5, 0.0, 3.8]) {
    // Wall columns
    group.add(makeMesh(createScaledBox(0.36, H, 0.36, 2.2, true), charcoal, { x: x0 + 0.65, y: 0.1, z: tz }));
    group.add(makeMesh(createScaledBox(0.36, H, 0.36, 2.2, true), charcoal, { x: x1 - 0.65, y: 0.1, z: tz }));
    // Lower truss chord
    group.add(makeMesh(createScaledBox(W - 1.3, 0.28, 0.26, 2.4, true), charcoal, { x: cx, y: H - 1.35, z: tz }));
    // Upper truss chord
    group.add(makeMesh(createScaledBox(W - 1.3, 0.24, 0.24, 2.4, true), charcoal, { x: cx, y: H - 0.28, z: tz }));
    // Diagonal truss struts
    for (let dx = -7.5; dx <= 7.5; dx += 5.0) {
      group.add(makeMesh(createScaledBox(0.11, 1.85, 0.11, 2.0, false), rust, { x: cx + dx, y: H - 0.8, z: tz, rz: 1.15 }));
    }
  }

  // 4. Exterior West Loading Dock Canopy overhanging open bay
  const canopyX = x0 - 2.35;
  group.add(makeMesh(createScaledBox(4.7, 0.2, 16.5, 3.0, true), slateMetal, { x: canopyX, y: 5.55, z: -11.4, rz: 0.06 }));
  // Steel canopy support beams + rubber dock bumpers
  for (const czPost of [-19.2, -13.2, -4.0]) {
    group.add(makeMesh(createScaledBox(0.24, 5.45, 0.24, 2.2, true), charcoal, { x: x0 - 4.35, y: 0, z: czPost }));
  }
  // Dock safety yellow bollards flanking the open bay
  const hazardMat = signage.createHazardStripeMaterial(1, true);
  for (const bz of [-11.5, -3.7]) {
    group.add(makeMesh(createGroundedCylinder(0.15, 0.16, 1.08, 12, 1.0), hazardMat, { x: x0 - 0.9, y: 0.05, z: bz }));
  }
  // Concrete loading bumpers flanking closed bay
  for (const bz of [-18.9, -14.7]) {
    group.add(makeMesh(createScaledBox(0.45, 0.55, 0.35, 1.4, true), darkTimber, { x: x0 - 0.2, y: 0.05, z: bz }));
  }

  // Exterior Hero Sign ("СКЛАД Б-2")
  const depotSign = signage.createSignMaterial('СКЛАД Б-2', 'DEPOT B-2 · LOGISTICS & CONTAINMENT', {
    bg: '#232c33',
    fg: '#ebe6db',
    accent: '#c79240',
    emblem: 'shield',
  });
  group.add(makeMesh(createScaledBox(0.18, 1.75, 7.2, 2.0, true), charcoal, { x: x0 - 0.14, y: 6.15, z: -7.6 }));
  const dSignFace = new THREE.Mesh(new THREE.PlaneGeometry(6.9, 1.48), depotSign);
  dSignFace.position.set(x0 - 0.25, 7.02, -7.6);
  dSignFace.rotation.y = -Math.PI / 2;
  group.add(dSignFace);

  // 5. Detailed Interior: Pendant Industrial Lamps (warm pools of light inside!)
  const bulbMat = new THREE.MeshStandardMaterial({
    color: 0xffe4b8,
    emissive: 0xffc670,
    emissiveIntensity: 1.65,
    roughness: 0.25,
  });
  const lampPositions: Array<[number, number]> = [
    [18.5, -7.6],
    [26.5, -7.6],
    [22.5, -16.0],
    [26.5, -1.5],
  ];
  for (const [lx, lz] of lampPositions) {
    // Suspension chain rod
    group.add(makeMesh(createGroundedCylinder(0.03, 0.03, 2.1, 8, 1.0), charcoal, { x: lx, y: 5.5, z: lz }));
    // Bell reflector hood
    group.add(makeMesh(createGroundedCylinder(0.18, 0.56, 0.36, 14, 1.4), galv, { x: lx, y: 5.2, z: lz }));
    // Warm diffuser bulb
    group.add(makeMesh(new THREE.SphereGeometry(0.16, 10, 8), bulbMat, { cast: false, receive: false, x: lx, y: 5.18, z: lz }));

    // Interior practical PointLight (non-shadow-casting for high frame rate on mobile+desktop)
    const pt = new THREE.PointLight(0xffcb82, 18, 22, 1.8);
    pt.position.set(lx, 4.95, lz);
    pt.castShadow = false;
    group.add(pt);
    lighting.registerInteriorLamp(pt, 18, bulbMat, 1.65);
  }

  // 6. Interior Dispatcher Office Annex (North-East corner, floored with VINTAGE PATTERNED CERAMIC TILE!)
  const offX = 28.6;
  const offZ = -17.5;
  group.add(makeMesh(createScaledBox(9.2, 0.16, 8.0, 1.8, true), vintageTile, { cast: false, receive: true, x: offX, y: 0.12, z: offZ, name: 'office_vintage_tile_floor' }));
  // Half-height cream plaster partition walls + glazed steel window wall
  group.add(makeMesh(createScaledBox(0.24, 3.2, 8.0, 4.0, true), creamPlaster, { x: 24.0, y: 0.12, z: offZ }));
  // Cutaway glass look-in wall on south face of office
  group.add(makeMesh(createScaledBox(9.2, 1.08, 0.24, 4.0, true), creamPlaster, { x: offX, y: 0.12, z: -13.5 }));
  group.add(makeMesh(createScaledBox(9.2, 1.65, 0.08, 2.0, true), glassMat, { cast: false, receive: false, x: offX, y: 1.2, z: -13.5 }));
  // Steel mullions & header
  for (const mx of [25.6, 28.0, 30.4, 32.8]) {
    group.add(makeMesh(createScaledBox(0.11, 1.75, 0.18, 1.8, true), charcoal, { x: mx, y: 1.2, z: -13.5 }));
  }
  group.add(makeMesh(createScaledBox(9.4, 0.36, 0.32, 2.2, true), charcoal, { x: offX, y: 2.95, z: -13.5 }));
  // Office acoustic ceiling deck
  group.add(makeMesh(createScaledBox(9.5, 0.2, 8.2, 3.0, true), mats.get('wood_veneer_aged'), { x: offX, y: 3.3, z: offZ }));
  // Interior wooden door
  group.add(makeMesh(createScaledBox(1.05, 2.18, 0.14, 1.8, true), walnut, { x: 24.0, y: 0.26, z: -15.4 }));
  // Dispatcher desk inside
  group.add(makeMesh(createScaledBox(2.4, 0.08, 1.0, 2.2, true), parquet, { x: 29.0, y: 1.02, z: -15.8 }));
  group.add(makeMesh(createScaledBox(0.08, 0.78, 0.9, 1.8, true), walnut, { x: 27.9, y: 0.26, z: -15.8 }));
  group.add(makeMesh(createScaledBox(0.08, 0.78, 0.9, 1.8, true), walnut, { x: 30.1, y: 0.26, z: -15.8 }));

  // 7. Heavy Steel Storage Racks loaded with OSB Crates, Pallets & Plywood
  const buildRack = (rx: number, rz: number, rotY = 0) => {
    const rg = new THREE.Group();
    rg.position.set(rx, 0.14, rz);
    rg.rotation.y = rotY;
    const len = 5.4;
    const dep = 1.45;
    for (const px of [-len * 0.5, 0, len * 0.5]) {
      for (const pz of [-dep * 0.5, dep * 0.5]) {
        rg.add(makeMesh(createScaledBox(0.11, 4.4, 0.11, 2.0, true), charcoal, { x: px, y: 0, z: pz }));
      }
    }
    for (const sy of [0.18, 1.85, 3.55]) {
      rg.add(makeMesh(createScaledBox(len + 0.12, 0.11, dep + 0.08, 2.2, true), rust, { y: sy }));
      rg.add(makeMesh(createScaledBox(len, 0.06, dep - 0.06, 2.0, true), plywood, { y: sy + 0.11 }));
    }
    // Stacked cargo crates on levels
    rg.add(makeMesh(createScaledBox(1.5, 1.12, 1.18, 1.8, true), osb, { x: -1.45, y: 0.35, z: 0 }));
    rg.add(makeMesh(createScaledBox(1.22, 0.95, 1.08, 1.8, true), planks, { x: 1.25, y: 0.35, z: 0.04, ry: 0.06 }));
    rg.add(makeMesh(createScaledBox(1.42, 1.05, 1.14, 1.8, true), osb, { x: -1.2, y: 2.02, z: -0.02, ry: -0.05 }));
    rg.add(makeMesh(createScaledBox(1.62, 1.18, 1.1, 2.2, true), olive, { x: 1.4, y: 2.02, z: 0 }));
    rg.add(makeMesh(createScaledBox(1.18, 0.85, 0.98, 1.8, true), osb, { x: 0.1, y: 3.72, z: 0.02 }));
    group.add(rg);
  };

  buildRack(19.2, -19.2, 0);
  buildRack(19.2, -14.2, 0);
  buildRack(26.5, 1.8, 0);
  buildRack(18.5, 1.8, 0);

  // Foreground cargo cluster visible right through the open bay door!
  group.add(makeMesh(createScaledBox(1.8, 0.16, 1.4, 2.0, true), planks, { x: 21.8, y: 0.14, z: -8.6 }));
  group.add(makeMesh(createScaledBox(1.5, 1.25, 1.2, 1.8, true), osb, { x: 21.8, y: 0.3, z: -8.6, ry: 0.08 }));
  group.add(makeMesh(createScaledBox(1.15, 0.88, 1.05, 1.8, true), mats.get('wood_timber_dark_h'), { x: 23.6, y: 0.14, z: -7.1, ry: -0.18 }));

  // Oil drums cluster inside depot
  for (const [dx, dz, dm] of [
    [30.5, -5.2, olive],
    [31.35, -5.4, rust],
    [30.8, -4.3, riveted],
  ] as const) {
    group.add(makeMesh(createGroundedCylinder(0.32, 0.32, 0.94, 14, 1.4), dm, { x: dx, y: 0.14, z: dz }));
  }

  // 8. Interior Overhead 10T Bridge Crane ("МОСТОВОЙ КРАН 10Т") spanning warehouse trusses
  const craneMat = new THREE.MeshStandardMaterial({ color: 0xb8862d, roughness: 0.58, metalness: 0.45 });
  const craneZ = -10.8;
  // Longitudinal crane runway rails along East & West columns
  group.add(makeMesh(createScaledBox(0.28, 0.32, D - 1.6, 2.6, true), charcoal, { x: x0 + 0.95, y: 6.45, z: cz }));
  group.add(makeMesh(createScaledBox(0.28, 0.32, D - 1.6, 2.6, true), charcoal, { x: x1 - 0.95, y: 6.45, z: cz }));
  // Twin yellow/amber box girders spanning X across warehouse
  group.add(makeMesh(createScaledBox(W - 2.0, 0.62, 0.38, 2.8, true), craneMat, { x: cx, y: 6.72, z: craneZ - 0.48 }));
  group.add(makeMesh(createScaledBox(W - 2.0, 0.62, 0.38, 2.8, true), craneMat, { x: cx, y: 6.72, z: craneZ + 0.48 }));
  // End trucks riding on rails
  group.add(makeMesh(createScaledBox(0.65, 0.55, 2.1, 2.2, true), rust, { x: x0 + 1.0, y: 6.74, z: craneZ }));
  group.add(makeMesh(createScaledBox(0.65, 0.55, 2.1, 2.2, true), rust, { x: x1 - 1.0, y: 6.74, z: craneZ }));
  // Trolley hoist carriage + steel cables + heavy hook block
  const hoistX = 24.4;
  group.add(makeMesh(createScaledBox(1.85, 0.58, 1.35, 2.0, true), charcoal, { x: hoistX, y: 7.34, z: craneZ }));
  for (const czOff of [-0.22, 0.22]) {
    group.add(makeMesh(createGroundedCylinder(0.025, 0.025, 2.8, 6, 1.0), galv, { x: hoistX, y: 4.55, z: craneZ + czOff }));
  }
  group.add(makeMesh(createScaledBox(0.45, 0.52, 0.32, 1.2, true), hazardMat, { x: hoistX, y: 4.15, z: craneZ }));
  group.add(makeMesh(createGroundedCylinder(0.06, 0.04, 0.36, 8, 1.0), charcoal, { x: hoistX, y: 3.82, z: craneZ }));

  // 9. Interior Warehouse Forklift parked near loading bay
  const fk = new THREE.Group();
  fk.name = 'warehouse_forklift';
  fk.position.set(16.6, 0.14, -9.8);
  fk.rotation.y = 0.58;
  fk.add(makeMesh(createScaledBox(1.22, 0.92, 2.15, 2.0, true), craneMat, { y: 0.24 }));
  fk.add(makeMesh(createScaledBox(1.22, 0.52, 0.55, 1.8, true), charcoal, { y: 0.24, z: -0.95 })); // Counterweight
  // Roll cage overhead guard
  for (const [cxp, czp] of [
    [-0.54, -0.55],
    [0.54, -0.55],
    [-0.54, 0.55],
    [0.54, 0.55],
  ]) {
    fk.add(makeMesh(createScaledBox(0.07, 1.15, 0.07, 1.2, true), charcoal, { x: cxp, y: 1.16, z: czp }));
  }
  fk.add(makeMesh(createScaledBox(1.16, 0.07, 1.2, 1.6, true), charcoal, { y: 2.28 }));
  // Twin vertical lift mast & steel forks
  fk.add(makeMesh(createScaledBox(0.11, 2.85, 0.14, 1.8, true), charcoal, { x: -0.44, y: 0.18, z: 1.16 }));
  fk.add(makeMesh(createScaledBox(0.11, 2.85, 0.14, 1.8, true), charcoal, { x: 0.44, y: 0.18, z: 1.16 }));
  fk.add(makeMesh(createScaledBox(0.12, 0.06, 1.25, 1.2, true), galv, { x: -0.34, y: 0.14, z: 1.75 }));
  fk.add(makeMesh(createScaledBox(0.12, 0.06, 1.25, 1.2, true), galv, { x: 0.34, y: 0.14, z: 1.75 }));
  // 4 tires
  for (const [wx, wz, wr] of [
    [-0.52, 0.85, 0.28],
    [0.72, 0.85, 0.28],
    [-0.52, -0.82, 0.22],
    [0.72, -0.82, 0.22],
  ]) {
    fk.add(makeMesh(createGroundedCylinder(wr, wr, 0.2, 12, 1.0), charcoal, { x: wx, y: wr, z: wz, rz: Math.PI / 2 }));
  }
  group.add(fk);

  // 10. Office Filing Cabinets, Lockers & Dispatcher Desk Details
  for (let i = 0; i < 3; i++) {
    group.add(makeMesh(createScaledBox(0.65, 1.95, 0.58, 1.8, true), olive, { x: 25.0 + i * 0.72, y: 0.28, z: -20.8 }));
  }
  // Dispatcher chair + warm desk lamp
  group.add(makeMesh(createScaledBox(0.54, 0.08, 0.54, 1.4, true), charcoal, { x: 29.0, y: 0.68, z: -17.0 }));
  group.add(makeMesh(createScaledBox(0.5, 0.56, 0.08, 1.4, true), charcoal, { x: 29.0, y: 0.72, z: -17.24 }));
  group.add(makeMesh(createGroundedCylinder(0.06, 0.06, 0.42, 8, 1.0), charcoal, { x: 29.0, y: 0.26, z: -17.0 }));

  return group;
}
