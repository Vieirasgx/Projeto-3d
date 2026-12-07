import { ChangeEvent, useEffect, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  Award,
  BookOpen,
  CheckCircle2,
  Droplets,
  Heart,
  ImagePlus,
  PenLine,
  Recycle,
  RefreshCw,
  Shield,
  Sprout,
  Star,
  Trash2,
  Trophy,
  UserRound,
  X,
} from 'lucide-react';
import {
  COMPOST_SORT_ITEMS,
  CompostSortItem,
  DEFAULT_EXHIBITION_IMAGES,
  EXHIBITION_IMAGE_CLEARED,
  EXHIBITION_PROJECTS,
  PLANTS,
  POIS,
  PROERD_STEPS,
  PROERD_THEMES,
  PROERD_TIPS,
  TEACHER_TRIBUTES,
  TEACHER_TRIBUTE_MESSAGE,
  TEACHER_TRIBUTE_RESERVED_SLOTS,
  TEACHER_TRIBUTE_TITLE,
  TOUR_STOPS,
  resolveExhibitionImage,
} from '../scene/data';

export type ModalState =
  | { type: 'tire'; index: number; currentAdoption: string | null }
  | { type: 'water_tower' }
  | { type: 'chalkboard'; currentText: string }
  | { type: 'exhibition'; projectId: string }
  | { type: 'compost_challenge' }
  | { type: 'proerd'; pledged: boolean }
  | { type: 'ranking' }
  | { type: 'teachers' }
  | { type: 'certificate'; playerName: string; score: number; goals: number; stampsCount: number }
  | { type: 'tour_question'; stopIndex: number; tourPoints: number }
  | {
      type: 'tour_feedback';
      stopIndex: number;
      correct: boolean;
      explanation: string;
      tourPoints: number;
    }
  | { type: 'tour_done'; tourPoints: number }
  | { type: 'explorer_done' }
  | null;

interface RankingRow {
  key?: string;
  name: string;
  color: string;
  score: number;
  goals?: number;
}

interface InfoModalProps {
  modal: ModalState;
  isAdmin?: boolean;
  exhibitionLikes?: Record<string, number>;
  exhibitionImages?: Record<string, string>;
  likedProjects?: string[];
  rankingEntries?: RankingRow[];
  currentPlayerName?: string;
  onClose: () => void;
  onAdoptTire: (index: number, name: string) => void;
  onWriteChalkboard: (text: string) => void;
  onLikeExhibition?: (projectId: string) => void;
  onSetExhibitionImage?: (projectId: string, dataUrl: string) => void;
  onCompostChallengeComplete?: (correctCount: number) => void;
  onQuickCompostAdd?: () => void;
  onCompleteProerdPledge?: () => void;
  onAnswerTour: (stopIndex: number, optionIndex: number) => void;
  onNextTourStop: (nextIndex: number) => void;
}

function compressExhibitionImage(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Falha ao ler arquivo'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Imagem inválida'));
      img.onload = () => {
        const maxSide = 768;
        const scale = Math.min(1, maxSide / Math.max(img.width, img.height, 1));
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Canvas indisponível'));
          return;
        }
        ctx.fillStyle = '#f5efe2';
        ctx.fillRect(0, 0, w, h);
        ctx.drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL('image/jpeg', 0.78));
      };
      img.src = String(reader.result || '');
    };
    reader.readAsDataURL(file);
  });
}

export function InfoModal({
  modal,
  isAdmin = false,
  exhibitionLikes = {},
  exhibitionImages = {},
  likedProjects = [],
  rankingEntries = [],
  currentPlayerName = '',
  onClose,
  onAdoptTire,
  onWriteChalkboard,
  onLikeExhibition,
  onSetExhibitionImage,
  onCompostChallengeComplete,
  onQuickCompostAdd,
  onCompleteProerdPledge,
  onAnswerTour,
  onNextTourStop,
}: InfoModalProps) {
  const prefersReduced = useReducedMotion() ?? false;
  const [adoptInput, setAdoptInput] = useState('');
  const [editingAdoption, setEditingAdoption] = useState(false);
  const [chalkInput, setChalkInput] = useState('');
  const [compostQuizItems, setCompostQuizItems] = useState<CompostSortItem[]>([]);
  const [compostStep, setCompostStep] = useState(0);
  const [compostCorrect, setCompostCorrect] = useState(0);
  const [compostFeedback, setCompostFeedback] = useState<string | null>(null);
  const [compostDone, setCompostDone] = useState(false);
  const [imageUploadError, setImageUploadError] = useState<string | null>(null);
  const [proerdTipIdx, setProerdTipIdx] = useState(0);
  const [proerdThemeId, setProerdThemeId] = useState<string>(PROERD_THEMES[0]?.id ?? 'prevencao');

  useEffect(() => {
    if (modal?.type === 'tire') {
      setAdoptInput(modal.currentAdoption || '');
      setEditingAdoption(false);
    } else if (modal?.type === 'chalkboard') {
      setChalkInput(modal.currentText || '');
    } else if (modal?.type === 'exhibition') {
      setImageUploadError(null);
    } else if (modal?.type === 'proerd') {
      setProerdThemeId(PROERD_THEMES[0]?.id ?? 'prevencao');
    } else if (modal?.type === 'compost_challenge') {
      const shuffled = [...COMPOST_SORT_ITEMS].sort(() => Math.random() - 0.5).slice(0, 3);
      setCompostQuizItems(shuffled);
      setCompostStep(0);
      setCompostCorrect(0);
      setCompostFeedback(null);
      setCompostDone(false);
    }
  }, [modal]);

  useEffect(() => {
    if (!modal) return;
    const openedAt = performance.now();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
        return;
      }
      if ((e.key === 'e' || e.key === 'E') && !e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey) {
        if (performance.now() - openedAt < 220) return;
        const target = e.target as HTMLElement | null;
        if (
          target &&
          (target.tagName === 'INPUT' ||
            target.tagName === 'TEXTAREA' ||
            target.tagName === 'SELECT' ||
            target.isContentEditable)
        ) {
          return;
        }
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [modal, onClose]);

  const exhibitionProject =
    modal?.type === 'exhibition'
      ? EXHIBITION_PROJECTS.find((p) => p.id === modal.projectId) || EXHIBITION_PROJECTS[0]
      : null;

  const activeProerdTheme =
    PROERD_THEMES.find((t) => t.id === proerdThemeId) || PROERD_THEMES[0];

  const handleAnswerCompost = (choiceIsOrganic: boolean) => {
    const item = compostQuizItems[compostStep];
    if (!item || compostDone) return;
    const right = choiceIsOrganic === item.organic;
    const nextCorrect = right ? compostCorrect + 1 : compostCorrect;
    setCompostCorrect(nextCorrect);
    setCompostFeedback(right ? `Certo! ${item.reason}` : `Ops! ${item.reason}`);

    if (compostStep + 1 >= compostQuizItems.length) {
      setCompostDone(true);
      onCompostChallengeComplete?.(nextCorrect);
    } else {
      setCompostStep((s) => s + 1);
    }
  };

  const modalEyebrow = modal
    ? modal.type === 'proerd'
      ? 'Espaço PROERD · Conscientização'
      : modal.type === 'ranking'
        ? 'Muro Leste · Pontuação Real'
        : modal.type === 'teachers'
          ? 'Espaço de Reconhecimento · Gratidão'
          : modal.type === 'tire'
            ? 'Horta de Pneus'
            : modal.type === 'water_tower'
              ? 'Irrigação Sustentável'
              : modal.type === 'chalkboard'
                ? 'Sala de Aula Interativa'
                : modal.type === 'exhibition'
                  ? 'Galeria da Escola'
                  : modal.type === 'compost_challenge'
                    ? 'Atividade Prática'
                    : modal.type === 'certificate'
                      ? 'Cultivando o Futuro'
                      : modal.type === 'explorer_done'
                        ? 'Passaporte Completo'
                        : 'Quiz Educativo'
    : '';

  return (
    <AnimatePresence>
      {modal && (
        <motion.div
          key="info-modal-backdrop"
          onPointerDown={(e) => {
            if (e.target === e.currentTarget) onClose();
          }}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.16 }}
          className="fixed inset-0 z-40 flex items-start sm:items-center justify-center p-3 sm:p-5 pt-14 sm:pt-5 bg-[#040c08]/62 overflow-y-auto"
        >
          <motion.div
            key={`info-modal-${modal.type}`}
            role="dialog"
            aria-modal="true"
            onPointerDown={(e) => e.stopPropagation()}
            initial={prefersReduced ? { opacity: 0 } : { opacity: 0, y: 14, scale: 0.97 }}
            animate={prefersReduced ? { opacity: 1 } : { opacity: 1, y: 0, scale: 1 }}
            exit={prefersReduced ? { opacity: 0 } : { opacity: 0, y: 10, scale: 0.97 }}
            transition={{ duration: 0.2, ease: 'easeOut' }}
            className={`w-full ${
              modal.type === 'proerd' || modal.type === 'teachers' ? 'max-w-2xl' : 'max-w-lg'
            } max-h-[calc(100dvh-4.25rem)] overflow-y-auto bg-[#f5efe2] dark:bg-[#0b1b13] text-[#14251b] dark:text-[#f5efe2] border border-[#2d6a4f]/35 dark:border-[#d6ccb4]/35 rounded-2xl p-5 shadow-[0_24px_60px_rgba(3,10,6,0.72)]`}
          >
            {/* Header */}
            <div className="flex items-start justify-between gap-3 pb-3 border-b border-[#2d6a4f]/16 dark:border-[#d6ccb4]/18">
              <div className="min-w-0 space-y-0.5">
                <p className="text-[10.5px] font-bold uppercase tracking-wider text-[#2d6a4f] dark:text-[#e9c46a]">
                  {modalEyebrow}
                </p>
                <h3 className="font-[var(--font-display)] font-extrabold text-lg leading-snug flex items-center gap-2">
                  {modal.type === 'tire' && (
                    <Sprout className="w-5 h-5 text-[#2d6a4f] dark:text-[#86efac] shrink-0" />
                  )}
                  {modal.type === 'water_tower' && (
                    <Droplets className="w-5 h-5 text-[#2d6a4f] dark:text-[#86efac] shrink-0" />
                  )}
                  {modal.type === 'chalkboard' && (
                    <PenLine className="w-5 h-5 text-[#2d6a4f] dark:text-[#86efac] shrink-0" />
                  )}
                  {modal.type === 'exhibition' && (
                    <BookOpen className="w-5 h-5 text-[#2d6a4f] dark:text-[#86efac] shrink-0" />
                  )}
                  {modal.type === 'compost_challenge' && (
                    <Recycle className="w-5 h-5 text-[#8a5a2b] dark:text-[#e9c46a] shrink-0" />
                  )}
                  {modal.type === 'proerd' && (
                    <Shield className="w-5 h-5 text-[#b91c1c] dark:text-[#e9c46a] shrink-0" />
                  )}
                  {modal.type === 'ranking' && (
                    <Trophy className="w-5 h-5 text-[#b45309] dark:text-[#e9c46a] shrink-0" />
                  )}
                  {modal.type === 'teachers' && (
                    <Heart className="w-5 h-5 text-[#2d6a4f] dark:text-[#e9c46a] shrink-0" />
                  )}
                  {modal.type === 'certificate' && (
                    <Award className="w-5 h-5 text-[#b45309] dark:text-[#e9c46a] shrink-0" />
                  )}
                  <span className="truncate">
                    {modal.type === 'tire' && (
                      <>
                        Pneu {modal.index + 1}
                        {modal.currentAdoption ? ` · ${modal.currentAdoption}` : ''}
                      </>
                    )}
                    {modal.type === 'water_tower' && "Caixa d'Água da Horta"}
                    {modal.type === 'chalkboard' && 'Lousa da Sala de Aula'}
                    {modal.type === 'exhibition' &&
                      (exhibitionProject
                        ? `Quadro da ${exhibitionProject.room}`
                        : 'Quadro na Parede')}
                    {modal.type === 'compost_challenge' && 'Desafio da Composteira'}
                    {modal.type === 'proerd' && 'Leão Daren · PROERD'}
                    {modal.type === 'ranking' && 'Classificação Geral'}
                    {modal.type === 'teachers' && TEACHER_TRIBUTE_TITLE}
                    {modal.type === 'certificate' && 'Certificado de Visitante'}
                    {modal.type === 'tour_question' &&
                      `Parada ${modal.stopIndex + 1}/${TOUR_STOPS.length}: ${TOUR_STOPS[modal.stopIndex].n}`}
                    {modal.type === 'tour_feedback' &&
                      (modal.correct ? 'Certo! +10 pontos' : 'Quase lá!')}
                    {modal.type === 'tour_done' && 'Quiz concluído'}
                    {modal.type === 'explorer_done' && 'Explorador completo!'}
                  </span>
                </h3>
              </div>

              <button
                type="button"
                onClick={onClose}
                aria-label="Fechar janela"
                className="w-8 h-8 rounded-lg flex items-center justify-center bg-[#2d6a4f]/10 dark:bg-[#142e21] border border-[#2d6a4f]/20 dark:border-[#d6ccb4]/24 hover:bg-[#2d6a4f]/18 dark:hover:bg-[#1b3c2c] transition-colors cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Composter Quick-Sort Challenge */}
            {modal.type === 'compost_challenge' && (
              <div className="mt-4 space-y-3.5 text-sm">
                {!compostDone && compostQuizItems[compostStep] ? (
                  <>
                    <div className="flex items-center justify-between text-xs text-[#3b5244] dark:text-[#b7c4ba]">
                      <span>Separe o que vira adubo na composteira</span>
                      <span className="font-[var(--font-mono)] font-bold tabular-nums text-[#2d6a4f] dark:text-[#86efac]">
                        {compostStep + 1}/{compostQuizItems.length}
                      </span>
                    </div>

                    <motion.div
                      key={compostQuizItems[compostStep].label}
                      initial={prefersReduced ? false : { opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.16 }}
                      className="p-4 rounded-xl bg-[#e7e0ce] dark:bg-[#0d1f16] border border-[#2d6a4f]/20 dark:border-[#d6ccb4]/22 text-center"
                    >
                      <p className="font-[var(--font-display)] font-extrabold text-base">
                        {compostQuizItems[compostStep].label}
                      </p>
                    </motion.div>

                    {compostFeedback && (
                      <p className="text-xs font-semibold text-[#2d6a4f] dark:text-[#86efac] leading-relaxed">
                        {compostFeedback}
                      </p>
                    )}

                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => handleAnswerCompost(true)}
                        className="min-h-[44px] px-3 py-2.5 rounded-xl text-xs sm:text-sm font-bold bg-[#2d6a4f] hover:bg-[#388060] text-[#f5efe2] border border-[#86efac]/40 cursor-pointer transition-colors"
                      >
                        Vai na composteira
                      </button>
                      <button
                        type="button"
                        onClick={() => handleAnswerCompost(false)}
                        className="min-h-[44px] px-3 py-2.5 rounded-xl text-xs sm:text-sm font-bold bg-[#ebe4d3] dark:bg-[#13291e] border border-[#2d6a4f]/30 dark:border-[#d6ccb4]/28 hover:bg-[#dfd6c1] dark:hover:bg-[#1a3729] cursor-pointer transition-colors"
                      >
                        Reciclável / Outro
                      </button>
                    </div>
                  </>
                ) : (
                  <div className="space-y-3">
                    <div className="flex items-center gap-2 text-[#2d6a4f] dark:text-[#4ade80] font-bold">
                      <CheckCircle2 className="w-5 h-5 shrink-0" />
                      <span>
                        Você acertou {compostCorrect} de {compostQuizItems.length} itens!
                      </span>
                    </div>
                    {compostFeedback && (
                      <p className="text-xs text-[#3b5244] dark:text-[#b7c4ba] leading-relaxed">
                        {compostFeedback}
                      </p>
                    )}
                    <button
                      type="button"
                      onClick={onClose}
                      className="w-full min-h-[42px] rounded-xl text-xs font-bold bg-[#2d6a4f] hover:bg-[#388060] text-[#f5efe2] cursor-pointer transition-colors"
                    >
                      Concluir
                    </button>
                  </div>
                )}

                {onQuickCompostAdd && !compostDone && (
                  <div className="pt-2 border-t border-[#2d6a4f]/15 dark:border-[#d6ccb4]/16 flex justify-end">
                    <button
                      type="button"
                      onClick={() => {
                        onQuickCompostAdd();
                        onClose();
                      }}
                      className="text-xs font-semibold text-[#8a5a2b] dark:text-[#e9c46a] hover:underline cursor-pointer"
                    >
                      Apenas adicionar folhas secas (+4 pts)
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* Chalkboard Modal */}
            {modal.type === 'chalkboard' && (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (chalkInput.trim()) {
                    onWriteChalkboard(chalkInput.trim());
                    setChalkInput('');
                    onClose();
                  }
                }}
                className="mt-4 space-y-3 text-sm"
              >
                <p className="text-xs text-[#3b5244] dark:text-[#b7c4ba] leading-relaxed">
                  Escreva uma mensagem no quadro verde das salas principais para todos verem na maquete 3D.
                </p>
                <textarea
                  rows={3}
                  autoFocus
                  maxLength={120}
                  value={chalkInput}
                  onChange={(e) => setChalkInput(e.target.value)}
                  placeholder="Digite o texto no quadro..."
                  className="w-full px-3.5 py-2.5 rounded-xl text-sm bg-[#163122] text-[#f5efe2] placeholder-[#b7c4ba]/65 border border-[#86efac]/35 focus:outline-none focus:border-[#86efac]"
                />
                <div className="flex items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={onClose}
                    className="px-3.5 py-2 min-h-[38px] rounded-xl text-xs font-semibold hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 min-h-[38px] rounded-xl text-xs font-bold bg-[#2d6a4f] hover:bg-[#388060] text-[#f5efe2] border border-[#86efac]/40 cursor-pointer transition-colors"
                  >
                    Escrever na lousa
                  </button>
                </div>
              </form>
            )}

            {/* Exhibition Wall Frame */}
            {modal.type === 'exhibition' &&
              exhibitionProject &&
              (() => {
                const alreadyLiked = likedProjects.includes(exhibitionProject.id);
                const totalLikes = exhibitionLikes[exhibitionProject.id] ?? 0;
                const currentImage = resolveExhibitionImage(exhibitionProject.id, exhibitionImages);
                const isDefaultPhoto =
                  Boolean(DEFAULT_EXHIBITION_IMAGES[exhibitionProject.id]) &&
                  currentImage === DEFAULT_EXHIBITION_IMAGES[exhibitionProject.id];
                const handleFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
                  const file = e.target.files?.[0];
                  e.target.value = '';
                  if (!file || !onSetExhibitionImage) return;
                  setImageUploadError(null);
                  try {
                    const compressed = await compressExhibitionImage(file);
                    onSetExhibitionImage(exhibitionProject.id, compressed);
                  } catch {
                    setImageUploadError('Não foi possível carregar essa imagem.');
                  }
                };
                return (
                  <div className="mt-4 space-y-3 text-sm leading-relaxed">
                    {currentImage ? (
                      <div className="overflow-hidden rounded-xl border border-[#2d6a4f]/25 dark:border-[#d6ccb4]/25 bg-[#ebe4d3] dark:bg-[#08130d]">
                        <img
                          src={currentImage}
                          alt={
                            isDefaultPhoto
                              ? `${exhibitionProject.title} — ${exhibitionProject.authors}`
                              : `Imagem do quadro da ${exhibitionProject.room}`
                          }
                          className="w-full max-h-72 object-contain"
                        />
                        {isDefaultPhoto && (
                          <div className="px-3.5 py-2 border-t border-[#2d6a4f]/15 dark:border-[#d6ccb4]/15 bg-[#f5efe2]/80 dark:bg-[#0d1f16]/90">
                            <p className="text-xs font-bold text-[#14251b] dark:text-[#f5efe2]">
                              {exhibitionProject.title}
                            </p>
                            <p className="text-[11px] text-[#3b5244] dark:text-[#a7b5ab]">
                              {exhibitionProject.summary}
                            </p>
                          </div>
                        )}
                      </div>
                    ) : (
                      <div className="rounded-xl border border-dashed border-[#2d6a4f]/35 dark:border-[#d6ccb4]/30 bg-[#e7e0ce]/70 dark:bg-[#0d1f16] px-4 py-8 text-center space-y-1">
                        <p className="font-semibold text-sm">Quadro vazio no momento.</p>
                        {!isAdmin && (
                          <p className="text-xs text-[#3b5244] dark:text-[#a7b5ab]">
                            Apenas administradores podem adicionar imagens neste quadro.
                          </p>
                        )}
                      </div>
                    )}

                    {imageUploadError && (
                      <p className="text-xs font-semibold text-[#991b1b] dark:text-[#fca5a5]">
                        {imageUploadError}
                      </p>
                    )}

                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      {isAdmin && onSetExhibitionImage && (
                        <>
                          <label className="flex items-center gap-1.5 px-3.5 py-2 min-h-[40px] rounded-xl text-xs font-bold bg-[#2d6a4f] hover:bg-[#388060] text-[#f5efe2] cursor-pointer transition-colors">
                            <ImagePlus className="w-4 h-4" aria-hidden="true" />
                            <span>{currentImage ? 'Trocar imagem' : 'Adicionar imagem'}</span>
                            <input
                              type="file"
                              accept="image/jpeg,image/png,image/webp"
                              onChange={handleFileChange}
                              className="sr-only"
                            />
                          </label>
                          {currentImage && (
                            <button
                              type="button"
                              onClick={() =>
                                onSetExhibitionImage(
                                  exhibitionProject.id,
                                  DEFAULT_EXHIBITION_IMAGES[exhibitionProject.id]
                                    ? EXHIBITION_IMAGE_CLEARED
                                    : ''
                                )
                              }
                              className="flex items-center gap-1.5 px-3.5 py-2 min-h-[40px] rounded-xl text-xs font-semibold bg-[#fee2e2] dark:bg-[#3f1d1d] text-[#991b1b] dark:text-[#fecaca] hover:opacity-90 cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4" aria-hidden="true" />
                              <span>Remover imagem</span>
                            </button>
                          )}
                        </>
                      )}

                      {currentImage && onLikeExhibition && (
                        <button
                          type="button"
                          disabled={alreadyLiked}
                          onClick={() => onLikeExhibition(exhibitionProject.id)}
                          className={`flex items-center gap-1.5 px-3.5 py-2 min-h-[40px] rounded-xl text-xs font-bold transition-colors ${
                            alreadyLiked
                              ? 'bg-[#e7d8ad] text-[#5c4308] dark:bg-[#2a220c] dark:text-[#e9c46a] cursor-default'
                              : 'bg-[#e9c46a] text-[#102117] hover:bg-[#f1d17f] cursor-pointer'
                          }`}
                        >
                          <Star className={`w-4 h-4 ${alreadyLiked ? 'fill-current' : ''}`} />
                          <span>
                            {alreadyLiked
                              ? `Apoiado (${totalLikes})`
                              : `Dar estrela (${totalLikes})`}
                          </span>
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={onClose}
                        className="px-4 py-2 min-h-[40px] rounded-xl text-xs font-semibold border border-[#2d6a4f]/28 dark:border-[#d6ccb4]/28 hover:bg-black/5 dark:hover:bg-white/6 cursor-pointer"
                      >
                        Fechar
                      </button>
                    </div>
                  </div>
                );
              })()}

            {/* Visitor Certificate Modal */}
            {modal.type === 'certificate' && (
              <div className="mt-4 space-y-4 text-sm">
                <div className="rounded-2xl border-2 border-[#e9c46a]/75 bg-[#faf4e4] dark:bg-[#161c12] p-5 text-center space-y-2.5">
                  <p className="text-[11px] font-bold uppercase tracking-widest text-[#8a5a14] dark:text-[#e9c46a]">
                    CULTIVANDO O FUTURO · Certificado de Participação
                  </p>
                  <p className="text-[10.5px] font-semibold text-[#3b5244] dark:text-[#a7b5ab]">
                    CEPI Polivalente Antônio Carlos Paniago · Mineiros — Goiás
                  </p>
                  <h4 className="font-[var(--font-display)] font-extrabold text-2xl pt-1">
                    {modal.playerName || 'Visitante'}
                  </h4>
                  <p className="text-xs text-[#3b5244] dark:text-[#c5d1c8] leading-relaxed">
                    Concluiu todas as missões da experiência escolar: cuidou da horta e da composteira, participou da arte nos muros, jogou na quadra e explorou os projetos da turma.
                  </p>
                  <div className="flex items-center justify-center gap-3 pt-2 text-xs font-[var(--font-mono)] font-bold tabular-nums text-[#2d6a4f] dark:text-[#86efac]">
                    <span>{modal.score} pontos</span>
                    <span className="opacity-40">·</span>
                    <span>{modal.goals} gols</span>
                    <span className="opacity-40">·</span>
                    <span>
                      {modal.stampsCount}/{POIS.length} lugares
                    </span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={onClose}
                  className="w-full py-2.5 rounded-xl text-xs font-bold bg-[#2d6a4f] hover:bg-[#388060] text-[#f5efe2] cursor-pointer transition-colors"
                >
                  Continuar na escola
                </button>
              </div>
            )}

            {/* Flower / Tire Adoption */}
            {modal.type === 'tire' &&
              (() => {
                const P = PLANTS[modal.index];

                return (
                  <div className="mt-4 space-y-3 text-sm leading-relaxed">
                    <div className="rounded-xl p-3 bg-[#e7e0ce] dark:bg-[#0d1f16] border border-[#2d6a4f]/20 dark:border-[#d6ccb4]/20">
                      <p className="text-xs text-[#3b5244] dark:text-[#a7b5ab]">Espécie cultivada</p>
                      <p className="font-[var(--font-display)] font-bold text-base mt-0.5">{P.n}</p>
                      {modal.currentAdoption && (
                        <p className="text-xs text-[#2d6a4f] dark:text-[#86efac] font-semibold mt-1">
                          Adotado por {modal.currentAdoption}
                        </p>
                      )}
                    </div>

                    {editingAdoption ? (
                      <form
                        onSubmit={(e) => {
                          e.preventDefault();
                          if (adoptInput.trim()) {
                            onAdoptTire(modal.index, adoptInput.trim());
                            setEditingAdoption(false);
                          }
                        }}
                        className="flex flex-wrap items-center gap-2 pt-2 border-t border-[#2d6a4f]/15 dark:border-[#d6ccb4]/16"
                      >
                        <input
                          type="text"
                          autoFocus
                          maxLength={20}
                          value={adoptInput}
                          onChange={(e) => setAdoptInput(e.target.value)}
                          placeholder="Nome do aluno ou da turma"
                          className="flex-1 min-w-[160px] px-3 py-2 rounded-xl text-sm bg-white/70 dark:bg-[#08130d] border border-[#2d6a4f]/35 dark:border-[#d6ccb4]/30 focus:outline-none focus:border-[#4ade80]"
                        />
                        <button
                          type="submit"
                          className="px-4 py-2 rounded-xl text-xs font-bold bg-[#2d6a4f] text-[#f5efe2] cursor-pointer"
                        >
                          Confirmar
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingAdoption(false)}
                          className="px-3 py-2 rounded-xl text-xs font-semibold hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer"
                        >
                          Cancelar
                        </button>
                      </form>
                    ) : (
                      <div className="flex flex-wrap gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() => setEditingAdoption(true)}
                          className="px-3.5 py-2 min-h-[40px] rounded-xl text-xs font-bold bg-[#2d6a4f] hover:bg-[#388060] text-[#f5efe2] cursor-pointer transition-colors"
                        >
                          {modal.currentAdoption ? 'Trocar adoção' : 'Adotar este pneu'}
                        </button>
                        <button
                          type="button"
                          onClick={onClose}
                          className="px-3.5 py-2 min-h-[40px] rounded-xl text-xs font-semibold border border-[#2d6a4f]/28 dark:border-[#d6ccb4]/28 hover:bg-black/5 dark:hover:bg-white/6 cursor-pointer"
                        >
                          Fechar
                        </button>
                      </div>
                    )}
                  </div>
                );
              })()}

            {/* Water Tower Info */}
            {modal.type === 'water_tower' && (
              <div className="mt-4 space-y-4 text-sm leading-relaxed">
                <p className="text-[#273d30] dark:text-[#d8e1da]">
                  A caixa d'água armazena a água usada para irrigar os canteiros da escola. Regar no início da manhã ou no fim da tarde reduz a evaporação e ajuda as plantas a aproveitarem melhor cada gota.
                </p>
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 min-h-[40px] rounded-xl text-xs font-bold bg-[#2d6a4f] hover:bg-[#388060] text-[#f5efe2] cursor-pointer transition-colors"
                >
                  Entendi
                </button>
              </div>
            )}

            {/* Tour Question */}
            {modal.type === 'tour_question' && (
              <div className="mt-4 space-y-3 text-sm">
                <p className="font-semibold leading-relaxed">
                  {TOUR_STOPS[modal.stopIndex].q}
                </p>
                <div className="flex flex-col gap-2">
                  {TOUR_STOPS[modal.stopIndex].o.map((opt, j) => (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => onAnswerTour(modal.stopIndex, j)}
                      className="w-full text-left px-4 py-2.5 min-h-[42px] rounded-xl text-xs sm:text-sm font-semibold bg-[#e7e0ce] dark:bg-[#0d1f16] border border-[#2d6a4f]/20 dark:border-[#d6ccb4]/22 hover:bg-[#2d6a4f] hover:text-[#f5efe2] dark:hover:bg-[#2d6a4f] dark:hover:border-[#86efac]/55 transition-colors cursor-pointer"
                    >
                      {opt}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Tour Feedback */}
            {modal.type === 'tour_feedback' && (
              <div className="mt-4 space-y-3 text-sm leading-relaxed">
                <p className="text-[#273d30] dark:text-[#d8e1da]">{modal.explanation}</p>
                <p className="text-xs font-[var(--font-mono)] font-bold text-[#2d6a4f] dark:text-[#86efac] tabular-nums">
                  Pontos no quiz: {modal.tourPoints}
                </p>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => onNextTourStop(modal.stopIndex + 1)}
                    className="px-4 py-2 min-h-[40px] rounded-xl text-xs font-bold bg-[#2d6a4f] hover:bg-[#388060] text-[#f5efe2] cursor-pointer transition-colors"
                  >
                    {modal.stopIndex + 1 < TOUR_STOPS.length ? 'Próxima parada' : 'Terminar'}
                  </button>
                </div>
              </div>
            )}

            {/* Tour Done */}
            {modal.type === 'tour_done' && (
              <div className="mt-4 space-y-4 text-sm leading-relaxed">
                <p className="tabular-nums">
                  Você fez <strong>{modal.tourPoints}</strong> de{' '}
                  <strong>{TOUR_STOPS.length * 10}</strong> pontos possíveis no quiz educativo.
                </p>
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 min-h-[40px] rounded-xl text-xs font-bold bg-[#2d6a4f] hover:bg-[#388060] text-[#f5efe2] cursor-pointer transition-colors"
                >
                  Fechar
                </button>
              </div>
            )}

            {/* Explorer Complete */}
            {modal.type === 'explorer_done' && (
              <div className="mt-4 space-y-4 text-sm leading-relaxed">
                <p>
                  Você visitou todos os {POIS.length} espaços da escola, incluindo o Espaço PROERD, a horta e as quadras. Continue explorando, cuidando dos canteiros e interagindo com a turma!
                </p>
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 min-h-[40px] rounded-xl text-xs font-bold bg-[#2d6a4f] hover:bg-[#388060] text-[#f5efe2] cursor-pointer transition-colors"
                >
                  Continuar
                </button>
              </div>
            )}

            {/* PROERD Mascot Awareness Modal — Dedicated 6 Educational Pillars + D.A.A.A. */}
            {modal.type === 'proerd' && (
              <div className="mt-4 space-y-4 text-sm leading-relaxed">
                <div className="rounded-xl bg-[#161c18] text-[#f5efe2] p-3.5 border border-[#e9c46a]/45">
                  <p className="text-[10.5px] font-bold uppercase tracking-wider text-[#e9c46a]">
                    Programa Educacional de Resistência às Drogas e à Violência
                  </p>
                  <p className="mt-1.5 text-xs sm:text-sm leading-relaxed text-[#e6e0d0]">
                    Olá, estudante! Eu sou o <strong className="text-[#f5efe2]">Leão Daren</strong>. Este é o nosso <strong className="text-[#f5efe2]">Espaço PROERD</strong> no pátio da escola. Aqui conversamos sobre escolhas seguras, respeito e prevenção para proteger sua saúde e seus sonhos.
                  </p>
                </div>

                {/* 6 Educational Pillars Interactive Selector */}
                <div className="space-y-2">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-[#2d6a4f] dark:text-[#e9c46a]">
                    6 pilares para a vida
                  </p>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
                    {PROERD_THEMES.map((theme) => {
                      const active = activeProerdTheme?.id === theme.id;
                      return (
                        <button
                          key={theme.id}
                          type="button"
                          onClick={() => setProerdThemeId(theme.id)}
                          className={`px-2.5 py-2 rounded-lg text-[11px] font-bold border text-left transition-colors cursor-pointer ${
                            active
                              ? 'bg-[#2d6a4f] text-[#f5efe2] border-[#86efac]/60'
                              : 'bg-[#e7e0ce] dark:bg-[#0d1f16] text-[#1f3326] dark:text-[#c5d1c8] border-[#2d6a4f]/20 dark:border-[#d6ccb4]/20 hover:border-[#2d6a4f]/50 dark:hover:border-[#86efac]/45'
                          }`}
                        >
                          {theme.title}
                        </button>
                      );
                    })}
                  </div>
                  {activeProerdTheme && (
                    <motion.div
                      key={activeProerdTheme.id}
                      initial={prefersReduced ? false : { opacity: 0, y: 4 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.16 }}
                      className="rounded-xl p-3 bg-[#e7e0ce] dark:bg-[#0d1f16] border border-[#2d6a4f]/25 dark:border-[#86efac]/30"
                    >
                      <p className="font-[var(--font-display)] font-bold text-xs text-[#2d6a4f] dark:text-[#86efac]">
                        {activeProerdTheme.title}
                      </p>
                      <p className="mt-1 text-xs leading-relaxed text-[#22362a] dark:text-[#e6e0d0]">
                        {activeProerdTheme.message}
                      </p>
                    </motion.div>
                  )}
                </div>

                {/* D.A.A.A. 4 Steps */}
                <div className="space-y-2">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-[#2d6a4f] dark:text-[#e9c46a]">
                    Modelo D.A.A.A. — 4 passos para decidir bem
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {PROERD_STEPS.map((st, idx) => (
                      <div
                        key={`${st.title}-${idx}`}
                        className="rounded-xl p-2.5 bg-[#ebe4d3] dark:bg-[#0d1f16] border border-[#2d6a4f]/18 dark:border-[#d6ccb4]/18"
                      >
                        <div className="flex items-center gap-2">
                          <span className="w-6 h-6 rounded-md bg-[#b91c1c] text-[#f5efe2] font-black text-xs flex items-center justify-center shrink-0">
                            {st.letter}
                          </span>
                          <span className="font-bold text-xs">{st.title}</span>
                        </div>
                        <p className="mt-1 text-xs text-[#364d3f] dark:text-[#b7c4ba] leading-snug">
                          {st.detail}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Dica do Daren */}
                <div className="rounded-xl p-3 bg-[#f3e6be] dark:bg-[#241e0d] border border-[#c29732]/40 text-[#3c2b06] dark:text-[#f5e6b8]">
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <span className="text-[11px] font-bold uppercase tracking-wider">
                      Dica do Daren ({proerdTipIdx + 1}/{PROERD_TIPS.length})
                    </span>
                    <button
                      type="button"
                      onClick={() => setProerdTipIdx((prev) => (prev + 1) % PROERD_TIPS.length)}
                      className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-bold bg-black/10 dark:bg-white/10 hover:opacity-85 cursor-pointer"
                    >
                      <RefreshCw className="w-3 h-3" />
                      <span>Outra dica</span>
                    </button>
                  </div>
                  <p className="text-xs font-medium leading-relaxed">
                    {PROERD_TIPS[proerdTipIdx]}
                  </p>
                </div>

                {/* Pledge & Close */}
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  {modal.pledged ? (
                    <div className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl text-xs font-bold bg-[#2d6a4f]/15 text-[#1f513b] dark:bg-[#143324] dark:text-[#86efac] border border-[#2d6a4f]/35 dark:border-[#86efac]/40">
                      <CheckCircle2 className="w-4 h-4 shrink-0" />
                      <span>Compromisso PROERD firmado! (+10 pts)</span>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => onCompleteProerdPledge?.()}
                      className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[42px] rounded-xl text-xs font-bold bg-[#b91c1c] hover:bg-[#991b1b] text-[#f5efe2] transition-colors cursor-pointer"
                    >
                      <Shield className="w-4 h-4 shrink-0" />
                      <span>Assinar Compromisso PROERD (+10 pts)</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={onClose}
                    className="px-4 py-2.5 min-h-[42px] rounded-xl text-xs font-semibold border border-[#2d6a4f]/28 dark:border-[#d6ccb4]/28 hover:bg-black/5 dark:hover:bg-white/6 cursor-pointer"
                  >
                    Fechar
                  </button>
                </div>
              </div>
            )}

            {/* Classificação Geral (Top 3 resumo + lista vertical rolável do 4º ao último) */}
            {modal.type === 'ranking' && (() => {
              const sorted = [...rankingEntries].sort(
                (a, b) => b.score - a.score || (b.goals ?? 0) - (a.goals ?? 0)
              );
              const top3 = sorted.slice(0, 3);
              const rest = sorted.slice(3);
              const myNorm = currentPlayerName.trim().toLowerCase();
              return (
                <div className="mt-4 space-y-4">
                  <p className="text-xs text-[#364d3f] dark:text-[#b7c4ba]">
                    O pódio físico destaca os <strong>3 primeiros colocados</strong>. Abaixo está a tabela completa com atualização automática a partir da pontuação real de cada participante.
                  </p>

                  {/* Resumo compacto do Pódio Top 3 */}
                  <div className="grid grid-cols-3 gap-2 text-center">
                    {[1, 0, 2].map((rankIdx) => {
                      const entry = top3[rankIdx];
                      const isFirst = rankIdx === 0;
                      const label = isFirst ? '1º lugar' : rankIdx === 1 ? '2º lugar' : '3º lugar';
                      return (
                        <div
                          key={rankIdx}
                          className={`rounded-xl p-2.5 border ${
                            isFirst
                              ? 'bg-[#f4e5b8] dark:bg-[#241e0d] border-[#c99c41]'
                              : 'bg-[#ebe4d3] dark:bg-[#0d1f16] border-[#2d6a4f]/20 dark:border-[#d6ccb4]/20'
                          }`}
                        >
                          <div
                            className={`text-[10.5px] font-extrabold uppercase tracking-wider ${
                              isFirst
                                ? 'text-[#8a5a00] dark:text-[#e9c46a]'
                                : 'text-[#486051] dark:text-[#9cb2a4]'
                            }`}
                          >
                            {label}
                          </div>
                          {entry ? (
                            <>
                              <div className="mt-1.5 flex items-center justify-center gap-1.5">
                                <span
                                  className="h-2.5 w-2.5 rounded-full shrink-0 border border-black/15 dark:border-white/25"
                                  style={{ backgroundColor: entry.color || '#3b82f6' }}
                                  aria-hidden="true"
                                />
                                <span className="truncate text-xs font-extrabold">{entry.name}</span>
                              </div>
                              <div className="mt-0.5 font-[var(--font-mono)] text-xs font-bold tabular-nums text-[#2d6a4f] dark:text-[#86efac]">
                                {entry.score} pts
                              </div>
                            </>
                          ) : (
                            <div className="mt-2 text-xs opacity-50">Vaga livre</div>
                          )}
                        </div>
                      );
                    })}
                  </div>

                  {/* Tabela vertical rolável: 4º lugar até o último */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold uppercase tracking-wider text-[#2d6a4f] dark:text-[#e9c46a]">
                        Do 4º lugar em diante
                      </span>
                      <span className="font-[var(--font-mono)] text-[11px] tabular-nums text-[#486051] dark:text-[#9cb2a4]">
                        {sorted.length} participante{sorted.length === 1 ? '' : 's'}
                      </span>
                    </div>

                    {rest.length === 0 ? (
                      <div className="rounded-xl border border-dashed border-[#2d6a4f]/30 dark:border-[#d6ccb4]/25 bg-[#ebe4d3]/65 dark:bg-[#0d1f16] p-5 text-center text-xs text-[#486051] dark:text-[#9cb2a4]">
                        Ainda não há participantes a partir do 4º lugar. Conforme mais visitantes jogarem e pontuarem, a lista aparecerá aqui com rolagem suave.
                      </div>
                    ) : (
                      <div className="max-h-72 overflow-y-auto rounded-xl border border-[#2d6a4f]/22 dark:border-[#d6ccb4]/22 bg-[#ebe4d3]/60 dark:bg-[#08150e] p-1.5 space-y-1">
                        {rest.map((entry, idx) => {
                          const rank = idx + 4;
                          const isMe = Boolean(myNorm) && entry.name.trim().toLowerCase() === myNorm;
                          return (
                            <div
                              key={`${entry.key || entry.name}-${rank}`}
                              className={`flex items-center justify-between gap-3 rounded-lg px-3 py-2 text-sm ${
                                isMe
                                  ? 'bg-[#2d6a4f]/20 dark:bg-[#193b2a] border border-[#2d6a4f]/45 dark:border-[#86efac]/50 font-bold'
                                  : 'bg-[#f5efe2]/85 dark:bg-[#0e2218]'
                              }`}
                            >
                              <div className="flex items-center gap-2.5 min-w-0">
                                <span className="w-9 shrink-0 font-[var(--font-mono)] text-xs font-extrabold tabular-nums text-[#8a5a00] dark:text-[#e9c46a]">
                                  {rank}º
                                </span>
                                <span
                                  className="h-3 w-3 shrink-0 rounded-full border border-black/15 dark:border-white/25"
                                  style={{ backgroundColor: entry.color || '#3b82f6' }}
                                  aria-hidden="true"
                                />
                                <span className="truncate text-xs sm:text-sm font-semibold">
                                  {entry.name}
                                  {isMe ? ' (você)' : ''}
                                </span>
                              </div>
                              <span className="shrink-0 font-[var(--font-mono)] text-xs sm:text-sm font-extrabold tabular-nums text-[#1f513b] dark:text-[#86efac]">
                                {entry.score} pts
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  <div className="flex justify-end pt-1">
                    <button
                      type="button"
                      onClick={onClose}
                      className="px-4 py-2 min-h-[40px] rounded-xl text-xs font-bold bg-[#2d6a4f] hover:bg-[#23543e] text-[#f5efe2] cursor-pointer"
                    >
                      Fechar
                    </button>
                  </div>
                </div>
              );
            })()}

            {/* Galeria de Homenagem aos Professores */}
            {modal.type === 'teachers' && (
              <div className="mt-4 space-y-4">
                <blockquote className="rounded-xl border border-[#c99c41]/55 bg-[#ede3cc] dark:bg-[#10241a] p-4 sm:p-5 text-center">
                  <p className="font-serif italic text-sm sm:text-base leading-relaxed text-[#1d2e24] dark:text-[#f5efe2]">
                    “{TEACHER_TRIBUTE_MESSAGE}”
                  </p>
                  <footer className="mt-3 text-[11px] font-bold uppercase tracking-[0.14em] text-[#2d6a4f] dark:text-[#e9c46a]">
                    1º A Agro · 1º B Agro · CEPI Polivalente Antônio Carlos Paniago
                  </footer>
                </blockquote>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  {Array.from({ length: TEACHER_TRIBUTE_RESERVED_SLOTS }).map((_, idx) => {
                    const t = TEACHER_TRIBUTES.find((item) => item.slotIndex === idx);
                    const sideLabel = idx < 2 ? 'Lado esquerdo' : 'Lado direito';
                    if (t) {
                      return (
                        <div
                          key={t.id}
                          className="rounded-xl border border-[#c99c41]/55 bg-[#ebe4d3] dark:bg-[#0d1f16] overflow-hidden flex flex-col shadow-sm"
                        >
                          <div className="aspect-[3/4] w-full bg-[#102118] overflow-hidden">
                            <img
                              src={t.photoUrl}
                              alt={`Fotografia de ${t.name}`}
                              decoding="async"
                              className={`w-full h-full object-cover ${t.photoPositionClass ?? 'object-top'}`}
                            />
                          </div>
                          <div className="px-2.5 py-2 text-center">
                            <p className="font-bold text-sm leading-tight truncate text-[#14251b] dark:text-[#f5efe2]">
                              {t.name}
                            </p>
                            {t.role && (
                              <p className="text-[11px] font-semibold text-[#2d6a4f] dark:text-[#e9c46a] truncate mt-0.5">
                                {t.role}
                              </p>
                            )}
                          </div>
                        </div>
                      );
                    }
                    return (
                      <div
                        key={`slot-${idx}`}
                        className="rounded-xl border border-dashed border-[#c99c41]/55 bg-[#ebe4d3]/70 dark:bg-[#0d1f16]/80 p-3 flex flex-col items-center justify-center text-center gap-1.5 min-h-[180px]"
                      >
                        <UserRound className="w-7 h-7 text-[#8a6a2a] dark:text-[#e9c46a]/75" />
                        <span className="text-xs font-bold">Moldura {idx + 1}</span>
                        <span className="text-[10px] leading-tight text-[#4d6355] dark:text-[#8ea597]">
                          {sideLabel} · Aguardando foto
                        </span>
                      </div>
                    );
                  })}
                </div>

                <div className="flex justify-end pt-1">
                  <button
                    type="button"
                    onClick={onClose}
                    className="px-4 py-2 min-h-[40px] rounded-xl text-xs font-bold bg-[#2d6a4f] hover:bg-[#23543e] text-[#f5efe2] cursor-pointer"
                  >
                    Fechar
                  </button>
                </div>
              </div>
            )}

            {/* Subtle keyboard dismiss hint on desktop */}
            <div className="hidden sm:flex items-center justify-end gap-1.5 mt-4 pt-2.5 border-t border-[#2d6a4f]/12 dark:border-[#d6ccb4]/12 text-[10px] text-[#556b5d] dark:text-[#8ea094]">
              <span>Pressione</span>
              <kbd className="px-1.5 py-0.5 rounded bg-black/8 dark:bg-[#08130d] border border-black/15 dark:border-[#d6ccb4]/20 font-[var(--font-mono)] font-bold">
                E
              </kbd>
              <span>ou</span>
              <kbd className="px-1.5 py-0.5 rounded bg-black/8 dark:bg-[#08130d] border border-black/15 dark:border-[#d6ccb4]/20 font-[var(--font-mono)] font-bold">
                ESC
              </kbd>
              <span>para fechar</span>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
