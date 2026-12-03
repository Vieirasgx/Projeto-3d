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
        <div className="fixed top-[calc(3.8rem+env(safe-area-inset-top))] sm:top-[max(0.75rem,env(safe-area-inset-top))] left-1/2 -translate-x-1/2 z-15 pointer-events-none text-center px-4">
          <p className="font-[var(--font-display)] font-bold text-sm sm:text-base text-[#141d12] dark:text-[#f5faef] drop-shadow-[0_1px_4px_rgba(255,255,255,0.85)] dark:drop-shadow-[0_1px_6px_rgba(0,0,0,0.85)] tracking-tight whitespace-nowrap">
            {areaBanner}
          </p>
        </div>
      )}

      {/* Ultra-minimal top-right controls: Admin (if unlocked) + single Menu button */}
      <div className="fixed top-[max(0.65rem,env(safe-area-inset-top))] right-[max(0.75rem,env(safe-area-inset-right))] z-25 flex items-center gap-2 pointer-events-auto">
        {hud.isAdmin && (
          <button
            type="button"
            onClick={onOpenAdmin}
            aria-label="Abrir Painel Administrador"
            className="min-h-[44px] px-3 rounded-xl flex items-center gap-1.5 bg-[#d4a017] text-[#141d12] border border-[#b8860b] shadow-md text-xs font-bold hover:opacity-95 cursor-pointer"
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
          className="relative min-h-[44px] min-w-[44px] px-3 rounded-xl flex items-center justify-center gap-1.5 bg-[#fafcf6]/90 dark:bg-[#182215]/90 text-[#1f2e18] dark:text-[#e6eedb] border border-[#3f7a2a]/30 dark:border-[#8fce6a]/30 shadow-md hover:bg-[#eef4e7] dark:hover:bg-[#23321f] active:scale-95 transition-transform cursor-pointer"
        >
          {activitiesOpen ? (
            <X className="w-5 h-5" aria-hidden="true" />
          ) : (
            <Menu className="w-5 h-5" aria-hidden="true" />
          )}
          {!activitiesOpen && unreadChat > 0 && (
            <span className="font-[var(--font-mono)] text-[11px] font-bold text-[#3f7a2a] dark:text-[#8fce6a] tabular-nums">
              {unreadChat > 9 ? '9+' : unreadChat}
            </span>
          )}
        </button>
      </div>
    </>
  );
}
