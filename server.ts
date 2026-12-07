import express from 'express';
import { createHash, randomBytes, timingSafeEqual } from 'node:crypto';
import { createServer } from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { WebSocketServer, WebSocket } from 'ws';
import {
  classifySubmittedMusicLink,
  deriveTitleFromUrl,
  isValidUploadedFileId,
  MAX_RADIO_UPLOAD_BYTES,
  type AllowedAudioExtension,
  type PersistedRadioState,
  type RadioPlaybackMode,
} from './src/shared/radioCatalog.ts';
import { RadioStationEngine } from './src/shared/radioEngine.ts';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT) || 3000;
const MAX_ROOMS = 50;
const MAX_PLAYERS_PER_ROOM = 80;

const DEFAULT_ADMIN_CODE_HASH =
  '07f299c0f6f7062684af7666c2c6ca1489382249e7c59fcaf47dcccb1ce3898f';

function sha256Hex(value: string): string {
  return createHash('sha256').update(value).digest('hex');
}

function verifyAdminCode(submitted: string): boolean {
  const expectedHash = process.env.ADMIN_GOD_CODE
    ? sha256Hex(process.env.ADMIN_GOD_CODE)
    : DEFAULT_ADMIN_CODE_HASH;
  const submittedHash = sha256Hex(submitted.trim());
  const a = Buffer.from(expectedHash, 'hex');
  const b = Buffer.from(submittedHash, 'hex');
  return a.length === b.length && timingSafeEqual(a, b);
}

type DoorGroup = 'rua' | 'azul' | 'esc';
type RoleType = 'aluno' | 'apresentador';
type AvatarGender = 'masculino' | 'feminino';
type AvatarPose = 'none' | 'thumbsup' | 'wave' | 'jump' | 'cheer' | 'clap' | 'kick' | 'sit' | 'save';
type FootballTeam = 'verde' | 'amarelo';
type FootballPosition = 'goleiro' | 'zagueiro' | 'meia' | 'atacante';
type SkyPreset = 'dia' | 'por-do-sol' | 'noite' | 'chuva';
type GoalCelebrationType = 'supremo' | 'normal' | 'equipe' | 'contra';
type SaveCelebrationType = 'defesaca' | 'milagre';

type RoomMusicSource = 'youtube' | 'audio';

interface RoomMusicState {
  id: string;
  source: RoomMusicSource;
  title: string;
  subtitle: string;
  mediaId?: string;
  audioUrl?: string;
  artworkUrl?: string;
  setBy: string;
  setAt: number;
}

interface AdminWorldState {
  skyPreset: SkyPreset;
  rain: boolean;
  frozen: boolean;
  ballGravity: 'normal' | 'lua' | 'turbo';
  chalkboardText: string;
  announcement: string;
  announcementAt: number;
  roomMusic?: RoomMusicState | null;
}

interface PlayerState {
  id: string;
  name: string;
  color: string;
  gender: AvatarGender;
  role: RoleType;
  isAdmin: boolean;
  active: boolean;
  invisible?: boolean;
  x: number;
  y: number;
  z: number;
  yaw: number;
  score: number;
  goals: number;
  stampsCount: number;
  pose: AvatarPose;
  poseAt: number;
  emote: string;
  emoteAt: number;
  team?: FootballTeam;
  footballPosition?: FootballPosition;
}

interface FootballScores {
  quadra: [number, number];
  mini: [number, number];
}

interface ChatItem {
  id: string;
  playerId: string;
  author: string;
  color: string;
  text: string;
  ts: number;
}

interface SprayStroke {
  id: string;
  x: number;
  y: number;
  z: number;
  px?: number;
  py?: number;
  pz?: number;
  nx: number;
  ny: number;
  nz: number;
  color: string;
  size: number;
}

interface RoomState {
  id: string;
  players: Map<string, PlayerState>;
  clients: Map<string, WebSocket>;
  doors: Record<DoorGroup, boolean>;
  adoptions: Record<string, string>;
  gardenHealth: number;
  compostLevel: number;
  adminWorld: AdminWorldState;
  chat: ChatItem[];
  sprayStrokes: SprayStroke[];
  footballScores: FootballScores;
  exhibitionLikes: Record<string, number>;
  exhibitionImages: Record<string, string>;
  radio: RadioStationEngine;
  hydratedFromCloud: boolean;
  lastActivity: number;
}

const rooms = new Map<string, RoomState>();

interface AdminSessionRecord {
  playerId: string;
  roomId: string;
  lastMusicReqAt: number;
}
const adminSessions = new Map<string, AdminSessionRecord>();

// ---- Persistent CULTIVANDO FM Audio File Storage & Magic-Byte Validation ----
function resolveRadioStorageConfig(): {
  dir: string;
  mode: 'persistent' | 'local' | 'ephemeral';
} {
  const customDir = typeof process.env.RADIO_DATA_DIR === 'string' ? process.env.RADIO_DATA_DIR.trim() : '';
  if (customDir) {
    return { dir: path.resolve(customDir), mode: 'persistent' };
  }
  const isRender = process.env.RENDER === 'true' || Boolean(process.env.RENDER_SERVICE_ID);
  const isCloudContainer = isRender || Boolean(process.env.K_SERVICE);
  // Auto-detect Render Persistent Disk standard mount path (/var/data) when writable
  if (isRender) {
    try {
      if (fs.existsSync('/var/data') && fs.statSync('/var/data').isDirectory()) {
        fs.accessSync('/var/data', fs.constants.W_OK);
        return { dir: path.resolve('/var/data', 'cultivando-fm'), mode: 'persistent' };
      }
    } catch {
      // Fall back cleanly if /var/data is not writable
    }
  }
  return {
    dir: path.resolve(__dirname, '.radio-uploads'),
    mode: isCloudContainer ? 'ephemeral' : 'local',
  };
}

const radioStorageConfig = resolveRadioStorageConfig();
const RADIO_UPLOADS_DIR = radioStorageConfig.dir;
const RADIO_STORAGE_MODE = radioStorageConfig.mode;
const RADIO_CATALOG_FILE = path.join(RADIO_UPLOADS_DIR, 'catalog.json');

const AUDIO_MIME_BY_EXT: Record<AllowedAudioExtension, string> = {
  mp3: 'audio/mpeg',
  wav: 'audio/wav',
  ogg: 'audio/ogg',
  m4a: 'audio/mp4',
  aac: 'audio/aac',
  webm: 'audio/webm',
  flac: 'audio/flac',
};

function ensureRadioUploadsDir(): void {
  if (!fs.existsSync(RADIO_UPLOADS_DIR)) {
    fs.mkdirSync(RADIO_UPLOADS_DIR, { recursive: true });
  }
}

function resolveSafeUploadPath(fileId: string): string | null {
  if (!isValidUploadedFileId(fileId)) return null;
  const target = path.resolve(RADIO_UPLOADS_DIR, fileId);
  if (!target.startsWith(RADIO_UPLOADS_DIR + path.sep)) return null;
  return target;
}

function getExtFromFilenameHint(raw: string): AllowedAudioExtension | null {
  const m = /\.(mp3|wav|ogg|m4a|aac|webm|flac)$/i.exec(String(raw || '').trim());
  return m ? (m[1].toLowerCase() as AllowedAudioExtension) : null;
}

/**
 * Inspects actual file header magic bytes to confirm the uploaded payload is a real
 * audio file (rejects HTML, JS, SVG, PDF, ZIP, images, and disguised executables).
 */
function detectAudioFormatFromMagicBytes(
  buf: Buffer,
  filenameHint = ''
): { ext: AllowedAudioExtension; mime: string } | null {
  if (!Buffer.isBuffer(buf) || buf.length < 16 || buf.length > MAX_RADIO_UPLOAD_BYTES) {
    return null;
  }

  // Explicitly block text/markup/archive/image signatures even if trailing bytes exist
  const headAscii = buf.subarray(0, 16).toString('latin1').trimStart().toLowerCase();
  if (
    headAscii.startsWith('<') ||
    headAscii.startsWith('pk\x03\x04') ||
    headAscii.startsWith('%pdf') ||
    headAscii.startsWith('gif8') ||
    headAscii.startsWith('\x7felf') ||
    headAscii.startsWith('mz')
  ) {
    return null;
  }
  // PNG or JPEG
  if (
    (buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47) ||
    (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff)
  ) {
    return null;
  }

  // WAV: "RIFF"...."WAVE"
  if (
    buf[0] === 0x52 &&
    buf[1] === 0x49 &&
    buf[2] === 0x46 &&
    buf[3] === 0x46 &&
    buf[8] === 0x57 &&
    buf[9] === 0x41 &&
    buf[10] === 0x56 &&
    buf[11] === 0x45
  ) {
    return { ext: 'wav', mime: AUDIO_MIME_BY_EXT.wav };
  }

  // OGG / Opus: "OggS"
  if (buf[0] === 0x4f && buf[1] === 0x67 && buf[2] === 0x67 && buf[3] === 0x53) {
    return { ext: 'ogg', mime: AUDIO_MIME_BY_EXT.ogg };
  }

  // FLAC: "fLaC"
  if (buf[0] === 0x66 && buf[1] === 0x4c && buf[2] === 0x61 && buf[3] === 0x43) {
    return { ext: 'flac', mime: AUDIO_MIME_BY_EXT.flac };
  }

  // WebM / Matroska EBML header: 1A 45 DF A3
  if (buf[0] === 0x1a && buf[1] === 0x45 && buf[2] === 0xdf && buf[3] === 0xa3) {
    return { ext: 'webm', mime: AUDIO_MIME_BY_EXT.webm };
  }

  // M4A / MP4 ISO Base Media: "ftyp" at offset 4
  if (buf[4] === 0x66 && buf[5] === 0x74 && buf[6] === 0x79 && buf[7] === 0x70) {
    const brand = buf.subarray(8, 12).toString('latin1');
    if (/^(M4A |M4B |isom|iso2|mp41|mp42|dash|qt  |3gp4|F4A )/.test(brand)) {
      return { ext: 'm4a', mime: AUDIO_MIME_BY_EXT.m4a };
    }
  }

  // MP3 with ID3v2 header: "ID3"
  if (buf[0] === 0x49 && buf[1] === 0x44 && buf[2] === 0x33) {
    return { ext: 'mp3', mime: AUDIO_MIME_BY_EXT.mp3 };
  }

  // ADTS AAC frame sync (12 bits 1s, layer == 00)
  if (buf[0] === 0xff && (buf[1] & 0xf6) === 0xf0) {
    return { ext: 'aac', mime: AUDIO_MIME_BY_EXT.aac };
  }

  // Raw MPEG Audio frame sync (MP3 / MP2, non-zero layer)
  if (buf[0] === 0xff && (buf[1] & 0xe0) === 0xe0 && (buf[1] & 0x06) !== 0x00) {
    const hint = getExtFromFilenameHint(filenameHint);
    if (hint === 'aac') return { ext: 'aac', mime: AUDIO_MIME_BY_EXT.aac };
    return { ext: 'mp3', mime: AUDIO_MIME_BY_EXT.mp3 };
  }

  return null;
}

function loadPersistedRadioState(): PersistedRadioState | null {
  try {
    if (!fs.existsSync(RADIO_CATALOG_FILE)) return null;
    const raw = fs.readFileSync(RADIO_CATALOG_FILE, 'utf8');
    const parsed = JSON.parse(raw) as PersistedRadioState;
    if (!parsed || parsed.version !== 2 || !Array.isArray(parsed.catalog)) return null;
    return parsed;
  } catch {
    return null;
  }
}

function cleanupOrphanRadioTempFiles(): void {
  try {
    if (!fs.existsSync(RADIO_UPLOADS_DIR)) return;
    for (const entry of fs.readdirSync(RADIO_UPLOADS_DIR)) {
      if (entry.endsWith('.tmp')) {
        const candidate = path.resolve(RADIO_UPLOADS_DIR, entry);
        if (candidate.startsWith(RADIO_UPLOADS_DIR + path.sep)) {
          try {
            fs.unlinkSync(candidate);
          } catch {
            // Ignore temp file cleanup error
          }
        }
      }
    }
  } catch {
    // Ignore directory read error
  }
}

const globalRadio = new RadioStationEngine();
(() => {
  cleanupOrphanRadioTempFiles();
  const persisted = loadPersistedRadioState();
  if (persisted) {
    globalRadio.loadPersistedState(persisted, Date.now(), (fileId) => {
      const p = resolveSafeUploadPath(fileId);
      return Boolean(p && fs.existsSync(p));
    });
  }
})();

function getGlobalRadioSnapshot(now: number = Date.now()) {
  return {
    ...globalRadio.getSnapshot(now),
    storageMode: RADIO_STORAGE_MODE,
  };
}

function persistGlobalRadioState(): void {
  try {
    ensureRadioUploadsDir();
    const tmpFile = `${RADIO_CATALOG_FILE}.${randomBytes(6).toString('hex')}.tmp`;
    fs.writeFileSync(tmpFile, JSON.stringify(globalRadio.toPersistedState(), null, 2), 'utf8');
    fs.renameSync(tmpFile, RADIO_CATALOG_FILE);
  } catch (err) {
    console.warn('Falha ao salvar catálogo da rádio CULTIVANDO FM:', err);
  }
}

function deleteUnreferencedUploadedFile(fileId: string | undefined): void {
  if (!fileId || !isValidUploadedFileId(fileId)) return;
  if (globalRadio.getReferencedFileIds().has(fileId)) return;
  const target = resolveSafeUploadPath(fileId);
  if (!target) return;
  try {
    if (fs.existsSync(target)) fs.unlinkSync(target);
  } catch {
    // Ignore cleanup errors
  }
}

function broadcastGlobalRadioState(now: number = Date.now()): void {
  const payload = {
    type: 'radio:state',
    radio: getGlobalRadioSnapshot(now),
  };
  for (const room of rooms.values()) {
    broadcast(room, payload);
  }
}

function sanitizeRoomMusicPayload(
  raw: unknown,
  adminName: string
): RoomMusicState | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  const source = String(obj.source || '');
  const title = sanitizeText(obj.title, 72) || 'Música da sala';
  const subtitle = sanitizeText(obj.subtitle, 84) || 'Colocada pelo administrador';
  const now = Date.now();

  if (source === 'youtube') {
    const mediaId = String(obj.mediaId || '');
    if (/^[a-zA-Z0-9_-]{11}$/.test(mediaId)) {
      return {
        id: `yt_${mediaId}_${now.toString(36)}`,
        source: 'youtube',
        title,
        subtitle,
        mediaId,
        artworkUrl: `https://i.ytimg.com/vi/${mediaId}/hqdefault.jpg`,
        setBy: adminName,
        setAt: now,
      };
    }
    return null;
  }

  return null;
}

function findVerifiedAdminSession(authHeader: unknown): AdminSessionRecord | null {
  if (typeof authHeader !== 'string') return null;
  const m = /^Bearer\s+([a-f0-9]{64})$/i.exec(authHeader.trim());
  if (!m) return null;
  const submittedBuf = Buffer.from(m[1].toLowerCase(), 'utf8');
  for (const [token, rec] of adminSessions.entries()) {
    const tokenBuf = Buffer.from(token, 'utf8');
    if (tokenBuf.length === submittedBuf.length && timingSafeEqual(tokenBuf, submittedBuf)) {
      return rec;
    }
  }
  return null;
}

function sanitizeRoomId(raw: string | null | undefined): string {
  const cleaned = String(raw || 'escola')
    .replace(/[^a-zA-Z0-9_-]/g, '')
    .slice(0, 24);
  return cleaned || 'escola';
}

function sanitizeText(raw: unknown, maxLen: number): string {
  return String(raw ?? '')
    .replace(/[\u0000-\u0009\u000b-\u001f<>]/g, '')
    .trim()
    .slice(0, maxLen);
}

function sanitizeColor(raw: unknown): string {
  const s = String(raw ?? '');
  return /^#[0-9a-fA-F]{6}$/.test(s) ? s : '#e07a1f';
}

function clampNum(raw: unknown, min: number, max: number, fallback: number): number {
  const n = Number(raw);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(min, Math.min(max, n));
}

function getOrCreateRoom(roomId: string): RoomState {
  const id = sanitizeRoomId(roomId);
  let room = rooms.get(id);
  if (!room) {
    room = {
      id,
      players: new Map(),
      clients: new Map(),
      doors: { rua: false, azul: false, esc: false },
      adoptions: {},
      gardenHealth: 68,
      compostLevel: 35,
      adminWorld: {
        skyPreset: 'dia',
        rain: false,
        frozen: false,
        ballGravity: 'normal',
        chalkboardText: 'Horta Escolar 3D\nBem-vindos à nossa escola!',
        announcement: '',
        announcementAt: 0,
        roomMusic: null,
      },
      chat: [],
      sprayStrokes: [],
      footballScores: { quadra: [0, 0], mini: [0, 0] },
      exhibitionLikes: {
        'proj-pneus': 0,
        'proj-compostagem': 0,
        'proj-sala1-3': 0,
        'proj-sala1-4': 0,
        'proj-irrigacao': 0,
      },
      exhibitionImages: {},
      radio: globalRadio,
      hydratedFromCloud: false,
      lastActivity: Date.now(),
    };
    rooms.set(id, room);
  }
  return room;
}

function broadcast(room: RoomState, payload: unknown, exceptPlayerId?: string) {
  const raw = JSON.stringify(payload);
  for (const [pid, ws] of room.clients.entries()) {
    if (pid === exceptPlayerId) continue;
    if (ws.readyState === WebSocket.OPEN) {
      ws.send(raw);
    }
  }
}

function serializePlayers(room: RoomState): PlayerState[] {
  return Array.from(room.players.values());
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '16kb' }));

  app.get('/api/room/:roomId/summary', (req, res) => {
    const id = sanitizeRoomId(req.params.roomId);
    const room = rooms.get(id);
    res.json({
      roomId: id,
      onlineCount: room ? room.players.size : 0,
      gardenHealth: room ? room.gardenHealth : 68,
      compostLevel: room ? room.compostLevel : 35,
    });
  });

  // ---- CULTIVANDO FM Direct Audio File Upload, Range Streaming & Link Validation ----
  app.get('/api/radio/state', (_req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    res.json(getGlobalRadioSnapshot(Date.now()));
  });

  app.get('/api/room/:roomId/radio', (_req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    res.json(getGlobalRadioSnapshot(Date.now()));
  });

  // Stream uploaded audio file with HTTP Range (206 Partial Content) support for synchronized playback
  app.get('/api/radio/audio/:fileId', (req, res) => {
    const fileId = String(req.params.fileId || '');
    const targetPath = resolveSafeUploadPath(fileId);
    if (!targetPath) {
      res.status(400).json({ error: 'Identificador de áudio inválido.' });
      return;
    }

    let stat: fs.Stats;
    try {
      stat = fs.statSync(targetPath);
      if (!stat.isFile()) {
        res.status(404).json({ error: 'Áudio não encontrado.' });
        return;
      }
    } catch {
      res.status(404).json({ error: 'Áudio não encontrado.' });
      return;
    }

    const ext = fileId.split('.').pop() as AllowedAudioExtension;
    const contentType = AUDIO_MIME_BY_EXT[ext] || 'application/octet-stream';
    const totalSize = stat.size;

    res.setHeader('Content-Type', contentType);
    res.setHeader('Accept-Ranges', 'bytes');
    res.setHeader('Content-Disposition', 'inline');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Cache-Control', 'public, max-age=86400');

    const rangeHeader = req.headers.range;
    if (typeof rangeHeader === 'string' && rangeHeader.startsWith('bytes=')) {
      const m = /^bytes=(\d*)-(\d*)$/.exec(rangeHeader.trim());
      if (!m) {
        res.status(416).setHeader('Content-Range', `bytes */${totalSize}`).end();
        return;
      }
      const start = m[1] ? Number(m[1]) : 0;
      const end = m[2] ? Math.min(totalSize - 1, Number(m[2])) : totalSize - 1;
      if (
        !Number.isInteger(start) ||
        !Number.isInteger(end) ||
        start < 0 ||
        start > end ||
        start >= totalSize
      ) {
        res.status(416).setHeader('Content-Range', `bytes */${totalSize}`).end();
        return;
      }
      res.status(206);
      res.setHeader('Content-Range', `bytes ${start}-${end}/${totalSize}`);
      res.setHeader('Content-Length', String(end - start + 1));
      fs.createReadStream(targetPath, { start, end }).pipe(res);
      return;
    }

    res.status(200);
    res.setHeader('Content-Length', String(totalSize));
    fs.createReadStream(targetPath).pipe(res);
  });

  // Admin-only raw audio file upload (MP3, WAV, OGG, M4A, AAC, WebM, FLAC — up to 25 MB)
  const rawAudioUploadParser = express.raw({
    type: () => true,
    limit: MAX_RADIO_UPLOAD_BYTES,
  });

  app.post(
    '/api/admin/radio/upload',
    (req, res, next) => {
      const session = findVerifiedAdminSession(req.headers.authorization);
      if (!session) {
        res.status(403).json({ error: 'Apenas o administrador pode enviar arquivos de música.' });
        return;
      }
      const now = Date.now();
      if (now - session.lastMusicReqAt < 400) {
        res.status(429).json({ error: 'Aguarde um instante antes de enviar outro arquivo.' });
        return;
      }
      session.lastMusicReqAt = now;
      next();
    },
    (req, res, next) => {
      rawAudioUploadParser(req, res, (err: unknown) => {
        if (err) {
          const status =
            typeof err === 'object' &&
            err !== null &&
            'status' in err &&
            Number((err as { status?: unknown }).status) === 413
              ? 413
              : 400;
          res.status(status).json({
            error:
              status === 413
                ? 'Arquivo muito grande. O limite máximo por música é 25 MB.'
                : 'Não foi possível ler o arquivo enviado.',
          });
          return;
        }
        next();
      });
    },
    (req, res) => {
      const session = findVerifiedAdminSession(req.headers.authorization);
      if (!session) {
        res.status(403).json({ error: 'Sessão de administrador inválida.' });
        return;
      }
      const buf = req.body;
      if (!Buffer.isBuffer(buf) || buf.length < 16) {
        res.status(400).json({ error: 'Envie um arquivo de áudio válido (MP3, WAV, OGG, M4A, AAC, WebM ou FLAC).' });
        return;
      }
      if (buf.length > MAX_RADIO_UPLOAD_BYTES) {
        res.status(413).json({ error: 'Arquivo muito grande. O limite máximo por música é 25 MB.' });
        return;
      }

      const filenameHint = sanitizeText(req.query.filename, 140);
      const detected = detectAudioFormatFromMagicBytes(buf, filenameHint);
      if (!detected) {
        res.status(400).json({
          error:
            'Formato não reconhecido ou bloqueado. Envie um arquivo de áudio real (MP3, WAV, OGG, M4A, AAC, WebM ou FLAC).',
        });
        return;
      }

      const fileId = `${randomBytes(16).toString('hex')}.${detected.ext}`;
      const targetPath = resolveSafeUploadPath(fileId);
      if (!targetPath) {
        res.status(500).json({ error: 'Erro interno ao salvar arquivo de áudio.' });
        return;
      }

      try {
        ensureRadioUploadsDir();
        const tmpPath = `${targetPath}.tmp`;
        fs.writeFileSync(tmpPath, buf);
        fs.renameSync(tmpPath, targetPath);
      } catch {
        res.status(500).json({ error: 'Não foi possível gravar o arquivo de áudio no servidor.' });
        return;
      }

      const room = rooms.get(session.roomId);
      const actor = room?.players.get(session.playerId)?.name || 'Admin';
      const title = sanitizeText(req.query.title, 80);
      const artist = sanitizeText(req.query.artist, 80);
      const durationMs = clampNum(req.query.durationMs, 0, 6 * 3_600_000, 0);
      const now = Date.now();

      const result = globalRadio.addUploadedTrack(
        {
          fileId,
          originalFilename: filenameHint || fileId,
          fileSizeBytes: buf.length,
          title: title || undefined,
          artist: artist || undefined,
          durationMs,
        },
        now,
        actor
      );

      if (!result.ok) {
        deleteUnreferencedUploadedFile(fileId);
        res.status(400).json({ error: result.error || 'Não foi possível adicionar a música.' });
        return;
      }

      persistGlobalRadioState();
      const snapNow = Date.now();
      const snapshot = getGlobalRadioSnapshot(snapNow);
      broadcastGlobalRadioState(snapNow);
      res.json({ ok: true, track: result.track, radio: snapshot });
    }
  );

  // Admin-only music link validator / metadata resolver (zero SSRF to arbitrary hosts)
  app.get('/api/admin/radio/resolve-link', async (req, res) => {
    const session = findVerifiedAdminSession(req.headers.authorization);
    if (!session) {
      res.status(403).json({ error: 'Apenas o administrador pode validar links de música.' });
      return;
    }
    const now = Date.now();
    if (now - session.lastMusicReqAt < 250) {
      res.status(429).json({ error: 'Aguarde um instante.' });
      return;
    }
    session.lastMusicReqAt = now;

    const rawUrl = typeof req.query.url === 'string' ? req.query.url.trim().slice(0, 1000) : '';
    const classified = classifySubmittedMusicLink(rawUrl);
    if (!classified.ok) {
      res.status(400).json({ error: classified.error });
      return;
    }

    if (classified.source === 'youtube') {
      let title = 'Vídeo do YouTube';
      let artist = 'YouTube';
      try {
        const oe = new URL('https://www.youtube.com/oembed');
        oe.searchParams.set('url', classified.externalUrl);
        oe.searchParams.set('format', 'json');
        const r = await fetch(oe.toString(), { signal: AbortSignal.timeout(4500) });
        if (r.ok) {
          const j = (await r.json()) as { title?: unknown; author_name?: unknown };
          const t = sanitizeText(j.title, 80);
          const a = sanitizeText(j.author_name, 80);
          if (t) title = t;
          if (a) artist = a;
        }
      } catch {
        // Keep safe fallback title
      }
      res.json({
        ok: true,
        source: 'youtube',
        youtubeId: classified.youtubeId,
        externalUrl: classified.externalUrl,
        title,
        artist,
      });
      return;
    }

    // Direct HTTPS audio URL: validated strictly without issuing server-side fetches (no SSRF)
    res.json({
      ok: true,
      source: 'link',
      audioUrl: classified.audioUrl,
      externalUrl: classified.externalUrl,
      title: deriveTitleFromUrl(classified.audioUrl),
      artist: 'Link de áudio',
    });
  });

  const httpServer = createServer(app);
  const wss = new WebSocketServer({ noServer: true, maxPayload: 1048576 });

  httpServer.on('upgrade', (request, socket, head) => {
    try {
      const host = request.headers.host || 'localhost';
      const url = new URL(request.url || '/', `http://${host}`);
      if (url.pathname !== '/ws') {
        return;
      }
      wss.handleUpgrade(request, socket, head, (ws) => {
        wss.emit('connection', ws, request, url);
      });
    } catch {
      socket.destroy();
    }
  });

  let nextClientSeq = 1;

  wss.on('connection', (ws: WebSocket, _req: unknown, url: URL) => {
    const roomId = sanitizeRoomId(url.searchParams.get('sala'));
    if (!rooms.has(roomId) && rooms.size >= MAX_ROOMS) {
      ws.close(1008, 'Limite de salas atingido');
      return;
    }
    const room = getOrCreateRoom(roomId);
    if (room.players.size >= MAX_PLAYERS_PER_ROOM) {
      ws.close(1008, 'Sala lotada');
      return;
    }
    const playerId = `p_${Date.now().toString(36)}_${nextClientSeq++}`;
    let lastChatAt = 0;
    let lastWaterAt = 0;
    let lastCompostAt = 0;
    let lastGoalAt = 0;
    let lastSaveAt = 0;
    let lastSprayAt = 0;
    let lastAuthAt = 0;
    let lastBellAt = 0;
    let playerAdminToken: string | null = null;

    const issueAdminSessionToken = (): string => {
      if (playerAdminToken && adminSessions.has(playerAdminToken)) {
        return playerAdminToken;
      }
      const token = randomBytes(32).toString('hex');
      playerAdminToken = token;
      adminSessions.set(token, {
        playerId,
        roomId: room.id,
        lastMusicReqAt: 0,
      });
      return token;
    };

    const initialRole: RoleType =
      url.searchParams.get('role') === 'aluno' ? 'aluno' : 'apresentador';
    const initialName =
      sanitizeText(url.searchParams.get('nome'), 18) ||
      (initialRole === 'aluno' ? `Aluno ${nextClientSeq % 100}` : 'Apresentador');
    const initialColor = sanitizeColor(url.searchParams.get('cor'));
    const initialGender: AvatarGender =
      url.searchParams.get('genero') === 'feminino' ? 'feminino' : 'masculino';

    const player: PlayerState = {
      id: playerId,
      name: initialName,
      color: initialColor,
      gender: initialGender,
      role: initialRole,
      isAdmin: false,
      active: initialRole === 'aluno',
      x: 14.5,
      y: 1.7,
      z: 57.5,
      yaw: -Math.PI / 2,
      score: 0,
      goals: 0,
      stampsCount: 0,
      pose: 'none',
      poseAt: 0,
      emote: '',
      emoteAt: 0,
    };

    room.players.set(playerId, player);
    room.clients.set(playerId, ws);
    room.lastActivity = Date.now();

    ws.send(
      JSON.stringify({
        type: 'init',
        selfId: playerId,
        roomId: room.id,
        players: serializePlayers(room),
        doors: room.doors,
        adoptions: room.adoptions,
        gardenHealth: room.gardenHealth,
        compostLevel: room.compostLevel,
        adminWorld: room.adminWorld,
        chat: room.chat,
        sprayStrokes: room.sprayStrokes,
        footballScores: room.footballScores,
        exhibitionLikes: room.exhibitionLikes,
        exhibitionImages: room.exhibitionImages,
        radio: getGlobalRadioSnapshot(Date.now()),
      })
    );

    broadcast(room, { type: 'player:join', player }, playerId);

    ws.on('message', (data) => {
      room.lastActivity = Date.now();
      let msg: Record<string, unknown>;
      try {
        msg = JSON.parse(data.toString());
      } catch {
        return;
      }
      if (!msg || typeof msg.type !== 'string') return;

      switch (msg.type) {
        case 'profile': {
          const nm = sanitizeText(msg.name, 18);
          if (nm) player.name = nm;
          if (typeof msg.color === 'string') player.color = sanitizeColor(msg.color);
          if (msg.gender === 'masculino' || msg.gender === 'feminino') {
            player.gender = msg.gender;
          }
          if (msg.role === 'aluno' || msg.role === 'apresentador') player.role = msg.role;
          if (typeof msg.active === 'boolean') player.active = msg.active;
          if (msg.resetSession === true) {
            player.score = 0;
            player.goals = 0;
            player.stampsCount = 0;
            player.emote = '';
            player.emoteAt = 0;
            player.pose = 'none';
            player.poseAt = 0;
          }
          broadcast(room, { type: 'player:update', player });
          break;
        }

        case 'move': {
          player.active = Boolean(msg.active);
          player.invisible = Boolean(msg.invisible) && player.isAdmin;
          player.x = clampNum(msg.x, -66, 26, player.x);
          player.y = clampNum(msg.y, 0.4, 82, player.y);
          player.z = clampNum(msg.z, -52, 65, player.z);
          player.yaw = clampNum(msg.yaw, -100, 100, player.yaw);
          if (typeof msg.score === 'number' && Number.isFinite(msg.score)) {
            player.score = clampNum(msg.score, 0, 99999, player.score);
          }
          if (typeof msg.goals === 'number' && Number.isFinite(msg.goals)) {
            player.goals = clampNum(msg.goals, 0, 9999, player.goals);
          }
          if (typeof msg.stampsCount === 'number' && Number.isFinite(msg.stampsCount)) {
            player.stampsCount = clampNum(msg.stampsCount, 0, 20, player.stampsCount);
          }
          broadcast(
            room,
            {
              type: 'player:move',
              id: player.id,
              active: player.active,
              invisible: player.invisible,
              x: player.x,
              y: player.y,
              z: player.z,
              yaw: player.yaw,
              score: player.score,
              goals: player.goals,
              stampsCount: player.stampsCount,
            },
            playerId
          );
          break;
        }

        case 'door:toggle': {
          const grp = msg.group;
          if (grp === 'rua' || grp === 'azul' || grp === 'esc') {
            room.doors[grp] = typeof msg.open === 'boolean' ? msg.open : !room.doors[grp];
            broadcast(room, { type: 'doors:update', doors: room.doors });
          } else if (grp === 'all') {
            const target = Boolean(msg.open);
            room.doors = { rua: target, azul: target, esc: target };
            broadcast(room, { type: 'doors:update', doors: room.doors });
          }
          break;
        }

        case 'tire:adopt': {
          const idx = Number(msg.index);
          const owner = sanitizeText(msg.owner, 20);
          if (Number.isInteger(idx) && idx >= 0 && idx < 7 && owner) {
            room.adoptions[String(idx)] = owner;
            broadcast(room, {
              type: 'tire:adopted',
              index: idx,
              owner,
              byName: player.name,
            });
          }
          break;
        }

        case 'garden:water': {
          const now = Date.now();
          if (now - lastWaterAt < 700) return;
          lastWaterAt = now;
          room.gardenHealth = Math.min(100, room.gardenHealth + 6);
          player.score += 2;
          broadcast(room, {
            type: 'garden:watered',
            gardenHealth: room.gardenHealth,
            byId: player.id,
            byName: player.name,
            score: player.score,
          });
          break;
        }

        case 'compost:add': {
          const now = Date.now();
          if (now - lastCompostAt < 1200) return;
          lastCompostAt = now;
          room.compostLevel = Math.min(100, room.compostLevel + 10);
          room.gardenHealth = Math.min(100, room.gardenHealth + 5);
          player.score += 4;
          broadcast(room, {
            type: 'compost:updated',
            compostLevel: room.compostLevel,
            gardenHealth: room.gardenHealth,
            byId: player.id,
            byName: player.name,
            score: player.score,
          });
          break;
        }

        case 'ball:kick': {
          const ballIndex = Number(msg.ballIndex);
          if (ballIndex === 0 || ballIndex === 1) {
            const bx = clampNum(msg.x, -45, 20, -6);
            const bz = clampNum(msg.z, -46, -18, -32);
            const vx = clampNum(msg.vx, -36, 36, 0);
            const vz = clampNum(msg.vz, -36, 36, 0);
            broadcast(
              room,
              { type: 'ball:kicked', ballIndex, x: bx, z: bz, vx, vz },
              playerId
            );
          }
          break;
        }

        case 'ball:goal': {
          const now = Date.now();
          if (now - lastGoalAt < 1400) return;
          const ballIndex = Number(msg.ballIndex);
          const scoringTeam: FootballTeam = msg.scoringTeam === 'amarelo' ? 'amarelo' : 'verde';
          const rawGoalType = String(msg.goalType || 'normal');
          const goalType: GoalCelebrationType =
            rawGoalType === 'supremo' || rawGoalType === 'contra' || rawGoalType === 'equipe'
              ? rawGoalType
              : 'normal';
          if (ballIndex === 0 || ballIndex === 1) {
            lastGoalAt = now;
            if (goalType !== 'contra') {
              player.goals += 1;
              player.score += goalType === 'supremo' ? 8 : 5;
            }
            const targetKey = ballIndex === 0 ? 'quadra' : 'mini';
            if (scoringTeam === 'verde') {
              room.footballScores[targetKey][0] += 1;
            } else {
              room.footballScores[targetKey][1] += 1;
            }
            broadcast(room, {
              type: 'ball:scored',
              ballIndex,
              scoringTeam,
              goalType,
              footballScores: room.footballScores,
              byId: player.id,
              byName: player.name,
              goals: player.goals,
              score: player.score,
            });
          }
          break;
        }

        case 'ball:save': {
          const now = Date.now();
          if (now - lastSaveAt < 700) return;
          const ballIndex = Number(msg.ballIndex);
          const team: FootballTeam = msg.team === 'amarelo' ? 'amarelo' : 'verde';
          const saveType: SaveCelebrationType = msg.saveType === 'milagre' ? 'milagre' : 'defesaca';
          if (ballIndex === 0 || ballIndex === 1) {
            lastSaveAt = now;
            player.score = Math.min(99999, player.score + (saveType === 'milagre' ? 4 : 2));
            broadcast(room, {
              type: 'ball:saved',
              ballIndex,
              team,
              saveType,
              byId: player.id,
              byName: player.name,
              score: player.score,
            });
          }
          break;
        }

        case 'football:position': {
          const team: FootballTeam = msg.team === 'amarelo' ? 'amarelo' : 'verde';
          const posRaw = String(msg.position || 'atacante');
          const pos: FootballPosition =
            posRaw === 'goleiro' || posRaw === 'zagueiro' || posRaw === 'meia'
              ? posRaw
              : 'atacante';
          player.team = team;
          player.footballPosition = pos;
          broadcast(room, { type: 'player:update', player });
          break;
        }

        case 'pose': {
          const pose: AvatarPose =
            msg.pose === 'thumbsup' ||
            msg.pose === 'wave' ||
            msg.pose === 'jump' ||
            msg.pose === 'cheer' ||
            msg.pose === 'clap' ||
            msg.pose === 'kick' ||
            msg.pose === 'sit' ||
            msg.pose === 'save'
              ? msg.pose
              : 'none';
          const bubble = sanitizeText(msg.bubble, 18);
          player.pose = pose;
          player.poseAt = Date.now();
          player.emote = bubble;
          player.emoteAt = Date.now();
          broadcast(room, {
            type: 'player:pose',
            id: player.id,
            pose,
            poseAt: player.poseAt,
            bubble,
          });
          break;
        }

        case 'exhibition:like': {
          const pid = String(msg.projectId || '');
          if (Object.prototype.hasOwnProperty.call(room.exhibitionLikes, pid)) {
            room.exhibitionLikes[pid] = Math.min(9999, (room.exhibitionLikes[pid] || 0) + 1);
            player.score = Math.min(99999, player.score + 5);
            broadcast(room, {
              type: 'exhibition:liked',
              projectId: pid,
              exhibitionLikes: room.exhibitionLikes,
              byId: player.id,
              score: player.score,
            });
          }
          break;
        }

        case 'compost:challenge': {
          const now = Date.now();
          if (now - lastCompostAt < 1800) return;
          lastCompostAt = now;
          room.compostLevel = Math.min(100, room.compostLevel + 18);
          room.gardenHealth = Math.min(100, room.gardenHealth + 10);
          player.score = Math.min(99999, player.score + 12);
          broadcast(room, {
            type: 'compost:updated',
            compostLevel: room.compostLevel,
            gardenHealth: room.gardenHealth,
            byId: player.id,
            byName: player.name,
            score: player.score,
          });
          break;
        }

        case 'seed:collect': {
          const seedId = sanitizeText(msg.seedId, 24);
          if (seedId) {
            player.score = Math.min(99999, player.score + 10);
            broadcast(room, { type: 'player:update', player });
          }
          break;
        }

        case 'chat': {
          const now = Date.now();
          if (now - lastChatAt < 350) return;
          const text = sanitizeText(msg.text, 80);
          if (!text) return;
          lastChatAt = now;
          const item: ChatItem = {
            id: `m_${now.toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
            playerId: player.id,
            author: player.name,
            color: player.color,
            text,
            ts: now,
          };
          room.chat.push(item);
          if (room.chat.length > 20) room.chat.shift();
          broadcast(room, { type: 'chat:message', item });
          break;
        }

        case 'chalkboard:write': {
          const text = sanitizeText(msg.text, 120);
          if (!text) return;
          if (verifyAdminCode(text)) {
            // Never broadcast secret admin code to room chalkboard
            player.isAdmin = true;
            const adminToken = issueAdminSessionToken();
            ws.send(JSON.stringify({ type: 'admin:granted', isAdmin: true, adminToken }));
            broadcast(room, { type: 'player:update', player });
            return;
          }
          room.adminWorld.chalkboardText = text;
          broadcast(room, { type: 'admin:world', adminWorld: room.adminWorld });
          break;
        }

        case 'admin:auth': {
          const now = Date.now();
          if (now - lastAuthAt < 400) return;
          lastAuthAt = now;
          const code = String(msg.code ?? '');
          if (verifyAdminCode(code)) {
            player.isAdmin = true;
            const adminToken = issueAdminSessionToken();
            ws.send(JSON.stringify({ type: 'admin:granted', isAdmin: true, adminToken }));
            broadcast(room, { type: 'player:update', player });
          } else {
            ws.send(JSON.stringify({ type: 'admin:denied' }));
          }
          break;
        }

        case 'admin:action': {
          if (!player.isAdmin) return;
          const action = String(msg.action || '');
          switch (action) {
            case 'sky': {
              const preset = String(msg.skyPreset || 'dia');
              if (
                preset === 'dia' ||
                preset === 'por-do-sol' ||
                preset === 'noite' ||
                preset === 'chuva'
              ) {
                room.adminWorld.skyPreset = preset;
                room.adminWorld.rain = preset === 'chuva';
                broadcast(room, { type: 'admin:world', adminWorld: room.adminWorld });
              }
              break;
            }
            case 'rain': {
              room.adminWorld.rain = Boolean(msg.rain);
              if (!room.adminWorld.rain && room.adminWorld.skyPreset === 'chuva') {
                room.adminWorld.skyPreset = 'dia';
              }
              broadcast(room, { type: 'admin:world', adminWorld: room.adminWorld });
              break;
            }
            case 'freeze': {
              room.adminWorld.frozen = Boolean(msg.frozen);
              broadcast(room, { type: 'admin:world', adminWorld: room.adminWorld });
              break;
            }
            case 'gravity': {
              const g = String(msg.ballGravity || 'normal');
              if (g === 'normal' || g === 'lua' || g === 'turbo') {
                room.adminWorld.ballGravity = g;
                broadcast(room, { type: 'admin:world', adminWorld: room.adminWorld });
              }
              break;
            }
            case 'announce': {
              const text = sanitizeText(msg.text, 100);
              room.adminWorld.announcement = text;
              room.adminWorld.announcementAt = Date.now();
              broadcast(room, { type: 'admin:world', adminWorld: room.adminWorld });
              break;
            }
            case 'chalkboard': {
              const text = sanitizeText(msg.text, 120);
              room.adminWorld.chalkboardText = text || 'Horta Escolar 3D';
              broadcast(room, { type: 'admin:world', adminWorld: room.adminWorld });
              break;
            }
            case 'set_music': {
              if (msg.music === null || msg.music === undefined) {
                room.adminWorld.roomMusic = null;
                broadcast(room, { type: 'admin:world', adminWorld: room.adminWorld });
              } else {
                const validated = sanitizeRoomMusicPayload(msg.music, player.name);
                if (validated) {
                  room.adminWorld.roomMusic = validated;
                  broadcast(room, { type: 'admin:world', adminWorld: room.adminWorld });
                }
              }
              break;
            }
            case 'clear_spray': {
              room.sprayStrokes = [];
              broadcast(room, { type: 'spray:cleared' });
              break;
            }
            case 'fill_garden': {
              room.gardenHealth = 100;
              room.compostLevel = 100;
              broadcast(room, {
                type: 'compost:updated',
                compostLevel: room.compostLevel,
                gardenHealth: room.gardenHealth,
                byId: player.id,
                byName: player.name,
                score: player.score,
              });
              break;
            }
            case 'reset_balls': {
              broadcast(room, { type: 'balls:reset' });
              break;
            }
            case 'doors': {
              const target = Boolean(msg.open);
              room.doors = { rua: target, azul: target, esc: target };
              broadcast(room, { type: 'doors:update', doors: room.doors });
              break;
            }
            case 'summon_all': {
              const tx = clampNum(msg.x, -65, 18, player.x);
              const tz = clampNum(msg.z, -48, 60, player.z);
              for (const [pid, targetWs] of room.clients.entries()) {
                if (pid === player.id) continue;
                const p = room.players.get(pid);
                if (p && !p.isAdmin && targetWs.readyState === WebSocket.OPEN) {
                  p.x = tx;
                  p.z = tz;
                  targetWs.send(JSON.stringify({ type: 'admin:teleport', x: tx, z: tz }));
                }
              }
              break;
            }
            case 'teleport_player': {
              const targetId = String(msg.targetId || '');
              const targetWs = room.clients.get(targetId);
              const p = room.players.get(targetId);
              const tx = clampNum(msg.x, -65, 18, 14.5);
              const tz = clampNum(msg.z, -48, 60, 57.5);
              if (p && targetWs && targetWs.readyState === WebSocket.OPEN) {
                p.x = tx;
                p.z = tz;
                targetWs.send(JSON.stringify({ type: 'admin:teleport', x: tx, z: tz }));
              }
              break;
            }
            case 'ring_bell': {
              broadcast(room, {
                type: 'school:bell_rung',
                byId: player.id,
                byName: player.name,
              });
              break;
            }
            case 'fireworks': {
              const fx = clampNum(msg.x, -65, 22, player.x);
              const fz = clampNum(msg.z, -52, 62, player.z);
              broadcast(room, { type: 'admin:fireworks', x: fx, z: fz });
              break;
            }
            case 'mass_pose': {
              const pose: AvatarPose =
                msg.pose === 'thumbsup' ||
                msg.pose === 'wave' ||
                msg.pose === 'jump' ||
                msg.pose === 'cheer' ||
                msg.pose === 'clap' ||
                msg.pose === 'kick'
                  ? msg.pose
                  : 'cheer';
              const now = Date.now();
              room.players.forEach((p) => {
                p.pose = pose;
                p.poseAt = now;
              });
              broadcast(room, { type: 'admin:mass_pose', pose, poseAt: now });
              break;
            }
            case 'grant_spray_all': {
              broadcast(room, { type: 'admin:grant_spray' });
              break;
            }
            case 'reset_seeds': {
              broadcast(room, { type: 'admin:reset_seeds' });
              break;
            }
            case 'football_score': {
              const courtKey = msg.courtKey === 'mini' ? 'mini' : 'quadra';
              if (msg.reset === true) {
                room.footballScores = { quadra: [0, 0], mini: [0, 0] };
              } else {
                const idx = msg.team === 'amarelo' ? 1 : 0;
                const delta = clampNum(msg.delta, -10, 10, 1);
                room.footballScores[courtKey][idx] = Math.max(
                  0,
                  room.footballScores[courtKey][idx] + delta
                );
              }
              broadcast(room, {
                type: 'football:scores_sync',
                footballScores: room.footballScores,
              });
              break;
            }
            case 'give_score': {
              const targetId = String(msg.targetId || '');
              const amount = clampNum(msg.amount, -500, 500, 10);
              if (targetId === 'all') {
                room.players.forEach((p) => {
                  p.score = Math.max(0, Math.min(99999, p.score + amount));
                });
                broadcast(room, { type: 'players:sync', players: serializePlayers(room) });
              } else {
                const p = room.players.get(targetId);
                if (p) {
                  p.score = Math.max(0, Math.min(99999, p.score + amount));
                  broadcast(room, { type: 'player:update', player: p });
                }
              }
              break;
            }
            case 'give_goal': {
              const targetId = String(msg.targetId || '');
              const amount = clampNum(msg.amount, -20, 20, 1);
              const p = room.players.get(targetId);
              if (p) {
                p.goals = Math.max(0, Math.min(9999, p.goals + amount));
                broadcast(room, { type: 'player:update', player: p });
              }
              break;
            }
            case 'set_team': {
              const targetId = String(msg.targetId || '');
              const p = room.players.get(targetId);
              if (p) {
                p.team = msg.team === 'amarelo' ? 'amarelo' : 'verde';
                broadcast(room, { type: 'player:update', player: p });
              }
              break;
            }
            case 'reset_scores': {
              room.players.forEach((p) => {
                p.score = 0;
                p.goals = 0;
              });
              broadcast(room, { type: 'players:sync', players: serializePlayers(room) });
              break;
            }
            case 'kick_player': {
              const targetId = String(msg.targetId || '');
              if (targetId && targetId !== player.id) {
                const targetWs = room.clients.get(targetId);
                if (targetWs) {
                  targetWs.close(4000, 'Removido pelo administrador');
                }
              }
              break;
            }
          }
          break;
        }

        case 'spray:paint': {
          const now = Date.now();
          if (now - lastSprayAt < 18) return;
          lastSprayAt = now;
          const x = clampNum(msg.x, -66, 22, 0);
          const y = clampNum(msg.y, 0.02, 12, 1);
          const z = clampNum(msg.z, -51, 63, 0);
          const nx = clampNum(msg.nx, -1, 1, 0);
          const ny = clampNum(msg.ny, -1, 1, 0);
          const nz = clampNum(msg.nz, -1, 1, 1);
          const len = Math.hypot(nx, ny, nz) || 1;
          const hasPrev =
            typeof msg.px === 'number' &&
            Number.isFinite(msg.px) &&
            typeof msg.py === 'number' &&
            Number.isFinite(msg.py) &&
            typeof msg.pz === 'number' &&
            Number.isFinite(msg.pz);
          const stroke: SprayStroke = {
            id: `sp_${now.toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
            x,
            y,
            z,
            nx: nx / len,
            ny: ny / len,
            nz: nz / len,
            color: sanitizeColor(msg.color),
            size: clampNum(msg.size, 0.08, 0.65, 0.24),
          };
          if (hasPrev) {
            const px = clampNum(msg.px, -66, 22, x);
            const py = clampNum(msg.py, 0.02, 12, y);
            const pz = clampNum(msg.pz, -51, 63, z);
            if (Math.hypot(x - px, y - py, z - pz) <= 5.0) {
              stroke.px = px;
              stroke.py = py;
              stroke.pz = pz;
            }
          }
          room.sprayStrokes.push(stroke);
          if (room.sprayStrokes.length > 700) room.sprayStrokes.shift();
          broadcast(room, { type: 'spray:painted', stroke, byId: player.id }, playerId);
          break;
        }

        case 'spray:erase': {
          const ex = clampNum(msg.x, -66, 22, 0);
          const ey = clampNum(msg.y, 0, 12, 1);
          const ez = clampNum(msg.z, -51, 63, 0);
          const er = clampNum(msg.radius, 0.15, 1.5, 0.55);
          const r2 = er * er;
          const before = room.sprayStrokes.length;
          room.sprayStrokes = room.sprayStrokes.filter((s) => {
            if (
              typeof s.px === 'number' &&
              typeof s.py === 'number' &&
              typeof s.pz === 'number'
            ) {
              const vx = s.x - s.px;
              const vy = s.y - s.py;
              const vz = s.z - s.pz;
              const lenSq = vx * vx + vy * vy + vz * vz;
              const t =
                lenSq > 1e-6
                  ? Math.max(0, Math.min(1, ((ex - s.px) * vx + (ey - s.py) * vy + (ez - s.pz) * vz) / lenSq))
                  : 1;
              const cx = s.px + vx * t - ex;
              const cy = s.py + vy * t - ey;
              const cz = s.pz + vz * t - ez;
              return cx * cx + cy * cy + cz * cz > r2;
            }
            const dx = s.x - ex;
            const dy = s.y - ey;
            const dz = s.z - ez;
            return dx * dx + dy * dy + dz * dz > r2;
          });
          if (room.sprayStrokes.length !== before) {
            broadcast(
              room,
              { type: 'spray:erased', x: ex, y: ey, z: ez, radius: er },
              playerId
            );
          }
          break;
        }

        case 'school:bell': {
          const now = Date.now();
          if (now - lastBellAt < 2000) return;
          lastBellAt = now;
          broadcast(
            room,
            { type: 'school:bell_rung', byId: player.id, byName: player.name },
            playerId
          );
          break;
        }

        case 'room:hydrate': {
          if (room.hydratedFromCloud) break;
          room.hydratedFromCloud = true;
          if (msg.adoptions && typeof msg.adoptions === 'object') {
            Object.entries(msg.adoptions as Record<string, unknown>)
              .slice(0, 7)
              .forEach(([k, v]) => {
                if (/^[0-6]$/.test(k) && !room.adoptions[k]) {
                  const cleanOwner = sanitizeText(v, 20);
                  if (cleanOwner) room.adoptions[k] = cleanOwner;
                }
              });
          }
          if (msg.exhibitionLikes && typeof msg.exhibitionLikes === 'object') {
            Object.entries(msg.exhibitionLikes as Record<string, unknown>).forEach(([k, v]) => {
              if (Object.prototype.hasOwnProperty.call(room.exhibitionLikes, k)) {
                room.exhibitionLikes[k] = Math.max(
                  room.exhibitionLikes[k] || 0,
                  Math.round(clampNum(v, 0, 99999, 0))
                );
              }
            });
          }
          if (Array.isArray(msg.sprayStrokes) && room.sprayStrokes.length === 0) {
            room.sprayStrokes = (msg.sprayStrokes as Record<string, unknown>[])
              .slice(-700)
              .map((s, idx) => {
                const nx = clampNum(s?.nx, -1, 1, 0);
                const ny = clampNum(s?.ny, -1, 1, 0);
                const nz = clampNum(s?.nz, -1, 1, 1);
                const len = Math.hypot(nx, ny, nz) || 1;
                const x = clampNum(s?.x, -66, 22, 0);
                const y = clampNum(s?.y, 0.02, 12, 1);
                const z = clampNum(s?.z, -51, 63, 0);
                const item: SprayStroke = {
                  id: sanitizeText(s?.id, 40) || `sp_c_${idx}`,
                  x,
                  y,
                  z,
                  nx: nx / len,
                  ny: ny / len,
                  nz: nz / len,
                  color: sanitizeColor(s?.color),
                  size: clampNum(s?.size, 0.08, 0.65, 0.24),
                };
                if (
                  typeof s?.px === 'number' &&
                  Number.isFinite(s.px) &&
                  typeof s?.py === 'number' &&
                  Number.isFinite(s.py) &&
                  typeof s?.pz === 'number' &&
                  Number.isFinite(s.pz)
                ) {
                  const px = clampNum(s.px, -66, 22, x);
                  const py = clampNum(s.py, 0.02, 12, y);
                  const pz = clampNum(s.pz, -51, 63, z);
                  if (Math.hypot(x - px, y - py, z - pz) <= 5.0) {
                    item.px = px;
                    item.py = py;
                    item.pz = pz;
                  }
                }
                return item;
              });
          }
          if (typeof msg.gardenHealth === 'number') {
            room.gardenHealth = clampNum(msg.gardenHealth, 0, 100, room.gardenHealth);
          }
          if (typeof msg.compostLevel === 'number') {
            room.compostLevel = clampNum(msg.compostLevel, 0, 100, room.compostLevel);
          }
          if (typeof msg.chalkboardText === 'string') {
            const txt = sanitizeText(msg.chalkboardText, 120);
            if (txt) room.adminWorld.chalkboardText = txt;
          }
          if (msg.footballScores && typeof msg.footballScores === 'object') {
            const fsObj = msg.footballScores as { quadra?: unknown[]; mini?: unknown[] };
            if (Array.isArray(fsObj.quadra) && fsObj.quadra.length === 2) {
              room.footballScores.quadra = [
                Math.max(room.footballScores.quadra[0], Math.round(clampNum(fsObj.quadra[0], 0, 999, 0))),
                Math.max(room.footballScores.quadra[1], Math.round(clampNum(fsObj.quadra[1], 0, 999, 0))),
              ];
            }
            if (Array.isArray(fsObj.mini) && fsObj.mini.length === 2) {
              room.footballScores.mini = [
                Math.max(room.footballScores.mini[0], Math.round(clampNum(fsObj.mini[0], 0, 999, 0))),
                Math.max(room.footballScores.mini[1], Math.round(clampNum(fsObj.mini[1], 0, 999, 0))),
              ];
            }
          }
          broadcast(room, {
            type: 'room:hydrated',
            adoptions: room.adoptions,
            exhibitionLikes: room.exhibitionLikes,
            exhibitionImages: room.exhibitionImages,
            sprayStrokes: room.sprayStrokes,
            footballScores: room.footballScores,
            gardenHealth: room.gardenHealth,
            compostLevel: room.compostLevel,
            adminWorld: room.adminWorld,
          });
          break;
        }

        case 'exhibition:set_image': {
          if (!player.isAdmin) return;
          const projectId = String(msg.projectId || '');
          if (!Object.prototype.hasOwnProperty.call(room.exhibitionLikes, projectId)) return;
          const rawUrl = typeof msg.dataUrl === 'string' ? msg.dataUrl.trim() : '';
          if (rawUrl === '') {
            delete room.exhibitionImages[projectId];
          } else if (rawUrl === '__cleared__') {
            room.exhibitionImages[projectId] = '__cleared__';
          } else {
            const validImg =
              /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(rawUrl) &&
              rawUrl.length <= 350000;
            if (!validImg) return;
            room.exhibitionImages[projectId] = rawUrl;
          }
          broadcast(room, {
            type: 'exhibition:image_updated',
            projectId,
            dataUrl: room.exhibitionImages[projectId] || '',
            exhibitionImages: room.exhibitionImages,
          });
          break;
        }

        case 'radio:request_sync': {
          ws.send(
            JSON.stringify({
              type: 'radio:state',
              radio: getGlobalRadioSnapshot(Date.now()),
            })
          );
          break;
        }

        case 'radio:track_ended': {
          const trackId = sanitizeText(msg.trackId, 48);
          const now = Date.now();
          if (globalRadio.handleTrackEnded(trackId, now)) {
            persistGlobalRadioState();
            broadcastGlobalRadioState(now);
          }
          break;
        }

        case 'radio:report_duration': {
          const trackId = sanitizeText(msg.trackId, 48);
          const durationMs = clampNum(msg.durationMs, 0, 6 * 3_600_000, 0);
          if (globalRadio.recordDetectedDuration(trackId, durationMs)) {
            persistGlobalRadioState();
            broadcastGlobalRadioState(Date.now());
          }
          break;
        }

        case 'radio:action': {
          // Strict server-side authorization: regular players CANNOT control global programming
          if (!player.isAdmin) {
            ws.send(
              JSON.stringify({
                type: 'radio:denied',
                error: 'Apenas administradores podem controlar a programação da CULTIVANDO FM.',
              })
            );
            return;
          }
          const now = Date.now();
          const radioAction = String(msg.action || '');
          let actionErr: string | undefined;
          let shouldBroadcast = false;

          switch (radioAction) {
            case 'next': {
              const r = globalRadio.advanceToNext(now, player.name, true);
              if (!r.ok) actionErr = r.error;
              shouldBroadcast = true;
              break;
            }
            case 'select': {
              const trackId = sanitizeText(msg.trackId, 48);
              const r = globalRadio.selectTrack(trackId, now, player.name);
              if (!r.ok) actionErr = r.error;
              else shouldBroadcast = true;
              break;
            }
            case 'pause': {
              globalRadio.pause(now, player.name);
              shouldBroadcast = true;
              break;
            }
            case 'resume': {
              const r = globalRadio.resume(now, player.name);
              if (!r.ok) actionErr = r.error;
              else shouldBroadcast = true;
              break;
            }
            case 'mode': {
              const modeRaw = String(msg.mode || '');
              if (modeRaw === 'shuffle' || modeRaw === 'sequential') {
                globalRadio.setMode(modeRaw as RadioPlaybackMode, now, player.name);
                shouldBroadcast = true;
              }
              break;
            }
            case 'reshuffle': {
              globalRadio.reshuffle(now, player.name);
              shouldBroadcast = true;
              break;
            }
            case 'add_link':
            case 'add_track': {
              const r = globalRadio.addLinkTrack(
                {
                  url: String(msg.url ?? ''),
                  title: typeof msg.title === 'string' ? msg.title : undefined,
                  artist: typeof msg.artist === 'string' ? msg.artist : undefined,
                  durationMs: typeof msg.durationMs === 'number' ? msg.durationMs : 0,
                },
                now,
                player.name
              );
              if (!r.ok) actionErr = r.error;
              else shouldBroadcast = true;
              break;
            }
            case 'edit_track': {
              const r = globalRadio.editTrack(
                {
                  id: sanitizeText(msg.id, 48),
                  title: typeof msg.title === 'string' ? msg.title : undefined,
                  artist: typeof msg.artist === 'string' ? msg.artist : undefined,
                  url: typeof msg.url === 'string' ? msg.url : undefined,
                  durationMs: typeof msg.durationMs === 'number' ? msg.durationMs : undefined,
                  enabled: typeof msg.enabled === 'boolean' ? msg.enabled : undefined,
                },
                now,
                player.name
              );
              if (!r.ok) actionErr = r.error;
              else shouldBroadcast = true;
              break;
            }
            case 'remove_track': {
              const id = sanitizeText(msg.id, 48);
              const r = globalRadio.removeTrack(id, now, player.name);
              if (r.ok) {
                deleteUnreferencedUploadedFile(r.removedFileId);
                shouldBroadcast = true;
              } else {
                actionErr = 'Música não encontrada para remover.';
              }
              break;
            }
            case 'clear_all': {
              const r = globalRadio.clearAll(now, player.name);
              if (r.removedFileIds) {
                for (const fid of r.removedFileIds) {
                  deleteUnreferencedUploadedFile(fid);
                }
              }
              shouldBroadcast = true;
              break;
            }
          }

          if (actionErr) {
            ws.send(JSON.stringify({ type: 'radio:error', error: actionErr }));
          }
          if (shouldBroadcast) {
            persistGlobalRadioState();
            broadcastGlobalRadioState(Date.now());
          }
          break;
        }
      }
    });

    ws.on('close', () => {
      if (playerAdminToken) {
        adminSessions.delete(playerAdminToken);
        playerAdminToken = null;
      }
      room.clients.delete(playerId);
      room.players.delete(playerId);
      room.lastActivity = Date.now();
      broadcast(room, { type: 'player:leave', id: playerId });
    });
  });

  // Authoritative 1-second tick for synchronized CULTIVANDO FM track auto-advance
  setInterval(() => {
    const now = Date.now();
    if (globalRadio.tick(now)) {
      persistGlobalRadioState();
      broadcastGlobalRadioState(now);
    }
  }, 1000);

  setInterval(() => {
    const now = Date.now();
    for (const [id, room] of rooms.entries()) {
      if (room.players.size === 0 && now - room.lastActivity > 5 * 60 * 1000) {
        rooms.delete(id);
        continue;
      }
      if (room.gardenHealth > 25 && room.players.size > 0) {
        room.gardenHealth = Math.max(25, room.gardenHealth - 1);
      }
    }
  }, 30000);

  app.all('/api/*', (_req, res) => {
    res.status(404).json({ error: 'Rota de API não encontrada.' });
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(
      express.static(distDir, {
        maxAge: '7d',
        setHeaders: (res, filePath) => {
          if (filePath.endsWith('.html')) {
            res.setHeader('Cache-Control', 'no-cache');
          }
        },
      })
    );
    app.get('*', (_req, res) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.setHeader('Cache-Control', 'no-cache');
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build not found');
      }
    });
  }

  let shuttingDown = false;
  const handleGracefulShutdown = () => {
    if (shuttingDown) return;
    shuttingDown = true;
    persistGlobalRadioState();
    httpServer.close(() => process.exit(0));
    setTimeout(() => process.exit(0), 2500).unref();
  };
  process.once('SIGTERM', handleGracefulShutdown);
  process.once('SIGINT', handleGracefulShutdown);

  httpServer.listen(PORT, '0.0.0.0', () => {
    const trackCount = globalRadio.getSnapshot(Date.now()).catalog.length;
    console.log(
      `Horta Escolar 3D server running on http://0.0.0.0:${PORT} (radio storage: ${RADIO_STORAGE_MODE}, tracks: ${trackCount})`
    );
  });
}

startServer();
