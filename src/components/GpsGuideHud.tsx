import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Compass,
  MapPin,
  Navigation2,
  RotateCcw,
  Sparkles,
  X,
} from 'lucide-react';
import { GPS_WAYPOINTS, GpsTargetSpec, INTRO_TOUR_STEPS, IntroMissionStep } from '../scene/data';

export interface GpsLiveTelemetry {
  dist: number;
  relAngleDeg: number;
  arrived: boolean;
  targetId: string;
}

interface GpsGuideHudProps {
  visible: boolean;
  isTouchDevice: boolean;
  introCompleted: boolean;
  guideSkipped: boolean;
  activeIntroStep: IntroMissionStep | null;
  completedStepIds: string[];
  visitedStepIds: string[];
  interactedStepIds: string[];
  optionalTarget: GpsTargetSpec | null;
  telemetry: GpsLiveTelemetry | null;
  onCompleteStepActivity: (step: IntroMissionStep) => void;
  onSkipGuide: () => void;
  onRestartGuide: () => void;
  onSelectOptionalTarget: (target: GpsTargetSpec | null) => void;
  onQuizOpenChange?: (open: boolean) => void;
}

export const GpsGuideHud: React.FC<GpsGuideHudProps> = ({
  visible,
  isTouchDevice,
  introCompleted,
  guideSkipped,
  activeIntroStep,
  completedStepIds,
  visitedStepIds,
  interactedStepIds,
  optionalTarget,
  telemetry,
  onCompleteStepActivity,
  onSkipGuide,
  onRestartGuide,
  onSelectOptionalTarget,
  onQuizOpenChange,
}) => {
  const [minimized, setMinimized] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [quizStep, setQuizStep] = useState<IntroMissionStep | null>(null);
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [answeredCorrectly, setAnsweredCorrectly] = useState(false);

  useEffect(() => {
    onQuizOpenChange?.(Boolean(quizStep));
  }, [quizStep, onQuizOpenChange]);

  // Suporte a teclado (1/2/3 para responder, ESC ou E para fechar após concluir)
  useEffect(() => {
    if (!quizStep) return;
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)) return;
      if (e.key === 'Escape' || ((e.key === 'e' || e.key === 'E') && answeredCorrectly)) {
        e.preventDefault();
        setQuizStep(null);
        setSelectedOption(null);
        setAnsweredCorrectly(false);
        return;
      }
      if (!answeredCorrectly && (e.key === '1' || e.key === '2' || e.key === '3')) {
        e.preventDefault();
        const idx = Number(e.key) - 1;
        setSelectedOption(idx);
        if (idx === quizStep.correctIndex) {
          setAnsweredCorrectly(true);
          onCompleteStepActivity(quizStep);
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [quizStep, answeredCorrectly, onCompleteStepActivity]);

  // Fecha o quiz caso o jogador saia do modo explorar
  useEffect(() => {
    if (!visible && quizStep) {
      setQuizStep(null);
      setSelectedOption(null);
      setAnsweredCorrectly(false);
    }
  }, [visible, quizStep]);

  if (!visible) return null;

  const isGuidedActive = !introCompleted && !guideSkipped && activeIntroStep !== null;
  const activeTarget: GpsTargetSpec | null = isGuidedActive ? activeIntroStep : optionalTarget;
  const matchesTelemetry = Boolean(activeTarget && telemetry && telemetry.targetId === activeTarget.id);
  const distText = matchesTelemetry && telemetry ? `${telemetry.dist} m` : '—';
  const arrowAngle = matchesTelemetry && telemetry ? telemetry.relAngleDeg : 0;
  const isArrivedNow = Boolean(
    activeTarget &&
      ((matchesTelemetry && telemetry?.arrived) ||
        (isGuidedActive && activeIntroStep && visitedStepIds.includes(activeIntroStep.id)))
  );
  const hasInteracted = Boolean(
    isGuidedActive && activeIntroStep && interactedStepIds.includes(activeIntroStep.id)
  );
  const doneCount = completedStepIds.length;
  const totalCount = INTRO_TOUR_STEPS.length;

  const openQuiz = (step: IntroMissionStep) => {
    setSelectedOption(null);
    setAnsweredCorrectly(false);
    setQuizStep(step);
  };

  const handleChooseOption = (idx: number) => {
    if (!quizStep || answeredCorrectly) return;
    setSelectedOption(idx);
    if (idx === quizStep.correctIndex) {
      setAnsweredCorrectly(true);
      onCompleteStepActivity(quizStep);
    }
  };

  return (
    <>
      <div
        className="pointer-events-auto fixed left-2.5 sm:left-4 top-[62px] sm:top-[72px] z-[26] flex flex-col items-start gap-1.5"
        style={{ maxWidth: isTouchDevice ? 'min(74vw, 272px)' : '310px' }}
      >
        {isGuidedActive && activeIntroStep ? (
          minimized ? (
            <button
              type="button"
              onClick={() => setMinimized(false)}
              className="flex min-h-[40px] items-center gap-2 rounded-xl border border-[#86efac]/45 bg-[#0b1b13]/94 px-3 py-1.5 text-left text-[#f5efe2] shadow-lg transition hover:border-[#86efac]"
              aria-label="Expandir guia de exploração GPS"
            >
              <Navigation2
                className="h-4 w-4 shrink-0 fill-[#4ade80]/30 text-[#4ade80]"
                style={{ transform: `rotate(${arrowAngle}deg)` }}
              />
              <span className="truncate text-xs font-bold">{activeIntroStep.shortLabel}</span>
              <span className="text-[11px] font-semibold tabular-nums text-[#e9c46a]">
                {distText}
              </span>
              <span className="text-[10px] font-semibold tabular-nums text-[#9ec4ad]">
                {doneCount}/{totalCount}
              </span>
              <ChevronDown className="h-3.5 w-3.5 shrink-0 text-[#9ec4ad]" />
            </button>
          ) : (
            <div className="w-full rounded-xl border border-[#86efac]/38 bg-[#0b1b13]/94 p-2.5 sm:p-3 text-[#f5efe2] shadow-xl">
              {/* Linha superior compacta */}
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.14em] text-[#86efac]">
                  <Compass className="h-3.5 w-3.5 shrink-0" />
                  <span>GPS · Parada {activeIntroStep.stepNumber}/{totalCount}</span>
                </div>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={onSkipGuide}
                    className="rounded-md px-1.5 py-0.5 text-[10px] font-semibold text-[#9ec4ad] transition hover:bg-white/10 hover:text-[#f5efe2]"
                    title="Explorar livremente sem o guia inicial"
                  >
                    Livre
                  </button>
                  <button
                    type="button"
                    onClick={() => setMinimized(true)}
                    className="flex h-6 w-6 items-center justify-center rounded-md text-[#9ec4ad] transition hover:bg-white/10 hover:text-[#f5efe2]"
                    aria-label="Minimizar GPS"
                  >
                    <ChevronUp className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              {/* Barra fina de progresso das 4 paradas */}
              <div className="mt-1.5 flex gap-1" aria-hidden="true">
                {INTRO_TOUR_STEPS.map((st) => {
                  const done = completedStepIds.includes(st.id);
                  const current = st.id === activeIntroStep.id;
                  return (
                    <div
                      key={st.id}
                      className={`h-1 flex-1 rounded-full transition-colors ${
                        done
                          ? 'bg-[#4ade80]'
                          : current
                            ? 'bg-[#e9c46a]'
                            : 'bg-white/15'
                      }`}
                    />
                  );
                })}
              </div>

              {/* Destino + seta giratória + distância */}
              <div className="mt-2 flex items-center gap-2.5">
                <div
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#e9c46a]/45 bg-[#142d20]"
                  aria-hidden="true"
                >
                  {isArrivedNow ? (
                    <MapPin className="h-4 w-4 text-[#e9c46a]" />
                  ) : (
                    <Navigation2
                      className="h-4 w-4 fill-[#4ade80]/30 text-[#4ade80]"
                      style={{ transform: `rotate(${arrowAngle}deg)` }}
                    />
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-baseline justify-between gap-2">
                    <p className="truncate text-xs sm:text-[13px] font-extrabold text-[#f5efe2]">
                      {activeIntroStep.label}
                    </p>
                    <span className="shrink-0 text-[11px] font-extrabold tabular-nums text-[#e9c46a]">
                      {isArrivedNow ? 'No local' : distText}
                    </span>
                  </div>
                  <p className="mt-0.5 line-clamp-2 text-[11px] leading-snug text-[#cde2d5]">
                    {isArrivedNow ? activeIntroStep.arriveHint : activeIntroStep.travelHint}
                  </p>
                </div>
              </div>

              {/* Botão de atividade rápida quando o jogador chega ao local */}
              {isArrivedNow && (
                <div className="mt-2.5 flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => openQuiz(activeIntroStep)}
                    className="flex min-h-[38px] flex-1 items-center justify-center gap-1.5 rounded-lg bg-[#4ade80] px-2.5 py-1.5 text-xs font-extrabold text-[#08150e] transition hover:bg-[#86efac] active:scale-[0.98]"
                  >
                    <Sparkles className="h-3.5 w-3.5 shrink-0" />
                    <span>
                      {hasInteracted ? 'Concluir parada' : 'Atividade rápida'} (+{activeIntroStep.activityReward} pts)
                    </span>
                  </button>
                </div>
              )}
            </div>
          )
        ) : (
          /* Modo livre: GPS opcional discreto */
          <div className="relative">
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => setMenuOpen((o) => !o)}
                className="flex min-h-[40px] items-center gap-2 rounded-xl border border-[#86efac]/38 bg-[#0b1b13]/92 px-3 py-1.5 text-left text-[#f5efe2] shadow-lg transition hover:border-[#86efac]"
                aria-expanded={menuOpen}
                aria-label="Abrir destinos do GPS"
              >
                {optionalTarget ? (
                  <Navigation2
                    className="h-4 w-4 shrink-0 fill-[#4ade80]/30 text-[#4ade80]"
                    style={{ transform: `rotate(${arrowAngle}deg)` }}
                  />
                ) : (
                  <Compass className="h-4 w-4 shrink-0 text-[#86efac]" />
                )}
                <span className="max-w-[138px] truncate text-xs font-bold">
                  {optionalTarget ? optionalTarget.shortLabel : 'GPS'}
                </span>
                {optionalTarget && (
                  <span className="text-[11px] font-bold tabular-nums text-[#e9c46a]">
                    {isArrivedNow ? 'Chegou' : distText}
                  </span>
                )}
                {menuOpen ? (
                  <ChevronUp className="h-3.5 w-3.5 shrink-0 text-[#9ec4ad]" />
                ) : (
                  <ChevronDown className="h-3.5 w-3.5 shrink-0 text-[#9ec4ad]" />
                )}
              </button>
              {optionalTarget && (
                <button
                  type="button"
                  onClick={() => onSelectOptionalTarget(null)}
                  className="flex h-[40px] w-[36px] items-center justify-center rounded-xl border border-white/15 bg-[#0b1b13]/92 text-[#cde2d5] shadow-lg transition hover:border-white/35 hover:text-white"
                  title="Desativar guia do GPS"
                  aria-label="Desativar guia do GPS"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            {menuOpen && (
              <div className="mt-1.5 w-[250px] sm:w-[272px] rounded-xl border border-[#86efac]/35 bg-[#0b1b13]/96 p-2 text-[#f5efe2] shadow-2xl">
                <div className="flex items-center justify-between px-2 pb-1.5 pt-0.5 text-[10px] font-bold uppercase tracking-[0.14em] text-[#86efac]">
                  <span>Escolher destino</span>
                  {optionalTarget && (
                    <button
                      type="button"
                      onClick={() => {
                        onSelectOptionalTarget(null);
                        setMenuOpen(false);
                      }}
                      className="font-semibold normal-case tracking-normal text-[#e9c46a] hover:underline"
                    >
                      Desligar
                    </button>
                  )}
                </div>
                <div className="max-h-[230px] overflow-y-auto pr-0.5 space-y-0.5">
                  {GPS_WAYPOINTS.map((wp) => {
                    const selected = optionalTarget?.id === wp.id;
                    return (
                      <button
                        key={wp.id}
                        type="button"
                        onClick={() => {
                          onSelectOptionalTarget(selected ? null : wp);
                          setMenuOpen(false);
                        }}
                        className={`flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-left transition ${
                          selected
                            ? 'bg-[#4ade80]/20 text-[#f5efe2] ring-1 ring-[#4ade80]/55'
                            : 'text-[#d8e8de] hover:bg-white/8'
                        }`}
                      >
                        <div className="min-w-0">
                          <p className="truncate text-xs font-bold">{wp.label}</p>
                          <p className="truncate text-[10px] text-[#94b8a2]">{wp.area}</p>
                        </div>
                        <MapPin
                          className={`h-3.5 w-3.5 shrink-0 ${
                            selected ? 'text-[#4ade80]' : 'text-[#6c8f7b]'
                          }`}
                        />
                      </button>
                    );
                  })}
                </div>
                <div className="mt-1.5 border-t border-white/10 pt-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      setMinimized(false);
                      onRestartGuide();
                    }}
                    className="flex w-full items-center justify-center gap-1.5 rounded-lg px-2 py-1.5 text-[11px] font-semibold text-[#cde2d5] transition hover:bg-white/10 hover:text-white"
                  >
                    <RotateCcw className="h-3 w-3" />
                    <span>
                      {introCompleted ? 'Rever guia inicial (4 paradas)' : 'Retomar guia inicial'}
                    </span>
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Modal rápido e educativo da parada atual do guia */}
      {quizStep && (
        <div
          className="fixed inset-0 z-[72] flex items-center justify-center bg-black/72 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="gps-quiz-title"
          onClick={() => {
            setQuizStep(null);
            setSelectedOption(null);
            setAnsweredCorrectly(false);
          }}
        >
          <div
            className="w-full max-w-md rounded-2xl border border-[#86efac]/40 bg-[#0b1b13] p-5 text-[#f5efe2] shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#e9c46a]">
                  Parada {quizStep.stepNumber} de {totalCount} · {quizStep.area}
                </p>
                <h2 id="gps-quiz-title" className="mt-1 text-lg font-extrabold text-[#f5efe2]">
                  {quizStep.label}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => {
                  setQuizStep(null);
                  setSelectedOption(null);
                  setAnsweredCorrectly(false);
                }}
                className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/15 bg-white/5 text-[#cde2d5] transition hover:bg-white/12 hover:text-white"
                aria-label="Fechar atividade"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <p className="mt-2.5 text-sm leading-relaxed text-[#cde2d5]">{quizStep.purpose}</p>

            <div className="mt-4 border-t border-white/10 pt-3.5">
              <p className="text-sm font-bold text-[#f5efe2]">{quizStep.question}</p>
              <div className="mt-2.5 space-y-2">
                {quizStep.options.map((opt, idx) => {
                  const isPicked = selectedOption === idx;
                  const isCorrect = idx === quizStep.correctIndex;
                  const style = answeredCorrectly
                    ? isCorrect
                      ? 'border-[#4ade80] bg-[#163a27] text-[#f5efe2]'
                      : 'border-white/10 bg-white/4 text-[#8aa996]'
                    : isPicked && !isCorrect
                      ? 'border-amber-400/70 bg-amber-950/50 text-amber-100'
                      : 'border-white/15 bg-[#12281d] text-[#e5f0e9] hover:border-[#86efac]/60 hover:bg-[#183526]';
                  return (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => handleChooseOption(idx)}
                      className={`flex min-h-[44px] w-full items-center gap-2.5 rounded-xl border px-3 py-2.5 text-left text-sm font-semibold transition ${style}`}
                    >
                      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-white/10 text-xs font-extrabold tabular-nums">
                        {idx + 1}
                      </span>
                      <span className="flex-1">{opt}</span>
                    </button>
                  );
                })}
              </div>

              {selectedOption !== null && !answeredCorrectly && (
                <p className="mt-2.5 text-xs font-semibold text-amber-300">
                  Quase lá! Tente outra opção pensando em como cuidamos desse espaço.
                </p>
              )}

              {answeredCorrectly && (
                <div className="mt-3.5 rounded-xl border border-[#4ade80]/50 bg-[#133222] p-3">
                  <div className="flex items-center gap-2 text-xs font-extrabold text-[#4ade80]">
                    <CheckCircle2 className="h-4 w-4 shrink-0" />
                    <span>Parada concluída · +{quizStep.activityReward} pts</span>
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-[#d9ebe0]">
                    {quizStep.explanation}
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setQuizStep(null);
                      setSelectedOption(null);
                      setAnsweredCorrectly(false);
                    }}
                    className="mt-3 flex min-h-[40px] w-full items-center justify-center rounded-lg bg-[#4ade80] px-3 py-2 text-xs font-extrabold text-[#08150e] transition hover:bg-[#86efac]"
                  >
                    {quizStep.stepNumber < totalCount
                      ? 'Seguir para a próxima parada'
                      : 'Explorar o mundo livremente'}
                  </button>
                </div>
              )}
            </div>

            {!isTouchDevice && (
              <p className="mt-3 text-center text-[11px] text-[#84a692]">
                {answeredCorrectly
                  ? 'Pressione E ou ESC para continuar'
                  : 'Use as teclas 1, 2 ou 3 para responder · ESC para fechar'}
              </p>
            )}
          </div>
        </div>
      )}
    </>
  );
};
