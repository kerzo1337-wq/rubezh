import * as THREE from 'three';
import type { SurfaceKind } from '../MAP_LOADER/mapLoader';
import type { AudioSettings } from '../CONFIG/settingsConfig';

type SampleKey =
  | 'kr74_shot'
  | 'rifle_heavy'
  | 'enemy_shot'
  | 'pb9_suppressed'
  | 'reload_out'
  | 'reload_in'
  | 'reload_bolt'
  | 'ricochet_01'
  | 'ricochet_02'
  | 'hit_01'
  | 'hit_body'
  | 'door_open'
  | 'step_01'
  | 'step_02'
  | 'step_wood_01'
  | 'step_wood_02';

const SAMPLE_URLS: Record<SampleKey, string> = {
  kr74_shot: '/assets/audio/kr74_shot.mp3',
  rifle_heavy: '/assets/audio/rifle_heavy.mp3',
  enemy_shot: '/assets/audio/enemy_shot.mp3',
  pb9_suppressed: '/assets/audio/pb9_suppressed.mp3',
  reload_out: '/assets/audio/reload_out.mp3',
  reload_in: '/assets/audio/reload_in.mp3',
  reload_bolt: '/assets/audio/reload_bolt.mp3',
  ricochet_01: '/assets/audio/ricochet_01.mp3',
  ricochet_02: '/assets/audio/ricochet_02.mp3',
  hit_01: '/assets/audio/hit_01.mp3',
  hit_body: '/assets/audio/hit_body.mp3',
  door_open: '/assets/audio/door_open.mp3',
  step_01: '/assets/audio/step_01.mp3',
  step_02: '/assets/audio/step_02.mp3',
  step_wood_01: '/assets/audio/step_wood_01.mp3',
  step_wood_02: '/assets/audio/step_wood_02.mp3',
};

/**
 * Spatial Audio Engine backed by real bundled CC0 recorded WAV->MP3 samples
 * (FreeFirearmsSFXLibrary & CC0-Public-Domain-Sounds, 76 KB total in /public/assets/audio/).
 * Includes subtle pitch variation, HRTF 3D enemy/ricochet panning, polyphony limiting,
 * indoor low-pass acoustic muffling, and lightweight UI/ambience fallback oscillators.
 */
export class SpatialAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private effectsGain: GainNode | null = null;
  private weaponsGain: GainNode | null = null;
  private footstepsGain: GainNode | null = null;
  private envGain: GainNode | null = null;
  private uiGain: GainNode | null = null;
  private voiceGain: GainNode | null = null;
  private acousticFilter: BiquadFilterNode | null = null;
  private windGain: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private buffers = new Map<SampleKey, AudioBuffer>();
  private loadingStarted = false;
  private indoors = false;
  private windLevel = 0.45;
  private activeShotVoices = 0;
  private readonly maxShotVoices = 7;
  private disposed = false;

  public volumes: AudioSettings = {
    master: 0.82,
    music: 0.42,
    effects: 0.88,
    weapons: 0.92,
    footsteps: 0.8,
    environment: 0.58,
    interface: 0.65,
    voice: 0.85,
    muted: false,
  };

  public unlock(): void {
    if (this.disposed || typeof window === 'undefined') return;
    if (!this.ctx) {
      const AudioCtor =
        window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtor) return;
      this.ctx = new AudioCtor();

      this.masterGain = this.ctx.createGain();
      this.musicGain = this.ctx.createGain();
      this.effectsGain = this.ctx.createGain();
      this.weaponsGain = this.ctx.createGain();
      this.footstepsGain = this.ctx.createGain();
      this.envGain = this.ctx.createGain();
      this.uiGain = this.ctx.createGain();
      this.voiceGain = this.ctx.createGain();

      this.acousticFilter = this.ctx.createBiquadFilter();
      this.acousticFilter.type = 'lowpass';
      this.acousticFilter.frequency.value = 18500;

      this.effectsGain.connect(this.acousticFilter);
      this.weaponsGain.connect(this.acousticFilter);
      this.footstepsGain.connect(this.acousticFilter);
      this.voiceGain.connect(this.acousticFilter);
      this.acousticFilter.connect(this.masterGain);
      this.envGain.connect(this.masterGain);
      this.musicGain.connect(this.masterGain);
      this.uiGain.connect(this.masterGain);
      this.masterGain.connect(this.ctx.destination);

      this.noiseBuffer = this.createNoiseBuffer(this.ctx);
      this.startAmbienceLoop(this.ctx);
      this.applyVolumes();
      void this.preloadAllSamples();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
  }

  private async preloadAllSamples(): Promise<void> {
    if (this.loadingStarted || !this.ctx || this.disposed) return;
    this.loadingStarted = true;
    const entries = Object.entries(SAMPLE_URLS) as Array<[SampleKey, string]>;
    await Promise.all(
      entries.map(async ([key, url]) => {
        try {
          const res = await fetch(url);
          if (!res.ok) return;
          const arr = await res.arrayBuffer();
          if (!this.ctx || this.disposed) return;
          const decoded = await this.ctx.decodeAudioData(arr);
          this.buffers.set(key, decoded);
        } catch {
          // Silently skip unavailable clip; synth fallback handles cleanly
        }
      })
    );
  }

  private playBuffer(
    key: SampleKey,
    dest: AudioNode,
    gainVal: number,
    rateMin = 0.94,
    rateMax = 1.06,
    delaySec = 0
  ): boolean {
    if (!this.ctx) return false;
    const buf = this.buffers.get(key);
    if (!buf) return false;
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    src.playbackRate.value = rateMin + Math.random() * (rateMax - rateMin);
    const g = this.ctx.createGain();
    g.gain.value = gainVal;
    src.connect(g);
    g.connect(dest);
    src.start(this.ctx.currentTime + delaySec);
    return true;
  }

  private makePanner(worldPos: THREE.Vector3, baseBus: AudioNode, maxDist = 85): AudioNode {
    if (!this.ctx) return baseBus;
    const panner = this.ctx.createPanner();
    panner.panningModel = 'HRTF';
    panner.distanceModel = 'inverse';
    panner.refDistance = 4.5;
    panner.maxDistance = maxDist;
    const t = this.ctx.currentTime;
    panner.positionX.setValueAtTime(worldPos.x, t);
    panner.positionY.setValueAtTime(worldPos.y, t);
    panner.positionZ.setValueAtTime(worldPos.z, t);
    panner.connect(baseBus);
    return panner;
  }

  private createNoiseBuffer(ctx: AudioContext): AudioBuffer {
    const len = ctx.sampleRate * 2;
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) {
      const white = Math.random() * 2 - 1;
      last = (last + 0.08 * white) / 1.08;
      data[i] = white * 0.55 + last * 0.6;
    }
    return buf;
  }

  private startAmbienceLoop(ctx: AudioContext): void {
    if (!this.noiseBuffer || !this.envGain) return;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    src.loop = true;

    const windFilter = ctx.createBiquadFilter();
    windFilter.type = 'bandpass';
    windFilter.frequency.value = 220;
    windFilter.Q.value = 0.75;

    this.windGain = ctx.createGain();
    this.windGain.gain.value = 0.08;

    src.connect(windFilter);
    windFilter.connect(this.windGain);
    this.windGain.connect(this.envGain);
    src.start();
  }

  public setVolumes(partial: Partial<AudioSettings>): void {
    this.volumes = { ...this.volumes, ...partial };
    this.applyVolumes();
  }

  private applyVolumes(): void {
    if (
      !this.ctx ||
      !this.masterGain ||
      !this.musicGain ||
      !this.effectsGain ||
      !this.weaponsGain ||
      !this.footstepsGain ||
      !this.envGain ||
      !this.uiGain ||
      !this.voiceGain
    ) {
      return;
    }
    const t = this.ctx.currentTime;
    this.masterGain.gain.setTargetAtTime(this.volumes.muted ? 0 : this.volumes.master, t, 0.03);
    this.musicGain.gain.setTargetAtTime(this.volumes.music, t, 0.05);
    this.effectsGain.gain.setTargetAtTime(this.volumes.effects, t, 0.03);
    this.weaponsGain.gain.setTargetAtTime(this.volumes.weapons ?? this.volumes.effects, t, 0.03);
    this.footstepsGain.gain.setTargetAtTime(this.volumes.footsteps ?? this.volumes.effects, t, 0.03);
    this.envGain.gain.setTargetAtTime(this.volumes.environment * (this.indoors ? 0.35 : 1.0), t, 0.14);
    this.uiGain.gain.setTargetAtTime(this.volumes.interface, t, 0.03);
    this.voiceGain.gain.setTargetAtTime(this.volumes.voice, t, 0.03);

    if (this.windGain) {
      const targetWind = (0.04 + this.windLevel * 0.1) * (this.indoors ? 0.25 : 1.0);
      this.windGain.gain.setTargetAtTime(targetWind, t, 0.25);
    }
  }

  public setAcousticEnvironment(indoors: boolean, listenerPos: THREE.Vector3, listenerYaw: number, windLevel = 0.45): void {
    this.windLevel = windLevel;
    if (this.indoors !== indoors) {
      this.indoors = indoors;
      if (this.ctx && this.acousticFilter) {
        this.acousticFilter.frequency.setTargetAtTime(indoors ? 6800 : 18500, this.ctx.currentTime, 0.1);
      }
      this.applyVolumes();
    }
    if (this.ctx && this.ctx.listener.positionX) {
      const t = this.ctx.currentTime;
      this.ctx.listener.positionX.setValueAtTime(listenerPos.x, t);
      this.ctx.listener.positionY.setValueAtTime(listenerPos.y, t);
      this.ctx.listener.positionZ.setValueAtTime(listenerPos.z, t);
      this.ctx.listener.forwardX.setValueAtTime(-Math.sin(listenerYaw), t);
      this.ctx.listener.forwardZ.setValueAtTime(-Math.cos(listenerYaw), t);
    }
  }

  public playFootstep(surface: SurfaceKind, isSprinting: boolean, isCrouching = false): void {
    if (!this.ctx || !this.footstepsGain || this.volumes.muted) return;
    const gainScale = isCrouching ? 0.16 : isSprinting ? 0.48 : 0.3;
    const isWoodOrMetal = surface === 'wood' || surface === 'metal';
    const key: SampleKey = isWoodOrMetal
      ? Math.random() < 0.5
        ? 'step_wood_01'
        : 'step_wood_02'
      : Math.random() < 0.5
        ? 'step_01'
        : 'step_02';
    const rate = isSprinting ? 1.08 : isCrouching ? 0.85 : 0.96;
    if (this.playBuffer(key, this.footstepsGain, gainScale, rate - 0.08, rate + 0.08)) return;

    // Fallback if still decoding
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(92, t);
    osc.frequency.exponentialRampToValueAtTime(36, t + 0.06);
    g.gain.setValueAtTime(gainScale * 0.4, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.07);
    osc.connect(g);
    g.connect(this.footstepsGain);
    osc.start(t);
    osc.stop(t + 0.075);
  }

  public playLanding(speed: number): void {
    if (!this.ctx || !this.footstepsGain || this.volumes.muted) return;
    const amp = THREE.MathUtils.clamp(speed / 9, 0.25, 0.65);
    if (this.playBuffer('step_02', this.footstepsGain, amp, 0.72, 0.84)) return;
  }

  public playWeaponFire(kind: 'carbine' | 'sidearm', worldPos?: THREE.Vector3): void {
    if (!this.ctx || !this.weaponsGain || this.volumes.muted) return;
    if (this.activeShotVoices >= this.maxShotVoices && worldPos) return;
    this.activeShotVoices += 1;

    const dest = worldPos ? this.makePanner(worldPos, this.weaponsGain, 95) : this.weaponsGain;
    let key: SampleKey;
    let vol: number;
    let rMin = 0.94;
    let rMax = 1.06;

    if (worldPos) {
      // Enemy gunfire: punchy mid-distance real AK-47 crack
      key = Math.random() < 0.72 ? 'enemy_shot' : 'rifle_heavy';
      vol = 0.72;
      rMin = 0.9;
      rMax = 1.08;
    } else if (kind === 'sidearm') {
      // Suppressed PB-9 9mm
      key = 'pb9_suppressed';
      vol = 0.85;
      rMin = 0.95;
      rMax = 1.07;
    } else {
      // Player KR-74M real recorded AK-47 shot!
      key = 'kr74_shot';
      vol = 0.92;
      rMin = 0.95;
      rMax = 1.05;
    }

    const played = this.playBuffer(key, dest, vol, rMin, rMax);
    if (!played && this.noiseBuffer) {
      const t = this.ctx.currentTime;
      const noise = this.ctx.createBufferSource();
      noise.buffer = this.noiseBuffer;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.45, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.18);
      noise.connect(g);
      g.connect(dest);
      noise.start(t, 0, 0.2);
    }

    window.setTimeout(() => {
      this.activeShotVoices = Math.max(0, this.activeShotVoices - 1);
    }, 150);
  }

  public playRicochet(worldPos: THREE.Vector3, isMetal = false): void {
    if (!this.ctx || !this.effectsGain || this.volumes.muted) return;
    const dest = this.makePanner(worldPos, this.effectsGain, 55);
    const key: SampleKey = isMetal
      ? Math.random() < 0.5
        ? 'ricochet_01'
        : 'ricochet_02'
      : 'hit_01';
    this.playBuffer(key, dest, isMetal ? 0.55 : 0.35, 0.88, 1.32);
  }

  public playDryFire(): void {
    if (!this.ctx || !this.weaponsGain || this.volumes.muted) return;
    if (this.playBuffer('reload_bolt', this.weaponsGain, 0.4, 1.3, 1.5)) return;
  }

  public playDistractionClink(): void {
    if (!this.ctx || !this.effectsGain || this.volumes.muted) return;
    if (this.playBuffer('ricochet_02', this.effectsGain, 0.42, 1.25, 1.45, 0.05)) return;
  }

  public playUiCue(kind: 'click' | 'objective' | 'alert' | 'suspicion'): void {
    if (!this.ctx || !this.uiGain || this.volumes.muted) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.connect(g);
    g.connect(this.uiGain);

    if (kind === 'objective') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(440, t);
      osc.frequency.setValueAtTime(587, t + 0.09);
      g.gain.setValueAtTime(0.11, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.25);
      osc.start(t);
      osc.stop(t + 0.26);
    } else if (kind === 'suspicion') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(165, t);
      osc.frequency.linearRampToValueAtTime(225, t + 0.14);
      g.gain.setValueAtTime(0.055, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.2);
      osc.start(t);
      osc.stop(t + 0.21);
    } else if (kind === 'alert') {
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(220, t);
      osc.frequency.linearRampToValueAtTime(150, t + 0.15);
      g.gain.setValueAtTime(0.065, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.17);
      osc.start(t);
      osc.stop(t + 0.18);
    } else {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(640, t);
      g.gain.setValueAtTime(0.05, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.035);
      osc.start(t);
      osc.stop(t + 0.04);
    }
  }

  public playSpatialEffect(
    kind:
      | 'door'
      | 'switch'
      | 'terminal'
      | 'document'
      | 'crate'
      | 'equip'
      | 'inspect'
      | 'reload'
      | 'scanner'
      | 'radio'
      | 'medkit'
      | 'hit',
    worldPos?: THREE.Vector3
  ): void {
    if (!this.ctx || !this.effectsGain || this.volumes.muted) return;
    const baseBus =
      kind === 'reload' || kind === 'equip' ? (this.weaponsGain ?? this.effectsGain) : this.effectsGain;
    const targetNode = worldPos ? this.makePanner(worldPos, baseBus, 45) : baseBus;

    if (kind === 'reload') {
      // Real recorded CC0 metal latches sequenced: mag out -> mag seat -> bolt rack!
      this.playBuffer('reload_out', targetNode, 0.52, 0.94, 1.05, 0.0);
      this.playBuffer('reload_in', targetNode, 0.62, 0.92, 1.04, 0.56);
      this.playBuffer('reload_bolt', targetNode, 0.65, 0.96, 1.08, 1.02);
      return;
    }
    if (kind === 'hit') {
      const ok = this.playBuffer('hit_body', targetNode, 0.65, 0.9, 1.15);
      if (ok) return;
    }
    if (kind === 'door' || kind === 'crate') {
      const ok = this.playBuffer('door_open', targetNode, 0.6, 0.88, 1.04);
      if (ok) return;
    }
    if (kind === 'equip') {
      const ok = this.playBuffer('reload_bolt', targetNode, 0.36, 1.05, 1.18);
      if (ok) return;
    }

    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    if (kind === 'scanner') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(790, t);
      osc.frequency.exponentialRampToValueAtTime(520, t + 0.16);
      g.gain.setValueAtTime(0.08, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.18);
    } else if (kind === 'radio') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(1100, t);
      osc.frequency.setValueAtTime(840, t + 0.06);
      g.gain.setValueAtTime(0.08, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.14);
    } else {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(kind === 'switch' ? 380 : 480, t);
      g.gain.setValueAtTime(0.09, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.08);
    }
    osc.connect(g);
    g.connect(targetNode);
    osc.start(t);
    osc.stop(t + 0.2);
  }

  public dispose(): void {
    this.disposed = true;
    this.buffers.clear();
    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
    }
  }
}
