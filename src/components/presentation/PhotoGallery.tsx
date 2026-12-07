import { CSSProperties, useCallback, useEffect, useRef, useState } from 'react';
import {
  Camera,
  ChevronLeft,
  ChevronRight,
  Expand,
  Users,
  X,
} from 'lucide-react';
import { AnimatePresence, motion, TargetAndTransition, Transition } from 'motion/react';
import type { CarouselPhotoItem, PhotoSlotConfig } from './presentationConfig';

interface PhotoGalleryProps {
  photos: PhotoSlotConfig[];
  visible: boolean;
  sceneId: string;
  paused: boolean;
  reducedMotion: boolean;
  onInspectChange?: (inspecting: boolean) => void;
  onPhotoClick?: () => void;
}

interface LightboxState {
  photo: PhotoSlotConfig;
  index: number;
}

type CreativeSlideEffect =
  | 'polaroid-toss'
  | 'card-flip-3d'
  | 'iris-bloom'
  | 'diagonal-curtain'
  | 'elastic-pop'
  | 'film-drop'
  | 'windmill-swing';

const CREATIVE_EFFECT_CYCLE: CreativeSlideEffect[] = [
  'polaroid-toss',
  'iris-bloom',
  'card-flip-3d',
  'diagonal-curtain',
  'elastic-pop',
  'film-drop',
  'windmill-swing',
];

const ACCENT_STYLES: Record<
  PhotoSlotConfig['accent'],
  { border: string; glow: string; labelText: string; bar: string; hex: string }
> = {
  green: {
    border: 'border-[#4ade80]/75',
    glow: 'shadow-[0_14px_38px_rgba(2,8,20,0.72),0_0_24px_rgba(74,222,128,0.28)]',
    labelText: 'text-[#4ade80]',
    bar: 'from-[#22c55e] via-[#4ade80] to-[#facc15]',
    hex: '#4ade80',
  },
  yellow: {
    border: 'border-[#facc15]/80',
    glow: 'shadow-[0_14px_38px_rgba(2,8,20,0.72),0_0_24px_rgba(250,204,21,0.3)]',
    labelText: 'text-[#fde047]',
    bar: 'from-[#facc15] via-[#fde047] to-[#4ade80]',
    hex: '#facc15',
  },
  blue: {
    border: 'border-[#38bdf8]/80',
    glow: 'shadow-[0_14px_38px_rgba(2,8,20,0.72),0_0_24px_rgba(56,189,248,0.3)]',
    labelText: 'text-[#7dd3fc]',
    bar: 'from-[#0284c7] via-[#38bdf8] to-[#4ade80]',
    hex: '#38bdf8',
  },
};

function shortFilename(path: string): string {
  const parts = path.split('/');
  return parts[parts.length - 1] || path;
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / Math.max(1e-5, edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

function getCreativeMotion(
  effect: CreativeSlideEffect,
  direction: 1 | -1,
  reducedMotion: boolean
): {
  initial: TargetAndTransition;
  animate: TargetAndTransition;
  exit: TargetAndTransition;
  transition: Transition;
  origin?: string;
} {
  if (reducedMotion) {
    return {
      initial: { opacity: 0 },
      animate: { opacity: 1 },
      exit: { opacity: 0 },
      transition: { duration: 0.25 },
    };
  }

  switch (effect) {
    case 'polaroid-toss':
      return {
        initial: {
          opacity: 0,
          x: direction * 96,
          y: 34,
          scale: 0.82,
          rotate: direction * 11,
        },
        animate: {
          opacity: 1,
          x: 0,
          y: 0,
          scale: 1,
          rotate: 0,
        },
        exit: {
          opacity: 0,
          x: direction * -96,
          y: -18,
          scale: 0.86,
          rotate: direction * -9,
        },
        transition: { duration: 0.62, ease: [0.16, 1, 0.3, 1] },
      };

    case 'card-flip-3d':
      return {
        initial: {
          opacity: 0,
          rotateY: direction * 78,
          scale: 0.86,
        },
        animate: {
          opacity: 1,
          rotateY: 0,
          scale: 1,
        },
        exit: {
          opacity: 0,
          rotateY: direction * -72,
          scale: 0.86,
        },
        transition: { duration: 0.64, ease: [0.22, 1, 0.36, 1] },
      };

    case 'iris-bloom':
      return {
        initial: {
          opacity: 0.2,
          scale: 1.18,
          clipPath: 'circle(0% at 50% 50%)',
        },
        animate: {
          opacity: 1,
          scale: 1,
          clipPath: 'circle(100% at 50% 50%)',
        },
        exit: {
          opacity: 0,
          scale: 0.92,
          clipPath: 'circle(100% at 50% 50%)',
        },
        transition: { duration: 0.68, ease: [0.16, 1, 0.3, 1] },
      };

    case 'diagonal-curtain':
      return {
        initial: {
          opacity: 0.4,
          scale: 1.1,
          clipPath:
            direction === 1
              ? 'polygon(0 0, 0 0, 0 100%, 0 100%)'
              : 'polygon(100% 0, 100% 0, 100% 100%, 100% 100%)',
        },
        animate: {
          opacity: 1,
          scale: 1,
          clipPath: 'polygon(0 0, 100% 0, 100% 100%, 0 100%)',
        },
        exit: {
          opacity: 0,
          scale: 0.96,
        },
        transition: { duration: 0.62, ease: [0.22, 1, 0.36, 1] },
      };

    case 'elastic-pop':
      return {
        initial: {
          opacity: 0,
          scale: 0.62,
          rotate: direction * -5.5,
        },
        animate: {
          opacity: 1,
          scale: 1,
          rotate: 0,
        },
        exit: {
          opacity: 0,
          scale: 1.14,
          rotate: direction * 3,
        },
        transition: { type: 'spring', stiffness: 250, damping: 19, mass: 0.85 },
      };

    case 'film-drop':
      return {
        initial: {
          opacity: 0.15,
          y: direction === 1 ? '-100%' : '100%',
          scale: 1.06,
        },
        animate: {
          opacity: 1,
          y: '0%',
          scale: 1,
        },
        exit: {
          opacity: 0,
          y: direction === 1 ? '85%' : '-85%',
          scale: 0.94,
        },
        transition: { duration: 0.58, ease: [0.22, 1, 0.36, 1] },
      };

    case 'windmill-swing':
      return {
        initial: {
          opacity: 0,
          rotate: direction * -16,
          x: direction * -38,
          scale: 0.88,
        },
        animate: {
          opacity: 1,
          rotate: 0,
          x: 0,
          scale: 1,
        },
        exit: {
          opacity: 0,
          rotate: direction * 14,
          x: direction * 46,
          scale: 0.86,
        },
        transition: { duration: 0.62, ease: [0.16, 1, 0.3, 1] },
        origin: direction === 1 ? '0% 100%' : '100% 100%',
      };
  }
}

const SPARK_OFFSETS = [
  { x: -34, y: -22, size: 7, delay: 0 },
  { x: 36, y: -18, size: 6, delay: 0.04 },
  { x: -18, y: 24, size: 5, delay: 0.06 },
  { x: 26, y: 22, size: 6, delay: 0.02 },
  { x: 0, y: -30, size: 5, delay: 0.05 },
];

interface CarouselCardProps {
  photo: PhotoSlotConfig;
  items: CarouselPhotoItem[];
  idx: number;
  baseRot: number;
  paused: boolean;
  reducedMotion: boolean;
  failedIds: Record<string, boolean>;
  onMarkFailed: (id: string) => void;
  onOpenLightbox: (index: number) => void;
  onStepSound?: () => void;
}

/**
 * Multi-photo auto-rotating creative carousel card used for 1º B Agro in the Horta scenes.
 * Cycles through 7 non-repetitive motion transitions (Polaroid toss, 3D card flip,
 * iris bloom, diagonal leaf curtain, elastic spring pop, film roll drop, windmill swing)
 * with subtle stacked photo-deck peek layers, shutter gleam, Ken Burns breathing,
 * and segmented story-style progress bars.
 */
function AnimatedPhotoCarouselCard({
  photo,
  items,
  idx,
  baseRot,
  paused,
  reducedMotion,
  failedIds,
  onMarkFailed,
  onOpenLightbox,
  onStepSound,
}: CarouselCardProps) {
  const st = ACCENT_STYLES[photo.accent];
  const intervalMs = photo.carouselIntervalMs ?? 2350;
  const fadeOutOnEnd = photo.carouselFadeOutOnEnd ?? true;
  const [activeIdx, setActiveIdx] = useState(0);
  const [direction, setDirection] = useState<1 | -1>(1);
  const [swapCount, setSwapCount] = useState(0);
  const [hovered, setHovered] = useState(false);
  const [progress, setProgress] = useState(0);
  const [ended, setEnded] = useState(false);

  const elapsedRef = useRef(0);
  const lastTsRef = useRef(performance.now());
  const activeIdxRef = useRef(0);
  const endedRef = useRef(false);
  const total = items.length;
  const safeIdx = ((activeIdx % total) + total) % total;
  activeIdxRef.current = safeIdx;
  endedRef.current = ended;

  const isLastSlide = total > 1 && safeIdx === total - 1;
  const slideDurationMs =
    isLastSlide && fadeOutOnEnd ? Math.round(intervalMs * 1.32) : intervalMs;
  const currentItem = items[safeIdx];
  const nextItem = items[(safeIdx + 1) % total];
  const prevItem = items[(safeIdx - 1 + total) % total];

  // Reset carousel state cleanly if photo slot changes
  useEffect(() => {
    setActiveIdx(0);
    setDirection(1);
    setSwapCount(0);
    setProgress(0);
    setEnded(false);
    elapsedRef.current = 0;
    lastTsRef.current = performance.now();
  }, [photo.id, total]);

  // Silently preload adjacent photos so creative transitions never flash blank
  useEffect(() => {
    if (nextItem?.src) {
      const imgNext = new Image();
      imgNext.src = nextItem.src;
    }
    if (prevItem?.src) {
      const imgPrev = new Image();
      imgPrev.src = prevItem.src;
    }
  }, [nextItem?.src, prevItem?.src]);

  const jumpTo = useCallback(
    (targetIdx: number, dir: 1 | -1, playClick = false) => {
      const wrapped = ((targetIdx % total) + total) % total;
      setDirection(dir);
      setActiveIdx(wrapped);
      setSwapCount((c) => c + 1);
      setEnded(false);
      endedRef.current = false;
      elapsedRef.current = 0;
      lastTsRef.current = performance.now();
      setProgress(0);
      if (playClick) onStepSound?.();
    },
    [onStepSound, total]
  );

  // Smooth RAF auto-rotation with real-time story bar progress + 60fps fade tail on final photo
  useEffect(() => {
    if (total <= 1) return;
    let rafId = 0;
    lastTsRef.current = performance.now();
    let lastUi = 0;

    const tick = (now: number) => {
      const dt = Math.min(100, Math.max(0, now - lastTsRef.current));
      lastTsRef.current = now;

      if (!paused && !hovered && !document.hidden && !endedRef.current) {
        const onLast = activeIdxRef.current === total - 1;
        const curDur =
          onLast && fadeOutOnEnd ? Math.round(intervalMs * 1.32) : intervalMs;
        elapsedRef.current += dt;

        if (elapsedRef.current >= curDur) {
          if (onLast && fadeOutOnEnd) {
            elapsedRef.current = curDur;
            endedRef.current = true;
            setProgress(1);
            setEnded(true);
          } else {
            elapsedRef.current = 0;
            setDirection(1);
            setActiveIdx((prev) => (prev + 1) % total);
            setSwapCount((c) => c + 1);
            setProgress(0);
          }
        } else {
          const p = Math.min(1, elapsedRef.current / curDur);
          const minStepMs = onLast && fadeOutOnEnd && p >= 0.44 ? 16 : 42;
          if (now - lastUi >= minStepMs) {
            lastUi = now;
            setProgress(p);
          }
        }
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [fadeOutOnEnd, hovered, intervalMs, paused, total]);

  const effect = CREATIVE_EFFECT_CYCLE[swapCount % CREATIVE_EFFECT_CYCLE.length];
  const motionSpec = getCreativeMotion(effect, direction, reducedMotion);
  const deckTiltA = swapCount % 2 === 0 ? -3.2 : -1.9;
  const deckTiltB = swapCount % 2 === 0 ? 2.6 : 3.8;
  const kbPanX = safeIdx % 2 === 0 ? -2.2 : 2.2;
  const kbPanY = safeIdx % 3 === 0 ? -1.4 : 1.2;
  const hasRealImage = Boolean(currentItem?.src) && !failedIds[currentItem.id];

  // Progressive darkening & complete fade-out on the last photo so it never glitches at scene end
  const darkenAmount = ended
    ? 1
    : isLastSlide && fadeOutOnEnd
      ? smoothstep(0.5, 0.84, progress)
      : 0;
  const deckOpacity = ended
    ? 0
    : isLastSlide && fadeOutOnEnd
      ? 1 - smoothstep(0.54, 0.86, progress)
      : 1;
  const cardOpacity = ended
    ? 0
    : isLastSlide && fadeOutOnEnd
      ? 1 - smoothstep(0.72, 1.0, progress)
      : 1;
  const fadeScale = reducedMotion ? 1 : 1 - (1 - cardOpacity) * 0.038;
  const fullyHidden = ended || cardOpacity <= 0.005;

  return (
    <div
      className="relative"
      style={{
        opacity: cardOpacity,
        transform: fadeScale < 0.999 ? `scale(${fadeScale.toFixed(4)})` : undefined,
        visibility: fullyHidden ? 'hidden' : 'visible',
        pointerEvents: fullyHidden ? 'none' : 'auto',
        willChange: isLastSlide && progress > 0.45 ? 'opacity, transform' : undefined,
      }}
      aria-hidden={fullyHidden || undefined}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      {/* Stacked physical photo-deck peek layers behind active card */}
      {!reducedMotion && (
        <>
          <motion.div
            aria-hidden="true"
            animate={{ rotate: deckTiltA, x: -4, y: 4 }}
            transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
            style={{ opacity: deckOpacity }}
            className="pointer-events-none absolute inset-0 rounded-2xl bg-[#0d1f17] border border-[#facc15]/35 shadow-lg -z-20"
          />
          <motion.div
            aria-hidden="true"
            animate={{ rotate: deckTiltB, x: 5, y: 3 }}
            transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
            style={{ opacity: deckOpacity }}
            className="pointer-events-none absolute inset-0 rounded-2xl bg-[#0b192d] border border-[#4ade80]/38 shadow-lg -z-10"
          />
        </>
      )}

      <div
        role="button"
        tabIndex={fullyHidden ? -1 : 0}
        onClick={() => {
          if (fullyHidden) return;
          onStepSound?.();
          onOpenLightbox(safeIdx);
        }}
        onKeyDown={(e) => {
          if (fullyHidden) return;
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            onStepSound?.();
            onOpenLightbox(safeIdx);
          }
        }}
        aria-label={`Carrossel de fotos ${photo.turma}: ${currentItem.caption} (${safeIdx + 1} de ${total}). Clique para ampliar.`}
        style={{ '--base-rot': `${baseRot}deg` } as CSSProperties}
        className={`relative block w-full text-left rounded-2xl overflow-hidden bg-[#0a1526]/96 border-2 ${st.border} ${st.glow} transition-transform duration-300 ease-out hover:scale-[1.028] hover:rotate-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#facc15] cursor-pointer ${
          !paused && !hovered && !reducedMotion && darkenAmount < 0.05
            ? idx % 2 === 0
              ? 'pres-photo-float-a'
              : 'pres-photo-float-b'
            : ''
        }`}
      >
        {/* Animated luminous top edge accent bar */}
        <div
          aria-hidden="true"
          className={`h-1 w-full bg-gradient-to-r ${st.bar} pres-border-glow`}
        />

        {/* Animated multi-transition photo stage */}
        <div
          className="relative aspect-[4/3] sm:aspect-[16/11] w-full overflow-hidden bg-[#060f1d]"
          style={{ perspective: '950px' }}
        >
          <AnimatePresence initial={false} mode="sync">
            <motion.div
              key={`${currentItem.id}-${swapCount}`}
              initial={motionSpec.initial}
              animate={motionSpec.animate}
              exit={motionSpec.exit}
              transition={motionSpec.transition}
              style={{
                transformOrigin: motionSpec.origin ?? '50% 50%',
                backfaceVisibility: 'hidden',
              }}
              className="absolute inset-0 w-full h-full overflow-hidden bg-[#060f1d]"
            >
              {hasRealImage ? (
                <motion.img
                  src={currentItem.src}
                  alt={currentItem.alt}
                  loading="eager"
                  decoding="async"
                  referrerPolicy="no-referrer"
                  onError={() => onMarkFailed(currentItem.id)}
                  initial={
                    reducedMotion
                      ? undefined
                      : { scale: 1.0, x: 0, y: 0 }
                  }
                  animate={
                    reducedMotion || paused || hovered
                      ? { scale: 1.02, x: 0, y: 0 }
                      : {
                          scale: 1.085,
                          x: `${kbPanX}%`,
                          y: `${kbPanY}%`,
                        }
                  }
                  transition={{
                    duration: slideDurationMs / 1000 + 0.4,
                    ease: 'linear',
                  }}
                  style={{
                    objectPosition: currentItem.objectPosition ?? '50% 30%',
                    filter:
                      darkenAmount > 0.005
                        ? `brightness(${(1 - darkenAmount * 0.88).toFixed(3)})`
                        : undefined,
                  }}
                  className="w-full h-full object-cover select-none"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-xs text-[#cbd5e1] p-4">
                  Foto indisponível
                </div>
              )}
            </motion.div>
          </AnimatePresence>

          {/* Progressive darkening curtain on the last slide before fading out completely */}
          {darkenAmount > 0.005 && (
            <div
              aria-hidden="true"
              style={{ opacity: Math.min(0.96, darkenAmount * 0.96) }}
              className="pointer-events-none absolute inset-0 bg-[#02050b] z-10"
            />
          )}

          {/* Subtle bottom contrast fade so progress bars read crisply */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 h-14 bg-gradient-to-t from-[#040a14]/82 via-[#040a14]/25 to-transparent"
          />

          {/* Diagonal golden/emerald flash sweep on every photo swap */}
          {!reducedMotion && swapCount > 0 && (
            <motion.div
              key={`flash-${swapCount}`}
              aria-hidden="true"
              initial={{ x: '-130%', opacity: 0.72 }}
              animate={{ x: '230%', opacity: 0 }}
              transition={{ duration: 0.62, ease: [0.22, 1, 0.36, 1] }}
              className="pointer-events-none absolute inset-y-0 w-1/2 -skew-x-18 bg-gradient-to-r from-transparent via-white/38 to-transparent"
            />
          )}

          {/* Soft camera shutter pop sparks from center-top on photo swap */}
          {!reducedMotion && swapCount > 0 && (
            <div
              key={`sparks-${swapCount}`}
              aria-hidden="true"
              className="pointer-events-none absolute right-6 top-6"
            >
              {SPARK_OFFSETS.map((sp, sIdx) => (
                <motion.span
                  key={sIdx}
                  initial={{ x: 0, y: 0, scale: 0, opacity: 1, rotate: 0 }}
                  animate={{
                    x: sp.x,
                    y: sp.y,
                    scale: [0, 1.2, 0],
                    opacity: [0.95, 0.9, 0],
                    rotate: sIdx % 2 === 0 ? 110 : -110,
                  }}
                  transition={{
                    duration: 0.58,
                    delay: sp.delay,
                    ease: [0.16, 1, 0.3, 1],
                  }}
                  style={{
                    width: sp.size,
                    height: sp.size,
                    backgroundColor: sIdx % 2 === 0 ? st.hex : '#fef08a',
                  }}
                  className="absolute block rounded-[2px]"
                />
              ))}
            </div>
          )}

          {/* Top-left numeric slide index (clean mono readout) */}
          <div className="pointer-events-none absolute left-2.5 top-2.5 px-2 py-0.5 rounded-md bg-[#040a14]/78 border border-white/20 font-[var(--font-mono)] text-[10.5px] font-extrabold text-[#fef08a] tabular-nums">
            {String(safeIdx + 1).padStart(2, '0')}/{String(total).padStart(2, '0')}
          </div>

          {/* Top-right expand cue */}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute right-2.5 top-2.5 w-7 h-7 rounded-lg bg-[#040a14]/78 border border-white/25 text-white flex items-center justify-center opacity-85 group-hover:opacity-100 transition-opacity"
          >
            <Expand className="w-3.5 h-3.5" />
          </span>

          {/* Interactive Prev / Next quick buttons */}
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              jumpTo(safeIdx - 1, -1, true);
            }}
            aria-label="Foto anterior do carrossel"
            className="absolute left-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-[#040a14]/72 hover:bg-[#040a14]/92 border border-white/28 text-white flex items-center justify-center opacity-75 sm:opacity-0 sm:group-hover:opacity-100 focus-visible:opacity-100 transition-opacity cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              jumpTo(safeIdx + 1, 1, true);
            }}
            aria-label="Próxima foto do carrossel"
            className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-[#040a14]/72 hover:bg-[#040a14]/92 border border-white/28 text-white flex items-center justify-center opacity-75 sm:opacity-0 sm:group-hover:opacity-100 focus-visible:opacity-100 transition-opacity cursor-pointer"
          >
            <ChevronRight className="w-4 h-4" />
          </button>

          {/* Story-style segmented progress bar (clickable per photo!) */}
          <div
            className="absolute inset-x-2.5 bottom-2 flex items-center gap-1"
            onClick={(e) => e.stopPropagation()}
          >
            {items.map((item, i) => {
              const fill = i < safeIdx ? 1 : i === safeIdx ? progress : 0;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => jumpTo(i, i >= safeIdx ? 1 : -1, true)}
                  aria-label={`Ver foto ${i + 1}: ${item.caption}`}
                  className="flex-1 h-2 py-0.5 cursor-pointer group/seg flex items-center"
                >
                  <span className="block w-full h-1 rounded-full bg-white/28 overflow-hidden group-hover/seg:h-1.5 transition-all">
                    <span
                      className="block h-full rounded-full"
                      style={{
                        width: `${Math.round(fill * 1000) / 10}%`,
                        backgroundColor: i === safeIdx ? st.hex : '#f8fafc',
                      }}
                    />
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Turma Identification Footer with animated per-photo caption swap */}
        <div
          style={{
            opacity: darkenAmount > 0.005 ? Math.max(0.15, 1 - darkenAmount * 0.85) : 1,
          }}
          className="px-3 py-2 sm:px-3.5 sm:py-2.5 bg-[#081222] border-t border-white/10 flex items-center justify-between gap-2"
        >
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5 text-xs sm:text-[13px] font-extrabold leading-tight">
              <Users className={`w-3.5 h-3.5 shrink-0 ${st.labelText}`} aria-hidden="true" />
              <span className={`${st.labelText} truncate`}>{photo.turma}</span>
              <span aria-hidden="true" className="text-white/35">
                ·
              </span>
              <span className="font-[var(--font-mono)] text-[10px] font-bold text-[#e2e8f0]/80 tabular-nums shrink-0">
                {total} fotos
              </span>
            </div>
            <div className="relative h-[16px] sm:h-[17px] mt-0.5 overflow-hidden">
              <AnimatePresence mode="wait" initial={false}>
                <motion.p
                  key={currentItem.id}
                  initial={reducedMotion ? { opacity: 0 } : { opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={reducedMotion ? { opacity: 0 } : { opacity: 0, y: -8 }}
                  transition={{ duration: 0.28, ease: 'easeOut' }}
                  className="text-[10.5px] sm:text-[11px] text-[#cbd5e1] truncate leading-[16px] sm:leading-[17px]"
                >
                  {currentItem.caption}
                </motion.p>
              </AnimatePresence>
            </div>
          </div>
          <span className="text-[10px] font-semibold text-[#94a3b8] shrink-0 hidden sm:inline">
            Ampliar
          </span>
        </div>
      </div>
    </div>
  );
}

/**
 * Game-opening styled student photography showcase.
 * - Multi-photo slot (`carousel`): auto-rotating creative carousel with 7 distinct animations.
 * - Single photo: dramatic zoom + subtle tilt + floating motion + animated border.
 * - Side-by-side dual photos: left photo enters from left, right from right, meeting in center.
 * - Clearly labeled placeholder frame when a real student photo hasn't been uploaded yet
 *   (never invents fake people, faces, or uniforms).
 * - Clickable fullscreen lightbox showing the complete, uncropped, undistorted image(s).
 */
export function PhotoGallery({
  photos,
  visible,
  sceneId,
  paused,
  reducedMotion,
  onInspectChange,
  onPhotoClick,
}: PhotoGalleryProps) {
  const [failedIds, setFailedIds] = useState<Record<string, boolean>>({});
  const [lightbox, setLightbox] = useState<LightboxState | null>(null);

  const isDual = photos.length >= 2;

  const markFailed = useCallback((id: string) => {
    setFailedIds((prev) => ({ ...prev, [id]: true }));
  }, []);

  useEffect(() => {
    setLightbox(null);
    onInspectChange?.(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sceneId]);

  useEffect(() => {
    onInspectChange?.(lightbox !== null);
  }, [lightbox, onInspectChange]);

  useEffect(() => {
    if (!lightbox) return;
    const list = lightbox.photo.carousel;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        setLightbox(null);
      } else if (list && list.length > 1 && e.key === 'ArrowRight') {
        e.preventDefault();
        e.stopPropagation();
        setLightbox((cur) =>
          cur ? { ...cur, index: (cur.index + 1) % list.length } : null
        );
      } else if (list && list.length > 1 && e.key === 'ArrowLeft') {
        e.preventDefault();
        e.stopPropagation();
        setLightbox((cur) =>
          cur ? { ...cur, index: (cur.index - 1 + list.length) % list.length } : null
        );
      }
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [lightbox]);

  if (!visible || photos.length === 0) return null;

  const lightboxCarousel = lightbox?.photo.carousel;
  const activeLightboxItem =
    lightbox && lightboxCarousel && lightboxCarousel.length > 0
      ? lightboxCarousel[lightbox.index % lightboxCarousel.length]
      : null;

  const isSingleCarousel =
    !isDual && Boolean(photos[0]?.carousel && photos[0].carousel.length > 1);

  return (
    <>
      <div
        className={`w-full pointer-events-auto ${
          isDual
            ? 'grid grid-cols-1 sm:grid-cols-2 gap-3.5 sm:gap-5 max-w-2xl items-end'
            : isSingleCarousel
              ? 'max-w-[390px] sm:max-w-[460px] lg:max-w-[490px]'
              : 'max-w-[330px] sm:max-w-[380px]'
        }`}
      >
        {photos.map((photo, idx) => {
          const st = ACCENT_STYLES[photo.accent];
          const hasCarousel = Boolean(photo.carousel && photo.carousel.length > 1);
          const hasRealImage = Boolean(photo.src) && !failedIds[photo.id];
          const fromLeft = isDual && idx === 0;
          const fromRight = isDual && idx === 1;
          const baseRot = isDual ? (idx === 0 ? -1.4 : 1.4) : -1.1;

          const initialMotion = reducedMotion
            ? { opacity: 0 }
            : fromLeft
              ? { opacity: 0, x: -72, scale: 0.84, rotate: -6 }
              : fromRight
                ? { opacity: 0, x: 72, scale: 0.84, rotate: 6 }
                : { opacity: 0, y: 26, scale: 0.78, rotate: -4.5 };

          const animateMotion = reducedMotion
            ? { opacity: 1 }
            : { opacity: 1, x: 0, y: 0, scale: 1, rotate: 0 };

          return (
            <motion.div
              key={`${sceneId}-${photo.id}`}
              initial={initialMotion}
              animate={animateMotion}
              transition={{
                duration: reducedMotion ? 0.25 : 0.68,
                delay: reducedMotion ? 0 : idx * 0.18,
                ease: [0.16, 1, 0.3, 1],
              }}
              className="group"
            >
              {hasCarousel && photo.carousel ? (
                <AnimatedPhotoCarouselCard
                  photo={photo}
                  items={photo.carousel}
                  idx={idx}
                  baseRot={baseRot}
                  paused={paused}
                  reducedMotion={reducedMotion}
                  failedIds={failedIds}
                  onMarkFailed={markFailed}
                  onStepSound={onPhotoClick}
                  onOpenLightbox={(slideIndex) =>
                    setLightbox({ photo, index: slideIndex })
                  }
                />
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    onPhotoClick?.();
                    setLightbox({ photo, index: 0 });
                  }}
                  aria-label={`Ampliar espaço de fotografia: ${photo.turma} — ${photo.caption}`}
                  style={{ '--base-rot': `${baseRot}deg` } as CSSProperties}
                  className={`relative block w-full text-left rounded-2xl overflow-hidden bg-[#0a1526]/95 border-2 ${st.border} ${st.glow} transition-transform duration-300 ease-out hover:scale-[1.035] hover:rotate-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#facc15] cursor-pointer ${
                    !paused && !reducedMotion
                      ? idx % 2 === 0
                        ? 'pres-photo-float-a'
                        : 'pres-photo-float-b'
                      : ''
                  }`}
                >
                  {/* Animated luminous top edge accent bar */}
                  <div
                    aria-hidden="true"
                    className={`h-1 w-full bg-gradient-to-r ${st.bar} pres-border-glow`}
                  />

                  {/* Photograph viewport (16:9 landscape framing so nobody is cropped at the edges) */}
                  <div className="relative aspect-video w-full overflow-hidden bg-[#060f1d]">
                    {hasRealImage && photo.src ? (
                      <>
                        <img
                          src={photo.src}
                          alt={photo.alt}
                          loading="eager"
                          referrerPolicy="no-referrer"
                          onError={() => markFailed(photo.id)}
                          className="w-full h-full object-cover object-center transition-transform duration-500 ease-out group-hover:scale-105"
                        />
                        <span
                          aria-hidden="true"
                          className="absolute right-2 top-2 w-8 h-8 rounded-lg bg-[#040a14]/80 border border-white/25 text-white flex items-center justify-center opacity-85 group-hover:opacity-100 transition-opacity"
                        >
                          <Expand className="w-4 h-4" />
                        </span>
                      </>
                    ) : (
                      /* Clearly identified real-photo reservation frame */
                      <div className="relative w-full h-full flex flex-col items-center justify-center p-3 text-center bg-gradient-to-br from-[#0b192e] via-[#071121] to-[#0d211b]">
                        <span
                          aria-hidden="true"
                          className="absolute top-2.5 left-2.5 w-3.5 h-3.5 border-t-2 border-l-2 border-white/30 rounded-tl-xs"
                        />
                        <span
                          aria-hidden="true"
                          className="absolute top-2.5 right-2.5 w-3.5 h-3.5 border-t-2 border-r-2 border-white/30 rounded-tr-xs"
                        />
                        <span
                          aria-hidden="true"
                          className="absolute bottom-2.5 left-2.5 w-3.5 h-3.5 border-b-2 border-l-2 border-white/30 rounded-bl-xs"
                        />
                        <span
                          aria-hidden="true"
                          className="absolute bottom-2.5 right-2.5 w-3.5 h-3.5 border-b-2 border-r-2 border-white/30 rounded-br-xs"
                        />

                        <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-xl bg-white/8 border border-white/18 flex items-center justify-center mb-1.5 group-hover:scale-105 transition-transform">
                          <Camera className={`w-5 h-5 ${st.labelText}`} aria-hidden="true" />
                        </div>
                        <p className="text-[11px] sm:text-xs font-bold text-white leading-snug">
                          {photo.emptyTitle ?? 'Espaço reservado · Foto real'}
                        </p>
                        <p className="text-[10px] sm:text-[11px] text-[#cbd5e1] mt-0.5 line-clamp-2">
                          {photo.emptyHint ?? `Aguardando envio da turma ${photo.turma}`}
                        </p>
                        <p className="font-[var(--font-mono)] text-[9.5px] text-[#94a3b8] mt-1 truncate max-w-[92%]">
                          {shortFilename(photo.expectedPath)}
                        </p>
                      </div>
                    )}

                    {/* Periodic light sheen sweep on reveal */}
                    {!reducedMotion && (
                      <div
                        aria-hidden="true"
                        className="pres-sheen pointer-events-none absolute inset-y-0 w-1/3 bg-gradient-to-r from-transparent via-white/18 to-transparent"
                        style={{ animationDuration: '3.8s', animationDelay: `${idx * 0.45}s` }}
                      />
                    )}
                  </div>

                  {/* Turma Identification Footer (clean unboxed metadata + caption) */}
                  <div className="px-3 py-2 sm:px-3.5 sm:py-2.5 bg-[#081222] border-t border-white/10 flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 text-xs sm:text-[13px] font-extrabold leading-tight">
                        <Users className={`w-3.5 h-3.5 shrink-0 ${st.labelText}`} aria-hidden="true" />
                        <span className={`${st.labelText} truncate`}>{photo.turma}</span>
                      </div>
                      <p className="text-[10.5px] sm:text-[11px] text-[#cbd5e1] truncate mt-0.5">
                        {photo.caption}
                      </p>
                    </div>
                    <span className="text-[10px] font-semibold text-[#94a3b8] shrink-0 hidden sm:inline">
                      {hasRealImage ? 'Ampliar' : 'Detalhes'}
                    </span>
                  </div>
                </button>
              )}
            </motion.div>
          );
        })}
      </div>

      {/* Fullscreen Uncropped Photo Lightbox (with carousel Prev/Next + thumbnails) */}
      {lightbox && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Visualização completa — ${lightbox.photo.turma}`}
          onClick={() => setLightbox(null)}
          className="fixed inset-0 z-50 bg-[#02060f]/92 flex items-center justify-center p-4 pointer-events-auto"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-4xl max-h-[90dvh] flex flex-col rounded-2xl overflow-hidden bg-[#0a1526] border-2 border-[#7dd3fc]/50 shadow-2xl"
          >
            <div className="flex items-center justify-between gap-3 px-4 py-3 border-b border-white/12">
              <div className="min-w-0">
                <p className="text-sm font-extrabold text-white truncate">
                  {lightbox.photo.turma} ·{' '}
                  {activeLightboxItem ? activeLightboxItem.caption : lightbox.photo.caption}
                </p>
                <p className="text-[11px] text-[#94a3b8] truncate tabular-nums">
                  {lightboxCarousel && lightboxCarousel.length > 1
                    ? `Foto ${lightbox.index + 1} de ${lightboxCarousel.length} · Use as setas para navegar · Apresentação pausada`
                    : 'Visualização inteira sem cortes · Apresentação pausada enquanto aberta'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setLightbox(null)}
                aria-label="Fechar visualização"
                className="w-10 h-10 rounded-full bg-[#0f213b] border border-[#7dd3fc]/40 text-white hover:border-[#38bdf8] flex items-center justify-center shrink-0 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="relative flex-1 min-h-[260px] max-h-[68dvh] flex items-center justify-center bg-[#040a14] p-4 overflow-hidden">
              {activeLightboxItem && !failedIds[activeLightboxItem.id] ? (
                <>
                  <AnimatePresence mode="wait" initial={false}>
                    <motion.img
                      key={activeLightboxItem.id}
                      src={activeLightboxItem.src}
                      alt={activeLightboxItem.alt}
                      referrerPolicy="no-referrer"
                      initial={reducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.94 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={reducedMotion ? { opacity: 0 } : { opacity: 0, scale: 1.03 }}
                      transition={{ duration: 0.26, ease: 'easeOut' }}
                      className="max-w-full max-h-[62dvh] w-auto h-auto object-contain rounded-lg"
                    />
                  </AnimatePresence>

                  {lightboxCarousel && lightboxCarousel.length > 1 && (
                    <>
                      <button
                        type="button"
                        onClick={() => {
                          onPhotoClick?.();
                          setLightbox((cur) =>
                            cur
                              ? {
                                  ...cur,
                                  index:
                                    (cur.index - 1 + lightboxCarousel.length) %
                                    lightboxCarousel.length,
                                }
                              : null
                          );
                        }}
                        aria-label="Foto anterior"
                        className="absolute left-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-[#0a1526]/90 border border-[#7dd3fc]/45 text-white hover:border-[#facc15] flex items-center justify-center cursor-pointer transition-colors"
                      >
                        <ChevronLeft className="w-5 h-5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          onPhotoClick?.();
                          setLightbox((cur) =>
                            cur
                              ? {
                                  ...cur,
                                  index: (cur.index + 1) % lightboxCarousel.length,
                                }
                              : null
                          );
                        }}
                        aria-label="Próxima foto"
                        className="absolute right-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-[#0a1526]/90 border border-[#7dd3fc]/45 text-white hover:border-[#facc15] flex items-center justify-center cursor-pointer transition-colors"
                      >
                        <ChevronRight className="w-5 h-5" />
                      </button>
                    </>
                  )}
                </>
              ) : lightbox.photo.src && !failedIds[lightbox.photo.id] ? (
                <img
                  src={lightbox.photo.src}
                  alt={lightbox.photo.alt}
                  referrerPolicy="no-referrer"
                  className="max-w-full max-h-[62dvh] w-auto h-auto object-contain rounded-lg"
                />
              ) : (
                <div className="max-w-md text-center space-y-3 py-8 px-4">
                  <div className="w-14 h-14 mx-auto rounded-2xl bg-[#0f213b] border border-[#7dd3fc]/35 flex items-center justify-center text-[#38bdf8]">
                    <Camera className="w-7 h-7" aria-hidden="true" />
                  </div>
                  <h3 className="font-[var(--font-display)] font-bold text-lg text-white">
                    {lightbox.photo.emptyTitle ?? 'Espaço reservado para fotografia real'}
                  </h3>
                  <p className="text-xs sm:text-sm text-[#cbd5e1] leading-relaxed">
                    {lightbox.photo.emptyHint ? (
                      <>
                        {lightbox.photo.emptyHint} (<strong className="text-white">{lightbox.photo.turma}</strong>).
                        Nenhuma imagem ou rosto é inventado neste espaço.
                      </>
                    ) : (
                      <>
                        Nenhuma foto da turma <strong className="text-white">{lightbox.photo.turma}</strong>{' '}
                        foi enviada ainda. Nenhuma imagem ou rosto é inventado neste espaço.
                      </>
                    )}
                  </p>
                  <p className="text-[11px] text-[#94a3b8] font-[var(--font-mono)] bg-[#060f1d] border border-white/10 rounded-lg px-3 py-2 break-all">
                    public{lightbox.photo.expectedPath}
                  </p>
                </div>
              )}
            </div>

            {/* Thumbnail strip for multi-photo carousels */}
            {lightboxCarousel && lightboxCarousel.length > 1 && (
              <div className="flex items-center gap-2 px-4 py-2.5 bg-[#081222] border-t border-white/12 overflow-x-auto">
                {lightboxCarousel.map((item, i) => {
                  const selected = i === lightbox.index;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        onPhotoClick?.();
                        setLightbox((cur) => (cur ? { ...cur, index: i } : null));
                      }}
                      aria-label={`Selecionar foto ${i + 1}: ${item.caption}`}
                      className={`relative w-14 h-11 rounded-lg overflow-hidden shrink-0 border-2 transition-all cursor-pointer ${
                        selected
                          ? 'border-[#facc15] scale-105 opacity-100'
                          : 'border-white/20 opacity-60 hover:opacity-100'
                      }`}
                    >
                      <img
                        src={item.src}
                        alt={item.caption}
                        loading="lazy"
                        style={{ objectPosition: item.objectPosition ?? '50% 30%' }}
                        className="w-full h-full object-cover"
                      />
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}
