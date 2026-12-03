import { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, Compass, Footprints, Pause, Play, X } from 'lucide-react';
import { SHOWCASE_SPACES } from '../scene/data';

interface PresentationCardProps {
  open: boolean;
  currentIndex: number;
  initialAutoPlay?: boolean;
  onSelectIndex: (idx: number) => void;
  onWalkHere: (x: number, z: number) => void;
  onStartWalking: () => void;
  onClose: () => void;
}

export function PresentationCard({
  open,
  currentIndex,
  initialAutoPlay = false,
  onSelectIndex,
  onWalkHere,
  onStartWalking,
  onClose,
}: PresentationCardProps) {
  const [autoPlay, setAutoPlay] = useState(initialAutoPlay);
  const total = SHOWCASE_SPACES.length;
  const isLast = currentIndex >= total - 1;

  useEffect(() => {
    if (open) {
      setAutoPlay(initialAutoPlay);
    } else {
      setAutoPlay(false);
    }
  }, [open, initialAutoPlay]);

  useEffect(() => {
    if (!open || !autoPlay) return;
    if (isLast) {
      setAutoPlay(false);
      return;
    }
    const timer = window.setTimeout(() => {
      onSelectIndex(currentIndex + 1);
    }, 4500);
    return () => window.clearTimeout(timer);
  }, [open, autoPlay, currentIndex, isLast, onSelectIndex]);

  if (!open) return null;

  const space = SHOWCASE_SPACES[currentIndex] || SHOWCASE_SPACES[0];

  return (
    <section
      aria-label="Apresentação dos lugares"
      className="fixed left-[max(0.75rem,env(safe-area-inset-left))] top-14 [@media(max-height:500px)]:top-13 sm:top-16 z-25 w-[min(370px,calc(100vw-24px))] max-h-[calc(100dvh-8.5rem)] [@media(max-height:500px)]:max-h-[calc(100dvh-7.25rem)] overflow-y-auto bg-[#fafcf6]/98 dark:bg-[#182215]/98 text-[#1f2e18] dark:text-[#e6eedb] border border-[#3f7a2a]/35 dark:border-[#8fce6a]/35 rounded-2xl p-3.5 sm:p-4 shadow-2xl space-y-2.5 sm:space-y-3"
    >
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="text-[11px] font-semibold text-[#3f7a2a] dark:text-[#8fce6a] tabular-nums">
            Slide {String(currentIndex + 1).padStart(2, '0')} / {String(total).padStart(2, '0')} · {space.areaLabel}
          </p>
          <h2 className="font-[var(--font-display)] font-bold text-lg leading-tight mt-0.5">
            {space.title}
          </h2>
        </div>
        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={() => setAutoPlay((a) => !a)}
            aria-label={autoPlay ? 'Pausar tour automático' : 'Reproduzir tour automático'}
            title={autoPlay ? 'Pausar tour automático' : 'Reproduzir tour automático'}
            className="w-8 h-8 rounded-lg flex items-center justify-center bg-[#e6eedb] dark:bg-[#23321f] text-[#3f7a2a] dark:text-[#8fce6a] hover:opacity-85 cursor-pointer"
          >
            {autoPlay ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar apresentação"
            className="w-8 h-8 rounded-lg flex items-center justify-center hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      <p className="text-xs sm:text-sm leading-relaxed opacity-90">{space.description}</p>

      <ul className="space-y-1 text-xs opacity-85 border-t border-[#3f7a2a]/15 dark:border-[#8fce6a]/20 pt-2.5">
        {space.highlights.map((item) => (
          <li key={item} className="flex items-start gap-2">
            <span className="text-[#3f7a2a] dark:text-[#8fce6a] font-bold">·</span>
            <span>{item}</span>
          </li>
        ))}
      </ul>

      {/* Quick jump dots */}
      <div className="flex flex-wrap gap-1 pt-1">
        {SHOWCASE_SPACES.map((s, idx) => (
          <button
            key={s.id}
            type="button"
            onClick={() => {
              setAutoPlay(false);
              onSelectIndex(idx);
            }}
            className={`px-2 py-1 rounded-md text-[11px] font-semibold transition-colors cursor-pointer ${
              idx === currentIndex
                ? 'bg-[#3f7a2a] text-white dark:bg-[#8fce6a] dark:text-[#12200e]'
                : 'bg-[#e6eedb] dark:bg-[#23321f] hover:opacity-80'
            }`}
          >
            {idx + 1}
          </button>
        ))}
      </div>

      <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#3f7a2a]/15 dark:border-[#8fce6a]/20">
        <button
          type="button"
          onClick={() => {
            setAutoPlay(false);
            onSelectIndex((currentIndex - 1 + total) % total);
          }}
          aria-label="Espaço anterior"
          className="flex items-center gap-1 px-2.5 py-2 min-h-[36px] rounded-lg text-xs font-semibold bg-[#e6eedb] dark:bg-[#23321f] hover:opacity-90 cursor-pointer"
        >
          <ChevronLeft className="w-3.5 h-3.5" />
          <span>Anterior</span>
        </button>

        <button
          type="button"
          onClick={() => {
            setAutoPlay(false);
            onSelectIndex((currentIndex + 1) % total);
          }}
          aria-label="Próximo espaço"
          className="flex items-center gap-1 px-3 py-2 min-h-[36px] rounded-lg text-xs font-semibold bg-[#e6eedb] dark:bg-[#23321f] hover:opacity-90 cursor-pointer"
        >
          <span>{isLast ? 'Voltar ao 1' : 'Próximo'}</span>
          <ChevronRight className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Choice to start walking or keep viewing 3D */}
      <div className="grid grid-cols-2 gap-2 pt-1">
        <button
          type="button"
          onClick={isLast ? onStartWalking : () => onWalkHere(space.walkSpawn[0], space.walkSpawn[1])}
          className="flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl text-xs font-bold bg-[#3f7a2a] text-white dark:bg-[#8fce6a] dark:text-[#12200e] hover:opacity-95 cursor-pointer"
        >
          <Footprints className="w-3.5 h-3.5" aria-hidden="true" />
          <span>{isLast ? 'Começar a Andar' : 'Visitar a pé'}</span>
        </button>

        <button
          type="button"
          onClick={onClose}
          className="flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl text-xs font-semibold border border-[#3f7a2a]/30 dark:border-[#8fce6a]/30 hover:bg-[#e6eedb] dark:hover:bg-[#23321f] cursor-pointer"
        >
          <Compass className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Ver Mapa 3D</span>
        </button>
      </div>
    </section>
  );
}
