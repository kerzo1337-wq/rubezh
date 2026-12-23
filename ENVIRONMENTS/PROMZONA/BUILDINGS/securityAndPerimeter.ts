import * as THREE from 'three';
import { MaterialLibrary } from '../../../CORE/ASSET_MANAGER/materialRegistry';
import { ProceduralSignage } from '../../../CORE/ASSET_MANAGER/proceduralAssets';
import { createGroundedCylinder, createScaledBox, makeMesh } from '../../../CORE/ASSET_MANAGER/geometryUtils';
import { LightingSystemHandle } from '../LIGHTING/lightingSystem';

/**
 * Derelict Security Checkpoint Gatehouse ("SEVER CORP — КПП ЗАКРЫТ"),
 * 320m x 270m PO-2 Precast Perimeter Wall with collapsed/breached sections,
 * and 4 Unpowered Steel Lattice Security Watchtowers at the outer corners.
 */
export function buildSecurityAndPerimeter(
  mats: MaterialLibrary,
  signage: ProceduralSignage,
  lighting: LightingSystemHandle
): THREE.Group {
  const group = new THREE.Group();
  group.name = 'security_and_perimeter';

  const precast = mats.get('concrete_precast_panel');
  const smoothConc = mats.get('concrete_slab_smooth');
  const plasterCream = mats.get('plaster_cream_aged');
  const plasterOlive = mats.get('plaster_olive_grey');
  const charcoal = mats.get('metal_charcoal_matte');
  const riveted = mats.get('metal_riveted_bluegrey');
  const slateMetal = mats.get('metal_slate_matte');
  const corrugated = mats.get('metal_corrugated');
  const grating = mats.get('metal_grating');
  const rust = mats.get('metal_rust_heavy');
  const galv = mats.get('metal_galvanized');
  const quarryTile = mats.get('tile_quarry_ochre');
  const walnut = mats.get('wood_walnut_grain');
  const planks = mats.get('wood_planks_light');
  const osb = mats.get('wood_osb_chipboard');
  const hazardMat = signage.createHazardStripeMaterial(4, true);

  // 1. Instanced Precast PO-2 Perimeter Fence Panels (X: -160..+160, Z: -145..+125)
  // Includes deliberate breached/missing gaps for abandoned feel!
  const panelSegments: Array<{ x: number; z: number; rotY: number; tilt?: number }> = [];

  // South wall at Z = 125 (open main gate X: -7.5..+7.5; breached gap around X: -88)
  for (let x = -158.0; x <= -10.0; x += 4.0) {
    if (Math.abs(x + 88) < 5) continue;
    panelSegments.push({ x, z: 125.0, rotY: 0, tilt: Math.abs(x + 80) < 4 ? 0.14 : 0 });
  }
  for (let x = 14.0; x <= 158.0; x += 4.0) {
    if (Math.abs(x - 92) < 4.5) continue;
    panelSegments.push({ x, z: 125.0, rotY: 0, tilt: Math.abs(x - 84) < 4 ? -0.12 : 0 });
  }
  // North wall at Z = -145 (breached around X = +24)
  for (let x = -158.0; x <= 158.0; x += 4.0) {
    if (Math.abs(x - 24) < 5) continue;
    panelSegments.push({ x, z: -145.0, rotY: 0 });
  }
  // East wall at X = +160 (leaving rail corridor gaps at Z=-52 and Z=-105)
  for (let z = -143.0; z <= 123.0; z += 4.0) {
    if (Math.abs(z + 52.0) < 3.6 || Math.abs(z + 105.0) < 6.5) continue;
    panelSegments.push({ x: 160.0, z, rotY: Math.PI / 2 });
  }
  // West wall at X = -160 (leaving rail corridor gaps at Z=-52 and Z=-105)
  for (let z = -143.0; z <= 123.0; z += 4.0) {
    if (Math.abs(z + 52.0) < 3.6 || Math.abs(z + 105.0) < 6.5) continue;
    panelSegments.push({ x: -160.0, z, rotY: Math.PI / 2 });
  }

  const panelGeo = createScaledBox(3.75, 2.95, 0.24, 4.0, true);
  const postGeo = createScaledBox(0.34, 3.25, 0.38, 2.4, true);
  const armGeo = createScaledBox(0.08, 0.65, 0.08, 1.0, true);
  const panelInst = new THREE.InstancedMesh(panelGeo, precast, panelSegments.length);
  const postInst = new THREE.InstancedMesh(postGeo, smoothConc, panelSegments.length + 2);
  const armInst = new THREE.InstancedMesh(armGeo, rust, panelSegments.length);
  panelInst.castShadow = true;
  panelInst.receiveShadow = true;
  postInst.castShadow = true;
  postInst.receiveShadow = true;

  const dummy = new THREE.Object3D();
  panelSegments.forEach((seg, idx) => {
    dummy.position.set(seg.x, 0.0, seg.z);
    dummy.rotation.set(seg.tilt ?? 0, seg.rotY, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    panelInst.setMatrixAt(idx, dummy.matrix);

    const offsetX = seg.rotY === 0 ? 1.98 : 0;
    const offsetZ = seg.rotY === 0 ? 0 : 1.98;
    dummy.position.set(seg.x + offsetX, 0.0, seg.z + offsetZ);
    dummy.rotation.set(0, seg.rotY, 0);
    dummy.updateMatrix();
    postInst.setMatrixAt(idx, dummy.matrix);

    dummy.position.set(seg.x + offsetX, 3.2, seg.z + offsetZ);
    dummy.rotation.set(0.35, seg.rotY, 0);
    dummy.updateMatrix();
    armInst.setMatrixAt(idx, dummy.matrix);
  });
  dummy.position.set(-7.6, 0, 125.0);
  dummy.rotation.set(0, 0, 0);
  dummy.updateMatrix();
  postInst.setMatrixAt(panelSegments.length, dummy.matrix);
  dummy.position.set(7.8, 0, 125.0);
  dummy.updateMatrix();
  postInst.setMatrixAt(panelSegments.length + 1, dummy.matrix);

  panelInst.instanceMatrix.needsUpdate = true;
  postInst.instanceMatrix.needsUpdate = true;
  armInst.instanceMatrix.needsUpdate = true;
  panelInst.computeBoundingSphere();
  postInst.computeBoundingSphere();
  armInst.computeBoundingSphere();
  group.add(panelInst, postInst, armInst);

  // Fallen broken concrete slabs lying at breached wall gaps
  for (const [fx, fz, ry] of [
    [-88.0, 124.5, 0.35],
    [92.0, 125.4, -0.25],
    [24.0, -144.6, 0.42],
  ]) {
    group.add(makeMesh(createScaledBox(3.6, 0.24, 2.7, 3.8, true), precast, { x: fx, y: 0.04, z: fz, ry, rx: 0.06 }));
  }

  // 2. Rusted, Partially Derailed Sliding Steel Gate at South Entry (Z = 125.0)
  group.add(makeMesh(createScaledBox(1.15, 3.8, 1.15, 2.8, true), smoothConc, { x: -7.5, y: 0, z: 125.0 }));
  group.add(makeMesh(createScaledBox(1.15, 3.8, 1.15, 2.8, true), smoothConc, { x: 7.5, y: 0, z: 125.0 }));

  const gateLeaf = new THREE.Group();
  gateLeaf.position.set(-10.2, 0.14, 124.3);
  gateLeaf.rotation.y = 0.09; // Slightly derailed/stuck open
  gateLeaf.add(makeMesh(createScaledBox(7.2, 2.75, 0.14, 3.0, true), rust));
  gateLeaf.add(makeMesh(createScaledBox(7.2, 0.24, 0.18, 2.0, true), charcoal, { y: 2.6 }));
  gateLeaf.add(makeMesh(createScaledBox(7.2, 0.34, 0.17, 1.2, true), hazardMat, { y: 0.25 }));
  group.add(gateLeaf);

  // Broken/bent boom gate arm
  group.add(makeMesh(createScaledBox(0.55, 1.15, 0.55, 1.8, true), hazardMat, { x: 6.8, y: 0, z: 122.6 }));
  group.add(makeMesh(createScaledBox(5.4, 0.14, 0.09, 1.5, false), hazardMat, { x: 4.3, y: 1.55, z: 122.6, rz: -0.18 }));

  // 3. Derelict Unpowered Guardhouse Booth at Z = 124.5
  const gx = 10.8;
  const gz = 124.5;
  const guardGroup = new THREE.Group();
  guardGroup.name = 'guardhouse_booth';

  guardGroup.add(makeMesh(createScaledBox(4.8, 0.18, 4.8, 2.6, true), quarryTile, { cast: false, receive: true, x: gx, y: 0, z: gz }));
  guardGroup.add(makeMesh(createScaledBox(4.8, 1.22, 0.28, 3.4, true), plasterOlive, { x: gx, y: 0.1, z: gz - 2.26 }));
  guardGroup.add(makeMesh(createScaledBox(4.8, 1.22, 0.28, 3.4, true), plasterOlive, { x: gx, y: 0.1, z: gz + 2.26 }));
  guardGroup.add(makeMesh(createScaledBox(0.28, 1.22, 4.8, 3.4, true), plasterOlive, { x: gx - 2.26, y: 0.1, z: gz }));
  guardGroup.add(makeMesh(createScaledBox(0.28, 1.22, 4.8, 3.4, true), plasterOlive, { x: gx + 2.26, y: 0.1, z: gz }));
  for (const [px, pz] of [
    [gx - 2.22, gz - 2.22],
    [gx + 2.22, gz - 2.22],
    [gx - 2.22, gz + 2.22],
    [gx + 2.22, gz + 2.22],
  ]) {
    guardGroup.add(makeMesh(createScaledBox(0.42, 1.75, 0.42, 3.0, true), plasterCream, { x: px, y: 1.3, z: pz }));
  }

  const guardGlass = new THREE.MeshStandardMaterial({
    color: 0x26323a,
    transparent: true,
    opacity: 0.48,
    roughness: 0.26,
    metalness: 0.25,
    depthWrite: false,
  });
  guardGroup.add(makeMesh(createScaledBox(4.0, 1.55, 0.06, 2.0, true), guardGlass, { cast: false, receive: false, x: gx, y: 1.32, z: gz - 2.24 }));
  guardGroup.add(makeMesh(createScaledBox(4.0, 1.55, 0.06, 2.0, true), guardGlass, { cast: false, receive: false, x: gx, y: 1.32, z: gz + 2.24 }));
  guardGroup.add(makeMesh(createScaledBox(0.06, 1.55, 4.0, 2.0, true), guardGlass, { cast: false, receive: false, x: gx - 2.24, y: 1.32, z: gz }));
  guardGroup.add(makeMesh(createScaledBox(0.06, 1.55, 4.0, 2.0, true), guardGlass, { cast: false, receive: false, x: gx + 2.24, y: 1.32, z: gz }));

  // Wooden plank barricades nailed across front guardhouse windows
  guardGroup.add(makeMesh(createScaledBox(3.8, 0.22, 0.08, 1.8, true), planks, { x: gx, y: 1.72, z: gz + 2.34, rz: 0.09 }));
  guardGroup.add(makeMesh(createScaledBox(3.8, 0.22, 0.08, 1.8, true), osb, { x: gx, y: 2.18, z: gz + 2.34, rz: -0.07 }));

  guardGroup.add(makeMesh(createScaledBox(7.2, 0.38, 6.4, 3.4, true), slateMetal, { x: gx - 0.85, y: 3.02, z: gz }));
  guardGroup.add(makeMesh(createScaledBox(7.35, 0.12, 6.55, 3.0, true), charcoal, { x: gx - 0.85, y: 3.38, z: gz }));
  guardGroup.add(makeMesh(createScaledBox(2.4, 0.08, 0.9, 2.0, true), walnut, { x: gx - 0.3, y: 0.96, z: gz - 1.1 }));

  // Dead unpowered ceiling fixture (registered so Dusk only gives ultra-faint residual or off)
  const boothLampMat = new THREE.MeshStandardMaterial({ color: 0x626668, emissive: 0x775533, emissiveIntensity: 0.0 });
  guardGroup.add(makeMesh(new THREE.BoxGeometry(0.95, 0.08, 0.24), boothLampMat, { cast: false, receive: false, x: gx, y: 2.94, z: gz }));
  const boothLight = new THREE.PointLight(0xffb566, 2.5, 9, 2);
  boothLight.position.set(gx, 2.7, gz);
  guardGroup.add(boothLight);
  lighting.registerInteriorLamp(boothLight, 2.5, boothLampMat, 0.2);

  const severSign = signage.createSignMaterial('SEVER CORP · ЗАКРЫТ', 'КПП-04 · DECOMMISSIONED SECTOR', {
    bg: '#23282c',
    fg: '#d7d1c4',
    accent: '#a34832',
    emblem: 'shield',
  });
  const signSouth = new THREE.Mesh(new THREE.PlaneGeometry(6.0, 1.2), severSign);
  signSouth.position.set(gx - 0.85, 3.98, gz + 3.06);
  guardGroup.add(makeMesh(createScaledBox(6.2, 1.38, 0.18, 2.2, true), charcoal, { x: gx - 0.85, y: 3.32, z: gz + 2.96 }));
  guardGroup.add(signSouth);

  for (const [bx, bz] of [
    [6.6, 127.0],
    [6.6, 120.5],
    [-6.5, 127.0],
    [-6.5, 121.0],
  ]) {
    guardGroup.add(makeMesh(createGroundedCylinder(0.18, 0.21, 0.92, 12, 1.2), smoothConc, { x: bx, y: 0, z: bz }));
    guardGroup.add(makeMesh(createGroundedCylinder(0.185, 0.185, 0.18, 12, 1.0), hazardMat, { x: bx, y: 0.65, z: bz }));
  }
  group.add(guardGroup);

  // 4. Four Unpowered Steel Lattice Security Watchtowers (Outer Perimeter Corners)
  const buildWatchtower = (tx: number, tz: number, rotY: number) => {
    const wt = new THREE.Group();
    wt.name = 'security_watchtower';
    wt.position.set(tx, 0, tz);
    wt.rotation.y = rotY;
    const towerH = 8.4;

    for (const [fx, fz] of [
      [-1.5, -1.5],
      [1.5, -1.5],
      [-1.5, 1.5],
      [1.5, 1.5],
    ]) {
      wt.add(makeMesh(createScaledBox(0.55, 0.45, 0.55, 1.8, true), smoothConc, { x: fx, y: -0.05, z: fz }));
      wt.add(makeMesh(createScaledBox(0.16, towerH, 0.16, 2.0, true), rust, { x: fx, y: 0.3, z: fz }));
    }
    for (const by of [2.8, 5.6]) {
      wt.add(makeMesh(createScaledBox(3.1, 0.12, 0.12, 2.0, true), charcoal, { y: by, z: -1.5 }));
      wt.add(makeMesh(createScaledBox(3.1, 0.12, 0.12, 2.0, true), charcoal, { y: by, z: 1.5 }));
      wt.add(makeMesh(createScaledBox(0.12, 0.12, 3.1, 2.0, true), charcoal, { x: -1.5, y: by }));
      wt.add(makeMesh(createScaledBox(0.12, 0.12, 3.1, 2.0, true), charcoal, { x: 1.5, y: by }));
    }
    wt.add(makeMesh(createScaledBox(4.2, 0.16, 4.2, 1.2, true), grating, { y: towerH }));
    for (const r of [-2.0, 2.0]) {
      wt.add(makeMesh(createScaledBox(4.1, 0.06, 0.06, 1.2, true), rust, { y: towerH + 1.05, z: r }));
      wt.add(makeMesh(createScaledBox(0.06, 0.06, 4.1, 1.2, true), rust, { x: r, y: towerH + 1.05 }));
    }
    wt.add(makeMesh(createScaledBox(2.5, 1.05, 2.5, 2.0, true), planks, { y: towerH + 0.16 }));
    wt.add(makeMesh(createScaledBox(2.3, 1.1, 2.3, 2.0, true), guardGlass, { cast: false, receive: false, y: towerH + 1.2 }));
    wt.add(makeMesh(createScaledBox(3.4, 0.18, 3.4, 2.4, true), corrugated, { y: towerH + 2.55, rx: 0.08 }));
    for (const lx of [-0.22, 0.22]) {
      wt.add(makeMesh(createGroundedCylinder(0.03, 0.03, towerH + 0.8, 6, 1.0), charcoal, { x: lx, y: 0, z: -1.75 }));
    }
    for (let ly = 0.5; ly < towerH + 0.6; ly += 0.5) {
      wt.add(makeMesh(createScaledBox(0.46, 0.04, 0.04, 1.0, true), galv, { x: 0, y: ly, z: -1.75 }));
    }
    // Dead unlit searchlight housing
    wt.add(makeMesh(createGroundedCylinder(0.22, 0.24, 0.35, 12, 1.0), charcoal, { x: 1.85, y: towerH + 1.25, z: 1.85, rx: Math.PI / 2 }));
    group.add(wt);
  };

  buildWatchtower(-151.0, 117.0, 0.72);
  buildWatchtower(151.0, 117.0, -0.72);
  buildWatchtower(-151.0, -137.0, 2.35);
  buildWatchtower(151.0, -137.0, -2.35);

  return group;
}
