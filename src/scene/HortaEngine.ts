import * as THREE from 'three';
import {
  AdminTestId,
  AdminWorldState,
  AppPhase,
  AvatarGender,
  AvatarPose,
  CAMERA_PRESETS,
  CameraPresetKey,
  DoorGroup,
  FootballPosition,
  FootballScores,
  FootballTeam,
  GOLDEN_SEEDS,
  GoalCelebrationType,
  KickType,
  MISSIONS_LIST,
  MissionId,
  MultiplayerPlayer,
  NavMode,
  POIS,
  QualityMode,
  SHOWCASE_SPACES,
  SPRAY_COLORS,
  SaveCelebrationType,
  SkyPreset,
  SoundTrackId,
  SprayStroke,
  TOUR_STOPS,
} from './data';
import { SoundEngine } from './soundEngine';
import {
  BallData,
  PodiumEntryVisual,
  ProximityAction,
  SprayCanData,
  WorldRefs,
  buildWorld,
  createNameLabelSprite,
  createTextSprite,
} from './worldBuilder';

export interface EngineHudState {
  mode: NavMode;
  phase: AppPhase;
  score: number;
  goals: number;
  stamps: number[];
  missions: MissionId[];
  doorStates: Record<DoorGroup, boolean>;
  allDoorsOpen: boolean;
  contextAction: { kind: ProximityAction['kind']; label: string } | null;
  hasSpray: boolean;
  sprayActive: boolean;
  sprayMode: 'paint' | 'erase';
  sprayColor: string;
  spraySize: number;
  sprayDensity: 1 | 2 | 3;
  sprayContinuous: boolean;
  sprayCount: number;
  canUndoSpray: boolean;
  photoMode: boolean;
  isReacting: boolean;
  nearbySpaceId: string | null;
  activeCourt: 0 | 1 | null;
  nearbyBallDist: number | null;
  sureGoalReady: boolean;
  ownGoalAimed: boolean;
  pointerLocked: boolean;
  pointerLockAuto: boolean;
  mouseSensitivity: number;
  isSitting: boolean;
  seedsCollected: number;
  totalSeeds: number;
  footballTeam: FootballTeam;
  footballPosition: FootballPosition;
  footballScores: FootballScores;
  isAdmin: boolean;
  adminFly: boolean;
  adminNoclip: boolean;
  adminSpeed: number;
  adminSuperJump: boolean;
  adminInvisible: boolean;
  frozen: boolean;
  skyPreset: SkyPreset;
  ballGravity: 'normal' | 'lua' | 'turbo';
  qualityMode: QualityMode;
  effectiveQuality: 'leve' | 'alto';
}

export interface EngineCallbacks {
  onHudUpdate: (hud: EngineHudState) => void;
  onToast: (message: string) => void;
  onPhaseChange?: (phase: AppPhase) => void;
  onTourCaptionChange?: (text: string, index: number, total: number) => void;
  onOpenTire: (index: number) => void;
  onOpenWaterTower: () => void;
  onOpenChalkboard: () => void;
  onOpenExhibition: (projectId: string) => void;
  onOpenCompostChallenge?: () => void;
  onOpenFootballModal?: (courtIndex: 0 | 1) => void;
  onSeedCollected?: (seedId: string, label: string) => void;
  onArriveTourStop: (stopIndex: number) => void;
  onCompleteAllPois: () => void;
  onCompleteAllMissions: () => void;
  onContextLostChange?: (lost: boolean) => void;
  onLocalMove?: (move: {
    active: boolean;
    x: number;
    y: number;
    z: number;
    yaw: number;
    score: number;
    goals: number;
    stampsCount: number;
    invisible?: boolean;
  }) => void;
  onRequestDoorToggle?: (group: DoorGroup | 'all', open: boolean) => void;
  onRequestWaterGarden?: () => void;
  onRequestCompostAdd?: () => void;
  onRequestBallKick?: (ballIndex: number, x: number, z: number, vx: number, vz: number) => void;
  onRequestBallGoal?: (ballIndex: number, scoringTeam: FootballTeam, type: GoalCelebrationType) => void;
  onRequestBallSave?: (ballIndex: number, team: FootballTeam, type: SaveCelebrationType) => void;
  onRequestFootballPosition?: (team: FootballTeam, position: FootballPosition) => void;
  onRequestSprayPaint?: (stroke: Omit<SprayStroke, 'id'>) => void;
  onRequestSprayErase?: (x: number, y: number, z: number, radius: number) => void;
  onRequestRingBell?: () => void;
  onGoalCelebration?: (data: {
    team: FootballTeam;
    courtKey: 'quadra' | 'mini';
    scorerName: string;
    type: GoalCelebrationType;
  }) => void;
  onSaveCelebration?: (data: {
    team: FootballTeam;
    courtKey: 'quadra' | 'mini';
    keeperName: string;
    type: SaveCelebrationType;
  }) => void;
}

interface DropParticle {
  m: THREE.Mesh;
  vx: number;
  vy: number;
  vz: number;
  t: number;
}

interface SparkParticle {
  m: THREE.Mesh;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  maxLife: number;
}

interface SaveRingEffect {
  m: THREE.Mesh;
  mat: THREE.MeshBasicMaterial;
  life: number;
  maxLife: number;
}

interface GoalShotSequence {
  ballIdx: number;
  scoringTeam: FootballTeam;
  courtKey: 'quadra' | 'mini';
  goalX: number;
  goalZ: number;
  dirX: number;
  dirZ: number;
  shotYaw: number;
  avatarX: number;
  avatarZ: number;
  stage: 'windup' | 'contact' | 'flight' | 'celebrate';
  stageTime: number;
  sparkAudioPlayed: boolean;
  startCamPos: THREE.Vector3;
  startLookTarget: THREE.Vector3;
}

interface CameraTween {
  t: number;
  f: { x: number; y: number; z: number; d: number; th: number; ph: number };
  to: { x: number; y: number; z: number; d: number; th: number; ph: number };
  tourStopIndex: number | null;
}

interface AvatarRig {
  id: string;
  g: THREE.Group;
  bodyGroup: THREE.Group;
  headGroup: THREE.Group;
  armLPivot: THREE.Group;
  armRPivot: THREE.Group;
  handLPivot: THREE.Group;
  handRPivot: THREE.Group;
  thumbL: THREE.Mesh;
  thumbR: THREE.Mesh;
  legLPivot: THREE.Group;
  legRPivot: THREE.Group;
  bodyMat: THREE.MeshStandardMaterial;
  hatMat: THREE.MeshStandardMaterial;
  nameSprite: THREE.Sprite;
  emoteSprite: THREE.Sprite | null;
  emoteUntil: number;
  pose: AvatarPose;
  poseUntil: number;
  walkPhase: number;
  animSpeed: number;
  prevYaw: number;
  turnVel: number;
  tx: number;
  ty: number;
  tz: number;
  tyaw: number;
  name: string;
  color: string;
  gender: AvatarGender;
  isAdmin: boolean;
}

const SKY_PRESET_COLORS: Record<
  SkyPreset,
  {
    bg: number;
    dirColor: number;
    dirIntensity: number;
    hemiSky: number;
    hemiGround: number;
    hemiIntensity: number;
    sunPos: [number, number, number];
  }
> = {
  dia: {
    bg: 0x9ccbf0,
    dirColor: 0xfff8ec,
    dirIntensity: 1.04,
    hemiSky: 0xf6fbff,
    hemiGround: 0x866e50,
    hemiIntensity: 0.94,
    sunPos: [-34, 54, 56],
  },
  'por-do-sol': {
    bg: 0xf0a672,
    dirColor: 0xffb36b,
    dirIntensity: 0.98,
    hemiSky: 0xffd7b5,
    hemiGround: 0x5c4230,
    hemiIntensity: 0.72,
    sunPos: [-58, 22, 34],
  },
  noite: {
    bg: 0x162238,
    dirColor: 0xa3c2ff,
    dirIntensity: 0.45,
    hemiSky: 0x3b5380,
    hemiGround: 0x1e2430,
    hemiIntensity: 0.48,
    sunPos: [26, 48, -32],
  },
  chuva: {
    bg: 0x7599b6,
    dirColor: 0xdbe8f5,
    dirIntensity: 0.62,
    hemiSky: 0xc2d4e6,
    hemiGround: 0x584c3e,
    hemiIntensity: 0.65,
    sunPos: [-34, 54, 56],
  },
};

const SPRAY_NORMAL_REF = new THREE.Vector3(0, 0, 1);
const TEMP_VEC3 = new THREE.Vector3();
const TEMP_NDC = new THREE.Vector2();
const TEMP_COLOR = new THREE.Color();
const TEMP_QUAT = new THREE.Quaternion();
const TEMP_POS = new THREE.Vector3();
const TEMP_SCALE = new THREE.Vector3();
const TEMP_MAT4 = new THREE.Matrix4();
const TEMP_NORMAL_MAT = new THREE.Matrix3();
const TEMP_HIT_NORMAL = new THREE.Vector3();
const TEMP_TANGENT = new THREE.Vector3();
const MAX_SPRAY_DECALS = 550;

function clamp(v: number, a: number, b: number): number {
  return Math.max(a, Math.min(b, v));
}

function wrapAngle(a: number): number {
  let r = (a + Math.PI) % (Math.PI * 2);
  if (r < 0) r += Math.PI * 2;
  return r - Math.PI;
}

function detectLowEndDevice(): boolean {
  if (typeof navigator === 'undefined') return false;
  const ua = navigator.userAgent || '';
  const isChromebook = /\bCrOS\b/i.test(ua);
  const cores = navigator.hardwareConcurrency || 4;
  const mem = (navigator as unknown as { deviceMemory?: number }).deviceMemory || 4;
  return isChromebook || cores <= 4 || mem <= 4;
}

function detectSoftwareGl(): boolean {
  try {
    const c = document.createElement('canvas');
    const gl = c.getContext('webgl2') || c.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return false;
  }
}

function createSprayTexture(): THREE.CanvasTexture {
  const cv = document.createElement('canvas');
  cv.width = 64;
  cv.height = 64;
  const ctx = cv.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(32, 32, 4, 32, 32, 29);
    grad.addColorStop(0, 'rgba(255,255,255,1)');
    grad.addColorStop(0.6, 'rgba(255,255,255,0.95)');
    grad.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 64, 64);

    ctx.fillStyle = '#ffffff';
    for (let i = 0; i < 16; i++) {
      const ang = (i * 2.39996) % (Math.PI * 2);
      const dist = 16 + (i % 4) * 3.1;
      const r = 1.3 + (i % 3) * 0.7;
      ctx.beginPath();
      ctx.arc(32 + Math.cos(ang) * dist, 32 + Math.sin(ang) * dist, r, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function cleanName(s: string): string {
  return String(s || '')
    .replace(/[\u0000-\u001f<>]/g, '')
    .trim()
    .slice(0, 20);
}

export class HortaEngine {
  private container: HTMLElement;
  private callbacks: EngineCallbacks;
  private isSoftwareGl: boolean;
  private isLowEndDevice: boolean;
  private qualityMode: QualityMode = 'auto';
  private effectiveQuality: 'leve' | 'alto' = 'alto';
  private slowFrameCount = 0;
  private slowWindowStart = 0;
  private renderer: THREE.WebGLRenderer;
  private camera: THREE.PerspectiveCamera;
  private world: WorldRefs;
  private sound = new SoundEngine();

  // Camera / Nav state (spawn inside main gate with triangular roof)
  private th = 0.6;
  private ph = 0.95;
  private d = 85;
  private tg = new THREE.Vector3(-15, 0, 22);
  private mode: NavMode = 'o';
  private yaw = -Math.PI / 2;
  private pit = -0.04;
  private eye = new THREE.Vector3(14.5, 1.7, 57.5);
  private prevEyeX = 14.5;
  private prevEyeZ = 57.5;
  private localSpeed = 0;
  private inv = 1;
  private jx = 0;
  private jy = 0;
  private verticalMove = 0;
  private jumpHeight = 0;
  private jumpVy = 0;
  private keys: Record<string, boolean> = {};

  // Third-person Photo Mode & Local Avatar
  private photoMode = false;
  private reactionCamUntil = 0;
  private photoYaw = -Math.PI / 2 + 0.35;
  private photoPit = 0.25;
  private photoDist = 4.2;
  private localProfile: { name: string; color: string; gender: AvatarGender } = {
    name: 'Visitante',
    color: '#e07a1f',
    gender: 'masculino',
  };
  private localAvatar: AvatarRig | null = null;

  // Admin God-Mode State
  private isAdmin = false;
  private adminFly = false;
  private adminNoclip = false;
  private adminSpeed = 1;
  private adminSuperJump = false;
  private adminInvisible = false;
  private frozenByAdmin = false;
  private skyPreset: SkyPreset = 'dia';
  private ballGravity: 'normal' | 'lua' | 'turbo' = 'normal';

  // Football State
  private footballTeam: FootballTeam = 'verde';
  private footballPosition: FootballPosition = 'atacante';
  private footballScores: FootballScores = { quadra: [0, 0], mini: [0, 0] };
  private activeCourt: 0 | 1 | null = null;
  private gkDiveTimer = 0;
  private gkDiveVx = 0;
  private gkDiveVz = 0;
  private gkLastSaveAt = 0;
  private gkCooldownUntil = 0;

  // Pointer tracking & Pointer Lock
  private pointers = new Map<number, [number, number]>();
  private pinchMid: [number, number] | null = null;
  private pinchDist = 0;
  private downPos: [number, number, number] | null = null;
  private paintingPointerId: number | null = null;
  private pointerLocked = false;
  private pointerLockAuto = true;
  private mouseSensitivity = 1.0;
  private isLockedPainting = false;
  private lockedSprayForceErase = false;
  private mobileSprayHold = false;
  private hoverNdcX = 0;
  private hoverNdcY = 0;
  private hasHoverNdc = false;
  private lastSprayEmitAt = 0;
  private lastSpraySfxAt = 0;
  private lastSprayFailToastAt = 0;
  private lastSprayPoint: THREE.Vector3 | null = null;
  private sprayPreviewAccum = 0;
  private raycaster = new THREE.Raycaster();

  // Simulation & Game state
  private phase: AppPhase = 'start';
  private cinematicTourIndex = 0;
  private cinematicPauseRemaining = 0;
  private gateCutsceneT = 0;
  private isSitting = false;
  private nearbyBallDist: number | null = null;
  private sureGoalReady = false;
  private ownGoalAimed = false;
  private collectedSeedIds = new Set<string>();
  private lastPodiumSig = '';
  private rainOn = false;
  private tourTween: CameraTween | null = null;
  private score = 0;
  private goals = 0;
  private lastGoalAt = 0;
  private lastBoundaryToast = 0;
  private lastFrozenToast = 0;
  private selos: number[] = [];
  private missions: MissionId[] = [];
  private adoptions: Record<string, string> = {};
  private drops: DropParticle[] = [];
  private dropGeo = new THREE.SphereGeometry(0.05, 6, 5);
  private dropMat = new THREE.MeshBasicMaterial({ color: 0x6ab7ff });
  private sparks: SparkParticle[] = [];
  private sparkGeo = new THREE.BoxGeometry(0.052, 0.052, 0.22);
  private saveRings: SaveRingEffect[] = [];
  private saveRingGeo = new THREE.RingGeometry(0.28, 0.44, 24);
  private sparkMats = [
    new THREE.MeshBasicMaterial({ color: 0xffffff }),
    new THREE.MeshBasicMaterial({ color: 0xfde047 }),
    new THREE.MeshBasicMaterial({ color: 0xfb923c }),
    new THREE.MeshBasicMaterial({ color: 0x38bdf8 }),
    new THREE.MeshBasicMaterial({ color: 0x4ade80 }),
    new THREE.MeshBasicMaterial({ color: 0xf472b6 }),
  ];
  private goalShot: GoalShotSequence | null = null;
  private lastWaterTime = 0;
  private lastCompostTime = 0;
  private lastBellTime = 0;
  private bellSwingTimer = 0;
  private actions: ProximityAction[] = [];
  private ballActions: ProximityAction[] = [];
  private currentContextAction: ProximityAction | null = null;
  private nearbySpaceId: string | null = null;

  // Spray Paint State (Single InstancedMesh for 1 draw call & zero angle flicker)
  private hasSpray = false;
  private sprayActive = false;
  private sprayMode: 'paint' | 'erase' = 'paint';
  private sprayColor = SPRAY_COLORS[0].hex;
  private spraySize = 0.24;
  private sprayDensity: 1 | 2 | 3 = 2;
  private sprayContinuous = true;
  private sprayStrokesData: Array<{
    id?: string;
    x: number;
    y: number;
    z: number;
    nx: number;
    ny: number;
    nz: number;
    color: string;
    size: number;
    localBatchId?: number;
  }> = [];
  private sprayDecalIds = new Set<string>();
  private localSprayBatchSeq = 0;
  private activeSprayBatchId: number | null = null;
  private localSprayUndoIds: number[] = [];
  private sprayGeo = new THREE.PlaneGeometry(1, 1);
  private sprayMat: THREE.MeshLambertMaterial;
  private sprayInstancedMesh: THREE.InstancedMesh;
  private sprayPreviewGroup: THREE.Group;
  private sprayPreviewOuterMat: THREE.MeshBasicMaterial;
  private sprayPreviewInnerMat: THREE.MeshBasicMaterial;

  // Multiplayer avatars
  private remoteAvatars = new Map<string, AvatarRig>();
  private moveEmitAccumulator = 0;

  // Loop management
  private frameId = 0;
  private disposed = false;
  private lastTime = performance.now();
  private hudAccumulator = 0;
  private lastContextSignature = '';

  // Bound event listeners
  private resizeObserver: ResizeObserver | null = null;
  private orientationTimer: number | null = null;
  private onResizeBound: () => void;
  private onOrientationBound: () => void;
  private onWindowBlurBound: () => void;
  private onKeyDownBound: (e: KeyboardEvent) => void;
  private onKeyUpBound: (e: KeyboardEvent) => void;
  private onPointerDownBound: (e: PointerEvent) => void;
  private onPointerMoveBound: (e: PointerEvent) => void;
  private onPointerUpBound: (e: PointerEvent) => void;
  private onPointerCancelBound: (e: PointerEvent) => void;
  private onMouseMoveBound: (e: MouseEvent) => void;
  private onMouseUpBound: (e: MouseEvent) => void;
  private onPointerLockChangeBound: () => void;
  private onPointerLockErrorBound: () => void;
  private onWheelBound: (e: WheelEvent) => void;
  private onContextMenuBound: (e: MouseEvent) => void;
  private onContextLostBound: (e: Event) => void;
  private onContextRestoredBound: () => void;

  constructor(container: HTMLElement, callbacks: EngineCallbacks) {
    this.container = container;
    this.callbacks = callbacks;
    this.isSoftwareGl = detectSoftwareGl();
    this.isLowEndDevice = detectLowEndDevice();

    try {
      const savedQ = localStorage.getItem('horta_quality');
      if (savedQ === 'auto' || savedQ === 'leve' || savedQ === 'alto') {
        this.qualityMode = savedQ;
      }
      const savedSens = Number(localStorage.getItem('horta_mouse_sens'));
      if (Number.isFinite(savedSens) && savedSens >= 0.25 && savedSens <= 2.5) {
        this.mouseSensitivity = savedSens;
      }
      const savedLock = localStorage.getItem('horta_pointer_lock');
      if (savedLock === '0') {
        this.pointerLockAuto = false;
      }
    } catch {
      this.qualityMode = 'auto';
    }
    this.effectiveQuality =
      this.qualityMode === 'auto'
        ? this.isLowEndDevice || this.isSoftwareGl
          ? 'leve'
          : 'alto'
        : this.qualityMode;

    this.renderer = new THREE.WebGLRenderer({
      antialias: this.effectiveQuality === 'alto' && !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.15;
    this.renderer.setSize(
      container.clientWidth || window.innerWidth,
      container.clientHeight || window.innerHeight
    );
    container.appendChild(this.renderer.domElement);

    const w = Math.max(1, container.clientWidth || window.innerWidth);
    const h = Math.max(1, container.clientHeight || window.innerHeight);
    const initAspect = w / h;
    const initFov = initAspect < 1 ? clamp(50 + (1 - initAspect) * 24, 50, 64) : 50;
    // Near plane at 0.35 increases world depth-buffer precision ~3.5x to stop angle flicker
    this.camera = new THREE.PerspectiveCamera(initFov, initAspect, 0.35, 250);

    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();
    this.world = buildWorld(
      this.effectiveQuality === 'leve' ? Math.min(2, maxAniso) : maxAniso,
      this.effectiveQuality === 'leve' ? 1024 : 1536
    );

    const sprayTex = createSprayTexture();
    this.sprayMat = new THREE.MeshLambertMaterial({
      map: sprayTex,
      color: 0xffffff,
      alphaTest: 0.18,
      transparent: false,
      depthWrite: true,
      polygonOffset: true,
      polygonOffsetFactor: -4,
      polygonOffsetUnits: -4,
    });
    this.sprayInstancedMesh = new THREE.InstancedMesh(this.sprayGeo, this.sprayMat, MAX_SPRAY_DECALS + 10);
    this.sprayInstancedMesh.count = 0;
    this.sprayInstancedMesh.castShadow = false;
    this.sprayInstancedMesh.receiveShadow = false;
    this.sprayInstancedMesh.frustumCulled = false;
    this.world.scene.add(this.sprayInstancedMesh);

    // 3D surface preview reticle for Spray Paint / Eraser
    this.sprayPreviewGroup = new THREE.Group();
    this.sprayPreviewGroup.visible = false;
    this.sprayPreviewOuterMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.92,
      side: THREE.DoubleSide,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -6,
      polygonOffsetUnits: -6,
    });
    this.sprayPreviewInnerMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(this.sprayColor),
      transparent: true,
      opacity: 0.35,
      side: THREE.DoubleSide,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -5,
      polygonOffsetUnits: -5,
    });
    const outerRing = new THREE.Mesh(
      new THREE.RingGeometry(0.84, 1.0, 28),
      this.sprayPreviewOuterMat
    );
    const innerDisc = new THREE.Mesh(
      new THREE.CircleGeometry(0.84, 24),
      this.sprayPreviewInnerMat
    );
    this.sprayPreviewGroup.add(innerDisc, outerRing);
    this.world.scene.add(this.sprayPreviewGroup);

    this.applyQualitySettings();
    this.loadSavedState();
    this.setupProximityActions();
    this.applyLushPlants();
    this.applySkyLighting();
    this.updateCamera();

    if (!this.isSoftwareGl && this.effectiveQuality === 'alto') {
      try {
        this.renderer.compile(this.world.scene, this.camera);
      } catch {
        // Ignore
      }
    }

    const cv = this.renderer.domElement;
    cv.tabIndex = 0;
    cv.style.touchAction = 'none';

    this.onResizeBound = () => this.handleResize();
    this.onOrientationBound = () => {
      this.handleResize();
      if (this.orientationTimer) clearTimeout(this.orientationTimer);
      this.orientationTimer = window.setTimeout(() => {
        if (!this.disposed) this.handleResize();
      }, 180);
    };
    this.onWindowBlurBound = () => {
      this.keys = {};
      this.pointers.clear();
      this.paintingPointerId = null;
      this.isLockedPainting = false;
      this.lockedSprayForceErase = false;
      this.mobileSprayHold = false;
      this.activeSprayBatchId = null;
      this.lastSprayPoint = null;
      this.pinchMid = null;
      this.pinchDist = 0;
      this.jx = 0;
      this.jy = 0;
      this.verticalMove = 0;
    };
    this.onKeyDownBound = (e) => this.handleKeyDown(e);
    this.onKeyUpBound = (e) => {
      this.keys[e.key.toLowerCase()] = false;
      this.keys[e.code] = false;
    };
    this.onPointerDownBound = (e) => this.handlePointerDown(e);
    this.onPointerMoveBound = (e) => this.handlePointerMove(e);
    this.onPointerUpBound = (e) => this.handlePointerUp(e);
    this.onPointerCancelBound = (e) => {
      this.pointers.delete(e.pointerId);
      if (this.paintingPointerId === e.pointerId) {
        this.paintingPointerId = null;
        this.activeSprayBatchId = null;
        this.lastSprayPoint = null;
      }
      this.pinchMid = null;
      this.pinchDist = 0;
    };
    this.onMouseMoveBound = (e) => this.handleDocumentMouseMove(e);
    this.onMouseUpBound = () => {
      if (this.isLockedPainting) {
        this.isLockedPainting = false;
        this.lockedSprayForceErase = false;
        this.activeSprayBatchId = null;
        this.lastSprayPoint = null;
      }
    };
    this.onPointerLockChangeBound = () => {
      const locked = document.pointerLockElement === this.renderer.domElement;
      this.pointerLocked = locked;
      this.pointers.clear();
      this.paintingPointerId = null;
      this.downPos = null;
      if (!locked) {
        this.isLockedPainting = false;
        this.lockedSprayForceErase = false;
        this.activeSprayBatchId = null;
        this.lastSprayPoint = null;
      }
      this.emitHud();
    };
    this.onPointerLockErrorBound = () => {
      this.pointerLocked = false;
      this.emitHud();
    };
    this.onWheelBound = (e) => {
      e.preventDefault();
      if (this.phase === 'tour' || this.phase === 'gate') return;
      this.zoom(1 + e.deltaY * 0.001);
      this.updateCamera();
    };
    this.onContextMenuBound = (e) => e.preventDefault();
    this.onContextLostBound = (e) => {
      e.preventDefault();
      this.callbacks.onContextLostChange?.(true);
    };
    this.onContextRestoredBound = () => {
      this.callbacks.onContextLostChange?.(false);
    };

    if (typeof ResizeObserver !== 'undefined') {
      this.resizeObserver = new ResizeObserver(() => this.handleResize());
      this.resizeObserver.observe(this.container);
    }

    window.addEventListener('resize', this.onResizeBound);
    window.addEventListener('orientationchange', this.onOrientationBound);
    window.visualViewport?.addEventListener('resize', this.onResizeBound);
    window.addEventListener('blur', this.onWindowBlurBound);
    window.addEventListener('keydown', this.onKeyDownBound);
    window.addEventListener('keyup', this.onKeyUpBound);
    window.addEventListener('mouseup', this.onMouseUpBound);
    document.addEventListener('mousemove', this.onMouseMoveBound);
    document.addEventListener('pointerlockchange', this.onPointerLockChangeBound);
    document.addEventListener('pointerlockerror', this.onPointerLockErrorBound);
    cv.addEventListener('contextmenu', this.onContextMenuBound);
    cv.addEventListener('pointerdown', this.onPointerDownBound);
    cv.addEventListener('pointermove', this.onPointerMoveBound);
    cv.addEventListener('pointerup', this.onPointerUpBound);
    cv.addEventListener('pointercancel', this.onPointerCancelBound);
    cv.addEventListener('wheel', this.onWheelBound, { passive: false });
    cv.addEventListener('webglcontextlost', this.onContextLostBound);
    cv.addEventListener('webglcontextrestored', this.onContextRestoredBound);

    this.emitHud();
    this.scheduleNextFrame();
  }

  private loadSavedState() {
    try {
      const savedSelos = JSON.parse(localStorage.getItem('horta_selos') || '[]');
      if (Array.isArray(savedSelos)) {
        this.selos = savedSelos.filter((x) => typeof x === 'number');
      }
    } catch {
      this.selos = [];
    }

    try {
      const savedMissions = JSON.parse(localStorage.getItem('horta_missions') || '[]');
      if (Array.isArray(savedMissions)) {
        this.missions = savedMissions.filter(
          (m): m is MissionId =>
            m === 'horta' || m === 'arte' || m === 'futebol' || m === 'escola'
        );
      }
    } catch {
      this.missions = [];
    }

    try {
      const savedScore = Number(localStorage.getItem('horta_score') || '0');
      if (Number.isFinite(savedScore) && savedScore >= 0) {
        this.score = savedScore;
      }
    } catch {
      this.score = 0;
    }

    try {
      const savedSeeds = JSON.parse(localStorage.getItem('horta_seeds') || '[]');
      if (Array.isArray(savedSeeds)) {
        savedSeeds.forEach((id) => {
          if (typeof id === 'string') {
            this.collectedSeedIds.add(id);
            const ref = this.world.goldenSeeds.find((s) => s.id === id);
            if (ref) {
              ref.collected = true;
              ref.mesh.visible = false;
            }
          }
        });
      }
    } catch {
      // Ignore
    }

    try {
      const savedAdocoes = JSON.parse(localStorage.getItem('horta_adocoes') || '{}');
      if (savedAdocoes && typeof savedAdocoes === 'object') {
        this.adoptions = savedAdocoes;
        Object.keys(savedAdocoes).forEach((key) => {
          const idx = Number(key);
          const nm = cleanName(savedAdocoes[key]);
          if (Number.isInteger(idx) && nm) {
            this.applyTireAdoption(idx, nm, false);
          }
        });
      }
    } catch {
      this.adoptions = {};
    }
  }

  private setupProximityActions() {
    const addAction = (a: Omit<ProximityAction, 'sp'>) => {
      this.actions.push({ ...a, sp: undefined });
    };

    addAction({
      x: 19,
      z: 57.5,
      r: 3.4,
      kind: 'door',
      label: () => (this.isDoorGroupOpen('rua') ? 'Fechar o portão' : 'Abrir o portão'),
      run: () => this.toggleDoorGroup('rua'),
    });
    addAction({
      x: -37,
      z: -16,
      r: 3.4,
      kind: 'door',
      label: () =>
        this.isDoorGroupOpen('azul') ? 'Fechar o portão azul' : 'Abrir o portão azul',
      run: () => this.toggleDoorGroup('azul'),
    });
    addAction({
      x: -20.7,
      z: 10.2,
      r: 3,
      kind: 'door',
      label: () => (this.isDoorGroupOpen('esc') ? 'Fechar as portas' : 'Abrir porta da escola'),
      run: () => this.toggleDoorGroup('esc'),
    });
    addAction({
      x: -46.35,
      z: 10.2,
      r: 3.2,
      kind: 'door',
      label: () => (this.isDoorGroupOpen('esc') ? 'Fechar as portas' : 'Abrir porta da entrada'),
      run: () => this.toggleDoorGroup('esc'),
    });
    addAction({
      x: -48.3,
      z: 8.7,
      r: 2.3,
      kind: 'door',
      label: () =>
        this.isDoorGroupOpen('esc')
          ? 'Fechar porta da Coordenação'
          : 'Abrir porta da Coordenação',
      run: () => this.toggleDoorGroup('esc'),
    });

    // Portas trancadas das salas vazias e do nicho oeste do corredor
    this.world.lockedDoors.forEach((ld) => {
      addAction({
        x: ld.x,
        z: ld.z,
        r: 2.3,
        kind: 'locked',
        label: () => 'Sala trancada',
        run: () => {
          this.sound.playLocked();
          this.callbacks.onToast('Esta sala está trancada para acesso.');
        },
      });
    });

    // Quadros interativos das Salas 1 e 2
    this.world.chalkboards.forEach((cb) => {
      addAction({
        x: cb.x,
        z: cb.z,
        r: 3.4,
        kind: 'chalkboard',
        label: () => `Escrever na lousa (${cb.roomName})`,
        run: () => {
          this.sound.playChime();
          this.callbacks.onOpenChalkboard();
        },
      });
    });

    // Painéis de Exposição de Trabalhos dos Alunos
    this.world.exhibitionBoards.forEach((eb) => {
      addAction({
        x: eb.x,
        z: eb.z,
        r: 2.8,
        kind: 'exhibition',
        label: () => `Ver quadro (${eb.room})`,
        run: () => {
          this.sound.playChime();
          this.completeMission('escola');
          this.callbacks.onOpenExhibition(eb.id);
        },
      });
    });

    addAction({
      x: 6,
      z: 7,
      r: 4,
      kind: 'water',
      label: () => 'Torre de água',
      run: () => {
        this.sound.playChime();
        this.callbacks.onOpenWaterTower();
      },
    });

    addAction({
      x: this.world.compostPos.x,
      z: this.world.compostPos.z,
      r: 2.8,
      kind: 'compost_quiz',
      label: () => 'Composteira e Desafio',
      run: () => {
        this.sound.playChime();
        if (this.callbacks.onOpenCompostChallenge) {
          this.callbacks.onOpenCompostChallenge();
        } else {
          this.useCompost();
        }
      },
    });

    addAction({
      x: 4.6,
      z: -6.2,
      r: 6,
      kind: 'water',
      label: () => 'Regar a horta',
      run: () => this.waterGarden(),
    });
    addAction({
      x: -45.7,
      z: -38.5,
      r: 4.5,
      kind: 'water',
      label: () => 'Regar horta do sombrite',
      run: () => this.waterGarden(),
    });

    this.world.tires.forEach((t, i) => {
      addAction({
        x: t.grp.position.x,
        z: -11,
        r: 2.4,
        kind: 'tire',
        label: () => `Ver o pneu ${i + 1}`,
        run: () => {
          this.sound.playChime();
          this.completeMission('escola');
          this.callbacks.onOpenTire(i);
        },
      });
    });

    this.world.sprayCans.forEach((can) => {
      addAction({
        x: can.x,
        z: can.z,
        r: 2.5,
        kind: 'spray',
        label: () => `Pegar tinta em spray (${can.roomName})`,
        run: () => this.pickupSprayCan(can),
      });
    });

    addAction({
      x: this.world.bellPos.x + 0.2,
      z: this.world.bellPos.z + 0.5,
      r: 2.8,
      kind: 'bell',
      label: () => 'Tocar sino da escola',
      run: () => this.ringSchoolBell(),
    });

    this.world.footballMarkers.forEach((fm) => {
      addAction({
        x: fm.x,
        z: fm.z,
        r: 2.6,
        kind: 'football',
        label: () => 'Escolher time e posição no futebol',
        run: () => {
          this.sound.playWhistle();
          this.callbacks.onOpenFootballModal?.(fm.courtIndex);
        },
      });
    });

    this.ballActions = this.world.balls.map((b, idx) => ({
      x: b.x,
      z: b.z,
      r: 2.5,
      kind: 'ball' as const,
      label: () => {
        if (this.footballPosition === 'goleiro') return 'Defender / Repor bola';
        const dx = Math.sin(this.yaw);
        const dz = Math.cos(this.yaw);
        const sg = this.predictSureGoal(idx, b, dx, dz);
        if (sg && sg.scoringTeam === this.footballTeam) return 'Chute Indefensável!';
        return this.footballPosition === 'atacante' ? 'Chutar forte ao gol' : 'Chutar a bola';
      },
      run: () => this.kickBallAction(idx, b),
    }));

    this.world.seatSpots.forEach((seat) => {
      addAction({
        x: seat.x,
        z: seat.z,
        r: 1.45,
        kind: 'sit',
        label: () => (this.isSitting ? 'Levantar' : 'Sentar na carteira'),
        run: () => {
          if (this.isSitting) {
            this.standUp();
          } else {
            this.sitAtSeat(seat.x, seat.z, seat.yaw);
          }
        },
      });
    });
  }

  private applyQualitySettings() {
    const isLight = this.effectiveQuality === 'leve';
    this.renderer.setPixelRatio(
      isLight || this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 1.75)
    );
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = isLight ? THREE.PCFShadowMap : THREE.PCFSoftShadowMap;
    this.renderer.shadowMap.needsUpdate = true;

    this.world.rain.geometry.setDrawRange(0, isLight ? 450 : this.world.rainCount);
    // Keep vibrant color saturation of light mode without RoomEnvironment grey washout
    this.world.scene.environment = null;
  }

  public setQualityMode(mode: QualityMode) {
    this.qualityMode = mode;
    this.slowFrameCount = 0;
    this.slowWindowStart = 0;
    try {
      localStorage.setItem('horta_quality', mode);
    } catch {
      // Ignore
    }
    this.effectiveQuality =
      mode === 'auto'
        ? this.isLowEndDevice || this.isSoftwareGl
          ? 'leve'
          : 'alto'
        : mode;
    this.applyQualitySettings();
    this.emitHud();
  }

  public unlockAudio() {
    this.sound.unlock();
  }

  public setSoundTrack(track: SoundTrackId) {
    this.sound.setTrack(track);
  }

  public getSoundTrack(): SoundTrackId {
    return this.sound.getTrack();
  }

  public setSoundMuted(muted: boolean) {
    this.sound.setMuted(muted);
  }

  public isSoundMuted(): boolean {
    return this.sound.isMuted();
  }

  public completeMission(id: MissionId) {
    if (this.missions.includes(id)) return;
    this.missions = [...this.missions, id];
    const spec = MISSIONS_LIST.find((m) => m.id === id);
    if (spec) {
      this.addScore(spec.reward);
      this.sound.playMissionComplete();
      this.callbacks.onToast(`Missão concluída: ${spec.title} (+${spec.reward} pts)`);
    }
    try {
      localStorage.setItem('horta_missions', JSON.stringify(this.missions));
    } catch {
      // Ignore
    }
    this.emitHud();
    if (this.missions.length === MISSIONS_LIST.length) {
      window.setTimeout(() => {
        this.callbacks.onCompleteAllMissions();
      }, 900);
    }
  }

  public addScore(points: number) {
    this.score = Math.max(0, this.score + points);
    try {
      localStorage.setItem('horta_score', String(this.score));
    } catch {
      // Ignore
    }
  }

  public syncScoreAndGoalsFromServer(score: number, goals: number) {
    this.score = Math.max(0, score);
    this.goals = Math.max(0, goals);
    try {
      localStorage.setItem('horta_score', String(this.score));
    } catch {
      // Ignore
    }
    this.emitHud();
  }

  private resolveCollision() {
    if (this.isSitting) {
      this.eye.y = 1.18;
    } else if (!(this.isAdmin && this.adminFly)) {
      this.eye.y = 1.7 + this.jumpHeight;
    } else {
      this.eye.y = clamp(this.eye.y, 1.5, 42);
    }

    if (!(this.isAdmin && this.adminNoclip)) {
      const r = 0.35;
      for (let it = 0; it < 3; it++) {
        for (const c of this.world.colliders) {
          if (c.y1 < this.eye.y - 1.5 || c.y0 > this.eye.y + 0.2 || (c.d && c.d.t > 0.5)) {
            continue;
          }
          const cx = Math.max(c.x0, Math.min(this.eye.x, c.x1));
          const cz = Math.max(c.z0, Math.min(this.eye.z, c.z1));
          const dx = this.eye.x - cx;
          const dz = this.eye.z - cz;
          const d2 = dx * dx + dz * dz;
          if (d2 < r * r) {
            if (d2 > 1e-8) {
              const dd = Math.sqrt(d2);
              const k = (r - dd) / dd;
              this.eye.x += dx * k;
              this.eye.z += dz * k;
            } else {
              const l = this.eye.x - c.x0;
              const rr = c.x1 - this.eye.x;
              const t = this.eye.z - c.z0;
              const b = c.z1 - this.eye.z;
              const m = Math.min(l, rr, t, b);
              if (m === l) this.eye.x = c.x0 - r;
              else if (m === rr) this.eye.x = c.x1 + r;
              else if (m === t) this.eye.z = c.z0 - r;
              else this.eye.z = c.z1 + r;
            }
          }
        }
      }
    }

    const dr = this.world.doors.find((q) => q.grp === 'rua');
    const gateOpen = Boolean(dr && dr.t > 0.5 && Math.abs(this.eye.z - 57.5) < 1.2);
    const inWestRoomsOrPatio = this.eye.z >= -15.5 && this.eye.z <= 17.5;
    const minX = this.isAdmin && this.adminNoclip ? -68.0 : inWestRoomsOrPatio ? -63.8 : -48.0;
    const maxX = gateOpen || (this.isAdmin && this.adminNoclip) ? 20.1 : 18.6;
    const minZ = -49.2;
    const maxZ = 61.2;

    let hitBarrier = false;
    if (this.eye.x < minX) {
      this.eye.x = minX;
      hitBarrier = true;
    } else if (this.eye.x > maxX) {
      this.eye.x = maxX;
      if (gateOpen) hitBarrier = true;
    }
    if (this.eye.z < minZ) {
      this.eye.z = minZ;
      hitBarrier = true;
    } else if (this.eye.z > maxZ) {
      this.eye.z = maxZ;
      hitBarrier = true;
    }

    if (hitBarrier && this.mode === 'e' && !this.isAdmin) {
      const now = Date.now();
      if (now - this.lastBoundaryToast > 3200) {
        this.lastBoundaryToast = now;
        this.callbacks.onToast('Área em construção! Pague 50 dólares para ver');
      }
    }
  }

  private isLineBlockedByWall(x0: number, z0: number, x1: number, z1: number): boolean {
    const dx = x1 - x0;
    const dz = z1 - z0;
    if (dx * dx + dz * dz < 0.25) return false;
    const cols = this.world.colliders;
    for (let i = 0; i < cols.length; i++) {
      const c = cols[i];
      if (c.y1 < 1.8 || c.y0 > 2.05 || (c.d && c.d.t > 0.45)) continue;
      let t0 = 0.02;
      let t1 = 0.98;
      if (Math.abs(dx) < 1e-6) {
        if (x0 < c.x0 || x0 > c.x1) continue;
      } else {
        const inv = 1 / dx;
        let tn = (c.x0 - x0) * inv;
        let tf = (c.x1 - x0) * inv;
        if (tn > tf) {
          const tmp = tn;
          tn = tf;
          tf = tmp;
        }
        t0 = Math.max(t0, tn);
        t1 = Math.min(t1, tf);
        if (t0 > t1) continue;
      }
      if (Math.abs(dz) < 1e-6) {
        if (z0 < c.z0 || z0 > c.z1) continue;
      } else {
        const inv = 1 / dz;
        let tn = (c.z0 - z0) * inv;
        let tf = (c.z1 - z0) * inv;
        if (tn > tf) {
          const tmp = tn;
          tn = tf;
          tf = tmp;
        }
        t0 = Math.max(t0, tn);
        t1 = Math.min(t1, tf);
        if (t0 > t1) continue;
      }
      if (t0 <= t1) return true;
    }
    return false;
  }

  private isThirdPersonCamActive(): boolean {
    return this.photoMode || (this.mode === 'e' && Date.now() < this.reactionCamUntil);
  }

  private updateCamera() {
    if (this.mode === 'o') {
      if (this.localAvatar) this.localAvatar.g.visible = false;
      this.camera.position.set(
        this.tg.x + this.d * Math.sin(this.ph) * Math.sin(this.th),
        this.tg.y + this.d * Math.cos(this.ph),
        this.tg.z + this.d * Math.sin(this.ph) * Math.cos(this.th)
      );
      if (this.camera.position.y < 0.4) this.camera.position.y = 0.4;
      this.camera.lookAt(this.tg);
    } else if (this.isThirdPersonCamActive()) {
      this.resolveCollision();
      this.syncLocalAvatarPose();
      const targetY = Math.max(0.6, this.eye.y - 0.55);
      const camX = this.eye.x + Math.sin(this.photoYaw) * Math.cos(this.photoPit) * this.photoDist;
      const camY = Math.max(0.45, targetY + Math.sin(this.photoPit) * this.photoDist);
      const camZ = this.eye.z + Math.cos(this.photoYaw) * Math.cos(this.photoPit) * this.photoDist;
      this.camera.position.set(camX, camY, camZ);
      this.camera.lookAt(this.eye.x, targetY, this.eye.z);
    } else {
      if (this.localAvatar) this.localAvatar.g.visible = false;
      this.resolveCollision();
      this.camera.position.copy(this.eye);
      this.camera.lookAt(
        this.eye.x + Math.sin(this.yaw) * Math.cos(this.pit),
        this.eye.y + Math.sin(this.pit),
        this.eye.z + Math.cos(this.yaw) * Math.cos(this.pit)
      );
    }
  }

  private look(dx: number, dy: number, fromPointerLock = false) {
    const sens = this.mouseSensitivity;
    if (this.mode === 'o') {
      this.th -= this.inv * dx * 0.0072 * sens;
      this.ph = clamp(this.ph - this.inv * dy * 0.0072 * sens, 0.02, 1.75);
    } else if (this.isThirdPersonCamActive()) {
      const k = (fromPointerLock ? 0.0028 : 0.0056) * sens;
      this.photoYaw -= dx * k;
      this.photoPit = clamp(this.photoPit + dy * k, -0.25, 1.15);
    } else {
      const k = (fromPointerLock ? 0.0022 : 0.0046) * sens;
      this.yaw -= dx * k;
      this.pit = clamp(this.pit - dy * k, -1.45, 1.45);
    }
  }

  public setMouseSensitivity(value: number) {
    this.mouseSensitivity = clamp(Math.round(value * 20) / 20, 0.25, 2.5);
    try {
      localStorage.setItem('horta_mouse_sens', String(this.mouseSensitivity));
    } catch {
      // Ignore
    }
    this.emitHud();
  }

  public setPointerLockAuto(enabled: boolean) {
    this.pointerLockAuto = enabled;
    try {
      localStorage.setItem('horta_pointer_lock', enabled ? '1' : '0');
    } catch {
      // Ignore
    }
    if (!enabled && this.pointerLocked) {
      this.exitPointerLock();
    }
    this.emitHud();
  }

  public requestPointerLock() {
    if (this.mode !== 'e' || this.phase !== 'play' || this.photoMode || this.goalShot) return;
    const cv = this.renderer.domElement;
    if (document.pointerLockElement === cv) return;
    if (typeof cv.requestPointerLock !== 'function') return;
    try {
      const maybePromise = cv.requestPointerLock() as unknown as Promise<void> | undefined;
      if (maybePromise && typeof maybePromise.catch === 'function') {
        maybePromise.catch(() => {
          // Gracefully fall back to drag-to-look if sandboxed iframe denies lock
        });
      }
    } catch {
      // Ignore
    }
  }

  public exitPointerLock() {
    try {
      if (document.pointerLockElement === this.renderer.domElement) {
        document.exitPointerLock?.();
      }
    } catch {
      // Ignore
    }
    if (this.pointerLocked) {
      this.pointerLocked = false;
      this.isLockedPainting = false;
      this.lockedSprayForceErase = false;
      this.activeSprayBatchId = null;
      this.lastSprayPoint = null;
      this.emitHud();
    }
  }

  private handleDocumentMouseMove(e: MouseEvent) {
    if (document.pointerLockElement === this.renderer.domElement) {
      if (this.phase !== 'play' || this.goalShot) return;
      // Ignore absurd browser pointer-lock warp spikes (>180px in one event)
      if (Math.abs(e.movementX) > 180 || Math.abs(e.movementY) > 180) return;
      const dx = clamp(e.movementX, -120, 120);
      const dy = clamp(e.movementY, -120, 120);
      if (dx === 0 && dy === 0) return;
      this.look(dx, dy, true);
      this.updateCamera();
      return;
    }

    // Track unlocked mouse hover coords for 3D spray aim preview ring
    if (this.sprayActive && this.hasSpray && this.mode === 'e' && this.phase === 'play') {
      const r = this.renderer.domElement.getBoundingClientRect();
      if (r.width > 0 && r.height > 0) {
        this.hoverNdcX = ((e.clientX - r.left) / r.width) * 2 - 1;
        this.hoverNdcY = -(((e.clientY - r.top) / r.height) * 2 - 1);
        this.hasHoverNdc = true;
      }
    }
  }

  private pan(dx: number, dy: number) {
    if (this.mode === 'o') {
      const k = this.d * 0.0012;
      this.tg.x = clamp(this.tg.x + (-Math.cos(this.th) * dx - Math.sin(this.th) * dy) * k, -130, 130);
      this.tg.z = clamp(this.tg.z + (Math.sin(this.th) * dx - Math.cos(this.th) * dy) * k, -130, 130);
    } else if (!this.photoMode) {
      this.eye.x += Math.cos(this.yaw) * dx * 0.03;
      this.eye.z -= Math.sin(this.yaw) * dx * 0.03;
    }
  }

  private zoom(r: number) {
    if (this.mode === 'o') {
      this.d = clamp(this.d * r, 4, 220);
    } else if (this.photoMode) {
      this.photoDist = clamp(this.photoDist * r, 2.2, 9.0);
    } else {
      const a = (1 - r) * 12;
      this.eye.x += Math.sin(this.yaw) * Math.cos(this.pit) * a;
      this.eye.z += Math.cos(this.yaw) * Math.cos(this.pit) * a;
    }
  }

  public refreshLayout() {
    this.onOrientationBound();
  }

  private handleResize() {
    const w = Math.max(1, this.container.clientWidth || window.innerWidth);
    const h = Math.max(1, this.container.clientHeight || window.innerHeight);
    const dprCap = this.effectiveQuality === 'leve' ? 1.0 : 1.5;
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, dprCap));
    this.renderer.setSize(w, h, false);
    const aspect = w / h;
    this.camera.aspect = aspect;
    this.camera.fov = aspect < 1 ? clamp(50 + (1 - aspect) * 24, 50, 64) : 50;
    this.camera.updateProjectionMatrix();
  }

  private handleKeyDown(e: KeyboardEvent) {
    this.sound.unlock();
    const tag = (document.activeElement?.tagName || '').toUpperCase();
    if (tag === 'INPUT' || tag === 'TEXTAREA') return;
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
      e.preventDefault();
    }
    this.keys[e.key.toLowerCase()] = true;
    this.keys[e.code] = true;
    if (this.goalShot) return;
    if ((e.key === 'e' || e.key === 'E' || e.code === 'KeyE') && this.mode === 'e' && this.phase === 'play') {
      this.triggerContextAction();
    }
    if ((e.key === 'f' || e.key === 'F' || e.code === 'KeyF') && this.mode === 'e' && this.phase === 'play') {
      this.kickNearestBall('forte');
    }
    if ((e.key === 'z' || e.key === 'Z' || e.code === 'KeyZ') && this.mode === 'e' && this.phase === 'play') {
      if ((e.ctrlKey || e.metaKey) && this.sprayActive && this.hasSpray) {
        e.preventDefault();
        this.undoLastSprayStroke();
      } else {
        this.kickNearestBall('fraco');
      }
    }
    if ((e.key === 'v' || e.key === 'V' || e.code === 'KeyV') && this.mode === 'e' && this.phase === 'play') {
      this.kickNearestBall('cavadinha');
    }
    if (
      this.mode === 'e' &&
      this.phase === 'play' &&
      this.activeCourt !== null &&
      this.footballPosition === 'goleiro'
    ) {
      if ((e.key === 'q' || e.key === 'Q' || e.code === 'KeyQ') && !(this.isAdmin && this.adminFly)) {
        this.goalkeeperDive(-1);
      } else if (e.key === 'r' || e.key === 'R' || e.code === 'KeyR') {
        this.goalkeeperDive(1);
      } else if ((e.key === 'c' || e.key === 'C' || e.code === 'KeyC') && !(this.isAdmin && this.adminFly)) {
        this.goalkeeperDive(0);
      }
    }
    if ((e.code === 'Space' || e.key === ' ') && this.mode === 'e' && this.phase === 'play' && !(this.isAdmin && this.adminFly)) {
      this.jump();
    }
    if (e.code === 'Escape' && this.mode === 'e' && this.phase === 'play') {
      if (this.reactionCamUntil > 0 || this.photoMode) {
        this.cancelReaction();
      }
    }
  }

  private handlePointerDown(e: PointerEvent) {
    this.sound.unlock();
    if (this.phase === 'tour' || this.phase === 'gate' || this.goalShot) return;
    this.tourTween = null;
    if (
      document.activeElement instanceof HTMLElement &&
      document.activeElement !== this.renderer.domElement &&
      document.activeElement.tagName !== 'INPUT' &&
      document.activeElement.tagName !== 'TEXTAREA'
    ) {
      document.activeElement.blur();
    }

    // Active Pointer Lock controls: turn freely without holding button, click to act/spray/kick
    if (document.pointerLockElement === this.renderer.domElement) {
      if (this.phase === 'play' && this.mode === 'e') {
        if (this.sprayActive && this.hasSpray) {
          const forceErase = e.button === 2;
          if (e.button === 0 || forceErase) {
            this.beginLocalSprayBatch();
            const ok = this.trySprayAtNdc(0, 0, true, forceErase);
            if (!ok && e.button === 0) {
              this.notifySprayMiss();
            }
            if (this.sprayContinuous) {
              this.isLockedPainting = true;
              this.lockedSprayForceErase = forceErase;
              this.lastSprayEmitAt = performance.now();
            } else {
              this.activeSprayBatchId = null;
              this.lastSprayPoint = null;
            }
          }
          return;
        }
        if (e.button === 0) {
          if (this.nearbyBallDist !== null) {
            this.kickNearestBall('forte');
          } else if (!this.pickAtNdc(0, 0) && this.currentContextAction) {
            this.triggerContextAction();
          }
        } else if (e.button === 2 && this.nearbyBallDist !== null) {
          this.kickNearestBall('cavadinha');
        }
      }
      return;
    }

    // Desktop first-person: auto-lock pointer on left-click so player can look without holding button
    if (
      e.pointerType === 'mouse' &&
      e.button === 0 &&
      !e.shiftKey &&
      this.pointerLockAuto &&
      this.phase === 'play' &&
      this.mode === 'e' &&
      !this.photoMode
    ) {
      this.requestPointerLock();
    }

    try {
      this.renderer.domElement.setPointerCapture(e.pointerId);
    } catch {
      // Ignore
    }
    this.pointers.set(e.pointerId, [e.clientX, e.clientY]);
    this.pinchMid = null;
    this.pinchDist = 0;
    this.downPos = [e.clientX, e.clientY, performance.now()];

    if (
      this.phase === 'play' &&
      this.mode === 'e' &&
      this.sprayActive &&
      this.hasSpray &&
      this.sprayContinuous &&
      this.pointers.size === 1 &&
      (e.buttons & 2) === 0 &&
      !e.shiftKey &&
      !(e.pointerType === 'mouse' && this.pointerLockAuto)
    ) {
      this.beginLocalSprayBatch();
      if (this.trySprayAt(e.clientX, e.clientY, true)) {
        this.paintingPointerId = e.pointerId;
        this.lastSprayEmitAt = performance.now();
      } else {
        this.activeSprayBatchId = null;
        this.lastSprayPoint = null;
      }
    }
  }

  private handlePointerMove(e: PointerEvent) {
    if (this.phase === 'tour' || this.phase === 'gate' || this.goalShot) return;
    if (document.pointerLockElement === this.renderer.domElement) return;
    if (!this.pointers.has(e.pointerId)) return;
    const o = this.pointers.get(e.pointerId)!;
    const dx = e.clientX - o[0];
    const dy = e.clientY - o[1];
    this.pointers.set(e.pointerId, [e.clientX, e.clientY]);

    if (this.paintingPointerId === e.pointerId && this.pointers.size === 1) {
      const now = performance.now();
      if (now - this.lastSprayEmitAt >= 42) {
        this.lastSprayEmitAt = now;
        this.trySprayAt(e.clientX, e.clientY, false);
      }
      return;
    }

    if (this.pointers.size === 1) {
      if ((e.buttons & 2) !== 0 || e.shiftKey) {
        this.pan(dx, dy);
      } else {
        this.look(dx, dy, false);
      }
    } else if (this.pointers.size === 2) {
      const [a, b] = [...this.pointers.values()];
      const m: [number, number] = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
      const n = Math.hypot(a[0] - b[0], a[1] - b[1]);
      if (this.pinchMid && n > 0) {
        this.pan(m[0] - this.pinchMid[0], m[1] - this.pinchMid[1]);
        this.zoom(this.pinchDist / n);
      }
      this.pinchMid = m;
      this.pinchDist = n;
    }
    this.updateCamera();
  }

  private handlePointerUp(e: PointerEvent) {
    if (this.isLockedPainting) {
      this.isLockedPainting = false;
      this.lockedSprayForceErase = false;
      this.activeSprayBatchId = null;
      this.lastSprayPoint = null;
    }
    const wasPainting = this.paintingPointerId === e.pointerId;
    if (wasPainting) {
      this.paintingPointerId = null;
      this.activeSprayBatchId = null;
      this.lastSprayPoint = null;
    }
    const isCleanTap =
      !wasPainting &&
      document.pointerLockElement !== this.renderer.domElement &&
      this.downPos &&
      this.pointers.size === 1 &&
      Math.hypot(e.clientX - this.downPos[0], e.clientY - this.downPos[1]) < 8 &&
      performance.now() - this.downPos[2] < 450;

    if (isCleanTap && this.phase === 'play') {
      if (this.mode === 'e' && this.sprayActive && this.hasSpray) {
        this.beginLocalSprayBatch();
        const painted = this.trySprayAt(e.clientX, e.clientY, true);
        this.activeSprayBatchId = null;
        this.lastSprayPoint = null;
        if (!painted) {
          const picked = this.pickAt(e);
          if (!picked) {
            this.notifySprayMiss();
          }
        }
      } else {
        this.pickAt(e);
      }
    }
    this.pointers.delete(e.pointerId);
    this.pinchMid = null;
    this.pinchDist = 0;
    this.downPos = null;
  }

  public tapAtScreenPoint(clientX: number, clientY: number) {
    if (this.phase !== 'play') return;
    if (this.mode === 'e' && this.sprayActive && this.hasSpray) {
      this.beginLocalSprayBatch();
      const painted = this.trySprayAt(clientX, clientY, true);
      this.activeSprayBatchId = null;
      this.lastSprayPoint = null;
      if (painted) return;
    }
    this.pickAtCoords(clientX, clientY);
  }

  private pickAt(e: PointerEvent): boolean {
    return this.pickAtCoords(e.clientX, e.clientY);
  }

  private pickAtCoords(clientX: number, clientY: number): boolean {
    const r = this.renderer.domElement.getBoundingClientRect();
    return this.pickAtNdc(
      ((clientX - r.left) / r.width) * 2 - 1,
      -(((clientY - r.top) / r.height) * 2 - 1)
    );
  }

  private pickAtNdc(ndcX: number, ndcY: number): boolean {
    TEMP_NDC.set(ndcX, ndcY);
    this.raycaster.setFromCamera(TEMP_NDC, this.camera);

    const isExplore = this.mode === 'e';
    const isNear = (tx: number, tz: number, maxDist = 4.6) =>
      !isExplore || Math.hypot(tx - this.eye.x, tz - this.eye.z) <= maxDist;
    const warnTooFar = (msg = 'Chegue mais perto para interagir!') => {
      this.callbacks.onToast(msg);
    };

    const hits = this.raycaster.intersectObjects(this.world.scene.children, true);
    for (const h of hits) {
      const ud = h.object.userData;
      if (ud.sprayCan !== undefined) {
        const can = this.world.sprayCans[Number(ud.sprayCan)];
        if (can) {
          if (!isNear(can.x, can.z, 4.4)) {
            warnTooFar('Chegue perto da lata de spray para pegar!');
            return true;
          }
          this.pickupSprayCan(can);
          return true;
        }
      }
      if (ud.schoolBell) {
        if (!isNear(this.world.bellPos.x, this.world.bellPos.z, 4.6)) {
          warnTooFar('Chegue perto do sino para tocar!');
          return true;
        }
        this.ringSchoolBell();
        return true;
      }
      if (ud.chalkboard !== undefined) {
        const cb = this.world.chalkboards[Number(ud.chalkboard)];
        if (cb && !isNear(cb.x, cb.z, 5.2)) {
          warnTooFar('Entre na sala e chegue perto da lousa!');
          return true;
        }
        this.sound.playChime();
        this.callbacks.onOpenChalkboard();
        return true;
      }
      if (ud.exhibitionId) {
        const eb = this.world.exhibitionBoards.find((b) => b.id === String(ud.exhibitionId));
        if (eb && !isNear(eb.x, eb.z, 4.8)) {
          warnTooFar('Chegue perto do painel para ver o projeto!');
          return true;
        }
        this.sound.playChime();
        this.completeMission('escola');
        this.callbacks.onOpenExhibition(String(ud.exhibitionId));
        return true;
      }
      if (ud.compost) {
        if (!isNear(this.world.compostPos.x, this.world.compostPos.z, 4.6)) {
          warnTooFar('Chegue perto da composteira para usar!');
          return true;
        }
        this.sound.playChime();
        if (this.callbacks.onOpenCompostChallenge) {
          this.callbacks.onOpenCompostChallenge();
        } else {
          this.useCompost();
        }
        return true;
      }
      if (ud.tire !== undefined) {
        const t = this.world.tires[Number(ud.tire)];
        if (t && !isNear(t.grp.position.x, t.grp.position.z, 4.6)) {
          warnTooFar('Chegue perto do pneu para adotar ou ver a planta!');
          return true;
        }
        this.sound.playChime();
        this.completeMission('escola');
        this.callbacks.onOpenTire(Number(ud.tire));
        return true;
      }
      if (ud.lockedDoor !== undefined) {
        const ld = this.world.lockedDoors[Number(ud.lockedDoor)];
        if (ld && !isNear(ld.x, ld.z, 4.4)) {
          warnTooFar('Chegue perto da porta para verificar!');
          return true;
        }
        this.sound.playLocked();
        this.callbacks.onToast('Esta sala está trancada.');
        return true;
      }
    }

    const doorHit = this.raycaster.intersectObjects(
      this.world.doors.map((d) => d.g),
      true
    )[0];
    if (doorHit) {
      let obj: THREE.Object3D | null = doorHit.object;
      while (obj && !obj.userData.door) obj = obj.parent;
      if (obj && obj.userData.door) {
        if (!isExplore) {
          this.callbacks.onToast('Use "Portas" abaixo ou entre no modo Andar perto da porta.');
          return true;
        }
        const doorCenter = doorHit.point;
        if (Math.hypot(doorCenter.x - this.eye.x, doorCenter.z - this.eye.z) > 4.3) {
          warnTooFar('Chegue perto da porta ou portão para abrir!');
          return true;
        }
        this.toggleDoorGroup((obj.userData.door as { grp: DoorGroup }).grp);
        return true;
      }
    }
    return false;
  }

  private kickBall(
    ballIndex: number,
    bl: BallData,
    dx: number,
    dz: number,
    sp: number,
    broadcast = true,
    loft = 0,
    soundKind: KickType = 'forte'
  ) {
    const l = Math.hypot(dx, dz) || 1;
    const mult = this.ballGravity === 'turbo' ? 1.65 : this.ballGravity === 'lua' ? 1.2 : 1.0;
    bl.vx = (dx / l) * sp * mult;
    bl.vz = (dz / l) * sp * mult;
    if (loft > 0) {
      bl.vy = Math.max(bl.vy, loft * (this.ballGravity === 'lua' ? 1.25 : 1.0));
    }
    this.sound.playKick(soundKind);
    if (broadcast) {
      this.callbacks.onRequestBallKick?.(ballIndex, bl.x, bl.z, bl.vx, bl.vz);
    }
  }

  private spawnSparks(
    x: number,
    y: number,
    z: number,
    count: number,
    biasDx = 0,
    biasDz = 0
  ) {
    const budget = Math.max(0, 180 - this.sparks.length);
    const actual = Math.min(count, budget);
    for (let i = 0; i < actual; i++) {
      const mat = this.sparkMats[Math.floor(Math.random() * this.sparkMats.length)];
      const m = new THREE.Mesh(this.sparkGeo, mat);
      const spread = 3.2 + Math.random() * 5.6;
      const ang = Math.random() * Math.PI * 2;
      const vx = Math.cos(ang) * spread + biasDx * (2.5 + Math.random() * 4.5);
      const vy = 1.6 + Math.random() * 4.8;
      const vz = Math.sin(ang) * spread + biasDz * (2.5 + Math.random() * 4.5);
      m.position.set(
        x + (Math.random() - 0.5) * 0.18,
        Math.max(0.14, y + (Math.random() - 0.5) * 0.14),
        z + (Math.random() - 0.5) * 0.18
      );
      m.lookAt(m.position.x + vx, m.position.y + vy, m.position.z + vz);
      this.world.scene.add(m);
      this.sparks.push({
        m,
        vx,
        vy,
        vz,
        life: 0,
        maxLife: 0.34 + Math.random() * 0.32,
      });
    }
  }

  private predictSureGoal(
    ballIdx: number,
    b: BallData,
    dx: number,
    dz: number
  ): {
    scoringTeam: FootballTeam;
    goalX: number;
    goalZ: number;
    dirX: number;
    dirZ: number;
  } | null {
    // Exige bola jogável (até 1.35m) e jogador na zona de finalização perto da área do gol
    if (b.y > 1.35) return null;
    const l = Math.hypot(dx, dz) || 1;
    const ndx = dx / l;
    const ndz = dz / l;

    if (ballIdx === 0) {
      // Quadra Coberta: zona de finalização dentro/borda da área (0.35m a 10.6m da linha do gol)
      if (
        ndx <= -0.42 &&
        b.x >= -24.85 &&
        b.x <= -14.8 &&
        Math.abs(b.z - -32) <= 4.8
      ) {
        const t = (-25.15 - b.x) / ndx;
        const zHit = b.z + ndz * t;
        if (t >= 0.35 && t <= 10.6 && Math.abs(zHit - -32) <= 2.02) {
          return {
            scoringTeam: 'amarelo',
            goalX: -25.15,
            goalZ: zHit,
            dirX: ndx,
            dirZ: ndz,
          };
        }
      }
      if (
        ndx >= 0.42 &&
        b.x <= 12.85 &&
        b.x >= 2.8 &&
        Math.abs(b.z - -32) <= 4.8
      ) {
        const t = (13.15 - b.x) / ndx;
        const zHit = b.z + ndz * t;
        if (t >= 0.35 && t <= 10.6 && Math.abs(zHit - -32) <= 2.02) {
          return {
            scoringTeam: 'verde',
            goalX: 13.15,
            goalZ: zHit,
            dirX: ndx,
            dirZ: ndz,
          };
        }
      }
    } else if (ballIdx === 1) {
      // Mini Campo: zona de finalização (0.35m a 7.2m da linha do gol)
      if (
        ndz <= -0.42 &&
        b.z >= -41.85 &&
        b.z <= -35.0 &&
        Math.abs(b.x - -36.5) <= 3.1
      ) {
        const t = (-42.15 - b.z) / ndz;
        const xHit = b.x + ndx * t;
        if (t >= 0.35 && t <= 7.2 && Math.abs(xHit - -36.5) <= 1.18) {
          return {
            scoringTeam: 'amarelo',
            goalX: xHit,
            goalZ: -42.15,
            dirX: ndx,
            dirZ: ndz,
          };
        }
      }
      if (
        ndz >= 0.42 &&
        b.z <= -24.25 &&
        b.z >= -31.0 &&
        Math.abs(b.x - -36.5) <= 3.1
      ) {
        const t = (-23.95 - b.z) / ndz;
        const xHit = b.x + ndx * t;
        if (t >= 0.35 && t <= 7.2 && Math.abs(xHit - -36.5) <= 1.18) {
          return {
            scoringTeam: 'verde',
            goalX: xHit,
            goalZ: -23.95,
            dirX: ndx,
            dirZ: ndz,
          };
        }
      }
    }
    return null;
  }

  private triggerGoalScore(
    ballIdx: number,
    scoringTeam: FootballTeam,
    b: BallData,
    fromCinematic: boolean
  ) {
    this.lastGoalAt = Date.now();
    const courtKey = ballIdx === 0 ? 'quadra' : 'mini';
    const isOwnGoal = scoringTeam !== this.footballTeam;
    const goalType: GoalCelebrationType = isOwnGoal
      ? 'contra'
      : fromCinematic
        ? 'supremo'
        : 'normal';

    const prev = this.footballScores[courtKey];
    this.footballScores = {
      ...this.footballScores,
      [courtKey]: scoringTeam === 'verde' ? [prev[0] + 1, prev[1]] : [prev[0], prev[1] + 1],
    };

    if (isOwnGoal) {
      this.sound.playOwnGoal();
      this.spawnSparks(b.x, Math.max(0.5, b.y), b.z, 26, 0, 0);
    } else {
      this.goals += 1;
      this.addScore(fromCinematic ? 8 : 5);
      this.sound.playGoalFanfare();
      this.spawnSparks(b.x, Math.max(0.5, b.y), b.z, fromCinematic ? 70 : 38, 0, 0);
      if (!fromCinematic) {
        this.showLocalPose('cheer', '', false);
      }
      this.completeMission('futebol');
    }

    this.callbacks.onGoalCelebration?.({
      team: scoringTeam,
      courtKey,
      scorerName: this.localProfile.name || 'Visitante',
      type: goalType,
    });
    this.callbacks.onRequestBallGoal?.(ballIdx, scoringTeam, goalType);
    b.x = ballIdx === 0 ? -6 : -36.5;
    b.y = 0.22;
    b.z = ballIdx === 0 ? -32 : -33;
    b.vx = 0;
    b.vy = 0;
    b.vz = 0;
    this.callbacks.onRequestBallKick?.(ballIdx, b.x, b.z, 0, 0);
    this.emitHud();
  }

  public triggerRemoteGoalCelebration(
    team: FootballTeam,
    courtKey: 'quadra' | 'mini',
    scorerName: string,
    goalType: GoalCelebrationType
  ) {
    const resolvedType: GoalCelebrationType = goalType === 'contra' ? 'contra' : 'equipe';
    if (resolvedType === 'contra') {
      this.sound.playOwnGoal();
    } else {
      this.sound.playTeamGoal();
    }
    const cx = courtKey === 'quadra' ? -6 : -36.5;
    const cz = courtKey === 'quadra' ? -32 : -33;
    this.spawnSparks(cx, 1.1, cz, 32, 0, 0);
    this.callbacks.onGoalCelebration?.({
      team,
      courtKey,
      scorerName,
      type: resolvedType,
    });
  }

  private spawnSaveShockwave(x: number, y: number, z: number, colorHex: number, scaleMax = 4.2) {
    if (this.saveRings.length > 8) return;
    const mat = new THREE.MeshBasicMaterial({
      color: colorHex,
      transparent: true,
      opacity: 0.92,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const m = new THREE.Mesh(this.saveRingGeo, mat);
    m.position.set(x, Math.max(0.28, y), z);
    m.lookAt(this.camera.position);
    m.userData.keep = true;
    this.world.scene.add(m);
    this.saveRings.push({
      m,
      mat,
      life: 0,
      maxLife: scaleMax > 4 ? 0.55 : 0.42,
    });
  }

  private triggerGoalkeeperSaveEffects(
    ballIdx: number,
    b: BallData,
    preSpeed: number,
    preY: number,
    clearDx: number,
    clearDz: number,
    diving: boolean
  ) {
    const now = Date.now();
    if (now - this.gkLastSaveAt < 750) return;

    const inGoalBox =
      ballIdx === 0
        ? (b.x < -17.5 || b.x > 5.5) && Math.abs(b.z - -32) < 4.8
        : (b.z < -38.0 || b.z > -28.0) && Math.abs(b.x - -36.5) < 3.6;

    const isMovingShot = preSpeed >= 1.2 || preY >= 0.32 || inGoalBox;
    if (!diving && !(inGoalBox && preSpeed >= 3.8)) return;

    this.gkLastSaveAt = now;
    const isMiracle = preSpeed >= 4.2 || (inGoalBox && (preSpeed >= 2.0 || preY >= 0.36));
    const saveType: SaveCelebrationType = isMiracle ? 'milagre' : 'defesaca';
    const points = isMiracle ? 4 : 2;
    const courtKey = ballIdx === 0 ? 'quadra' : 'mini';

    this.addScore(points);
    this.sound.playGoalkeeperSave(isMiracle);
    this.spawnSparks(
      b.x,
      Math.max(0.45, preY),
      b.z,
      isMiracle ? 46 : 26,
      clearDx,
      clearDz
    );
    this.spawnSaveShockwave(b.x, Math.max(0.45, preY), b.z, isMiracle ? 0x38bdf8 : 0x7dd3fc, isMiracle ? 4.8 : 3.6);
    if (isMiracle) {
      this.spawnSaveShockwave(b.x, Math.max(0.45, preY), b.z, 0xfde047, 5.4);
    }

    if (isMovingShot || diving) {
      if (!this.photoMode && !this.goalShot && this.mode === 'e') {
        this.ensureLocalAvatar();
        if (this.localAvatar) {
          this.localAvatar.pose = 'save';
          this.localAvatar.poseUntil = now + 1350;
          this.reactionCamUntil = now + 1250;
          this.photoYaw = this.yaw + 0.42;
          this.photoPit = 0.18;
          this.photoDist = 3.2;
          this.syncLocalAvatarPose();
        }
      } else if (this.localAvatar) {
        this.localAvatar.pose = 'save';
        this.localAvatar.poseUntil = now + 1350;
      }

      this.callbacks.onSaveCelebration?.({
        team: this.footballTeam,
        courtKey,
        keeperName: this.localProfile.name || 'Goleiro',
        type: saveType,
      });
      this.callbacks.onRequestBallSave?.(ballIdx, this.footballTeam, saveType);
    }
    this.emitHud();
  }

  public triggerRemoteSaveCelebration(
    team: FootballTeam,
    courtKey: 'quadra' | 'mini',
    keeperName: string,
    saveType: SaveCelebrationType
  ) {
    const isMiracle = saveType === 'milagre';
    this.sound.playGoalkeeperSave(isMiracle);
    const cx = courtKey === 'quadra' ? -6 : -36.5;
    const cz = courtKey === 'quadra' ? -32 : -33;
    this.spawnSparks(cx, 1.0, cz, isMiracle ? 34 : 20, 0, 0);
    this.spawnSaveShockwave(cx, 0.9, cz, isMiracle ? 0x38bdf8 : 0x7dd3fc, 4.4);
    this.callbacks.onSaveCelebration?.({
      team,
      courtKey,
      keeperName,
      type: saveType,
    });
  }

  private kickBallAction(idx: number, b: BallData, kickType: KickType = 'forte') {
    const dx = Math.sin(this.yaw);
    const dz = Math.cos(this.yaw);
    const sureGoal = kickType === 'forte' ? this.predictSureGoal(idx, b, dx, dz) : null;

    if (
      sureGoal &&
      sureGoal.scoringTeam === this.footballTeam &&
      !this.goalShot &&
      !this.photoMode &&
      Date.now() - this.lastGoalAt > 1200
    ) {
      if (this.isSitting) this.standUp();
      this.reactionCamUntil = 0;
      this.sprayActive = false;
      this.isLockedPainting = false;
      this.mobileSprayHold = false;
      this.pointers.clear();
      this.paintingPointerId = null;

      b.vx = 0;
      b.vy = 0;
      b.vz = 0;
      b.y = 0.22;

      const rawAvX = b.x - sureGoal.dirX * 0.64;
      const rawAvZ = b.z - sureGoal.dirZ * 0.64;
      const avatarX = idx === 0 ? clamp(rawAvX, -25.8, 13.8) : clamp(rawAvX, -41.0, -32.0);
      const avatarZ = idx === 0 ? clamp(rawAvZ, -43.0, -21.0) : clamp(rawAvZ, -42.6, -23.4);
      const shotYaw = Math.atan2(sureGoal.dirX, sureGoal.dirZ);

      this.ensureLocalAvatar();
      this.syncLocalAvatarAt(avatarX, avatarZ, shotYaw);
      if (this.localAvatar) {
        this.localAvatar.pose = 'none';
        this.localAvatar.poseUntil = 0;
        this.localAvatar.legLPivot.rotation.x = 0;
        this.localAvatar.legRPivot.rotation.x = 0;
        this.localAvatar.armLPivot.rotation.set(0, 0, 0.14);
        this.localAvatar.armRPivot.rotation.set(0, 0, -0.14);
        this.localAvatar.bodyGroup.rotation.set(0, 0, 0);
      }

      const lookDist = 4;
      this.goalShot = {
        ballIdx: idx,
        scoringTeam: sureGoal.scoringTeam,
        courtKey: idx === 0 ? 'quadra' : 'mini',
        goalX: sureGoal.goalX,
        goalZ: sureGoal.goalZ,
        dirX: sureGoal.dirX,
        dirZ: sureGoal.dirZ,
        shotYaw,
        avatarX,
        avatarZ,
        stage: 'windup',
        stageTime: 0,
        sparkAudioPlayed: false,
        startCamPos: this.camera.position.clone(),
        startLookTarget: new THREE.Vector3(
          this.eye.x + Math.sin(this.yaw) * Math.cos(this.pit) * lookDist,
          this.eye.y + Math.sin(this.pit) * lookDist,
          this.eye.z + Math.cos(this.yaw) * Math.cos(this.pit) * lookDist
        ),
      };
      this.emitHud();
      return;
    }

    const posMult =
      this.footballPosition === 'atacante'
        ? 1.12
        : this.footballPosition === 'goleiro'
          ? 1.06
          : this.footballPosition === 'zagueiro'
            ? 0.98
            : 0.94;

    let power = 16.5 * posMult;
    let loft = 3.1;
    let label = 'Chute forte!';

    if (kickType === 'fraco') {
      power = 7.4 * posMult;
      loft = 0.25;
      label = 'Passe!';
    } else if (kickType === 'cavadinha') {
      power = 8.8 * posMult;
      loft = 7.55;
      label = 'Cavadinha!';
      this.spawnSparks(b.x, Math.max(0.24, b.y), b.z, 10, dx * 0.4, dz * 0.4);
    } else {
      this.spawnSparks(b.x, Math.max(0.24, b.y), b.z, 12, dx, dz);
    }

    this.kickBall(idx, b, dx, dz, power, true, loft, kickType);
    this.showLocalPose('kick', label, false);
  }

  public kickNearestBall(kickType: KickType = 'forte'): boolean {
    if (this.mode !== 'e' || this.phase !== 'play' || this.goalShot) return false;
    let bestIdx = -1;
    let bestDist = 3.05;
    for (let i = 0; i < this.world.balls.length; i++) {
      const b = this.world.balls[i];
      const dd = Math.hypot(b.x - this.eye.x, b.z - this.eye.z);
      if (dd < bestDist) {
        bestDist = dd;
        bestIdx = i;
      }
    }
    if (bestIdx === -1) return false;
    this.kickBallAction(bestIdx, this.world.balls[bestIdx], kickType);
    return true;
  }

  private getOutwardClearDir(ballIdx: number, b: BallData): [number, number] {
    let clearDx = Math.sin(this.yaw);
    let clearDz = Math.cos(this.yaw);
    if (ballIdx === 0) {
      if (b.x < -12 && clearDx < 0.35) clearDx = 0.65;
      else if (b.x > 0 && clearDx > -0.35) clearDx = -0.65;
    } else {
      if (b.z < -33 && clearDz < 0.35) clearDz = 0.65;
      else if (b.z > -33 && clearDz > -0.35) clearDz = -0.65;
    }
    const len = Math.hypot(clearDx, clearDz) || 1;
    return [clearDx / len, clearDz / len];
  }

  public goalkeeperDive(dir: -1 | 0 | 1): boolean {
    if (
      this.mode !== 'e' ||
      this.phase !== 'play' ||
      this.goalShot ||
      this.activeCourt === null ||
      this.footballPosition !== 'goleiro'
    ) {
      return false;
    }
    if (this.frozenByAdmin && !this.isAdmin) {
      this.callbacks.onToast('Movimentação pausada pelo apresentador.');
      return false;
    }
    const now = Date.now();
    if (now < this.gkCooldownUntil) return false;

    if (this.isSitting) {
      this.standUp();
    }

    // In HortaEngine: right vector from yaw is (-cos(yaw), sin(yaw))
    const rightX = -Math.cos(this.yaw);
    const rightZ = Math.sin(this.yaw);
    const fwdX = Math.sin(this.yaw);
    const fwdZ = Math.cos(this.yaw);

    if (dir !== 0) {
      this.gkDiveVx = rightX * dir * 10.6;
      this.gkDiveVz = rightZ * dir * 10.6;
      this.gkDiveTimer = 0.48;
      if (this.jumpHeight <= 0.05 && this.jumpVy <= 0.1 && !(this.isAdmin && this.adminFly)) {
        this.jumpVy = 3.8;
      }
    } else {
      this.gkDiveVx = fwdX * 7.8;
      this.gkDiveVz = fwdZ * 7.8;
      this.gkDiveTimer = 0.42;
    }
    this.gkCooldownUntil = now + 520;

    let savedBall: {
      idx: number;
      b: BallData;
      preSpeed: number;
      preY: number;
      clearDx: number;
      clearDz: number;
    } | null = null;
    for (let i = 0; i < this.world.balls.length; i++) {
      const b = this.world.balls[i];
      const dd = Math.hypot(b.x - this.eye.x, b.z - this.eye.z);
      if (dd <= 3.25) {
        const preSpeed = Math.hypot(b.vx, b.vz);
        const preY = b.y;
        const [clearDx, clearDz] = this.getOutwardClearDir(i, b);
        this.kickBall(i, b, clearDx, clearDz, 13.8, true, 3.2);
        if (!savedBall || preSpeed > savedBall.preSpeed) {
          savedBall = { idx: i, b, preSpeed, preY, clearDx, clearDz };
        }
      }
    }

    if (savedBall) {
      this.triggerGoalkeeperSaveEffects(
        savedBall.idx,
        savedBall.b,
        savedBall.preSpeed,
        savedBall.preY,
        savedBall.clearDx,
        savedBall.clearDz,
        true
      );
    } else {
      this.sound.playJump();
      if (this.photoMode) {
        this.showLocalPose('jump', '', false);
      }
    }
    this.emitHud();
    return true;
  }

  public sitAtSeat(x: number, z: number, yaw: number) {
    if (this.mode !== 'e' || this.phase !== 'play') return;
    this.isSitting = true;
    this.jumpHeight = 0;
    this.jumpVy = 0;
    this.eye.set(x, 1.18, z);
    this.yaw = yaw;
    this.pit = -0.05;
    this.sound.playSit();
    if (this.photoMode) {
      this.syncLocalAvatarPose();
      this.showLocalPose('sit', '');
    }
    this.updateCamera();
    this.emitHud();
  }

  public standUp() {
    if (!this.isSitting) return;
    this.isSitting = false;
    this.eye.y = 1.7;
    if (this.localAvatar && this.localAvatar.pose === 'sit') {
      this.localAvatar.pose = 'none';
      this.localAvatar.poseUntil = 0;
    }
    this.updateCamera();
    this.emitHud();
  }

  public jump() {
    if (this.mode !== 'e' || this.phase !== 'play' || (this.isAdmin && this.adminFly)) return;
    if (this.frozenByAdmin && !this.isAdmin) {
      this.callbacks.onToast('Movimentação pausada pelo apresentador.');
      return;
    }
    if (this.isSitting) {
      this.standUp();
    }
    if (this.jumpHeight <= 0.03 && this.jumpVy <= 0.1) {
      this.jumpVy = this.isAdmin && this.adminSuperJump ? 12.6 : 6.8;
      this.sound.playJump();
      if (this.photoMode && this.localAvatar) {
        this.localAvatar.pose = 'jump';
        this.localAvatar.poseUntil = Date.now() + 650;
      }
    }
  }

  public waterGarden() {
    if (Date.now() - this.lastWaterTime < 2200) return;
    this.lastWaterTime = Date.now();
    this.addScore(2);
    this.callbacks.onToast('Você regou a horta! +2 pontos');
    this.sound.playWater();
    this.completeMission('horta');
    this.callbacks.onRequestWaterGarden?.();
    for (let i = 0; i < 16; i++) {
      const m = new THREE.Mesh(this.dropGeo, this.dropMat);
      m.position.set(
        this.eye.x + Math.sin(this.yaw) * 1,
        1.4,
        this.eye.z + Math.cos(this.yaw) * 1
      );
      this.world.scene.add(m);
      this.drops.push({
        m,
        vx: Math.sin(this.yaw) * (1.5 + Math.random()) + (Math.random() - 0.5),
        vy: 1 + Math.random() * 1.5,
        vz: Math.cos(this.yaw) * (1.5 + Math.random()) + (Math.random() - 0.5),
        t: 0,
      });
    }
    this.emitHud();
  }

  public useCompost() {
    if (Date.now() - this.lastCompostTime < 2200) return;
    this.lastCompostTime = Date.now();
    this.addScore(4);
    this.sound.playCompost();
    this.callbacks.onToast('Matéria orgânica adicionada à composteira! +4 pontos');
    this.completeMission('horta');
    this.callbacks.onRequestCompostAdd?.();
    this.emitHud();
  }

  public ringSchoolBell() {
    const now = Date.now();
    if (now - this.lastBellTime < 2200) return;
    this.lastBellTime = now;
    this.bellSwingTimer = 2.6;
    this.sound.playSchoolBell();
    this.callbacks.onToast('Sino da escola tocado! Apresentação aberta.');
    this.callbacks.onRequestRingBell?.();
  }

  public triggerRemoteSchoolBell() {
    this.bellSwingTimer = 2.6;
    this.sound.playSchoolBell();
  }

  private scheduleNextFrame() {
    if (this.disposed) return;
    if (this.isSoftwareGl) {
      this.afterDraw(() => this.tick());
    } else {
      this.frameId = requestAnimationFrame(() => this.tick());
    }
  }

  private afterDraw(cb: () => void) {
    if (this.disposed) return;
    try {
      const gl = this.renderer.getContext() as WebGL2RenderingContext;
      if (gl && typeof gl.fenceSync === 'function') {
        const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
        gl.flush();
        const poll = () => {
          if (this.disposed) {
            if (sync) gl.deleteSync(sync);
            return;
          }
          const state = sync ? gl.getSyncParameter(sync, gl.SYNC_STATUS) : gl.SIGNALED;
          if (state === gl.UNSIGNALED) {
            this.frameId = window.setTimeout(poll, 5);
          } else {
            if (sync) gl.deleteSync(sync);
            this.frameId = window.setTimeout(cb, 80);
          }
        };
        this.frameId = window.setTimeout(poll, 5);
        return;
      }
    } catch {
      // Fallback
    }
    this.frameId = window.setTimeout(cb, 80);
  }

  private animateAvatar(av: AvatarRig, dt: number, tSec: number, speed: number, now: number) {
    av.animSpeed += (speed - av.animSpeed) * Math.min(1, dt * 10);
    const isMoving = av.animSpeed > 0.25;
    if (isMoving) {
      av.walkPhase += dt * (5.2 + Math.min(8, av.animSpeed) * 0.75);
    }

    const yawDelta = wrapAngle(av.g.rotation.y - av.prevYaw);
    av.prevYaw = av.g.rotation.y;
    const instTurn = dt > 0.001 ? clamp(yawDelta / dt, -5, 5) : 0;
    av.turnVel += (instTurn - av.turnVel) * Math.min(1, dt * 12);

    const activePose = now < av.poseUntil ? av.pose : 'none';
    if (activePose === 'none' && av.pose !== 'none') {
      av.pose = 'none';
    }

    const s = Math.sin(av.walkPhase);
    const walkWeight = clamp(av.animSpeed / 3.5, 0, 1);

    let legLRot = s * 0.65 * walkWeight;
    let legRRot = -s * 0.65 * walkWeight;
    let armLRotX = -s * 0.55 * walkWeight;
    let armRRotX = s * 0.55 * walkWeight;
    let armLRotY = 0;
    let armRRotY = 0;
    let armLRotZ = 0.14;
    let armRRotZ = -0.14;
    let handLRotZ = 0;
    let handRRotZ = 0;
    let handLRotX = 0;
    let handRRotX = 0;
    let thumbLScale = 1;
    let thumbRScale = 1;
    let bodyY = isMoving ? Math.abs(s) * 0.055 * walkWeight : Math.sin(tSec * 2.2) * 0.015;
    let bodyRotZ = -av.turnVel * 0.065;
    let bodyRotX = 0;
    let headRotY =
      (isMoving ? Math.sin(av.walkPhase * 0.5) * 0.05 * walkWeight : 0) +
      clamp(av.turnVel * 0.16, -0.38, 0.38);

    if (activePose === 'thumbsup') {
      armRRotX = -1.45;
      armRRotY = -0.22;
      armRRotZ = -0.22;
      handRRotX = 0.28;
      handRRotZ = 0.32;
      thumbRScale = 1.65;
      bodyY += Math.abs(Math.sin(tSec * 4.5)) * 0.03;
      headRotY = -0.18 + Math.sin(tSec * 4.5) * 0.1;
    } else if (activePose === 'wave') {
      armRRotX = -2.45;
      armRRotZ = -0.45 + Math.sin(tSec * 12) * 0.42;
      handRRotZ = Math.sin(tSec * 12) * 0.32;
      bodyY += Math.abs(Math.sin(tSec * 5)) * 0.025;
      headRotY = Math.sin(tSec * 4.5) * 0.16;
    } else if (activePose === 'clap') {
      const clapPulse = Math.abs(Math.sin(tSec * 13));
      armLRotX = -1.22;
      armRRotX = -1.22;
      armLRotY = 0.34 + clapPulse * 0.36;
      armRRotY = -0.34 - clapPulse * 0.36;
      armLRotZ = 0.08;
      armRRotZ = -0.08;
      handLRotZ = -0.4;
      handRRotZ = 0.4;
      bodyY += clapPulse * 0.04;
    } else if (activePose === 'kick') {
      const kickSwing = Math.sin(tSec * 10);
      legRRot = -0.95 + kickSwing * 0.25;
      legLRot = 0.28;
      armLRotX = -0.7;
      armRRotX = 0.45;
      bodyRotX = -0.14;
    } else if (activePose === 'jump') {
      const hop = Math.abs(Math.sin(tSec * 7.5));
      bodyY += hop * 0.42;
      armLRotX = -2.45;
      armRRotX = -2.45;
      legLRot = -0.35 * hop;
      legRRot = -0.35 * hop;
    } else if (activePose === 'cheer') {
      bodyY += Math.abs(Math.sin(tSec * 8)) * 0.18;
      armLRotX = -2.2 + Math.sin(tSec * 10) * 0.28;
      armRRotX = -2.2 - Math.sin(tSec * 10) * 0.28;
      armLRotZ = 0.35;
      armRRotZ = -0.35;
      thumbLScale = 1.3;
      thumbRScale = 1.3;
    } else if (activePose === 'sit') {
      bodyY = -0.26;
      legLRot = -Math.PI / 2;
      legRRot = -Math.PI / 2;
      armLRotX = -0.55;
      armRRotX = -0.55;
      armLRotZ = 0.1;
      armRRotZ = -0.1;
      bodyRotX = 0.04;
    } else if (activePose === 'save') {
      // Heroic outstretched goalkeeper dive/parry pose
      const pulse = Math.sin(tSec * 10) * 0.08;
      bodyY += 0.24 + Math.abs(Math.sin(tSec * 6)) * 0.08;
      bodyRotX = -0.22;
      bodyRotZ = 0.28 + pulse;
      armLRotX = -1.65;
      armRRotX = -1.65;
      armLRotZ = 1.05;
      armRRotZ = -1.05;
      legLRot = 0.42;
      legRRot = -0.55;
    }

    const sm = Math.min(1, dt * 14);
    av.legLPivot.rotation.x += (legLRot - av.legLPivot.rotation.x) * sm;
    av.legRPivot.rotation.x += (legRRot - av.legRPivot.rotation.x) * sm;
    av.armLPivot.rotation.x += (armLRotX - av.armLPivot.rotation.x) * sm;
    av.armRPivot.rotation.x += (armRRotX - av.armRPivot.rotation.x) * sm;
    av.armLPivot.rotation.y += (armLRotY - av.armLPivot.rotation.y) * sm;
    av.armRPivot.rotation.y += (armRRotY - av.armRPivot.rotation.y) * sm;
    av.armLPivot.rotation.z += (armLRotZ - av.armLPivot.rotation.z) * sm;
    av.armRPivot.rotation.z += (armRRotZ - av.armRPivot.rotation.z) * sm;
    av.handLPivot.rotation.x += (handLRotX - av.handLPivot.rotation.x) * sm;
    av.handRPivot.rotation.x += (handRRotX - av.handRPivot.rotation.x) * sm;
    av.handLPivot.rotation.z += (handLRotZ - av.handLPivot.rotation.z) * sm;
    av.handRPivot.rotation.z += (handRRotZ - av.handRPivot.rotation.z) * sm;
    av.thumbL.scale.setScalar(thumbLScale);
    av.thumbR.scale.setScalar(thumbRScale);
    av.bodyGroup.position.y += (bodyY - av.bodyGroup.position.y) * sm;
    av.bodyGroup.rotation.z += (bodyRotZ - av.bodyGroup.rotation.z) * Math.min(1, dt * 10);
    av.bodyGroup.rotation.x += (bodyRotX - av.bodyGroup.rotation.x) * Math.min(1, dt * 10);
    av.headGroup.rotation.y += (headRotY - av.headGroup.rotation.y) * Math.min(1, dt * 10);
  }

  private tick() {
    if (this.disposed) return;
    const t = performance.now();
    const dtRaw = (t - this.lastTime) / 1000;
    const dt = Math.min(0.05, dtRaw);
    const tSec = t * 0.001;
    const now = Date.now();
    this.lastTime = t;

    // Chromebook / low-FPS automatic watchdog when in 'auto' mode
    if (this.qualityMode === 'auto' && this.effectiveQuality === 'alto') {
      if (dtRaw > 0.048 && dtRaw < 0.5) {
        if (this.slowWindowStart === 0 || t - this.slowWindowStart > 3500) {
          this.slowWindowStart = t;
          this.slowFrameCount = 1;
        } else {
          this.slowFrameCount += 1;
          if (this.slowFrameCount >= 32) {
            this.effectiveQuality = 'leve';
            this.slowFrameCount = 0;
            this.applyQualitySettings();
            this.callbacks.onToast('Modo leve ativado para manter o desempenho fluido.');
            this.emitHud();
          }
        }
      }
    }

    // Doors
    const doors = this.world.doors;
    for (let i = 0; i < doors.length; i++) {
      const d = doors[i];
      d.t += (d.target - d.t) * Math.min(1, dt * 6);
      if (Math.abs(d.target - d.t) < 0.002) d.t = d.target;
      d.g.rotation.y = d.base + d.delta * d.t;
    }

    // School Bell swing animation
    if (this.bellSwingTimer > 0) {
      this.bellSwingTimer = Math.max(0, this.bellSwingTimer - dt);
      this.world.bellPivot.rotation.z =
        Math.sin(this.bellSwingTimer * 16) * 0.42 * Math.min(1, this.bellSwingTimer);
    } else if (this.world.bellPivot.rotation.z !== 0) {
      this.world.bellPivot.rotation.z = 0;
    }

    // Grounded Jump physics
    let jumpingNow = false;
    if (this.mode === 'e' && !(this.isAdmin && this.adminFly)) {
      if (this.jumpHeight > 0 || this.jumpVy > 0) {
        jumpingNow = true;
        this.jumpVy -= 18.5 * dt;
        this.jumpHeight += this.jumpVy * dt;
        if (this.jumpHeight <= 0) {
          this.jumpHeight = 0;
          this.jumpVy = 0;
        }
      }
    } else {
      this.jumpHeight = 0;
      this.jumpVy = 0;
    }

    // Movement (grounded unless Admin Fly is enabled)
    const kf =
      (this.keys.arrowup || this.keys.ArrowUp || this.keys.w || this.keys.KeyW ? 1 : 0) -
      (this.keys.arrowdown || this.keys.ArrowDown || this.keys.s || this.keys.KeyS ? 1 : 0);
    const ks =
      (this.keys.arrowright || this.keys.ArrowRight || this.keys.d || this.keys.KeyD ? 1 : 0) -
      (this.keys.arrowleft || this.keys.ArrowLeft || this.keys.a || this.keys.KeyA ? 1 : 0);
    const kv =
      this.isAdmin && this.adminFly
        ? (this.keys[' '] || this.keys.Space || this.keys.q || this.keys.KeyQ ? 1 : 0) -
          (this.keys.c || this.keys.KeyC || this.keys.ShiftLeft ? 1 : 0) +
          this.verticalMove
        : 0;

    // Phase-specific camera & cutscene automation
    if (this.phase === 'start') {
      if (this.mode !== 'o') {
        this.mode = 'o';
      }
      if (this.pointers.size === 0 && !this.tourTween) {
        this.th += dt * 0.085;
        this.updateCamera();
      }
    } else if (this.phase === 'tour') {
      if (!this.tourTween) {
        this.cinematicPauseRemaining -= dt;
        if (this.cinematicPauseRemaining <= 0) {
          this.cinematicTourIndex += 1;
          if (this.cinematicTourIndex < SHOWCASE_SPACES.length) {
            this.flyCinematicTourStop(this.cinematicTourIndex);
          } else {
            this.startGateEntryCutscene();
          }
        }
      }
    } else if (this.phase === 'gate') {
      this.gateCutsceneT = Math.min(1, this.gateCutsceneT + dt / 4.2);
      const u = this.gateCutsceneT;
      const smoothU = u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2;
      // Walk avatar from outside gate (x = 22.0) past bicicletário to x = 14.2
      const avX = 22.0 - smoothU * 7.8;
      const avZ = 57.5;
      const avYaw = -Math.PI / 2;
      this.syncLocalAvatarAt(avX, avZ, avYaw);
      if (this.localAvatar) {
        this.animateAvatar(this.localAvatar, dt, tSec, u < 0.88 ? 2.8 : 0.4, now);
      }

      if (u < 0.72) {
        const sub = u / 0.72;
        const backDist = 4.2 - sub * 1.4;
        const camY = 2.65 - sub * 0.55;
        const camZ = avZ + (1 - sub) * 1.3;
        this.camera.position.set(avX + backDist, camY, camZ);
        this.camera.lookAt(avX - 2.4, 1.45, avZ);
      } else {
        const zoomU = (u - 0.72) / 0.28;
        const easeZoom = zoomU * zoomU * (3 - 2 * zoomU);
        const startPosX = avX + 2.8;
        const startPosY = 2.1;
        const camX = startPosX + (avX - startPosX) * easeZoom;
        const camY = startPosY + (1.7 - startPosY) * easeZoom;
        this.camera.position.set(camX, camY, avZ);
        this.camera.lookAt(avX - 4.0, 1.62, avZ);
        if (this.localAvatar && zoomU > 0.78) {
          this.localAvatar.g.visible = false;
        }
      }

      if (this.gateCutsceneT >= 1) {
        this.finishGateCutscene();
      }
    }

    if (this.goalShot && this.phase === 'play' && this.mode === 'e') {
      const gs = this.goalShot;
      const b = this.world.balls[gs.ballIdx];
      const av = this.localAvatar;
      gs.stageTime += dt;

      if (!b) {
        this.goalShot = null;
      } else if (gs.stage === 'windup') {
        b.vx = 0;
        b.vy = 0;
        b.vz = 0;
        const dur = 0.9;
        const u = clamp(gs.stageTime / dur, 0, 1);
        const ease = u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2;

        const perpX = gs.dirZ;
        const perpZ = -gs.dirX;
        const heroCamX = gs.avatarX - gs.dirX * 2.4 + perpX * 1.9;
        const heroCamY = 1.55;
        const heroCamZ = gs.avatarZ - gs.dirZ * 2.4 + perpZ * 1.9;
        const heroLookX = b.x + gs.dirX * 1.1;
        const heroLookY = 0.72;
        const heroLookZ = b.z + gs.dirZ * 1.1;

        this.camera.position.set(
          gs.startCamPos.x + (heroCamX - gs.startCamPos.x) * ease,
          gs.startCamPos.y + (heroCamY - gs.startCamPos.y) * ease,
          gs.startCamPos.z + (heroCamZ - gs.startCamPos.z) * ease
        );
        this.camera.lookAt(
          gs.startLookTarget.x + (heroLookX - gs.startLookTarget.x) * ease,
          gs.startLookTarget.y + (heroLookY - gs.startLookTarget.y) * ease,
          gs.startLookTarget.z + (heroLookZ - gs.startLookTarget.z) * ease
        );

        if (av) {
          av.g.visible = true;
          av.g.position.set(gs.avatarX, 0, gs.avatarZ);
          av.g.rotation.y = gs.shotYaw;
          av.legRPivot.rotation.x = ease * 1.08;
          av.legLPivot.rotation.x = -ease * 0.22;
          av.armLPivot.rotation.x = -ease * 0.78;
          av.armLPivot.rotation.z = 0.14 + ease * 0.34;
          av.armRPivot.rotation.x = ease * 0.56;
          av.armRPivot.rotation.z = -0.14 - ease * 0.24;
          av.bodyGroup.rotation.x = -ease * 0.14;
          av.bodyGroup.position.y = 0;
          av.headGroup.rotation.y = 0;
        }

        if (gs.stageTime >= dur) {
          gs.stage = 'contact';
          gs.stageTime = 0;
        }
      } else if (gs.stage === 'contact') {
        b.vx = 0;
        b.vy = 0;
        b.vz = 0;
        const dur = 0.44;
        const u = clamp(gs.stageTime / dur, 0, 1);

        const perpX = gs.dirZ;
        const perpZ = -gs.dirX;
        const closeCamX = gs.avatarX - gs.dirX * 1.9 + perpX * 1.65;
        const closeCamY = 1.28;
        const closeCamZ = gs.avatarZ - gs.dirZ * 1.9 + perpZ * 1.65;
        this.camera.position.lerp(TEMP_VEC3.set(closeCamX, closeCamY, closeCamZ), Math.min(1, dt * 6));
        this.camera.lookAt(b.x + gs.dirX * 0.4, 0.55, b.z + gs.dirZ * 0.4);

        if (u < 0.32) {
          const swingU = u / 0.32;
          const easeSwing = swingU * swingU;
          if (av) {
            av.legRPivot.rotation.x = 1.08 - easeSwing * 1.02;
            av.legLPivot.rotation.x = -0.22 + easeSwing * 0.32;
            av.bodyGroup.rotation.x = -0.14 + easeSwing * 0.2;
          }
        } else {
          if (!gs.sparkAudioPlayed) {
            gs.sparkAudioPlayed = true;
            this.sound.playSparkCharge();
            this.spawnSparks(b.x, b.y + 0.1, b.z, 22, gs.dirX, gs.dirZ);
          } else {
            this.spawnSparks(b.x, b.y + 0.08, b.z, 5, gs.dirX, gs.dirZ);
          }
          const pressU = (u - 0.32) / 0.68;
          if (av) {
            av.legRPivot.rotation.x = 0.06 - pressU * 0.32;
            av.armLPivot.rotation.x = -0.78 + pressU * 0.4;
            av.armRPivot.rotation.x = 0.56 - pressU * 0.45;
            av.bodyGroup.rotation.x = 0.06 + pressU * 0.1;
          }
        }

        if (gs.stageTime >= dur) {
          this.sound.playPowerKick();
          this.spawnSparks(b.x, b.y + 0.12, b.z, 44, gs.dirX, gs.dirZ);
          if (av) {
            av.legRPivot.rotation.x = -1.32;
            av.legLPivot.rotation.x = 0.28;
            av.armLPivot.rotation.x = 0.48;
            av.armRPivot.rotation.x = -0.88;
            av.bodyGroup.rotation.x = 0.16;
          }
          const rocketSpeed = 27.5;
          b.vx = gs.dirX * rocketSpeed;
          b.vz = gs.dirZ * rocketSpeed;
          b.vy = 2.05;
          this.callbacks.onRequestBallKick?.(gs.ballIdx, b.x, b.z, b.vx, b.vz);
          gs.stage = 'flight';
          gs.stageTime = 0;
        }
      } else if (gs.stage === 'flight') {
        const toGoalX = gs.goalX - b.x;
        const toGoalZ = gs.goalZ - b.z;
        const rem = Math.hypot(toGoalX, toGoalZ) || 1;
        const unstoppableSpeed = 27.5;
        b.vx = (toGoalX / rem) * unstoppableSpeed;
        b.vz = (toGoalZ / rem) * unstoppableSpeed;
        b.y = clamp(b.y, 0.22, gs.ballIdx === 0 ? 1.7 : 1.35);

        this.spawnSparks(b.x, b.y, b.z, 4, -gs.dirX, -gs.dirZ);

        const followCamX = gs.avatarX - gs.dirX * 3.1;
        const followCamY = 2.15;
        const followCamZ = gs.avatarZ - gs.dirZ * 3.1;
        this.camera.position.lerp(TEMP_VEC3.set(followCamX, followCamY, followCamZ), Math.min(1, dt * 5));
        this.camera.lookAt(
          b.x * 0.72 + gs.goalX * 0.28,
          Math.max(0.75, b.y + 0.25),
          b.z * 0.72 + gs.goalZ * 0.28
        );

        const crossedGoal =
          rem <= Math.max(0.55, unstoppableSpeed * dt * 1.45) ||
          (gs.ballIdx === 0 &&
            (gs.scoringTeam === 'amarelo' ? b.x <= -24.95 : b.x >= 12.95)) ||
          (gs.ballIdx === 1 &&
            (gs.scoringTeam === 'amarelo' ? b.z <= -41.95 : b.z >= -24.05)) ||
          gs.stageTime >= 1.8;

        if (crossedGoal) {
          b.x = gs.goalX;
          b.z = gs.goalZ;
          this.triggerGoalScore(gs.ballIdx, gs.scoringTeam, b, true);
          gs.stage = 'celebrate';
          gs.stageTime = 0;
        }
      } else if (gs.stage === 'celebrate') {
        this.eye.set(gs.avatarX, 1.7, gs.avatarZ);
        this.yaw = gs.shotYaw;
        this.pit = -0.04;
        if (av) {
          av.g.visible = true;
          av.pose = 'cheer';
          av.poseUntil = now + 1500;
          this.animateAvatar(av, dt, tSec, 0, now);
        }

        if (gs.stageTime > 0.65) {
          const retU = clamp((gs.stageTime - 0.65) / 0.5, 0, 1);
          this.camera.position.lerp(this.eye, Math.min(1, dt * (8 + retU * 14)));
          this.camera.lookAt(
            this.eye.x + Math.sin(this.yaw) * 4,
            this.eye.y - 0.16,
            this.eye.z + Math.cos(this.yaw) * 4
          );
          if (av && retU > 0.78) {
            av.g.visible = false;
          }
        }

        if (gs.stageTime >= 1.15) {
          if (av) {
            av.pose = 'none';
            av.poseUntil = 0;
            av.g.visible = this.photoMode;
          }
          this.goalShot = null;
          this.updateCamera();
          this.emitHud();
        }
      }
    } else if (this.phase === 'play' && this.mode === 'e') {
      const fw = -this.jy + kf;
      const st = this.jx + ks;
      const isFrozen = this.frozenByAdmin && !this.isAdmin;
      const divingNow = this.gkDiveTimer > 0 && !isFrozen;
      if (isFrozen && (fw || st)) {
        if (now - this.lastFrozenToast > 3000) {
          this.lastFrozenToast = now;
          this.callbacks.onToast('O apresentador pausou os visitantes para explicação.');
        }
      } else if (fw || st || kv || jumpingNow || divingNow) {
        if (!this.photoMode && this.reactionCamUntil > 0 && (fw || st)) {
          this.reactionCamUntil = 0;
          if (this.localAvatar) {
            this.localAvatar.pose = 'none';
            this.localAvatar.poseUntil = 0;
          }
          this.emitHud();
        }
        if (this.isSitting && (fw || st || divingNow)) {
          this.standUp();
        }
        const sp = 7.5 * (this.isAdmin ? this.adminSpeed : 1);
        const moveBaseYaw = this.photoMode ? this.photoYaw : this.yaw;
        let dx = (Math.sin(moveBaseYaw) * fw - Math.cos(moveBaseYaw) * st) * sp * dt;
        let dz = (Math.cos(moveBaseYaw) * fw + Math.sin(moveBaseYaw) * st) * sp * dt;
        if (divingNow) {
          dx += this.gkDiveVx * dt;
          dz += this.gkDiveVz * dt;
          const diveDecay = Math.pow(0.06, dt);
          this.gkDiveVx *= diveDecay;
          this.gkDiveVz *= diveDecay;
          this.gkDiveTimer = Math.max(0, this.gkDiveTimer - dt);
        }
        this.eye.x += dx;
        this.eye.z += dz;
        if (this.photoMode && (Math.abs(dx) > 1e-4 || Math.abs(dz) > 1e-4)) {
          const targetYaw = Math.atan2(dx, dz);
          this.yaw += wrapAngle(targetYaw - this.yaw) * Math.min(1, dt * 11);
        }
        if (this.isAdmin && this.adminFly && kv) {
          this.eye.y = clamp(this.eye.y + kv * 9 * dt, 1.5, 42);
        }
        this.updateCamera();
      } else if (this.isThirdPersonCamActive()) {
        this.updateCamera();
      } else if (this.reactionCamUntil > 0 && now >= this.reactionCamUntil) {
        this.reactionCamUntil = 0;
        this.updateCamera();
        this.emitHud();
      }
    } else if (this.phase === 'play' && this.mode === 'o' && (kf || ks)) {
      this.tg.x += (-Math.sin(this.th) * kf + Math.cos(this.th) * ks) * this.d * 0.6 * dt;
      this.tg.z += (-Math.cos(this.th) * kf - Math.sin(this.th) * ks) * this.d * 0.6 * dt;
      this.updateCamera();
    }

    // Track local speed for local avatar animation
    const moved = Math.hypot(this.eye.x - this.prevEyeX, this.eye.z - this.prevEyeZ);
    this.prevEyeX = this.eye.x;
    this.prevEyeZ = this.eye.z;
    const instantSpeed = dt > 0 ? moved / dt : 0;
    this.localSpeed += (instantSpeed - this.localSpeed) * Math.min(1, dt * 12);

    // Camera Tween (Tour or Showcase Space)
    if (this.tourTween) {
      this.tourTween.t = Math.min(1, this.tourTween.t + dt / (this.phase === 'tour' ? 1.25 : 1.15));
      const u = this.tourTween.t;
      const e = u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2;
      const f = this.tourTween.f;
      const o = this.tourTween.to;
      const lerp = (a: number, b: number) => a + (b - a) * e;
      this.tg.set(lerp(f.x, o.x), lerp(f.y, o.y), lerp(f.z, o.z));
      this.d = lerp(f.d, o.d);
      this.th = lerp(f.th, o.th);
      this.ph = lerp(f.ph, o.ph);
      this.updateCamera();
      if (this.tourTween.t >= 1) {
        const stopIdx = this.tourTween.tourStopIndex;
        this.tourTween = null;
        if (stopIdx !== null) {
          this.callbacks.onArriveTourStop(stopIdx);
        }
      }
    }

    // Golden seeds gentle spin + proximity pickup
    const seeds = this.world.goldenSeeds;
    for (let i = 0; i < seeds.length; i++) {
      const sd = seeds[i];
      if (!sd.collected) {
        sd.mesh.rotation.y += dt * 2.2;
        sd.mesh.position.y = 1.15 + Math.sin(tSec * 3.0 + i) * 0.12;
        if (this.phase === 'play' && this.mode === 'e') {
          const dist = Math.hypot(sd.x - this.eye.x, sd.z - this.eye.z);
          if (dist < 1.45) {
            sd.collected = true;
            sd.mesh.visible = false;
            this.collectedSeedIds.add(sd.id);
            try {
              localStorage.setItem('horta_seeds', JSON.stringify([...this.collectedSeedIds]));
            } catch {
              // Ignore
            }
            this.addScore(10);
            this.sound.playSeedCollect();
            this.callbacks.onSeedCollected?.(sd.id, sd.label);
            this.emitHud();
          }
        }
      }
    }

    // Spray cans subtle animation
    for (let i = 0; i < this.world.sprayCans.length; i++) {
      const c = this.world.sprayCans[i];
      c.g.position.y = c.y + Math.sin(t * 0.0035 + i) * 0.04;
      c.g.rotation.y += dt * 0.9;
    }

    // Rain
    if (this.rainOn) {
      const posAttr = this.world.rain.geometry.attributes.position as THREE.BufferAttribute;
      const activeRainCount =
        this.effectiveQuality === 'leve' ? Math.min(450, this.world.rainCount) : this.world.rainCount;
      for (let i = 0; i < activeRainCount; i++) {
        let y = posAttr.array[i * 3 + 1] - 26 * dt;
        if (y < 0) y += 30;
        (posAttr.array as Float32Array)[i * 3 + 1] = y;
      }
      posAttr.needsUpdate = true;
    }

    // Detect if player is inside one of the 2 football courts
    let detectedCourt: 0 | 1 | null = null;
    if (this.mode === 'e' && this.phase === 'play') {
      if (this.eye.x >= -28.5 && this.eye.x <= 16.5 && this.eye.z >= -45.5 && this.eye.z <= -18.5) {
        detectedCourt = 0;
      } else if (
        this.eye.x >= -43.5 &&
        this.eye.x <= -29.5 &&
        this.eye.z >= -44.5 &&
        this.eye.z <= -20.5
      ) {
        detectedCourt = 1;
      }
    }
    const courtChanged = detectedCourt !== this.activeCourt;
    this.activeCourt = detectedCourt;

    // Balls, goals & water drops
    const ex = this.mode === 'e' && this.phase === 'play' && this.eye.y < 4.5;
    const frictionRate = this.ballGravity === 'lua' ? 0.65 : this.ballGravity === 'turbo' ? 0.45 : 0.3;
    const ballGravityAcc = this.ballGravity === 'lua' ? 5.8 : 16.5;
    const gkDiving = this.footballPosition === 'goleiro' && this.gkDiveTimer > 0;
    const touchRadius = gkDiving ? 3.1 : this.footballPosition === 'goleiro' ? 1.55 : 0.92;
    const touchPower = gkDiving
      ? 13.5
      : this.footballPosition === 'goleiro'
        ? 11.2
        : this.footballPosition === 'atacante'
          ? 6.6
          : 5.6;
    const balls = this.world.balls;
    let closestBallDist: number | null = null;
    let closestBallIdx = -1;
    for (let ballIdx = 0; ballIdx < balls.length; ballIdx++) {
      const b = balls[ballIdx];
      const isGoalShotBall = Boolean(this.goalShot && this.goalShot.ballIdx === ballIdx);
      if (ex && !isGoalShotBall) {
        const dx = b.x - this.eye.x;
        const dz = b.z - this.eye.z;
        const dd = Math.hypot(dx, dz);
        if (dd < 3.05 && (closestBallDist === null || dd < closestBallDist)) {
          closestBallDist = dd;
          closestBallIdx = ballIdx;
        }
        if (dd < touchRadius && dd > 0.001) {
          const preSpeed = Math.hypot(b.vx, b.vz);
          const preY = b.y;
          let kickDx = dx;
          let kickDz = dz;
          if (this.footballPosition === 'goleiro') {
            [kickDx, kickDz] = this.getOutwardClearDir(ballIdx, b);
          }
          this.kickBall(
            ballIdx,
            b,
            kickDx,
            kickDz,
            touchPower,
            true,
            this.footballPosition === 'goleiro' ? (gkDiving ? 3.2 : 2.5) : 0.35,
            this.footballPosition === 'goleiro' ? 'forte' : 'fraco'
          );
          if (this.footballPosition === 'goleiro') {
            this.triggerGoalkeeperSaveEffects(ballIdx, b, preSpeed, preY, kickDx, kickDz, gkDiving);
          }
        }
      }
      b.x += b.vx * dt;
      b.z += b.vz * dt;
      if (b.y > 0.22 || b.vy !== 0) {
        b.vy -= ballGravityAcc * dt;
        b.y += b.vy * dt;
        if (b.y <= 0.22) {
          b.y = 0.22;
          if (Math.abs(b.vy) > 0.9) {
            b.vy = -b.vy * 0.52;
          } else {
            b.vy = 0;
          }
        }
      }
      const q = b.b;

      if (ex && now - this.lastGoalAt > 1200 && !isGoalShotBall) {
        let scoringTeam: FootballTeam | null = null;
        if (ballIdx === 0 && Math.abs(b.z - -32) < 2.25 && b.y < 2.45) {
          if (b.x <= -25.05) scoringTeam = 'amarelo';
          else if (b.x >= 13.05) scoringTeam = 'verde';
        } else if (ballIdx === 1 && Math.abs(b.x - -36.5) < 1.35 && b.y < 1.95) {
          if (b.z <= -42.05) scoringTeam = 'amarelo';
          else if (b.z >= -23.95) scoringTeam = 'verde';
        }
        if (scoringTeam) {
          this.triggerGoalScore(ballIdx, scoringTeam, b, false);
        }
      }

      if (!isGoalShotBall) {
        if (b.x < q[0]) {
          b.x = q[0];
          b.vx = Math.abs(b.vx) * 0.65;
        }
        if (b.x > q[1]) {
          b.x = q[1];
          b.vx = -Math.abs(b.vx) * 0.65;
        }
        if (b.z < q[2]) {
          b.z = q[2];
          b.vz = Math.abs(b.vz) * 0.65;
        }
        if (b.z > q[3]) {
          b.z = q[3];
          b.vz = -Math.abs(b.vz) * 0.65;
        }
        // Lighter horizontal air drag so chip shots (cavadinha) float over the goalkeeper
        const effectiveFriction = b.y > 0.65 ? Math.max(frictionRate, 0.72) : frictionRate;
        const friction = Math.pow(effectiveFriction, dt);
        b.vx *= friction;
        b.vz *= friction;
      }
      b.g.position.set(b.x, b.y, b.z);
      b.g.rotation.x += b.vz * dt * 4;
      b.g.rotation.z -= b.vx * dt * 4;

      if (this.ballActions[ballIdx]) {
        this.ballActions[ballIdx].x = b.x;
        this.ballActions[ballIdx].z = b.z;
      }
    }
    let nextSureGoalReady = false;
    let nextOwnGoalAimed = false;
    if (ex && closestBallIdx !== -1 && !this.goalShot && !this.photoMode) {
      const pred = this.predictSureGoal(
        closestBallIdx,
        balls[closestBallIdx],
        Math.sin(this.yaw),
        Math.cos(this.yaw)
      );
      if (pred) {
        if (pred.scoringTeam === this.footballTeam) {
          nextSureGoalReady = true;
        } else {
          nextOwnGoalAimed = true;
        }
      }
    }
    const ballNearbyChanged =
      (closestBallDist !== null) !== (this.nearbyBallDist !== null) ||
      nextSureGoalReady !== this.sureGoalReady ||
      nextOwnGoalAimed !== this.ownGoalAimed;
    this.nearbyBallDist = closestBallDist;
    this.sureGoalReady = nextSureGoalReady;
    this.ownGoalAimed = nextOwnGoalAimed;

    // Continuous center spray emission (Pointer Lock hold or Mobile Paint Hold button)
    if (
      (this.isLockedPainting || this.mobileSprayHold) &&
      this.sprayActive &&
      this.hasSpray &&
      this.phase === 'play' &&
      this.mode === 'e' &&
      !this.goalShot &&
      !this.photoMode
    ) {
      const pNow = performance.now();
      if (pNow - this.lastSprayEmitAt >= 42) {
        this.lastSprayEmitAt = pNow;
        this.trySprayAtNdc(0, 0, false, this.isLockedPainting && this.lockedSprayForceErase);
      }
    }

    // 3D Spray Wall Aim Preview Reticle (throttled ~30fps, zero GC)
    this.sprayPreviewAccum += dt;
    if (this.sprayPreviewAccum >= 0.032) {
      this.sprayPreviewAccum = 0;
      this.updateSprayPreview();
    }

    for (let i = this.drops.length - 1; i >= 0; i--) {
      const q = this.drops[i];
      q.t += dt;
      q.vy -= 9 * dt;
      q.m.position.x += q.vx * dt;
      q.m.position.y += q.vy * dt;
      q.m.position.z += q.vz * dt;
      if (q.t > 1.2 || q.m.position.y < 0.05) {
        this.world.scene.remove(q.m);
        this.drops.splice(i, 1);
      }
    }

    for (let i = this.sparks.length - 1; i >= 0; i--) {
      const s = this.sparks[i];
      s.life += dt;
      s.vy -= 12 * dt;
      s.m.position.x += s.vx * dt;
      s.m.position.y += s.vy * dt;
      s.m.position.z += s.vz * dt;
      s.m.lookAt(s.m.position.x + s.vx, s.m.position.y + s.vy, s.m.position.z + s.vz);
      const shrink = Math.max(0.05, 1 - s.life / s.maxLife);
      s.m.scale.setScalar(shrink);
      if (s.life >= s.maxLife || s.m.position.y < 0.04) {
        this.world.scene.remove(s.m);
        this.sparks.splice(i, 1);
      }
    }

    for (let i = this.saveRings.length - 1; i >= 0; i--) {
      const r = this.saveRings[i];
      r.life += dt;
      const u = Math.min(1, r.life / r.maxLife);
      const scale = 1 + u * 4.2;
      r.m.scale.setScalar(scale);
      r.m.lookAt(this.camera.position);
      r.mat.opacity = 0.9 * (1 - u);
      if (r.life >= r.maxLife) {
        this.world.scene.remove(r.m);
        r.mat.dispose();
        this.saveRings.splice(i, 1);
      }
    }

    // Remote avatars smooth damping, shortest-angle turning, limb/hand pose & speech bubble expiration
    const dampPos = 1 - Math.exp(-10 * dt);
    const dampRot = 1 - Math.exp(-10 * dt);
    this.remoteAvatars.forEach((av) => {
      const dist = Math.hypot(av.tx - av.g.position.x, av.tz - av.g.position.z);
      const speedEst = dist * 8;
      av.g.position.x += (av.tx - av.g.position.x) * dampPos;
      av.g.position.z += (av.tz - av.g.position.z) * dampPos;
      av.g.position.y += (av.ty - av.g.position.y) * dampPos;
      av.g.rotation.y += wrapAngle(av.tyaw - av.g.rotation.y) * dampRot;

      this.animateAvatar(av, dt, tSec, speedEst, now);

      const camDist = Math.hypot(
        av.g.position.x - this.camera.position.x,
        av.g.position.z - this.camera.position.z
      );
      av.nameSprite.visible =
        av.g.visible &&
        camDist < 22 &&
        !this.isLineBlockedByWall(
          this.camera.position.x,
          this.camera.position.z,
          av.g.position.x,
          av.g.position.z
        );

      if (av.emoteSprite) {
        if (now > av.emoteUntil) {
          av.g.remove(av.emoteSprite);
          const mat = av.emoteSprite.material as THREE.SpriteMaterial;
          mat.map?.dispose();
          mat.dispose();
          av.emoteSprite = null;
        } else {
          av.emoteSprite.position.y = 2.48 + Math.sin(t * 0.006) * 0.06;
        }
      }
    });

    // Local avatar animation in 3rd-person Photo Mode
    if (this.localAvatar && this.localAvatar.g.visible && this.phase === 'play' && !this.goalShot) {
      if (this.isSitting) {
        this.localAvatar.pose = 'sit';
        this.localAvatar.poseUntil = now + 400;
      }
      this.animateAvatar(this.localAvatar, dt, tSec, this.localSpeed, now);
      if (this.localAvatar.emoteSprite) {
        if (now > this.localAvatar.emoteUntil) {
          this.localAvatar.g.remove(this.localAvatar.emoteSprite);
          const mat = this.localAvatar.emoteSprite.material as THREE.SpriteMaterial;
          mat.map?.dispose();
          mat.dispose();
          this.localAvatar.emoteSprite = null;
        } else {
          this.localAvatar.emoteSprite.position.y = 2.48 + Math.sin(t * 0.006) * 0.06;
        }
      }
    }

    // Proximity actions (zero-GC plain loops)
    let best: ProximityAction | null = null;
    let bestDist = Infinity;
    if (ex) {
      for (let i = 0; i < this.actions.length; i++) {
        const a = this.actions[i];
        const dd = Math.hypot(a.x - this.eye.x, a.z - this.eye.z) / a.r;
        if (dd < 1 && dd < bestDist) {
          bestDist = dd;
          best = a;
        }
      }
      for (let i = 0; i < this.ballActions.length; i++) {
        const a = this.ballActions[i];
        const dd = Math.hypot(a.x - this.eye.x, a.z - this.eye.z) / a.r;
        if (dd < 1 && dd < bestDist) {
          bestDist = dd;
          best = a;
        }
      }
    }
    this.currentContextAction = best;

    for (let i = 0; i < this.actions.length; i++) {
      const a = this.actions[i];
      if (a.sp) {
        const dist = Math.hypot(a.x - this.eye.x, a.z - this.eye.z);
        a.sp.visible = ex && dist < 7.0;
        if (a.sp.visible) {
          a.sp.position.y = 2.72 + Math.sin(t * 0.004) * 0.09;
        }
      }
    }

    // Interactive ground rings pulse near the player
    const pads = this.world.interactPads;
    const pulse = 0.5 + 0.5 * Math.sin(tSec * 3.8);
    for (let i = 0; i < pads.length; i++) {
      const p = pads[i];
      p.mesh.visible = ex;
      if (ex) {
        const dist = Math.hypot(p.x - this.eye.x, p.z - this.eye.z);
        if (dist < 4.5) {
          p.mat.opacity = 0.65 + pulse * 0.3;
          const s = 1 + pulse * 0.06;
          p.mesh.scale.set(s, s, 1);
        } else {
          p.mat.opacity = 0.35;
          p.mesh.scale.set(1, 1, 1);
        }
      }
    }

    // Exploration stamps (POIs) & Nearby Space mini-presentation
    let stampChanged = false;
    let nextNearbySpace: string | null = null;
    if (this.mode === 'e' && this.phase === 'play') {
      let bestSpaceDist = 13.5;
      for (let i = 0; i < SHOWCASE_SPACES.length; i++) {
        const sp = SHOWCASE_SPACES[i];
        const dist = Math.hypot(sp.walkSpawn[0] - this.eye.x, sp.walkSpawn[1] - this.eye.z);
        if (dist < bestSpaceDist) {
          bestSpaceDist = dist;
          nextNearbySpace = sp.id;
        }
      }

      for (let i = 0; i < POIS.length; i++) {
        const q = POIS[i];
        if (!this.selos.includes(i) && Math.hypot(q.x - this.eye.x, q.z - this.eye.z) < q.radius) {
          this.selos.push(i);
          try {
            localStorage.setItem('horta_selos', JSON.stringify(this.selos));
          } catch {
            // Ignore
          }
          this.addScore(5);
          this.sound.playChime();
          this.callbacks.onToast(`Novo lugar descoberto: ${q.name} (${this.selos.length}/${POIS.length})`);
          stampChanged = true;
          if (this.selos.length === POIS.length) {
            this.callbacks.onCompleteAllPois();
          }
        }
      }
    }
    const spaceChanged = nextNearbySpace !== this.nearbySpaceId;
    this.nearbySpaceId = nextNearbySpace;

    // Emit local movement (~12Hz)
    this.moveEmitAccumulator += dt;
    if (this.moveEmitAccumulator >= 0.085) {
      this.moveEmitAccumulator = 0;
      this.callbacks.onLocalMove?.({
        active: this.phase === 'play' && this.mode === 'e',
        x: +this.eye.x.toFixed(2),
        y: +this.eye.y.toFixed(2),
        z: +this.eye.z.toFixed(2),
        yaw: +this.yaw.toFixed(2),
        score: this.score,
        goals: this.goals,
        stampsCount: this.selos.length,
        invisible: this.isAdmin && this.adminInvisible,
      });
    }

    const ctxSig = best ? `${best.kind}:${best.label()}` : '';
    this.hudAccumulator += dt;
    if (
      stampChanged ||
      spaceChanged ||
      courtChanged ||
      ballNearbyChanged ||
      ctxSig !== this.lastContextSignature ||
      this.hudAccumulator >= 0.45
    ) {
      this.lastContextSignature = ctxSig;
      this.hudAccumulator = 0;
      this.emitHud();
    }

    this.renderer.render(this.world.scene, this.camera);
    this.scheduleNextFrame();
  }

  private emitHud() {
    this.callbacks.onHudUpdate({
      mode: this.mode,
      phase: this.phase,
      score: this.score,
      goals: this.goals,
      stamps: [...this.selos],
      missions: [...this.missions],
      doorStates: {
        rua: this.isDoorGroupOpen('rua'),
        azul: this.isDoorGroupOpen('azul'),
        esc: this.isDoorGroupOpen('esc'),
      },
      allDoorsOpen: this.world.doors.every((d) => d.target === 1),
      contextAction: this.currentContextAction
        ? {
            kind: this.currentContextAction.kind,
            label: this.currentContextAction.label(),
          }
        : null,
      hasSpray: this.hasSpray,
      sprayActive: this.sprayActive,
      sprayMode: this.sprayMode,
      sprayColor: this.sprayColor,
      spraySize: this.spraySize,
      sprayDensity: this.sprayDensity,
      sprayContinuous: this.sprayContinuous,
      sprayCount: this.sprayStrokesData.length,
      canUndoSpray: this.localSprayUndoIds.length > 0,
      photoMode: this.photoMode,
      isReacting: this.photoMode
        ? Boolean(
            this.localAvatar &&
              Date.now() < this.localAvatar.poseUntil &&
              this.localAvatar.pose !== 'none' &&
              this.localAvatar.pose !== 'sit'
          )
        : Date.now() < this.reactionCamUntil,
      nearbySpaceId: this.nearbySpaceId,
      activeCourt: this.activeCourt,
      nearbyBallDist: this.nearbyBallDist,
      sureGoalReady: this.sureGoalReady,
      ownGoalAimed: this.ownGoalAimed,
      pointerLocked: this.pointerLocked,
      pointerLockAuto: this.pointerLockAuto,
      mouseSensitivity: this.mouseSensitivity,
      isSitting: this.isSitting,
      seedsCollected: this.collectedSeedIds.size,
      totalSeeds: GOLDEN_SEEDS.length,
      footballTeam: this.footballTeam,
      footballPosition: this.footballPosition,
      footballScores: {
        quadra: [...this.footballScores.quadra] as [number, number],
        mini: [...this.footballScores.mini] as [number, number],
      },
      isAdmin: this.isAdmin,
      adminFly: this.adminFly,
      adminNoclip: this.adminNoclip,
      adminSpeed: this.adminSpeed,
      adminSuperJump: this.adminSuperJump,
      adminInvisible: this.adminInvisible,
      frozen: this.frozenByAdmin && !this.isAdmin,
      skyPreset: this.skyPreset,
      ballGravity: this.ballGravity,
      qualityMode: this.qualityMode,
      effectiveQuality: this.effectiveQuality,
    });
  }

  private buildAvatarVisual(p: MultiplayerPlayer): {
    g: THREE.Group;
    bodyGroup: THREE.Group;
    headGroup: THREE.Group;
    armLPivot: THREE.Group;
    armRPivot: THREE.Group;
    handLPivot: THREE.Group;
    handRPivot: THREE.Group;
    thumbL: THREE.Mesh;
    thumbR: THREE.Mesh;
    legLPivot: THREE.Group;
    legRPivot: THREE.Group;
    bodyMat: THREE.MeshStandardMaterial;
    hatMat: THREE.MeshStandardMaterial;
    nameSprite: THREE.Sprite;
  } {
    const g = new THREE.Group();
    const bodyGroup = new THREE.Group();
    g.add(bodyGroup);

    const gender: AvatarGender = p.gender === 'feminino' ? 'feminino' : 'masculino';
    const bodyMat = new THREE.MeshStandardMaterial({
      color: p.color || '#e07a1f',
      roughness: 0.72,
      metalness: 0.05,
    });
    const pantsMat = new THREE.MeshStandardMaterial({
      color: gender === 'feminino' ? 0x2d3748 : 0x334155,
      roughness: 0.85,
      metalness: 0.02,
    });
    const shoeMat = new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      roughness: 0.6,
      metalness: 0.05,
    });
    const skinMat = new THREE.MeshStandardMaterial({
      color: 0xf1c9a5,
      roughness: 0.55,
      metalness: 0.02,
    });
    const hairMat = new THREE.MeshStandardMaterial({
      color: gender === 'feminino' ? 0x4a2c1d : 0x2c1e16,
      roughness: 0.75,
      metalness: 0.02,
    });
    const hatMat = new THREE.MeshStandardMaterial({
      color: p.isAdmin ? 0xd4a017 : gender === 'feminino' ? 0xd9a441 : 0x2e7d32,
      roughness: 0.65,
      metalness: 0.05,
    });

    // Pivoted Legs + Shoes (hip at y = 0.50)
    const legGeo = new THREE.CylinderGeometry(0.07, 0.065, 0.42, 10);
    const shoeGeo = new THREE.BoxGeometry(0.12, 0.08, 0.2);

    const legLPivot = new THREE.Group();
    legLPivot.position.set(-0.09, 0.5, 0);
    const legL = new THREE.Mesh(legGeo, pantsMat);
    legL.position.set(0, -0.21, 0);
    const shoeL = new THREE.Mesh(shoeGeo, shoeMat);
    shoeL.position.set(0, -0.46, 0.03);
    legLPivot.add(legL, shoeL);

    const legRPivot = new THREE.Group();
    legRPivot.position.set(0.09, 0.5, 0);
    const legR = new THREE.Mesh(legGeo, pantsMat);
    legR.position.set(0, -0.21, 0);
    const shoeR = new THREE.Mesh(shoeGeo, shoeMat);
    shoeR.position.set(0, -0.46, 0.03);
    legRPivot.add(legR, shoeR);

    // Torso
    const torso = new THREE.Mesh(
      gender === 'feminino'
        ? new THREE.CylinderGeometry(0.18, 0.21, 0.56, 12)
        : new THREE.CylinderGeometry(0.23, 0.22, 0.58, 12),
      bodyMat
    );
    torso.position.y = 0.78;
    torso.castShadow = true;

    // Pivoted Arms + Articulated Hands & Thumbs (shoulder at y = 1.00)
    const armGeo = new THREE.CylinderGeometry(0.054, 0.048, 0.36, 8);
    const handGeo = new THREE.BoxGeometry(0.075, 0.09, 0.055);
    const thumbGeo = new THREE.CylinderGeometry(0.018, 0.02, 0.07, 6);
    const shoulderX = gender === 'feminino' ? 0.235 : 0.275;

    const armLPivot = new THREE.Group();
    armLPivot.position.set(-shoulderX, 1.0, 0);
    armLPivot.rotation.z = 0.14;
    const armL = new THREE.Mesh(armGeo, bodyMat);
    armL.position.set(0, -0.17, 0);
    const handLPivot = new THREE.Group();
    handLPivot.position.set(0, -0.37, 0);
    const handMeshL = new THREE.Mesh(handGeo, skinMat);
    const thumbL = new THREE.Mesh(thumbGeo, skinMat);
    thumbL.position.set(0.04, 0.025, 0.025);
    thumbL.rotation.z = -0.55;
    handLPivot.add(handMeshL, thumbL);
    armLPivot.add(armL, handLPivot);

    const armRPivot = new THREE.Group();
    armRPivot.position.set(shoulderX, 1.0, 0);
    armRPivot.rotation.z = -0.14;
    const armR = new THREE.Mesh(armGeo, bodyMat);
    armR.position.set(0, -0.17, 0);
    const handRPivot = new THREE.Group();
    handRPivot.position.set(0, -0.37, 0);
    const handMeshR = new THREE.Mesh(handGeo, skinMat);
    const thumbR = new THREE.Mesh(thumbGeo, skinMat);
    thumbR.position.set(-0.04, 0.025, 0.025);
    thumbR.rotation.z = 0.55;
    handRPivot.add(handMeshR, thumbR);
    armRPivot.add(armR, handRPivot);

    // Head Group (neck at y = 1.28)
    const headGroup = new THREE.Group();
    headGroup.position.set(0, 1.28, 0);

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.2, 14, 12), skinMat);
    head.castShadow = true;

    const eyeGeo = new THREE.SphereGeometry(0.024, 6, 6);
    const eyeMat = new THREE.MeshStandardMaterial({ color: 0x1a202c, roughness: 0.3 });
    const eyeL = new THREE.Mesh(eyeGeo, eyeMat);
    eyeL.position.set(-0.065, 0.02, 0.18);
    const eyeR = new THREE.Mesh(eyeGeo, eyeMat);
    eyeR.position.set(0.065, 0.02, 0.18);
    headGroup.add(head, eyeL, eyeR);

    if (gender === 'feminino') {
      const skirt = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.31, 0.3, 14), bodyMat);
      skirt.position.y = 0.47;
      skirt.castShadow = true;
      bodyGroup.add(skirt);

      const hairTop = new THREE.Mesh(
        new THREE.SphereGeometry(0.215, 14, 12, 0, Math.PI * 2, 0, Math.PI * 0.62),
        hairMat
      );
      hairTop.position.set(0, 0.03, -0.01);
      hairTop.rotation.x = -0.2;

      const ponytail = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.035, 0.34, 10), hairMat);
      ponytail.position.set(0, -0.1, -0.22);
      ponytail.rotation.x = 0.35;

      const hatBrim = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.34, 0.03, 14), hatMat);
      hatBrim.position.y = 0.18;
      const hatCrown = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.19, 0.1, 14), hatMat);
      hatCrown.position.y = 0.23;

      headGroup.add(hairTop, ponytail, hatBrim, hatCrown);
    } else {
      const hairCap = new THREE.Mesh(
        new THREE.SphereGeometry(0.205, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.55),
        hairMat
      );
      hairCap.position.set(0, 0.02, -0.02);
      hairCap.rotation.x = -0.15;

      const capCrown = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.2, 0.11, 12), hatMat);
      capCrown.position.y = 0.2;
      const capVisor = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.03, 0.16), hatMat);
      capVisor.position.set(0, 0.15, 0.16);

      headGroup.add(hairCap, capCrown, capVisor);
    }

    bodyGroup.add(legLPivot, legRPivot, torso, armLPivot, armRPivot, headGroup);

    const displayName = p.isAdmin ? `[ADM] ${p.name}` : p.name;
    const nameSprite = createNameLabelSprite(displayName, Boolean(p.isAdmin));
    nameSprite.position.y = 1.92;
    g.add(nameSprite);

    return {
      g,
      bodyGroup,
      headGroup,
      armLPivot,
      armRPivot,
      handLPivot,
      handRPivot,
      thumbL,
      thumbR,
      legLPivot,
      legRPivot,
      bodyMat,
      hatMat,
      nameSprite,
    };
  }

  // ---- Remote Multiplayer Sync API ----
  public syncRemotePlayer(p: MultiplayerPlayer) {
    const targetGender: AvatarGender = p.gender === 'feminino' ? 'feminino' : 'masculino';
    const targetAdmin = Boolean(p.isAdmin);
    let av = this.remoteAvatars.get(p.id);
    if (!p.active || p.invisible) {
      if (av) av.g.visible = false;
      return;
    }

    if (av && av.gender !== targetGender) {
      this.removeRemotePlayer(p.id);
      av = undefined;
    }

    if (!av) {
      const built = this.buildAvatarVisual(p);
      built.g.position.set(p.x, clamp(p.y - 1.7, 0, 60), p.z);
      built.g.rotation.y = p.yaw;
      this.world.scene.add(built.g);

      av = {
        id: p.id,
        ...built,
        emoteSprite: null,
        emoteUntil: 0,
        pose: p.pose || 'none',
        poseUntil: p.poseAt ? p.poseAt + 2600 : 0,
        walkPhase: 0,
        animSpeed: 0,
        prevYaw: p.yaw,
        turnVel: 0,
        tx: p.x,
        ty: clamp(p.y - 1.7, 0, 60),
        tz: p.z,
        tyaw: p.yaw,
        name: p.name,
        color: p.color,
        gender: targetGender,
        isAdmin: targetAdmin,
      };
      this.remoteAvatars.set(p.id, av);
    }

    av.g.visible = true;
    av.tx = p.x;
    av.ty = clamp(p.y - 1.7, 0, 60);
    av.tz = p.z;
    av.tyaw = p.yaw;
    if (p.pose === 'sit' || p.y < 1.38) {
      av.pose = 'sit';
      av.poseUntil = Date.now() + 500;
    }

    if (av.color !== p.color) {
      av.color = p.color;
      av.bodyMat.color.set(p.color);
    }
    if (av.name !== p.name || av.isAdmin !== targetAdmin) {
      av.name = p.name;
      av.isAdmin = targetAdmin;
      av.hatMat.color.set(targetAdmin ? 0xd4a017 : targetGender === 'feminino' ? 0xd9a441 : 0x2e7d32);
      av.g.remove(av.nameSprite);
      const oldMat = av.nameSprite.material as THREE.SpriteMaterial;
      oldMat.map?.dispose();
      oldMat.dispose();
      const displayName = targetAdmin ? `[ADM] ${p.name}` : p.name;
      av.nameSprite = createNameLabelSprite(displayName, targetAdmin);
      av.nameSprite.position.y = 1.92;
      av.g.add(av.nameSprite);
    }
  }

  public removeRemotePlayer(id: string) {
    const av = this.remoteAvatars.get(id);
    if (!av) return;
    this.world.scene.remove(av.g);
    av.g.traverse((obj) => {
      const m = obj as THREE.Mesh | THREE.Sprite;
      if ((m as THREE.Mesh).geometry) (m as THREE.Mesh).geometry.dispose();
      const mat = (m as THREE.Mesh).material;
      if (mat && !Array.isArray(mat)) {
        const sm = mat as THREE.SpriteMaterial;
        sm.map?.dispose();
        mat.dispose();
      }
    });
    this.remoteAvatars.delete(id);
  }

  public showRemotePose(id: string, pose: AvatarPose, _bubble: string) {
    const av = this.remoteAvatars.get(id);
    if (!av) return;
    av.pose = pose;
    av.poseUntil = pose === 'none' ? 0 : Date.now() + 2600;
    if (av.emoteSprite) {
      av.g.remove(av.emoteSprite);
      const oldMat = av.emoteSprite.material as THREE.SpriteMaterial;
      oldMat.map?.dispose();
      oldMat.dispose();
      av.emoteSprite = null;
      av.emoteUntil = 0;
    }
  }

  public syncDoorsFromServer(doors: Record<DoorGroup, boolean>) {
    (['rua', 'azul', 'esc'] as DoorGroup[]).forEach((grp) => {
      const target = doors[grp] ? 1 : 0;
      this.world.doors.forEach((d) => {
        if (d.grp === grp) d.target = target;
      });
    });
    this.emitHud();
  }

  public syncBallFromServer(ballIndex: number, x: number, z: number, vx: number, vz: number) {
    if (this.goalShot && this.goalShot.ballIdx === ballIndex) return;
    const b = this.world.balls[ballIndex];
    if (!b) return;
    b.x = x;
    b.z = z;
    b.vx = vx;
    b.vz = vz;
  }

  public resetBalls() {
    const b0 = this.world.balls[0];
    if (b0) {
      b0.x = -6;
      b0.y = 0.22;
      b0.z = -32;
      b0.vx = 0;
      b0.vy = 0;
      b0.vz = 0;
    }
    const b1 = this.world.balls[1];
    if (b1) {
      b1.x = -36.5;
      b1.y = 0.22;
      b1.z = -33;
      b1.vx = 0;
      b1.vy = 0;
      b1.vz = 0;
    }
  }

  public syncFootballScores(scores: FootballScores) {
    this.footballScores = {
      quadra: [...scores.quadra] as [number, number],
      mini: [...scores.mini] as [number, number],
    };
    this.emitHud();
  }

  public chooseFootballPosition(courtIndex: 0 | 1, team: FootballTeam, position: FootballPosition) {
    this.footballTeam = team;
    this.footballPosition = position;
    this.photoMode = false;
    this.mode = 'e';
    this.tourTween = null;

    if (courtIndex === 0) {
      const xByPos: Record<FootballPosition, number> =
        team === 'verde'
          ? { goleiro: -23.7, zagueiro: -18.2, meia: -10.8, atacante: -3.2 }
          : { goleiro: 11.7, zagueiro: 6.2, meia: -1.2, atacante: -8.8 };
      this.eye.set(xByPos[position], 1.7, -32);
      this.yaw = team === 'verde' ? Math.PI / 2 : -Math.PI / 2;
    } else {
      const zByPos: Record<FootballPosition, number> =
        team === 'verde'
          ? { goleiro: -40.8, zagueiro: -38.0, meia: -35.0, atacante: -32.2 }
          : { goleiro: -25.2, zagueiro: -28.0, meia: -31.0, atacante: -33.8 };
      this.eye.set(-36.5, 1.7, zByPos[position]);
      this.yaw = team === 'verde' ? 0 : Math.PI;
    }
    this.pit = -0.05;
    this.sound.playWhistle();
    this.callbacks.onRequestFootballPosition?.(team, position);
    this.callbacks.onToast(
      `Time ${team === 'verde' ? 'Verde' : 'Amarelo'} · Posição: ${position.charAt(0).toUpperCase() + position.slice(1)}`
    );
    this.updateCamera();
    this.emitHud();
  }

  // ---- Spray & Local Avatar Helpers ----
  private pickupSprayCan(can: SprayCanData) {
    const firstTime = !this.hasSpray;
    this.hasSpray = true;
    // Do NOT auto-activate spray on pickup so player never paints unintended objects
    this.sprayColor = can.color;
    this.sound.playChime();
    if (firstTime) {
      this.addScore(5);
      this.callbacks.onToast(
        `Spray pego na ${can.roomName}! Clique no botão "Spray" para escolher cor, pincel ou borracha.`
      );
    } else {
      this.callbacks.onToast(`Cor do spray selecionada na ${can.roomName}.`);
    }
    this.emitHud();
  }

  private beginLocalSprayBatch() {
    this.localSprayBatchSeq += 1;
    this.activeSprayBatchId = this.localSprayBatchSeq;
    this.lastSprayPoint = null;
  }

  private notifySprayMiss() {
    const now = performance.now();
    if (now - this.lastSprayFailToastAt < 1800) return;
    this.lastSprayFailToastAt = now;
    this.callbacks.onToast('Mire mais perto de um muro ou parede vertical para pintar.');
  }

  private updateSprayPreview() {
    if (
      !this.sprayActive ||
      !this.hasSpray ||
      this.mode !== 'e' ||
      this.phase !== 'play' ||
      this.photoMode ||
      this.goalShot
    ) {
      this.sprayPreviewGroup.visible = false;
      return;
    }

    const useCenter = this.pointerLocked || !this.hasHoverNdc;
    TEMP_NDC.set(useCenter ? 0 : this.hoverNdcX, useCenter ? 0 : this.hoverNdcY);
    this.raycaster.setFromCamera(TEMP_NDC, this.camera);
    const hit = this.raycaster.intersectObjects(this.world.paintables, false)[0];
    if (!hit || !hit.face || hit.point.distanceTo(this.eye) > 9.5) {
      this.sprayPreviewGroup.visible = false;
      return;
    }

    TEMP_NORMAL_MAT.getNormalMatrix(hit.object.matrixWorld);
    TEMP_HIT_NORMAL.copy(hit.face.normal).applyMatrix3(TEMP_NORMAL_MAT).normalize();
    if (Math.abs(TEMP_HIT_NORMAL.y) > 0.48 || hit.point.y < 0.14) {
      this.sprayPreviewGroup.visible = false;
      return;
    }

    const isErase =
      this.sprayMode === 'erase' || (this.isLockedPainting && this.lockedSprayForceErase);
    const densityScale = this.sprayDensity === 1 ? 0.78 : this.sprayDensity === 3 ? 1.25 : 1.0;
    const radius = isErase
      ? Math.max(0.28, this.spraySize * 2.0)
      : clamp(this.spraySize * densityScale, 0.09, 0.65);

    this.sprayPreviewGroup.position.set(
      hit.point.x + TEMP_HIT_NORMAL.x * 0.042,
      hit.point.y + TEMP_HIT_NORMAL.y * 0.042,
      hit.point.z + TEMP_HIT_NORMAL.z * 0.042
    );
    TEMP_QUAT.setFromUnitVectors(SPRAY_NORMAL_REF, TEMP_HIT_NORMAL);
    this.sprayPreviewGroup.quaternion.copy(TEMP_QUAT);
    this.sprayPreviewGroup.scale.set(radius, radius, 1);

    if (isErase) {
      this.sprayPreviewOuterMat.color.set('#f59e0b');
      this.sprayPreviewInnerMat.color.set('#fef3c7');
      this.sprayPreviewInnerMat.opacity = 0.25;
    } else {
      this.sprayPreviewOuterMat.color.set(this.sprayColor === '#ffffff' ? '#1f2e18' : '#ffffff');
      this.sprayPreviewInnerMat.color.set(this.sprayColor);
      this.sprayPreviewInnerMat.opacity = 0.36;
    }
    this.sprayPreviewGroup.visible = true;
  }

  private trySprayAt(clientX: number, clientY: number, isInitial = false): boolean {
    const r = this.renderer.domElement.getBoundingClientRect();
    if (r.width <= 0 || r.height <= 0) return false;
    return this.trySprayAtNdc(
      ((clientX - r.left) / r.width) * 2 - 1,
      -(((clientY - r.top) / r.height) * 2 - 1),
      isInitial,
      false
    );
  }

  private trySprayAtNdc(
    ndcX: number,
    ndcY: number,
    isInitial = false,
    forceErase = false
  ): boolean {
    TEMP_NDC.set(ndcX, ndcY);
    this.raycaster.setFromCamera(TEMP_NDC, this.camera);
    const hit = this.raycaster.intersectObjects(this.world.paintables, false)[0];
    if (!hit || !hit.face) return false;

    const distToPlayer = hit.point.distanceTo(this.eye);
    if (distToPlayer > 9.5) return false;

    TEMP_NORMAL_MAT.getNormalMatrix(hit.object.matrixWorld);
    TEMP_HIT_NORMAL.copy(hit.face.normal).applyMatrix3(TEMP_NORMAL_MAT).normalize();

    // Only allow vertical walls/surfaces above ground level (reject floors/roofs)
    if (Math.abs(TEMP_HIT_NORMAL.y) > 0.48 || hit.point.y < 0.14) {
      return false;
    }

    const effectiveMode = forceErase ? 'erase' : this.sprayMode;
    const minSpacing =
      effectiveMode === 'erase'
        ? Math.max(0.08, this.spraySize * 0.42)
        : Math.max(0.045, this.spraySize * 0.26);

    if (!isInitial && this.lastSprayPoint && this.lastSprayPoint.distanceTo(hit.point) < minSpacing) {
      return true;
    }

    if (!this.lastSprayPoint) {
      this.lastSprayPoint = hit.point.clone();
    } else {
      this.lastSprayPoint.copy(hit.point);
    }

    const now = performance.now();
    if (effectiveMode === 'erase') {
      const radius = Math.max(0.28, this.spraySize * 2.0);
      const removed = this.eraseSprayNear(hit.point.x, hit.point.y, hit.point.z, radius);
      if (removed > 0) {
        if (now - this.lastSpraySfxAt > 120) {
          this.lastSpraySfxAt = now;
          this.sound.playSpray();
        }
        this.callbacks.onRequestSprayErase?.(
          +hit.point.x.toFixed(3),
          +hit.point.y.toFixed(3),
          +hit.point.z.toFixed(3),
          +radius.toFixed(2)
        );
        this.emitHud();
      }
      return removed > 0;
    }

    const densityScale = this.sprayDensity === 1 ? 0.78 : this.sprayDensity === 3 ? 1.25 : 1.0;
    const baseSize = clamp(this.spraySize * densityScale, 0.09, 0.65);
    const batchId = this.activeSprayBatchId ?? undefined;

    if (batchId !== undefined && this.localSprayUndoIds[this.localSprayUndoIds.length - 1] !== batchId) {
      this.localSprayUndoIds.push(batchId);
      if (this.localSprayUndoIds.length > 30) {
        this.localSprayUndoIds.shift();
      }
    }

    const emitStroke = (px: number, py: number, pz: number, sz: number) => {
      const stroke: Omit<SprayStroke, 'id'> = {
        x: +px.toFixed(3),
        y: +py.toFixed(3),
        z: +pz.toFixed(3),
        nx: +TEMP_HIT_NORMAL.x.toFixed(3),
        ny: +TEMP_HIT_NORMAL.y.toFixed(3),
        nz: +TEMP_HIT_NORMAL.z.toFixed(3),
        color: this.sprayColor,
        size: +sz.toFixed(3),
      };
      this.addSprayDecal({ ...stroke, localBatchId: batchId });
      this.callbacks.onRequestSprayPaint?.(stroke);
    };

    emitStroke(hit.point.x, hit.point.y, hit.point.z, baseSize);

    if (this.sprayDensity === 3) {
      TEMP_TANGENT.set(-TEMP_HIT_NORMAL.z, 0, TEMP_HIT_NORMAL.x).normalize();
      const spread = baseSize * 0.44;
      emitStroke(
        hit.point.x + TEMP_TANGENT.x * spread,
        hit.point.y + spread * 0.34,
        hit.point.z + TEMP_TANGENT.z * spread,
        Math.max(0.09, baseSize * 0.68)
      );
    }

    if (now - this.lastSpraySfxAt > 110) {
      this.lastSpraySfxAt = now;
      this.sound.playSpray();
    }

    this.completeMission('arte');
    this.emitHud();
    return true;
  }

  public setMobileSprayHold(active: boolean) {
    if (!active) {
      this.mobileSprayHold = false;
      this.activeSprayBatchId = null;
      this.lastSprayPoint = null;
      return;
    }
    if (!this.hasSpray || !this.sprayActive || this.mode !== 'e' || this.phase !== 'play') return;
    this.beginLocalSprayBatch();
    const ok = this.trySprayAtNdc(0, 0, true, false);
    if (!ok) {
      this.notifySprayMiss();
    }
    if (this.sprayContinuous) {
      this.mobileSprayHold = true;
      this.lastSprayEmitAt = performance.now();
    } else {
      this.activeSprayBatchId = null;
      this.lastSprayPoint = null;
    }
  }

  public undoLastSprayStroke(): boolean {
    while (this.localSprayUndoIds.length > 0) {
      const targetBatch = this.localSprayUndoIds.pop()!;
      const removedStrokes: Array<{ x: number; y: number; z: number }> = [];
      this.sprayStrokesData = this.sprayStrokesData.filter((s) => {
        if (s.localBatchId === targetBatch) {
          if (s.id) this.sprayDecalIds.delete(s.id);
          removedStrokes.push({ x: s.x, y: s.y, z: s.z });
          return false;
        }
        return true;
      });
      if (removedStrokes.length > 0) {
        this.rebuildSprayInstances();
        // Sync tiny precise erase points to server for multiplayer consistency
        const step = Math.max(1, Math.floor(removedStrokes.length / 8));
        for (let i = 0; i < removedStrokes.length; i += step) {
          const pt = removedStrokes[i];
          this.callbacks.onRequestSprayErase?.(pt.x, pt.y, pt.z, 0.14);
        }
        this.sound.playSpray();
        this.emitHud();
        return true;
      }
    }
    this.emitHud();
    return false;
  }

  private writeSprayInstanceAt(
    slot: number,
    stroke: {
      x: number;
      y: number;
      z: number;
      nx: number;
      ny: number;
      nz: number;
      color: string;
      size: number;
    }
  ) {
    TEMP_VEC3.set(stroke.nx, stroke.ny, stroke.nz).normalize();
    const offset = 0.022 + (slot % 32) * 0.001;
    TEMP_POS.set(
      stroke.x + TEMP_VEC3.x * offset,
      stroke.y + TEMP_VEC3.y * offset,
      stroke.z + TEMP_VEC3.z * offset
    );
    TEMP_QUAT.setFromUnitVectors(SPRAY_NORMAL_REF, TEMP_VEC3);
    TEMP_SCALE.set(stroke.size * 2, stroke.size * 2, 1);
    TEMP_MAT4.compose(TEMP_POS, TEMP_QUAT, TEMP_SCALE);
    this.sprayInstancedMesh.setMatrixAt(slot, TEMP_MAT4);
    TEMP_COLOR.set(stroke.color);
    this.sprayInstancedMesh.setColorAt(slot, TEMP_COLOR);
  }

  private rebuildSprayInstances() {
    for (let i = 0; i < this.sprayStrokesData.length; i++) {
      this.writeSprayInstanceAt(i, this.sprayStrokesData[i]);
    }
    this.sprayInstancedMesh.count = this.sprayStrokesData.length;
    this.sprayInstancedMesh.instanceMatrix.needsUpdate = true;
    if (this.sprayInstancedMesh.instanceColor) {
      this.sprayInstancedMesh.instanceColor.needsUpdate = true;
    }
  }

  private addSprayDecal(stroke: {
    id?: string;
    x: number;
    y: number;
    z: number;
    nx: number;
    ny: number;
    nz: number;
    color: string;
    size: number;
    localBatchId?: number;
  }) {
    if (stroke.id) {
      if (this.sprayDecalIds.has(stroke.id)) return;
      this.sprayDecalIds.add(stroke.id);
    }
    this.sprayStrokesData.push(stroke);

    if (this.sprayStrokesData.length > MAX_SPRAY_DECALS) {
      const removed = this.sprayStrokesData.shift();
      if (removed?.id) this.sprayDecalIds.delete(removed.id);
      this.rebuildSprayInstances();
    } else {
      this.writeSprayInstanceAt(this.sprayStrokesData.length - 1, stroke);
      this.sprayInstancedMesh.count = this.sprayStrokesData.length;
      this.sprayInstancedMesh.instanceMatrix.needsUpdate = true;
      if (this.sprayInstancedMesh.instanceColor) {
        this.sprayInstancedMesh.instanceColor.needsUpdate = true;
      }
    }
  }

  public eraseSprayNear(x: number, y: number, z: number, radius: number): number {
    const r2 = radius * radius;
    const before = this.sprayStrokesData.length;
    this.sprayStrokesData = this.sprayStrokesData.filter((s) => {
      const dx = s.x - x;
      const dy = s.y - y;
      const dz = s.z - z;
      const keep = dx * dx + dy * dy + dz * dz > r2;
      if (!keep && s.id) {
        this.sprayDecalIds.delete(s.id);
      }
      return keep;
    });
    const removed = before - this.sprayStrokesData.length;
    if (removed > 0) {
      this.rebuildSprayInstances();
      this.emitHud();
    }
    return removed;
  }

  public syncSprayStrokes(strokes: SprayStroke[]) {
    strokes.forEach((s) => this.addSprayDecal(s));
    this.emitHud();
  }

  public addRemoteSprayStroke(stroke: SprayStroke) {
    this.addSprayDecal(stroke);
    this.emitHud();
  }

  public clearAllSprayDecals() {
    this.sprayStrokesData = [];
    this.sprayDecalIds.clear();
    this.localSprayUndoIds = [];
    this.activeSprayBatchId = null;
    this.lastSprayPoint = null;
    this.sprayInstancedMesh.count = 0;
    this.sprayInstancedMesh.instanceMatrix.needsUpdate = true;
    this.emitHud();
  }

  public setSprayActive(active: boolean) {
    if (!this.hasSpray) return;
    this.sprayActive = active;
    if (!active) {
      this.isLockedPainting = false;
      this.mobileSprayHold = false;
      this.activeSprayBatchId = null;
      this.lastSprayPoint = null;
      this.sprayPreviewGroup.visible = false;
    }
    this.emitHud();
  }

  public setSprayMode(mode: 'paint' | 'erase') {
    this.sprayMode = mode;
    this.emitHud();
  }

  public setSprayColor(color: string) {
    this.sprayColor = color;
    this.sprayMode = 'paint';
    this.emitHud();
  }

  public setSpraySize(size: number) {
    this.spraySize = clamp(size, 0.1, 0.55);
    this.emitHud();
  }

  public setSprayDensity(density: 1 | 2 | 3) {
    this.sprayDensity = density;
    this.emitHud();
  }

  public setSprayContinuous(continuous: boolean) {
    this.sprayContinuous = continuous;
    this.emitHud();
  }

  private ensureLocalAvatar() {
    if (!this.localAvatar) {
      const built = this.buildAvatarVisual({
        id: 'local',
        name: this.localProfile.name,
        color: this.localProfile.color,
        gender: this.localProfile.gender,
        role: 'aluno',
        isAdmin: this.isAdmin,
        active: true,
        x: this.eye.x,
        y: this.eye.y,
        z: this.eye.z,
        yaw: this.yaw,
        score: this.score,
        goals: this.goals,
        stampsCount: this.selos.length,
        pose: 'none',
        poseAt: 0,
        emote: '',
        emoteAt: 0,
      });
      built.g.rotation.y = this.yaw;
      this.world.scene.add(built.g);
      this.localAvatar = {
        id: 'local',
        ...built,
        emoteSprite: null,
        emoteUntil: 0,
        pose: 'none',
        poseUntil: 0,
        walkPhase: 0,
        animSpeed: 0,
        prevYaw: this.yaw,
        turnVel: 0,
        tx: this.eye.x,
        ty: 0,
        tz: this.eye.z,
        tyaw: this.yaw,
        name: this.localProfile.name,
        color: this.localProfile.color,
        gender: this.localProfile.gender,
        isAdmin: this.isAdmin,
      };
    }
  }

  private syncLocalAvatarAt(x: number, z: number, yaw: number) {
    this.ensureLocalAvatar();
    if (!this.localAvatar) return;
    this.localAvatar.g.visible = true;
    this.localAvatar.g.position.set(x, 0, z);
    this.localAvatar.g.rotation.y = yaw;
  }

  private syncLocalAvatarPose() {
    this.ensureLocalAvatar();
    if (!this.localAvatar) return;
    this.localAvatar.g.visible = true;
    this.localAvatar.g.position.set(this.eye.x, Math.max(0, this.eye.y - 1.7), this.eye.z);
    this.localAvatar.g.rotation.y += wrapAngle(this.yaw - this.localAvatar.g.rotation.y) * 0.25;
  }

  public setLocalProfile(profile: { name: string; color: string; gender: AvatarGender }) {
    const clean = {
      name: cleanName(profile.name) || 'Visitante',
      color: profile.color,
      gender: profile.gender,
    };
    const genderChanged = this.localProfile.gender !== clean.gender;
    this.localProfile = clean;
    if (this.localAvatar) {
      if (genderChanged) {
        this.world.scene.remove(this.localAvatar.g);
        this.localAvatar = null;
        if (this.photoMode) this.syncLocalAvatarPose();
      } else {
        this.localAvatar.bodyMat.color.set(clean.color);
        if (this.localAvatar.name !== clean.name) {
          this.localAvatar.name = clean.name;
          this.localAvatar.g.remove(this.localAvatar.nameSprite);
          const oldMat = this.localAvatar.nameSprite.material as THREE.SpriteMaterial;
          oldMat.map?.dispose();
          oldMat.dispose();
          const displayName = this.isAdmin ? `[ADM] ${clean.name}` : clean.name;
          this.localAvatar.nameSprite = createNameLabelSprite(displayName, this.isAdmin);
          this.localAvatar.nameSprite.position.y = 1.92;
          this.localAvatar.g.add(this.localAvatar.nameSprite);
        }
      }
    }
  }

  public showLocalPose(pose: AvatarPose, _bubble: string, previewCam = true) {
    this.ensureLocalAvatar();
    if (!this.localAvatar) return;
    const now = Date.now();
    this.localAvatar.pose = pose;
    this.localAvatar.poseUntil = pose === 'none' ? 0 : now + 2600;
    if (this.localAvatar.emoteSprite) {
      this.localAvatar.g.remove(this.localAvatar.emoteSprite);
      const oldMat = this.localAvatar.emoteSprite.material as THREE.SpriteMaterial;
      oldMat.map?.dispose();
      oldMat.dispose();
      this.localAvatar.emoteSprite = null;
      this.localAvatar.emoteUntil = 0;
    }
    if (previewCam && !this.photoMode && this.mode === 'e' && pose !== 'none') {
      this.reactionCamUntil = now + 2600;
      this.photoYaw = this.yaw + 0.34;
      this.photoPit = 0.2;
      this.photoDist = 3.1;
      this.syncLocalAvatarPose();
      this.updateCamera();
    }
    this.emitHud();
  }

  public cancelReaction() {
    this.reactionCamUntil = 0;
    if (this.localAvatar && this.localAvatar.pose !== 'sit') {
      this.localAvatar.pose = 'none';
      this.localAvatar.poseUntil = 0;
    }
    this.updateCamera();
    this.emitHud();
  }

  public setPhotoMode(enabled: boolean) {
    if (enabled && this.mode !== 'e') {
      this.setMode('e', false);
    }
    this.photoMode = enabled;
    this.reactionCamUntil = 0;
    if (enabled) {
      this.exitPointerLock();
      this.sprayActive = false;
      this.sprayPreviewGroup.visible = false;
      this.photoYaw = this.yaw + 0.36;
      this.photoPit = 0.22;
      this.photoDist = 4.2;
      this.syncLocalAvatarPose();
    }
    this.updateCamera();
    this.emitHud();
  }

  public flipPhotoAngle() {
    if (!this.photoMode) return;
    this.photoYaw += Math.PI;
    this.updateCamera();
  }

  public capturePhoto(): string | null {
    try {
      this.sound.playShutter();
      this.renderer.render(this.world.scene, this.camera);
      const src = this.renderer.domElement;
      const out = document.createElement('canvas');
      out.width = src.width;
      out.height = src.height;
      const ctx = out.getContext('2d');
      if (!ctx) return src.toDataURL('image/png');
      ctx.drawImage(src, 0, 0);

      const pad = Math.max(12, Math.round(out.width * 0.015));
      const fontSize = Math.max(14, Math.round(out.width * 0.014));
      ctx.font = `600 ${fontSize}px "Plus Jakarta Sans", Arial, sans-serif`;
      const label = `Horta Escolar 3D · ${new Date().toLocaleDateString('pt-BR')}`;
      const metrics = ctx.measureText(label);
      const boxW = metrics.width + 20;
      const boxH = fontSize + 14;
      ctx.fillStyle = 'rgba(24, 34, 21, 0.72)';
      ctx.fillRect(out.width - boxW - pad, out.height - boxH - pad, boxW, boxH);
      ctx.fillStyle = '#f5faef';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, out.width - boxW - pad + 10, out.height - boxH / 2 - pad);

      return out.toDataURL('image/png');
    } catch {
      return null;
    }
  }

  // ---- Admin God-Mode Engine Controls ----
  public setAdminGranted(granted: boolean) {
    this.isAdmin = granted;
    if (granted) {
      this.sound.playAdminUnlock();
    }
    if (this.localAvatar) {
      this.world.scene.remove(this.localAvatar.g);
      this.localAvatar = null;
      if (this.photoMode) this.syncLocalAvatarPose();
    }
    this.emitHud();
  }

  public setAdminFly(enabled: boolean) {
    if (!this.isAdmin) return;
    this.adminFly = enabled;
    if (!enabled) {
      this.eye.y = 1.7;
      this.verticalMove = 0;
    } else if (this.eye.y < 3) {
      this.eye.y = 3.2;
    }
    this.updateCamera();
    this.emitHud();
  }

  public setAdminNoclip(enabled: boolean) {
    if (!this.isAdmin) return;
    this.adminNoclip = enabled;
    this.emitHud();
  }

  public setAdminSpeed(mult: number) {
    if (!this.isAdmin) return;
    this.adminSpeed = clamp(mult, 1, 5);
    this.emitHud();
  }

  public setAdminSuperJump(enabled: boolean) {
    if (!this.isAdmin) return;
    this.adminSuperJump = enabled;
    this.emitHud();
  }

  public setAdminInvisible(enabled: boolean) {
    if (!this.isAdmin) return;
    this.adminInvisible = enabled;
    this.emitHud();
  }

  public summonBall(idx: 0 | 1) {
    if (!this.isAdmin) return;
    const b = this.world.balls[idx];
    if (!b) return;
    const q = b.b;
    const tx = clamp(this.eye.x + Math.sin(this.yaw) * 1.6, q[0] + 0.4, q[1] - 0.4);
    const tz = clamp(this.eye.z + Math.cos(this.yaw) * 1.6, q[2] + 0.4, q[3] - 0.4);
    b.x = tx;
    b.y = 0.45;
    b.z = tz;
    b.vx = 0;
    b.vy = 1.6;
    b.vz = 0;
    this.sound.playWhistle();
    this.callbacks.onRequestBallKick?.(idx, b.x, b.z, 0, 0);
    this.callbacks.onToast(
      `Bola ${idx === 0 ? 'da Quadra Coberta' : 'do Mini Campo'} trazida ao campo.`
    );
  }

  public launchFireworks(x?: number, z?: number, silent = false) {
    const fx = x ?? this.eye.x;
    const fz = z ?? this.eye.z;
    for (let burst = 0; burst < 3; burst++) {
      const ox = fx + (Math.random() - 0.5) * 4.5;
      const oz = fz + (Math.random() - 0.5) * 4.5;
      const oy = 2.6 + Math.random() * 2.4;
      this.spawnSparks(ox, oy, oz, 26, 0, 0);
    }
    this.sound.playChime();
    if (!silent) {
      this.callbacks.onToast('Show de fogos disparado na escola!');
    }
  }

  public grantLocalSpray(fromAdmin = false) {
    this.hasSpray = true;
    this.sound.playChime();
    if (fromAdmin) {
      this.callbacks.onToast('O apresentador liberou o Spray de pintura para você!');
    }
    this.emitHud();
  }

  public resetGoldenSeeds(fromAdmin = false) {
    this.collectedSeedIds.clear();
    try {
      localStorage.removeItem('horta_seeds');
    } catch {
      // Ignore
    }
    this.world.goldenSeeds.forEach((sd) => {
      sd.collected = false;
      sd.mesh.visible = true;
    });
    if (fromAdmin) {
      this.sound.playChime();
      this.callbacks.onToast('Todas as Sementes Douradas foram reativadas no mapa!');
    }
    this.emitHud();
  }

  public runAdminTest(testId: AdminTestId) {
    if (!this.isAdmin) return;
    const now = Date.now();
    const ball0 = this.world.balls[0];

    switch (testId) {
      case 'goal_supremo_3d': {
        this.footballTeam = 'amarelo';
        this.footballPosition = 'atacante';
        this.photoMode = false;
        this.isSitting = false;
        this.mode = 'e';
        this.phase = 'play';
        this.lastGoalAt = 0;
        this.goalShot = null;
        this.eye.set(-18.6, 1.7, -32.0);
        this.yaw = -Math.PI / 2;
        this.pit = -0.05;
        if (ball0) {
          ball0.x = -19.5;
          ball0.y = 0.22;
          ball0.z = -32.0;
          ball0.vx = 0;
          ball0.vy = 0;
          ball0.vz = 0;
          ball0.g.position.set(ball0.x, ball0.y, ball0.z);
          this.updateCamera();
          this.kickBallAction(0, ball0);
        }
        break;
      }
      case 'setup_sure_goal_zone': {
        this.footballTeam = 'amarelo';
        this.footballPosition = 'atacante';
        this.photoMode = false;
        this.isSitting = false;
        this.mode = 'e';
        this.phase = 'play';
        this.goalShot = null;
        this.eye.set(-18.6, 1.7, -32.0);
        this.yaw = -Math.PI / 2;
        this.pit = -0.06;
        if (ball0) {
          ball0.x = -19.55;
          ball0.y = 0.22;
          ball0.z = -32.0;
          ball0.vx = 0;
          ball0.vy = 0;
          ball0.vz = 0;
        }
        this.updateCamera();
        this.callbacks.onToast('Posição exata do Chute Indefensável pronta! Aperte Chutar.');
        this.emitHud();
        break;
      }
      case 'goal_overlay_supremo':
      case 'goal_overlay_normal':
      case 'goal_overlay_equipe':
      case 'goal_overlay_contra': {
        const typeMap: Record<
          'goal_overlay_supremo' | 'goal_overlay_normal' | 'goal_overlay_equipe' | 'goal_overlay_contra',
          GoalCelebrationType
        > = {
          goal_overlay_supremo: 'supremo',
          goal_overlay_normal: 'normal',
          goal_overlay_equipe: 'equipe',
          goal_overlay_contra: 'contra',
        };
        const gType = typeMap[testId];
        if (gType === 'contra') {
          this.sound.playOwnGoal();
        } else if (gType === 'equipe') {
          this.sound.playTeamGoal();
        } else {
          this.sound.playGoalFanfare();
        }
        this.spawnSparks(this.eye.x, 1.4, this.eye.z, gType === 'supremo' ? 70 : 38, 0, 0);
        this.callbacks.onGoalCelebration?.({
          team: this.footballTeam,
          courtKey: 'quadra',
          scorerName: this.localProfile.name || 'Administrador',
          type: gType,
        });
        break;
      }
      case 'save_milagre':
      case 'save_defesaca': {
        const isMiracle = testId === 'save_milagre';
        const saveType: SaveCelebrationType = isMiracle ? 'milagre' : 'defesaca';
        this.sound.playGoalkeeperSave(isMiracle);
        this.spawnSparks(this.eye.x, 1.2, this.eye.z, isMiracle ? 46 : 26, Math.sin(this.yaw), Math.cos(this.yaw));
        this.spawnSaveShockwave(this.eye.x, 1.1, this.eye.z, isMiracle ? 0x38bdf8 : 0x7dd3fc, isMiracle ? 4.8 : 3.6);
        if (isMiracle) {
          this.spawnSaveShockwave(this.eye.x, 1.1, this.eye.z, 0xfde047, 5.4);
        }
        if (this.mode === 'e' && !this.photoMode) {
          this.ensureLocalAvatar();
          if (this.localAvatar) {
            this.localAvatar.pose = 'save';
            this.localAvatar.poseUntil = now + 1350;
            this.reactionCamUntil = now + 1250;
            this.photoYaw = this.yaw + 0.42;
            this.photoPit = 0.18;
            this.photoDist = 3.2;
            this.syncLocalAvatarPose();
            this.updateCamera();
          }
        }
        this.callbacks.onSaveCelebration?.({
          team: this.footballTeam,
          courtKey: 'quadra',
          keeperName: this.localProfile.name || 'Goleiro ADM',
          type: saveType,
        });
        break;
      }
      case 'setup_gk_save_live': {
        this.footballTeam = 'verde';
        this.footballPosition = 'goleiro';
        this.photoMode = false;
        this.isSitting = false;
        this.mode = 'e';
        this.phase = 'play';
        this.gkLastSaveAt = 0;
        this.eye.set(-24.2, 1.7, -32.0);
        this.yaw = Math.PI / 2;
        this.pit = -0.05;
        if (ball0) {
          ball0.x = -16.8;
          ball0.y = 0.65;
          ball0.z = -31.7 + (Math.random() - 0.5) * 1.4;
          ball0.vx = -6.8;
          ball0.vy = 2.4;
          ball0.vz = 0;
        }
        this.sound.playWhistle();
        this.updateCamera();
        this.callbacks.onToast('Bola a caminho do gol! Use Q / C / R ou os botões de Defesa!');
        this.emitHud();
        break;
      }
      case 'spawn_ball_shot': {
        if (ball0) {
          ball0.x = -17.2;
          ball0.y = 0.72;
          ball0.z = -32.0 + (Math.random() - 0.5) * 1.6;
          ball0.vx = -7.6;
          ball0.vy = 2.2;
          ball0.vz = 0;
          this.sound.playKick();
          this.spawnSparks(ball0.x, ball0.y, ball0.z, 18, -1, 0);
        }
        break;
      }
      case 'pose_save':
      case 'pose_kick':
      case 'pose_cheer':
      case 'pose_jump':
      case 'pose_clap':
      case 'pose_wave':
      case 'pose_thumbsup':
      case 'pose_sit': {
        const pose = testId.replace('pose_', '') as AvatarPose;
        if (this.mode !== 'e') this.setMode('e', false);
        this.photoMode = false;
        this.showLocalPose(pose, '', true);
        break;
      }
      case 'cutscene_tour': {
        this.startTourCutscene();
        break;
      }
      case 'cutscene_gate': {
        this.startGateEntryCutscene();
        break;
      }
      case 'fx_sparks': {
        const fx = this.eye.x + Math.sin(this.yaw) * 2.2;
        const fz = this.eye.z + Math.cos(this.yaw) * 2.2;
        this.spawnSparks(fx, 1.3, fz, 55, 0, 0);
        this.sound.playChime();
        break;
      }
      case 'fx_shockwave': {
        const fx = this.eye.x + Math.sin(this.yaw) * 2.2;
        const fz = this.eye.z + Math.cos(this.yaw) * 2.2;
        this.spawnSaveShockwave(fx, 1.2, fz, 0x38bdf8, 5.2);
        this.spawnSaveShockwave(fx, 1.2, fz, 0xfde047, 4.4);
        this.sound.playGoalkeeperSave(true);
        break;
      }
      case 'fx_water': {
        const fx = this.eye.x + Math.sin(this.yaw) * 1.8;
        const fz = this.eye.z + Math.cos(this.yaw) * 1.8;
        for (let k = 0; k < 22; k++) {
          const d = new THREE.Mesh(this.dropGeo, this.dropMat);
          d.position.set(fx + (Math.random() - 0.5) * 0.8, 1.6, fz + (Math.random() - 0.5) * 0.8);
          this.world.scene.add(d);
          this.drops.push({
            m: d,
            vx: (Math.random() - 0.5) * 2.4,
            vy: 2.0 + Math.random() * 2.2,
            vz: (Math.random() - 0.5) * 2.4,
            t: 0,
          });
        }
        this.sound.playWater();
        break;
      }
      case 'fx_bell': {
        this.ringSchoolBell();
        break;
      }
      case 'fx_whistle': {
        this.sound.playWhistle();
        setTimeout(() => this.sound.playGoalFanfare(), 350);
        break;
      }
      case 'fx_all_sfx': {
        this.sound.playSchoolBell();
        setTimeout(() => this.sound.playGoalkeeperSave(true), 450);
        setTimeout(() => this.sound.playGoalFanfare(), 1000);
        break;
      }
      case 'tp_nicho_corredor': {
        this.teleportTo(-46.8, 0.4);
        this.yaw = Math.PI / 2;
        this.pit = -0.04;
        this.updateCamera();
        break;
      }
      case 'tp_fundos_salas': {
        this.teleportTo(-62.4, 0.4);
        this.yaw = -Math.PI / 2;
        this.pit = -0.04;
        this.updateCamera();
        break;
      }
      case 'tp_coordenacao': {
        this.teleportTo(-51.2, 6.4);
        this.yaw = Math.PI / 2;
        this.pit = -0.05;
        this.updateCamera();
        break;
      }
      case 'add_points_50': {
        this.addScore(50);
        this.sound.playChime();
        this.emitHud();
        this.callbacks.onToast('+50 pontos adicionados para testes!');
        break;
      }
      case 'collect_all_seeds': {
        this.world.goldenSeeds.forEach((sd) => {
          sd.collected = true;
          sd.mesh.visible = false;
          this.collectedSeedIds.add(sd.id);
        });
        this.addScore(30);
        this.sound.playChime();
        this.emitHud();
        this.callbacks.onToast('Todas as 6 sementes douradas coletadas no teste!');
        break;
      }
      case 'grant_spray': {
        this.grantLocalSpray(true);
        break;
      }
    }
  }

  public setVerticalMove(dir: -1 | 0 | 1) {
    this.verticalMove = dir;
  }

  public getCurrentPosition(): { x: number; z: number } {
    return { x: +this.eye.x.toFixed(2), z: +this.eye.z.toFixed(2) };
  }

  public applyAdminWorld(world: AdminWorldState) {
    this.skyPreset = world.skyPreset;
    this.rainOn = world.rain;
    this.world.rain.visible = world.rain;
    this.frozenByAdmin = world.frozen;
    this.ballGravity = world.ballGravity;
    this.world.updateChalkboardText(world.chalkboardText);
    this.applySkyLighting();
    this.emitHud();
  }

  private applySkyLighting() {
    const preset = SKY_PRESET_COLORS[this.skyPreset] || SKY_PRESET_COLORS.dia;
    const activeCfg =
      this.rainOn && this.skyPreset === 'dia' ? SKY_PRESET_COLORS.chuva : preset;
    this.world.dirLight.position.set(...activeCfg.sunPos);
    this.world.dirLight.color.setHex(activeCfg.dirColor);
    this.world.dirLight.intensity = activeCfg.dirIntensity;
    this.world.hemiLight.color.setHex(activeCfg.hemiSky);
    this.world.hemiLight.groundColor.setHex(activeCfg.hemiGround);
    this.world.hemiLight.intensity = activeCfg.hemiIntensity;
    const skyColor = new THREE.Color(activeCfg.bg);
    this.world.scene.background = skyColor;
    if (this.world.scene.fog instanceof THREE.FogExp2) {
      this.world.scene.fog.color.copy(skyColor);
    }
  }

  // ---- Public Camera & Layer Controls ----
  public setMode(m: NavMode, resetSpawn = false) {
    if (m === 'e' && resetSpawn && this.mode === 'o') {
      this.eye.set(14.5, 1.7, 57.5);
      this.yaw = -Math.PI / 2;
      this.pit = -0.04;
    }
    if (m === 'o') {
      this.exitPointerLock();
      this.photoMode = false;
      this.sprayPreviewGroup.visible = false;
    }
    this.mode = m;
    this.tourTween = null;
    if (document.activeElement instanceof HTMLElement && document.activeElement.tagName === 'BUTTON') {
      document.activeElement.blur();
    }
    this.handleResize();
    this.updateCamera();
    this.emitHud();
  }

  public applyCameraPreset(key: CameraPresetKey) {
    const [th, ph, d] = CAMERA_PRESETS[key];
    this.th = th;
    this.ph = ph;
    this.d = d;
    if (key === 'e') {
      this.tg.set(14.5, 1.2, 57.5);
    } else {
      this.tg.set(-15, 0, 22);
    }
    this.setMode('o');
  }

  public flyToShowcaseSpace(spaceId: string) {
    const space = SHOWCASE_SPACES.find((s) => s.id === spaceId);
    if (!space) return;
    if (this.mode !== 'o') {
      this.setMode('o');
    }
    this.tourTween = {
      t: 0,
      f: {
        x: this.tg.x,
        y: this.tg.y,
        z: this.tg.z,
        d: this.d,
        th: this.th,
        ph: this.ph,
      },
      to: {
        x: space.camera.t[0],
        y: space.camera.t[1],
        z: space.camera.t[2],
        d: space.camera.dd,
        th: space.camera.th,
        ph: space.camera.ph,
      },
      tourStopIndex: null,
    };
  }

  public setInvertOrbit(inv: boolean) {
    this.inv = inv ? -1 : 1;
  }

  public setSombriteVisible(visible: boolean) {
    this.world.rede.visible = visible;
  }

  public setTelhadoVisible(visible: boolean) {
    this.world.telhado.visible = visible;
  }

  public setLabelsVisible(visible: boolean) {
    this.world.lab.visible = visible;
  }

  public isDoorGroupOpen(grp: DoorGroup): boolean {
    return this.world.doors.some((d) => d.grp === grp && d.target === 1);
  }

  public toggleDoorGroup(grp: DoorGroup) {
    const next = !this.isDoorGroupOpen(grp);
    this.world.doors.forEach((d) => {
      if (d.grp === grp) d.target = next ? 1 : 0;
    });
    this.sound.playDoor();
    this.callbacks.onRequestDoorToggle?.(grp, next);
    this.emitHud();
  }

  public toggleAllDoors() {
    const next = !this.world.doors.every((d) => d.target === 1);
    this.world.doors.forEach((d) => {
      d.target = next ? 1 : 0;
    });
    this.sound.playDoor();
    this.callbacks.onRequestDoorToggle?.('all', next);
    this.emitHud();
  }

  public setRain(on: boolean) {
    this.rainOn = on;
    this.world.rain.visible = on;
    this.applySkyLighting();
  }

  private applyLushPlants() {
    this.world.tires.forEach((t) => {
      t.pl.scale.setScalar(1);
      t.fr.visible = true;
    });
  }

  public startTourCutscene() {
    this.exitPointerLock();
    this.phase = 'tour';
    this.mode = 'o';
    this.photoMode = false;
    this.isSitting = false;
    this.cinematicTourIndex = 0;
    this.callbacks.onPhaseChange?.('tour');
    this.flyCinematicTourStop(0);
    this.emitHud();
  }

  private flyCinematicTourStop(index: number) {
    const sp = SHOWCASE_SPACES[index];
    if (!sp) return;
    this.cinematicTourIndex = index;
    this.cinematicPauseRemaining = 2.5;
    this.callbacks.onTourCaptionChange?.(
      `${sp.title} — ${sp.areaLabel}`,
      index,
      SHOWCASE_SPACES.length
    );
    this.tourTween = {
      t: 0,
      f: {
        x: this.tg.x,
        y: this.tg.y,
        z: this.tg.z,
        d: this.d,
        th: this.th,
        ph: this.ph,
      },
      to: {
        x: sp.camera.t[0],
        y: sp.camera.t[1],
        z: sp.camera.t[2],
        d: sp.camera.dd,
        th: sp.camera.th,
        ph: sp.camera.ph,
      },
      tourStopIndex: null,
    };
  }

  public skipTourToGate() {
    this.tourTween = null;
    this.startGateEntryCutscene();
  }

  public startGateEntryCutscene() {
    this.exitPointerLock();
    this.phase = 'gate';
    this.mode = 'o';
    this.photoMode = false;
    this.tourTween = null;
    this.gateCutsceneT = 0;
    this.world.doors.forEach((d) => {
      if (d.grp === 'rua') d.target = 1;
    });
    this.sound.playDoor();
    this.syncLocalAvatarAt(22.0, 57.5, -Math.PI / 2);
    if (this.localAvatar) {
      this.localAvatar.pose = 'none';
      this.localAvatar.poseUntil = 0;
    }
    this.callbacks.onPhaseChange?.('gate');
    this.emitHud();
  }

  private finishGateCutscene() {
    this.phase = 'play';
    this.mode = 'e';
    this.isSitting = false;
    this.eye.set(14.2, 1.7, 57.5);
    this.prevEyeX = 14.2;
    this.prevEyeZ = 57.5;
    this.yaw = -Math.PI / 2;
    this.pit = -0.04;
    if (this.localAvatar) {
      this.localAvatar.g.visible = false;
    }
    this.world.doors.forEach((d) => {
      if (d.grp === 'rua') d.target = 0;
    });
    this.sound.playChime();
    this.updateCamera();
    this.callbacks.onPhaseChange?.('play');
    this.emitHud();
  }

  public enterPlayDirectly() {
    this.finishGateCutscene();
  }

  public updateLeaderboard(
    players: { name: string; color: string; score: number; goals?: number }[]
  ) {
    const sorted = [...players]
      .sort((a, b) => b.score - a.score || (b.goals ?? 0) - (a.goals ?? 0))
      .slice(0, 3);
    const sig = sorted.map((p) => `${p.name}:${p.color}:${p.score}`).join('|');
    if (sig === this.lastPodiumSig) return;
    this.lastPodiumSig = sig;
    const visuals: PodiumEntryVisual[] = sorted.map((p) => ({
      name: p.name,
      color: p.color,
      score: p.score,
    }));
    this.world.updatePodium(visuals);
  }

  public getSprayStrokes(): SprayStroke[] {
    return this.sprayStrokesData.map((s, idx) => ({
      ...s,
      id: s.id || `sp_l_${idx}`,
    }));
  }

  public getAdoptionsMap(): Record<string, string> {
    return { ...this.adoptions };
  }

  public getCollectedSeedsList(): string[] {
    return Array.from(this.collectedSeedIds);
  }

  public applyCloudUserProgress(data: {
    score: number;
    goals: number;
    seeds: string[];
    missions: MissionId[];
    stamps: number[];
  }) {
    this.score = Math.max(this.score, data.score);
    this.goals = Math.max(this.goals, data.goals);
    data.seeds.forEach((id) => {
      this.collectedSeedIds.add(id);
      const sd = this.world.goldenSeeds.find((g) => g.id === id);
      if (sd) {
        sd.collected = true;
        sd.mesh.visible = false;
      }
    });
    data.missions.forEach((m) => {
      if (!this.missions.includes(m)) this.missions.push(m);
    });
    data.stamps.forEach((s) => {
      if (!this.selos.includes(s)) this.selos.push(s);
    });
    this.emitHud();
  }

  public startTourStop(k: number) {
    if (this.mode !== 'o') {
      this.setMode('o');
    }
    const s = TOUR_STOPS[k];
    if (!s) return;
    this.tourTween = {
      t: 0,
      f: {
        x: this.tg.x,
        y: this.tg.y,
        z: this.tg.z,
        d: this.d,
        th: this.th,
        ph: this.ph,
      },
      to: {
        x: s.t[0],
        y: s.t[1],
        z: s.t[2],
        d: s.dd,
        th: s.th,
        ph: s.ph,
      },
      tourStopIndex: k,
    };
  }

  public awardTourPoints(pts: number) {
    this.addScore(pts);
    this.sound.playChime();
    this.emitHud();
  }

  public getTireAdoption(index: number): string | null {
    return this.world.tires[index]?.nome || null;
  }

  public applyTireAdoption(index: number, rawName: string, save = true): string | null {
    const t = this.world.tires[index];
    const nome = cleanName(rawName);
    if (!t || !nome) return null;
    t.nome = nome;
    if (t.tag) {
      t.grp.remove(t.tag);
      const oldMat = t.tag.material as THREE.SpriteMaterial;
      oldMat.map?.dispose();
      oldMat.dispose();
    }
    t.tag = createTextSprite(nome, 'rgba(255,255,255,0.92)', 1.75);
    t.tag.position.set(0, 1.72, 0);
    t.grp.add(t.tag);
    if (save) {
      this.adoptions[String(index)] = nome;
      try {
        localStorage.setItem('horta_adocoes', JSON.stringify(this.adoptions));
      } catch {
        // Ignore
      }
    }
    return nome;
  }

  public setJoystick(x: number, y: number) {
    this.jx = x;
    this.jy = y;
  }

  public triggerContextAction() {
    if (this.currentContextAction) {
      this.currentContextAction.run();
    }
  }

  public setExhibitionImage(id: string, dataUrl: string | null) {
    this.world.updateExhibitionImage(id, dataUrl);
  }

  public syncExhibitionImages(images: Record<string, string>) {
    this.world.exhibitionBoards.forEach((eb) => {
      const url = images[eb.id];
      this.world.updateExhibitionImage(eb.id, url ? url : null);
    });
  }

  public teleportTo(x: number, z: number) {
    this.eye.set(x, 1.7, z);
    this.mode = 'e';
    this.tourTween = null;
    this.updateCamera();
    this.emitHud();
  }

  public resetVisitorProgress() {
    this.score = 0;
    this.goals = 0;
    this.selos = [];
    this.missions = [];
    this.photoMode = false;
    this.sprayActive = false;
    this.adminFly = false;
    this.adminNoclip = false;
    this.adminSpeed = 1;
    this.adminSuperJump = false;
    this.adminInvisible = false;
    this.eye.set(14.5, 1.7, 57.5);
    this.yaw = -Math.PI / 2;
    this.pit = -0.04;
    try {
      localStorage.removeItem('horta_score');
      localStorage.removeItem('horta_selos');
      localStorage.removeItem('horta_missions');
    } catch {
      // Ignore
    }
    this.updateCamera();
    this.emitHud();
  }

  public dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);
    this.sound.dispose();

    if (this.orientationTimer) {
      clearTimeout(this.orientationTimer);
      this.orientationTimer = null;
    }
    const cv = this.renderer.domElement;
    this.resizeObserver?.disconnect();
    this.resizeObserver = null;
    this.exitPointerLock();
    window.removeEventListener('resize', this.onResizeBound);
    window.removeEventListener('orientationchange', this.onOrientationBound);
    window.visualViewport?.removeEventListener('resize', this.onResizeBound);
    window.removeEventListener('blur', this.onWindowBlurBound);
    window.removeEventListener('keydown', this.onKeyDownBound);
    window.removeEventListener('keyup', this.onKeyUpBound);
    window.removeEventListener('mouseup', this.onMouseUpBound);
    document.removeEventListener('mousemove', this.onMouseMoveBound);
    document.removeEventListener('pointerlockchange', this.onPointerLockChangeBound);
    document.removeEventListener('pointerlockerror', this.onPointerLockErrorBound);
    cv.removeEventListener('contextmenu', this.onContextMenuBound);
    cv.removeEventListener('pointerdown', this.onPointerDownBound);
    cv.removeEventListener('pointermove', this.onPointerMoveBound);
    cv.removeEventListener('pointerup', this.onPointerUpBound);
    cv.removeEventListener('pointercancel', this.onPointerCancelBound);
    cv.removeEventListener('wheel', this.onWheelBound);
    cv.removeEventListener('webglcontextlost', this.onContextLostBound);
    cv.removeEventListener('webglcontextrestored', this.onContextRestoredBound);

    this.world.scene.traverse((obj) => {
      const mesh = obj as THREE.Mesh;
      if (mesh.geometry) {
        mesh.geometry.dispose();
      }
      const mat = mesh.material;
      if (mat) {
        const mats = Array.isArray(mat) ? mat : [mat];
        mats.forEach((m) => {
          const mapMat = m as THREE.MeshLambertMaterial | THREE.SpriteMaterial;
          if (mapMat.map) mapMat.map.dispose();
          m.dispose();
        });
      }
    });

    this.sprayMat.map?.dispose();
    this.sprayMat.dispose();
    this.sprayGeo.dispose();
    this.dropGeo.dispose();
    this.dropMat.dispose();
    this.sparkGeo.dispose();
    this.sparkMats.forEach((m) => m.dispose());
    this.sparks = [];
    this.saveRingGeo.dispose();
    this.saveRings.forEach((r) => r.mat.dispose());
    this.saveRings = [];
    this.renderer.dispose();
    if (cv.parentElement === this.container) {
      this.container.removeChild(cv);
    }
  }
}
