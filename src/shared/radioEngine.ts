import {
  buildUploadedAudioUrl,
  buildYouTubeWatchUrl,
  classifySubmittedMusicLink,
  deriveTitleFromFilename,
  deriveTitleFromUrl,
  isValidUploadedFileId,
  MAX_CATALOG_TRACKS,
  type PersistedRadioState,
  type RadioPlaybackMode,
  type RadioStateSnapshot,
  type RadioTrack,
} from './radioCatalog.ts';

function cleanStr(raw: unknown, maxLen: number): string {
  return String(raw ?? '')
    .replace(/[\u0000-\u0009\u000b-\u001f<>]/g, '')
    .trim()
    .slice(0, maxLen);
}

/** Unbiased Fisher-Yates shuffle returning a new array. */
export function fisherYatesShuffle<T>(items: readonly T[], rng: () => number = Math.random): T[] {
  const arr = items.slice();
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = arr[i];
    arr[i] = arr[j];
    arr[j] = tmp;
  }
  return arr;
}

export interface AddLinkTrackInput {
  url: string;
  title?: string;
  artist?: string;
  durationMs?: number;
}

export interface AddUploadedTrackInput {
  fileId: string;
  originalFilename: string;
  fileSizeBytes: number;
  title?: string;
  artist?: string;
  durationMs?: number;
}

export interface EditTrackInput {
  id: string;
  title?: string;
  artist?: string;
  url?: string;
  durationMs?: number;
  enabled?: boolean;
}

export interface RadioActionResult {
  ok: boolean;
  error?: string;
  track?: RadioTrack;
  removedFileId?: string;
  removedFileIds?: string[];
}

export interface RadioStationEngineOptions {
  rng?: () => number;
  now?: number;
  persisted?: PersistedRadioState | null;
}

/**
 * Authoritative CULTIVANDO FM radio engine (direct audio files + validated links).
 * Strictly enforces:
 * - Zero Spotify dependency.
 * - Single active track at a time.
 * - Automatic playback as soon as tracks exist so every player hears the room music upon entering.
 * - Fisher-Yates shuffle without premature repeat or back-to-back cycle-boundary repeat.
 */
export class RadioStationEngine {
  private readonly rng: () => number;
  private catalog: RadioTrack[] = [];
  private mode: RadioPlaybackMode = 'shuffle';
  private isPlaying = false;
  private currentTrackId: string | null = null;
  private startedAt: number;
  private pausedPositionMs = 0;
  private shuffleQueue: string[] = [];
  private playedInCycle: string[] = [];
  private cycleNumber = 1;
  private updatedBy = 'Sistema';
  private updatedAt: number;
  private seq = 1;

  constructor(options: RadioStationEngineOptions = {}) {
    this.rng = options.rng ?? Math.random;
    const now = options.now ?? Date.now();
    this.startedAt = now;
    this.updatedAt = now;

    if (options.persisted) {
      this.loadPersistedState(options.persisted, now);
    }
  }

  public getEligibleTracks(): RadioTrack[] {
    return this.catalog.filter((t) => t.enabled);
  }

  public getTrackById(id: string | null | undefined): RadioTrack | null {
    if (!id) return null;
    return this.catalog.find((t) => t.id === id) ?? null;
  }

  public getReferencedFileIds(): Set<string> {
    const set = new Set<string>();
    for (const t of this.catalog) {
      if (t.source === 'file' && t.fileId && isValidUploadedFileId(t.fileId)) {
        set.add(t.fileId);
      }
    }
    return set;
  }

  private normalizeOrder(): void {
    this.catalog.forEach((t, idx) => {
      t.order = idx + 1;
    });
  }

  private rebuildShuffleQueue(avoidFirstId: string | null): void {
    const eligibleIds = this.getEligibleTracks().map((t) => t.id);
    if (eligibleIds.length === 0) {
      this.shuffleQueue = [];
      return;
    }
    const shuffled = fisherYatesShuffle(eligibleIds, this.rng);
    if (avoidFirstId && shuffled.length > 1 && shuffled[0] === avoidFirstId) {
      const swapIdx = 1 + Math.floor(this.rng() * (shuffled.length - 1));
      const tmp = shuffled[0];
      shuffled[0] = shuffled[swapIdx];
      shuffled[swapIdx] = tmp;
    }
    this.shuffleQueue = shuffled;
  }

  private syncQueueWithCatalog(): void {
    const eligibleSet = new Set(this.getEligibleTracks().map((t) => t.id));
    this.shuffleQueue = this.shuffleQueue.filter((id) => eligibleSet.has(id));
    this.playedInCycle = this.playedInCycle.filter((id) => eligibleSet.has(id));

    const tracked = new Set([...this.shuffleQueue, ...this.playedInCycle]);
    if (this.currentTrackId && eligibleSet.has(this.currentTrackId)) {
      tracked.add(this.currentTrackId);
    }
    const missing = [...eligibleSet].filter((id) => !tracked.has(id));
    if (missing.length > 0) {
      this.shuffleQueue.push(...fisherYatesShuffle(missing, this.rng));
    }
  }

  private pickNextTrackId(): string | null {
    const eligible = this.getEligibleTracks();
    if (eligible.length === 0) return null;

    if (this.mode === 'sequential') {
      if (!this.currentTrackId) return eligible[0].id;
      const idx = eligible.findIndex((t) => t.id === this.currentTrackId);
      if (idx === -1 || idx + 1 >= eligible.length) {
        if (idx + 1 >= eligible.length && this.currentTrackId) {
          this.cycleNumber += 1;
        }
        return eligible[0].id;
      }
      return eligible[idx + 1].id;
    }

    this.syncQueueWithCatalog();

    if (this.shuffleQueue.length === 0) {
      this.playedInCycle = [];
      this.cycleNumber += 1;
      this.rebuildShuffleQueue(this.currentTrackId);
    }

    if (
      this.currentTrackId &&
      this.shuffleQueue.length > 1 &&
      this.shuffleQueue[0] === this.currentTrackId
    ) {
      const swapIdx = this.shuffleQueue.findIndex((id) => id !== this.currentTrackId);
      if (swapIdx > 0) {
        const tmp = this.shuffleQueue[0];
        this.shuffleQueue[0] = this.shuffleQueue[swapIdx];
        this.shuffleQueue[swapIdx] = tmp;
      }
    }

    return this.shuffleQueue.shift() ?? eligible[0].id;
  }

  private startTrack(trackId: string, now: number, actor: string): void {
    this.currentTrackId = trackId;
    this.isPlaying = true;
    this.startedAt = now;
    this.pausedPositionMs = 0;
    this.shuffleQueue = this.shuffleQueue.filter((id) => id !== trackId);
    if (!this.playedInCycle.includes(trackId)) {
      this.playedInCycle.push(trackId);
    }
    this.updatedBy = actor;
    this.updatedAt = now;
  }

  public advanceToNext(now: number, actor: string, manual = false): RadioActionResult {
    const nextId = this.pickNextTrackId();
    if (!nextId) {
      this.isPlaying = false;
      this.currentTrackId = null;
      this.pausedPositionMs = 0;
      this.updatedBy = actor;
      this.updatedAt = now;
      return {
        ok: false,
        error: 'Nenhuma música ativa na rádio. Envie um arquivo ou adicione um link.',
      };
    }
    this.startTrack(nextId, now, manual ? actor : 'CULTIVANDO FM');
    return { ok: true, track: this.getTrackById(nextId) ?? undefined };
  }

  public selectTrack(trackId: string, now: number, actor: string): RadioActionResult {
    const track = this.getTrackById(trackId);
    if (!track) {
      return { ok: false, error: 'Música não encontrada na playlist.' };
    }
    if (!track.enabled) {
      track.enabled = true;
    }
    this.startTrack(track.id, now, actor);
    return { ok: true, track };
  }

  public pause(now: number, actor: string): RadioActionResult {
    if (!this.isPlaying) {
      return { ok: true };
    }
    const track = this.getTrackById(this.currentTrackId);
    const elapsed = Math.max(0, now - this.startedAt);
    const nextPos = this.pausedPositionMs + elapsed;
    this.pausedPositionMs =
      track && track.durationMs > 0 ? Math.min(track.durationMs, nextPos) : nextPos;
    this.isPlaying = false;
    this.startedAt = now;
    this.updatedBy = actor;
    this.updatedAt = now;
    return { ok: true };
  }

  public resume(now: number, actor: string): RadioActionResult {
    const current = this.getTrackById(this.currentTrackId);
    if (!current || !current.enabled) {
      return this.advanceToNext(now, actor, true);
    }
    if (current.durationMs > 0 && this.pausedPositionMs >= current.durationMs - 500) {
      this.pausedPositionMs = 0;
    }
    this.isPlaying = true;
    this.startedAt = now;
    this.updatedBy = actor;
    this.updatedAt = now;
    return { ok: true, track: current };
  }

  public setMode(mode: RadioPlaybackMode, now: number, actor: string): RadioActionResult {
    this.mode = mode === 'sequential' ? 'sequential' : 'shuffle';
    if (this.mode === 'shuffle') {
      this.playedInCycle = this.currentTrackId ? [this.currentTrackId] : [];
      this.rebuildShuffleQueue(this.currentTrackId);
      if (this.currentTrackId) {
        this.shuffleQueue = this.shuffleQueue.filter((id) => id !== this.currentTrackId);
      }
    }
    this.updatedBy = actor;
    this.updatedAt = now;
    return { ok: true };
  }

  public reshuffle(now: number, actor: string): RadioActionResult {
    this.playedInCycle = this.currentTrackId ? [this.currentTrackId] : [];
    this.rebuildShuffleQueue(this.currentTrackId);
    if (this.currentTrackId) {
      this.shuffleQueue = this.shuffleQueue.filter((id) => id !== this.currentTrackId);
    }
    this.updatedBy = actor;
    this.updatedAt = now;
    return { ok: true };
  }

  public addUploadedTrack(
    input: AddUploadedTrackInput,
    now: number,
    actor: string
  ): RadioActionResult {
    if (this.catalog.length >= MAX_CATALOG_TRACKS) {
      return { ok: false, error: `Limite de ${MAX_CATALOG_TRACKS} músicas na rádio atingido.` };
    }
    if (!isValidUploadedFileId(input.fileId)) {
      return { ok: false, error: 'Identificador do arquivo de áudio inválido.' };
    }
    const origName = cleanStr(input.originalFilename, 120) || input.fileId;
    const title = cleanStr(input.title, 80) || deriveTitleFromFilename(origName);
    const artist = cleanStr(input.artist, 80) || 'Arquivo enviado';
    const durationMs =
      typeof input.durationMs === 'number' && Number.isFinite(input.durationMs)
        ? Math.max(0, Math.min(6 * 3_600_000, Math.round(input.durationMs)))
        : 0;
    const fileSizeBytes = Math.max(0, Math.round(Number(input.fileSizeBytes) || 0));

    const track: RadioTrack = {
      id: `rf_${now.toString(36)}_${this.seq++}`,
      order: this.catalog.length + 1,
      title,
      artist,
      source: 'file',
      audioUrl: buildUploadedAudioUrl(input.fileId),
      fileId: input.fileId,
      originalFilename: origName,
      fileSizeBytes,
      durationMs,
      enabled: true,
      addedBy: cleanStr(actor, 24) || 'Admin',
      addedAt: now,
    };

    this.catalog.push(track);
    this.normalizeOrder();

    // Auto-start immediately if nothing is playing so everyone entering hears music right away
    if (!this.currentTrackId) {
      this.startTrack(track.id, now, actor);
    } else {
      this.shuffleQueue.push(track.id);
      this.updatedBy = actor;
      this.updatedAt = now;
    }

    return { ok: true, track };
  }

  public addLinkTrack(input: AddLinkTrackInput, now: number, actor: string): RadioActionResult {
    if (this.catalog.length >= MAX_CATALOG_TRACKS) {
      return { ok: false, error: `Limite de ${MAX_CATALOG_TRACKS} músicas na rádio atingido.` };
    }
    const classified = classifySubmittedMusicLink(input.url);
    if (!classified.ok) {
      return { ok: false, error: classified.error };
    }

    const durationMs =
      typeof input.durationMs === 'number' && Number.isFinite(input.durationMs)
        ? Math.max(0, Math.min(6 * 3_600_000, Math.round(input.durationMs)))
        : 0;

    const track: RadioTrack =
      classified.source === 'youtube'
        ? {
            id: `ry_${now.toString(36)}_${this.seq++}`,
            order: this.catalog.length + 1,
            title: cleanStr(input.title, 80) || 'Vídeo do YouTube',
            artist: cleanStr(input.artist, 80) || 'YouTube',
            source: 'youtube',
            youtubeId: classified.youtubeId,
            externalUrl: classified.externalUrl,
            durationMs,
            enabled: true,
            addedBy: cleanStr(actor, 24) || 'Admin',
            addedAt: now,
          }
        : {
            id: `rl_${now.toString(36)}_${this.seq++}`,
            order: this.catalog.length + 1,
            title: cleanStr(input.title, 80) || deriveTitleFromUrl(classified.audioUrl),
            artist: cleanStr(input.artist, 80) || 'Link de áudio',
            source: 'link',
            audioUrl: classified.audioUrl,
            externalUrl: classified.externalUrl,
            durationMs,
            enabled: true,
            addedBy: cleanStr(actor, 24) || 'Admin',
            addedAt: now,
          };

    this.catalog.push(track);
    this.normalizeOrder();

    if (!this.currentTrackId) {
      this.startTrack(track.id, now, actor);
    } else {
      this.shuffleQueue.push(track.id);
      this.updatedBy = actor;
      this.updatedAt = now;
    }

    return { ok: true, track };
  }

  public editTrack(input: EditTrackInput, now: number, actor: string): RadioActionResult {
    const track = this.getTrackById(input.id);
    if (!track) return { ok: false, error: 'Música não encontrada.' };

    if (typeof input.title === 'string') {
      const next = cleanStr(input.title, 80);
      if (next) track.title = next;
    }
    if (typeof input.artist === 'string') {
      const next = cleanStr(input.artist, 80);
      if (next) track.artist = next;
    }
    if (typeof input.url === 'string' && input.url.trim() && track.source !== 'file') {
      const classified = classifySubmittedMusicLink(input.url);
      if (!classified.ok) return { ok: false, error: classified.error };
      if (classified.source === 'youtube') {
        track.source = 'youtube';
        track.youtubeId = classified.youtubeId;
        track.audioUrl = undefined;
        track.externalUrl = buildYouTubeWatchUrl(classified.youtubeId);
      } else {
        track.source = 'link';
        track.audioUrl = classified.audioUrl;
        track.youtubeId = undefined;
        track.externalUrl = classified.externalUrl;
      }
    }
    if (typeof input.durationMs === 'number' && Number.isFinite(input.durationMs)) {
      track.durationMs = Math.max(0, Math.min(6 * 3_600_000, Math.round(input.durationMs)));
    }
    if (typeof input.enabled === 'boolean') {
      track.enabled = input.enabled;
    }

    if (this.currentTrackId === track.id && !track.enabled) {
      this.advanceToNext(now, actor, false);
    } else {
      this.syncQueueWithCatalog();
      this.updatedBy = actor;
      this.updatedAt = now;
    }

    return { ok: true, track };
  }

  /**
   * Records exact duration once an `<audio>` element reads `loadedmetadata` for a track
   * whose duration wasn't known at insertion time (e.g. a pasted direct MP3 URL).
   */
  public recordDetectedDuration(trackId: string, durationMs: number): boolean {
    const track = this.getTrackById(trackId);
    if (!track || (track.source !== 'file' && track.source !== 'link')) return false;
    if (!Number.isFinite(durationMs) || durationMs < 2000 || durationMs > 6 * 3_600_000) {
      return false;
    }
    const rounded = Math.round(durationMs);
    if (track.durationMs > 0 && Math.abs(track.durationMs - rounded) < 1500) {
      return false;
    }
    track.durationMs = rounded;
    return true;
  }

  public removeTrack(trackId: string, now: number, actor: string): RadioActionResult {
    const idx = this.catalog.findIndex((t) => t.id === trackId);
    if (idx === -1) return { ok: false, error: 'Música não encontrada.' };
    const [removed] = this.catalog.splice(idx, 1);
    this.normalizeOrder();
    this.shuffleQueue = this.shuffleQueue.filter((id) => id !== trackId);
    this.playedInCycle = this.playedInCycle.filter((id) => id !== trackId);

    if (this.currentTrackId === trackId) {
      this.currentTrackId = null;
      if (this.getEligibleTracks().length > 0 && this.isPlaying) {
        this.advanceToNext(now, actor, false);
      } else {
        this.isPlaying = false;
        this.pausedPositionMs = 0;
        this.updatedBy = actor;
        this.updatedAt = now;
      }
    } else {
      this.updatedBy = actor;
      this.updatedAt = now;
    }

    const removedFileId =
      removed.source === 'file' && removed.fileId && isValidUploadedFileId(removed.fileId)
        ? removed.fileId
        : undefined;
    return { ok: true, track: removed, removedFileId };
  }

  public clearAll(now: number, actor: string): RadioActionResult {
    const removedFileIds = Array.from(this.getReferencedFileIds());
    this.catalog = [];
    this.currentTrackId = null;
    this.isPlaying = false;
    this.pausedPositionMs = 0;
    this.shuffleQueue = [];
    this.playedInCycle = [];
    this.cycleNumber = 1;
    this.updatedBy = actor;
    this.updatedAt = now;
    return { ok: true, removedFileIds };
  }

  /** Called when a client reports `<audio>` ended; guarded against premature skip abuse. */
  public handleTrackEnded(trackId: string, now: number): boolean {
    if (!this.isPlaying || !this.currentTrackId || this.currentTrackId !== trackId) {
      return false;
    }
    const track = this.getTrackById(this.currentTrackId);
    if (!track) return false;
    const elapsed = this.pausedPositionMs + Math.max(0, now - this.startedAt);
    const minElapsed = track.durationMs > 0 ? Math.max(2500, track.durationMs - 2500) : 5000;
    if (elapsed < minElapsed) {
      return false;
    }
    return this.advanceToNext(now, 'CULTIVANDO FM', false).ok;
  }

  /** Periodic server-authoritative tick (every 1s) that auto-advances tracks with known duration. */
  public tick(now: number): boolean {
    if (!this.isPlaying || !this.currentTrackId) return false;
    const current = this.getTrackById(this.currentTrackId);
    if (!current || !current.enabled) {
      return this.advanceToNext(now, 'CULTIVANDO FM', false).ok;
    }
    if (current.durationMs <= 0) {
      // Unknown duration or live stream: wait for `handleTrackEnded` or admin skip
      return false;
    }
    const elapsed = this.pausedPositionMs + Math.max(0, now - this.startedAt);
    if (elapsed >= current.durationMs) {
      return this.advanceToNext(now, 'CULTIVANDO FM', false).ok;
    }
    return false;
  }

  public toPersistedState(): PersistedRadioState {
    return {
      version: 2,
      catalog: this.catalog.map((t) => ({ ...t })),
      mode: this.mode,
      isPlaying: this.isPlaying,
      currentTrackId: this.currentTrackId,
      updatedBy: this.updatedBy,
      updatedAt: this.updatedAt,
    };
  }

  public loadPersistedState(
    data: PersistedRadioState,
    now: number = Date.now(),
    existingFileCheck?: (fileId: string) => boolean
  ): void {
    if (!data || data.version !== 2 || !Array.isArray(data.catalog)) return;
    const safeCatalog: RadioTrack[] = [];
    for (const raw of data.catalog.slice(0, MAX_CATALOG_TRACKS)) {
      if (!raw || typeof raw !== 'object') continue;
      const id = cleanStr(raw.id, 48);
      if (!id) continue;
      const title = cleanStr(raw.title, 80) || 'Música';
      const artist = cleanStr(raw.artist, 80) || 'CULTIVANDO FM';
      const durationMs =
        typeof raw.durationMs === 'number' && Number.isFinite(raw.durationMs)
          ? Math.max(0, Math.min(6 * 3_600_000, Math.round(raw.durationMs)))
          : 0;
      const enabled = raw.enabled !== false;
      const addedBy = cleanStr(raw.addedBy, 24) || 'Admin';
      const addedAt = Number.isFinite(raw.addedAt) ? raw.addedAt : now;

      if (raw.source === 'file' && isValidUploadedFileId(raw.fileId)) {
        if (existingFileCheck && !existingFileCheck(raw.fileId)) continue;
        safeCatalog.push({
          id,
          order: safeCatalog.length + 1,
          title,
          artist,
          source: 'file',
          audioUrl: buildUploadedAudioUrl(raw.fileId),
          fileId: raw.fileId,
          originalFilename: cleanStr(raw.originalFilename, 120) || raw.fileId,
          fileSizeBytes: Math.max(0, Math.round(Number(raw.fileSizeBytes) || 0)),
          durationMs,
          enabled,
          addedBy,
          addedAt,
        });
      } else if (raw.source === 'link' && typeof raw.audioUrl === 'string') {
        const checked = classifySubmittedMusicLink(raw.audioUrl);
        if (checked.ok && checked.source === 'link') {
          safeCatalog.push({
            id,
            order: safeCatalog.length + 1,
            title,
            artist,
            source: 'link',
            audioUrl: checked.audioUrl,
            externalUrl: checked.externalUrl,
            durationMs,
            enabled,
            addedBy,
            addedAt,
          });
        }
      } else if (
        raw.source === 'youtube' &&
        typeof raw.youtubeId === 'string' &&
        /^[a-zA-Z0-9_-]{11}$/.test(raw.youtubeId)
      ) {
        safeCatalog.push({
          id,
          order: safeCatalog.length + 1,
          title,
          artist,
          source: 'youtube',
          youtubeId: raw.youtubeId,
          externalUrl: buildYouTubeWatchUrl(raw.youtubeId),
          durationMs,
          enabled,
          addedBy,
          addedAt,
        });
      }
    }

    this.catalog = safeCatalog;
    this.mode = data.mode === 'sequential' ? 'sequential' : 'shuffle';
    this.updatedBy = cleanStr(data.updatedBy, 24) || 'Sistema';
    this.updatedAt = Number.isFinite(data.updatedAt) ? data.updatedAt : now;
    this.playedInCycle = [];
    this.shuffleQueue = [];

    const eligible = this.getEligibleTracks();
    if (eligible.length === 0) {
      this.currentTrackId = null;
      this.isPlaying = false;
      this.pausedPositionMs = 0;
      return;
    }

    const wanted =
      data.currentTrackId && eligible.some((t) => t.id === data.currentTrackId)
        ? data.currentTrackId
        : eligible[0].id;

    this.currentTrackId = wanted;
    this.playedInCycle = [wanted];
    this.rebuildShuffleQueue(wanted);
    this.shuffleQueue = this.shuffleQueue.filter((id) => id !== wanted);
    this.isPlaying = data.isPlaying !== false;
    this.startedAt = now;
    this.pausedPositionMs = 0;
  }

  public getSnapshot(now: number = Date.now()): RadioStateSnapshot {
    return {
      stationName: 'CULTIVANDO FM',
      catalog: this.catalog.map((t) => ({ ...t })),
      mode: this.mode,
      isPlaying: this.isPlaying,
      currentTrackId: this.currentTrackId,
      startedAt: this.startedAt,
      pausedPositionMs: this.pausedPositionMs,
      shuffleQueue: this.shuffleQueue.slice(),
      playedInCycle: this.playedInCycle.slice(),
      cycleNumber: this.cycleNumber,
      serverNow: now,
      updatedBy: this.updatedBy,
      updatedAt: this.updatedAt,
    };
  }
}
