import * as THREE from 'three';
import type { BodyProportions } from '../CONFIG/characterTypes';

export interface FingerJointChain {
  proximal: THREE.Group;
  distal: THREE.Group;
}

export interface CharacterSkeletonRig {
  root: THREE.Group;
  pelvis: THREE.Group;
  spine: THREE.Group;
  chest: THREE.Group;
  neck: THREE.Group;
  head: THREE.Group;

  leftShoulder: THREE.Group;
  leftUpperArm: THREE.Group;
  leftElbow: THREE.Group;
  leftForearm: THREE.Group;
  leftWrist: THREE.Group;
  leftHand: THREE.Group;
  leftFingers: FingerJointChain[];

  rightShoulder: THREE.Group;
  rightUpperArm: THREE.Group;
  rightElbow: THREE.Group;
  rightForearm: THREE.Group;
  rightWrist: THREE.Group;
  rightHand: THREE.Group;
  rightFingers: FingerJointChain[];

  leftHip: THREE.Group;
  leftUpperLeg: THREE.Group;
  leftKnee: THREE.Group;
  leftLowerLeg: THREE.Group;
  leftAnkle: THREE.Group;
  leftFoot: THREE.Group;

  rightHip: THREE.Group;
  rightUpperLeg: THREE.Group;
  rightKnee: THREE.Group;
  rightLowerLeg: THREE.Group;
  rightAnkle: THREE.Group;
  rightFoot: THREE.Group;

  equipSocketRight: THREE.Group;
  allJoints: Record<string, THREE.Group>;
  bindPositions: Map<THREE.Group, THREE.Vector3>;
}

function makeJoint(name: string, x = 0, y = 0, z = 0, parent?: THREE.Object3D): THREE.Group {
  const j = new THREE.Group();
  j.name = name;
  j.position.set(x, y, z);
  if (parent) parent.add(j);
  return j;
}

function createFingers(hand: THREE.Group, side: 'Left' | 'Right', sign: number): FingerJointChain[] {
  const offsets: Array<[string, number, number, number]> = [
    ['Thumb', sign * 0.026, -0.02, 0.022],
    ['Index', sign * 0.018, -0.072, 0.014],
    ['Middle', sign * 0.005, -0.076, 0.006],
    ['Ring', -sign * 0.008, -0.074, -0.004],
    ['Pinky', -sign * 0.02, -0.068, -0.013],
  ];
  return offsets.map(([label, ox, oy, oz]) => {
    const proximal = makeJoint(`${side}${label}Proximal`, ox, oy, oz, hand);
    const distal = makeJoint(`${side}${label}Distal`, 0, -0.032, 0, proximal);
    return { proximal, distal };
  });
}

export function createCharacterSkeletonRig(p: BodyProportions): CharacterSkeletonRig {
  const h = p.heightScale;
  const sw = p.shoulderWidth;

  const root = makeJoint('Root', 0, 0, 0);
  const pelvis = makeJoint('Pelvis', 0, 0.94 * h, 0, root);
  const spine = makeJoint('Spine', 0, 0.14 * h, 0, pelvis);
  const chest = makeJoint('Chest', 0, 0.22 * h, 0, spine);
  const neck = makeJoint('Neck', 0, 0.23 * h, 0, chest);
  const head = makeJoint('Head', 0, 0.11 * h, 0, neck);

  // Arms
  const leftShoulder = makeJoint('LeftShoulder', -0.14 * sw, 0.18 * h, 0, chest);
  const leftUpperArm = makeJoint('LeftUpperArm', -0.07 * sw, 0, 0, leftShoulder);
  const leftElbow = makeJoint('LeftElbow', 0, -0.27 * h, 0, leftUpperArm);
  const leftForearm = makeJoint('LeftForearm', 0, 0, 0, leftElbow);
  const leftWrist = makeJoint('LeftWrist', 0, -0.25 * h, 0, leftForearm);
  const leftHand = makeJoint('LeftHand', 0, -0.02, 0, leftWrist);
  const leftFingers = createFingers(leftHand, 'Left', 1);

  const rightShoulder = makeJoint('RightShoulder', 0.14 * sw, 0.18 * h, 0, chest);
  const rightUpperArm = makeJoint('RightUpperArm', 0.07 * sw, 0, 0, rightShoulder);
  const rightElbow = makeJoint('RightElbow', 0, -0.27 * h, 0, rightUpperArm);
  const rightForearm = makeJoint('RightForearm', 0, 0, 0, rightElbow);
  const rightWrist = makeJoint('RightWrist', 0, -0.25 * h, 0, rightForearm);
  const rightHand = makeJoint('RightHand', 0, -0.02, 0, rightWrist);
  const rightFingers = createFingers(rightHand, 'Right', -1);

  const equipSocketRight = makeJoint('EquipSocketRight', 0, -0.045, 0.02, rightHand);

  // Legs
  const leftHip = makeJoint('LeftHip', -0.105 * sw, -0.03, 0, pelvis);
  const leftUpperLeg = makeJoint('LeftUpperLeg', 0, 0, 0, leftHip);
  const leftKnee = makeJoint('LeftKnee', 0, -0.42 * h, 0, leftUpperLeg);
  const leftLowerLeg = makeJoint('LeftLowerLeg', 0, 0, 0, leftKnee);
  const leftAnkle = makeJoint('LeftAnkle', 0, -0.41 * h, 0, leftLowerLeg);
  const leftFoot = makeJoint('LeftFoot', 0, -0.06 * h, 0.04, leftAnkle);

  const rightHip = makeJoint('RightHip', 0.105 * sw, -0.03, 0, pelvis);
  const rightUpperLeg = makeJoint('RightUpperLeg', 0, 0, 0, rightHip);
  const rightKnee = makeJoint('RightKnee', 0, -0.42 * h, 0, rightUpperLeg);
  const rightLowerLeg = makeJoint('RightLowerLeg', 0, 0, 0, rightKnee);
  const rightAnkle = makeJoint('RightAnkle', 0, -0.41 * h, 0, rightLowerLeg);
  const rightFoot = makeJoint('RightFoot', 0, -0.06 * h, 0.04, rightAnkle);

  const allJoints: Record<string, THREE.Group> = {};
  const bindPositions = new Map<THREE.Group, THREE.Vector3>();
  root.traverse((obj) => {
    if (obj instanceof THREE.Group && obj.name) {
      allJoints[obj.name] = obj;
      bindPositions.set(obj, obj.position.clone());
    }
  });

  return {
    root,
    pelvis,
    spine,
    chest,
    neck,
    head,
    leftShoulder,
    leftUpperArm,
    leftElbow,
    leftForearm,
    leftWrist,
    leftHand,
    leftFingers,
    rightShoulder,
    rightUpperArm,
    rightElbow,
    rightForearm,
    rightWrist,
    rightHand,
    rightFingers,
    leftHip,
    leftUpperLeg,
    leftKnee,
    leftLowerLeg,
    leftAnkle,
    leftFoot,
    rightHip,
    rightUpperLeg,
    rightKnee,
    rightLowerLeg,
    rightAnkle,
    rightFoot,
    equipSocketRight,
    allJoints,
    bindPositions,
  };
}

/** Simple analytical 2-bone IK bend helper for foot grounding or arm reach blending */
export function applyFootGroundingIK(
  rig: CharacterSkeletonRig,
  leftGroundOffset: number,
  rightGroundOffset: number
): void {
  const applyLeg = (hip: THREE.Group, knee: THREE.Group, ankle: THREE.Group, lift: number) => {
    if (lift > 0.01) {
      const bend = Math.min(0.85, lift * 2.1);
      hip.rotation.x -= bend * 0.65;
      knee.rotation.x += bend * 1.25;
      ankle.rotation.x -= bend * 0.55;
    }
  };
  applyLeg(rig.leftHip, rig.leftKnee, rig.leftAnkle, leftGroundOffset);
  applyLeg(rig.rightHip, rig.rightKnee, rig.rightAnkle, rightGroundOffset);
}
