import * as THREE from 'three';
import { MaterialLibrary } from '../../../CORE/ASSET_MANAGER/materialRegistry';
import { ProceduralSignage } from '../../../CORE/ASSET_MANAGER/proceduralAssets';
import { createGroundedCylinder, createScaledBox, makeMesh } from '../../../CORE/ASSET_MANAGER/geometryUtils';

/**
 * D. CONNECTING PASSAGES & REAR FUEL SILO YARD
 * - East Covered Walkway / Breezeway (X: 5.8..11.2, Z: -3.2..5.0) linking courtyard to Warehouse side
 * - West Industrial Corridor Steel Catwalk & Stairway (X: -20.5..-13.5, Z: -8.6..-5.4) with floor grating
 * - North Rear Fuel Silo Complex (X: 2..14, Z: -33..-27.5) with riveted steel tanks, concrete saddles, and ladders
 */
export function buildConnectingPassages(mats: MaterialLibrary, signage: ProceduralSignage): THREE.Group {
  const group = new THREE.Group();
  group.name = 'connecting_passages';

  const charcoal = mats.get('metal_charcoal_matte');
  const corrugated = mats.get('metal_corrugated');
  const grating = mats.get('metal_grating');
  const galv = mats.get('metal_galvanized');
  const rust = mats.get('metal_rust_heavy');
  const riveted = mats.get('metal_riveted_bluegrey');
  const smoothConc = mats.get('concrete_slab_smooth');
  const olivePlaster = mats.get('plaster_olive_grey');
  const planks = mats.get('wood_planks_light');
  const tealWall = mats.get('concrete_peeling_teal');

  // 1. East Covered Walkway Breezeway bordering Warehouse B-2 south-west flank
  const bwGroup = new THREE.Group();
  bwGroup.name = 'east_covered_walkway';
  const bwX = 8.9;
  const bwZ0 = -3.4;
  const bwZ1 = 5.0;
  const bwLen = bwZ1 - bwZ0;
  const bwMidZ = (bwZ0 + bwZ1) * 0.5;

  // Steel posts & sloped corrugated shelter roof
  for (const pz of [bwZ0 + 0.3, bwMidZ, bwZ1 - 0.3]) {
    bwGroup.add(makeMesh(createScaledBox(0.16, 3.05, 0.16, 2.0, true), charcoal, { x: 6.2, y: 0.1, z: pz }));
    bwGroup.add(makeMesh(createScaledBox(0.16, 3.45, 0.16, 2.0, true), charcoal, { x: 11.4, y: 0.1, z: pz }));
    bwGroup.add(makeMesh(createScaledBox(5.5, 0.14, 0.16, 2.0, true), rust, { x: bwX, y: 3.15, z: pz, rz: 0.07 }));
  }
  bwGroup.add(makeMesh(createScaledBox(6.0, 0.14, bwLen + 0.8, 2.8, true), corrugated, { x: bwX - 0.15, y: 3.26, z: bwMidZ, rz: 0.07 }));

  // Protective peeling-teal side windbreak panel
  bwGroup.add(makeMesh(createScaledBox(0.18, 2.15, 3.6, 3.2, true), tealWall, { x: 6.2, y: 0.12, z: 3.0 }));
  // Notice board mounted on windbreak (faded Sever Corp & shift bulletins)
  const boardBacking = makeMesh(createScaledBox(0.1, 1.48, 2.15, 2.0, true), planks, { x: 6.08, y: 0.92, z: 3.0 });
  const boardFace = new THREE.Mesh(new THREE.PlaneGeometry(1.96, 1.32), signage.createNoticeBoardMaterial());
  boardFace.position.set(6.01, 1.66, 3.0);
  boardFace.rotation.y = -Math.PI / 2;
  bwGroup.add(boardBacking, boardFace);

  // Wooden worker bench underneath canopy
  bwGroup.add(makeMesh(createScaledBox(0.55, 0.08, 2.2, 1.8, true), planks, { x: 10.6, y: 0.56, z: 1.4 }));
  bwGroup.add(makeMesh(createScaledBox(0.48, 0.44, 0.1, 1.2, true), charcoal, { x: 10.6, y: 0.12, z: 0.55 }));
  bwGroup.add(makeMesh(createScaledBox(0.48, 0.44, 0.1, 1.2, true), charcoal, { x: 10.6, y: 0.12, z: 2.25 }));

  group.add(bwGroup);

  // 2. West Corridor Grated Steel Catwalk Platform & Industrial Stairs (between Hall 04 & Substation)
  const catGroup = new THREE.Group();
  catGroup.name = 'west_corridor_catwalk';
  const platX = -19.2;
  const platZ = -9.15;
  const platY = 3.15;
  // Support columns
  for (const px of [platX - 2.6, platX + 2.6]) {
    catGroup.add(makeMesh(createScaledBox(0.18, platY, 0.18, 2.0, true), charcoal, { x: px, y: 0.05, z: platZ - 0.95 }));
    catGroup.add(makeMesh(createScaledBox(0.18, platY, 0.18, 2.0, true), charcoal, { x: px, y: 0.05, z: platZ + 0.95 }));
  }
  // Grated platform deck (uses real 2048 metal grating texture!)
  catGroup.add(makeMesh(createScaledBox(5.6, 0.14, 2.15, 1.1, true), grating, { x: platX, y: platY, z: platZ }));
  // Guardrails
  catGroup.add(makeMesh(createScaledBox(5.6, 0.06, 0.06, 1.5, true), rust, { x: platX, y: platY + 1.05, z: platZ + 1.02 }));
  catGroup.add(makeMesh(createScaledBox(5.6, 0.05, 0.05, 1.5, true), charcoal, { x: platX, y: platY + 0.55, z: platZ + 1.02 }));
  for (let rx = platX - 2.6; rx <= platX + 2.6; rx += 1.3) {
    catGroup.add(makeMesh(createScaledBox(0.06, 1.08, 0.06, 1.5, true), charcoal, { x: rx, y: platY, z: platZ + 1.02 }));
  }
  // Steel staircase descending East along Hall 04 wall
  const stepCount = 11;
  for (let s = 0; s < stepCount; s++) {
    const t = s / stepCount;
    catGroup.add(
      makeMesh(createScaledBox(0.32, 0.06, 1.08, 1.0, true), grating, {
        x: platX + 2.95 + s * 0.34,
        y: platY - t * platY,
        z: platZ + 0.28,
      })
    );
  }
  // Stair stringers
  catGroup.add(makeMesh(createScaledBox(4.9, 0.16, 0.09, 2.0, false), charcoal, { x: platX + 4.65, y: platY * 0.5 - 0.1, z: platZ + 0.82, rz: -0.71 }));
  catGroup.add(makeMesh(createScaledBox(4.9, 0.16, 0.09, 2.0, false), charcoal, { x: platX + 4.65, y: platY * 0.5 - 0.1, z: platZ - 0.26, rz: -0.71 }));

  // Overhead insulated steam pipes lining West corridor between Hall 04 & Substation
  for (const [py, mat] of [
    [4.4, galv],
    [4.88, rust],
  ] as const) {
    catGroup.add(
      makeMesh(createGroundedCylinder(0.22, 0.22, 16.5, 12, 2.6), mat, {
        x: -24.5,
        y: py,
        z: -8.9,
        rz: -Math.PI / 2,
      })
    );
  }
  // Olive-grey tactical concrete blast wall bordering West entrance to central yard
  catGroup.add(makeMesh(createScaledBox(0.55, 2.15, 4.8, 3.8, true), olivePlaster, { x: -13.2, y: 0, z: 1.5 }));
  catGroup.add(makeMesh(createScaledBox(0.68, 0.16, 4.95, 3.0, true), smoothConc, { x: -13.2, y: 2.14, z: 1.5 }));

  group.add(catGroup);

  // 3. North Rear Fuel Silo Complex (2 large horizontal riveted tanks + vertical header tank)
  const siloGroup = new THREE.Group();
  siloGroup.name = 'north_fuel_silos';
  for (const tz of [-28.8, -32.2]) {
    // Concrete support saddles
    for (const sx of [4.2, 9.8]) {
      siloGroup.add(makeMesh(createScaledBox(0.85, 1.35, 2.55, 2.6, true), smoothConc, { x: sx, y: 0, z: tz }));
    }
    // Horizontal riveted steel cylinder tank
    siloGroup.add(
      makeMesh(createGroundedCylinder(1.28, 1.28, 8.8, 18, 3.2), riveted, {
        x: 2.6,
        y: 2.1,
        z: tz,
        rz: -Math.PI / 2,
      })
    );
    // Rusted end collars
    siloGroup.add(makeMesh(createGroundedCylinder(1.33, 1.33, 0.25, 18, 2.2), rust, { x: 2.8, y: 2.1, z: tz, rz: -Math.PI / 2 }));
    siloGroup.add(makeMesh(createGroundedCylinder(1.33, 1.33, 0.25, 18, 2.2), rust, { x: 11.2, y: 2.1, z: tz, rz: -Math.PI / 2 }));
  }
  // Vertical surge silo
  siloGroup.add(makeMesh(createScaledBox(3.4, 0.45, 3.4, 2.6, true), smoothConc, { x: 13.0, y: 0, z: -30.5 }));
  siloGroup.add(makeMesh(createGroundedCylinder(1.45, 1.45, 7.6, 18, 3.2), galv, { x: 13.0, y: 0.45, z: -30.5 }));
  siloGroup.add(makeMesh(createGroundedCylinder(0.28, 1.5, 0.85, 18, 2.4), rust, { x: 13.0, y: 8.05, z: -30.5 }));

  group.add(siloGroup);
  return group;
}
