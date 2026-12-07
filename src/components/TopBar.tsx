import { useEffect, useState } from 'react';
import { Crown, LogOut, Menu, Volume2, VolumeX, X } from 'lucide-react';
import { EngineHudState } from '../scene/HortaEngine';

interface TopBarProps {
  hud: EngineHudState;
  areaBanner: string | null;
  unreadChat: number;
  activitiesOpen: boolean;
  radioMuted: boolean;
  radioPlaying: boolean;
  radioTrackLabel: string | null;
  radioNeedsInteraction: boolean;
  onToggleRadioMute: () => void;
  onToggleActivities: () => void;
  onOpenAdmin: () => void;
  onEndSession: () => void;
}

export function TopBar({
  hud,
  areaBanner,
  unreadChat,
  activitiesOpen,
  radioMuted,
  radioPlaying,
  radioTrackLabel,
  radioNeedsInteraction,
  onToggleRadioMute,
  onToggleActivities,
  onOpenAdmin,
  onEndSession,
}: TopBarProps) {
  const [confirmEnd, setConfirmEnd] = useState(false);

  useEffect(() => {
    if (activitiesOpen) setConfirmEnd(false);
  }, [activitiesOpen]);

  useEffect(() => {
    if (!confirmEnd) return;
    const timer = window.setTimeout(() => setConfirmEnd(false), 6500);
    return () => clearTimeout(timer);
  }, [confirmEnd]);

  if (hud.phase !== 'play') return null;

  const radioTooltip = radioMuted
    ? 'Ativar áudio da rádio CULTIVANDO FM (só para você)'
    : radioNeedsInteraction
      ? 'Clique para liberar o áudio da rádio no navegador'
      : radioPlaying && radioTrackLabel
        ? `Silenciar rádio (só para você) · No ar: ${radioTrackLabel}`
        : 'Silenciar rádio CULTIVANDO FM (só para você)';

  return (
    <>
      {/* Ephemeral 1-line unboxed zone header (fades out after ~2s) */}
      {areaBanner && (
        <div className="fixed top-[calc(3.8rem+env(safe-area-inset-top))] sm:top-[max(0.95rem,env(safe-area-inset-top))] left-1/2 -translate-x-1/2 z-15 pointer-events-none text-center px-4">
          <p className="font-[var(--font-display)] font-bold text-sm sm:text-base text-[#f5efe2] drop-shadow-[0_2px_8px_rgba(7,18,12,0.92)] tracking-tight whitespace-nowrap">
            {areaBanner}
          </p>
        </div>
      )}

      {/* Minimal top-right botanical HUD controls */}
      <div
        onPointerDown={(e) => e.stopPropagation()}
        className="fixed top-[max(0.65rem,env(safe-area-inset-top))] right-[max(0.75rem,env(safe-area-inset-right))] z-25 flex flex-col items-end gap-2 pointer-events-auto"
      >
        <div className="flex items-center gap-2">
          {/* Individual listener radio mute button ONLY (no skip/pause/track controls for players) */}
          <button
            type="button"
            onClick={() => {
              setConfirmEnd(false);
              onToggleRadioMute();
            }}
            aria-label={radioMuted ? 'Ativar áudio da rádio' : 'Silenciar rádio'}
            aria-pressed={radioMuted}
            title={radioTooltip}
            className={`relative min-h-[42px] min-w-[42px] px-2.5 rounded-xl flex items-center justify-center border shadow-[0_4px_16px_rgba(6,16,11,0.45)] active:scale-95 transition-all cursor-pointer ${
              radioMuted
                ? 'bg-[#0b1b13]/85 text-[#fca5a5] border-[#fca5a5]/45 hover:border-[#fca5a5]/75'
                : radioPlaying
                  ? 'bg-[#0b1b13]/92 text-[#86efac] border-[#86efac]/55 hover:border-[#86efac]/85 hover:bg-[#11281d]'
                  : 'bg-[#0b1b13]/92 text-[#f5efe2] border-[#d6ccb4]/30 hover:border-[#86efac]/60 hover:bg-[#11281d]'
            }`}
          >
            {radioMuted ? (
              <VolumeX className="w-[18px] h-[18px]" aria-hidden="true" />
            ) : (
              <Volume2 className="w-[18px] h-[18px]" aria-hidden="true" />
            )}
          </button>

          {hud.isAdmin && (
            <button
              type="button"
              onClick={() => {
                setConfirmEnd(false);
                onOpenAdmin();
              }}
              aria-label="Abrir Painel Administrador"
              className="min-h-[42px] px-3.5 rounded-xl flex items-center gap-1.5 bg-[#e9c46a] text-[#102117] border border-[#f5efe2]/75 shadow-[0_4px_16px_rgba(6,16,11,0.45)] text-xs font-extrabold hover:bg-[#f1d17f] active:scale-95 transition-all cursor-pointer whitespace-nowrap"
            >
              <Crown className="w-4 h-4" aria-hidden="true" />
              <span className="hidden sm:inline">Admin</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => setConfirmEnd((v) => !v)}
            aria-label="Terminar sessão"
            aria-expanded={confirmEnd}
            title="Terminar sessão e voltar à tela inicial"
            className={`min-h-[42px] px-3 rounded-xl flex items-center gap-1.5 border shadow-[0_4px_16px_rgba(6,16,11,0.45)] active:scale-95 transition-all cursor-pointer whitespace-nowrap text-xs font-bold ${
              confirmEnd
                ? 'bg-[#7f1d1d] text-[#fef2f2] border-[#fca5a5]/70'
                : 'bg-[#0b1b13]/92 text-[#f5efe2] border-[#d6ccb4]/30 hover:border-[#fca5a5]/60 hover:text-[#fecaca]'
            }`}
          >
            <LogOut className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span className="hidden sm:inline">Terminar</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setConfirmEnd(false);
              onToggleActivities();
            }}
            aria-label={activitiesOpen ? 'Fechar menu' : 'Abrir menu'}
            aria-expanded={activitiesOpen}
            className={`relative min-h-[42px] min-w-[42px] px-3 rounded-xl flex items-center justify-center gap-1.5 border shadow-[0_4px_16px_rgba(6,16,11,0.45)] active:scale-95 transition-all cursor-pointer ${
              activitiesOpen
                ? 'bg-[#2d6a4f] text-[#f5efe2] border-[#86efac]/70'
                : 'bg-[#0b1b13]/92 text-[#f5efe2] border-[#d6ccb4]/30 hover:border-[#86efac]/60 hover:bg-[#11281d]'
            }`}
          >
            {activitiesOpen ? (
              <X className="w-5 h-5" aria-hidden="true" />
            ) : (
              <Menu className="w-5 h-5" aria-hidden="true" />
            )}
            <span className="hidden sm:inline text-xs font-bold">
              {activitiesOpen ? 'Fechar' : 'Menu'}
            </span>
            {!activitiesOpen && unreadChat > 0 && (
              <span className="font-[var(--font-mono)] text-[11px] font-bold text-[#86efac] tabular-nums">
                {unreadChat > 9 ? '9+' : unreadChat}
              </span>
            )}
          </button>
        </div>

        {/* Inline confirmation popover (no window.confirm) */}
        {confirmEnd && (
          <div
            role="dialog"
            aria-label="Confirmar encerramento da sessão"
            className="w-[min(270px,calc(100vw-24px))] rounded-2xl bg-[#0b1b13] border border-[#fca5a5]/45 text-[#f5efe2] p-3.5 shadow-[0_14px_38px_rgba(0,0,0,0.68)] space-y-2.5"
          >
            <p className="text-xs font-bold text-[#f5efe2] leading-snug">
              Terminar sessão agora?
            </p>
            <p className="text-[11px] text-[#b7c4ba] leading-snug">
              Volta para a tela inicial e libera o jogo para outra pessoa começar.
            </p>
            <div className="flex items-center gap-2 pt-0.5">
              <button
                type="button"
                onClick={() => {
                  setConfirmEnd(false);
                  onEndSession();
                }}
                className="flex-1 py-2 px-3 rounded-xl bg-[#991b1b] hover:bg-[#b91c1c] text-[#fef2f2] border border-[#fca5a5]/45 text-xs font-extrabold cursor-pointer transition-colors whitespace-nowrap"
              >
                Terminar Sessão
              </button>
              <button
                type="button"
                onClick={() => setConfirmEnd(false)}
                className="py-2 px-3 rounded-xl bg-[#13291e] hover:bg-[#1a3728] text-[#d9e5dc] border border-[#d6ccb4]/24 text-xs font-semibold cursor-pointer transition-colors"
              >
                Cancelar
              </button>
            </div>
          </div>
        )}
      </div>
    </>
  );
}
