import * as THREE from 'three';
import { buildThirdPersonCharacter, type BuiltCharacterInstance } from '../../CHARACTERS/PLAYER/MODEL/characterBuilder';
import { CharacterAnimationController } from '../../CHARACTERS/PLAYER/ANIMATIONS/animationSystem';
import { ENEMY_ARCHETYPES, type EnemyArchetype } from '../../CHARACTERS/NPC/enemyProfiles';
import { getEquipmentDefinition } from '../../EQUIPMENT/equipmentRegistry';
import type { PromzonaCollidersData, StaticColliderBox } from '../MAP_LOADER/mapLoader';

export type EnemyAiState =
  | 'idle'
  | 'routine'
  | 'observing'
  | 'patrol'
  | 'suspicious'
  | 'investigate'
  | 'searching'
  | 'alert_combat'
  | 'seek_backup'
  | 'retreat'
  | 'return_routine'
  | 'downed';

export interface EnemySpawnConfig {
  id: string;
  archetypeId: keyof typeof ENEMY_ARCHETYPES;
  position: [number, number, number];
  yaw: number;
  patrolPoints?: Array<[number, number, number]>;
  isPriorityTarget?: boolean;
}

export interface EnemyShotHitResult {
  hit: boolean;
  enemyId?: string;
  hitPoint?: THREE.Vector3;
  isHeadshot?: boolean;
  killed?: boolean;
  isBoss?: boolean;
}

export interface EnemyShotEvent {
  origin: THREE.Vector3;
  target: THREE.Vector3;
  damageToPlayer: number;
  hitPlayer: boolean;
}

export interface BossHudInfo {
  id: string;
  title: string;
  titleRu: string;
  health: number;
  maxHealth: number;
  alerted: boolean;
}

export interface EnemyFrameUpdateResult {
  shotsFired: EnemyShotEvent[];
  activeCombatCount: number;
  aliveCount: number;
  downedIdsThisFrame: string[];
  maxAwareness: number; // 0..1 across living enemies
  isSpotted: boolean;
  detectionAngleRad: number; // relative to player forward (0=ahead, pi=behind)
  activeBoss: BossHudInfo | null;
}

interface EnemyAgent {
  id: string;
  archetype: EnemyArchetype;
  built: BuiltCharacterInstance;
  anim: CharacterAnimationController;
  equipModel: THREE.Group | null;
  equipGeos: THREE.BufferGeometry[];
  equipLocalMats: THREE.Material[];
  bodyHitbox: THREE.Mesh;
  headHitbox: THREE.Mesh;
  position: THREE.Vector3;
  velocity: THREE.Vector3;
  homePos: THREE.Vector3;
  homeYaw: number;
  yaw: number;
  patrolPoints: THREE.Vector3[];
  patrolIdx: number;
  state: EnemyAiState;
  stateTimer: number;
  awareness: number; // 0..1 continuous suspicion/alertness meter
  alertPos: THREE.Vector3;
  fireCooldown: number;
  health: number;
  maxHealth: number;
  isPriorityTarget: boolean;
  spottedPlayerAt: number;
  muzzleFlash: THREE.Mesh;
  muzzleFlashTimer: number;
  detourSign: number;
  tickAccum: number;
}

const _dir = new THREE.Vector3();
const _toPlayer = new THREE.Vector3();
const _stepVec = new THREE.Vector3();
const _sepVec = new THREE.Vector3();
const _rayOrigin = new THREE.Vector3();
const _rayTarget = new THREE.Vector3();

function rayIntersectsBox3D(
  ox: number,
  oy: number,
  oz: number,
  dx: number,
  dy: number,
  dz: number,
  maxDist: number,
  box: StaticColliderBox
): boolean {
  let tmin = 0;
  let tmax = maxDist;

  if (Math.abs(dx) < 1e-6) {
    if (ox < box.minX || ox > box.maxX) return false;
  } else {
    const inv = 1 / dx;
    let t1 = (box.minX - ox) * inv;
    let t2 = (box.maxX - ox) * inv;
    if (t1 > t2) [t1, t2] = [t2, t1];
    tmin = Math.max(tmin, t1);
    tmax = Math.min(tmax, t2);
    if (tmin > tmax) return false;
  }

  if (Math.abs(dy) < 1e-6) {
    if (oy < box.minY || oy > box.maxY) return false;
  } else {
    const inv = 1 / dy;
    let t1 = (box.minY - oy) * inv;
    let t2 = (box.maxY - oy) * inv;
    if (t1 > t2) [t1, t2] = [t2, t1];
    tmin = Math.max(tmin, t1);
    tmax = Math.min(tmax, t2);
    if (tmin > tmax) return false;
  }

  if (Math.abs(dz) < 1e-6) {
    if (oz < box.minZ || oz > box.maxZ) return false;
  } else {
    const inv = 1 / dz;
    let t1 = (box.minZ - oz) * inv;
    let t2 = (box.maxZ - oz) * inv;
    if (t1 > t2) [t1, t2] = [t2, t1];
    tmin = Math.max(tmin, t1);
    tmax = Math.min(tmax, t2);
    if (tmin > tmax) return false;
  }

  return tmax >= tmin && tmin >= 0 && tmin <= maxDist;
}

export class EnemyManager {
  public readonly group = new THREE.Group();
  private agents: EnemyAgent[] = [];
  private colliders: PromzonaCollidersData | null = null;
  private extraBoxes: StaticColliderBox[] = [];
  private hitboxMeshes: THREE.Mesh[] = [];
  private hitboxGeoBody = new THREE.CylinderGeometry(0.42, 0.42, 1.38, 8);
  private hitboxGeoHead = new THREE.SphereGeometry(0.24, 8, 8);
  private hitboxMat = new THREE.MeshBasicMaterial({ visible: false });
  private flashGeo = new THREE.DodecahedronGeometry(0.1, 0);
  private flashMat = new THREE.MeshBasicMaterial({ color: 0xffc876 });
  private spawnGraceTimer = 0;

  constructor() {
    this.group.name = 'PROMZONA_HOSTILE_SQUADS';
  }

  public setColliders(colliders: PromzonaCollidersData): void {
    this.colliders = colliders;
  }

  public setExtraColliders(boxes: StaticColliderBox[]): void {
    this.extraBoxes = boxes;
  }

  public clearAll(): void {
    for (const a of this.agents) {
      a.built.dispose();
      a.equipGeos.forEach((g) => g.dispose());
      a.equipLocalMats.forEach((m) => m.dispose());
      a.muzzleFlash.removeFromParent();
      a.bodyHitbox.removeFromParent();
      a.headHitbox.removeFromParent();
    }
    this.agents = [];
    this.hitboxMeshes = [];
  }

  public spawnSquad(spawns: EnemySpawnConfig[]): void {
    this.clearAll();
    // Fair grace window so enemies patrol naturally & never shoot the player instantly on spawn!
    this.spawnGraceTimer = 4.2;
    for (const cfg of spawns) {
      const arch = ENEMY_ARCHETYPES[cfg.archetypeId] ?? ENEMY_ARCHETYPES.patrol_rifleman;
      const built = buildThirdPersonCharacter(arch.profile);
      const pos = new THREE.Vector3(...cfg.position);
      built.rig.root.position.copy(pos);
      built.rig.root.rotation.y = cfg.yaw;
      this.group.add(built.rig.root);

      const def = getEquipmentDefinition(arch.weaponId);
      const equipModel = def.buildModel();
      const equipGeos: THREE.BufferGeometry[] = [];
      const equipLocalMats: THREE.Material[] = [];
      equipModel.traverse((obj) => {
        if (obj instanceof THREE.Mesh) {
          obj.castShadow = true;
          equipGeos.push(obj.geometry);
          const ms = Array.isArray(obj.material) ? obj.material : [obj.material];
          ms.forEach((m) => {
            if (!m.name || !m.name.startsWith('s4_')) {
              equipLocalMats.push(m);
            }
          });
        }
      });
      equipModel.position.set(0, -0.04, 0.04);
      built.rig.equipSocketRight.add(equipModel);

      const muzzleFlash = new THREE.Mesh(this.flashGeo, this.flashMat);
      muzzleFlash.visible = false;
      muzzleFlash.position.set(0, 0.02, -0.5);
      equipModel.add(muzzleFlash);

      const hScale = arch.profile.proportions.heightScale;
      const bodyHitbox = new THREE.Mesh(this.hitboxGeoBody, this.hitboxMat);
      bodyHitbox.position.set(0, 0.92 * hScale, 0);
      bodyHitbox.scale.set(arch.isBoss ? 1.2 : 1.0, hScale, arch.isBoss ? 1.2 : 1.0);
      bodyHitbox.userData = { enemyId: cfg.id, isHead: false };
      built.rig.root.add(bodyHitbox);

      const headHitbox = new THREE.Mesh(this.hitboxGeoHead, this.hitboxMat);
      headHitbox.position.set(0, 1.68 * hScale, 0);
      headHitbox.scale.setScalar(arch.isBoss ? 1.15 : 1.0);
      headHitbox.userData = { enemyId: cfg.id, isHead: true };
      built.rig.root.add(headHitbox);

      this.hitboxMeshes.push(bodyHitbox, headHitbox);

      const patrolPoints = (cfg.patrolPoints ?? [cfg.position]).map((p) => new THREE.Vector3(...p));

      this.agents.push({
        id: cfg.id,
        archetype: arch,
        built,
        anim: new CharacterAnimationController(),
        equipModel,
        equipGeos,
        equipLocalMats,
        bodyHitbox,
        headHitbox,
        position: pos,
        velocity: new THREE.Vector3(),
        homePos: pos.clone(),
        homeYaw: cfg.yaw,
        yaw: cfg.yaw,
        patrolPoints,
        patrolIdx: 0,
        state: patrolPoints.length > 1 ? 'patrol' : 'routine',
        stateTimer: 1.5 + Math.random() * 2.5,
        awareness: 0,
        alertPos: pos.clone(),
        fireCooldown: 0.45 + Math.random() * 0.4,
        health: arch.maxHealth,
        maxHealth: arch.maxHealth,
        isPriorityTarget: Boolean(cfg.isPriorityTarget),
        spottedPlayerAt: -999,
        muzzleFlash,
        muzzleFlashTimer: 0,
        detourSign: Math.random() > 0.5 ? 1 : -1,
        tickAccum: Math.random() * 0.08,
      });
    }
  }

  public notifyPlayerNoise(origin: THREE.Vector3, radius: number): void {
    this.spawnGraceTimer = 0;
    for (const a of this.agents) {
      if (a.state === 'downed') continue;
      const effectiveRadius = Math.min(radius, a.archetype.hearingRange);
      const distSq = a.position.distanceToSquared(origin);
      if (distSq <= effectiveRadius * effectiveRadius) {
        const proximity = 1 - Math.sqrt(distSq) / Math.max(1, effectiveRadius);
        a.alertPos.copy(origin);
        a.awareness = Math.min(1, a.awareness + 0.34 + proximity * 0.42);
        if (a.awareness >= 0.92) {
          a.state = a.archetype.archetypeId === 'squad_officer' ? 'seek_backup' : 'alert_combat';
          a.stateTimer = 5.0;
        } else if (
          a.state === 'idle' ||
          a.state === 'routine' ||
          a.state === 'observing' ||
          a.state === 'patrol' ||
          a.state === 'return_routine'
        ) {
          a.state = a.awareness > 0.45 ? 'investigate' : 'suspicious';
          a.stateTimer = a.awareness > 0.45 ? 8.5 : 3.2;
          a.anim.triggerOneShot('startle');
        } else if (a.state === 'investigate' || a.state === 'searching') {
          a.state = 'investigate';
          a.stateTimer = 8.5;
        }
      }
    }
  }

  /** Distraction stimulus (thrown bolt/clink) pulls nearby guards to investigate WITHOUT automatically blaming player */
  public notifyDistraction(origin: THREE.Vector3, radius = 20): void {
    for (const a of this.agents) {
      if (a.state === 'downed' || a.state === 'alert_combat' || a.state === 'seek_backup') continue;
      if (a.position.distanceToSquared(origin) <= radius * radius) {
        a.alertPos.copy(origin);
        a.state = 'investigate';
        a.stateTimer = 9.0;
        a.awareness = Math.max(a.awareness, 0.42);
        a.anim.triggerOneShot('startle');
      }
    }
  }

  public raycastShot(raycaster: THREE.Raycaster, damageBase: number, headshotMult = 1.9): EnemyShotHitResult {
    const activeBoxes: THREE.Mesh[] = [];
    for (const a of this.agents) {
      if (a.state !== 'downed') {
        activeBoxes.push(a.headHitbox, a.bodyHitbox);
      }
    }
    if (activeBoxes.length === 0) return { hit: false };

    const hits = raycaster.intersectObjects(activeBoxes, false);
    if (hits.length === 0) return { hit: false };

    const first = hits[0];
    const enemyId = first.object.userData?.enemyId as string | undefined;
    const isHeadshot = Boolean(first.object.userData?.isHead);
    const agent = this.agents.find((a) => a.id === enemyId);
    if (!agent || agent.state === 'downed') return { hit: false };

    if (this.isLineBlockedByWall(raycaster.ray.origin, first.point)) {
      return { hit: false };
    }

    const dmg = isHeadshot ? Math.round(damageBase * headshotMult) : damageBase;
    agent.health = Math.max(0, agent.health - dmg);

    if (agent.health <= 0) {
      agent.state = 'downed';
      agent.awareness = 0;
      agent.stateTimer = 0;
      agent.velocity.set(0, 0, 0);
      agent.anim.clearOneShot();
      return {
        hit: true,
        enemyId: agent.id,
        hitPoint: first.point.clone(),
        isHeadshot,
        killed: true,
        isBoss: Boolean(agent.archetype.isBoss),
      };
    }

    this.spawnGraceTimer = 0;
    agent.anim.triggerOneShot('stagger');
    agent.alertPos.copy(raycaster.ray.origin);
    agent.awareness = 1.0;
    agent.state = !agent.archetype.isBoss && agent.health < agent.maxHealth * 0.36 ? 'retreat' : 'alert_combat';
    agent.stateTimer = 6.5;
    agent.spottedPlayerAt = performance.now() / 1000;

    return {
      hit: true,
      enemyId: agent.id,
      hitPoint: first.point.clone(),
      isHeadshot,
      killed: false,
      isBoss: Boolean(agent.archetype.isBoss),
    };
  }

  public getAliveSummaries(): Array<{ id: string; title: string; state: EnemyAiState; position: [number, number, number]; priority: boolean }> {
    return this.agents
      .filter((a) => a.state !== 'downed')
      .map((a) => ({
        id: a.id,
        title: a.archetype.title,
        state: a.state,
        position: [a.position.x, a.position.y, a.position.z],
        priority: a.isPriorityTarget,
      }));
  }

  public getScannerTargets(): Array<{ id: string; pos: THREE.Vector3; priority: boolean }> {
    return this.agents
      .filter((a) => a.state !== 'downed')
      .map((a) => ({ id: a.id, pos: a.position, priority: a.isPriorityTarget }));
  }

  private isLineBlockedByWall(from: THREE.Vector3, to: THREE.Vector3): boolean {
    _rayOrigin.copy(from);
    _rayTarget.copy(to).sub(from);
    const dist = _rayTarget.length();
    if (dist < 0.1) return false;
    _rayTarget.divideScalar(dist);

    if (this.colliders) {
      for (const box of this.colliders.staticBoxes) {
        if (box.maxY < 0.95) continue;
        if (rayIntersectsBox3D(_rayOrigin.x, _rayOrigin.y, _rayOrigin.z, _rayTarget.x, _rayTarget.y, _rayTarget.z, dist, box)) {
          return true;
        }
      }
    }
    for (const box of this.extraBoxes) {
      if (box.maxY < 0.95) continue;
      if (rayIntersectsBox3D(_rayOrigin.x, _rayOrigin.y, _rayOrigin.z, _rayTarget.x, _rayTarget.y, _rayTarget.z, dist, box)) {
        return true;
      }
    }
    return false;
  }

  private isBlockedPos(x: number, y: number, z: number): boolean {
    const r = 0.45;
    if (this.colliders) {
      const b = this.colliders.bounds;
      if (x < -b.playableHalfX + r || x > b.playableHalfX - r || z < b.playableMinZ + r || z > b.playableMaxZ - r) {
        return true;
      }
      for (const c of this.colliders.staticBoxes) {
        if (y + 1.7 <= c.minY || y + 0.12 >= c.maxY) continue;
        if (x > c.minX - r && x < c.maxX + r && z > c.minZ - r && z < c.maxZ + r) {
          return true;
        }
      }
    }
    for (const c of this.extraBoxes) {
      if (y + 1.7 <= c.minY || y + 0.12 >= c.maxY) continue;
      if (x > c.minX - r && x < c.maxX + r && z > c.minZ - r && z < c.maxZ + r) {
        return true;
      }
    }
    return false;
  }

  private moveAgentToward(agent: EnemyAgent, target: THREE.Vector3, speed: number, dt: number): void {
    _dir.subVectors(target, agent.position);
    _dir.y = 0;
    const dist = _dir.length();
    if (dist < 0.12) {
      agent.velocity.set(0, 0, 0);
      return;
    }
    _dir.divideScalar(dist);

    _sepVec.set(0, 0, 0);
    for (const other of this.agents) {
      if (other === agent || other.state === 'downed') continue;
      const dx = agent.position.x - other.position.x;
      const dz = agent.position.z - other.position.z;
      const dSq = dx * dx + dz * dz;
      if (dSq > 0.001 && dSq < 2.25) {
        const d = Math.sqrt(dSq);
        _sepVec.x += (dx / d) * (1.5 - d);
        _sepVec.z += (dz / d) * (1.5 - d);
      }
    }

    _stepVec.copy(_dir).addScaledVector(_sepVec, 0.75).normalize();

    const desiredVx = _stepVec.x * speed;
    const desiredVz = _stepVec.z * speed;

    const nextX = agent.position.x + desiredVx * dt;
    const nextZ = agent.position.z + desiredVz * dt;

    let moved = false;
    if (!this.isBlockedPos(nextX, agent.position.y, agent.position.z)) {
      agent.position.x = nextX;
      moved = true;
    }
    if (!this.isBlockedPos(agent.position.x, agent.position.y, nextZ)) {
      agent.position.z = nextZ;
      moved = true;
    }

    if (!moved) {
      const sideX = -_dir.z * agent.detourSign * speed * dt;
      const sideZ = _dir.x * agent.detourSign * speed * dt;
      if (!this.isBlockedPos(agent.position.x + sideX, agent.position.y, agent.position.z + sideZ)) {
        agent.position.x += sideX;
        agent.position.z += sideZ;
        moved = true;
      } else {
        agent.detourSign *= -1;
      }
    }

    agent.velocity.set(moved ? desiredVx : 0, 0, moved ? desiredVz : 0);

    const desiredYaw = Math.atan2(_dir.x, _dir.z);
    let diff = desiredYaw - agent.yaw;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    agent.yaw += diff * Math.min(1, dt * 8.5);
  }

  public update(
    dt: number,
    playerPos: THREE.Vector3,
    playerYaw: number,
    playerVisibility: number,
    isPlayerCrouching: boolean
  ): EnemyFrameUpdateResult {
    const delta = Math.min(dt, 0.05);
    const nowSec = performance.now() / 1000;
    const shotsFired: EnemyShotEvent[] = [];
    const downedIdsThisFrame: string[] = [];
    let activeCombatCount = 0;
    let aliveCount = 0;
    let maxAwareness = 0;
    let maxAwarenessAgent: EnemyAgent | null = null;
    let activeBoss: BossHudInfo | null = null;

    const playerEyeY = isPlayerCrouching ? 1.02 : 1.48;

    for (const a of this.agents) {
      if (a.muzzleFlashTimer > 0) {
        a.muzzleFlashTimer = Math.max(0, a.muzzleFlashTimer - delta);
        a.muzzleFlash.visible = a.muzzleFlashTimer > 0;
      } else {
        a.muzzleFlash.visible = false;
      }

      if (a.state === 'downed') {
        a.anim.update(a.built.rig, delta, {
          clip: 'idle',
          speed: 0,
          isMoving: false,
          isSprinting: false,
          isCrouching: false,
          isGrounded: true,
          equipMode: 'empty',
          downed: true,
        });
        continue;
      }

      aliveCount += 1;
      _toPlayer.subVectors(playerPos, a.position);
      const distToPlayer = _toPlayer.length();

      // Distance-based perception throttling for high mobile FPS
      const perceivedDt = delta;
      const runPerception = distToPlayer < 45 || (a.tickAccum += delta) >= 0.16;
      if (runPerception) a.tickAccum = 0;

      // Directional perception cone scaled by real player stealth visibility!
      const effectiveSight = a.archetype.sightRange * (0.45 + playerVisibility * 0.65);
      let seesPlayer = false;
      if (runPerception && distToPlayer <= effectiveSight) {
        _rayOrigin.set(a.position.x, a.position.y + 1.56, a.position.z);
        _rayTarget.set(playerPos.x, playerPos.y + playerEyeY, playerPos.z);
        const forwardX = Math.sin(a.yaw);
        const forwardZ = Math.cos(a.yaw);
        const dot = (forwardX * _toPlayer.x + forwardZ * _toPlayer.z) / Math.max(0.01, distToPlayer);
        const inCone = dot > 0.25 || (dot > -0.1 && distToPlayer < 9) || distToPlayer < 4.5 || a.state === 'alert_combat';
        if (inCone && !this.isLineBlockedByWall(_rayOrigin, _rayTarget)) {
          seesPlayer = true;
        }
      }

      // Smooth continuous awareness ramp — fair spawn grace period prevents instant spawn aggression!
      if (this.spawnGraceTimer > 0) {
        this.spawnGraceTimer = Math.max(0, this.spawnGraceTimer - delta * 0.12);
      }
      if (seesPlayer && this.spawnGraceTimer <= 0) {
        const distFactor = THREE.MathUtils.clamp(1.18 - distToPlayer / Math.max(12, effectiveSight), 0.2, 1.55);
        const gain = a.archetype.awarenessGainRate * playerVisibility * distFactor * perceivedDt;
        a.awareness = Math.min(1, a.awareness + gain * 0.78);
        a.alertPos.copy(playerPos);
        a.spottedPlayerAt = nowSec;

        if (a.awareness >= 0.98 && a.state !== 'alert_combat' && a.state !== 'retreat' && a.state !== 'seek_backup') {
          a.state = a.archetype.archetypeId === 'squad_officer' || a.archetype.isBoss ? 'seek_backup' : 'alert_combat';
          a.stateTimer = 5.5;
          a.fireCooldown = 0.65 + Math.random() * 0.35; // telegraph before first shot!
          a.anim.triggerOneShot(a.archetype.archetypeId === 'squad_officer' ? 'communicate' : 'startle');
        } else if (a.awareness >= 0.35 && (a.state === 'routine' || a.state === 'patrol' || a.state === 'idle' || a.state === 'observing' || a.state === 'return_routine')) {
          a.state = 'suspicious';
          a.stateTimer = 3.2;
        }
      } else if (a.state !== 'alert_combat' && a.state !== 'seek_backup') {
        a.awareness = Math.max(0, a.awareness - perceivedDt * 0.16);
      }

      if (a.awareness > maxAwareness) {
        maxAwareness = a.awareness;
        maxAwarenessAgent = a;
      }

      if (a.archetype.isBoss && distToPlayer < 75) {
        activeBoss = {
          id: a.id,
          title: a.archetype.title,
          titleRu: a.archetype.titleRu,
          health: a.health,
          maxHealth: a.maxHealth,
          alerted: a.state === 'alert_combat' || a.state === 'seek_backup' || a.awareness > 0.35,
        };
      }

      let moveSpeed = 0;
      let moveTarget: THREE.Vector3 | null = null;
      let baseClip: 'idle' | 'walk' | 'run' | 'look_around' | 'examine' | 'communicate' = 'idle';
      let isAiming = false;
      let isCrouching = false;

      if (a.state === 'idle' || a.state === 'routine' || a.state === 'observing') {
        a.stateTimer -= delta;
        baseClip = a.state === 'observing' ? 'look_around' : a.archetype.routineClip;
        let diff = a.homeYaw - a.yaw;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        a.yaw += diff * Math.min(1, delta * 3.0);
        if (a.stateTimer <= 0 && a.patrolPoints.length > 1) {
          a.state = 'patrol';
          a.stateTimer = 8;
        } else if (a.stateTimer <= 0) {
          a.state = a.state === 'observing' ? 'routine' : 'observing';
          a.stateTimer = 3.0 + Math.random() * 2.8;
        }
      } else if (a.state === 'patrol') {
        const wp = a.patrolPoints[a.patrolIdx] ?? a.homePos;
        if (a.position.distanceTo(wp) < 1.1) {
          a.patrolIdx = (a.patrolIdx + 1) % Math.max(1, a.patrolPoints.length);
          a.state = 'observing';
          a.stateTimer = 2.6 + Math.random() * 2.4;
        } else {
          moveTarget = wp;
          moveSpeed = a.archetype.walkSpeed;
          baseClip = 'walk';
        }
      } else if (a.state === 'suspicious') {
        a.stateTimer -= delta;
        const desiredYaw = Math.atan2(a.alertPos.x - a.position.x, a.alertPos.z - a.position.z);
        let diff = desiredYaw - a.yaw;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        a.yaw += diff * Math.min(1, delta * 5.0);
        baseClip = 'look_around';
        isAiming = true;
        if (a.stateTimer <= 0) {
          if (a.awareness >= 0.45) {
            a.state = 'investigate';
            a.stateTimer = 8.0;
          } else {
            a.state = 'return_routine';
            a.stateTimer = 8.0;
          }
        }
      } else if (a.state === 'investigate') {
        a.stateTimer -= delta;
        if (a.position.distanceTo(a.alertPos) > 2.2) {
          moveTarget = a.alertPos;
          moveSpeed = a.archetype.walkSpeed * 1.16;
          baseClip = 'walk';
          isAiming = true;
        } else {
          a.state = 'searching';
          a.stateTimer = 5.5;
        }
        if (a.stateTimer <= 0) {
          a.state = 'searching';
          a.stateTimer = 4.5;
        }
      } else if (a.state === 'searching') {
        a.stateTimer -= delta;
        a.yaw += Math.sin(nowSec * 1.8) * delta * 1.1;
        baseClip = 'look_around';
        isAiming = true;
        if (a.stateTimer <= 0) {
          a.state = 'return_routine';
          a.stateTimer = 9.0;
        }
      } else if (a.state === 'seek_backup') {
        activeCombatCount += 1;
        a.stateTimer -= delta;
        for (const ally of this.agents) {
          if (ally !== a && ally.state !== 'downed' && ally.state !== 'alert_combat') {
            if (ally.position.distanceToSquared(a.position) < 30 * 30) {
              ally.state = 'investigate';
              ally.alertPos.copy(a.alertPos);
              ally.awareness = Math.max(ally.awareness, 0.72);
              ally.stateTimer = 8.5;
            }
          }
        }
        baseClip = 'communicate';
        isAiming = true;
        if (a.stateTimer <= 3.1) {
          a.state = 'alert_combat';
          a.stateTimer = 5.5;
        }
      } else if (a.state === 'retreat') {
        activeCombatCount += 1;
        a.stateTimer -= delta;
        const away = _dir.subVectors(a.position, playerPos).setY(0).normalize();
        moveTarget = a.position.clone().addScaledVector(away, 10);
        moveSpeed = a.archetype.runSpeed;
        baseClip = 'run';
        if (a.stateTimer <= 0 || distToPlayer > 24) {
          a.state = 'alert_combat';
          a.stateTimer = 4.5;
        }
      } else if (a.state === 'alert_combat') {
        activeCombatCount += 1;
        isAiming = true;
        if (seesPlayer) {
          const desiredYaw = Math.atan2(_toPlayer.x, _toPlayer.z);
          let diff = desiredYaw - a.yaw;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;
          a.yaw += diff * Math.min(1, delta * 10);

          if (distToPlayer > 19) {
            // Advance diagonally to flank rather than charging in a straight line
            const perpX = -_toPlayer.z / Math.max(0.01, distToPlayer);
            const perpZ = _toPlayer.x / Math.max(0.01, distToPlayer);
            const flankSide = Math.sin(nowSec * 0.7 + a.id.length) >= 0 ? 1 : -1;
            moveTarget = new THREE.Vector3(playerPos.x + perpX * flankSide * 5.5, playerPos.y, playerPos.z + perpZ * flankSide * 5.5);
            moveSpeed = a.archetype.runSpeed * 0.88;
            baseClip = 'run';
          } else if (distToPlayer < 6.0) {
            const away = _dir.subVectors(a.position, playerPos).setY(0).normalize();
            moveTarget = a.position.clone().addScaledVector(away, 4.5);
            moveSpeed = a.archetype.walkSpeed * 1.1;
            baseClip = 'walk';
          } else {
            // Smart lateral tactical strafing & intermittent crouching while exchanging fire!
            const perpX = -_toPlayer.z / Math.max(0.01, distToPlayer);
            const perpZ = _toPlayer.x / Math.max(0.01, distToPlayer);
            const phase = Math.floor(nowSec * 0.48 + a.id.length) % 3;
            if (phase === 2 && !a.archetype.isBoss) {
              isCrouching = true;
              baseClip = 'idle';
            } else {
              const sDir = phase === 0 ? a.detourSign : -a.detourSign;
              moveTarget = new THREE.Vector3(a.position.x + perpX * sDir * 3.8, a.position.y, a.position.z + perpZ * sDir * 3.8);
              moveSpeed = a.archetype.walkSpeed * 0.95;
              baseClip = 'walk';
            }
          }

          a.fireCooldown -= delta;
          if (a.fireCooldown <= 0) {
            a.fireCooldown = a.archetype.isBoss
              ? 0.36 + Math.random() * 0.32
              : a.archetype.weaponId === 'eq_pm9'
              ? 0.65 + Math.random() * 0.45
              : 0.48 + Math.random() * 0.55;
            a.anim.triggerOneShot('fire_equipment');
            a.muzzleFlashTimer = 0.055;
            a.muzzleFlash.visible = true;

            const origin = new THREE.Vector3(a.position.x, a.position.y + 1.48, a.position.z);
            const aimEnd = new THREE.Vector3(
              playerPos.x + (Math.random() - 0.5) * a.archetype.accuracySpread * distToPlayer,
              playerPos.y + playerEyeY + (Math.random() - 0.5) * a.archetype.accuracySpread * distToPlayer,
              playerPos.z + (Math.random() - 0.5) * a.archetype.accuracySpread * distToPlayer
            );
            const crouchDodge = isPlayerCrouching ? 0.78 : 1.0;
            const hitChance = Math.max(0.16, (0.7 - distToPlayer * 0.013) * crouchDodge);
            const hitPlayer = Math.random() < hitChance;
            shotsFired.push({
              origin,
              target: aimEnd,
              damageToPlayer: hitPlayer ? a.archetype.burstDamage : 0,
              hitPlayer,
            });
          }
        } else {
          if (a.position.distanceTo(a.alertPos) > 1.8) {
            moveTarget = a.alertPos;
            moveSpeed = a.archetype.runSpeed * 0.85;
            baseClip = 'run';
          } else {
            a.state = 'searching';
            a.stateTimer = 5.5;
          }
          if (nowSec - a.spottedPlayerAt > 7.5) {
            a.state = 'searching';
            a.stateTimer = 5.5;
          }
        }
      } else if (a.state === 'return_routine') {
        if (a.position.distanceTo(a.homePos) < 1.2) {
          a.state = a.patrolPoints.length > 1 ? 'patrol' : 'routine';
          a.stateTimer = 3.0;
        } else {
          moveTarget = a.homePos;
          moveSpeed = a.archetype.walkSpeed;
          baseClip = 'walk';
        }
      }

      if (moveTarget && moveSpeed > 0) {
        this.moveAgentToward(a, moveTarget, moveSpeed, delta);
      } else {
        a.velocity.set(0, 0, 0);
      }

      a.built.rig.root.position.copy(a.position);
      a.built.rig.root.rotation.y = a.yaw;

      const isMoving = a.velocity.lengthSq() > 0.1;
      a.anim.update(a.built.rig, delta, {
        clip: baseClip,
        speed: a.velocity.length(),
        isMoving,
        isSprinting: baseClip === 'run',
        isCrouching,
        isGrounded: true,
        equipMode: a.archetype.weaponId === 'eq_pm9' ? 'one_hand' : 'two_hand',
        aiming: isAiming,
      });
    }

    let detectionAngleRad = 0;
    if (maxAwarenessAgent) {
      const dx = maxAwarenessAgent.position.x - playerPos.x;
      const dz = maxAwarenessAgent.position.z - playerPos.z;
      const worldAngle = Math.atan2(-dx, -dz);
      detectionAngleRad = worldAngle - playerYaw;
    }

    return {
      shotsFired,
      activeCombatCount,
      aliveCount,
      downedIdsThisFrame,
      maxAwareness,
      isSpotted: activeCombatCount > 0,
      detectionAngleRad,
      activeBoss,
    };
  }

  public dispose(): void {
    this.clearAll();
    this.group.removeFromParent();
    this.hitboxGeoBody.dispose();
    this.hitboxGeoHead.dispose();
    this.hitboxMat.dispose();
    this.flashGeo.dispose();
    this.flashMat.dispose();
  }
}
