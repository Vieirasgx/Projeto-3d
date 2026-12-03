import {
  Cpu,
  LogIn,
  LogOut,
  Moon,
  Music,
  Play,
  RotateCw,
  SkipForward,
  SlidersHorizontal,
  Sun,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import {
  AppPhase,
  QualityMode,
  SOUNDTRACKS,
  SoundTrackId,
} from '../scene/data';

interface StartOverlayProps {
  phase: AppPhase;
  joinModalOpen: boolean;
  settingsOpen: boolean;
  curtainDark: boolean;
  roomId: string;
  tourCaption: string;
  tourIndex: number;
  tourTotal: number;
  qualityMode: QualityMode;
  effectiveQuality: 'leve' | 'alto';
  dark: boolean;
  soundTrack: SoundTrackId;
  soundMuted: boolean;
  isMobileTouch: boolean;
  isLandscape: boolean;
  cloudUserEmail?: string | null;
  onPressPlay: () => void;
  onOpenSettings: () => void;
  onCloseSettings: () => void;
  onSkipTour: () => void;
  onChangeQualityMode: (mode: QualityMode) => void;
  onToggleDark: () => void;
  onSelectSoundTrack: (track: SoundTrackId) => void;
  onToggleSoundMute: () => void;
  onRotateScreen: () => void;
  onSignInGoogle?: () => void;
  onSignOutGoogle?: () => void;
}

export function StartOverlay({
  phase,
  joinModalOpen,
  settingsOpen,
  curtainDark,
  roomId,
  tourCaption,
  tourIndex,
  tourTotal,
  qualityMode,
  effectiveQuality,
  dark,
  soundTrack,
  soundMuted,
  isMobileTouch,
  isLandscape,
  cloudUserEmail,
  onPressPlay,
  onOpenSettings,
  onCloseSettings,
  onSkipTour,
  onChangeQualityMode,
  onToggleDark,
  onSelectSoundTrack,
  onToggleSoundMute,
  onRotateScreen,
  onSignInGoogle,
  onSignOutGoogle,
}: StartOverlayProps) {
  return (
    <>
      {/* Screen fade curtain for smooth Play -> Tour transition */}
      <div
        aria-hidden="true"
        className={`fixed inset-0 z-45 bg-[#0b1209] pointer-events-none transition-opacity duration-500 ${
          curtainDark ? 'opacity-100' : 'opacity-0'
        }`}
      />

      {/* Clean Initial Start Screen floating over orbiting 3D school */}
      {phase === 'start' && !joinModalOpen && !settingsOpen && (
        <div className="fixed inset-0 z-30 flex flex-col items-center justify-center p-4 pointer-events-none">
          <div className="pointer-events-auto w-full max-w-sm bg-[#fafcf6]/95 dark:bg-[#141d12]/95 text-[#1f2e18] dark:text-[#e6eedb] border border-[#3f7a2a]/30 dark:border-[#8fce6a]/30 rounded-3xl p-6 sm:p-7 shadow-2xl text-center space-y-5">
            <div className="space-y-1.5">
              <p className="text-[11px] font-bold uppercase tracking-widest text-[#3f7a2a] dark:text-[#8fce6a]">
                Maquete Interativa · Sala {roomId}
              </p>
              <h1 className="font-[var(--font-display)] font-extrabold text-2xl sm:text-3xl tracking-tight">
                Horta Escolar 3D
              </h1>
              <p className="text-xs sm:text-sm opacity-75">
                Explore a escola, cuide da horta e dispute o pódio da turma.
              </p>
            </div>

            <div className="space-y-2.5">
              <button
                type="button"
                onClick={onPressPlay}
                className="w-full min-h-[52px] flex items-center justify-center gap-2.5 rounded-2xl text-base font-extrabold bg-[#3f7a2a] text-white dark:bg-[#8fce6a] dark:text-[#12200e] shadow-lg hover:opacity-95 active:scale-[0.98] transition-transform cursor-pointer"
              >
                <Play className="w-5 h-5 fill-current" aria-hidden="true" />
                <span>PLAY</span>
              </button>

              <button
                type="button"
                onClick={onOpenSettings}
                className="w-full min-h-[44px] flex items-center justify-center gap-2 rounded-xl text-xs sm:text-sm font-semibold border border-[#3f7a2a]/30 dark:border-[#8fce6a]/30 hover:bg-[#e6eedb] dark:hover:bg-[#23321f] transition-colors cursor-pointer"
              >
                <SlidersHorizontal className="w-4 h-4" aria-hidden="true" />
                <span>Configurações</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Pre-game Settings Modal */}
      {settingsOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Configurações iniciais"
          className="fixed inset-0 z-50 bg-black/55 flex items-center justify-center p-3 sm:p-4"
        >
          <div className="w-full max-w-md max-h-[90dvh] overflow-y-auto bg-[#fafcf6] dark:bg-[#182215] text-[#1f2e18] dark:text-[#e6eedb] border border-[#3f7a2a]/35 dark:border-[#8fce6a]/35 rounded-2xl p-5 shadow-2xl space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-[var(--font-display)] font-bold text-lg">
                Configurações
              </h2>
              <button
                type="button"
                onClick={onCloseSettings}
                aria-label="Fechar configurações"
                className="w-9 h-9 rounded-lg flex items-center justify-center hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Chromebook Quality */}
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold flex items-center gap-1.5">
                  <Cpu className="w-3.5 h-3.5 text-[#3f7a2a] dark:text-[#8fce6a]" />
                  Gráficos e desempenho
                </span>
                <span className="opacity-75">
                  Ativo: {effectiveQuality === 'leve' ? 'Leve' : 'Bonito'}
                </span>
              </div>
              <div className="grid grid-cols-3 gap-1.5 p-1 rounded-xl bg-[#e6eedb] dark:bg-[#23321f] text-xs font-semibold">
                {([
                  { id: 'auto', label: 'Auto' },
                  { id: 'leve', label: 'Leve' },
                  { id: 'alto', label: 'Bonito' },
                ] as { id: QualityMode; label: string }[]).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => onChangeQualityMode(opt.id)}
                    className={`py-2 rounded-lg transition-colors cursor-pointer ${
                      qualityMode === opt.id
                        ? 'bg-[#3f7a2a] text-white dark:bg-[#8fce6a] dark:text-[#12200e]'
                        : 'hover:bg-black/5 dark:hover:bg-white/5'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Sound */}
            <div className="space-y-2 pt-3 border-t border-[#3f7a2a]/15 dark:border-[#8fce6a]/20">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold flex items-center gap-1.5">
                  <Music className="w-3.5 h-3.5 text-[#3f7a2a] dark:text-[#8fce6a]" />
                  Música e sons
                </span>
                <button
                  type="button"
                  onClick={onToggleSoundMute}
                  className="flex items-center gap-1 font-semibold text-[#3f7a2a] dark:text-[#8fce6a] cursor-pointer"
                >
                  {soundMuted ? (
                    <>
                      <VolumeX className="w-3.5 h-3.5" />
                      <span>Silenciado</span>
                    </>
                  ) : (
                    <>
                      <Volume2 className="w-3.5 h-3.5" />
                      <span>Ligado</span>
                    </>
                  )}
                </button>
              </div>
              <div className="grid grid-cols-3 gap-1.5">
                {SOUNDTRACKS.map((tr) => {
                  const active = soundTrack === tr.id && !soundMuted;
                  return (
                    <button
                      key={tr.id}
                      type="button"
                      onClick={() => onSelectSoundTrack(tr.id)}
                      className={`px-2.5 py-2 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
                        active
                          ? 'bg-[#3f7a2a] text-white border-[#3f7a2a] dark:bg-[#8fce6a] dark:text-[#12200e]'
                          : 'border-[#3f7a2a]/25 dark:border-[#8fce6a]/25 hover:bg-[#e6eedb] dark:hover:bg-[#23321f]'
                      }`}
                    >
                      {tr.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Theme + Rotate */}
            <div className="flex flex-wrap gap-2 pt-3 border-t border-[#3f7a2a]/15 dark:border-[#8fce6a]/20">
              <button
                type="button"
                onClick={onToggleDark}
                className="flex-1 min-h-[42px] flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold border border-[#3f7a2a]/25 dark:border-[#8fce6a]/30 hover:bg-[#e6eedb] dark:hover:bg-[#23321f] cursor-pointer"
              >
                {dark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
                <span>Tema: {dark ? 'Escuro' : 'Claro'}</span>
              </button>

              {isMobileTouch && (
                <button
                  type="button"
                  onClick={onRotateScreen}
                  className="flex-1 min-h-[42px] flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold border border-[#3f7a2a]/25 dark:border-[#8fce6a]/30 hover:bg-[#e6eedb] dark:hover:bg-[#23321f] cursor-pointer"
                >
                  <RotateCw className="w-4 h-4" />
                  <span>{isLandscape ? 'Tela em pé' : 'Virar tela'}</span>
                </button>
              )}
            </div>

            {/* Firebase Google Account */}
            {(onSignInGoogle || onSignOutGoogle) && (
              <div className="pt-3 border-t border-[#3f7a2a]/15 dark:border-[#8fce6a]/20 flex items-center justify-between gap-2 text-xs">
                {cloudUserEmail ? (
                  <>
                    <span className="truncate opacity-80">
                      Nuvem: <strong>{cloudUserEmail}</strong>
                    </span>
                    {onSignOutGoogle && (
                      <button
                        type="button"
                        onClick={onSignOutGoogle}
                        className="shrink-0 flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#3f7a2a]/25 dark:border-[#8fce6a]/30 hover:bg-black/5 dark:hover:bg-white/10 font-semibold cursor-pointer"
                      >
                        <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Sair</span>
                      </button>
                    )}
                  </>
                ) : (
                  onSignInGoogle && (
                    <button
                      type="button"
                      onClick={onSignInGoogle}
                      className="w-full min-h-[40px] flex items-center justify-center gap-2 px-3 py-2 rounded-xl text-xs font-semibold border border-[#3f7a2a]/30 dark:border-[#8fce6a]/30 hover:bg-[#e6eedb] dark:hover:bg-[#23321f] cursor-pointer"
                    >
                      <LogIn className="w-4 h-4 text-[#3f7a2a] dark:text-[#8fce6a]" aria-hidden="true" />
                      <span>Entrar com Google (salvar mapa e pontos)</span>
                    </button>
                  )
                )}
              </div>
            )}

            <button
              type="button"
              onClick={onCloseSettings}
              className="w-full min-h-[44px] rounded-xl text-sm font-bold bg-[#3f7a2a] text-white dark:bg-[#8fce6a] dark:text-[#12200e] cursor-pointer"
            >
              Pronto
            </button>
          </div>
        </div>
      )}

      {/* Minimal Cinematic Tour Caption + Skip Button */}
      {phase === 'tour' && (
        <div className="fixed bottom-[calc(1rem+env(safe-area-inset-bottom))] inset-x-3 sm:inset-x-6 z-30 flex items-center justify-center pointer-events-none">
          <div className="pointer-events-auto flex items-center justify-between gap-3 w-full max-w-2xl bg-[#141d12]/92 text-[#f2f7ec] border border-white/15 rounded-2xl px-4 py-3 shadow-2xl">
            <div className="min-w-0 flex-1">
              <span className="font-[var(--font-mono)] text-[11px] text-[#8fce6a] font-bold mr-2 tabular-nums">
                {tourIndex + 1}/{tourTotal}
              </span>
              <span className="text-xs sm:text-sm font-semibold">{tourCaption}</span>
            </div>

            <button
              type="button"
              onClick={onSkipTour}
              className="shrink-0 min-h-[40px] flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-[#8fce6a] text-[#12200e] hover:opacity-95 active:scale-95 transition-transform cursor-pointer"
            >
              <span>Pular</span>
              <SkipForward className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>
      )}
    </>
  );
}
