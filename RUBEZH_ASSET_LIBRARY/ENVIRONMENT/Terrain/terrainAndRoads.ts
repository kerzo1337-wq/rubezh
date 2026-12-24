import * as THREE from 'three';
import { MaterialLibrary } from '../../../CORE/ASSET_MANAGER/materialRegistry';
import { ProceduralSignage } from '../../../CORE/ASSET_MANAGER/proceduralAssets';
import { applyWorldBoxUVs, createGroundedCylinder, createScaledBox, makeMesh } from '../../../CORE/ASSET_MANAGER/geometryUtils';
import { DISTRICT_BOUNDS } from '../CONFIG/districtLayout';

export function buildTerrainAndRoads(mats: MaterialLibrary, signage: ProceduralSignage): THREE.Group {
  const group = new THREE.Group();
  group.name = 'terrain_and_roads';

  // 1. Vast Outer Terrain (2200x2200m) seamlessly blending into horizon haze & skybox
  const terrainGeo = new THREE.PlaneGeometry(DISTRICT_BOUNDS.terrainSize, DISTRICT_BOUNDS.terrainSize, 1, 1);
  terrainGeo.rotateX(-Math.PI / 2);
  applyWorldBoxUVs(terrainGeo, 11.0);
  group.add(
    makeMesh(terrainGeo, mats.get('dirt_compacted', { color: 0x9b9282 }), {
      cast: false,
      receive: true,
      y: -0.045,
      name: 'outer_terrain',
    })
  );

  // 2. Main 5x Expanded Compound Cracked Asphalt Pad (316m x 268m)
  group.add(
    makeMesh(createScaledBox(316, 0.04, 268, 5.8, true), mats.get('asphalt_cracked'), {
      cast: false,
      receive: true,
      x: 0,
      y: -0.022,
      z: -10,
      name: 'central_yard_asphalt',
    })
  );

  // 3. Full Interconnected Road Grid across 320x270m Mega-District
  const roadMat = mats.get('asphalt_fine');
  const addRoad = (name: string, x: number, z: number, w: number, d: number, y = -0.002) => {
    group.add(makeMesh(createScaledBox(w, 0.044, d, 5.2, true), roadMat, { cast: false, receive: true, x, y, z, name }));
  };

  addRoad('main_service_road', 0.4, 34.0, 10.6, 260, 0.0); // Main N-S avenue (Z: -96..+164)
  addRoad('east_west_avenue', 0, 33.5, 296, 8.6); // Central E-W boulevard
  addRoad('south_ring_boulevard', 0, 62.0, 296, 8.8); // South cross avenue
  addRoad('south_gate_plaza', 0, 116.0, 280, 9.2); // Inner perimeter south road
  addRoad('north_freight_lane', 0, -40.5, 296, 8.0); // Parallel to inner rail spur
  addRoad('north_station_avenue', 0, -74.0, 296, 8.4); // Dead station approach avenue
  addRoad('west_heavy_ring', -72.0, -5.0, 9.0, 240); // Separates Central Core & West Heavy Industry
  addRoad('east_logistics_ring', 70.0, -5.0, 9.0, 240); // Separates Central Core & East Chemical/Docks
  addRoad('west_motor_lane', -41.0, 12.0, 7.6, 86); // Motor-pool lane
  addRoad('east_service_lane', 39.5, 4.0, 7.4, 96); // East core service lane
  addRoad('outer_west_road', -150.0, -8.0, 7.2, 240); // West perimeter patrol lane
  addRoad('outer_east_road', 148.0, -8.0, 7.2, 240); // East perimeter patrol lane

  // Faded weathered painted road markings
  const markMat = signage.createRoadMarkingMaterial(true);
  markMat.map!.repeat.set(1, 52);
  group.add(makeMesh(new THREE.PlaneGeometry(0.45, 240).rotateX(-Math.PI / 2), markMat, { cast: false, receive: true, x: 0.4, y: 0.048, z: 34 }));

  const ewMarkMat = signage.createRoadMarkingMaterial(true);
  ewMarkMat.map!.repeat.set(1, 58);
  for (const rZ of [33.5, 62.0, -74.0]) {
    group.add(makeMesh(new THREE.PlaneGeometry(0.4, 284).rotateX(-Math.PI / 2), ewMarkMat, { cast: false, receive: true, x: 0, y: 0.047, z: rZ, ry: Math.PI / 2 }));
  }
  const nsRingMark = signage.createRoadMarkingMaterial(true);
  nsRingMark.map!.repeat.set(1, 46);
  for (const rX of [-72.0, 70.0]) {
    group.add(makeMesh(new THREE.PlaneGeometry(0.4, 224).rotateX(-Math.PI / 2), nsRingMark, { cast: false, receive: true, x: rX, y: 0.047, z: -5.0 }));
  }

  // 4. Concrete Slab Sidewalks, Curbs & Cobblestone Aprons
  const slabMat = mats.get('concrete_slabs');
  const addWalkway = (x: number, z: number, w: number, d: number, h = 0.12) => {
    group.add(makeMesh(createScaledBox(w, h, d, 4.2, true), slabMat, { cast: true, receive: true, x, y: 0.0, z }));
  };
  addWalkway(-16.8, -8.2, 23.8, 3.6, 0.12);
  addWalkway(8.5, -6.5, 6.2, 34.0, 0.12);
  addWalkway(-17.0, 29.2, 24.0, 3.0, 0.11);
  addWalkway(-118.0, 21.0, 48.0, 3.8, 0.12); // West 6-story Admin sidewalk
  addWalkway(108.0, 65.0, 56.0, 3.8, 0.12); // SE Dormitory plaza walk

  group.add(makeMesh(createScaledBox(11.0, 0.07, 13.0, 3.4, true), mats.get('stone_flagstone'), { cast: false, receive: true, x: -16.8, y: 0.0, z: -3.2 }));
  const cobbleMat = mats.get('cobblestone_worn');
  group.add(makeMesh(createScaledBox(14.5, 0.055, 29.0, 2.8, true), cobbleMat, { cast: false, receive: true, x: -18.5, y: 0.0, z: 15.0 }));
  group.add(makeMesh(createScaledBox(9.2, 0.055, 7.6, 2.6, true), cobbleMat, { cast: false, receive: true, x: -8.6, y: 0.0, z: -4.2 }));

  const tireMat = mats.get('concrete_tire_marked');
  group.add(makeMesh(createScaledBox(12.2, 0.06, 21.0, 5.0, true), tireMat, { cast: false, receive: true, x: 10.6, y: 0.0, z: -7.5 }));
  group.add(makeMesh(createScaledBox(16.0, 0.055, 10.0, 5.0, true), tireMat, { cast: false, receive: true, x: 24.5, y: 0.0, z: 10.0 }));
  group.add(makeMesh(createScaledBox(52.0, 0.055, 36.0, 5.4, true), tireMat, { cast: false, receive: true, x: -34.0, y: 0.0, z: 86.0 })); // South truck weighbridge pad

  // 5. Drainage Trenches & Manhole Covers
  const grateMat = mats.get('metal_grating');
  const darkConc = mats.get('concrete_dark_mossy');
  const rust = mats.get('metal_rust_heavy');
  const charcoal = mats.get('metal_charcoal_matte');
  const buildDrain = (x: number, z: number, len: number, rotY = 0) => {
    const dg = new THREE.Group();
    dg.position.set(x, 0.042, z);
    dg.rotation.y = rotY;
    dg.add(makeMesh(createScaledBox(len, 0.03, 0.72, 2.4, true), darkConc, { cast: false, receive: true }));
    dg.add(makeMesh(createScaledBox(len - 0.16, 0.038, 0.48, 0.9, true), grateMat, { cast: false, receive: true }));
    group.add(dg);
  };
  buildDrain(0.4, 14.5, 9.4, 0);
  buildDrain(0.4, 42.5, 9.4, 0);
  buildDrain(0.4, 92.0, 10.0, 0);
  buildDrain(-72.0, 10.0, 8.6, 0);
  buildDrain(70.0, 10.0, 8.6, 0);
  buildDrain(-15.5, 13.0, 20.0, Math.PI / 2);
  buildDrain(5.4, -7.5, 16.0, Math.PI / 2);

  const manholeGeo = createGroundedCylinder(0.44, 0.46, 0.035, 16, 1.0);
  const manholeRingGeo = createGroundedCylinder(0.5, 0.5, 0.025, 16, 1.0);
  for (const [mx, mz] of [
    [-2.4, 24.0],
    [2.8, 3.0],
    [-2.4, -28.0],
    [-39.2, 18.0],
    [38.2, -8.0],
    [-70.0, 42.0],
    [68.0, -24.0],
    [-4.0, 88.0],
    [28.0, 62.0],
    [-82.0, -60.0],
  ]) {
    group.add(makeMesh(manholeRingGeo, darkConc, { cast: false, receive: true, x: mx, y: 0.032, z: mz }));
    group.add(makeMesh(manholeGeo, rust, { cast: false, receive: true, x: mx, y: 0.035, z: mz }));
  }

  // 6. Rainwater Puddles across the abandoned complex
  const puddleMat = signage.createPuddleMaterial();
  const puddles: Array<[number, number, number, number, number]> = [
    [-2.4, 9.2, 5.6, 3.8, 0.4],
    [3.8, -1.5, 5.8, 3.6, -0.3],
    [-16.2, 18.5, 4.4, 2.8, 0.6],
    [7.4, -14.2, 4.6, 3.2, 0.15],
    [-18.0, 34.5, 6.2, 3.6, -0.2],
    [26.0, 32.0, 5.8, 3.4, 0.35],
    [-72.0, -14.0, 7.2, 4.2, 0.25],
    [70.0, 22.0, 6.6, 3.8, -0.35],
    [-2.0, 78.0, 7.0, 4.4, 0.15],
    [-46.0, 46.0, 5.5, 3.4, -0.25],
    [104.0, -48.0, 6.8, 4.2, 0.4],
    [-108.0, 12.0, 7.4, 4.6, -0.18],
    [-14.0, -82.0, 6.4, 3.8, 0.28],
    [48.0, -98.0, 6.0, 3.6, -0.4],
    [1.8, 114.0, 6.8, 4.2, 0.22],
  ];
  for (const [px, pz, sx, sz, ry] of puddles) {
    const p = new THREE.Mesh(new THREE.PlaneGeometry(sx, sz).rotateX(-Math.PI / 2), puddleMat);
    p.position.set(px, 0.056, pz);
    p.rotation.y = ry;
    p.receiveShadow = true;
    group.add(p);
  }

  // 7. DUAL INDUSTRIAL RAILWAY CORRIDORS (Inner Spur Z=-52 + Dead Main-Line Double Track Z=-102 & Z=-108)
  const sleeperMat = mats.get('wood_dark_charred');
  const railMat = mats.get('metal_rust_heavy');
  const ballastMat = mats.get('dirt_compacted', { color: 0x6a635b });
  const sleeperGeo = createScaledBox(0.28, 0.16, 2.6, 1.8, true);
  const dummy = new THREE.Object3D();

  const buildTrack = (railZ: number, trackLength: number) => {
    group.add(
      makeMesh(createScaledBox(trackLength, 0.28, 5.2, 4.2, true), ballastMat, {
        cast: false,
        receive: true,
        x: 0,
        y: -0.02,
        z: railZ,
      })
    );
    const count = Math.floor(trackLength / 1.35);
    const sleepers = new THREE.InstancedMesh(sleeperGeo, sleeperMat, count);
    sleepers.castShadow = true;
    sleepers.receiveShadow = true;
    const startX = -trackLength * 0.5 + 1.0;
    for (let i = 0; i < count; i++) {
      dummy.position.set(startX + i * 1.35, 0.24, railZ);
      dummy.rotation.set(0, ((i % 7) - 3) * 0.008, 0); // Slight age settlement
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      sleepers.setMatrixAt(i, dummy.matrix);
    }
    sleepers.instanceMatrix.needsUpdate = true;
    sleepers.computeBoundingSphere();
    group.add(sleepers);

    for (const rz of [railZ + 0.76, railZ - 0.76]) {
      group.add(makeMesh(createScaledBox(trackLength, 0.16, 0.12, 2.4, true), railMat, { cast: true, receive: true, x: 0, y: 0.38, z: rz }));
    }
  };

  buildTrack(-52.0, 360);
  buildTrack(-102.0, 400);
  buildTrack(-108.0, 400);

  // 8. Outer Horizon Skyline + High-Voltage Lattice Transmission Pylons outside 320m Perimeter
  const horizonGroup = new THREE.Group();
  horizonGroup.name = 'distant_skyline';
  const farConc = new THREE.MeshStandardMaterial({ color: 0x7a7e82, roughness: 0.94, metalness: 0.05 });
  const farBrick = new THREE.MeshStandardMaterial({ color: 0x795d50, roughness: 0.92, metalness: 0.04 });
  const farSteel = new THREE.MeshStandardMaterial({ color: 0x555d64, roughness: 0.74, metalness: 0.44 });

  // Far horizon cooling towers & refineries at 280..420m distance
  for (const [cx, cz, scale] of [
    [-260, -310, 1.35],
    [-205, -345, 1.15],
    [250, -330, 1.25],
    [310, -280, 1.1],
  ]) {
    const towerGeo = new THREE.LatheGeometry(
      [
        new THREE.Vector2(14 * scale, 0),
        new THREE.Vector2(11 * scale, 18 * scale),
        new THREE.Vector2(9 * scale, 34 * scale),
        new THREE.Vector2(10.5 * scale, 48 * scale),
      ],
      18
    );
    const tower = new THREE.Mesh(towerGeo, farConc);
    tower.position.set(cx, -0.5, cz);
    horizonGroup.add(tower);
  }

  for (let i = 0; i < 6; i++) {
    const silo = new THREE.Mesh(createGroundedCylinder(6.5, 6.5, 34 + (i % 3) * 6, 12, 6), farConc);
    silo.position.set(110 + i * 15, -0.2, -295);
    horizonGroup.add(silo);
  }
  horizonGroup.add(makeMesh(createScaledBox(110, 24, 34, 14, true), farBrick, { cast: false, receive: false, x: -30, y: -0.2, z: -315 }));
  horizonGroup.add(makeMesh(createGroundedCylinder(2.6, 4.6, 86, 12, 8), farBrick, { cast: false, receive: false, x: 265, y: -0.2, z: -215 }));

  // Distant Soviet Panelki Districts framing West, East, and North horizons
  for (const [bx, bz, bh, bw] of [
    [-295, -145, 30, 48],
    [-320, 35, 38, 42],
    [-285, 175, 28, 44],
    [310, 95, 28, 52],
    [295, -62, 34, 40],
    [275, 195, 32, 46],
    [-95, -340, 34, 58],
    [185, 295, 26, 54],
  ]) {
    horizonGroup.add(makeMesh(createScaledBox(bw, bh, 18, 12, true), farSteel, { cast: false, receive: false, x: bx, y: -0.2, z: bz }));
  }

  // Twin HV Transmission Pylon Corridors running outside West & East perimeters (X = ±178)
  const cableMat = new THREE.MeshStandardMaterial({ color: 0x22262a, roughness: 0.7, metalness: 0.3 });
  for (const lineX of [-178, 178]) {
    const pylonCoords: Array<[number, number]> = [
      [lineX, -150],
      [lineX, -50],
      [lineX, 50],
      [lineX, 150],
    ];
    for (const [px, pz] of pylonCoords) {
      const py = new THREE.Group();
      py.position.set(px, 0, pz);
      for (const [lx, lz, rz, rx] of [
        [-2.0, -2.0, -0.068, 0.068],
        [2.0, -2.0, 0.068, 0.068],
        [-2.0, 2.0, -0.068, -0.068],
        [2.0, 2.0, 0.068, -0.068],
      ]) {
        py.add(makeMesh(createScaledBox(0.28, 28.0, 0.28, 2.0, true), charcoal, { cast: false, x: lx, y: 0, z: lz, rx, rz }));
      }
      py.add(makeMesh(createScaledBox(12.0, 0.4, 0.6, 2.0, true), charcoal, { cast: false, x: 0, y: 20.0, z: 0 }));
      py.add(makeMesh(createScaledBox(8.6, 0.35, 0.5, 2.0, true), charcoal, { cast: false, x: 0, y: 25.0, z: 0 }));
      horizonGroup.add(py);
    }
    for (let i = 0; i < pylonCoords.length - 1; i++) {
      const [x0, z0] = pylonCoords[i];
      const [x1, z1] = pylonCoords[i + 1];
      for (const ox of [-5.2, 0, 5.2]) {
        const pA = new THREE.Vector3(x0 + ox, 19.9, z0);
        const pB = new THREE.Vector3(x1 + ox, 19.9, z1);
        const mid = pA.clone().lerp(pB, 0.5);
        mid.y -= 3.0;
        const curve = new THREE.QuadraticBezierCurve3(pA, mid, pB);
        horizonGroup.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 14, 0.065, 5, false), cableMat));
      }
    }
  }

  group.add(horizonGroup);
  return group;
}
