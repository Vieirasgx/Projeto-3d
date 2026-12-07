import {
  AdminWorldState,
  AvatarGender,
  AvatarPose,
  ChatMessage,
  DoorGroup,
  FootballPosition,
  FootballScores,
  FootballTeam,
  GoalCelebrationType,
  MultiplayerPlayer,
  RoleMode,
  SaveCelebrationType,
  SkyPreset,
  SprayStroke,
} from './data';
import { RadioStateSnapshot } from '../shared/radioCatalog';
import { RadioStationEngine } from '../shared/radioEngine';

export interface MultiplayerSnapshot {
  connected: boolean;
  selfId: string | null;
  isAdmin: boolean;
  roomId: string;
  players: MultiplayerPlayer[];
  gardenHealth: number;
  compostLevel: number;
  footballScores: FootballScores;
  exhibitionLikes: Record<string, number>;
  exhibitionImages: Record<string, string>;
  adoptions: Record<string, string>;
  adminWorld: AdminWorldState;
  radio: RadioStateSnapshot;
  chat: ChatMessage[];
}

export interface MultiplayerHandlers {
  onSnapshot: (snap: MultiplayerSnapshot) => void;
  onDoorsSync: (doors: Record<DoorGroup, boolean>) => void;
  onAdoptionsSync: (adoptions: Record<string, string>) => void;
  onTireAdopted: (data: { index: number; owner: string; byName: string }) => void;
  onGardenWatered: (data: {
    gardenHealth: number;
    byId: string;
    byName: string;
    score: number;
  }) => void;
  onCompostUpdated: (data: {
    compostLevel: number;
    gardenHealth: number;
    byId: string;
    byName: string;
    score: number;
  }) => void;
  onBallKicked: (data: {
    ballIndex: number;
    x: number;
    z: number;
    vx: number;
    vz: number;
  }) => void;
  onBallScored: (data: {
    ballIndex: number;
    scoringTeam: FootballTeam;
    goalType: GoalCelebrationType;
    footballScores: FootballScores;
    byId: string;
    byName: string;
    goals: number;
    score: number;
  }) => void;
  onBallSaved?: (data: {
    ballIndex: number;
    team: FootballTeam;
    saveType: SaveCelebrationType;
    byId: string;
    byName: string;
    score: number;
  }) => void;
  onBallsReset: () => void;
  onPlayerRemoteMove: (player: MultiplayerPlayer) => void;
  onPlayerRemoteRemove: (id: string) => void;
  onPlayerRemotePose: (id: string, pose: AvatarPose, bubble: string, poseAt: number) => void;
  onSpraySync: (strokes: SprayStroke[]) => void;
  onSprayPainted: (stroke: SprayStroke, byId: string) => void;
  onSprayErased?: (data: { x: number; y: number; z: number; radius: number }) => void;
  onSprayCleared: () => void;
  onAdminWorldSync: (world: AdminWorldState) => void;
  onAdminGranted: () => void;
  onAdminTeleport: (x: number, z: number) => void;
  onSchoolBellRung?: (data: { byId: string; byName: string }) => void;
  onAdminFireworks?: (x: number, z: number) => void;
  onAdminMassPose?: (pose: AvatarPose) => void;
  onAdminGrantSpray?: () => void;
  onAdminResetSeeds?: () => void;
  onFootballScoresSync?: (scores: FootballScores) => void;
  onExhibitionImagesSync?: (images: Record<string, string>) => void;
  onRadioState?: (radio: RadioStateSnapshot) => void;
  onRadioDenied?: (error: string) => void;
  onRadioError?: (error: string) => void;
}

const DEFAULT_ADMIN_WORLD: AdminWorldState = {
  skyPreset: 'dia',
  rain: false,
  frozen: false,
  ballGravity: 'normal',
  chalkboardText: 'Horta Escolar 3D\nBem-vindos à nossa escola!',
  announcement: '',
  announcementAt: 0,
  roomMusic: null,
};

export class MultiplayerClient {
  private ws: WebSocket | null = null;
  private handlers: MultiplayerHandlers;
  private roomId: string;
  private role: RoleMode;
  private name: string;
  private color: string;
  private gender: AvatarGender;
  private closedManually = false;
  private reconnectTimer: number | null = null;
  private reconnectDelay = 1000;

  private selfId: string | null = null;
  private isAdmin = false;
  private adminToken: string | null = null;
  private connected = false;
  private players = new Map<string, MultiplayerPlayer>();
  private gardenHealth = 68;
  private compostLevel = 35;
  private footballScores: FootballScores = { quadra: [0, 0], mini: [0, 0] };
  private exhibitionLikes: Record<string, number> = {
    'proj-pneus': 0,
    'proj-compostagem': 0,
    'proj-sala1-3': 0,
    'proj-sala1-4': 0,
    'proj-irrigacao': 0,
  };
  private exhibitionImages: Record<string, string> = {};
  private adoptions: Record<string, string> = {};
  private adminWorld: AdminWorldState = { ...DEFAULT_ADMIN_WORLD };
  private radio: RadioStateSnapshot = new RadioStationEngine().getSnapshot();
  private chat: ChatMessage[] = [];

  constructor(
    opts: { roomId: string; role: RoleMode; name: string; color: string; gender: AvatarGender },
    handlers: MultiplayerHandlers
  ) {
    this.roomId = opts.roomId;
    this.role = opts.role;
    this.name = opts.name;
    this.color = opts.color;
    this.gender = opts.gender;
    this.handlers = handlers;
    this.connect();
  }

  private connect() {
    if (this.closedManually) return;
    const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const params = new URLSearchParams({
      sala: this.roomId,
      role: this.role,
      nome: this.name,
      cor: this.color,
      genero: this.gender,
    });
    const url = `${proto}//${window.location.host}/ws?${params.toString()}`;
    const ws = new WebSocket(url);
    this.ws = ws;

    ws.onopen = () => {
      this.connected = true;
      this.reconnectDelay = 1000;
      this.emitSnapshot();
    };

    ws.onmessage = (evt) => {
      let msg: Record<string, unknown>;
      try {
        msg = JSON.parse(String(evt.data));
      } catch {
        return;
      }
      if (!msg || typeof msg.type !== 'string') return;
      this.handleMessage(msg);
    };

    ws.onclose = () => {
      this.connected = false;
      this.emitSnapshot();
      if (!this.closedManually) {
        this.reconnectTimer = window.setTimeout(() => {
          this.reconnectDelay = Math.min(5000, this.reconnectDelay * 1.5);
          this.connect();
        }, this.reconnectDelay);
      }
    };

    ws.onerror = () => {
      // Handled by onclose
    };
  }

  private handleMessage(msg: Record<string, unknown>) {
    switch (msg.type) {
      case 'init': {
        this.selfId = String(msg.selfId || '');
        this.roomId = String(msg.roomId || this.roomId);
        this.gardenHealth = Number(msg.gardenHealth ?? 68);
        this.compostLevel = Number(msg.compostLevel ?? 35);
        this.players.clear();
        const list = Array.isArray(msg.players) ? (msg.players as MultiplayerPlayer[]) : [];
        list.forEach((p) => {
          this.players.set(p.id, p);
          if (p.id === this.selfId && p.isAdmin) {
            this.isAdmin = true;
          }
          if (p.id !== this.selfId) {
            this.handlers.onPlayerRemoteMove(p);
          }
        });
        this.chat = Array.isArray(msg.chat) ? (msg.chat as ChatMessage[]) : [];
        if (msg.doors) {
          this.handlers.onDoorsSync(msg.doors as Record<DoorGroup, boolean>);
        }
        if (msg.adoptions) {
          this.adoptions = msg.adoptions as Record<string, string>;
          this.handlers.onAdoptionsSync(this.adoptions);
        }
        if (msg.adminWorld) {
          this.adminWorld = msg.adminWorld as AdminWorldState;
          this.handlers.onAdminWorldSync(this.adminWorld);
        }
        if (Array.isArray(msg.sprayStrokes)) {
          this.handlers.onSpraySync(msg.sprayStrokes as SprayStroke[]);
        }
        if (msg.footballScores) {
          this.footballScores = msg.footballScores as FootballScores;
        }
        if (msg.exhibitionLikes) {
          this.exhibitionLikes = msg.exhibitionLikes as Record<string, number>;
        }
        if (msg.exhibitionImages && typeof msg.exhibitionImages === 'object') {
          this.exhibitionImages = msg.exhibitionImages as Record<string, string>;
          this.handlers.onExhibitionImagesSync?.(this.exhibitionImages);
        }
        if (msg.radio && typeof msg.radio === 'object') {
          this.radio = msg.radio as RadioStateSnapshot;
          this.handlers.onRadioState?.(this.radio);
        }
        this.emitSnapshot();
        break;
      }

      case 'players:sync': {
        const list = Array.isArray(msg.players) ? (msg.players as MultiplayerPlayer[]) : [];
        this.players.clear();
        list.forEach((p) => {
          this.players.set(p.id, p);
        });
        this.emitSnapshot();
        break;
      }

      case 'player:join':
      case 'player:update': {
        const p = msg.player as MultiplayerPlayer | undefined;
        if (!p || !p.id) return;
        this.players.set(p.id, p);
        if (p.id !== this.selfId) {
          this.handlers.onPlayerRemoteMove(p);
        }
        this.emitSnapshot();
        break;
      }

      case 'player:move': {
        const id = String(msg.id || '');
        if (!id || id === this.selfId) return;
        const existing = this.players.get(id);
        if (!existing) return;
        const updated: MultiplayerPlayer = {
          ...existing,
          active: Boolean(msg.active),
          invisible: Boolean(msg.invisible),
          x: Number(msg.x ?? existing.x),
          y: Number(msg.y ?? existing.y),
          z: Number(msg.z ?? existing.z),
          yaw: Number(msg.yaw ?? existing.yaw),
          score: Number(msg.score ?? existing.score),
          goals: Number(msg.goals ?? existing.goals),
          stampsCount: Number(msg.stampsCount ?? existing.stampsCount),
        };
        this.players.set(id, updated);
        this.handlers.onPlayerRemoteMove(updated);
        this.emitSnapshot();
        break;
      }

      case 'player:pose': {
        const id = String(msg.id || '');
        const pose = (msg.pose as AvatarPose) || 'none';
        const bubble = String(msg.bubble || '');
        const poseAt = Number(msg.poseAt || Date.now());
        const existing = this.players.get(id);
        if (existing) {
          this.players.set(id, { ...existing, pose, poseAt, emote: bubble, emoteAt: poseAt });
        }
        if (id !== this.selfId) {
          this.handlers.onPlayerRemotePose(id, pose, bubble, poseAt);
        }
        this.emitSnapshot();
        break;
      }

      case 'player:leave': {
        const id = String(msg.id || '');
        if (!id) return;
        this.players.delete(id);
        this.handlers.onPlayerRemoteRemove(id);
        this.emitSnapshot();
        break;
      }

      case 'doors:update': {
        if (msg.doors) {
          this.handlers.onDoorsSync(msg.doors as Record<DoorGroup, boolean>);
        }
        break;
      }

      case 'tire:adopted': {
        const index = Number(msg.index);
        const owner = String(msg.owner || '');
        if (owner && Number.isInteger(index)) {
          this.adoptions = { ...this.adoptions, [String(index)]: owner };
        }
        this.handlers.onTireAdopted({
          index,
          owner,
          byName: String(msg.byName || ''),
        });
        this.emitSnapshot();
        break;
      }

      case 'garden:watered': {
        this.gardenHealth = Number(msg.gardenHealth ?? this.gardenHealth);
        const byId = String(msg.byId || '');
        const p = this.players.get(byId);
        if (p) {
          this.players.set(byId, { ...p, score: Number(msg.score ?? p.score) });
        }
        this.handlers.onGardenWatered({
          gardenHealth: this.gardenHealth,
          byId,
          byName: String(msg.byName || 'Aluno'),
          score: Number(msg.score || 0),
        });
        this.emitSnapshot();
        break;
      }

      case 'compost:updated': {
        this.compostLevel = Number(msg.compostLevel ?? this.compostLevel);
        this.gardenHealth = Number(msg.gardenHealth ?? this.gardenHealth);
        const byId = String(msg.byId || '');
        const p = this.players.get(byId);
        if (p) {
          this.players.set(byId, { ...p, score: Number(msg.score ?? p.score) });
        }
        this.handlers.onCompostUpdated({
          compostLevel: this.compostLevel,
          gardenHealth: this.gardenHealth,
          byId,
          byName: String(msg.byName || 'Aluno'),
          score: Number(msg.score || 0),
        });
        this.emitSnapshot();
        break;
      }

      case 'ball:kicked': {
        this.handlers.onBallKicked({
          ballIndex: Number(msg.ballIndex),
          x: Number(msg.x),
          z: Number(msg.z),
          vx: Number(msg.vx),
          vz: Number(msg.vz),
        });
        break;
      }

      case 'ball:scored': {
        const byId = String(msg.byId || '');
        const scoringTeam: FootballTeam = msg.scoringTeam === 'amarelo' ? 'amarelo' : 'verde';
        const rawType = String(msg.goalType || 'normal');
        const goalType: GoalCelebrationType =
          rawType === 'supremo' || rawType === 'contra' || rawType === 'equipe'
            ? rawType
            : 'normal';
        if (msg.footballScores) {
          this.footballScores = msg.footballScores as FootballScores;
        }
        const p = this.players.get(byId);
        if (p) {
          this.players.set(byId, {
            ...p,
            goals: Number(msg.goals ?? p.goals),
            score: Number(msg.score ?? p.score),
          });
        }
        this.handlers.onBallScored({
          ballIndex: Number(msg.ballIndex),
          scoringTeam,
          goalType,
          footballScores: this.footballScores,
          byId,
          byName: String(msg.byName || 'Aluno'),
          goals: Number(msg.goals || 0),
          score: Number(msg.score || 0),
        });
        this.emitSnapshot();
        break;
      }

      case 'ball:saved': {
        const byId = String(msg.byId || '');
        const team: FootballTeam = msg.team === 'amarelo' ? 'amarelo' : 'verde';
        const saveType: SaveCelebrationType = msg.saveType === 'milagre' ? 'milagre' : 'defesaca';
        const p = this.players.get(byId);
        if (p) {
          this.players.set(byId, {
            ...p,
            score: Number(msg.score ?? p.score),
          });
        }
        this.handlers.onBallSaved?.({
          ballIndex: Number(msg.ballIndex),
          team,
          saveType,
          byId,
          byName: String(msg.byName || 'Goleiro'),
          score: Number(msg.score || 0),
        });
        this.emitSnapshot();
        break;
      }

      case 'balls:reset': {
        this.handlers.onBallsReset();
        break;
      }

      case 'chat:message': {
        const item = msg.item as ChatMessage | undefined;
        if (!item || !item.id) return;
        if (this.chat.some((c) => c.id === item.id)) return;
        this.chat = [...this.chat, item].slice(-20);
        this.emitSnapshot();
        break;
      }

      case 'spray:painted': {
        const stroke = msg.stroke as SprayStroke | undefined;
        if (!stroke || !stroke.id) return;
        this.handlers.onSprayPainted(stroke, String(msg.byId || ''));
        break;
      }

      case 'spray:erased': {
        this.handlers.onSprayErased?.({
          x: Number(msg.x ?? 0),
          y: Number(msg.y ?? 1),
          z: Number(msg.z ?? 0),
          radius: Number(msg.radius ?? 0.55),
        });
        break;
      }

      case 'spray:cleared': {
        this.handlers.onSprayCleared();
        break;
      }

      case 'admin:granted': {
        this.isAdmin = true;
        this.adminToken =
          typeof msg.adminToken === 'string' && /^[a-f0-9]{64}$/i.test(msg.adminToken)
            ? msg.adminToken
            : null;
        this.handlers.onAdminGranted();
        this.emitSnapshot();
        break;
      }

      case 'admin:world': {
        if (msg.adminWorld) {
          this.adminWorld = msg.adminWorld as AdminWorldState;
          this.handlers.onAdminWorldSync(this.adminWorld);
          this.emitSnapshot();
        }
        break;
      }

      case 'admin:teleport': {
        this.handlers.onAdminTeleport(Number(msg.x ?? 14.5), Number(msg.z ?? 57.5));
        break;
      }

      case 'school:bell_rung': {
        this.handlers.onSchoolBellRung?.({
          byId: String(msg.byId || ''),
          byName: String(msg.byName || 'Visitante'),
        });
        break;
      }

      case 'admin:fireworks': {
        this.handlers.onAdminFireworks?.(Number(msg.x ?? -15), Number(msg.z ?? 15));
        break;
      }

      case 'admin:mass_pose': {
        const pose = (msg.pose as AvatarPose) || 'cheer';
        this.handlers.onAdminMassPose?.(pose);
        break;
      }

      case 'admin:grant_spray': {
        this.handlers.onAdminGrantSpray?.();
        break;
      }

      case 'admin:reset_seeds': {
        this.handlers.onAdminResetSeeds?.();
        break;
      }

      case 'football:scores_sync': {
        if (msg.footballScores) {
          this.footballScores = msg.footballScores as FootballScores;
          this.handlers.onFootballScoresSync?.(this.footballScores);
          this.emitSnapshot();
        }
        break;
      }

      case 'exhibition:liked': {
        if (msg.exhibitionLikes) {
          this.exhibitionLikes = msg.exhibitionLikes as Record<string, number>;
        }
        const byId = String(msg.byId || '');
        const p = this.players.get(byId);
        if (p) {
          this.players.set(byId, { ...p, score: Number(msg.score ?? p.score) });
        }
        this.emitSnapshot();
        break;
      }

      case 'exhibition:image_updated': {
        if (msg.exhibitionImages && typeof msg.exhibitionImages === 'object') {
          this.exhibitionImages = msg.exhibitionImages as Record<string, string>;
        } else {
          const projectId = String(msg.projectId || '');
          const dataUrl = typeof msg.dataUrl === 'string' ? msg.dataUrl : '';
          if (projectId) {
            const next = { ...this.exhibitionImages };
            if (dataUrl) next[projectId] = dataUrl;
            else delete next[projectId];
            this.exhibitionImages = next;
          }
        }
        this.handlers.onExhibitionImagesSync?.(this.exhibitionImages);
        this.emitSnapshot();
        break;
      }

      case 'room:hydrated': {
        if (msg.adoptions) {
          this.adoptions = msg.adoptions as Record<string, string>;
          this.handlers.onAdoptionsSync(this.adoptions);
        }
        if (msg.exhibitionLikes) {
          this.exhibitionLikes = msg.exhibitionLikes as Record<string, number>;
        }
        if (msg.exhibitionImages && typeof msg.exhibitionImages === 'object') {
          this.exhibitionImages = msg.exhibitionImages as Record<string, string>;
          this.handlers.onExhibitionImagesSync?.(this.exhibitionImages);
        }
        if (Array.isArray(msg.sprayStrokes)) {
          this.handlers.onSpraySync(msg.sprayStrokes as SprayStroke[]);
        }
        if (msg.footballScores) {
          this.footballScores = msg.footballScores as FootballScores;
        }
        this.gardenHealth = Number(msg.gardenHealth ?? this.gardenHealth);
        this.compostLevel = Number(msg.compostLevel ?? this.compostLevel);
        if (msg.adminWorld) {
          this.adminWorld = msg.adminWorld as AdminWorldState;
          this.handlers.onAdminWorldSync(this.adminWorld);
        }
        this.emitSnapshot();
        break;
      }

      case 'radio:state': {
        if (msg.radio && typeof msg.radio === 'object') {
          this.radio = msg.radio as RadioStateSnapshot;
          this.handlers.onRadioState?.(this.radio);
          this.emitSnapshot();
        }
        break;
      }

      case 'radio:denied': {
        this.handlers.onRadioDenied?.(
          String(msg.error || 'Apenas administradores podem controlar a CULTIVANDO FM.')
        );
        break;
      }

      case 'radio:error': {
        this.handlers.onRadioError?.(
          String(msg.error || 'Não foi possível concluir a ação na rádio.')
        );
        break;
      }
    }
  }

  private send(payload: unknown) {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify(payload));
    }
  }

  private emitSnapshot() {
    this.handlers.onSnapshot({
      connected: this.connected,
      selfId: this.selfId,
      isAdmin: this.isAdmin,
      roomId: this.roomId,
      players: Array.from(this.players.values()),
      gardenHealth: this.gardenHealth,
      compostLevel: this.compostLevel,
      footballScores: this.footballScores,
      exhibitionLikes: this.exhibitionLikes,
      exhibitionImages: this.exhibitionImages,
      adoptions: this.adoptions,
      adminWorld: this.adminWorld,
      radio: this.radio,
      chat: this.chat,
    });
  }

  public getSelfId(): string | null {
    return this.selfId;
  }

  public getAdminToken(): string | null {
    return this.adminToken;
  }

  public sendProfile(opts: {
    name?: string;
    color?: string;
    gender?: AvatarGender;
    role?: RoleMode;
    active?: boolean;
    resetSession?: boolean;
  }) {
    if (opts.name) this.name = opts.name;
    if (opts.color) this.color = opts.color;
    if (opts.gender) this.gender = opts.gender;
    if (opts.role) this.role = opts.role;
    this.send({ type: 'profile', ...opts });
  }

  public sendMove(data: {
    active: boolean;
    x: number;
    y: number;
    z: number;
    yaw: number;
    score: number;
    goals: number;
    stampsCount: number;
    invisible?: boolean;
  }) {
    this.send({ type: 'move', ...data });
  }

  public sendDoorToggle(group: DoorGroup | 'all', open: boolean) {
    this.send({ type: 'door:toggle', group, open });
  }

  public sendAdoptTire(index: number, owner: string) {
    this.send({ type: 'tire:adopt', index, owner });
  }

  public sendWaterGarden() {
    this.send({ type: 'garden:water' });
  }

  public sendCompostAdd() {
    this.send({ type: 'compost:add' });
  }

  public sendBallKick(ballIndex: number, x: number, z: number, vx: number, vz: number) {
    this.send({ type: 'ball:kick', ballIndex, x, z, vx, vz });
  }

  public sendBallGoal(
    ballIndex: number,
    scoringTeam: FootballTeam,
    goalType: GoalCelebrationType = 'normal'
  ) {
    this.send({ type: 'ball:goal', ballIndex, scoringTeam, goalType });
  }

  public sendBallSave(
    ballIndex: number,
    team: FootballTeam,
    saveType: SaveCelebrationType = 'defesaca'
  ) {
    this.send({ type: 'ball:save', ballIndex, team, saveType });
  }

  public sendFootballPosition(team: FootballTeam, position: FootballPosition) {
    this.send({ type: 'football:position', team, position });
  }

  public sendPose(pose: AvatarPose, bubble: string) {
    this.send({ type: 'pose', pose, bubble });
  }

  public sendChat(text: string) {
    this.send({ type: 'chat', text });
  }

  public sendChalkboardWrite(text: string) {
    this.send({ type: 'chalkboard:write', text });
  }

  public sendSprayPaint(stroke: Omit<SprayStroke, 'id'>) {
    this.send({ type: 'spray:paint', ...stroke });
  }

  public sendSprayErase(x: number, y: number, z: number, radius: number) {
    this.send({ type: 'spray:erase', x, y, z, radius });
  }

  public sendAdminAction(action: string, payload: Record<string, unknown> = {}) {
    this.send({ type: 'admin:action', action, ...payload });
  }

  public sendAdminSky(skyPreset: SkyPreset) {
    this.sendAdminAction('sky', { skyPreset });
  }

  public sendRadioAction(action: string, payload: Record<string, unknown> = {}) {
    this.send({ type: 'radio:action', action, ...payload });
  }

  public sendRadioTrackEnded(trackId: string) {
    this.send({ type: 'radio:track_ended', trackId });
  }

  public sendRadioReportDuration(trackId: string, durationMs: number) {
    this.send({ type: 'radio:report_duration', trackId, durationMs });
  }

  public requestRadioSync() {
    this.send({ type: 'radio:request_sync' });
  }

  public sendRingBell() {
    this.send({ type: 'school:bell' });
  }

  public sendExhibitionLike(projectId: string) {
    this.send({ type: 'exhibition:like', projectId });
  }

  public sendExhibitionImage(projectId: string, dataUrl: string) {
    this.send({ type: 'exhibition:set_image', projectId, dataUrl });
  }

  public sendCompostChallenge() {
    this.send({ type: 'compost:challenge' });
  }

  public sendSeedCollect(seedId: string) {
    this.send({ type: 'seed:collect', seedId });
  }

  public sendRoomHydrate(payload: {
    adoptions: Record<string, string>;
    exhibitionLikes: Record<string, number>;
    sprayStrokes: SprayStroke[];
    footballScores: FootballScores;
    gardenHealth: number;
    compostLevel: number;
    chalkboardText: string;
  }) {
    this.send({ type: 'room:hydrate', ...payload });
  }

  public dispose() {
    this.closedManually = true;
    this.adminToken = null;
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
    this.ws?.close();
    this.ws = null;
  }
}
