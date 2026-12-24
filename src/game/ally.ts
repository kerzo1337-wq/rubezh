import * as THREE from 'three';
import type { AllyClass } from './types';

export interface AllyCompanion {
  allyClass: AllyClass;
  root: THREE.Group;
  upperBody: THREE.Group;
  head: THREE.Group;
  gunPivot: THREE.Group;
  muzzle: THREE.Object3D;
  flash: THREE.Mesh;
  pos: THREE.Vector3;
  yaw: number;
  cooldown: number;
  burstLeft: number;
  recoil: number;
  flashTimer: number;
  damage: number;
  range: number;
  fireRate: number;
  burstCount: number;
  dispose: () => void;
}

function box(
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

export function createAllyCompanion(allyClass: AllyClass, pos: THREE.Vector3, camoTex: THREE.Texture): AllyCompanion {
  const root = new THREE.Group();
  root.position.set(pos.x, 0, pos.z);

  const isShot = allyClass === 'shotgunner';
  const isSniper = allyClass === 'sniper';

  const camo = new THREE.MeshLambertMaterial({ map: camoTex });
  const vest = new THREE.MeshLambertMaterial({ color: isShot ? 0x26292e : isSniper ? 0x3b4832 : 0x3b4236 });
  const pouch = new THREE.MeshLambertMaterial({ color: isShot ? 0x8b2e26 : isSniper ? 0x4b5542 : 0x5c553b });
  const skin = new THREE.MeshLambertMaterial({ color: 0xd0a282 });
  const beard = new THREE.MeshLambertMaterial({ color: isSniper ? 0x272018 : 0x3b2c20 });
  const helmet = new THREE.MeshLambertMaterial({ color: isShot ? 0x2f353b : isSniper ? 0x36442f : 0x454f3d });
  const goggles = new THREE.MeshStandardMaterial({ color: 0x2a3d4c, roughness: 0.2, metalness: 0.7 });
  const boot = new THREE.MeshLambertMaterial({ color: 0x1e1a16 });
  const glove = new THREE.MeshLambertMaterial({ color: 0x232629 });
  const metal = new THREE.MeshStandardMaterial({ color: 0x2e353d, metalness: 0.78, roughness: 0.3 });
  const wood = new THREE.MeshLambertMaterial({ color: 0x8b522a });

  if (isShot) root.scale.set(1.12, 1.04, 1.12);

  // Staggered combat stance legs
  const makeLeg = (sx: number, zOff: number, rotX: number) => {
    const leg = new THREE.Group();
    leg.position.set(sx * 0.145, 0.88, zOff);
    leg.rotation.x = rotX;
    box(leg, 0.19, 0.42, 0.2, camo, 0, -0.21, 0);
    box(leg, 0.16, 0.12, 0.06, vest, 0, -0.43, -0.1);
    box(leg, 0.155, 0.36, 0.165, camo, 0, -0.61, 0.01);
    box(leg, 0.15, 0.12, 0.25, boot, 0, -0.8, -0.04);
    box(leg, 0.04, 0.14, 0.12, pouch, sx * 0.105, -0.18, 0);
    root.add(leg);
  };
  makeLeg(-1, -0.08, -0.08);
  makeLeg(1, 0.09, 0.12);

  const upperBody = new THREE.Group();
  upperBody.position.set(0, 0.9, 0);
  root.add(upperBody);

  box(upperBody, 0.45, 0.1, 0.26, vest, 0, 0.04, 0);
  for (const px of [-0.14, 0, 0.14]) {
    box(upperBody, 0.1, 0.14, 0.09, pouch, px, 0.08, -0.15);
  }
  box(upperBody, 0.44, 0.5, 0.26, camo, 0, 0.32, 0);
  box(upperBody, isShot ? 0.46 : 0.38, 0.38, isShot ? 0.34 : 0.31, vest, 0, 0.34, 0);
  if (isShot) {
    // Heavy shoulder pauldrons
    box(upperBody, 0.18, 0.2, 0.24, vest, -0.28, 0.5, 0);
    box(upperBody, 0.18, 0.2, 0.24, vest, 0.28, 0.5, 0);
  }
  box(upperBody, 0.26, 0.3, 0.14, pouch, 0, 0.36, 0.2);

  // Radio with green LED
  box(upperBody, 0.09, 0.16, 0.06, metal, -0.16, 0.46, -0.16);
  box(upperBody, 0.018, 0.28, 0.018, metal, -0.19, 0.65, -0.16);
  const led = new THREE.Mesh(
    new THREE.BoxGeometry(0.025, 0.025, 0.015),
    new THREE.MeshBasicMaterial({ color: isSniper ? 0x38bdf8 : isShot ? 0xf59e0b : 0x4ade80 })
  );
  led.position.set(-0.14, 0.5, -0.192);
  upperBody.add(led);

  const head = new THREE.Group();
  head.position.set(0, 0.63, 0);
  upperBody.add(head);
  box(head, 0.16, 0.12, 0.15, skin, 0, 0.02, 0);
  box(head, 0.25, 0.27, 0.25, skin, 0, 0.2, 0);
  box(head, 0.26, 0.11, 0.18, beard, 0, 0.1, -0.045);

  if (isSniper) {
    // Sniper hood + scope visor
    box(head, 0.32, 0.24, 0.34, helmet, 0, 0.29, 0.04);
    box(head, 0.24, 0.07, 0.08, goggles, 0, 0.24, -0.145);
  } else if (isShot) {
    // Heavy steel visor helmet + balaclava
    box(head, 0.26, 0.26, 0.26, vest, 0, 0.2, 0);
    box(head, 0.34, 0.2, 0.34, helmet, 0, 0.31, 0.01);
    box(head, 0.26, 0.08, 0.08, goggles, 0, 0.23, -0.16);
  } else {
    box(head, 0.31, 0.18, 0.32, helmet, 0, 0.31, 0.01);
    box(head, 0.33, 0.04, 0.34, helmet, 0, 0.24, 0);
    box(head, 0.24, 0.08, 0.07, goggles, 0, 0.29, -0.155);
  }

  const gunPivot = new THREE.Group();
  gunPivot.position.set(0.16, 0.44, -0.08);
  upperBody.add(gunPivot);

  box(gunPivot, 0.13, 0.13, 0.32, camo, 0.1, -0.02, 0.1, 0.1, 0.15, 0);
  box(gunPivot, 0.09, 0.09, 0.11, glove, 0.03, -0.05, -0.08);
  box(gunPivot, 0.125, 0.125, 0.44, camo, -0.14, -0.02, -0.18, 0.05, -0.45, 0);
  box(gunPivot, 0.09, 0.09, 0.11, glove, -0.02, -0.03, -0.34);

  let muzzleZ = -0.78;
  if (isSniper) {
    // Long SVD-M with scope & green laser beam!
    box(gunPivot, 0.055, 0.07, 0.48, metal, 0, 0.02, -0.18);
    box(gunPivot, 0.05, 0.07, 0.24, wood, 0, 0, 0.16);
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.016, 0.62, 8), metal);
    barrel.rotation.x = Math.PI / 2;
    barrel.position.set(0, 0.03, -0.72);
    gunPivot.add(barrel);
    const scope = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.24, 8), metal);
    scope.rotation.x = Math.PI / 2;
    scope.position.set(0, 0.085, -0.16);
    gunPivot.add(scope);
    const laser = new THREE.Mesh(
      new THREE.CylinderGeometry(0.0025, 0.0025, 16, 4),
      new THREE.MeshBasicMaterial({ color: 0x4ade80, transparent: true, opacity: 0.28 })
    );
    laser.rotation.x = Math.PI / 2;
    laser.position.set(0, 0.025, -8.8);
    gunPivot.add(laser);
    muzzleZ = -1.06;
  } else if (isShot) {
    // Chunky KS-23 heavy shotgun
    box(gunPivot, 0.075, 0.088, 0.34, metal, 0, 0.02, -0.14);
    box(gunPivot, 0.058, 0.075, 0.22, wood, 0, 0, 0.12);
    box(gunPivot, 0.07, 0.06, 0.18, wood, 0, 0.0, -0.36);
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.44, 8), metal);
    barrel.rotation.x = Math.PI / 2;
    barrel.position.set(0, 0.032, -0.5);
    gunPivot.add(barrel);
    muzzleZ = -0.76;
  } else {
    // AK-74M
    box(gunPivot, 0.06, 0.08, 0.36, metal, 0, 0.02, -0.16);
    box(gunPivot, 0.05, 0.07, 0.22, wood, 0, 0, 0.1);
    box(gunPivot, 0.055, 0.055, 0.18, wood, 0, 0.01, -0.38);
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.34, 8), metal);
    barrel.rotation.x = Math.PI / 2;
    barrel.position.set(0, 0.028, -0.58);
    gunPivot.add(barrel);
    box(gunPivot, 0.038, 0.18, 0.06, new THREE.MeshLambertMaterial({ color: 0xb45328 }), 0, -0.09, -0.22, 0.24, 0, 0);
  }

  const muzzle = new THREE.Object3D();
  muzzle.position.set(0, 0.028, muzzleZ);
  gunPivot.add(muzzle);

  const flash = new THREE.Mesh(
    new THREE.OctahedronGeometry(isShot ? 0.22 : 0.15, 0),
    new THREE.MeshBasicMaterial({ color: isSniper ? 0xfff3b0 : 0xffd166, transparent: true, opacity: 0.94 })
  );
  flash.position.set(0, 0.028, muzzleZ);
  flash.visible = false;
  gunPivot.add(flash);

  const stats =
    allyClass === 'sniper'
      ? { damage: 145, range: 56, fireRate: 1.85, burstCount: 1 }
      : allyClass === 'shotgunner'
      ? { damage: 95, range: 22, fireRate: 1.1, burstCount: 1 }
      : { damage: 26, range: 44, fireRate: 0.16, burstCount: 3 };

  return {
    allyClass,
    root,
    upperBody,
    head,
    gunPivot,
    muzzle,
    flash,
    pos: pos.clone(),
    yaw: 0,
    cooldown: 0.8,
    burstLeft: stats.burstCount,
    recoil: 0,
    flashTimer: 0,
    damage: stats.damage,
    range: stats.range,
    fireRate: stats.fireRate,
    burstCount: stats.burstCount,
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
