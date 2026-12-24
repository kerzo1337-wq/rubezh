import * as THREE from 'three';
import { MaterialLibrary } from '../../../CORE/ASSET_MANAGER/materialRegistry';
import { ProceduralSignage } from '../../../CORE/ASSET_MANAGER/proceduralAssets';
import { createGroundedCylinder, createScaledBox, makeMesh } from '../../../CORE/ASSET_MANAGER/geometryUtils';

/**
 * F. NORTH RAIL FREIGHT YARD & OVERHEAD GANTRY CRANE ("КОЗЛОВОЙ КРАН КК-12")
 * - Overhead Steel A-Frame Gantry Crane straddling the rail spur (X: -8..+18, Z: -56.5..-44.5, Height ~13.5m)
 * - Detailed Soviet-era Freight Boxcar (X: -22.5, Z: -52.0) with bogies, steel wheels, sliding doors, ladder & catwalk
 * - Detailed Flatcar loaded with timber & steel pipe bundles (X: +28.0, Z: -52.0)
 * - Raised Concrete Rail Loading Platform with steps & railings (X: -4..+18, Z: -47.2..-43.8)
 */
export function buildRailFreightYard(mats: MaterialLibrary, signage: ProceduralSignage): THREE.Group {
  const group = new THREE.Group();
  group.name = 'rail_freight_yard';

  const charcoal = mats.get('metal_charcoal_matte');
  const rust = mats.get('metal_rust_heavy');
  const olive = mats.get('metal_olive_painted');
  const riveted = mats.get('metal_riveted_bluegrey');
  const galv = mats.get('metal_galvanized');
  const grating = mats.get('metal_grating');
  const corrugated = mats.get('metal_corrugated');
  const smoothConc = mats.get('concrete_slab_smooth');
  const precast = mats.get('concrete_precast_panel');
  const darkTimber = mats.get('wood_dark_charred');
  const planks = mats.get('wood_planks_light');
  const osb = mats.get('wood_osb_chipboard');
  const hazardMat = signage.createHazardStripeMaterial(4, true);

  const railZ = -52.0;

  // 1. Raised Concrete Freight Loading Platform beside rail siding (Z: -48.5..-44.5)
  const platX = 7.0;
  const platZ = -46.8;
  group.add(makeMesh(createScaledBox(26.0, 1.15, 4.2, 4.4, true), precast, { x: platX, y: -0.05, z: platZ }));
  group.add(makeMesh(createScaledBox(26.2, 0.16, 4.35, 3.6, true), smoothConc, { x: platX, y: 1.08, z: platZ }));
  // End steps down to North Freight Lane
  for (let s = 0; s < 5; s++) {
    group.add(makeMesh(createScaledBox(0.42, 0.22, 3.8, 2.2, true), smoothConc, { x: platX - 13.2 - s * 0.42, y: 0.9 - s * 0.22, z: platZ }));
    group.add(makeMesh(createScaledBox(0.42, 0.22, 3.8, 2.2, true), smoothConc, { x: platX + 13.2 + s * 0.42, y: 0.9 - s * 0.22, z: platZ }));
  }
  // Timber dock bumpers along rail edge
  for (let bx = -4.0; bx <= 18.0; bx += 4.4) {
    group.add(makeMesh(createScaledBox(0.65, 0.35, 0.28, 1.6, true), darkTimber, { x: bx, y: 0.78, z: platZ - 2.2 }));
  }

  // 2. Towering Overhead Steel Gantry Crane ("КОЗЛОВОЙ КРАН КК-12")
  const crane = new THREE.Group();
  crane.name = 'gantry_crane_kk12';
  const gantryPaint = new THREE.MeshStandardMaterial({ color: 0xb9822c, roughness: 0.62, metalness: 0.44 });
  const craneMinX = -7.0;
  const craneMaxX = 19.0;
  const craneMidX = (craneMinX + craneMaxX) * 0.5;
  const craneSpanX = craneMaxX - craneMinX;
  const legZ0 = -55.8;
  const legZ1 = -44.2;
  const legMidZ = (legZ0 + legZ1) * 0.5;
  const bridgeY = 12.2;

  // Crane ground runway rails
  for (const rz of [legZ0, legZ1]) {
    crane.add(makeMesh(createScaledBox(34.0, 0.16, 0.32, 2.6, true), smoothConc, { x: craneMidX, y: 0.0, z: rz }));
    crane.add(makeMesh(createScaledBox(34.0, 0.14, 0.12, 2.0, true), rust, { x: craneMidX, y: 0.16, z: rz }));
  }

  // 4 A-Frame Steel Truss Legs + Wheel Bogie Trucks
  for (const lx of [craneMinX + 2.5, craneMaxX - 2.5]) {
    for (const lz of [legZ0, legZ1]) {
      // Bottom motorized wheel bogie
      crane.add(makeMesh(createScaledBox(2.4, 0.68, 0.62, 2.0, true), hazardMat, { x: lx, y: 0.22, z: lz }));
      for (const wx of [-0.75, 0.75]) {
        crane.add(makeMesh(createGroundedCylinder(0.28, 0.28, 0.24, 12, 1.0), charcoal, { x: lx + wx, y: 0.34, z: lz - 0.12, rx: Math.PI / 2 }));
      }
      // Twin angled A-frame truss columns converging upward
      crane.add(makeMesh(createScaledBox(0.32, 12.2, 0.32, 2.2, true), gantryPaint, { x: lx - 0.75, y: 0.78, z: lz, rz: -0.06 }));
      crane.add(makeMesh(createScaledBox(0.32, 12.2, 0.32, 2.2, true), gantryPaint, { x: lx + 0.75, y: 0.78, z: lz, rz: 0.06 }));
      // Cross tie bars
      for (const ty of [3.5, 6.8, 9.8]) {
        crane.add(makeMesh(createScaledBox(1.4, 0.18, 0.22, 1.8, true), charcoal, { x: lx, y: ty, z: lz }));
      }
    }
    // End tie-beam connecting front & back leg tops along Z
    crane.add(makeMesh(createScaledBox(0.68, 0.75, legZ1 - legZ0 + 0.6, 2.4, true), gantryPaint, { x: lx, y: bridgeY - 0.55, z: legMidZ }));
  }

  // Twin Main Horizontal Box-Truss Bridge Girders spanning X (with cantilevers)
  for (const gz of [legMidZ - 1.25, legMidZ + 1.25]) {
    crane.add(makeMesh(createScaledBox(craneSpanX + 3.0, 1.15, 0.46, 2.8, true), gantryPaint, { x: craneMidX, y: bridgeY, z: gz }));
    // Top maintenance walkway grating + handrail
    crane.add(makeMesh(createScaledBox(craneSpanX + 2.6, 0.1, 0.72, 1.2, true), grating, { x: craneMidX, y: bridgeY + 1.15, z: gz + (gz < legMidZ ? -0.45 : 0.45) }));
    crane.add(makeMesh(createScaledBox(craneSpanX + 2.6, 0.06, 0.06, 1.5, true), rust, { x: craneMidX, y: bridgeY + 2.1, z: gz + (gz < legMidZ ? -0.78 : 0.78) }));
  }

  // Crane Signboard ("КОЗЛОВОЙ КРАН КК-12 · 12.5 Т")
  const craneSign = signage.createSignMaterial('КРАН КК-12', 'SEVER LOGISTICS · MAX LOAD 12.5T', {
    bg: '#23282c',
    fg: '#eae3d4',
    accent: '#d29932',
    emblem: 'hex',
  });
  const cSignFace = new THREE.Mesh(new THREE.PlaneGeometry(7.2, 0.92), craneSign);
  cSignFace.position.set(craneMidX, bridgeY + 0.58, legMidZ + 1.5);
  crane.add(cSignFace);

  // Rolling Hoist Trolley + Glazed Operator Cab + Hook Block
  const trolleyX = 4.2;
  crane.add(makeMesh(createScaledBox(2.8, 0.85, 3.1, 2.0, true), charcoal, { x: trolleyX, y: bridgeY + 1.15, z: legMidZ }));
  // Suspended operator cab underneath trolley
  crane.add(makeMesh(createScaledBox(1.55, 1.85, 1.55, 2.0, true), gantryPaint, { x: trolleyX - 1.2, y: bridgeY - 2.1, z: legMidZ + 1.55 }));
  crane.add(
    makeMesh(createScaledBox(1.42, 0.95, 1.42, 1.6, true), new THREE.MeshStandardMaterial({ color: 0x2e3f49, roughness: 0.18, metalness: 0.55 }), {
      x: trolleyX - 1.2,
      y: bridgeY - 1.35,
      z: legMidZ + 1.62,
    })
  );
  // Steel hoist cables & suspended shipping container frame
  for (const [cxOff, czOff] of [
    [-0.45, -0.35],
    [0.45, -0.35],
    [-0.45, 0.35],
    [0.45, 0.35],
  ]) {
    crane.add(makeMesh(createGroundedCylinder(0.025, 0.025, 6.2, 6, 1.0), galv, { x: trolleyX + cxOff, y: 6.1, z: legMidZ + czOff }));
  }
  crane.add(makeMesh(createScaledBox(1.6, 0.38, 1.2, 1.6, true), hazardMat, { x: trolleyX, y: 5.85, z: legMidZ }));
  crane.add(makeMesh(createScaledBox(4.8, 2.45, 2.4, 2.6, true), riveted, { x: trolleyX, y: 3.35, z: legMidZ }));

  group.add(crane);

  // 3. Detailed Soviet-Era Freight Boxcar on West Rail Siding (X: -24.5, Z: -52.0)
  const boxcar = new THREE.Group();
  boxcar.name = 'rail_freight_boxcar';
  boxcar.position.set(-24.5, 0.48, railZ);
  const carL = 13.6;
  const carW = 2.95;
  const carH = 3.25;
  const boxBodyMat = new THREE.MeshStandardMaterial({ color: 0x723d31, roughness: 0.8, metalness: 0.28 });

  // Underframe steel chassis + buffer beams
  boxcar.add(makeMesh(createScaledBox(carL + 0.8, 0.32, carW - 0.15, 2.6, true), charcoal, { y: 0.72 }));
  // Twin 2-axle rail bogies (4 wheelsets)
  for (const bx of [-4.6, 4.6]) {
    boxcar.add(makeMesh(createScaledBox(2.5, 0.36, 2.25, 2.0, true), rust, { x: bx, y: 0.28 }));
    for (const ax of [-0.82, 0.82]) {
      boxcar.add(makeMesh(createGroundedCylinder(0.42, 0.42, 1.95, 14, 1.2), charcoal, { x: bx + ax, y: 0.42, z: -0.97, rx: Math.PI / 2 }));
    }
  }
  // Couplers & buffers on both ends
  for (const ex of [-carL * 0.5 - 0.55, carL * 0.5 + 0.55]) {
    boxcar.add(makeMesh(createScaledBox(0.65, 0.26, 0.38, 1.2, true), rust, { x: ex, y: 0.76 }));
  }
  // Main cargo box body (corrugated steel ribs + timber doors + arched galvanized roof)
  boxcar.add(makeMesh(createScaledBox(carL, carH, carW, 3.0, true), boxBodyMat, { y: 1.04 }));
  // Vertical exterior frame ribs
  for (let rx = -6.4; rx <= 6.4; rx += 1.6) {
    boxcar.add(makeMesh(createScaledBox(0.14, carH, carW + 0.08, 2.0, true), rust, { x: rx, y: 1.04 }));
  }
  // Sliding center freight doors (both sides)
  boxcar.add(makeMesh(createScaledBox(3.4, carH - 0.35, carW + 0.14, 2.6, true), olive, { y: 1.15 }));
  // Roof + roof walkway catwalk
  boxcar.add(makeMesh(createScaledBox(carL + 0.2, 0.24, carW + 0.16, 2.8, true), galv, { y: 4.28 }));
  boxcar.add(makeMesh(createScaledBox(carL - 0.8, 0.08, 0.85, 1.8, true), grating, { y: 4.52 }));
  // End ladder
  for (const lz of [-0.22, 0.22]) {
    boxcar.add(makeMesh(createGroundedCylinder(0.025, 0.025, 3.4, 6, 1.0), charcoal, { x: carL * 0.5 + 0.12, y: 1.05, z: lz }));
  }
  // Side railway stencil plaque
  const carSign = signage.createSignMaterial('СЕВЕР-ТРАНС', 'WAGON 408-192 · TARE 22.4T', {
    bg: '#5c3127',
    fg: '#ebe3d5',
    accent: '#d8b46a',
    emblem: 'none',
    width: 512,
    height: 160,
  });
  const carPlaque = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 0.85), carSign);
  carPlaque.position.set(-3.6, 2.8, carW * 0.5 + 0.08);
  boxcar.add(carPlaque);
  group.add(boxcar);

  // 4. Freight Flatcar with Strapped Timber & Steel Pipe Cargo on East Siding (X: +28.0, Z: -52.0)
  const flatcar = new THREE.Group();
  flatcar.name = 'rail_freight_flatcar';
  flatcar.position.set(28.0, 0.48, railZ);
  flatcar.add(makeMesh(createScaledBox(13.2, 0.34, 2.9, 2.6, true), rust, { y: 0.72 }));
  flatcar.add(makeMesh(createScaledBox(13.0, 0.1, 2.8, 2.4, true), darkTimber, { y: 1.06 }));
  for (const bx of [-4.4, 4.4]) {
    flatcar.add(makeMesh(createScaledBox(2.4, 0.34, 2.2, 2.0, true), charcoal, { x: bx, y: 0.28 }));
    for (const ax of [-0.78, 0.78]) {
      flatcar.add(makeMesh(createGroundedCylinder(0.42, 0.42, 1.95, 14, 1.2), charcoal, { x: bx + ax, y: 0.42, z: -0.97, rx: Math.PI / 2 }));
    }
  }
  // Low side stakes
  for (let sx = -5.6; sx <= 5.6; sx += 1.85) {
    flatcar.add(makeMesh(createScaledBox(0.1, 0.95, 0.1, 1.2, true), charcoal, { x: sx, y: 1.06, z: -1.38 }));
    flatcar.add(makeMesh(createScaledBox(0.1, 0.95, 0.1, 1.2, true), charcoal, { x: sx, y: 1.06, z: 1.38 }));
  }
  // Strapped cargo: OSB freight crates + bundled galvanized steel pipes
  flatcar.add(makeMesh(createScaledBox(4.2, 1.35, 2.1, 2.0, true), osb, { x: -3.2, y: 1.16 }));
  flatcar.add(makeMesh(createScaledBox(2.6, 0.95, 1.8, 1.8, true), planks, { x: -3.0, y: 2.51 }));
  for (const [py, pz] of [
    [1.38, -0.55],
    [1.38, 0.0],
    [1.38, 0.55],
    [1.84, -0.28],
    [1.84, 0.28],
  ]) {
    flatcar.add(makeMesh(createGroundedCylinder(0.24, 0.24, 5.6, 12, 2.2), galv, { x: 0.4, y: py, z: pz, rz: -Math.PI / 2 }));
  }
  group.add(flatcar);

  return group;
}
