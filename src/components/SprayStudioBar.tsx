import { useEffect, useRef, useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  Eraser,
  Paintbrush,
  Palette,
  Undo2,
  X,
} from 'lucide-react';
import { SPRAY_COLORS } from '../scene/data';

interface SprayStudioBarProps {
  sprayColor: string;
  sprayMode: 'paint' | 'erase';
  spraySize: number;
  sprayDensity: 1 | 2 | 3;
  sprayContinuous: boolean;
  canUndo: boolean;
  pointerLocked: boolean;
  showTouchControls: boolean;
  onSelectColor: (hex: string) => void;
  onChangeMode: (mode: 'paint' | 'erase') => void;
  onChangeSize: (size: number) => void;
  onChangeDensity: (density: 1 | 2 | 3) => void;
  onChangeContinuous: (continuous: boolean) => void;
  onUndo: () => void;
  onClose: () => void;
}

const BRUSH_SIZES: { label: string; size: number; dot: number }[] = [
  { label: 'P', size: 0.14, dot: 6 },
  { label: 'M', size: 0.24, dot: 9 },
  { label: 'G', size: 0.36, dot: 12 },
  { label: 'GG', size: 0.48, dot: 15 },
];

const INK_STRENGTHS: { label: string; value: 1 | 2 | 3 }[] = [
  { label: 'Fina', value: 1 },
  { label: 'Média', value: 2 },
  { label: 'Forte', value: 3 },
];

function hslToHex(h: number, s: number, l: number): string {
  const sNorm = s / 100;
  const lNorm = l / 100;
  const k = (n: number) => (n + h / 30) % 12;
  const a = sNorm * Math.min(lNorm, 1 - lNorm);
  const f = (n: number) =>
    lNorm - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
  const toHex = (x: number) =>
    Math.round(x * 255)
      .toString(16)
      .padStart(2, '0');
  return `#${toHex(f(0))}${toHex(f(8))}${toHex(f(4))}`;
}

export function SprayStudioBar({
  sprayColor,
  sprayMode,
  spraySize,
  sprayDensity,
  sprayContinuous,
  canUndo,
  pointerLocked,
  showTouchControls,
  onSelectColor,
  onChangeMode,
  onChangeSize,
  onChangeDensity,
  onChangeContinuous,
  onUndo,
  onClose,
}: SprayStudioBarProps) {
  const wheelRef = useRef<HTMLCanvasElement>(null);
  const draggingRef = useRef(false);
  const [collapsed, setCollapsed] = useState(false);
  const [wheelOpen, setWheelOpen] = useState(false);

  useEffect(() => {
    if (collapsed || !wheelOpen) return;
    const cv = wheelRef.current;
    if (!cv) return;
    const ctx = cv.getContext('2d');
    if (!ctx) return;

    const w = cv.width;
    const h = cv.height;
    const cx = w / 2;
    const cy = h / 2;
    const radius = w / 2 - 2;

    ctx.clearRect(0, 0, w, h);
    for (let deg = 0; deg < 360; deg += 2) {
      const start = ((deg - 1) * Math.PI) / 180;
      const end = ((deg + 2) * Math.PI) / 180;
      const grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, radius);
      grad.addColorStop(0, '#ffffff');
      grad.addColorStop(0.28, `hsl(${deg}, 100%, 72%)`);
      grad.addColorStop(0.76, `hsl(${deg}, 100%, 50%)`);
      grad.addColorStop(1, `hsl(${deg}, 92%, 34%)`);
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.arc(cx, cy, radius, start, end);
      ctx.closePath();
      ctx.fillStyle = grad;
      ctx.fill();
    }

    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(0,0,0,0.22)';
    ctx.lineWidth = 2;
    ctx.stroke();
  }, [collapsed, wheelOpen]);

  const pickWheelColor = (clientX: number, clientY: number) => {
    const cv = wheelRef.current;
    if (!cv) return;
    const rect = cv.getBoundingClientRect();
    const cx = rect.width / 2;
    const cy = rect.height / 2;
    const dx = clientX - rect.left - cx;
    const dy = clientY - rect.top - cy;
    const maxR = Math.min(cx, cy);
    const dist = Math.hypot(dx, dy);
    if (dist > maxR + 8) return;

    const norm = Math.min(1, dist / maxR);
    let deg = (Math.atan2(dy, dx) * 180) / Math.PI;
    if (deg < 0) deg += 360;
    const sat = norm < 0.14 ? 0 : Math.min(100, norm * 115);
    const light = norm < 0.14 ? 98 : 74 - norm * 34;
    onSelectColor(hslToHex(deg, sat, light));
  };

  const hintText = showTouchControls
    ? 'Segure "Pintar" ou toque na parede'
    : pointerLocked
      ? 'Esq: pintar · Dir: apagar · Esc: ajustar'
      : 'Clique na tela para mirar · Esc: editar';

  return (
    <div
      aria-label="Estúdio de Spray"
      onPointerDown={(e) => e.stopPropagation()}
      className="fixed left-1/2 -translate-x-1/2 z-25 bottom-[calc(0.75rem+env(safe-area-inset-bottom))] max-sm:top-[calc(3.4rem+env(safe-area-inset-top))] max-sm:bottom-auto [@media(max-height:500px)]:top-[calc(3.15rem+env(safe-area-inset-top))] [@media(max-height:500px)]:bottom-auto w-fit max-w-[min(476px,95vw)] bg-[#fafcf6] dark:bg-[#182215] text-[#1f2e18] dark:text-[#e6eedb] border border-[#3f7a2a]/40 dark:border-[#8fce6a]/40 rounded-2xl shadow-2xl"
    >
      {/* Custom Color Wheel Popover */}
      {!collapsed && wheelOpen && (
        <div className="absolute left-1/2 -translate-x-1/2 sm:bottom-full sm:mb-2 max-sm:top-full max-sm:mt-2 [@media(max-height:500px)]:top-full [@media(max-height:500px)]:mt-2 bg-[#fafcf6] dark:bg-[#182215] border border-[#3f7a2a]/40 dark:border-[#8fce6a]/40 rounded-2xl p-3 shadow-2xl flex flex-col items-center gap-2 z-30">
          <div className="flex items-center justify-between w-full gap-3">
            <span className="text-[11px] font-bold opacity-85">Cor livre</span>
            <span className="font-[var(--font-mono)] text-[10px] uppercase opacity-70">
              {sprayColor}
            </span>
          </div>
          <canvas
            ref={wheelRef}
            width={132}
            height={132}
            onPointerDown={(e) => {
              e.stopPropagation();
              draggingRef.current = true;
              try {
                e.currentTarget.setPointerCapture(e.pointerId);
              } catch {
                // Ignore
              }
              pickWheelColor(e.clientX, e.clientY);
            }}
            onPointerMove={(e) => {
              if (draggingRef.current) {
                pickWheelColor(e.clientX, e.clientY);
              }
            }}
            onPointerUp={() => {
              draggingRef.current = false;
            }}
            onPointerCancel={() => {
              draggingRef.current = false;
            }}
            aria-label="Roda de cores do spray"
            className="w-[120px] h-[120px] rounded-full touch-none cursor-crosshair"
          />
          <button
            type="button"
            onClick={() => setWheelOpen(false)}
            className="w-full py-1.5 rounded-lg text-[11px] font-bold bg-[#3f7a2a] text-white dark:bg-[#8fce6a] dark:text-[#12200e] cursor-pointer"
          >
            Usar cor
          </button>
        </div>
      )}

      {/* Compact Single-Row Top Toolbar */}
      <div className="flex items-center justify-between gap-1.5 px-2.5 py-2">
        <div className="flex items-center gap-1.5 shrink-0">
          <span
            aria-hidden="true"
            className="w-5 h-5 rounded-full border-2 border-black/20 dark:border-white/25 shrink-0"
            style={{ backgroundColor: sprayMode === 'erase' ? '#f59e0b' : sprayColor }}
          />
          <div className="flex items-center rounded-xl bg-[#e6eedb] dark:bg-[#23321f] p-0.5">
            <button
              type="button"
              onClick={() => onChangeMode('paint')}
              className={`flex items-center gap-1 px-2.5 py-1.5 min-h-[32px] rounded-lg text-[11px] font-bold cursor-pointer transition-colors ${
                sprayMode === 'paint'
                  ? 'bg-[#3f7a2a] text-white dark:bg-[#8fce6a] dark:text-[#12200e]'
                  : 'opacity-80 hover:opacity-100'
              }`}
            >
              <Paintbrush className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Pintar</span>
            </button>
            <button
              type="button"
              onClick={() => onChangeMode('erase')}
              className={`flex items-center gap-1 px-2.5 py-1.5 min-h-[32px] rounded-lg text-[11px] font-bold cursor-pointer transition-colors ${
                sprayMode === 'erase'
                  ? 'bg-[#d97706] text-white'
                  : 'opacity-80 hover:opacity-100'
              }`}
            >
              <Eraser className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Apagar</span>
            </button>
          </div>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={onUndo}
            disabled={!canUndo}
            title="Desfazer último traço (Ctrl+Z)"
            aria-label="Desfazer último traço"
            className="min-h-[34px] px-2 rounded-lg flex items-center gap-1 text-[11px] font-bold bg-[#e6eedb] dark:bg-[#23321f] hover:opacity-90 disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer"
          >
            <Undo2 className="w-3.5 h-3.5" aria-hidden="true" />
            <span className="hidden sm:inline">Desfazer</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setCollapsed((c) => !c);
              setWheelOpen(false);
            }}
            title={collapsed ? 'Expandir cores e pincel' : 'Recolher painel'}
            aria-label={collapsed ? 'Expandir painel do spray' : 'Recolher painel do spray'}
            className="w-8 h-8 rounded-lg flex items-center justify-center bg-[#e6eedb] dark:bg-[#23321f] hover:opacity-90 cursor-pointer"
          >
            {collapsed ? (
              <ChevronUp className="w-4 h-4" aria-hidden="true" />
            ) : (
              <ChevronDown className="w-4 h-4" aria-hidden="true" />
            )}
          </button>

          <button
            type="button"
            onClick={onClose}
            title="Guardar spray"
            aria-label="Guardar spray"
            className="w-8 h-8 rounded-lg flex items-center justify-center bg-[#fee2e2] dark:bg-[#3f1d1d] text-[#991b1b] dark:text-[#fecaca] hover:opacity-90 cursor-pointer"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Expandable Swatches + Brush Settings */}
      {!collapsed && (
        <div className="px-2.5 pb-2.5 pt-1 border-t border-[#3f7a2a]/15 dark:border-[#8fce6a]/15 space-y-2">
          {/* All 8 Quick Colors + Free Wheel Button */}
          <div className="flex items-center justify-between gap-1.5 flex-wrap">
            <div className="flex items-center gap-1.5 flex-wrap">
              {SPRAY_COLORS.map((c) => {
                const selected =
                  sprayMode === 'paint' && sprayColor.toLowerCase() === c.hex.toLowerCase();
                return (
                  <button
                    key={c.hex}
                    type="button"
                    title={c.label}
                    aria-label={`Cor ${c.label}`}
                    onClick={() => {
                      onSelectColor(c.hex);
                      setWheelOpen(false);
                    }}
                    style={{ backgroundColor: c.hex }}
                    className={`w-7 h-7 rounded-full border cursor-pointer transition-transform ${
                      c.hex === '#ffffff'
                        ? 'border-black/35'
                        : 'border-black/20 dark:border-white/25'
                    } ${
                      selected
                        ? 'ring-2 ring-offset-2 ring-[#3f7a2a] dark:ring-[#8fce6a] dark:ring-offset-[#182215] scale-110'
                        : 'hover:scale-105'
                    }`}
                  />
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => setWheelOpen((o) => !o)}
              aria-label="Abrir roda de cores"
              aria-expanded={wheelOpen}
              className={`h-7 px-2 rounded-lg flex items-center gap-1 text-[11px] font-bold cursor-pointer border transition-colors ${
                wheelOpen
                  ? 'bg-[#3f7a2a] text-white border-[#3f7a2a] dark:bg-[#8fce6a] dark:text-[#12200e]'
                  : 'bg-[#e6eedb] dark:bg-[#23321f] border-transparent hover:border-[#3f7a2a]/40'
              }`}
            >
              <Palette className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Mais</span>
            </button>
          </div>

          {/* Streamlined Single-Bar Brush Controls */}
          <div className="flex items-center justify-between gap-2 flex-wrap text-[11px]">
            {/* Size */}
            <div className="flex items-center gap-1">
              {BRUSH_SIZES.map((b) => {
                const active = Math.abs(spraySize - b.size) < 0.04;
                return (
                  <button
                    key={b.label}
                    type="button"
                    title={`Tamanho ${b.label}`}
                    aria-label={`Pincel ${b.label}`}
                    onClick={() => onChangeSize(b.size)}
                    className={`w-7 h-7 rounded-lg flex items-center justify-center cursor-pointer transition-colors ${
                      active
                        ? 'bg-[#3f7a2a] text-white dark:bg-[#8fce6a] dark:text-[#12200e]'
                        : 'bg-[#e6eedb] dark:bg-[#23321f] hover:opacity-85'
                    }`}
                  >
                    <span
                      className="rounded-full bg-current"
                      style={{ width: b.dot, height: b.dot }}
                    />
                  </button>
                );
              })}
            </div>

            {/* Ink Density */}
            <div className="flex items-center rounded-lg bg-[#e6eedb] dark:bg-[#23321f] p-0.5">
              {INK_STRENGTHS.map((ink) => (
                <button
                  key={ink.value}
                  type="button"
                  onClick={() => onChangeDensity(ink.value)}
                  className={`px-2 py-1 rounded-md font-bold cursor-pointer transition-colors ${
                    sprayDensity === ink.value
                      ? 'bg-[#3f7a2a] text-white dark:bg-[#8fce6a] dark:text-[#12200e]'
                      : 'opacity-75 hover:opacity-100'
                  }`}
                >
                  {ink.label}
                </button>
              ))}
            </div>

            {/* Continuous vs Tap */}
            <button
              type="button"
              onClick={() => onChangeContinuous(!sprayContinuous)}
              title="Alternar entre traço contínuo e por toque"
              className="px-2 py-1.5 rounded-lg font-bold bg-[#e6eedb] dark:bg-[#23321f] hover:opacity-90 cursor-pointer whitespace-nowrap"
            >
              {sprayContinuous ? 'Contínuo' : 'Por toque'}
            </button>
          </div>

          {/* Crisp 1-line controls hint */}
          <div className="text-[10px] font-medium opacity-70 text-center leading-tight">
            {hintText}
          </div>
        </div>
      )}
    </div>
  );
}
