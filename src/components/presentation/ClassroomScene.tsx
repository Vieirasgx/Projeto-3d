import { useState } from 'react';
import { Eye, EyeOff, GraduationCap } from 'lucide-react';
import { AnimatedText } from './AnimatedText';
import { PhotoGallery } from './PhotoGallery';
import { ENVIRONMENT_SCENES, EnvironmentSceneConfig } from './presentationConfig';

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
 * Unified Classrooms presentation scene (Sala 1 — 1º B Agro & Sala 2 — 1º A Agro).
 * Phase 1 (0 -> photoRevealMs): Smooth, brisk sweep uniting both live 3D classrooms.
 * Phase 2 (photoRevealMs+): Reveals the single joint class photograph slot & union quote.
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
  const totalEnvLabel = String(ENVIRONMENT_SCENES.length).padStart(2, '0');

  return (
    <div className="fixed inset-0 z-15 pointer-events-none flex flex-col justify-between pt-16 sm:pt-20 pb-24 sm:pb-28 px-4 sm:px-8 lg:px-12">
      {/* Contrast scrim keeping both bright 3D classrooms crisp in center while copy stays legible */}
      <div
        aria-hidden="true"
        className={`fixed inset-0 -z-10 transition-opacity duration-500 ${
          hideOverlay ? 'opacity-12' : 'opacity-100'
        }`}
        style={{
          background:
            'linear-gradient(356deg, rgba(4,10,20,0.86) 0%, rgba(4,10,20,0.22) 46%, rgba(4,10,20,0.5) 100%)',
        }}
      />

      {/* Top row: quiet scene index + clean "Ver só 3D" focus button */}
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
            <span
              className="font-[var(--font-mono)] tabular-nums"
              style={{ color: scene.accentColor }}
            >
              {scene.orderNumber} / {totalEnvLabel}
            </span>
            <span aria-hidden="true" className="text-white/40">
              ·
            </span>
            <span>{scene.headerTag}</span>
            {scene.turmaBadge && (
              <>
                <span aria-hidden="true" className="text-white/40 hidden sm:inline">
                  ·
                </span>
                <span className="hidden sm:inline text-[#fde047]">{scene.turmaBadge}</span>
              </>
            )}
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
              <span>Mostrar foto</span>
            </>
          ) : (
            <>
              <EyeOff className="w-3.5 h-3.5 text-[#7dd3fc]" aria-hidden="true" />
              <span>Ver só 3D</span>
            </>
          )}
        </button>
      </div>

      {/* Main editorial row: emotional collective union quote + single joint photo frame */}
      {!hideOverlay && (
        <div className="max-w-6xl w-full mx-auto flex flex-col lg:flex-row items-start lg:items-end justify-between gap-4 sm:gap-6 lg:gap-10 mt-auto overflow-y-auto max-h-[calc(100dvh-11.5rem)] pr-0.5">
          <div className="w-full lg:max-w-xl space-y-2 sm:space-y-3 text-left">
            <AnimatedText
              key={`${scene.id}-punch`}
              text={scene.punchline}
              animation={scene.punchlineAnimation}
              as="p"
              delayMs={140}
              paused={paused}
              reducedMotion={reducedMotion}
              className="font-[var(--font-display)] font-bold text-xs sm:text-sm tracking-[0.12em] uppercase"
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
              className="font-[var(--font-display)] font-bold text-[clamp(1.75rem,4.6vw,3.25rem)] leading-[1.04] tracking-tight text-white [text-wrap:balance]"
              style={{
                textShadow: '0 8px 28px rgba(2, 8, 20, 0.92)',
              }}
            />

            <div className="flex items-center gap-3">
              <div
                aria-hidden="true"
                className="h-1 w-20 sm:w-28 rounded-full"
                style={{
                  background: `linear-gradient(90deg, ${scene.accentColor}, ${scene.accentSecondary})`,
                }}
              />
              {scene.turmaBadge && (
                <span className="text-[11px] sm:text-xs font-extrabold tracking-[0.12em] uppercase text-[#fde047]">
                  {scene.turmaBadge}
                </span>
              )}
            </div>

            {/* Emotional collective voice message */}
            <AnimatedText
              key={`${scene.id}-sub`}
              text={scene.subtitle}
              animation={scene.subtitleAnimation}
              as="p"
              delayMs={580}
              typeSpeedMs={30}
              paused={paused}
              reducedMotion={reducedMotion}
              onLetterReveal={onLetterTick}
              className="font-[var(--font-display)] font-semibold italic text-base sm:text-xl text-[#f8fafc] leading-snug [text-wrap:balance]"
              style={{ textShadow: '0 4px 16px rgba(2, 8, 20, 0.96)' }}
            />

            <AnimatedText
              key={`${scene.id}-desc`}
              text={scene.description}
              animation={scene.descriptionAnimation}
              as="p"
              delayMs={1020}
              paused={paused}
              reducedMotion={reducedMotion}
              className="text-xs sm:text-sm text-[#cbd5e1] leading-relaxed max-w-lg"
              style={{ textShadow: '0 2px 12px rgba(2, 8, 20, 0.95)' }}
            />
          </div>

          {/* Single joint class photograph frame (1º A Agro + 1º B Agro together) */}
          {scene.photos.length > 0 && (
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
          )}
        </div>
      )}
    </div>
  );
}
