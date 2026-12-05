import { motion } from 'motion/react';
import { Volume2 } from 'lucide-react';
import { AnimatedText } from './AnimatedText';
import { INTRO_SCENE_CONFIG, PROJECT_NAME } from './presentationConfig';

interface IntroSceneProps {
  /** Elapsed milliseconds within the intro scene. */
  elapsedMs: number;
  paused: boolean;
  reducedMotion: boolean;
  audioUnlocked: boolean;
  muted: boolean;
  onUnlockAudio: () => void;
  onLetterTick: (idx: number) => void;
}

/**
 * Cena 1 — Entrada cinematográfica:
 * 0.0s - 1.15s: Dark screen + central glowing point of light growing energetically.
 * 1.15s - 2.65s: Explosive reveal of real project name ("Horta Escolar 3D") with
 *                letter-by-letter bounce, slight scale surge & elastic settle.
 * 2.65s - 5.15s: Typewriter reveal "PREPARE-SE PARA CONHECER NOSSO MUNDO!"
 * 5.15s - 7.80s: Animated reveal "UM PROJETO FEITO POR NÓS!" fading smoothly out.
 */
export function IntroScene({
  elapsedMs,
  paused,
  reducedMotion,
  audioUnlocked,
  muted,
  onUnlockAudio,
  onLetterTick,
}: IntroSceneProps) {
  const showTitle = reducedMotion || elapsedMs >= 1050;
  const settleTitle = !reducedMotion && elapsedMs >= 2050;
  const showPrimaryLine = reducedMotion || elapsedMs >= 2350;
  const showSecondaryLine = !reducedMotion ? elapsedMs >= 4950 : elapsedMs >= 3200;
  const exiting = !reducedMotion && elapsedMs >= 7150;

  // Dark veil opens smoothly after the light point bursts so the live 3D world gleams behind
  const veilOpacity = reducedMotion
    ? 0.56
    : elapsedMs < 980
      ? 0.98
      : elapsedMs < 1850
        ? 0.98 - ((elapsedMs - 980) / 870) * 0.44
        : 0.54;

  // Central growing point of light (0 -> 1.25s)
  const lightProgress = Math.min(1, Math.max(0, elapsedMs / 1080));
  const showLightOrb = !reducedMotion && elapsedMs < 1750;
  const lightScale = 0.08 + Math.pow(lightProgress, 2.1) * 18;
  const lightOpacity =
    elapsedMs < 950
      ? 0.25 + lightProgress * 0.75
      : Math.max(0, 1 - (elapsedMs - 950) / 800);

  return (
    <div
      className={`fixed inset-0 z-15 flex flex-col items-center justify-center px-5 sm:px-10 text-center pointer-events-none transition-opacity duration-500 ${
        exiting ? 'opacity-0' : 'opacity-100'
      }`}
    >
      {/* Dynamic dark cinema backdrop that softens as the 3D school shines through */}
      <div
        aria-hidden="true"
        className="absolute inset-0 transition-opacity duration-200"
        style={{
          opacity: veilOpacity,
          background:
            'radial-gradient(circle at 50% 46%, rgba(10, 26, 46, 0.76) 0%, rgba(3, 8, 18, 0.96) 72%)',
        }}
      />

      {/* Growing luminous point of light */}
      {showLightOrb && (
        <div
          aria-hidden="true"
          className="absolute left-1/2 top-[46%] -translate-x-1/2 -translate-y-1/2 w-12 h-12 rounded-full pointer-events-none"
          style={{
            opacity: lightOpacity,
            transform: `scale(${lightScale.toFixed(3)})`,
            background:
              'radial-gradient(circle, rgba(255,255,255,1) 0%, rgba(254,240,138,0.92) 22%, rgba(74,222,128,0.52) 48%, rgba(56,189,248,0) 74%)',
          }}
        />
      )}

      {/* Subtle radiating orbital rings behind the title */}
      {showTitle && !reducedMotion && (
        <motion.div
          aria-hidden="true"
          initial={{ opacity: 0, scale: 0.4 }}
          animate={{ opacity: 0.38, scale: 1 }}
          transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1] }}
          className="absolute left-1/2 top-[46%] -translate-x-1/2 -translate-y-1/2 w-[min(640px,88vw)] h-[min(640px,88vw)] rounded-full border border-[#4ade80]/25 pointer-events-none"
        >
          <div className="absolute inset-8 sm:inset-14 rounded-full border border-dashed border-[#38bdf8]/25" />
          <div className="absolute inset-20 sm:inset-28 rounded-full border border-[#facc15]/20" />
        </motion.div>
      )}

      {/* Center hero lockup */}
      <div className="relative z-10 max-w-4xl w-full flex flex-col items-center gap-4 sm:gap-5 -mt-6">
        {showTitle && (
          <motion.div
            initial={reducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.6 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
            className="flex items-center gap-2.5 text-xs sm:text-sm font-bold tracking-wider text-[#fde047]"
          >
            <span>1º B Agro</span>
            <span aria-hidden="true" className="text-white/45">
              ·
            </span>
            <span>1º A Agro</span>
            <span aria-hidden="true" className="text-white/45">
              ·
            </span>
            <span className="text-[#7dd3fc]">Apresentação Oficial</span>
          </motion.div>
        )}

        {showTitle && (
          <div className={settleTitle ? 'pres-title-settle' : ''}>
            <AnimatedText
              text={PROJECT_NAME}
              animation="bounce"
              as="h1"
              staggerMs={42}
              highlightJump
              paused={paused}
              reducedMotion={reducedMotion}
              className="font-[var(--font-display)] font-bold text-[clamp(2.45rem,8vw,5.4rem)] leading-[1.02] tracking-tight text-white [text-wrap:balance]"
              style={{
                textShadow:
                  '0 10px 34px rgba(2, 8, 20, 0.85), 0 0 28px rgba(74, 222, 128, 0.34)',
              }}
            />
            <motion.div
              aria-hidden="true"
              initial={{ scaleX: 0, opacity: 0 }}
              animate={{ scaleX: 1, opacity: 1 }}
              transition={{ duration: 0.65, delay: reducedMotion ? 0 : 0.45, ease: [0.16, 1, 0.3, 1] }}
              className="mx-auto mt-3 h-1.5 w-40 sm:w-64 rounded-full bg-gradient-to-r from-[#22c55e] via-[#facc15] to-[#38bdf8]"
            />
          </div>
        )}

        {/* Rotating narrative tagline slots */}
        <div className="min-h-[4.2rem] sm:min-h-[4.8rem] flex items-center justify-center mt-1 px-2">
          {showPrimaryLine && !showSecondaryLine && (
            <AnimatedText
              key="intro-primary"
              text={INTRO_SCENE_CONFIG.primaryLine}
              animation="typewriter"
              as="p"
              typeSpeedMs={36}
              paused={paused}
              reducedMotion={reducedMotion}
              onLetterReveal={onLetterTick}
              className="font-[var(--font-display)] font-bold text-base sm:text-2xl tracking-wide text-[#e0f2fe] max-w-2xl [text-wrap:balance]"
              style={{ textShadow: '0 4px 18px rgba(2, 8, 20, 0.9)' }}
            />
          )}

          {showSecondaryLine && (
            <AnimatedText
              key="intro-secondary"
              text={INTRO_SCENE_CONFIG.secondaryLine}
              animation="elastic"
              as="p"
              paused={paused}
              reducedMotion={reducedMotion}
              className="font-[var(--font-display)] font-bold text-lg sm:text-3xl tracking-wide text-[#fde047] max-w-2xl [text-wrap:balance]"
              style={{
                textShadow:
                  '0 6px 24px rgba(2, 8, 20, 0.9), 0 0 22px rgba(250, 204, 21, 0.32)',
              }}
            />
          )}
        </div>

        {/* Helpful autoplay audio-unlock button if browser suspended AudioContext */}
        {!audioUnlocked && !muted && (
          <button
            type="button"
            onClick={onUnlockAudio}
            className="pointer-events-auto mt-1 inline-flex items-center gap-2 px-4 py-2 min-h-[40px] rounded-full text-xs font-bold bg-[#0a1526]/92 text-[#fde047] border border-[#facc15]/55 hover:border-[#facc15] hover:bg-[#132642] shadow-lg transition-colors cursor-pointer"
          >
            <Volume2 className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Toque para ativar a música e os efeitos sonoros</span>
          </button>
        )}
      </div>
    </div>
  );
}
