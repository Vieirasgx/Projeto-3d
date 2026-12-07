import { FormEvent, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  ArrowLeft,
  ArrowRight,
  Compass,
  Palette,
  Play,
  User,
  UserRound,
  X,
} from 'lucide-react';
import {
  AVATAR_COLORS,
  AVATAR_SKIN_TONES,
  AvatarGender,
  DEFAULT_SKIN_COLOR,
  RoleMode,
} from '../scene/data';
import { AvatarPreview3D } from './AvatarPreview3D';

interface StudentJoinModalProps {
  open: boolean;
  canCancel: boolean;
  role: RoleMode;
  roomId: string;
  initialColor?: string;
  initialSkinColor?: string;
  initialGender?: AvatarGender;
  onChangePreview?: (color: string, gender: AvatarGender, skinColor: string) => void;
  onJoin: (options: {
    name: string;
    color: string;
    skinColor: string;
    gender: AvatarGender;
    startTour: boolean;
  }) => void;
  onCancel: () => void;
}

type SetupStep = 'gender' | 'customize';

/**
 * Reorganized 2-step character creation flow:
 * - Step 1: Clean selection between Masculino and Feminino (before showing 3D model)
 * - Step 2: Live interactive 3D preview with skin tone, shirt color, custom picker & name
 */
export function StudentJoinModal({
  open,
  canCancel,
  role,
  roomId,
  initialColor = AVATAR_COLORS[0],
  initialSkinColor = DEFAULT_SKIN_COLOR,
  initialGender = 'masculino',
  onChangePreview,
  onJoin,
  onCancel,
}: StudentJoinModalProps) {
  const prefersReduced = useReducedMotion() ?? false;
  const [step, setStep] = useState<SetupStep>('gender');
  const [name, setName] = useState('');
  const [color, setColor] = useState(initialColor);
  const [skinColor, setSkinColor] = useState(initialSkinColor);
  const [gender, setGender] = useState<AvatarGender>(initialGender);

  const wasOpenRef = useRef(false);

  // Initialize state and reset to Step 1 ONLY when transitioning from closed -> open,
  // so selecting a gender, skin tone, or shirt color never kicks the player back to Step 1.
  useEffect(() => {
    if (open && !wasOpenRef.current) {
      setStep('gender');
      setName('');
      setColor(initialColor);
      setSkinColor(initialSkinColor);
      setGender(initialGender);
    }
    wasOpenRef.current = open;
  }, [open, initialColor, initialSkinColor, initialGender]);

  if (!open) return null;

  const updateColor = (next: string) => {
    setColor(next);
    onChangePreview?.(next, gender, skinColor);
  };

  const updateSkin = (next: string) => {
    setSkinColor(next);
    onChangePreview?.(color, gender, next);
  };

  const updateGender = (next: AvatarGender) => {
    setGender(next);
    onChangePreview?.(color, next, skinColor);
  };

  const chooseGenderAndAdvance = (next: AvatarGender) => {
    updateGender(next);
    setStep('customize');
  };

  const submitEntry = (startTour: boolean) => {
    const cleaned = name.trim().slice(0, 18) || (role === 'apresentador' ? 'Apresentador' : 'Visitante');
    onJoin({ name: cleaned, color, skinColor, gender, startTour });
    setName('');
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    submitEntry(false);
  };

  const activeSkinLabel =
    AVATAR_SKIN_TONES.find((t) => t.hex.toLowerCase() === skinColor.toLowerCase())?.label ??
    'Personalizado';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={step === 'gender' ? 'Escolha o personagem' : 'Personalize seu personagem'}
      className="fixed inset-0 z-[60] bg-[#040d08]/82 flex items-center justify-center p-4"
    >
      <motion.div
        initial={prefersReduced ? false : { opacity: 0, scale: 0.96, y: 12 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ duration: 0.25, ease: 'easeOut' }}
        className="w-full max-w-md max-h-[92dvh] overflow-y-auto rounded-2xl bg-[#0b1b13] border border-[#d6ccb4]/32 text-[#f5efe2] shadow-[0_26px_64px_rgba(0,0,0,0.68)] p-5"
      >
        {/* Header with step indicator */}
        <div className="flex items-start justify-between gap-3 pb-3.5 border-b border-[#d6ccb4]/18">
          <div className="min-w-0">
            <div className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#e9c46a]">
              Etapa {step === 'gender' ? '1 de 2' : '2 de 2'}
              {roomId && roomId !== 'escola' ? ` · Sala ${roomId}` : ''}
            </div>
            <h2 className="font-[var(--font-display)] font-extrabold text-lg sm:text-xl leading-tight mt-0.5 text-[#f5efe2]">
              {step === 'gender' ? 'Escolha seu personagem' : 'Personalize seu personagem'}
            </h2>
            <p className="text-xs text-[#a7b5ab] mt-0.5">
              {step === 'gender'
                ? 'Selecione o modelo base para visualizar e personalizar em 3D.'
                : 'Ajuste o tom de pele, a cor da camiseta e seu nome.'}
            </p>
          </div>
          <button
            type="button"
            onClick={onCancel}
            aria-label={canCancel ? 'Fechar seleção' : 'Voltar à tela inicial'}
            className="w-8 h-8 rounded-lg flex items-center justify-center text-[#b7c4ba] hover:text-[#f5efe2] hover:bg-white/10 transition-colors cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <AnimatePresence mode="wait">
          {step === 'gender' ? (
            <motion.div
              key="step-gender"
              initial={prefersReduced ? false : { opacity: 0, x: -12 }}
              animate={{ opacity: 1, x: 0 }}
              exit={prefersReduced ? undefined : { opacity: 0, x: -12 }}
              transition={{ duration: 0.2 }}
              className="pt-5 space-y-4"
            >
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => chooseGenderAndAdvance('masculino')}
                  className={`group flex flex-col items-center text-center gap-3 p-5 rounded-2xl border transition-all cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#4ade80] ${
                    gender === 'masculino'
                      ? 'bg-[#153124] border-[#86efac]/70 shadow-[0_10px_28px_rgba(0,0,0,0.35)]'
                      : 'bg-[#0f2218] border-[#d6ccb4]/24 hover:border-[#86efac]/50 hover:bg-[#142c20]'
                  }`}
                >
                  <div className="w-16 h-16 rounded-2xl bg-[#214a36] border border-[#86efac]/40 flex items-center justify-center text-[#86efac] transition-transform duration-200 group-hover:scale-105">
                    <User className="w-8 h-8" aria-hidden="true" />
                  </div>
                  <div>
                    <div className="font-[var(--font-display)] font-extrabold text-base text-[#f5efe2]">
                      Masculino
                    </div>
                    <p className="text-[11px] text-[#a7b5ab] mt-0.5 leading-snug">
                      Camiseta, calça cargo e cabelo curto
                    </p>
                  </div>
                  <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#86efac] group-hover:translate-x-0.5 transition-transform">
                    Escolher <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => chooseGenderAndAdvance('feminino')}
                  className={`group flex flex-col items-center text-center gap-3 p-5 rounded-2xl border transition-all cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#4ade80] ${
                    gender === 'feminino'
                      ? 'bg-[#153124] border-[#e9c46a]/75 shadow-[0_10px_28px_rgba(0,0,0,0.35)]'
                      : 'bg-[#0f2218] border-[#d6ccb4]/24 hover:border-[#e9c46a]/55 hover:bg-[#142c20]'
                  }`}
                >
                  <div className="w-16 h-16 rounded-2xl bg-[#2c3f2e] border border-[#e9c46a]/45 flex items-center justify-center text-[#e9c46a] transition-transform duration-200 group-hover:scale-105">
                    <UserRound className="w-8 h-8" aria-hidden="true" />
                  </div>
                  <div>
                    <div className="font-[var(--font-display)] font-extrabold text-base text-[#f5efe2]">
                      Feminino
                    </div>
                    <p className="text-[11px] text-[#a7b5ab] mt-0.5 leading-snug">
                      Blusa, calça cargo clara e cabelo longo
                    </p>
                  </div>
                  <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#e9c46a] group-hover:translate-x-0.5 transition-transform">
                    Escolher <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </span>
                </button>
              </div>

              <button
                type="button"
                onClick={onCancel}
                className="w-full py-2.5 rounded-xl border border-[#d6ccb4]/22 text-xs font-semibold text-[#b7c4ba] hover:text-[#f5efe2] hover:bg-white/5 transition-colors cursor-pointer"
              >
                {canCancel ? 'Cancelar' : 'Voltar à tela inicial'}
              </button>
            </motion.div>
          ) : (
            <motion.form
              key="step-customize"
              onSubmit={handleSubmit}
              initial={prefersReduced ? false : { opacity: 0, x: 14 }}
              animate={{ opacity: 1, x: 0 }}
              exit={prefersReduced ? undefined : { opacity: 0, x: 14 }}
              transition={{ duration: 0.22 }}
              className="pt-4 space-y-4"
            >
              {/* Live 3D Avatar Preview (now ONLY shown after choosing gender!) */}
              <div className="space-y-2">
                <AvatarPreview3D
                  gender={gender}
                  color={color}
                  skinColor={skinColor}
                  heightClass="h-48 sm:h-52"
                />
                <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-[#08130d] border border-[#d6ccb4]/18">
                  {(
                    [
                      { id: 'masculino', label: 'Masculino' },
                      { id: 'feminino', label: 'Feminino' },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => updateGender(opt.id)}
                      className={`py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                        gender === opt.id
                          ? 'bg-[#2d6a4f] text-[#f5efe2] border border-[#86efac]/45'
                          : 'text-[#a7b5ab] hover:text-[#f5efe2]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Player Name */}
              <div className="space-y-1">
                <label htmlFor="player-name-input" className="text-xs font-bold text-[#e6e0d0]">
                  Seu nome
                </label>
                <input
                  id="player-name-input"
                  type="text"
                  maxLength={18}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Ex.: Ana, Lucas, Prof. Carla"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#08130d] border border-[#d6ccb4]/26 text-sm text-[#f5efe2] placeholder:text-[#7f8f84] focus:outline-none focus:border-[#86efac]"
                />
              </div>

              {/* Skin Tone Selector */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-[#e6e0d0]">Tom de pele</span>
                  <span className="text-[11px] font-medium text-[#b7c4ba]">{activeSkinLabel}</span>
                </div>
                <div className="flex items-center gap-2 flex-wrap">
                  {AVATAR_SKIN_TONES.map((tone) => {
                    const active = skinColor.toLowerCase() === tone.hex.toLowerCase();
                    return (
                      <button
                        key={tone.hex}
                        type="button"
                        onClick={() => updateSkin(tone.hex)}
                        title={tone.label}
                        aria-label={`Tom de pele ${tone.label}`}
                        aria-pressed={active}
                        className={`w-8 h-8 rounded-full border-2 transition-transform cursor-pointer ${
                          active
                            ? 'border-[#86efac] scale-110 shadow-[0_0_0_2px_rgba(11,27,19,1),0_0_0_4px_rgba(134,239,172,0.55)]'
                            : 'border-[#d6ccb4]/35 hover:scale-105'
                        }`}
                        style={{ backgroundColor: tone.hex }}
                      />
                    );
                  })}
                </div>
              </div>

              {/* Shirt Color Selector */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-[#e6e0d0]">Cor da camiseta</span>
                  <label className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#86efac] cursor-pointer hover:underline">
                    <Palette className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Outra cor</span>
                    <input
                      type="color"
                      value={color}
                      onChange={(e) => updateColor(e.target.value)}
                      className="sr-only"
                    />
                  </label>
                </div>
                <div className="flex items-center gap-2 flex-wrap">
                  {AVATAR_COLORS.map((hex) => {
                    const active = color.toLowerCase() === hex.toLowerCase();
                    return (
                      <button
                        key={hex}
                        type="button"
                        onClick={() => updateColor(hex)}
                        aria-label={`Selecionar cor ${hex}`}
                        aria-pressed={active}
                        className={`w-7 h-7 rounded-full border-2 transition-transform cursor-pointer ${
                          active
                            ? 'border-[#e9c46a] scale-110 shadow-[0_0_0_2px_rgba(11,27,19,1),0_0_0_4px_rgba(233,196,106,0.6)]'
                            : 'border-[#d6ccb4]/35 hover:scale-105'
                        }`}
                        style={{ backgroundColor: hex }}
                      />
                    );
                  })}
                </div>
              </div>

              {/* Action buttons */}
              <div className="pt-2 space-y-2">
                <button
                  type="submit"
                  className="w-full inline-flex items-center justify-center gap-2 py-3 rounded-xl bg-gradient-to-b from-[#3b8c58] to-[#235737] hover:from-[#449d64] hover:to-[#296340] text-[#f8f5ec] border border-[#bbf7d0]/50 font-[var(--font-display)] font-extrabold text-sm tracking-[0.06em] uppercase shadow-lg transition-colors cursor-pointer"
                >
                  <Play className="w-4 h-4 fill-current text-[#e9c46a]" aria-hidden="true" />
                  <span>Confirmar e entrar</span>
                </button>

                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setStep('gender')}
                    className="inline-flex items-center justify-center gap-1.5 py-2 rounded-xl border border-[#d6ccb4]/24 text-xs font-semibold text-[#c5d0c7] hover:text-[#f5efe2] hover:bg-white/5 transition-colors cursor-pointer"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Voltar</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => submitEntry(true)}
                    className="inline-flex items-center justify-center gap-1.5 py-2 rounded-xl border border-[#86efac]/32 bg-[#12291d] text-xs font-semibold text-[#d1fae5] hover:bg-[#193627] transition-colors cursor-pointer"
                  >
                    <Compass className="w-3.5 h-3.5 text-[#86efac]" aria-hidden="true" />
                    <span>Entrar com tour</span>
                  </button>
                </div>
              </div>
            </motion.form>
          )}
        </AnimatePresence>
      </motion.div>
    </div>
  );
}
