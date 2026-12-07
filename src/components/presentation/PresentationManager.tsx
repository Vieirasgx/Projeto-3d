import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Eye,
  EyeOff,
  Maximize2,
  Minimize2,
  Pause,
  Play,
  Repeat,
  SkipForward,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import type { HortaEngine } from '../../scene/HortaEngine';
import { sampleCameraTrack } from './CameraController';
import { ClassroomScene } from './ClassroomScene';
import { FinalModelScene } from './FinalModelScene';
import { GardenScene } from './GardenScene';
import { IntroScene } from './IntroScene';
import { ParticleEffects } from './ParticleEffects';
import {
  ENVIRONMENT_SCENES,
  FINAL_MAQUETTE_CONFIG,
  INTRO_SCENE_CONFIG,
  ParticlePreset,
  SCENE_SEQUENCE,
  TransitionEffectType,
} from './presentationConfig';
import { ProgressIndicator } from './ProgressIndicator';
import { SceneTransition } from './SceneTransition';
import { PresentationSoundManager } from './SoundManager';

interface PresentationManagerProps {
  active: boolean;
  engineRef: React.RefObject<HortaEngine | null>;
  initialMuted?: boolean;
  /** Starts in continuous loop mode (replays automatically from Intro after Maquete). */
  initialLoop?: boolean;
  /** Reveals admin-only TV display controls (Loop, Tela cheia, Modo limpo). */
  isAdmin?: boolean;
  /** True when launched from the admin "Telão Pais" trigger over an active session. */
  tvMode?: boolean;
  restoreRoofVisible: boolean;
  restoreSombriteVisible: boolean;
  restoreLabelsVisible: boolean;
  /** Optional custom CTA label on the final maquette button (e.g. "ESCOLHER PERSONAGEM"). */
  ctaLabel?: string;
  onComplete: () => void;
}

const FINAL_LOOP_HOLD_MS = 6200;

function detectReducedMotion(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function detectLowPerfDevice(): boolean {
  if (typeof navigator === 'undefined') return false;
  const cores = navigator.hardwareConcurrency || 4;
  const mem = (navigator as Navigator & { deviceMemory?: number }).deviceMemory || 4;
  const isCrOs = /CrOS/i.test(navigator.userAgent || '');
  return cores <= 4 || mem <= 4 || isCrOs;
}

/**
 * Full-featured animated opening presentation integrated over the live 3D school world.
 * Preserves 100% of the existing game state, models, and controls, and cleanly releases
 * all camera overrides, audio nodes, timers, and listeners upon exit.
 */
export function PresentationManager({
  active,
  engineRef,
  initialMuted = false,
  initialLoop = false,
  isAdmin = false,
  tvMode = false,
  restoreRoofVisible,
  restoreSombriteVisible,
  restoreLabelsVisible,
  ctaLabel,
  onComplete,
}: PresentationManagerProps) {
  const [sceneIdx, setSceneIdx] = useState(0);
  const [loopCycle, setLoopCycle] = useState(0);
  const [loopEnabled, setLoopEnabled] = useState(initialLoop);
  const [controlsHidden, setControlsHidden] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(
    () => typeof document !== 'undefined' && Boolean(document.fullscreenElement)
  );
  const [elapsedMs, setElapsedMs] = useState(0);
  const [paused, setPaused] = useState(false);
  const [inspectingPhoto, setInspectingPhoto] = useState(false);
  const [muted, setMuted] = useState(initialMuted);
  const [volume, setVolume] = useState(0.48);
  const [volumeOpen, setVolumeOpen] = useState(false);
  const [audioUnlocked, setAudioUnlocked] = useState(false);
  const [exiting, setExiting] = useState(false);
  const [transitionKey, setTransitionKey] = useState(0);
  const [transitionEffect, setTransitionEffect] =
    useState<TransitionEffectType>('cinematic-fade');
  const [burstSeq, setBurstSeq] = useState(0);
  const [reducedMotion, setReducedMotion] = useState(detectReducedMotion);

  const soundRef = useRef<PresentationSoundManager | null>(null);
  const sceneIdxRef = useRef(0);
  const elapsedRef = useRef(0);
  const pausedRef = useRef(false);
  const loopEnabledRef = useRef(initialLoop);
  const inspectingRef = useRef(false);
  const exitingRef = useRef(false);
  const firedBeatsRef = useRef<Set<string>>(new Set());
  const exitTimerRef = useRef<number | null>(null);
  const touchStartRef = useRef<{ x: number; y: number } | null>(null);
  const totalSecRef = useRef(0);

  sceneIdxRef.current = sceneIdx;
  pausedRef.current = paused;
  loopEnabledRef.current = loopEnabled;
  inspectingRef.current = inspectingPhoto;
  exitingRef.current = exiting;

  const lowPerf = useMemo(() => {
    const sw = engineRef.current?.isSoftwareWebGl() ?? false;
    return sw || detectLowPerfDevice();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active]);

  // Listen for OS prefers-reduced-motion changes
  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = () => setReducedMotion(mq.matches);
    mq.addEventListener?.('change', onChange);
    return () => mq.removeEventListener?.('change', onChange);
  }, []);

  const currentSceneId = SCENE_SEQUENCE[sceneIdx] ?? 'intro';
  const currentEnvScene = useMemo(
    () => ENVIRONMENT_SCENES.find((s) => s.id === currentSceneId) ?? null,
    [currentSceneId]
  );

  const currentParticlePreset: ParticlePreset = useMemo(() => {
    if (currentSceneId === 'intro') return 'intro';
    if (currentSceneId === 'maquete') return 'finale';
    return currentEnvScene?.particlePreset ?? 'leaves';
  }, [currentSceneId, currentEnvScene]);

  const currentDurationMs = useMemo(() => {
    if (currentSceneId === 'intro') return INTRO_SCENE_CONFIG.durationMs;
    if (currentSceneId === 'maquete') {
      return FINAL_MAQUETTE_CONFIG.cameraDurationMs + (loopEnabled ? FINAL_LOOP_HOLD_MS : 1000);
    }
    return currentEnvScene?.durationMs ?? 9200;
  }, [currentSceneId, currentEnvScene, loopEnabled]);

  useEffect(() => {
    const onFs = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFs);
    return () => document.removeEventListener('fullscreenchange', onFs);
  }, []);

  const toggleFullscreen = useCallback(() => {
    const el = document.documentElement;
    if (!document.fullscreenElement) {
      el.requestFullscreen?.().catch(() => {});
    } else {
      document.exitFullscreen?.().catch(() => {});
    }
  }, []);

  const restoreEngineState = useCallback(() => {
    try {
      const eng = engineRef.current;
      if (!eng) return;
      eng.clearPresentationCamera();
      eng.setTelhadoVisible(restoreRoofVisible);
      eng.setSombriteVisible(restoreSombriteVisible);
      eng.setLabelsVisible(restoreLabelsVisible);
    } catch {
      // Safe fallback
    }
  }, [engineRef, restoreRoofVisible, restoreSombriteVisible, restoreLabelsVisible]);

  const finishPresentation = useCallback(
    (playFanfare: boolean) => {
      if (exitingRef.current) return;
      exitingRef.current = true;
      setExiting(true);
      setVolumeOpen(false);
      if (playFanfare) {
        soundRef.current?.unlock();
        soundRef.current?.playEnterGame();
      } else {
        soundRef.current?.playButtonClick();
      }
      if (exitTimerRef.current) clearTimeout(exitTimerRef.current);
      exitTimerRef.current = window.setTimeout(() => {
        soundRef.current?.dispose();
        soundRef.current = null;
        restoreEngineState();
        onComplete();
      }, reducedMotion ? 140 : 480);
    },
    [onComplete, reducedMotion, restoreEngineState]
  );

  const applyInstantSceneCamera = useCallback(
    (idx: number) => {
      const eng = engineRef.current;
      if (!eng) return;
      const id = SCENE_SEQUENCE[idx] ?? 'intro';
      try {
        eng.setLabelsVisible(false);
        if (id === 'intro') {
          eng.setTelhadoVisible(true);
          eng.setSombriteVisible(true);
          const k = INTRO_SCENE_CONFIG.cameraTrack[0];
          eng.setPresentationCamera(k.pos, k.lookAt, k.fov, true);
        } else if (id === 'maquete') {
          eng.setTelhadoVisible(true);
          eng.setSombriteVisible(true);
          const k = FINAL_MAQUETTE_CONFIG.cameraTrack[0];
          eng.setPresentationCamera(k.pos, k.lookAt, k.fov, true);
        } else {
          const env = ENVIRONMENT_SCENES.find((s) => s.id === id);
          if (env) {
            eng.setTelhadoVisible(env.showRoof ?? true);
            eng.setSombriteVisible(env.showSombrite ?? true);
            const k = env.cameraTrack[0];
            eng.setPresentationCamera(k.pos, k.lookAt, k.fov, true);
          }
        }
      } catch {
        // Keep presentation resilient even if 3D camera unavailable
      }
    },
    [engineRef]
  );

  const goToScene = useCallback(
    (targetIdx: number, withTransition = true, isLoopRestart = false) => {
      const clamped = Math.max(0, Math.min(SCENE_SEQUENCE.length - 1, targetIdx));
      const targetId = SCENE_SEQUENCE[clamped];
      const env = ENVIRONMENT_SCENES.find((s) => s.id === targetId);
      const effect: TransitionEffectType = isLoopRestart
        ? 'cinematic-fade'
        : targetId === 'maquete'
          ? 'cinematic-fade'
          : targetId === 'intro'
            ? 'soft-flash'
            : env?.transitionEffect ?? 'light-curtain';

      firedBeatsRef.current.clear();
      elapsedRef.current = 0;
      setElapsedMs(0);
      setInspectingPhoto(false);
      if (isLoopRestart) {
        setLoopCycle((c) => c + 1);
      }
      setSceneIdx(clamped);
      sceneIdxRef.current = clamped;

      if (withTransition) {
        setTransitionEffect(effect);
        setTransitionKey((k) => k + 1);
        soundRef.current?.playTransition(effect);
      }

      applyInstantSceneCamera(clamped);
    },
    [applyInstantSceneCamera]
  );

  // Initialize SoundManager, reset scene & attach autoplay unlock when active
  useEffect(() => {
    if (!active) return;

    exitingRef.current = false;
    setExiting(false);
    setPaused(false);
    setInspectingPhoto(false);
    setControlsHidden(false);
    setLoopEnabled(initialLoop);
    loopEnabledRef.current = initialLoop;
    setLoopCycle(0);
    setSceneIdx(0);
    sceneIdxRef.current = 0;
    elapsedRef.current = 0;
    setElapsedMs(0);
    firedBeatsRef.current.clear();
    setTransitionKey(0);

    const sm = new PresentationSoundManager((unlocked) => {
      setAudioUnlocked(unlocked);
    });
    sm.setVolume(volume);
    sm.setMuted(muted);
    soundRef.current = sm;
    const autoOk = sm.tryAutoStart();
    setAudioUnlocked(autoOk);
    if (autoOk) {
      sm.playLightGrow();
    }

    // Apply initial camera position (retry once briefly in case engine mounted same tick)
    applyInstantSceneCamera(0);
    const camInitTimer = window.setTimeout(() => {
      if (!exitingRef.current && sceneIdxRef.current === 0 && elapsedRef.current < 250) {
        applyInstantSceneCamera(0);
      }
    }, 90);

    const unlockOnFirstGesture = () => {
      if (soundRef.current && !soundRef.current.isUnlocked()) {
        soundRef.current.unlock();
      }
    };
    window.addEventListener('pointerdown', unlockOnFirstGesture, { passive: true });
    window.addEventListener('keydown', unlockOnFirstGesture);

    return () => {
      window.clearTimeout(camInitTimer);
      if (exitTimerRef.current) clearTimeout(exitTimerRef.current);
      window.removeEventListener('pointerdown', unlockOnFirstGesture);
      window.removeEventListener('keydown', unlockOnFirstGesture);
      sm.dispose();
      if (soundRef.current === sm) {
        soundRef.current = null;
      }
      restoreEngineState();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active]);

  // Keep audio manager and initialLoop synced
  useEffect(() => {
    if (active) {
      setLoopEnabled(initialLoop);
      loopEnabledRef.current = initialLoop;
    }
  }, [active, initialLoop]);

  useEffect(() => {
    soundRef.current?.setMuted(muted);
  }, [muted]);

  useEffect(() => {
    soundRef.current?.setVolume(volume);
  }, [volume]);

  useEffect(() => {
    soundRef.current?.setPaused(paused || inspectingPhoto);
  }, [paused, inspectingPhoto]);

  // Main timeline + 3D camera spline loop
  useEffect(() => {
    if (!active) return;

    let rafId = 0;
    let lastTs = performance.now();
    let lastUiSync = 0;

    const fireOnce = (key: string, fn: () => void) => {
      if (firedBeatsRef.current.has(key)) return;
      firedBeatsRef.current.add(key);
      fn();
    };

    const tick = (now: number) => {
      const rawDt = (now - lastTs) / 1000;
      lastTs = now;
      const dt = Math.min(0.08, Math.max(0, rawDt));

      if (!document.hidden && !pausedRef.current && !inspectingRef.current && !exitingRef.current) {
        elapsedRef.current += dt * 1000;
        totalSecRef.current += dt;

        const idx = sceneIdxRef.current;
        const id = SCENE_SEQUENCE[idx] ?? 'intro';
        const ms = elapsedRef.current;

        // Drive live real 3D camera spline
        const eng = engineRef.current;
        if (eng) {
          try {
            if (id === 'intro') {
              const p = Math.min(1, ms / INTRO_SCENE_CONFIG.durationMs);
              const pose = sampleCameraTrack(
                INTRO_SCENE_CONFIG.cameraTrack,
                p,
                totalSecRef.current,
                reducedMotion,
                0.35
              );
              eng.setPresentationCamera(pose.pos, pose.lookAt, pose.fov, false);
            } else if (id === 'maquete') {
              const p = Math.min(1, ms / FINAL_MAQUETTE_CONFIG.cameraDurationMs);
              // Gentle elevated breathing once the full maquette stabilizes
              const pose = sampleCameraTrack(
                FINAL_MAQUETTE_CONFIG.cameraTrack,
                p,
                totalSecRef.current,
                reducedMotion,
                p >= 0.98 ? 0.65 : 0.18
              );
              eng.setPresentationCamera(pose.pos, pose.lookAt, pose.fov, false);
            } else {
              const env = ENVIRONMENT_SCENES.find((s) => s.id === id);
              if (env) {
                const p = Math.min(1, ms / env.durationMs);
                const breath = env.kind === 'classroom' ? 0.035 : 0.14;
                const pose = sampleCameraTrack(
                  env.cameraTrack,
                  p,
                  totalSecRef.current,
                  reducedMotion,
                  breath
                );
                eng.setPresentationCamera(pose.pos, pose.lookAt, pose.fov, false);
              }
            }
          } catch {
            // Keep UI timeline running gracefully
          }
        }

        // Synchronized sound & particle beats per scene
        if (id === 'intro') {
          if (ms >= 50) {
            fireOnce('intro-light', () => soundRef.current?.playLightGrow());
          }
          if (ms >= 680) {
            fireOnce('intro-title', () => {
              soundRef.current?.playTitleReveal();
              setBurstSeq((b) => b + 1);
            });
          }
          if (ms >= 3520) {
            fireOnce('intro-second', () => {
              soundRef.current?.playTitleImpact();
              setBurstSeq((b) => b + 1);
            });
          }
          if (ms >= INTRO_SCENE_CONFIG.durationMs) {
            goToScene(1, true);
          }
        } else if (id === 'maquete') {
          if (ms >= 5000) {
            fireOnce('fin-w1', () => soundRef.current?.playFinaleWord(0));
          }
          if (ms >= 5950) {
            fireOnce('fin-w2', () => soundRef.current?.playFinaleWord(1));
          }
          if (ms >= 6900) {
            fireOnce('fin-w3', () => {
              soundRef.current?.playFinaleWord(2);
              setBurstSeq((b) => b + 1);
            });
          }
          if (
            loopEnabledRef.current &&
            ms >= FINAL_MAQUETTE_CONFIG.cameraDurationMs + FINAL_LOOP_HOLD_MS
          ) {
            goToScene(0, true, true);
          }
        } else {
          const env = ENVIRONMENT_SCENES.find((s) => s.id === id);
          if (env) {
            if (ms >= 260) {
              fireOnce(`${id}-title`, () => soundRef.current?.playTitleImpact());
            }
            if (env.kind === 'garden' && ms >= 420) {
              fireOnce(`${id}-leaves`, () => soundRef.current?.playNatureLeaves());
            }
            if (env.photos.length > 0 && ms >= env.photoRevealMs) {
              fireOnce(`${id}-photo-a`, () => {
                soundRef.current?.playPhotoPop(env.photos.length > 1 ? 'left' : 'center');
              });
            }
            if (env.photos.length > 1 && ms >= env.photoRevealMs + 190) {
              fireOnce(`${id}-photo-b`, () => {
                soundRef.current?.playPhotoPop('right');
                setBurstSeq((b) => b + 1);
              });
            }
            if (ms >= env.durationMs) {
              goToScene(idx + 1, true);
            }
          }
        }

        // Throttle React elapsedMs state updates (~11fps) while 3D camera stays smooth 60fps
        if (now - lastUiSync >= 90) {
          lastUiSync = now;
          setElapsedMs(elapsedRef.current);
        }
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [active, engineRef, goToScene, reducedMotion]);

  // Keyboard shortcuts during presentation
  useEffect(() => {
    if (!active) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (inspectingRef.current) return;
      if (e.key === 'ArrowRight') {
        e.preventDefault();
        soundRef.current?.playButtonClick();
        if (sceneIdxRef.current < SCENE_SEQUENCE.length - 1) {
          goToScene(sceneIdxRef.current + 1, true);
        } else if (loopEnabledRef.current) {
          goToScene(0, true, true);
        } else {
          finishPresentation(true);
        }
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        soundRef.current?.playButtonClick();
        if (sceneIdxRef.current > 0) {
          goToScene(sceneIdxRef.current - 1, true);
        } else if (loopEnabledRef.current) {
          goToScene(SCENE_SEQUENCE.length - 1, true);
        }
      } else if (e.key === 'p' || e.key === 'P' || (tvMode && e.code === 'Space')) {
        e.preventDefault();
        soundRef.current?.playButtonClick();
        setPaused((p) => !p);
      } else if (e.key === 'm' || e.key === 'M') {
        e.preventDefault();
        setMuted((m) => !m);
      } else if (isAdmin && (e.key === 'l' || e.key === 'L')) {
        e.preventDefault();
        soundRef.current?.playButtonClick();
        setLoopEnabled((v) => !v);
      } else if (isAdmin && (e.key === 'f' || e.key === 'F')) {
        e.preventDefault();
        toggleFullscreen();
      } else if (isAdmin && (e.key === 'h' || e.key === 'H')) {
        e.preventDefault();
        setControlsHidden((v) => !v);
      } else if (e.key === 'Escape') {
        e.preventDefault();
        finishPresentation(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [active, finishPresentation, goToScene, isAdmin, toggleFullscreen, tvMode]);

  const handleTouchStart = (e: React.TouchEvent) => {
    if (inspectingPhoto || e.touches.length !== 1) return;
    const t = e.touches[0];
    touchStartRef.current = { x: t.clientX, y: t.clientY };
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (inspectingPhoto || !touchStartRef.current || e.changedTouches.length !== 1) return;
    const start = touchStartRef.current;
    touchStartRef.current = null;
    const end = e.changedTouches[0];
    const dx = end.clientX - start.x;
    const dy = end.clientY - start.y;
    if (Math.abs(dx) > 62 && Math.abs(dx) > Math.abs(dy) * 1.45) {
      soundRef.current?.unlock();
      soundRef.current?.playButtonClick();
      if (dx < 0 && sceneIdx < SCENE_SEQUENCE.length - 1) {
        goToScene(sceneIdx + 1, true);
      } else if (dx > 0 && sceneIdx > 0) {
        goToScene(sceneIdx - 1, true);
      }
    }
  };

  const handleUnlockAudio = useCallback(() => {
    soundRef.current?.unlock();
    setMuted(false);
    soundRef.current?.setMuted(false);
    soundRef.current?.playButtonClick();
  }, []);

  const handleLetterTick = useCallback((idx: number) => {
    soundRef.current?.playLetterTick(idx);
  }, []);

  const handleButtonSound = useCallback(() => {
    soundRef.current?.unlock();
    soundRef.current?.playButtonClick();
  }, []);

  if (!active) return null;

  const isFirst = sceneIdx === 0;
  const isLast = sceneIdx === SCENE_SEQUENCE.length - 1;
  const sceneProgress = Math.min(1, elapsedMs / Math.max(1, currentDurationMs));

  return (
    <section
      aria-label="Apresentação cinematográfica do Cultivando o Futuro"
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
      className={`fixed inset-0 ${tvMode ? 'z-[65]' : 'z-40'} overflow-hidden select-none transition-opacity duration-500 ${
        exiting ? 'opacity-0 pointer-events-none' : 'opacity-100'
      } ${paused || inspectingPhoto ? 'pres-paused' : ''}`}
    >
      {/* Subtle 2D lightweight ambient & burst particles */}
      <ParticleEffects
        preset={currentParticlePreset}
        burstSeq={burstSeq}
        paused={paused || inspectingPhoto}
        lowPerf={lowPerf}
        reducedMotion={reducedMotion}
      />

      {/* Active Scene Content (keyed by loopCycle so animations replay cleanly on every loop) */}
      {currentSceneId === 'intro' && (
        <IntroScene
          key={`intro-${loopCycle}`}
          elapsedMs={elapsedMs}
          paused={paused}
          reducedMotion={reducedMotion}
          audioUnlocked={audioUnlocked}
          muted={muted}
          onUnlockAudio={handleUnlockAudio}
          onLetterTick={handleLetterTick}
        />
      )}

      {currentEnvScene && currentEnvScene.kind === 'classroom' && (
        <ClassroomScene
          key={`${currentEnvScene.id}-${loopCycle}`}
          scene={currentEnvScene}
          elapsedMs={elapsedMs}
          paused={paused || inspectingPhoto}
          reducedMotion={reducedMotion}
          onInspectPhotoChange={setInspectingPhoto}
          onButtonClick={handleButtonSound}
          onLetterTick={handleLetterTick}
        />
      )}

      {currentEnvScene && currentEnvScene.kind === 'garden' && (
        <GardenScene
          key={`${currentEnvScene.id}-${loopCycle}`}
          scene={currentEnvScene}
          elapsedMs={elapsedMs}
          paused={paused || inspectingPhoto}
          reducedMotion={reducedMotion}
          onInspectPhotoChange={setInspectingPhoto}
          onButtonClick={handleButtonSound}
        />
      )}

      {currentSceneId === 'maquete' && (
        <FinalModelScene
          key={`maquete-${loopCycle}`}
          elapsedMs={elapsedMs}
          paused={paused}
          reducedMotion={reducedMotion}
          hideCta={loopEnabled && tvMode}
          ctaLabel={ctaLabel}
          onEnterGame={() => finishPresentation(true)}
          onButtonClick={handleButtonSound}
        />
      )}

      {/* Creative non-repetitive transition veil between scenes */}
      <SceneTransition
        triggerKey={transitionKey}
        effect={transitionEffect}
        reducedMotion={reducedMotion}
      />

      {/* Discreet Top Step Progress Indicator (hidden in clean TV mode) */}
      {!controlsHidden && (
        <ProgressIndicator
          currentSceneId={currentSceneId}
          sceneProgress={sceneProgress}
          onJumpToScene={(idx) => {
            handleButtonSound();
            goToScene(idx, true);
          }}
          onFinishToGame={() => finishPresentation(true)}
        />
      )}

      {/* Discreet Bottom Control Dock (Voltar · Pausar · Próximo · [Admin: Loop · TV · Tela cheia] · Som · Pular/Sair) */}
      {controlsHidden ? (
        <div className="fixed bottom-[max(0.65rem,env(safe-area-inset-bottom))] right-[max(0.75rem,env(safe-area-inset-right))] z-25">
          <button
            type="button"
            onClick={() => setControlsHidden(false)}
            aria-label="Mostrar controles da apresentação"
            title="Mostrar controles (H)"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[11px] font-bold bg-[#060f1d]/75 border border-[#7dd3fc]/30 text-[#e0f2fe]/85 hover:text-white hover:border-[#38bdf8] cursor-pointer transition-colors"
          >
            <Eye className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Controles (H)</span>
          </button>
        </div>
      ) : (
      <div className="fixed bottom-[max(0.65rem,env(safe-area-inset-bottom))] inset-x-2 sm:inset-x-4 z-25 flex justify-center pointer-events-none">
        <div className="pointer-events-auto relative flex items-center gap-1 sm:gap-1.5 bg-[#060f1d]/92 border border-[#7dd3fc]/36 rounded-full px-2 sm:px-2.5 py-1.5 shadow-[0_10px_30px_rgba(2,8,20,0.72)] max-w-full">
          {/* Voltar */}
          <button
            type="button"
            disabled={isFirst && !loopEnabled}
            onClick={() => {
              handleButtonSound();
              if (isFirst && loopEnabled) {
                goToScene(SCENE_SEQUENCE.length - 1, true);
              } else {
                goToScene(sceneIdx - 1, true);
              }
            }}
            aria-label="Cena anterior"
            title="Voltar (seta esquerda)"
            className={`inline-flex items-center justify-center gap-1 px-2.5 sm:px-3 min-h-[40px] rounded-full text-xs font-bold transition-colors whitespace-nowrap shrink-0 ${
              isFirst && !loopEnabled
                ? 'text-white/30 cursor-not-allowed'
                : 'text-[#e0f2fe] hover:bg-white/10 hover:text-white cursor-pointer'
            }`}
          >
            <ChevronLeft className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span className="hidden sm:inline">Voltar</span>
          </button>

          {/* Pausar / Continuar */}
          <button
            type="button"
            onClick={() => {
              handleButtonSound();
              setPaused((p) => !p);
            }}
            aria-label={paused ? 'Continuar animações' : 'Pausar animações'}
            title={paused ? 'Continuar (P)' : 'Pausar (P)'}
            className={`inline-flex items-center justify-center gap-1.5 px-3 sm:px-3.5 min-h-[40px] rounded-full text-xs font-bold border transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
              paused
                ? 'bg-[#facc15] text-[#041221] border-[#fef08a]'
                : 'bg-[#0f213b] text-[#e0f2fe] border-[#7dd3fc]/35 hover:border-[#38bdf8]'
            }`}
          >
            {paused ? (
              <>
                <Play className="w-3.5 h-3.5 fill-current shrink-0" aria-hidden="true" />
                <span className="hidden sm:inline">Continuar</span>
              </>
            ) : (
              <>
                <Pause className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span className="hidden sm:inline">Pausar</span>
              </>
            )}
          </button>

          {/* Próximo */}
          <button
            type="button"
            onClick={() => {
              if (isLast && loopEnabled) {
                handleButtonSound();
                goToScene(0, true, true);
              } else if (isLast) {
                finishPresentation(true);
              } else {
                handleButtonSound();
                goToScene(sceneIdx + 1, true);
              }
            }}
            aria-label={isLast && !loopEnabled ? 'Entrar no mundo 3D' : 'Próxima cena'}
            title={
              isLast && loopEnabled
                ? 'Voltar ao início (seta direita)'
                : isLast
                  ? 'Entrar no jogo'
                  : 'Próximo (seta direita)'
            }
            className="inline-flex items-center justify-center gap-1 px-2.5 sm:px-3 min-h-[40px] rounded-full text-xs font-bold text-[#e0f2fe] hover:bg-white/10 hover:text-white transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <span className="hidden sm:inline">
              {isLast && !loopEnabled ? 'Entrar' : 'Próximo'}
            </span>
            <ChevronRight className="w-4 h-4 shrink-0" aria-hidden="true" />
          </button>

          {/* Controles exclusivos de administrador para o Telão dos Pais */}
          {isAdmin && (
            <>
              <span aria-hidden="true" className="w-px h-5 bg-white/15 mx-0.5 shrink-0" />
              <button
                type="button"
                onClick={() => {
                  handleButtonSound();
                  setLoopEnabled((v) => !v);
                }}
                aria-label={loopEnabled ? 'Desativar loop' : 'Ativar loop contínuo'}
                aria-pressed={loopEnabled}
                title={loopEnabled ? 'Loop contínuo ativo (L)' : 'Ativar loop contínuo (L)'}
                className={`inline-flex items-center justify-center gap-1.5 px-2.5 sm:px-3 min-h-[40px] rounded-full text-xs font-bold border transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  loopEnabled
                    ? 'bg-[#166534] text-[#dcfce7] border-[#4ade80]/70'
                    : 'bg-[#0f213b] text-[#e0f2fe] border-[#7dd3fc]/30 hover:border-[#4ade80]/60'
                }`}
              >
                <Repeat className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span className="hidden md:inline">{loopEnabled ? 'Loop ativo' : 'Loop'}</span>
              </button>

              <button
                type="button"
                onClick={() => setControlsHidden(true)}
                aria-label="Ocultar barra para modo TV"
                title="Modo limpo para TV (H)"
                className="w-10 h-10 rounded-full flex items-center justify-center text-[#e0f2fe] hover:bg-white/10 hover:text-white transition-colors cursor-pointer shrink-0"
              >
                <EyeOff className="w-4 h-4" aria-hidden="true" />
              </button>

              <button
                type="button"
                onClick={toggleFullscreen}
                aria-label={isFullscreen ? 'Sair da tela cheia' : 'Tela cheia'}
                title={isFullscreen ? 'Sair da tela cheia (F)' : 'Tela cheia (F)'}
                className="w-10 h-10 rounded-full flex items-center justify-center text-[#e0f2fe] hover:bg-white/10 hover:text-white transition-colors cursor-pointer shrink-0"
              >
                {isFullscreen ? (
                  <Minimize2 className="w-4 h-4" aria-hidden="true" />
                ) : (
                  <Maximize2 className="w-4 h-4" aria-hidden="true" />
                )}
              </button>
            </>
          )}

          <span aria-hidden="true" className="w-px h-5 bg-white/15 mx-0.5 shrink-0" />

          {/* Som / Volume */}
          <div className="relative flex items-center">
            <button
              type="button"
              onClick={() => {
                if (muted) {
                  soundRef.current?.unlock();
                  setMuted(false);
                } else {
                  setMuted(true);
                }
              }}
              onContextMenu={(e) => {
                e.preventDefault();
                setVolumeOpen((o) => !o);
              }}
              aria-label={muted ? 'Ativar som' : 'Silenciar som'}
              title={muted ? 'Ativar som (M)' : 'Silenciar (M)'}
              className={`w-10 h-10 rounded-full flex items-center justify-center transition-colors cursor-pointer shrink-0 ${
                muted
                  ? 'text-[#fca5a5] hover:bg-white/10'
                  : 'text-[#4ade80] hover:bg-white/10'
              }`}
            >
              {muted ? (
                <VolumeX className="w-4 h-4" aria-hidden="true" />
              ) : (
                <Volume2 className="w-4 h-4" aria-hidden="true" />
              )}
            </button>

            {/* Compact inline volume slider on desktop + toggle pill on small screens */}
            <div className="hidden md:flex items-center pr-1.5 w-20">
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={muted ? 0 : volume}
                aria-label="Volume da apresentação"
                onChange={(e) => {
                  const next = Number(e.target.value);
                  soundRef.current?.unlock();
                  setVolume(next);
                  setMuted(next <= 0.001);
                }}
                className="w-full accent-[#4ade80] cursor-pointer h-1.5"
              />
            </div>

            {volumeOpen && (
              <div className="md:hidden absolute bottom-12 left-1/2 -translate-x-1/2 bg-[#0a1526] border border-[#7dd3fc]/45 rounded-xl px-3 py-2 shadow-2xl w-36">
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={muted ? 0 : volume}
                  aria-label="Volume da apresentação"
                  onChange={(e) => {
                    const next = Number(e.target.value);
                    soundRef.current?.unlock();
                    setVolume(next);
                    setMuted(next <= 0.001);
                  }}
                  className="w-full accent-[#4ade80] cursor-pointer"
                />
              </div>
            )}
          </div>

          <span aria-hidden="true" className="w-px h-5 bg-white/15 mx-0.5 shrink-0" />

          {/* Pular apresentação / Sair do Telão */}
          <button
            type="button"
            onClick={() => finishPresentation(false)}
            className="inline-flex items-center justify-center gap-1.5 px-3 sm:px-4 min-h-[40px] rounded-full text-xs font-extrabold bg-gradient-to-b from-[#38bdf8] to-[#0284c7] text-[#041221] hover:brightness-110 active:scale-95 transition-all cursor-pointer whitespace-nowrap shrink-0"
          >
            {tvMode ? (
              <>
                <X className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>Sair</span>
                <span className="hidden sm:inline">do telão</span>
              </>
            ) : (
              <>
                <span>Pular</span>
                <span className="hidden sm:inline">apresentação</span>
                <SkipForward className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              </>
            )}
          </button>
        </div>
      </div>
      )}

      {/* Exit dark veil for silky fade into the game */}
      <div
        aria-hidden="true"
        className={`fixed inset-0 z-50 bg-[#040a14] pointer-events-none transition-opacity duration-450 ${
          exiting ? 'opacity-100' : 'opacity-0'
        }`}
      />
    </section>
  );
}
