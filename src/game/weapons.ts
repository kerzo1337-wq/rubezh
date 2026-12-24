import * as THREE from 'three';
import type { WeaponId } from './types';
export { WEAPON_CONFIGS, WEAPON_ORDER } from './data';

export interface ViewmodelRig {
  root: THREE.Group;
  muzzleFlash: THREE.Group;
  muzzleWorldAnchor: THREE.Object3D;
  hipPos: THREE.Vector3;
  adsPos: THREE.Vector3;
  hipRot: THREE.Euler;
  adsRot: THREE.Euler;
  bolt?: THREE.Object3D;
  pump?: THREE.Object3D;
  magPivot?: THREE.Object3D;
  opticGroup: THREE.Group;
  suppressorGroup: THREE.Group;
  extMagGroup: THREE.Group;
  baseMagGroup?: THREE.Group;
  laserGroup: THREE.Group;
  muzzleBaseZ: number;
  muzzleSupZ: number;
  dispose: () => void;
}

export interface PlayerLegsRig {
  root: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  dispose: () => void;
}

function addBox(
  parent: THREE.Object3D,
  w: number,
  h: number,
  d: number,
  mat: THREE.Material,
  x: number,
  y: number,
  z: number,
  rx = 0,
  ry = 0,
  rz = 0
): THREE.Mesh {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(x, y, z);
  m.rotation.set(rx, ry, rz);
  parent.add(m);
  return m;
}

function addCyl(
  parent: THREE.Object3D,
  rt: number,
  rb: number,
  h: number,
  seg: number,
  mat: THREE.Material,
  x: number,
  y: number,
  z: number,
  rx = Math.PI / 2,
  ry = 0,
  rz = 0
): THREE.Mesh {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat);
  m.position.set(x, y, z);
  m.rotation.set(rx, ry, rz);
  parent.add(m);
  return m;
}

function buildDetailedHand(
  mats: {
    glove: THREE.Material;
    gloveDark: THREE.Material;
    knuckle: THREE.Material;
    skin: THREE.Material;
    camo: THREE.Material;
    cuff: THREE.Material;
    watchCase: THREE.Material;
    watchFace: THREE.Material;
  },
  isLeft: boolean,
  gripStyle: 'pistol' | 'handguard' | 'pump',
  pos: [number, number, number],
  rot: [number, number, number]
): THREE.Group {
  const arm = new THREE.Group();
  arm.position.set(pos[0], pos[1], pos[2]);
  arm.rotation.set(rot[0], rot[1], rot[2]);

  const side = isLeft ? -1 : 1;

  // Distal forearm exiting wrist smoothly back into shoulder segment
  const forearm = new THREE.Group();
  forearm.position.set(0, -0.01, 0.048);
  forearm.rotation.set(-0.08, side * -0.14, 0);
  arm.add(forearm);

  addBox(forearm, 0.088, 0.078, 0.28, mats.camo, 0, 0, 0.14);
  // Rolled sleeve cuff wrapping wrist naturally
  addBox(forearm, 0.096, 0.084, 0.036, mats.cuff, 0, 0, 0.012);
  addBox(forearm, 0.092, 0.022, 0.04, mats.cuff, 0, 0.032, 0.13);

  // Connected upper arm descending cleanly off bottom-left / bottom-right screen edge!
  const upperArm = new THREE.Group();
  upperArm.position.set(side * 0.01, -0.01, 0.26);
  upperArm.rotation.set(0.32, side * 0.22, side * 0.12);
  addBox(upperArm, 0.104, 0.096, 0.36, mats.camo, 0, -0.02, 0.17);
  forearm.add(upperArm);

  // Skin wrist bridge between cuff and glove
  addBox(arm, 0.068, 0.056, 0.04, mats.skin, 0, -0.008, 0.026);

  // Rugged tactical watch on LEFT wrist / paracord bracer on RIGHT wrist
  if (isLeft) {
    addBox(arm, 0.074, 0.064, 0.024, mats.gloveDark, 0, -0.007, 0.032);
    addBox(arm, 0.04, 0.012, 0.034, mats.watchCase, 0.01, 0.029, 0.032);
    addBox(arm, 0.03, 0.005, 0.024, mats.watchFace, 0.01, 0.034, 0.032);
  } else {
    addBox(arm, 0.074, 0.064, 0.024, mats.cuff, 0, -0.007, 0.03);
    addBox(arm, 0.076, 0.012, 0.014, mats.watchCase, 0, 0.026, 0.03);
  }

  // Sculpted glove palm + carbon knuckle armor
  addBox(arm, 0.074, 0.05, 0.08, mats.glove, 0, -0.004, -0.024);
  addBox(arm, 0.07, 0.014, 0.048, mats.knuckle, 0, 0.023, -0.028);
  for (let i = 0; i < 4; i++) {
    addBox(arm, 0.012, 0.009, 0.014, mats.gloveDark, -0.022 + i * 0.015, 0.029, -0.046);
  }

  // Individual articulated fingers gripping weapon cleanly
  for (let i = 0; i < 4; i++) {
    const fx = -0.024 + i * 0.016;
    const fLen = i === 1 || i === 2 ? 0.044 : 0.038;
    const fg = new THREE.Group();
    fg.position.set(fx, 0.01, -0.062);

    if (gripStyle === 'pistol') {
      const isTrigger = i === 0 && !isLeft;
      fg.rotation.x = isTrigger ? 0.22 : 0.92;
      addBox(fg, 0.013, 0.014, fLen, mats.glove, 0, -0.004, -fLen * 0.5);
      addBox(fg, 0.011, 0.012, 0.026, mats.skin, 0, -0.015, -fLen * 0.85, isTrigger ? 0.3 : 1.0, 0, 0);
    } else if (gripStyle === 'handguard') {
      fg.rotation.x = -0.78 + i * 0.05;
      addBox(fg, 0.013, 0.014, fLen, mats.glove, 0, 0.008, -fLen * 0.45);
      addBox(fg, 0.011, 0.012, 0.026, mats.skin, 0, 0.022, -fLen * 0.85, -0.85, 0, 0);
    } else {
      fg.rotation.x = -0.95;
      addBox(fg, 0.013, 0.015, fLen, mats.glove, 0, 0.01, -fLen * 0.45);
      addBox(fg, 0.011, 0.012, 0.024, mats.gloveDark, 0, 0.024, -fLen * 0.78, -0.95, 0, 0);
    }
    arm.add(fg);
  }

  // Sculpted opposing thumb
  const thumb = new THREE.Group();
  const sideSign = isLeft ? 1 : -1;
  thumb.position.set(sideSign * 0.036, 0.008, -0.018);
  thumb.rotation.set(gripStyle === 'handguard' ? -0.35 : 0.15, sideSign * -0.45, sideSign * 0.32);
  addBox(thumb, 0.016, 0.016, 0.038, mats.glove, 0, 0, -0.018);
  addBox(thumb, 0.013, 0.013, 0.024, mats.skin, sideSign * -0.004, 0.006, -0.044, -0.25, 0, 0);
  arm.add(thumb);

  return arm;
}

function makeMuzzleFlash(color: number): THREE.Group {
  const g = new THREE.Group();
  const coreMat = new THREE.MeshBasicMaterial({ color: 0xfff9db, transparent: true, opacity: 0.95 });
  const outerMat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.85 });
  const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.06, 0), coreMat);
  core.scale.set(0.9, 0.9, 1.9);
  g.add(core);
  for (let i = 0; i < 4; i++) {
    const fin = new THREE.Mesh(new THREE.ConeGeometry(0.034, 0.22, 4), outerMat);
    fin.rotation.x = Math.PI / 2;
    fin.rotation.z = (i * Math.PI) / 4;
    fin.position.z = -0.08;
    g.add(fin);
  }
  g.visible = false;
  return g;
}

function makeOpticGroup(metal: THREE.Material): THREE.Group {
  const g = new THREE.Group();
  addBox(g, 0.034, 0.012, 0.068, metal, 0, 0, 0); // mount base
  addBox(g, 0.038, 0.028, 0.008, metal, 0, 0.02, -0.024); // front rim
  addBox(g, 0.006, 0.028, 0.042, metal, -0.018, 0.02, -0.006);
  addBox(g, 0.006, 0.028, 0.042, metal, 0.018, 0.02, -0.006);
  addBox(g, 0.038, 0.006, 0.042, metal, 0, 0.034, -0.006);
  const lens = new THREE.Mesh(
    new THREE.PlaneGeometry(0.03, 0.022),
    new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.18, side: THREE.DoubleSide })
  );
  lens.position.set(0, 0.02, -0.02);
  g.add(lens);
  const dot = new THREE.Mesh(
    new THREE.CircleGeometry(0.0028, 8),
    new THREE.MeshBasicMaterial({ color: 0xff2b2b })
  );
  dot.position.set(0, 0.02, -0.018);
  g.add(dot);
  g.visible = false;
  return g;
}

function makeSuppressorGroup(metalDark: THREE.Material, gunSteel: THREE.Material, radius: number, length: number): THREE.Group {
  const g = new THREE.Group();
  addCyl(g, radius, radius, length, 10, metalDark, 0, 0, -length * 0.5);
  addCyl(g, radius * 1.08, radius * 1.08, 0.018, 10, gunSteel, 0, 0, -0.018);
  addCyl(g, radius * 1.08, radius * 1.08, 0.014, 10, gunSteel, 0, 0, -length + 0.02);
  g.visible = false;
  return g;
}

function makeLaserGroup(metalDark: THREE.Material): THREE.Group {
  const g = new THREE.Group();
  addBox(g, 0.022, 0.022, 0.068, metalDark, 0, 0, 0);
  const emit = new THREE.Mesh(
    new THREE.CircleGeometry(0.0045, 6),
    new THREE.MeshBasicMaterial({ color: 0x22c55e })
  );
  emit.position.set(0, 0, -0.035);
  g.add(emit);
  const beam = new THREE.Mesh(
    new THREE.CylinderGeometry(0.0014, 0.0014, 18, 4),
    new THREE.MeshBasicMaterial({ color: 0x4ade80, transparent: true, opacity: 0.34 })
  );
  beam.rotation.x = Math.PI / 2;
  beam.position.set(0, 0, -9.04);
  g.add(beam);
  g.visible = false;
  return g;
}

export function applyAttachments(
  rig: ViewmodelRig,
  opts: { optic: boolean; suppressor: boolean; extMag: boolean; laser: boolean }
): void {
  rig.opticGroup.visible = opts.optic;
  rig.suppressorGroup.visible = opts.suppressor;
  rig.extMagGroup.visible = opts.extMag;
  if (rig.baseMagGroup) rig.baseMagGroup.visible = !opts.extMag;
  rig.laserGroup.visible = opts.laser;
  const mz = opts.suppressor ? rig.muzzleSupZ : rig.muzzleBaseZ;
  rig.muzzleFlash.position.z = mz;
  rig.muzzleWorldAnchor.position.z = mz;
}

export function buildViewmodel(id: WeaponId, camoTex: THREE.Texture): ViewmodelRig {
  const root = new THREE.Group();

  const gunMetal = new THREE.MeshStandardMaterial({ color: 0x2e353d, metalness: 0.78, roughness: 0.32 });
  const gunSteel = new THREE.MeshStandardMaterial({ color: 0x626b75, metalness: 0.85, roughness: 0.25 });
  const polymer = new THREE.MeshStandardMaterial({ color: 0x1e2226, metalness: 0.14, roughness: 0.72 });
  const wood = new THREE.MeshStandardMaterial({ color: 0x9b5a2e, metalness: 0.05, roughness: 0.65 });
  const bakelite = new THREE.MeshStandardMaterial({ color: 0xb45328, metalness: 0.08, roughness: 0.56 });
  const olive = new THREE.MeshStandardMaterial({ color: 0x4e5e44, metalness: 0.12, roughness: 0.68 });
  const brass = new THREE.MeshStandardMaterial({ color: 0xd4a24c, metalness: 0.82, roughness: 0.28 });

  const armMats = {
    camo: new THREE.MeshLambertMaterial({ map: camoTex }),
    cuff: new THREE.MeshLambertMaterial({ color: 0x2d3528 }),
    skin: new THREE.MeshLambertMaterial({ color: 0xd4a37f }),
    glove: new THREE.MeshLambertMaterial({ color: 0x26292d }),
    gloveDark: new THREE.MeshLambertMaterial({ color: 0x181a1c }),
    knuckle: new THREE.MeshStandardMaterial({ color: 0x3b4046, roughness: 0.42, metalness: 0.35 }),
    watchCase: new THREE.MeshStandardMaterial({ color: 0x50565d, roughness: 0.35, metalness: 0.8 }),
    watchFace: new THREE.MeshBasicMaterial({ color: 0x86efac }),
  };

  const muzzleWorldAnchor = new THREE.Object3D();
  let muzzleFlash: THREE.Group;
  let opticGroup = new THREE.Group();
  let suppressorGroup = new THREE.Group();
  let extMagGroup = new THREE.Group();
  let baseMagGroup: THREE.Group | undefined;
  let laserGroup = new THREE.Group();
  let bolt: THREE.Object3D | undefined;
  let pump: THREE.Object3D | undefined;
  let magPivot: THREE.Object3D | undefined;
  let muzzleBaseZ = -0.7;
  let muzzleSupZ = -0.9;
  let hipPos: THREE.Vector3;
  let adsPos: THREE.Vector3;
  let hipRot: THREE.Euler;
  let adsRot: THREE.Euler;

  if (id === 'ak74m') {
    // Receiver & ribbed dust cover
    addBox(root, 0.056, 0.072, 0.36, gunMetal, 0, 0, 0);
    addBox(root, 0.05, 0.022, 0.28, gunSteel, 0, 0.042, 0.02);
    // Picatinny rail strip
    addBox(root, 0.024, 0.008, 0.16, gunMetal, 0, 0.054, -0.02);
    // Selector lever & rear sight
    addBox(root, 0.006, 0.016, 0.095, gunSteel, 0.031, 0.008, 0.05, 0.12, 0, 0);
    addBox(root, 0.03, 0.022, 0.046, gunMetal, 0, 0.058, -0.1);
    // Bolt handle
    bolt = addBox(root, 0.038, 0.015, 0.046, gunSteel, 0.034, 0.02, -0.04);
    // Wooden stock
    addBox(root, 0.042, 0.068, 0.25, wood, 0, -0.014, 0.29, -0.07, 0, 0);
    addBox(root, 0.046, 0.082, 0.02, polymer, 0, -0.028, 0.415);
    // Grip
    addBox(root, 0.034, 0.11, 0.046, bakelite, 0, -0.078, 0.1, 0.26, 0, 0);
    // Handguard + gas tube
    addBox(root, 0.052, 0.048, 0.2, wood, 0, -0.006, -0.27);
    addBox(root, 0.044, 0.026, 0.18, wood, 0, 0.032, -0.26);
    addCyl(root, 0.011, 0.011, 0.24, 8, gunMetal, 0, 0.034, -0.31);
    // Barrel + front sight tower + muzzle brake
    addCyl(root, 0.01, 0.01, 0.34, 8, gunMetal, 0, 0.006, -0.5);
    addBox(root, 0.012, 0.052, 0.022, gunMetal, 0, 0.036, -0.6);
    addCyl(root, 0.014, 0.012, 0.058, 8, gunSteel, 0, 0.006, -0.68);

    // Base & Extended magazines
    magPivot = new THREE.Group();
    magPivot.position.set(0, -0.035, -0.09);
    root.add(magPivot);
    baseMagGroup = new THREE.Group();
    addBox(baseMagGroup, 0.034, 0.12, 0.054, bakelite, 0, -0.06, -0.01, 0.22, 0, 0);
    addBox(baseMagGroup, 0.034, 0.1, 0.052, bakelite, 0, -0.14, -0.045, 0.44, 0, 0);
    magPivot.add(baseMagGroup);

    extMagGroup = new THREE.Group();
    addBox(extMagGroup, 0.036, 0.15, 0.058, polymer, 0, -0.075, -0.015, 0.22, 0, 0);
    addBox(extMagGroup, 0.036, 0.14, 0.056, polymer, 0, -0.17, -0.055, 0.48, 0, 0);
    addBox(extMagGroup, 0.04, 0.02, 0.06, gunSteel, 0, -0.23, -0.088, 0.48, 0, 0);
    extMagGroup.visible = false;
    magPivot.add(extMagGroup);

    // Attachments
    opticGroup = makeOpticGroup(gunMetal);
    opticGroup.position.set(0, 0.058, -0.02);
    root.add(opticGroup);

    suppressorGroup = makeSuppressorGroup(gunMetal, gunSteel, 0.019, 0.2);
    suppressorGroup.position.set(0, 0.006, -0.67);
    root.add(suppressorGroup);

    laserGroup = makeLaserGroup(polymer);
    laserGroup.position.set(0.034, 0.006, -0.32);
    root.add(laserGroup);

    muzzleBaseZ = -0.73;
    muzzleSupZ = -0.9;
    muzzleFlash = makeMuzzleFlash(0xffc04d);
    muzzleFlash.position.set(0, 0.006, muzzleBaseZ);
    root.add(muzzleFlash);
    muzzleWorldAnchor.position.set(0, 0.006, muzzleBaseZ);
    root.add(muzzleWorldAnchor);

    // Ultra-detailed articulated hands
    root.add(buildDetailedHand(armMats, false, 'pistol', [0.024, -0.1, 0.14], [0.18, 0.06, -0.05]));
    root.add(buildDetailedHand(armMats, true, 'handguard', [-0.022, -0.068, -0.25], [0.12, -0.24, 0.16]));

    hipPos = new THREE.Vector3(0.24, -0.24, -0.38);
    adsPos = new THREE.Vector3(0, -0.145, -0.33);
    hipRot = new THREE.Euler(0.02, -0.05, 0);
    adsRot = new THREE.Euler(0, 0, 0);
  } else if (id === 'pm_sil') {
    // Slide + serrations + steel barrel + sights
    addBox(root, 0.034, 0.044, 0.22, gunMetal, 0, 0.022, -0.03);
    addBox(root, 0.038, 0.028, 0.056, gunSteel, 0, 0.026, 0.042); // serration block
    addBox(root, 0.03, 0.028, 0.21, polymer, 0, -0.008, -0.03); // frame
    addBox(root, 0.03, 0.008, 0.018, gunSteel, 0, 0.048, 0.06); // rear sight
    addBox(root, 0.008, 0.01, 0.012, new THREE.MeshBasicMaterial({ color: 0x4ade80 }), 0, 0.05, -0.125); // tritium dot
    addCyl(root, 0.009, 0.009, 0.08, 8, gunSteel, 0, 0.02, -0.17);
    // Grip
    addBox(root, 0.03, 0.115, 0.048, bakelite, 0, -0.062, 0.042, 0.22, 0, 0);
    bolt = addBox(root, 0.036, 0.018, 0.09, gunSteel, 0, 0.034, 0.01);

    magPivot = new THREE.Group();
    magPivot.position.set(0, -0.06, 0.042);
    root.add(magPivot);
    baseMagGroup = new THREE.Group();
    addBox(baseMagGroup, 0.022, 0.09, 0.034, gunMetal, 0, -0.02, 0, 0.22, 0, 0);
    magPivot.add(baseMagGroup);

    extMagGroup = new THREE.Group();
    addBox(extMagGroup, 0.022, 0.16, 0.034, polymer, 0, -0.055, 0.012, 0.22, 0, 0);
    extMagGroup.visible = false;
    magPivot.add(extMagGroup);

    opticGroup = makeOpticGroup(gunMetal);
    opticGroup.scale.setScalar(0.8);
    opticGroup.position.set(0, 0.045, 0.0);
    root.add(opticGroup);

    suppressorGroup = makeSuppressorGroup(gunMetal, gunSteel, 0.015, 0.19);
    suppressorGroup.position.set(0, 0.02, -0.18);
    root.add(suppressorGroup);

    laserGroup = makeLaserGroup(polymer);
    laserGroup.scale.setScalar(0.8);
    laserGroup.position.set(0, -0.02, -0.1);
    root.add(laserGroup);

    muzzleBaseZ = -0.22;
    muzzleSupZ = -0.39;
    muzzleFlash = makeMuzzleFlash(0xffe4a0);
    muzzleFlash.scale.setScalar(0.6);
    muzzleFlash.position.set(0, 0.02, muzzleBaseZ);
    root.add(muzzleFlash);
    muzzleWorldAnchor.position.set(0, 0.02, muzzleBaseZ);
    root.add(muzzleWorldAnchor);

    // Classic two-handed tactical pistol weave
    root.add(buildDetailedHand(armMats, false, 'pistol', [0.024, -0.088, 0.088], [0.16, 0.05, -0.04]));
    root.add(buildDetailedHand(armMats, true, 'pistol', [-0.028, -0.095, 0.072], [0.22, -0.36, 0.15]));

    hipPos = new THREE.Vector3(0.22, -0.22, -0.4);
    adsPos = new THREE.Vector3(0, -0.125, -0.34);
    hipRot = new THREE.Euler(0.02, -0.03, 0);
    adsRot = new THREE.Euler(0, 0, 0);
  } else if (id === 'ks23') {
    // Heavy chunky KS-23 receiver & barrel
    addBox(root, 0.066, 0.076, 0.31, gunMetal, 0, 0, -0.01);
    addBox(root, 0.024, 0.008, 0.12, gunSteel, 0, 0.042, -0.01);
    addCyl(root, 0.021, 0.021, 0.56, 10, gunSteel, 0, 0.018, -0.42);
    addCyl(root, 0.014, 0.014, 0.44, 8, gunMetal, 0, -0.02, -0.36);
    // Stock & grip
    addBox(root, 0.048, 0.076, 0.28, wood, 0, -0.026, 0.28, -0.1, 0, 0);
    addBox(root, 0.052, 0.09, 0.022, polymer, 0, -0.042, 0.42);
    addBox(root, 0.036, 0.11, 0.05, wood, 0, -0.074, 0.11, 0.3, 0, 0);
    // Side shell saddle with red 23mm shells!
    const shellRed = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.45 });
    for (let i = 0; i < 4; i++) {
      addCyl(root, 0.009, 0.009, 0.058, 6, shellRed, -0.039, 0.004, -0.05 + i * 0.03, 0, 0, 0);
      addCyl(root, 0.0095, 0.0095, 0.014, 6, brass, -0.039, -0.026, -0.05 + i * 0.03, 0, 0, 0);
    }

    // Pump + left arm attached to pump!
    pump = new THREE.Group();
    pump.position.set(0, -0.024, -0.29);
    addBox(pump, 0.064, 0.058, 0.17, wood, 0, 0, 0);
    for (let i = 0; i < 5; i++) {
      addBox(pump, 0.068, 0.01, 0.012, polymer, 0, -0.018, -0.06 + i * 0.03);
    }
    pump.add(buildDetailedHand(armMats, true, 'pump', [-0.012, -0.058, 0.02], [0.16, -0.18, 0.12]));
    root.add(pump);

    extMagGroup = new THREE.Group();
    addCyl(extMagGroup, 0.016, 0.016, 0.18, 8, gunSteel, 0, -0.02, -0.62);
    extMagGroup.visible = false;
    root.add(extMagGroup);

    opticGroup = makeOpticGroup(gunMetal);
    opticGroup.position.set(0, 0.048, -0.01);
    root.add(opticGroup);

    suppressorGroup = new THREE.Group(); // unused for shotgun
    laserGroup = makeLaserGroup(polymer);
    laserGroup.position.set(0.034, 0.0, -0.44);
    root.add(laserGroup);

    muzzleBaseZ = -0.74;
    muzzleSupZ = -0.74;
    muzzleFlash = makeMuzzleFlash(0xff8a2b);
    muzzleFlash.scale.setScalar(1.55);
    muzzleFlash.position.set(0, 0.018, muzzleBaseZ);
    root.add(muzzleFlash);
    muzzleWorldAnchor.position.set(0, 0.018, muzzleBaseZ);
    root.add(muzzleWorldAnchor);

    root.add(buildDetailedHand(armMats, false, 'pistol', [0.026, -0.098, 0.14], [0.18, 0.05, -0.04]));

    hipPos = new THREE.Vector3(0.25, -0.25, -0.36);
    adsPos = new THREE.Vector3(0, -0.142, -0.3);
    hipRot = new THREE.Euler(0.02, -0.05, 0);
    adsRot = new THREE.Euler(0, 0, 0);
  } else if (id === 'svd') {
    // Detailed SVD-M Sniper Rifle with wooden thumbhole stock & PSO-1 scope
    addBox(root, 0.052, 0.072, 0.44, gunMetal, 0, 0, -0.02);
    addBox(root, 0.044, 0.02, 0.34, gunSteel, 0, 0.042, -0.02);
    bolt = addBox(root, 0.036, 0.015, 0.055, gunSteel, 0.032, 0.02, -0.04);
    // Thumbhole wooden stock & cheek pad
    addBox(root, 0.042, 0.078, 0.3, wood, 0, -0.022, 0.32, -0.04, 0, 0);
    addBox(root, 0.044, 0.028, 0.14, polymer, 0, 0.022, 0.28);
    addBox(root, 0.046, 0.09, 0.024, polymer, 0, -0.03, 0.47);
    addBox(root, 0.032, 0.115, 0.046, wood, 0, -0.078, 0.12, 0.28, 0, 0);
    // Long wooden handguard + fluted barrel + slotted flash hider
    addBox(root, 0.048, 0.05, 0.28, wood, 0, -0.004, -0.34);
    addCyl(root, 0.012, 0.013, 0.62, 10, gunMetal, 0, 0.01, -0.72);
    addBox(root, 0.012, 0.042, 0.022, gunMetal, 0, 0.034, -0.94);
    addCyl(root, 0.016, 0.013, 0.1, 8, gunSteel, 0, 0.01, -1.04);

    // Classic PSO-1 Sniper Optical Scope
    const pso = new THREE.Group();
    pso.position.set(0, 0.088, -0.04);
    addBox(pso, 0.018, 0.042, 0.06, gunMetal, -0.024, -0.028, 0.02);
    addCyl(pso, 0.022, 0.022, 0.28, 12, gunMetal, 0, 0, -0.02);
    addCyl(pso, 0.028, 0.024, 0.06, 12, gunSteel, 0, 0, -0.17);
    addCyl(pso, 0.026, 0.022, 0.045, 10, polymer, 0, 0, 0.13);
    addCyl(pso, 0.01, 0.01, 0.02, 8, gunSteel, 0, 0.024, -0.02, 0, 0, 0);
    root.add(pso);

    magPivot = new THREE.Group();
    magPivot.position.set(0, -0.036, -0.11);
    root.add(magPivot);
    baseMagGroup = new THREE.Group();
    addBox(baseMagGroup, 0.034, 0.1, 0.072, gunMetal, 0, -0.05, 0, 0.12, 0, 0);
    magPivot.add(baseMagGroup);

    extMagGroup = new THREE.Group();
    addBox(extMagGroup, 0.036, 0.15, 0.074, polymer, 0, -0.075, 0, 0.12, 0, 0);
    extMagGroup.visible = false;
    magPivot.add(extMagGroup);

    opticGroup = new THREE.Group(); // scope already built in
    suppressorGroup = makeSuppressorGroup(gunMetal, gunSteel, 0.02, 0.24);
    suppressorGroup.position.set(0, 0.01, -1.04);
    root.add(suppressorGroup);

    laserGroup = makeLaserGroup(polymer);
    laserGroup.position.set(0.03, 0.0, -0.44);
    root.add(laserGroup);

    muzzleBaseZ = -1.1;
    muzzleSupZ = -1.28;
    muzzleFlash = makeMuzzleFlash(0xfff3b0);
    muzzleFlash.scale.setScalar(1.3);
    muzzleFlash.position.set(0, 0.01, muzzleBaseZ);
    root.add(muzzleFlash);
    muzzleWorldAnchor.position.set(0, 0.01, muzzleBaseZ);
    root.add(muzzleWorldAnchor);

    root.add(buildDetailedHand(armMats, false, 'pistol', [0.024, -0.1, 0.16], [0.18, 0.05, -0.04]));
    root.add(buildDetailedHand(armMats, true, 'handguard', [-0.022, -0.072, -0.32], [0.12, -0.24, 0.14]));

    hipPos = new THREE.Vector3(0.24, -0.25, -0.4);
    adsPos = new THREE.Vector3(0, -0.088, -0.28);
    hipRot = new THREE.Euler(0.02, -0.04, 0);
    adsRot = new THREE.Euler(0, 0, 0);
  } else {
    // RPK-16 Heavy Squad Support LMG
    addBox(root, 0.064, 0.082, 0.4, gunMetal, 0, 0, 0);
    addBox(root, 0.056, 0.026, 0.34, olive, 0, 0.044, 0.01);
    addBox(root, 0.028, 0.01, 0.22, gunSteel, 0, 0.059, -0.03);
    bolt = addBox(root, 0.044, 0.018, 0.05, gunSteel, 0.04, 0.022, -0.04);
    addBox(root, 0.052, 0.076, 0.28, olive, 0, -0.014, 0.32, -0.06, 0, 0);
    addBox(root, 0.056, 0.092, 0.024, polymer, 0, -0.03, 0.45);
    addBox(root, 0.036, 0.115, 0.048, olive, 0, -0.08, 0.11, 0.25, 0, 0);
    // Railed vented handguard + heavy barrel + bipod folded
    addBox(root, 0.062, 0.058, 0.26, olive, 0, -0.002, -0.31);
    addCyl(root, 0.014, 0.014, 0.46, 10, gunSteel, 0, 0.01, -0.58);
    addCyl(root, 0.02, 0.016, 0.08, 8, gunMetal, 0, 0.01, -0.8);
    addCyl(root, 0.008, 0.008, 0.24, 6, gunMetal, -0.026, -0.04, -0.56);
    addCyl(root, 0.008, 0.008, 0.24, 6, gunMetal, 0.026, -0.04, -0.56);

    magPivot = new THREE.Group();
    magPivot.position.set(0, -0.042, -0.1);
    root.add(magPivot);
    baseMagGroup = new THREE.Group();
    addBox(baseMagGroup, 0.04, 0.16, 0.058, polymer, 0, -0.08, -0.01, 0.22, 0, 0);
    magPivot.add(baseMagGroup);

    // Huge 95-round drum mag for ext_mag!
    extMagGroup = new THREE.Group();
    addCyl(extMagGroup, 0.092, 0.092, 0.064, 14, polymer, 0, -0.105, 0, Math.PI / 2, 0, 0);
    addCyl(extMagGroup, 0.05, 0.05, 0.068, 10, gunSteel, 0, -0.105, 0, Math.PI / 2, 0, 0);
    extMagGroup.visible = false;
    magPivot.add(extMagGroup);

    opticGroup = makeOpticGroup(gunMetal);
    opticGroup.position.set(0, 0.064, -0.02);
    root.add(opticGroup);

    suppressorGroup = makeSuppressorGroup(gunMetal, gunSteel, 0.022, 0.22);
    suppressorGroup.position.set(0, 0.01, -0.8);
    root.add(suppressorGroup);

    laserGroup = makeLaserGroup(polymer);
    laserGroup.position.set(0.04, 0.01, -0.34);
    root.add(laserGroup);

    muzzleBaseZ = -0.86;
    muzzleSupZ = -1.04;
    muzzleFlash = makeMuzzleFlash(0xffa633);
    muzzleFlash.scale.setScalar(1.25);
    muzzleFlash.position.set(0, 0.01, muzzleBaseZ);
    root.add(muzzleFlash);
    muzzleWorldAnchor.position.set(0, 0.01, muzzleBaseZ);
    root.add(muzzleWorldAnchor);

    root.add(buildDetailedHand(armMats, false, 'pistol', [0.028, -0.1, 0.15], [0.18, 0.06, -0.05]));
    root.add(buildDetailedHand(armMats, true, 'handguard', [-0.026, -0.072, -0.29], [0.12, -0.22, 0.14]));

    hipPos = new THREE.Vector3(0.24, -0.25, -0.38);
    adsPos = new THREE.Vector3(0, -0.078, -0.31);
    hipRot = new THREE.Euler(0.02, -0.05, 0);
    adsRot = new THREE.Euler(0, 0, 0);
  }

  root.position.copy(hipPos);
  root.rotation.copy(hipRot);

  return {
    root,
    muzzleFlash,
    muzzleWorldAnchor,
    hipPos,
    adsPos,
    hipRot,
    adsRot,
    bolt,
    pump,
    magPivot,
    opticGroup,
    suppressorGroup,
    extMagGroup,
    baseMagGroup,
    laserGroup,
    muzzleBaseZ,
    muzzleSupZ,
    dispose: () => {
      root.traverse((o) => {
        if ((o as THREE.Mesh).geometry) (o as THREE.Mesh).geometry.dispose();
        const m = (o as THREE.Mesh).material;
        if (Array.isArray(m)) m.forEach((x) => x.dispose());
        else if (m) m.dispose();
      });
    },
  };
}

/**
 * Visible first-person lower body: camo pants, kneepads, tactical belt pouch, combat boots.
 * Positioned below camera so looking down reveals your full grounded protagonist body!
 */
export function buildPlayerLegs(camoTex: THREE.Texture): PlayerLegsRig {
  const root = new THREE.Group();
  const camo = new THREE.MeshLambertMaterial({ map: camoTex });
  const padMat = new THREE.MeshLambertMaterial({ color: 0x2a2e32 });
  const bootMat = new THREE.MeshLambertMaterial({ color: 0x1e1915 });
  const soleMat = new THREE.MeshLambertMaterial({ color: 0x0f0d0b });

  // Slight backward offset so eyes stay clear above feet when looking straight down
  const bodyShiftZ = 0.08;

  const makeLeg = (sx: number): THREE.Group => {
    const leg = new THREE.Group();
    leg.position.set(sx * 0.145, 0.88, bodyShiftZ);
    // Thigh
    addBox(leg, 0.19, 0.44, 0.2, camo, 0, -0.22, 0);
    // Cargo pocket on outer thigh
    addBox(leg, 0.04, 0.15, 0.13, padMat, sx * 0.105, -0.2, 0.01);
    // Knee pad
    addBox(leg, 0.16, 0.12, 0.06, padMat, 0, -0.44, -0.105);
    // Shin
    addBox(leg, 0.155, 0.36, 0.165, camo, 0, -0.62, 0.01);
    // Combat boot ankle + vamp + heavy tread sole
    addBox(leg, 0.15, 0.14, 0.16, bootMat, 0, -0.78, 0.0);
    addBox(leg, 0.145, 0.085, 0.27, bootMat, 0, -0.825, -0.075);
    addBox(leg, 0.152, 0.028, 0.285, soleMat, 0, -0.866, -0.075);
    return leg;
  };

  const leftLeg = makeLeg(-1);
  const rightLeg = makeLeg(1);
  // Small waist belt strip visible at extreme downward pitch
  addBox(root, 0.46, 0.09, 0.23, padMat, 0, 0.94, bodyShiftZ);
  root.add(leftLeg, rightLeg);

  return {
    root,
    leftLeg,
    rightLeg,
    dispose: () => {
      root.traverse((o) => {
        if ((o as THREE.Mesh).geometry) (o as THREE.Mesh).geometry.dispose();
        const m = (o as THREE.Mesh).material;
        if (Array.isArray(m)) m.forEach((x) => x.dispose());
        else if (m) m.dispose();
      });
    },
  };
}
