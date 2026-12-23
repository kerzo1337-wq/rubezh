import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import {
  CAMERA_PRESETS,
  DISTRICT_BOUNDS,
  WALK_COLLIDERS,
  type CameraPresetId,
} from '../../ENVIRONMENTS/PROMZONA/CONFIG/districtLayout';
import { DEFAULT_RENDER_CONFIG } from '../CONFIG/renderConfig';

export type CameraMode = 'orbit' | 'walk';

const _forward = new THREE.Vector3();
const _right = new THREE.Vector3();
const _move = new THREE.Vector3();
const _up = new THREE.Vector3(0, 1, 0);
const _targetPos = new THREE.Vector3();
const _targetLook = new THREE.Vector3();

export class CameraController {
  private camera: THREE.PerspectiveCamera;
  private domElement: HTMLElement;
  private controls: OrbitControls;
  private mode: CameraMode = 'orbit';
  private isSoftwareGl: boolean;

  // Smooth preset transition state
  private transitioning = false;
  private transitionFov = DEFAULT_RENDER_CONFIG.fov;

  // First-person walk state
  private keys = new Set<string>();
  private yaw = 0;
  private pitch = 0;
  private draggingLook = false;
  private lastPointerX = 0;
  private lastPointerY = 0;

  private onPointerDownBound: (e: PointerEvent) => void;
  private onPointerMoveBound: (e: PointerEvent) => void;
  private onPointerUpBound: () => void;
  private onKeyDownBound: (e: KeyboardEvent) => void;
  private onKeyUpBound: (e: KeyboardEvent) => void;
  private onControlsStartBound: () => void;

  constructor(camera: THREE.PerspectiveCamera, domElement: HTMLElement, isSoftwareGl: boolean) {
    this.camera = camera;
    this.domElement = domElement;
    this.isSoftwareGl = isSoftwareGl;

    this.controls = new OrbitControls(camera, domElement);
    this.controls.enableDamping = !isSoftwareGl;
    this.controls.dampingFactor = 0.08;
    this.controls.maxPolarAngle = Math.PI * 0.492; // Stay above ground
    this.controls.minDistance = 1.6;
    this.controls.maxDistance = 380;
    this.controls.panSpeed = 0.95;
    this.controls.target.set(-3.5, 4.2, -10.0);

    // Jump straight to Main Gate establishing view on initial load
    const initial = CAMERA_PRESETS[0];
    this.camera.position.set(...initial.position);
    this.controls.target.set(...initial.target);
    if (initial.fov) {
      this.camera.fov = initial.fov;
      this.camera.updateProjectionMatrix();
    }
    this.controls.update();

    this.onControlsStartBound = () => {
      this.transitioning = false;
    };
    this.controls.addEventListener('start', this.onControlsStartBound);

    this.onKeyDownBound = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      this.keys.add(e.code);
    };
    this.onKeyUpBound = (e: KeyboardEvent) => {
      this.keys.delete(e.code);
    };

    this.onPointerDownBound = (e: PointerEvent) => {
      if (this.mode !== 'walk') return;
      if (e.button !== 0) return;
      this.draggingLook = true;
      this.lastPointerX = e.clientX;
      this.lastPointerY = e.clientY;
      this.transitioning = false;
    };

    this.onPointerMoveBound = (e: PointerEvent) => {
      if (this.mode !== 'walk' || !this.draggingLook) return;
      const dx = e.clientX - this.lastPointerX;
      const dy = e.clientY - this.lastPointerY;
      this.lastPointerX = e.clientX;
      this.lastPointerY = e.clientY;
      const sens = 0.0032;
      this.yaw -= dx * sens;
      this.pitch = THREE.MathUtils.clamp(this.pitch - dy * sens, -1.18, 1.18);
      this.applyWalkOrientation();
    };

    this.onPointerUpBound = () => {
      this.draggingLook = false;
    };

    window.addEventListener('keydown', this.onKeyDownBound);
    window.addEventListener('keyup', this.onKeyUpBound);
    domElement.addEventListener('pointerdown', this.onPointerDownBound);
    window.addEventListener('pointermove', this.onPointerMoveBound);
    window.addEventListener('pointerup', this.onPointerUpBound);
  }

  private applyWalkOrientation(): void {
    const euler = new THREE.Euler(this.pitch, this.yaw, 0, 'YXZ');
    this.camera.quaternion.setFromEuler(euler);
  }

  private syncYawPitchFromCamera(): void {
    const euler = new THREE.Euler().setFromQuaternion(this.camera.quaternion, 'YXZ');
    this.yaw = euler.y;
    this.pitch = THREE.MathUtils.clamp(euler.x, -1.18, 1.18);
  }

  public setMode(mode: CameraMode): void {
    if (this.mode === mode) return;
    this.mode = mode;
    this.transitioning = false;

    if (mode === 'walk') {
      this.controls.enabled = false;
      // Place smoothly at eye level if camera was airborne
      if (this.camera.position.y > 4.0) {
        this.camera.position.set(2.2, DEFAULT_RENDER_CONFIG.eyeHeight, 22.0);
        this.camera.lookAt(-4.0, DEFAULT_RENDER_CONFIG.eyeHeight + 0.35, -12.0);
      } else {
        this.camera.position.y = DEFAULT_RENDER_CONFIG.eyeHeight;
      }
      this.syncYawPitchFromCamera();
    } else {
      this.draggingLook = false;
      this.controls.enabled = true;
      this.camera.getWorldDirection(_forward);
      this.controls.target.copy(this.camera.position).addScaledVector(_forward, 14);
      this.controls.target.y = Math.max(1.2, this.controls.target.y);
      this.controls.update();
    }
  }

  public getMode(): CameraMode {
    return this.mode;
  }

  public goToPreset(id: CameraPresetId, instant = false): void {
    const preset = CAMERA_PRESETS.find((p) => p.id === id);
    if (!preset) return;

    _targetPos.set(...preset.position);
    _targetLook.set(...preset.target);
    this.transitionFov = preset.fov ?? DEFAULT_RENDER_CONFIG.fov;

    if (this.mode === 'walk' && id === 'elevated_overview') {
      this.setMode('orbit');
    }

    if (instant || this.isSoftwareGl) {
      this.camera.position.copy(_targetPos);
      this.controls.target.copy(_targetLook);
      this.camera.fov = this.transitionFov;
      this.camera.updateProjectionMatrix();
      if (this.mode === 'orbit') {
        this.controls.update();
      } else {
        this.camera.lookAt(_targetLook);
        this.syncYawPitchFromCamera();
      }
      this.transitioning = false;
    } else {
      this.transitioning = true;
    }
  }

  private isBlocked(x: number, z: number): boolean {
    const pad = 0.65;
    if (
      x < -DISTRICT_BOUNDS.playableHalfX + pad ||
      x > DISTRICT_BOUNDS.playableHalfX - pad ||
      z < DISTRICT_BOUNDS.playableMinZ + pad ||
      z > DISTRICT_BOUNDS.playableMaxZ - pad
    ) {
      return true;
    }
    for (let i = 0; i < WALK_COLLIDERS.length; i++) {
      const c = WALK_COLLIDERS[i];
      if (x > c.minX - pad && x < c.maxX + pad && z > c.minZ - pad && z < c.maxZ + pad) {
        return true;
      }
    }
    return false;
  }

  public update(dt: number): void {
    const delta = Math.min(dt, 0.05);

    if (this.transitioning) {
      const lambda = 4.6;
      this.camera.position.x = THREE.MathUtils.damp(this.camera.position.x, _targetPos.x, lambda, delta);
      this.camera.position.y = THREE.MathUtils.damp(this.camera.position.y, _targetPos.y, lambda, delta);
      this.camera.position.z = THREE.MathUtils.damp(this.camera.position.z, _targetPos.z, lambda, delta);

      this.controls.target.x = THREE.MathUtils.damp(this.controls.target.x, _targetLook.x, lambda, delta);
      this.controls.target.y = THREE.MathUtils.damp(this.controls.target.y, _targetLook.y, lambda, delta);
      this.controls.target.z = THREE.MathUtils.damp(this.controls.target.z, _targetLook.z, lambda, delta);

      this.camera.fov = THREE.MathUtils.damp(this.camera.fov, this.transitionFov, lambda, delta);
      this.camera.updateProjectionMatrix();

      if (this.mode === 'walk') {
        this.camera.lookAt(this.controls.target);
        this.syncYawPitchFromCamera();
      } else {
        this.controls.update();
      }

      if (
        this.camera.position.distanceToSquared(_targetPos) < 0.015 &&
        this.controls.target.distanceToSquared(_targetLook) < 0.015
      ) {
        this.transitioning = false;
      }
      return;
    }

    if (this.mode === 'walk') {
      _forward.set(0, 0, -1).applyQuaternion(this.camera.quaternion);
      _forward.y = 0;
      if (_forward.lengthSq() > 0.0001) _forward.normalize();
      _right.crossVectors(_forward, _up).normalize();

      _move.set(0, 0, 0);
      if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) _move.add(_forward);
      if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) _move.sub(_forward);
      if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) _move.add(_right);
      if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) _move.sub(_right);

      if (_move.lengthSq() > 0) {
        _move.normalize();
        const speed = this.keys.has('ShiftLeft') || this.keys.has('ShiftRight')
          ? DEFAULT_RENDER_CONFIG.sprintSpeed
          : DEFAULT_RENDER_CONFIG.walkSpeed;
        const step = speed * delta;
        const nextX = this.camera.position.x + _move.x * step;
        const nextZ = this.camera.position.z + _move.z * step;
        if (!this.isBlocked(nextX, this.camera.position.z)) {
          this.camera.position.x = nextX;
        }
        if (!this.isBlocked(this.camera.position.x, nextZ)) {
          this.camera.position.z = nextZ;
        }
      }

      // Smoothly clamp eye height
      const targetY = this.camera.position.x > 11.5 && this.camera.position.x < 34.0 && this.camera.position.z > -22 && this.camera.position.z < 5
        ? DEFAULT_RENDER_CONFIG.eyeHeight + 0.08
        : DEFAULT_RENDER_CONFIG.eyeHeight;
      this.camera.position.y = THREE.MathUtils.damp(this.camera.position.y, targetY, 8, delta);
    } else {
      this.controls.update();
      // Keep orbit camera comfortably above ground
      if (this.camera.position.y < 0.85) {
        this.camera.position.y = 0.85;
      }
    }
  }

  public getPosition(): [number, number, number] {
    return [
      Number(this.camera.position.x.toFixed(1)),
      Number(this.camera.position.y.toFixed(1)),
      Number(this.camera.position.z.toFixed(1)),
    ];
  }

  public dispose(): void {
    this.controls.removeEventListener('start', this.onControlsStartBound);
    this.controls.dispose();
    window.removeEventListener('keydown', this.onKeyDownBound);
    window.removeEventListener('keyup', this.onKeyUpBound);
    this.domElement.removeEventListener('pointerdown', this.onPointerDownBound);
    window.removeEventListener('pointermove', this.onPointerMoveBound);
    window.removeEventListener('pointerup', this.onPointerUpBound);
  }
}
