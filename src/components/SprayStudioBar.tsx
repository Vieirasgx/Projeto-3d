import { useEffect, useRef } from 'react';
import { Eraser, Paintbrush, X } from 'lucide-react';
import { SPRAY_COLORS } from '../scene/data';

interface SprayStudioBarProps {
  sprayColor: string;
  sprayMode: 'paint' | 'erase';
  spraySize: number;
  sprayDensity: 1 | 2 | 3;
  sprayContinuous: boolean;
  onSelectColor: (hex: string) => void;
  onChangeMode: (mode: 'paint' | 'erase') => void;
  onChangeSize: (size: number) => void;
  onChangeDensity: (density: 1 | 2 | 3) => void;
  onChangeContinuous: (continuous: boolean) => void;
  onClose: () => void;
}

const BRUSH_SIZES: { label: string; size: number }[] = [
  { label: 'P', size: 0.14 },
  { label: 'M', size: 0.24 },
  { label: 'G', size: 0.36 },
  { label: 'GG', size: 0.48 },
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
  onSelectColor,
  onChangeMode,
  onChangeSize,
  onChangeDensity,
  onChangeContinuous,
  onClose,
}: SprayStudioBarProps) {
  const wheelRef = useRef<HTMLCanvasElement>(null);
  const draggingRef = useRef(false);

  useEffect(() => {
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
      grad.addColorStop(0.75, `hsl(${deg}, 100%, 50%)`);
      grad.addColorStop(1, `hsl(${deg}, 95%, 36%)`);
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
  }, []);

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
    if (dist > maxR + 6) return;

    const norm = Math.min(1, dist / maxR);
    let deg = (Math.atan2(dy, dx) * 180) / Math.PI;
    if (deg < 0) deg += 360;
    const sat = norm < 0.14 ? 0 : Math.min(100, norm * 115);
    const light = norm < 0.14 ? 98 : 74 - norm * 32;
    onSelectColor(hslToHex(deg, sat, light));
  };

  return (
    <div
      aria-label="Estúdio de Spray"
      className="fixed left-1/2 -translate-x-1/2 z-25 w-[min(520px,94vw)] bottom-[calc(0.85rem+env(safe-area-inset-bottom))] max-sm:top-14 max-sm:bottom-auto [@media(max-height:500px)]:top-13 [@media(max-height:500px)]:bottom-auto [@media(max-height:500px)]:w-[min(460px,90vw)] max-h-[calc(100dvh-7rem)] overflow-y-auto bg-[#fafcf6]/98 dark:bg-[#182215]/98 text-[#1f2e18] dark:text-[#e6eedb] border border-[#3f7a2a]/35 dark:border-[#8fce6a]/35 rounded-2xl p-2 sm:p-3 shadow-2xl space-y-2"
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <span
            className="w-4 h-4 rounded-full border border-black/25 shrink-0"
            style={{ backgroundColor: sprayMode === 'erase' ? '#ffffff' : sprayColor }}
          />
          <span className="text-xs font-bold text-[#3f7a2a] dark:text-[#8fce6a] truncate">
            {sprayMode === 'erase' ? 'Borracha (toque na tinta da parede)' : 'Pintar muros e paredes'}
          </span>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={() => onChangeMode('paint')}
            className={`flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold cursor-pointer ${
              sprayMode === 'paint'
                ? 'bg-[#3f7a2a] text-white dark:bg-[#8fce6a] dark:text-[#12200e]'
                : 'bg-[#e6eedb] dark:bg-[#23321f]'
            }`}
          >
            <Paintbrush className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Pintar</span>
          </button>
          <button
            type="button"
            onClick={() => onChangeMode('erase')}
            className={`flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold cursor-pointer ${
              sprayMode === 'erase'
                ? 'bg-[#b45309] text-white'
                : 'bg-[#e6eedb] dark:bg-[#23321f]'
            }`}
          >
            <Eraser className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Borracha</span>
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label="Guardar spray"
            className="w-7 h-7 rounded-lg flex items-center justify-center hover:bg-black/10 dark:hover:bg-white/10 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div className="flex items-center gap-3 flex-wrap sm:flex-nowrap">
        {/* Roda de Cores */}
        <div className="flex items-center gap-2 shrink-0">
          <canvas
            ref={wheelRef}
            width={88}
            height={88}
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
            className="w-[74px] h-[74px] sm:w-[82px] sm:h-[82px] rounded-full touch-none cursor-crosshair shrink-0"
          />

          <div className="grid grid-cols-3 gap-1.5">
            {SPRAY_COLORS.slice(0, 6).map((c) => (
              <button
                key={c.hex}
                type="button"
                title={c.label}
                aria-label={`Cor rápida ${c.label}`}
                onClick={() => onSelectColor(c.hex)}
                style={{ backgroundColor: c.hex }}
                className={`w-6 h-6 rounded-full border border-black/25 cursor-pointer transition-transform ${
                  sprayMode === 'paint' && sprayColor.toLowerCase() === c.hex.toLowerCase()
                    ? 'ring-2 ring-offset-1 ring-[#3f7a2a] dark:ring-[#8fce6a] scale-110'
                    : 'opacity-85 hover:opacity-100'
                }`}
              />
            ))}
          </div>
        </div>

        {/* Controles de Tamanho do Pincel, Tinta e Traço */}
        <div className="flex-1 min-w-[200px] space-y-1.5 text-[11px]">
          <div className="flex items-center justify-between gap-2">
            <span className="font-semibold opacity-80 whitespace-nowrap">Pincel:</span>
            <div className="flex items-center gap-1">
              {BRUSH_SIZES.map((b) => (
                <button
                  key={b.label}
                  type="button"
                  onClick={() => onChangeSize(b.size)}
                  className={`px-2 py-1 rounded-md font-bold cursor-pointer ${
                    Math.abs(spraySize - b.size) < 0.04
                      ? 'bg-[#3f7a2a] text-white dark:bg-[#8fce6a] dark:text-[#12200e]'
                      : 'bg-[#e6eedb] dark:bg-[#23321f]'
                  }`}
                >
                  {b.label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-between gap-2">
            <span className="font-semibold opacity-80 whitespace-nowrap">Tinta:</span>
            <div className="flex items-center gap-1">
              {INK_STRENGTHS.map((ink) => (
                <button
                  key={ink.value}
                  type="button"
                  onClick={() => onChangeDensity(ink.value)}
                  className={`px-2 py-1 rounded-md font-bold cursor-pointer ${
                    sprayDensity === ink.value
                      ? 'bg-[#3f7a2a] text-white dark:bg-[#8fce6a] dark:text-[#12200e]'
                      : 'bg-[#e6eedb] dark:bg-[#23321f]'
                  }`}
                >
                  {ink.label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-between gap-2">
            <span className="font-semibold opacity-80 whitespace-nowrap">Aplicação:</span>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => onChangeContinuous(false)}
                className={`px-2 py-1 rounded-md font-bold cursor-pointer ${
                  !sprayContinuous
                    ? 'bg-[#3f7a2a] text-white dark:bg-[#8fce6a] dark:text-[#12200e]'
                    : 'bg-[#e6eedb] dark:bg-[#23321f]'
                }`}
              >
                Por toque
              </button>
              <button
                type="button"
                onClick={() => onChangeContinuous(true)}
                className={`px-2 py-1 rounded-md font-bold cursor-pointer ${
                  sprayContinuous
                    ? 'bg-[#3f7a2a] text-white dark:bg-[#8fce6a] dark:text-[#12200e]'
                    : 'bg-[#e6eedb] dark:bg-[#23321f]'
                }`}
              >
                Arrastar
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
