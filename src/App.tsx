import { useCallback, useEffect, useRef, useState } from 'react';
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
import { ActivitiesDrawer } from './components/ActivitiesDrawer';
import { AdminGodModal } from './components/AdminGodModal';
import { ControlDock } from './components/ControlDock';
import { ExploreControls } from './components/ExploreControls';
import { FootballModal } from './components/FootballModal';
import {
  GoalCelebrationData,
  GoalCelebrationOverlay,
} from './components/GoalCelebrationOverlay';
import {
  SaveCelebrationData,
  SaveCelebrationOverlay,
} from './components/SaveCelebrationOverlay';
import { InfoModal, ModalState } from './components/InfoModal';
import { LiveChatOverlay } from './components/LiveChatOverlay';
import { PresentationCard } from './components/PresentationCard';
import { ShareStudentModal } from './components/ShareStudentModal';
import { StartOverlay } from './components/StartOverlay';
import { StudentJoinModal } from './components/StudentJoinModal';
import { TopBar } from './components/TopBar';
import {
  AVATAR_COLORS,
  AvatarGender,
  AvatarPose,
  CameraPresetKey,
  DoorGroup,
  FootballPosition,
  FootballTeam,
  GOLDEN_SEEDS,
  NavMode,
  QualityMode,
  RoleMode,
  SHOWCASE_SPACES,
  SPRAY_COLORS,
  SoundTrackId,
  SprayStroke,
  TOUR_STOPS,
} from './scene/data';
import { EngineHudState, HortaEngine } from './scene/HortaEngine';
import { MultiplayerClient, MultiplayerSnapshot } from './scene/MultiplayerClient';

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
  isReacting: false,
  nearbySpaceId: null,
  activeCourt: null,
  nearbyBallDist: null,
  sureGoalReady: false,
  ownGoalAimed: false,
  pointerLocked: false,
  pointerLockAuto: true,
  mouseSensitivity: 1.0,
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
  const isChromebook = /CrOS/i.test(ua);
  const isMobileUa = /Android|iPhone|iPad|iPod|Mobile/i.test(ua);
  const coarsePrimary = window.matchMedia?.('(pointer: coarse)').matches ?? false;
  const hasFinePointer = window.matchMedia?.('(any-pointer: fine)').matches ?? false;
  if (isChromebook) {
    return coarsePrimary && !hasFinePointer;
  }
  if (isMobileUa) return true;
  return coarsePrimary && !hasFinePointer;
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
  const [playerColor, setPlayerColor] = useState<string>(() => {
    const idx = Math.floor(Math.random() * AVATAR_COLORS.length);
    return AVATAR_COLORS[idx];
  });

  const [joined, setJoined] = useState<boolean>(false);
  const [joinModalOpen, setJoinModalOpen] = useState<boolean>(false);
  const [settingsOpen, setSettingsOpen] = useState<boolean>(false);
  const [curtainDark, setCurtainDark] = useState<boolean>(false);
  const [tourCaption, setTourCaption] = useState<string>('');
  const [tourIndex, setTourIndex] = useState<number>(0);
  const [tourTotal, setTourTotal] = useState<number>(SHOWCASE_SPACES.length);
  const [areaBanner, setAreaBanner] = useState<string | null>(null);
  const [shareOpen, setShareOpen] = useState(false);
  const [adminModalOpen, setAdminModalOpen] = useState(false);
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

  const [mpSnapshot, setMpSnapshot] = useState<MultiplayerSnapshot>({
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
      chalkboardText: 'Horta Escolar 3D\nBem-vindos à nossa escola!',
      announcement: '',
      announcementAt: 0,
    },
    chat: [],
  });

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
  const [dismissedAnnounceAt, setDismissedAnnounceAt] = useState<number>(0);

  const [sombriteVisible, setSombriteVisible] = useState(true);
  const [telhadoVisible, setTelhadoVisible] = useState(true);
  const [labelsVisible, setLabelsVisible] = useState(true);
  const [rainOn, setRainOn] = useState(false);
  const [soundTrack, setSoundTrack] = useState<SoundTrackId>('manha');
  const [soundMuted, setSoundMuted] = useState(false);

  const [modal, setModal] = useState<ModalState>(null);
  const [capturedPhotoUrl, setCapturedPhotoUrl] = useState<string | null>(null);
  const [goalCelebration, setGoalCelebration] = useState<GoalCelebrationData | null>(null);
  const [saveCelebration, setSaveCelebration] = useState<SaveCelebrationData | null>(null);
  const [toast, setToast] = useState<string | null>(null);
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

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 1700);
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

  // Automatically release Pointer Lock whenever any menu, drawer, or modal opens
  useEffect(() => {
    if (
      activitiesOpen ||
      adminModalOpen ||
      footballModalOpen ||
      joinModalOpen ||
      shareOpen ||
      presentationOpen ||
      settingsOpen ||
      modal !== null ||
      capturedPhotoUrl !== null
    ) {
      engineRef.current?.exitPointerLock();
    }
  }, [
    activitiesOpen,
    adminModalOpen,
    footballModalOpen,
    joinModalOpen,
    shareOpen,
    presentationOpen,
    settingsOpen,
    modal,
    capturedPhotoUrl,
  ]);

  useEffect(() => {
    const syncOrientation = () => {
      setIsLandscape(window.innerWidth > window.innerHeight);
      setIsMobileTouch(detectTouchControls());
      engineRef.current?.refreshLayout();
    };
    window.addEventListener('resize', syncOrientation);
    window.addEventListener('orientationchange', syncOrientation);
    window.visualViewport?.addEventListener('resize', syncOrientation);
    return () => {
      window.removeEventListener('resize', syncOrientation);
      window.removeEventListener('orientationchange', syncOrientation);
      window.visualViewport?.removeEventListener('resize', syncOrientation);
    };
  }, []);

  // Mount Three.js engine once
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const engine = new HortaEngine(container, {
      onHudUpdate: (nextHud) => setHud(nextHud),
      onToast: (msg) => showToast(msg),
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
        setModal({
          type: 'tire',
          index,
          currentAdoption: engineRef.current?.getTireAdoption(index) ?? null,
        });
      },
      onOpenWaterTower: () => {
        setActivitiesOpen(false);
        setModal({ type: 'water_tower' });
      },
      onOpenChalkboard: () => {
        setActivitiesOpen(false);
        setModal({
          type: 'chalkboard',
          currentText: mpWorldRef.current.chalkboardText,
        });
      },
      onOpenExhibition: (projectId) => {
        setActivitiesOpen(false);
        setModal({ type: 'exhibition', projectId });
      },
      onOpenCompostChallenge: () => {
        setActivitiesOpen(false);
        setModal({ type: 'compost_challenge' });
      },
      onOpenFootballModal: (courtIndex) => {
        setActivitiesOpen(false);
        setFootballModalCourt(courtIndex);
        setFootballModalOpen(true);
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
        mpRef.current?.sendWaterGarden();
      },
      onRequestCompostAdd: () => {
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

  // Keep 3D wall podium updated with merged cloud + live rankings
  useEffect(() => {
    engineRef.current?.updateLeaderboard(
      mergePodiumRankings(cloudPodium, mpSnapshot.players)
    );
  }, [cloudPodium, mpSnapshot.players]);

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
    engineRef.current?.setExhibitionImage(projectId, dataUrl || null);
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
    showToast(dataUrl ? 'Imagem adicionada ao quadro!' : 'Imagem removida do quadro.');
  };

  const handleCompostChallengeComplete = (correctCount: number) => {
    const bonus = Math.max(4, correctCount * 4);
    engineRef.current?.addScore(bonus);
    engineRef.current?.completeMission('horta');
    mpRef.current?.sendCompostChallenge();
    showToast(`Desafio da composteira concluído! +${bonus} pts`);
  };

  const handleUpdateProfile = (nextName: string, nextColor: string, nextGender: AvatarGender) => {
    setPlayerName(nextName);
    setPlayerColor(nextColor);
    setPlayerGender(nextGender);
    engineRef.current?.setLocalProfile({
      name: nextName,
      color: nextColor,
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

  const handleVisitorJoin = (opts: {
    name: string;
    color: string;
    gender: AvatarGender;
    startTour: boolean;
  }) => {
    const switching = joined;
    setPlayerName(opts.name);
    setPlayerColor(opts.color);
    setPlayerGender(opts.gender);
    setJoinModalOpen(false);
    setPresentationOpen(false);
    setActivitiesOpen(false);
    engineRef.current?.unlockAudio();
    engineRef.current?.setLocalProfile({
      name: opts.name,
      color: opts.color,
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

  const handleTogglePhotoMode = () => {
    const next = !hud.photoMode;
    setPresentationOpen(false);
    setActivitiesOpen(false);
    engineRef.current?.setPhotoMode(next);
    if (next) {
      showToast('Arraste para girar a câmera e tirar foto.');
    }
  };

  const handleCapturePhoto = () => {
    const url = engineRef.current?.capturePhoto();
    if (!url) {
      showToast('Não foi possível capturar a foto agora.');
      return;
    }
    const stamp = new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-');
    triggerImageDownload(url, `horta-escolar-3d-${stamp}.png`);
    setCapturedPhotoUrl(url);
    showToast('Foto salva!');
  };

  const handleSelectSoundTrack = (track: SoundTrackId) => {
    setSoundTrack(track);
    setSoundMuted(false);
    engineRef.current?.setSoundMuted(false);
    engineRef.current?.setSoundTrack(track);
    engineRef.current?.unlockAudio();
  };

  const handleToggleSoundMute = () => {
    const next = !soundMuted;
    setSoundMuted(next);
    engineRef.current?.setSoundMuted(next);
    if (!next) {
      engineRef.current?.unlockAudio();
    }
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

      {/* Start Screen, Settings, Screen Fade Curtain & Cinematic Tour Caption */}
      <StartOverlay
        phase={hud.phase}
        joinModalOpen={joinModalOpen}
        settingsOpen={settingsOpen}
        curtainDark={curtainDark}
        roomId={roomId}
        tourCaption={tourCaption}
        tourIndex={tourIndex}
        tourTotal={tourTotal}
        qualityMode={hud.qualityMode}
        effectiveQuality={hud.effectiveQuality}
        dark={dark}
        soundTrack={soundTrack}
        soundMuted={soundMuted}
        isMobileTouch={isMobileTouch}
        isLandscape={isLandscape}
        cloudUserEmail={authUser?.email ?? null}
        onPressPlay={() => {
          engineRef.current?.unlockAudio();
          setJoinModalOpen(true);
        }}
        onOpenSettings={() => setSettingsOpen(true)}
        onCloseSettings={() => setSettingsOpen(false)}
        onSkipTour={() => engineRef.current?.skipTourToGate()}
        onChangeQualityMode={(mode: QualityMode) => engineRef.current?.setQualityMode(mode)}
        onToggleDark={() => setDark((d) => !d)}
        onSelectSoundTrack={handleSelectSoundTrack}
        onToggleSoundMute={handleToggleSoundMute}
        onRotateScreen={handleRotateScreen}
        onSignInGoogle={handleSignInGoogle}
        onSignOutGoogle={handleSignOutGoogle}
      />

      {/* Always-visible compact Live Chat Feed + quick inline reply */}
      <LiveChatOverlay
        visible={hud.phase === 'play' && !activitiesOpen}
        messages={mpSnapshot.chat}
        playersCount={mpSnapshot.players.length}
        onSendChat={(text) => mpRef.current?.sendChat(text)}
      />

      {/* Ultra-Clean Top Bar (Only Menu + Conditional Admin + Unboxed 2s Area Title) */}
      <TopBar
        hud={hud}
        areaBanner={areaBanner}
        unreadChat={unreadChat}
        activitiesOpen={activitiesOpen}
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
      />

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

      {/* Personal Feedback Toast (Zero Spam: Own actions only, 1.7s) */}
      {toast && hud.phase === 'play' && (
        <div className="fixed top-14 left-1/2 -translate-x-1/2 z-40 pointer-events-none bg-[#1f3b26]/95 text-[#f5faef] px-4 py-2 rounded-xl text-xs font-semibold shadow-lg whitespace-nowrap max-w-[90vw] truncate">
          {toast}
        </div>
      )}

      {/* Mini Presentation Slide Deck (opened from Menu drawer) */}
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

      {/* Bottom Dock (Only when in Mapa 3D Orbit Mode during play) */}
      {hud.phase === 'play' && hud.mode === 'o' && (
        <ControlDock
          hud={hud}
          onCameraPreset={handleCameraPreset}
          onToggleDoor={(grp: DoorGroup) => engineRef.current?.toggleDoorGroup(grp)}
          onToggleAllDoors={() => engineRef.current?.toggleAllDoors()}
          onStartTour={handleStartTour}
          onOpenPresentation={handleTogglePresentation}
        />
      )}

      {/* Multi-Touch Explore Mode Controls */}
      <ExploreControls
        visible={hud.phase === 'play' && hud.mode === 'e'}
        showTouchControls={isMobileTouch}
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
        onRequestPointerLock={() => engineRef.current?.requestPointerLock()}
        onTogglePhotoMode={handleTogglePhotoMode}
        onCapturePhoto={handleCapturePhoto}
        onFlipPhotoAngle={() => engineRef.current?.flipPhotoAngle()}
        onTapWorld={(x, y) => engineRef.current?.tapAtScreenPoint(x, y)}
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
        onChangeMouseSensitivity={(val) => engineRef.current?.setMouseSensitivity(val)}
        onTogglePointerLockAuto={(enabled) => {
          engineRef.current?.setPointerLockAuto(enabled);
          showToast(enabled ? 'Mira travada ao clicar ligada.' : 'Mira travada desligada.');
        }}
        playerName={playerName}
        playerColor={playerColor}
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
        soundTrack={soundTrack}
        soundMuted={soundMuted}
        onSelectSoundTrack={handleSelectSoundTrack}
        onToggleSoundMute={handleToggleSoundMute}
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

      {/* Football Team & Position Picker Modal */}
      <FootballModal
        key={footballModalOpen ? `fb-${footballModalCourt}` : 'fb-closed'}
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

      {/* Secret God-Mode DM Admin Panel */}
      <AdminGodModal
        open={adminModalOpen}
        onClose={() => setAdminModalOpen(false)}
        hud={hud}
        adminWorld={mpSnapshot.adminWorld}
        players={mpSnapshot.players}
        selfId={mpSnapshot.selfId}
        onToggleFly={() => engineRef.current?.setAdminFly(!hud.adminFly)}
        onToggleNoclip={() => engineRef.current?.setAdminNoclip(!hud.adminNoclip)}
        onToggleSuperJump={() => engineRef.current?.setAdminSuperJump(!hud.adminSuperJump)}
        onToggleInvisible={() => engineRef.current?.setAdminInvisible(!hud.adminInvisible)}
        onSetSpeed={(sp) => engineRef.current?.setAdminSpeed(sp)}
        onSummonBall={(idx) => engineRef.current?.summonBall(idx)}
        onAction={handleAdminAction}
        onRunTest={(testId) => engineRef.current?.runAdminTest(testId)}
        onTeleportTo={(x, z) => engineRef.current?.teleportTo(x, z)}
      />

      {/* Visitor / Student Setup Modal (opened when clicking PLAY or Switch) */}
      <StudentJoinModal
        open={joinModalOpen}
        canCancel={joined}
        role={role}
        roomId={roomId}
        initialColor={playerColor}
        initialGender={playerGender}
        onJoin={handleVisitorJoin}
        onCancel={() => setJoinModalOpen(false)}
      />

      {/* Presenter Share Student Link Modal */}
      <ShareStudentModal
        open={shareOpen}
        roomId={roomId}
        onChangeRoomId={(nextRoom) => {
          const cleaned = nextRoom || 'escola';
          setRoute((prev) => ({ ...prev, roomId: cleaned }));
        }}
        onClose={() => setShareOpen(false)}
      />

      {/* Captured 3rd-Person Photo Preview & Download Modal */}
      {capturedPhotoUrl && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Foto salva"
          className="fixed inset-0 z-50 bg-black/65 flex items-center justify-center p-4"
        >
          <div className="w-full max-w-lg bg-[#fafcf6] dark:bg-[#182215] text-[#1f2e18] dark:text-[#e6eedb] border border-[#3f7a2a]/35 dark:border-[#8fce6a]/35 rounded-2xl p-4 shadow-2xl space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-[var(--font-display)] font-bold text-base">
                Foto da Horta Escolar 3D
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
              alt="Foto em terceira pessoa na maquete da escola"
              className="w-full rounded-xl border border-[#3f7a2a]/20 object-cover max-h-[58dvh]"
            />

            <div className="flex items-center justify-between gap-2 flex-wrap">
              <span className="text-xs opacity-75">
                Se não baixou sozinho, clique em Salvar no dispositivo.
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    const stamp = new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-');
                    triggerImageDownload(capturedPhotoUrl, `horta-escolar-3d-${stamp}.png`);
                  }}
                  className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-[#3f7a2a] text-white dark:bg-[#8fce6a] dark:text-[#12200e] hover:opacity-95 cursor-pointer"
                >
                  <Download className="w-4 h-4" aria-hidden="true" />
                  <span>Salvar no dispositivo</span>
                </button>
                <button
                  type="button"
                  onClick={() => setCapturedPhotoUrl(null)}
                  className="px-3 py-2 rounded-xl text-xs font-semibold border border-[#3f7a2a]/25 dark:border-[#8fce6a]/30 hover:bg-black/5 dark:hover:bg-white/5 cursor-pointer"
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
        onClose={() => setModal(null)}
        onAdoptTire={handleAdoptTire}
        onWriteChalkboard={handleWriteChalkboard}
        onLikeExhibition={handleLikeExhibition}
        onSetExhibitionImage={handleSetExhibitionImage}
        onCompostChallengeComplete={handleCompostChallengeComplete}
        onQuickCompostAdd={() => engineRef.current?.useCompost()}
        onAnswerTour={handleAnswerTour}
        onNextTourStop={handleNextTourStop}
      />

      {/* Fullscreen GOL! Celebration with Flying Letters */}
      <GoalCelebrationOverlay celebration={goalCelebration} />
      {/* Fullscreen Epic Goalkeeper Save Celebration */}
      <SaveCelebrationOverlay celebration={saveCelebration} />
    </div>
  );
}
