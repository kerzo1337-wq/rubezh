import * as THREE from 'three';
import { getEquipmentDefinition, type EquipmentId } from '../../../EQUIPMENT/equipmentRegistry';
import { getWeaponHandling } from '../../../EQUIPMENT/weaponHandling';
import type { CharacterProfile } from '../CONFIG/characterTypes';
import type { AnimationClipId } from '../../../CORE/GAMEPLAY/gameState';

interface BlockyFinger {
  proximal: THREE.Group;
  distal: THREE.Group;
}

interface Wz2HandAssembly {
  root: THREE.Group;
  sleeve: THREE.Group;
  palm: THREE.Group;
  fingers: BlockyFinger[];
  thumb: THREE.Group;
}

const _tmpLeftTarget = new THREE.Vector3();
const _tmpShoulderLocal = new THREE.Vector3();
const _tmpAimOffset = new THREE.Vector3();
const _tmpWorld = new THREE.Vector3();
const _tmpVec = new THREE.Vector3();
const _tmpLookMat = new THREE.Matrix4();
const _tmpLookQ = new THREE.Quaternion();
const _tmpUp = new THREE.Vector3(0, 1, 0);

function createWatchDialTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#18221e';
  ctx.fillRect(0, 0, 128, 128);
  ctx.strokeStyle = '#d4b26a';
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.arc(64, 64, 52, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = '#7dffb3';
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    ctx.lineWidth = i % 3 === 0 ? 6 : 3;
    ctx.beginPath();
    ctx.moveTo(64 + Math.cos(a) * 34, 64 + Math.sin(a) * 34);
    ctx.lineTo(64 + Math.cos(a) * 46, 64 + Math.sin(a) * 46);
    ctx.stroke();
  }
  ctx.strokeStyle = '#f2fff6';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(64, 64);
  ctx.lineTo(64, 24);
  ctx.stroke();
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(64, 64);
  ctx.lineTo(94, 72);
  ctx.stroke();

  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.needsUpdate = true;
  return t;
}

/**
 * Faceted tapered rectangular sleeve block (chunky Walking Zombie 2 stylized silhouette, zero cylinders!).
 */
function makeTaperedBlockGeo(
  wBack: number,
  hBack: number,
  wFront: number,
  hFront: number,
  len: number
): THREE.BufferGeometry {
  const hwB = wBack * 0.5;
  const hhB = hBack * 0.5;
  const hwF = wFront * 0.5;
  const hhF = hFront * 0.5;
  const hz = len * 0.5;

  const verts = new Float32Array([
    // Front face (-z)
    -hwF, -hhF, -hz,   hwF, -hhF, -hz,   hwF,  hhF, -hz,
    -hwF, -hhF, -hz,   hwF,  hhF, -hz,  -hwF,  hhF, -hz,
    // Back face (+z)
     hwB, -hhB,  hz,  -hwB, -hhB,  hz,  -hwB,  hhB,  hz,
     hwB, -hhB,  hz,  -hwB,  hhB,  hz,   hwB,  hhB,  hz,
    // Top (+y)
    -hwF,  hhF, -hz,   hwF,  hhF, -hz,   hwB,  hhB,  hz,
    -hwF,  hhF, -hz,   hwB,  hhB,  hz,  -hwB,  hhB,  hz,
    // Bottom (-y)
    -hwB, -hhB,  hz,   hwB, -hhB,  hz,   hwF, -hhF, -hz,
    -hwB, -hhB,  hz,   hwF, -hhF, -hz,  -hwF, -hhF, -hz,
    // Right (+x)
     hwF, -hhF, -hz,   hwB, -hhB,  hz,   hwB,  hhB,  hz,
     hwF, -hhF, -hz,   hwB,  hhB,  hz,   hwF,  hhF, -hz,
    // Left (-x)
    -hwB, -hhB,  hz,  -hwF, -hhF, -hz,  -hwF,  hhF, -hz,
    -hwB, -hhB,  hz,  -hwF,  hhF, -hz,  -hwB,  hhB,  hz,
  ]);

  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(verts, 3));
  g.computeVertexNormals();
  return g;
}

/**
 * First-Person Hands & Arms reworked in the crisp, bold, blocky-sculpted style of
 * The Walking Zombie 2:
 * - Zero smooth cylindrical tubes! Tapered flat-faceted tactical sleeves, flared rolled cuffs,
 *   leather wrist straps with metal buckles, chunky gloved palms, molded knuckle armor plates,
 *   and thick articulated squared fingers wrapping snugly onto weapon grips & handguards.
 * - Bold larger weapon presentation (`1.18x`) closer to the eye with punchy crisp recoil,
 *   bolt reciprocation, magazine drop/slap reload, sprint cant, and razor-straight ADS.
 * - Zero heavy PBR bump/roughness maps: crisp flat-shaded matte materials for max mobile FPS!
 */
export class FirstPersonViewmodel {
  public readonly root = new THREE.Group();
  private armsPivot = new THREE.Group();
  private weaponPivot = new THREE.Group();
  private equipMount = new THREE.Group();
  private leftGripAnchor = new THREE.Object3D();

  private rightHand: Wz2HandAssembly;
  private leftHand: Wz2HandAssembly;

  private muzzleFlashGroup = new THREE.Group();
  private muzzleFlashMat: THREE.MeshBasicMaterial;
  private currentEquipModel: THREE.Group | null = null;
  private currentEquipId: EquipmentId = 'eq_kr74';

  private sleeveMat: THREE.MeshLambertMaterial;
  private sleeveFoldMat: THREE.MeshLambertMaterial;
  private cuffMat: THREE.MeshLambertMaterial;
  private strapMat: THREE.MeshLambertMaterial;
  private buckleMat: THREE.MeshStandardMaterial;
  private skinMat: THREE.MeshLambertMaterial;
  private gloveMat: THREE.MeshLambertMaterial;
  private padMat: THREE.MeshLambertMaterial;
  private watchDialTex: THREE.CanvasTexture;
  private watchDialMat: THREE.MeshBasicMaterial;

  private ownedGeos: THREE.BufferGeometry[] = [];
  private equipGeos: THREE.BufferGeometry[] = [];
  private equipLocalMats: THREE.Material[] = [];

  private swayYaw = 0;
  private swayPitch = 0;
  private prevYaw = 0;
  private prevPitch = 0;
  private stridePhase = 0;
  private actionTimer = 0;
  private actionDuration = 0;
  private activeAction: AnimationClipId | null = null;
  private equipRaiseT = 1;
  private aimBlend = 0;
  private isAiming = false;
  private visualRecoilScale = 1.0;

  private recoilKickZ = 0;
  private recoilKickPitch = 0;
  private recoilKickRoll = 0;
  private dryFireBump = 0;
  private muzzleFlashTimer = 0;
  private boltKick = 0;
  private baseBoltZ = -0.018;
  private baseMagY = -0.072;

  constructor(profile: CharacterProfile) {
    this.root.name = 'FIRST_PERSON_VIEWMODEL';
    this.root.add(this.armsPivot);

    // Ultra-lean crisp faceted materials (zero bumpMap/roughnessMap overhead!)
    this.sleeveMat = new THREE.MeshLambertMaterial({
      color: profile.palette.jacket || 0x56644a,
      flatShading: true,
    });
    this.sleeveFoldMat = new THREE.MeshLambertMaterial({
      color: 0x4d5943,
      flatShading: true,
    });
    this.cuffMat = new THREE.MeshLambertMaterial({
      color: 0x363b40,
      flatShading: true,
    });
    this.strapMat = new THREE.MeshLambertMaterial({
      color: 0x856a47,
      flatShading: true,
    });
    this.buckleMat = new THREE.MeshStandardMaterial({
      color: 0xd0b16c,
      roughness: 0.35,
      metalness: 0.78,
      flatShading: true,
    });
    this.skinMat = new THREE.MeshLambertMaterial({
      color: profile.palette.skin || 0xdcb088,
      flatShading: true,
    });
    this.gloveMat = new THREE.MeshLambertMaterial({
      color: 0x554b40,
      flatShading: true,
    });
    this.padMat = new THREE.MeshLambertMaterial({
      color: 0x2d3136,
      flatShading: true,
    });
    this.watchDialTex = createWatchDialTexture();
    this.watchDialMat = new THREE.MeshBasicMaterial({ map: this.watchDialTex });

    // Primary weapon mount framed cleanly inside lower viewport so BOTH arms + cuffs read clearly
    this.weaponPivot.position.set(0.165, -0.185, -0.43);
    this.weaponPivot.scale.setScalar(1.06);
    this.weaponPivot.add(this.equipMount);
    this.equipMount.add(this.leftGripAnchor);
    this.armsPivot.add(this.weaponPivot);

    // Build bold blocky-stylized tactical hands
    this.rightHand = this.buildWz2Hand('right');
    this.leftHand = this.buildWz2Hand('left');

    // Right hand mounts right around the weapon's pistol grip
    this.weaponPivot.add(this.rightHand.root);
    // Left hand sits directly in armsPivot so it anchors onto leftGripAnchor OR dips freely during reload
    this.armsPivot.add(this.leftHand.root);

    // Punchy cross-star muzzle flash (unlit additive, zero bloom needed!)
    this.muzzleFlashMat = new THREE.MeshBasicMaterial({
      color: 0xffd578,
      transparent: true,
      opacity: 0.0,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
    });
    const planeGeo = this.trackGeo(new THREE.PlaneGeometry(0.14, 0.14));
    const p1 = new THREE.Mesh(planeGeo, this.muzzleFlashMat);
    const p2 = new THREE.Mesh(planeGeo, this.muzzleFlashMat);
    p2.rotation.z = Math.PI / 4;
    const p3 = new THREE.Mesh(this.trackGeo(new THREE.PlaneGeometry(0.065, 0.15)), this.muzzleFlashMat);
    p3.rotation.y = Math.PI / 2;
    p3.position.z = -0.04;
    this.muzzleFlashGroup.add(p1, p2, p3);
    this.muzzleFlashGroup.visible = false;
    this.root.add(this.muzzleFlashGroup);

    this.setEquipment('eq_kr74');
  }

  private trackGeo<T extends THREE.BufferGeometry>(g: T): T {
    this.ownedGeos.push(g);
    return g;
  }

  private addBox(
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
    const m = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(w, h, d)), mat);
    m.position.set(x, y, z);
    m.rotation.set(rx, ry, rz);
    parent.add(m);
    return m;
  }

  /**
   * Builds a bold, crisp Walking Zombie 2 stylized hand & forearm block assembly.
   * Palm center is at (0, 0, 0) with fingers pointing along -Z and sleeve trailing toward +Z.
   */
  private buildWz2Hand(side: 'left' | 'right'): Wz2HandAssembly {
    const sign = side === 'right' ? 1 : -1;
    const root = new THREE.Group();
    root.name = side === 'left' ? 'WZ2_LEFT_HAND' : 'WZ2_RIGHT_HAND';

    // === SCULPTED FACETED FOREARM & JACKET CUFF (trails behind palm toward +Z) ===
    const sleeve = new THREE.Group();
    root.add(sleeve);

    // Main bold tapered forearm jacket block (wide shoulder -> snug wrist, zero tube look!)
    const forearmMesh = new THREE.Mesh(
      this.trackGeo(makeTaperedBlockGeo(0.118, 0.104, 0.088, 0.076, 0.42)),
      this.sleeveMat
    );
    forearmMesh.position.set(0, -0.002, 0.28);
    sleeve.add(forearmMesh);

    // Subtle sculpted fabric fold creases & outer forearm patch (natural jacket silhouette, no zebra stripes)
    this.addBox(sleeve, 0.091, 0.078, 0.026, this.sleeveFoldMat, 0, -0.001, 0.165, 0.08, 0.05, 0);
    this.addBox(sleeve, 0.101, 0.087, 0.028, this.sleeveFoldMat, 0, 0.001, 0.275, -0.07, -0.04, 0);
    this.addBox(sleeve, 0.02, 0.052, 0.11, this.padMat, sign * 0.049, 0.004, 0.215); // forearm patch/pad

    // Thick rolled jacket cuff band
    this.addBox(sleeve, 0.094, 0.08, 0.052, this.cuffMat, 0, 0, 0.086);
    // Short buttoned cuff flap & brass snap button
    this.addBox(sleeve, 0.014, 0.034, 0.046, this.strapMat, sign * 0.048, 0.004, 0.086);
    this.addBox(sleeve, 0.008, 0.012, 0.012, this.buckleMat, sign * 0.054, 0.004, 0.078);

    // Crisp narrow exposed forearm skin bridge (authentic WZ2 tactical look!)
    this.addBox(sleeve, 0.07, 0.056, 0.034, this.skinMat, 0, 0, 0.05);

    // Chunky tactical wristwatch on LEFT wrist (bright glowing face clearly readable!)
    if (side === 'left') {
      // Wide leather watch band wrapping wrist
      this.addBox(sleeve, 0.078, 0.064, 0.026, this.padMat, 0, 0.001, 0.052);
      // Heavy chamfered brass watch case sitting high on outer wrist
      this.addBox(sleeve, 0.036, 0.016, 0.034, this.buckleMat, -0.006, 0.036, 0.052);
      // Inner glowing field dial
      const dial = new THREE.Mesh(
        this.trackGeo(new THREE.PlaneGeometry(0.026, 0.026)),
        this.watchDialMat
      );
      dial.rotation.x = -Math.PI / 2;
      dial.position.set(-0.006, 0.0445, 0.052);
      sleeve.add(dial);
    }

    // === CHUNKY GLOVED PALM (bold faceted block + knuckle armor + wrist velcro strap) ===
    const palm = new THREE.Group();
    root.add(palm);

    // Leather gauntlet cuff + velcro retention strap with brass buckle
    this.addBox(palm, 0.078, 0.058, 0.038, this.gloveMat, 0, 0, 0.026);
    this.addBox(palm, 0.082, 0.034, 0.018, this.strapMat, 0, 0.01, 0.028);
    this.addBox(palm, 0.016, 0.022, 0.01, this.buckleMat, sign * 0.038, 0.012, 0.028);

    // Main sculpted chunky palm slab (two beveled tiers so it looks crafted, never flat!)
    this.addBox(palm, 0.076, 0.032, 0.068, this.gloveMat, 0, -0.002, -0.018);
    this.addBox(palm, 0.07, 0.012, 0.046, this.padMat, 0, 0.014, -0.024); // backhand grip armor plate
    // Bold raised individual knuckle bumper blocks (signature tactical FPS silhouette!)
    for (let k = 0; k < 4; k++) {
      const kx = -0.0255 + k * 0.017;
      this.addBox(palm, 0.014, 0.012, 0.016, this.padMat, kx, 0.017, -0.046);
    }
    // Padded leather palm heel cushion
    this.addBox(palm, 0.068, 0.014, 0.03, this.strapMat, 0, -0.018, 0.002);

    // === THICK SQUARED-OFF ARTICULATED FINGERS (tightly set, zero spider gaps!) ===
    const specs = [
      { x: -sign * 0.026, y: 0.002, z: -0.052, w: 0.0155, len1: 0.03, len2: 0.024 },
      { x: -sign * 0.009, y: 0.004, z: -0.054, w: 0.016, len1: 0.034, len2: 0.026 },
      { x: sign * 0.009, y: 0.002, z: -0.052, w: 0.0155, len1: 0.031, len2: 0.024 },
      { x: sign * 0.026, y: -0.001, z: -0.049, w: 0.014, len1: 0.025, len2: 0.02 },
    ];
    const fingers: BlockyFinger[] = specs.map((sp) => {
      const proximal = new THREE.Group();
      proximal.position.set(sp.x, sp.y, sp.z);
      palm.add(proximal);

      this.addBox(proximal, sp.w, 0.018, sp.len1, this.gloveMat, 0, 0, -sp.len1 * 0.5);
      // Darker knuckle joint cap
      this.addBox(proximal, sp.w * 0.94, 0.019, 0.011, this.padMat, 0, 0.002, -sp.len1 * 0.95);

      const distal = new THREE.Group();
      distal.position.set(0, 0, -sp.len1);
      proximal.add(distal);

      this.addBox(distal, sp.w * 0.92, 0.016, sp.len2, this.padMat, 0, 0, -sp.len2 * 0.5);
      return { proximal, distal };
    });

    // === THICK ARTICULATED THUMB ===
    const thumb = new THREE.Group();
    thumb.position.set(-sign * 0.04, -0.004, -0.012);
    thumb.rotation.set(-0.22, sign * 0.62, 0);
    palm.add(thumb);
    this.addBox(thumb, 0.02, 0.02, 0.034, this.gloveMat, 0, 0, -0.016);
    this.addBox(thumb, 0.017, 0.017, 0.024, this.padMat, 0, -0.002, -0.04);

    return { root, sleeve, palm, fingers, thumb };
  }

  public applyProfile(profile: CharacterProfile): void {
    this.sleeveMat.color.setHex(profile.palette.jacket || 0x4c5844);
    this.skinMat.color.setHex(profile.palette.skin || 0xd6a982);
  }

  public setVisualRecoilScale(scale: number): void {
    this.visualRecoilScale = THREE.MathUtils.clamp(scale, 0.0, 1.5);
  }

  public setEquipment(id: EquipmentId): void {
    this.currentEquipId = id;
    if (this.currentEquipModel) {
      this.equipMount.remove(this.currentEquipModel);
      this.equipGeos.forEach((g) => g.dispose());
      this.equipLocalMats.forEach((m) => m.dispose());
      this.equipGeos = [];
      this.equipLocalMats = [];
      this.currentEquipModel = null;
    }

    const def = getEquipmentDefinition(id);
    const model = def.buildModel();
    model.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        this.equipGeos.push(obj.geometry);
        const ms = Array.isArray(obj.material) ? obj.material : [obj.material];
        ms.forEach((m) => {
          if (!m.name || !m.name.startsWith('s4_')) {
            this.equipLocalMats.push(m);
          }
        });
      }
    });

    const bolt = model.getObjectByName('handling_bolt');
    const mag = model.getObjectByName('handling_mag');
    this.baseBoltZ = bolt ? bolt.position.z : -0.018;
    this.baseMagY = mag ? mag.position.y : -0.072;

    if (def.handPose === 'rifle_two_hand') {
      this.equipMount.position.set(0, 0.0, 0);
      this.equipMount.rotation.set(0, 0, 0);
      // Right hand wraps firmly around the pistol grip with sleeve angled cleanly out to bottom-right
      this.rightHand.root.position.set(0.01, -0.056, 0.11);
      this.rightHand.root.rotation.set(0.24, -0.26, -0.14);
      this.rightHand.sleeve.rotation.set(0.1, -0.18, 0.08);
      // Left hand grips underneath the forward handguard!
      this.leftGripAnchor.position.set(-0.012, -0.024, -0.19);
      this.weaponPivot.scale.setScalar(1.06);
    } else if (def.handPose === 'pistol_grip') {
      this.equipMount.position.set(0, 0.012, 0.03);
      this.equipMount.rotation.set(0, 0, 0);
      this.rightHand.root.position.set(0.008, -0.044, 0.095);
      this.rightHand.root.rotation.set(0.22, -0.22, -0.08);
      this.rightHand.sleeve.rotation.set(0.08, -0.16, 0.06);
      // Classic two-hand pistol cup slightly below/left of grip
      this.leftGripAnchor.position.set(-0.036, -0.042, 0.072);
      this.weaponPivot.scale.setScalar(1.12);
    } else if (def.handPose === 'palm_device') {
      this.equipMount.position.set(-0.015, 0.02, 0.01);
      this.equipMount.rotation.set(0.32, -0.12, 0);
      this.rightHand.root.position.set(0.0, -0.028, 0.082);
      this.rightHand.root.rotation.set(0.28, -0.22, -0.06);
      this.rightHand.sleeve.rotation.set(0.06, -0.14, 0.04);
      this.weaponPivot.scale.setScalar(1.08);
    } else if (def.handPose === 'medkit_hold') {
      this.equipMount.position.set(-0.01, 0.018, 0.01);
      this.equipMount.rotation.set(0.24, 0.06, 0);
      this.rightHand.root.position.set(0.006, -0.026, 0.075);
      this.rightHand.root.rotation.set(0.24, -0.2, -0.05);
      this.rightHand.sleeve.rotation.set(0.06, -0.14, 0.04);
      this.weaponPivot.scale.setScalar(1.06);
    } else {
      this.rightHand.root.position.set(0.09, -0.11, 0.08);
      this.rightHand.root.rotation.set(0.18, -0.22, 0);
      this.rightHand.sleeve.rotation.set(0, 0, 0);
      this.weaponPivot.scale.setScalar(1.0);
    }

    this.currentEquipModel = model;
    this.equipMount.add(model);
    this.equipRaiseT = 0;
    this.triggerAction('switch_equipment', 0.34);
  }

  public setAiming(aim: boolean): void {
    this.isAiming = aim;
  }

  public triggerFire(): void {
    const profile = getWeaponHandling(this.currentEquipId);
    const scale = Math.max(0.25, this.visualRecoilScale);
    if (profile) {
      this.recoilKickZ = profile.modelKickZ * 1.35 * scale;
      this.recoilKickPitch = profile.modelKickPitch * 1.25 * scale;
      this.recoilKickRoll = (Math.random() - 0.5) * 2.2 * profile.modelKickRoll * scale;
      this.muzzleFlashTimer = profile.suppressed ? 0.026 : 0.05;
      this.muzzleFlashGroup.rotation.z = Math.random() * Math.PI * 2;
      this.muzzleFlashGroup.scale.setScalar(profile.muzzleFlashScale * 1.15);
    } else {
      this.recoilKickZ = 0.04 * scale;
      this.recoilKickPitch = 0.06 * scale;
    }
    this.boltKick = 1.0;
  }

  public triggerDryFire(): void {
    this.dryFireBump = 0.018;
  }

  public getMuzzleWorldPosition(out: THREE.Vector3): THREE.Vector3 {
    const anchor = this.currentEquipModel?.getObjectByName('muzzle_anchor');
    if (anchor) return anchor.getWorldPosition(out);
    return this.weaponPivot.getWorldPosition(out);
  }

  public triggerAction(clip: AnimationClipId, duration = 0.8): void {
    this.activeAction = clip;
    this.actionTimer = 0;
    this.actionDuration = duration;
  }

  public update(
    dt: number,
    params: {
      yaw: number;
      pitch: number;
      speed: number;
      isMoving: boolean;
      isSprinting: boolean;
      isCrouching: boolean;
      isGrounded: boolean;
    }
  ): void {
    const delta = Math.min(dt, 0.05);
    const dyaw = params.yaw - this.prevYaw;
    const dpitch = params.pitch - this.prevPitch;
    this.prevYaw = params.yaw;
    this.prevPitch = params.pitch;

    const def = getEquipmentDefinition(this.currentEquipId);
    const profile = getWeaponHandling(this.currentEquipId);
    const allowAim = this.isAiming && !params.isSprinting && def.canFire;
    this.aimBlend = THREE.MathUtils.damp(this.aimBlend, allowAim ? 1 : 0, profile?.adsBlendSpeed ?? 16, delta);

    const swayScale = 1 - this.aimBlend * 0.82;
    this.swayYaw = THREE.MathUtils.damp(this.swayYaw, THREE.MathUtils.clamp(-dyaw * 0.34 * swayScale, -0.045, 0.045), 12, delta);
    this.swayPitch = THREE.MathUtils.damp(this.swayPitch, THREE.MathUtils.clamp(-dpitch * 0.34 * swayScale, -0.036, 0.036), 12, delta);

    const freq = params.isSprinting ? 10.8 : params.isCrouching ? 5.2 : 7.4;
    this.stridePhase += delta * (params.isMoving ? freq : 1.6);

    const bobScale = (1 - this.aimBlend * 0.86) * (params.isMoving ? 1.0 : 0.72);
    const bobX = (params.isMoving ? Math.cos(this.stridePhase * 0.5) * (params.isSprinting ? 0.016 : 0.008) : Math.cos(this.stridePhase) * 0.0016) * bobScale;
    const bobY = (params.isMoving ? Math.abs(Math.sin(this.stridePhase)) * (params.isSprinting ? -0.018 : -0.008) : Math.sin(this.stridePhase) * 0.0018) * bobScale;

    this.equipRaiseT = THREE.MathUtils.damp(this.equipRaiseT, 1, 12, delta);
    const dropOffset = (1 - this.equipRaiseT) * -0.22;

    this.recoilKickZ = THREE.MathUtils.damp(this.recoilKickZ, 0, 19, delta);
    this.recoilKickPitch = THREE.MathUtils.damp(this.recoilKickPitch, 0, 16, delta);
    this.recoilKickRoll = THREE.MathUtils.damp(this.recoilKickRoll, 0, 18, delta);
    this.dryFireBump = THREE.MathUtils.damp(this.dryFireBump, 0, 22, delta);
    this.boltKick = THREE.MathUtils.damp(this.boltKick, 0, 28, delta);

    if (this.muzzleFlashTimer > 0) {
      this.muzzleFlashTimer = Math.max(0, this.muzzleFlashTimer - delta);
      this.muzzleFlashGroup.visible = true;
      this.muzzleFlashMat.opacity = Math.min(0.95, this.muzzleFlashTimer * 26);
      const anchor = this.currentEquipModel?.getObjectByName('muzzle_anchor');
      if (anchor) {
        anchor.getWorldPosition(_tmpWorld);
        this.root.worldToLocal(_tmpWorld);
        this.muzzleFlashGroup.position.copy(_tmpWorld);
      }
    } else {
      this.muzzleFlashGroup.visible = false;
    }

    let actionProgress = 0;
    if (this.activeAction) {
      this.actionTimer += delta;
      if (this.actionTimer >= this.actionDuration) {
        this.activeAction = null;
      } else {
        actionProgress = this.actionTimer / Math.max(0.01, this.actionDuration);
      }
    }

    const isRifle = def.handPose === 'rifle_two_hand';
    const isPistol = def.handPose === 'pistol_grip';
    const isDevice = def.handPose === 'palm_device' || def.handPose === 'medkit_hold';
    const isEmpty = def.handPose === 'empty';

    // Crisp WZ2 hipfire position showing BOTH forearms & full weapon silhouette + razor-aligned ADS!
    let baseX = isRifle ? 0.165 : isPistol ? 0.145 : isDevice ? 0.14 : 0.2;
    let baseY = isRifle ? -0.17 : isPistol ? -0.125 : isDevice ? -0.115 : -0.2;
    let baseZ = isRifle ? -0.44 : isPistol ? -0.39 : isDevice ? -0.36 : -0.36;
    let baseYaw = isRifle ? 0.08 : isPistol ? 0.05 : 0.12;
    let basePitch = isRifle ? 0.015 : 0.01;
    let baseRoll = isRifle ? -0.03 : 0.0;

    if (params.isSprinting && !this.isAiming && isRifle) {
      baseYaw += 0.26;
      basePitch -= 0.1;
      baseRoll += 0.16;
      baseY -= 0.03;
    }

    if (this.aimBlend > 0.001) {
      _tmpAimOffset.set(
        THREE.MathUtils.lerp(baseX, 0.0, this.aimBlend),
        THREE.MathUtils.lerp(baseY, isRifle ? -0.094 : -0.07, this.aimBlend),
        THREE.MathUtils.lerp(baseZ, isRifle ? -0.34 : -0.31, this.aimBlend)
      );
      baseYaw = THREE.MathUtils.lerp(baseYaw, 0.0, this.aimBlend);
      basePitch = THREE.MathUtils.lerp(basePitch, 0.0, this.aimBlend);
      baseRoll = THREE.MathUtils.lerp(baseRoll, 0.0, this.aimBlend);
    } else {
      _tmpAimOffset.set(baseX, baseY, baseZ);
    }

    // Punchy reload / inspect / use weapon choreography
    if (this.activeAction === 'inspect_equipment') {
      const s = Math.sin(actionProgress * Math.PI);
      baseYaw += s * 0.42;
      baseRoll -= s * 0.48;
      _tmpAimOffset.x -= s * 0.05;
    } else if (this.activeAction === 'reload_style') {
      const s = Math.sin(actionProgress * Math.PI);
      baseRoll += s * 0.42;
      basePitch += s * 0.12;
      _tmpAimOffset.y -= s * 0.035;
      if (this.currentEquipModel) {
        const mag = this.currentEquipModel.getObjectByName('handling_mag');
        const bolt = this.currentEquipModel.getObjectByName('handling_bolt');
        if (mag) {
          const dropPhase = actionProgress < 0.62 ? Math.sin((actionProgress / 0.62) * Math.PI) : 0;
          mag.position.y = this.baseMagY - dropPhase * 0.16;
        }
        if (bolt) {
          const rackPhase = actionProgress > 0.68 ? Math.sin(((actionProgress - 0.68) / 0.32) * Math.PI) : 0;
          bolt.position.z = this.baseBoltZ + rackPhase * 0.07;
        }
      }
    } else if (this.activeAction === 'use_equipment') {
      const s = Math.sin(actionProgress * Math.PI);
      basePitch += s * 0.18;
      _tmpAimOffset.y += s * 0.02;
    } else if (this.activeAction === 'damage_react') {
      const s = Math.sin(actionProgress * Math.PI);
      baseRoll += s * 0.2;
      _tmpAimOffset.y -= s * 0.03;
    }

    if (this.currentEquipModel && this.activeAction !== 'reload_style') {
      const bolt = this.currentEquipModel.getObjectByName('handling_bolt');
      if (bolt) {
        bolt.position.z = this.baseBoltZ + this.boltKick * (isPistol ? 0.036 : 0.058);
      }
      const mag = this.currentEquipModel.getObjectByName('handling_mag');
      if (mag) mag.position.y = this.baseMagY;
    }

    const crouchTilt = params.isCrouching ? -0.022 : 0;
    this.weaponPivot.position.set(
      _tmpAimOffset.x + bobX + this.swayYaw * 0.24,
      _tmpAimOffset.y + bobY + dropOffset + crouchTilt + this.swayPitch * 0.24 - this.dryFireBump * 0.4,
      _tmpAimOffset.z + this.recoilKickZ
    );
    this.weaponPivot.rotation.set(
      basePitch + this.swayPitch + this.recoilKickPitch + this.dryFireBump * 1.3,
      baseYaw + this.swayYaw,
      baseRoll - this.swayYaw * 0.28 + this.recoilKickRoll
    );

    // Ensure fresh matrices before aiming the chunky WZ2 left hand straight at the weapon handguard!
    this.armsPivot.updateMatrixWorld(true);

    const isReload = this.activeAction === 'reload_style';
    const isReach = this.activeAction === 'open_door' || this.activeAction === 'pickup' || this.activeAction === 'use_control';

    if ((isRifle || isPistol) && !isReload && !isReach) {
      this.leftHand.root.visible = true;
      this.leftGripAnchor.getWorldPosition(_tmpLeftTarget);
      this.armsPivot.worldToLocal(_tmpLeftTarget);
      this.leftHand.root.position.copy(_tmpLeftTarget);

      // Three.js lookAt(eye, target) aims local +Z from target -> eye.
      // Pass shoulder as eye so sleeve (+Z) sweeps BACK toward bottom-left shoulder
      // and gloved fingers (-Z) point FORWARD onto the handguard/slide!
      _tmpShoulderLocal.set(isRifle ? -0.36 : -0.26, -0.33, 0.02);
      _tmpVec.copy(_tmpLeftTarget).sub(_tmpShoulderLocal).normalize();
      _tmpLookMat.lookAt(_tmpShoulderLocal, _tmpLeftTarget, _tmpUp);
      _tmpLookQ.setFromRotationMatrix(_tmpLookMat);
      this.leftHand.root.quaternion.copy(_tmpLookQ);
      // Roll hand cleanly so knuckles hug the underside/side & glowing brass wristwatch faces camera!
      this.leftHand.root.rotateZ(isRifle ? 0.65 : 0.35);
      this.leftHand.root.rotateX(isRifle ? 0.08 : 0.04);
    } else if (isReload) {
      this.leftHand.root.visible = true;
      const s = Math.sin(actionProgress * Math.PI);
      this.leftHand.root.position.set(
        THREE.MathUtils.lerp(0.06, -0.06, s),
        THREE.MathUtils.lerp(-0.22, -0.34, s),
        THREE.MathUtils.lerp(-0.46, -0.36, s)
      );
      this.leftHand.root.rotation.set(0.25 + s * 0.2, 0.35, 0.45);
    } else if (isReach) {
      this.leftHand.root.visible = true;
      const s = Math.sin(actionProgress * Math.PI);
      this.leftHand.root.position.set(-0.2, -0.24 + s * 0.12, -0.36 - s * 0.18);
      this.leftHand.root.rotation.set(0.18, 0.22, 0.2);
    } else {
      this.leftHand.root.visible = !isDevice && !isEmpty;
    }

    // Tight blocky finger curls wrapping snugly onto grip / handguard / device
    const rCurl = isEmpty ? 0.25 : isDevice ? 0.56 : 1.05;
    const lCurl = isRifle ? 0.94 : isPistol ? 0.88 : 0.35;
    this.rightHand.fingers.forEach((f, i) => {
      const pull = i === 0 && this.boltKick > 0.18 ? 0.2 : 0;
      const c = rCurl + pull;
      f.proximal.rotation.x = THREE.MathUtils.damp(f.proximal.rotation.x, -c, 16, delta);
      f.distal.rotation.x = THREE.MathUtils.damp(f.distal.rotation.x, -c * 0.88, 16, delta);
    });
    this.leftHand.fingers.forEach((f) => {
      f.proximal.rotation.x = THREE.MathUtils.damp(f.proximal.rotation.x, -lCurl, 16, delta);
      f.distal.rotation.x = THREE.MathUtils.damp(f.distal.rotation.x, -lCurl * 0.84, 16, delta);
    });
  }

  public dispose(): void {
    this.root.removeFromParent();
    this.ownedGeos.forEach((g) => g.dispose());
    this.equipGeos.forEach((g) => g.dispose());
    this.equipLocalMats.forEach((m) => m.dispose());
    this.sleeveMat.dispose();
    this.sleeveFoldMat.dispose();
    this.cuffMat.dispose();
    this.strapMat.dispose();
    this.buckleMat.dispose();
    this.skinMat.dispose();
    this.gloveMat.dispose();
    this.padMat.dispose();
    this.watchDialTex.dispose();
    this.watchDialMat.dispose();
    this.muzzleFlashMat.dispose();
  }
}
