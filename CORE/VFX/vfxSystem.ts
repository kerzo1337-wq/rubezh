import * as THREE from 'three';
import type { GraphicsSettings } from '../CONFIG/settingsConfig';

interface ParticleItem {
  active: boolean;
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  age: number;
  life: number;
  scale: number;
  gravity: number;
}

interface TracerItem {
  line: THREE.Line;
  mat: THREE.LineBasicMaterial;
  age: number;
  life: number;
  active: boolean;
}

const _dummy = new THREE.Object3D();
const _tmpDir = new THREE.Vector3();

/**
 * Ultra-lightweight direct-rendered VFX system (ZERO EffectComposer, ZERO UnrealBloomPass, ZERO SSAO).
 * Delivers punchy, juicy, super-cheap instanced combat feedback:
 *  - Crimson blood burst droplets on flesh/enemy hits (darker spray on headshot).
 *  - Bright metallic ricochet sparks bouncing with velocity on metal/container/prop hits.
 *  - Concrete/dust puffs on wall & ground hits.
 *  - Spinning brass shell casings ejecting from the receiver.
 *  - Crisp tracer streaks from weapon muzzle to impact point.
 */
export class VfxAndPostSystem {
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;

  private dustBurstMesh: THREE.InstancedMesh;
  private dustBursts: ParticleItem[] = [];

  private bloodMesh: THREE.InstancedMesh;
  private bloodDrops: ParticleItem[] = [];

  private sparkMesh: THREE.InstancedMesh;
  private sparks: ParticleItem[] = [];

  private shellMesh: THREE.InstancedMesh;
  private shells: ParticleItem[] = [];

  private tracers: TracerItem[] = [];

  private muzzleLight: THREE.PointLight;
  private muzzleFlashTimer = 0;

  constructor(
    renderer: THREE.WebGLRenderer,
    scene: THREE.Scene,
    camera: THREE.PerspectiveCamera,
    _isSoftwareGl: boolean
  ) {
    this.renderer = renderer;
    this.scene = scene;
    this.camera = camera;

    // 1. Concrete / dust puff pool (cheap flat matte low-poly cubes, instanced)
    const dustGeo = new THREE.BoxGeometry(0.055, 0.055, 0.055);
    const dustMat = new THREE.MeshBasicMaterial({ color: 0xcfc7b8, transparent: true, opacity: 0.72 });
    this.dustBurstMesh = new THREE.InstancedMesh(dustGeo, dustMat, 48);
    this.dustBurstMesh.frustumCulled = false;
    this.dustBurstMesh.name = 'VFX_DUST_POOL';
    this.initPool(this.dustBurstMesh, this.dustBursts, 48, 0.45);
    scene.add(this.dustBurstMesh);

    // 2. Juicy crimson blood burst pool (high-contrast matte unlit droplets)
    const bloodGeo = new THREE.BoxGeometry(0.048, 0.048, 0.048);
    const bloodMat = new THREE.MeshBasicMaterial({ color: 0xb81a1a });
    this.bloodMesh = new THREE.InstancedMesh(bloodGeo, bloodMat, 56);
    this.bloodMesh.frustumCulled = false;
    this.bloodMesh.name = 'VFX_BLOOD_POOL';
    this.initPool(this.bloodMesh, this.bloodDrops, 56, 0.42);
    scene.add(this.bloodMesh);

    // 3. Hot metallic ricochet spark pool (thin stretched additive shards)
    const sparkGeo = new THREE.BoxGeometry(0.018, 0.018, 0.14);
    const sparkMat = new THREE.MeshBasicMaterial({ color: 0xffd26a });
    this.sparkMesh = new THREE.InstancedMesh(sparkGeo, sparkMat, 48);
    this.sparkMesh.frustumCulled = false;
    this.sparkMesh.name = 'VFX_SPARK_POOL';
    this.initPool(this.sparkMesh, this.sparks, 48, 0.28);
    scene.add(this.sparkMesh);

    // 4. Spinning brass shell casing pool
    const shellGeo = new THREE.BoxGeometry(0.01, 0.01, 0.03);
    const shellMat = new THREE.MeshBasicMaterial({ color: 0xe3b85d });
    this.shellMesh = new THREE.InstancedMesh(shellGeo, shellMat, 24);
    this.shellMesh.frustumCulled = false;
    this.shellMesh.name = 'VFX_SHELL_CASINGS';
    this.initPool(this.shellMesh, this.shells, 24, 0.9);
    scene.add(this.shellMesh);

    // 5. Crisp bullet tracer pool (8 pooled lines, zero per-shot allocation)
    for (let i = 0; i < 8; i++) {
      const geo = new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(),
        new THREE.Vector3(0, 0, -1),
      ]);
      const mat = new THREE.LineBasicMaterial({
        color: 0xffdf99,
        transparent: true,
        opacity: 0,
      });
      const line = new THREE.Line(geo, mat);
      line.frustumCulled = false;
      line.visible = false;
      scene.add(line);
      this.tracers.push({ line, mat, age: 0, life: 0.075, active: false });
    }

    // Cheap non-shadow muzzle illumination flash
    this.muzzleLight = new THREE.PointLight(0xffb85e, 0, 9, 2.0);
    this.muzzleLight.castShadow = false;
    scene.add(this.muzzleLight);
  }

  private initPool(mesh: THREE.InstancedMesh, arr: ParticleItem[], count: number, life: number): void {
    for (let i = 0; i < count; i++) {
      arr.push({
        active: false,
        pos: new THREE.Vector3(0, -120, 0),
        vel: new THREE.Vector3(),
        age: 0,
        life,
        scale: 0,
        gravity: 9.8,
      });
      _dummy.position.set(0, -120, 0);
      _dummy.scale.setScalar(0);
      _dummy.updateMatrix();
      mesh.setMatrixAt(i, _dummy.matrix);
    }
  }

  public applySettings(gfx: GraphicsSettings): void {
    const showFx = gfx.effectsQuality !== 'low';
    this.dustBurstMesh.visible = true;
    this.bloodMesh.visible = true;
    this.sparkMesh.visible = true;
    this.shellMesh.visible = showFx;
  }

  public spawnMuzzleFlash(worldPos: THREE.Vector3): void {
    this.muzzleLight.position.copy(worldPos);
    this.muzzleLight.intensity = 5.5;
    this.muzzleFlashTimer = 0.04;
  }

  public spawnTracer(start: THREE.Vector3, end: THREE.Vector3, colorHex = 0xffe099): void {
    for (let i = 0; i < this.tracers.length; i++) {
      const tr = this.tracers[i];
      if (!tr.active) {
        tr.active = true;
        tr.age = 0;
        tr.life = 0.07;
        tr.mat.color.setHex(colorHex);
        tr.mat.opacity = 0.9;
        const pos = tr.line.geometry.getAttribute('position') as THREE.BufferAttribute;
        pos.setXYZ(0, start.x, start.y, start.z);
        pos.setXYZ(1, end.x, end.y, end.z);
        pos.needsUpdate = true;
        tr.line.visible = true;
        break;
      }
    }
  }

  public spawnShellCasing(worldPos: THREE.Vector3, rightDir: THREE.Vector3): void {
    if (!this.shellMesh.visible) return;
    for (let i = 0; i < this.shells.length; i++) {
      const s = this.shells[i];
      if (!s.active) {
        s.active = true;
        s.pos.copy(worldPos);
        s.vel.copy(rightDir).multiplyScalar(2.1 + Math.random() * 0.8);
        s.vel.y += 1.4 + Math.random() * 0.55;
        s.age = 0;
        s.life = 0.85;
        s.scale = 1.0;
        s.gravity = 11.0;
        break;
      }
    }
  }

  /** Juicy blood splatter burst when hitting an enemy (heavier crimson burst on headshot) */
  public spawnBloodBurst(worldPos: THREE.Vector3, isHeadshot = false): void {
    const count = isHeadshot ? 14 : 9;
    let spawned = 0;
    for (let i = 0; i < this.bloodDrops.length && spawned < count; i++) {
      const p = this.bloodDrops[i];
      if (!p.active) {
        p.active = true;
        p.pos.copy(worldPos);
        const speed = isHeadshot ? 4.4 : 3.1;
        p.vel.set(
          (Math.random() - 0.5) * speed * 1.4,
          Math.random() * speed * 0.9 + 0.4,
          (Math.random() - 0.5) * speed * 1.4
        );
        p.age = 0;
        p.life = isHeadshot ? 0.48 : 0.36;
        p.scale = (isHeadshot ? 1.25 : 0.95) * (0.65 + Math.random() * 0.75);
        p.gravity = 12.0;
        spawned += 1;
      }
    }
  }

  /** Bright metallic ricochet spark burst bouncing off surface normal */
  public spawnMetalSparks(worldPos: THREE.Vector3, normal?: THREE.Vector3, count = 9): void {
    let spawned = 0;
    for (let i = 0; i < this.sparks.length && spawned < count; i++) {
      const p = this.sparks[i];
      if (!p.active) {
        p.active = true;
        p.pos.copy(worldPos);
        const nx = normal ? normal.x : 0;
        const ny = normal ? normal.y : 1;
        const nz = normal ? normal.z : 0;
        p.vel.set(
          nx * 2.8 + (Math.random() - 0.5) * 4.5,
          Math.abs(ny) * 2.4 + Math.random() * 2.8,
          nz * 2.8 + (Math.random() - 0.5) * 4.5
        );
        p.age = 0;
        p.life = 0.22 + Math.random() * 0.14;
        p.scale = 0.8 + Math.random() * 0.8;
        p.gravity = 13.5;
        spawned += 1;
      }
    }
  }

  /** Lightweight concrete/stone puff on wall & ground hits */
  public spawnImpact(worldPos: THREE.Vector3, count = 5): void {
    let spawned = 0;
    for (let i = 0; i < this.dustBursts.length && spawned < count; i++) {
      const p = this.dustBursts[i];
      if (!p.active) {
        p.active = true;
        p.pos.copy(worldPos);
        p.vel.set(
          (Math.random() - 0.5) * 2.6,
          Math.random() * 2.1 + 0.5,
          (Math.random() - 0.5) * 2.6
        );
        p.age = 0;
        p.life = 0.34 + Math.random() * 0.2;
        p.scale = 0.8 + Math.random() * 0.9;
        p.gravity = 6.2;
        spawned += 1;
      }
    }
  }

  public update(dt: number, _cameraPos: THREE.Vector3, _windLevel: number): void {
    if (this.muzzleFlashTimer > 0) {
      this.muzzleFlashTimer -= dt;
      if (this.muzzleFlashTimer <= 0) {
        this.muzzleLight.intensity = 0;
      }
    }

    this.stepPool(this.dustBurstMesh, this.dustBursts, dt, false, false);
    this.stepPool(this.bloodMesh, this.bloodDrops, dt, false, false);
    this.stepPool(this.sparkMesh, this.sparks, dt, true, false);
    this.stepPool(this.shellMesh, this.shells, dt, false, true);

    for (let i = 0; i < this.tracers.length; i++) {
      const tr = this.tracers[i];
      if (!tr.active) continue;
      tr.age += dt;
      if (tr.age >= tr.life) {
        tr.active = false;
        tr.line.visible = false;
      } else {
        tr.mat.opacity = 1 - tr.age / tr.life;
      }
    }
  }

  private stepPool(
    mesh: THREE.InstancedMesh,
    arr: ParticleItem[],
    dt: number,
    orientVelocity: boolean,
    spin: boolean
  ): void {
    if (!mesh.visible) return;
    let dirty = false;
    for (let i = 0; i < arr.length; i++) {
      const p = arr[i];
      if (!p.active) continue;
      dirty = true;
      p.age += dt;
      if (p.age >= p.life) {
        p.active = false;
        _dummy.position.set(0, -120, 0);
        _dummy.scale.setScalar(0);
        _dummy.rotation.set(0, 0, 0);
      } else {
        p.vel.y -= p.gravity * dt;
        p.pos.addScaledVector(p.vel, dt);
        if (p.pos.y < 0.04) {
          p.pos.y = 0.04;
          p.vel.y *= -0.32;
          p.vel.x *= 0.65;
          p.vel.z *= 0.65;
        }
        const s = p.scale * (1 - p.age / p.life * 0.72);
        _dummy.position.copy(p.pos);
        if (orientVelocity) {
          _tmpDir.copy(p.pos).add(p.vel);
          _dummy.lookAt(_tmpDir);
        } else if (spin) {
          _dummy.rotation.set(p.age * 19, p.age * 13, p.age * 16);
        } else {
          _dummy.rotation.set(p.age * 6, p.age * 5, 0);
        }
        _dummy.scale.setScalar(Math.max(0.01, s));
      }
      _dummy.updateMatrix();
      mesh.setMatrixAt(i, _dummy.matrix);
    }
    if (dirty) mesh.instanceMatrix.needsUpdate = true;
  }

  public resize(_width: number, _height: number): void {
    // Direct rendering resizes automatically with renderer.setSize
  }

  public render(): void {
    // Pure, fast, crisp direct WebGL2 render — zero post-processing or bloom passes!
    this.renderer.render(this.scene, this.camera);
  }

  public dispose(): void {
    [this.dustBurstMesh, this.bloodMesh, this.sparkMesh, this.shellMesh].forEach((m) => {
      m.geometry.dispose();
      (m.material as THREE.Material).dispose();
      m.removeFromParent();
    });
    this.tracers.forEach((tr) => {
      tr.line.geometry.dispose();
      tr.mat.dispose();
      tr.line.removeFromParent();
    });
    this.muzzleLight.removeFromParent();
  }
}
