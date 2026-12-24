import type { WeaponId } from './types';

export class SoundEngine {
  private ctx: AudioContext | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private enabled = true;
  private masterGain: GainNode | null = null;

  public setEnabled(on: boolean): void {
    this.enabled = on;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(on ? 0.85 : 0, this.ctx.currentTime, 0.02);
    }
  }

  public unlock(): void {
    if (!this.ctx) {
      const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC({ latencyHint: 'interactive' });
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.enabled ? 0.85 : 0;
      const comp = this.ctx.createDynamicsCompressor();
      comp.threshold.value = -14;
      comp.knee.value = 18;
      comp.ratio.value = 6;
      comp.attack.value = 0.003;
      comp.release.value = 0.14;
      this.masterGain.connect(comp).connect(this.ctx.destination);
      this.buildNoiseBuffer();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => {});
    }
  }

  private buildNoiseBuffer(): void {
    if (!this.ctx) return;
    const len = Math.floor(this.ctx.sampleRate * 0.6);
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    this.noiseBuffer = buf;
  }

  private canPlay(): boolean {
    return Boolean(this.enabled && this.ctx && this.masterGain && this.ctx.state === 'running');
  }

  public playShot(weapon: WeaponId, suppressed = false): void {
    if (!this.canPlay() || !this.ctx || !this.masterGain || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;
    const jitter = 0.96 + Math.random() * 0.08;

    if (weapon === 'ak74m' || weapon === 'rpk') {
      const heavy = weapon === 'rpk';
      const supScale = suppressed ? 0.58 : 1;
      const osc = this.ctx.createOscillator();
      const og = this.ctx.createGain();
      osc.type = heavy ? 'sawtooth' : 'triangle';
      osc.frequency.setValueAtTime((heavy ? 132 : 165) * jitter, now);
      osc.frequency.exponentialRampToValueAtTime(heavy ? 32 : 42, now + (heavy ? 0.12 : 0.09));
      og.gain.setValueAtTime((heavy ? 0.48 : 0.44) * supScale, now);
      og.gain.exponentialRampToValueAtTime(0.001, now + (heavy ? 0.13 : 0.095));
      osc.connect(og).connect(this.masterGain);
      osc.start(now);
      osc.stop(now + (heavy ? 0.14 : 0.1));

      const noise = this.ctx.createBufferSource();
      noise.buffer = this.noiseBuffer;
      const filter = this.ctx.createBiquadFilter();
      filter.type = suppressed ? 'bandpass' : 'lowpass';
      filter.frequency.setValueAtTime((suppressed ? 1900 : heavy ? 1850 : 2100) * jitter, now);
      filter.Q.value = suppressed ? 1.5 : 0.7;
      const ng = this.ctx.createGain();
      ng.gain.setValueAtTime((heavy ? 0.48 : 0.42) * supScale, now);
      ng.gain.exponentialRampToValueAtTime(0.001, now + (suppressed ? 0.08 : heavy ? 0.18 : 0.14));
      noise.connect(filter).connect(ng).connect(this.masterGain);
      noise.start(now);
      noise.stop(now + (heavy ? 0.19 : 0.15));

      const click = this.ctx.createOscillator();
      const cg = this.ctx.createGain();
      click.type = 'square';
      click.frequency.setValueAtTime((heavy ? 1750 : 2200) * jitter, now + 0.015);
      click.frequency.exponentialRampToValueAtTime(640, now + 0.04);
      cg.gain.setValueAtTime(0.06, now + 0.015);
      cg.gain.exponentialRampToValueAtTime(0.001, now + 0.045);
      click.connect(cg).connect(this.masterGain);
      click.start(now + 0.015);
      click.stop(now + 0.05);
    } else if (weapon === 'pm_sil') {
      const supScale = suppressed ? 0.72 : 1;
      const osc = this.ctx.createOscillator();
      const og = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime((suppressed ? 240 : 300) * jitter, now);
      osc.frequency.exponentialRampToValueAtTime(82, now + 0.06);
      og.gain.setValueAtTime(0.28 * supScale, now);
      og.gain.exponentialRampToValueAtTime(0.001, now + 0.065);
      osc.connect(og).connect(this.masterGain);
      osc.start(now);
      osc.stop(now + 0.07);

      const noise = this.ctx.createBufferSource();
      noise.buffer = this.noiseBuffer;
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime((suppressed ? 2800 : 1800) * jitter, now);
      filter.Q.value = suppressed ? 1.5 : 0.9;
      const ng = this.ctx.createGain();
      ng.gain.setValueAtTime(0.24 * supScale, now);
      ng.gain.exponentialRampToValueAtTime(0.001, now + (suppressed ? 0.065 : 0.095));
      noise.connect(filter).connect(ng).connect(this.masterGain);
      noise.start(now);
      noise.stop(now + 0.1);
    } else if (weapon === 'svd') {
      // Heavy crisp SVD-M rifle crack + deep tail + bolt snap
      const supScale = suppressed ? 0.55 : 1;
      const boom = this.ctx.createOscillator();
      const bg = this.ctx.createGain();
      boom.type = 'sawtooth';
      boom.frequency.setValueAtTime(195 * jitter, now);
      boom.frequency.exponentialRampToValueAtTime(28, now + 0.3);
      const bf = this.ctx.createBiquadFilter();
      bf.type = 'lowpass';
      bf.frequency.setValueAtTime(suppressed ? 850 : 1800, now);
      bf.frequency.exponentialRampToValueAtTime(140, now + 0.32);
      bg.gain.setValueAtTime(0.75 * supScale, now);
      bg.gain.exponentialRampToValueAtTime(0.001, now + 0.34);
      boom.connect(bf).connect(bg).connect(this.masterGain);
      boom.start(now);
      boom.stop(now + 0.36);

      const crack = this.ctx.createBufferSource();
      crack.buffer = this.noiseBuffer;
      const cf = this.ctx.createBiquadFilter();
      cf.type = suppressed ? 'bandpass' : 'highpass';
      cf.frequency.setValueAtTime(suppressed ? 1400 : 620, now);
      const cg = this.ctx.createGain();
      cg.gain.setValueAtTime(0.66 * supScale, now);
      cg.gain.exponentialRampToValueAtTime(0.001, now + (suppressed ? 0.14 : 0.28));
      crack.connect(cf).connect(cg).connect(this.masterGain);
      crack.start(now);
      crack.stop(now + 0.3);

      // Subtle metallic bolt snap after shot
      const bolt = this.ctx.createOscillator();
      const btg = this.ctx.createGain();
      bolt.type = 'triangle';
      bolt.frequency.setValueAtTime(680, now + 0.18);
      bolt.frequency.exponentialRampToValueAtTime(340, now + 0.23);
      btg.gain.setValueAtTime(0.11, now + 0.18);
      btg.gain.exponentialRampToValueAtTime(0.001, now + 0.25);
      bolt.connect(btg).connect(this.masterGain);
      bolt.start(now + 0.18);
      bolt.stop(now + 0.26);
    } else {
      // ULTRA-PUNCHY KS-23 23MM SHOTGUN BOOM: deep chest-thumping sub-bass + crisp cannon blast + heavy pump rack!
      const sub = this.ctx.createOscillator();
      const subG = this.ctx.createGain();
      sub.type = 'sine';
      sub.frequency.setValueAtTime(102 * jitter, now);
      sub.frequency.exponentialRampToValueAtTime(24, now + 0.28);
      subG.gain.setValueAtTime(0.92, now);
      subG.gain.exponentialRampToValueAtTime(0.001, now + 0.34);
      sub.connect(subG).connect(this.masterGain);
      sub.start(now);
      sub.stop(now + 0.36);

      const punch = this.ctx.createOscillator();
      const pG = this.ctx.createGain();
      punch.type = 'sawtooth';
      punch.frequency.setValueAtTime(175 * jitter, now);
      punch.frequency.exponentialRampToValueAtTime(34, now + 0.16);
      const pF = this.ctx.createBiquadFilter();
      pF.type = 'lowpass';
      pF.frequency.setValueAtTime(920, now);
      pF.frequency.exponentialRampToValueAtTime(140, now + 0.18);
      pG.gain.setValueAtTime(0.55, now);
      pG.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
      punch.connect(pF).connect(pG).connect(this.masterGain);
      punch.start(now);
      punch.stop(now + 0.21);

      const noise = this.ctx.createBufferSource();
      noise.buffer = this.noiseBuffer;
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(3200 * jitter, now);
      filter.frequency.exponentialRampToValueAtTime(240, now + 0.34);
      const ng = this.ctx.createGain();
      ng.gain.setValueAtTime(0.78, now);
      ng.gain.exponentialRampToValueAtTime(0.001, now + 0.36);
      noise.connect(filter).connect(ng).connect(this.masterGain);
      noise.start(now);
      noise.stop(now + 0.38);

      // Chunky twin-click metallic pump rack
      [0.24, 0.32].forEach((delay, idx) => {
        if (!this.ctx || !this.masterGain) return;
        const rack = this.ctx.createOscillator();
        const rg = this.ctx.createGain();
        rack.type = 'triangle';
        rack.frequency.setValueAtTime(idx === 0 ? 520 : 390, now + delay);
        rack.frequency.exponentialRampToValueAtTime(idx === 0 ? 220 : 620, now + delay + 0.06);
        rg.gain.setValueAtTime(0.14, now + delay);
        rg.gain.exponentialRampToValueAtTime(0.001, now + delay + 0.075);
        rack.connect(rg).connect(this.masterGain);
        rack.start(now + delay);
        rack.stop(now + delay + 0.08);
      });
    }
  }

  public playSniperShot(): void {
    if (!this.canPlay() || !this.ctx || !this.masterGain || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(220, now);
    osc.frequency.exponentialRampToValueAtTime(42, now + 0.22);
    g.gain.setValueAtTime(0.32, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
    osc.connect(g).connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.25);

    const n = this.ctx.createBufferSource();
    n.buffer = this.noiseBuffer;
    const f = this.ctx.createBiquadFilter();
    f.type = 'bandpass';
    f.frequency.setValueAtTime(2200, now);
    f.Q.value = 0.8;
    const ng = this.ctx.createGain();
    ng.gain.setValueAtTime(0.34, now);
    ng.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
    n.connect(f).connect(ng).connect(this.masterGain);
    n.start(now);
    n.stop(now + 0.21);
  }

  public playMedkit(): void {
    if (!this.canPlay() || !this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    [392, 523.25, 659.25].forEach((f, idx) => {
      if (!this.ctx || !this.masterGain) return;
      const t = now + idx * 0.07;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = f;
      g.gain.setValueAtTime(0.14, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
      osc.connect(g).connect(this.masterGain);
      osc.start(t);
      osc.stop(t + 0.24);
    });
  }

  public playGoreSplat(): void {
    if (!this.canPlay() || !this.ctx || !this.masterGain || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;
    const n = this.ctx.createBufferSource();
    n.buffer = this.noiseBuffer;
    const f = this.ctx.createBiquadFilter();
    f.type = 'bandpass';
    f.frequency.setValueAtTime(720, now);
    f.frequency.exponentialRampToValueAtTime(190, now + 0.14);
    f.Q.value = 1.6;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.38, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
    n.connect(f).connect(g).connect(this.masterGain);
    n.start(now);
    n.stop(now + 0.17);
  }

  public playTurretShot(): void {
    if (!this.canPlay() || !this.ctx || !this.masterGain || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;
    const noise = this.ctx.createBufferSource();
    noise.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1650 + Math.random() * 250, now);
    filter.Q.value = 1.1;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.14, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.055);
    noise.connect(filter).connect(g).connect(this.masterGain);
    noise.start(now);
    noise.stop(now + 0.06);
  }

  public playBarricadeHit(): void {
    if (!this.canPlay() || !this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(118 + Math.random() * 24, now);
    osc.frequency.exponentialRampToValueAtTime(42, now + 0.11);
    g.gain.setValueAtTime(0.28, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
    osc.connect(g).connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.13);
  }

  public playGrenadeBounce(): void {
    if (!this.canPlay() || !this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(680, now);
    osc.frequency.exponentialRampToValueAtTime(340, now + 0.05);
    g.gain.setValueAtTime(0.12, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.055);
    osc.connect(g).connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.06);
  }

  public playMineBeep(): void {
    if (!this.canPlay() || !this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(2400, now);
    g.gain.setValueAtTime(0.12, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.07);
    osc.connect(g).connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.08);
  }

  public playZombieGroan(): void {
    if (!this.canPlay() || !this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sawtooth';
    const base = 95 + Math.random() * 35;
    osc.frequency.setValueAtTime(base, now);
    osc.frequency.linearRampToValueAtTime(base * 0.72, now + 0.24);
    const f = this.ctx.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.value = 420;
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.07, now + 0.05);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.26);
    osc.connect(f).connect(g).connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.27);
  }

  public playUpgrade(): void {
    if (!this.canPlay() || !this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    [523.25, 659.25, 783.99, 1046.5].forEach((freq, i) => {
      if (!this.ctx || !this.masterGain) return;
      const t = now + i * 0.045;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.value = freq;
      g.gain.setValueAtTime(0.11, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.14);
      osc.connect(g).connect(this.masterGain);
      osc.start(t);
      osc.stop(t + 0.15);
    });
  }

  public playEnemyShot(distance: number): void {
    if (!this.canPlay() || !this.ctx || !this.masterGain || !this.noiseBuffer) return;
    const vol = Math.max(0.04, Math.min(0.24, 4.2 / (distance + 6)));
    const now = this.ctx.currentTime;
    const noise = this.ctx.createBufferSource();
    noise.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(620 + Math.random() * 200, now);
    filter.Q.value = 1.2;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(vol, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
    noise.connect(filter).connect(g).connect(this.masterGain);
    noise.start(now);
    noise.stop(now + 0.12);
  }

  public playHit(headshot: boolean, kill: boolean): void {
    if (!this.canPlay() || !this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;

    // Crisp body tick
    const tick = this.ctx.createOscillator();
    const tg = this.ctx.createGain();
    tick.type = 'triangle';
    tick.frequency.setValueAtTime(headshot ? 1950 : 920, now);
    tick.frequency.exponentialRampToValueAtTime(headshot ? 2900 : 380, now + 0.04);
    tg.gain.setValueAtTime(headshot ? 0.28 : 0.18, now);
    tg.gain.exponentialRampToValueAtTime(0.001, now + (headshot ? 0.08 : 0.045));
    tick.connect(tg).connect(this.masterGain);
    tick.start(now);
    tick.stop(now + 0.09);

    if (headshot) {
      // Metallic helmet ding!
      const ding = this.ctx.createOscillator();
      const dg = this.ctx.createGain();
      ding.type = 'sine';
      ding.frequency.setValueAtTime(3320, now + 0.01);
      ding.frequency.exponentialRampToValueAtTime(2480, now + 0.14);
      dg.gain.setValueAtTime(0.18, now + 0.01);
      dg.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
      ding.connect(dg).connect(this.masterGain);
      ding.start(now + 0.01);
      ding.stop(now + 0.17);
    }

    if (kill) {
      const thud = this.ctx.createOscillator();
      const kg = this.ctx.createGain();
      thud.type = 'sine';
      thud.frequency.setValueAtTime(140, now);
      thud.frequency.exponentialRampToValueAtTime(55, now + 0.13);
      kg.gain.setValueAtTime(0.32, now);
      kg.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
      thud.connect(kg).connect(this.masterGain);
      thud.start(now);
      thud.stop(now + 0.15);
    }
  }

  public playReloadStart(): void {
    if (!this.canPlay() || !this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(640, now);
    osc.frequency.exponentialRampToValueAtTime(280, now + 0.06);
    g.gain.setValueAtTime(0.09, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.07);
    osc.connect(g).connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.08);
  }

  public playReloadDone(): void {
    if (!this.canPlay() || !this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    [520, 980].forEach((freq, i) => {
      if (!this.ctx || !this.masterGain) return;
      const t = now + i * 0.065;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t);
      osc.frequency.exponentialRampToValueAtTime(freq * 1.25, t + 0.045);
      g.gain.setValueAtTime(0.14, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.06);
      osc.connect(g).connect(this.masterGain);
      osc.start(t);
      osc.stop(t + 0.065);
    });
  }

  public playFootstep(sprint: boolean): void {
    if (!this.canPlay() || !this.ctx || !this.masterGain || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = sprint ? 420 : 280;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(sprint ? 0.11 : 0.055, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.065);
    src.connect(filter).connect(g).connect(this.masterGain);
    src.start(now);
    src.stop(now + 0.07);
  }

  public playPickup(): void {
    if (!this.canPlay() || !this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    [523, 659, 880].forEach((f, idx) => {
      if (!this.ctx || !this.masterGain) return;
      const t = now + idx * 0.055;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = f;
      g.gain.setValueAtTime(0.12, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.14);
      osc.connect(g).connect(this.masterGain);
      osc.start(t);
      osc.stop(t + 0.15);
    });
  }

  public playPlayerHurt(): void {
    if (!this.canPlay() || !this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(110, now);
    osc.frequency.exponentialRampToValueAtTime(42, now + 0.14);
    g.gain.setValueAtTime(0.26, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
    osc.connect(g).connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.17);
  }

  public playWaveHorn(): void {
    if (!this.canPlay() || !this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    [220, 330].forEach((f) => {
      if (!this.ctx || !this.masterGain) return;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f, now);
      osc.frequency.linearRampToValueAtTime(f * 1.03, now + 0.35);
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(0.1, now + 0.08);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.55);
      osc.connect(g).connect(this.masterGain);
      osc.start(now);
      osc.stop(now + 0.58);
    });
  }

  public playExplosion(): void {
    if (!this.canPlay() || !this.ctx || !this.masterGain || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const og = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(98, now);
    osc.frequency.exponentialRampToValueAtTime(22, now + 0.55);
    og.gain.setValueAtTime(0.65, now);
    og.gain.exponentialRampToValueAtTime(0.001, now + 0.6);
    osc.connect(og).connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.62);

    const noise = this.ctx.createBufferSource();
    noise.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(1600, now);
    filter.frequency.exponentialRampToValueAtTime(140, now + 0.58);
    const ng = this.ctx.createGain();
    ng.gain.setValueAtTime(0.7, now);
    ng.gain.exponentialRampToValueAtTime(0.001, now + 0.6);
    noise.connect(filter).connect(ng).connect(this.masterGain);
    noise.start(now);
    noise.stop(now + 0.6);
  }

  public dispose(): void {
    if (this.ctx) {
      void this.ctx.close().catch(() => {});
      this.ctx = null;
      this.masterGain = null;
      this.noiseBuffer = null;
    }
  }
}
