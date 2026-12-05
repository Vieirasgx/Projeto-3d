import { Crown, Menu, X } from 'lucide-react';
import { EngineHudState } from '../scene/HortaEngine';

interface TopBarProps {
  hud: EngineHudState;
  areaBanner: string | null;
  unreadChat: number;
  activitiesOpen: boolean;
  onToggleActivities: () => void;
  onOpenAdmin: () => void;
}

export function TopBar({
  hud,
  areaBanner,
  unreadChat,
  activitiesOpen,
  onToggleActivities,
  onOpenAdmin,
}: TopBarProps) {
  if (hud.phase !== 'play') return null;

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
      <div className="fixed top-[max(0.65rem,env(safe-area-inset-top))] right-[max(0.75rem,env(safe-area-inset-right))] z-25 flex items-center gap-2 pointer-events-auto">
        {hud.isAdmin && (
          <button
            type="button"
            onClick={onOpenAdmin}
            aria-label="Abrir Painel Administrador"
            className="min-h-[42px] px-3.5 rounded-xl flex items-center gap-1.5 bg-[#e9c46a] text-[#102117] border border-[#f5efe2]/75 shadow-[0_4px_16px_rgba(6,16,11,0.45)] text-xs font-extrabold hover:bg-[#f1d17f] active:scale-95 transition-all cursor-pointer whitespace-nowrap"
          >
            <Crown className="w-4 h-4" aria-hidden="true" />
            <span className="hidden sm:inline">Admin</span>
          </button>
        )}

        <button
          type="button"
          onClick={onToggleActivities}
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
    </>
  );
}
