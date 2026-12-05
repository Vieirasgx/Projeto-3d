import { useState } from 'react';
import { Eye, EyeOff, GraduationCap } from 'lucide-react';
import { AnimatedText } from './AnimatedText';
import { PhotoGallery } from './PhotoGallery';
import type { EnvironmentSceneConfig } from './presentationConfig';

interface ClassroomSceneProps {
  scene: EnvironmentSceneConfig;
  elapsedMs: number;
  paused: boolean;
  reducedMotion: boolean;
  onInspectPhotoChange: (inspecting: boolean) => void;
  onButtonClick: () => void;
  onLetterTick: (idx: number) => void;
}

/**
 * Classroom presentation scene (Sala 1 — 1º B Agro & Sala 2 — 1º A Agro).
 * Phase 1 (0 -> photoRevealMs): Highlights the live real 3D classroom entrance & kinetic title.
 * Phase 2 (photoRevealMs+): Smoothly reveals the student class photograph frame + animated caption.
 */
export function ClassroomScene({
  scene,
  elapsedMs,
  paused,
  reducedMotion,
  onInspectPhotoChange,
  onButtonClick,
  onLetterTick,
}: ClassroomSceneProps) {
  const [hideOverlay, setHideOverlay] = useState(false);
  const showPhotos = reducedMotion || elapsedMs >= scene.photoRevealMs;
  const isSala2 = scene.id === 'sala-2';

  return (
    <div className="fixed inset-0 z-15 pointer-events-none flex flex-col justify-between pt-16 sm:pt-20 pb-24 sm:pb-28 px-4 sm:px-8 lg:px-12">
      {/* Contrast scrim keeping the bright 3D room crisp in the center while texts stay WCAG AA */}
      <div
        aria-hidden="true"
        className={`fixed inset-0 -z-10 transition-opacity duration-500 ${
          hideOverlay ? 'opacity-15' : 'opacity-100'
        }`}
        style={{
          background: isSala2
            ? 'linear-gradient(12deg, rgba(4,10,20,0.84) 0%, rgba(4,10,20,0.28) 44%, rgba(4,10,20,0.52) 100%)'
            : 'linear-gradient(352deg, rgba(4,10,20,0.84) 0%, rgba(4,10,20,0.24) 46%, rgba(4,10,20,0.52) 100%)',
        }}
      />

      {/* Top row: subtle scene index + clean "Ver só 3D" focus button */}
      <div className="flex items-start justify-between gap-3 max-w-6xl w-full mx-auto">
        <div
          className={`transition-opacity duration-300 ${
            hideOverlay ? 'opacity-0' : 'opacity-100'
          }`}
        >
          <div className="flex items-center gap-2 text-[11px] sm:text-xs font-bold text-[#e0f2fe]">
            <GraduationCap
              className="w-4 h-4 shrink-0"
              style={{ color: scene.accentColor }}
              aria-hidden="true"
            />
            <span className="font-[var(--font-mono)] tabular-nums" style={{ color: scene.accentColor }}>
              {scene.orderNumber} / 05
            </span>
            <span aria-hidden="true" className="text-white/40">
              ·
            </span>
            <span>Ambiente 3D ao vivo</span>
            <span aria-hidden="true" className="text-white/40 hidden sm:inline">
              ·
            </span>
            <span className="hidden sm:inline text-[#fde047]">{scene.turmaBadge}</span>
          </div>
        </div>

        <button
          type="button"
          onClick={() => {
            onButtonClick();
            setHideOverlay((h) => !h);
          }}
          className="pointer-events-auto inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[36px] rounded-full text-[11px] font-bold bg-[#0a1526]/88 text-[#e0f2fe] border border-[#7dd3fc]/38 hover:border-[#38bdf8] hover:bg-[#132642] transition-colors cursor-pointer whitespace-nowrap shrink-0"
        >
          {hideOverlay ? (
            <>
              <Eye className="w-3.5 h-3.5 text-[#4ade80]" aria-hidden="true" />
              <span>Mostrar cartões</span>
            </>
          ) : (
            <>
              <EyeOff className="w-3.5 h-3.5 text-[#7dd3fc]" aria-hidden="true" />
              <span>Ver só 3D</span>
            </>
          )}
        </button>
      </div>

      {/* Main content area — alternates layout slightly between Sala 1 and Sala 2 */}
      {!hideOverlay && (
        <div
          className={`max-w-6xl w-full mx-auto flex flex-col ${
            isSala2 ? 'lg:flex-row-reverse' : 'lg:flex-row'
          } items-start lg:items-end justify-between gap-4 sm:gap-6 lg:gap-10 mt-auto overflow-y-auto max-h-[calc(100dvh-11.5rem)] pr-0.5`}
        >
          {/* Title, punchline & classroom copy */}
          <div
            className={`w-full lg:max-w-xl space-y-2 sm:space-y-3 ${
              isSala2 ? 'lg:text-right lg:items-end lg:flex lg:flex-col' : 'text-left'
            }`}
          >
            <AnimatedText
              key={`${scene.id}-punch`}
              text={scene.punchline}
              animation={scene.punchlineAnimation}
              as="p"
              delayMs={140}
              paused={paused}
              reducedMotion={reducedMotion}
              className="font-[var(--font-display)] font-bold text-xs sm:text-sm tracking-wider"
              style={{
                color: scene.accentSecondary,
                textShadow: '0 2px 12px rgba(2, 8, 20, 0.95)',
              }}
            />

            <AnimatedText
              key={`${scene.id}-title`}
              text={scene.environmentTitle}
              animation={scene.titleAnimation}
              as="h2"
              delayMs={260}
              paused={paused}
              reducedMotion={reducedMotion}
              className="font-[var(--font-display)] font-bold text-[clamp(1.75rem,4.8vw,3.35rem)] leading-[1.04] tracking-tight text-white [text-wrap:balance]"
              style={{
                textShadow: '0 8px 28px rgba(2, 8, 20, 0.92)',
              }}
            />

            <div
              aria-hidden="true"
              className="h-1 w-24 sm:w-32 rounded-full"
              style={{
                background: `linear-gradient(90deg, ${scene.accentColor}, ${scene.accentSecondary})`,
              }}
            />

            <AnimatedText
              key={`${scene.id}-sub`}
              text={scene.subtitle}
              animation={scene.subtitleAnimation}
              as="p"
              delayMs={620}
              typeSpeedMs={32}
              direction={isSala2 ? 'right' : 'left'}
              paused={paused}
              reducedMotion={reducedMotion}
              onLetterReveal={onLetterTick}
              className="font-[var(--font-display)] font-semibold text-base sm:text-xl text-[#f1f5f9] leading-snug [text-wrap:balance]"
              style={{ textShadow: '0 4px 16px rgba(2, 8, 20, 0.95)' }}
            />

            <AnimatedText
              key={`${scene.id}-desc`}
              text={scene.description}
              animation={scene.descriptionAnimation}
              as="p"
              delayMs={1050}
              paused={paused}
              reducedMotion={reducedMotion}
              className="text-xs sm:text-sm text-[#cbd5e1] leading-relaxed max-w-md"
              style={{ textShadow: '0 2px 12px rgba(2, 8, 20, 0.95)' }}
            />

            {/* Optional static environment capture thumbnail if supplied in config later */}
            {scene.environmentImage && (
              <div className="pt-1">
                <img
                  src={scene.environmentImage}
                  alt={`Captura do ambiente ${scene.environmentTitle}`}
                  loading="lazy"
                  referrerPolicy="no-referrer"
                  className="w-40 h-24 object-cover rounded-xl border border-white/25 shadow-lg"
                />
              </div>
            )}
          </div>

          {/* Student real photograph spotlight (enters after 3D room showcase beat) */}
          <div className="w-full lg:w-auto flex justify-start lg:justify-end shrink-0">
            <PhotoGallery
              photos={scene.photos}
              visible={showPhotos}
              sceneId={scene.id}
              paused={paused}
              reducedMotion={reducedMotion}
              onInspectChange={onInspectPhotoChange}
              onPhotoClick={onButtonClick}
            />
          </div>
        </div>
      )}
    </div>
  );
}
