import * as THREE from 'three';
import type { PromzonaCollidersData, StaticColliderBox, SurfaceKind } from '../MAP_LOADER/mapLoader';

export interface MovementInput {
  moveX: number; // -1 left .. +1 right
  moveZ: number; // +1 forward .. -1 backward
  sprint: boolean;
  crouch: boolean;
  jumpPressed: boolean;
  yaw: number;
}

export interface MovementStepResult {
  position: THREE.Vector3;
  velocity: THREE.Vector3;
  speed: number;
  eyeHeight: number;
  isMoving: boolean;
  isSprinting: boolean;
  isCrouching: boolean;
  isGrounded: boolean;
  justJumped: boolean;
  justLanded: boolean;
  landingSpeed: number;
  footstepTriggered: boolean;
  surface: SurfaceKind;
  indoors: boolean;
  bobOffset: { x: number; y: number };
}

const _forward = new THREE.Vector3();
const _right = new THREE.Vector3();
const _wishDir = new THREE.Vector3();

export class PlayerMovementController {
  public readonly position = new THREE.Vector3(0.4, 0, 130.0);
  public readonly velocity = new THREE.Vector3();

  private colliders: PromzonaCollidersData;
  private dynamicBoxes = new Map<string, StaticColliderBox>();
  private grounded = true;
  private crouchBlend = 0;
  private stepTimer = 0;
  private bobPhase = 0;
  private wasGrounded = true;

  public walkSpeed = 4.6;
  public sprintSpeed = 7.8;
  public crouchSpeed = 2.6;
  public jumpVelocity = 5.4;
  public gravity = 15.8;

  constructor(colliders: PromzonaCollidersData) {
    this.colliders = colliders;
  }

  public setDynamicCollider(id: string, box: StaticColliderBox | null): void {
    if (box) {
      this.dynamicBoxes.set(id, box);
    } else {
      this.dynamicBoxes.delete(id);
    }
  }

  public teleport(x: number, y: number, z: number): void {
    this.position.set(x, y, z);
    this.velocity.set(0, 0, 0);
    this.grounded = true;
    this.wasGrounded = true;
    this.stepTimer = 0;
  }

  public getFloorHeightAt(x: number, z: number, currentY: number): { y: number; surface: SurfaceKind; indoors: boolean } {
    let floorY = 0;
    let surface: SurfaceKind = 'dirt';
    let indoors = false;

    for (const sz of this.colliders.surfaceZones) {
      if (x >= sz.minX && x <= sz.maxX && z >= sz.minZ && z <= sz.maxZ) {
        surface = sz.surface;
        if (sz.id === 'surf_warehouse' || sz.id === 'surf_station_oak' || sz.id === 'surf_west_turbine') {
          indoors = true;
        }
      }
    }

    for (const r of this.colliders.ramps) {
      if (x >= r.minX && x <= r.maxX && z >= r.minZ && z <= r.maxZ) {
        const rawT =
          r.axis === 'z'
            ? (z - r.minZ) / Math.max(0.01, r.maxZ - r.minZ)
            : (x - r.minX) / Math.max(0.01, r.maxX - r.minX);
        const t = THREE.MathUtils.clamp(r.dir === 1 ? rawT : 1 - rawT, 0, 1);
        const ry = THREE.MathUtils.lerp(r.startY, r.endY, t);
        if (ry <= currentY + this.colliders.stepHeight && ry > floorY) {
          floorY = ry;
        }
      }
    }

    for (const p of this.colliders.elevatedPlatforms) {
      if (x >= p.minX && x <= p.maxX && z >= p.minZ && z <= p.maxZ) {
        if (p.topY <= currentY + this.colliders.stepHeight && p.topY > floorY) {
          floorY = p.topY;
          surface = p.surface;
        }
      }
    }

    return { y: floorY, surface, indoors };
  }

  private isBlocked(x: number, y: number, z: number): boolean {
    const r = this.colliders.playerRadius;
    const b = this.colliders.bounds;
    if (
      x < -b.playableHalfX + r ||
      x > b.playableHalfX - r ||
      z < b.playableMinZ + r ||
      z > b.playableMaxZ - r
    ) {
      return true;
    }

    const headY = y + (this.crouchBlend > 0.5 ? 1.25 : 1.82);

    const checkList = (boxes: Iterable<StaticColliderBox>): boolean => {
      for (const c of boxes) {
        if (headY <= c.minY || y + 0.1 >= c.maxY) continue;
        if (x > c.minX - r && x < c.maxX + r && z > c.minZ - r && z < c.maxZ + r) {
          return true;
        }
      }
      return false;
    };

    if (checkList(this.colliders.staticBoxes)) return true;
    if (checkList(this.dynamicBoxes.values())) return true;
    return false;
  }

  public step(dt: number, input: MovementInput): MovementStepResult {
    const delta = Math.min(dt, 0.05);

    _forward.set(-Math.sin(input.yaw), 0, -Math.cos(input.yaw));
    _right.set(Math.cos(input.yaw), 0, -Math.sin(input.yaw));
    _wishDir.set(0, 0, 0).addScaledVector(_forward, input.moveZ).addScaledVector(_right, input.moveX);
    if (_wishDir.lengthSq() > 1) _wishDir.normalize();

    const wantCrouch = input.crouch;
    this.crouchBlend = THREE.MathUtils.damp(this.crouchBlend, wantCrouch ? 1 : 0, 12, delta);
    const isCrouching = this.crouchBlend > 0.35;
    const isSprinting = input.sprint && !isCrouching && input.moveZ > 0.2;

    const targetSpeed = isCrouching ? this.crouchSpeed : isSprinting ? this.sprintSpeed : this.walkSpeed;
    const targetVx = _wishDir.x * targetSpeed;
    const targetVz = _wishDir.z * targetSpeed;

    const accel = this.grounded ? (_wishDir.lengthSq() > 0.01 ? 14.0 : 12.0) : 4.2;
    this.velocity.x = THREE.MathUtils.damp(this.velocity.x, targetVx, accel, delta);
    this.velocity.z = THREE.MathUtils.damp(this.velocity.z, targetVz, accel, delta);

    let justJumped = false;
    if (input.jumpPressed && this.grounded && !isCrouching) {
      this.velocity.y = this.jumpVelocity;
      this.grounded = false;
      justJumped = true;
    }

    if (!this.grounded) {
      this.velocity.y -= this.gravity * delta;
    }

    // Separate-axis collision sweep with step-up tolerance
    const nextX = this.position.x + this.velocity.x * delta;
    if (!this.isBlocked(nextX, this.position.y, this.position.z)) {
      this.position.x = nextX;
    } else {
      this.velocity.x = 0;
    }

    const nextZ = this.position.z + this.velocity.z * delta;
    if (!this.isBlocked(this.position.x, this.position.y, nextZ)) {
      this.position.z = nextZ;
    } else {
      this.velocity.z = 0;
    }

    const groundInfo = this.getFloorHeightAt(this.position.x, this.position.z, this.position.y);
    const nextY = this.position.y + this.velocity.y * delta;

    let justLanded = false;
    let landingSpeed = 0;

    if (nextY <= groundInfo.y) {
      if (!this.wasGrounded && this.velocity.y < -1.8) {
        justLanded = true;
        landingSpeed = Math.abs(this.velocity.y);
      }
      this.position.y = groundInfo.y;
      this.velocity.y = 0;
      this.grounded = true;
    } else if (this.grounded && nextY - groundInfo.y <= this.colliders.stepHeight) {
      // Smoothly step down small curbs & ramps
      this.position.y = THREE.MathUtils.damp(this.position.y, groundInfo.y, 18, delta);
      this.grounded = true;
    } else {
      this.position.y = nextY;
      this.grounded = false;
    }
    this.wasGrounded = this.grounded;

    const horizSpeed = Math.hypot(this.velocity.x, this.velocity.z);
    const isMoving = horizSpeed > 0.25;

    // Subtle camera bob + footsteps synchronized with stride frequency
    let footstepTriggered = false;
    if (this.grounded && isMoving) {
      const freq = isSprinting ? 11.4 : isCrouching ? 5.6 : 7.8;
      this.bobPhase += delta * freq;
      const stepInterval = isSprinting ? 0.34 : isCrouching ? 0.62 : 0.48;
      this.stepTimer += delta;
      if (this.stepTimer >= stepInterval) {
        this.stepTimer -= stepInterval;
        footstepTriggered = true;
      }
    } else {
      this.stepTimer = 0.2;
    }

    const bobAmp = this.grounded && isMoving ? (isSprinting ? 0.036 : isCrouching ? 0.012 : 0.021) : 0.002;
    const bobX = Math.cos(this.bobPhase * 0.5) * bobAmp * 0.65;
    const bobY = Math.sin(this.bobPhase) * bobAmp;

    const eyeHeight = THREE.MathUtils.lerp(
      this.colliders.playerEyeHeight,
      this.colliders.crouchEyeHeight,
      this.crouchBlend
    );

    return {
      position: this.position.clone(),
      velocity: this.velocity.clone(),
      speed: horizSpeed,
      eyeHeight,
      isMoving,
      isSprinting,
      isCrouching,
      isGrounded: this.grounded,
      justJumped,
      justLanded,
      landingSpeed,
      footstepTriggered,
      surface: groundInfo.surface,
      indoors: groundInfo.indoors,
      bobOffset: { x: bobX, y: bobY },
    };
  }
}
