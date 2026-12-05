import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { ChevronDown, Crosshair, Keyboard, SlidersHorizontal, X } from 'lucide-react';

interface ControlsGuidePanelProps {
  visible: boolean;
  expanded: boolean;
  pointerLocked: boolean;
  touchpadGlideActive: boolean;
  pointerLockSupported: boolean;
  pointerLockFailed: boolean;
  hideCaptureHint?: boolean;
  onActivateCamera: () => void;
  onToggleGlideFallback: () => void;
  onMinimize: () => void;
  onDismissForever: () => void;
  onOpenExpanded: () => void;
  onOpenCameraSettings: () => void;
}

function KeyCap({
  children,
  wide = false,
}: {
  children: string;
  wide?: boolean;
}) {
  return (
    <kbd
      className={`inline-flex items-center justify-center h-8 rounded-lg font-[var(--font-mono)] text-[11px] font-extrabold text-[#f5efe2] bg-[#142e21] border border-[#86efac]/40 shadow-[0_3px_0_#06100b,inset_0_1px_0_rgba(245,239,226,0.18)] select-none ${
        wide ? 'px-3 min-w-[66px]' : 'w-8'
      }`}
    >
      {children}
    </kbd>
  );
}

function TouchpadIllustration({ reduced }: { reduced: boolean }) {
  return (
    <div
      aria-hidden="true"
      className="relative w-20 h-14 rounded-xl bg-[#0d1f16] border border-[#86efac]/40 shadow-[0_3px_0_#06100b,inset_0_1px_0_rgba(245,239,226,0.16)] flex items-center justify-center overflow-hidden shrink-0"
    >
      {/* Subtle touchpad bottom split line */}
      <div className="absolute bottom-2 inset-x-2 h-[1px] bg-[#d6ccb4]/22" />
      <div className="absolute bottom-0.5 left-1/2 -translate-x-1/2 w-[1px] h-1.5 bg-[#d6ccb4]/22" />

      {/* 4-direction subtle arrows */}
      <svg
        viewBox="0 0 64 40"
        className="w-16 h-10 text-[#86efac]"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M16 18H48" opacity="0.35" strokeDasharray="3 3" />
        <path d="M14 14L10 18L14 22" opacity="0.7" />
        <path d="M50 14L54 18L50 22" opacity="0.7" />
        <path d="M32 7L32 29" opacity="0.28" strokeDasharray="2 3" />
        <path d="M29 9L32 6L35 9" opacity="0.55" />
      </svg>

      {/* Sliding fingertip dot */}
      <motion.span
        className="absolute top-[18px] w-3.5 h-3.5 rounded-full bg-[#4ade80] border-2 border-[#f5efe2] shadow-[0_0_10px_rgba(74,222,128,0.75)]"
        animate={
          reduced
            ? undefined
            : {
                x: [-12, 12, -12],
                y: [0, -3, 0],
              }
        }
        transition={
          reduced
            ? undefined
            : {
                duration: 2.2,
                repeat: Infinity,
                ease: 'easeInOut',
              }
        }
      />
    </div>
  );
}

export function ControlsGuidePanel({
  visible,
  expanded,
  pointerLocked,
  touchpadGlideActive,
  pointerLockSupported,
  pointerLockFailed,
  hideCaptureHint = false,
  onActivateCamera,
  onToggleGlideFallback,
  onMinimize,
  onDismissForever,
  onOpenExpanded,
  onOpenCameraSettings,
}: ControlsGuidePanelProps) {
  const prefersReduced = useReducedMotion() ?? false;

  if (!visible) return null;

  const lockUnavailable = !pointerLockSupported || pointerLockFailed;
  const cameraActive = pointerLocked || touchpadGlideActive;

  return (
    <>
      {/* First-time / On-demand Chromebook Controls Guide Panel */}
      <AnimatePresence>
        {expanded && (
          <motion.div
            key="controls-guide-card"
            role="dialog"
            aria-label="Instruções de controles para Chromebook"
            onPointerDown={(e) => e.stopPropagation()}
            initial={prefersReduced ? { opacity: 0 } : { opacity: 0, y: 18, scale: 0.97 }}
            animate={prefersReduced ? { opacity: 1 } : { opacity: 1, y: 0, scale: 1 }}
            exit={prefersReduced ? { opacity: 0 } : { opacity: 0, y: 12, scale: 0.97 }}
            transition={{ duration: 0.22, ease: 'easeOut' }}
            className="fixed inset-0 z-35 flex items-center justify-center p-3 sm:p-5 bg-[#040c08]/68"
          >
            <div className="w-full max-w-lg max-h-[90dvh] overflow-y-auto bg-[#0b1b13] text-[#f5efe2] border border-[#d6ccb4]/35 rounded-2xl p-5 sm:p-6 shadow-[0_22px_60px_rgba(3,10,6,0.82)] space-y-5">
              {/* Header */}
              <div className="flex items-start justify-between gap-3 pb-3 border-b border-[#d6ccb4]/18">
                <div className="space-y-0.5">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-[#e9c46a]">
                    Teclado e touchpad · 1ª pessoa
                  </p>
                  <h2 className="font-[var(--font-display)] font-extrabold text-xl text-[#f5efe2] tracking-tight">
                    Como controlar o personagem
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={onMinimize}
                  aria-label="Minimizar instruções"
                  className="w-9 h-9 rounded-lg flex items-center justify-center bg-[#122a1e] border border-[#d6ccb4]/28 text-[#f5efe2] hover:border-[#86efac]/60 hover:bg-[#193829] transition-colors cursor-pointer shrink-0"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Primary visual rows: WASD + Touchpad */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="flex items-center gap-3.5 py-2">
                  <div className="flex flex-col items-center gap-1 shrink-0" aria-hidden="true">
                    <KeyCap>W</KeyCap>
                    <div className="flex items-center gap-1">
                      <KeyCap>A</KeyCap>
                      <KeyCap>S</KeyCap>
                      <KeyCap>D</KeyCap>
                    </div>
                  </div>
                  <div className="min-w-0">
                    <div className="font-[var(--font-display)] font-extrabold text-sm text-[#f5efe2] tracking-wide">
                      MOVIMENTAR
                    </div>
                    <p className="text-xs text-[#a7b5ab] leading-snug mt-0.5">
                      Ande pela escola enquanto olha ao redor.
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-3.5 py-2 sm:border-l sm:border-[#d6ccb4]/16 sm:pl-4">
                  <TouchpadIllustration reduced={prefersReduced} />
                  <div className="min-w-0">
                    <div className="font-[var(--font-display)] font-extrabold text-sm text-[#f5efe2] tracking-wide">
                      OLHAR AO REDOR
                    </div>
                    <p className="text-xs text-[#a7b5ab] leading-snug mt-0.5">
                      Deslize o dedo no touchpad sem segurar botões.
                    </p>
                  </div>
                </div>
              </div>

              {/* Action keys grid */}
              <div className="grid grid-cols-2 gap-x-4 gap-y-3 pt-4 border-t border-[#d6ccb4]/16">
                <div className="flex items-center gap-2.5">
                  <KeyCap wide>SHIFT</KeyCap>
                  <span className="text-xs font-extrabold tracking-wide text-[#e6e0d0]">
                    CORRER
                  </span>
                </div>
                <div className="flex items-center gap-2.5">
                  <KeyCap wide>ESPAÇO</KeyCap>
                  <span className="text-xs font-extrabold tracking-wide text-[#e6e0d0]">
                    PULAR
                  </span>
                </div>
                <div className="flex items-center gap-2.5">
                  <KeyCap wide>E</KeyCap>
                  <span className="text-xs font-extrabold tracking-wide text-[#e6e0d0]">
                    INTERAGIR
                  </span>
                </div>
                <div className="flex items-center gap-2.5">
                  <KeyCap wide>ESC</KeyCap>
                  <span className="text-xs font-extrabold tracking-wide text-[#e6e0d0]">
                    MENU
                  </span>
                </div>
              </div>

              <p className="text-[11px] text-[#b7c4ba] leading-relaxed pt-1">
                {lockUnavailable
                  ? 'Seu navegador restringe a trava do ponteiro. Ao ativar, basta deslizar o dedo sobre a tela 3D para girar a câmera livremente.'
                  : 'Ao clicar abaixo ou na tela 3D, a câmera acompanha continuamente o touchpad. Aperte ESC quando quiser liberar o ponteiro e abrir o menu.'}
              </p>

              {/* Footer actions */}
              <div className="flex flex-col gap-2 pt-1">
                <button
                  type="button"
                  onClick={onActivateCamera}
                  className="w-full min-h-[46px] flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl text-sm font-extrabold bg-[#2d6a4f] hover:bg-[#388060] text-[#f5efe2] border border-[#86efac]/55 shadow-[0_6px_22px_rgba(45,106,79,0.42)] active:scale-[0.99] transition-all cursor-pointer"
                >
                  <Crosshair className="w-4 h-4 text-[#86efac]" aria-hidden="true" />
                  <span>
                    {lockUnavailable
                      ? 'Começar com deslize contínuo'
                      : 'Ativar câmera e explorar'}
                  </span>
                </button>

                <div className="flex items-center justify-between gap-2 pt-1">
                  <button
                    type="button"
                    onClick={onOpenCameraSettings}
                    className="inline-flex items-center gap-1.5 px-2.5 py-2 rounded-lg text-xs font-semibold text-[#86efac] hover:text-[#f5efe2] hover:bg-white/6 transition-colors cursor-pointer"
                  >
                    <SlidersHorizontal className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Ajustar sensibilidade</span>
                  </button>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={onMinimize}
                      className="inline-flex items-center gap-1 px-2.5 py-2 rounded-lg text-xs font-semibold text-[#c5d1c8] hover:text-[#f5efe2] hover:bg-white/6 transition-colors cursor-pointer"
                    >
                      <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Minimizar</span>
                    </button>
                    <button
                      type="button"
                      onClick={onDismissForever}
                      className="inline-flex items-center gap-1 px-2.5 py-2 rounded-lg text-xs font-semibold text-[#9aa89e] hover:text-[#f5efe2] hover:bg-white/6 transition-colors cursor-pointer"
                    >
                      <span>Não mostrar</span>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Subtle click-to-capture prompt when camera is not yet captured (unobtrusive bottom-center) */}
      <AnimatePresence>
        {!expanded && !cameraActive && !hideCaptureHint && (
          <motion.div
            key="capture-hint"
            onPointerDown={(e) => e.stopPropagation()}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 8 }}
            transition={{ duration: 0.18 }}
            className="fixed left-1/2 -translate-x-1/2 bottom-[calc(0.95rem+env(safe-area-inset-bottom))] z-20 max-w-[92vw]"
          >
            <div className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[#0b1b13]/92 text-[#f5efe2] border border-[#d6ccb4]/32 shadow-[0_8px_24px_rgba(4,12,8,0.55)]">
              <button
                type="button"
                onClick={onActivateCamera}
                className="flex items-center gap-2 text-xs font-bold text-[#f5efe2] hover:text-[#86efac] transition-colors cursor-pointer whitespace-nowrap"
              >
                <Crosshair className="w-4 h-4 text-[#4ade80] shrink-0" aria-hidden="true" />
                <span>
                  {lockUnavailable
                    ? 'Clique para ativar o deslize contínuo do touchpad'
                    : 'Clique na tela para olhar com o touchpad'}
                </span>
              </button>
              {!lockUnavailable && (
                <button
                  type="button"
                  onClick={onToggleGlideFallback}
                  title="Usar modo alternativo sem travar o ponteiro"
                  className="hidden sm:inline-flex items-center pl-2 ml-0.5 border-l border-[#d6ccb4]/22 text-[11px] font-semibold text-[#86efac] hover:text-[#f5efe2] cursor-pointer whitespace-nowrap"
                >
                  Sem trava
                </button>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Bottom-left compact camera status + Controls reopen button */}
      {!expanded && (
        <div
          onPointerDown={(e) => e.stopPropagation()}
          className="fixed left-3.5 bottom-[calc(0.95rem+env(safe-area-inset-bottom))] z-20 flex items-center gap-1.5"
        >
          {pointerLocked ? (
            <div className="pointer-events-none flex items-center gap-2 px-3 py-1.5 rounded-lg bg-[#0b1b13]/84 text-[#e6e0d0] border border-[#d6ccb4]/24 text-[11px] font-medium">
              <span className="w-1.5 h-1.5 rounded-full bg-[#4ade80]" aria-hidden="true" />
              <span>Touchpad ativo</span>
              <span className="text-[#d6ccb4]/35" aria-hidden="true">
                ·
              </span>
              <span className="font-[var(--font-mono)] text-[10px] font-bold text-[#86efac]">
                ESC
              </span>
              <span className="text-[#b7c4ba]">menu</span>
            </div>
          ) : touchpadGlideActive ? (
            <button
              type="button"
              onClick={onToggleGlideFallback}
              title="Pausar deslize livre (ou pressione ESC)"
              className="flex items-center gap-2 px-3 py-1.5 min-h-[36px] rounded-lg bg-[#0b1b13]/90 text-[#e6e0d0] border border-[#4ade80]/50 hover:border-[#86efac] text-[11px] font-semibold cursor-pointer transition-colors"
            >
              <span className="w-1.5 h-1.5 rounded-full bg-[#4ade80]" aria-hidden="true" />
              <span>Deslize livre</span>
              <span className="text-[#d6ccb4]/35" aria-hidden="true">
                ·
              </span>
              <span className="font-[var(--font-mono)] text-[10px] font-bold text-[#86efac]">
                ESC
              </span>
              <span className="text-[#b7c4ba]">soltar</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={onOpenExpanded}
              aria-label="Abrir instruções de controles"
              className="flex items-center gap-1.5 px-3 py-2 min-h-[38px] rounded-lg bg-[#0b1b13]/92 text-[#f5efe2] border border-[#d6ccb4]/30 hover:border-[#86efac]/60 hover:bg-[#11281d] text-xs font-bold shadow-[0_4px_14px_rgba(4,12,8,0.45)] transition-colors cursor-pointer"
            >
              <Keyboard className="w-3.5 h-3.5 text-[#86efac]" aria-hidden="true" />
              <span>Controles</span>
            </button>
          )}
        </div>
      )}
    </>
  );
}
