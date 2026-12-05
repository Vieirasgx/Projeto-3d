import { CSSProperties } from 'react';
import type { TransitionEffectType } from './presentationConfig';

interface SceneTransitionProps {
  /** Changing key replays the transition cleanly between scenes. */
  triggerKey: number;
  effect: TransitionEffectType;
  reducedMotion: boolean;
}

const LEAF_STREAKS = [
  { top: '12%', dy: '14vh', rot: '420deg', delay: '0ms', color: '#4ade80', size: 32 },
  { top: '26%', dy: '-10vh', rot: '-380deg', delay: '45ms', color: '#22c55e', size: 42 },
  { top: '42%', dy: '18vh', rot: '510deg', delay: '20ms', color: '#84cc16', size: 36 },
  { top: '58%', dy: '-14vh', rot: '-460deg', delay: '70ms', color: '#facc15', size: 30 },
  { top: '72%', dy: '12vh', rot: '390deg', delay: '35ms', color: '#4ade80', size: 40 },
  { top: '84%', dy: '-16vh', rot: '-410deg', delay: '90ms', color: '#22c55e', size: 34 },
  { top: '34%', dy: '22vh', rot: '480deg', delay: '105ms', color: '#38bdf8', size: 28 },
  { top: '64%', dy: '-18vh', rot: '-520deg', delay: '60ms', color: '#86efac', size: 38 },
];

/**
 * Creative, compositor-only scene transition veil (zero backdrop-blur).
 * Cycles distinct styles so every environment change feels fresh and lively.
 */
export function SceneTransition({ triggerKey, effect, reducedMotion }: SceneTransitionProps) {
  if (triggerKey <= 0) return null;

  if (reducedMotion || effect === 'cinematic-fade' || effect === 'soft-flash') {
    const bg =
      effect === 'cinematic-fade'
        ? 'bg-[#040a14]'
        : 'bg-gradient-to-tr from-[#0a1526] via-[#e0f2fe] to-[#fef08a]';
    return (
      <div
        key={triggerKey}
        aria-hidden="true"
        className={`fixed inset-0 z-30 pointer-events-none ${bg}`}
        style={{ animation: 'presSoftFlash 0.65s ease-out forwards' }}
      />
    );
  }

  if (effect === 'light-curtain') {
    return (
      <div key={triggerKey} aria-hidden="true" className="fixed inset-0 z-30 pointer-events-none overflow-hidden">
        <div
          className="absolute inset-y-0 -inset-x-[20%] bg-gradient-to-r from-transparent via-[#4ade80]/85 to-transparent"
          style={{ animation: 'presLightCurtain 0.72s cubic-bezier(0.22, 1, 0.36, 1) forwards' }}
        />
        <div
          className="absolute inset-y-0 -inset-x-[15%] bg-gradient-to-r from-transparent via-[#fef08a]/90 to-transparent"
          style={{ animation: 'presLightCurtain 0.64s cubic-bezier(0.22, 1, 0.36, 1) 70ms forwards' }}
        />
      </div>
    );
  }

  if (effect === 'diagonal-wipe') {
    return (
      <div key={triggerKey} aria-hidden="true" className="fixed inset-0 z-30 pointer-events-none overflow-hidden">
        <div
          className="absolute inset-0 bg-gradient-to-br from-[#0284c7] via-[#38bdf8] to-[#facc15]"
          style={{ animation: 'presDiagonalWipe 0.68s cubic-bezier(0.22, 1, 0.36, 1) forwards' }}
        />
      </div>
    );
  }

  if (effect === 'zoom-flash') {
    return (
      <div key={triggerKey} aria-hidden="true" className="fixed inset-0 z-30 pointer-events-none overflow-hidden flex items-center justify-center">
        <div
          className="w-[90vmax] h-[90vmax] rounded-full"
          style={{
            background:
              'radial-gradient(circle, rgba(254,240,138,0.92) 0%, rgba(74,222,128,0.58) 42%, rgba(56,189,248,0) 74%)',
            animation: 'presZoomFlash 0.66s cubic-bezier(0.16, 1, 0.3, 1) forwards',
          }}
        />
      </div>
    );
  }

  // leaf-sweep: crisp botanical vector leaves rushing across with gentle green flash
  return (
    <div key={triggerKey} aria-hidden="true" className="fixed inset-0 z-30 pointer-events-none overflow-hidden">
      <div
        className="absolute inset-0 bg-gradient-to-r from-[#14532d]/45 via-[#4ade80]/30 to-transparent"
        style={{ animation: 'presSoftFlash 0.68s ease-out forwards' }}
      />
      {LEAF_STREAKS.map((leaf, idx) => (
        <svg
          key={idx}
          width={leaf.size}
          height={leaf.size}
          viewBox="0 0 32 32"
          className="absolute left-0"
          style={
            {
              top: leaf.top,
              '--ly': '0vh',
              '--ldy': leaf.dy,
              '--lrot': leaf.rot,
              animation: `presLeafFly 0.78s cubic-bezier(0.16, 1, 0.3, 1) ${leaf.delay} forwards`,
            } as CSSProperties
          }
        >
          <path
            d="M3 16 C10 4, 22 4, 29 16 C22 28, 10 28, 3 16 Z"
            fill={leaf.color}
          />
          <path d="M6 16 L26 16" stroke="rgba(255,255,255,0.45)" strokeWidth="1.6" />
        </svg>
      ))}
    </div>
  );
}
