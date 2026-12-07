import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { ArrowRight, MonitorPlay, Settings, SkipForward, X } from 'lucide-react';
import { AppPhase, QualityMode } from '../scene/data';
import { CameraSettings } from '../scene/cameraSettings';
import { AudioSettings } from '../scene/soundEngine';
import { SettingsCategoriesPanel } from './SettingsCategoriesPanel';

interface StartOverlayProps {
  phase: AppPhase;
  hiddenByIntro?: boolean;
  joinModalOpen: boolean;
  settingsOpen: boolean;
  curtainDark: boolean;
  tourCaption: string;
  tourIndex: number;
  tourTotal: number;
  qualityMode: QualityMode;
  effectiveQuality: 'leve' | 'alto';
  shadowsEnabled: boolean;
  cameraSettings: CameraSettings;
  pointerLockSupported: boolean;
  pointerLockFailed: boolean;
  dark: boolean;
  audioSettings: AudioSettings;
  isMobileTouch: boolean;
  isLandscape: boolean;
  isAdmin?: boolean;
  onPressPlay: () => void;
  onOpenParentsShowcase?: () => void;
  onReplayIntro?: () => void;
  onOpenSettings: () => void;
  onCloseSettings: () => void;
  onSkipTour: () => void;
  onChangeQualityMode: (mode: QualityMode) => void;
  onToggleShadows: (enabled: boolean) => void;
  onChangeCameraSettings: (patch: Partial<CameraSettings>) => void;
  onResetCameraSettings: () => void;
  onToggleDark: () => void;
  onChangeAudioSettings: (patch: Partial<AudioSettings>) => void;
  onTestSfx?: () => void;
  onFullscreen: () => void;
  onRotateScreen: () => void;
}

/**
 * Clean, botanical Start Screen for CULTIVANDO O FUTURO.
 * Displays strictly:
 * 1) Animated centered title ("CULTIVANDO O FUTURO")
 * 2) School subtitle (CEPI Polivalente Antônio Carlos Paniago — Mineiros — Goiás)
 * 3) Highlighted centered "ENTRAR NO JOGO" button with gentle highlight animation
 * 4) Compact top-right gear icon opening the categorized Settings modal
 * 5) Discreet bottom-right class credit ("1º A AGRO • 1º B AGRO")
 * No 3D avatar preview or extra clutter on the start screen.
 */
export function StartOverlay({
  phase,
  hiddenByIntro = false,
  joinModalOpen,
  settingsOpen,
  curtainDark,
  tourCaption,
  tourIndex,
  tourTotal,
  qualityMode,
  effectiveQuality,
  shadowsEnabled,
  cameraSettings,
  pointerLockSupported,
  pointerLockFailed,
  dark,
  audioSettings,
  isMobileTouch,
  isLandscape,
  isAdmin = false,
  onPressPlay,
  onOpenParentsShowcase,
  onReplayIntro,
  onOpenSettings,
  onCloseSettings,
  onSkipTour,
  onChangeQualityMode,
  onToggleShadows,
  onChangeCameraSettings,
  onResetCameraSettings,
  onToggleDark,
  onChangeAudioSettings,
  onTestSfx,
  onFullscreen,
  onRotateScreen,
}: StartOverlayProps) {
  const prefersReduced = useReducedMotion() ?? false;
  const showStartScreen = !hiddenByIntro && phase === 'start' && !joinModalOpen && !settingsOpen;

  return (
    <>
      {/* Smooth fade transition curtain */}
      <div
        aria-hidden="true"
        className={`fixed inset-0 z-[70] bg-[#06100b] pointer-events-none transition-opacity duration-500 ${
          curtainDark ? 'opacity-100' : 'opacity-0'
        }`}
      />

      {/* Clean Botanical Start Screen over live 3D world (zero backdrop-blur!) */}
      <AnimatePresence>
        {showStartScreen && (
          <motion.div
            key="start-screen"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: prefersReduced ? 0.15 : 0.45, ease: 'easeOut' }}
            className="fixed inset-0 z-30 flex flex-col items-center justify-center p-6 sm:p-10 text-center"
            style={{
              background:
                'radial-gradient(circle at 50% 46%, rgba(9, 24, 16, 0.34) 0%, rgba(7, 19, 13, 0.68) 64%, rgba(4, 12, 8, 0.86) 100%)',
            }}
          >
            {/* Top-right compact gear icon (+ discreet admin-only showcase trigger) */}
            <div className="fixed top-4 right-4 sm:top-6 sm:right-6 flex items-center gap-2">
              {isAdmin && onOpenParentsShowcase && (
                <motion.button
                  type="button"
                  onClick={onOpenParentsShowcase}
                  aria-label="Abrir apresentação para pais (Admin)"
                  title="Telão de Apresentação para Pais (somente administrador)"
                  initial={prefersReduced ? false : { opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ duration: 0.4, delay: 0.12 }}
                  whileHover={prefersReduced ? undefined : { scale: 1.04 }}
                  whileTap={prefersReduced ? undefined : { scale: 0.95 }}
                  className="h-11 px-3.5 rounded-full bg-[#241e0d]/95 border border-[#e9c46a]/65 text-[#f5efe2] hover:border-[#e9c46a] hover:bg-[#312811] shadow-[0_8px_24px_rgba(0,0,0,0.42)] inline-flex items-center gap-2 text-xs font-extrabold tracking-wide cursor-pointer transition-colors whitespace-nowrap"
                >
                  <MonitorPlay className="w-4 h-4 text-[#e9c46a]" aria-hidden="true" />
                  <span>Telão Pais</span>
                </motion.button>
              )}

              <motion.button
                type="button"
                onClick={onOpenSettings}
                aria-label="Abrir configurações"
                title="Configurações"
                initial={prefersReduced ? false : { opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.4, delay: 0.15 }}
                whileHover={prefersReduced ? undefined : { scale: 1.07, rotate: 28 }}
                whileTap={prefersReduced ? undefined : { scale: 0.94 }}
                className="w-11 h-11 rounded-full bg-[#0d2017]/90 border border-[#d6ccb4]/38 text-[#f5efe2] hover:border-[#86efac]/70 hover:text-[#86efac] shadow-[0_8px_24px_rgba(0,0,0,0.42)] flex items-center justify-center transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#4ade80]"
              >
                <Settings className="w-5 h-5" aria-hidden="true" />
              </motion.button>
            </div>

            {/* Centered Hero Stack: Title + School Subtitle + Primary CTA */}
            <div className="max-w-3xl w-full flex flex-col items-center">
              <motion.h1
                initial={prefersReduced ? false : { opacity: 0, y: 20, scale: 0.98 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
                className="font-[var(--font-display)] font-extrabold tracking-[0.04em] uppercase text-[#f5efe2] text-4xl sm:text-6xl md:text-7xl leading-[1.02] drop-shadow-[0_6px_26px_rgba(0,0,0,0.68)]"
              >
                <span className="block">CULTIVANDO</span>
                <span className="block text-[#86efac]">O FUTURO</span>
              </motion.h1>

              {/* Subtle golden-sage editorial hairline divider */}
              <motion.div
                aria-hidden="true"
                initial={prefersReduced ? false : { scaleX: 0, opacity: 0 }}
                animate={{ scaleX: 1, opacity: 1 }}
                transition={{ duration: 0.55, delay: 0.18, ease: 'easeOut' }}
                className="w-24 sm:w-32 h-[2px] my-5 rounded-full bg-gradient-to-r from-transparent via-[#e9c46a] to-transparent"
              />

              {/* School Institutional Subtitle */}
              <motion.div
                initial={prefersReduced ? false : { opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.55, delay: 0.24, ease: 'easeOut' }}
                className="space-y-1 text-[#f2ecde] drop-shadow-[0_2px_10px_rgba(0,0,0,0.75)]"
              >
                <p className="text-[11px] sm:text-xs md:text-sm font-bold tracking-[0.2em] uppercase text-[#d9e5dc]">
                  CENTRO DE ENSINO EM PERÍODO INTEGRAL
                </p>
                <p className="text-sm sm:text-base md:text-lg font-extrabold tracking-[0.06em] uppercase text-[#f5efe2]">
                  POLIVALENTE ANTÔNIO CARLOS PANIAGO
                </p>
                <p className="text-xs sm:text-sm font-medium tracking-[0.12em] text-[#e9c46a]">
                  Mineiros — Goiás
                </p>
              </motion.div>

              {/* Prominent Primary Button: ENTRAR NO JOGO */}
              <motion.div
                initial={prefersReduced ? false : { opacity: 0, y: 16, scale: 0.96 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                transition={{ duration: 0.55, delay: 0.36, ease: [0.22, 1, 0.36, 1] }}
                className="mt-9 sm:mt-11"
              >
                <motion.button
                  type="button"
                  onClick={onPressPlay}
                  animate={
                    prefersReduced
                      ? undefined
                      : {
                          boxShadow: [
                            '0 14px 36px rgba(0,0,0,0.48), 0 0 0 0 rgba(134,239,172,0.34)',
                            '0 18px 44px rgba(0,0,0,0.52), 0 0 0 10px rgba(134,239,172,0)',
                            '0 14px 36px rgba(0,0,0,0.48), 0 0 0 0 rgba(134,239,172,0)',
                          ],
                        }
                  }
                  transition={
                    prefersReduced
                      ? undefined
                      : { duration: 2.8, repeat: Infinity, ease: 'easeInOut' }
                  }
                  whileHover={prefersReduced ? undefined : { scale: 1.035, y: -2 }}
                  whileTap={prefersReduced ? undefined : { scale: 0.97, y: 0 }}
                  className="group relative inline-flex items-center justify-center gap-3 px-9 sm:px-12 py-4 sm:py-4.5 rounded-2xl bg-gradient-to-b from-[#3b8c58] to-[#235737] hover:from-[#449d64] hover:to-[#296340] text-[#f8f5ec] border border-[#bbf7d0]/55 font-[var(--font-display)] font-extrabold text-base sm:text-lg tracking-[0.09em] uppercase cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#86efac]"
                >
                  <span>ENTRAR NO JOGO</span>
                  <ArrowRight
                    className="w-5 h-5 text-[#e9c46a] transition-transform duration-200 group-hover:translate-x-1"
                    aria-hidden="true"
                  />
                </motion.button>
              </motion.div>
            </div>

            {/* Bottom-right discreet class credit */}
            <motion.div
              initial={prefersReduced ? false : { opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.5, delay: 0.45 }}
              className="fixed bottom-4 right-4 sm:bottom-6 sm:right-6 text-[11px] sm:text-xs font-bold tracking-[0.16em] uppercase text-[#e6e0d0]/85 drop-shadow-[0_2px_8px_rgba(0,0,0,0.75)] select-none"
            >
              1º A AGRO • 1º B AGRO
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Pre-game Categorized Settings Modal (opened via top-right gear icon) */}
      <AnimatePresence>
        {!hiddenByIntro && phase === 'start' && settingsOpen && (
          <motion.div
            key="start-settings-modal"
            role="dialog"
            aria-modal="true"
            aria-label="Configurações"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 z-50 bg-[#040c08]/78 flex items-center justify-center p-4"
            onClick={onCloseSettings}
          >
            <motion.div
              initial={prefersReduced ? false : { opacity: 0, scale: 0.96, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={prefersReduced ? undefined : { opacity: 0, scale: 0.97, y: 6 }}
              transition={{ duration: 0.22, ease: 'easeOut' }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md max-h-[88dvh] overflow-y-auto rounded-2xl bg-[#0b1b13] border border-[#d6ccb4]/32 text-[#f5efe2] shadow-[0_24px_60px_rgba(0,0,0,0.65)] p-5 space-y-4"
            >
              <div className="flex items-center justify-between gap-2 pb-3 border-b border-[#d6ccb4]/18">
                <div className="flex items-center gap-2">
                  <Settings className="w-4.5 h-4.5 text-[#86efac]" aria-hidden="true" />
                  <h2 className="font-[var(--font-display)] font-bold text-base tracking-wide">
                    Configurações
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={onCloseSettings}
                  aria-label="Fechar configurações"
                  className="w-8 h-8 rounded-lg flex items-center justify-center text-[#b7c4ba] hover:text-[#f5efe2] hover:bg-white/10 transition-colors cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <SettingsCategoriesPanel
                audioSettings={audioSettings}
                onChangeAudioSettings={onChangeAudioSettings}
                onTestSfx={onTestSfx}
                cameraSettings={cameraSettings}
                isMobileTouch={isMobileTouch}
                pointerLockSupported={pointerLockSupported}
                pointerLockFailed={pointerLockFailed}
                onChangeCameraSettings={onChangeCameraSettings}
                onResetCameraSettings={onResetCameraSettings}
                qualityMode={qualityMode}
                effectiveQuality={effectiveQuality}
                shadowsEnabled={shadowsEnabled}
                onChangeQualityMode={onChangeQualityMode}
                onToggleShadows={onToggleShadows}
                dark={dark}
                onToggleDark={onToggleDark}
                isLandscape={isLandscape}
                onRotateScreen={onRotateScreen}
                onFullscreen={onFullscreen}
                onReplayIntro={onReplayIntro}
              />

              <button
                type="button"
                onClick={onCloseSettings}
                className="w-full py-2.5 rounded-xl bg-[#2d6a4f] hover:bg-[#357a5b] text-[#f5efe2] border border-[#86efac]/40 font-bold text-xs tracking-wide transition-colors cursor-pointer"
              >
                Concluir
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Cinematic Tour Caption Bar */}
      {!hiddenByIntro && phase === 'tour' && (
        <div className="fixed inset-x-0 bottom-6 z-40 flex flex-col items-center px-4 pointer-events-none">
          <div className="pointer-events-auto max-w-xl w-full rounded-2xl bg-[#0b1c14]/94 border border-[#d6ccb4]/32 text-[#f5efe2] px-5 py-3.5 shadow-2xl flex items-center justify-between gap-4">
            <div className="min-w-0">
              <div className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#e9c46a]">
                Tour guiado · {Math.min(tourIndex + 1, Math.max(1, tourTotal))}/{Math.max(1, tourTotal)}
              </div>
              <p className="text-sm font-semibold text-[#f5efe2] mt-0.5 leading-snug">
                {tourCaption || 'Conhecendo os espaços do Cultivando o Futuro...'}
              </p>
            </div>
            <button
              type="button"
              onClick={onSkipTour}
              className="shrink-0 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#2d6a4f] hover:bg-[#357a5b] text-[#f5efe2] border border-[#86efac]/45 text-xs font-bold cursor-pointer"
            >
              <SkipForward className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Pular</span>
            </button>
          </div>
        </div>
      )}

      {/* Gate Entry Cutscene Notice */}
      {!hiddenByIntro && phase === 'gate' && (
        <div className="fixed inset-x-0 bottom-7 z-40 flex justify-center px-4 pointer-events-none">
          <div className="rounded-xl bg-[#0b1c14]/90 border border-[#d6ccb4]/30 text-[#f5efe2] px-5 py-2.5 text-xs sm:text-sm font-semibold tracking-wide shadow-xl">
            Entrando na escola...
          </div>
        </div>
      )}
    </>
  );
}
