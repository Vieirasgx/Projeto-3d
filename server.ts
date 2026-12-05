import express from 'express';
import { createHash, randomBytes, timingSafeEqual } from 'node:crypto';
import { createServer } from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { WebSocketServer, WebSocket } from 'ws';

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

type SpotifyEmbedType = 'playlist' | 'artist' | 'track' | 'album';
type RoomMusicSource = 'spotify' | 'youtube' | 'audio';

interface RoomMusicState {
  id: string;
  source: RoomMusicSource;
  title: string;
  subtitle: string;
  embedType?: SpotifyEmbedType;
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

function parseAllowedSpotifyLink(
  raw: string
): { embedType: SpotifyEmbedType; spotifyId: string } | null {
  const trimmed = raw.trim().slice(0, 400);
  if (!trimmed) return null;
  const uriMatch = /^spotify:(track|playlist|album|artist):([a-zA-Z0-9]{22})$/.exec(trimmed);
  if (uriMatch) {
    return { embedType: uriMatch[1] as SpotifyEmbedType, spotifyId: uriMatch[2] };
  }
  try {
    const withProto = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
    const u = new URL(withProto);
    if (u.protocol !== 'https:' && u.protocol !== 'http:') return null;
    const host = u.hostname.toLowerCase();
    if (host !== 'open.spotify.com' && host !== 'play.spotify.com') return null;
    const m =
      /^\/(?:embed\/)?(?:intl-[a-z-]+\/)?(track|playlist|album|artist)\/([a-zA-Z0-9]{22})(?:\/|$)/.exec(
        u.pathname
      );
    if (!m) return null;
    return { embedType: m[1] as SpotifyEmbedType, spotifyId: m[2] };
  } catch {
    return null;
  }
}

function parseAllowedYouTubeLink(raw: string): { videoId: string } | null {
  const trimmed = raw.trim().slice(0, 400);
  if (!trimmed) return null;
  try {
    const withProto = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
    const u = new URL(withProto);
    if (u.protocol !== 'https:' && u.protocol !== 'http:') return null;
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
    return /^[a-zA-Z0-9_-]{11}$/.test(candidate) ? { videoId: candidate } : null;
  } catch {
    return null;
  }
}

function isTrustedItunesAudioUrl(raw: unknown): raw is string {
  if (typeof raw !== 'string' || raw.length > 500) return false;
  try {
    const u = new URL(raw);
    return u.protocol === 'https:' && u.hostname.toLowerCase() === 'audio-ssl.itunes.apple.com';
  } catch {
    return false;
  }
}

function isTrustedArtworkUrl(raw: unknown): raw is string {
  if (typeof raw !== 'string' || raw.length > 500) return false;
  try {
    const u = new URL(raw);
    if (u.protocol !== 'https:') return false;
    const h = u.hostname.toLowerCase();
    return /^is\d+-ssl\.mzstatic\.com$/.test(h) || h === 'i.ytimg.com';
  } catch {
    return false;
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

  if (source === 'spotify') {
    const embedType = String(obj.embedType || '');
    const mediaId = String(obj.mediaId || '');
    if (
      (embedType === 'track' ||
        embedType === 'playlist' ||
        embedType === 'album' ||
        embedType === 'artist') &&
      /^[a-zA-Z0-9]{22}$/.test(mediaId)
    ) {
      return {
        id: `sp_${embedType}_${mediaId}_${now.toString(36)}`,
        source: 'spotify',
        title,
        subtitle,
        embedType,
        mediaId,
        setBy: adminName,
        setAt: now,
      };
    }
    return null;
  }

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

  if (source === 'audio') {
    if (!isTrustedItunesAudioUrl(obj.audioUrl)) return null;
    const artworkUrl = isTrustedArtworkUrl(obj.artworkUrl) ? obj.artworkUrl : undefined;
    return {
      id: `au_${now.toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
      source: 'audio',
      title,
      subtitle,
      audioUrl: obj.audioUrl,
      artworkUrl,
      setBy: adminName,
      setAt: now,
    };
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
        'proj-irrigacao': 0,
        'proj-sombrite': 0,
      },
      exhibitionImages: {},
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

  // Admin-only music search (queries fixed official iTunes BR Search API — zero arbitrary URL fetch)
  app.get('/api/admin/music/search', async (req, res) => {
    const session = findVerifiedAdminSession(req.headers.authorization);
    if (!session) {
      res.status(403).json({ error: 'Apenas o administrador pode pesquisar músicas.' });
      return;
    }
    const now = Date.now();
    if (now - session.lastMusicReqAt < 350) {
      res.status(429).json({ error: 'Aguarde um instante antes de pesquisar novamente.' });
      return;
    }
    session.lastMusicReqAt = now;

    const q = sanitizeText(req.query.q, 80);
    if (q.length < 2) {
      res.json({ results: [] });
      return;
    }

    try {
      const apiUrl = new URL('https://itunes.apple.com/search');
      apiUrl.searchParams.set('term', q);
      apiUrl.searchParams.set('entity', 'song');
      apiUrl.searchParams.set('country', 'BR');
      apiUrl.searchParams.set('limit', '12');

      const upstream = await fetch(apiUrl.toString(), {
        headers: { Accept: 'application/json' },
        signal: AbortSignal.timeout(6000),
      });
      if (!upstream.ok) {
        res.status(502).json({ error: 'Falha ao consultar catálogo de músicas.' });
        return;
      }
      const data = (await upstream.json()) as {
        results?: Array<Record<string, unknown>>;
      };
      const results = (Array.isArray(data.results) ? data.results : [])
        .filter((item) => isTrustedItunesAudioUrl(item.previewUrl))
        .slice(0, 10)
        .map((item) => {
          const trackId = String(item.trackId ?? '');
          const trackName = sanitizeText(item.trackName, 70) || 'Faixa';
          const artistName = sanitizeText(item.artistName, 50) || 'Artista';
          const albumName = sanitizeText(item.collectionName, 50);
          const rawArt = String(item.artworkUrl100 ?? '').replace('100x100bb', '200x200bb');
          const artworkUrl = isTrustedArtworkUrl(rawArt) ? rawArt : undefined;
          return {
            id: `itunes_${trackId}`,
            title: trackName,
            artist: artistName,
            subtitle: albumName ? `${artistName} · ${albumName}` : artistName,
            audioUrl: String(item.previewUrl),
            artworkUrl,
            durationMs: clampNum(item.trackTimeMillis, 0, 900000, 30000),
          };
        });
      res.json({ results });
    } catch {
      res.status(502).json({ error: 'Não foi possível pesquisar agora. Tente novamente.' });
    }
  });

  // Admin-only music link resolver (reconstructs canonical Spotify/YouTube URLs before oEmbed lookup)
  app.get('/api/admin/music/resolve', async (req, res) => {
    const session = findVerifiedAdminSession(req.headers.authorization);
    if (!session) {
      res.status(403).json({ error: 'Apenas o administrador pode adicionar músicas por link.' });
      return;
    }
    const now = Date.now();
    if (now - session.lastMusicReqAt < 300) {
      res.status(429).json({ error: 'Aguarde um instante.' });
      return;
    }
    session.lastMusicReqAt = now;

    const rawUrl = typeof req.query.url === 'string' ? req.query.url.trim().slice(0, 400) : '';
    const sp = parseAllowedSpotifyLink(rawUrl);
    if (sp) {
      const labelMap: Record<SpotifyEmbedType, string> = {
        track: 'Música do Spotify',
        playlist: 'Playlist do Spotify',
        album: 'Álbum do Spotify',
        artist: 'Artista do Spotify',
      };
      let title = labelMap[sp.embedType];
      const subtitle = `Spotify · ${labelMap[sp.embedType]}`;
      try {
        const canonical = `https://open.spotify.com/${sp.embedType}/${sp.spotifyId}`;
        const oembed = new URL('https://open.spotify.com/oembed');
        oembed.searchParams.set('url', canonical);
        const r = await fetch(oembed.toString(), { signal: AbortSignal.timeout(4000) });
        if (r.ok) {
          const j = (await r.json()) as { title?: unknown };
          const cleanTitle = sanitizeText(j.title, 72);
          if (cleanTitle) title = cleanTitle;
        }
      } catch {
        // Keep fallback label
      }
      res.json({
        source: 'spotify',
        embedType: sp.embedType,
        mediaId: sp.spotifyId,
        title,
        subtitle,
      });
      return;
    }

    const yt = parseAllowedYouTubeLink(rawUrl);
    if (yt) {
      let title = 'Vídeo do YouTube';
      let subtitle = 'YouTube · Tocando na escola';
      try {
        const canonical = `https://www.youtube.com/watch?v=${yt.videoId}`;
        const oembed = new URL('https://www.youtube.com/oembed');
        oembed.searchParams.set('url', canonical);
        oembed.searchParams.set('format', 'json');
        const r = await fetch(oembed.toString(), { signal: AbortSignal.timeout(4000) });
        if (r.ok) {
          const j = (await r.json()) as { title?: unknown; author_name?: unknown };
          const cleanTitle = sanitizeText(j.title, 72);
          const cleanAuthor = sanitizeText(j.author_name, 50);
          if (cleanTitle) title = cleanTitle;
          if (cleanAuthor) subtitle = `${cleanAuthor} · YouTube`;
        }
      } catch {
        // Keep fallback label
      }
      res.json({
        source: 'youtube',
        mediaId: yt.videoId,
        title,
        subtitle,
        artworkUrl: `https://i.ytimg.com/vi/${yt.videoId}/hqdefault.jpg`,
      });
      return;
    }

    res.status(400).json({
      error: 'Link não suportado. Cole um link válido do Spotify ou do YouTube.',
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

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build not found');
      }
    });
  }

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`Horta Escolar 3D server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
