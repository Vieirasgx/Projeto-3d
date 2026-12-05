import { KickType } from './data';

export interface AudioSettings {
  muted: boolean;
  /** Master volume multiplier (0 to 1). */
  masterVolume: number;
  /** Independent sound effects (SFX) volume multiplier (0 to 1). */
  sfxVolume: number;
}

export const DEFAULT_AUDIO_SETTINGS: AudioSettings = {
  muted: false,
  masterVolume: 0.85,
  sfxVolume: 0.78,
};

const AUDIO_STORAGE_KEY = 'cultivando_audio_settings_v1';

export function clampVolume(value: unknown, fallback: number): number {
  const n = typeof value === 'number' ? value : Number(value);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(0, Math.min(1, Math.round(n * 100) / 100));
}

export function sanitizeAudioSettings(raw?: Partial<AudioSettings> | null): AudioSettings {
  return {
    muted: typeof raw?.muted === 'boolean' ? raw.muted : DEFAULT_AUDIO_SETTINGS.muted,
    masterVolume: clampVolume(raw?.masterVolume, DEFAULT_AUDIO_SETTINGS.masterVolume),
    sfxVolume: clampVolume(raw?.sfxVolume, DEFAULT_AUDIO_SETTINGS.sfxVolume),
  };
}

export function loadAudioSettings(): AudioSettings {
  try {
    const saved = localStorage.getItem(AUDIO_STORAGE_KEY);
    if (!saved) return { ...DEFAULT_AUDIO_SETTINGS };
    return sanitizeAudioSettings(JSON.parse(saved) as Partial<AudioSettings>);
  } catch {
    return { ...DEFAULT_AUDIO_SETTINGS };
  }
}

export function saveAudioSettings(settings: AudioSettings): void {
  try {
    localStorage.setItem(AUDIO_STORAGE_KEY, JSON.stringify(sanitizeAudioSettings(settings)));
  } catch {
    // Ignore storage quota / privacy errors
  }
}

/**
 * Placeholder interface reserved for a future external link-based music system.
 * Procedural/AI-generated background music loops were intentionally removed;
 * game sound effects remain completely independent.
 */
export interface FutureMusicPlayerHook {
  url: string | null;
  volume: number;
}

/**
 * Independent Web Audio sound effects (SFX) engine for Cultivando o Futuro.
 * Handles all interactive gameplay cues (doors, footsteps, gardening, football,
 * spray, school bell, UI clicks, missions) with separate Master & SFX gains.
 */
export class SoundEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private settings: AudioSettings;
  private lastFootstepAt = 0;
  private footstepAlt = false;

  /** Reserved slot for future user-supplied link music integration (inactive). */
  public readonly futureMusicSlot: FutureMusicPlayerHook = {
    url: null,
    volume: 0.5,
  };

  constructor() {
    this.settings = loadAudioSettings();
  }

  private ensureContext(): AudioContext | null {
    try {
      const AC =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AC) return null;
      if (!this.ctx) {
        this.ctx = new AC();
        this.masterGain = this.ctx.createGain();
        this.masterGain.gain.value = this.settings.muted ? 0 : this.settings.masterVolume;
        this.masterGain.connect(this.ctx.destination);

        this.sfxGain = this.ctx.createGain();
        this.sfxGain.gain.value = this.settings.sfxVolume * 0.42;
        this.sfxGain.connect(this.masterGain);

        const sr = this.ctx.sampleRate;
        const buf = this.ctx.createBuffer(1, Math.floor(sr * 1.2), sr);
        const ch = buf.getChannelData(0);
        for (let i = 0; i < ch.length; i++) {
          ch[i] = Math.random() * 2 - 1;
        }
        this.noiseBuffer = buf;
      }
      if (this.ctx.state === 'suspended') {
        void this.ctx.resume().catch(() => {});
      }
      return this.ctx;
    } catch {
      return null;
    }
  }

  private applyGains() {
    if (!this.ctx || !this.masterGain || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    this.masterGain.gain.setTargetAtTime(
      this.settings.muted ? 0 : this.settings.masterVolume,
      now,
      0.03
    );
    this.sfxGain.gain.setTargetAtTime(this.settings.sfxVolume * 0.42, now, 0.03);
  }

  public unlock() {
    this.ensureContext();
    this.applyGains();
  }

  public getSettings(): AudioSettings {
    return { ...this.settings };
  }

  public updateSettings(patch: Partial<AudioSettings>): AudioSettings {
    this.settings = sanitizeAudioSettings({ ...this.settings, ...patch });
    saveAudioSettings(this.settings);
    this.applyGains();
    return this.getSettings();
  }

  public setMuted(muted: boolean) {
    this.updateSettings({ muted });
  }

  public isMuted(): boolean {
    return this.settings.muted;
  }

  public setMasterVolume(volume: number) {
    this.updateSettings({ masterVolume: volume });
  }

  public setSfxVolume(volume: number) {
    this.updateSettings({ sfxVolume: volume });
  }

  private canPlaySfx(): boolean {
    return !this.settings.muted && this.settings.masterVolume > 0.001 && this.settings.sfxVolume > 0.001;
  }

  private playTone(
    freq: number,
    dur: number,
    type: OscillatorType,
    vol: number,
    dest: AudioNode,
    delay = 0,
    slideTo?: number
  ) {
    const ctx = this.ctx;
    if (!ctx) return;
    const t0 = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(Math.max(20, freq), t0);
    if (slideTo && slideTo > 20) {
      osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    }
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(vol, t0 + Math.min(0.014, dur * 0.28));
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g);
    g.connect(dest);
    osc.start(t0);
    osc.stop(t0 + dur + 0.03);
  }

  private playNoise(dur: number, vol: number, freq: number, q = 1.2, delay = 0) {
    const ctx = this.ctx;
    if (!ctx || !this.noiseBuffer || !this.sfxGain) return;
    const t0 = ctx.currentTime + delay;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const flt = ctx.createBiquadFilter();
    flt.type = 'bandpass';
    flt.frequency.setValueAtTime(freq, t0);
    flt.Q.value = q;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(vol, t0 + Math.min(0.03, dur * 0.25));
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(flt);
    flt.connect(g);
    g.connect(this.sfxGain);
    src.start(t0);
    src.stop(t0 + dur + 0.03);
  }

  // ---- Independent Gameplay & UI Sound Effects ----

  public playUiClick() {
    if (!this.canPlaySfx()) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    this.playTone(540, 0.048, 'triangle', 0.14, this.sfxGain, 0, 740);
  }

  public playFootstep(sprinting = false) {
    if (!this.canPlaySfx()) return;
    const now = performance.now();
    const minInterval = sprinting ? 265 : 400;
    if (now - this.lastFootstepAt < minInterval) return;
    this.lastFootstepAt = now;
    const ctx = this.ctx;
    if (!ctx || ctx.state !== 'running' || !this.sfxGain) return;
    this.footstepAlt = !this.footstepAlt;
    const baseFreq = this.footstepAlt ? 96 : 84;
    const vol = sprinting ? 0.075 : 0.048;
    this.playTone(baseFreq, 0.045, 'sine', vol, this.sfxGain, 0, 48);
    this.playNoise(0.04, vol * 0.65, this.footstepAlt ? 1150 : 980, 1.4);
  }

  public playDoor(opening: boolean) {
    if (!this.canPlaySfx()) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    this.playTone(
      opening ? 210 : 280,
      0.18,
      'triangle',
      0.26,
      this.sfxGain,
      0,
      opening ? 330 : 175
    );
    this.playNoise(0.12, 0.09, opening ? 620 : 480, 1.8, 0.02);
  }

  public playLocked() {
    if (!this.canPlaySfx()) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    this.playTone(150, 0.06, 'square', 0.14, this.sfxGain, 0, 110);
    this.playTone(135, 0.07, 'square', 0.12, this.sfxGain, 0.08, 95);
  }

  public playKick(kickType: KickType = 'forte') {
    if (!this.canPlaySfx()) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    if (kickType === 'fraco') {
      this.playTone(135, 0.09, 'sine', 0.24, this.sfxGain, 0, 62);
      this.playNoise(0.04, 0.08, 360, 1.0);
    } else if (kickType === 'cavadinha') {
      this.playTone(195, 0.12, 'triangle', 0.28, this.sfxGain, 0, 310);
      this.playTone(125, 0.09, 'sine', 0.22, this.sfxGain, 0, 68);
      this.playNoise(0.06, 0.1, 680, 1.2, 0.01);
    } else {
      this.playTone(165, 0.14, 'sine', 0.42, this.sfxGain, 0, 48);
      this.playNoise(0.06, 0.16, 460, 0.9);
    }
  }

  public playSparkCharge() {
    if (!this.canPlaySfx()) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    this.playTone(220, 0.26, 'sawtooth', 0.08, this.sfxGain, 0, 880);
    this.playTone(440, 0.24, 'triangle', 0.12, this.sfxGain, 0.04, 1320);
    this.playNoise(0.22, 0.12, 2600, 1.6, 0.02);
  }

  public playPowerKick() {
    if (!this.canPlaySfx()) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    this.playTone(185, 0.28, 'sine', 0.65, this.sfxGain, 0, 36);
    this.playTone(92, 0.22, 'triangle', 0.42, this.sfxGain, 0, 30);
    this.playNoise(0.16, 0.34, 620, 0.7);
    this.playNoise(0.1, 0.22, 2100, 1.1, 0.02);
    this.playTone(660, 0.18, 'triangle', 0.12, this.sfxGain, 0.02, 180);
  }

  public playGoalFanfare() {
    if (!this.canPlaySfx()) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5];
    notes.forEach((n, idx) => {
      this.playTone(n, 0.32, 'triangle', 0.32, this.sfxGain!, idx * 0.075);
      this.playTone(n * 0.5, 0.34, 'sine', 0.16, this.sfxGain!, idx * 0.075);
    });
    this.playNoise(0.95, 0.24, 920, 0.55, 0.12);
    this.playNoise(0.75, 0.14, 1800, 0.7, 0.22);
  }

  public playTeamGoal() {
    if (!this.canPlaySfx()) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const notes = [392.0, 493.88, 587.33, 783.99];
    notes.forEach((n, idx) => {
      this.playTone(n, 0.26, 'triangle', 0.26, this.sfxGain!, idx * 0.085);
      this.playTone(n * 0.5, 0.28, 'sine', 0.12, this.sfxGain!, idx * 0.085);
    });
    this.playNoise(0.7, 0.18, 980, 0.65, 0.14);
  }

  public playOwnGoal() {
    if (!this.canPlaySfx()) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const notes = [349.23, 329.63, 311.13, 277.18];
    notes.forEach((n, idx) => {
      const dur = idx === 3 ? 0.55 : 0.22;
      this.playTone(
        n,
        dur,
        'sawtooth',
        0.16,
        this.sfxGain!,
        idx * 0.21,
        idx === 3 ? 233.08 : undefined
      );
      this.playTone(n * 0.5, dur, 'triangle', 0.16, this.sfxGain!, idx * 0.21);
    });
    this.playNoise(0.5, 0.08, 420, 0.9, 0.28);
  }

  public playWater() {
    if (!this.canPlaySfx()) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    this.playNoise(0.55, 0.2, 1650, 0.8);
    this.playTone(520, 0.08, 'sine', 0.09, this.sfxGain, 0.08, 680);
    this.playTone(620, 0.08, 'sine', 0.09, this.sfxGain, 0.2, 790);
  }

  public playCompost() {
    if (!this.canPlaySfx()) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    this.playNoise(0.32, 0.22, 420, 1.0);
    this.playTone(190, 0.15, 'triangle', 0.18, this.sfxGain, 0.04, 130);
    this.playTone(440, 0.14, 'sine', 0.12, this.sfxGain, 0.16, 554.37);
  }

  public playSpray() {
    if (!this.canPlaySfx()) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    this.playNoise(0.085, 0.11, 3400, 1.5);
  }

  public playShutter() {
    if (!this.canPlaySfx()) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    this.playNoise(0.045, 0.26, 2600, 1.2, 0);
    this.playNoise(0.055, 0.22, 1800, 1.2, 0.06);
    this.playTone(920, 0.04, 'triangle', 0.1, this.sfxGain, 0.01, 460);
  }

  public playMissionComplete() {
    if (!this.canPlaySfx()) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((n, i) => {
      this.playTone(n, 0.28, 'sine', 0.22, this.sfxGain!, i * 0.07);
    });
  }

  public playAdminUnlock() {
    if (!this.canPlaySfx()) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    [440, 554.37, 659.25, 880, 1108.73].forEach((n, i) => {
      this.playTone(n, 0.24, 'triangle', 0.22, this.sfxGain!, i * 0.055);
    });
  }

  public playChime() {
    if (!this.canPlaySfx()) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    this.playTone(659.25, 0.18, 'sine', 0.18, this.sfxGain, 0);
    this.playTone(987.77, 0.22, 'sine', 0.14, this.sfxGain, 0.07);
  }

  public playSchoolBell() {
    if (!this.canPlaySfx()) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    for (let i = 0; i < 6; i++) {
      this.playTone(1046.5, 0.36, 'sine', 0.22, this.sfxGain, i * 0.11);
      this.playTone(2093, 0.22, 'triangle', 0.1, this.sfxGain, i * 0.11);
      this.playTone(1568, 0.25, 'sine', 0.08, this.sfxGain, i * 0.11 + 0.02);
    }
  }

  public playJump() {
    if (!this.canPlaySfx()) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    this.playTone(240, 0.14, 'sine', 0.18, this.sfxGain, 0, 520);
  }

  public playWhistle() {
    if (!this.canPlaySfx()) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    this.playTone(2480, 0.18, 'sine', 0.2, this.sfxGain, 0, 2620);
    this.playTone(2540, 0.16, 'triangle', 0.08, this.sfxGain, 0.03, 2400);
    this.playTone(2580, 0.24, 'sine', 0.22, this.sfxGain, 0.22, 2450);
  }

  public playSeedCollect() {
    if (!this.canPlaySfx()) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    [587.33, 880, 1174.66, 1567.98].forEach((n, i) => {
      this.playTone(n, 0.22, 'sine', 0.2, this.sfxGain!, i * 0.055);
    });
  }

  public playStarVote() {
    if (!this.canPlaySfx()) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    this.playTone(783.99, 0.14, 'triangle', 0.2, this.sfxGain, 0);
    this.playTone(1046.5, 0.22, 'sine', 0.2, this.sfxGain, 0.06);
  }

  public playSit() {
    if (!this.canPlaySfx()) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    this.playTone(220, 0.1, 'triangle', 0.14, this.sfxGain, 0, 160);
  }

  public playGoalkeeperSave(miracle = false) {
    if (!this.canPlaySfx()) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    this.playTone(150, 0.18, 'sine', 0.52, this.sfxGain, 0, 44);
    this.playNoise(0.11, 0.36, 980, 0.85, 0);
    this.playNoise(0.08, 0.22, 2400, 1.2, 0.015);
    const notes = miracle
      ? [392.0, 523.25, 659.25, 783.99, 1046.5]
      : [392.0, 523.25, 659.25, 783.99];
    notes.forEach((n, i) => {
      this.playTone(n, 0.28, 'triangle', miracle ? 0.24 : 0.19, this.sfxGain!, 0.06 + i * 0.055);
      this.playTone(n * 0.5, 0.3, 'sine', 0.1, this.sfxGain!, 0.06 + i * 0.055);
    });
    this.playNoise(miracle ? 0.72 : 0.45, miracle ? 0.2 : 0.13, 1280, 0.65, 0.14);
  }

  public dispose() {
    if (this.ctx) {
      void this.ctx.close().catch(() => {});
      this.ctx = null;
    }
    this.masterGain = null;
    this.sfxGain = null;
    this.noiseBuffer = null;
  }
}
