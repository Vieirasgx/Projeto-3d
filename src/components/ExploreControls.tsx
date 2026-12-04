import { useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Bell,
  BookOpen,
  Camera,
  CircleDot,
  DoorOpen,
  Droplets,
  Hand,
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
  X,
} from 'lucide-react';
import { AvatarPose, FootballPosition, FootballTeam, QUICK_GESTURES } from '../scene/data';
import { ProximityAction } from '../scene/worldBuilder';
import { SprayStudioBar } from './SprayStudioBar';

interface ExploreControlsProps {
  visible: boolean;
  showTouchControls: boolean;
  contextAction: { kind: ProximityAction['kind']; label: string } | null;
  hasSpray: boolean;
  sprayActive: boolean;
  sprayMode: 'paint' | 'erase';
  sprayColor: string;
  spraySize: number;
  sprayDensity: 1 | 2 | 3;
  sprayContinuous: boolean;
  activeCourt: 0 | 1 | null;
  nearbyBallDist: number | null;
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
  onKickBall: () => void;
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
  onTogglePhotoMode: () => void;
  onCapturePhoto: () => void;
  onFlipPhotoAngle: () => void;
  onTapWorld?: (clientX: number, clientY: number) => void;
}

function renderContextIcon(kind: ProximityAction['kind']) {
  switch (kind) {
    case 'door':
      return <DoorOpen className="w-5 h-5 shrink-0" />;
    case 'locked':
      return <Lock className="w-5 h-5 shrink-0" />;
    case 'bell':
      return <Bell className="w-5 h-5 shrink-0" />;
    case 'water':
      return <Droplets className="w-5 h-5 shrink-0" />;
    case 'compost':
    case 'compost_quiz':
      return <Recycle className="w-5 h-5 shrink-0" />;
    case 'tire':
      return <Sprout className="w-5 h-5 shrink-0" />;
    case 'spray':
      return <Paintbrush className="w-5 h-5 shrink-0" />;
    case 'ball':
      return <CircleDot className="w-5 h-5 shrink-0" />;
    case 'football':
      return <Shield className="w-5 h-5 shrink-0" />;
    case 'chalkboard':
      return <PenLine className="w-5 h-5 shrink-0" />;
    case 'exhibition':
      return <BookOpen className="w-5 h-5 shrink-0" />;
    case 'sit':
      return <Hand className="w-5 h-5 shrink-0" />;
    default:
      return <Hand className="w-5 h-5 shrink-0" />;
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
  contextAction,
  hasSpray,
  sprayActive,
  sprayMode,
  sprayColor,
  spraySize,
  sprayDensity,
  sprayContinuous,
  activeCourt,
  nearbyBallDist,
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
  onTogglePhotoMode,
  onCapturePhoto,
  onFlipPhotoAngle,
  onTapWorld,
}: ExploreControlsProps) {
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
      x: Math.max(44, Math.min(w * 0.5 - 32, x)),
      y: Math.max(72, Math.min(h - 44, y)),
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

  return (
    <>
      {/* Placar contextual ao entrar em uma das 2 quadras */}
      {!photoMode && !(hasSpray && sprayActive) && activeCourt !== null && (
        <div className="fixed top-[calc(3.6rem+env(safe-area-inset-top))] sm:top-[max(0.65rem,env(safe-area-inset-top))] left-1/2 -translate-x-1/2 z-20 flex items-center gap-2 bg-[#fafcf6]/95 dark:bg-[#182215]/95 text-[#1f2e18] dark:text-[#e6eedb] border border-[#3f7a2a]/35 dark:border-[#8fce6a]/35 rounded-xl px-3 py-1.5 shadow-md text-xs font-bold tabular-nums whitespace-nowrap">
          <span className="text-[#16a34a] dark:text-[#86efac]">Verde {courtScore[0]}</span>
          <span className="opacity-50">x</span>
          <span className="text-[#ca8a04] dark:text-[#fde047]">{courtScore[1]} Amarelo</span>
          <button
            type="button"
            onClick={() => onOpenFootballModal(activeCourt)}
            className="ml-1 px-2 py-0.5 rounded-md bg-[#e6eedb] dark:bg-[#23321f] text-[11px] font-semibold cursor-pointer hover:opacity-85"
          >
            {footballTeam === 'verde' ? 'Verde' : 'Amarelo'}
          </button>
        </div>
      )}

      {/* 3rd-Person Photo Mode Bar */}
      {photoMode && (
        <div className="fixed bottom-[calc(0.85rem+env(safe-area-inset-bottom))] left-1/2 -translate-x-1/2 z-30 flex flex-col items-center gap-2 max-w-[94vw]">
          <div className="flex items-center gap-1 bg-[#fafcf6]/95 dark:bg-[#182215]/95 border border-[#3f7a2a]/25 dark:border-[#8fce6a]/30 rounded-xl px-2 py-1 shadow-md overflow-x-auto max-w-[92vw]">
            {QUICK_GESTURES.map((g) => (
              <button
                key={g.label}
                type="button"
                title={g.label}
                aria-label={`Posar: ${g.label}`}
                onClick={() => onSendPose(g.pose, '')}
                className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-semibold text-[#1f2e18] dark:text-[#e6eedb] hover:bg-[#e6eedb] dark:hover:bg-[#23321f] active:scale-95 transition-transform cursor-pointer whitespace-nowrap"
              >
                {renderGestureIcon(g.pose)}
                <span>{g.label}</span>
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1.5 bg-[#fafcf6]/98 dark:bg-[#182215]/98 border border-[#3f7a2a]/35 dark:border-[#8fce6a]/35 rounded-2xl p-1.5 shadow-xl">
            <button
              type="button"
              onClick={onCapturePhoto}
              className="flex items-center gap-1.5 px-3.5 py-2.5 min-h-[44px] rounded-xl text-xs sm:text-sm font-bold bg-[#3f7a2a] text-white dark:bg-[#8fce6a] dark:text-[#12200e] hover:opacity-95 active:scale-95 transition-transform cursor-pointer whitespace-nowrap"
            >
              <Camera className="w-4 h-4" aria-hidden="true" />
              <span>Tirar Foto</span>
            </button>

            <button
              type="button"
              onClick={onFlipPhotoAngle}
              title="Virar ângulo"
              aria-label="Virar ângulo"
              className="flex items-center gap-1 px-3 py-2.5 min-h-[44px] rounded-xl text-xs font-semibold bg-[#e6eedb] dark:bg-[#23321f] text-[#1f2e18] dark:text-[#e6eedb] hover:opacity-90 cursor-pointer whitespace-nowrap"
            >
              <RefreshCw className="w-4 h-4" aria-hidden="true" />
              <span className="hidden sm:inline">Virar</span>
            </button>

            <button
              type="button"
              onClick={onTogglePhotoMode}
              title="Sair do modo foto"
              aria-label="Sair do modo foto"
              className="flex items-center gap-1 px-3 py-2.5 min-h-[44px] rounded-xl text-xs font-bold bg-[#fee2e2] dark:bg-[#3f1d1d] text-[#991b1b] dark:text-[#fecaca] hover:opacity-90 cursor-pointer whitespace-nowrap"
            >
              <X className="w-4 h-4" aria-hidden="true" />
              <span>Sair</span>
            </button>
          </div>
        </div>
      )}

      {/* Spray Studio Bar with Color Wheel, Size, Density & Eraser */}
      {!photoMode && hasSpray && sprayActive && (
        <SprayStudioBar
          sprayColor={sprayColor}
          sprayMode={sprayMode}
          spraySize={spraySize}
          sprayDensity={sprayDensity}
          sprayContinuous={sprayContinuous}
          onSelectColor={onSelectSprayColor}
          onChangeMode={onChangeSprayMode}
          onChangeSize={onChangeSpraySize}
          onChangeDensity={onChangeSprayDensity}
          onChangeContinuous={onChangeSprayContinuous}
          onClose={onToggleSpray}
        />
      )}

      {/* Left Half: Floating Dynamic-Following Analog Stick (Mobile / Tablet only) */}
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
              photoMode || (hasSpray && sprayActive) ? 'bottom-0 h-[54%]' : 'top-12 bottom-0'
            }`}
          />

          {/* Subtle Resting Ring when idle */}
          {!joyOrigin && (
            <div
              aria-hidden="true"
              className={`pointer-events-none fixed left-[max(0.95rem,env(safe-area-inset-left))] sm:left-[max(1.25rem,env(safe-area-inset-left))] z-15 ${
                photoMode
                  ? 'bottom-[calc(8.5rem+env(safe-area-inset-bottom))] sm:bottom-[calc(1rem+env(safe-area-inset-bottom))] [@media(max-height:500px)]:bottom-[calc(5.2rem+env(safe-area-inset-bottom))]'
                  : 'bottom-[calc(1rem+env(safe-area-inset-bottom))]'
              }`}
            >
              <div className="w-22 h-22 sm:w-24 sm:h-24 [@media(max-height:500px)]:w-20 [@media(max-height:500px)]:h-20 rounded-full bg-[#fafcf6]/30 dark:bg-[#182215]/35 border-2 border-[#3f7a2a]/45 dark:border-[#8fce6a]/45 flex items-center justify-center">
                <div className="w-9 h-9 sm:w-10 sm:h-10 [@media(max-height:500px)]:w-8 [@media(max-height:500px)]:h-8 rounded-full bg-[#3f7a2a]/65 dark:bg-[#8fce6a]/65" />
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
              <div className="w-24 h-24 rounded-full bg-[#fafcf6]/45 dark:bg-[#182215]/55 border-2 border-[#3f7a2a]/75 dark:border-[#8fce6a]/75 flex items-center justify-center shadow-lg">
                <div
                  style={{ transform: `translate(${knobOffset.x}px, ${knobOffset.y}px)` }}
                  className="w-10 h-10 rounded-full bg-[#3f7a2a]/95 dark:bg-[#8fce6a]/95 shadow-sm"
                />
              </div>
            </div>
          )}
        </>
      )}

      {/* Right Thumb: Multi-Touch onPointerDown Controls */}
      {!photoMode && (
        <div className="fixed right-[max(0.75rem,env(safe-area-inset-right))] sm:right-[max(1.25rem,env(safe-area-inset-right))] bottom-[calc(0.9rem+env(safe-area-inset-bottom))] z-20 flex flex-col items-end gap-2 max-w-[70vw]">
          {/* Admin Fly Vertical Buttons */}
          {isAdmin && adminFly && (
            <div className="flex items-center gap-1.5 bg-[#fafcf6]/90 dark:bg-[#182215]/90 border border-[#d4a017]/50 rounded-xl p-1 shadow-md">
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
                className="w-11 h-10 rounded-lg flex items-center justify-center bg-[#d4a017] text-[#141d12] touch-none cursor-pointer"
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
                className="w-11 h-10 rounded-lg flex items-center justify-center bg-[#e6eedb] dark:bg-[#23321f] text-[#1f2e18] dark:text-[#e6eedb] touch-none cursor-pointer"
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

          {/* Quick Reactions Popover with explicit Sair button */}
          {gesturesOpen && (
            <div className="flex flex-wrap items-center justify-end gap-1 bg-[#fafcf6]/98 dark:bg-[#182215]/98 border border-[#3f7a2a]/35 dark:border-[#8fce6a]/35 rounded-xl p-1.5 shadow-lg max-w-[82vw]">
              {QUICK_GESTURES.map((g) => (
                <button
                  key={g.label}
                  type="button"
                  onClick={() => {
                    onSendPose(g.pose, '');
                    setGesturesOpen(false);
                  }}
                  className="flex items-center gap-1 px-2.5 py-2 rounded-lg text-xs font-semibold text-[#1f2e18] dark:text-[#e6eedb] hover:bg-[#e6eedb] dark:hover:bg-[#23321f] cursor-pointer"
                >
                  {renderGestureIcon(g.pose)}
                  <span>{g.label}</span>
                </button>
              ))}
              <button
                type="button"
                onClick={() => setGesturesOpen(false)}
                aria-label="Sair das reações"
                className="flex items-center gap-1 px-2.5 py-2 rounded-lg text-xs font-bold bg-[#fee2e2] dark:bg-[#3f1d1d] text-[#991b1b] dark:text-[#fecaca] hover:opacity-90 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Sair</span>
              </button>
            </div>
          )}

          {/* Compact Utility Icons Row */}
          <div className="flex items-center gap-1.5">
            {activeCourt !== null && (
              <button
                type="button"
                onClick={() => onOpenFootballModal(activeCourt)}
                aria-label="Posição no futebol"
                className="min-h-[40px] px-2.5 rounded-xl flex items-center gap-1 bg-[#fafcf6]/90 dark:bg-[#182215]/90 text-[#1f2e18] dark:text-[#e6eedb] border border-[#3f7a2a]/35 dark:border-[#8fce6a]/35 shadow-sm text-xs font-semibold cursor-pointer"
              >
                <Shield className="w-4 h-4 text-[#b45309] dark:text-[#facc15]" aria-hidden="true" />
                <span className="hidden sm:inline">Posição</span>
              </button>
            )}

            {hasSpray && (
              <button
                type="button"
                onClick={onToggleSpray}
                aria-label="Alternar spray"
                className={`min-h-[40px] px-2.5 rounded-xl flex items-center gap-1 border shadow-sm text-xs font-semibold cursor-pointer transition-colors ${
                  sprayActive
                    ? 'bg-[#3f7a2a] text-white border-[#3f7a2a] dark:bg-[#8fce6a] dark:text-[#12200e]'
                    : 'bg-[#fafcf6]/90 dark:bg-[#182215]/90 text-[#1f2e18] dark:text-[#e6eedb] border-[#3f7a2a]/35 dark:border-[#8fce6a]/35'
                }`}
              >
                <Paintbrush className="w-4 h-4" aria-hidden="true" />
                <span className="hidden sm:inline">Spray</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => setGesturesOpen((o) => !o)}
              aria-label="Gestos e joinha"
              aria-expanded={gesturesOpen}
              className={`min-h-[40px] min-w-[40px] px-2.5 rounded-xl flex items-center justify-center gap-1 border shadow-sm text-xs font-semibold cursor-pointer transition-colors ${
                gesturesOpen
                  ? 'bg-[#3f7a2a] text-white border-[#3f7a2a] dark:bg-[#8fce6a] dark:text-[#12200e]'
                  : 'bg-[#fafcf6]/90 dark:bg-[#182215]/90 text-[#1f2e18] dark:text-[#e6eedb] border-[#3f7a2a]/35 dark:border-[#8fce6a]/35'
              }`}
            >
              <ThumbsUp className="w-4 h-4" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={onTogglePhotoMode}
              title="Foto em 3ª pessoa"
              aria-label="Foto em 3ª pessoa"
              className="min-h-[40px] min-w-[40px] px-2.5 rounded-xl flex items-center justify-center gap-1 bg-[#fafcf6]/90 dark:bg-[#182215]/90 text-[#1f2e18] dark:text-[#e6eedb] border border-[#3f7a2a]/35 dark:border-[#8fce6a]/35 shadow-sm text-xs font-semibold cursor-pointer"
            >
              <Camera className="w-4 h-4 text-[#3f7a2a] dark:text-[#8fce6a]" aria-hidden="true" />
            </button>
          </div>

          {/* Dedicated Goalkeeper Save & Dive Mechanics Bar */}
          {activeCourt !== null && footballPosition === 'goleiro' && (
            <div className="flex items-center gap-1.5 bg-[#fafcf6] dark:bg-[#182215] border-2 border-[#d97706] rounded-2xl p-1 shadow-lg">
              <button
                type="button"
                onPointerDown={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  onGoalkeeperDive(-1);
                }}
                aria-label="Defender para a esquerda"
                className="min-h-[44px] px-2.5 sm:px-3 rounded-xl flex items-center gap-1 bg-[#1e4e79] text-white active:scale-95 transition-transform text-xs font-bold touch-none cursor-pointer"
              >
                {!showTouchControls && (
                  <kbd className="px-1 py-0.5 rounded bg-black/25 font-[var(--font-mono)] text-[10px]">
                    Q
                  </kbd>
                )}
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
                className="min-h-[44px] px-2.5 sm:px-3 rounded-xl flex items-center gap-1 bg-[#d97706] text-white active:scale-95 transition-transform text-xs font-bold touch-none cursor-pointer"
              >
                {!showTouchControls && (
                  <kbd className="px-1 py-0.5 rounded bg-black/25 font-[var(--font-mono)] text-[10px]">
                    C
                  </kbd>
                )}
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
                className="min-h-[44px] px-2.5 sm:px-3 rounded-xl flex items-center gap-1 bg-[#1e4e79] text-white active:scale-95 transition-transform text-xs font-bold touch-none cursor-pointer"
              >
                {!showTouchControls && (
                  <kbd className="px-1 py-0.5 rounded bg-black/25 font-[var(--font-mono)] text-[10px]">
                    R
                  </kbd>
                )}
                <span>Def. Dir</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          )}

          {/* Primary Instant-Touch Gameplay Row (or Clickable Key Prompts on Chromebook/PC) */}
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
                className="min-h-[50px] px-3.5 rounded-2xl flex items-center gap-1.5 bg-[#fee2e2] dark:bg-[#3f1d1d] text-[#991b1b] dark:text-[#fecaca] border-2 border-[#fca5a5] shadow-lg active:scale-95 transition-transform text-xs sm:text-sm font-bold touch-none cursor-pointer"
              >
                {!showTouchControls && (
                  <kbd className="px-1.5 py-0.5 rounded bg-black/10 dark:bg-white/15 font-[var(--font-mono)] text-[11px]">
                    Esc
                  </kbd>
                )}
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
                className="min-h-[50px] px-3.5 rounded-2xl flex items-center gap-1.5 bg-[#fafcf6]/95 dark:bg-[#182215]/95 text-[#1f2e18] dark:text-[#e6eedb] border-2 border-[#3f7a2a]/50 dark:border-[#8fce6a]/50 shadow-lg active:scale-95 transition-transform text-xs sm:text-sm font-bold touch-none cursor-pointer"
              >
                {!showTouchControls && (
                  <kbd className="px-1.5 py-0.5 rounded bg-black/10 dark:bg-white/15 font-[var(--font-mono)] text-[11px]">
                    Espaço
                  </kbd>
                )}
                <ArrowUp className="w-4 h-4" aria-hidden="true" />
                <span>Levantar</span>
              </button>
            )}

            {nearbyBallDist !== null && (
              <button
                type="button"
                onPointerDown={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  onKickBall();
                }}
                aria-label="Chutar bola"
                className="min-h-[50px] px-3.5 rounded-2xl flex items-center gap-1.5 bg-[#d97706] text-white border-2 border-[#fef3c7] shadow-lg active:scale-95 transition-transform text-xs sm:text-sm font-bold touch-none cursor-pointer"
              >
                {!showTouchControls && (
                  <kbd className="px-1.5 py-0.5 rounded bg-black/20 font-[var(--font-mono)] text-[11px]">
                    F
                  </kbd>
                )}
                <CircleDot className="w-4 h-4" aria-hidden="true" />
                <span>Chutar</span>
              </button>
            )}

            {contextAction && !(contextAction.kind === 'ball' && nearbyBallDist !== null) && (
              <button
                type="button"
                onPointerDown={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  onTriggerContextAction();
                }}
                aria-label={contextAction.label}
                className="min-h-[50px] px-3.5 sm:px-4 rounded-2xl flex items-center gap-2 bg-[#3f7a2a] dark:bg-[#8fce6a] text-white dark:text-[#12200e] border-2 border-white shadow-lg active:scale-95 transition-transform text-xs sm:text-sm font-bold max-w-[44vw] touch-none cursor-pointer"
              >
                {!showTouchControls && (
                  <kbd className="px-1.5 py-0.5 rounded bg-black/20 dark:bg-black/15 font-[var(--font-mono)] text-[11px] shrink-0">
                    E
                  </kbd>
                )}
                {renderContextIcon(contextAction.kind)}
                <span className="truncate">{contextAction.label}</span>
              </button>
            )}

            {showTouchControls && (
              <button
                type="button"
                onPointerDown={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  onJump();
                }}
                aria-label="Pular"
                className="min-h-[52px] min-w-[56px] px-4 rounded-2xl flex items-center justify-center gap-1.5 bg-[#fafcf6]/95 dark:bg-[#182215]/95 text-[#1f2e18] dark:text-[#e6eedb] border-2 border-[#3f7a2a]/55 dark:border-[#8fce6a]/55 shadow-lg active:scale-95 transition-transform text-xs sm:text-sm font-bold touch-none cursor-pointer"
              >
                <ArrowUp className="w-4 h-4 text-[#3f7a2a] dark:text-[#8fce6a]" aria-hidden="true" />
                <span>Pular</span>
              </button>
            )}
          </div>
        </div>
      )}
    </>
  );
}
