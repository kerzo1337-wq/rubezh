import * as THREE from 'three';
import { MaterialLibrary } from '../../../CORE/ASSET_MANAGER/materialRegistry';
import { ProceduralSignage } from '../../../CORE/ASSET_MANAGER/proceduralAssets';
import { createGroundedCylinder, createScaledBox, makeMesh } from '../../../CORE/ASSET_MANAGER/geometryUtils';
import { LightingSystemHandle } from '../LIGHTING/lightingSystem';

/**
 * H. DECOMMISSIONED FUELING STATION ("АЗС-04 · ЗАКРЫТО / НЕ РАБОТАЕТ")
 * Non-operational abandoned motor-pool refueling depot at (X: -49, Z: 42):
 * - Unlit weathered steel canopy, wooden plank barricades across pumps
 * - Dead unlit dispenser dials, one tilted broken dispenser housing
 * - Overturned rusty fuel barrel & abandoned rusted fire shield
 */
export function buildFuelStation(
  mats: MaterialLibrary,
  signage: ProceduralSignage,
  _lighting: LightingSystemHandle
): THREE.Group {
  const group = new THREE.Group();
  group.name = 'fuel_station_sector';

  const charcoal = mats.get('metal_charcoal_matte');
  const slateMetal = mats.get('metal_slate_matte');
  const corrugated = mats.get('metal_corrugated');
  const smoothConc = mats.get('concrete_slab_smooth');
  const galv = mats.get('metal_galvanized');
  const rust = mats.get('metal_rust_heavy');
  const olive = mats.get('metal_olive_painted');
  const brushed = mats.get('metal_brushed_aluminum');
  const planks = mats.get('wood_planks_light');
  const osb = mats.get('wood_osb_chipboard');
  const hazardMat = signage.createHazardStripeMaterial(4, true);

  const fx = -49.0;
  const fz = 42.0;

  // 1. Cracked Concrete Fueling Apron & Raised Dispenser Island
  group.add(makeMesh(createScaledBox(14.5, 0.06, 10.5, 4.4, true), mats.get('concrete_tire_marked'), { cast: false, receive: true, x: fx, y: 0, z: fz }));
  group.add(makeMesh(createScaledBox(7.2, 0.22, 2.2, 3.0, true), smoothConc, { x: fx, y: 0.04, z: fz }));
  group.add(makeMesh(createScaledBox(7.25, 0.08, 2.25, 1.4, true), hazardMat, { x: fx, y: 0.04, z: fz }));

  // 2. Twin Steel Canopy Columns + Weathered Unpowered Canopy Roof
  for (const cx of [fx - 2.6, fx + 2.6]) {
    group.add(makeMesh(createScaledBox(0.36, 4.6, 0.36, 2.2, true), rust, { x: cx, y: 0.22, z: fz }));
    group.add(makeMesh(createScaledBox(0.54, 0.24, 0.54, 1.6, true), hazardMat, { x: cx, y: 0.22, z: fz }));
  }
  group.add(makeMesh(createScaledBox(12.8, 0.52, 7.6, 3.2, true), slateMetal, { x: fx, y: 4.75, z: fz }));
  group.add(makeMesh(createScaledBox(12.4, 0.16, 7.2, 3.0, true), corrugated, { x: fx, y: 5.26, z: fz }));

  // Closed / Out-of-Service Canopy Fascia Sign ("АЗС-04 · НЕ РАБОТАЕТ")
  const fuelSign = signage.createSignMaterial('АЗС-04 · ЗАКРЫТО', 'DECOMMISSIONED · NO FUEL / POWER OFF', {
    bg: '#23272b',
    fg: '#d8d0c2',
    accent: '#a23828',
    emblem: 'none',
  });
  const signSouth = new THREE.Mesh(new THREE.PlaneGeometry(8.2, 0.92), fuelSign);
  signSouth.position.set(fx, 5.02, fz + 3.82);
  const signNorth = new THREE.Mesh(new THREE.PlaneGeometry(8.2, 0.92), fuelSign);
  signNorth.position.set(fx, 5.02, fz - 3.82);
  signNorth.rotation.y = Math.PI;
  group.add(signSouth, signNorth);

  // Dead unpowered ceiling lamp fixtures (no emission, power cut!)
  const deadLampMat = new THREE.MeshStandardMaterial({ color: 0x5c6064, roughness: 0.65, metalness: 0.2 });
  for (const lx of [fx - 3.4, fx + 3.4]) {
    group.add(makeMesh(new THREE.BoxGeometry(1.4, 0.08, 0.45), deadLampMat, { cast: false, receive: false, x: lx, y: 4.7, z: fz }));
  }

  // 3. Dead, Weathered Fuel Dispenser Pumps (Unlit Dials, One Tilted, Boarded Over)
  const pumpPaint = new THREE.MeshStandardMaterial({ color: 0x7d3c2e, roughness: 0.72, metalness: 0.3 });
  const deadDialFace = new THREE.MeshStandardMaterial({ color: 0x45494d, roughness: 0.45, metalness: 0.2 });
  const pumpConfigs = [
    { px: fx - 1.1, tiltZ: 0.0 },
    { px: fx + 1.1, tiltZ: -0.09 }, // Slightly knocked askew
  ];
  for (const { px, tiltZ } of pumpConfigs) {
    const p = new THREE.Group();
    p.position.set(px, 0.24, fz);
    p.rotation.z = tiltZ;
    p.add(makeMesh(createScaledBox(0.86, 1.58, 0.56, 1.6, true), pumpPaint));
    p.add(makeMesh(createScaledBox(0.92, 0.14, 0.62, 1.4, true), brushed, { y: 1.58 }));
    p.add(makeMesh(createScaledBox(0.62, 0.42, 0.59, 1.0, true), deadDialFace, { y: 0.98 }));
    p.add(makeMesh(createGroundedCylinder(0.03, 0.03, 0.72, 8, 1.0), charcoal, { x: 0.48, y: 0.6, z: 0, rz: 0.24 }));
    group.add(p);
  }

  // Wooden Barricade Planks nailed across the closed dispenser lanes
  group.add(makeMesh(createScaledBox(6.6, 0.2, 0.08, 1.8, true), planks, { x: fx, y: 1.05, z: fz + 1.25, rz: 0.04 }));
  group.add(makeMesh(createScaledBox(6.4, 0.22, 0.08, 1.8, true), osb, { x: fx, y: 1.02, z: fz - 1.25, rz: -0.05 }));

  // Crash Bollards
  for (const [bx, bz] of [
    [fx - 3.7, fz - 1.1],
    [fx - 3.7, fz + 1.1],
    [fx + 3.7, fz - 1.1],
    [fx + 3.7, fz + 1.1],
  ]) {
    group.add(makeMesh(createGroundedCylinder(0.14, 0.15, 0.95, 10, 1.0), hazardMat, { x: bx, y: 0.04, z: bz }));
  }

  // 4. Rusted Vent Pipes + Fire Shield + Overturned Barrel
  for (const vx of [fx - 6.2, fx - 5.4, fx - 4.6]) {
    group.add(makeMesh(createGroundedCylinder(0.32, 0.34, 0.08, 12, 1.0), rust, { x: vx, y: 0.05, z: fz + 3.6 }));
    group.add(makeMesh(createGroundedCylinder(0.055, 0.055, 3.6, 8, 1.4), galv, { x: vx, y: 0.05, z: fz + 4.4 }));
    group.add(makeMesh(createGroundedCylinder(0.12, 0.06, 0.15, 8, 1.0), rust, { x: vx, y: 3.65, z: fz + 4.4 }));
  }

  const fireRed = new THREE.MeshStandardMaterial({ color: 0x7d3026, roughness: 0.68, metalness: 0.25 });
  const shield = new THREE.Group();
  shield.position.set(fx + 6.4, 0.04, fz - 3.2);
  shield.rotation.y = -0.35;
  shield.add(makeMesh(createScaledBox(1.5, 0.58, 0.85, 1.4, true), fireRed));
  shield.add(makeMesh(createScaledBox(0.08, 1.75, 0.08, 1.2, true), charcoal, { x: -0.68, y: 0, z: -0.35 }));
  shield.add(makeMesh(createScaledBox(0.08, 1.75, 0.08, 1.2, true), charcoal, { x: 0.68, y: 0, z: -0.35 }));
  shield.add(makeMesh(createScaledBox(1.45, 1.05, 0.08, 1.4, true), fireRed, { y: 0.72, z: -0.35 }));
  shield.add(makeMesh(createGroundedCylinder(0.68, 0.68, 2.2, 14, 1.8), olive, { x: -2.4, y: 1.1, z: -1.8, rz: -Math.PI / 2 }));
  group.add(shield);

  // Overturned oil drum lying on fueling apron
  group.add(makeMesh(createGroundedCylinder(0.29, 0.29, 0.88, 14, 1.2), rust, { x: fx + 2.4, y: 0.32, z: fz + 3.1, rx: Math.PI / 2, ry: 0.65 }));

  return group;
}
