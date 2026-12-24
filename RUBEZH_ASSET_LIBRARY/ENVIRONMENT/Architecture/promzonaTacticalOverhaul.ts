import * as THREE from 'three';
import { Stage04Textures } from '../../../CORE/ASSET_MANAGER/stage04TextureLibrary';
import type { StaticColliderBox } from '../../../CORE/MAP_LOADER/mapLoader';

export interface TacticalOverhaulResult {
  group: THREE.Group;
  colliders: StaticColliderBox[];
  dispose: () => void;
}

/**
 * Stage 04 Tactical Level Density Overhaul for PROMZONA.
 * Breaks up excessively wide open avenues and plazas with authored cover clusters,
 * jersey barrier chicanes, freight containers, sandbag emplacements, covered gantries,
 * wooden crates, and service booths — while keeping spawns and building doorways unobstructed.
 * Every solid obstacle generates an exact matching AABB collider shared by player & AI.
 */
export function buildPromzonaTacticalOverhaul(): TacticalOverhaulResult {
  const group = new THREE.Group();
  group.name = 'PROMZONA_STAGE04_TACTICAL_COVER';
  const colliders: StaticColliderBox[] = [];
  const geos: THREE.BufferGeometry[] = [];
  const track = <T extends THREE.BufferGeometry>(g: T): T => {
    geos.push(g);
    return g;
  };

  const concreteMat = Stage04Textures.getMaterial('in_concrete_panel', { repeatX: 2, repeatY: 1 });
  const rawConcMat = Stage04Textures.getMaterial('in_concrete_raw', { repeatX: 2, repeatY: 1 });
  const hazardMat = Stage04Textures.getMaterial('hz_chevron_worn', { repeatX: 2, repeatY: 1 });
  const sandbagMat = Stage04Textures.getMaterial('gr_sandbag_burlap', { repeatX: 2, repeatY: 1 });
  const palletMat = Stage04Textures.getMaterial('wd_pallet_pine', { repeatX: 1, repeatY: 1 });
  const crateMat = Stage04Textures.getMaterial('wd_crate_plywood', { repeatX: 1, repeatY: 1 });
  const rustMat = Stage04Textures.getMaterial('mt_rust_heavy', { repeatX: 1, repeatY: 1 });
  const steelMat = Stage04Textures.getMaterial('wp_parkerized_steel', { repeatX: 1, repeatY: 1 });
  const contBlue = Stage04Textures.getMaterial('mt_corrugated_container', { repeatX: 2, repeatY: 1 });
  const contRed = Stage04Textures.getMaterial('mt_container_rust_red', { repeatX: 2, repeatY: 1 });
  const contOlive = Stage04Textures.getMaterial('mt_container_olive', { repeatX: 2, repeatY: 1 });
  const gratingMat = Stage04Textures.getMaterial('mt_grating_catwalk', { repeatX: 3, repeatY: 1 });

  const registerBox = (x: number, y: number, z: number, w: number, h: number, d: number, id: string) => {
    colliders.push({
      id,
      minX: x - w * 0.5,
      maxX: x + w * 0.5,
      minY: y,
      maxY: y + h,
      minZ: z - d * 0.5,
      maxZ: z + d * 0.5,
    });
  };

  let idx = 0;

  const addJerseyBarrier = (x: number, z: number, rotY = 0, len = 3.2) => {
    const id = `s4_barrier_${idx++}`;
    const bg = new THREE.Group();
    bg.position.set(x, 0, z);
    bg.rotation.y = rotY;

    const base = new THREE.Mesh(track(new THREE.BoxGeometry(len, 0.34, 0.72)), concreteMat);
    base.position.y = 0.17;
    base.castShadow = true;
    base.receiveShadow = true;
    bg.add(base);

    const wall = new THREE.Mesh(track(new THREE.BoxGeometry(len, 0.78, 0.42)), rawConcMat);
    wall.position.y = 0.72;
    wall.castShadow = true;
    wall.receiveShadow = true;
    bg.add(wall);

    const stripe = new THREE.Mesh(track(new THREE.BoxGeometry(len - 0.12, 0.18, 0.45)), hazardMat);
    stripe.position.y = 0.96;
    bg.add(stripe);

    group.add(bg);
    const cos = Math.abs(Math.cos(rotY));
    const sin = Math.abs(Math.sin(rotY));
    const bw = len * cos + 0.72 * sin;
    const bd = len * sin + 0.72 * cos;
    registerBox(x, 0, z, bw, 1.12, bd, id);
  };

  const addShippingContainer = (x: number, y: number, z: number, rotY: number, mat: THREE.Material, len = 6.2) => {
    const id = `s4_container_${idx++}`;
    const cg = new THREE.Group();
    cg.position.set(x, y, z);
    cg.rotation.y = rotY;

    const w = 2.44;
    const h = 2.58;
    const body = new THREE.Mesh(track(new THREE.BoxGeometry(len, h, w)), mat);
    body.position.y = h * 0.5;
    body.castShadow = true;
    body.receiveShadow = true;
    cg.add(body);

    // Corner steel rails & door locking bars
    for (const sx of [-len * 0.5, len * 0.5]) {
      for (const sz of [-w * 0.5, w * 0.5]) {
        const post = new THREE.Mesh(track(new THREE.BoxGeometry(0.14, h + 0.04, 0.14)), steelMat);
        post.position.set(sx, h * 0.5, sz);
        cg.add(post);
      }
    }
    const bar1 = new THREE.Mesh(track(new THREE.CylinderGeometry(0.025, 0.025, h - 0.25, 6)), steelMat);
    bar1.position.set(len * 0.5 + 0.04, h * 0.5, -0.35);
    const bar2 = bar1.clone();
    bar2.position.z = 0.35;
    cg.add(bar1, bar2);

    group.add(cg);
    const cos = Math.abs(Math.cos(rotY));
    const sin = Math.abs(Math.sin(rotY));
    const bw = len * cos + w * sin;
    const bd = len * sin + w * cos;
    registerBox(x, y, z, bw, h, bd, id);
  };

  const addSandbagWall = (x: number, z: number, rotY = 0, rows = 3, cols = 4) => {
    const id = `s4_sandbag_${idx++}`;
    const sg = new THREE.Group();
    sg.position.set(x, 0, z);
    sg.rotation.y = rotY;

    const bagGeo = track(new THREE.BoxGeometry(0.68, 0.26, 0.38));
    for (let r = 0; r < rows; r++) {
      const stagger = (r % 2) * 0.16;
      for (let c = 0; c < cols; c++) {
        const bx = (c - (cols - 1) * 0.5) * 0.66 + stagger * (c === cols - 1 ? -0.5 : 0.5);
        const bag = new THREE.Mesh(bagGeo, sandbagMat);
        bag.position.set(bx, 0.13 + r * 0.24, ((r + c) % 2 === 0 ? 0.02 : -0.02));
        bag.rotation.y = ((r * 7 + c * 3) % 5 - 2) * 0.03;
        bag.castShadow = true;
        bag.receiveShadow = true;
        sg.add(bag);
      }
    }
    group.add(sg);
    const len = cols * 0.68;
    const h = rows * 0.25 + 0.05;
    const cos = Math.abs(Math.cos(rotY));
    const sin = Math.abs(Math.sin(rotY));
    registerBox(x, 0, z, len * cos + 0.52 * sin, h, len * sin + 0.52 * cos, id);
  };

  const addCrateCluster = (x: number, z: number, rotY = 0, stacked = true) => {
    const id = `s4_crates_${idx++}`;
    const cg = new THREE.Group();
    cg.position.set(x, 0, z);
    cg.rotation.y = rotY;

    const pal = new THREE.Mesh(track(new THREE.BoxGeometry(1.7, 0.14, 1.3)), palletMat);
    pal.position.y = 0.07;
    cg.add(pal);

    const c1 = new THREE.Mesh(track(new THREE.BoxGeometry(1.15, 0.96, 1.0)), crateMat);
    c1.position.set(-0.22, 0.62, 0);
    c1.castShadow = true;
    c1.receiveShadow = true;
    cg.add(c1);

    const c2 = new THREE.Mesh(track(new THREE.BoxGeometry(0.74, 0.72, 0.88)), rustMat);
    c2.position.set(0.68, 0.5, 0.08);
    c2.castShadow = true;
    cg.add(c2);

    if (stacked) {
      const c3 = new THREE.Mesh(track(new THREE.BoxGeometry(0.84, 0.66, 0.8)), crateMat);
      c3.position.set(-0.2, 1.43, 0.04);
      c3.rotation.y = 0.12;
      c3.castShadow = true;
      cg.add(c3);
    }

    group.add(cg);
    registerBox(x, 0, z, 1.9, stacked ? 1.76 : 1.1, 1.45, id);
  };

  const addCoveredWalkwayGantry = (x: number, z: number, spanX: number, depthZ = 3.2) => {
    const gg = new THREE.Group();
    gg.position.set(x, 0, z);
    const h = 4.6;
    const deck = new THREE.Mesh(track(new THREE.BoxGeometry(spanX, 0.24, depthZ)), gratingMat);
    deck.position.y = h;
    deck.castShadow = true;
    deck.receiveShadow = true;
    gg.add(deck);

    // Side safety rails
    for (const sz of [-depthZ * 0.5 + 0.08, depthZ * 0.5 - 0.08]) {
      const rail = new THREE.Mesh(track(new THREE.BoxGeometry(spanX, 0.12, 0.08)), hazardMat);
      rail.position.set(0, h + 0.9, sz);
      gg.add(rail);
    }

    // 4 steel support columns
    for (const sx of [-spanX * 0.5 + 0.22, spanX * 0.5 - 0.22]) {
      for (const sz of [-depthZ * 0.5 + 0.22, depthZ * 0.5 - 0.22]) {
        const col = new THREE.Mesh(track(new THREE.BoxGeometry(0.28, h, 0.28)), steelMat);
        col.position.set(sx, h * 0.5, sz);
        col.castShadow = true;
        gg.add(col);
        registerBox(x + sx, 0, z + sz, 0.34, h, 0.34, `s4_gantry_col_${idx++}`);
      }
    }
    group.add(gg);
  };

  // =========================================================================
  // 1. SOUTH GATE AVENUE & CHECKPOINT APPROACH (breaks up open main road)
  // Spawn is [0.4, 0, 128.5] looking north (-Z). Place framing cover cleanly ahead!
  // =========================================================================
  addJerseyBarrier(-3.6, 118.5, 0.18, 3.2);
  addJerseyBarrier(4.4, 112.0, -0.22, 3.2);
  addSandbagWall(-5.8, 108.0, 0.05, 3, 4);
  addCrateCluster(6.5, 104.5, 0.2, true);
  addShippingContainer(-8.8, 0, 96.5, 0.06, contBlue, 6.2);
  addJerseyBarrier(2.6, 94.0, 0.0, 3.4);
  addCrateCluster(-2.2, 82.0, -0.15, false);
  addShippingContainer(9.2, 0, 79.0, 0.08, contRed, 6.0);
  addSandbagWall(3.2, 70.0, 0.12, 3, 4);
  addJerseyBarrier(-6.2, 62.5, -0.18, 3.4);
  addCoveredWalkwayGantry(0.5, 55.0, 18.0, 3.0); // overhead architectural frame on main avenue!

  // =========================================================================
  // 2. CENTRAL PLAZA (keeps spawn [4.0, 0, 24.0] completely clear!)
  // =========================================================================
  addJerseyBarrier(-2.8, 16.5, 0.25, 3.2);
  addSandbagWall(8.8, 17.5, -0.35, 3, 3);
  addShippingContainer(-9.5, 0, 11.0, 0.0, contOlive, 5.8);
  addCrateCluster(-1.2, 7.2, 0.1, true);
  addJerseyBarrier(7.4, 4.5, -0.1, 3.0);
  addCrateCluster(11.8, 29.0, 0.35, false);
  addSandbagWall(-4.6, 35.5, 0.15, 3, 4);
  addShippingContainer(-14.5, 0, 38.0, Math.PI * 0.48, contBlue, 6.0);
  addCoveredWalkwayGantry(1.0, 10.5, 14.0, 2.6);

  // =========================================================================
  // 3. WEST CORRIDOR & TURBINE APPROACH (flank routes & cover islands)
  // =========================================================================
  addShippingContainer(-24.0, 0, 2.5, 0.05, contRed, 6.0);
  addJerseyBarrier(-31.5, -7.5, 0.22, 3.2);
  addCrateCluster(-38.0, 1.5, 0.0, true);
  addSandbagWall(-46.5, -10.5, 0.1, 3, 4);
  addShippingContainer(-55.5, 0, -2.5, 0.0, contOlive, 6.2);
  addJerseyBarrier(-62.5, -12.0, -0.15, 3.0);
  addCrateCluster(-71.0, -4.5, 0.2, false);

  // =========================================================================
  // 4. NORTH RAIL YARD / DEAD STATION SIDINGS (stealth approach cover)
  // Spawn is [-36, 0, -68] — kept clear!
  // =========================================================================
  addJerseyBarrier(-29.0, -72.0, -0.35, 3.2);
  addShippingContainer(-18.5, 0, -78.0, 0.04, contBlue, 6.2);
  addCrateCluster(-10.5, -74.0, 0.18, true);
  addSandbagWall(-2.5, -83.5, 0.08, 3, 4);
  addShippingContainer(8.0, 0, -82.0, 0.0, contRed, 6.2);
  addShippingContainer(-26.0, 0, -96.0, 0.0, contOlive, 6.0);
  addCrateCluster(4.5, -94.5, -0.22, true);
  addJerseyBarrier(-12.5, -98.5, 0.12, 3.2);

  return {
    group,
    colliders,
    dispose: () => {
      group.removeFromParent();
      geos.forEach((g) => g.dispose());
    },
  };
}
