import * as THREE from 'three';
import { MaterialLibrary } from '../../../CORE/ASSET_MANAGER/materialRegistry';
import { ProceduralSignage } from '../../../CORE/ASSET_MANAGER/proceduralAssets';
import { createGroundedCylinder, createScaledBox, makeMesh } from '../../../CORE/ASSET_MANAGER/geometryUtils';

/**
 * C. EXPANDED GARAGE DISTRICT & AUTO REPAIR BAY
 * - 8 individually varied garage bays ("ГАРАЖНЫЙ КООПЕРАТИВ РУБЕЖ", Bays 14–21, Z: 2.0..29.2)
 * - Substation / Boiler Annex (X: -29.8..-21.2, Z: -8.6..-1.6)
 * - South-West Auto Repair & Tire Workshop ("АВТОМАСТЕРСКАЯ №2", X: -62.0..-46.0, Z: 2.0..18.0)
 *   featuring open service bay, twin-post hydraulic vehicle lift, compressor, tool racks, and tire stacks.
 */
export function buildGarageDistrict(mats: MaterialLibrary, signage: ProceduralSignage): THREE.Group {
  const group = new THREE.Group();
  group.name = 'garage_district';

  const wallMaterials = [
    mats.get('brick_silicate_pale'),
    mats.get('block_cinder_grey'),
    mats.get('plaster_olive_grey'),
    mats.get('concrete_peeling_teal'),
    mats.get('concrete_peeling_beige'),
    mats.get('concrete_dark_mossy'),
    mats.get('brick_red_weathered'),
    mats.get('plaster_cream_aged'),
  ];
  const doorMaterials = [
    mats.get('metal_olive_painted'),
    mats.get('metal_riveted_bluegrey'),
    mats.get('metal_rust_heavy'),
    mats.get('metal_charcoal_matte'),
    mats.get('metal_olive_painted'),
    mats.get('metal_slate_matte'),
    mats.get('metal_rust_heavy'),
    mats.get('metal_riveted_bluegrey'),
  ];

  const corrugated = mats.get('metal_corrugated');
  const darkFloor = mats.get('concrete_dark_stained');
  const smoothConc = mats.get('concrete_slab_smooth');
  const charcoal = mats.get('metal_charcoal_matte');
  const galv = mats.get('metal_galvanized');
  const brickDark = mats.get('brick_dark_sooty');
  const blueWood = mats.get('wood_painted_blue_peeling');
  const osb = mats.get('wood_osb_chipboard');
  const rust = mats.get('metal_rust_heavy');
  const darkTimber = mats.get('wood_dark_charred');
  const walnut = mats.get('wood_walnut_grain');
  const olive = mats.get('metal_olive_painted');
  const precast = mats.get('concrete_precast_panel');
  const tireFloor = mats.get('concrete_tire_marked');

  const bayW = 3.4;
  const bayD = 6.2;
  const startZ = 3.7;
  const frontX = -25.1;

  for (let i = 0; i < 8; i++) {
    const cz = startZ + i * bayW;
    const h = 3.15 + (i % 2) * 0.24;
    const g = new THREE.Group();
    g.name = `garage_bay_${i + 1}`;
    const wallMat = wallMaterials[i];
    const doorMat = doorMaterials[i];

    // Interior floor slab
    g.add(makeMesh(createScaledBox(bayD, 0.14, bayW, 3.0, true), darkFloor, { x: frontX - bayD * 0.5, y: 0, z: cz }));
    // Side walls & rear wall
    g.add(makeMesh(createScaledBox(bayD, h, 0.28, 3.0, true), wallMat, { x: frontX - bayD * 0.5, y: 0, z: cz - bayW * 0.5 + 0.14 }));
    g.add(makeMesh(createScaledBox(bayD, h, 0.28, 3.0, true), wallMat, { x: frontX - bayD * 0.5, y: 0, z: cz + bayW * 0.5 - 0.14 }));
    g.add(makeMesh(createScaledBox(0.28, h, bayW, 3.0, true), wallMat, { x: frontX - bayD + 0.14, y: 0, z: cz }));

    // Front lintel header & corner piers
    g.add(makeMesh(createScaledBox(0.38, 0.72, bayW, 2.8, true), wallMat, { x: frontX - 0.19, y: h - 0.72, z: cz }));
    g.add(makeMesh(createScaledBox(0.42, h, 0.42, 2.8, true), wallMat, { x: frontX - 0.21, y: 0, z: cz - bayW * 0.5 + 0.21 }));
    g.add(makeMesh(createScaledBox(0.42, h, 0.42, 2.8, true), wallMat, { x: frontX - 0.21, y: 0, z: cz + bayW * 0.5 - 0.21 }));

    // Sloped corrugated roof with projecting front eaves & concrete fascia
    g.add(makeMesh(createScaledBox(bayD + 0.95, 0.18, bayW + 0.08, 2.8, true), corrugated, {
      x: frontX - bayD * 0.5 + 0.15,
      y: h + 0.05,
      z: cz,
      rz: -0.055,
    }));
    g.add(makeMesh(createScaledBox(0.18, 0.28, bayW, 2.0, true), charcoal, { x: frontX + 0.58, y: h - 0.04, z: cz }));
    if (i % 2 === 0) {
      g.add(makeMesh(createGroundedCylinder(0.055, 0.055, h + 0.05, 8, 1.8), galv, { x: frontX + 0.08, y: 0.04, z: cz - bayW * 0.5 + 0.08 }));
    }
    // Rooftop stove/exhaust chimneys on garages #2, #5, #7
    if (i === 1 || i === 4 || i === 6) {
      g.add(makeMesh(createGroundedCylinder(0.11, 0.13, 1.4, 10, 1.2), rust, { x: frontX - 4.2, y: h + 0.15, z: cz }));
      g.add(makeMesh(createGroundedCylinder(0.24, 0.06, 0.22, 10, 1.0), galv, { x: frontX - 4.2, y: h + 1.55, z: cz }));
    }

    // Steel door frame & twin doors (bays #4 and #7 open!)
    g.add(makeMesh(createScaledBox(0.24, h - 0.72, 2.58, 2.0, true), charcoal, { x: frontX - 0.06, y: 0.1, z: cz }));
    const isOpen = i === 3 || i === 6;
    const leafW = 1.18;
    const leafH = h - 0.86;

    const leftPivot = new THREE.Group();
    leftPivot.position.set(frontX + 0.05, 0.12, cz - 1.22);
    if (isOpen) leftPivot.rotation.y = i === 3 ? -1.95 : -1.55;
    leftPivot.add(makeMesh(createScaledBox(0.08, leafH, leafW, 2.2, true), doorMat, { z: leafW * 0.5 }));
    leftPivot.add(makeMesh(createScaledBox(0.11, 0.08, 0.22, 1.0, true), charcoal, { x: 0.04, y: 1.1, z: leafW - 0.18 }));
    g.add(leftPivot);

    const rightPivot = new THREE.Group();
    rightPivot.position.set(frontX + 0.05, 0.12, cz + 1.22);
    if (isOpen) rightPivot.rotation.y = i === 3 ? 1.05 : 1.7;
    rightPivot.add(makeMesh(createScaledBox(0.08, leafH, leafW, 2.2, true), doorMat, { z: -leafW * 0.5 }));
    rightPivot.add(makeMesh(createScaledBox(0.11, 0.08, 0.22, 1.0, true), charcoal, { x: 0.04, y: 1.1, z: -leafW + 0.18 }));
    g.add(rightPivot);

    if (isOpen) {
      g.add(makeMesh(createScaledBox(0.65, 0.92, 2.4, 1.6, true), walnut, { x: frontX - 5.4, y: 0.14, z: cz }));
      g.add(makeMesh(createScaledBox(0.62, 0.45, 0.72, 1.4, true), osb, { x: frontX - 5.4, y: 1.06, z: cz - 0.6 }));
      g.add(makeMesh(createGroundedCylinder(0.28, 0.28, 0.85, 12, 1.4), rust, { x: frontX - 3.6, y: 0.14, z: cz + 0.95 }));
      for (let ty = 0; ty < 3; ty++) {
        g.add(makeMesh(createGroundedCylinder(0.36, 0.36, 0.22, 14, 1.4), charcoal, { x: frontX - 4.2, y: 0.14 + ty * 0.22, z: cz - 0.92 }));
      }
    }

    const numSign = signage.createSignMaterial(`№${14 + i}`, '', {
      bg: '#24292e',
      fg: '#e4ddd0',
      accent: i % 2 === 0 ? '#c58f3f' : '#8598a4',
      emblem: 'none',
      width: 256,
      height: 128,
    });
    const plate = new THREE.Mesh(new THREE.PlaneGeometry(0.68, 0.34), numSign);
    plate.position.set(frontX + 0.04, h - 0.38, cz);
    plate.rotation.y = Math.PI / 2;
    g.add(plate);

    if (i === 1) {
      g.add(makeMesh(createScaledBox(1.8, 2.25, 2.6, 2.2, true), blueWood, { x: frontX - bayD - 0.9, y: 0, z: cz }));
      g.add(makeMesh(createScaledBox(2.0, 0.12, 2.8, 2.2, true), darkTimber, { x: frontX - bayD - 0.9, y: 2.25, z: cz, rz: 0.12 }));
    }

    group.add(g);
  }

  // Cooperative District sign
  const coopSign = signage.createSignMaterial('ГАРАЖИ «РУБЕЖ»', 'COOPERATIVE ROW 14–21', {
    bg: '#2a3036',
    fg: '#eae3d4',
    accent: '#c79240',
    emblem: 'hex',
  });
  group.add(makeMesh(createScaledBox(0.16, 1.05, 4.4, 2.0, true), charcoal, { x: frontX - 1.5, y: 3.45, z: 2.05, ry: Math.PI / 2 }));
  const csFace = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 0.92), coopSign);
  csFace.position.set(frontX - 1.5, 3.97, 2.15);
  group.add(csFace);

  // Substation / Boiler Service Building
  const subX = -25.4;
  const subZ = -5.1;
  const subW = 8.2;
  const subD = 6.6;
  const subH = 4.65;
  group.add(makeMesh(createScaledBox(subW + 0.3, 0.9, subD + 0.3, 3.6, true), mats.get('concrete_dark_mossy'), { x: subX, y: -0.1, z: subZ }));
  group.add(makeMesh(createScaledBox(subW, subH - 0.8, subD, 3.0, true), brickDark, { x: subX, y: 0.8, z: subZ, name: 'substation_brick' }));
  group.add(makeMesh(createScaledBox(subW + 0.5, 0.34, subD + 0.5, 3.2, true), smoothConc, { x: subX, y: subH, z: subZ }));
  group.add(makeMesh(createScaledBox(subW + 0.1, 0.18, subD + 0.1, 3.6, true), darkFloor, { x: subX, y: subH + 0.3, z: subZ }));
  group.add(makeMesh(createScaledBox(0.22, 2.8, 2.6, 2.2, true), rust, { x: subX + subW * 0.5 + 0.04, y: 0.08, z: subZ - 1.0 }));
  group.add(makeMesh(createScaledBox(0.16, 1.35, 1.8, 1.2, true), mats.get('metal_grating'), { x: subX + subW * 0.5 + 0.05, y: 2.35, z: subZ + 1.8 }));

  const hvSign = signage.createSignMaterial('HIGH VOLTAGE', 'ТП-14 · 10 kV · DO NOT ENTER', {
    bg: '#b8822e',
    fg: '#1a1c1e',
    accent: '#202224',
    emblem: 'none',
    width: 512,
    height: 192,
  });
  const hvMesh = new THREE.Mesh(new THREE.PlaneGeometry(1.15, 0.44), hvSign);
  hvMesh.position.set(subX + subW * 0.5 + 0.17, 1.85, subZ - 1.0);
  hvMesh.rotation.y = Math.PI / 2;
  group.add(hvMesh);

  group.add(makeMesh(createScaledBox(0.22, 1.55, 0.22, 1.6, true), charcoal, { x: subX + 2.8, y: subH + 0.4, z: subZ - 1.6 }));
  group.add(makeMesh(createScaledBox(0.22, 1.55, 0.22, 1.6, true), charcoal, { x: subX + 2.8, y: subH + 0.4, z: subZ + 1.6 }));
  group.add(makeMesh(createScaledBox(0.18, 0.18, 3.6, 1.8, true), charcoal, { x: subX + 2.8, y: subH + 1.85, z: subZ }));
  for (const iz of [-1.2, 0, 1.2]) {
    group.add(makeMesh(createGroundedCylinder(0.11, 0.14, 0.42, 10, 1.0), smoothConc, { x: subX + 2.8, y: subH + 2.0, z: subZ + iz }));
  }

  // ------------------------------------------------------------------
  // NEW: SOUTH-WEST AUTO REPAIR & TIRE BAY ("АВТОМАСТЕРСКАЯ №2")
  // X: -62.0..-46.0 (16m deep), Z: 2.0..18.0 (16m wide)
  // Open 6.2m wide service bay facing East onto West Motor-Pool Lane!
  // ------------------------------------------------------------------
  const shop = new THREE.Group();
  shop.name = 'auto_repair_workshop';
  const sx0 = -62.0;
  const sx1 = -46.0;
  const sz0 = 2.0;
  const sz1 = 18.0;
  const scx = (sx0 + sx1) * 0.5;
  const scz = (sz0 + sz1) * 0.5;
  const sH = 5.4;

  // Floor slab
  shop.add(makeMesh(createScaledBox(16.4, 0.18, 16.4, 4.4, true), tireFloor, { cast: false, receive: true, x: scx, y: -0.02, z: scz }));
  // North, South, West walls (Precast concrete base + peeling teal upper)
  const addShopWall = (x: number, z: number, w: number, d: number) => {
    shop.add(makeMesh(createScaledBox(w, 2.5, d, 4.5, true), precast, { x, y: 0, z }));
    shop.add(makeMesh(createScaledBox(w, sH - 2.5, d, 3.6, true), mats.get('concrete_peeling_teal'), { x, y: 2.5, z }));
  };
  addShopWall(scx, sz0 + 0.24, 16.0, 0.48);
  addShopWall(scx, sz1 - 0.24, 16.0, 0.48);
  addShopWall(sx0 + 0.24, scz, 0.48, 16.0);
  // East wall with 6.2m wide open roll-up service bay in center (Z: 6.9..13.1)
  addShopWall(sx1 - 0.24, 4.45, 0.48, 4.9);
  addShopWall(sx1 - 0.24, 15.55, 0.48, 4.9);
  shop.add(makeMesh(createScaledBox(0.54, sH - 3.9, 6.2, 2.8, true), corrugated, { x: sx1 - 0.24, y: 3.9, z: scz }));
  shop.add(makeMesh(createScaledBox(0.65, 0.34, 6.6, 2.4, true), signage.createHazardStripeMaterial(5, true), { x: sx1 - 0.2, y: 3.85, z: scz }));

  // Overhanging corrugated roof + skylight ridge
  shop.add(makeMesh(createScaledBox(17.2, 0.26, 17.2, 3.2, true), corrugated, { x: scx + 0.2, y: sH, z: scz, rz: -0.04 }));
  shop.add(makeMesh(createScaledBox(17.4, 0.22, 0.22, 2.4, true), charcoal, { x: scx + 0.2, y: sH + 0.25, z: sz0 - 0.4 }));
  shop.add(makeMesh(createScaledBox(17.4, 0.22, 0.22, 2.4, true), charcoal, { x: scx + 0.2, y: sH + 0.25, z: sz1 + 0.4 }));

  // Auto Repair Fascia Sign facing East
  const shopSign = signage.createSignMaterial('АВТОМАСТЕРСКАЯ', 'GARAGE SECTOR · LIFT & TIRE BAY 02', {
    bg: '#232c30',
    fg: '#ece5d6',
    accent: '#c58f3f',
    emblem: 'arrow',
  });
  const shopSignMesh = new THREE.Mesh(new THREE.PlaneGeometry(6.8, 1.1), shopSign);
  shopSignMesh.position.set(sx1 + 0.08, 4.65, scz);
  shopSignMesh.rotation.y = Math.PI / 2;
  shop.add(shopSignMesh);

  // Twin-Post Hydraulic Vehicle Lift inside bay!
  const liftBlue = new THREE.MeshStandardMaterial({ color: 0x355c78, roughness: 0.48, metalness: 0.55 });
  for (const lz of [scz - 1.55, scz + 1.55]) {
    shop.add(makeMesh(createScaledBox(0.32, 3.3, 0.32, 1.6, true), liftBlue, { x: -53.5, y: 0.14, z: lz }));
    shop.add(makeMesh(createScaledBox(1.4, 0.12, 0.18, 1.4, true), charcoal, { x: -53.5, y: 0.55, z: lz + (lz < scz ? 0.35 : -0.35) }));
  }
  shop.add(makeMesh(createScaledBox(0.24, 0.22, 3.4, 1.6, true), liftBlue, { x: -53.5, y: 3.35, z: scz }));

  // Air Compressor Tank + Heavy Mechanics Workbench + Stacked Tires inside
  shop.add(makeMesh(createGroundedCylinder(0.34, 0.34, 1.45, 14, 1.4), new THREE.MeshStandardMaterial({ color: 0xa23a2c, roughness: 0.5, metalness: 0.4 }), { x: -59.8, y: 0.6, z: 4.5, rz: -Math.PI / 2 }));
  shop.add(makeMesh(createScaledBox(0.85, 0.96, 4.4, 1.8, true), walnut, { x: -60.6, y: 0.14, z: 12.2 }));
  shop.add(makeMesh(createScaledBox(0.45, 0.55, 0.65, 1.2, true), olive, { x: -60.6, y: 1.1, z: 13.4 }));
  for (let s = 0; s < 4; s++) {
    shop.add(makeMesh(createGroundedCylinder(0.42, 0.42, 0.24, 14, 1.2), charcoal, { x: -49.2, y: 0.14 + s * 0.24, z: 15.6 }));
  }

  group.add(shop);
  return group;
}
