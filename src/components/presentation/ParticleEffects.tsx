import { useEffect, useRef } from 'react';
import type { ParticlePreset } from './presentationConfig';

interface ParticleEffectsProps {
  preset: ParticlePreset;
  /** Incrementing signal that triggers a colorful celebratory burst near center. */
  burstSeq: number;
  paused: boolean;
  lowPerf: boolean;
  reducedMotion: boolean;
}

type ParticleShape = 'orb' | 'leaf' | 'star' | 'dust';

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  rot: number;
  vrot: number;
  alpha: number;
  baseAlpha: number;
  color: string;
  shape: ParticleShape;
  phase: number;
  life?: number;
  maxLife?: number;
}

const PRESET_PALETTES: Record<
  ParticlePreset,
  { colors: string[]; shapes: ParticleShape[]; count: number; speed: number }
> = {
  intro: {
    colors: ['#facc15', '#4ade80', '#38bdf8', '#ffffff'],
    shapes: ['star', 'orb', 'dust'],
    count: 42,
    speed: 1.0,
  },
  'classroom-b': {
    colors: ['#4ade80', '#facc15', '#e2f8ea', '#bae6fd'],
    shapes: ['dust', 'orb', 'star'],
    count: 28,
    speed: 0.72,
  },
  'classroom-a': {
    colors: ['#38bdf8', '#facc15', '#e0f2fe', '#86efac'],
    shapes: ['dust', 'star', 'orb'],
    count: 28,
    speed: 0.75,
  },
  leaves: {
    colors: ['#22c55e', '#4ade80', '#84cc16', '#facc15'],
    shapes: ['leaf', 'leaf', 'dust', 'orb'],
    count: 34,
    speed: 1.05,
  },
  'garden-gold': {
    colors: ['#facc15', '#4ade80', '#fde047', '#ffffff'],
    shapes: ['leaf', 'star', 'orb', 'dust'],
    count: 38,
    speed: 0.9,
  },
  'garden-sky': {
    colors: ['#38bdf8', '#4ade80', '#a7f3d0', '#facc15'],
    shapes: ['leaf', 'orb', 'dust', 'star'],
    count: 34,
    speed: 0.85,
  },
  finale: {
    colors: ['#facc15', '#4ade80', '#38bdf8', '#ffffff', '#fde047'],
    shapes: ['star', 'orb', 'leaf', 'dust'],
    count: 46,
    speed: 0.82,
  },
};

function spawnAmbient(w: number, h: number, preset: ParticlePreset): Particle {
  const cfg = PRESET_PALETTES[preset];
  const shape = cfg.shapes[Math.floor(Math.random() * cfg.shapes.length)];
  const color = cfg.colors[Math.floor(Math.random() * cfg.colors.length)];
  const isLeaf = shape === 'leaf';
  const size = isLeaf
    ? 6 + Math.random() * 8
    : shape === 'star'
      ? 3 + Math.random() * 4.5
      : shape === 'orb'
        ? 2.2 + Math.random() * 4.5
        : 1.4 + Math.random() * 2.4;

  const baseAlpha = isLeaf
    ? 0.55 + Math.random() * 0.35
    : shape === 'dust'
      ? 0.28 + Math.random() * 0.32
      : 0.45 + Math.random() * 0.45;

  return {
    x: Math.random() * w,
    y: Math.random() * h,
    vx: isLeaf
      ? (18 + Math.random() * 34) * cfg.speed
      : ((Math.random() - 0.5) * 18) * cfg.speed,
    vy: isLeaf
      ? (14 + Math.random() * 26) * cfg.speed
      : (-(8 + Math.random() * 18)) * cfg.speed,
    size,
    rot: Math.random() * Math.PI * 2,
    vrot: (Math.random() - 0.5) * (isLeaf ? 2.4 : 1.1),
    alpha: baseAlpha,
    baseAlpha,
    color,
    shape,
    phase: Math.random() * Math.PI * 2,
  };
}

function drawFourPointStar(ctx: CanvasRenderingContext2D, r: number) {
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const angle = (i * Math.PI) / 4;
    const rad = i % 2 === 0 ? r : r * 0.32;
    const sx = Math.cos(angle) * rad;
    const sy = Math.sin(angle) * rad;
    if (i === 0) ctx.moveTo(sx, sy);
    else ctx.lineTo(sx, sy);
  }
  ctx.closePath();
  ctx.fill();
}

function drawLeaf(ctx: CanvasRenderingContext2D, s: number) {
  ctx.beginPath();
  ctx.moveTo(-s, 0);
  ctx.quadraticCurveTo(0, -s * 0.72, s, 0);
  ctx.quadraticCurveTo(0, s * 0.72, -s, 0);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.28)';
  ctx.lineWidth = Math.max(0.7, s * 0.1);
  ctx.beginPath();
  ctx.moveTo(-s * 0.75, 0);
  ctx.lineTo(s * 0.75, 0);
  ctx.stroke();
}

/**
 * Lightweight Canvas 2D particle overlay rendering glowing lights, floating
 * botanical leaves, twinkling stars, dust motes, and radial celebratory bursts.
 */
export function ParticleEffects({
  preset,
  burstSeq,
  paused,
  lowPerf,
  reducedMotion,
}: ParticleEffectsProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const ambientRef = useRef<Particle[]>([]);
  const burstsRef = useRef<Particle[]>([]);
  const presetRef = useRef<ParticlePreset>(preset);
  const pausedRef = useRef(paused);
  const lowPerfRef = useRef(lowPerf);
  const lastBurstSeqRef = useRef(burstSeq);

  presetRef.current = preset;
  pausedRef.current = paused;
  lowPerfRef.current = lowPerf;

  // Rebuild ambient particle pool gently when preset changes
  useEffect(() => {
    if (reducedMotion) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const w = canvas.clientWidth || window.innerWidth;
    const h = canvas.clientHeight || window.innerHeight;
    const cfg = PRESET_PALETTES[preset];
    const targetCount = Math.max(
      5,
      Math.round(cfg.count * (lowPerf ? 0.28 : window.innerWidth < 768 ? 0.42 : 0.58))
    );
    const pool: Particle[] = [];
    for (let i = 0; i < targetCount; i++) {
      pool.push(spawnAmbient(w, h, preset));
    }
    ambientRef.current = pool;
  }, [preset, lowPerf, reducedMotion]);

  // Spawn colorful radial burst on burstSeq increment
  useEffect(() => {
    if (reducedMotion || burstSeq === lastBurstSeqRef.current) return;
    lastBurstSeqRef.current = burstSeq;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const w = canvas.clientWidth || window.innerWidth;
    const h = canvas.clientHeight || window.innerHeight;
    const cx = w * 0.5;
    const cy = h * 0.44;
    const count = lowPerf ? 10 : window.innerWidth < 768 ? 16 : 24;
    const colors = ['#facc15', '#4ade80', '#e9c46a', '#f4efe4', '#84cc16'];
    const shapes: ParticleShape[] = ['star', 'orb', 'leaf'];
    for (let i = 0; i < count; i++) {
      const ang = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.25;
      const spd = 95 + Math.random() * 210;
      const maxLife = 0.7 + Math.random() * 0.5;
      burstsRef.current.push({
        x: cx + (Math.random() - 0.5) * 24,
        y: cy + (Math.random() - 0.5) * 16,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 40,
        size: 3.2 + Math.random() * 4.6,
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 6,
        alpha: 0.92,
        baseAlpha: 0.92,
        color: colors[i % colors.length],
        shape: shapes[i % shapes.length],
        phase: Math.random() * Math.PI * 2,
        life: 0,
        maxLife,
      });
    }
    if (burstsRef.current.length > 56) {
      burstsRef.current.splice(0, burstsRef.current.length - 56);
    }
  }, [burstSeq, lowPerf, reducedMotion]);

  useEffect(() => {
    if (reducedMotion) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let lastTs = performance.now();
    let width = 0;
    let height = 0;
    let hidden = document.hidden;

    let curDpr = 1;
    const syncSize = () => {
      curDpr = lowPerfRef.current ? 1 : Math.min(window.devicePixelRatio || 1, 1.25);
      width = Math.max(1, window.innerWidth);
      height = Math.max(1, window.innerHeight);
      canvas.width = Math.round(width * curDpr);
      canvas.height = Math.round(height * curDpr);
      ctx.setTransform(curDpr, 0, 0, curDpr, 0, 0);
    };

    syncSize();
    window.addEventListener('resize', syncSize);

    const drawParticle = (p: Particle) => {
      if (p.alpha <= 0.01) return;
      ctx.globalAlpha = p.alpha > 1 ? 1 : p.alpha;
      ctx.fillStyle = p.color;
      if (p.shape === 'leaf' || p.shape === 'star') {
        const c = Math.cos(p.rot) * curDpr;
        const s = Math.sin(p.rot) * curDpr;
        ctx.setTransform(c, s, -s, c, p.x * curDpr, p.y * curDpr);
        if (p.shape === 'leaf') drawLeaf(ctx, p.size);
        else drawFourPointStar(ctx, p.size);
      } else {
        ctx.setTransform(curDpr, 0, 0, curDpr, p.x * curDpr, p.y * curDpr);
        ctx.beginPath();
        ctx.arc(0, 0, p.size, 0, Math.PI * 2);
        ctx.fill();
      }
    };

    const stopLoop = () => {
      if (rafId) {
        window.cancelAnimationFrame(rafId);
        rafId = 0;
      }
    };

    const tick = (now: number) => {
      rafId = 0;
      if (hidden || pausedRef.current) return;

      const rawDt = (now - lastTs) / 1000;
      // Gently cap particles to ~30fps on low-end / Chromebook devices
      if (lowPerfRef.current && rawDt < 0.031) {
        rafId = window.requestAnimationFrame(tick);
        return;
      }
      lastTs = now;
      const dt = Math.min(0.05, Math.max(0, rawDt));

      ctx.setTransform(curDpr, 0, 0, curDpr, 0, 0);
      ctx.clearRect(0, 0, width, height);
      const t = now * 0.001;

      const pool = ambientRef.current;
      for (let i = 0; i < pool.length; i++) {
        const p = pool[i];
        const sway =
          p.shape === 'leaf'
            ? Math.sin(t * 2.2 + p.phase) * 24
            : Math.sin(t * 1.4 + p.phase) * 7;
        p.x += (p.vx + sway) * dt;
        p.y += p.vy * dt;
        p.rot += p.vrot * dt;
        p.alpha = p.baseAlpha * (0.65 + 0.35 * Math.sin(t * 2.6 + p.phase));

        const pad = 22;
        if (p.x > width + pad) p.x = -pad;
        if (p.x < -pad) p.x = width + pad;
        if (p.y > height + pad) {
          p.y = -pad;
          p.x = Math.random() * width;
        }
        if (p.y < -pad) {
          p.y = height + pad;
          p.x = Math.random() * width;
        }
        drawParticle(p);
      }

      const bursts = burstsRef.current;
      for (let i = bursts.length - 1; i >= 0; i--) {
        const b = bursts[i];
        b.life = (b.life ?? 0) + dt;
        const maxL = b.maxLife ?? 1;
        if (b.life >= maxL) {
          bursts.splice(i, 1);
          continue;
        }
        const u = b.life / maxL;
        b.vx *= Math.pow(0.24, dt);
        b.vy = b.vy * Math.pow(0.32, dt) + 185 * dt;
        b.x += b.vx * dt;
        b.y += b.vy * dt;
        b.rot += b.vrot * dt;
        b.alpha = (1 - u) * (1 - u) * b.baseAlpha;
        drawParticle(b);
      }

      rafId = window.requestAnimationFrame(tick);
    };

    const startLoop = () => {
      if (rafId || hidden || pausedRef.current) return;
      lastTs = performance.now();
      rafId = window.requestAnimationFrame(tick);
    };

    const onVisChange = () => {
      hidden = document.hidden;
      if (hidden) stopLoop();
      else startLoop();
    };
    document.addEventListener('visibilitychange', onVisChange);

    startLoop();

    return () => {
      stopLoop();
      window.removeEventListener('resize', syncSize);
      document.removeEventListener('visibilitychange', onVisChange);
      ambientRef.current = [];
      burstsRef.current = [];
    };
  }, [reducedMotion, paused]);

  if (reducedMotion) return null;

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="fixed inset-0 z-10 pointer-events-none w-full h-full"
    />
  );
}
