import { ArrowRight, Play } from 'lucide-react';
import { motion } from 'motion/react';
import { FINAL_MAQUETTE_CONFIG } from './presentationConfig';

interface EnterGameButtonProps {
  onClick: () => void;
  reducedMotion: boolean;
  label?: string;
}

/**
 * Hero CTA shown after the full 3D maquette reveal.
 * Includes elastic entrance, sweeping light sheen, soft pulse, and crisp hover/press feedback.
 */
export function EnterGameButton({
  onClick,
  reducedMotion,
  label = FINAL_MAQUETTE_CONFIG.ctaLabel,
}: EnterGameButtonProps) {
  return (
    <motion.button
      type="button"
      onClick={onClick}
      initial={reducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.72, y: 20 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      transition={{ duration: reducedMotion ? 0.25 : 0.62, ease: [0.22, 1, 0.36, 1] }}
      className={`pointer-events-auto relative overflow-hidden inline-flex items-center justify-center gap-3 px-7 sm:px-10 py-4 sm:py-4.5 min-h-[54px] sm:min-h-[60px] rounded-full font-[var(--font-display)] font-bold text-sm sm:text-lg tracking-wide text-[#041221] bg-gradient-to-r from-[#4ade80] via-[#facc15] to-[#38bdf8] border-2 border-white/85 hover:brightness-110 active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#facc15] cursor-pointer whitespace-nowrap ${
        reducedMotion ? 'shadow-2xl' : 'pres-cta-pulse'
      }`}
    >
      {/* Sweeping metallic highlight sheen */}
      {!reducedMotion && (
        <span
          aria-hidden="true"
          className="pres-sheen pointer-events-none absolute inset-y-0 w-1/3 bg-gradient-to-r from-transparent via-white/55 to-transparent"
        />
      )}
      <Play className="relative z-10 w-5 h-5 fill-current shrink-0" aria-hidden="true" />
      <span className="relative z-10">{label}</span>
      <ArrowRight className="relative z-10 w-5 h-5 shrink-0" aria-hidden="true" />
    </motion.button>
  );
}
