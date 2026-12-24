import * as THREE from 'three';
import { MaterialLibrary } from '../../../CORE/ASSET_MANAGER/materialRegistry';
import { ProceduralSignage } from '../../../CORE/ASSET_MANAGER/proceduralAssets';
import {
  createGroundedCylinder,
  createJerseyBarrierGeometry,
  createScaledBox,
  makeMesh,
} from '../../../CORE/ASSET_MANAGER/geometryUtils';
import { LightingSystemHandle } from '../LIGHTING/lightingSystem';

export interface PropsHandle {
  group: THREE.Group;
}

/**
 * E. EXPANDED ABANDONED VEHICLES, CONTAINERS, BARRICADES, PROPS & UNPOWERED POLES
 * Populates the entire 320x270m Promzona district with dense industrial clutter and cover.
 */
export function buildEnvironmentalProps(
  mats: MaterialLibrary,
  signage: ProceduralSignage,
  _lighting: LightingSystemHandle
): PropsHandle {
  const group = new THREE.Group();
  group.name = 'environmental_props';

  const olive = mats.get('metal_olive_painted');
  const rust = mats.get('metal_rust_heavy');
  const riveted = mats.get('metal_riveted_bluegrey');
  const charcoal = mats.get('metal_charcoal_matte');
  const galv = mats.get('metal_galvanized');
  const brushed = mats.get('metal_brushed_aluminum');
  const smoothConc = mats.get('concrete_slab_smooth');
  const corrugated = mats.get('metal_corrugated');
  const osb = mats.get('wood_osb_chipboard');
  const planks = mats.get('wood_planks_light');
  const plywood = mats.get('wood_plywood_pine');
  const darkTimber = mats.get('wood_dark_charred');
  const hazardMat = signage.createHazardStripeMaterial(3, true);
  const contactShadowMat = signage.createContactShadowMaterial(0.38);

  const glassMat = new THREE.MeshStandardMaterial({
    color: 0x222d34,
    roughness: 0.24,
    metalness: 0.55,
    envMapIntensity: 1.1,
  });
  // Dead unlit headlights on abandoned vehicles
  const deadHeadlightMat = new THREE.MeshStandardMaterial({
    color: 0x7b786c,
    roughness: 0.4,
    metalness: 0.2,
  });

  const addContactShadow = (x: number, z: number, sx: number, sz: number) => {
    const s = new THREE.Mesh(new THREE.PlaneGeometry(sx, sz).rotateX(-Math.PI / 2), contactShadowMat);
    s.position.set(x, 0.052, z);
    group.add(s);
  };

  // 1. Extensive Shipping Containers (Single, Double & Triple Stacked across all sectors!)
  const buildContainer = (x: number, y: number, z: number, rotY: number, mat: THREE.Material) => {
    const cg = new THREE.Group();
    cg.position.set(x, y, z);
    cg.rotation.y = rotY;
    const L = 6.0;
    const W = 2.44;
    const H = 2.58;
    cg.add(makeMesh(createScaledBox(L, H, W, 2.8, true), mat));
    cg.add(makeMesh(createScaledBox(L + 0.08, 0.14, W + 0.08, 2.4, true), charcoal, { y: 0 }));
    cg.add(makeMesh(createScaledBox(L + 0.08, 0.14, W + 0.08, 2.4, true), charcoal, { y: H - 0.14 }));
    for (const px of [-L * 0.5, L * 0.5]) {
      for (const pz of [-W * 0.5, W * 0.5]) {
        cg.add(makeMesh(createScaledBox(0.18, H, 0.18, 2.0, true), charcoal, { x: px, y: 0, z: pz }));
      }
    }
    if (y < 0.2) addContactShadow(x, z, L + 1.4, W + 1.6);
    group.add(cg);
  };

  const containers: Array<[number, number, number, number, THREE.Material]> = [
    // Central yard
    [-10.8, 0.04, 17.6, 0.12, olive],
    [22.0, 0.04, 18.5, -Math.PI * 0.48, riveted],
    [25.2, 0.04, 18.8, -Math.PI * 0.48, rust],
    [-52.5, 0.04, -24.0, 0.05, olive],
    [-52.5, 0.04, -27.2, -0.02, corrugated],
    // North Dead Station Freight Yard
    [-62.0, 0.04, -84.0, 0.08, rust],
    [-62.0, 2.62, -84.0, 0.02, olive],
    [-54.5, 0.04, -84.2, -0.04, riveted],
    [42.0, 0.04, -84.0, 0.15, olive],
    [42.0, 0.04, -87.4, -0.05, corrugated],
    [42.0, 2.62, -84.0, 0.03, rust],
    // West Power / Foundry Yard
    [-82.0, 0.04, 42.0, 1.54, riveted],
    [-82.0, 0.04, 49.0, 1.6, rust],
    [-82.0, 2.62, 42.2, 1.52, olive],
    [-124.0, 0.04, -50.0, 0.05, corrugated],
    [-131.0, 0.04, -50.2, -0.04, rust],
    // South Weighbridge & Customs Yard
    [-26.0, 0.04, 72.0, 0.05, olive],
    [-26.0, 2.62, 72.0, -0.02, rust],
    [-58.0, 0.04, 74.0, 1.57, riveted],
    [-58.0, 0.04, 82.0, 1.52, corrugated],
    // East Dock & Chem Buffer Yard
    [78.0, 0.04, -18.0, 1.57, olive],
    [78.0, 0.04, -10.5, 1.52, rust],
    [130.0, 0.04, 14.0, 0.06, riveted],
    [130.0, 2.62, 14.0, -0.04, corrugated],
  ];
  for (const [x, y, z, ry, mat] of containers) {
    buildContainer(x, y, z, ry, mat);
  }

  // 2. Chamfered Concrete Jersey Barriers & Roadblocks
  const barrierGeo = createJerseyBarrierGeometry(2.8);
  const barrierPlacements: Array<[number, number, number]> = [
    [-2.8, 44.5, 0.22],
    [4.4, 42.0, -0.18],
    [-12.0, 30.2, 1.57],
    [13.5, 30.2, 1.57],
    [-6.6, 6.2, 1.42],
    [5.8, -14.2, 0.05],
    [29.5, -39.2, 1.52],
    [-33.5, -39.2, 1.62],
    [-3.5, 118.0, 0.25],
    [4.8, 116.5, -0.22],
    [-66.5, 62.0, 0.04],
    [64.5, 62.0, -0.06],
    [-66.5, -74.0, 0.12],
    [64.5, -74.0, -0.14],
    [-76.5, 18.0, 1.52],
    [75.5, -24.0, 1.6],
  ];
  for (const [bx, bz, ry] of barrierPlacements) {
    group.add(makeMesh(barrierGeo, smoothConc, { x: bx, y: 0.04, z: bz, ry }));
    addContactShadow(bx, bz, 1.3, 3.3);
  }

  // 3. Steel Hedgehog Barricades
  const buildHedgehog = (x: number, z: number, ry = 0) => {
    const hg = new THREE.Group();
    hg.position.set(x, 0.04, z);
    hg.rotation.y = ry;
    const beam = createScaledBox(0.16, 1.75, 0.16, 1.5, false);
    hg.add(makeMesh(beam, rust, { y: 0.62, rx: 0.68, rz: 0.55 }));
    hg.add(makeMesh(beam, rust, { y: 0.62, rx: -0.68, rz: 0.55 }));
    hg.add(makeMesh(beam, charcoal, { y: 0.62, rx: 0.0, rz: -0.82 }));
    addContactShadow(x, z, 1.8, 1.8);
    group.add(hg);
  };
  for (const [hx, hz, ry] of [
    [-8.5, 119.5, 0.3],
    [9.2, 117.5, -0.4],
    [-87.5, 119.0, 0.25],
    [91.5, 119.0, -0.35],
    [36.2, 26.2, 0.2],
    [-68.0, -34.0, 0.4],
    [66.0, -70.0, -0.2],
    [-26.0, -82.0, 0.15],
  ]) {
    buildHedgehog(hx, hz, ry);
  }

  // 4. Abandoned Composite 6x6 Cargo Trucks & Utility Vans
  const buildCargoTruck = (x: number, z: number, ry: number, cabMat: THREE.Material, hasCanvas = true) => {
    const truck = new THREE.Group();
    truck.name = 'abandoned_cargo_truck';
    truck.position.set(x, 0.04, z);
    truck.rotation.y = ry;

    truck.add(makeMesh(createScaledBox(2.15, 0.34, 7.2, 2.4, true), charcoal, { y: 0.6 }));
    truck.add(makeMesh(createScaledBox(2.42, 0.34, 0.28, 1.6, true), hazardMat, { y: 0.62, z: 3.65 }));
    truck.add(makeMesh(createScaledBox(1.85, 0.92, 1.45, 2.2, true), cabMat, { y: 0.94, z: 2.75 }));
    truck.add(makeMesh(createScaledBox(1.38, 0.65, 0.08, 1.4, true), charcoal, { y: 1.08, z: 3.48 }));
    for (const hx of [-0.78, 0.78]) {
      truck.add(makeMesh(createGroundedCylinder(0.13, 0.13, 0.08, 10, 1.0), deadHeadlightMat, { x: hx, y: 1.08, z: 3.48, rx: Math.PI / 2 }));
    }
    for (const fx of [-0.98, 0.98]) {
      truck.add(makeMesh(createScaledBox(0.32, 0.22, 1.25, 1.6, true), charcoal, { x: fx, y: 1.18, z: 2.55 }));
    }
    truck.add(makeMesh(createScaledBox(2.26, 1.48, 1.45, 2.2, true), cabMat, { y: 0.94, z: 1.35 }));
    truck.add(makeMesh(createScaledBox(2.02, 0.56, 0.12, 1.6, true), glassMat, { y: 1.72, z: 2.08, rx: -0.14 }));
    truck.add(makeMesh(createGroundedCylinder(0.06, 0.06, 2.1, 8, 1.4), rust, { x: -1.16, y: 0.9, z: 0.72 }));
    truck.add(makeMesh(createScaledBox(2.42, 0.85, 4.15, 2.6, true), darkTimber, { y: 0.98, z: -1.5 }));
    if (hasCanvas) {
      truck.add(makeMesh(createScaledBox(2.24, 1.18, 3.95, 2.4, true), osb, { y: 1.82, z: -1.5 }));
      truck.add(makeMesh(createGroundedCylinder(1.08, 1.08, 3.95, 12, 2.4), olive, { x: 0, y: 2.58, z: -3.48, rx: Math.PI / 2 }));
    } else {
      truck.add(makeMesh(createScaledBox(1.85, 0.95, 2.8, 2.2, true), rust, { y: 1.35, z: -1.4 }));
    }
    for (const wz of [2.45, -0.85, -2.25]) {
      for (const [wx, dir] of [
        [-0.96, -1],
        [1.28, 1],
      ]) {
        truck.add(makeMesh(createGroundedCylinder(0.5, 0.5, 0.34, 16, 1.4), charcoal, { x: wx, y: 0.5, z: wz, rz: Math.PI / 2 }));
        truck.add(makeMesh(createGroundedCylinder(0.22, 0.22, 0.38, 10, 1.0), brushed, { x: wx + (dir < 0 ? -0.02 : 0.02), y: 0.5, z: wz, rz: Math.PI / 2 }));
      }
    }
    addContactShadow(x, z, 4.4, 8.8);
    group.add(truck);
  };

  buildCargoTruck(19.2, 36.8, -1.32, olive, true);
  buildCargoTruck(-41.5, 43.2, 0.24, riveted, false);
  buildCargoTruck(-12.0, 88.0, 0.06, rust, true); // Parked dead on South Weighbridge!
  buildCargoTruck(-86.0, 95.0, 1.42, olive, false);
  buildCargoTruck(68.0, -82.0, -0.85, riveted, true);

  // Abandoned Service Utility Vans (2x)
  const buildVan = (x: number, z: number, ry: number) => {
    const van = new THREE.Group();
    van.position.set(x, 0.04, z);
    van.rotation.y = ry;
    const vanPaint = new THREE.MeshStandardMaterial({ color: 0x626e74, roughness: 0.72, metalness: 0.22 });
    van.add(makeMesh(createScaledBox(1.92, 0.85, 4.45, 2.2, true), vanPaint, { y: 0.38 }));
    van.add(makeMesh(createScaledBox(1.82, 0.92, 3.05, 2.2, true), vanPaint, { y: 1.22, z: -0.45 }));
    van.add(makeMesh(createScaledBox(1.68, 0.58, 0.14, 1.4, true), glassMat, { y: 1.26, z: 1.15, rx: -0.35 }));
    van.add(makeMesh(createScaledBox(1.96, 0.2, 0.22, 1.4, true), charcoal, { y: 0.38, z: 2.22 }));
    van.add(makeMesh(createScaledBox(1.65, 0.12, 2.2, 1.8, true), rust, { y: 2.14, z: -0.5 }));
    for (const [wx, wz] of [
      [-0.82, 1.42],
      [1.04, 1.42],
      [-0.82, -1.35],
      [1.04, -1.35],
    ]) {
      van.add(makeMesh(createGroundedCylinder(0.36, 0.36, 0.22, 14, 1.2), charcoal, { x: wx, y: 0.36, z: wz, rz: Math.PI / 2 }));
    }
    addContactShadow(x, z, 3.2, 5.8);
    group.add(van);
  };
  buildVan(-43.2, 10.2, 0.28);
  buildVan(76.0, 96.0, -0.45);

  // 5. Industrial Steel Dumpsters, Cable Spools, Crates & Oil Drum Clusters
  const buildDumpster = (x: number, z: number, ry: number) => {
    const dg = new THREE.Group();
    dg.position.set(x, 0.04, z);
    dg.rotation.y = ry;
    dg.add(makeMesh(createScaledBox(2.4, 1.35, 1.55, 2.2, true), olive));
    dg.add(makeMesh(createScaledBox(2.55, 0.14, 1.7, 1.8, true), charcoal, { y: 1.32 }));
    addContactShadow(x, z, 3.1, 2.2);
    group.add(dg);
  };
  for (const [dx, dz, ry] of [
    [-23.2, 27.6, 0.18],
    [35.8, -1.2, 1.55],
    [-56.2, 20.4, -0.32],
    [76.0, 72.0, 0.4],
    [-90.0, 38.0, 1.5],
    [34.0, -76.0, -0.2],
  ]) {
    buildDumpster(dx, dz, ry);
  }

  const buildSpool = (x: number, z: number, radius = 0.78, width = 0.68) => {
    const sg = new THREE.Group();
    sg.position.set(x, 0.04, z);
    sg.add(makeMesh(createGroundedCylinder(radius, radius, 0.09, 14, 1.6), plywood, { y: 0 }));
    sg.add(makeMesh(createGroundedCylinder(radius * 0.56, radius * 0.56, width, 14, 1.6), charcoal, { y: 0.09 }));
    sg.add(makeMesh(createGroundedCylinder(radius, radius, 0.09, 14, 1.6), plywood, { y: 0.09 + width }));
    addContactShadow(x, z, radius * 2.5, radius * 2.5);
    group.add(sg);
  };
  for (const [sx, sz] of [
    [-14.6, 5.2],
    [-16.1, 4.4],
    [37.2, 18.2],
    [18.0, -45.2],
    [-78.0, -16.0],
    [78.0, 32.0],
    [42.0, 102.0],
  ]) {
    buildSpool(sx, sz);
  }

  const buildCrateStack = (x: number, z: number, ry = 0) => {
    const st = new THREE.Group();
    st.position.set(x, 0.04, z);
    st.rotation.y = ry;
    st.add(makeMesh(createScaledBox(1.6, 0.14, 1.25, 1.6, true), planks));
    st.add(makeMesh(createScaledBox(1.28, 1.02, 1.05, 1.6, true), osb, { x: -0.05, y: 0.14, z: 0 }));
    st.add(makeMesh(createScaledBox(0.92, 0.76, 0.88, 1.6, true), darkTimber, { x: 0.12, y: 1.16, z: 0.04, ry: 0.18 }));
    addContactShadow(x, z, 2.4, 2.0);
    group.add(st);
  };
  for (const [cx, cz, ry] of [
    [-13.8, -1.6, 0.25],
    [8.6, 12.2, -0.14],
    [-16.8, 25.8, 0.08],
    [-3.5, -29.8, 0.35],
    [31.0, 24.5, 0.42],
    [-36.2, -33.5, -0.22],
    [-96.0, -10.0, 0.3],
    [78.0, -4.0, -0.18],
    [-28.0, 96.0, 0.15],
    [66.0, -88.0, -0.28],
    [-68.0, 84.0, 0.4],
  ]) {
    buildCrateStack(cx, cz, ry);
  }

  const buildDrumCluster = (x: number, z: number) => {
    const offsets: Array<[number, number, THREE.Material]> = [
      [0, 0, rust],
      [0.68, 0.12, olive],
      [0.32, 0.68, riveted],
    ];
    for (const [ox, oz, dm] of offsets) {
      const dg = new THREE.Group();
      dg.position.set(x + ox, 0.04, z + oz);
      dg.add(makeMesh(createGroundedCylinder(0.29, 0.29, 0.88, 14, 1.4), dm));
      dg.add(makeMesh(createGroundedCylinder(0.308, 0.308, 0.04, 14, 1.0), charcoal, { y: 0.28 }));
      dg.add(makeMesh(createGroundedCylinder(0.308, 0.308, 0.04, 14, 1.0), charcoal, { y: 0.6 }));
      group.add(dg);
    }
    addContactShadow(x + 0.32, z + 0.28, 1.9, 1.8);
  };
  for (const [dx, dz] of [
    [-22.2, 6.2],
    [-23.0, -9.2],
    [10.0, -19.5],
    [6.8, 46.6],
    [-55.0, 34.0],
    [44.2, -26.5],
    [-80.0, 6.0],
    [80.0, 20.0],
    [16.0, 72.0],
    [-46.0, -90.0],
  ]) {
    buildDrumCluster(dx, dz);
  }

  // 6. Unpowered Dead Streetlight Poles (22 poles across 320m avenues, several leaning slightly!)
  const deadBulbMat = new THREE.MeshStandardMaterial({ color: 0x626668, roughness: 0.6, metalness: 0.2 });
  const poleCoords: Array<[number, number, number, number]> = [
    [-4.8, 112.0, Math.PI * 0.5, 0],
    [5.8, 86.0, -Math.PI * 0.5, 0.06],
    [-4.8, 42.0, Math.PI * 0.5, 0],
    [5.8, 37.5, -Math.PI * 0.5, -0.05],
    [-4.8, 15.0, Math.PI * 0.5, 0],
    [5.8, 10.5, -Math.PI * 0.5, 0],
    [-4.8, -2.5, Math.PI * 0.5, 0.08],
    [5.8, -23.0, -Math.PI * 0.5, 0],
    [-4.8, -62.0, Math.PI * 0.5, 0],
    [-31.0, 29.2, 0, 0],
    [-58.0, 29.2, 0, -0.07],
    [-112.0, 29.2, 0, 0],
    [28.0, 29.2, 0, 0],
    [56.0, 29.2, 0, 0],
    [110.0, 29.2, 0, 0.05],
    [-67.0, 44.0, -Math.PI * 0.5, 0],
    [-67.0, -18.0, -Math.PI * 0.5, 0],
    [-67.0, -82.0, -Math.PI * 0.5, -0.08],
    [65.5, 42.0, Math.PI * 0.5, 0],
    [65.5, -18.0, Math.PI * 0.5, 0],
    [65.5, -82.0, Math.PI * 0.5, 0.07],
  ];
  for (const [lx, lz, ry, lean] of poleCoords) {
    const lg = new THREE.Group();
    lg.position.set(lx, 0, lz);
    lg.rotation.y = ry;
    lg.rotation.z = lean;
    lg.add(makeMesh(createGroundedCylinder(0.24, 0.28, 0.48, 10, 1.4), smoothConc));
    lg.add(makeMesh(createGroundedCylinder(0.085, 0.135, 7.6, 10, 2.6), rust, { y: 0.45 }));
    lg.add(makeMesh(createScaledBox(0.09, 0.09, 1.9, 1.4, true), charcoal, { y: 7.85, z: 0.88, rx: -0.12 }));
    lg.add(makeMesh(createScaledBox(0.38, 0.16, 0.78, 1.2, true), galv, { y: 7.92, z: 1.78 }));
    lg.add(makeMesh(new THREE.BoxGeometry(0.28, 0.06, 0.58), deadBulbMat, { cast: false, receive: false, y: 7.88, z: 1.78 }));
    group.add(lg);
  }

  // Sagging overhead utility cables between street poles
  const cableMat = new THREE.MeshStandardMaterial({ color: 0x1c1f22, roughness: 0.7, metalness: 0.25 });
  const addCable = (a: THREE.Vector3, b: THREE.Vector3, sag = 1.1) => {
    const mid = a.clone().lerp(b, 0.5);
    mid.y -= sag;
    const curve = new THREE.QuadraticBezierCurve3(a, mid, b);
    const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 14, 0.035, 5, false), cableMat);
    tube.castShadow = false;
    group.add(tube);
  };
  addCable(new THREE.Vector3(-4.8, 7.5, 112.0), new THREE.Vector3(-4.8, 7.5, 42.0), 2.1);
  addCable(new THREE.Vector3(-4.8, 7.5, 42.0), new THREE.Vector3(-4.8, 7.5, 15.0), 1.35);
  addCable(new THREE.Vector3(-4.8, 7.5, 15.0), new THREE.Vector3(-4.8, 7.5, -2.5), 1.15);
  addCable(new THREE.Vector3(-4.8, 7.5, -2.5), new THREE.Vector3(-4.8, 7.5, -62.0), 1.8);
  addCable(new THREE.Vector3(-31.0, 7.5, 29.2), new THREE.Vector3(-58.0, 7.5, 29.2), 1.3);
  addCable(new THREE.Vector3(28.0, 7.5, 29.2), new THREE.Vector3(56.0, 7.5, 29.2), 1.3);
  addCable(new THREE.Vector3(-67.0, 7.5, 44.0), new THREE.Vector3(-67.0, 7.5, -18.0), 1.9);
  addCable(new THREE.Vector3(65.5, 7.5, 42.0), new THREE.Vector3(65.5, 7.5, -18.0), 1.9);

  // Staged timber floor pack inside Depot B-2
  group.add(
    makeMesh(createScaledBox(1.8, 0.9, 1.8, 2.0, true), mats.get('wood_floor_warm'), {
      x: 24.5,
      y: 0.14,
      z: -10.8,
      name: 'staged_floor_pack',
    })
  );

  return { group };
}
