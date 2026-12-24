import * as THREE from 'three';
import { createAllyCompanion, type AllyCompanion } from './ally';
import { LOCATIONS } from './data';
import { createShelterTextures, type ShelterTextures } from './textures';
import type { AABB, LocationId, ShelterSaveState } from './types';

export interface AutoTurret {
  head: THREE.Group;
  muzzle: THREE.Object3D;
  flash: THREE.Mesh;
  pos: THREE.Vector3;
  cooldown: number;
  fireRate: number;
  damage: number;
  range: number;
}

export interface ExplosiveBarrel {
  id: number;
  mesh: THREE.Group;
  colliderIdx: number;
  pos: THREE.Vector3;
  hp: number;
  exploded: boolean;
}

export interface ShelterMine {
  id: number;
  mesh: THREE.Group;
  pos: THREE.Vector3;
  armed: boolean;
  radius: number;
  damage: number;
}

export interface InitialEnemySpawn {
  kind: 'corp_guard' | 'corp_heavy' | 'corp_vip';
  pos: THREE.Vector3;
  patrolOffset?: THREE.Vector3;
}

export interface BuiltWorld {
  root: THREE.Group;
  colliders: AABB[];
  hitMeshes: THREE.Object3D[];
  barrels: ExplosiveBarrel[];
  mines: ShelterMine[];
  turrets: AutoTurret[];
  allies: AllyCompanion[];
  clouds: THREE.Group[];
  campfireLight: THREE.PointLight | null;
  spawnPoints: THREE.Vector3[];
  initialEnemies: InitialEnemySpawn[];
  playerSpawn: { x: number; y: number; z: number; yaw: number };
  bounds: { minX: number; maxX: number; minZ: number; maxZ: number };
  barricadeZ: number | null;
  dispose: () => void;
}

function addAutoTurret(
  parent: THREE.Object3D,
  x: number,
  z: number,
  level: number,
  steelMat: THREE.Material,
  hazardMat: THREE.Material,
  turrets: AutoTurret[]
): void {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  // Tripod legs
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2 + 0.3;
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.05, 0.08), steelMat);
    leg.position.set(Math.cos(a) * 0.32, 0.48, Math.sin(a) * 0.32);
    leg.rotation.set(Math.sin(a) * 0.38, 0, -Math.cos(a) * 0.38);
    g.add(leg);
  }
  // Collar base
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 0.22, 8), steelMat);
  base.position.y = 0.96;
  g.add(base);
  // Rotating weapon head
  const head = new THREE.Group();
  head.position.y = 1.16;
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.24, 0.56), steelMat);
  head.add(body);
  const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.05, 0.2), hazardMat);
  stripe.position.set(0, 0.06, 0.04);
  head.add(stripe);
  const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.042, 0.62, 7), steelMat);
  barrel.rotation.x = Math.PI / 2;
  barrel.position.set(0, 0.02, -0.45);
  head.add(barrel);
  const muzzle = new THREE.Object3D();
  muzzle.position.set(0, 0.02, -0.78);
  head.add(muzzle);
  const flash = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.16, 0),
    new THREE.MeshBasicMaterial({ color: 0xffe066 })
  );
  flash.position.set(0, 0.02, -0.82);
  flash.visible = false;
  head.add(flash);
  g.add(head);
  parent.add(g);

  // Fair close-defense radius: turrets only cover near the barricade!
  const range = level >= 3 ? 15.5 : level === 2 ? 14.0 : 12.5;
  turrets.push({
    head,
    muzzle,
    flash,
    pos: new THREE.Vector3(x, 1.16, z),
    cooldown: 0,
    fireRate: level >= 3 ? 0.24 : level === 2 ? 0.3 : 0.36,
    damage: level >= 3 ? 22 : level === 2 ? 18 : 15,
    range,
  });
}

function addStaticBox(
  parent: THREE.Object3D,
  w: number,
  h: number,
  d: number,
  mat: THREE.Material,
  x: number,
  y: number,
  z: number,
  colliders?: AABB[],
  hitMeshes?: THREE.Object3D[],
  castShadow = false,
  walkableTop = false
): THREE.Mesh {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(x, y, z);
  m.castShadow = castShadow;
  m.receiveShadow = true;
  parent.add(m);
  if (colliders) {
    colliders.push({
      minX: x - w / 2,
      maxX: x + w / 2,
      minY: y - h / 2,
      maxY: y + h / 2,
      minZ: z - d / 2,
      maxZ: z + d / 2,
      isWalkableTop: walkableTop,
    });
  }
  if (hitMeshes) hitMeshes.push(m);
  return m;
}

/** High-detail multi-tier pine tree with textured bark & layered needle whorls */
function addDetailedPine(
  parent: THREE.Object3D,
  x: number,
  z: number,
  scale: number,
  barkMat: THREE.Material,
  needleMat: THREE.Material,
  seed: number
): void {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  g.scale.setScalar(scale);
  g.rotation.y = seed * 2.3;

  // Tapered furrowed trunk + slight root flare
  const rootFlare = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.56, 0.9, 7), barkMat);
  rootFlare.position.y = 0.45;
  g.add(rootFlare);
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.34, 8.2, 7), barkMat);
  trunk.position.y = 4.1;
  g.add(trunk);

  // 5 asymmetrical jagged conifer tiers for rich TWZ2+ silhouette
  const tiers = [
    { y: 2.6, r: 2.65, h: 2.5 },
    { y: 4.1, r: 2.25, h: 2.4 },
    { y: 5.5, r: 1.85, h: 2.25 },
    { y: 6.85, r: 1.38, h: 2.0 },
    { y: 8.1, r: 0.88, h: 1.75 },
  ];
  tiers.forEach((t, i) => {
    const cone = new THREE.Mesh(new THREE.ConeGeometry(t.r, t.h, 8), needleMat);
    cone.position.set(Math.sin(seed + i * 1.9) * 0.14, t.y, Math.cos(seed + i * 2.1) * 0.14);
    cone.rotation.y = i * 0.48;
    cone.rotation.z = Math.sin(seed + i) * 0.045;
    g.add(cone);
  });
  parent.add(g);
}

/** High-detail birch / autumn maple tree with split branches & lush multi-cluster crown */
function addDetailedAutumnTree(
  parent: THREE.Object3D,
  x: number,
  z: number,
  scale: number,
  barkMat: THREE.Material,
  leafMat: THREE.Material,
  seed: number
): void {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  g.scale.setScalar(scale);
  g.rotation.y = seed * 1.7;

  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.28, 4.8, 7), barkMat);
  trunk.position.y = 2.4;
  trunk.rotation.z = Math.sin(seed) * 0.06;
  g.add(trunk);

  // Two diverging side limbs
  const b1 = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.11, 2.2, 5), barkMat);
  b1.position.set(0.55, 3.8, 0.1);
  b1.rotation.z = -0.62;
  g.add(b1);
  const b2 = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.11, 2.0, 5), barkMat);
  b2.position.set(-0.5, 4.1, -0.2);
  b2.rotation.z = 0.56;
  g.add(b2);

  // Multi-lobe organic foliage crown
  const clusters: [number, number, number, number][] = [
    [0, 5.4, 0, 1.55],
    [1.1, 4.75, 0.35, 1.1],
    [-1.05, 4.95, -0.35, 1.15],
    [0.25, 6.2, -0.3, 1.05],
    [-0.3, 4.65, 0.85, 0.95],
  ];
  clusters.forEach(([cx, cy, cz, cr], i) => {
    const lobe = new THREE.Mesh(new THREE.DodecahedronGeometry(cr, 1), leafMat);
    lobe.position.set(cx, cy, cz);
    lobe.scale.set(1.05, 0.88 + (i % 2) * 0.12, 1.0);
    g.add(lobe);
  });
  parent.add(g);
}

/** Instanced lush forest undergrowth: ferns, tall grass tufts & mossy rocks (hundreds of meshes in 3 draw calls!) */
function addInstancedUndergrowth(
  parent: THREE.Object3D,
  centerSafe: (x: number, z: number) => boolean,
  needleMat: THREE.Material,
  rockMat: THREE.Material
): void {
  const dummy = new THREE.Object3D();
  const sRand = (n: number) => {
    const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
    return x - Math.floor(x);
  };

  // 1. Forest shrubs / fern bushes (150 instances)
  const bushGeo = new THREE.DodecahedronGeometry(0.68, 0);
  const bushMat = new THREE.MeshLambertMaterial({ color: 0x3b582d });
  const bushInst = new THREE.InstancedMesh(bushGeo, bushMat, 150);
  let bIdx = 0;
  for (let i = 0; i < 420 && bIdx < 150; i++) {
    const x = (sRand(i * 3.1) - 0.5) * 96;
    const z = (sRand(i * 7.3) - 0.5) * 96 - 10;
    if (centerSafe(x, z)) continue;
    const sc = 0.6 + sRand(i * 11.7) * 1.1;
    dummy.position.set(x, sc * 0.25, z);
    dummy.rotation.set(0, sRand(i * 5.2) * Math.PI * 2, 0);
    dummy.scale.set(sc * 1.35, sc * 0.62, sc * 1.15);
    dummy.updateMatrix();
    bushInst.setMatrixAt(bIdx++, dummy.matrix);
  }
  bushInst.count = bIdx;
  bushInst.instanceMatrix.needsUpdate = true;
  parent.add(bushInst);

  // 2. Crisp angled grass/fern blade clumps (220 instances)
  const grassGeo = new THREE.ConeGeometry(0.28, 0.72, 4);
  const grassInst = new THREE.InstancedMesh(grassGeo, needleMat, 220);
  let gIdx = 0;
  for (let i = 0; i < 520 && gIdx < 220; i++) {
    const x = (sRand(i * 13.7 + 4) - 0.5) * 76;
    const z = (sRand(i * 17.9 + 2) - 0.5) * 78 - 10;
    if (centerSafe(x, z)) continue;
    const sc = 0.65 + sRand(i * 19.3) * 0.9;
    dummy.position.set(x, sc * 0.3, z);
    dummy.rotation.set((sRand(i) - 0.5) * 0.25, sRand(i * 2.7) * Math.PI * 2, (sRand(i + 8) - 0.5) * 0.25);
    dummy.scale.set(sc * 1.2, sc, sc * 1.2);
    dummy.updateMatrix();
    grassInst.setMatrixAt(gIdx++, dummy.matrix);
  }
  grassInst.count = gIdx;
  grassInst.instanceMatrix.needsUpdate = true;
  parent.add(grassInst);

  // 3. Mossy forest stones & rocks (75 instances)
  const stoneGeo = new THREE.DodecahedronGeometry(0.55, 0);
  const stoneInst = new THREE.InstancedMesh(stoneGeo, rockMat, 75);
  let rIdx = 0;
  for (let i = 0; i < 240 && rIdx < 75; i++) {
    const x = (sRand(i * 23.1 + 9) - 0.5) * 82;
    const z = (sRand(i * 29.7 + 5) - 0.5) * 82 - 10;
    if (centerSafe(x, z)) continue;
    const sc = 0.6 + sRand(i * 31.3) * 1.6;
    dummy.position.set(x, sc * 0.16, z);
    dummy.rotation.set(sRand(i) * 0.4, sRand(i * 4.1) * Math.PI * 2, sRand(i + 3) * 0.3);
    dummy.scale.set(sc * 1.4, sc * 0.58, sc * 1.15);
    dummy.updateMatrix();
    stoneInst.setMatrixAt(rIdx++, dummy.matrix);
  }
  stoneInst.count = rIdx;
  stoneInst.instanceMatrix.needsUpdate = true;
  parent.add(stoneInst);
}

/** Realistic trapezoidal concrete jersey barrier / FBS block with lifting loops & hazard stripe */
function addConcreteBarrier(
  parent: THREE.Object3D,
  x: number,
  z: number,
  ry: number,
  width: number,
  concMat: THREE.Material,
  darkConcMat: THREE.Material,
  hazardMat: THREE.Material,
  steelMat: THREE.Material,
  colliders: AABB[],
  hitMeshes: THREE.Object3D[]
): void {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  g.rotation.y = ry;
  // Wide heavy footing
  const base = new THREE.Mesh(new THREE.BoxGeometry(width, 0.34, 0.92), darkConcMat);
  base.position.y = 0.17;
  g.add(base);
  // Low open-sightline sloped upper wall (~0.92m total so zombies are ALWAYS clearly visible!)
  const mid = new THREE.Mesh(new THREE.BoxGeometry(width, 0.42, 0.6), concMat);
  mid.position.y = 0.55;
  g.add(mid);
  const top = new THREE.Mesh(new THREE.BoxGeometry(width, 0.18, 0.44), concMat);
  top.position.y = 0.85;
  g.add(top);
  // Worn hazard chevron stripe
  const stripe = new THREE.Mesh(new THREE.BoxGeometry(width * 0.84, 0.18, 0.63), hazardMat);
  stripe.position.y = 0.56;
  g.add(stripe);
  // Steel lifting loops protruding cleanly
  for (const lx of [-width * 0.34, width * 0.34]) {
    const loop = new THREE.Mesh(new THREE.TorusGeometry(0.075, 0.016, 5, 8, Math.PI), steelMat);
    loop.position.set(lx, 0.94, 0);
    g.add(loop);
  }
  parent.add(g);
  const hx = Math.abs(Math.cos(ry)) * (width / 2) + Math.abs(Math.sin(ry)) * 0.48;
  const hz = Math.abs(Math.sin(ry)) * (width / 2) + Math.abs(Math.cos(ry)) * 0.48;
  colliders.push({ minX: x - hx, maxX: x + hx, minY: 0, maxY: 0.96, minZ: z - hz, maxZ: z + hz });
  hitMeshes.push(base, mid, top);
}

/** Sharpened wooden defensive stakes / cheval-de-frise angled toward zombies */
function addWoodenStakes(
  parent: THREE.Object3D,
  x: number,
  z: number,
  ry: number,
  count: number,
  stakeMat: THREE.Material
): void {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  g.rotation.y = ry;
  const ropeMat = new THREE.MeshLambertMaterial({ color: 0x9b8662 });
  // Horizontal bracing crossbar
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, count * 0.58 + 0.35, 6), stakeMat);
  beam.rotation.z = Math.PI / 2;
  beam.position.set(0, 0.55, 0.14);
  g.add(beam);

  for (let i = 0; i < count; i++) {
    const sx = (i - (count - 1) / 2) * 0.56;
    const h = 1.45 + (i % 3) * 0.16;
    const stake = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.1, h, 6), stakeMat);
    stake.position.set(sx, h * 0.42, -0.18);
    stake.rotation.x = -0.52 + (i % 2) * 0.08;
    stake.rotation.z = (i % 3 - 1) * 0.07;
    g.add(stake);

    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.068, 0.34, 6), new THREE.MeshLambertMaterial({ color: 0xb99464 }));
    tip.position.set(sx + Math.sin(stake.rotation.z) * (-h * 0.48), h * 0.8 + 0.06, -0.52);
    tip.rotation.x = -0.52 + (i % 2) * 0.08;
    g.add(tip);

    // Rope tie wrapping crossbar
    const tie = new THREE.Mesh(new THREE.TorusGeometry(0.095, 0.02, 4, 7), ropeMat);
    tie.position.set(sx, 0.55, 0.06);
    g.add(tie);
  }
  parent.add(g);
}

function addFallenLog(parent: THREE.Object3D, x: number, z: number, ry: number, len: number, barkMat: THREE.Material): void {
  const g = new THREE.Group();
  g.position.set(x, 0.28, z);
  g.rotation.y = ry;
  const log = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.38, len, 7), barkMat);
  log.rotation.z = Math.PI / 2;
  g.add(log);
  const mossCap = new THREE.Mesh(new THREE.BoxGeometry(len * 0.72, 0.12, 0.38), new THREE.MeshLambertMaterial({ color: 0x456330 }));
  mossCap.position.set(0, 0.3, 0);
  g.add(mossCap);
  parent.add(g);
}

function addBarrel(
  parent: THREE.Object3D,
  id: number,
  x: number,
  z: number,
  colliders: AABB[],
  hitMeshes: THREE.Object3D[],
  barrels: ExplosiveBarrel[],
  hazardMat: THREE.Material
): void {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  const red = new THREE.MeshLambertMaterial({ color: 0xb91c1c });
  const rim = new THREE.MeshLambertMaterial({ color: 0x3b3f44 });
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 1.08, 10), red);
  body.position.y = 0.54;
  body.userData = { barrelId: id };
  g.add(body);
  const band = new THREE.Mesh(new THREE.CylinderGeometry(0.43, 0.43, 0.2, 10), hazardMat);
  band.position.y = 0.56;
  band.userData = { barrelId: id };
  g.add(band);
  const top = new THREE.Mesh(new THREE.CylinderGeometry(0.44, 0.44, 0.06, 10), rim);
  top.position.y = 1.08;
  top.userData = { barrelId: id };
  g.add(top);

  const colliderIdx = colliders.length;
  colliders.push({ minX: x - 0.45, maxX: x + 0.45, minY: 0, maxY: 1.15, minZ: z - 0.45, maxZ: z + 0.45 });
  hitMeshes.push(body, band, top);
  parent.add(g);
  barrels.push({ id, mesh: g, colliderIdx, pos: new THREE.Vector3(x, 0.6, z), hp: 35, exploded: false });
}

function addWreckedTruck(parent: THREE.Object3D, x: number, z: number, ry: number, bodyColor: number, colliders: AABB[], hitMeshes: THREE.Object3D[]): void {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  g.rotation.y = ry;
  const paint = new THREE.MeshLambertMaterial({ color: bodyColor });
  const dark = new THREE.MeshLambertMaterial({ color: 0x22262b });
  const glass = new THREE.MeshLambertMaterial({ color: 0x486274 });
  const cab = new THREE.Mesh(new THREE.BoxGeometry(2.1, 1.5, 2.0), paint);
  cab.position.set(0, 1.15, 1.2);
  g.add(cab);
  const bed = new THREE.Mesh(new THREE.BoxGeometry(2.15, 0.9, 2.8), paint);
  bed.position.set(0, 0.85, -1.2);
  g.add(bed);
  const wind = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.65, 0.1), glass);
  wind.position.set(0, 1.48, 2.22);
  g.add(wind);
  for (const [wx, wz] of [[-1.08, 1.4], [1.08, 1.4], [-1.08, -1.5], [1.08, -1.5]]) {
    const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.28, 10), dark);
    wheel.rotation.z = Math.PI / 2;
    wheel.position.set(wx, 0.42, wz);
    g.add(wheel);
  }
  parent.add(g);
  const halfX = Math.abs(Math.cos(ry)) * 1.2 + Math.abs(Math.sin(ry)) * 2.5;
  const halfZ = Math.abs(Math.sin(ry)) * 1.2 + Math.abs(Math.cos(ry)) * 2.5;
  colliders.push({ minX: x - halfX, maxX: x + halfX, minY: 0, maxY: 1.9, minZ: z - halfZ, maxZ: z + halfZ });
  hitMeshes.push(cab, bed);
}

function addClouds(root: THREE.Group): THREE.Group[] {
  const clouds: THREE.Group[] = [];
  const mat = new THREE.MeshBasicMaterial({ color: 0xf4f1ea, transparent: true, opacity: 0.7 });
  for (let i = 0; i < 10; i++) {
    const cg = new THREE.Group();
    const puffs = 3 + (i % 3);
    for (let p = 0; p < puffs; p++) {
      const m = new THREE.Mesh(new THREE.BoxGeometry(9 + (p % 2) * 5, 2.2 + (p % 2) * 1.4, 6 + (i % 3) * 2), mat);
      m.position.set((p - puffs / 2) * 5.2, (p % 2) * 1.1, (p % 2) * 1.5);
      cg.add(m);
    }
    cg.position.set(-76 + i * 20, 29 + (i % 3) * 5, -60 + (i % 4) * 24);
    root.add(cg);
    clouds.push(cg);
  }
  return clouds;
}

function addMine(parent: THREE.Object3D, id: number, x: number, z: number, mines: ShelterMine[], level: number): void {
  const g = new THREE.Group();
  g.position.set(x, 0.05, z);
  const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.48, 0.14, 10), new THREE.MeshLambertMaterial({ color: 0x3b4436 }));
  g.add(disc);
  const led = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.06, 8), new THREE.MeshBasicMaterial({ color: level >= 3 ? 0xf97316 : 0xef4444 }));
  led.position.y = 0.09;
  g.add(led);
  parent.add(g);
  mines.push({ id, mesh: g, pos: new THREE.Vector3(x, 0.1, z), armed: true, radius: level >= 2 ? 5.6 : 4.5, damage: 140 + level * 55 });
}

export function buildLocationWorld(
  location: LocationId,
  shelterState: ShelterSaveState,
  maxAniso: number
): BuiltWorld {
  const tex: ShelterTextures = createShelterTextures(maxAniso);
  const root = new THREE.Group();
  const colliders: AABB[] = [];
  const hitMeshes: THREE.Object3D[] = [];
  const barrels: ExplosiveBarrel[] = [];
  const mines: ShelterMine[] = [];
  const turrets: AutoTurret[] = [];
  const allies: AllyCompanion[] = [];
  const spawnPoints: THREE.Vector3[] = [];
  const initialEnemies: InitialEnemySpawn[] = [];
  let campfireLight: THREE.PointLight | null = null;
  let barricadeZ: number | null = null;
  let playerSpawn = { x: 0, y: 0, z: 14.8, yaw: 0 };
  let bounds = { minX: -7.2, maxX: 7.2, minZ: 12.1, maxZ: 19.3 };

  const floorMat = new THREE.MeshLambertMaterial({ map: tex.forestFloor });
  const mudMat = new THREE.MeshLambertMaterial({ map: tex.mudRoad });
  const asphaltMat = new THREE.MeshLambertMaterial({ map: tex.asphalt });
  const woodMat = new THREE.MeshLambertMaterial({ map: tex.woodPlanks });
  const stakeMat = new THREE.MeshLambertMaterial({ map: tex.stakeWood });
  const barkMat = new THREE.MeshLambertMaterial({ map: tex.pineBark });
  const birchBark = new THREE.MeshLambertMaterial({ color: 0xd9d5cc });
  const needleMat = new THREE.MeshLambertMaterial({ map: tex.pineNeedles });
  const autumnMat = new THREE.MeshLambertMaterial({ map: tex.autumnFoliage });
  const concMat = new THREE.MeshLambertMaterial({ map: tex.concrete });
  const darkConcMat = new THREE.MeshLambertMaterial({ map: tex.concreteDark });
  const rustMat = new THREE.MeshLambertMaterial({ map: tex.corrugatedRust });
  const oliveMat = new THREE.MeshLambertMaterial({ map: tex.corrugatedOlive });
  const hazardMat = new THREE.MeshLambertMaterial({ map: tex.hazard });
  const crateMat = new THREE.MeshLambertMaterial({ map: tex.crateWood });
  const sandbagMat = new THREE.MeshLambertMaterial({ color: 0xa9966f });
  const steelMat = new THREE.MeshLambertMaterial({ color: 0x3b4249 });
  const rockMat = new THREE.MeshLambertMaterial({ color: 0x676b64 });

  // Ground plane
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(260, 260), floorMat);
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  root.add(ground);
  hitMeshes.push(ground);

  // Rolling wooded forest hills framing full 360° horizon
  const hillMat = new THREE.MeshLambertMaterial({ color: 0x2c4428 });
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    const h = new THREE.Mesh(new THREE.ConeGeometry(28 + (i % 3) * 10, 16 + (i % 2) * 10, 8), hillMat);
    h.position.set(Math.cos(a) * 86, 4.5, Math.sin(a) * 86);
    root.add(h);
  }

  const clouds = addClouds(root);

  if (location === 'shelter') {
    // ------------------------------------------------------------------
    // SHELTER: OLD CONCRETE FOREST OUTPOST + BARRIERS + STAKES + ALLY
    // Deep, lush, natural forest clearing surrounded 360° by pines/birch!
    // ------------------------------------------------------------------
    barricadeZ = 11.4;
    playerSpawn = { x: 0.8, y: 0, z: 14.8, yaw: 0 };
    bounds = { minX: -7.2, maxX: 7.2, minZ: 12.1, maxZ: 19.3 };

    // Winding muddy forest track emerging from deep dense trees (NOT a flat shooting range lane!)
    const trail = new THREE.Mesh(new THREE.PlaneGeometry(8.2, 68), mudMat);
    trail.rotation.x = -Math.PI / 2;
    trail.position.set(0, 0.025, -20);
    trail.receiveShadow = true;
    root.add(trail);
    hitMeshes.push(trail);

    // Cracked concrete apron pad in front of the old bunker behind player
    addStaticBox(root, 15.5, 0.14, 9.5, darkConcMat, 0, 0.03, 17.5, undefined, hitMeshes);

    // === SMALL OLD CONCRETE BASE (BUNKER / DOT) BEHIND THE PLAYER ===
    // Main heavy mossy concrete structure
    addStaticBox(root, 12.6, 3.6, 5.2, concMat, 0, 1.8, 22.8, colliders, hitMeshes);
    // Beveled reinforcement buttresses
    addStaticBox(root, 1.1, 3.2, 1.4, darkConcMat, -5.8, 1.6, 19.9, colliders, hitMeshes);
    addStaticBox(root, 1.1, 3.2, 1.4, darkConcMat, 5.8, 1.6, 19.9, colliders, hitMeshes);
    // Thick bunker roof slab overhang with exposed rebar rods
    addStaticBox(root, 13.8, 0.55, 6.8, darkConcMat, 0, 3.85, 22.4, undefined, hitMeshes);
    for (const rx of [-5.5, -2.5, 2.5, 5.5]) {
      const rebar = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 1.2, 5), rustMat);
      rebar.rotation.x = 0.25;
      rebar.position.set(rx, 4.35, 19.3);
      root.add(rebar);
    }
    // Heavy steel blast door + round handwheel + yellow hazard band
    addStaticBox(root, 2.1, 2.4, 0.28, steelMat, 0, 1.2, 20.12);
    addStaticBox(root, 2.14, 0.24, 0.3, hazardMat, 0, 2.18, 20.12);
    const wheel = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.035, 6, 12), rustMat);
    wheel.position.set(0.55, 1.25, 19.92);
    root.add(wheel);
    // Ventilation pipe & roof radio antenna mast with blinking-look red beacon
    const vent = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 1.8, 8), rustMat);
    vent.position.set(-4.1, 4.6, 22.5);
    root.add(vent);
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.1, 5.2, 6), steelMat);
    mast.position.set(4.5, 6.4, 23.0);
    root.add(mast);
    const beacon = new THREE.Mesh(new THREE.OctahedronGeometry(0.18, 0), new THREE.MeshBasicMaterial({ color: 0xef4444 }));
    beacon.position.set(4.5, 9.1, 23.0);
    root.add(beacon);
    // Camo tarp awning sloping forward over supplies
    const tarp = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.1, 3.6), oliveMat);
    tarp.position.set(0, 3.25, 18.6);
    tarp.rotation.x = 0.22;
    root.add(tarp);
    // Campfire metal barrel glowing warmly beside player's base!
    const fireBarrel = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.38, 0.95, 10), rustMat);
    fireBarrel.position.set(4.4, 0.48, 15.6);
    root.add(fireBarrel);
    const flame = new THREE.Mesh(new THREE.OctahedronGeometry(0.34, 0), new THREE.MeshBasicMaterial({ color: 0xff8c1a }));
    flame.position.set(4.4, 1.12, 15.6);
    flame.scale.set(0.9, 1.4, 0.9);
    root.add(flame);
    campfireLight = new THREE.PointLight(0xff9436, 9, 15);
    campfireLight.position.set(4.4, 1.8, 15.6);
    root.add(campfireLight);
    // Supply crates, fuel jerrycan & radio desk near bunker wall
    addStaticBox(root, 1.1, 0.85, 1.0, crateMat, -3.8, 0.42, 18.8, colliders, hitMeshes);
    addStaticBox(root, 1.0, 0.8, 0.95, crateMat, -2.6, 0.4, 18.9, colliders, hitMeshes);
    addStaticBox(root, 1.4, 0.9, 0.85, woodMat, 3.2, 0.45, 19.2, colliders, hitMeshes);
    addStaticBox(root, 0.65, 0.38, 0.4, steelMat, 3.2, 1.08, 19.2);
    const rLed = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.06, 0.04), new THREE.MeshBasicMaterial({ color: 0x4ade80 }));
    rLed.position.set(3.38, 1.14, 18.98);
    root.add(rLed);

    // Ladder on left side of concrete bunker + electrical junction box
    for (let r = 0; r < 6; r++) {
      addStaticBox(root, 0.72, 0.07, 0.07, rustMat, -6.5, 0.6 + r * 0.55, 21.8);
    }
    addStaticBox(root, 0.08, 3.8, 0.08, rustMat, -6.85, 1.9, 21.8);
    addStaticBox(root, 0.08, 3.8, 0.08, rustMat, -6.15, 1.9, 21.8);
    addStaticBox(root, 0.62, 0.86, 0.24, steelMat, -2.5, 1.65, 20.12);

    // Warm golden volumetric sunbeams filtering through pine canopy!
    const rayMat = new THREE.MeshBasicMaterial({
      color: 0xfff3c4,
      transparent: true,
      opacity: 0.045,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    for (const [rx, rz] of [[-6, -6], [5, -14], [-3, -24], [7, 2]]) {
      const ray = new THREE.Mesh(new THREE.ConeGeometry(4.6, 26, 10, 1, true), rayMat);
      ray.position.set(rx, 11, rz);
      ray.rotation.z = 0.28;
      ray.rotation.x = 0.14;
      root.add(ray);
    }

    // Forest floor storytelling accents: tree stumps & bright red mushrooms!
    const capRed = new THREE.MeshLambertMaterial({ color: 0xb91c1c });
    const stemW = new THREE.MeshLambertMaterial({ color: 0xe7dfd1 });
    for (const [sx, sz] of [[-8.2, 6.2], [8.8, 0.4], [-9.2, -16], [9.4, -12]]) {
      const stump = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.62, 0.72, 7), barkMat);
      stump.position.set(sx, 0.36, sz);
      root.add(stump);
      const mushStem = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 0.22, 5), stemW);
      mushStem.position.set(sx + 0.65, 0.11, sz + 0.4);
      root.add(mushStem);
      const mushCap = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.14, 6), capRed);
      mushCap.position.set(sx + 0.65, 0.24, sz + 0.4);
      root.add(mushCap);
    }

    // === DEFENSE LINE: LOW OPEN-SIGHTLINE CONCRETE BARRIERS + STAKES ===
    addConcreteBarrier(root, -4.4, 11.8, 0.24, 3.4, concMat, darkConcMat, hazardMat, steelMat, colliders, hitMeshes);
    addConcreteBarrier(root, -1.2, 11.2, 0.06, 3.1, concMat, darkConcMat, hazardMat, steelMat, colliders, hitMeshes);
    addConcreteBarrier(root, 2.0, 11.2, -0.06, 3.1, concMat, darkConcMat, hazardMat, steelMat, colliders, hitMeshes);
    addConcreteBarrier(root, 5.2, 11.9, -0.25, 3.4, concMat, darkConcMat, hazardMat, steelMat, colliders, hitMeshes);

    // Low sharpened wooden stakes in front of barriers (never blocks aiming!)
    addWoodenStakes(root, -4.9, 9.6, 0.24, 5, stakeMat);
    addWoodenStakes(root, 0.4, 9.2, 0.0, 6, stakeMat);
    addWoodenStakes(root, 5.5, 9.6, -0.24, 5, stakeMat);

    // Upgrades expand FORWARD/SIDEWAYS/THICKNESS — NEVER raise a wall blocking zombie view!
    const bl = shelterState.barricadeLevel;
    if (bl >= 2) {
      // Side flank sandbag nests ONLY — center firing arc stays 100% open!
      for (const fx of [-6.4, 7.2]) {
        addStaticBox(root, 1.8, 0.55, 0.85, sandbagMat, fx, 0.28, 11.7);
        addStaticBox(root, 1.5, 0.42, 0.72, sandbagMat, fx, 0.74, 11.7);
      }
      addWoodenStakes(root, -2.5, 8.3, 0.12, 4, stakeMat);
      addWoodenStakes(root, 3.3, 8.3, -0.12, 4, stakeMat);
    }
    if (bl >= 3) {
      // Heavy steel apron plating bolted low onto front face of barriers
      addStaticBox(root, 12.2, 0.52, 0.18, steelMat, 0.4, 0.56, 10.65);
      // Ground-level Czech steel hedgehogs angled forward!
      for (const hx of [-4.2, 0.4, 4.8]) {
        for (let a = 0; a < 3; a++) {
          const beam = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.3, 0.14), steelMat);
          beam.position.set(hx, 0.48, 7.8);
          beam.rotation.set(a === 0 ? 0.78 : -0.65, a * 1.05, a === 1 ? 0.78 : -0.45);
          root.add(beam);
        }
      }
    }
    if (bl >= 4) {
      // Low razor-wire coils resting on the GROUND in front of stakes (keeps view totally clear!)
      const wireMat = new THREE.MeshLambertMaterial({ color: 0xa1a1aa });
      for (let x = -5.6; x <= 6.2; x += 1.55) {
        const coil = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.04, 5, 10), wireMat);
        coil.position.set(x, 0.34, 6.7);
        coil.rotation.y = 0.35;
        root.add(coil);
      }
    }

    // === UNLOCKABLE AI ALLY COMPANION (NO FREE ALLY AT START) ===
    if (shelterState.selectedAlly !== 'none' && shelterState.unlockedAllies.includes(shelterState.selectedAlly)) {
      const a = createAllyCompanion(shelterState.selectedAlly, new THREE.Vector3(-2.6, 0, 13.0), tex.camoSleeve);
      root.add(a.root);
      allies.push(a);
    }

    // CLOSE-RANGE AUTO-TURRETS (Lv 0 -> 3): only fire inside painted close zone!
    const tl = shelterState.turretLevel || 0;
    if (tl >= 1) {
      addAutoTurret(root, -4.4, 12.1, tl, steelMat, hazardMat, turrets);
    }
    if (tl >= 2) {
      addAutoTurret(root, 4.8, 12.1, tl, steelMat, hazardMat, turrets);
    }
    if (tl >= 1) {
      const rangeR = tl >= 3 ? 15.5 : tl === 2 ? 14.0 : 12.5;
      const arc = new THREE.Mesh(
        new THREE.RingGeometry(rangeR - 0.14, rangeR + 0.06, 36, 1, Math.PI * 0.18, Math.PI * 0.64),
        new THREE.MeshBasicMaterial({ color: 0xf59e0b, transparent: true, opacity: 0.42, side: THREE.DoubleSide, depthWrite: false })
      );
      arc.rotation.x = -Math.PI / 2;
      arc.position.set(0.2, 0.06, 12.1);
      root.add(arc);
    }

    // SUPPLY & MEDKIT CRATES
    if (shelterState.supplyLevel >= 1) {
      addStaticBox(root, 1.0, 0.56, 0.65, oliveMat, -4.6, 0.28, 16.4, colliders, hitMeshes);
      addStaticBox(root, 0.42, 0.28, 0.32, new THREE.MeshLambertMaterial({ color: 0xef4444 }), -4.6, 0.7, 16.4);
    }
    if (shelterState.supplyLevel >= 2) {
      addStaticBox(root, 0.9, 0.52, 0.62, crateMat, 4.9, 0.26, 17.8, colliders, hitMeshes);
    }
    if (shelterState.supplyLevel >= 3) {
      addStaticBox(root, 0.88, 0.72, 0.62, steelMat, -4.6, 0.36, 17.4, colliders, hitMeshes);
    }

    // UPGRADEABLE LANDMINES (Lv 0 -> 3)
    const ml = shelterState.minesLevel;
    const mineCoords: [number, number][] =
      ml === 1
        ? [[-2.6, -2], [0.4, -7], [2.9, -2]]
        : ml === 2
        ? [[-3.4, -1], [0.2, -5], [3.5, -1], [-2.2, -13], [2.4, -13]]
        : ml >= 3
        ? [[-3.8, 0], [0.2, -4], [3.8, 0], [-2.8, -10], [2.8, -10], [-2.0, -19], [2.2, -19]]
        : [];
    mineCoords.forEach(([mx, mz], i) => addMine(root, i + 1, mx, mz, mines, ml));

    // UPGRADEABLE SPOTLIGHTS mounted on bunker roof edge!
    const sl = shelterState.spotlightLevel;
    if (sl >= 1) {
      const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.35, 0.45), new THREE.MeshBasicMaterial({ color: 0xfff5cc }));
      lamp.position.set(-4.2, 3.85, 19.2);
      root.add(lamp);
      const beam = new THREE.Mesh(
        new THREE.ConeGeometry(8.2, 34, 12, 1, true),
        new THREE.MeshBasicMaterial({ color: 0xfff2b2, transparent: true, opacity: 0.075, side: THREE.DoubleSide, depthWrite: false })
      );
      beam.rotation.x = Math.PI / 2 - 0.14;
      beam.position.set(-3.2, 1.8, 2.5);
      root.add(beam);
    }
    if (sl >= 2) {
      const lamp2 = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.35, 0.45), new THREE.MeshBasicMaterial({ color: 0xfff5cc }));
      lamp2.position.set(4.2, 3.85, 19.2);
      root.add(lamp2);
      const beam2 = new THREE.Mesh(
        new THREE.ConeGeometry(8.2, 34, 12, 1, true),
        new THREE.MeshBasicMaterial({ color: 0xfff2b2, transparent: true, opacity: 0.075, side: THREE.DoubleSide, depthWrite: false })
      );
      beam2.rotation.x = Math.PI / 2 - 0.14;
      beam2.position.set(3.2, 1.8, 2.5);
      root.add(beam2);
    }

    // Natural forest props along clearing edges (instead of flat shooting-range fences!)
    addWreckedTruck(root, -12.8, -10.5, 0.55, 0x4d5d44, colliders, hitMeshes);
    addFallenLog(root, -9.8, 1.8, 0.32, 6.2, barkMat);
    addFallenLog(root, 10.6, -6.5, -0.42, 7.0, barkMat);
    addFallenLog(root, 9.8, 4.5, 0.18, 5.4, barkMat);

    // Explosive red fuel barrels scattered naturally along the forest trail
    addBarrel(root, 1, -2.6, -11, colliders, hitMeshes, barrels, hazardMat);
    addBarrel(root, 2, 3.0, -18, colliders, hitMeshes, barrels, hazardMat);
    addBarrel(root, 3, -1.8, -26, colliders, hitMeshes, barrels, hazardMat);
    addBarrel(root, 4, 3.5, -2, colliders, hitMeshes, barrels, hazardMat);
    addBarrel(root, 5, -4.1, -3.5, colliders, hitMeshes, barrels, hazardMat);

    // === DENSE 360° LUSH PINE & AUTUMN FOREST ===
    for (let i = 0; i < 68; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const layer = Math.floor(i / 22);
      const distX = 9.2 + layer * 6.4 + (i % 5) * 2.2 + Math.sin(i * 1.9) * 1.6;
      const fz = 26 - (i % 24) * 3.1 + Math.cos(i * 2.3) * 1.5;
      if (i % 5 === 0) addDetailedAutumnTree(root, side * distX, fz, 0.9 + (i % 3) * 0.18, birchBark, autumnMat, i);
      else addDetailedPine(root, side * distX, fz, 0.92 + (i % 4) * 0.2, barkMat, needleMat, i);
    }
    // Deep forest curtain behind the base & behind zombie spawn trail so zero empty horizon!
    for (let i = 0; i < 20; i++) {
      const bx = -28 + i * 3.0 + Math.sin(i) * 1.2;
      addDetailedPine(root, bx, 31 + (i % 3) * 4.5, 1.05 + (i % 3) * 0.22, barkMat, needleMat, i + 70);
      addDetailedPine(root, bx, -48 - (i % 4) * 4.2, 1.15 + (i % 3) * 0.24, barkMat, needleMat, i + 110);
    }
    // Lush instanced ferns, bushes, grass clumps & mossy stones all around clearing!
    addInstancedUndergrowth(
      root,
      (x, z) => (Math.abs(x) < 6.4 && z > -40 && z < 23) || (Math.abs(x) < 8.5 && z > 10 && z < 24),
      needleMat,
      rockMat
    );

    // Zombies emerge straight out of the deep pine forest down the trail!
    for (let i = 0; i < 7; i++) {
      spawnPoints.push(new THREE.Vector3(-5.2 + i * 1.75, 0, -39 - (i % 3) * 3));
    }
  } else if (location.startsWith('sniper_')) {
    // ------------------------------------------------------------------
    // 30 SNIPER STORY CONTRACTS: Parametric complex post-apo architecture
    // ------------------------------------------------------------------
    const def = LOCATIONS.find((l) => l.id === location);
    const idx = def?.sniperIndex ?? 0;
    const biome = def?.biome ?? 'terminal';
    const mood = def?.mood ?? 'day';
    const perchY = def?.perchHeight ?? 7.2;
    const targetDist = def?.targetDist ?? 56;
    const vipCount = def?.goalKills ?? 1;
    const guardCount = def?.guardCount ?? 4;
    const heavyCount = def?.heavyCount ?? 0;

    // Seeded pseudo-random for consistent handcrafted feel per mission
    const rng = (n: number) => {
      const s = Math.sin((idx + 1) * 127.1 + n * 311.7) * 43758.5453;
      return s - Math.floor(s);
    };

    const spawnZ = Math.round(targetDist * 0.55);
    const centerZ = -Math.round(targetDist * 0.36);
    playerSpawn = { x: 0, y: perchY, z: spawnZ, yaw: 0 };
    bounds = { minX: -5.4, maxX: 5.4, minZ: spawnZ - 2.4, maxZ: spawnZ + 2.2 };

    // Expansive ground yard
    const yardSize = Math.max(150, targetDist * 2.2);
    const yard = new THREE.Mesh(new THREE.PlaneGeometry(yardSize, yardSize), asphaltMat);
    yard.rotation.x = -Math.PI / 2;
    yard.position.set(0, 0.03, centerZ);
    yard.receiveShadow = true;
    root.add(yard);
    hitMeshes.push(yieldMeshSafe(yard));

    // Elevated sniper concrete rooftop perch + sandbag firing ledge + side cover
    addStaticBox(root, 13.4, perchY, 6.8, darkConcMat, 0, perchY / 2, spawnZ, colliders, hitMeshes, false, true);
    addStaticBox(root, 13.6, 0.72, 0.55, concMat, 0, perchY + 0.36, spawnZ - 3.15);
    addStaticBox(root, 1.5, 0.65, 0.7, sandbagMat, -3.4, perchY + 0.32, spawnZ - 2.6);
    addStaticBox(root, 1.5, 0.65, 0.7, sandbagMat, 3.4, perchY + 0.32, spawnZ - 2.6);
    addStaticBox(root, 1.2, 0.62, 0.8, crateMat, 4.8, perchY + 0.31, spawnZ + 0.4);
    addStaticBox(root, 1.2, 1.8, 0.6, concMat, -5.8, perchY + 0.9, spawnZ - 1.5);
    addStaticBox(root, 1.2, 1.8, 0.6, concMat, 5.8, perchY + 0.9, spawnZ - 1.5);

    // Distant compound perimeter walls
    const wallW = Math.max(76, targetDist * 1.15);
    const backZ = centerZ - 34;
    addStaticBox(root, wallW, 4.6, 1.2, concMat, 0, 2.3, backZ, colliders, hitMeshes);
    addStaticBox(root, 1.2, 4.6, 74, concMat, -wallW / 2, 2.3, centerZ, colliders, hitMeshes);
    addStaticBox(root, 1.2, 4.6, 74, concMat, wallW / 2, 2.3, centerZ, colliders, hitMeshes);

    const glassMat = new THREE.MeshLambertMaterial({ color: mood === 'night' ? 0xfef08a : 0x3b6078 });
    const containerRed = new THREE.MeshLambertMaterial({ color: 0x8f2d24 });
    const containerBlue = new THREE.MeshLambertMaterial({ color: 0x2a4f6b });
    const craneMat = new THREE.MeshLambertMaterial({ color: 0xd97706 });

    // Distant ruined skyline silhouettes so compound looks deep & cinematic
    for (let s = 0; s < 12; s++) {
      const bx = -66 + s * 12 + (rng(s) - 0.5) * 4;
      const bh = 12 + rng(s + 20) * 26;
      const bw = 7 + rng(s + 40) * 5;
      addStaticBox(root, bw, bh, 8, s % 2 === 0 ? darkConcMat : concMat, bx, bh / 2, backZ - 18 - rng(s + 60) * 14);
    }

    // Biome-specific architectural centerpiece
    if (biome === 'terminal') {
      addStaticBox(root, 18, 7.2, 11, concMat, -16, 3.6, centerZ - 12, colliders, hitMeshes);
      addStaticBox(root, 15, 5.2, 9, rustMat, 16, 2.6, centerZ - 10, colliders, hitMeshes);
      addStaticBox(root, 12, 0.6, 7, steelMat, 0, 4.4, centerZ + 4);
      addStaticBox(root, 0.65, 4.4, 0.65, steelMat, -5.4, 2.2, centerZ + 4);
      addStaticBox(root, 0.65, 4.4, 0.65, steelMat, 5.4, 2.2, centerZ + 4);
      addStaticBox(root, 3.4, 3.0, 3.4, darkConcMat, -10, 1.5, centerZ + 12, colliders, hitMeshes);
    } else if (biome === 'office') {
      addStaticBox(root, 26, 14, 11, darkConcMat, 0, 7, centerZ - 18, colliders, hitMeshes);
      for (let gx = -10; gx <= 10; gx += 5) {
        addStaticBox(root, 3.2, 2.6, 0.3, glassMat, gx, 4.6, centerZ - 12.4);
        addStaticBox(root, 3.2, 2.6, 0.3, glassMat, gx, 9.2, centerZ - 12.4);
      }
      addStaticBox(root, 11, 5.5, 9, concMat, -20, 2.75, centerZ + 2, colliders, hitMeshes);
      addStaticBox(root, 11, 5.5, 9, concMat, 20, 2.75, centerZ + 2, colliders, hitMeshes);
      addStaticBox(root, 30, 0.8, 3.2, steelMat, 0, 4.9, centerZ + 2);
    } else if (biome === 'depot') {
      // Fuel tankers + rail sleepers + gantry crane
      for (const tx of [-13, 0, 13]) {
        const tank = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 2.6, 12, 12), tx === 0 ? rustMat : steelMat);
        tank.rotation.z = Math.PI / 2;
        tank.position.set(tx, 2.8, centerZ - 12);
        root.add(tank);
        hitMeshes.push(tank);
      }
      addStaticBox(root, 6, 3.0, 14, containerRed, -18, 1.5, centerZ + 6, colliders, hitMeshes);
      addStaticBox(root, 6, 3.0, 14, containerBlue, 18, 1.5, centerZ + 6, colliders, hitMeshes);
    } else if (biome === 'hospital') {
      addStaticBox(root, 30, 10, 10, concMat, 0, 5, centerZ - 16, colliders, hitMeshes);
      addStaticBox(root, 10, 8, 14, concMat, -18, 4, centerZ - 2, colliders, hitMeshes);
      addStaticBox(root, 10, 8, 14, concMat, 18, 4, centerZ - 2, colliders, hitMeshes);
      const crossMat = new THREE.MeshBasicMaterial({ color: 0xef4444 });
      addStaticBox(root, 2.6, 0.65, 0.25, crossMat, 0, 8.2, centerZ - 10.9);
      addStaticBox(root, 0.65, 2.6, 0.25, crossMat, 0, 8.2, centerZ - 10.9);
    } else if (biome === 'dam') {
      // Colossal concrete dam wall & sluice towers
      addStaticBox(root, 66, 20, 8, darkConcMat, 0, 10, centerZ - 22, colliders, hitMeshes);
      for (const sx of [-18, 0, 18]) {
        addStaticBox(root, 5.2, 24, 9.5, concMat, sx, 12, centerZ - 21, colliders, hitMeshes);
      }
      addStaticBox(root, 60, 0.6, 3.2, steelMat, 0, 6.2, centerZ - 14);
      addStaticBox(root, 10, 3.8, 5, oliveMat, -12, 1.9, centerZ + 6, colliders, hitMeshes);
    } else if (biome === 'port') {
      // Towering gantry crane + colorful sea containers
      addStaticBox(root, 1.2, 18, 1.2, craneMat, -16, 9, centerZ - 10);
      addStaticBox(root, 1.2, 18, 1.2, craneMat, -16, 9, centerZ + 4);
      addStaticBox(root, 28, 1.2, 1.6, craneMat, -6, 17.5, centerZ - 3);
      for (let c = 0; c < 6; c++) {
        const cx = -18 + c * 7.2 + (rng(c + 90) - 0.5) * 1.5;
        const cz = centerZ - 8 + (c % 2) * 9;
        addStaticBox(root, 5.8, 2.9, 2.8, c % 2 === 0 ? containerRed : containerBlue, cx, 1.45, cz, colliders, hitMeshes);
        if (c % 3 === 0) addStaticBox(root, 5.8, 2.9, 2.8, rustMat, cx, 4.35, cz);
      }
    } else if (biome === 'range') {
      addStaticBox(root, 14, 5.5, 12, oliveMat, -18, 2.75, centerZ - 10, colliders, hitMeshes);
      addStaticBox(root, 14, 5.5, 12, oliveMat, 18, 2.75, centerZ - 10, colliders, hitMeshes);
      addStaticBox(root, 1.2, 15, 1.2, steelMat, 0, 7.5, centerZ - 18);
      addStaticBox(root, 8, 2.8, 4, steelMat, 0, 1.4, centerZ - 4, colliders, hitMeshes);
    } else {
      // Citadel fortress
      addStaticBox(root, 34, 16, 13, darkConcMat, 0, 8, centerZ - 20, colliders, hitMeshes);
      addStaticBox(root, 7, 13, 7, concMat, -21, 6.5, centerZ - 12, colliders, hitMeshes);
      addStaticBox(root, 7, 13, 7, concMat, 21, 6.5, centerZ - 12, colliders, hitMeshes);
      addStaticBox(root, 18, 0.7, 9, steelMat, 0, 5.2, centerZ - 8);
      for (const tx of [-12, 12]) {
        addStaticBox(root, 3.2, 3.2, 0.3, glassMat, tx, 10.5, centerZ - 13.4);
      }
    }

    // Searchlight towers for dusk/night contracts
    if (mood === 'night' || mood === 'dusk') {
      for (const lx of [-18, 18]) {
        addStaticBox(root, 0.45, 9.5, 0.45, steelMat, lx, 4.75, centerZ + 12);
        const bulb = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.55, 0.45), new THREE.MeshBasicMaterial({ color: 0xfff5cc }));
        bulb.position.set(lx, 9.6, centerZ + 12);
        root.add(bulb);
        const beam = new THREE.Mesh(
          new THREE.ConeGeometry(8.5, 28, 12, 1, true),
          new THREE.MeshBasicMaterial({ color: 0xfff2b2, transparent: true, opacity: mood === 'night' ? 0.11 : 0.06, side: THREE.DoubleSide, depthWrite: false })
        );
        beam.position.set(lx * 0.55, 4.2, centerZ + 2);
        beam.rotation.z = lx > 0 ? 0.42 : -0.42;
        beam.rotation.x = 0.25;
        root.add(beam);
      }
    }

    // Tactical props, vehicles, barriers & explosive barrels
    addWreckedTruck(root, -7 + rng(1) * 4, centerZ + 6, 0.35, 0x2d3748, colliders, hitMeshes);
    addWreckedTruck(root, 8 + rng(2) * 4, centerZ + 2, -0.4, 0x3b4252, colliders, hitMeshes);
    addConcreteBarrier(root, -8, centerZ + 14, 0.16, 3.6, concMat, darkConcMat, hazardMat, steelMat, colliders, hitMeshes);
    addConcreteBarrier(root, 8, centerZ + 14, -0.16, 3.6, concMat, darkConcMat, hazardMat, steelMat, colliders, hitMeshes);
    addBarrel(root, 1, -3.5, centerZ + 4, colliders, hitMeshes, barrels, hazardMat);
    addBarrel(root, 2, 5.5, centerZ - 2, colliders, hitMeshes, barrels, hazardMat);
    addBarrel(root, 3, 0, centerZ - 6, colliders, hitMeshes, barrels, hazardMat);

    // Spawn VIPs across varied patrol lanes (harder & faster later in campaign)
    for (let v = 0; v < vipCount; v++) {
      const vx = vipCount === 1 ? (rng(10) - 0.5) * 10 : (v === 0 ? -9 : 9) + (rng(11 + v) - 0.5) * 3;
      const vz = centerZ - 2 + (rng(15 + v) - 0.5) * 8;
      const px = (v % 2 === 0 ? 1 : -1) * (6 + rng(20 + v) * 6);
      const pz = (rng(25 + v) - 0.5) * 6;
      initialEnemies.push({
        kind: 'corp_vip',
        pos: new THREE.Vector3(vx, 0, vz),
        patrolOffset: new THREE.Vector3(px, 0, pz),
      });
    }
    // Spawn heavy guards
    for (let h = 0; h < heavyCount; h++) {
      const hx = -10 + (h / Math.max(1, heavyCount)) * 20 + (rng(30 + h) - 0.5) * 3;
      const hz = centerZ - 4 + (rng(35 + h) - 0.5) * 10;
      initialEnemies.push({
        kind: 'corp_heavy',
        pos: new THREE.Vector3(hx, 0, hz),
        patrolOffset: new THREE.Vector3(4 * (h % 2 === 0 ? 1 : -1), 0, 5),
      });
    }
    // Spawn patrolling corporate guards
    for (let g = 0; g < guardCount; g++) {
      const gx = -16 + rng(40 + g) * 32;
      const gz = centerZ - 10 + rng(50 + g) * 26;
      initialEnemies.push({
        kind: 'corp_guard',
        pos: new THREE.Vector3(gx, 0, gz),
        patrolOffset: new THREE.Vector3((rng(60 + g) - 0.5) * 14, 0, (rng(70 + g) - 0.5) * 10),
      });
    }

    // Lush trees outside perimeter
    for (let i = 0; i < 38; i++) {
      const a = (i / 38) * Math.PI * 2;
      const dist = wallW * 0.68 + (i % 4) * 5;
      addDetailedPine(root, Math.cos(a) * dist, centerZ + Math.sin(a) * dist, 1.15 + (i % 3) * 0.22, barkMat, needleMat, i);
    }
  } else if (location.startsWith('assault_')) {
    // ------------------------------------------------------------------
    // ASSAULT STORY CHAPTER: 6 UNIQUE LOCATIONS (Factory, Metro, Underground Bunker, Bio-Lab, Archive, Underground HQ)
    // ------------------------------------------------------------------
    const isMetro = location === 'assault_metro';
    const isBunker = location === 'assault_bunker';
    const isLab = location === 'assault_lab';
    const isArchive = location === 'assault_archive';
    const isHq = location === 'assault_hq';
    const isUnderground = isMetro || isBunker || isLab || isHq;

    playerSpawn = { x: 0, y: 0, z: 24, yaw: 0 };
    bounds = { minX: -20.5, maxX: 20.5, minZ: -21, maxZ: 27 };

    const slabMat = isLab
      ? new THREE.MeshLambertMaterial({ color: 0xcbd5d8 })
      : isUnderground
      ? new THREE.MeshLambertMaterial({ color: 0x3b4046 })
      : darkConcMat;
    const wallMat = isLab
      ? new THREE.MeshLambertMaterial({ color: 0xdbe4e6 })
      : isBunker
      ? new THREE.MeshLambertMaterial({ color: 0x4b5552 })
      : isMetro
      ? new THREE.MeshLambertMaterial({ color: 0x5c5b52 })
      : concMat;

    const slab = new THREE.Mesh(new THREE.PlaneGeometry(52, 60), slabMat);
    slab.rotation.x = -Math.PI / 2;
    slab.position.set(0, 0.03, 2);
    slab.receiveShadow = true;
    root.add(slab);
    hitMeshes.push(slab);

    // Outer walls
    addStaticBox(root, 44, 6.2, 1.2, wallMat, 0, 3.1, -22, colliders, hitMeshes);
    addStaticBox(root, 1.2, 6.2, 44, wallMat, -21.4, 3.1, 0, colliders, hitMeshes);
    addStaticBox(root, 1.2, 6.2, 44, wallMat, 21.4, 3.1, 0, colliders, hitMeshes);
    addStaticBox(root, 17.5, 6.2, 1.2, wallMat, -13.2, 3.1, 18, colliders, hitMeshes);
    addStaticBox(root, 17.5, 6.2, 1.2, wallMat, 13.2, 3.1, 18, colliders, hitMeshes);
    addStaticBox(root, 8.8, 1.6, 1.4, hazardMat, 0, 5.4, 18);

    // Underground reinforced concrete ceiling + glowing work light strips!
    if (isUnderground) {
      const ceil = new THREE.Mesh(new THREE.BoxGeometry(44, 0.6, 42), new THREE.MeshLambertMaterial({ color: 0x2b3036 }));
      ceil.position.set(0, 6.2, -2);
      root.add(ceil);
      const stripCol = isLab ? 0x67e8f9 : isBunker ? 0xfbbf24 : isHq ? 0xf87171 : 0xffe4b5;
      const stripMat = new THREE.MeshBasicMaterial({ color: stripCol });
      for (let lz = -16; lz <= 14; lz += 9) {
        addStaticBox(root, 12, 0.14, 0.45, stripMat, 0, 5.82, lz);
        addStaticBox(root, 6, 0.14, 0.45, stripMat, -13, 5.82, lz);
        addStaticBox(root, 6, 0.14, 0.45, stripMat, 13, 5.82, lz);
      }
      // Subtle ambient interior fill light
      const p1 = new THREE.PointLight(stripCol, 14, 36, 1.2);
      p1.position.set(0, 5.2, 2);
      const p2 = new THREE.PointLight(stripCol, 12, 34, 1.2);
      p2.position.set(0, 5.2, -13);
      root.add(p1, p2);
    } else {
      for (let bz = -14; bz <= 12; bz += 8.5) {
        addStaticBox(root, 42, 0.55, 0.65, steelMat, 0, 6.0, bz);
      }
    }

    if (isMetro) {
      // Stalled metro train car down the right track + platform columns
      addStaticBox(root, 3.8, 3.2, 24, new THREE.MeshLambertMaterial({ color: 0x3b6078 }), 10, 1.6, -2, colliders, hitMeshes);
      addStaticBox(root, 3.9, 0.45, 24.1, hazardMat, 10, 1.35, -2);
      for (const pz of [-12, -4, 4, 12]) {
        addStaticBox(root, 1.1, 6.0, 1.1, wallMat, -5, 3.0, pz, colliders, hitMeshes);
      }
      for (const [bx, bz] of [[-12, 8], [-12, -6], [-1, 10], [2, -10], [16, -12], [-12, -16]]) {
        addStaticBox(root, 2.2, 1.2, 1.4, darkConcMat, bx, 0.6, bz, colliders, hitMeshes);
      }
      addBarrel(root, 1, -2, 4, colliders, hitMeshes, barrels, hazardMat);
      addBarrel(root, 2, -11, -1, colliders, hitMeshes, barrels, hazardMat);
      addBarrel(root, 3, 4, -14, colliders, hitMeshes, barrels, hazardMat);
    } else if (isBunker) {
      // Blast corridors, heavy bulkhead doorways, ventilation ducts
      addStaticBox(root, 15, 5.6, 1.2, steelMat, -13.5, 2.8, 8, colliders, hitMeshes);
      addStaticBox(root, 15, 5.6, 1.2, steelMat, 13.5, 2.8, 8, colliders, hitMeshes);
      addStaticBox(root, 1.2, 5.6, 14, steelMat, -6.5, 2.8, -3, colliders, hitMeshes);
      addStaticBox(root, 1.2, 5.6, 14, steelMat, 6.5, 2.8, -3, colliders, hitMeshes);
      addStaticBox(root, 14, 5.6, 1.2, hazardMat, 0, 2.8, -14, colliders, hitMeshes);
      for (const [bx, bz] of [[-14, 13], [14, 13], [0, 3], [-14, -4], [14, -4], [-10, -17], [10, -17]]) {
        addStaticBox(root, 2.2, 1.25, 1.2, crateMat, bx, 0.62, bz, colliders, hitMeshes);
      }
      addBarrel(root, 1, -3.5, 10, colliders, hitMeshes, barrels, hazardMat);
      addBarrel(root, 2, 3.5, -6, colliders, hitMeshes, barrels, hazardMat);
      addBarrel(root, 3, 12, -14, colliders, hitMeshes, barrels, hazardMat);
      addBarrel(root, 4, -12, -14, colliders, hitMeshes, barrels, hazardMat);
    } else if (isLab) {
      // Bio-containment tanks glowing green + cleanroom glass chambers
      const bioMat = new THREE.MeshBasicMaterial({ color: 0x34d399, transparent: true, opacity: 0.68 });
      for (const [tx, tz] of [[-11, 6], [11, 6], [-11, -8], [11, -8], [0, -14]]) {
        addStaticBox(root, 2.8, 0.65, 2.8, steelMat, tx, 0.32, tz, colliders, hitMeshes);
        const cyl = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.95, 3.6, 12), bioMat);
        cyl.position.set(tx, 2.45, tz);
        root.add(cyl);
        addStaticBox(root, 2.8, 0.55, 2.8, steelMat, tx, 4.45, tz);
      }
      addStaticBox(root, 0.5, 4.0, 12, wallMat, -4.5, 2.0, 0, colliders, hitMeshes);
      addStaticBox(root, 0.5, 4.0, 12, wallMat, 4.5, 2.0, 0, colliders, hitMeshes);
      addBarrel(root, 1, 0, 8, colliders, hitMeshes, barrels, hazardMat);
      addBarrel(root, 2, -14, -2, colliders, hitMeshes, barrels, hazardMat);
      addBarrel(root, 3, 14, -2, colliders, hitMeshes, barrels, hazardMat);
    } else if (isArchive) {
      // Rows of dark server racks forming tight gunfight aisles
      const rackMat = new THREE.MeshLambertMaterial({ color: 0x1e293b });
      const ledMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
      for (let rx = -14; rx <= 14; rx += 7) {
        if (Math.abs(rx) < 3) continue;
        for (const rz of [8, -2, -12]) {
          addStaticBox(root, 1.5, 3.4, 4.8, rackMat, rx, 1.7, rz, colliders, hitMeshes);
          addStaticBox(root, 1.56, 0.08, 4.4, ledMat, rx, 2.5, rz);
        }
      }
      addStaticBox(root, 6, 1.2, 1.2, darkConcMat, 0, 0.6, 2, colliders, hitMeshes);
      addBarrel(root, 1, -3.5, 11, colliders, hitMeshes, barrels, hazardMat);
      addBarrel(root, 2, 3.5, -7, colliders, hitMeshes, barrels, hazardMat);
    } else if (!isHq) {
      // Factory Hall #4
      addStaticBox(root, 0.85, 4.4, 11, rustMat, 0, 2.2, 4, colliders, hitMeshes);
      addStaticBox(root, 0.85, 4.4, 10, rustMat, 0, 2.2, -13, colliders, hitMeshes);
      addStaticBox(root, 13, 4.2, 0.8, concMat, -11, 2.1, -3, colliders, hitMeshes);
      addStaticBox(root, 13, 4.2, 0.8, concMat, 11, 2.1, -3, colliders, hitMeshes);
      for (const [cx, cz] of [[-11, 9], [11, 9], [-11, -12], [11, -12]]) {
        addStaticBox(root, 1.0, 6.0, 1.0, steelMat, cx, 3.0, cz, colliders, hitMeshes);
      }
      for (const [bx, bz] of [[-5, 11], [5.5, 10], [-14, 12], [14, 4], [-6, -9], [7, -10], [0, -17], [-14, -15]]) {
        addStaticBox(root, 2.0, 1.4, 1.8, crateMat, bx, 0.7, bz, colliders, hitMeshes);
      }
      addBarrel(root, 1, -3.5, 8, colliders, hitMeshes, barrels, hazardMat);
      addBarrel(root, 2, 4.5, 2, colliders, hitMeshes, barrels, hazardMat);
      addBarrel(root, 3, -9, -8, colliders, hitMeshes, barrels, hazardMat);
      addBarrel(root, 4, 8, -14, colliders, hitMeshes, barrels, hazardMat);
    } else {
      // Final Underground HQ
      addStaticBox(root, 8.5, 1.15, 1.2, darkConcMat, 0, 0.58, 11, colliders, hitMeshes);
      addStaticBox(root, 12, 4.6, 0.85, wallMat, -14.5, 2.3, 6, colliders, hitMeshes);
      addStaticBox(root, 12, 4.6, 0.85, wallMat, 14.5, 2.3, 6, colliders, hitMeshes);
      addStaticBox(root, 0.85, 4.6, 12, wallMat, -8.5, 2.3, -4, colliders, hitMeshes);
      addStaticBox(root, 0.85, 4.6, 12, wallMat, 8.5, 2.3, -4, colliders, hitMeshes);
      addStaticBox(root, 14, 4.6, 0.85, steelMat, -12, 2.3, -12, colliders, hitMeshes);
      addStaticBox(root, 14, 4.6, 0.85, steelMat, 12, 2.3, -12, colliders, hitMeshes);
      for (const [bx, bz] of [[-14, 12], [14, 12], [-14, -2], [14, -2], [-3, 0], [3, 0], [-4, -17], [4, -17]]) {
        addStaticBox(root, 2.4, 1.15, 1.2, darkConcMat, bx, 0.58, bz, colliders, hitMeshes);
      }
      addBarrel(root, 1, -6, 12, colliders, hitMeshes, barrels, hazardMat);
      addBarrel(root, 2, 6, 12, colliders, hitMeshes, barrels, hazardMat);
      addBarrel(root, 3, -12, 2, colliders, hitMeshes, barrels, hazardMat);
      addBarrel(root, 4, 12, 2, colliders, hitMeshes, barrels, hazardMat);
      addBarrel(root, 5, 0, -14, colliders, hitMeshes, barrels, hazardMat);
    }

    // Shared corporate squad enemies & reinforcement points
    initialEnemies.push(
      { kind: 'corp_guard', pos: new THREE.Vector3(-8, 0, 10), patrolOffset: new THREE.Vector3(4, 0, 2) },
      { kind: 'corp_guard', pos: new THREE.Vector3(9, 0, 9), patrolOffset: new THREE.Vector3(-4, 0, 2) },
      { kind: isBunker || isHq ? 'corp_heavy' : 'corp_guard', pos: new THREE.Vector3(-12, 0, 2), patrolOffset: new THREE.Vector3(5, 0, 0) },
      { kind: 'corp_guard', pos: new THREE.Vector3(12, 0, 1), patrolOffset: new THREE.Vector3(-5, 0, 4) },
      { kind: 'corp_heavy', pos: new THREE.Vector3(-10, 0, -11), patrolOffset: new THREE.Vector3(6, 0, -3) },
      { kind: 'corp_heavy', pos: new THREE.Vector3(10, 0, -12), patrolOffset: new THREE.Vector3(-5, 0, -3) },
      { kind: isHq || isArchive ? 'corp_heavy' : 'corp_guard', pos: new THREE.Vector3(0, 0, -18), patrolOffset: new THREE.Vector3(9, 0, 0) }
    );
    spawnPoints.push(
      new THREE.Vector3(-16, 0, -16),
      new THREE.Vector3(16, 0, -16),
      new THREE.Vector3(-16, 0, 4),
      new THREE.Vector3(16, 0, 4),
      new THREE.Vector3(0, 0, -19)
    );

    // Spawn 2 dynamic moving squad allies!
    const c1 = shelterState.selectedAlly !== 'none' ? shelterState.selectedAlly : 'rifleman';
    const c2 = c1 === 'shotgunner' ? 'rifleman' : 'shotgunner';
    const a1 = createAllyCompanion(c1, new THREE.Vector3(-2.6, 0, 22.8), tex.camoSleeve);
    const a2 = createAllyCompanion(c2, new THREE.Vector3(2.8, 0, 22.8), tex.camoSleeve);
    root.add(a1.root, a2.root);
    allies.push(a1, a2);

    if (!isUnderground) {
      for (let i = 0; i < 32; i++) {
        const a = (i / 32) * Math.PI * 2;
        addDetailedPine(root, Math.cos(a) * 38, Math.sin(a) * 38, 1.15, barkMat, needleMat, i);
      }
    }
  } else if (location === 'gas_station') {
    playerSpawn = { x: 0, y: 0, z: 22, yaw: 0 };
    bounds = { minX: -25, maxX: 25, minZ: -24, maxZ: 26 };

    const lot = new THREE.Mesh(new THREE.PlaneGeometry(52, 56), asphaltMat);
    lot.rotation.x = -Math.PI / 2;
    lot.position.y = 0.03;
    lot.receiveShadow = true;
    root.add(lot);
    hitMeshes.push(lot);

    addStaticBox(root, 18, 0.7, 10, rustMat, 0, 5.2, -2, undefined, hitMeshes);
    for (const [px, pz] of [[-7, -5.5], [7, -5.5], [-7, 1.5], [7, 1.5]]) {
      addStaticBox(root, 0.65, 5.2, 0.65, concMat, px, 2.6, pz, colliders, hitMeshes);
    }
    for (const ix of [-3.5, 3.5]) {
      addStaticBox(root, 1.6, 0.28, 6.2, darkConcMat, ix, 0.14, -2, colliders, hitMeshes);
      addStaticBox(root, 0.9, 1.65, 1.0, rustMat, ix, 1.1, -3.5, colliders, hitMeshes);
      addStaticBox(root, 0.9, 1.65, 1.0, rustMat, ix, 1.1, -0.5, colliders, hitMeshes);
    }
    addStaticBox(root, 18, 4.4, 8, concMat, 0, 2.2, -20, colliders, hitMeshes);
    addStaticBox(root, 19, 0.45, 9, oliveMat, 0, 4.6, -20);
    addStaticBox(root, 18.2, 0.55, 0.4, hazardMat, 0, 3.7, -15.8);

    addWreckedTruck(root, -14, 10, 0.6, 0x9b3b2f, colliders, hitMeshes);
    addWreckedTruck(root, 14, -6, -0.5, 0x3b6074, colliders, hitMeshes);
    addConcreteBarrier(root, -6, 12, 0.2, 3.2, concMat, darkConcMat, hazardMat, steelMat, colliders, hitMeshes);
    addConcreteBarrier(root, 6, 12, -0.2, 3.2, concMat, darkConcMat, hazardMat, steelMat, colliders, hitMeshes);
    addBarrel(root, 1, -1.5, -2, colliders, hitMeshes, barrels, hazardMat);
    addBarrel(root, 2, 1.5, -2, colliders, hitMeshes, barrels, hazardMat);
    addBarrel(root, 3, -10, 4, colliders, hitMeshes, barrels, hazardMat);
    addBarrel(root, 4, 10, -11, colliders, hitMeshes, barrels, hazardMat);
    addBarrel(root, 5, 0, 12, colliders, hitMeshes, barrels, hazardMat);

    for (let i = 0; i < 42; i++) {
      const a = (i / 42) * Math.PI * 2;
      const dist = 32 + (i % 4) * 5.2;
      if (i % 4 === 0) addDetailedAutumnTree(root, Math.cos(a) * dist, Math.sin(a) * dist, 1.05, birchBark, autumnMat, i);
      else addDetailedPine(root, Math.cos(a) * dist, Math.sin(a) * dist, 1.05 + (i % 3) * 0.22, barkMat, needleMat, i);
    }
    addInstancedUndergrowth(root, (x, z) => Math.abs(x) < 26 && Math.abs(z) < 27, needleMat, rockMat);

    spawnPoints.push(
      new THREE.Vector3(-18, 0, -14),
      new THREE.Vector3(18, 0, -14),
      new THREE.Vector3(-18, 0, 6),
      new THREE.Vector3(18, 0, 6),
      new THREE.Vector3(0, 0, -12),
      new THREE.Vector3(-12, 0, -24),
      new THREE.Vector3(12, 0, -24)
    );
  } else {
    playerSpawn = { x: 0, y: 0, z: 28, yaw: 0 };
    bounds = { minX: -7.8, maxX: 7.8, minZ: -33, maxZ: 33 };

    const deck = new THREE.Mesh(new THREE.PlaneGeometry(18, 74), asphaltMat);
    deck.rotation.x = -Math.PI / 2;
    deck.position.y = 0.04;
    deck.receiveShadow = true;
    root.add(deck);
    hitMeshes.push(deck);

    addStaticBox(root, 1.2, 1.5, 74, concMat, -9.2, 0.75, 0, colliders, hitMeshes);
    addStaticBox(root, 1.2, 1.5, 74, concMat, 9.2, 0.75, 0, colliders, hitMeshes);
    addStaticBox(root, 19.6, 1.8, 1.2, darkConcMat, 0, 0.9, 36.5, colliders, hitMeshes);
    addStaticBox(root, 19.6, 1.8, 1.2, darkConcMat, 0, 0.9, -36.5, colliders, hitMeshes);

    addWreckedTruck(root, -4.5, 4, 0.25, 0x4f6142, colliders, hitMeshes);
    addWreckedTruck(root, 4.4, -14, -0.35, 0x4f6142, colliders, hitMeshes);
    addConcreteBarrier(root, 3.8, 16, -0.1, 3.4, concMat, darkConcMat, hazardMat, steelMat, colliders, hitMeshes);
    addConcreteBarrier(root, -4.2, -6, 0.15, 3.4, concMat, darkConcMat, hazardMat, steelMat, colliders, hitMeshes);
    addWoodenStakes(root, 3.5, 13.8, -0.1, 4, stakeMat);
    addStaticBox(root, 1.6, 1.3, 1.6, crateMat, -6.5, 0.65, 14, colliders, hitMeshes);
    addStaticBox(root, 1.6, 1.3, 1.6, crateMat, 6.2, 0.65, -24, colliders, hitMeshes);

    addBarrel(root, 1, 0, 8, colliders, hitMeshes, barrels, hazardMat);
    addBarrel(root, 2, -2.5, -2, colliders, hitMeshes, barrels, hazardMat);
    addBarrel(root, 3, 2.2, -20, colliders, hitMeshes, barrels, hazardMat);
    addBarrel(root, 4, -4.8, -24, colliders, hitMeshes, barrels, hazardMat);
    addBarrel(root, 5, 5.2, -4, colliders, hitMeshes, barrels, hazardMat);

    for (let z = -40; z <= 40; z += 5.5) {
      addDetailedPine(root, -15 - (Math.abs(z) % 6), z, 1.18, barkMat, needleMat, z + 5);
      addDetailedPine(root, 15 + (Math.abs(z) % 7), z, 1.18, barkMat, needleMat, z + 19);
    }
    addInstancedUndergrowth(root, (x, z) => Math.abs(x) < 11.2 && Math.abs(z) < 38, needleMat, rockMat);

    spawnPoints.push(
      new THREE.Vector3(-5, 0, -32),
      new THREE.Vector3(0, 0, -34),
      new THREE.Vector3(5, 0, -32),
      new THREE.Vector3(-6, 0, -18),
      new THREE.Vector3(6, 0, -10),
      new THREE.Vector3(-4, 0, -2)
    );
  }

  return {
    root,
    colliders,
    hitMeshes,
    barrels,
    mines,
    turrets,
    allies,
    clouds,
    campfireLight,
    spawnPoints,
    initialEnemies,
    playerSpawn,
    bounds,
    barricadeZ,
    dispose: () => {
      tex.dispose();
      allies.forEach((a) => a.dispose());
      root.traverse((o) => {
        if ((o as THREE.Mesh).geometry) (o as THREE.Mesh).geometry.dispose();
        const m = (o as THREE.Mesh).material;
        if (Array.isArray(m)) m.forEach((x) => x.dispose());
        else if (m) m.dispose();
      });
    },
  };
}

function yieldMeshSafe(m: THREE.Mesh): THREE.Mesh {
  return m;
}
