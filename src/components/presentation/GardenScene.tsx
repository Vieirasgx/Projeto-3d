import { useState } from 'react';
import { Eye, EyeOff, Sprout } from 'lucide-react';
import { AnimatedText } from './AnimatedText';
import { PhotoGallery } from './PhotoGallery';
import { ENVIRONMENT_SCENES, type EnvironmentSceneConfig } from './presentationConfig';

interface GardenSceneProps {
  scene: EnvironmentSceneConfig;
  elapsedMs: number;
  paused: boolean;
  reducedMotion: boolean;
  onInspectPhotoChange: (inspecting: boolean) => void;
  onButtonClick: () => void;
}

/**
 * Exterior/garden presentation scene (Casinha & Pneus, Horta Principal, Viveiros & Compostagem).
 * Opens with an unobstructed live 3D camera flight, supports pure 3D narrative scenes without
 * photo cards, and reveals the unified rotating carousel with an emotional quote on Horta Principal.
 */
export function GardenScene({
  scene,
  elapsedMs,
  paused,
  reducedMotion,
  onInspectPhotoChange,
  onButtonClick,
}: GardenSceneProps) {
  const [hideOverlay, setHideOverlay] = useState(false);
  const hasPhotos = scene.photos.length > 0;
  const showPhotos = hasPhotos && (reducedMotion || elapsedMs >= scene.photoRevealMs);
  const totalScenes = String(ENVIRONMENT_SCENES.length).padStart(2, '0');

  return (
    <div className="fixed inset-0 z-15 pointer-events-none flex flex-col justify-between pt-16 sm:pt-20 pb-24 sm:pb-28 px-4 sm:px-8 lg:px-12">
      {/* Soft natural contrast gradient keeping the 3D garden vibrant in the upper/center viewport */}
      <div
        aria-hidden="true"
        className={`fixed inset-0 -z-10 transition-opacity duration-500 ${
          hideOverlay ? 'opacity-10' : 'opacity-100'
        }`}
        style={{
          background:
            'linear-gradient(to top, rgba(4,12,20,0.88) 0%, rgba(4,12,20,0.42) 45%, rgba(4,10,20,0.48) 100%)',
        }}
      />

      {/* Top row: quiet scene index + 3D focus button */}
      <div className="flex items-start justify-between gap-3 max-w-6xl w-full mx-auto">
        <div
          className={`transition-opacity duration-300 ${
            hideOverlay ? 'opacity-0' : 'opacity-100'
          }`}
        >
          <div className="flex items-center gap-2 text-[11px] sm:text-xs font-bold text-[#e2f8ea]">
            <Sprout
              className="w-4 h-4 shrink-0"
              style={{ color: scene.accentColor }}
              aria-hidden="true"
            />
            <span className="font-[var(--font-mono)] tabular-nums" style={{ color: scene.accentColor }}>
              {scene.orderNumber} / {totalScenes}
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
              <span>{hasPhotos ? 'Mostrar fotos' : 'Mostrar texto'}</span>
            </>
          ) : (
            <>
              <EyeOff className="w-3.5 h-3.5 text-[#7dd3fc]" aria-hidden="true" />
              <span>Ver só 3D</span>
            </>
          )}
        </button>
      </div>

      {/* Main stacked editorial composition */}
      {!hideOverlay && (
        <div className="max-w-6xl w-full mx-auto flex flex-col lg:flex-row lg:items-end justify-between gap-4 sm:gap-6 mt-auto overflow-y-auto max-h-[calc(100dvh-11.5rem)] pr-0.5">
          {/* Kinetic headline block */}
          <div
            className={`w-full space-y-2 sm:space-y-2.5 text-left ${
              hasPhotos ? 'lg:max-w-[440px]' : 'lg:max-w-2xl'
            }`}
          >
            <AnimatedText
              key={`${scene.id}-punch`}
              text={scene.punchline}
              animation={scene.punchlineAnimation}
              as="p"
              delayMs={120}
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
              delayMs={240}
              paused={paused}
              reducedMotion={reducedMotion}
              className="font-[var(--font-display)] font-bold text-[clamp(1.7rem,4.5vw,3.15rem)] leading-[1.04] tracking-tight text-white [text-wrap:balance]"
              style={{ textShadow: '0 8px 28px rgba(2, 8, 20, 0.94)' }}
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
              delayMs={540}
              paused={paused}
              reducedMotion={reducedMotion}
              className="font-[var(--font-display)] font-semibold text-base sm:text-xl text-[#f8fafc] leading-snug [text-wrap:balance]"
              style={{ textShadow: '0 4px 16px rgba(2, 8, 20, 0.95)' }}
            />

            <AnimatedText
              key={`${scene.id}-desc`}
              text={scene.description}
              animation={scene.descriptionAnimation}
              as="p"
              delayMs={900}
              paused={paused}
              reducedMotion={reducedMotion}
              className="text-xs sm:text-sm text-[#cbd5e1] leading-relaxed"
              style={{ textShadow: '0 2px 12px rgba(2, 8, 20, 0.95)' }}
            />

            {scene.carouselQuote && showPhotos && (
              <AnimatedText
                key={`${scene.id}-carousel-quote`}
                text={`“${scene.carouselQuote}”`}
                animation="fade-in"
                as="p"
                delayMs={220}
                paused={paused}
                reducedMotion={reducedMotion}
                className="text-xs sm:text-sm italic text-[#fde68a] leading-relaxed pt-1 [text-wrap:balance]"
                style={{ textShadow: '0 2px 14px rgba(2, 8, 20, 0.96)' }}
              />
            )}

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

          {/* Unified photo carousel / showcase when scene has photographs */}
          {hasPhotos && (
            <div className="w-full lg:flex-1 flex justify-start lg:justify-end">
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
