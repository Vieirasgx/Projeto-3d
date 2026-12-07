import {
  computeSyncedPositionMs,
  type RadioStateSnapshot,
  type RadioTrack,
} from '../shared/radioCatalog';

export type DirectRadioPlayerStatus =
  | 'idle'
  | 'loading'
  | 'playing'
  | 'paused'
  | 'needs_interaction'
  | 'youtube_active'
  | 'error';

export interface DirectRadioPlayerStatusInfo {
  status: DirectRadioPlayerStatus;
  message: string;
  activeTrackId: string | null;
}

export interface DirectRadioPlayerCallbacks {
  onStatusChange: (info: DirectRadioPlayerStatusInfo) => void;
  onDurationDetected?: (trackId: string, durationMs: number) => void;
  onTrackEnded?: (trackId: string) => void;
}

const DEFAULT_RADIO_VOLUME = 0.72;
const DRIFT_RESYNC_THRESHOLD_SEC = 2.5;

/**
 * Single-instance synchronized HTML5 `<audio>` player for CULTIVANDO FM.
 * - Plays ONLY one track at a time (uploaded files `/api/radio/audio/...` or validated HTTPS links).
 * - Automatically attempts immediate playback on arrival; if the browser blocks unmuted autoplay
 *   before user interaction, unlocks seamlessly on the very first click/tap/keypress.
 * - Individual `setLocalMuted` only mutes this browser tab and never touches other players or game SFX.
 * - Pauses cleanly whenever the active radio track is a YouTube link so two sources never overlap.
 */
export class DirectRadioPlayer {
  private readonly callbacks: DirectRadioPlayerCallbacks;
  private audio: HTMLAudioElement | null = null;
  private latestSnapshot: RadioStateSnapshot | null = null;
  private serverClockOffsetMs = 0;
  private localMuted = false;
  private loadedTrackId: string | null = null;
  private loadedSrc: string | null = null;
  private loadedStartedAt: number | null = null;
  private pendingSeekSec: number | null = null;
  private reportedDurations = new Set<string>();
  private gestureUnlockBound = false;
  private playAttemptSeq = 0;
  private disposed = false;
  private currentStatus: DirectRadioPlayerStatus = 'idle';

  private readonly onAudioLoadedMetadata = () => {
    if (this.disposed || !this.audio) return;
    const trackId = this.loadedTrackId;
    const dur = this.audio.duration;
    if (trackId && Number.isFinite(dur) && dur >= 2 && dur <= 6 * 3600) {
      const durMs = Math.round(dur * 1000);
      const key = `${trackId}:${Math.round(dur)}`;
      if (!this.reportedDurations.has(key)) {
        this.reportedDurations.add(key);
        this.callbacks.onDurationDetected?.(trackId, durMs);
      }
      if (this.pendingSeekSec !== null) {
        const clamped = Math.max(0, Math.min(dur - 0.4, this.pendingSeekSec));
        this.pendingSeekSec = null;
        try {
          if (Math.abs(this.audio.currentTime - clamped) > 0.8) {
            this.audio.currentTime = clamped;
          }
        } catch {
          // Ignore seek failures on unseekable streams
        }
      }
    }
  };

  private readonly onAudioPlaying = () => {
    if (this.disposed) return;
    this.detachGestureUnlock();
    this.emit('playing', 'Tocando ao vivo na CULTIVANDO FM.');
  };

  private readonly onAudioEnded = () => {
    if (this.disposed) return;
    const endedId = this.loadedTrackId;
    if (endedId) {
      this.callbacks.onTrackEnded?.(endedId);
    }
  };

  private readonly onAudioError = () => {
    if (this.disposed || !this.loadedTrackId) return;
    const snap = this.latestSnapshot;
    const track = snap?.catalog.find((t) => t.id === this.loadedTrackId);
    const label = track?.source === 'link'
      ? 'Não foi possível carregar este link de áudio (verifique se é um arquivo/stream direto acessível).'
      : 'Não foi possível reproduzir o arquivo de áudio.';
    this.emit('error', label);
  };

  private readonly onWindowUserGesture = () => {
    if (this.disposed) return;
    void this.activateFromUserGesture();
  };

  private readonly onVisibilityChange = () => {
    if (this.disposed || document.visibilityState !== 'visible') return;
    if (this.latestSnapshot?.isPlaying && this.audio && this.loadedSrc && !this.audio.paused) {
      this.resyncPositionIfNeeded(this.latestSnapshot);
    }
  };

  constructor(callbacks: DirectRadioPlayerCallbacks) {
    this.callbacks = callbacks;
    if (typeof window !== 'undefined' && typeof Audio !== 'undefined') {
      const el = new Audio();
      el.preload = 'auto';
      el.loop = false;
      el.volume = DEFAULT_RADIO_VOLUME;
      el.setAttribute('playsinline', 'true');
      el.addEventListener('loadedmetadata', this.onAudioLoadedMetadata);
      el.addEventListener('playing', this.onAudioPlaying);
      el.addEventListener('ended', this.onAudioEnded);
      el.addEventListener('error', this.onAudioError);
      this.audio = el;
      if (typeof document !== 'undefined') {
        document.addEventListener('visibilitychange', this.onVisibilityChange);
      }
    }
  }

  private emit(status: DirectRadioPlayerStatus, message: string): void {
    this.currentStatus = status;
    this.callbacks.onStatusChange({
      status,
      message,
      activeTrackId: this.loadedTrackId,
    });
  }

  private attachGestureUnlock(): void {
    if (this.gestureUnlockBound || typeof window === 'undefined') return;
    this.gestureUnlockBound = true;
    window.addEventListener('pointerdown', this.onWindowUserGesture, { capture: true, passive: true });
    window.addEventListener('keydown', this.onWindowUserGesture, { capture: true, passive: true });
    window.addEventListener('touchstart', this.onWindowUserGesture, { capture: true, passive: true });
  }

  private detachGestureUnlock(): void {
    if (!this.gestureUnlockBound || typeof window === 'undefined') return;
    this.gestureUnlockBound = false;
    window.removeEventListener('pointerdown', this.onWindowUserGesture, true);
    window.removeEventListener('keydown', this.onWindowUserGesture, true);
    window.removeEventListener('touchstart', this.onWindowUserGesture, true);
  }

  private isSafePlayableSrc(track: RadioTrack): string | null {
    if (track.source === 'file' && track.audioUrl) {
      if (/^\/api\/radio\/audio\/[a-f0-9]{32}\.(mp3|wav|ogg|m4a|aac|webm|flac)$/.test(track.audioUrl)) {
        return track.audioUrl;
      }
      return null;
    }
    if (track.source === 'link' && track.audioUrl) {
      try {
        const u = new URL(track.audioUrl);
        return u.protocol === 'https:' ? u.toString() : null;
      } catch {
        return null;
      }
    }
    return null;
  }

  private getEstimatedServerNow(): number {
    return Date.now() + this.serverClockOffsetMs;
  }

  private stopAudioElement(): void {
    this.playAttemptSeq++;
    if (!this.audio) return;
    try {
      this.audio.pause();
    } catch {
      // Ignore pause errors
    }
    if (this.loadedSrc) {
      this.audio.removeAttribute('src');
      try {
        this.audio.load();
      } catch {
        // Ignore reset errors
      }
    }
    this.loadedSrc = null;
    this.loadedTrackId = null;
    this.loadedStartedAt = null;
    this.pendingSeekSec = null;
  }

  public setLocalMuted(muted: boolean): void {
    this.localMuted = Boolean(muted);
    if (!this.audio) return;
    this.audio.muted = this.localMuted;
    this.audio.volume = this.localMuted ? 0 : DEFAULT_RADIO_VOLUME;
    if (!this.localMuted && this.latestSnapshot?.isPlaying) {
      void this.tryPlayActiveAudio();
    }
  }

  public async activateFromUserGesture(): Promise<boolean> {
    if (this.disposed || !this.latestSnapshot) return false;
    const snap = this.latestSnapshot;
    const track = snap.catalog.find((t) => t.id === snap.currentTrackId) ?? null;
    if (!snap.isPlaying || !track || track.source === 'youtube') {
      this.detachGestureUnlock();
      return false;
    }
    if (!this.audio) return false;
    this.resyncPositionIfNeeded(snap);
    return this.tryPlayActiveAudio();
  }

  private resyncPositionIfNeeded(snap: RadioStateSnapshot, forceSeek = false): void {
    if (!this.audio) return;
    const targetSec = computeSyncedPositionMs(snap, this.getEstimatedServerNow()) / 1000;
    const dur = this.audio.duration;
    if (Number.isFinite(dur) && dur > 1) {
      const clamped = Math.max(0, Math.min(dur - 0.35, targetSec));
      const threshold = forceSeek ? 0.35 : DRIFT_RESYNC_THRESHOLD_SEC;
      if (Math.abs(this.audio.currentTime - clamped) > threshold) {
        try {
          this.audio.currentTime = clamped;
        } catch {
          // Ignore unseekable media
        }
      }
    } else if (this.audio.readyState < 1) {
      this.pendingSeekSec = targetSec;
    }
  }

  private async tryPlayActiveAudio(): Promise<boolean> {
    if (this.disposed || !this.audio || !this.loadedSrc) return false;
    const seq = ++this.playAttemptSeq;
    const attemptTrackId = this.loadedTrackId;
    this.audio.muted = this.localMuted;
    this.audio.volume = this.localMuted ? 0 : DEFAULT_RADIO_VOLUME;
    try {
      const p = this.audio.play();
      if (p) await p;
      // Abort stale play() resolution if track switched, paused, or disposed mid-flight
      if (
        this.disposed ||
        seq !== this.playAttemptSeq ||
        this.loadedTrackId !== attemptTrackId ||
        !this.latestSnapshot?.isPlaying
      ) {
        if (this.audio && (!this.latestSnapshot?.isPlaying || this.loadedTrackId !== attemptTrackId)) {
          try {
            this.audio.pause();
          } catch {
            // Ignore pause error
          }
        }
        return false;
      }
      this.detachGestureUnlock();
      this.emit('playing', 'Tocando ao vivo na CULTIVANDO FM.');
      return true;
    } catch (err) {
      if (this.disposed || seq !== this.playAttemptSeq) return false;
      const name =
        typeof err === 'object' && err !== null && 'name' in err
          ? String((err as { name?: unknown }).name)
          : '';
      if (name === 'AbortError') return false;
      if (name === 'NotAllowedError') {
        this.attachGestureUnlock();
        this.emit(
          'needs_interaction',
          'Clique em qualquer lugar para liberar o áudio da rádio no navegador.'
        );
        return false;
      }
      this.emit('error', 'Não foi possível iniciar o áudio desta faixa.');
      return false;
    }
  }

  public async sync(snapshot: RadioStateSnapshot, localMuted: boolean): Promise<void> {
    if (this.disposed) return;
    this.latestSnapshot = snapshot;
    this.localMuted = Boolean(localMuted);
    if (Number.isFinite(snapshot.serverNow) && snapshot.serverNow > 0) {
      this.serverClockOffsetMs = snapshot.serverNow - Date.now();
    }

    const track = snapshot.catalog.find((t) => t.id === snapshot.currentTrackId) ?? null;

    if (!track) {
      this.detachGestureUnlock();
      this.stopAudioElement();
      this.emit('idle', 'Nenhuma música cadastrada na rádio ainda.');
      return;
    }

    // YouTube links are rendered by the dedicated privacy-enhanced iframe so <audio> stays stopped
    if (track.source === 'youtube') {
      this.detachGestureUnlock();
      this.stopAudioElement();
      this.emit(
        snapshot.isPlaying ? 'youtube_active' : 'paused',
        snapshot.isPlaying
          ? `Link do YouTube ativo: ${track.title}`
          : 'Rádio pausada pelo administrador.'
      );
      return;
    }

    const safeSrc = this.isSafePlayableSrc(track);
    if (!safeSrc || !this.audio) {
      this.stopAudioElement();
      this.emit('error', 'Endereço de áudio inválido ou não suportado.');
      return;
    }

    const trackChanged = this.loadedTrackId !== track.id || this.loadedSrc !== safeSrc;
    const restartedSameTrack =
      !trackChanged &&
      snapshot.isPlaying &&
      this.loadedStartedAt !== null &&
      snapshot.startedAt !== this.loadedStartedAt &&
      snapshot.pausedPositionMs === 0;
    const targetSec = computeSyncedPositionMs(snapshot, this.getEstimatedServerNow()) / 1000;

    if (trackChanged) {
      this.playAttemptSeq++;
      this.loadedTrackId = track.id;
      this.loadedSrc = safeSrc;
      this.loadedStartedAt = snapshot.startedAt;
      this.pendingSeekSec = targetSec;
      this.audio.muted = this.localMuted;
      this.audio.volume = this.localMuted ? 0 : DEFAULT_RADIO_VOLUME;
      this.audio.src = safeSrc;
      this.audio.load();
      if (snapshot.isPlaying) {
        this.emit('loading', `Carregando: ${track.title}...`);
      }
    } else {
      this.loadedStartedAt = snapshot.startedAt;
      this.audio.muted = this.localMuted;
      this.audio.volume = this.localMuted ? 0 : DEFAULT_RADIO_VOLUME;
      this.resyncPositionIfNeeded(snapshot, restartedSameTrack);
    }

    if (!snapshot.isPlaying) {
      this.playAttemptSeq++;
      this.detachGestureUnlock();
      try {
        this.audio.pause();
      } catch {
        // Ignore pause error
      }
      if (this.currentStatus !== 'paused') {
        this.emit('paused', 'Rádio pausada pelo administrador.');
      }
      return;
    }

    if (trackChanged || restartedSameTrack || this.audio.paused) {
      await this.tryPlayActiveAudio();
    }
  }

  public dispose(): void {
    this.disposed = true;
    this.detachGestureUnlock();
    if (typeof document !== 'undefined') {
      document.removeEventListener('visibilitychange', this.onVisibilityChange);
    }
    if (this.audio) {
      this.audio.removeEventListener('loadedmetadata', this.onAudioLoadedMetadata);
      this.audio.removeEventListener('playing', this.onAudioPlaying);
      this.audio.removeEventListener('ended', this.onAudioEnded);
      this.audio.removeEventListener('error', this.onAudioError);
      this.stopAudioElement();
      this.audio = null;
    }
  }
}
