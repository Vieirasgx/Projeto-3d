import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Pause,
  Play,
  SkipForward,
  Volume2,
  VolumeX,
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
  restoreRoofVisible: boolean;
  restoreSombriteVisible: boolean;
  restoreLabelsVisible: boolean;
  onComplete: () => void;
}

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
  restoreRoofVisible,
  restoreSombriteVisible,
  restoreLabelsVisible,
  onComplete,
}: PresentationManagerProps) {
  const [sceneIdx, setSceneIdx] = useState(0);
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
  const inspectingRef = useRef(false);
  const exitingRef = useRef(false);
  const firedBeatsRef = useRef<Set<string>>(new Set());
  const exitTimerRef = useRef<number | null>(null);
  const touchStartRef = useRef<{ x: number; y: number } | null>(null);
  const totalSecRef = useRef(0);

  sceneIdxRef.current = sceneIdx;
  pausedRef.current = paused;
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
    if (currentSceneId === 'maquete') return FINAL_MAQUETTE_CONFIG.cameraDurationMs + 1000;
    return currentEnvScene?.durationMs ?? 9200;
  }, [currentSceneId, currentEnvScene]);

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
    (targetIdx: number, withTransition = true) => {
      const clamped = Math.max(0, Math.min(SCENE_SEQUENCE.length - 1, targetIdx));
      const targetId = SCENE_SEQUENCE[clamped];
      const env = ENVIRONMENT_SCENES.find((s) => s.id === targetId);
      const effect: TransitionEffectType =
        targetId === 'maquete'
          ? 'cinematic-fade'
          : targetId === 'intro'
            ? 'soft-flash'
            : env?.transitionEffect ?? 'light-curtain';

      firedBeatsRef.current.clear();
      elapsedRef.current = 0;
      setElapsedMs(0);
      setInspectingPhoto(false);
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

  // Keep audio manager synced with mute / volume / pause state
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

      if (!pausedRef.current && !inspectingRef.current && !exitingRef.current) {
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
                const breath = env.kind === 'classroom' ? 0.06 : 0.16;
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
          if (ms >= 60) {
            fireOnce('intro-light', () => soundRef.current?.playLightGrow());
          }
          if (ms >= 1060) {
            fireOnce('intro-title', () => {
              soundRef.current?.playTitleReveal();
              setBurstSeq((b) => b + 1);
            });
          }
          if (ms >= 4950) {
            fireOnce('intro-second', () => {
              soundRef.current?.playTitleImpact();
              setBurstSeq((b) => b + 1);
            });
          }
          if (ms >= INTRO_SCENE_CONFIG.durationMs) {
            goToScene(1, true);
          }
        } else if (id === 'maquete') {
          if (ms >= 6400) {
            fireOnce('fin-w1', () => soundRef.current?.playFinaleWord(0));
          }
          if (ms >= 7500) {
            fireOnce('fin-w2', () => soundRef.current?.playFinaleWord(1));
          }
          if (ms >= 8650) {
            fireOnce('fin-w3', () => {
              soundRef.current?.playFinaleWord(2);
              setBurstSeq((b) => b + 1);
            });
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
            if (ms >= env.photoRevealMs) {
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

        // Throttle React elapsedMs state updates (~18fps) for super low overhead
        if (now - lastUiSync >= 55) {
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
        } else {
          finishPresentation(true);
        }
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        soundRef.current?.playButtonClick();
        if (sceneIdxRef.current > 0) {
          goToScene(sceneIdxRef.current - 1, true);
        }
      } else if (e.key === 'p' || e.key === 'P') {
        e.preventDefault();
        soundRef.current?.playButtonClick();
        setPaused((p) => !p);
      } else if (e.key === 'm' || e.key === 'M') {
        e.preventDefault();
        setMuted((m) => !m);
      } else if (e.key === 'Escape') {
        e.preventDefault();
        finishPresentation(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [active, finishPresentation, goToScene]);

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
      aria-label="Apresentação animada do Horta Escolar 3D"
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
      className={`fixed inset-0 z-40 overflow-hidden select-none transition-opacity duration-500 ${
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

      {/* Active Scene Content */}
      {currentSceneId === 'intro' && (
        <IntroScene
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
          key={currentEnvScene.id}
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
          key={currentEnvScene.id}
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
          elapsedMs={elapsedMs}
          paused={paused}
          reducedMotion={reducedMotion}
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

      {/* Discreet Top Step Progress Indicator */}
      <ProgressIndicator
        currentSceneId={currentSceneId}
        sceneProgress={sceneProgress}
        onJumpToScene={(idx) => {
          handleButtonSound();
          goToScene(idx, true);
        }}
        onFinishToGame={() => finishPresentation(true)}
      />

      {/* Discreet Bottom Control Dock (Voltar · Pausar · Próximo · Som/Volume · Pular) */}
      <div className="fixed bottom-[max(0.65rem,env(safe-area-inset-bottom))] inset-x-2 sm:inset-x-4 z-25 flex justify-center pointer-events-none">
        <div className="pointer-events-auto relative flex items-center gap-1 sm:gap-1.5 bg-[#060f1d]/92 border border-[#7dd3fc]/36 rounded-full px-2 sm:px-2.5 py-1.5 shadow-[0_10px_30px_rgba(2,8,20,0.72)] max-w-full">
          {/* Voltar */}
          <button
            type="button"
            disabled={isFirst}
            onClick={() => {
              handleButtonSound();
              goToScene(sceneIdx - 1, true);
            }}
            aria-label="Cena anterior"
            title="Voltar (seta esquerda)"
            className={`inline-flex items-center justify-center gap-1 px-2.5 sm:px-3 min-h-[40px] rounded-full text-xs font-bold transition-colors whitespace-nowrap shrink-0 ${
              isFirst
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
              if (isLast) {
                finishPresentation(true);
              } else {
                handleButtonSound();
                goToScene(sceneIdx + 1, true);
              }
            }}
            aria-label={isLast ? 'Entrar no mundo 3D' : 'Próxima cena'}
            title={isLast ? 'Entrar no jogo' : 'Próximo (seta direita)'}
            className="inline-flex items-center justify-center gap-1 px-2.5 sm:px-3 min-h-[40px] rounded-full text-xs font-bold text-[#e0f2fe] hover:bg-white/10 hover:text-white transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <span className="hidden sm:inline">{isLast ? 'Entrar' : 'Próximo'}</span>
            <ChevronRight className="w-4 h-4 shrink-0" aria-hidden="true" />
          </button>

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

          {/* Pular apresentação */}
          <button
            type="button"
            onClick={() => finishPresentation(false)}
            className="inline-flex items-center justify-center gap-1.5 px-3 sm:px-4 min-h-[40px] rounded-full text-xs font-extrabold bg-gradient-to-b from-[#38bdf8] to-[#0284c7] text-[#041221] hover:brightness-110 active:scale-95 transition-all cursor-pointer whitespace-nowrap shrink-0"
          >
            <span>Pular</span>
            <span className="hidden sm:inline">apresentação</span>
            <SkipForward className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          </button>
        </div>
      </div>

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
