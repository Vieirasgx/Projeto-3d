import { useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Bell,
  BookOpen,
  Camera,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  CircleDot,
  DoorOpen,
  Droplets,
  Eraser,
  Footprints,
  Hand,
  Heart,
  Lock,
  Paintbrush,
  PenLine,
  Recycle,
  RefreshCw,
  Shield,
  Smile,
  Sparkles,
  Sprout,
  ThumbsUp,
  TrendingUp,
  Trophy,
  X,
} from 'lucide-react';
import {
  AvatarPose,
  FootballPosition,
  FootballTeam,
  KickType,
  QUICK_GESTURES,
} from '../scene/data';
import { ProximityAction } from '../scene/worldBuilder';
import { SprayStudioBar } from './SprayStudioBar';

interface ExploreControlsProps {
  visible: boolean;
  showTouchControls: boolean;
  modalOpen?: boolean;
  contextAction: { kind: ProximityAction['kind']; label: string } | null;
  hasSpray: boolean;
  sprayActive: boolean;
  sprayMode: 'paint' | 'erase';
  sprayColor: string;
  spraySize: number;
  sprayDensity: 1 | 2 | 3;
  sprayContinuous: boolean;
  canUndoSpray: boolean;
  activeCourt: 0 | 1 | null;
  nearbyBallDist: number | null;
  sureGoalReady: boolean;
  ownGoalAimed: boolean;
  pointerLocked: boolean;
  touchpadGlideActive: boolean;
  sprinting: boolean;
  isSitting: boolean;
  footballTeam: FootballTeam;
  footballPosition: FootballPosition;
  footballScores: { quadra: [number, number]; mini: [number, number] };
  photoMode: boolean;
  isReacting: boolean;
  isAdmin: boolean;
  adminFly: boolean;
  onJoystickMove: (x: number, y: number) => void;
  onJump: () => void;
  onToggleSprint: () => void;
  onKickBall: (kickType: KickType) => void;
  onGoalkeeperDive: (dir: -1 | 0 | 1) => void;
  onStandUp: () => void;
  onVerticalMove: (dir: -1 | 0 | 1) => void;
  onTriggerContextAction: () => void;
  onOpenFootballModal: (courtIndex: 0 | 1) => void;
  onSendPose: (pose: AvatarPose, bubble: string) => void;
  onCancelReaction: () => void;
  onToggleSpray: () => void;
  onSelectSprayColor: (hex: string) => void;
  onChangeSprayMode: (mode: 'paint' | 'erase') => void;
  onChangeSpraySize: (size: number) => void;
  onChangeSprayDensity: (density: 1 | 2 | 3) => void;
  onChangeSprayContinuous: (continuous: boolean) => void;
  onUndoSpray: () => void;
  onMobileSprayHold: (active: boolean) => void;
  onTogglePhotoMode: () => void;
  onCapturePhoto: () => void;
  onFlipPhotoAngle: () => void;
  onTapWorld?: (clientX: number, clientY: number) => void;
}

function renderContextIcon(kind: ProximityAction['kind']) {
  switch (kind) {
    case 'door':
      return <DoorOpen className="w-4.5 h-4.5 shrink-0" />;
    case 'locked':
      return <Lock className="w-4.5 h-4.5 shrink-0" />;
    case 'bell':
      return <Bell className="w-4.5 h-4.5 shrink-0" />;
    case 'water':
      return <Droplets className="w-4.5 h-4.5 shrink-0" />;
    case 'compost':
    case 'compost_quiz':
      return <Recycle className="w-4.5 h-4.5 shrink-0" />;
    case 'tire':
      return <Sprout className="w-4.5 h-4.5 shrink-0" />;
    case 'spray':
      return <Paintbrush className="w-4.5 h-4.5 shrink-0" />;
    case 'ball':
      return <CircleDot className="w-4.5 h-4.5 shrink-0" />;
    case 'football':
    case 'proerd':
      return <Shield className="w-4.5 h-4.5 shrink-0" />;
    case 'chalkboard':
      return <PenLine className="w-4.5 h-4.5 shrink-0" />;
    case 'exhibition':
      return <BookOpen className="w-4.5 h-4.5 shrink-0" />;
    case 'ranking':
      return <Trophy className="w-4.5 h-4.5 shrink-0" />;
    case 'teachers':
      return <Heart className="w-4.5 h-4.5 shrink-0" />;
    case 'sit':
      return <Hand className="w-4.5 h-4.5 shrink-0" />;
    default:
      return <Hand className="w-4.5 h-4.5 shrink-0" />;
  }
}

function renderGestureIcon(pose: AvatarPose) {
  switch (pose) {
    case 'thumbsup':
      return <ThumbsUp className="w-3.5 h-3.5" />;
    case 'wave':
      return <Hand className="w-3.5 h-3.5" />;
    case 'jump':
      return <ArrowUp className="w-3.5 h-3.5" />;
    case 'cheer':
      return <Sparkles className="w-3.5 h-3.5" />;
    case 'kick':
      return <CircleDot className="w-3.5 h-3.5" />;
    default:
      return <Smile className="w-3.5 h-3.5" />;
  }
}

export function ExploreControls({
  visible,
  showTouchControls,
  modalOpen = false,
  contextAction,
  hasSpray,
  sprayActive,
  sprayMode,
  sprayColor,
  spraySize,
  sprayDensity,
  sprayContinuous,
  canUndoSpray,
  activeCourt,
  nearbyBallDist,
  sureGoalReady,
  ownGoalAimed,
  pointerLocked,
  touchpadGlideActive,
  sprinting,
  isSitting,
  footballTeam,
  footballPosition,
  footballScores,
  photoMode,
  isReacting,
  isAdmin,
  adminFly,
  onJoystickMove,
  onJump,
  onToggleSprint,
  onKickBall,
  onGoalkeeperDive,
  onStandUp,
  onVerticalMove,
  onTriggerContextAction,
  onOpenFootballModal,
  onSendPose,
  onCancelReaction,
  onToggleSpray,
  onSelectSprayColor,
  onChangeSprayMode,
  onChangeSpraySize,
  onChangeSprayDensity,
  onChangeSprayContinuous,
  onUndoSpray,
  onMobileSprayHold,
  onTogglePhotoMode,
  onCapturePhoto,
  onFlipPhotoAngle,
  onTapWorld,
}: ExploreControlsProps) {
  const prefersReduced = useReducedMotion() ?? false;
  const joyPointerIdRef = useRef<number | null>(null);
  const joyOriginRef = useRef<{ x: number; y: number } | null>(null);
  const joyStartRef = useRef<{ x: number; y: number; time: number } | null>(null);
  const joyMovedRef = useRef(false);
  const [joyOrigin, setJoyOrigin] = useState<{ x: number; y: number } | null>(null);
  const [knobOffset, setKnobOffset] = useState({ x: 0, y: 0 });
  const [gesturesOpen, setGesturesOpen] = useState(false);

  if (!visible) return null;

  const MAX_JOY_RADIUS = 42;

  const clampOrigin = (x: number, y: number) => {
    const w = typeof window !== 'undefined' ? window.innerWidth : 400;
    const h = typeof window !== 'undefined' ? window.innerHeight : 700;
    return {
      x: Math.max(48, Math.min(w * 0.5 - 32, x)),
      y: Math.max(76, Math.min(h - 48, y)),
    };
  };

  const resetJoystick = () => {
    joyPointerIdRef.current = null;
    joyOriginRef.current = null;
    joyStartRef.current = null;
    joyMovedRef.current = false;
    setJoyOrigin(null);
    setKnobOffset({ x: 0, y: 0 });
    onJoystickMove(0, 0);
  };

  const courtScore = activeCourt === 0 ? footballScores.quadra : footballScores.mini;
  const showContextPrompt =
    !modalOpen &&
    Boolean(contextAction) &&
    !(contextAction?.kind === 'ball' && nearbyBallDist !== null);
  const isProerdPrompt = contextAction?.kind === 'proerd';

  return (
    <>
      {/* Centered First-Person Reticle (when Pointer Locked, Continuous Touchpad Glide, or Mobile Spray Active) */}
      {!photoMode &&
        (pointerLocked || touchpadGlideActive || (showTouchControls && hasSpray && sprayActive)) && (
          <div
            aria-hidden="true"
            className="pointer-events-none fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-20 flex items-center justify-center"
          >
            {hasSpray && sprayActive ? (
              <div
                className="w-5.5 h-5.5 rounded-full border-2 flex items-center justify-center shadow"
                style={{
                  borderColor:
                    sprayMode === 'erase'
                      ? '#e9c46a'
                      : sprayColor === '#ffffff'
                        ? '#0b1b13'
                        : '#f5efe2',
                  backgroundColor:
                    sprayMode === 'erase' ? 'rgba(233,196,106,0.2)' : 'rgba(0,0,0,0.12)',
                }}
              >
                <span
                  className="w-1.5 h-1.5 rounded-full"
                  style={{ backgroundColor: sprayMode === 'erase' ? '#e9c46a' : sprayColor }}
                />
              </div>
            ) : sureGoalReady ? (
              <div className="w-7 h-7 rounded-full border-2 border-[#e9c46a] flex items-center justify-center shadow-[0_0_12px_rgba(233,196,106,0.85)]">
                <span className="w-2 h-2 rounded-full bg-[#e9c46a] ring-1 ring-black/60" />
              </div>
            ) : (
              <div className="relative w-6 h-6 flex items-center justify-center drop-shadow-[0_1px_2px_rgba(0,0,0,0.85)]">
                <span className="absolute top-0 w-[1.6px] h-2 bg-[#f5efe2]/95 rounded-full" />
                <span className="absolute bottom-0 w-[1.6px] h-2 bg-[#f5efe2]/95 rounded-full" />
                <span className="absolute left-0 h-[1.6px] w-2 bg-[#f5efe2]/95 rounded-full" />
                <span className="absolute right-0 h-[1.6px] w-2 bg-[#f5efe2]/95 rounded-full" />
                <span className="w-1 h-1 rounded-full bg-[#86efac]" />
              </div>
            )}
          </div>
        )}

      {/* Placar contextual ao entrar em uma das 2 quadras */}
      {!photoMode && !(hasSpray && sprayActive) && activeCourt !== null && (
        <div
          onPointerDown={(e) => e.stopPropagation()}
          className="fixed top-[calc(3.6rem+env(safe-area-inset-top))] sm:top-[max(0.65rem,env(safe-area-inset-top))] left-1/2 -translate-x-1/2 z-20 flex items-center gap-2 bg-[#0b1b13]/92 text-[#f5efe2] border border-[#d6ccb4]/35 rounded-xl px-3.5 py-1.5 shadow-[0_6px_18px_rgba(4,12,8,0.48)] text-xs font-bold tabular-nums whitespace-nowrap"
        >
          <span className="text-[#4ade80]">Verde {courtScore[0]}</span>
          <span className="text-[#d6ccb4]/45">x</span>
          <span className="text-[#e9c46a]">{courtScore[1]} Amarelo</span>
          <button
            type="button"
            onClick={() => onOpenFootballModal(activeCourt)}
            className="ml-1 px-2.5 py-0.5 rounded-lg bg-[#2d6a4f] hover:bg-[#388060] text-[#f5efe2] border border-[#86efac]/35 text-[10px] font-bold cursor-pointer transition-colors"
          >
            {footballTeam === 'verde' ? 'Verde' : 'Amarelo'}
          </button>
        </div>
      )}

      {/* 3rd-Person Photo Mode Bar */}
      {photoMode && (
        <div
          onPointerDown={(e) => e.stopPropagation()}
          className="fixed bottom-[calc(0.85rem+env(safe-area-inset-bottom))] left-1/2 -translate-x-1/2 z-30 flex flex-col items-center gap-2 max-w-[94vw]"
        >
          <div className="flex items-center gap-1 bg-[#0b1b13]/94 border border-[#d6ccb4]/30 rounded-xl px-2 py-1 shadow-lg overflow-x-auto max-w-[92vw]">
            {QUICK_GESTURES.map((g) => (
              <button
                key={g.label}
                type="button"
                title={g.label}
                aria-label={`Posar: ${g.label}`}
                onClick={() => onSendPose(g.pose, '')}
                className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-semibold text-[#f5efe2] hover:bg-[#193829] active:scale-95 transition-all cursor-pointer whitespace-nowrap"
              >
                {renderGestureIcon(g.pose)}
                <span>{g.label}</span>
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1.5 bg-[#0b1b13]/96 border border-[#d6ccb4]/35 rounded-2xl p-1.5 shadow-[0_8px_28px_rgba(4,12,8,0.58)]">
            <button
              type="button"
              onClick={onCapturePhoto}
              className="flex items-center gap-1.5 px-4 py-2.5 min-h-[44px] rounded-xl text-xs sm:text-sm font-bold bg-[#2d6a4f] hover:bg-[#388060] text-[#f5efe2] border border-[#86efac]/45 active:scale-95 transition-all cursor-pointer whitespace-nowrap"
            >
              <Camera className="w-4 h-4 text-[#86efac]" aria-hidden="true" />
              <span>Tirar Foto</span>
            </button>

            <button
              type="button"
              onClick={onFlipPhotoAngle}
              title="Virar ângulo"
              aria-label="Virar ângulo"
              className="flex items-center gap-1 px-3.5 py-2.5 min-h-[44px] rounded-xl text-xs font-semibold bg-[#132b1f] hover:bg-[#1b3c2c] text-[#f5efe2] border border-[#d6ccb4]/22 cursor-pointer whitespace-nowrap"
            >
              <RefreshCw className="w-4 h-4 text-[#e9c46a]" aria-hidden="true" />
              <span className="hidden sm:inline">Virar</span>
            </button>

            <button
              type="button"
              onClick={onTogglePhotoMode}
              title="Sair do modo foto"
              aria-label="Sair do modo foto"
              className="flex items-center gap-1 px-3.5 py-2.5 min-h-[44px] rounded-xl text-xs font-bold bg-[#991b1b] hover:bg-[#b91c1c] text-[#fef2f2] cursor-pointer whitespace-nowrap"
            >
              <X className="w-4 h-4" aria-hidden="true" />
              <span>Sair</span>
            </button>
          </div>
        </div>
      )}

      {/* Spray Studio Bar */}
      {!photoMode && hasSpray && sprayActive && (
        <SprayStudioBar
          sprayColor={sprayColor}
          sprayMode={sprayMode}
          spraySize={spraySize}
          sprayDensity={sprayDensity}
          sprayContinuous={sprayContinuous}
          canUndo={canUndoSpray}
          pointerLocked={pointerLocked}
          showTouchControls={showTouchControls}
          onSelectColor={onSelectSprayColor}
          onChangeMode={onChangeSprayMode}
          onChangeSize={onChangeSpraySize}
          onChangeDensity={onChangeSprayDensity}
          onChangeContinuous={onChangeSprayContinuous}
          onUndo={onUndoSpray}
          onClose={onToggleSpray}
        />
      )}

      {/* Desktop / Chromebook centered contextual interaction prompt (clean & flicker-free) */}
      {!photoMode && !showTouchControls && (
        <AnimatePresence mode="wait">
          {showContextPrompt && contextAction && (
            <motion.div
              key={`${contextAction.kind}:${contextAction.label}`}
              onPointerDown={(e) => e.stopPropagation()}
              initial={prefersReduced ? { opacity: 0 } : { opacity: 0, y: 8, scale: 0.96 }}
              animate={prefersReduced ? { opacity: 1 } : { opacity: 1, y: 0, scale: 1 }}
              exit={prefersReduced ? { opacity: 0 } : { opacity: 0, y: 6, scale: 0.97 }}
              transition={{ duration: 0.16, ease: 'easeOut' }}
              className={`fixed left-1/2 -translate-x-1/2 z-20 max-w-[88vw] ${
                !pointerLocked && !touchpadGlideActive
                  ? 'bottom-[calc(4rem+env(safe-area-inset-bottom))]'
                  : 'bottom-[calc(1.35rem+env(safe-area-inset-bottom))]'
              }`}
            >
              <button
                type="button"
                onPointerDown={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  onTriggerContextAction();
                }}
                aria-label={contextAction.label}
                className={`min-h-[44px] px-4 py-2 rounded-xl flex items-center gap-2.5 border shadow-[0_10px_28px_rgba(4,12,8,0.58)] active:scale-97 transition-colors text-xs sm:text-sm font-bold cursor-pointer ${
                  isProerdPrompt
                    ? 'bg-[#1f1312]/95 text-[#f5efe2] border-[#e9c46a]/65 hover:bg-[#2b1a18]'
                    : 'bg-[#0b1b13]/95 text-[#f5efe2] border-[#86efac]/60 hover:bg-[#143022]'
                }`}
              >
                <kbd
                  className={`inline-flex items-center justify-center w-6 h-6 rounded-md font-[var(--font-mono)] text-[11px] font-black shrink-0 ${
                    isProerdPrompt
                      ? 'bg-[#e9c46a] text-[#1a1206]'
                      : 'bg-[#2d6a4f] text-[#f5efe2] border border-[#86efac]/55'
                  }`}
                >
                  E
                </kbd>
                <span className={isProerdPrompt ? 'text-[#e9c46a]' : 'text-[#86efac]'}>
                  {renderContextIcon(contextAction.kind)}
                </span>
                <span className="truncate">{contextAction.label}</span>
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      )}

      {/* Left Half: Floating Dynamic-Following Stylized Analog Stick (Mobile / Tablet only) */}
      {showTouchControls && (
        <>
          <div
            aria-label="Área do analógico de movimento"
            onPointerDown={(e) => {
              e.preventDefault();
              e.stopPropagation();
              const origin = clampOrigin(e.clientX, e.clientY);
              joyPointerIdRef.current = e.pointerId;
              joyOriginRef.current = origin;
              joyStartRef.current = { x: e.clientX, y: e.clientY, time: performance.now() };
              joyMovedRef.current = false;
              setJoyOrigin(origin);
              setKnobOffset({ x: 0, y: 0 });
              try {
                e.currentTarget.setPointerCapture(e.pointerId);
              } catch {
                // Ignore
              }
            }}
            onPointerMove={(e) => {
              if (joyPointerIdRef.current !== e.pointerId || !joyOriginRef.current) return;
              const start = joyStartRef.current;
              if (start && Math.hypot(e.clientX - start.x, e.clientY - start.y) > 7) {
                joyMovedRef.current = true;
              }
              const dx = e.clientX - joyOriginRef.current.x;
              const dy = e.clientY - joyOriginRef.current.y;
              const dist = Math.hypot(dx, dy);
              if (dist > MAX_JOY_RADIUS) {
                const nx = dx / dist;
                const ny = dy / dist;
                const kx = nx * MAX_JOY_RADIUS;
                const ky = ny * MAX_JOY_RADIUS;
                const nextOrigin = clampOrigin(e.clientX - kx, e.clientY - ky);
                joyOriginRef.current = nextOrigin;
                setJoyOrigin(nextOrigin);
                setKnobOffset({ x: kx, y: ky });
                onJoystickMove(nx, ny);
              } else {
                setKnobOffset({ x: dx, y: dy });
                onJoystickMove(dx / MAX_JOY_RADIUS, dy / MAX_JOY_RADIUS);
              }
            }}
            onPointerUp={(e) => {
              if (joyPointerIdRef.current !== e.pointerId) return;
              const start = joyStartRef.current;
              const wasQuickTap =
                !joyMovedRef.current &&
                start !== null &&
                performance.now() - start.time < 260;
              const tapX = e.clientX;
              const tapY = e.clientY;
              resetJoystick();
              if (wasQuickTap) {
                onTapWorld?.(tapX, tapY);
              }
            }}
            onPointerCancel={resetJoystick}
            onLostPointerCapture={resetJoystick}
            className={`fixed left-0 w-1/2 z-10 touch-none select-none ${
              photoMode || (hasSpray && sprayActive) ? 'bottom-0 h-[54%]' : 'top-14 bottom-0'
            }`}
          />

          {/* Botanical Resting Ring with 4 Directional Chevrons */}
          {!joyOrigin && (
            <div
              aria-hidden="true"
              className={`pointer-events-none fixed left-[max(0.95rem,env(safe-area-inset-left))] sm:left-[max(1.25rem,env(safe-area-inset-left))] z-15 ${
                photoMode
                  ? 'bottom-[calc(8.5rem+env(safe-area-inset-bottom))] sm:bottom-[calc(1rem+env(safe-area-inset-bottom))] [@media(max-height:500px)]:bottom-[calc(5.2rem+env(safe-area-inset-bottom))]'
                  : 'bottom-[calc(1rem+env(safe-area-inset-bottom))]'
              }`}
            >
              <div className="relative w-24 h-24 sm:w-26 sm:h-26 [@media(max-height:500px)]:w-21 [@media(max-height:500px)]:h-21 rounded-full bg-[#0b1b13]/58 border-2 border-[#d6ccb4]/55 shadow-[0_6px_18px_rgba(4,12,8,0.38)] flex items-center justify-center">
                <ChevronUp className="absolute top-1.5 w-3.5 h-3.5 text-[#f5efe2]/65" />
                <ChevronDown className="absolute bottom-1.5 w-3.5 h-3.5 text-[#f5efe2]/65" />
                <ChevronLeft className="absolute left-1.5 w-3.5 h-3.5 text-[#f5efe2]/65" />
                <ChevronRight className="absolute right-1.5 w-3.5 h-3.5 text-[#f5efe2]/65" />
                <div className="w-9 h-9 sm:w-10 sm:h-10 [@media(max-height:500px)]:w-8 [@media(max-height:500px)]:h-8 rounded-full bg-[#86efac]/75 border border-[#f5efe2]/70 shadow-inner" />
              </div>
            </div>
          )}

          {/* Active Dynamic Following Joystick */}
          {joyOrigin && (
            <div
              aria-hidden="true"
              style={{ left: joyOrigin.x, top: joyOrigin.y }}
              className="pointer-events-none fixed -translate-x-1/2 -translate-y-1/2 z-20"
            >
              <div className="relative w-26 h-26 rounded-full bg-[#0b1b13]/72 border-2 border-[#4ade80] shadow-[0_0_20px_rgba(74,222,128,0.35)] flex items-center justify-center">
                <ChevronUp className="absolute top-1.5 w-3.5 h-3.5 text-[#86efac]" />
                <ChevronDown className="absolute bottom-1.5 w-3.5 h-3.5 text-[#86efac]" />
                <ChevronLeft className="absolute left-1.5 w-3.5 h-3.5 text-[#86efac]" />
                <ChevronRight className="absolute right-1.5 w-3.5 h-3.5 text-[#86efac]" />
                <div
                  style={{ transform: `translate(${knobOffset.x}px, ${knobOffset.y}px)` }}
                  className="w-10 h-10 rounded-full bg-[#f5efe2]/92 border-2 border-[#86efac] shadow-md"
                />
              </div>
            </div>
          )}
        </>
      )}

      {/* Desktop / Chromebook: Minimal bottom-right keyboard hints ONLY (zero mobile touch buttons) */}
      {!photoMode && !showTouchControls && (
        <div
          onPointerDown={(e) => e.stopPropagation()}
          className={`fixed right-3.5 bottom-[calc(0.95rem+env(safe-area-inset-bottom))] z-20 flex flex-col items-end gap-1.5 ${
            pointerLocked ? 'pointer-events-none' : 'pointer-events-auto'
          }`}
        >
          {isAdmin && adminFly && (
            <div className="flex items-center gap-2 px-2.5 py-1 rounded-lg bg-[#0b1b13]/84 border border-[#e9c46a]/45 text-[11px] text-[#e6e0d0]">
              <kbd className="px-1 py-0.5 rounded bg-[#142e21] font-[var(--font-mono)] text-[10px] font-bold text-[#e9c46a]">
                Espaço
              </kbd>
              <span>Subir</span>
              <span className="text-[#d6ccb4]/35">·</span>
              <kbd className="px-1 py-0.5 rounded bg-[#142e21] font-[var(--font-mono)] text-[10px] font-bold text-[#e9c46a]">
                C
              </kbd>
              <span>Descer</span>
            </div>
          )}

          {activeCourt !== null && footballPosition === 'goleiro' && (
            <div className="flex items-center gap-2 px-2.5 py-1 rounded-lg bg-[#0b1b13]/86 border border-[#e9c46a]/50 text-[11px] text-[#e6e0d0]">
              <kbd className="px-1 py-0.5 rounded bg-[#142e21] font-[var(--font-mono)] text-[10px] font-bold text-[#86efac]">
                Q
              </kbd>
              <span>Esq</span>
              <span className="text-[#d6ccb4]/35">·</span>
              <kbd className="px-1 py-0.5 rounded bg-[#142e21] font-[var(--font-mono)] text-[10px] font-bold text-[#e9c46a]">
                C
              </kbd>
              <span>Defender</span>
              <span className="text-[#d6ccb4]/35">·</span>
              <kbd className="px-1 py-0.5 rounded bg-[#142e21] font-[var(--font-mono)] text-[10px] font-bold text-[#86efac]">
                R
              </kbd>
              <span>Dir</span>
            </div>
          )}

          {nearbyBallDist !== null && (
            <div className="flex flex-col items-end gap-1">
              {sureGoalReady && (
                <div className="px-2.5 py-0.5 rounded-md bg-[#1d1707] text-[#e9c46a] border border-[#e9c46a] text-[10px] font-black uppercase tracking-wider">
                  Gol Supremo pronto
                </div>
              )}
              {!sureGoalReady && ownGoalAimed && (
                <div className="px-2.5 py-0.5 rounded-md bg-[#450a0a] text-[#fecaca] border border-[#f87171]/70 text-[10px] font-bold">
                  Seu próprio gol
                </div>
              )}
              <div className="flex items-center gap-2 px-2.5 py-1 rounded-lg bg-[#0b1b13]/86 border border-[#d6ccb4]/28 text-[11px] text-[#e6e0d0]">
                <kbd className="px-1 py-0.5 rounded bg-[#142e21] font-[var(--font-mono)] text-[10px] font-bold text-[#86efac]">
                  Z
                </kbd>
                <span>Fraco</span>
                <span className="text-[#d6ccb4]/35">·</span>
                <kbd
                  className={`px-1 py-0.5 rounded font-[var(--font-mono)] text-[10px] font-bold ${
                    sureGoalReady
                      ? 'bg-[#e9c46a] text-[#102117]'
                      : 'bg-[#142e21] text-[#e9c46a]'
                  }`}
                >
                  F
                </kbd>
                <span className={sureGoalReady ? 'font-bold text-[#e9c46a]' : ''}>
                  {sureGoalReady ? 'Supremo' : 'Forte'}
                </span>
                <span className="text-[#d6ccb4]/35">·</span>
                <kbd className="px-1 py-0.5 rounded bg-[#142e21] font-[var(--font-mono)] text-[10px] font-bold text-[#86efac]">
                  V
                </kbd>
                <span>Cavadinha</span>
              </div>
            </div>
          )}

          {(isSitting || isReacting) && (
            <div className="flex items-center gap-2 px-2.5 py-1 rounded-lg bg-[#0b1b13]/86 border border-[#86efac]/40 text-[11px] text-[#e6e0d0]">
              {isSitting && (
                <>
                  <kbd className="px-1.5 py-0.5 rounded bg-[#142e21] font-[var(--font-mono)] text-[10px] font-bold text-[#86efac]">
                    Espaço
                  </kbd>
                  <span>Levantar</span>
                </>
              )}
              {isSitting && isReacting && <span className="text-[#d6ccb4]/35">·</span>}
              {isReacting && (
                <>
                  <kbd className="px-1.5 py-0.5 rounded bg-[#142e21] font-[var(--font-mono)] text-[10px] font-bold text-[#fca5a5]">
                    Esc
                  </kbd>
                  <span>Sair da reação</span>
                </>
              )}
            </div>
          )}

          <div className="flex items-center gap-2 px-2.5 py-1.5 rounded-lg bg-[#0b1b13]/78 border border-[#d6ccb4]/22 text-[11px] text-[#c5d1c8]">
            {hasSpray && (
              <>
                <button
                  type="button"
                  onClick={onToggleSpray}
                  className={`inline-flex items-center gap-1 cursor-pointer hover:text-[#f5efe2] ${
                    sprayActive ? 'text-[#86efac] font-bold' : ''
                  }`}
                >
                  <kbd className="px-1 py-0.5 rounded bg-[#142e21] font-[var(--font-mono)] text-[10px] font-bold text-[#86efac]">
                    B
                  </kbd>
                  <span>Spray</span>
                </button>
                <span className="text-[#d6ccb4]/30" aria-hidden="true">
                  ·
                </span>
              </>
            )}
            <button
              type="button"
              onClick={() => onSendPose('thumbsup', '')}
              className="inline-flex items-center gap-1 cursor-pointer hover:text-[#f5efe2]"
            >
              <kbd className="px-1 py-0.5 rounded bg-[#142e21] font-[var(--font-mono)] text-[10px] font-bold text-[#86efac]">
                G
              </kbd>
              <span>Joinha</span>
            </button>
            <span className="text-[#d6ccb4]/30" aria-hidden="true">
              ·
            </span>
            <button
              type="button"
              onClick={onTogglePhotoMode}
              className="inline-flex items-center gap-1 cursor-pointer hover:text-[#f5efe2]"
            >
              <kbd className="px-1 py-0.5 rounded bg-[#142e21] font-[var(--font-mono)] text-[10px] font-bold text-[#86efac]">
                P
              </kbd>
              <span>Foto</span>
            </button>
          </div>
        </div>
      )}

      {/* Mobile / Tablet ONLY: Right Thumb Touch Controls */}
      {!photoMode && showTouchControls && (
        <div
          onPointerDown={(e) => e.stopPropagation()}
          className="fixed right-[max(0.75rem,env(safe-area-inset-right))] sm:right-[max(1.25rem,env(safe-area-inset-right))] bottom-[calc(0.9rem+env(safe-area-inset-bottom))] z-20 flex flex-col items-end gap-2 max-w-[74vw]"
        >
          {/* Admin Fly Vertical Buttons */}
          {isAdmin && adminFly && (
            <div className="flex items-center gap-1.5 bg-[#0b1b13]/92 border border-[#e9c46a]/65 rounded-xl p-1 shadow-lg">
              <button
                type="button"
                aria-label="Subir voando"
                onPointerDown={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  onVerticalMove(1);
                }}
                onPointerUp={() => onVerticalMove(0)}
                onPointerLeave={() => onVerticalMove(0)}
                onPointerCancel={() => onVerticalMove(0)}
                className="w-10 h-9 rounded-lg flex items-center justify-center bg-[#e9c46a] text-[#102117] touch-none cursor-pointer"
              >
                <ArrowUp className="w-4 h-4" />
              </button>
              <button
                type="button"
                aria-label="Descer voando"
                onPointerDown={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  onVerticalMove(-1);
                }}
                onPointerUp={() => onVerticalMove(0)}
                onPointerLeave={() => onVerticalMove(0)}
                onPointerCancel={() => onVerticalMove(0)}
                className="w-10 h-9 rounded-lg flex items-center justify-center bg-[#153124] text-[#f5efe2] touch-none cursor-pointer"
              >
                <ArrowDown className="w-4 h-4" />
              </button>
            </div>
          )}

          {/* Click-away dismiss layer for reactions menu */}
          {gesturesOpen && (
            <div
              className="fixed inset-0 z-[-1]"
              aria-hidden="true"
              onPointerDown={() => setGesturesOpen(false)}
            />
          )}

          {/* Quick Reactions Popover */}
          {gesturesOpen && (
            <div className="flex flex-wrap items-center justify-end gap-1 bg-[#0b1b13]/96 border border-[#d6ccb4]/35 rounded-2xl p-1.5 shadow-[0_10px_28px_rgba(4,12,8,0.58)] max-w-[82vw]">
              {QUICK_GESTURES.map((g) => (
                <button
                  key={g.label}
                  type="button"
                  onClick={() => {
                    onSendPose(g.pose, '');
                    setGesturesOpen(false);
                  }}
                  className="flex items-center gap-1.5 px-2.5 py-2 rounded-xl text-xs font-semibold text-[#f5efe2] hover:bg-[#193829] cursor-pointer transition-colors"
                >
                  <span className="text-[#86efac]">{renderGestureIcon(g.pose)}</span>
                  <span>{g.label}</span>
                </button>
              ))}
              <button
                type="button"
                onClick={() => setGesturesOpen(false)}
                aria-label="Sair das reações"
                className="flex items-center gap-1 px-2.5 py-2 rounded-xl text-xs font-bold bg-[#991b1b] text-[#fef2f2] hover:bg-[#b91c1c] cursor-pointer"
              >
                <X className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Sair</span>
              </button>
            </div>
          )}

          {/* Compact Utility Buttons Row */}
          <div className="flex items-center gap-2">
            {activeCourt !== null && (
              <button
                type="button"
                onClick={() => onOpenFootballModal(activeCourt)}
                aria-label="Posição no futebol"
                className="h-11 px-3 rounded-xl flex items-center gap-1.5 bg-[#0b1b13]/90 text-[#f5efe2] border border-[#d6ccb4]/32 hover:border-[#e9c46a] shadow-[0_4px_14px_rgba(4,12,8,0.45)] text-xs font-bold active:scale-95 transition-all cursor-pointer"
              >
                <Shield className="w-4 h-4 text-[#e9c46a]" aria-hidden="true" />
                <span className="hidden sm:inline">Posição</span>
              </button>
            )}

            {hasSpray && (
              <button
                type="button"
                onClick={onToggleSpray}
                aria-label="Alternar spray"
                className={`h-11 px-3 rounded-xl flex items-center gap-1.5 border shadow-[0_4px_14px_rgba(4,12,8,0.45)] text-xs font-bold active:scale-95 transition-all cursor-pointer ${
                  sprayActive
                    ? 'bg-[#2d6a4f] text-[#f5efe2] border-[#86efac]/75'
                    : 'bg-[#0b1b13]/90 text-[#f5efe2] border-[#d6ccb4]/32 hover:border-[#86efac]/60'
                }`}
              >
                <Paintbrush className="w-4 h-4 text-[#86efac]" aria-hidden="true" />
                <span className="hidden sm:inline">Spray</span>
              </button>
            )}

            <button
              type="button"
              onPointerDown={(e) => {
                e.preventDefault();
                e.stopPropagation();
                onToggleSprint();
              }}
              aria-label={sprinting ? 'Parar de correr' : 'Correr'}
              aria-pressed={sprinting}
              className={`w-12 h-12 rounded-full flex flex-col items-center justify-center gap-0.5 border-2 shadow-[0_4px_14px_rgba(4,12,8,0.45)] active:scale-95 transition-all touch-none cursor-pointer ${
                sprinting
                  ? 'bg-[#2d6a4f] border-[#86efac] text-[#f5efe2]'
                  : 'bg-[#0b1b13]/84 border-[#d6ccb4]/45 text-[#f5efe2] hover:border-[#86efac]'
              }`}
            >
              <Footprints className="w-4 h-4" aria-hidden="true" />
              <span className="text-[8.5px] font-bold leading-none">Correr</span>
            </button>

            <button
              type="button"
              onClick={() => setGesturesOpen((o) => !o)}
              aria-label="Gestos e joinha"
              aria-expanded={gesturesOpen}
              className={`w-11 h-11 rounded-xl flex items-center justify-center border shadow-[0_4px_14px_rgba(4,12,8,0.45)] active:scale-95 transition-all cursor-pointer ${
                gesturesOpen
                  ? 'bg-[#2d6a4f] text-[#f5efe2] border-[#86efac]/75'
                  : 'bg-[#0b1b13]/90 text-[#f5efe2] border-[#d6ccb4]/32 hover:border-[#86efac]/60'
              }`}
            >
              <ThumbsUp className="w-4 h-4" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={onTogglePhotoMode}
              title="Foto em 3ª pessoa"
              aria-label="Foto em 3ª pessoa"
              className="w-11 h-11 rounded-xl flex items-center justify-center bg-[#0b1b13]/90 text-[#f5efe2] border border-[#d6ccb4]/32 hover:border-[#86efac]/60 shadow-[0_4px_14px_rgba(4,12,8,0.45)] active:scale-95 transition-all cursor-pointer"
            >
              <Camera className="w-4 h-4 text-[#86efac]" aria-hidden="true" />
            </button>
          </div>

          {/* Dedicated Goalkeeper Save & Dive Mechanics Bar */}
          {activeCourt !== null && footballPosition === 'goleiro' && (
            <div className="flex items-center gap-1.5 bg-[#0b1b13]/94 border border-[#e9c46a]/70 rounded-xl p-1 shadow-[0_6px_22px_rgba(4,12,8,0.52)]">
              <button
                type="button"
                onPointerDown={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  onGoalkeeperDive(-1);
                }}
                aria-label="Defender para a esquerda"
                className="min-h-[42px] px-3 rounded-lg flex items-center gap-1 bg-[#2d6a4f] hover:bg-[#388060] text-[#f5efe2] active:scale-95 transition-transform text-xs font-bold touch-none cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" aria-hidden="true" />
                <span>Def. Esq</span>
              </button>

              <button
                type="button"
                onPointerDown={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  onGoalkeeperDive(0);
                }}
                aria-label="Defender saída frontal"
                className="min-h-[42px] px-3 rounded-lg flex items-center gap-1 bg-[#e9c46a] text-[#102117] active:scale-95 transition-transform text-xs font-extrabold touch-none cursor-pointer"
              >
                <Shield className="w-4 h-4" aria-hidden="true" />
                <span>Defender</span>
              </button>

              <button
                type="button"
                onPointerDown={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  onGoalkeeperDive(1);
                }}
                aria-label="Defender para a direita"
                className="min-h-[42px] px-3 rounded-lg flex items-center gap-1 bg-[#2d6a4f] hover:bg-[#388060] text-[#f5efe2] active:scale-95 transition-transform text-xs font-bold touch-none cursor-pointer"
              >
                <span>Def. Dir</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          )}

          {/* Primary Instant-Touch Gameplay Row */}
          <div className="flex items-center gap-2">
            {isReacting && (
              <button
                type="button"
                onPointerDown={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  onCancelReaction();
                }}
                aria-label="Sair da reação"
                className="min-h-[46px] px-4 rounded-xl flex items-center gap-1.5 bg-[#991b1b] text-[#fef2f2] border border-[#fecaca]/55 shadow-lg active:scale-95 transition-transform text-xs font-bold touch-none cursor-pointer"
              >
                <X className="w-4 h-4" aria-hidden="true" />
                <span>Sair</span>
              </button>
            )}

            {isSitting && (
              <button
                type="button"
                onPointerDown={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  onStandUp();
                }}
                className="min-h-[46px] px-4 rounded-xl flex items-center gap-1.5 bg-[#0b1b13]/94 text-[#f5efe2] border border-[#86efac]/55 shadow-lg active:scale-95 transition-transform text-xs font-bold touch-none cursor-pointer"
              >
                <ArrowUp className="w-4 h-4 text-[#86efac]" aria-hidden="true" />
                <span>Levantar</span>
              </button>
            )}

            {hasSpray && sprayActive && (
              <button
                type="button"
                onPointerDown={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  try {
                    e.currentTarget.setPointerCapture(e.pointerId);
                  } catch {
                    // Ignore
                  }
                  onMobileSprayHold(true);
                }}
                onPointerUp={() => onMobileSprayHold(false)}
                onPointerCancel={() => onMobileSprayHold(false)}
                onLostPointerCapture={() => onMobileSprayHold(false)}
                aria-label={sprayMode === 'erase' ? 'Segurar para apagar tinta' : 'Segurar para pintar'}
                className={`w-16 h-16 rounded-full flex flex-col items-center justify-center gap-0.5 border-2 border-[#f5efe2] shadow-[0_6px_20px_rgba(4,12,8,0.48)] active:scale-95 transition-transform text-[10px] font-extrabold touch-none cursor-pointer ${
                  sprayMode === 'erase'
                    ? 'bg-[#b45309] text-[#f5efe2]'
                    : 'bg-[#2d6a4f] text-[#f5efe2]'
                }`}
              >
                {sprayMode === 'erase' ? (
                  <Eraser className="w-5 h-5" aria-hidden="true" />
                ) : (
                  <Paintbrush className="w-5 h-5" aria-hidden="true" />
                )}
                <span>{sprayMode === 'erase' ? 'Apagar' : 'Pintar'}</span>
              </button>
            )}

            {nearbyBallDist !== null && (
              <div className="flex flex-col items-end gap-1.5">
                {sureGoalReady && (
                  <div className="pointer-events-none px-3 py-0.5 rounded-lg bg-[#1d1707] text-[#e9c46a] border border-[#e9c46a] text-[10px] font-black uppercase tracking-wider shadow-lg">
                    Gol Supremo pronto
                  </div>
                )}
                {!sureGoalReady && ownGoalAimed && (
                  <div className="pointer-events-none px-2.5 py-0.5 rounded-lg bg-[#450a0a] text-[#fecaca] border border-[#f87171]/70 text-[10px] font-bold shadow">
                    Seu próprio gol
                  </div>
                )}
                <div className="flex items-center gap-1.5 bg-[#0b1b13]/94 border border-[#d6ccb4]/35 rounded-xl p-1 shadow-[0_6px_22px_rgba(4,12,8,0.52)]">
                  <button
                    type="button"
                    onPointerDown={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      onKickBall('fraco');
                    }}
                    aria-label="Chute fraco / passe"
                    className="min-h-[42px] px-3 rounded-lg flex items-center gap-1 bg-[#153124] hover:bg-[#1e4332] text-[#f5efe2] active:scale-95 transition-transform text-xs font-bold touch-none cursor-pointer whitespace-nowrap"
                  >
                    <span>Fraco</span>
                  </button>

                  <button
                    type="button"
                    onPointerDown={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      onKickBall('forte');
                    }}
                    aria-label={sureGoalReady ? 'Chutar Gol Supremo' : 'Chute forte'}
                    className={`min-h-[42px] px-3.5 rounded-lg flex items-center gap-1 active:scale-95 transition-transform text-xs font-extrabold touch-none cursor-pointer whitespace-nowrap ${
                      sureGoalReady
                        ? 'bg-[#e9c46a] text-[#102117] border border-[#f5efe2] shadow-[0_0_16px_rgba(233,196,106,0.65)]'
                        : 'bg-[#b45309] hover:bg-[#d97706] text-[#f5efe2]'
                    }`}
                  >
                    {sureGoalReady ? (
                      <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                    ) : (
                      <CircleDot className="w-3.5 h-3.5" aria-hidden="true" />
                    )}
                    <span>{sureGoalReady ? 'Supremo!' : 'Forte'}</span>
                  </button>

                  <button
                    type="button"
                    onPointerDown={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      onKickBall('cavadinha');
                    }}
                    aria-label="Chute cavadinha por cobertura"
                    className="min-h-[42px] px-3 rounded-lg flex items-center gap-1 bg-[#2d6a4f] hover:bg-[#388060] text-[#f5efe2] active:scale-95 transition-transform text-xs font-bold touch-none cursor-pointer whitespace-nowrap"
                  >
                    <TrendingUp className="w-3.5 h-3.5 text-[#86efac]" aria-hidden="true" />
                    <span>Cavadinha</span>
                  </button>
                </div>
              </div>
            )}

            {/* Mobile contextual interaction button beside Jump */}
            {showContextPrompt && contextAction && (
              <button
                type="button"
                onPointerDown={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  onTriggerContextAction();
                }}
                aria-label={contextAction.label}
                className={`min-h-[50px] px-4 rounded-2xl flex items-center gap-2 border-2 shadow-[0_6px_20px_rgba(4,12,8,0.5)] active:scale-95 transition-transform text-xs font-bold max-w-[46vw] touch-none cursor-pointer ${
                  isProerdPrompt
                    ? 'bg-[#7f1d1d] text-[#f5efe2] border-[#e9c46a]'
                    : 'bg-[#2d6a4f] text-[#f5efe2] border-[#86efac]'
                }`}
              >
                {renderContextIcon(contextAction.kind)}
                <span className="truncate">{contextAction.label}</span>
              </button>
            )}

            <button
              type="button"
              onPointerDown={(e) => {
                e.preventDefault();
                e.stopPropagation();
                onJump();
              }}
              aria-label="Pular"
              className="w-16 h-16 rounded-full flex flex-col items-center justify-center gap-0.5 bg-[#0b1b13]/86 text-[#f5efe2] border-2 border-[#d6ccb4]/60 hover:border-[#86efac] shadow-[0_6px_20px_rgba(4,12,8,0.48)] active:scale-95 transition-transform text-[10px] font-bold touch-none cursor-pointer shrink-0"
            >
              <ArrowUp className="w-5 h-5 text-[#86efac]" aria-hidden="true" />
              <span>Pular</span>
            </button>
          </div>
        </div>
      )}
    </>
  );
}
