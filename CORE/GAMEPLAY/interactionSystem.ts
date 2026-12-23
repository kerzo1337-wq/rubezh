import * as THREE from 'three';
import type { InteractableConfig, StaticColliderBox } from '../MAP_LOADER/mapLoader';
import type { ActivePromptInfo } from './gameState';
import type { EquipmentId } from '../../EQUIPMENT/equipmentRegistry';

interface InteractableRuntime {
  cfg: InteractableConfig;
  root: THREE.Group;
  hingePivot?: THREE.Group;
  lidPivot?: THREE.Group;
  indicatorMat?: THREE.MeshStandardMaterial;
  hitProxy: THREE.Mesh;
  isOpen: boolean;
  animT: number;
}

export interface InteractionActionOutcome {
  kind: InteractableConfig['kind'];
  id: string;
  title: string;
  position: THREE.Vector3;
  opened?: boolean;
  toggledOn?: boolean;
  target?: string;
  equipmentId?: EquipmentId;
  logTitle?: string;
  logBody?: string;
  colliderBox?: StaticColliderBox | null;
}

const _raycaster = new THREE.Raycaster();
const _worldPos = new THREE.Vector3();
const _camDir = new THREE.Vector3();
const _toTarget = new THREE.Vector3();

export class InteractionSystem {
  public readonly group = new THREE.Group();
  private items: InteractableRuntime[] = [];
  private hitMeshes: THREE.Mesh[] = [];
  private ownedGeos: THREE.BufferGeometry[] = [];
  private ownedMats: THREE.Material[] = [];

  constructor(configs: InteractableConfig[]) {
    this.group.name = 'PROMZONA_INTERACTABLES';
    for (const cfg of configs) {
      this.createRuntimeItem(cfg);
    }
  }

  private trackGeo<T extends THREE.BufferGeometry>(g: T): T {
    this.ownedGeos.push(g);
    return g;
  }

  private trackMat<T extends THREE.Material>(m: T): T {
    this.ownedMats.push(m);
    return m;
  }

  private createRuntimeItem(cfg: InteractableConfig): void {
    const root = new THREE.Group();
    root.name = `INTERACT_${cfg.id}`;
    root.position.set(...cfg.position);
    this.group.add(root);

    const steelMat = this.trackMat(new THREE.MeshStandardMaterial({ color: 0x3b4248, roughness: 0.5, metalness: 0.72 }));
    const oliveMat = this.trackMat(new THREE.MeshStandardMaterial({ color: 0x4b5340, roughness: 0.74, metalness: 0.16 }));
    const brassMat = this.trackMat(new THREE.MeshStandardMaterial({ color: 0xc89b52, roughness: 0.36, metalness: 0.78 }));
    const proxyMat = this.trackMat(new THREE.MeshBasicMaterial({ visible: false }));

    let hingePivot: THREE.Group | undefined;
    let lidPivot: THREE.Group | undefined;
    let indicatorMat: THREE.MeshStandardMaterial | undefined;
    let hitProxy: THREE.Mesh;

    if (cfg.kind === 'door') {
      const [sx, sy, sz] = cfg.size ?? [1.1, 2.2, 0.14];
      const [hx, hy, hz] = cfg.hingeOffset ?? [-sx * 0.5, 0, 0];

      hingePivot = new THREE.Group();
      hingePivot.position.set(hx, hy, hz);
      root.add(hingePivot);

      const leaf = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(sx, sy, sz)), oliveMat);
      leaf.position.set(-hx, sy * 0.5, -hz);
      leaf.castShadow = true;
      leaf.receiveShadow = true;
      hingePivot.add(leaf);

      const handle = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(0.16, 0.05, sz + 0.09)), brassMat);
      handle.position.set(-hx + (sx > sz ? sx * 0.32 : 0), 1.05, -hz + (sz > sx ? sz * 0.32 : 0));
      hingePivot.add(handle);

      hitProxy = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(Math.max(0.8, sx + 0.25), sy, Math.max(0.8, sz + 0.25))), proxyMat);
      hitProxy.position.set(0, sy * 0.5, 0);
      root.add(hitProxy);
    } else if (cfg.kind === 'switch') {
      const box = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(0.28, 0.42, 0.14)), steelMat);
      box.castShadow = true;
      root.add(box);

      hingePivot = new THREE.Group();
      hingePivot.position.set(0.1, 0.02, 0.06);
      root.add(hingePivot);
      const lever = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(0.04, 0.16, 0.06)), brassMat);
      lever.position.set(0, 0.06, 0.02);
      hingePivot.add(lever);

      indicatorMat = this.trackMat(
        new THREE.MeshStandardMaterial({
          color: 0x99352b,
          emissive: 0xaa3020,
          emissiveIntensity: 0.9,
          roughness: 0.3,
        })
      );
      const led = new THREE.Mesh(this.trackGeo(new THREE.SphereGeometry(0.028, 8, 8)), indicatorMat);
      led.position.set(-0.07, 0.12, 0.075);
      root.add(led);

      hitProxy = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(0.65, 0.75, 0.65)), proxyMat);
      root.add(hitProxy);
    } else if (cfg.kind === 'terminal') {
      const consoleBody = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(0.58, 0.44, 0.38)), steelMat);
      consoleBody.position.set(0, 0.22, 0);
      consoleBody.castShadow = true;
      root.add(consoleBody);

      indicatorMat = this.trackMat(
        new THREE.MeshStandardMaterial({
          color: 0x162925,
          emissive: 0x4ba892,
          emissiveIntensity: 0.85,
          roughness: 0.25,
        })
      );
      const monitor = new THREE.Mesh(this.trackGeo(new THREE.PlaneGeometry(0.42, 0.26)), indicatorMat);
      monitor.position.set(0, 0.28, 0.195);
      root.add(monitor);

      hitProxy = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(0.85, 0.75, 0.75)), proxyMat);
      hitProxy.position.set(0, 0.25, 0);
      root.add(hitProxy);
    } else if (cfg.kind === 'document') {
      const clipboard = new THREE.Mesh(
        this.trackGeo(new THREE.BoxGeometry(0.32, 0.42, 0.04)),
        this.trackMat(new THREE.MeshStandardMaterial({ color: 0xdfd4bd, roughness: 0.88 }))
      );
      clipboard.castShadow = true;
      root.add(clipboard);

      const header = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(0.28, 0.06, 0.046)), brassMat);
      header.position.set(0, 0.16, 0);
      root.add(header);

      hitProxy = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(0.75, 0.75, 0.6)), proxyMat);
      root.add(hitProxy);
    } else if (cfg.kind === 'crate' || cfg.kind === 'equipment_case') {
      const w = cfg.kind === 'equipment_case' ? 1.1 : 1.25;
      const h = cfg.kind === 'equipment_case' ? 0.46 : 0.68;
      const d = cfg.kind === 'equipment_case' ? 0.56 : 0.78;
      const body = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(w, h, d)), oliveMat);
      body.position.set(0, h * 0.5, 0);
      body.castShadow = true;
      body.receiveShadow = true;
      root.add(body);

      lidPivot = new THREE.Group();
      lidPivot.position.set(0, h, -d * 0.5);
      root.add(lidPivot);
      const lid = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(w + 0.04, 0.09, d + 0.04)), steelMat);
      lid.position.set(0, 0.045, d * 0.5);
      lid.castShadow = true;
      lidPivot.add(lid);

      const latch = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(0.18, 0.06, 0.05)), brassMat);
      latch.position.set(0, 0.02, d + 0.02);
      lidPivot.add(latch);

      hitProxy = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(w + 0.35, h + 0.4, d + 0.35)), proxyMat);
      hitProxy.position.set(0, h * 0.5, 0);
      root.add(hitProxy);
    } else {
      const base = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(0.28, 0.14, 0.2)), oliveMat);
      base.castShadow = true;
      root.add(base);
      const trim = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(0.18, 0.05, 0.12)), brassMat);
      trim.position.set(0, 0.08, 0);
      root.add(trim);

      hitProxy = new THREE.Mesh(this.trackGeo(new THREE.BoxGeometry(0.65, 0.5, 0.65)), proxyMat);
      root.add(hitProxy);
    }

    hitProxy.userData.interactableId = cfg.id;
    this.hitMeshes.push(hitProxy);

    this.items.push({
      cfg,
      root,
      hingePivot,
      lidPivot,
      indicatorMat,
      hitProxy,
      isOpen: false,
      animT: 0,
    });
  }

  public getInitialDynamicColliders(): Array<{ id: string; box: StaticColliderBox }> {
    const out: Array<{ id: string; box: StaticColliderBox }> = [];
    for (const item of this.items) {
      if (item.cfg.kind === 'door' && item.cfg.colliderBox && !item.isOpen) {
        out.push({
          id: item.cfg.id,
          box: { id: item.cfg.id, ...item.cfg.colliderBox, minY: 0, maxY: 3.0 },
        });
      }
    }
    return out;
  }

  public findBestTarget(camera: THREE.Camera, playerPos: THREE.Vector3, maxDistance = 3.6): ActivePromptInfo | null {
    camera.getWorldDirection(_camDir);
    _raycaster.set(camera.position, _camDir);
    _raycaster.far = maxDistance;
    const hits = _raycaster.intersectObjects(this.hitMeshes, false);

    if (hits.length > 0) {
      const id = hits[0].object.userData.interactableId as string | undefined;
      const item = this.items.find((i) => i.cfg.id === id);
      if (item) {
        return {
          id: item.cfg.id,
          title: item.cfg.title,
          subtitle: item.cfg.subtitle,
          prompt: item.cfg.prompt,
          kind: item.cfg.kind,
          distance: hits[0].distance,
        };
      }
    }

    let best: ActivePromptInfo | null = null;
    let bestScore = Infinity;
    for (const item of this.items) {
      item.root.getWorldPosition(_worldPos);
      _toTarget.subVectors(_worldPos, playerPos);
      const dist = _toTarget.length();
      if (dist > 2.85) continue;
      _toTarget.subVectors(_worldPos, camera.position).normalize();
      const dot = _camDir.dot(_toTarget);
      if (dot < 0.72) continue;
      const score = dist - dot * 0.8;
      if (score < bestScore) {
        bestScore = score;
        best = {
          id: item.cfg.id,
          title: item.cfg.title,
          subtitle: item.cfg.subtitle,
          prompt: item.cfg.prompt,
          kind: item.cfg.kind,
          distance: dist,
        };
      }
    }
    return best;
  }

  public trigger(id: string): InteractionActionOutcome | null {
    const item = this.items.find((i) => i.cfg.id === id);
    if (!item) return null;

    item.root.getWorldPosition(_worldPos);
    const pos = _worldPos.clone();

    if (item.cfg.kind === 'door') {
      item.isOpen = !item.isOpen;
      const colliderBox: StaticColliderBox | null =
        !item.isOpen && item.cfg.colliderBox
          ? { id: item.cfg.id, ...item.cfg.colliderBox, minY: 0, maxY: 3.0 }
          : null;
      return {
        kind: 'door',
        id: item.cfg.id,
        title: item.cfg.title,
        position: pos,
        opened: item.isOpen,
        colliderBox,
      };
    }

    if (item.cfg.kind === 'switch') {
      item.isOpen = !item.isOpen;
      if (item.indicatorMat) {
        item.indicatorMat.color.setHex(item.isOpen ? 0x3b8f64 : 0x99352b);
        item.indicatorMat.emissive.setHex(item.isOpen ? 0x4bc880 : 0xaa3020);
      }
      return {
        kind: 'switch',
        id: item.cfg.id,
        title: item.cfg.title,
        position: pos,
        toggledOn: item.isOpen,
        target: item.cfg.target,
      };
    }

    if (item.cfg.kind === 'crate' || item.cfg.kind === 'equipment_case') {
      item.isOpen = !item.isOpen;
      return {
        kind: item.cfg.kind,
        id: item.cfg.id,
        title: item.cfg.title,
        position: pos,
        opened: item.isOpen,
        equipmentId: item.cfg.equipmentId as EquipmentId | undefined,
      };
    }

    if (item.cfg.kind === 'pickup') {
      return {
        kind: 'pickup',
        id: item.cfg.id,
        title: item.cfg.title,
        position: pos,
        equipmentId: item.cfg.equipmentId as EquipmentId | undefined,
      };
    }

    return {
      kind: item.cfg.kind,
      id: item.cfg.id,
      title: item.cfg.title,
      position: pos,
      logTitle: item.cfg.logTitle,
      logBody: item.cfg.logBody,
    };
  }

  public update(dt: number): void {
    for (const item of this.items) {
      const target = item.isOpen ? 1 : 0;
      if (Math.abs(item.animT - target) > 0.001) {
        item.animT = THREE.MathUtils.damp(item.animT, target, 10, dt);
        if (item.cfg.kind === 'door' && item.hingePivot) {
          item.hingePivot.rotation.y = (item.cfg.openAngle ?? -1.45) * item.animT;
        } else if (item.cfg.kind === 'switch' && item.hingePivot) {
          item.hingePivot.rotation.x = -0.95 * item.animT;
        } else if ((item.cfg.kind === 'crate' || item.cfg.kind === 'equipment_case') && item.lidPivot) {
          item.lidPivot.rotation.x = -1.35 * item.animT;
        }
      }
    }
  }

  public dispose(): void {
    this.group.removeFromParent();
    for (const g of this.ownedGeos) g.dispose();
    for (const m of this.ownedMats) m.dispose();
  }
}
