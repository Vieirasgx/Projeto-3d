export type RadioTrackSource = 'file' | 'link' | 'youtube';
export type RadioPlaybackMode = 'shuffle' | 'sequential';

export const ALLOWED_AUDIO_EXTENSIONS = [
  'mp3',
  'wav',
  'ogg',
  'm4a',
  'aac',
  'webm',
  'flac',
] as const;

export type AllowedAudioExtension = (typeof ALLOWED_AUDIO_EXTENSIONS)[number];

export const MAX_RADIO_UPLOAD_BYTES = 25 * 1024 * 1024; // 25 MB
export const MAX_CATALOG_TRACKS = 120;

export const RADIO_SOURCE_LABELS: Record<RadioTrackSource, string> = {
  file: 'Arquivo',
  link: 'Link',
  youtube: 'YouTube',
};

export interface RadioTrack {
  id: string;
  order: number;
  title: string;
  artist: string;
  source: RadioTrackSource;
  /** Playable audio URL: `/api/radio/audio/<fileId>` for uploads or validated `https://` for direct links. */
  audioUrl?: string;
  /** Random server-generated filename for uploaded files (`<32-hex>.<ext>`). */
  fileId?: string;
  originalFilename?: string;
  fileSizeBytes?: number;
  /** 11-char YouTube ID when the admin adds a YouTube link. */
  youtubeId?: string;
  /** Canonical external URL for reference. */
  externalUrl?: string;
  /** Duration in milliseconds (`0` when live stream or metadata not yet loaded). */
  durationMs: number;
  enabled: boolean;
  addedBy: string;
  addedAt: number;
}

export type RadioStorageMode = 'persistent' | 'local' | 'ephemeral';

export interface RadioStateSnapshot {
  stationName: string;
  catalog: RadioTrack[];
  mode: RadioPlaybackMode;
  isPlaying: boolean;
  currentTrackId: string | null;
  startedAt: number;
  pausedPositionMs: number;
  shuffleQueue: string[];
  playedInCycle: string[];
  cycleNumber: number;
  serverNow: number;
  updatedBy: string;
  updatedAt: number;
  /** Indicates whether uploaded files & catalog survive container restarts/deploys (no filesystem path exposed). */
  storageMode?: RadioStorageMode;
}

export interface PersistedRadioState {
  version: 2;
  catalog: RadioTrack[];
  mode: RadioPlaybackMode;
  isPlaying: boolean;
  currentTrackId: string | null;
  updatedBy: string;
  updatedAt: number;
}

export function isValidUploadedFileId(raw: unknown): raw is string {
  return (
    typeof raw === 'string' &&
    /^[a-f0-9]{32}\.(mp3|wav|ogg|m4a|aac|webm|flac)$/.test(raw)
  );
}

export function buildUploadedAudioUrl(fileId: string): string {
  return `/api/radio/audio/${fileId}`;
}

export function parseYouTubeVideoId(raw: string): string | null {
  const trimmed = String(raw || '').trim().slice(0, 500);
  if (!trimmed) return null;
  try {
    const withProto = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
    const u = new URL(withProto);
    if (u.protocol !== 'https:' && u.protocol !== 'http:') return null;
    if (u.username || u.password) return null;
    const host = u.hostname.toLowerCase();
    let candidate = '';
    if (host === 'youtu.be') {
      candidate = u.pathname.split('/').filter(Boolean)[0] || '';
    } else if (
      host === 'youtube.com' ||
      host === 'www.youtube.com' ||
      host === 'm.youtube.com' ||
      host === 'music.youtube.com' ||
      host === 'www.youtube-nocookie.com'
    ) {
      if (u.pathname === '/watch') {
        candidate = u.searchParams.get('v') || '';
      } else {
        const m = /^\/(?:embed|shorts|live)\/([a-zA-Z0-9_-]{11})(?:\/|$)/.exec(u.pathname);
        if (m) candidate = m[1];
      }
    } else {
      return null;
    }
    return /^[a-zA-Z0-9_-]{11}$/.test(candidate) ? candidate : null;
  } catch {
    return null;
  }
}

export function buildYouTubeWatchUrl(videoId: string): string {
  return `https://www.youtube.com/watch?v=${videoId}`;
}

export function isBlockedPrivateHost(hostnameRaw: string): boolean {
  const host = hostnameRaw.trim().toLowerCase().replace(/\.+$/, '');
  if (!host) return true;
  if (
    host === 'localhost' ||
    host.endsWith('.localhost') ||
    host.endsWith('.local') ||
    host.endsWith('.internal') ||
    host.endsWith('.home.arpa') ||
    host === 'ip6-localhost' ||
    host === 'ip6-loopback'
  ) {
    return true;
  }

  // Reject IPv6 literals targeting loopback, unspecified, link-local, unique-local, or mapped IPv4
  if (host.startsWith('[') || host.includes(':')) {
    const bare = host.replace(/^\[|\]$/g, '');
    if (
      bare === '::1' ||
      bare === '::' ||
      bare.startsWith('fe80:') ||
      bare.startsWith('fc') ||
      bare.startsWith('fd') ||
      bare.startsWith('::ffff:') ||
      /^0*:/.test(bare)
    ) {
      return true;
    }
    // Block raw IPv6 literals generally to avoid local network probing
    return true;
  }

  // Reject integer / hex / octal IPv4 obfuscations
  if (/^\d+$/.test(host) || /^0x[0-9a-f]+$/i.test(host)) {
    return true;
  }

  // Standard dotted IPv4 check
  const ipv4 = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.exec(host);
  if (ipv4) {
    const a = Number(ipv4[1]);
    const b = Number(ipv4[2]);
    const c = Number(ipv4[3]);
    const d = Number(ipv4[4]);
    if (a > 255 || b > 255 || c > 255 || d > 255) return true;
    if (a === 0 || a === 10 || a === 127) return true;
    if (a === 169 && b === 254) return true; // link-local / cloud metadata
    if (a === 172 && b >= 16 && b <= 31) return true; // RFC1918
    if (a === 192 && b === 168) return true; // RFC1918
    if (a === 100 && b >= 64 && b <= 127) return true; // CGNAT
    if (a === 192 && b === 0 && (c === 0 || c === 2)) return true;
    if (a === 198 && (b === 18 || b === 19 || (b === 51 && c === 100))) return true;
    if (a === 203 && b === 0 && c === 113) return true;
    if (a >= 224) return true; // multicast / reserved
  }

  // Require at least one dot for public hostnames
  if (!host.includes('.')) return true;
  return false;
}

export function validateDirectAudioUrl(
  raw: string
): { ok: true; url: string } | { ok: false; error: string } {
  const trimmed = String(raw || '').trim();
  if (!trimmed) {
    return { ok: false, error: 'Informe um link de música válido.' };
  }
  if (trimmed.length > 1000) {
    return { ok: false, error: 'O link informado é muito longo.' };
  }
  if (/[\u0000-\u001f\u007f\s<>]/.test(trimmed)) {
    return { ok: false, error: 'O link contém caracteres inválidos.' };
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return { ok: false, error: 'Link inválido. Use um endereço completo começando com https://.' };
  }

  if (parsed.protocol !== 'https:') {
    return {
      ok: false,
      error: 'Apenas links seguros HTTPS (https://...) são aceitos para áudio.',
    };
  }
  if (parsed.username || parsed.password) {
    return { ok: false, error: 'Links com usuário ou senha não são permitidos.' };
  }

  const host = parsed.hostname.toLowerCase();
  if (host === 'open.spotify.com' || host === 'play.spotify.com' || host.endsWith('.spotify.com')) {
    return {
      ok: false,
      error:
        'A mecânica do Spotify foi removida. Cole um link direto de áudio (MP3/OGG/WAV/stream HTTPS), um link do YouTube ou envie um arquivo de música.',
    };
  }

  if (isBlockedPrivateHost(host)) {
    return {
      ok: false,
      error: 'Endereços locais ou privados não são permitidos por segurança.',
    };
  }

  if (parsed.port && parsed.port !== '443') {
    const portNum = Number(parsed.port);
    if (!Number.isInteger(portNum) || portNum < 8000 || portNum > 9999) {
      return {
        ok: false,
        error: 'Use a porta HTTPS padrão (443) ou porta de rádio online (8000–9999).',
      };
    }
  }

  return { ok: true, url: parsed.toString() };
}

export function classifySubmittedMusicLink(raw: string):
  | { ok: true; source: 'youtube'; youtubeId: string; externalUrl: string }
  | { ok: true; source: 'link'; audioUrl: string; externalUrl: string }
  | { ok: false; error: string } {
  const trimmed = String(raw || '').trim();
  if (!trimmed) {
    return { ok: false, error: 'Cole um link de música (áudio direto HTTPS ou YouTube).' };
  }
  if (/^spotify:/i.test(trimmed) || /spotify\.com/i.test(trimmed)) {
    return {
      ok: false,
      error:
        'O Spotify foi removido do jogo. Use um link direto de áudio (HTTPS), YouTube ou envie o arquivo de música.',
    };
  }

  const ytId = parseYouTubeVideoId(trimmed);
  if (ytId) {
    return {
      ok: true,
      source: 'youtube',
      youtubeId: ytId,
      externalUrl: buildYouTubeWatchUrl(ytId),
    };
  }

  const direct = validateDirectAudioUrl(trimmed);
  if (!direct.ok) return direct;
  return {
    ok: true,
    source: 'link',
    audioUrl: direct.url,
    externalUrl: direct.url,
  };
}

export function deriveTitleFromFilename(raw: string): string {
  const base = String(raw || '')
    .split(/[\\/]/)
    .pop() || '';
  const withoutExt = base.replace(/\.(mp3|wav|ogg|m4a|aac|webm|flac)$/i, '');
  const cleaned = withoutExt
    .replace(/[_+]+/g, ' ')
    .replace(/\s{2,}/g, ' ')
    .replace(/[\u0000-\u001f<>]/g, '')
    .trim()
    .slice(0, 80);
  return cleaned || 'Música enviada';
}

export function deriveTitleFromUrl(rawUrl: string): string {
  try {
    const u = new URL(rawUrl);
    const seg = decodeURIComponent(u.pathname.split('/').filter(Boolean).pop() || '');
    if (seg) {
      const fromSeg = deriveTitleFromFilename(seg);
      if (fromSeg && fromSeg !== 'Música enviada') return fromSeg;
    }
    return u.hostname.replace(/^www\./, '').slice(0, 60) || 'Link de áudio';
  } catch {
    return 'Link de áudio';
  }
}

export function formatDurationMs(durationMs: number): string {
  if (!Number.isFinite(durationMs) || durationMs <= 0) return '--:--';
  const totalSec = Math.floor(durationMs / 1000);
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
}

export function formatFileSizeBytes(bytes?: number): string {
  if (!bytes || !Number.isFinite(bytes) || bytes <= 0) return '';
  if (bytes >= 1024 * 1024) {
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  }
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

export function computeSyncedPositionMs(
  snap: RadioStateSnapshot,
  nowMs: number = Date.now()
): number {
  const track = snap.catalog.find((t) => t.id === snap.currentTrackId);
  if (!track) return 0;
  const rawPos = snap.isPlaying
    ? snap.pausedPositionMs + Math.max(0, nowMs - snap.startedAt)
    : snap.pausedPositionMs;
  if (track.durationMs > 0) {
    return Math.max(0, Math.min(track.durationMs, rawPos));
  }
  return Math.max(0, rawPos);
}
