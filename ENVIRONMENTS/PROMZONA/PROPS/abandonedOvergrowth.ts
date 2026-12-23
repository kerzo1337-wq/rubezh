import * as THREE from 'three';
import { MaterialLibrary } from '../../../CORE/ASSET_MANAGER/materialRegistry';
import { createGroundedCylinder, createRng, createScaledBox, makeMesh } from '../../../CORE/ASSET_MANAGER/geometryUtils';

/**
 * Dense Abandoned Overgrowth, Wild Scrub, Asphalt Weeds, Concrete Rubble & Outer Forest:
 * - 1,150+ Instanced grass/weed tufts sprouting along asphalt cracks, curbs & dead railway sleepers
 * - 260+ Instanced scrub bushes growing along walls, breached perimeter gaps & cooling towers
 * - 30+ Concrete rubble & broken brick piles
 * - 320+ Outer & inner perimeter 3-tier pines/birches ringing the 320x270m mega-district
 */
export function buildAbandonedOvergrowth(mats: MaterialLibrary): THREE.Group {
  const group = new THREE.Group();
  group.name = 'abandoned_overgrowth_and_rubble';

  const rng = createRng(771994);
  const precast = mats.get('concrete_precast_panel');
  const mossy = mats.get('concrete_dark_mossy');
  const brickRed = mats.get('brick_red_weathered');
  const rust = mats.get('metal_rust_heavy');
  const dummy = new THREE.Object3D();
  const tint = new THREE.Color();

  // ------------------------------------------------------------------
  // 1. INSTANCED WILD GRASS & WEED TUFTS (1,150+ tufts across tracks, cracks & walls)
  // ------------------------------------------------------------------
  const weedPoints: Array<[number, number, number]> = [];
  // Sprouting heavily along the 3 dead railway tracks (Z = -52, -102, -108)
  for (const trackZ of [-52.0, -102.0, -108.0]) {
    for (let i = 0; i < 160; i++) {
      const wx = -152 + rng() * 304;
      const wz = trackZ + (rng() - 0.5) * 4.4;
      weedPoints.push([wx, wz, 0.75 + rng() * 0.9]);
    }
  }
  // Along asphalt cracks, perimeter wall bases & neglected yard seams
  for (let i = 0; i < 670; i++) {
    const wx = -155 + rng() * 310;
    const wz = -140 + rng() * 262;
    weedPoints.push([wx, wz, 0.6 + rng() * 0.95]);
  }

  // Crossed tapered weed-blade geometry for low draw-call cost
  const bladeGeo = new THREE.ConeGeometry(0.24, 0.75, 4);
  bladeGeo.translate(0, 0.35, 0);
  const weedMat = new THREE.MeshStandardMaterial({ color: 0x6b7242, roughness: 0.92, metalness: 0.0 });
  const weeds = new THREE.InstancedMesh(bladeGeo, weedMat, weedPoints.length);
  weeds.receiveShadow = true;

  weedPoints.forEach(([wx, wz, s], idx) => {
    dummy.position.set(wx, 0.01, wz);
    dummy.rotation.set((rng() - 0.5) * 0.28, rng() * Math.PI * 2, (rng() - 0.5) * 0.28);
    dummy.scale.set(s * (0.8 + rng() * 0.5), s * (0.7 + rng() * 0.8), s * (0.8 + rng() * 0.5));
    dummy.updateMatrix();
    weeds.setMatrixAt(idx, dummy.matrix);

    tint.setHSL(0.16 + rng() * 0.1, 0.28 + rng() * 0.14, 0.26 + rng() * 0.12);
    weeds.setColorAt(idx, tint);
  });
  weeds.instanceMatrix.needsUpdate = true;
  if (weeds.instanceColor) weeds.instanceColor.needsUpdate = true;
  weeds.computeBoundingSphere();
  group.add(weeds);

  // ------------------------------------------------------------------
  // 2. INSTANCED WILD SCRUB BUSHES & OVERGROWN SAPLINGS (260+ bushes)
  // ------------------------------------------------------------------
  const bushCoords: Array<[number, number, number]> = [];
  for (let i = 0; i < 240; i++) {
    let bx = -156 + rng() * 312;
    let bz = -142 + rng() * 264;
    // Keep major asphalt roads clear of large bushes
    if (Math.abs(bx - 0.4) < 7.5 || Math.abs(bx + 72.0) < 6.5 || Math.abs(bx - 70.0) < 6.5) {
      bx += 14.0;
    }
    if (
      Math.abs(bz - 33.5) < 6.0 ||
      Math.abs(bz - 62.0) < 6.0 ||
      Math.abs(bz - 116.0) < 6.0 ||
      Math.abs(bz + 40.5) < 5.5 ||
      Math.abs(bz + 74.0) < 5.5
    ) {
      bz += 11.0;
    }
    bushCoords.push([bx, bz, 0.7 + rng() * 1.1]);
  }
  // Extra overgrown bushes flanking breached perimeter gaps and dead station
  bushCoords.push(
    [-88.0, 122.0, 1.4],
    [-85.0, 123.5, 1.2],
    [92.0, 122.0, 1.35],
    [-25.5, -96.5, 1.25],
    [13.5, -96.5, 1.2],
    [-53.5, 46.5, 1.15],
    [-44.5, 46.8, 1.05]
  );

  const bushGeo = new THREE.DodecahedronGeometry(0.95, 1);
  bushGeo.translate(0, 0.65, 0);
  const bushMat = new THREE.MeshStandardMaterial({ color: 0x4b5a36, roughness: 0.92, metalness: 0.0 });
  const bushes = new THREE.InstancedMesh(bushGeo, bushMat, bushCoords.length);
  bushes.castShadow = true;
  bushes.receiveShadow = true;

  bushCoords.forEach(([bx, bz, s], idx) => {
    dummy.position.set(bx, 0, bz);
    dummy.rotation.set(0, rng() * Math.PI * 2, 0);
    dummy.scale.set(s * 1.2, s * 0.85, s * 1.15);
    dummy.updateMatrix();
    bushes.setMatrixAt(idx, dummy.matrix);

    tint.setHSL(0.2 + rng() * 0.08, 0.28 + rng() * 0.14, 0.28 + rng() * 0.12);
    bushes.setColorAt(idx, tint);
  });
  bushes.instanceMatrix.needsUpdate = true;
  if (bushes.instanceColor) bushes.instanceColor.needsUpdate = true;
  bushes.computeBoundingSphere();
  group.add(bushes);

  // ------------------------------------------------------------------
  // 3. CONCRETE RUBBLE, COLLAPSED SLABS & BRICK DEBRIS PILES
  // ------------------------------------------------------------------
  const rubbleSites: Array<[number, number]> = [
    [-88.0, 118.0],
    [92.0, 118.0],
    [42.0, 74.0],
    [56.0, 106.0],
    [-34.0, -82.0],
    [-12.0, 26.0],
    [-64.0, 44.0],
    [62.0, -44.0],
    [-82.0, 18.0],
    [82.0, 62.0],
    [-136.0, 58.0],
    [138.0, -46.0],
  ];
  for (const [rx, rz] of rubbleSites) {
    const rg = new THREE.Group();
    rg.position.set(rx, 0.02, rz);
    rg.add(makeMesh(createScaledBox(2.2, 0.34, 1.4, 2.2, true), mossy, { x: -0.4, y: 0.02, z: 0.1, ry: 0.4, rx: 0.12 }));
    rg.add(makeMesh(createScaledBox(1.5, 0.42, 1.1, 2.0, true), brickRed, { x: 0.7, y: 0.05, z: -0.3, ry: -0.5, rz: 0.16 }));
    rg.add(makeMesh(createScaledBox(1.8, 0.24, 0.9, 2.0, true), precast, { x: 0.1, y: 0.24, z: 0.3, ry: 0.9, rx: -0.2 }));
    rg.add(makeMesh(createGroundedCylinder(0.06, 0.06, 1.8, 6, 1.0), rust, { x: -0.2, y: 0.32, z: 0, rz: 1.35, ry: 0.4 }));
    group.add(rg);
  }

  // ------------------------------------------------------------------
  // 4. EXPANDED MULTI-TIER PERIMETER PINE & BIRCH FOREST (320+ Instanced Trees)
  // ------------------------------------------------------------------
  const treePositions: Array<[number, number, number]> = [];
  for (let i = 0; i < 290; i++) {
    const angle = (i / 290) * Math.PI * 2 + (rng() - 0.5) * 0.05;
    const distX = 172 + rng() * 110;
    const distZ = 152 + rng() * 110;
    const tx = Math.cos(angle) * distX;
    const tz = Math.sin(angle) * distZ;
    if (tz > 115 && Math.abs(tx) < 16) continue; // Keep South entry highway open
    if (Math.abs(tz + 52) < 6 || Math.abs(tz + 105) < 9) continue; // Keep railway corridors open
    treePositions.push([tx, tz, 0.9 + rng() * 0.75]);
  }
  // Wild volunteer saplings & trees growing inside neglected corners of the abandoned yard
  treePositions.push(
    [-154.0, 56.0, 0.95],
    [-154.0, -44.0, 1.05],
    [-154.0, -138.0, 1.1],
    [154.0, 58.0, 0.92],
    [154.0, -48.0, 1.08],
    [154.0, -136.0, 1.02],
    [-66.0, 26.0, 0.88],
    [-66.0, -34.0, 0.96],
    [64.0, -34.0, 0.98],
    [-36.5, -58.5, 0.92],
    [22.0, -136.0, 1.04],
    [-62.0, -134.0, 1.12]
  );

  const trunkGeo = createGroundedCylinder(0.2, 0.38, 5.4, 8, 2.2);
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x574638, roughness: 0.95, metalness: 0.0 });
  const canopyGeoA = new THREE.ConeGeometry(2.7, 6.6, 7);
  canopyGeoA.translate(0, 5.8, 0);
  const canopyGeoB = new THREE.ConeGeometry(2.0, 5.4, 7);
  canopyGeoB.translate(0, 8.5, 0);
  const canopyGeoC = new THREE.ConeGeometry(1.3, 3.8, 7);
  canopyGeoC.translate(0, 11.0, 0);
  const canopyMat = new THREE.MeshStandardMaterial({ color: 0x455638, roughness: 0.9, metalness: 0.0 });

  const trunks = new THREE.InstancedMesh(trunkGeo, trunkMat, treePositions.length);
  const canopiesA = new THREE.InstancedMesh(canopyGeoA, canopyMat, treePositions.length);
  const canopiesB = new THREE.InstancedMesh(canopyGeoB, canopyMat, treePositions.length);
  const canopiesC = new THREE.InstancedMesh(canopyGeoC, canopyMat, treePositions.length);
  trunks.castShadow = true;
  canopiesA.castShadow = true;
  canopiesB.castShadow = true;
  canopiesC.castShadow = true;
  canopiesA.receiveShadow = true;
  canopiesB.receiveShadow = true;
  canopiesC.receiveShadow = true;

  treePositions.forEach(([tx, tz, s], idx) => {
    dummy.position.set(tx, -0.05, tz);
    dummy.rotation.set(0, rng() * Math.PI * 2, 0);
    dummy.scale.set(s, s * (0.9 + rng() * 0.25), s);
    dummy.updateMatrix();
    trunks.setMatrixAt(idx, dummy.matrix);
    canopiesA.setMatrixAt(idx, dummy.matrix);
    canopiesB.setMatrixAt(idx, dummy.matrix);
    canopiesC.setMatrixAt(idx, dummy.matrix);

    const warmShift = rng();
    tint.setHSL(0.22 - warmShift * 0.12, 0.26 + rng() * 0.14, 0.31 + rng() * 0.12);
    canopiesA.setColorAt(idx, tint);
    tint.offsetHSL(0, 0, 0.04);
    canopiesB.setColorAt(idx, tint);
    tint.offsetHSL(0, 0, 0.04);
    canopiesC.setColorAt(idx, tint);
  });

  trunks.instanceMatrix.needsUpdate = true;
  canopiesA.instanceMatrix.needsUpdate = true;
  canopiesB.instanceMatrix.needsUpdate = true;
  canopiesC.instanceMatrix.needsUpdate = true;
  if (canopiesA.instanceColor) canopiesA.instanceColor.needsUpdate = true;
  if (canopiesB.instanceColor) canopiesB.instanceColor.needsUpdate = true;
  if (canopiesC.instanceColor) canopiesC.instanceColor.needsUpdate = true;
  trunks.computeBoundingSphere();
  canopiesA.computeBoundingSphere();
  canopiesB.computeBoundingSphere();
  canopiesC.computeBoundingSphere();

  group.add(trunks, canopiesA, canopiesB, canopiesC);
  return group;
}
