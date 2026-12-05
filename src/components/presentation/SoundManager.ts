import type { TransitionEffectType } from './presentationConfig';

/**
 * Lightweight Web Audio sound effects (SFX) manager for the animated opening
 * presentation. Background procedural/AI music loops were removed per user request;
 * only crisp transition, reveal, photo-pop, and UI sound effects remain active.
 */
export class PresentationSoundManager {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;

  private muted = false;
  private volume = 0.56;
  private unlocked = false;
  private disposed = false;
  private onUnlockChange?: (unlocked: boolean) => void;

  constructor(onUnlockChange?: (unlocked: boolean) => void) {
    this.onUnlockChange = onUnlockChange;
  }

  private ensureContext(): AudioContext | null {
    if (this.disposed) return null;
    try {
      const AC =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AC) return null;
      if (!this.ctx) {
        this.ctx = new AC();
        this.masterGain = this.ctx.createGain();
        this.masterGain.gain.value = this.muted ? 0 : this.volume;
        this.masterGain.connect(this.ctx.destination);

        this.sfxGain = this.ctx.createGain();
        this.sfxGain.gain.value = 0.46;
        this.sfxGain.connect(this.masterGain);

        const sr = this.ctx.sampleRate;
        const buf = this.ctx.createBuffer(1, Math.floor(sr * 1.0), sr);
        const ch = buf.getChannelData(0);
        for (let i = 0; i < ch.length; i++) {
          ch[i] = Math.random() * 2 - 1;
        }
        this.noiseBuffer = buf;
      }
      if (this.ctx.state === 'suspended') {
        void this.ctx
          .resume()
          .then(() => {
            if (!this.disposed && this.ctx?.state === 'running' && !this.unlocked) {
              this.unlocked = true;
              this.onUnlockChange?.(true);
            }
          })
          .catch(() => {});
      } else if (this.ctx.state === 'running' && !this.unlocked) {
        this.unlocked = true;
        this.onUnlockChange?.(true);
      }
      return this.ctx;
    } catch {
      return null;
    }
  }

  public tryAutoStart(): boolean {
    const ctx = this.ensureContext();
    if (ctx && ctx.state === 'running') {
      this.unlocked = true;
      this.onUnlockChange?.(true);
      return true;
    }
    return false;
  }

  public unlock(): boolean {
    const ctx = this.ensureContext();
    if (!ctx) return false;
    if (ctx.state === 'running') {
      if (!this.unlocked) {
        this.unlocked = true;
        this.onUnlockChange?.(true);
      }
      return true;
    }
    return false;
  }

  public isUnlocked(): boolean {
    return this.unlocked && this.ctx?.state === 'running';
  }

  public setMuted(muted: boolean) {
    this.muted = muted;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(muted ? 0 : this.volume, this.ctx.currentTime, 0.04);
    }
  }

  public setVolume(vol: number) {
    this.volume = Math.max(0, Math.min(1, vol));
    if (this.masterGain && this.ctx && !this.muted) {
      this.masterGain.gain.setTargetAtTime(this.volume, this.ctx.currentTime, 0.04);
    }
  }

  public setPaused(_paused: boolean) {
    // No continuous background music loop to pause; SFX are event-driven.
  }

  private canPlaySfx(): boolean {
    if (this.disposed || this.muted) return false;
    const ctx = this.ctx;
    return Boolean(ctx && ctx.state === 'running' && this.sfxGain);
  }

  private tone(
    freq: number,
    dur: number,
    type: OscillatorType,
    vol: number,
    dest: AudioNode,
    delay = 0,
    slideTo?: number
  ) {
    const ctx = this.ctx;
    if (!ctx || this.disposed) return;
    const t0 = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(Math.max(20, freq), t0);
    if (slideTo && slideTo > 20) {
      osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    }
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(vol, t0 + Math.min(0.018, dur * 0.25));
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g);
    g.connect(dest);
    osc.start(t0);
    osc.stop(t0 + dur + 0.025);
  }

  private filteredNoise(
    dur: number,
    vol: number,
    filterType: BiquadFilterType,
    fStart: number,
    fEnd: number,
    q = 1.2,
    delay = 0,
    dest?: AudioNode
  ) {
    const ctx = this.ctx;
    const target = dest ?? this.sfxGain;
    if (!ctx || !this.noiseBuffer || !target || this.disposed) return;
    const t0 = ctx.currentTime + delay;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const flt = ctx.createBiquadFilter();
    flt.type = filterType;
    flt.frequency.setValueAtTime(fStart, t0);
    flt.frequency.exponentialRampToValueAtTime(Math.max(40, fEnd), t0 + dur);
    flt.Q.value = q;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(vol, t0 + Math.min(0.04, dur * 0.3));
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(flt);
    flt.connect(g);
    g.connect(target);
    src.start(t0);
    src.stop(t0 + dur + 0.03);
  }

  // ---- Presentation Sound Effects ----

  public playLightGrow() {
    if (!this.canPlaySfx() || !this.sfxGain) return;
    this.tone(180, 0.85, 'sine', 0.16, this.sfxGain, 0, 740);
    this.tone(360, 0.72, 'triangle', 0.09, this.sfxGain, 0.12, 1180);
    this.filteredNoise(0.65, 0.08, 'bandpass', 500, 2800, 1.8, 0.05);
  }

  public playTitleReveal() {
    if (!this.canPlaySfx() || !this.sfxGain) return;
    this.tone(130.81, 0.34, 'sine', 0.32, this.sfxGain, 0, 58);
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((f, idx) => {
      this.tone(f, 0.42, 'triangle', 0.16, this.sfxGain!, idx * 0.055);
      this.tone(f * 1.5, 0.2, 'sine', 0.045, this.sfxGain!, idx * 0.055 + 0.02);
    });
  }

  public playLetterTick(index: number) {
    if (!this.canPlaySfx() || !this.sfxGain) return;
    const scale = [523.25, 587.33, 659.25, 783.99, 880.0];
    const base = scale[index % scale.length];
    this.tone(base * 1.25, 0.045, 'triangle', 0.05, this.sfxGain, 0, base * 1.4);
  }

  public playTransition(style: TransitionEffectType) {
    if (!this.canPlaySfx() || !this.sfxGain) return;
    if (style === 'leaf-sweep') {
      this.playNatureLeaves();
      return;
    }
    if (style === 'zoom-flash') {
      this.filteredNoise(0.36, 0.15, 'bandpass', 600, 3600, 1.3);
      this.tone(240, 0.28, 'sine', 0.16, this.sfxGain, 0, 620);
      return;
    }
    if (style === 'diagonal-wipe') {
      this.filteredNoise(0.28, 0.13, 'bandpass', 2400, 720, 1.1);
      this.tone(440, 0.16, 'triangle', 0.12, this.sfxGain, 0, 660);
      this.tone(660, 0.18, 'sine', 0.1, this.sfxGain, 0.06, 880);
      return;
    }
    this.filteredNoise(0.42, 0.12, 'bandpass', 850, 2600, 1.5);
    this.tone(392, 0.26, 'sine', 0.12, this.sfxGain, 0.03, 587.33);
  }

  public playNatureLeaves() {
    if (!this.canPlaySfx() || !this.sfxGain) return;
    this.filteredNoise(0.58, 0.14, 'bandpass', 1100, 3200, 1.9);
    this.tone(1560, 0.075, 'sine', 0.06, this.sfxGain, 0.12, 2040);
    this.tone(1820, 0.085, 'sine', 0.05, this.sfxGain, 0.22, 2320);
  }

  public playTitleImpact() {
    if (!this.canPlaySfx() || !this.sfxGain) return;
    this.tone(145, 0.19, 'sine', 0.26, this.sfxGain, 0, 52);
    this.tone(587.33, 0.22, 'triangle', 0.14, this.sfxGain, 0.02);
    this.tone(880.0, 0.28, 'sine', 0.1, this.sfxGain, 0.06);
  }

  public playPhotoPop(side: 'center' | 'left' | 'right' = 'center') {
    if (!this.canPlaySfx() || !this.sfxGain) return;
    const pitch = side === 'left' ? 523.25 : side === 'right' ? 659.25 : 587.33;
    this.filteredNoise(0.05, 0.1, 'highpass', 2400, 4800, 1.0);
    this.tone(pitch * 0.75, 0.14, 'triangle', 0.15, this.sfxGain, 0.01, pitch * 1.12);
    this.tone(pitch * 1.5, 0.16, 'sine', 0.065, this.sfxGain, 0.035);
  }

  public playButtonClick() {
    if (!this.canPlaySfx() || !this.sfxGain) return;
    this.tone(520, 0.055, 'triangle', 0.12, this.sfxGain, 0, 760);
  }

  public playFinaleWord(stepIndex: 0 | 1 | 2) {
    if (!this.canPlaySfx() || !this.sfxGain) return;
    if (stepIndex === 0) {
      this.tone(130.81, 0.55, 'sine', 0.22, this.sfxGain, 0, 98);
      this.tone(392.0, 0.55, 'triangle', 0.13, this.sfxGain, 0);
    } else if (stepIndex === 1) {
      this.tone(146.83, 0.55, 'sine', 0.24, this.sfxGain, 0, 110);
      this.tone(440.0, 0.55, 'triangle', 0.14, this.sfxGain, 0);
    } else {
      this.tone(130.81, 0.95, 'sine', 0.3, this.sfxGain, 0, 65.41);
      [261.63, 392.0, 523.25, 659.25, 783.99, 1174.66].forEach((f, idx) => {
        this.tone(f, 1.25, idx < 3 ? 'triangle' : 'sine', 0.11, this.sfxGain!, idx * 0.035);
      });
    }
  }

  public playEnterGame() {
    if (!this.canPlaySfx() || !this.sfxGain) return;
    [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, idx) => {
      this.tone(f, 0.36, 'triangle', 0.16, this.sfxGain!, idx * 0.048);
    });
  }

  public dispose() {
    this.disposed = true;
    if (this.ctx) {
      void this.ctx.close().catch(() => {});
      this.ctx = null;
    }
    this.masterGain = null;
    this.sfxGain = null;
    this.noiseBuffer = null;
  }
}
