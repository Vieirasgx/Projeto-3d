import { CSSProperties, useEffect, useMemo, useRef, useState } from 'react';
import type { TextAnimationType } from './presentationConfig';

interface AnimatedTextProps {
  text: string;
  animation: TextAnimationType;
  as?: 'h1' | 'h2' | 'h3' | 'p' | 'span' | 'div';
  className?: string;
  style?: CSSProperties;
  /** Initial delay in milliseconds before the animation begins. */
  delayMs?: number;
  /** Per-character or per-word stagger interval (ms). */
  staggerMs?: number;
  /** Milliseconds per character in typewriter mode. */
  typeSpeedMs?: number;
  /** Direction for slide-in animation. */
  direction?: 'left' | 'right';
  /** Pause typewriter progression when presentation is paused. */
  paused?: boolean;
  /** Respect reduced motion preference. */
  reducedMotion?: boolean;
  /** Optional sound tick callback when typewriter reveals a non-space character. */
  onLetterReveal?: (index: number) => void;
  /** Show blinking caret during typewriter reveal. */
  showCaret?: boolean;
  /** Optional subset of character indices that jump higher on bounce. */
  highlightJump?: boolean;
}

/**
 * Reusable library implementing all 15 kinetic typography animations:
 * 1. typewriter  2. bounce     3. elastic    4. slide-in   5. zoom-in
 * 6. zoom-out    7. fade-in    8. glitch     9. pop        10. rotate-in
 * 11. wave       12. shake     13. split-text 14. stagger  15. blur-reveal
 *
 * Word boundaries are preserved via inline-block word wrappers so lines never
 * split awkwardly in the middle of a word on narrow mobile screens.
 */
export function AnimatedText({
  text,
  animation,
  as = 'div',
  className = '',
  style,
  delayMs = 0,
  staggerMs = 34,
  typeSpeedMs = 34,
  direction = 'left',
  paused = false,
  reducedMotion = false,
  onLetterReveal,
  showCaret = true,
  highlightJump = false,
}: AnimatedTextProps) {
  const Tag = as;
  const [typedCount, setTypedCount] = useState(() =>
    animation === 'typewriter' && !reducedMotion ? 0 : text.length
  );
  const onLetterRef = useRef(onLetterReveal);
  onLetterRef.current = onLetterReveal;

  const delayDoneRef = useRef(delayMs <= 0);
  const elapsedRef = useRef(0);

  // Reset typewriter whenever text or animation changes
  useEffect(() => {
    if (animation !== 'typewriter' || reducedMotion) {
      setTypedCount(text.length);
      return;
    }
    setTypedCount(0);
    elapsedRef.current = 0;
    delayDoneRef.current = delayMs <= 0;
  }, [text, animation, delayMs, reducedMotion]);

  // Pause-safe typewriter ticker
  useEffect(() => {
    if (animation !== 'typewriter' || reducedMotion || paused) return;
    if (typedCount >= text.length) return;

    const timer = window.setInterval(() => {
      elapsedRef.current += 24;
      if (!delayDoneRef.current) {
        if (elapsedRef.current >= delayMs) {
          delayDoneRef.current = true;
          elapsedRef.current = 0;
        }
        return;
      }
      if (elapsedRef.current >= typeSpeedMs) {
        elapsedRef.current = 0;
        setTypedCount((prev) => {
          const next = Math.min(text.length, prev + 1);
          const ch = text[next - 1];
          if (ch && ch !== ' ' && next % 2 === 1) {
            onLetterRef.current?.(next);
          }
          return next;
        });
      }
    }, 24);

    return () => window.clearInterval(timer);
  }, [animation, reducedMotion, paused, typedCount, text, delayMs, typeSpeedMs]);

  const words = useMemo(() => {
    const tokens = text.split(' ');
    let charOffset = 0;
    return tokens.map((word, wordIdx) => {
      const start = charOffset;
      charOffset += word.length + 1;
      return { word, wordIdx, start };
    });
  }, [text]);

  if (reducedMotion) {
    return (
      <Tag className={`pres-anim-fade-in ${className}`} style={style}>
        {text}
      </Tag>
    );
  }

  // 1. Typewriter
  if (animation === 'typewriter') {
    const visible = text.slice(0, typedCount);
    const done = typedCount >= text.length;
    return (
      <Tag className={className} style={style} aria-label={text}>
        <span aria-hidden="true">
          {visible}
          {showCaret && !done && (
            <span className="pres-caret inline-block w-[0.12em] h-[0.95em] ml-0.5 align-[-0.1em] bg-[#facc15] rounded-xs" />
          )}
        </span>
      </Tag>
    );
  }

  // 2. Bounce (per-character playful jump)
  if (animation === 'bounce') {
    return (
      <Tag className={className} style={style} aria-label={text}>
        <span aria-hidden="true" className="inline">
          {words.map(({ word, wordIdx, start }) => (
            <span key={wordIdx} className="inline-block whitespace-nowrap mr-[0.28em] last:mr-0">
              {Array.from(word).map((ch, i) => {
                const idx = start + i;
                const extraJump = highlightJump && (idx % 4 === 1 || idx % 5 === 0);
                return (
                  <span
                    key={i}
                    className="inline-block pres-anim-bounce"
                    style={{
                      animationDelay: `${delayMs + idx * staggerMs}ms`,
                      animationDuration: extraJump ? '0.72s' : '0.56s',
                    }}
                  >
                    {ch}
                  </span>
                );
              })}
            </span>
          ))}
        </span>
      </Tag>
    );
  }

  // 11. Wave (continuous gentle character ripple + smooth entrance)
  if (animation === 'wave') {
    return (
      <Tag
        className={`pres-anim-fade-in ${className}`}
        style={{ ...style, animationDelay: `${delayMs}ms` }}
        aria-label={text}
      >
        <span aria-hidden="true" className="inline">
          {words.map(({ word, wordIdx, start }) => (
            <span key={wordIdx} className="inline-block whitespace-nowrap mr-[0.26em] last:mr-0">
              {Array.from(word).map((ch, i) => {
                const idx = start + i;
                return (
                  <span
                    key={i}
                    className="inline-block pres-anim-wave"
                    style={{ animationDelay: `${(idx * 65) % 1200}ms` }}
                  >
                    {ch}
                  </span>
                );
              })}
            </span>
          ))}
        </span>
      </Tag>
    );
  }

  // 13. Split Text (letters fly apart from opposing offsets and snap together)
  if (animation === 'split-text') {
    const mid = Math.max(1, text.length / 2);
    return (
      <Tag className={className} style={style} aria-label={text}>
        <span aria-hidden="true" className="inline">
          {words.map(({ word, wordIdx, start }) => (
            <span key={wordIdx} className="inline-block whitespace-nowrap mr-[0.28em] last:mr-0">
              {Array.from(word).map((ch, i) => {
                const idx = start + i;
                const rel = idx - mid;
                const splitX = `${Math.round(rel * 11)}px`;
                const splitY = `${idx % 2 === 0 ? -24 : 24}px`;
                return (
                  <span
                    key={i}
                    className="inline-block pres-anim-split"
                    style={
                      {
                        '--split-x': splitX,
                        '--split-y': splitY,
                        animationDelay: `${delayMs + Math.abs(Math.round(rel)) * 22}ms`,
                      } as CSSProperties
                    }
                  >
                    {ch}
                  </span>
                );
              })}
            </span>
          ))}
        </span>
      </Tag>
    );
  }

  // 14. Stagger (words enter in crisp rhythmic sequence)
  if (animation === 'stagger') {
    return (
      <Tag className={className} style={style} aria-label={text}>
        <span aria-hidden="true" className="inline">
          {words.map(({ word, wordIdx }) => (
            <span
              key={wordIdx}
              className="inline-block whitespace-nowrap mr-[0.28em] last:mr-0 pres-anim-stagger"
              style={{ animationDelay: `${delayMs + wordIdx * Math.max(60, staggerMs * 2)}ms` }}
            >
              {word}
            </span>
          ))}
        </span>
      </Tag>
    );
  }

  // Block-level kinetic animations (3, 4, 5, 6, 7, 8, 9, 10, 12, 15)
  const animClassMap: Record<
    Exclude<TextAnimationType, 'typewriter' | 'bounce' | 'wave' | 'split-text' | 'stagger'>,
    string
  > = {
    elastic: 'pres-anim-elastic',
    'slide-in': direction === 'right' ? 'pres-anim-slide-right' : 'pres-anim-slide-left',
    'zoom-in': 'pres-anim-zoom-in',
    'zoom-out': 'pres-anim-zoom-out',
    'fade-in': 'pres-anim-fade-in',
    glitch: 'pres-anim-glitch',
    pop: 'pres-anim-pop',
    'rotate-in': 'pres-anim-rotate-in',
    shake: 'pres-anim-shake',
    'blur-reveal': 'pres-anim-blur-reveal',
  };

  return (
    <Tag
      className={`${animClassMap[animation]} ${className}`}
      style={{ ...style, animationDelay: `${delayMs}ms` }}
    >
      {text}
    </Tag>
  );
}
