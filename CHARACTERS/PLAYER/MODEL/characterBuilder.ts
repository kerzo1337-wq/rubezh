import * as THREE from 'three';
import type { CharacterProfile } from '../CONFIG/characterTypes';
import { createCharacterMaterials, type CharacterMaterialSet } from '../MATERIALS/characterMaterials';
import { createCharacterSkeletonRig, type CharacterSkeletonRig } from '../RIG/skeletonRig';

export interface BuiltCharacterInstance {
  profile: CharacterProfile;
  rig: CharacterSkeletonRig;
  materials: CharacterMaterialSet;
  dispose: () => void;
}

export function buildThirdPersonCharacter(profile: CharacterProfile): BuiltCharacterInstance {
  const p = profile.proportions;
  const h = p.heightScale;
  const sw = p.shoulderWidth;
  const cd = p.chestDepth;
  const at = p.armThickness;
  const lt = p.legThickness;
  const hs = p.headScale;
  const isBoss = profile.id.startsWith('boss_');

  const rig = createCharacterSkeletonRig(p);
  const mats = createCharacterMaterials(profile);
  const geos: THREE.BufferGeometry[] = [];
  const track = <T extends THREE.BufferGeometry>(g: T): T => {
    geos.push(g);
    return g;
  };

  const addPart = (
    parent: THREE.Object3D,
    geo: THREE.BufferGeometry,
    mat: THREE.Material,
    x = 0,
    y = 0,
    z = 0,
    rx = 0,
    ry = 0,
    rz = 0
  ): THREE.Mesh => {
    const m = new THREE.Mesh(track(geo), mat);
    m.position.set(x, y, z);
    m.rotation.set(rx, ry, rz);
    m.castShadow = true;
    m.receiveShadow = true;
    parent.add(m);
    return m;
  };

  // Pelvis, belt, holster, rear dump pouch
  addPart(rig.pelvis, new THREE.BoxGeometry(0.31 * sw, 0.16 * h, 0.21 * cd), mats.trousers, 0, 0.04 * h, 0);
  addPart(rig.pelvis, new THREE.BoxGeometry(0.335 * sw, 0.052, 0.228 * cd), mats.leather, 0, 0.11 * h, 0);
  addPart(rig.pelvis, new THREE.BoxGeometry(0.065, 0.056, 0.025), mats.metalBuckle, 0, 0.11 * h, 0.118 * cd);
  addPart(rig.pelvis, new THREE.BoxGeometry(0.05, 0.12, 0.08), mats.leather, 0.18 * sw, 0.02 * h, 0.02); // sidearm holster
  addPart(rig.pelvis, new THREE.BoxGeometry(0.14, 0.1, 0.075), mats.vest, 0, 0.05 * h, -0.125 * cd); // rear dump pouch

  // Spine & Chest torso + tactical collar scarf
  addPart(rig.spine, new THREE.BoxGeometry(0.295 * sw, 0.23 * h, 0.205 * cd), mats.jacket, 0, 0.11 * h, 0);
  addPart(rig.chest, new THREE.BoxGeometry(0.345 * sw, 0.25 * h, 0.225 * cd), mats.jacket, 0, 0.12 * h, 0);
  addPart(rig.chest, new THREE.CylinderGeometry(0.088, 0.115, 0.075 * h, 12), mats.vest, 0, 0.245 * h, 0); // ballistic collar

  // Distinct rig / armor silhouettes
  if (profile.rig === 'plate_carrier' || profile.rig === 'heavy_breacher') {
    const bulk = profile.rig === 'heavy_breacher' ? 1.18 : 1.02;
    addPart(rig.chest, new THREE.BoxGeometry(0.315 * sw * bulk, 0.27 * h, 0.265 * cd * bulk), mats.vest, 0, 0.12 * h, 0);
    // Shoulder load-bearing straps
    addPart(rig.chest, new THREE.BoxGeometry(0.055, 0.05, 0.28 * cd * bulk), mats.leather, -0.105 * sw, 0.255 * h, 0);
    addPart(rig.chest, new THREE.BoxGeometry(0.055, 0.05, 0.28 * cd * bulk), mats.leather, 0.105 * sw, 0.255 * h, 0);
    // Accent unit identification patch & radio mic
    addPart(rig.chest, new THREE.BoxGeometry(0.23 * sw, 0.075, 0.036), mats.accent, 0, 0.175 * h, 0.135 * cd * bulk);
    // Triple mag pouches on abdomen
    for (let i = -1; i <= 1; i++) {
      addPart(rig.chest, new THREE.BoxGeometry(0.064, 0.115, 0.048), mats.leather, i * 0.076, 0.045 * h, 0.155 * cd * bulk);
      addPart(rig.chest, new THREE.BoxGeometry(0.058, 0.028, 0.052), mats.accent, i * 0.076, 0.092 * h, 0.156 * cd * bulk);
    }
    // Boss heavy brass/slate neck gorget & armored apron flap
    if (isBoss) {
      addPart(rig.chest, new THREE.BoxGeometry(0.28 * sw, 0.11, 0.28 * cd), mats.metalBuckle, 0, 0.265 * h, 0.01);
      addPart(rig.pelvis, new THREE.BoxGeometry(0.24 * sw, 0.16, 0.04), mats.vest, 0, -0.02, 0.125 * cd);
    }
  } else if (profile.rig === 'recon_harness' || profile.rig === 'surplus_vest') {
    addPart(rig.chest, new THREE.BoxGeometry(0.34 * sw, 0.2 * h, 0.24 * cd), mats.vest, 0, 0.11 * h, 0);
    addPart(rig.spine, new THREE.BoxGeometry(0.315 * sw, 0.12 * h, 0.215 * cd), mats.vest, 0, 0.14 * h, 0);
    addPart(rig.chest, new THREE.BoxGeometry(0.095, 0.045, 0.032), mats.accent, -0.09 * sw, 0.18 * h, 0.125 * cd);
    addPart(rig.chest, new THREE.BoxGeometry(0.058, 0.105, 0.044), mats.leather, 0.08 * sw, 0.05 * h, 0.132 * cd);
  } else {
    // Field coat / parka elongated trench hem + cross-belt harness
    addPart(rig.pelvis, new THREE.BoxGeometry(0.365 * sw, 0.28 * h, 0.245 * cd), mats.jacket, 0, -0.04 * h, 0);
    addPart(rig.chest, new THREE.BoxGeometry(0.075, 0.24 * h, 0.035), mats.vest, -0.1 * sw, 0.11 * h, 0.115 * cd, 0, 0, -0.22);
    addPart(rig.chest, new THREE.BoxGeometry(0.075, 0.24 * h, 0.035), mats.vest, 0.1 * sw, 0.11 * h, 0.115 * cd, 0, 0, 0.22);
    if (isBoss) {
      addPart(rig.chest, new THREE.BoxGeometry(0.39 * sw, 0.08, 0.27 * cd), mats.leather, 0, 0.24 * h, 0); // mantle cape collar
    }
  }

  // Backpack / Loadout configuration
  if (profile.pack === 'assault_pack' || profile.pack === 'med_bag') {
    addPart(rig.chest, new THREE.BoxGeometry(0.24, 0.31 * h, 0.14), profile.pack === 'med_bag' ? mats.accent : mats.vest, 0, 0.11 * h, -0.17 * cd);
    addPart(rig.chest, new THREE.BoxGeometry(0.18, 0.09, 0.04), mats.leather, 0, 0.04 * h, -0.25 * cd);
  } else if (profile.pack === 'breacher_kit' || profile.pack === 'frame_rucksack') {
    addPart(rig.chest, new THREE.BoxGeometry(0.29, 0.38 * h, 0.18), mats.vest, 0, 0.12 * h, -0.195 * cd);
    addPart(rig.chest, new THREE.CylinderGeometry(0.045, 0.045, 0.3, 10), mats.leather, 0, 0.33 * h, -0.195 * cd, 0, 0, Math.PI / 2);
    if (isBoss) {
      addPart(rig.chest, new THREE.CylinderGeometry(0.025, 0.025, 0.26, 8), mats.metalBuckle, -0.1, 0.42 * h, -0.19 * cd);
      addPart(rig.chest, new THREE.CylinderGeometry(0.025, 0.025, 0.26, 8), mats.metalBuckle, 0.1, 0.42 * h, -0.19 * cd);
    }
  } else if (profile.pack === 'comms_antenna') {
    addPart(rig.chest, new THREE.BoxGeometry(0.23, 0.29 * h, 0.13), mats.vest, 0, 0.1 * h, -0.165 * cd);
    addPart(rig.chest, new THREE.CylinderGeometry(0.006, 0.009, isBoss ? 0.72 : 0.52, 8), mats.metalBuckle, -0.085, (isBoss ? 0.54 : 0.44) * h, -0.17 * cd);
    if (isBoss) {
      addPart(rig.chest, new THREE.CylinderGeometry(0.006, 0.009, 0.62, 8), mats.metalBuckle, 0.085, 0.49 * h, -0.17 * cd);
    }
  } else if (profile.pack === 'slung_duffel') {
    addPart(rig.chest, new THREE.CylinderGeometry(0.088, 0.088, 0.44, 10), mats.leather, 0.02, 0.12 * h, -0.17 * cd, 0, 0, 0.62);
  } else if (profile.pack === 'hip_pouches') {
    addPart(rig.pelvis, new THREE.BoxGeometry(0.085, 0.145, 0.125), mats.leather, -0.19 * sw, 0.04, 0);
    addPart(rig.pelvis, new THREE.BoxGeometry(0.085, 0.145, 0.125), mats.leather, 0.19 * sw, 0.04, 0);
  }

  // Neck & Head + Rounded Sculpted Headgear
  addPart(rig.neck, new THREE.CylinderGeometry(0.055 * hs, 0.064 * hs, 0.1 * h, 10), mats.skin, 0, 0.05 * h, 0);
  addPart(rig.head, new THREE.SphereGeometry(0.1 * hs, 12, 10), mats.skin, 0, 0.095 * hs, 0.005).scale.set(0.9, 1.08, 0.98);

  if (profile.headgear === 'helmet_visor' || profile.headgear === 'helmet_goggles' || profile.headgear === 'helmet_comms') {
    // Rounded ballistic helmet shell + NVG bracket
    addPart(rig.head, new THREE.SphereGeometry(0.116 * hs, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.62), mats.helmet, 0, 0.115 * hs, -0.005);
    addPart(rig.head, new THREE.BoxGeometry(0.205 * hs, 0.04 * hs, 0.215 * hs), mats.helmet, 0, 0.12 * hs, -0.006);
    addPart(rig.head, new THREE.BoxGeometry(0.045, 0.04, 0.025), mats.metalBuckle, 0, 0.175 * hs, 0.105 * hs); // NVG mount
    if (profile.headgear === 'helmet_visor') {
      const visorMat = isBoss
        ? new THREE.MeshStandardMaterial({ color: 0xb05b2e, emissive: 0x7c3416, emissiveIntensity: 0.75, roughness: 0.16, metalness: 0.85 })
        : mats.visor;
      addPart(rig.head, new THREE.BoxGeometry(0.19 * hs, 0.078 * hs, 0.045), visorMat, 0, 0.1 * hs, 0.098 * hs);
    } else if (profile.headgear === 'helmet_goggles') {
      addPart(rig.head, new THREE.BoxGeometry(0.18 * hs, 0.056 * hs, 0.032), mats.visor, 0, 0.165 * hs, 0.106 * hs);
    } else {
      addPart(rig.head, new THREE.BoxGeometry(0.036, 0.085, 0.064), mats.metalBuckle, -0.11 * hs, 0.095 * hs, 0);
      addPart(rig.head, new THREE.BoxGeometry(0.036, 0.085, 0.064), mats.metalBuckle, 0.11 * hs, 0.095 * hs, 0);
    }
  } else if (profile.headgear === 'hood_mask' || profile.headgear === 'hood_respirator') {
    addPart(rig.head, new THREE.SphereGeometry(0.12 * hs, 12, 10), mats.jacket, 0, 0.105 * hs, -0.015).scale.set(0.95, 1.08, 1.02);
    addPart(rig.head, new THREE.BoxGeometry(0.155 * hs, 0.095 * hs, 0.045), mats.glove, 0, 0.052 * hs, 0.09 * hs);
    if (profile.headgear === 'hood_respirator') {
      addPart(rig.head, new THREE.CylinderGeometry(0.032, 0.032, 0.054, 10), mats.metalBuckle, -0.046, 0.04 * hs, 0.115 * hs, Math.PI / 2);
      addPart(rig.head, new THREE.CylinderGeometry(0.032, 0.032, 0.054, 10), mats.metalBuckle, 0.046, 0.04 * hs, 0.115 * hs, Math.PI / 2);
      if (isBoss) {
        const lens = new THREE.MeshStandardMaterial({ color: 0x3b8a7a, emissive: 0x266c5c, emissiveIntensity: 0.7, roughness: 0.12, metalness: 0.85 });
        addPart(rig.head, new THREE.CylinderGeometry(0.025, 0.025, 0.02, 10), lens, -0.038, 0.115 * hs, 0.106 * hs, Math.PI / 2);
        addPart(rig.head, new THREE.CylinderGeometry(0.025, 0.025, 0.02, 10), lens, 0.038, 0.115 * hs, 0.106 * hs, Math.PI / 2);
      }
    }
  } else if (profile.headgear === 'beanie_goggles' || profile.headgear === 'cap_respirator') {
    addPart(rig.head, new THREE.SphereGeometry(0.106 * hs, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.56), mats.accent, 0, 0.118 * hs, 0);
    if (profile.headgear === 'cap_respirator') {
      addPart(rig.head, new THREE.BoxGeometry(0.175 * hs, 0.018, 0.075), mats.accent, 0, 0.125 * hs, 0.11 * hs);
      addPart(rig.head, new THREE.BoxGeometry(0.12 * hs, 0.075 * hs, 0.05), mats.glove, 0, 0.045 * hs, 0.098 * hs);
    } else {
      addPart(rig.head, new THREE.BoxGeometry(0.175 * hs, 0.048 * hs, 0.03), mats.visor, 0, 0.15 * hs, 0.102 * hs);
    }
  } else if (profile.headgear === 'beret_comms') {
    addPart(rig.head, new THREE.BoxGeometry(0.185 * hs, 0.062 * hs, 0.195 * hs), mats.accent, 0.015, 0.17 * hs, 0, 0, 0, -0.16);
    addPart(rig.head, new THREE.BoxGeometry(0.03, 0.072, 0.052), mats.metalBuckle, -0.095 * hs, 0.09 * hs, 0);
  }

  // Arms + Pauldrons + Elbow pads + Hands + Fingers
  const buildArm = (
    shoulder: THREE.Group,
    upperArm: THREE.Group,
    forearm: THREE.Group,
    hand: THREE.Group,
    fingers: typeof rig.leftFingers,
    sideSign: number
  ) => {
    if (profile.pauldrons) {
      addPart(shoulder, new THREE.BoxGeometry(0.135 * at, 0.125, 0.165 * cd), mats.vest, sideSign * 0.032, 0.012, 0, 0, 0, sideSign * 0.18);
      if (isBoss) {
        addPart(shoulder, new THREE.BoxGeometry(0.03, 0.11, 0.14 * cd), mats.metalBuckle, sideSign * 0.098 * at, 0.012, 0, 0, 0, sideSign * 0.18);
      }
    } else {
      addPart(shoulder, new THREE.SphereGeometry(0.066 * at, 10, 8), mats.jacket, sideSign * 0.02, 0, 0);
    }
    addPart(upperArm, new THREE.CylinderGeometry(0.058 * at, 0.05 * at, 0.26 * h, 10), mats.jacket, 0, -0.13 * h, 0);
    addPart(forearm, new THREE.BoxGeometry(0.072 * at, 0.062, 0.042), mats.glove, 0, -0.02, -0.038 * at); // elbow pad
    addPart(forearm, new THREE.CylinderGeometry(0.05 * at, 0.04 * at, 0.24 * h, 10), mats.jacket, 0, -0.12 * h, 0);
    addPart(forearm, new THREE.CylinderGeometry(0.045 * at, 0.045 * at, 0.044, 10), mats.glove, 0, -0.23 * h, 0);
    addPart(hand, new THREE.BoxGeometry(0.068, 0.072, 0.036), mats.glove, 0, -0.034, 0);
    fingers.forEach((f, idx) => {
      const w = idx === 0 ? 0.016 : 0.013;
      const len = idx === 0 ? 0.028 : 0.032;
      addPart(f.proximal, new THREE.CylinderGeometry(w * 0.55, w * 0.5, len, 6), mats.glove, 0, -len * 0.5, 0);
      addPart(f.distal, new THREE.CylinderGeometry(w * 0.45, w * 0.4, len * 0.8, 6), mats.glove, 0, -len * 0.4, 0);
    });
  };

  buildArm(rig.leftShoulder, rig.leftUpperArm, rig.leftForearm, rig.leftHand, rig.leftFingers, -1);
  buildArm(rig.rightShoulder, rig.rightUpperArm, rig.rightForearm, rig.rightHand, rig.rightFingers, 1);

  // Legs + Kneepads + Boots with treaded soles flush at ground
  const buildLeg = (upperLeg: THREE.Group, knee: THREE.Group, lowerLeg: THREE.Group, foot: THREE.Group) => {
    addPart(upperLeg, new THREE.CylinderGeometry(0.095 * lt, 0.078 * lt, 0.42 * h, 10), mats.trousers, 0, -0.21 * h, 0);
    if (profile.kneepads) {
      addPart(knee, new THREE.BoxGeometry(0.112 * lt, 0.095, 0.06), mats.glove, 0, 0, 0.068 * lt);
    }
    addPart(lowerLeg, new THREE.CylinderGeometry(0.074 * lt, 0.056 * lt, 0.25 * h, 10), mats.trousers, 0, -0.12 * h, 0);
    addPart(lowerLeg, new THREE.CylinderGeometry(0.062 * lt, 0.058 * lt, 0.17 * h, 10), mats.leather, 0, -0.33 * h, 0);
    addPart(foot, new THREE.BoxGeometry(0.106 * lt, 0.062, 0.245), mats.leather, 0, 0.014, 0.045);
    addPart(foot, new THREE.BoxGeometry(0.112 * lt, 0.02, 0.256), mats.glove, 0, -0.018, 0.045); // heavy boot sole
  };

  buildLeg(rig.leftUpperLeg, rig.leftKnee, rig.leftLowerLeg, rig.leftFoot);
  buildLeg(rig.rightUpperLeg, rig.rightKnee, rig.rightLowerLeg, rig.rightFoot);

  return {
    profile,
    rig,
    materials: mats,
    dispose: () => {
      rig.root.removeFromParent();
      geos.forEach((g) => g.dispose());
      mats.dispose();
    },
  };
}
