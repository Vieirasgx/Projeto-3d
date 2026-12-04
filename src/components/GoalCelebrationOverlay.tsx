import { CSSProperties } from 'react';
import { FootballTeam, GoalCelebrationType } from '../scene/data';

export interface GoalCelebrationData {
  id: number;
  type: GoalCelebrationType;
  team: FootballTeam;
  scorerName: string;
  courtKey: 'quadra' | 'mini';
}

interface GoalCelebrationOverlayProps {
  celebration: GoalCelebrationData | null;
}

const SUPREMO_LETTERS = [
  { char: 'G', tx: '-40vw', ty: '-34vh', rot: '-24deg', delay: '0.02s', size: 'text-5xl sm:text-7xl' },
  { char: 'O', tx: '-25vw', ty: '-40vh', rot: '16deg', delay: '0.05s', size: 'text-5xl sm:text-7xl' },
  { char: 'L', tx: '-8vw', ty: '-42vh', rot: '-12deg', delay: '0.08s', size: 'text-5xl sm:text-7xl' },
  { char: 'S', tx: '10vw', ty: '-40vh', rot: '18deg', delay: '0.04s', size: 'text-4xl sm:text-6xl' },
  { char: 'U', tx: '25vw', ty: '-36vh', rot: '-16deg', delay: '0.10s', size: 'text-4xl sm:text-6xl' },
  { char: 'P', tx: '40vw', ty: '-28vh', rot: '22deg', delay: '0.07s', size: 'text-4xl sm:text-6xl' },
  { char: 'R', tx: '42vw', ty: '-8vh', rot: '14deg', delay: '0.13s', size: 'text-4xl sm:text-6xl' },
  { char: 'E', tx: '-43vw', ty: '-10vh', rot: '-26deg', delay: '0.09s', size: 'text-4xl sm:text-6xl' },
  { char: 'M', tx: '-40vw', ty: '16vh', rot: '20deg', delay: '0.14s', size: 'text-4xl sm:text-6xl' },
  { char: 'O', tx: '-30vw', ty: '32vh', rot: '-18deg', delay: '0.04s', size: 'text-5xl sm:text-7xl' },
  { char: '!', tx: '-14vw', ty: '36vh', rot: '12deg', delay: '0.16s', size: 'text-4xl sm:text-6xl' },
  { char: 'G', tx: '6vw', ty: '38vh', rot: '-14deg', delay: '0.11s', size: 'text-5xl sm:text-7xl' },
  { char: 'O', tx: '22vw', ty: '34vh', rot: '22deg', delay: '0.06s', size: 'text-5xl sm:text-6xl' },
  { char: 'L', tx: '36vw', ty: '26vh', rot: '-20deg', delay: '0.12s', size: 'text-5xl sm:text-6xl' },
  { char: 'SUPREMO', tx: '-22vw', ty: '-22vh', rot: '-12deg', delay: '0.17s', size: 'text-2xl sm:text-4xl' },
  { char: 'CHUTAÇO', tx: '24vw', ty: '-20vh', rot: '10deg', delay: '0.19s', size: 'text-2xl sm:text-4xl' },
  { char: 'GOLAÇO', tx: '-26vw', ty: '20vh', rot: '-8deg', delay: '0.21s', size: 'text-2xl sm:text-3xl' },
  { char: 'CRAQUE', tx: '28vw', ty: '18vh', rot: '12deg', delay: '0.18s', size: 'text-2xl sm:text-3xl' },
  { char: '!', tx: '-12vw', ty: '-28vh', rot: '28deg', delay: '0.22s', size: 'text-4xl sm:text-5xl' },
  { char: '!', tx: '14vw', ty: '28vh', rot: '-24deg', delay: '0.24s', size: 'text-4xl sm:text-5xl' },
];

const NORMAL_LETTERS = [
  { char: 'G', tx: '-28vw', ty: '-24vh', rot: '-12deg', delay: '0.03s', size: 'text-3xl sm:text-5xl' },
  { char: 'O', tx: '-10vw', ty: '-28vh', rot: '10deg', delay: '0.08s', size: 'text-3xl sm:text-5xl' },
  { char: 'L', tx: '12vw', ty: '-26vh', rot: '-10deg', delay: '0.12s', size: 'text-3xl sm:text-5xl' },
  { char: '!', tx: '28vw', ty: '-20vh', rot: '14deg', delay: '0.16s', size: 'text-3xl sm:text-5xl' },
  { char: '+5', tx: '-24vw', ty: '20vh', rot: '-8deg', delay: '0.10s', size: 'text-2xl sm:text-4xl' },
  { char: 'BOA', tx: '24vw', ty: '22vh', rot: '8deg', delay: '0.14s', size: 'text-2xl sm:text-4xl' },
];

const EQUIPE_LETTERS = [
  { char: 'T', tx: '-32vw', ty: '-26vh', rot: '-14deg', delay: '0.04s', size: 'text-3xl sm:text-5xl' },
  { char: 'I', tx: '-14vw', ty: '-30vh', rot: '8deg', delay: '0.08s', size: 'text-3xl sm:text-5xl' },
  { char: 'M', tx: '10vw', ty: '-30vh', rot: '-10deg', delay: '0.11s', size: 'text-3xl sm:text-5xl' },
  { char: 'E', tx: '30vw', ty: '-24vh', rot: '14deg', delay: '0.15s', size: 'text-3xl sm:text-5xl' },
  { char: 'GOL', tx: '-28vw', ty: '22vh', rot: '-10deg', delay: '0.12s', size: 'text-2xl sm:text-4xl' },
  { char: 'EQUIPE', tx: '26vw', ty: '20vh', rot: '10deg', delay: '0.17s', size: 'text-2xl sm:text-4xl' },
];

const CONTRA_LETTERS = [
  { char: 'O', tx: '-30vw', ty: '18vh', rot: '-28deg', delay: '0.04s', size: 'text-4xl sm:text-5xl' },
  { char: 'P', tx: '-16vw', ty: '24vh', rot: '22deg', delay: '0.09s', size: 'text-4xl sm:text-5xl' },
  { char: 'S', tx: '12vw', ty: '22vh', rot: '-20deg', delay: '0.06s', size: 'text-4xl sm:text-5xl' },
  { char: '!', tx: '28vw', ty: '18vh', rot: '26deg', delay: '0.12s', size: 'text-4xl sm:text-5xl' },
  { char: 'CONTRA', tx: '-22vw', ty: '-20vh', rot: '-16deg', delay: '0.10s', size: 'text-2xl sm:text-3xl' },
  { char: 'AI!', tx: '22vw', ty: '-18vh', rot: '18deg', delay: '0.14s', size: 'text-2xl sm:text-4xl' },
];

export function GoalCelebrationOverlay({ celebration }: GoalCelebrationOverlayProps) {
  if (!celebration) return null;

  const isVerde = celebration.team === 'verde';
  const courtLabel = celebration.courtKey === 'quadra' ? 'Quadra Coberta' : 'Mini Campo';

  if (celebration.type === 'contra') {
    const contraColors = ['#fca5a5', '#fb923c', '#f87171', '#fef08a'];
    return (
      <div
        key={celebration.id}
        aria-live="polite"
        className="fixed inset-0 z-40 pointer-events-none flex items-center justify-center overflow-hidden"
      >
        {CONTRA_LETTERS.map((item, idx) => {
          const style = {
            '--tx': item.tx,
            '--ty': item.ty,
            '--rot': item.rot,
            animationDelay: item.delay,
            color: contraColors[idx % contraColors.length],
            textShadow: '0 4px 14px rgba(0, 0, 0, 0.65)',
          } as CSSProperties;
          return (
            <span
              key={idx}
              style={style}
              className={`absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 font-[var(--font-display)] font-black tracking-tight animate-goal-drop select-none ${item.size}`}
            >
              {item.char}
            </span>
          );
        })}

        <div className="relative flex flex-col items-center text-center animate-goal-contra px-4">
          <div className="text-xs sm:text-sm font-black tracking-widest uppercase text-[#fecaca] drop-shadow">
            Gol contra a própria equipe
          </div>
          <div
            style={{
              textShadow: '0 7px 0 #7f1d1d, 0 14px 32px rgba(220, 38, 38, 0.75)',
            }}
            className="font-[var(--font-display)] font-black text-5xl sm:text-8xl tracking-tight leading-none text-[#f87171]"
          >
            GOL CONTRA!
          </div>
          <div className="mt-2.5 px-4 py-1.5 rounded-2xl bg-[#2a0d0d]/90 text-[#fee2e2] border border-[#f87171]/40 shadow-xl text-xs sm:text-sm font-bold tracking-wide">
            <span>{celebration.scorerName}</span>
            <span className="mx-2 opacity-60">·</span>
            <span className="text-[#fde047]">
              Ponto para o Time {isVerde ? 'Verde' : 'Amarelo'}
            </span>
            <span className="mx-2 opacity-60">·</span>
            <span>{courtLabel}</span>
          </div>
        </div>
      </div>
    );
  }

  if (celebration.type === 'equipe') {
    const teamColors = isVerde
      ? ['#dcfce7', '#4ade80', '#bef264', '#ffffff']
      : ['#fef9c3', '#facc15', '#fdba74', '#ffffff'];
    return (
      <div
        key={celebration.id}
        aria-live="polite"
        className="fixed inset-0 z-40 pointer-events-none flex items-center justify-center overflow-hidden"
      >
        {EQUIPE_LETTERS.map((item, idx) => {
          const style = {
            '--tx': item.tx,
            '--ty': item.ty,
            '--rot': item.rot,
            animationDelay: item.delay,
            color: teamColors[idx % teamColors.length],
            textShadow: '0 4px 12px rgba(0, 0, 0, 0.55)',
          } as CSSProperties;
          return (
            <span
              key={idx}
              style={style}
              className={`absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 font-[var(--font-display)] font-black tracking-tight animate-goal-letter select-none ${item.size}`}
            >
              {item.char}
            </span>
          );
        })}

        <div className="relative flex flex-col items-center text-center animate-goal-gentle px-4">
          <div className="text-xs sm:text-sm font-black tracking-widest uppercase text-white drop-shadow">
            Time {isVerde ? 'Verde' : 'Amarelo'} na frente
          </div>
          <div
            style={{
              textShadow: isVerde
                ? '0 6px 0 #14532d, 0 12px 26px rgba(22, 163, 74, 0.65)'
                : '0 6px 0 #713f12, 0 12px 26px rgba(234, 179, 8, 0.65)',
            }}
            className={`font-[var(--font-display)] font-black text-5xl sm:text-7xl tracking-tight leading-none ${
              isVerde ? 'text-[#4ade80]' : 'text-[#facc15]'
            }`}
          >
            GOL DA EQUIPE!
          </div>
          <div className="mt-2 px-4 py-1.5 rounded-2xl bg-[#121c10]/85 text-[#f5faef] border border-white/20 shadow-xl text-xs sm:text-sm font-bold tracking-wide">
            <span>Marcado por {celebration.scorerName}</span>
            <span className="mx-2 opacity-60">·</span>
            <span>{courtLabel}</span>
          </div>
        </div>
      </div>
    );
  }

  if (celebration.type === 'normal') {
    const normalColors = isVerde
      ? ['#ffffff', '#86efac', '#4ade80']
      : ['#ffffff', '#fde047', '#facc15'];
    return (
      <div
        key={celebration.id}
        aria-live="polite"
        className="fixed inset-0 z-40 pointer-events-none flex items-center justify-center overflow-hidden"
      >
        {NORMAL_LETTERS.map((item, idx) => {
          const style = {
            '--tx': item.tx,
            '--ty': item.ty,
            '--rot': item.rot,
            animationDelay: item.delay,
            color: normalColors[idx % normalColors.length],
            textShadow: '0 3px 10px rgba(0, 0, 0, 0.5)',
          } as CSSProperties;
          return (
            <span
              key={idx}
              style={style}
              className={`absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 font-[var(--font-display)] font-black tracking-tight animate-goal-letter select-none ${item.size}`}
            >
              {item.char}
            </span>
          );
        })}

        <div className="relative flex flex-col items-center text-center animate-goal-gentle px-4">
          <div
            style={{
              textShadow: isVerde
                ? '0 6px 0 #166534, 0 12px 24px rgba(22, 163, 74, 0.55)'
                : '0 6px 0 #854d0e, 0 12px 24px rgba(234, 179, 8, 0.55)',
            }}
            className={`font-[var(--font-display)] font-black text-6xl sm:text-8xl tracking-tight leading-none ${
              isVerde ? 'text-[#86efac]' : 'text-[#fde047]'
            }`}
          >
            GOOOL!
          </div>
          <div className="mt-2 px-4 py-1.5 rounded-2xl bg-[#121c10]/85 text-[#f5faef] border border-white/20 shadow-lg text-xs sm:text-sm font-bold tracking-wide">
            <span>{celebration.scorerName}</span>
            <span className="mx-2 opacity-60">·</span>
            <span className={isVerde ? 'text-[#86efac]' : 'text-[#fde047]'}>
              Time {isVerde ? 'Verde' : 'Amarelo'}
            </span>
            <span className="mx-2 opacity-60">·</span>
            <span>+5 pts</span>
          </div>
        </div>
      </div>
    );
  }

  // 'supremo' -> Chute indefensável em câmera lenta com faíscas
  const supremoColors = ['#ffffff', '#fde047', '#fb923c', isVerde ? '#4ade80' : '#facc15'];
  return (
    <div
      key={celebration.id}
      aria-live="polite"
      className="fixed inset-0 z-40 pointer-events-none flex items-center justify-center overflow-hidden"
    >
      {SUPREMO_LETTERS.map((item, idx) => {
        const style = {
          '--tx': item.tx,
          '--ty': item.ty,
          '--rot': item.rot,
          animationDelay: item.delay,
          color: supremoColors[idx % supremoColors.length],
          textShadow: '0 4px 18px rgba(0, 0, 0, 0.65)',
        } as CSSProperties;

        return (
          <span
            key={idx}
            style={style}
            className={`absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 font-[var(--font-display)] font-black tracking-tight animate-goal-letter select-none ${item.size}`}
          >
            {item.char}
          </span>
        );
      })}

      <div className="relative flex flex-col items-center text-center animate-goal-pop px-4">
        <div className="text-xs sm:text-base font-black tracking-widest uppercase text-[#fde047] drop-shadow mb-1">
          Chute Indefensável · Gol Supremo
        </div>
        <div
          style={{
            textShadow:
              '0 8px 0 #9a3412, 0 18px 40px rgba(251, 146, 60, 0.85)',
          }}
          className="font-[var(--font-display)] font-black text-7xl sm:text-9xl tracking-tighter leading-none text-[#fef08a]"
        >
          GOL!
        </div>

        <div className="mt-2.5 px-5 py-2 rounded-2xl bg-[#18120a]/90 text-[#fefce8] border-2 border-[#facc15]/60 shadow-2xl text-xs sm:text-sm font-bold tracking-wide">
          <span>{celebration.scorerName}</span>
          <span className="mx-2 opacity-60">·</span>
          <span className={isVerde ? 'text-[#86efac]' : 'text-[#fde047]'}>
            Time {isVerde ? 'Verde' : 'Amarelo'}
          </span>
          <span className="mx-2 opacity-60">·</span>
          <span className="text-[#fb923c]">+5 pts</span>
        </div>
      </div>
    </div>
  );
}
