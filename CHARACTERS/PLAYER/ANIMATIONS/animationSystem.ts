import * as THREE from 'three';
import type { AnimationClipId } from '../../../CORE/GAMEPLAY/gameState';
import { applyFootGroundingIK, type CharacterSkeletonRig } from '../RIG/skeletonRig';

export interface AnimationDescriptor {
  id: AnimationClipId;
  label: string;
  category: 'Locomotion' | 'Interaction' | 'Reactions' | 'Equipment';
  loop: boolean;
  duration: number;
}

export const ALL_ANIMATION_CLIPS: AnimationDescriptor[] = [
  // LOCOMOTION (10)
  { id: 'idle', label: 'Idle', category: 'Locomotion', loop: true, duration: 2.8 },
  { id: 'walk', label: 'Walking', category: 'Locomotion', loop: true, duration: 0.96 },
  { id: 'run', label: 'Running', category: 'Locomotion', loop: true, duration: 0.66 },
  { id: 'crouch', label: 'Crouching', category: 'Locomotion', loop: true, duration: 1.4 },
  { id: 'start_move', label: 'Start Move', category: 'Locomotion', loop: false, duration: 0.45 },
  { id: 'stop_move', label: 'Stop Move', category: 'Locomotion', loop: false, duration: 0.45 },
  { id: 'turn', label: 'Turning', category: 'Locomotion', loop: true, duration: 1.1 },
  { id: 'direction_change', label: 'Dir Change', category: 'Locomotion', loop: false, duration: 0.55 },
  { id: 'jump', label: 'Jumping', category: 'Locomotion', loop: false, duration: 0.6 },
  { id: 'land', label: 'Landing', category: 'Locomotion', loop: false, duration: 0.42 },

  // CHARACTER INTERACTION (6)
  { id: 'look_around', label: 'Look Around', category: 'Interaction', loop: true, duration: 3.0 },
  { id: 'examine', label: 'Examine', category: 'Interaction', loop: false, duration: 1.3 },
  { id: 'open_door', label: 'Open Door', category: 'Interaction', loop: false, duration: 0.85 },
  { id: 'pickup', label: 'Pick Up', category: 'Interaction', loop: false, duration: 0.8 },
  { id: 'use_control', label: 'Use Control', category: 'Interaction', loop: false, duration: 0.75 },
  { id: 'communicate', label: 'Communicate', category: 'Interaction', loop: false, duration: 1.4 },

  // REACTIONS (6)
  { id: 'startle', label: 'Startle', category: 'Reactions', loop: false, duration: 0.6 },
  { id: 'stagger', label: 'Stagger', category: 'Reactions', loop: false, duration: 0.8 },
  { id: 'balance', label: 'Balance', category: 'Reactions', loop: true, duration: 1.2 },
  { id: 'recovery', label: 'Recovery', category: 'Reactions', loop: false, duration: 0.9 },
  { id: 'falling', label: 'Falling', category: 'Reactions', loop: true, duration: 0.9 },
  { id: 'get_up', label: 'Get Back Up', category: 'Reactions', loop: false, duration: 1.25 },

  // EQUIPMENT PRESENTATION (7)
  { id: 'hold_equipment', label: 'Hold Equip', category: 'Equipment', loop: true, duration: 2.0 },
  { id: 'switch_equipment', label: 'Switch Equip', category: 'Equipment', loop: false, duration: 0.5 },
  { id: 'inspect_equipment', label: 'Inspect Equip', category: 'Equipment', loop: false, duration: 1.85 },
  { id: 'reload_style', label: 'Reload Style', category: 'Equipment', loop: false, duration: 1.45 },
  { id: 'use_equipment', label: 'Use Equip', category: 'Equipment', loop: false, duration: 0.7 },
  { id: 'fire_equipment', label: 'Fire Weapon', category: 'Equipment', loop: false, duration: 0.22 },
  { id: 'damage_react', label: 'Damage React', category: 'Equipment', loop: false, duration: 0.55 },
];

export interface CharacterAnimationInput {
  clip: AnimationClipId;
  speed: number;
  isMoving: boolean;
  isSprinting: boolean;
  isCrouching: boolean;
  isGrounded: boolean;
  equipMode: 'empty' | 'one_hand' | 'two_hand';
  aiming?: boolean;
  downed?: boolean;
  leftGroundOffset?: number;
  rightGroundOffset?: number;
}

interface JointEulerTarget {
  x: number;
  y: number;
  z: number;
}

const ZERO_EULER: JointEulerTarget = { x: 0, y: 0, z: 0 };

function setTarget(map: Record<string, JointEulerTarget>, name: string, x: number, y = 0, z = 0): void {
  map[name] = { x, y, z };
}

export class CharacterAnimationController {
  private time = Math.random() * 10;
  private oneshotClip: AnimationClipId | null = null;
  private oneshotElapsed = 0;
  private currentSmoothed = new Map<string, JointEulerTarget>();
  private pelvisY = 0.94;
  private pelvisZ = 0;
  private rootPitch = 0;

  public triggerOneShot(clip: AnimationClipId): void {
    this.oneshotClip = clip;
    this.oneshotElapsed = 0;
  }

  public clearOneShot(): void {
    this.oneshotClip = null;
    this.oneshotElapsed = 0;
  }

  public getActiveClip(baseClip: AnimationClipId): AnimationClipId {
    return this.oneshotClip ?? baseClip;
  }

  public update(rig: CharacterSkeletonRig, dt: number, input: CharacterAnimationInput): void {
    const delta = Math.min(dt, 0.05);
    this.time += delta;

    let activeClip = input.clip;
    let phaseTime = this.time;

    if (this.oneshotClip && !input.downed) {
      const desc = ALL_ANIMATION_CLIPS.find((c) => c.id === this.oneshotClip);
      this.oneshotElapsed += delta;
      if (!desc || this.oneshotElapsed >= desc.duration) {
        this.oneshotClip = null;
      } else {
        activeClip = this.oneshotClip;
        phaseTime = this.oneshotElapsed;
      }
    }

    const targets: Record<string, JointEulerTarget> = {};
    let targetPelvisY = rig.bindPositions.get(rig.pelvis)?.y ?? 0.94;
    let targetPelvisZ = 0;

    if (input.downed) {
      targetPelvisY = 0.24;
      this.rootPitch = THREE.MathUtils.damp(this.rootPitch, -Math.PI * 0.46, 9, delta);
      rig.pelvis.rotation.x = this.rootPitch;
      setTarget(targets, 'Pelvis', -Math.PI * 0.46, 0.14, 0.08);
      setTarget(targets, 'Spine', 0.12, -0.1, 0.05);
      setTarget(targets, 'Head', 0.22, 0.3, 0);
      setTarget(targets, 'LeftUpperArm', -0.45, 0.25, 0.68);
      setTarget(targets, 'RightUpperArm', -0.25, -0.2, -0.58);
      setTarget(targets, 'LeftUpperLeg', 0.12, 0, -0.16);
      setTarget(targets, 'RightUpperLeg', -0.16, 0, 0.2);
      setTarget(targets, 'RightKnee', 0.48, 0, 0);
    } else {
      const breath = Math.sin(phaseTime * 2.1);

      setTarget(targets, 'Chest', breath * 0.02, 0, 0);
      setTarget(targets, 'Head', -breath * 0.015, 0, 0);
      setTarget(targets, 'LeftUpperArm', 0.05, 0, 0.14);
      setTarget(targets, 'RightUpperArm', 0.05, 0, -0.14);
      setTarget(targets, 'LeftElbow', -0.22, 0, 0);
      setTarget(targets, 'RightElbow', -0.22, 0, 0);

      if (activeClip === 'walk' || activeClip === 'run' || activeClip === 'start_move' || activeClip === 'stop_move' || activeClip === 'direction_change') {
        const isRun = activeClip === 'run' || input.isSprinting;
        const freq = isRun ? 9.5 : 6.4;
        const amp = activeClip === 'stop_move' ? 0.25 : isRun ? 0.78 : 0.48;
        const s = Math.sin(phaseTime * freq);
        const c = Math.cos(phaseTime * freq);

        targetPelvisY -= Math.abs(c) * (isRun ? 0.065 : 0.03);
        setTarget(targets, 'Pelvis', isRun ? 0.1 : 0.03, s * 0.08, c * 0.03);
        setTarget(targets, 'Spine', isRun ? 0.14 : 0.05, -s * 0.06, 0);
        setTarget(targets, 'Chest', 0.04, -s * 0.1, 0);

        setTarget(targets, 'LeftUpperLeg', s * amp, 0, 0);
        setTarget(targets, 'RightUpperLeg', -s * amp, 0, 0);
        setTarget(targets, 'LeftKnee', Math.max(0.05, -c * (isRun ? 1.05 : 0.65) + 0.18), 0, 0);
        setTarget(targets, 'RightKnee', Math.max(0.05, c * (isRun ? 1.05 : 0.65) + 0.18), 0, 0);
        setTarget(targets, 'LeftAnkle', -s * 0.25, 0, 0);
        setTarget(targets, 'RightAnkle', s * 0.25, 0, 0);

        setTarget(targets, 'LeftUpperArm', -s * amp * 0.7, 0, 0.15);
        setTarget(targets, 'LeftElbow', isRun ? -1.15 : -0.45, 0, 0);
        setTarget(targets, 'RightUpperArm', s * amp * 0.65, 0, -0.15);
        setTarget(targets, 'RightElbow', isRun ? -1.1 : -0.45, 0, 0);

        if (activeClip === 'direction_change') {
          setTarget(targets, 'Spine', 0.08, 0.35, -0.18);
        }
      } else if (activeClip === 'crouch' || input.isCrouching) {
        targetPelvisY *= 0.66;
        setTarget(targets, 'Spine', 0.24, 0, 0);
        setTarget(targets, 'Chest', 0.1, 0, 0);
        setTarget(targets, 'Head', -0.22, 0, 0);
        setTarget(targets, 'LeftUpperLeg', -0.85, 0, -0.08);
        setTarget(targets, 'LeftKnee', 1.48, 0, 0);
        setTarget(targets, 'LeftAnkle', -0.58, 0, 0);
        setTarget(targets, 'RightUpperLeg', -0.62, 0, 0.08);
        setTarget(targets, 'RightKnee', 1.18, 0, 0);
        setTarget(targets, 'RightAnkle', -0.48, 0, 0);
      } else if (activeClip === 'turn') {
        const sw = Math.sin(phaseTime * 4.2);
        setTarget(targets, 'Pelvis', 0, sw * 0.45, 0);
        setTarget(targets, 'Head', 0, sw * 0.25, 0);
        setTarget(targets, 'LeftUpperLeg', sw * 0.24, 0, 0);
        setTarget(targets, 'RightUpperLeg', -sw * 0.24, 0, 0);
      } else if (activeClip === 'jump' || activeClip === 'falling') {
        targetPelvisY += activeClip === 'jump' ? 0.12 : -0.05;
        setTarget(targets, 'Spine', 0.12, 0, 0);
        setTarget(targets, 'LeftUpperLeg', -0.55, 0, 0);
        setTarget(targets, 'LeftKnee', 0.95, 0, 0);
        setTarget(targets, 'RightUpperLeg', -0.22, 0, 0);
        setTarget(targets, 'RightKnee', 0.48, 0, 0);
        setTarget(targets, 'LeftUpperArm', -0.65, 0, 0.45);
        setTarget(targets, 'RightUpperArm', -0.65, 0, -0.45);
      } else if (activeClip === 'land' || activeClip === 'get_up') {
        const t = Math.sin(Math.min(1, phaseTime / 0.42) * Math.PI);
        targetPelvisY -= t * 0.26;
        setTarget(targets, 'Spine', t * 0.34, 0, 0);
        setTarget(targets, 'LeftUpperLeg', -t * 0.72, 0, 0);
        setTarget(targets, 'LeftKnee', t * 1.25, 0, 0);
        setTarget(targets, 'RightUpperLeg', -t * 0.72, 0, 0);
        setTarget(targets, 'RightKnee', t * 1.25, 0, 0);
      } else if (activeClip === 'look_around') {
        const look = Math.sin(phaseTime * 1.7);
        setTarget(targets, 'Head', 0.05, look * 0.65, 0);
        setTarget(targets, 'Chest', 0, look * 0.24, 0);
      } else if (activeClip === 'examine' || activeClip === 'pickup' || activeClip === 'use_control' || activeClip === 'open_door') {
        const reach = Math.sin(Math.min(1, phaseTime / 0.75) * Math.PI);
        if (activeClip === 'pickup') targetPelvisY -= reach * 0.32;
        setTarget(targets, 'Spine', reach * (activeClip === 'pickup' ? 0.55 : 0.16), -reach * 0.18, 0);
        setTarget(targets, 'RightUpperArm', -reach * 1.15, -reach * 0.25, -0.1);
        setTarget(targets, 'RightElbow', -0.45 + reach * 0.2, 0, 0);
        setTarget(targets, 'RightWrist', 0, 0, reach * 0.35);
      } else if (activeClip === 'communicate') {
        const wave = Math.sin(phaseTime * 7.0);
        setTarget(targets, 'LeftUpperArm', -1.05, 0.2, 0.35);
        setTarget(targets, 'LeftElbow', -1.35 + wave * 0.18, 0, 0);
        setTarget(targets, 'Head', -0.05, 0.15, 0);
      } else if (activeClip === 'startle' || activeClip === 'stagger' || activeClip === 'damage_react') {
        const jolt = Math.sin(Math.min(1, phaseTime / 0.55) * Math.PI);
        targetPelvisZ = jolt * 0.18;
        setTarget(targets, 'Spine', -jolt * 0.36, jolt * 0.22, jolt * 0.14);
        setTarget(targets, 'Head', -jolt * 0.28, -jolt * 0.25, 0);
        setTarget(targets, 'LeftUpperArm', -jolt * 0.55, 0, 0.45);
        setTarget(targets, 'RightUpperArm', -jolt * 0.45, 0, -0.45);
      } else if (activeClip === 'balance' || activeClip === 'recovery') {
        const sway = Math.sin(phaseTime * 4.5);
        setTarget(targets, 'Spine', 0.08, 0, sway * 0.22);
        setTarget(targets, 'LeftUpperArm', -0.35, 0, 0.65 + sway * 0.2);
        setTarget(targets, 'RightUpperArm', -0.35, 0, -0.65 + sway * 0.2);
      }

      // Equipment & combat aim overlay
      const aimRaise = input.aiming ? -0.34 : 0;
      if (input.equipMode === 'one_hand' && activeClip !== 'open_door' && activeClip !== 'pickup') {
        setTarget(targets, 'RightUpperArm', -0.78 + aimRaise, -0.1, -0.12);
        setTarget(targets, 'RightElbow', -0.92 + (input.aiming ? 0.32 : 0), 0, 0);
      } else if (input.equipMode === 'two_hand' && activeClip !== 'open_door' && activeClip !== 'pickup') {
        setTarget(targets, 'RightUpperArm', -0.72 + aimRaise, -0.22, -0.1);
        setTarget(targets, 'RightElbow', -1.05 + (input.aiming ? 0.22 : 0), 0, 0);
        setTarget(targets, 'LeftUpperArm', -0.82 + aimRaise * 0.8, 0.48, 0.12);
        setTarget(targets, 'LeftElbow', -0.96, 0, 0);
      }

      if (activeClip === 'switch_equipment') {
        const dip = Math.sin(Math.min(1, phaseTime / 0.5) * Math.PI);
        setTarget(targets, 'RightUpperArm', -0.35 + dip * 0.45, -0.2, -0.15);
        setTarget(targets, 'RightElbow', -0.6, 0, 0);
      } else if (activeClip === 'inspect_equipment') {
        const twist = Math.sin(phaseTime * 3.4);
        setTarget(targets, 'RightUpperArm', -0.95, 0.15, -0.05);
        setTarget(targets, 'RightElbow', -1.35, 0, 0);
        setTarget(targets, 'RightWrist', twist * 0.35, twist * 0.55, 0.2);
        setTarget(targets, 'Head', 0.18, -0.15, 0);
      } else if (activeClip === 'reload_style' || activeClip === 'use_equipment') {
        const cycle = Math.sin(Math.min(1, phaseTime / 1.2) * Math.PI);
        setTarget(targets, 'LeftUpperArm', -0.98 - cycle * 0.22, 0.52, 0.08);
        setTarget(targets, 'LeftElbow', -1.35 + cycle * 0.35, 0, 0);
        setTarget(targets, 'RightUpperArm', -0.85, -0.25, -0.1);
        setTarget(targets, 'RightElbow', -1.15, 0, 0);
      } else if (activeClip === 'fire_equipment') {
        const kick = Math.sin(Math.min(1, phaseTime / 0.22) * Math.PI);
        setTarget(targets, 'RightUpperArm', -1.12 - kick * 0.18, -0.2, -0.1);
        setTarget(targets, 'RightElbow', -0.95 + kick * 0.14, 0, 0);
        setTarget(targets, 'Chest', -kick * 0.09, 0, 0);
      }
    }

    const dampLambda = input.downed ? 7.5 : 13.5;
    for (const [name, joint] of Object.entries(rig.allJoints)) {
      if (name === 'Root') continue;
      const desired = targets[name] ?? ZERO_EULER;
      let cur = this.currentSmoothed.get(name);
      if (!cur) {
        cur = { x: joint.rotation.x, y: joint.rotation.y, z: joint.rotation.z };
        this.currentSmoothed.set(name, cur);
      }
      cur.x = THREE.MathUtils.damp(cur.x, desired.x, dampLambda, delta);
      cur.y = THREE.MathUtils.damp(cur.y, desired.y, dampLambda, delta);
      cur.z = THREE.MathUtils.damp(cur.z, desired.z, dampLambda, delta);
      joint.rotation.set(cur.x, cur.y, cur.z);
    }

    const gripCurl = input.equipMode === 'empty' ? 0.28 : 0.72;
    rig.rightFingers.forEach((f, idx) => {
      f.proximal.rotation.x = THREE.MathUtils.damp(f.proximal.rotation.x, idx === 0 ? 0.2 : gripCurl, 12, delta);
      f.distal.rotation.x = THREE.MathUtils.damp(f.distal.rotation.x, gripCurl * 0.9, 12, delta);
    });
    const leftCurl = input.equipMode === 'two_hand' ? 0.7 : 0.28;
    rig.leftFingers.forEach((f, idx) => {
      f.proximal.rotation.x = THREE.MathUtils.damp(f.proximal.rotation.x, idx === 0 ? 0.2 : leftCurl, 12, delta);
      f.distal.rotation.x = THREE.MathUtils.damp(f.distal.rotation.x, leftCurl * 0.9, 12, delta);
    });

    this.pelvisY = THREE.MathUtils.damp(this.pelvisY, targetPelvisY, 10, delta);
    this.pelvisZ = THREE.MathUtils.damp(this.pelvisZ, targetPelvisZ, 12, delta);
    rig.pelvis.position.y = this.pelvisY;
    rig.pelvis.position.z = this.pelvisZ;

    if (!input.downed && (input.leftGroundOffset || input.rightGroundOffset)) {
      applyFootGroundingIK(rig, input.leftGroundOffset ?? 0, input.rightGroundOffset ?? 0);
    }
  }
}
