export interface InputBindings {
  forward: string;
  backward: string;
  left: string;
  right: string;
  sprint: string;
  crouch: string;
  jump: string;
  interact: string;
  inspect: string;
  reloadCycle: string;
}

export interface InputSettings {
  mouseSensitivity: number;
  touchSensitivity: number;
  invertY: boolean;
  autoSprint: boolean;
  bindings: InputBindings;
}

export const DEFAULT_INPUT_SETTINGS: InputSettings = {
  mouseSensitivity: 0.0024,
  touchSensitivity: 0.0045,
  invertY: false,
  autoSprint: true,
  bindings: {
    forward: 'KeyW',
    backward: 'KeyS',
    left: 'KeyA',
    right: 'KeyD',
    sprint: 'ShiftLeft',
    crouch: 'KeyC',
    jump: 'Space',
    interact: 'KeyE',
    inspect: 'KeyF',
    reloadCycle: 'KeyR',
  },
};

export interface InputActions {
  onInteract?: () => void;
  onInspect?: () => void;
  onReloadCycle?: () => void;
  onFireModeToggle?: () => void;
  onDistract?: () => void;
  onSelectSlot?: (index: number) => void;
  onFirePressed?: (held: boolean) => void;
  onAimChange?: (aiming: boolean) => void;
  onPause?: () => void;
  onPointerLockChange?: (locked: boolean) => void;
}

export class UnifiedInputManager {
  private domElement: HTMLElement;
  private keys = new Set<string>();
  private lookDeltaX = 0;
  private lookDeltaY = 0;
  private jumpQueued = false;
  private draggingLook = false;
  private lastPointerX = 0;
  private lastPointerY = 0;
  private firingHeld = false;
  private aimingHeld = false;

  private touchMoveX = 0;
  private touchMoveZ = 0;
  private touchSprint = false;
  private crouchToggled = false;
  private enabled = false;

  public settings: InputSettings = structuredClone(DEFAULT_INPUT_SETTINGS);
  public actions: InputActions = {};

  private onKeyDownBound: (e: KeyboardEvent) => void;
  private onKeyUpBound: (e: KeyboardEvent) => void;
  private onPointerDownBound: (e: PointerEvent) => void;
  private onPointerMoveBound: (e: PointerEvent) => void;
  private onPointerUpBound: (e: PointerEvent) => void;
  private onContextMenuBound: (e: MouseEvent) => void;
  private onPointerLockChangeBound: () => void;

  constructor(domElement: HTMLElement, actions: InputActions = {}) {
    this.domElement = domElement;
    this.actions = actions;

    this.onKeyDownBound = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (!this.enabled) return;

      const wasDown = this.keys.has(e.code);
      this.keys.add(e.code);

      if (!wasDown) {
        const b = this.settings.bindings;
        if (e.code === b.jump) this.jumpQueued = true;
        else if (e.code === b.crouch) this.crouchToggled = !this.crouchToggled;
        else if (e.code === b.interact) this.actions.onInteract?.();
        else if (e.code === b.inspect) this.actions.onInspect?.();
        else if (e.code === b.reloadCycle) this.actions.onReloadCycle?.();
        else if (e.code === 'KeyB') this.actions.onFireModeToggle?.();
        else if (e.code === 'KeyG') this.actions.onDistract?.();
        else if (e.code === 'Digit1') this.actions.onSelectSlot?.(0);
        else if (e.code === 'Digit2') this.actions.onSelectSlot?.(1);
        else if (e.code === 'Digit3') this.actions.onSelectSlot?.(2);
        else if (e.code === 'Digit4') this.actions.onSelectSlot?.(3);
        else if (e.code === 'Digit5') this.actions.onSelectSlot?.(4);
        else if (e.code === 'Digit6') this.actions.onSelectSlot?.(5);
      }
    };

    this.onKeyUpBound = (e: KeyboardEvent) => {
      this.keys.delete(e.code);
    };

    this.onPointerDownBound = (e: PointerEvent) => {
      if (!this.enabled || e.pointerType === 'touch') return;
      if (e.button === 0) {
        if (document.pointerLockElement === this.domElement) {
          this.firingHeld = true;
          this.actions.onFirePressed?.(true);
        } else {
          this.draggingLook = true;
          this.lastPointerX = e.clientX;
          this.lastPointerY = e.clientY;
          if (this.domElement.requestPointerLock) {
            try {
              const p = this.domElement.requestPointerLock() as unknown as Promise<void> | undefined;
              if (p && typeof p.catch === 'function') p.catch(() => {});
            } catch {
              // Embedded preview drag-look fallback
            }
          }
          // Also allow quick single tap fire if pointer lock isn't active yet
          this.firingHeld = true;
          this.actions.onFirePressed?.(true);
        }
      } else if (e.button === 2) {
        this.aimingHeld = !this.aimingHeld;
        this.actions.onAimChange?.(this.aimingHeld);
      }
    };

    this.onPointerMoveBound = (e: PointerEvent) => {
      if (!this.enabled || e.pointerType === 'touch') return;
      if (document.pointerLockElement === this.domElement) {
        this.lookDeltaX += e.movementX * this.settings.mouseSensitivity;
        this.lookDeltaY += e.movementY * this.settings.mouseSensitivity * (this.settings.invertY ? -1 : 1);
      } else if (this.draggingLook) {
        const dx = e.clientX - this.lastPointerX;
        const dy = e.clientY - this.lastPointerY;
        this.lastPointerX = e.clientX;
        this.lastPointerY = e.clientY;
        this.lookDeltaX += dx * this.settings.mouseSensitivity * 1.25;
        this.lookDeltaY += dy * this.settings.mouseSensitivity * 1.25 * (this.settings.invertY ? -1 : 1);
      }
    };

    this.onPointerUpBound = (e: PointerEvent) => {
      if (e.button === 0) {
        this.draggingLook = false;
        if (this.firingHeld) {
          this.firingHeld = false;
          this.actions.onFirePressed?.(false);
        }
      }
    };

    this.onContextMenuBound = (e: MouseEvent) => {
      if (this.enabled) e.preventDefault();
    };

    this.onPointerLockChangeBound = () => {
      this.actions.onPointerLockChange?.(document.pointerLockElement === this.domElement);
    };

    window.addEventListener('keydown', this.onKeyDownBound);
    window.addEventListener('keyup', this.onKeyUpBound);
    domElement.addEventListener('pointerdown', this.onPointerDownBound);
    domElement.addEventListener('contextmenu', this.onContextMenuBound);
    window.addEventListener('pointermove', this.onPointerMoveBound);
    window.addEventListener('pointerup', this.onPointerUpBound);
    document.addEventListener('pointerlockchange', this.onPointerLockChangeBound);
  }

  public setEnabled(active: boolean): void {
    this.enabled = active;
    if (!active) {
      this.keys.clear();
      this.draggingLook = false;
      this.firingHeld = false;
      this.aimingHeld = false;
      this.touchMoveX = 0;
      this.touchMoveZ = 0;
      this.touchSprint = false;
      if (document.pointerLockElement === this.domElement && document.exitPointerLock) {
        document.exitPointerLock();
      }
    }
  }

  public setTouchMove(x: number, z: number): void {
    this.touchMoveX = Math.max(-1, Math.min(1, x));
    this.touchMoveZ = Math.max(-1, Math.min(1, z));
    this.touchSprint = this.settings.autoSprint && Math.hypot(x, z) > 0.86 && z > 0.45;
  }

  public addTouchLookDelta(dx: number, dy: number): void {
    if (!this.enabled) return;
    this.lookDeltaX += dx * this.settings.touchSensitivity;
    this.lookDeltaY += dy * this.settings.touchSensitivity * (this.settings.invertY ? -1 : 1);
  }

  public triggerTouchJump(): void {
    this.jumpQueued = true;
  }

  public toggleTouchCrouch(): boolean {
    this.crouchToggled = !this.crouchToggled;
    return this.crouchToggled;
  }

  public setFiringHeld(held: boolean): void {
    this.firingHeld = held;
    this.actions.onFirePressed?.(held);
  }

  public isFiringHeld(): boolean {
    return this.firingHeld;
  }

  public consumeFrameInput(): {
    moveX: number;
    moveZ: number;
    sprint: boolean;
    crouch: boolean;
    jumpPressed: boolean;
    lookDeltaX: number;
    lookDeltaY: number;
  } {
    const b = this.settings.bindings;
    const kbZ = (this.keys.has(b.forward) || this.keys.has('ArrowUp') ? 1 : 0) - (this.keys.has(b.backward) || this.keys.has('ArrowDown') ? 1 : 0);
    const kbX = (this.keys.has(b.right) || this.keys.has('ArrowRight') ? 1 : 0) - (this.keys.has(b.left) || this.keys.has('ArrowLeft') ? 1 : 0);

    const moveX = Math.abs(this.touchMoveX) > 0.05 ? this.touchMoveX : kbX;
    const moveZ = Math.abs(this.touchMoveZ) > 0.05 ? this.touchMoveZ : kbZ;

    const sprint = this.keys.has(b.sprint) || this.keys.has('ShiftRight') || this.touchSprint;
    const crouch = this.keys.has('ControlLeft') || this.crouchToggled;

    const jumpPressed = this.jumpQueued;
    this.jumpQueued = false;

    const lx = this.lookDeltaX;
    const ly = this.lookDeltaY;
    this.lookDeltaX = 0;
    this.lookDeltaY = 0;

    return { moveX, moveZ, sprint, crouch, jumpPressed, lookDeltaX: lx, lookDeltaY: ly };
  }

  public dispose(): void {
    window.removeEventListener('keydown', this.onKeyDownBound);
    window.removeEventListener('keyup', this.onKeyUpBound);
    this.domElement.removeEventListener('pointerdown', this.onPointerDownBound);
    this.domElement.removeEventListener('contextmenu', this.onContextMenuBound);
    window.removeEventListener('pointermove', this.onPointerMoveBound);
    window.removeEventListener('pointerup', this.onPointerUpBound);
    document.removeEventListener('pointerlockchange', this.onPointerLockChangeBound);
  }
}
