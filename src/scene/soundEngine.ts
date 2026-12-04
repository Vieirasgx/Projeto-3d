import { KickType, SoundTrackId } from './data';

/**
 * Procedural Web Audio synthesizer for ambient school soundtracks and rich SFX.
 * Zero external audio assets required.
 */
export class SoundEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;

  private track: SoundTrackId = 'manha';
  private muted = false;
  private volume = 0.55;
  private stepTimer: number | null = null;
  private stepIndex = 0;

  private ensureContext(): AudioContext | null {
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

        this.musicGain = this.ctx.createGain();
        this.musicGain.gain.value = 0.24;
        this.musicGain.connect(this.masterGain);

        this.sfxGain = this.ctx.createGain();
        this.sfxGain.gain.value = 0.52;
        this.sfxGain.connect(this.masterGain);

        // Pre-compute 1.2s white noise buffer for splash, spray & shaker SFX
        const sr = this.ctx.sampleRate;
        const buf = this.ctx.createBuffer(1, Math.floor(sr * 1.2), sr);
        const ch = buf.getChannelData(0);
        for (let i = 0; i < ch.length; i++) {
          ch[i] = Math.random() * 2 - 1;
        }
        this.noiseBuffer = buf;
      }
      if (this.ctx.state === 'suspended') {
        void this.ctx.resume();
      }
      return this.ctx;
    } catch {
      return null;
    }
  }

  public unlock() {
    this.ensureContext();
    if (this.track !== 'off' && !this.muted && this.stepTimer === null) {
      this.startLoop();
    }
  }

  public setTrack(track: SoundTrackId) {
    this.track = track;
    this.stepIndex = 0;
    this.stopLoop();
    if (track !== 'off' && !this.muted) {
      this.ensureContext();
      this.startLoop();
    }
  }

  public getTrack(): SoundTrackId {
    return this.track;
  }

  public setMuted(muted: boolean) {
    this.muted = muted;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(muted ? 0 : this.volume, this.ctx.currentTime, 0.04);
    }
    if (muted) {
      this.stopLoop();
    } else if (this.track !== 'off') {
      this.ensureContext();
      this.startLoop();
    }
  }

  public isMuted(): boolean {
    return this.muted;
  }

  private startLoop() {
    this.stopLoop();
    if (this.track === 'off' || this.muted) return;
    const intervalMs = this.track === 'quadra' ? 280 : this.track === 'manha' ? 420 : 950;
    this.stepTimer = window.setInterval(() => {
      if (!this.ctx || this.ctx.state !== 'running' || this.muted) return;
      this.tickMusic();
    }, intervalMs);
  }

  private stopLoop() {
    if (this.stepTimer !== null) {
      clearInterval(this.stepTimer);
      this.stepTimer = null;
    }
  }

  private playTone(
    freq: number,
    duration: number,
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
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) {
      osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + duration);
    }
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(vol, t0 + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);
    osc.connect(g);
    g.connect(dest);
    osc.start(t0);
    osc.stop(t0 + duration + 0.02);
  }

  private tickMusic() {
    if (!this.musicGain) return;
    const step = this.stepIndex++;

    if (this.track === 'manha') {
      // Warm acoustic marimba / kalimba pattern in Cmaj9 / Fmaj7
      const chords = [
        [261.63, 329.63, 392.0, 493.88, 587.33], // Cmaj9
        [174.61, 220.0, 261.63, 329.63, 392.0], // Fmaj9
        [220.0, 261.63, 329.63, 392.0, 493.88], // Am9
        [196.0, 246.94, 293.66, 392.0, 440.0], // G6
      ];
      const bar = Math.floor(step / 8) % chords.length;
      const noteIdx = [0, 2, 3, 4, 2, 3, 1, 4][step % 8];
      const freq = chords[bar][noteIdx];
      this.playTone(freq, 0.55, 'sine', 0.22, this.musicGain);
      this.playTone(freq * 2, 0.22, 'triangle', 0.04, this.musicGain);
      if (step % 8 === 0) {
        this.playTone(chords[bar][0] * 0.5, 1.4, 'triangle', 0.16, this.musicGain);
      }
    } else if (this.track === 'quadra') {
      // Upbeat friendly lo-fi groove
      const bass = [130.81, 0, 130.81, 146.83, 164.81, 0, 196.0, 164.81];
      const lead = [523.25, 0, 659.25, 587.33, 523.25, 783.99, 0, 659.25];
      const i = step % 8;
      if (bass[i] > 0) {
        this.playTone(bass[i], 0.24, 'triangle', 0.25, this.musicGain);
      }
      if (lead[i] > 0 && (step % 16 < 12 || i % 2 === 0)) {
        this.playTone(lead[i], 0.22, 'sine', 0.14, this.musicGain);
      }
      // Soft hi-hat pulse
      if (step % 2 === 1 && this.noiseBuffer && this.ctx) {
        const src = this.ctx.createBufferSource();
        src.buffer = this.noiseBuffer;
        const hp = this.ctx.createBiquadFilter();
        hp.type = 'highpass';
        hp.frequency.value = 5500;
        const g = this.ctx.createGain();
        const t0 = this.ctx.currentTime;
        g.gain.setValueAtTime(0.05, t0);
        g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.05);
        src.connect(hp);
        hp.connect(g);
        g.connect(this.musicGain);
        src.start(t0);
        src.stop(t0 + 0.06);
      }
    } else if (this.track === 'natureza') {
      // Calm garden pad & occasional gentle bird chirp
      const notes = [293.66, 369.99, 440.0, 587.33, 659.25]; // D major pentatonic
      if (step % 2 === 0) {
        const f = notes[(step * 3) % notes.length];
        this.playTone(f, 1.7, 'sine', 0.14, this.musicGain);
      }
      if (step % 5 === 2) {
        const base = 1480 + (step % 3) * 180;
        this.playTone(base, 0.08, 'sine', 0.06, this.musicGain, 0, base * 1.28);
        this.playTone(base * 1.15, 0.09, 'sine', 0.05, this.musicGain, 0.11, base * 1.42);
      }
    }
  }

  // ---- Rich Sound Effects ----
  public playDoor() {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain || this.muted) return;
    this.playTone(170, 0.09, 'triangle', 0.22, this.sfxGain, 0, 110);
    this.playTone(320, 0.05, 'sine', 0.12, this.sfxGain, 0.04, 240);
  }

  public playLocked() {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain || this.muted) return;
    this.playTone(145, 0.06, 'square', 0.09, this.sfxGain, 0);
    this.playTone(120, 0.07, 'square', 0.08, this.sfxGain, 0.07);
  }

  public playKick(kind: KickType = 'forte') {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain || this.muted) return;
    if (kind === 'fraco') {
      this.playTone(195, 0.085, 'sine', 0.22, this.sfxGain, 0, 78);
      return;
    }
    if (kind === 'cavadinha') {
      this.playTone(145, 0.09, 'sine', 0.24, this.sfxGain, 0, 88);
      this.playTone(255, 0.14, 'triangle', 0.19, this.sfxGain, 0.015, 480);
      return;
    }
    this.playTone(150, 0.15, 'sine', 0.44, this.sfxGain, 0, 44);
    this.playTone(230, 0.08, 'triangle', 0.18, this.sfxGain, 0, 92);
  }

  public playSparkCharge() {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain || this.muted) return;
    this.playTone(320, 0.28, 'triangle', 0.16, this.sfxGain, 0, 880);
    this.playTone(640, 0.22, 'sine', 0.12, this.sfxGain, 0.06, 1320);
  }

  public playPowerKick() {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain || this.muted) return;
    this.playTone(135, 0.24, 'sine', 0.52, this.sfxGain, 0, 38);
    this.playTone(260, 0.14, 'triangle', 0.28, this.sfxGain, 0, 90);
    if (this.noiseBuffer) {
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 1800;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.32, ctx.currentTime);
      g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.18);
      src.connect(lp);
      lp.connect(g);
      g.connect(this.sfxGain);
      src.start(ctx.currentTime);
      src.stop(ctx.currentTime + 0.19);
    }
  }

  public playGoalFanfare() {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain || this.muted) return;
    [523.25, 659.25, 783.99, 1046.5].forEach((f, idx) => {
      this.playTone(f, 0.35, 'triangle', 0.22, this.sfxGain!, idx * 0.08);
    });
  }

  public playTeamGoal() {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain || this.muted) return;
    [440, 554.37, 659.25].forEach((f, idx) => {
      this.playTone(f, 0.26, 'sine', 0.16, this.sfxGain!, idx * 0.07);
    });
  }

  public playOwnGoal() {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain || this.muted) return;
    [349.23, 311.13, 277.18, 220].forEach((f, idx) => {
      this.playTone(f, 0.24, 'sawtooth', 0.11, this.sfxGain!, idx * 0.13, f * 0.92);
    });
  }

  public playWater() {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain || this.muted) return;
    if (this.noiseBuffer) {
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(1400, ctx.currentTime);
      bp.frequency.linearRampToValueAtTime(2600, ctx.currentTime + 0.35);
      bp.Q.value = 1.6;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.001, ctx.currentTime);
      g.gain.linearRampToValueAtTime(0.24, ctx.currentTime + 0.05);
      g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.42);
      src.connect(bp);
      bp.connect(g);
      g.connect(this.sfxGain);
      src.start(ctx.currentTime);
      src.stop(ctx.currentTime + 0.45);
    }
    this.playTone(587.33, 0.25, 'sine', 0.14, this.sfxGain, 0.06);
  }

  public playCompost() {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain || this.muted) return;
    this.playTone(329.63, 0.18, 'triangle', 0.2, this.sfxGain, 0);
    this.playTone(440, 0.2, 'triangle', 0.2, this.sfxGain, 0.09);
    this.playTone(554.37, 0.28, 'sine', 0.18, this.sfxGain, 0.18);
  }

  public playSpray() {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain || this.muted || !this.noiseBuffer) return;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 3400;
    bp.Q.value = 1.1;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.14, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.09);
    src.connect(bp);
    bp.connect(g);
    g.connect(this.sfxGain);
    src.start(ctx.currentTime);
    src.stop(ctx.currentTime + 0.1);
  }

  public playShutter() {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain || this.muted) return;
    this.playTone(1200, 0.04, 'triangle', 0.2, this.sfxGain, 0, 420);
    this.playTone(880, 0.05, 'triangle', 0.18, this.sfxGain, 0.05, 320);
  }

  public playMissionComplete() {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain || this.muted) return;
    [440, 554.37, 659.25, 880].forEach((f, i) => {
      this.playTone(f, 0.28, 'sine', 0.22, this.sfxGain!, i * 0.07);
    });
  }

  public playAdminUnlock() {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain || this.muted) return;
    [392, 493.88, 587.33, 783.99, 987.77, 1174.66].forEach((f, i) => {
      this.playTone(f, 0.38, 'triangle', 0.22, this.sfxGain!, i * 0.065);
    });
  }

  public playChime() {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain || this.muted) return;
    this.playTone(587.33, 0.2, 'sine', 0.15, this.sfxGain, 0);
    this.playTone(783.99, 0.26, 'sine', 0.14, this.sfxGain, 0.07);
  }

  public playSchoolBell() {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain || this.muted) return;
    [0, 0.16, 0.32].forEach((delay) => {
      this.playTone(987.77, 0.45, 'triangle', 0.22, this.sfxGain!, delay);
      this.playTone(1479.98, 0.38, 'sine', 0.14, this.sfxGain!, delay);
      this.playTone(2217.46, 0.22, 'sine', 0.06, this.sfxGain!, delay);
    });
  }

  public playJump() {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain || this.muted) return;
    this.playTone(210, 0.12, 'sine', 0.14, this.sfxGain, 0, 390);
  }

  public playWhistle() {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain || this.muted) return;
    this.playTone(2680, 0.22, 'sine', 0.14, this.sfxGain, 0, 2820);
    this.playTone(2760, 0.18, 'triangle', 0.06, this.sfxGain, 0.04, 2650);
  }

  public playSeedCollect() {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain || this.muted) return;
    [659.25, 880, 1174.66].forEach((f, i) => {
      this.playTone(f, 0.22, 'triangle', 0.18, this.sfxGain!, i * 0.055);
    });
  }

  public playStarVote() {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain || this.muted) return;
    this.playTone(587.33, 0.18, 'sine', 0.16, this.sfxGain, 0);
    this.playTone(880, 0.26, 'sine', 0.16, this.sfxGain, 0.06);
  }

  public playSit() {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain || this.muted) return;
    this.playTone(220, 0.08, 'triangle', 0.12, this.sfxGain, 0, 170);
  }

  public playGoalkeeperSave(epic = false) {
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain || this.muted) return;
    // Punchy leather glove thump + deflection snap
    this.playTone(155, 0.13, 'triangle', epic ? 0.38 : 0.24, this.sfxGain, 0, 72);
    if (this.noiseBuffer) {
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = epic ? 2400 : 1800;
      bp.Q.value = 1.2;
      const g = ctx.createGain();
      g.gain.setValueAtTime(epic ? 0.28 : 0.14, ctx.currentTime);
      g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.12);
      src.connect(bp);
      bp.connect(g);
      g.connect(this.sfxGain);
      src.start(ctx.currentTime);
      src.stop(ctx.currentTime + 0.13);
    }
    if (epic) {
      [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, idx) => {
        this.playTone(f, 0.32, 'triangle', 0.2, this.sfxGain!, 0.04 + idx * 0.055);
      });
    } else {
      this.playTone(587.33, 0.18, 'sine', 0.17, this.sfxGain, 0.04, 880);
      this.playTone(880, 0.22, 'triangle', 0.14, this.sfxGain, 0.11);
    }
  }

  public dispose() {
    this.stopLoop();
    if (this.ctx) {
      void this.ctx.close().catch(() => {});
      this.ctx = null;
    }
  }
}
