import { CSSProperties, useEffect, useState } from 'react';
import { Camera, Expand, Users, X } from 'lucide-react';
import { motion } from 'motion/react';
import type { PhotoSlotConfig } from './presentationConfig';

interface PhotoGalleryProps {
  photos: PhotoSlotConfig[];
  visible: boolean;
  sceneId: string;
  paused: boolean;
  reducedMotion: boolean;
  onInspectChange?: (inspecting: boolean) => void;
  onPhotoClick?: () => void;
}

const ACCENT_STYLES: Record<
  PhotoSlotConfig['accent'],
  { border: string; glow: string; labelText: string; bar: string }
> = {
  green: {
    border: 'border-[#4ade80]/75',
    glow: 'shadow-[0_14px_38px_rgba(2,8,20,0.72),0_0_24px_rgba(74,222,128,0.28)]',
    labelText: 'text-[#4ade80]',
    bar: 'from-[#22c55e] via-[#4ade80] to-[#facc15]',
  },
  yellow: {
    border: 'border-[#facc15]/80',
    glow: 'shadow-[0_14px_38px_rgba(2,8,20,0.72),0_0_24px_rgba(250,204,21,0.3)]',
    labelText: 'text-[#fde047]',
    bar: 'from-[#facc15] via-[#fde047] to-[#4ade80]',
  },
  blue: {
    border: 'border-[#38bdf8]/80',
    glow: 'shadow-[0_14px_38px_rgba(2,8,20,0.72),0_0_24px_rgba(56,189,248,0.3)]',
    labelText: 'text-[#7dd3fc]',
    bar: 'from-[#0284c7] via-[#38bdf8] to-[#4ade80]',
  },
};

function shortFilename(path: string): string {
  const parts = path.split('/');
  return parts[parts.length - 1] || path;
}

/**
 * Game-opening styled student photography showcase.
 * - Single photo: dramatic zoom + subtle tilt + floating motion + animated border.
 * - Side-by-side dual photos: left photo enters from left, right from right, meeting in center.
 * - Clearly labeled placeholder frame when a real student photo hasn't been uploaded yet
 *   (never invents fake people, faces, or uniforms).
 * - Clickable fullscreen lightbox showing the complete, uncropped, undistorted image.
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
  const [lightboxPhoto, setLightboxPhoto] = useState<PhotoSlotConfig | null>(null);

  const isDual = photos.length >= 2;

  useEffect(() => {
    setLightboxPhoto(null);
    onInspectChange?.(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sceneId]);

  useEffect(() => {
    onInspectChange?.(lightboxPhoto !== null);
  }, [lightboxPhoto, onInspectChange]);

  useEffect(() => {
    if (!lightboxPhoto) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        setLightboxPhoto(null);
      }
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [lightboxPhoto]);

  if (!visible || photos.length === 0) return null;

  return (
    <>
      <div
        className={`w-full pointer-events-auto ${
          isDual
            ? 'grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4 max-w-2xl'
            : 'max-w-[330px] sm:max-w-[380px]'
        }`}
      >
        {photos.map((photo, idx) => {
          const st = ACCENT_STYLES[photo.accent];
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
              <button
                type="button"
                onClick={() => {
                  onPhotoClick?.();
                  setLightboxPhoto(photo);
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

                {/* Photograph viewport (16:10 landscape framing, never distorted) */}
                <div className="relative aspect-[16/10] sm:aspect-[16/10] w-full overflow-hidden bg-[#060f1d]">
                  {hasRealImage && photo.src ? (
                    <>
                      <img
                        src={photo.src}
                        alt={photo.alt}
                        loading="lazy"
                        referrerPolicy="no-referrer"
                        onError={() =>
                          setFailedIds((prev) => ({ ...prev, [photo.id]: true }))
                        }
                        className="w-full h-full object-cover object-top transition-transform duration-500 ease-out group-hover:scale-105"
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
                      {/* Subtle viewfinder corners */}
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
                        Espaço reservado · Foto real
                      </p>
                      <p className="text-[10px] sm:text-[11px] text-[#cbd5e1] mt-0.5 line-clamp-1">
                        Aguardando envio da turma {photo.turma}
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
            </motion.div>
          );
        })}
      </div>

      {/* Fullscreen Uncropped Photo Lightbox / Reservation Info Modal */}
      {lightboxPhoto && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Visualização completa — ${lightboxPhoto.turma}`}
          onClick={() => setLightboxPhoto(null)}
          className="fixed inset-0 z-50 bg-[#02060f]/90 flex items-center justify-center p-4 pointer-events-auto"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-3xl max-h-[88dvh] flex flex-col rounded-2xl overflow-hidden bg-[#0a1526] border-2 border-[#7dd3fc]/50 shadow-2xl"
          >
            <div className="flex items-center justify-between gap-3 px-4 py-3 border-b border-white/12">
              <div className="min-w-0">
                <p className="text-sm font-extrabold text-white truncate">
                  {lightboxPhoto.turma} · {lightboxPhoto.caption}
                </p>
                <p className="text-[11px] text-[#94a3b8] truncate">
                  Visualização inteira sem cortes · Apresentação pausada enquanto aberta
                </p>
              </div>
              <button
                type="button"
                onClick={() => setLightboxPhoto(null)}
                aria-label="Fechar visualização"
                className="w-10 h-10 rounded-full bg-[#0f213b] border border-[#7dd3fc]/40 text-white hover:border-[#38bdf8] flex items-center justify-center shrink-0 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 min-h-[240px] max-h-[70dvh] flex items-center justify-center bg-[#040a14] p-4 overflow-auto">
              {lightboxPhoto.src && !failedIds[lightboxPhoto.id] ? (
                <img
                  src={lightboxPhoto.src}
                  alt={lightboxPhoto.alt}
                  referrerPolicy="no-referrer"
                  className="max-w-full max-h-[64dvh] w-auto h-auto object-contain rounded-lg"
                />
              ) : (
                <div className="max-w-md text-center space-y-3 py-8 px-4">
                  <div className="w-14 h-14 mx-auto rounded-2xl bg-[#0f213b] border border-[#7dd3fc]/35 flex items-center justify-center text-[#38bdf8]">
                    <Camera className="w-7 h-7" aria-hidden="true" />
                  </div>
                  <h3 className="font-[var(--font-display)] font-bold text-lg text-white">
                    Espaço reservado para fotografia real
                  </h3>
                  <p className="text-xs sm:text-sm text-[#cbd5e1] leading-relaxed">
                    Nenhuma foto da turma <strong className="text-white">{lightboxPhoto.turma}</strong>{' '}
                    foi enviada ainda. Nenhuma imagem ou rosto é inventado neste espaço.
                  </p>
                  <p className="text-[11px] text-[#94a3b8] font-[var(--font-mono)] bg-[#060f1d] border border-white/10 rounded-lg px-3 py-2 break-all">
                    public{lightboxPhoto.expectedPath}
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
