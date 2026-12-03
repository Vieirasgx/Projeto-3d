import { useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  DoorOpen,
  Eye,
  GraduationCap,
  Map as MapIcon,
  MapPin,
  Presentation,
} from 'lucide-react';
import { CameraPresetKey, DOOR_LABELS, DoorGroup } from '../scene/data';
import { EngineHudState } from '../scene/HortaEngine';

interface ControlDockProps {
  hud: EngineHudState;
  onCameraPreset: (preset: CameraPresetKey) => void;
  onToggleDoor: (grp: DoorGroup) => void;
  onToggleAllDoors: () => void;
  onStartTour: () => void;
  onOpenPresentation: () => void;
}

export function ControlDock({
  hud,
  onCameraPreset,
  onToggleDoor,
  onToggleAllDoors,
  onStartTour,
  onOpenPresentation,
}: ControlDockProps) {
  const [collapsed, setCollapsed] = useState(false);
  const [doorsOpen, setDoorsOpen] = useState(false);

  return (
    <div
      className={`fixed bottom-[calc(0.75rem+env(safe-area-inset-bottom))] left-1/2 -translate-x-1/2 z-20 max-w-[min(680px,95vw)] flex flex-col items-center transition-transform duration-200 ${
        collapsed ? 'translate-y-[calc(100%-34px)]' : 'translate-y-0'
      }`}
    >
      <button
        type="button"
        onClick={() => {
          setCollapsed((c) => !c);
          setDoorsOpen(false);
        }}
        className="flex items-center gap-1.5 px-3.5 py-1 rounded-t-xl bg-[#fafcf6]/95 dark:bg-[#182215]/95 text-[#1f2e18] dark:text-[#e6eedb] border border-b-0 border-[#3f7a2a]/25 dark:border-[#8fce6a]/30 text-[11px] font-semibold shadow-sm cursor-pointer whitespace-nowrap"
      >
        {collapsed ? (
          <>
            <ChevronUp className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Câmeras</span>
          </>
        ) : (
          <>
            <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Ocultar</span>
          </>
        )}
      </button>

      <div className="relative w-full bg-[#fafcf6]/95 dark:bg-[#182215]/95 text-[#1f2e18] dark:text-[#e6eedb] border border-[#3f7a2a]/25 dark:border-[#8fce6a]/30 rounded-2xl px-2.5 py-1.5 shadow-lg flex items-center justify-center gap-1 sm:gap-1.5 overflow-x-auto">
        <button
          type="button"
          onClick={() => onCameraPreset('a')}
          className="flex items-center gap-1.5 px-2.5 py-2 min-h-[36px] rounded-lg text-xs font-semibold hover:bg-[#e6eedb] dark:hover:bg-[#23321f] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Eye className="w-3.5 h-3.5 text-[#3f7a2a] dark:text-[#8fce6a]" aria-hidden="true" />
          <span>Vista aérea</span>
        </button>
        <button
          type="button"
          onClick={() => onCameraPreset('e')}
          className="flex items-center gap-1.5 px-2.5 py-2 min-h-[36px] rounded-lg text-xs font-semibold hover:bg-[#e6eedb] dark:hover:bg-[#23321f] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <MapPin className="w-3.5 h-3.5 text-[#3f7a2a] dark:text-[#8fce6a]" aria-hidden="true" />
          <span>Entrada</span>
        </button>
        <button
          type="button"
          onClick={() => onCameraPreset('t')}
          className="flex items-center gap-1.5 px-2.5 py-2 min-h-[36px] rounded-lg text-xs font-semibold hover:bg-[#e6eedb] dark:hover:bg-[#23321f] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <MapIcon className="w-3.5 h-3.5 text-[#3f7a2a] dark:text-[#8fce6a]" aria-hidden="true" />
          <span>Topo</span>
        </button>

        <button
          type="button"
          onClick={() => setDoorsOpen((o) => !o)}
          aria-expanded={doorsOpen}
          className={`flex items-center gap-1.5 px-2.5 py-2 min-h-[36px] rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
            doorsOpen
              ? 'bg-[#3f7a2a] text-white dark:bg-[#8fce6a] dark:text-[#12200e]'
              : 'hover:bg-[#e6eedb] dark:hover:bg-[#23321f]'
          }`}
        >
          <DoorOpen className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Portas</span>
        </button>

        <button
          type="button"
          onClick={onOpenPresentation}
          className="flex items-center gap-1.5 px-2.5 py-2 min-h-[36px] rounded-lg text-xs font-semibold hover:bg-[#e6eedb] dark:hover:bg-[#23321f] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Presentation className="w-3.5 h-3.5 text-[#3f7a2a] dark:text-[#8fce6a]" aria-hidden="true" />
          <span>Slide</span>
        </button>

        <button
          type="button"
          onClick={onStartTour}
          className="flex items-center gap-1.5 px-3 py-2 min-h-[36px] rounded-lg text-xs font-semibold bg-[#3f7a2a] text-white dark:bg-[#8fce6a] dark:text-[#12200e] hover:opacity-95 transition-opacity whitespace-nowrap shrink-0 cursor-pointer"
        >
          <GraduationCap className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Quiz</span>
        </button>
      </div>

      {doorsOpen && !collapsed && (
        <div className="absolute bottom-full mb-2 right-0 w-56 bg-[#fafcf6] dark:bg-[#182215] border border-[#3f7a2a]/30 dark:border-[#8fce6a]/30 rounded-xl p-2 shadow-xl flex flex-col gap-1 z-30">
          {(['rua', 'azul', 'esc'] as DoorGroup[]).map((grp) => {
            const open = hud.doorStates[grp];
            const meta = DOOR_LABELS[grp];
            return (
              <button
                key={grp}
                type="button"
                onClick={() => onToggleDoor(grp)}
                className="flex items-center justify-between px-3 py-2 rounded-lg text-xs font-medium hover:bg-[#e6eedb] dark:hover:bg-[#23321f] transition-colors cursor-pointer text-left"
              >
                <span>{meta.name}</span>
                <span
                  className={`font-semibold ${
                    open
                      ? 'text-[#3f7a2a] dark:text-[#8fce6a]'
                      : 'text-[#6c7565] dark:text-[#98a692]'
                  }`}
                >
                  {open ? meta.openLabel : meta.closedLabel}
                </span>
              </button>
            );
          })}
          <div className="h-px bg-[#3f7a2a]/15 dark:bg-[#8fce6a]/20 my-0.5" />
          <button
            type="button"
            onClick={onToggleAllDoors}
            className="px-3 py-2 rounded-lg text-xs font-semibold bg-[#3f7a2a] text-white dark:bg-[#8fce6a] dark:text-[#12200e] hover:opacity-90 transition-opacity cursor-pointer"
          >
            {hud.allDoorsOpen ? 'Fechar tudo' : 'Abrir tudo'}
          </button>
        </div>
      )}
    </div>
  );
}
