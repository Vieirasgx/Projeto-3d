import { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { User } from 'firebase/auth';
import { Download, Megaphone, PauseCircle, X } from 'lucide-react';
import {
  signInWithGooglePopup,
  signOutFirebase,
  subscribeAuth,
} from './firebase';
import {
  CloudPodiumEntry,
  CloudRoomSnapshot,
  loadOrCreateUserCloudProfile,
  mergePodiumRankings,
  saveRoomMural,
  saveRoomPodium,
  saveRoomWorldState,
  saveUserCloudProgress,
  subscribeRoomCloud,
} from './scene/cloudSync';
import { ActivitiesDrawer, DrawerTab } from './components/ActivitiesDrawer';
import type { AdminTab } from './components/AdminGodModal';
import { ControlDock } from './components/ControlDock';
import { ControlsGuidePanel } from './components/ControlsGuidePanel';
import { ExploreControls } from './components/ExploreControls';
import {
  GoalCelebrationData,
  GoalCelebrationOverlay,
} from './components/GoalCelebrationOverlay';
import {
  SaveCelebrationData,
  SaveCelebrationOverlay,
} from './components/SaveCelebrationOverlay';
import { InfoModal, ModalState } from './components/InfoModal';
import { GpsGuideHud, GpsLiveTelemetry } from './components/GpsGuideHud';
import { LiveChatOverlay } from './components/LiveChatOverlay';
import type { SettingsCategory } from './components/SettingsCategoriesPanel';
import { StartOverlay } from './components/StartOverlay';
import { StudentJoinModal } from './components/StudentJoinModal';
import { TopBar } from './components/TopBar';
import {
  CONTROLS_GUIDE_SEEN_KEY,
  CameraSettings,
  DEFAULT_CAMERA_SETTINGS,
} from './scene/cameraSettings';
import {
  AVATAR_COLORS,
  AvatarGender,
  AvatarPose,
  CameraPresetKey,
  EXHIBITION_IMAGE_CLEARED,
  DEFAULT_SKIN_COLOR,
  DoorGroup,
  FootballPosition,
  FootballTeam,
  GOLDEN_SEEDS,
  GPS_INTRO_COMPLETE_MESSAGE,
  GPS_INTRO_OPENING_MESSAGE,
  GpsTargetSpec,
  INTRO_TOUR_STEPS,
  IntroMissionStep,
  NavMode,
  QualityMode,
  RoleMode,
  SHOWCASE_SPACES,
  SPRAY_COLORS,
  SprayStroke,
  TOUR_STOPS,
} from './scene/data';
import { EngineHudState, HortaEngine } from './scene/HortaEngine';
import { MultiplayerClient, MultiplayerSnapshot } from './scene/MultiplayerClient';
import { AudioSettings, loadAudioSettings } from './scene/soundEngine';
import {
  DirectRadioPlayer,
  DirectRadioPlayerStatusInfo,
} from './scene/directRadioPlayer';
import { computeSyncedPositionMs, type RadioStateSnapshot } from './shared/radioCatalog';
import { RadioStationEngine } from './shared/radioEngine';

const AdminGodModal = lazy(() =>
  import('./components/AdminGodModal').then((m) => ({ default: m.AdminGodModal }))
);
const FootballModal = lazy(() =>
  import('./components/FootballModal').then((m) => ({ default: m.FootballModal }))
);
const PresentationCard = lazy(() =>
  import('./components/PresentationCard').then((m) => ({ default: m.PresentationCard }))
);
const ShareStudentModal = lazy(() =>
  import('./components/ShareStudentModal').then((m) => ({ default: m.ShareStudentModal }))
);
const loadPresentationManager = () =>
  import('./components/presentation/PresentationManager').then((m) => ({
    default: m.PresentationManager,
  }));
const PresentationManager = lazy(loadPresentationManager);

interface GpsProgressState {
  visitedIds: string[];
  interactedIds: string[];
  completedIds: string[];
  rewardedIds: string[];
  introCompleted: boolean;
  guideSkipped: boolean;
}

const EMPTY_GPS_PROGRESS: GpsProgressState = {
  visitedIds: [],
  interactedIds: [],
  completedIds: [],
  rewardedIds: [],
  introCompleted: false,
  guideSkipped: false,
};

function getGpsStorageKey(name: string): string {
  const norm = name
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9_-]/g, '')
    .slice(0, 32);
  return norm ? `horta_gps_progress_v1:${norm}` : 'horta_gps_progress_v1:default';
}

function loadGpsProgress(name: string): GpsProgressState {
  try {
    const raw = localStorage.getItem(getGpsStorageKey(name));
    if (!raw) return { ...EMPTY_GPS_PROGRESS };
    const parsed = JSON.parse(raw) as Partial<GpsProgressState>;
    const toStrArr = (v: unknown) =>
      Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string').slice(0, 20) : [];
    const completedIds = toStrArr(parsed.completedIds);
    return {
      visitedIds: toStrArr(parsed.visitedIds),
      interactedIds: toStrArr(parsed.interactedIds),
      completedIds,
      rewardedIds: toStrArr(parsed.rewardedIds),
      introCompleted:
        Boolean(parsed.introCompleted) || completedIds.length >= INTRO_TOUR_STEPS.length,
      guideSkipped: Boolean(parsed.guideSkipped),
    };
  } catch {
    return { ...EMPTY_GPS_PROGRESS };
  }
}

function saveGpsProgress(name: string, state: GpsProgressState) {
  try {
    localStorage.setItem(getGpsStorageKey(name), JSON.stringify(state));
  } catch {
    // Ignore storage failure
  }
}

const INITIAL_HUD: EngineHudState = {
  mode: 'o',
  phase: 'start',
  score: 0,
  goals: 0,
  stamps: [],
  missions: [],
  doorStates: { rua: false, azul: false, esc: false },
  allDoorsOpen: false,
  contextAction: null,
  hasSpray: false,
  sprayActive: false,
  sprayMode: 'paint',
  sprayColor: SPRAY_COLORS[0].hex,
  spraySize: 0.24,
  sprayDensity: 2,
  sprayContinuous: true,
  sprayCount: 0,
  canUndoSpray: false,
  photoMode: false,
  thirdPerson: false,
  cameraLocked: false,
  sprinting: false,
  stamina: 100,
  isReacting: false,
  nearbySpaceId: null,
  activeCourt: null,
  nearbyBallDist: null,
  sureGoalReady: false,
  ownGoalAimed: false,
  pointerLocked: false,
  pointerLockAuto: true,
  pointerLockSupported: true,
  pointerLockFailed: false,
  touchpadGlideActive: false,
  mouseSensitivity: DEFAULT_CAMERA_SETTINGS.sensitivityX,
  cameraSettings: { ...DEFAULT_CAMERA_SETTINGS },
  isSitting: false,
  seedsCollected: 0,
  totalSeeds: GOLDEN_SEEDS.length,
  footballTeam: 'verde',
  footballPosition: 'atacante',
  footballScores: { quadra: [0, 0], mini: [0, 0] },
  isAdmin: false,
  adminFly: false,
  adminNoclip: false,
  adminSpeed: 1,
  adminSuperJump: false,
  adminInvisible: false,
  frozen: false,
  skyPreset: 'dia',
  ballGravity: 'normal',
  qualityMode: 'auto',
  effectiveQuality: 'alto',
  shadowsEnabled: true,
};

function parseRouteParams(): { role: RoleMode; roomId: string } {
  const path = window.location.pathname.toLowerCase();
  const params = new URLSearchParams(window.location.search);
  const isStudent = path.startsWith('/aluno') || params.get('modo') === 'aluno';
  const rawRoom = params.get('sala') || 'escola';
  const cleanRoom = rawRoom.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 24) || 'escola';
  return {
    role: isStudent ? 'aluno' : 'apresentador',
    roomId: cleanRoom,
  };
}

function triggerImageDownload(dataUrl: string, filename: string) {
  const a = document.createElement('a');
  a.href = dataUrl;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
}

function detectTouchControls(): boolean {
  if (typeof window === 'undefined') return false;
  const ua = navigator.userAgent || '';
  const uaData = (navigator as Navigator & { userAgentData?: { mobile?: boolean } })
    .userAgentData;
  const finePrimary = window.matchMedia?.('(pointer: fine)').matches ?? false;
  const anyFine = window.matchMedia?.('(any-pointer: fine)').matches ?? false;
  const hasHover = window.matchMedia?.('(hover: hover)').matches ?? false;
  const coarsePrimary = window.matchMedia?.('(pointer: coarse)').matches ?? false;

  // Desktop pointers (mouse / touchpad) always win unless explicitly mobile phone
  if (finePrimary) return false;

  // Chromebooks & Windows/Linux desktops default to PC controls even with touchscreens
  if (/CrOS|Windows NT/i.test(ua)) return false;

  // iPadOS reports Macintosh UA with multi-touch and coarse-only pointer
  const isIpadOs =
    /Macintosh/i.test(ua) && (navigator.maxTouchPoints ?? 0) > 1 && coarsePrimary && !anyFine;
  if (/Macintosh/i.test(ua) && !isIpadOs) return false;

  if (uaData && typeof uaData.mobile === 'boolean') {
    if (uaData.mobile) return !anyFine;
  }

  const isMobileUa = /Android|iPhone|iPad|iPod|Mobile/i.test(ua) || isIpadOs;
  if (isMobileUa) {
    // Tablet/phone connected to a real mouse + hover stays in PC mode
    if (hasHover && anyFine) return false;
    return true;
  }

  return coarsePrimary && !anyFine && !hasHover;
}

export default function App() {
  const [{ role, roomId }, setRoute] = useState(parseRouteParams);
  const mountRef = useRef<HTMLDivElement>(null);
  const engineRef = useRef<HortaEngine | null>(null);
  const mpRef = useRef<MultiplayerClient | null>(null);
  const tourPointsRef = useRef(0);
  const toastTimerRef = useRef<number | null>(null);
  const goalCelebrationTimerRef = useRef<number | null>(null);
  const saveCelebrationTimerRef = useRef<number | null>(null);
  const celebrationSeqRef = useRef(0);
  const areaTimerRef = useRef<number | null>(null);
  const curtainTimerRef = useRef<number | null>(null);
  const lastBannerSpaceRef = useRef<string | null>(null);

  const [hud, setHud] = useState<EngineHudState>(INITIAL_HUD);
  const [dark, setDark] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem('horta_theme');
      if (saved === 'dark') return true;
      if (saved === 'light') return false;
      return window.matchMedia?.('(prefers-color-scheme: dark)').matches ?? false;
    } catch {
      return false;
    }
  });

  const [playerName, setPlayerName] = useState<string>('');
  const [playerGender, setPlayerGender] = useState<AvatarGender>('masculino');
  const [playerColor, setPlayerColor] = useState<string>(AVATAR_COLORS[0]);
  const [playerSkinColor, setPlayerSkinColor] = useState<string>(() => {
    try {
      const saved = localStorage.getItem('horta_player_skin');
      if (saved && /^#[0-9a-fA-F]{6}$/.test(saved)) return saved;
    } catch {
      // Ignore
    }
    return DEFAULT_SKIN_COLOR;
  });

  const [joined, setJoined] = useState<boolean>(false);
  const [introActive, setIntroActive] = useState<boolean>(false);
  const [introFollowUpJoin, setIntroFollowUpJoin] = useState<boolean>(false);
  const [joinModalOpen, setJoinModalOpen] = useState<boolean>(false);
  const [settingsOpen, setSettingsOpen] = useState<boolean>(false);
  const [controlsGuideOpen, setControlsGuideOpen] = useState<boolean>(false);
  const controlsGuideAutoShownRef = useRef<boolean>(false);
  const lastPointerLockEscapeAtRef = useRef<number>(0);
  const [curtainDark, setCurtainDark] = useState<boolean>(false);
  const [tourCaption, setTourCaption] = useState<string>('');
  const [tourIndex, setTourIndex] = useState<number>(0);
  const [tourTotal, setTourTotal] = useState<number>(SHOWCASE_SPACES.length);
  const [areaBanner, setAreaBanner] = useState<string | null>(null);
  const [shareOpen, setShareOpen] = useState(false);
  const [adminModalOpen, setAdminModalOpen] = useState(false);
  const [adminInitialTab, setAdminInitialTab] = useState<AdminTab>('poderes');
  const [footballModalOpen, setFootballModalOpen] = useState(false);
  const [footballModalCourt, setFootballModalCourt] = useState<0 | 1>(0);
  const [likedProjects, setLikedProjects] = useState<string[]>(() => {
    try {
      const saved = JSON.parse(localStorage.getItem('horta_liked_projects') || '[]');
      return Array.isArray(saved) ? saved.filter((x) => typeof x === 'string') : [];
    } catch {
      return [];
    }
  });

  const [mpSnapshot, setMpSnapshot] = useState<MultiplayerSnapshot>(() => ({
    connected: false,
    selfId: null,
    isAdmin: false,
    roomId,
    players: [],
    gardenHealth: 68,
    compostLevel: 35,
    footballScores: { quadra: [0, 0], mini: [0, 0] },
    exhibitionLikes: {},
    exhibitionImages: {},
    adoptions: {},
    adminWorld: {
      skyPreset: 'dia',
      rain: false,
      frozen: false,
      ballGravity: 'normal',
      chalkboardText: 'Cultivando o Futuro\nCEPI Polivalente Antônio Carlos Paniago',
      announcement: '',
      announcementAt: 0,
    },
    radio: new RadioStationEngine().getSnapshot(),
    chat: [],
  }));

  const [authUser, setAuthUser] = useState<User | null>(null);
  const [cloudRoom, setCloudRoom] = useState<CloudRoomSnapshot | null>(null);
  const [cloudMural, setCloudMural] = useState<SprayStroke[] | null>(null);
  const [cloudPodium, setCloudPodium] = useState<CloudPodiumEntry[]>([]);
  const [cloudSaving, setCloudSaving] = useState(false);

  const [activitiesOpen, setActivitiesOpen] = useState(false);
  const [seenChatCount, setSeenChatCount] = useState(0);
  const [presentationOpen, setPresentationOpen] = useState(false);
  const [presentationAutoPlay, setPresentationAutoPlay] = useState(false);
  const [presentationIndex, setPresentationIndex] = useState(0);
  const [parentsShowcaseOpen, setParentsShowcaseOpen] = useState(false);
  const [dismissedAnnounceAt, setDismissedAnnounceAt] = useState<number>(0);

  const [sombriteVisible, setSombriteVisible] = useState(true);
  const [telhadoVisible, setTelhadoVisible] = useState(true);
  const [labelsVisible, setLabelsVisible] = useState(true);
  const [rainOn, setRainOn] = useState(false);
  const [audioSettings, setAudioSettings] = useState<AudioSettings>(() => loadAudioSettings());
  const soundMuted = audioSettings.muted;
  // Individual listener mute for CULTIVANDO FM (strictly local, never mutes game SFX or other players)
  const [radioMuted, setRadioMuted] = useState<boolean>(() => {
    try {
      return localStorage.getItem('horta_radio_muted') === '1';
    } catch {
      return false;
    }
  });
  const [radioPlayerStatus, setRadioPlayerStatus] = useState<DirectRadioPlayerStatusInfo>({
    status: 'idle',
    message: 'Aguardando músicas da rádio.',
    activeTrackId: null,
  });
  const radioPlayerRef = useRef<DirectRadioPlayer | null>(null);
  const [requestedDrawerTab, setRequestedDrawerTab] = useState<DrawerTab | null>(null);
  const [requestedSettingsCategory, setRequestedSettingsCategory] =
    useState<SettingsCategory | null>(null);

  const [modal, setModal] = useState<ModalState>(null);
  const [capturedPhotoUrl, setCapturedPhotoUrl] = useState<string | null>(null);
  const [goalCelebration, setGoalCelebration] = useState<GoalCelebrationData | null>(null);
  const [saveCelebration, setSaveCelebration] = useState<SaveCelebrationData | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [scoreGainBadge, setScoreGainBadge] = useState<{ id: number; delta: number } | null>(null);
  const scoreGainTimerRef = useRef<number | null>(null);
  const scoreGainSeqRef = useRef(0);
  const [gpsProgress, setGpsProgress] = useState<GpsProgressState>(() =>
    loadGpsProgress(playerName)
  );
  const [gpsOptionalTarget, setGpsOptionalTarget] = useState<GpsTargetSpec | null>(null);
  const [gpsTelemetry, setGpsTelemetry] = useState<GpsLiveTelemetry | null>(null);
  const [gpsQuizOpen, setGpsQuizOpen] = useState(false);
  const gpsOpeningShownRef = useRef(false);
  const gpsProgressRef = useRef(gpsProgress);
  gpsProgressRef.current = gpsProgress;
  const [contextLost, setContextLost] = useState(false);
  const [isMobileTouch, setIsMobileTouch] = useState<boolean>(detectTouchControls);
  const [isLandscape, setIsLandscape] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return window.innerWidth > window.innerHeight;
  });

  const mpSnapshotRef = useRef(mpSnapshot);
  mpSnapshotRef.current = mpSnapshot;
  const mpWorldRef = useRef(mpSnapshot.adminWorld);
  mpWorldRef.current = mpSnapshot.adminWorld;
  const hudRef = useRef(hud);
  hudRef.current = hud;
  const playerNameRef = useRef(playerName);
  playerNameRef.current = playerName;
  const playerColorRef = useRef(playerColor);
  playerColorRef.current = playerColor;
  const playerGenderRef = useRef(playerGender);
  playerGenderRef.current = playerGender;
  const playerSkinColorRef = useRef(playerSkinColor);
  playerSkinColorRef.current = playerSkinColor;
  const likedProjectsRef = useRef(likedProjects);
  likedProjectsRef.current = likedProjects;
  const authUserRef = useRef<User | null>(authUser);
  authUserRef.current = authUser;
  const cloudRoomRef = useRef<CloudRoomSnapshot | null>(cloudRoom);
  cloudRoomRef.current = cloudRoom;
  const cloudPodiumRef = useRef<CloudPodiumEntry[]>(cloudPodium);
  cloudPodiumRef.current = cloudPodium;
  const applyingCloudRef = useRef(false);
  const hydratedWsRoomRef = useRef<string | null>(null);
  const worldSaveTimerRef = useRef<number | null>(null);
  const muralSaveTimerRef = useRef<number | null>(null);
  const podiumSaveTimerRef = useRef<number | null>(null);
  const userSaveTimerRef = useRef<number | null>(null);
  const lastSavedWorldSigRef = useRef('');
  const lastSavedMuralSigRef = useRef('');
  const lastSavedPodiumSigRef = useRef('');
  const lastSavedUserSigRef = useRef('');

  const showToast = useCallback((msg: string, durationMs = 2100) => {
    setToast(msg);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), durationMs);
  }, []);

  const markGpsInteracted = useCallback((stepId: string) => {
    setGpsProgress((prev) => {
      if (prev.introCompleted || prev.interactedIds.includes(stepId)) return prev;
      const next: GpsProgressState = {
        ...prev,
        interactedIds: [...prev.interactedIds, stepId],
      };
      saveGpsProgress(playerNameRef.current, next);
      return next;
    });
  }, []);

  // Recarrega o progresso do GPS salvo por participante (visitante recorrente não repete a introdução)
  useEffect(() => {
    if (!joined) return;
    const loaded = loadGpsProgress(playerName);
    setGpsProgress(loaded);
    gpsOpeningShownRef.current = false;
  }, [joined, playerName]);

  // Pré-carregamento ocioso da apresentação cinematográfica para manter entrada instantânea
  useEffect(() => {
    const timer = window.setTimeout(() => {
      loadPresentationManager().catch(() => undefined);
    }, 1200);
    return () => {
      window.clearTimeout(timer);
      if (scoreGainTimerRef.current) window.clearTimeout(scoreGainTimerRef.current);
    };
  }, []);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', dark);
    try {
      localStorage.setItem('horta_theme', dark ? 'dark' : 'light');
    } catch {
      // Ignore
    }
  }, [dark]);

  // Ephemeral unboxed zone header (1 line for ~2s when entering a new school space)
  useEffect(() => {
    if (hud.phase !== 'play' || hud.mode !== 'e') {
      setAreaBanner(null);
      lastBannerSpaceRef.current = null;
      return;
    }
    if (hud.nearbySpaceId && hud.nearbySpaceId !== lastBannerSpaceRef.current) {
      lastBannerSpaceRef.current = hud.nearbySpaceId;
      const space = SHOWCASE_SPACES.find((s) => s.id === hud.nearbySpaceId);
      if (space) {
        setAreaBanner(space.title);
        if (areaTimerRef.current) clearTimeout(areaTimerRef.current);
        areaTimerRef.current = window.setTimeout(() => setAreaBanner(null), 2100);
      }
    } else if (!hud.nearbySpaceId) {
      lastBannerSpaceRef.current = null;
    }
  }, [hud.nearbySpaceId, hud.phase, hud.mode]);

  useEffect(() => {
    if (activitiesOpen) {
      setSeenChatCount(mpSnapshot.chat.length);
    }
  }, [activitiesOpen, mpSnapshot.chat.length]);

  // Strictly ensure Parents Showcase can never stay open without admin authorization
  useEffect(() => {
    if (!hud.isAdmin && parentsShowcaseOpen) {
      setParentsShowcaseOpen(false);
    }
  }, [hud.isAdmin, parentsShowcaseOpen]);

  const hasOverlayOpen =
    introActive ||
    parentsShowcaseOpen ||
    activitiesOpen ||
    adminModalOpen ||
    footballModalOpen ||
    joinModalOpen ||
    shareOpen ||
    presentationOpen ||
    settingsOpen ||
    controlsGuideOpen ||
    gpsQuizOpen ||
    modal !== null ||
    capturedPhotoUrl !== null;

  // Automatically release Pointer Lock & block stray gameplay keys whenever any overlay/menu is open
  useEffect(() => {
    engineRef.current?.setInputBlocked(hasOverlayOpen);
    if (hasOverlayOpen) {
      engineRef.current?.exitPointerLock();
    }
  }, [hasOverlayOpen]);

  // Show Chromebook controls guide panel once on first entry into 1st-person gameplay
  useEffect(() => {
    if (
      introActive ||
      isMobileTouch ||
      hud.phase !== 'play' ||
      hud.mode !== 'e' ||
      controlsGuideAutoShownRef.current
    ) {
      return;
    }
    controlsGuideAutoShownRef.current = true;
    try {
      if (localStorage.getItem(CONTROLS_GUIDE_SEEN_KEY) !== '1') {
        setControlsGuideOpen(true);
      }
    } catch {
      setControlsGuideOpen(true);
    }
  }, [introActive, isMobileTouch, hud.phase, hud.mode]);

  // Global ESC key handler: close active overlay/modal first, or toggle game Menu during play
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code !== 'Escape' || e.repeat || introActive || parentsShowcaseOpen) return;
      if (performance.now() - lastPointerLockEscapeAtRef.current < 180) return;
      const activeEl = document.activeElement as HTMLElement | null;
      const tag = (activeEl?.tagName || '').toUpperCase();
      if (tag === 'INPUT' || tag === 'TEXTAREA') {
        activeEl?.blur();
        return;
      }
      if (capturedPhotoUrl !== null) {
        setCapturedPhotoUrl(null);
        return;
      }
      if (modal !== null) {
        setModal(null);
        return;
      }
      if (footballModalOpen) {
        setFootballModalOpen(false);
        return;
      }
      if (adminModalOpen) {
        setAdminModalOpen(false);
        return;
      }
      if (shareOpen) {
        setShareOpen(false);
        return;
      }
      if (settingsOpen) {
        setSettingsOpen(false);
        return;
      }
      if (presentationOpen) {
        setPresentationAutoPlay(false);
        setPresentationOpen(false);
        return;
      }
      if (controlsGuideOpen) {
        setControlsGuideOpen(false);
        return;
      }
      if (activitiesOpen) {
        setActivitiesOpen(false);
        return;
      }
      if (hudRef.current.phase === 'play' && !hudRef.current.photoMode && !hudRef.current.isReacting) {
        engineRef.current?.exitPointerLock();
        setActivitiesOpen(true);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    introActive,
    parentsShowcaseOpen,
    capturedPhotoUrl,
    modal,
    footballModalOpen,
    adminModalOpen,
    shareOpen,
    settingsOpen,
    presentationOpen,
    controlsGuideOpen,
    activitiesOpen,
  ]);

  const lastTouchAtRef = useRef<number>(0);
  const preferredModalityRef = useRef<'auto' | 'mouse' | 'touch'>('auto');

  useEffect(() => {
    const GAMEPLAY_PC_KEYS = new Set([
      'KeyW',
      'KeyA',
      'KeyS',
      'KeyD',
      'ArrowUp',
      'ArrowDown',
      'ArrowLeft',
      'ArrowRight',
      'Space',
      'ShiftLeft',
      'ShiftRight',
      'KeyE',
      'KeyF',
      'KeyZ',
      'KeyV',
      'KeyQ',
      'KeyR',
      'KeyC',
      'KeyB',
      'KeyP',
      'KeyG',
    ]);

    const syncOrientation = () => {
      setIsLandscape(window.innerWidth > window.innerHeight);
      if (preferredModalityRef.current === 'auto') {
        setIsMobileTouch(detectTouchControls());
      }
      engineRef.current?.refreshLayout();
    };

    const onMediaChange = () => {
      preferredModalityRef.current = 'auto';
      setIsMobileTouch(detectTouchControls());
    };

    const onPointerInput = (e: PointerEvent) => {
      if (e.pointerType === 'touch') {
        lastTouchAtRef.current = performance.now();
        // Only switch to touch HUD on actual touch-first / non-desktop-fine devices
        const ua = navigator.userAgent || '';
        const finePrimary = window.matchMedia?.('(pointer: fine)').matches ?? false;
        if (!finePrimary && !/Windows NT|CrOS/i.test(ua)) {
          preferredModalityRef.current = 'touch';
          setIsMobileTouch(true);
        }
      } else if (e.pointerType === 'mouse' && e.isPrimary) {
        // Ignore synthetic mouse events fired right after a finger tap on mobile
        if (performance.now() - lastTouchAtRef.current < 1200) return;
        if (preferredModalityRef.current !== 'mouse') {
          preferredModalityRef.current = 'mouse';
          setIsMobileTouch(false);
        }
      }
    };

    const onKeyInput = (e: KeyboardEvent) => {
      const activeEl = document.activeElement as HTMLElement | null;
      const tag = (activeEl?.tagName || '').toUpperCase();
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || activeEl?.isContentEditable) {
        return;
      }
      if (GAMEPLAY_PC_KEYS.has(e.code)) {
        if (preferredModalityRef.current !== 'mouse') {
          preferredModalityRef.current = 'mouse';
          setIsMobileTouch(false);
        }
      }
      if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
      if (
        hudRef.current.phase !== 'play' ||
        hudRef.current.mode !== 'e' ||
        introActive ||
        parentsShowcaseOpen ||
        activitiesOpen ||
        modal !== null ||
        adminModalOpen ||
        footballModalOpen ||
        shareOpen ||
        settingsOpen ||
        presentationOpen ||
        controlsGuideOpen ||
        gpsQuizOpen ||
        capturedPhotoUrl !== null
      ) {
        return;
      }
      if (e.code === 'KeyB' && hudRef.current.hasSpray && !hudRef.current.photoMode) {
        engineRef.current?.setSprayActive(!hudRef.current.sprayActive);
      } else if (e.code === 'KeyP') {
        const next = !hudRef.current.photoMode;
        engineRef.current?.setPhotoMode(next);
        if (next) showToast('Modo foto ativo · arraste para girar.');
      } else if (e.code === 'KeyG' && !hudRef.current.photoMode) {
        mpRef.current?.sendPose('thumbsup', '');
        engineRef.current?.showLocalPose('thumbsup', '');
      }
    };

    const mqCoarse = window.matchMedia?.('(pointer: coarse)');
    const mqFine = window.matchMedia?.('(pointer: fine)');
    mqCoarse?.addEventListener?.('change', onMediaChange);
    mqFine?.addEventListener?.('change', onMediaChange);
    window.addEventListener('pointerdown', onPointerInput, { passive: true });
    window.addEventListener('pointermove', onPointerInput, { passive: true });
    window.addEventListener('keydown', onKeyInput);
    window.addEventListener('resize', syncOrientation);
    window.addEventListener('orientationchange', syncOrientation);
    window.visualViewport?.addEventListener('resize', syncOrientation);
    return () => {
      mqCoarse?.removeEventListener?.('change', onMediaChange);
      mqFine?.removeEventListener?.('change', onMediaChange);
      window.removeEventListener('pointerdown', onPointerInput);
      window.removeEventListener('pointermove', onPointerInput);
      window.removeEventListener('keydown', onKeyInput);
      window.removeEventListener('resize', syncOrientation);
      window.removeEventListener('orientationchange', syncOrientation);
      window.visualViewport?.removeEventListener('resize', syncOrientation);
    };
  }, [
    introActive,
    parentsShowcaseOpen,
    activitiesOpen,
    modal,
    adminModalOpen,
    footballModalOpen,
    shareOpen,
    settingsOpen,
    presentationOpen,
    controlsGuideOpen,
    capturedPhotoUrl,
    showToast,
  ]);

  // Mount Three.js engine once
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const engine = new HortaEngine(container, {
      onHudUpdate: (nextHud) => setHud(nextHud),
      onToast: (msg) => showToast(msg),
      onPointerLockEscaped: () => {
        lastPointerLockEscapeAtRef.current = performance.now();
        setActivitiesOpen(true);
      },
      onTourCaptionChange: (text, idx, total) => {
        setTourCaption(text);
        setTourIndex(idx);
        setTourTotal(total);
      },
      onSeedCollected: (seedId, label) => {
        mpRef.current?.sendSeedCollect(seedId);
        showToast(`Semente Dourada: ${label} (+10 pts)`);
      },
      onOpenTire: (index) => {
        setActivitiesOpen(false);
        markGpsInteracted('horta-principal');
        setModal({
          type: 'tire',
          index,
          currentAdoption: engineRef.current?.getTireAdoption(index) ?? null,
        });
      },
      onOpenWaterTower: () => {
        setActivitiesOpen(false);
        markGpsInteracted('viveiros');
        setModal({ type: 'water_tower' });
      },
      onOpenChalkboard: () => {
        setActivitiesOpen(false);
        const curStep = INTRO_TOUR_STEPS.find(
          (s) => !gpsProgressRef.current.completedIds.includes(s.id)
        );
        if (curStep?.id === 'sala-1' || curStep?.id === 'sala-2') {
          markGpsInteracted(curStep.id);
        }
        setModal({
          type: 'chalkboard',
          currentText: mpWorldRef.current.chalkboardText,
        });
      },
      onOpenExhibition: (projectId) => {
        setActivitiesOpen(false);
        if (projectId === 'proj-irrigacao' || projectId === 'proj-sombrite') {
          markGpsInteracted('sala-2');
        } else {
          markGpsInteracted('sala-1');
        }
        setModal({ type: 'exhibition', projectId });
      },
      onOpenCompostChallenge: () => {
        setActivitiesOpen(false);
        markGpsInteracted('viveiros');
        setModal({ type: 'compost_challenge' });
      },
      onOpenFootballModal: (courtIndex) => {
        setActivitiesOpen(false);
        setFootballModalCourt(courtIndex);
        setFootballModalOpen(true);
      },
      onOpenProerd: () => {
        setActivitiesOpen(false);
        setModal({
          type: 'proerd',
          pledged: engineRef.current?.isProerdPledged() ?? false,
        });
      },
      onOpenRanking: () => {
        setActivitiesOpen(false);
        setModal({ type: 'ranking' });
      },
      onOpenTeacherGallery: () => {
        setActivitiesOpen(false);
        setModal({ type: 'teachers' });
      },
      onGpsUpdate: (info) => {
        setGpsTelemetry(info);
        if (!info.arrived) return;
        const cur = gpsProgressRef.current;
        if (cur.introCompleted || cur.guideSkipped) return;
        const step = INTRO_TOUR_STEPS.find((s) => s.id === info.targetId);
        if (!step) return;
        if (cur.visitedIds.includes(step.id)) return;
        const rewardKey = `visit:${step.id}`;
        const shouldReward = !cur.rewardedIds.includes(rewardKey);
        const next: GpsProgressState = {
          ...cur,
          visitedIds: [...cur.visitedIds, step.id],
          rewardedIds: shouldReward ? [...cur.rewardedIds, rewardKey] : cur.rewardedIds,
        };
        gpsProgressRef.current = next;
        setGpsProgress(next);
        saveGpsProgress(playerNameRef.current, next);
        if (shouldReward) {
          engineRef.current?.awardExternalScore(step.visitReward);
          showToast(`Parada encontrada: ${step.shortLabel} (+${step.visitReward} pts)`, 2400);
        }
      },
      onScoreGain: (delta) => {
        if (hudRef.current.phase !== 'play') return;
        scoreGainSeqRef.current += 1;
        setScoreGainBadge({ id: scoreGainSeqRef.current, delta });
        if (scoreGainTimerRef.current) window.clearTimeout(scoreGainTimerRef.current);
        scoreGainTimerRef.current = window.setTimeout(() => setScoreGainBadge(null), 1500);
      },
      onArriveTourStop: (stopIndex) => {
        setActivitiesOpen(false);
        setModal({
          type: 'tour_question',
          stopIndex,
          tourPoints: tourPointsRef.current,
        });
      },
      onCompleteAllPois: () => {
        setActivitiesOpen(false);
        setModal({ type: 'explorer_done' });
      },
      onCompleteAllMissions: () => {
        setActivitiesOpen(false);
        setModal({
          type: 'certificate',
          playerName: playerNameRef.current || 'Visitante',
          score: hudRef.current.score,
          goals: hudRef.current.goals,
          stampsCount: hudRef.current.stamps.length,
        });
      },
      onContextLostChange: (lost) => setContextLost(lost),
      onLocalMove: (move) => {
        mpRef.current?.sendMove(move);
      },
      onRequestDoorToggle: (group, open) => {
        mpRef.current?.sendDoorToggle(group, open);
      },
      onRequestWaterGarden: () => {
        markGpsInteracted('horta-principal');
        mpRef.current?.sendWaterGarden();
      },
      onRequestCompostAdd: () => {
        markGpsInteracted('viveiros');
        mpRef.current?.sendCompostAdd();
      },
      onRequestBallKick: (ballIndex, x, z, vx, vz) => {
        mpRef.current?.sendBallKick(ballIndex, x, z, vx, vz);
      },
      onRequestBallGoal: (ballIndex, scoringTeam, goalType) => {
        mpRef.current?.sendBallGoal(ballIndex, scoringTeam, goalType);
      },
      onRequestFootballPosition: (team, position) => {
        mpRef.current?.sendFootballPosition(team, position);
      },
      onRequestSprayPaint: (stroke) => {
        mpRef.current?.sendSprayPaint(stroke);
      },
      onRequestSprayErase: (x, y, z, radius) => {
        mpRef.current?.sendSprayErase(x, y, z, radius);
      },
      onRequestRingBell: () => {
        mpRef.current?.sendRingBell();
      },
      onGoalCelebration: (data) => {
        celebrationSeqRef.current += 1;
        setGoalCelebration({
          id: celebrationSeqRef.current,
          team: data.team,
          courtKey: data.courtKey,
          scorerName: data.scorerName,
          type: data.type,
        });
        if (goalCelebrationTimerRef.current) {
          clearTimeout(goalCelebrationTimerRef.current);
        }
        const duration = data.type === 'supremo' ? 3200 : data.type === 'equipe' ? 2300 : 2500;
        goalCelebrationTimerRef.current = window.setTimeout(() => {
          setGoalCelebration(null);
        }, duration);
      },
      onRequestBallSave: (ballIndex, team, saveType) => {
        mpRef.current?.sendBallSave(ballIndex, team, saveType);
      },
      onSaveCelebration: (data) => {
        celebrationSeqRef.current += 1;
        setSaveCelebration({
          id: celebrationSeqRef.current,
          team: data.team,
          courtKey: data.courtKey,
          keeperName: data.keeperName,
          type: data.type,
        });
        if (saveCelebrationTimerRef.current) {
          clearTimeout(saveCelebrationTimerRef.current);
        }
        const duration = data.type === 'milagre' ? 2400 : 1850;
        saveCelebrationTimerRef.current = window.setTimeout(() => {
          setSaveCelebration(null);
        }, duration);
      },
    });

    engineRef.current = engine;

    return () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
      if (goalCelebrationTimerRef.current) clearTimeout(goalCelebrationTimerRef.current);
      if (saveCelebrationTimerRef.current) clearTimeout(saveCelebrationTimerRef.current);
      if (areaTimerRef.current) clearTimeout(areaTimerRef.current);
      if (curtainTimerRef.current) clearTimeout(curtainTimerRef.current);
      engine.dispose();
      engineRef.current = null;
    };
  }, [showToast]);

  // Connect WebSocket Multiplayer once visitor enters
  useEffect(() => {
    if (!joined) return;

    const client = new MultiplayerClient(
      {
        roomId,
        role,
        name: playerName.trim() || 'Visitante',
        color: playerColor,
        gender: playerGender,
      },
      {
        onSnapshot: (snap) => {
          setMpSnapshot(snap);
          engineRef.current?.syncFootballScores(snap.footballScores);
          engineRef.current?.updateLeaderboard(
            mergePodiumRankings(cloudPodiumRef.current, snap.players)
          );
          const self = snap.players.find((p) => p.id === snap.selfId);
          if (self && engineRef.current) {
            if (self.score === 0 && hudRef.current.score > 0 && snap.isAdmin === false) {
              engineRef.current.syncScoreAndGoalsFromServer(self.score, self.goals);
            }
          }
        },
        onDoorsSync: (doors) => engineRef.current?.syncDoorsFromServer(doors),
        onAdoptionsSync: (adoptions) => {
          Object.entries(adoptions).forEach(([idx, owner]) => {
            engineRef.current?.applyTireAdoption(Number(idx), owner, false);
          });
        },
        onSpraySync: (strokes) => {
          engineRef.current?.syncSprayStrokes(strokes);
        },
        onSprayPainted: (stroke) => {
          engineRef.current?.addRemoteSprayStroke(stroke);
        },
        onSprayErased: ({ x, y, z, radius }) => {
          engineRef.current?.eraseSprayNear(x, y, z, radius);
        },
        onSprayCleared: () => {
          engineRef.current?.clearAllSprayDecals();
        },
        onTireAdopted: (data) => {
          engineRef.current?.applyTireAdoption(data.index, data.owner, false);
        },
        onGardenWatered: () => {
          // Zero spam: silent state sync
        },
        onCompostUpdated: () => {
          // Zero spam: silent state sync
        },
        onBallKicked: (data) => {
          engineRef.current?.syncBallFromServer(data.ballIndex, data.x, data.z, data.vx, data.vz);
        },
        onBallScored: (data) => {
          engineRef.current?.syncFootballScores(data.footballScores);
          const selfId = mpRef.current?.getSelfId();
          if (data.byId && data.byId !== selfId) {
            const courtKey = data.ballIndex === 0 ? 'quadra' : 'mini';
            engineRef.current?.triggerRemoteGoalCelebration(
              data.scoringTeam,
              courtKey,
              data.byName,
              data.goalType
            );
          }
        },
        onBallSaved: (data) => {
          const selfId = mpRef.current?.getSelfId();
          if (data.byId && data.byId !== selfId) {
            const courtKey = data.ballIndex === 0 ? 'quadra' : 'mini';
            engineRef.current?.triggerRemoteSaveCelebration(
              data.team,
              courtKey,
              data.byName,
              data.saveType
            );
          }
        },
        onBallsReset: () => {
          engineRef.current?.resetBalls();
        },
        onPlayerRemoteMove: (player) => {
          engineRef.current?.syncRemotePlayer(player);
        },
        onPlayerRemoteRemove: (id) => {
          engineRef.current?.removeRemotePlayer(id);
        },
        onPlayerRemotePose: (id, pose, bubble) => {
          engineRef.current?.showRemotePose(id, pose, bubble);
        },
        onAdminWorldSync: (world) => {
          setRainOn(world.rain);
          engineRef.current?.applyAdminWorld(world);
        },
        onAdminGranted: () => {
          engineRef.current?.setAdminGranted(true);
          try {
            const cached = JSON.parse(
              localStorage.getItem(`horta_exhibition_images_${roomId}`) || '{}'
            ) as Record<string, string>;
            if (cached && typeof cached === 'object') {
              Object.entries(cached).forEach(([pid, url]) => {
                if (typeof url === 'string' && url && !mpSnapshotRef.current.exhibitionImages[pid]) {
                  engineRef.current?.setExhibitionImage(pid, url);
                  mpRef.current?.sendExhibitionImage(pid, url);
                }
              });
            }
          } catch {
            // Ignore
          }
          setAdminModalOpen(true);
          showToast('Painel DM · God Mode ativado.');
        },
        onAdminTeleport: (x, z) => {
          engineRef.current?.teleportTo(x, z);
          showToast('Posição atualizada pelo apresentador.');
        },
        onSchoolBellRung: () => {
          engineRef.current?.triggerRemoteSchoolBell();
        },
        onAdminFireworks: (x, z) => {
          engineRef.current?.launchFireworks(x, z, true);
        },
        onAdminMassPose: (pose) => {
          engineRef.current?.showLocalPose(pose, '', false);
        },
        onAdminGrantSpray: () => {
          engineRef.current?.grantLocalSpray(true);
        },
        onAdminResetSeeds: () => {
          engineRef.current?.resetGoldenSeeds(true);
        },
        onFootballScoresSync: (scores) => {
          engineRef.current?.syncFootballScores(scores);
        },
        onExhibitionImagesSync: (images) => {
          engineRef.current?.syncExhibitionImages(images);
        },
        onRadioDenied: (err) => {
          showToast(err);
        },
        onRadioError: (err) => {
          showToast(err);
        },
      }
    );

    mpRef.current = client;
    return () => {
      client.dispose();
      mpRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [roomId, role, joined]);

  // Firebase Auth subscription -> load/create visitor cloud profile
  useEffect(() => {
    const unsub = subscribeAuth((user) => {
      setAuthUser(user);
      authUserRef.current = user;
      if (!user) return;

      void loadOrCreateUserCloudProfile(user, {
        displayName: playerNameRef.current.trim() || user.displayName || 'Visitante',
        shirtColor: playerColorRef.current,
        gender: playerGenderRef.current,
        score: hudRef.current.score,
        goals: hudRef.current.goals,
        seedsCollected: engineRef.current?.getCollectedSeedsList() ?? [],
        likedProjects: likedProjectsRef.current,
        missions: hudRef.current.missions,
        stamps: hudRef.current.stamps,
      })
        .then((profile) => {
          applyingCloudRef.current = true;
          const chosenName = playerNameRef.current.trim() || profile.displayName;
          const chosenColor = playerNameRef.current.trim()
            ? playerColorRef.current
            : profile.shirtColor;
          const chosenGender = playerNameRef.current.trim()
            ? playerGenderRef.current
            : profile.gender;

          if (!playerNameRef.current.trim() && profile.displayName) {
            setPlayerName(profile.displayName);
            setPlayerColor(profile.shirtColor);
            setPlayerGender(profile.gender);
          }

          if (profile.likedProjects.length > 0) {
            setLikedProjects((prev) => Array.from(new Set([...prev, ...profile.likedProjects])));
          }

          engineRef.current?.setLocalProfile({
            name: chosenName,
            color: chosenColor,
            skinColor: playerSkinColorRef.current,
            gender: chosenGender,
          });
          engineRef.current?.applyCloudUserProgress({
            score: profile.score,
            goals: profile.goals,
            seeds: profile.seedsCollected,
            missions: profile.missions,
            stamps: profile.stamps,
          });
          if (mpRef.current) {
            mpRef.current.sendProfile({
              name: chosenName,
              color: chosenColor,
              gender: chosenGender,
            });
          }

          lastSavedUserSigRef.current = JSON.stringify({
            name: chosenName,
            color: chosenColor,
            gender: chosenGender,
            score: Math.max(hudRef.current.score, profile.score),
            goals: Math.max(hudRef.current.goals, profile.goals),
            seeds: profile.seedsCollected.length,
            liked: profile.likedProjects.length,
            missions: profile.missions.length,
            stamps: profile.stamps.length,
          });
          window.setTimeout(() => {
            applyingCloudRef.current = false;
          }, 250);
        })
        .catch(() => {
          showToast('Erro ao carregar perfil na nuvem.');
        });
    });

    return () => unsub();
  }, [showToast]);

  // Firestore room / mural / podium real-time subscription (public readable by doc ID)
  useEffect(() => {
    setCloudRoom(null);
    setCloudMural(null);
    setCloudPodium([]);
    hydratedWsRoomRef.current = null;
    lastSavedWorldSigRef.current = '';
    lastSavedMuralSigRef.current = '';
    lastSavedPodiumSigRef.current = '';

    const unsub = subscribeRoomCloud(roomId, {
      onRoom: (room) => {
        applyingCloudRef.current = true;
        setCloudRoom(room);
        cloudRoomRef.current = room;

        const engine = engineRef.current;
        if (engine) {
          Object.entries(room.adoptions).forEach(([idx, owner]) => {
            engine.applyTireAdoption(Number(idx), owner, false);
          });
          engine.syncFootballScores(room.footballScores);
          engine.syncDoorsFromServer(room.doors);
          setRainOn(room.rain);
          engine.applyAdminWorld({
            ...mpWorldRef.current,
            skyPreset: room.skyPreset,
            rain: room.rain,
            chalkboardText: room.chalkboardText,
          });
        }

        lastSavedWorldSigRef.current = JSON.stringify({
          adoptions: room.adoptions,
          exhibitionLikes: room.exhibitionLikes,
          doors: room.doors,
          footballScores: room.footballScores,
          gardenHealth: room.gardenHealth,
          compostLevel: room.compostLevel,
          skyPreset: room.skyPreset,
          rain: room.rain,
          chalkboardText: room.chalkboardText,
        });

        window.setTimeout(() => {
          applyingCloudRef.current = false;
        }, 250);
      },
      onMural: (strokes) => {
        applyingCloudRef.current = true;
        setCloudMural(strokes);
        if (strokes.length > 0) {
          engineRef.current?.syncSprayStrokes(strokes);
        }
        lastSavedMuralSigRef.current = `${strokes.length}:${strokes[strokes.length - 1]?.id || ''}`;
        window.setTimeout(() => {
          applyingCloudRef.current = false;
        }, 250);
      },
      onPodium: (entries) => {
        setCloudPodium(entries);
        cloudPodiumRef.current = entries;
        engineRef.current?.updateLeaderboard(
          mergePodiumRankings(entries, mpSnapshotRef.current.players)
        );
        lastSavedPodiumSigRef.current = entries
          .slice(0, 10)
          .map((e) => `${e.name}:${e.score}:${e.goals}`)
          .join('|');
      },
    });

    return () => unsub();
  }, [roomId]);

  // Hydrate newly opened WebSocket room once from Firestore data
  useEffect(() => {
    if (!joined || !mpSnapshot.connected || !mpSnapshot.selfId) return;
    if (!cloudRoom && !(cloudMural && cloudMural.length > 0)) return;
    const key = `${roomId}:${mpSnapshot.selfId}`;
    if (hydratedWsRoomRef.current === key) return;
    hydratedWsRoomRef.current = key;

    const adoptions = cloudRoom?.adoptions ?? engineRef.current?.getAdoptionsMap() ?? {};
    const exhibitionLikes = cloudRoom?.exhibitionLikes ?? mpSnapshot.exhibitionLikes;
    const sprayStrokes = cloudMural ?? engineRef.current?.getSprayStrokes() ?? [];
    const footballScores = cloudRoom?.footballScores ?? mpSnapshot.footballScores;
    const gardenHealth = cloudRoom?.gardenHealth ?? mpSnapshot.gardenHealth;
    const compostLevel = cloudRoom?.compostLevel ?? mpSnapshot.compostLevel;
    const chalkboardText =
      cloudRoom?.chalkboardText ?? mpSnapshot.adminWorld.chalkboardText;

    mpRef.current?.sendRoomHydrate({
      adoptions,
      exhibitionLikes,
      sprayStrokes,
      footballScores,
      gardenHealth,
      compostLevel,
      chalkboardText,
    });

    if (cloudRoom?.doors) {
      Object.entries(cloudRoom.doors).forEach(([grp, isOpen]) => {
        if (isOpen) {
          mpRef.current?.sendDoorToggle(grp as DoorGroup, true);
        }
      });
    }
  }, [joined, mpSnapshot.connected, mpSnapshot.selfId, roomId, cloudRoom, cloudMural, mpSnapshot.exhibitionLikes, mpSnapshot.footballScores, mpSnapshot.gardenHealth, mpSnapshot.compostLevel, mpSnapshot.adminWorld.chalkboardText]);

  // Classificação unificada (pódio 3D Top 3 + painel lateral 4º em diante + modal rolável)
  const mergedRankingEntries = useMemo(() => {
    const base = mergePodiumRankings(cloudPodium, mpSnapshot.players);
    const trimmed = playerName.trim();
    if (joined && trimmed) {
      const norm = trimmed.toLowerCase();
      const idx = base.findIndex((e) => e.name.trim().toLowerCase() === norm);
      if (idx === -1) {
        return [
          ...base,
          {
            key: norm.replace(/[^a-z0-9_-]/g, '').slice(0, 36) || 'local',
            name: trimmed,
            color: playerColor,
            score: hud.score,
            goals: hud.goals,
          },
        ].sort((a, b) => b.score - a.score || b.goals - a.goals);
      }
      if (hud.score > base[idx].score) {
        const copy = [...base];
        copy[idx] = { ...copy[idx], score: hud.score, goals: Math.max(copy[idx].goals, hud.goals), color: playerColor };
        return copy.sort((a, b) => b.score - a.score || b.goals - a.goals);
      }
    }
    return base;
  }, [cloudPodium, mpSnapshot.players, joined, playerName, playerColor, hud.score, hud.goals]);

  // Keep 3D wall podium & lateral general ranking board updated with real merged rankings
  useEffect(() => {
    engineRef.current?.updateLeaderboard(mergedRankingEntries);
  }, [mergedRankingEntries]);

  const activeIntroStep = useMemo(() => {
    if (gpsProgress.introCompleted || gpsProgress.guideSkipped) return null;
    return INTRO_TOUR_STEPS.find((s) => !gpsProgress.completedIds.includes(s.id)) ?? null;
  }, [gpsProgress]);

  // Sincroniza alvo do GPS 3D (seta flutuante e marcador discreto no destino)
  useEffect(() => {
    const canShowGps =
      !introActive && !parentsShowcaseOpen && hud.phase === 'play' && hud.mode === 'e' && !hud.photoMode;
    const target = canShowGps ? activeIntroStep ?? gpsOptionalTarget : null;
    if (target) {
      engineRef.current?.setGpsTarget({
        id: target.id,
        x: target.x,
        z: target.z,
        arriveRadius: target.arriveRadius,
      });
    } else {
      engineRef.current?.setGpsTarget(null);
      setGpsTelemetry(null);
    }
  }, [introActive, parentsShowcaseOpen, hud.phase, hud.mode, hud.photoMode, activeIntroStep, gpsOptionalTarget]);

  // Mensagem inicial de orientação ao entrar no mundo 3D pela primeira vez
  useEffect(() => {
    if (
      hud.phase === 'play' &&
      hud.mode === 'e' &&
      joined &&
      !introActive &&
      !parentsShowcaseOpen &&
      !gpsProgress.introCompleted &&
      !gpsProgress.guideSkipped &&
      !gpsOpeningShownRef.current
    ) {
      gpsOpeningShownRef.current = true;
      showToast(GPS_INTRO_OPENING_MESSAGE, 4200);
    }
  }, [hud.phase, hud.mode, joined, introActive, parentsShowcaseOpen, gpsProgress.introCompleted, gpsProgress.guideSkipped, showToast]);

  const handleCompleteGpsStepActivity = useCallback(
    (step: IntroMissionStep) => {
      const cur = gpsProgressRef.current;
      const alreadyCompleted = cur.completedIds.includes(step.id);
      const rewardKey = `activity:${step.id}`;
      const shouldReward = !cur.rewardedIds.includes(rewardKey);
      const nextCompleted = alreadyCompleted ? cur.completedIds : [...cur.completedIds, step.id];
      const nextVisited = cur.visitedIds.includes(step.id)
        ? cur.visitedIds
        : [...cur.visitedIds, step.id];
      const allDone = nextCompleted.length >= INTRO_TOUR_STEPS.length;
      const next: GpsProgressState = {
        ...cur,
        visitedIds: nextVisited,
        completedIds: nextCompleted,
        rewardedIds: shouldReward ? [...cur.rewardedIds, rewardKey] : cur.rewardedIds,
        introCompleted: cur.introCompleted || allDone,
        guideSkipped: allDone ? false : cur.guideSkipped,
      };
      gpsProgressRef.current = next;
      setGpsProgress(next);
      saveGpsProgress(playerNameRef.current, next);
      if (shouldReward) {
        engineRef.current?.awardExternalScore(step.activityReward);
      }
      if (allDone && !cur.introCompleted) {
        showToast(GPS_INTRO_COMPLETE_MESSAGE, 4800);
      } else if (shouldReward) {
        showToast(`Atividade concluída: ${step.shortLabel} (+${step.activityReward} pts)`, 2400);
      }
    },
    [showToast]
  );

  const handleSkipGpsGuide = useCallback(() => {
    setGpsProgress((prev) => {
      const next: GpsProgressState = { ...prev, guideSkipped: true };
      gpsProgressRef.current = next;
      saveGpsProgress(playerNameRef.current, next);
      return next;
    });
    showToast('Exploração livre ativa. O GPS segue disponível no canto superior esquerdo.', 2800);
  }, [showToast]);

  const handleRestartGpsGuide = useCallback(() => {
    setGpsOptionalTarget(null);
    setGpsProgress((prev) => {
      const next: GpsProgressState = {
        ...prev,
        // Mantém rewardedIds para nunca duplicar pontuação já recebida!
        visitedIds: [],
        interactedIds: [],
        completedIds: [],
        introCompleted: false,
        guideSkipped: false,
      };
      gpsProgressRef.current = next;
      saveGpsProgress(playerNameRef.current, next);
      return next;
    });
    showToast(GPS_INTRO_OPENING_MESSAGE, 3600);
  }, [showToast]);

  const buildRoomSeed = useCallback((): Omit<CloudRoomSnapshot, 'roomId' | 'ownerUid'> => {
    const snap = mpSnapshotRef.current;
    const curHud = hudRef.current;
    const adoptions =
      Object.keys(snap.adoptions).length > 0
        ? snap.adoptions
        : engineRef.current?.getAdoptionsMap() ?? {};
    return {
      adoptions,
      exhibitionLikes: snap.exhibitionLikes,
      doors: curHud.doorStates,
      footballScores: snap.footballScores,
      gardenHealth: snap.gardenHealth,
      compostLevel: snap.compostLevel,
      skyPreset: snap.adminWorld.skyPreset,
      rain: snap.adminWorld.rain,
      chalkboardText: snap.adminWorld.chalkboardText,
    };
  }, []);

  // Debounced Firestore sync for world state (adoptions, exhibitionLikes, doors, football, garden, chalkboard)
  useEffect(() => {
    if (!joined || !authUser?.emailVerified || applyingCloudRef.current) return;
    const payload = buildRoomSeed();
    const sig = JSON.stringify(payload);
    if (sig === lastSavedWorldSigRef.current) return;

    if (worldSaveTimerRef.current) clearTimeout(worldSaveTimerRef.current);
    worldSaveTimerRef.current = window.setTimeout(() => {
      const user = authUserRef.current;
      if (!user?.emailVerified) return;
      lastSavedWorldSigRef.current = sig;
      void saveRoomWorldState(roomId, user, cloudRoomRef.current?.ownerUid || '', payload).catch(
        () => {
          // Structured error logged in handleFirestoreError
        }
      );
    }, 1500);

    return () => {
      if (worldSaveTimerRef.current) clearTimeout(worldSaveTimerRef.current);
    };
  }, [
    joined,
    authUser,
    roomId,
    buildRoomSeed,
    mpSnapshot.adoptions,
    mpSnapshot.exhibitionLikes,
    mpSnapshot.footballScores,
    mpSnapshot.gardenHealth,
    mpSnapshot.compostLevel,
    mpSnapshot.adminWorld.skyPreset,
    mpSnapshot.adminWorld.rain,
    mpSnapshot.adminWorld.chalkboardText,
    hud.doorStates,
  ]);

  // Debounced Firestore sync for spray mural
  useEffect(() => {
    if (!joined || !authUser?.emailVerified || applyingCloudRef.current) return;
    const strokes = engineRef.current?.getSprayStrokes() ?? [];
    const sig = `${strokes.length}:${strokes[strokes.length - 1]?.id || ''}`;
    if (sig === lastSavedMuralSigRef.current) return;

    if (muralSaveTimerRef.current) clearTimeout(muralSaveTimerRef.current);
    muralSaveTimerRef.current = window.setTimeout(() => {
      const user = authUserRef.current;
      if (!user?.emailVerified) return;
      const latestStrokes = engineRef.current?.getSprayStrokes() ?? [];
      lastSavedMuralSigRef.current = `${latestStrokes.length}:${latestStrokes[latestStrokes.length - 1]?.id || ''}`;
      void saveRoomMural(roomId, user, latestStrokes, buildRoomSeed()).catch(() => {});
    }, 1800);

    return () => {
      if (muralSaveTimerRef.current) clearTimeout(muralSaveTimerRef.current);
    };
  }, [joined, authUser, roomId, hud.sprayCount, buildRoomSeed]);

  // Debounced Firestore sync for persistent Wall Podium
  useEffect(() => {
    if (!joined || !authUser?.emailVerified) return;
    const merged = mergePodiumRankings(cloudPodiumRef.current, mpSnapshot.players);
    if (merged.length === 0) return;
    const sig = merged
      .slice(0, 10)
      .map((e) => `${e.name}:${e.score}:${e.goals}`)
      .join('|');
    if (sig === lastSavedPodiumSigRef.current) return;

    if (podiumSaveTimerRef.current) clearTimeout(podiumSaveTimerRef.current);
    podiumSaveTimerRef.current = window.setTimeout(() => {
      const user = authUserRef.current;
      if (!user?.emailVerified) return;
      lastSavedPodiumSigRef.current = sig;
      void saveRoomPodium(roomId, user, merged, buildRoomSeed()).catch(() => {});
    }, 2400);

    return () => {
      if (podiumSaveTimerRef.current) clearTimeout(podiumSaveTimerRef.current);
    };
  }, [joined, authUser, roomId, mpSnapshot.players, hud.score, hud.goals, buildRoomSeed]);

  // Debounced Firestore sync for signed-in Google user progress
  useEffect(() => {
    if (!joined || !authUser?.emailVerified || applyingCloudRef.current) return;
    const seeds = engineRef.current?.getCollectedSeedsList() ?? [];
    const sig = JSON.stringify({
      name: playerName,
      color: playerColor,
      gender: playerGender,
      score: hud.score,
      goals: hud.goals,
      seeds: seeds.length,
      liked: likedProjects.length,
      missions: hud.missions.length,
      stamps: hud.stamps.length,
    });
    if (sig === lastSavedUserSigRef.current) return;

    if (userSaveTimerRef.current) clearTimeout(userSaveTimerRef.current);
    userSaveTimerRef.current = window.setTimeout(() => {
      const user = authUserRef.current;
      if (!user?.emailVerified) return;
      lastSavedUserSigRef.current = sig;
      void saveUserCloudProgress(user, {
        displayName: playerName.trim() || user.displayName || 'Visitante',
        shirtColor: playerColor,
        gender: playerGender,
        score: hud.score,
        goals: hud.goals,
        seedsCollected: engineRef.current?.getCollectedSeedsList() ?? [],
        likedProjects,
        missions: hud.missions,
        stamps: hud.stamps,
      }).catch(() => {});
    }, 2000);

    return () => {
      if (userSaveTimerRef.current) clearTimeout(userSaveTimerRef.current);
    };
  }, [
    joined,
    authUser,
    playerName,
    playerColor,
    playerGender,
    hud.score,
    hud.goals,
    hud.seedsCollected,
    hud.missions,
    hud.stamps,
    likedProjects,
  ]);

  const handleModeChange = (m: NavMode) => {
    engineRef.current?.unlockAudio();
    engineRef.current?.setMode(m, m === 'e');
    if (m === 'e') {
      setPresentationOpen(false);
    }
  };

  const handleCameraPreset = (preset: CameraPresetKey) => {
    engineRef.current?.applyCameraPreset(preset);
    setPresentationOpen(false);
  };

  const handleSelectShowcaseSpace = (idx: number) => {
    setPresentationIndex(idx);
    const space = SHOWCASE_SPACES[idx];
    if (space) {
      engineRef.current?.flyToShowcaseSpace(space.id);
    }
  };

  const handleTogglePresentation = () => {
    const next = !presentationOpen;
    setPresentationAutoPlay(false);
    setPresentationOpen(next);
    if (next) {
      setActivitiesOpen(false);
      setModal(null);
      const targetIdx = hud.nearbySpaceId
        ? Math.max(
            0,
            SHOWCASE_SPACES.findIndex((s) => s.id === hud.nearbySpaceId)
          )
        : presentationIndex;
      setPresentationIndex(targetIdx);
      const space = SHOWCASE_SPACES[targetIdx] || SHOWCASE_SPACES[0];
      if (hud.mode === 'o') {
        engineRef.current?.flyToShowcaseSpace(space.id);
      }
    }
  };

  const handleStartTour = () => {
    tourPointsRef.current = 0;
    setActivitiesOpen(false);
    setPresentationOpen(false);
    setModal(null);
    engineRef.current?.startTourStop(0);
  };

  const handleAnswerTour = (stopIndex: number, optionIndex: number) => {
    const stop = TOUR_STOPS[stopIndex];
    if (!stop) return;
    const correct = optionIndex === stop.a;
    if (correct) {
      tourPointsRef.current += 10;
      engineRef.current?.awardTourPoints(10);
    }
    setModal({
      type: 'tour_feedback',
      stopIndex,
      correct,
      explanation: stop.e,
      tourPoints: tourPointsRef.current,
    });
  };

  const handleNextTourStop = (nextIndex: number) => {
    if (nextIndex < TOUR_STOPS.length) {
      setModal(null);
      engineRef.current?.startTourStop(nextIndex);
    } else {
      setModal({ type: 'tour_done', tourPoints: tourPointsRef.current });
    }
  };

  const handleAdoptTire = (index: number, rawName: string) => {
    const saved = engineRef.current?.applyTireAdoption(index, rawName, true) ?? null;
    if (saved) {
      mpRef.current?.sendAdoptTire(index, saved);
      setModal({ type: 'tire', index, currentAdoption: saved });
      showToast(`Pneu ${index + 1} adotado por ${saved}`);
    }
  };

  const handleWriteChalkboard = (text: string) => {
    mpRef.current?.sendChalkboardWrite(text);
    engineRef.current?.completeMission('escola');
  };

  const handleLikeExhibition = (projectId: string) => {
    if (likedProjects.includes(projectId)) return;
    const next = [...likedProjects, projectId];
    setLikedProjects(next);
    try {
      localStorage.setItem('horta_liked_projects', JSON.stringify(next));
    } catch {
      // Ignore
    }
    engineRef.current?.addScore(5);
    mpRef.current?.sendExhibitionLike(projectId);
    showToast('Estrela enviada ao projeto! +5 pts');
  };

  const handleSetExhibitionImage = (projectId: string, dataUrl: string) => {
    if (!hudRef.current.isAdmin) return;
    const isCleared = !dataUrl || dataUrl === EXHIBITION_IMAGE_CLEARED;
    engineRef.current?.setExhibitionImage(projectId, isCleared ? null : dataUrl);
    mpRef.current?.sendExhibitionImage(projectId, dataUrl);
    try {
      const storageKey = `horta_exhibition_images_${roomId}`;
      const existing = JSON.parse(localStorage.getItem(storageKey) || '{}') as Record<
        string,
        string
      >;
      if (dataUrl) existing[projectId] = dataUrl;
      else delete existing[projectId];
      localStorage.setItem(storageKey, JSON.stringify(existing));
    } catch {
      // Ignore
    }
    showToast(isCleared ? 'Imagem removida do quadro.' : 'Imagem adicionada ao quadro!');
  };

  const handleCompostChallengeComplete = (correctCount: number) => {
    const bonus = Math.max(4, correctCount * 4);
    engineRef.current?.addScore(bonus);
    engineRef.current?.completeMission('horta');
    mpRef.current?.sendCompostChallenge();
    showToast(`Desafio da composteira concluído! +${bonus} pts`);
  };

  const persistSkinColor = (hex: string) => {
    try {
      localStorage.setItem('horta_player_skin', hex);
    } catch {
      // Ignore
    }
  };

  const handleUpdateProfile = (
    nextName: string,
    nextColor: string,
    nextGender: AvatarGender,
    nextSkinColor: string = playerSkinColorRef.current
  ) => {
    setPlayerName(nextName);
    setPlayerColor(nextColor);
    setPlayerGender(nextGender);
    setPlayerSkinColor(nextSkinColor);
    persistSkinColor(nextSkinColor);
    engineRef.current?.setLocalProfile({
      name: nextName,
      color: nextColor,
      skinColor: nextSkinColor,
      gender: nextGender,
    });
    mpRef.current?.sendProfile({
      name: nextName.trim() || 'Visitante',
      color: nextColor,
      gender: nextGender,
    });
  };

  const handleOpenSwitchVisitor = () => {
    setActivitiesOpen(false);
    setPresentationOpen(false);
    setModal(null);
    setJoinModalOpen(true);
  };

  const handleOpenParentsShowcase = useCallback(() => {
    if (!hudRef.current.isAdmin) return;
    engineRef.current?.exitPointerLock();
    setActivitiesOpen(false);
    setAdminModalOpen(false);
    setFootballModalOpen(false);
    setShareOpen(false);
    setSettingsOpen(false);
    setPresentationAutoPlay(false);
    setPresentationOpen(false);
    setControlsGuideOpen(false);
    setModal(null);
    setCapturedPhotoUrl(null);
    setJoinModalOpen(false);
    setIntroFollowUpJoin(false);
    setIntroActive(false);
    setParentsShowcaseOpen(true);
  }, []);

  const handleEndSession = useCallback(() => {
    engineRef.current?.exitPointerLock();
    setActivitiesOpen(false);
    setAdminModalOpen(false);
    setParentsShowcaseOpen(false);
    setFootballModalOpen(false);
    setShareOpen(false);
    setSettingsOpen(false);
    setPresentationAutoPlay(false);
    setPresentationOpen(false);
    setControlsGuideOpen(false);
    setModal(null);
    setCapturedPhotoUrl(null);
    setJoinModalOpen(false);
    setGoalCelebration(null);
    setSaveCelebration(null);
    setAreaBanner(null);
    setToast(null);
    setScoreGainBadge(null);
    setGpsOptionalTarget(null);
    setGpsTelemetry(null);
    setGpsQuizOpen(false);
    gpsOpeningShownRef.current = false;
    lastBannerSpaceRef.current = null;
    tourPointsRef.current = 0;
    controlsGuideAutoShownRef.current = false;

    mpRef.current?.sendProfile({
      name: 'Visitante',
      active: false,
      resetSession: true,
    });

    setCurtainDark(true);
    if (curtainTimerRef.current) clearTimeout(curtainTimerRef.current);
    curtainTimerRef.current = window.setTimeout(() => {
      engineRef.current?.returnToStartScreen(true);
      setPlayerName('');
      setJoined(false);
      setIntroFollowUpJoin(false);
      setIntroActive(false);
      setMpSnapshot((prev) => ({
        ...prev,
        connected: false,
        selfId: null,
        isAdmin: false,
      }));
      window.setTimeout(() => {
        setCurtainDark(false);
      }, 100);
    }, 260);
  }, []);

  const handleVisitorJoin = (opts: {
    name: string;
    color: string;
    skinColor: string;
    gender: AvatarGender;
    startTour: boolean;
  }) => {
    const switching = joined;
    setPlayerName(opts.name);
    setPlayerColor(opts.color);
    setPlayerSkinColor(opts.skinColor);
    persistSkinColor(opts.skinColor);
    setPlayerGender(opts.gender);
    setJoinModalOpen(false);
    setPresentationOpen(false);
    setActivitiesOpen(false);
    engineRef.current?.unlockAudio();
    engineRef.current?.setLocalProfile({
      name: opts.name,
      color: opts.color,
      skinColor: opts.skinColor,
      gender: opts.gender,
    });

    if (switching) {
      tourPointsRef.current = 0;
      engineRef.current?.resetVisitorProgress();
      mpRef.current?.sendProfile({
        name: opts.name,
        color: opts.color,
        gender: opts.gender,
        active: false,
        resetSession: true,
      });
    } else {
      setJoined(true);
    }

    // Smooth dark fade -> illuminate into tour or gate cutscene
    setCurtainDark(true);
    if (curtainTimerRef.current) clearTimeout(curtainTimerRef.current);
    curtainTimerRef.current = window.setTimeout(() => {
      if (opts.startTour) {
        engineRef.current?.startTourCutscene();
      } else {
        engineRef.current?.startGateEntryCutscene();
      }
      window.setTimeout(() => {
        setCurtainDark(false);
      }, 120);
    }, 450);
  };

  const handleSendPose = (pose: AvatarPose, bubble: string) => {
    mpRef.current?.sendPose(pose, bubble);
    engineRef.current?.showLocalPose(pose, bubble);
  };

  const handleTogglePhotoMode = useCallback(() => {
    const next = !hudRef.current.photoMode;
    setPresentationOpen(false);
    setActivitiesOpen(false);
    engineRef.current?.setPhotoMode(next);
    if (next) {
      showToast('Arraste para girar a câmera e tirar foto.');
    }
  }, [showToast]);

  const handleCapturePhoto = () => {
    const url = engineRef.current?.capturePhoto();
    if (!url) {
      showToast('Não foi possível capturar a foto agora.');
      return;
    }
    const stamp = new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-');
    triggerImageDownload(url, `cultivando-o-futuro-${stamp}.png`);
    setCapturedPhotoUrl(url);
    showToast('Foto salva!');
  };

  const handleChangeAudioSettings = (patch: Partial<AudioSettings>) => {
    const updated =
      engineRef.current?.setAudioSettings(patch) ?? {
        ...audioSettings,
        ...patch,
      };
    setAudioSettings(updated);
    if (!updated.muted) {
      engineRef.current?.unlockAudio();
    }
  };

  const handleTestSfx = () => {
    engineRef.current?.unlockAudio();
    engineRef.current?.playUiClick();
  };

  // Fetch current global CULTIVANDO FM snapshot on initial load so visitors hear music right away
  useEffect(() => {
    let active = true;
    fetch('/api/radio/state')
      .then((r) => (r.ok ? (r.json() as Promise<RadioStateSnapshot>) : null))
      .then((snap) => {
        if (!active || !snap || !Array.isArray(snap.catalog)) return;
        setMpSnapshot((prev) => {
          if (prev.radio.serverNow > 0 && prev.radio.updatedAt >= snap.updatedAt) return prev;
          return { ...prev, radio: snap };
        });
      })
      .catch(() => {
        // WebSocket sync will still deliver authoritative radio state on connect
      });
    return () => {
      active = false;
    };
  }, []);

  // Initialize & dispose single-instance synchronized HTML5 audio player (zero overlap)
  useEffect(() => {
    const player = new DirectRadioPlayer({
      onStatusChange: (info) => setRadioPlayerStatus(info),
      onDurationDetected: (trackId, durationMs) => {
        mpRef.current?.sendRadioReportDuration(trackId, durationMs);
      },
      onTrackEnded: (trackId) => {
        mpRef.current?.sendRadioTrackEnded(trackId);
      },
    });
    radioPlayerRef.current = player;
    return () => {
      player.dispose();
      radioPlayerRef.current = null;
    };
  }, []);

  // Synchronize player position & track with authoritative server radio snapshot
  useEffect(() => {
    void radioPlayerRef.current?.sync(mpSnapshot.radio, radioMuted);
  }, [mpSnapshot.radio, radioMuted]);

  // Keep YouTube embed URL stable across unrelated radio:state snapshots (prevents mid-song reloads)
  const currentRadioTrack = mpSnapshot.radio.catalog.find(
    (item) => item.id === mpSnapshot.radio.currentTrackId
  );
  const currentRadioYtId =
    currentRadioTrack?.source === 'youtube' &&
    currentRadioTrack.youtubeId &&
    /^[a-zA-Z0-9_-]{11}$/.test(currentRadioTrack.youtubeId)
      ? currentRadioTrack.youtubeId
      : null;
  const currentRadioTitle = currentRadioTrack?.title ?? '';

  const activeYoutubeRadio = useMemo(() => {
    if (radioMuted || !mpSnapshot.radio.isPlaying || !currentRadioYtId || !mpSnapshot.radio.currentTrackId) {
      return null;
    }
    const startSec = Math.max(
      0,
      Math.floor(
        computeSyncedPositionMs(mpSnapshot.radio, mpSnapshot.radio.serverNow || Date.now()) / 1000
      )
    );
    return {
      key: `yt-radio-${mpSnapshot.radio.currentTrackId}-${currentRadioYtId}-${mpSnapshot.radio.startedAt}`,
      title: currentRadioTitle,
      src: `https://www.youtube-nocookie.com/embed/${currentRadioYtId}?autoplay=1&rel=0&start=${startSec}`,
    };
    // Intentionally omit serverNow/catalog reorder updates so active playback never restarts mid-song
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    radioMuted,
    mpSnapshot.radio.isPlaying,
    mpSnapshot.radio.currentTrackId,
    currentRadioYtId,
    mpSnapshot.radio.startedAt,
    mpSnapshot.radio.pausedPositionMs,
  ]);

  const handleToggleRadioMute = () => {
    if (!radioMuted && radioPlayerStatus.status === 'needs_interaction') {
      void radioPlayerRef.current?.activateFromUserGesture();
      showToast('Áudio da CULTIVANDO FM liberado.');
      return;
    }
    const next = !radioMuted;
    setRadioMuted(next);
    radioPlayerRef.current?.setLocalMuted(next);
    try {
      localStorage.setItem('horta_radio_muted', next ? '1' : '0');
    } catch {
      // Ignore storage error
    }
    if (!next) {
      void radioPlayerRef.current?.activateFromUserGesture();
    }
    showToast(
      next
        ? 'Rádio silenciada só para você (sons do jogo mantidos).'
        : mpSnapshot.radio.catalog.length > 0
          ? 'Áudio da CULTIVANDO FM ativado.'
          : 'Áudio da rádio ativado (aguardando músicas do administrador).'
    );
  };

  const handleRadioAction = (action: string, payload: Record<string, unknown> = {}) => {
    if (!hudRef.current.isAdmin) {
      showToast('Apenas administradores podem controlar a CULTIVANDO FM.');
      return;
    }
    mpRef.current?.sendRadioAction(action, payload);
  };

  const handleAdminAction = (action: string, payload: Record<string, unknown> = {}) => {
    if (action === 'summon_all' || action === 'teleport_player') {
      const pos = engineRef.current?.getCurrentPosition();
      mpRef.current?.sendAdminAction(action, {
        ...payload,
        x: pos?.x ?? 14.2,
        z: pos?.z ?? 57.5,
      });
      showToast(action === 'summon_all' ? 'Turma chamada até você.' : 'Visitante teleportado.');
      return;
    }
    if (action === 'fireworks') {
      const pos = engineRef.current?.getCurrentPosition();
      engineRef.current?.launchFireworks(pos?.x, pos?.z);
      mpRef.current?.sendAdminAction('fireworks', {
        x: pos?.x ?? 14.2,
        z: pos?.z ?? 57.5,
      });
      return;
    }
    if (action === 'grant_spray_all') {
      engineRef.current?.grantLocalSpray(false);
    } else if (action === 'reset_seeds') {
      engineRef.current?.resetGoldenSeeds(false);
    } else if (action === 'ring_bell') {
      engineRef.current?.triggerRemoteSchoolBell();
    }
    mpRef.current?.sendAdminAction(action, payload);
  };

  const handleFullscreen = () => {
    const el = document.documentElement;
    if (!document.fullscreenElement) {
      (el.requestFullscreen ? el.requestFullscreen() : Promise.reject()).catch(() =>
        showToast('Tela cheia bloqueada pelo navegador.')
      );
    } else {
      document.exitFullscreen?.().catch(() => {});
    }
  };

  const handleRotateScreen = async () => {
    const wantLandscape = window.innerHeight >= window.innerWidth;
    const ori = screen.orientation as ScreenOrientation & {
      lock?: (orientation: 'landscape' | 'portrait' | 'any') => Promise<void>;
      unlock?: () => void;
    };

    try {
      if (wantLandscape && !document.fullscreenElement && document.documentElement.requestFullscreen) {
        await document.documentElement.requestFullscreen().catch(() => {});
      }
      if (ori && typeof ori.lock === 'function') {
        await ori.lock(wantLandscape ? 'landscape' : 'portrait');
        engineRef.current?.refreshLayout();
        showToast(wantLandscape ? 'Tela virada de lado.' : 'Tela em pé.');
        return;
      }
    } catch {
      // Fallback
    }

    if (!wantLandscape && document.fullscreenElement) {
      document.exitFullscreen?.().catch(() => {});
    }
    engineRef.current?.refreshLayout();
    showToast('Gire o aparelho para alternar a orientação.');
  };

  const handleSignInGoogle = async () => {
    try {
      const user = await signInWithGooglePopup();
      showToast(`Conectado como ${user.email || user.displayName || 'Visitante'}!`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : '';
      if (msg.includes('popup-closed-by-user')) return;
      if (msg.includes('popup-blocked')) {
        showToast('Permita pop-ups para entrar com Google.');
      } else {
        showToast('Não foi possível conectar com Google agora.');
      }
    }
  };

  const handleSignOutGoogle = async () => {
    try {
      await signOutFirebase();
      showToast('Desconectado da conta Google.');
    } catch {
      showToast('Erro ao sair da conta.');
    }
  };

  const handleSaveCloudNow = async () => {
    const user = authUserRef.current;
    if (!user) {
      await handleSignInGoogle();
      return;
    }
    if (!user.emailVerified) {
      showToast('Verifique seu e-mail Google para salvar na nuvem.');
      return;
    }
    setCloudSaving(true);
    try {
      const seed = buildRoomSeed();
      const strokes = engineRef.current?.getSprayStrokes() ?? [];
      const merged = mergePodiumRankings(cloudPodiumRef.current, mpSnapshotRef.current.players);
      await Promise.all([
        saveRoomWorldState(roomId, user, cloudRoomRef.current?.ownerUid || '', seed),
        saveRoomMural(roomId, user, strokes, seed),
        saveRoomPodium(roomId, user, merged, seed),
        saveUserCloudProgress(user, {
          displayName: playerNameRef.current.trim() || user.displayName || 'Visitante',
          shirtColor: playerColorRef.current,
          gender: playerGenderRef.current,
          score: hudRef.current.score,
          goals: hudRef.current.goals,
          seedsCollected: engineRef.current?.getCollectedSeedsList() ?? [],
          likedProjects: likedProjectsRef.current,
          missions: hudRef.current.missions,
          stamps: hudRef.current.stamps,
        }),
      ]);
      showToast('Mapa, pinturas e pódio salvos na nuvem!');
    } catch {
      showToast('Não foi possível salvar agora.');
    } finally {
      setCloudSaving(false);
    }
  };

  const activeAnnouncement =
    hud.phase === 'play' &&
    mpSnapshot.adminWorld.announcement &&
    mpSnapshot.adminWorld.announcementAt > dismissedAnnounceAt
      ? mpSnapshot.adminWorld.announcement
      : '';

  const unreadChat = Math.max(0, mpSnapshot.chat.length - seenChatCount);

  return (
    <div className="fixed inset-0 w-full h-[100dvh] overflow-hidden bg-[#dfe9d3] dark:bg-[#1d2a19] select-none">
      {/* Isolated WebGL Viewport */}
      <div ref={mountRef} className="absolute inset-0 w-full h-full touch-none" />

      {/* Graceful WebGL Context Loss Fallback */}
      {contextLost && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#dfe9d3] dark:bg-[#1d2a19] text-[#1f2e18] dark:text-[#e6eedb] p-6 text-center">
          <div className="max-w-md space-y-2">
            <h2 className="font-[var(--font-display)] font-bold text-xl">
              Renderização 3D pausada
            </h2>
            <p className="text-sm opacity-80">
              O contexto WebGL foi interrompido pelo navegador. Recarregue a página se a imagem não retornar automaticamente.
            </p>
          </div>
        </div>
      )}

      {/* Cinematic Animated Opening Presentation (lazy-loaded on demand; supports Admin-only continuous TV loop) */}
      {(introActive || (parentsShowcaseOpen && hud.isAdmin)) && (
        <Suspense fallback={null}>
          <PresentationManager
            active={introActive || (parentsShowcaseOpen && hud.isAdmin)}
            engineRef={engineRef}
            initialMuted={soundMuted}
            initialLoop={parentsShowcaseOpen && hud.isAdmin}
            isAdmin={hud.isAdmin}
            tvMode={parentsShowcaseOpen && hud.isAdmin}
            ctaLabel={
              introFollowUpJoin && !parentsShowcaseOpen && !joined
                ? 'ESCOLHER PERSONAGEM'
                : undefined
            }
            restoreRoofVisible={telhadoVisible}
            restoreSombriteVisible={sombriteVisible}
            restoreLabelsVisible={labelsVisible}
            onComplete={() => {
              const shouldOpenJoin = introFollowUpJoin && !parentsShowcaseOpen && !joined;
              setIntroActive(false);
              setParentsShowcaseOpen(false);
              setIntroFollowUpJoin(false);
              if (shouldOpenJoin) {
                setJoinModalOpen(true);
              }
            }}
          />
        </Suspense>
      )}

      {/* Clean Botanical Start Screen (CULTIVANDO O FUTURO), Gear Settings & Tour Curtain */}
      <StartOverlay
        phase={hud.phase}
        hiddenByIntro={introActive || parentsShowcaseOpen}
        joinModalOpen={joinModalOpen}
        settingsOpen={settingsOpen}
        curtainDark={curtainDark}
        tourCaption={tourCaption}
        tourIndex={tourIndex}
        tourTotal={tourTotal}
        qualityMode={hud.qualityMode}
        effectiveQuality={hud.effectiveQuality}
        shadowsEnabled={hud.shadowsEnabled}
        cameraSettings={hud.cameraSettings}
        pointerLockSupported={hud.pointerLockSupported}
        pointerLockFailed={hud.pointerLockFailed}
        dark={dark}
        audioSettings={audioSettings}
        isMobileTouch={isMobileTouch}
        isLandscape={isLandscape}
        isAdmin={hud.isAdmin}
        onPressPlay={() => {
          engineRef.current?.unlockAudio();
          engineRef.current?.playUiClick();
          void radioPlayerRef.current?.activateFromUserGesture();
          setSettingsOpen(false);
          setCurtainDark(true);
          if (curtainTimerRef.current) clearTimeout(curtainTimerRef.current);
          curtainTimerRef.current = window.setTimeout(() => {
            setIntroFollowUpJoin(true);
            setIntroActive(true);
            curtainTimerRef.current = window.setTimeout(() => {
              setCurtainDark(false);
            }, 140);
          }, 220);
        }}
        onOpenParentsShowcase={hud.isAdmin ? handleOpenParentsShowcase : undefined}
        onReplayIntro={() => {
          setSettingsOpen(false);
          setJoinModalOpen(false);
          setIntroFollowUpJoin(false);
          setIntroActive(true);
        }}
        onOpenSettings={() => {
          engineRef.current?.unlockAudio();
          engineRef.current?.playUiClick();
          setSettingsOpen(true);
        }}
        onCloseSettings={() => setSettingsOpen(false)}
        onSkipTour={() => engineRef.current?.skipTourToGate()}
        onChangeQualityMode={(mode: QualityMode) => engineRef.current?.setQualityMode(mode)}
        onToggleShadows={(enabled: boolean) => engineRef.current?.setShadowsEnabled(enabled)}
        onChangeCameraSettings={(patch: Partial<CameraSettings>) =>
          engineRef.current?.setCameraSettings(patch)
        }
        onResetCameraSettings={() => {
          engineRef.current?.resetCameraSettings();
          showToast('Configurações de câmera restauradas.');
        }}
        onToggleDark={() => setDark((d) => !d)}
        onChangeAudioSettings={handleChangeAudioSettings}
        onTestSfx={handleTestSfx}
        onFullscreen={handleFullscreen}
        onRotateScreen={handleRotateScreen}
      />

      {/* Live Chat Pill & Expandable Feed */}
      <LiveChatOverlay
        visible={
          !introActive &&
          !parentsShowcaseOpen &&
          hud.phase === 'play' &&
          !activitiesOpen &&
          !hud.photoMode
        }
        messages={mpSnapshot.chat}
        playersCount={mpSnapshot.players.length}
        onSendChat={(text) => mpRef.current?.sendChat(text)}
      />

      {/* Minimal Top HUD: Unboxed Area Banner, Admin, End Session & Menu Buttons */}
      {!parentsShowcaseOpen && (
        <TopBar
          hud={hud}
          areaBanner={toast ? null : areaBanner}
          unreadChat={unreadChat}
          activitiesOpen={activitiesOpen}
          radioMuted={radioMuted}
          radioPlaying={mpSnapshot.radio.isPlaying && Boolean(mpSnapshot.radio.currentTrackId)}
          radioTrackLabel={(() => {
            const t = mpSnapshot.radio.catalog.find(
              (item) => item.id === mpSnapshot.radio.currentTrackId
            );
            return t ? `${t.title} — ${t.artist}` : null;
          })()}
          radioNeedsInteraction={radioPlayerStatus.status === 'needs_interaction'}
          onToggleRadioMute={handleToggleRadioMute}
          onToggleActivities={() => {
            setActivitiesOpen((o) => !o);
            setModal(null);
            setAdminModalOpen(false);
          }}
          onOpenAdmin={() => {
            setActivitiesOpen(false);
            setModal(null);
            setAdminModalOpen(true);
          }}
          onEndSession={handleEndSession}
        />
      )}

      {/* Global Admin Announcement Banner (explicit admin broadcast only) */}
      {activeAnnouncement && (
        <div className="fixed top-16 left-1/2 -translate-x-1/2 z-35 w-[min(480px,92vw)] bg-[#f6ecd2] dark:bg-[#232012] text-[#1f2e18] dark:text-[#fef3c7] border-2 border-[#d4a017] rounded-2xl px-4 py-2.5 shadow-xl flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 min-w-0">
            <Megaphone className="w-4 h-4 text-[#b8860b] dark:text-[#facc15] shrink-0" />
            <span className="text-xs sm:text-sm font-bold truncate">{activeAnnouncement}</span>
          </div>
          <button
            type="button"
            onClick={() => setDismissedAnnounceAt(mpSnapshot.adminWorld.announcementAt)}
            aria-label="Dispensar anúncio"
            className="w-6 h-6 rounded-md flex items-center justify-center hover:bg-black/10 cursor-pointer shrink-0"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Frozen Notice for Visitors */}
      {hud.phase === 'play' && hud.frozen && (
        <div className="fixed top-16 left-1/2 -translate-x-1/2 z-30 pointer-events-none bg-[#991b1b] text-white px-4 py-2 rounded-xl text-xs font-bold shadow-lg flex items-center gap-2">
          <PauseCircle className="w-4 h-4" />
          <span>Movimentação pausada pelo apresentador</span>
        </div>
      )}

      {/* Personal Feedback Toast (Zero Spam: Own actions only) */}
      {toast && hud.phase === 'play' && (
        <div className="fixed top-14 left-1/2 -translate-x-1/2 z-40 pointer-events-none bg-[#0b1b13]/95 text-[#f5efe2] border border-[#86efac]/45 px-4 py-2 rounded-xl text-xs font-semibold shadow-lg text-center max-w-[min(520px,90vw)] leading-snug">
          {toast}
        </div>
      )}

      {/* Discreet animated score gain readout (+pts) */}
      {scoreGainBadge && hud.phase === 'play' && !introActive && !parentsShowcaseOpen && (
        <div
          key={scoreGainBadge.id}
          aria-live="polite"
          className="fixed top-[58px] right-4 z-40 pointer-events-none rounded-lg border border-[#e9c46a]/65 bg-[#0b1b13]/94 px-2.5 py-1 font-[var(--font-mono)] text-xs font-extrabold tabular-nums text-[#e9c46a] shadow-lg transition-all duration-300"
        >
          +{scoreGainBadge.delta} pts
        </div>
      )}

      {/* Mini Presentation Slide Deck (lazy-loaded on demand from Menu drawer) */}
      {presentationOpen && (
        <Suspense fallback={null}>
          <PresentationCard
            open={presentationOpen}
            currentIndex={presentationIndex}
            initialAutoPlay={presentationAutoPlay}
            onSelectIndex={handleSelectShowcaseSpace}
            onWalkHere={(x, z) => {
              setPresentationAutoPlay(false);
              setPresentationOpen(false);
              engineRef.current?.teleportTo(x, z);
            }}
            onStartWalking={() => {
              setPresentationAutoPlay(false);
              setPresentationOpen(false);
              engineRef.current?.setMode('e', true);
            }}
            onClose={() => {
              setPresentationAutoPlay(false);
              setPresentationOpen(false);
            }}
          />
        </Suspense>
      )}

      {/* Bottom Dock (Only when in Mapa 3D Orbit Mode during play) */}
      {!introActive && !parentsShowcaseOpen && hud.phase === 'play' && hud.mode === 'o' && (
        <ControlDock
          hud={hud}
          onCameraPreset={handleCameraPreset}
          onToggleDoor={(grp: DoorGroup) => engineRef.current?.toggleDoorGroup(grp)}
          onToggleAllDoors={() => engineRef.current?.toggleAllDoors()}
          onStartTour={handleStartTour}
          onOpenPresentation={handleTogglePresentation}
        />
      )}

      {/* GPS Navigation & Guided Initial Exploration HUD */}
      <GpsGuideHud
        visible={
          !introActive &&
          !parentsShowcaseOpen &&
          hud.phase === 'play' &&
          hud.mode === 'e' &&
          !hud.photoMode &&
          !activitiesOpen &&
          !adminModalOpen &&
          modal === null
        }
        isTouchDevice={isMobileTouch}
        introCompleted={gpsProgress.introCompleted}
        guideSkipped={gpsProgress.guideSkipped}
        activeIntroStep={activeIntroStep}
        completedStepIds={gpsProgress.completedIds}
        visitedStepIds={gpsProgress.visitedIds}
        interactedStepIds={gpsProgress.interactedIds}
        optionalTarget={gpsOptionalTarget}
        telemetry={gpsTelemetry}
        onCompleteStepActivity={handleCompleteGpsStepActivity}
        onSkipGuide={handleSkipGpsGuide}
        onRestartGuide={handleRestartGpsGuide}
        onSelectOptionalTarget={(wp) => {
          setGpsOptionalTarget(wp);
          if (wp) {
            showToast(`GPS apontando para: ${wp.label}`, 1800);
          }
        }}
        onQuizOpenChange={setGpsQuizOpen}
      />

      {/* Multi-Touch & Desktop First-Person HUD Controls */}
      <ExploreControls
        visible={!introActive && !parentsShowcaseOpen && hud.phase === 'play' && hud.mode === 'e'}
        showTouchControls={isMobileTouch}
        modalOpen={modal !== null || gpsQuizOpen}
        contextAction={hud.contextAction}
        hasSpray={hud.hasSpray}
        sprayActive={hud.sprayActive}
        sprayMode={hud.sprayMode}
        sprayColor={hud.sprayColor}
        spraySize={hud.spraySize}
        sprayDensity={hud.sprayDensity}
        sprayContinuous={hud.sprayContinuous}
        canUndoSpray={hud.canUndoSpray}
        activeCourt={hud.activeCourt}
        nearbyBallDist={hud.nearbyBallDist}
        sureGoalReady={hud.sureGoalReady}
        ownGoalAimed={hud.ownGoalAimed}
        pointerLocked={hud.pointerLocked}
        touchpadGlideActive={hud.touchpadGlideActive}
        sprinting={hud.sprinting}
        isSitting={hud.isSitting}
        footballTeam={hud.footballTeam}
        footballPosition={hud.footballPosition}
        footballScores={hud.footballScores}
        photoMode={hud.photoMode}
        isReacting={hud.isReacting}
        isAdmin={hud.isAdmin}
        adminFly={hud.adminFly}
        onJoystickMove={(x, y) => engineRef.current?.setJoystick(x, y)}
        onJump={() => engineRef.current?.jump()}
        onToggleSprint={() => engineRef.current?.toggleSprint()}
        onKickBall={(kickType) => engineRef.current?.kickNearestBall(kickType)}
        onGoalkeeperDive={(dir) => engineRef.current?.goalkeeperDive(dir)}
        onStandUp={() => engineRef.current?.standUp()}
        onVerticalMove={(dir) => engineRef.current?.setVerticalMove(dir)}
        onTriggerContextAction={() => engineRef.current?.triggerContextAction()}
        onOpenFootballModal={(courtIndex) => {
          setActivitiesOpen(false);
          setFootballModalCourt(courtIndex);
          setFootballModalOpen(true);
        }}
        onSendPose={handleSendPose}
        onCancelReaction={() => {
          engineRef.current?.cancelReaction();
          mpRef.current?.sendPose('none', '');
        }}
        onToggleSpray={() => engineRef.current?.setSprayActive(!hud.sprayActive)}
        onSelectSprayColor={(hex) => engineRef.current?.setSprayColor(hex)}
        onChangeSprayMode={(mode) => engineRef.current?.setSprayMode(mode)}
        onChangeSpraySize={(size) => engineRef.current?.setSpraySize(size)}
        onChangeSprayDensity={(density) => engineRef.current?.setSprayDensity(density)}
        onChangeSprayContinuous={(cont) => engineRef.current?.setSprayContinuous(cont)}
        onUndoSpray={() => engineRef.current?.undoLastSprayStroke()}
        onMobileSprayHold={(active) => engineRef.current?.setMobileSprayHold(active)}
        onTogglePhotoMode={handleTogglePhotoMode}
        onCapturePhoto={handleCapturePhoto}
        onFlipPhotoAngle={() => engineRef.current?.flipPhotoAngle()}
        onTapWorld={(x, y) => engineRef.current?.tapAtScreenPoint(x, y)}
      />

      {/* Chromebook / Desktop First-Person Controls Guide & Touchpad Capture Cue */}
      <ControlsGuidePanel
        visible={
          !introActive &&
          !parentsShowcaseOpen &&
          !isMobileTouch &&
          hud.phase === 'play' &&
          hud.mode === 'e' &&
          !hud.photoMode
        }
        expanded={controlsGuideOpen}
        pointerLocked={hud.pointerLocked}
        touchpadGlideActive={hud.touchpadGlideActive}
        pointerLockSupported={hud.pointerLockSupported}
        pointerLockFailed={hud.pointerLockFailed}
        hideCaptureHint={hasOverlayOpen || (hud.hasSpray && hud.sprayActive)}
        onActivateCamera={() => {
          setControlsGuideOpen(false);
          try {
            localStorage.setItem(CONTROLS_GUIDE_SEEN_KEY, '1');
          } catch {
            // Ignore
          }
          // Synchronously unblock input inside the real click gesture so Pointer Lock succeeds
          engineRef.current?.setInputBlocked(false);
          if (hudRef.current.pointerLockSupported && !hudRef.current.pointerLockFailed && hudRef.current.cameraSettings.pointerLockAuto) {
            engineRef.current?.requestPointerLock();
          } else {
            engineRef.current?.setTouchpadGlideActive(true);
          }
        }}
        onToggleGlideFallback={() => {
          const next = !hudRef.current.touchpadGlideActive;
          engineRef.current?.setInputBlocked(false);
          engineRef.current?.setTouchpadGlideActive(next);
          if (next) {
            showToast('Deslize livre ativado. Pressione ESC para soltar.');
          }
        }}
        onMinimize={() => setControlsGuideOpen(false)}
        onDismissForever={() => {
          setControlsGuideOpen(false);
          try {
            localStorage.setItem(CONTROLS_GUIDE_SEEN_KEY, '1');
          } catch {
            // Ignore
          }
        }}
        onOpenExpanded={() => {
          setActivitiesOpen(false);
          setControlsGuideOpen(true);
        }}
        onOpenCameraSettings={() => {
          setControlsGuideOpen(false);
          setRequestedDrawerTab('ambiente');
          setRequestedSettingsCategory('camera');
          setActivitiesOpen(true);
        }}
      />

      {/* Unified Menu Drawer */}
      <ActivitiesDrawer
        open={activitiesOpen}
        onClose={() => setActivitiesOpen(false)}
        role={role}
        hud={hud}
        mp={mpSnapshot}
        dark={dark}
        onToggleDark={() => setDark((d) => !d)}
        onModeChange={handleModeChange}
        onOpenPresentation={handleTogglePresentation}
        onReplayIntro={() => {
          setActivitiesOpen(false);
          setPresentationOpen(false);
          setIntroFollowUpJoin(false);
          setIntroActive(true);
        }}
        onChangeQualityMode={(mode: QualityMode) => {
          engineRef.current?.setQualityMode(mode);
          showToast(
            mode === 'auto'
              ? 'Desempenho: Automático'
              : mode === 'leve'
                ? 'Modo Leve ativado'
                : 'Modo Bonito ativado'
          );
        }}
        onToggleShadows={(enabled: boolean) => {
          engineRef.current?.setShadowsEnabled(enabled);
          showToast(enabled ? 'Sombras 3D ativadas' : 'Sombras 3D desativadas');
        }}
        onChangeCameraSettings={(patch: Partial<CameraSettings>) =>
          engineRef.current?.setCameraSettings(patch)
        }
        onResetCameraSettings={() => {
          engineRef.current?.resetCameraSettings();
          showToast('Configurações de câmera restauradas.');
        }}
        onShowControlsGuide={() => setControlsGuideOpen(true)}
        onResumeWithCamera={() => {
          setActivitiesOpen(false);
          engineRef.current?.setInputBlocked(false);
          if (
            hudRef.current.pointerLockSupported &&
            !hudRef.current.pointerLockFailed &&
            hudRef.current.cameraSettings.pointerLockAuto
          ) {
            engineRef.current?.requestPointerLock();
          } else if (hudRef.current.cameraSettings.touchpadGlideFallback) {
            engineRef.current?.setTouchpadGlideActive(true);
          }
        }}
        audioSettings={audioSettings}
        onChangeAudioSettings={handleChangeAudioSettings}
        onTestSfx={handleTestSfx}
        playerName={playerName}
        playerColor={playerColor}
        playerSkinColor={playerSkinColor}
        playerGender={playerGender}
        onUpdateProfile={handleUpdateProfile}
        onSwitchVisitor={handleOpenSwitchVisitor}
        onSendChat={(text) => mpRef.current?.sendChat(text)}
        onSendPose={handleSendPose}
        rainOn={rainOn}
        onToggleRain={() => {
          const next = !rainOn;
          setRainOn(next);
          engineRef.current?.setRain(next);
        }}
        onOpenAdminMusic={() => {
          setAdminInitialTab('musica');
          setAdminModalOpen(true);
        }}
        onOpenParentsShowcase={hud.isAdmin ? handleOpenParentsShowcase : undefined}
        onEndSession={handleEndSession}
        requestedTab={requestedDrawerTab}
        requestedSettingsCategory={requestedSettingsCategory}
        onClearRequestedTab={() => {
          setRequestedDrawerTab(null);
          setRequestedSettingsCategory(null);
        }}
        onStartTour={handleStartTour}
        onOpenPhotoMode={handleTogglePhotoMode}
        onOpenCertificate={() =>
          setModal({
            type: 'certificate',
            playerName: playerName || 'Visitante',
            score: hud.score,
            goals: hud.goals,
            stampsCount: hud.stamps.length,
          })
        }
        onOpenShareStudent={() => setShareOpen(true)}
        onOpenFootballModal={(courtIndex) => {
          setActivitiesOpen(false);
          setFootballModalCourt(courtIndex);
          setFootballModalOpen(true);
        }}
        sombriteVisible={sombriteVisible}
        telhadoVisible={telhadoVisible}
        labelsVisible={labelsVisible}
        onToggleSombrite={() => {
          const next = !sombriteVisible;
          setSombriteVisible(next);
          engineRef.current?.setSombriteVisible(next);
        }}
        onToggleTelhado={() => {
          const next = !telhadoVisible;
          setTelhadoVisible(next);
          engineRef.current?.setTelhadoVisible(next);
        }}
        onToggleLabels={() => {
          const next = !labelsVisible;
          setLabelsVisible(next);
          engineRef.current?.setLabelsVisible(next);
        }}
        isMobileTouch={isMobileTouch}
        isLandscape={isLandscape}
        onRotateScreen={handleRotateScreen}
        onFullscreen={handleFullscreen}
        onTeleport={(x, z) => {
          engineRef.current?.teleportTo(x, z);
          setPresentationOpen(false);
        }}
        cloudUserEmail={authUser?.email ?? null}
        cloudSaving={cloudSaving}
        cloudPodiumEntries={cloudPodium}
        onSignInGoogle={handleSignInGoogle}
        onSignOutGoogle={handleSignOutGoogle}
        onSaveCloudNow={handleSaveCloudNow}
      />

      {/* Football Team & Position Picker Modal (lazy-loaded) */}
      {footballModalOpen && (
        <Suspense fallback={null}>
          <FootballModal
            key={`fb-${footballModalCourt}`}
            open={footballModalOpen}
            initialCourt={footballModalCourt}
            currentTeam={hud.footballTeam}
            currentPosition={hud.footballPosition}
            scores={hud.footballScores}
            onConfirm={(courtIndex, team: FootballTeam, position: FootballPosition) => {
              engineRef.current?.chooseFootballPosition(courtIndex, team, position);
              setFootballModalOpen(false);
            }}
            onClose={() => setFootballModalOpen(false)}
          />
        </Suspense>
      )}

      {/* Secret God-Mode DM Admin Panel (lazy-loaded) */}
      {adminModalOpen && (
        <Suspense fallback={null}>
          <AdminGodModal
            open={adminModalOpen}
            initialTab={adminInitialTab}
            onClose={() => setAdminModalOpen(false)}
            hud={hud}
            adminWorld={mpSnapshot.adminWorld}
            radio={mpSnapshot.radio}
            playerStatus={radioPlayerStatus}
            players={mpSnapshot.players}
            selfId={mpSnapshot.selfId}
            getAdminToken={() => mpRef.current?.getAdminToken() ?? null}
            onRadioAction={handleRadioAction}
            onNotify={showToast}
            onToggleFly={() => engineRef.current?.setAdminFly(!hud.adminFly)}
            onToggleNoclip={() => engineRef.current?.setAdminNoclip(!hud.adminNoclip)}
            onToggleSuperJump={() => engineRef.current?.setAdminSuperJump(!hud.adminSuperJump)}
            onToggleInvisible={() => engineRef.current?.setAdminInvisible(!hud.adminInvisible)}
            onSetSpeed={(sp) => engineRef.current?.setAdminSpeed(sp)}
            onSummonBall={(idx) => engineRef.current?.summonBall(idx)}
            onAction={handleAdminAction}
            onRunTest={(testId) => engineRef.current?.runAdminTest(testId)}
            onTeleportTo={(x, z) => engineRef.current?.teleportTo(x, z)}
            onOpenParentsShowcase={handleOpenParentsShowcase}
          />
        </Suspense>
      )}

      {/* 2-Step Visitor / Student Setup Modal */}
      <StudentJoinModal
        open={joinModalOpen}
        canCancel={true}
        role={role}
        roomId={roomId}
        initialColor={playerColor}
        initialSkinColor={playerSkinColor}
        initialGender={playerGender}
        onChangePreview={(nextColor, nextGender, nextSkinColor) => {
          setPlayerColor(nextColor);
          setPlayerGender(nextGender);
          setPlayerSkinColor(nextSkinColor);
          persistSkinColor(nextSkinColor);
        }}
        onJoin={handleVisitorJoin}
        onCancel={() => setJoinModalOpen(false)}
      />

      {/* Presenter Share Student Link Modal (lazy-loaded) */}
      {shareOpen && (
        <Suspense fallback={null}>
          <ShareStudentModal
            open={shareOpen}
            roomId={roomId}
            onChangeRoomId={(nextRoom) => {
              const cleaned = nextRoom || 'escola';
              setRoute((prev) => ({ ...prev, roomId: cleaned }));
            }}
            onClose={() => setShareOpen(false)}
          />
        </Suspense>
      )}

      {/* Captured 3rd-Person Photo Preview & Download Modal */}
      {capturedPhotoUrl && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Foto salva"
          className="fixed inset-0 z-50 bg-[#040c08]/72 flex items-center justify-center p-4"
        >
          <div className="w-full max-w-lg bg-[#f5efe2] dark:bg-[#0b1b13] text-[#14251b] dark:text-[#f5efe2] border border-[#2d6a4f]/35 dark:border-[#d6ccb4]/35 rounded-2xl p-4 shadow-2xl space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-[var(--font-display)] font-extrabold text-base">
                Foto · Cultivando o Futuro
              </h3>
              <button
                type="button"
                onClick={() => setCapturedPhotoUrl(null)}
                aria-label="Fechar prévia da foto"
                className="w-8 h-8 rounded-lg flex items-center justify-center hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <img
              src={capturedPhotoUrl}
              alt="Foto em terceira pessoa no projeto Cultivando o Futuro"
              className="w-full rounded-xl border border-[#2d6a4f]/25 dark:border-[#d6ccb4]/25 object-cover max-h-[58dvh]"
            />

            <div className="flex items-center justify-between gap-2 flex-wrap">
              <span className="text-xs text-[#3b5244] dark:text-[#a7b5ab]">
                Se não baixou sozinho, clique em Salvar no dispositivo.
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    const stamp = new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-');
                    triggerImageDownload(capturedPhotoUrl, `cultivando-o-futuro-${stamp}.png`);
                  }}
                  className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-[#2d6a4f] hover:bg-[#388060] text-[#f5efe2] cursor-pointer transition-colors"
                >
                  <Download className="w-4 h-4" aria-hidden="true" />
                  <span>Salvar no dispositivo</span>
                </button>
                <button
                  type="button"
                  onClick={() => setCapturedPhotoUrl(null)}
                  className="px-3 py-2 rounded-xl text-xs font-semibold border border-[#2d6a4f]/28 dark:border-[#d6ccb4]/28 hover:bg-black/5 dark:hover:bg-white/5 cursor-pointer"
                >
                  Fechar
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Interactive Info / Chalkboard / Exhibition / Composter / Certificate / Tour Modal */}
      <InfoModal
        modal={modal}
        isAdmin={hud.isAdmin}
        exhibitionLikes={mpSnapshot.exhibitionLikes}
        exhibitionImages={mpSnapshot.exhibitionImages}
        likedProjects={likedProjects}
        rankingEntries={mergedRankingEntries}
        currentPlayerName={playerName}
        onClose={() => setModal(null)}
        onAdoptTire={handleAdoptTire}
        onWriteChalkboard={handleWriteChalkboard}
        onLikeExhibition={handleLikeExhibition}
        onSetExhibitionImage={handleSetExhibitionImage}
        onCompostChallengeComplete={handleCompostChallengeComplete}
        onQuickCompostAdd={() => engineRef.current?.useCompost()}
        onCompleteProerdPledge={() => {
          const gained = engineRef.current?.completeProerdPledge();
          setModal({ type: 'proerd', pledged: true });
          if (gained) {
            setToast('Compromisso PROERD firmado! +10 pontos');
          }
        }}
        onAnswerTour={handleAnswerTour}
        onNextTourStop={handleNextTourStop}
      />

      {/* Optional privacy-enhanced YouTube audio iframe when the active radio track is a YouTube link */}
      {activeYoutubeRadio && (
        <iframe
          key={activeYoutubeRadio.key}
          title={`CULTIVANDO FM: ${activeYoutubeRadio.title}`}
          src={activeYoutubeRadio.src}
          allow="autoplay; encrypted-media"
          aria-hidden="true"
          tabIndex={-1}
          className="fixed -left-[4000px] -top-[4000px] w-[200px] h-[200px] opacity-0 pointer-events-none"
        />
      )}

      {/* Fullscreen GOL! Celebration with Flying Letters */}
      <GoalCelebrationOverlay celebration={goalCelebration} />
      {/* Fullscreen Epic Goalkeeper Save Celebration */}
      <SaveCelebrationOverlay celebration={saveCelebration} />
    </div>
  );
}
