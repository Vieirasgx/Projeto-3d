import { useState } from 'react';
import { Compass, Eye, EyeOff } from 'lucide-react';
import { motion } from 'motion/react';
import { AnimatedText } from './AnimatedText';
import { EnterGameButton } from './EnterGameButton';
import { FINAL_MAQUETTE_CONFIG } from './presentationConfig';

interface FinalModelSceneProps {
  /** Elapsed milliseconds within the finale scene. */
  elapsedMs: number;
  paused: boolean;
  reducedMotion: boolean;
  hideCta?: boolean;
  ctaLabel?: string;
  onEnterGame: () => void;
  onButtonClick: () => void;
}

/**
 * Cena Final — A Maquete Completa:
 * - 0.0s -> 6.8s: Pure unobstructed sweeping 3D flight across the real school & gardens
 *                 (close-up -> classrooms -> hortas -> high pullback).
 * - 6.8s+: Dramatic center statement once the entire maquette is framed:
 *          "TUDO..." -> "COMEÇA..." -> "AQUI." (special highlight)
 *          + complementary line + "NOSSA ESCOLA. NOSSO TRABALHO. NOSSA HISTÓRIA."
 *          + glowing pulsing "ENTRAR NO MUNDO 3D" button (hidden during TV loop mode).
 */
export function FinalModelScene({
  elapsedMs,
  paused,
  reducedMotion,
  hideCta = false,
  ctaLabel,
  onEnterGame,
  onButtonClick,
}: FinalModelSceneProps) {
  const [admireOnly, setAdmireOnly] = useState(false);

  const sweepProgress = Math.min(1, elapsedMs / FINAL_MAQUETTE_CONFIG.cameraDurationMs);
  let activeStageLabel = FINAL_MAQUETTE_CONFIG.sweepStages[0].label;
  for (const st of FINAL_MAQUETTE_CONFIG.sweepStages) {
    if (sweepProgress >= st.at) {
      activeStageLabel = st.label;
    }
  }

  const showWord1 = reducedMotion || elapsedMs >= 5000;
  const showWord2 = reducedMotion || elapsedMs >= 5950;
  const showWord3 = reducedMotion || elapsedMs >= 6900;
  const showComp = reducedMotion || elapsedMs >= 7800;
  const showMantra = reducedMotion || elapsedMs >= 8650;
  const showCta = !hideCta && (reducedMotion || elapsedMs >= 9150);

  return (
    <div className="fixed inset-0 z-15 pointer-events-none flex flex-col justify-between">
      {/* Subtle cinema letterbox framing top & bottom edge vignetting (soft focus illusion, zero blur stall) */}
      <div
        aria-hidden="true"
        className={`fixed inset-0 -z-10 transition-opacity duration-700 ${
          admireOnly
            ? 'opacity-15'
            : showWord1
              ? 'opacity-100'
              : 'opacity-45'
        }`}
        style={{
          background: showWord1
            ? 'radial-gradient(circle at 50% 48%, rgba(4,10,20,0.48) 0%, rgba(4,10,20,0.22) 48%, rgba(4,10,20,0.74) 100%)'
            : 'linear-gradient(to bottom, rgba(4,10,20,0.52) 0%, transparent 18%, transparent 80%, rgba(4,10,20,0.68) 100%)',
        }}
      />

      {/* Top header indicator during sweep */}
      <div className="pt-16 sm:pt-20 px-4 sm:px-8 max-w-6xl w-full mx-auto flex items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-[11px] sm:text-xs font-bold text-[#e0f2fe]">
          <Compass className="w-4 h-4 text-[#facc15] shrink-0" aria-hidden="true" />
          <span className="text-[#fde047]">Maquete Completa</span>
          {!showWord1 && (
            <>
              <span aria-hidden="true" className="text-white/40">
                ·
              </span>
              <span className="text-white/90 truncate">{activeStageLabel}</span>
            </>
          )}
        </div>

        {showWord1 && !hideCta && (
          <button
            type="button"
            onClick={() => {
              onButtonClick();
              setAdmireOnly((v) => !v);
            }}
            className="pointer-events-auto inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[36px] rounded-full text-[11px] font-bold bg-[#0a1526]/88 text-[#e0f2fe] border border-[#7dd3fc]/38 hover:border-[#38bdf8] hover:bg-[#132642] transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            {admireOnly ? (
              <>
                <Eye className="w-3.5 h-3.5 text-[#4ade80]" aria-hidden="true" />
                <span>Mostrar texto</span>
              </>
            ) : (
              <>
                <EyeOff className="w-3.5 h-3.5 text-[#7dd3fc]" aria-hidden="true" />
                <span>Ver maquete livre</span>
              </>
            )}
          </button>
        )}
      </div>

      {/* Center dramatic phrase sequence once the full maquette is in frame */}
      <div className="flex-1 flex flex-col items-center justify-center px-5 sm:px-10 text-center pb-20 sm:pb-24">
        {!admireOnly && showWord1 && (
          <div className="max-w-3xl w-full flex flex-col items-center gap-3 sm:gap-4">
            {/* TUDO... COMEÇA... AQUI. */}
            <h2
              className="font-[var(--font-display)] font-bold text-[clamp(2.1rem,7.2vw,4.9rem)] leading-[1.02] tracking-tight text-white flex flex-wrap items-baseline justify-center gap-x-3 sm:gap-x-4 gap-y-1"
              style={{ textShadow: '0 10px 34px rgba(2, 8, 20, 0.92)' }}
            >
              <AnimatedText
                text={FINAL_MAQUETTE_CONFIG.impactWords[0]}
                animation="zoom-out"
                as="span"
                paused={paused}
                reducedMotion={reducedMotion}
                className="inline-block text-white"
              />
              {showWord2 && (
                <AnimatedText
                  text={FINAL_MAQUETTE_CONFIG.impactWords[1]}
                  animation="slide-in"
                  direction="right"
                  as="span"
                  paused={paused}
                  reducedMotion={reducedMotion}
                  className="inline-block text-[#e0f2fe]"
                />
              )}
              {showWord3 && (
                <span className="relative inline-block">
                  <AnimatedText
                    text={FINAL_MAQUETTE_CONFIG.impactWords[2]}
                    animation="elastic"
                    as="span"
                    paused={paused}
                    reducedMotion={reducedMotion}
                    className="inline-block bg-gradient-to-r from-[#4ade80] via-[#fde047] to-[#38bdf8] bg-clip-text text-transparent"
                    style={{
                      filter: 'drop-shadow(0 0 22px rgba(250, 204, 21, 0.55))',
                    }}
                  />
                  <motion.span
                    aria-hidden="true"
                    initial={{ scaleX: 0 }}
                    animate={{ scaleX: 1 }}
                    transition={{ duration: 0.55, delay: 0.15, ease: [0.16, 1, 0.3, 1] }}
                    className="block h-1.5 sm:h-2 w-full rounded-full bg-gradient-to-r from-[#4ade80] via-[#facc15] to-[#38bdf8] origin-left mt-0.5"
                  />
                </span>
              )}
            </h2>

            {showComp && (
              <AnimatedText
                text={FINAL_MAQUETTE_CONFIG.complementaryLine}
                animation="blur-reveal"
                as="p"
                paused={paused}
                reducedMotion={reducedMotion}
                className="text-sm sm:text-lg font-medium text-[#f1f5f9] max-w-2xl leading-relaxed [text-wrap:balance]"
                style={{ textShadow: '0 4px 18px rgba(2, 8, 20, 0.96)' }}
              />
            )}

            {showMantra && (
              <AnimatedText
                text={FINAL_MAQUETTE_CONFIG.closingMantra}
                animation="stagger"
                staggerMs={45}
                as="p"
                paused={paused}
                reducedMotion={reducedMotion}
                className="font-[var(--font-display)] font-bold text-xs sm:text-base tracking-widest text-[#fde047] mt-0.5 [text-wrap:balance]"
                style={{
                  textShadow:
                    '0 4px 18px rgba(2, 8, 20, 0.96), 0 0 18px rgba(250, 204, 21, 0.3)',
                }}
              />
            )}

            {showCta && (
              <div className="pt-3 sm:pt-4">
                <EnterGameButton
                  onClick={onEnterGame}
                  reducedMotion={reducedMotion}
                  label={ctaLabel}
                />
              </div>
            )}
          </div>
        )}

        {/* Quick floating Enter button even if user hides text to admire full maquette */}
        {admireOnly && !hideCta && (
          <div className="mt-auto">
            <EnterGameButton
              onClick={onEnterGame}
              reducedMotion={reducedMotion}
              label={ctaLabel}
            />
          </div>
        )}
      </div>
    </div>
  );
}
