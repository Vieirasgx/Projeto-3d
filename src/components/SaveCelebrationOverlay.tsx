import { CSSProperties } from 'react';
import { FootballTeam, SaveCelebrationType } from '../scene/data';

export interface SaveCelebrationData {
  id: number;
  type: SaveCelebrationType;
  team: FootballTeam;
  keeperName: string;
  courtKey: 'quadra' | 'mini';
}

interface SaveCelebrationOverlayProps {
  celebration: SaveCelebrationData | null;
}

const MILAGRE_LETTERS = [
  { char: 'M', tx: '-38vw', ty: '-32vh', rot: '-20deg', delay: '0.02s', size: 'text-5xl sm:text-7xl' },
  { char: 'I', tx: '-20vw', ty: '-38vh', rot: '14deg', delay: '0.05s', size: 'text-5xl sm:text-7xl' },
  { char: 'L', tx: '-2vw', ty: '-40vh', rot: '-10deg', delay: '0.08s', size: 'text-5xl sm:text-7xl' },
  { char: 'A', tx: '16vw', ty: '-38vh', rot: '16deg', delay: '0.04s', size: 'text-5xl sm:text-7xl' },
  { char: 'G', tx: '32vw', ty: '-32vh', rot: '-14deg', delay: '0.09s', size: 'text-5xl sm:text-7xl' },
  { char: 'R', tx: '40vw', ty: '-14vh', rot: '18deg', delay: '0.12s', size: 'text-4xl sm:text-6xl' },
  { char: 'E', tx: '-40vw', ty: '-12vh', rot: '-22deg', delay: '0.07s', size: 'text-4xl sm:text-6xl' },
  { char: '!', tx: '38vw', ty: '18vh', rot: '20deg', delay: '0.14s', size: 'text-5xl sm:text-7xl' },
  { char: 'PAREDÃO', tx: '-26vw', ty: '24vh', rot: '-10deg', delay: '0.11s', size: 'text-2xl sm:text-4xl' },
  { char: 'MURALHA', tx: '26vw', ty: '26vh', rot: '10deg', delay: '0.15s', size: 'text-2xl sm:text-4xl' },
  { char: 'VOOU!', tx: '-24vw', ty: '-20vh', rot: '-14deg', delay: '0.17s', size: 'text-2xl sm:text-3xl' },
  { char: 'FECHOU!', tx: '24vw', ty: '-22vh', rot: '12deg', delay: '0.18s', size: 'text-2xl sm:text-3xl' },
  { char: '+4', tx: '0vw', ty: '34vh', rot: '-6deg', delay: '0.10s', size: 'text-3xl sm:text-5xl' },
];

const DEFESACA_LETTERS = [
  { char: 'D', tx: '-32vw', ty: '-26vh', rot: '-14deg', delay: '0.03s', size: 'text-4xl sm:text-6xl' },
  { char: 'E', tx: '-14vw', ty: '-30vh', rot: '10deg', delay: '0.06s', size: 'text-4xl sm:text-6xl' },
  { char: 'F', tx: '10vw', ty: '-30vh', rot: '-10deg', delay: '0.09s', size: 'text-4xl sm:text-6xl' },
  { char: 'E', tx: '30vw', ty: '-24vh', rot: '14deg', delay: '0.12s', size: 'text-4xl sm:text-6xl' },
  { char: 'S', tx: '-28vw', ty: '22vh', rot: '-12deg', delay: '0.10s', size: 'text-3xl sm:text-5xl' },
  { char: 'A', tx: '28vw', ty: '22vh', rot: '12deg', delay: '0.14s', size: 'text-3xl sm:text-5xl' },
  { char: 'SEGURA!', tx: '-20vw', ty: '32vh', rot: '-8deg', delay: '0.16s', size: 'text-xl sm:text-3xl' },
  { char: '+2', tx: '20vw', ty: '32vh', rot: '8deg', delay: '0.15s', size: 'text-2xl sm:text-4xl' },
];

export function SaveCelebrationOverlay({ celebration }: SaveCelebrationOverlayProps) {
  if (!celebration) return null;

  const isMiracle = celebration.type === 'milagre';
  const isVerde = celebration.team === 'verde';
  const courtLabel = celebration.courtKey === 'quadra' ? 'Quadra Coberta' : 'Mini Campo';
  const letters = isMiracle ? MILAGRE_LETTERS : DEFESACA_LETTERS;
  const palette = isMiracle
    ? ['#ffffff', '#38bdf8', '#fde047', '#7dd3fc']
    : ['#ffffff', '#7dd3fc', '#bae6fd', isVerde ? '#86efac' : '#fde047'];

  return (
    <div
      key={celebration.id}
      aria-live="polite"
      className="fixed inset-0 z-40 pointer-events-none flex items-center justify-center overflow-hidden"
    >
      {/* Expanding electric shockwave rings (GPU transform + opacity only) */}
      <div
        className={`absolute left-1/2 top-1/2 rounded-full border-4 animate-save-ring ${
          isMiracle
            ? 'w-56 h-56 border-[#38bdf8] shadow-[0_0_50px_rgba(56,189,248,0.85)]'
            : 'w-44 h-44 border-[#7dd3fc] shadow-[0_0_32px_rgba(125,211,252,0.7)]'
        }`}
      />
      {isMiracle && (
        <div
          style={{ animationDelay: '0.12s' }}
          className="absolute left-1/2 top-1/2 w-72 h-72 rounded-full border-4 border-[#fde047] shadow-[0_0_45px_rgba(250,204,21,0.75)] animate-save-ring"
        />
      )}

      {letters.map((item, idx) => {
        const style = {
          '--tx': item.tx,
          '--ty': item.ty,
          '--rot': item.rot,
          animationDelay: item.delay,
          color: palette[idx % palette.length],
          textShadow: '0 4px 16px rgba(2, 12, 27, 0.75)',
        } as CSSProperties;
        return (
          <span
            key={idx}
            style={style}
            className={`absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 font-[var(--font-display)] font-black tracking-tight animate-save-letter select-none ${item.size}`}
          >
            {item.char}
          </span>
        );
      })}

      <div className="relative flex flex-col items-center text-center animate-save-pop px-4">
        <div
          className={`text-xs sm:text-base font-black tracking-widest uppercase mb-1 ${
            isMiracle ? 'text-[#fde047]' : 'text-[#bae6fd]'
          }`}
          style={{ textShadow: '0 2px 8px rgba(0, 0, 0, 0.75)' }}
        >
          {isMiracle ? 'Defesa Espetacular · Goleiro Muralha' : 'Paredão no Gol · Defesaça'}
        </div>

        <div
          style={{
            textShadow: isMiracle
              ? '0 8px 0 #0c4a6e, 0 18px 42px rgba(56, 189, 248, 0.85)'
              : '0 6px 0 #075985, 0 14px 30px rgba(56, 189, 248, 0.7)',
          }}
          className={`font-[var(--font-display)] font-black tracking-tight leading-none ${
            isMiracle
              ? 'text-6xl sm:text-8xl text-[#7dd3fc]'
              : 'text-5xl sm:text-7xl text-[#bae6fd]'
          }`}
        >
          {isMiracle ? 'MILAGRE!' : 'DEFESAÇA!'}
        </div>

        <div
          className={`mt-2.5 px-5 py-2 rounded-2xl bg-[#091828]/92 text-[#f0f9ff] border-2 shadow-2xl text-xs sm:text-sm font-bold tracking-wide ${
            isMiracle ? 'border-[#fde047]/70' : 'border-[#38bdf8]/55'
          }`}
        >
          <span>{celebration.keeperName}</span>
          <span className="mx-2 opacity-60">·</span>
          <span className={isVerde ? 'text-[#86efac]' : 'text-[#fde047]'}>
            Time {isVerde ? 'Verde' : 'Amarelo'}
          </span>
          <span className="mx-2 opacity-60">·</span>
          <span>{courtLabel}</span>
          <span className="mx-2 opacity-60">·</span>
          <span className="text-[#38bdf8]">{isMiracle ? '+4 pts' : '+2 pts'}</span>
        </div>
      </div>
    </div>
  );
}
