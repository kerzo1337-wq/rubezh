import * as THREE from 'three';

/**
 * Diegetic signage, stencils, notice boards, road markings, and soft contact shadow helpers.
 * NOTE: These are ONLY for original RUBEZH fictional branding and ground decals —
 * NEVER substitutes for supplied architectural/ground/metal/wood textures.
 */
export class ProceduralSignage {
  private textures: THREE.Texture[] = [];
  private hazardCache = new Map<string, THREE.MeshStandardMaterial>();
  private cachedMaterials: THREE.Material[] = [];

  private track(tex: THREE.CanvasTexture, isColor = true): THREE.CanvasTexture {
    if (isColor) tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 8;
    tex.needsUpdate = true;
    this.textures.push(tex);
    return tex;
  }

  /** Large painted industrial fascia sign ("ВОЛГА-КОМБИНАТ / ЦЕХ №4") */
  public createSignMaterial(
    title: string,
    subtitle: string,
    opts?: {
      bg?: string;
      fg?: string;
      accent?: string;
      border?: string;
      width?: number;
      height?: number;
      emblem?: 'hex' | 'shield' | 'arrow' | 'none';
      worn?: boolean;
    }
  ): THREE.MeshStandardMaterial {
    const w = opts?.width ?? 1024;
    const h = opts?.height ?? 256;
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d')!;

    ctx.fillStyle = opts?.bg ?? '#2b3237';
    ctx.fillRect(0, 0, w, h);

    // Subtle weathered horizontal streaks
    ctx.fillStyle = 'rgba(0,0,0,0.12)';
    for (let i = 0; i < 24; i++) {
      const y = ((i * 37) % h);
      ctx.fillRect(0, y, w, 2 + (i % 5));
    }

    // Top/bottom hazard or corporate bar
    ctx.fillStyle = opts?.accent ?? '#c58f3f';
    ctx.fillRect(0, 0, w, Math.round(h * 0.08));
    ctx.fillRect(0, Math.round(h * 0.92), w, Math.round(h * 0.08));

    // Inner frame
    ctx.strokeStyle = opts?.border ?? 'rgba(232,226,214,0.35)';
    ctx.lineWidth = Math.max(4, Math.round(h * 0.025));
    ctx.strokeRect(18, 28, w - 36, h - 56);

    // Fictional emblem
    const emblem = opts?.emblem ?? 'hex';
    let textStartX = 64;
    if (emblem !== 'none') {
      const cx = 128;
      const cy = h * 0.5;
      const r = h * 0.25;
      ctx.save();
      ctx.strokeStyle = opts?.accent ?? '#c58f3f';
      ctx.fillStyle = opts?.accent ?? '#c58f3f';
      ctx.lineWidth = 8;

      if (emblem === 'hex') {
        ctx.beginPath();
        for (let i = 0; i < 6; i++) {
          const ang = (i * Math.PI) / 3 - Math.PI / 6;
          const px = cx + Math.cos(ang) * r;
          const py = cy + Math.sin(ang) * r;
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(cx, cy, r * 0.34, 0, Math.PI * 2);
        ctx.fill();
      } else if (emblem === 'shield') {
        ctx.beginPath();
        ctx.moveTo(cx, cy - r);
        ctx.lineTo(cx + r * 0.85, cy - r * 0.45);
        ctx.lineTo(cx + r * 0.65, cy + r * 0.5);
        ctx.lineTo(cx, cy + r);
        ctx.lineTo(cx - r * 0.65, cy + r * 0.5);
        ctx.lineTo(cx - r * 0.85, cy - r * 0.45);
        ctx.closePath();
        ctx.stroke();
        ctx.fillRect(cx - r * 0.45, cy - 5, r * 0.9, 10);
      } else if (emblem === 'arrow') {
        ctx.beginPath();
        ctx.moveTo(cx - r * 0.8, cy);
        ctx.lineTo(cx + r * 0.5, cy);
        ctx.lineTo(cx + r * 0.15, cy - r * 0.55);
        ctx.moveTo(cx + r * 0.5, cy);
        ctx.lineTo(cx + r * 0.15, cy + r * 0.55);
        ctx.stroke();
      }
      ctx.restore();
      textStartX = 230;
    }

    ctx.fillStyle = opts?.fg ?? '#ebe5d8';
    ctx.font = `700 ${Math.round(h * 0.34)}px "Barlow Condensed", sans-serif`;
    ctx.textBaseline = 'middle';
    ctx.fillText(title, textStartX, subtitle ? h * 0.41 : h * 0.52);

    if (subtitle) {
      ctx.fillStyle = opts?.accent ?? '#c58f3f';
      ctx.font = `500 ${Math.round(h * 0.15)}px "IBM Plex Mono", monospace`;
      ctx.fillText(subtitle, textStartX, h * 0.72);
    }

    // Subtle paint chips / grime
    if (opts?.worn !== false) {
      for (let i = 0; i < 65; i++) {
        const px = (i * 97 + 19) % w;
        const py = (i * 53 + 11) % h;
        const rw = 4 + (i % 16);
        const rh = 3 + (i % 10);
        ctx.fillStyle = i % 3 === 0 ? 'rgba(92,52,28,0.22)' : 'rgba(20,22,24,0.20)';
        ctx.fillRect(px, py, rw, rh);
      }
    }

    const tex = this.track(new THREE.CanvasTexture(canvas), true);
    return new THREE.MeshStandardMaterial({
      map: tex,
      roughness: 0.76,
      metalness: 0.18,
      envMapIntensity: 0.6,
    });
  }

  /** Diagonal amber/black hazard stripe texture for gates, barriers, loading docks */
  public createHazardStripeMaterial(repeatX = 4, faded = true): THREE.MeshStandardMaterial {
    const key = `${repeatX}:${faded ? 1 : 0}`;
    const existing = this.hazardCache.get(key);
    if (existing) return existing;

    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 128;
    const ctx = canvas.getContext('2d')!;
    ctx.fillStyle = faded ? '#b38333' : '#d29932';
    ctx.fillRect(0, 0, 256, 128);
    ctx.fillStyle = '#222528';
    for (let x = -128; x < 384; x += 64) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x + 32, 0);
      ctx.lineTo(x - 32, 128);
      ctx.lineTo(x - 64, 128);
      ctx.closePath();
      ctx.fill();
    }
    if (faded) {
      ctx.fillStyle = 'rgba(72,66,58,0.22)';
      for (let i = 0; i < 40; i++) {
        ctx.fillRect((i * 41) % 256, (i * 29) % 128, 12 + (i % 18), 6 + (i % 10));
      }
    }
    const tex = this.track(new THREE.CanvasTexture(canvas), true);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, 1);
    const mat = new THREE.MeshStandardMaterial({
      map: tex,
      roughness: 0.72,
      metalness: 0.25,
      envMapIntensity: 0.65,
    });
    this.hazardCache.set(key, mat);
    this.cachedMaterials.push(mat);
    return mat;
  }

  /** Bulletin / quarantine notice board with layered faded paper notices */
  public createNoticeBoardMaterial(): THREE.MeshStandardMaterial {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 384;
    const ctx = canvas.getContext('2d')!;
    ctx.fillStyle = '#4e3f2f';
    ctx.fillRect(0, 0, 512, 384);

    // Header band
    ctx.fillStyle = '#252b30';
    ctx.fillRect(14, 14, 484, 52);
    ctx.fillStyle = '#e0d9c8';
    ctx.font = '600 26px "Barlow Condensed", sans-serif';
    ctx.fillText('ОБЪЯВЛЕНИЯ / SEVER CORP — SECTOR 04', 28, 49);

    const drawPaper = (x: number, y: number, w: number, h: number, rot: number, tint: string, head: string) => {
      ctx.save();
      ctx.translate(x + w / 2, y + h / 2);
      ctx.rotate(rot);
      ctx.fillStyle = 'rgba(0,0,0,0.28)';
      ctx.fillRect(-w / 2 + 4, -h / 2 + 5, w, h);
      ctx.fillStyle = tint;
      ctx.fillRect(-w / 2, -h / 2, w, h);
      ctx.fillStyle = '#8b3a2e';
      ctx.fillRect(-w / 2, -h / 2, w, 18);
      ctx.fillStyle = '#232629';
      ctx.font = '700 13px "IBM Plex Mono", monospace';
      ctx.fillText(head, -w / 2 + 8, -h / 2 + 36);
      ctx.fillStyle = 'rgba(35,38,41,0.65)';
      for (let ly = 50; ly < h - 16; ly += 13) {
        ctx.fillRect(-w / 2 + 8, -h / 2 + ly, w - 22 - ((ly * 7) % 34), 4);
      }
      ctx.restore();
    };

    drawPaper(26, 86, 138, 178, -0.04, '#ddd5c2', 'SHIFT ROSTER');
    drawPaper(182, 82, 148, 190, 0.03, '#d7d1be', 'ACCESS PASS');
    drawPaper(352, 92, 130, 165, -0.025, '#c8cfd1', 'BIO-ALERT 07');
    drawPaper(84, 276, 160, 82, 0.02, '#dfd4b8', 'DEPOT B-2');
    drawPaper(286, 272, 146, 88, -0.035, '#d1cec2', 'SAFETY LOG');

    const tex = this.track(new THREE.CanvasTexture(canvas), true);
    return new THREE.MeshStandardMaterial({ map: tex, roughness: 0.9, metalness: 0.0 });
  }

  /** Painted dashed road markings (alpha decal with polygonOffset to avoid Z-fighting) */
  public createRoadMarkingMaterial(dashed = true): THREE.MeshStandardMaterial {
    const canvas = document.createElement('canvas');
    canvas.width = 128;
    canvas.height = 256;
    const ctx = canvas.getContext('2d')!;
    ctx.clearRect(0, 0, 128, 256);
    ctx.fillStyle = 'rgba(218, 208, 184, 0.72)';
    if (dashed) {
      ctx.fillRect(48, 20, 32, 118);
    } else {
      ctx.fillRect(42, 0, 44, 256);
    }
    // Weathering speckles
    ctx.globalCompositeOperation = 'destination-out';
    for (let i = 0; i < 90; i++) {
      ctx.fillStyle = `rgba(0,0,0,${0.18 + (i % 5) * 0.1})`;
      ctx.fillRect((i * 19) % 128, (i * 37) % 256, 6 + (i % 10), 4 + (i % 8));
    }
    const tex = this.track(new THREE.CanvasTexture(canvas), true);
    tex.wrapS = THREE.ClampToEdgeWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    return new THREE.MeshStandardMaterial({
      map: tex,
      transparent: true,
      roughness: 0.92,
      metalness: 0.0,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -2,
    });
  }

  /** Subtle damp rainwater puddle decal material for asphalt richness */
  public createPuddleMaterial(): THREE.MeshStandardMaterial {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 256;
    const ctx = canvas.getContext('2d')!;
    const grad = ctx.createRadialGradient(128, 128, 18, 128, 128, 116);
    grad.addColorStop(0, 'rgba(30, 36, 40, 0.72)');
    grad.addColorStop(0.65, 'rgba(34, 40, 44, 0.42)');
    grad.addColorStop(1, 'rgba(34, 40, 44, 0.0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.ellipse(128, 128, 118, 92, 0.2, 0, Math.PI * 2);
    ctx.fill();

    const tex = this.track(new THREE.CanvasTexture(canvas), true);
    return new THREE.MeshStandardMaterial({
      map: tex,
      transparent: true,
      roughness: 0.08,
      metalness: 0.35,
      envMapIntensity: 1.4,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    });
  }

  /** Soft radial contact shadow decal placed beneath grounded props */
  public createContactShadowMaterial(opacity = 0.42): THREE.MeshBasicMaterial {
    const canvas = document.createElement('canvas');
    canvas.width = 128;
    canvas.height = 128;
    const ctx = canvas.getContext('2d')!;
    const grad = ctx.createRadialGradient(64, 64, 6, 64, 64, 60);
    grad.addColorStop(0, `rgba(10, 12, 14, ${opacity})`);
    grad.addColorStop(0.6, `rgba(10, 12, 14, ${opacity * 0.45})`);
    grad.addColorStop(1, 'rgba(10, 12, 14, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 128, 128);

    const tex = this.track(new THREE.CanvasTexture(canvas), false);
    return new THREE.MeshBasicMaterial({
      map: tex,
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });
  }

  /** Soft smoke puff sprite for distant smokestack exhaust */
  public createSmokeSpriteMaterial(opacity = 0.22): THREE.SpriteMaterial {
    const canvas = document.createElement('canvas');
    canvas.width = 128;
    canvas.height = 128;
    const ctx = canvas.getContext('2d')!;
    const grad = ctx.createRadialGradient(64, 64, 6, 64, 64, 60);
    grad.addColorStop(0, `rgba(205, 208, 212, ${opacity})`);
    grad.addColorStop(0.55, `rgba(175, 180, 186, ${opacity * 0.5})`);
    grad.addColorStop(1, 'rgba(175, 180, 186, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 128, 128);
    const tex = this.track(new THREE.CanvasTexture(canvas), true);
    return new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, fog: true });
  }

  public dispose(): void {
    for (const m of this.cachedMaterials) m.dispose();
    this.cachedMaterials = [];
    this.hazardCache.clear();
    for (const t of this.textures) t.dispose();
    this.textures = [];
  }
}
