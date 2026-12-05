import { ChevronRight } from 'lucide-react';
import { PROGRESS_STEPS, PresentationSceneId, SCENE_SEQUENCE } from './presentationConfig';

interface ProgressIndicatorProps {
  currentSceneId: PresentationSceneId;
  /** 0..1 progress inside the current scene. */
  sceneProgress: number;
  onJumpToScene: (index: number) => void;
  onFinishToGame: () => void;
}

/**
 * Discreet top step indicator showing:
 * INTRO → SALA 1 → SALA 2 → HORTA → HORTA PRINCIPAL → HORTA SUPERIOR → MAQUETE → JOGAR
 * Keeps height compact so mobile sticky area stays well under 15% of viewport.
 */
export function ProgressIndicator({
  currentSceneId,
  sceneProgress,
  onJumpToScene,
  onFinishToGame,
}: ProgressIndicatorProps) {
  const activeIdx = Math.max(0, SCENE_SEQUENCE.indexOf(currentSceneId));
  const clamped = Math.max(0, Math.min(1, sceneProgress));

  return (
    <nav
      aria-label="Progresso da apresentação"
      className="fixed top-[max(0.5rem,env(safe-area-inset-top))] inset-x-2 sm:inset-x-4 z-25 flex flex-col items-center pointer-events-none"
    >
      <div className="pointer-events-auto max-w-5xl w-full bg-[#060f1d]/88 border border-[#7dd3fc]/32 rounded-full px-2 sm:px-3.5 py-1.5 shadow-[0_6px_22px_rgba(2,8,20,0.58)]">
        {/* Desktop & Tablet full chain */}
        <ol className="hidden lg:flex items-center justify-between gap-1 text-[10.5px] font-bold tracking-wide">
          {PROGRESS_STEPS.map((step, idx) => {
            const isPlay = step.id === 'jogar';
            const isActive = !isPlay && step.id === currentSceneId;
            const isDone = !isPlay && idx < activeIdx;

            return (
              <li key={step.id} className="flex items-center gap-1 min-w-0">
                <button
                  type="button"
                  onClick={() => (isPlay ? onFinishToGame() : onJumpToScene(idx))}
                  aria-current={isActive ? 'step' : undefined}
                  className={`px-2 py-1 rounded-full transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    isActive
                      ? 'bg-gradient-to-r from-[#4ade80] via-[#facc15] to-[#38bdf8] text-[#041221] font-extrabold'
                      : isDone
                        ? 'text-[#86efac] hover:text-white'
                        : isPlay
                          ? 'text-[#fde047] hover:bg-white/10'
                          : 'text-[#94a3b8] hover:text-white'
                  }`}
                >
                  {step.label}
                </button>
                {idx < PROGRESS_STEPS.length - 1 && (
                  <ChevronRight
                    className={`w-3 h-3 shrink-0 ${
                      isDone ? 'text-[#4ade80]/70' : 'text-white/25'
                    }`}
                    aria-hidden="true"
                  />
                )}
              </li>
            );
          })}
        </ol>

        {/* Mobile & compact tablet segmented bar */}
        <div className="flex lg:hidden items-center justify-between gap-1.5 px-1">
          <span className="font-[var(--font-mono)] text-[10px] font-bold text-[#fde047] tabular-nums whitespace-nowrap shrink-0">
            {activeIdx + 1}/{SCENE_SEQUENCE.length}
          </span>
          <div className="flex-1 flex items-center gap-1 min-w-0">
            {SCENE_SEQUENCE.map((id, idx) => {
              const isActive = idx === activeIdx;
              const isDone = idx < activeIdx;
              const stepMeta = PROGRESS_STEPS[idx];
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => onJumpToScene(idx)}
                  aria-label={`Ir para ${stepMeta?.label || id}`}
                  aria-current={isActive ? 'step' : undefined}
                  className="relative flex-1 h-2 rounded-full bg-white/15 overflow-hidden cursor-pointer"
                >
                  <span
                    className="block h-full rounded-full bg-gradient-to-r from-[#4ade80] via-[#facc15] to-[#38bdf8] origin-left transition-transform duration-150"
                    style={{
                      transform: `scaleX(${isDone ? 1 : isActive ? clamped : 0})`,
                    }}
                  />
                </button>
              );
            })}
          </div>
          <span className="text-[10px] font-extrabold text-white truncate max-w-[108px] whitespace-nowrap">
            {PROGRESS_STEPS[activeIdx]?.label}
          </span>
        </div>

        {/* Continuous hairline progress bar on desktop */}
        <div
          aria-hidden="true"
          className="hidden lg:block mt-1 h-[2px] w-full rounded-full bg-white/10 overflow-hidden"
        >
          <div
            className="h-full rounded-full bg-gradient-to-r from-[#4ade80] via-[#facc15] to-[#38bdf8] origin-left"
            style={{
              transform: `scaleX(${(activeIdx + clamped) / SCENE_SEQUENCE.length})`,
            }}
          />
        </div>
      </div>
    </nav>
  );
}
