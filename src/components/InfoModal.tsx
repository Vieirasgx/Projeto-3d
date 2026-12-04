import { ChangeEvent, useEffect, useState } from 'react';
import { Award, BookOpen, CheckCircle2, ImagePlus, PenLine, Recycle, Star, Trash2, X } from 'lucide-react';
import {
  COMPOST_SORT_ITEMS,
  CompostSortItem,
  EXHIBITION_PROJECTS,
  PLANTS,
  TOUR_STOPS,
} from '../scene/data';

export type ModalState =
  | { type: 'tire'; index: number; currentAdoption: string | null }
  | { type: 'water_tower' }
  | { type: 'chalkboard'; currentText: string }
  | { type: 'exhibition'; projectId: string }
  | { type: 'compost_challenge' }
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

interface InfoModalProps {
  modal: ModalState;
  isAdmin?: boolean;
  exhibitionLikes?: Record<string, number>;
  exhibitionImages?: Record<string, string>;
  likedProjects?: string[];
  onClose: () => void;
  onAdoptTire: (index: number, name: string) => void;
  onWriteChalkboard: (text: string) => void;
  onLikeExhibition?: (projectId: string) => void;
  onSetExhibitionImage?: (projectId: string, dataUrl: string) => void;
  onCompostChallengeComplete?: (correctCount: number) => void;
  onQuickCompostAdd?: () => void;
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
        ctx.fillStyle = '#f8faf5';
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
  onClose,
  onAdoptTire,
  onWriteChalkboard,
  onLikeExhibition,
  onSetExhibitionImage,
  onCompostChallengeComplete,
  onQuickCompostAdd,
  onAnswerTour,
  onNextTourStop,
}: InfoModalProps) {
  const [adoptInput, setAdoptInput] = useState('');
  const [editingAdoption, setEditingAdoption] = useState(false);
  const [chalkInput, setChalkInput] = useState('');
  const [compostQuizItems, setCompostQuizItems] = useState<CompostSortItem[]>([]);
  const [compostStep, setCompostStep] = useState(0);
  const [compostCorrect, setCompostCorrect] = useState(0);
  const [compostFeedback, setCompostFeedback] = useState<string | null>(null);
  const [compostDone, setCompostDone] = useState(false);
  const [imageUploadError, setImageUploadError] = useState<string | null>(null);

  useEffect(() => {
    if (modal?.type === 'tire') {
      setAdoptInput(modal.currentAdoption || '');
      setEditingAdoption(false);
    } else if (modal?.type === 'chalkboard') {
      setChalkInput(modal.currentText || '');
    } else if (modal?.type === 'exhibition') {
      setImageUploadError(null);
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
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [modal, onClose]);

  if (!modal) return null;

  const exhibitionProject =
    modal.type === 'exhibition'
      ? EXHIBITION_PROJECTS.find((p) => p.id === modal.projectId) || EXHIBITION_PROJECTS[0]
      : null;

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

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-x-3 top-14 sm:top-20 mx-auto max-w-lg max-h-[calc(100dvh-5rem)] overflow-y-auto z-40 bg-[#fafcf6] dark:bg-[#182215] text-[#1f2e18] dark:text-[#e6eedb] border border-[#3f7a2a]/40 dark:border-[#8fce6a]/40 rounded-2xl p-5 shadow-2xl"
    >
      <div className="flex items-start justify-between gap-3">
        <h3 className="font-[var(--font-display)] font-bold text-lg leading-snug flex items-center gap-2">
          {modal.type === 'chalkboard' && <PenLine className="w-5 h-5 text-[#3f7a2a] dark:text-[#8fce6a]" />}
          {modal.type === 'exhibition' && <BookOpen className="w-5 h-5 text-[#3f7a2a] dark:text-[#8fce6a]" />}
          {modal.type === 'compost_challenge' && <Recycle className="w-5 h-5 text-[#8a5a2b] dark:text-[#d9a441]" />}
          {modal.type === 'certificate' && <Award className="w-5 h-5 text-[#d4a017]" />}
          <span>
            {modal.type === 'tire' && (
              <>
                Pneu {modal.index + 1}
                {modal.currentAdoption ? ` · adotado por ${modal.currentAdoption}` : ''}
              </>
            )}
            {modal.type === 'water_tower' && 'Torre de água'}
            {modal.type === 'chalkboard' && 'Lousa da Sala de Aula'}
            {modal.type === 'exhibition' &&
              (exhibitionProject ? `Quadro na Parede (${exhibitionProject.room})` : 'Quadro na Parede')}
            {modal.type === 'compost_challenge' && 'Desafio da Composteira'}
            {modal.type === 'certificate' && 'Certificado de Visitante'}
            {modal.type === 'tour_question' &&
              `Parada ${modal.stopIndex + 1}/${TOUR_STOPS.length}: ${TOUR_STOPS[modal.stopIndex].n}`}
            {modal.type === 'tour_feedback' &&
              (modal.correct ? 'Certo! +10 pontos' : 'Quase!')}
            {modal.type === 'tour_done' && 'Tour concluído'}
            {modal.type === 'explorer_done' && 'Explorador completo!'}
          </span>
        </h3>

        <button
          type="button"
          onClick={onClose}
          aria-label="Fechar"
          className="w-8 h-8 rounded-lg flex items-center justify-center hover:bg-black/5 dark:hover:bg-white/10 transition-colors cursor-pointer shrink-0"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Composter Quick-Sort Challenge */}
      {modal.type === 'compost_challenge' && (
        <div className="mt-3 space-y-3.5 text-sm">
          {!compostDone && compostQuizItems[compostStep] ? (
            <>
              <div className="flex items-center justify-between text-xs opacity-75">
                <span>Separe o que vira adubo na composteira</span>
                <span className="font-[var(--font-mono)] font-bold tabular-nums">
                  {compostStep + 1}/{compostQuizItems.length}
                </span>
              </div>

              <div className="p-4 rounded-xl bg-[#e6eedb] dark:bg-[#23321f] text-center">
                <p className="font-[var(--font-display)] font-bold text-base">
                  {compostQuizItems[compostStep].label}
                </p>
              </div>

              {compostFeedback && (
                <p className="text-xs font-semibold text-[#3f7a2a] dark:text-[#8fce6a]">
                  {compostFeedback}
                </p>
              )}

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => handleAnswerCompost(true)}
                  className="min-h-[44px] px-3 py-2.5 rounded-xl text-xs sm:text-sm font-bold bg-[#3f7a2a] text-white dark:bg-[#8fce6a] dark:text-[#12200e] cursor-pointer"
                >
                  Vai na Composteira
                </button>
                <button
                  type="button"
                  onClick={() => handleAnswerCompost(false)}
                  className="min-h-[44px] px-3 py-2.5 rounded-xl text-xs sm:text-sm font-bold border border-[#3f7a2a]/35 dark:border-[#8fce6a]/35 hover:bg-[#e6eedb] dark:hover:bg-[#23321f] cursor-pointer"
                >
                  Reciclável / Outro
                </button>
              </div>
            </>
          ) : (
            <div className="space-y-3">
              <div className="flex items-center gap-2 text-[#3f7a2a] dark:text-[#8fce6a] font-bold">
                <CheckCircle2 className="w-5 h-5" />
                <span>
                  Você acertou {compostCorrect} de {compostQuizItems.length} itens!
                </span>
              </div>
              {compostFeedback && <p className="text-xs opacity-80">{compostFeedback}</p>}
              <button
                type="button"
                onClick={onClose}
                className="w-full min-h-[42px] rounded-xl text-xs font-bold bg-[#3f7a2a] text-white dark:bg-[#8fce6a] dark:text-[#12200e] cursor-pointer"
              >
                Concluir
              </button>
            </div>
          )}

          {onQuickCompostAdd && !compostDone && (
            <div className="pt-2 border-t border-[#3f7a2a]/15 dark:border-[#8fce6a]/20 flex justify-end">
              <button
                type="button"
                onClick={() => {
                  onQuickCompostAdd();
                  onClose();
                }}
                className="text-xs font-semibold text-[#8a5a2b] dark:text-[#d9a441] hover:underline cursor-pointer"
              >
                Só adicionar folhas secas (+4 pts)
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
          className="mt-3 space-y-3 text-sm"
        >
          <p className="text-xs opacity-80">
            Escreva uma mensagem no quadro verde das salas principais para todos verem na maquete 3D.
          </p>
          <textarea
            rows={3}
            autoFocus
            maxLength={120}
            value={chalkInput}
            onChange={(e) => setChalkInput(e.target.value)}
            placeholder="Digite o texto no quadro..."
            className="w-full px-3.5 py-2.5 rounded-xl text-sm bg-[#1d3b29] text-[#f2f7ec] placeholder-[#cbe6b5]/60 border border-[#3f7a2a]/50 focus:outline-none"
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
              className="px-4 py-2 min-h-[38px] rounded-xl text-xs font-bold bg-[#3f7a2a] text-white dark:bg-[#8fce6a] dark:text-[#12200e] cursor-pointer"
            >
              Escrever na lousa
            </button>
          </div>
        </form>
      )}

      {/* Blank Exhibition Wall Frame (Admin-Only Image Upload) */}
      {modal.type === 'exhibition' && exhibitionProject && (() => {
        const alreadyLiked = likedProjects.includes(exhibitionProject.id);
        const totalLikes = exhibitionLikes[exhibitionProject.id] ?? 0;
        const currentImage = exhibitionImages[exhibitionProject.id] || '';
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
          <div className="mt-3 space-y-3 text-sm leading-relaxed">
            {currentImage ? (
              <div className="overflow-hidden rounded-xl border border-[#3f7a2a]/25 dark:border-[#8fce6a]/25 bg-[#f8faf5] dark:bg-[#121a10]">
                <img
                  src={currentImage}
                  alt={`Imagem do quadro da ${exhibitionProject.room}`}
                  className="w-full max-h-64 object-contain"
                />
              </div>
            ) : (
              <div className="rounded-xl border border-dashed border-[#3f7a2a]/35 dark:border-[#8fce6a]/35 bg-[#e6eedb]/45 dark:bg-[#23321f]/60 px-4 py-8 text-center space-y-1">
                <p className="font-semibold text-sm">Quadro vazio no momento.</p>
                {!isAdmin && (
                  <p className="text-xs opacity-75">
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
                  <label className="flex items-center gap-1.5 px-3.5 py-2 min-h-[40px] rounded-xl text-xs font-bold bg-[#3f7a2a] text-white dark:bg-[#8fce6a] dark:text-[#12200e] hover:opacity-95 cursor-pointer">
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
                      onClick={() => onSetExhibitionImage(exhibitionProject.id, '')}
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
                      ? 'bg-[#fef3c7] text-[#92400e] dark:bg-[#3f3112] dark:text-[#fde68a] cursor-default'
                      : 'bg-[#d4a017] text-[#141d12] hover:opacity-95 cursor-pointer'
                  }`}
                >
                  <Star className={`w-4 h-4 ${alreadyLiked ? 'fill-current' : ''}`} />
                  <span>
                    {alreadyLiked ? `Apoiado (${totalLikes})` : `Dar estrela (${totalLikes})`}
                  </span>
                </button>
              )}

              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 min-h-[40px] rounded-xl text-xs font-semibold border border-[#3f7a2a]/25 dark:border-[#8fce6a]/30 hover:bg-black/5 dark:hover:bg-white/5 cursor-pointer"
              >
                Fechar
              </button>
            </div>
          </div>
        );
      })()}

      {/* Visitor Certificate Modal */}
      {modal.type === 'certificate' && (
        <div className="mt-3 space-y-4 text-sm">
          <div className="rounded-2xl border-2 border-[#d4a017]/60 bg-[#fdf8e8] dark:bg-[#222014] p-5 text-center space-y-2.5">
            <p className="text-[11px] font-bold uppercase tracking-widest text-[#9a720c] dark:text-[#f0c755]">
              Horta Escolar 3D · Certificado de Participação
            </p>
            <h4 className="font-[var(--font-display)] font-bold text-xl">
              {modal.playerName || 'Visitante'}
            </h4>
            <p className="text-xs opacity-85 leading-relaxed">
              Concluiu todas as 4 missões da apresentação escolar: cuidou da horta e composteira, pintou os muros com arte, jogou na quadra e visitou os trabalhos da turma.
            </p>
            <div className="flex items-center justify-center gap-4 pt-2 text-xs font-[var(--font-mono)] font-bold tabular-nums">
              <span>{modal.score} pontos</span>
              <span>·</span>
              <span>{modal.goals} gols</span>
              <span>·</span>
              <span>{modal.stampsCount}/9 lugares</span>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-full py-2.5 rounded-xl text-xs font-bold bg-[#3f7a2a] text-white dark:bg-[#8fce6a] dark:text-[#12200e] cursor-pointer"
          >
            Continuar na escola
          </button>
        </div>
      )}

      {/* Flower / Tire Adoption (No voice button or verbose details) */}
      {modal.type === 'tire' && (() => {
        const P = PLANTS[modal.index];

        return (
          <div className="mt-3 space-y-3 text-sm leading-relaxed">
            <p className="font-semibold">Flor / Planta: {P.n}</p>

            {editingAdoption ? (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (adoptInput.trim()) {
                    onAdoptTire(modal.index, adoptInput.trim());
                    setEditingAdoption(false);
                  }
                }}
                className="flex flex-wrap items-center gap-2 pt-2 border-t border-[#3f7a2a]/15 dark:border-[#8fce6a]/20"
              >
                <input
                  type="text"
                  autoFocus
                  maxLength={20}
                  value={adoptInput}
                  onChange={(e) => setAdoptInput(e.target.value)}
                  placeholder="Nome do aluno ou da turma"
                  className="flex-1 min-w-[160px] px-3 py-2 rounded-lg text-sm bg-transparent border border-[#3f7a2a]/40 dark:border-[#8fce6a]/40 focus:outline-none"
                />
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg text-xs font-semibold bg-[#3f7a2a] text-white dark:bg-[#8fce6a] dark:text-[#12200e] cursor-pointer"
                >
                  Confirmar
                </button>
                <button
                  type="button"
                  onClick={() => setEditingAdoption(false)}
                  className="px-3 py-2 rounded-lg text-xs font-semibold hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer"
                >
                  Cancelar
                </button>
              </form>
            ) : (
              <div className="flex flex-wrap gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setEditingAdoption(true)}
                  className="px-3.5 py-2 min-h-[40px] rounded-xl text-xs font-semibold bg-[#3f7a2a] text-white dark:bg-[#8fce6a] dark:text-[#12200e] hover:opacity-95 cursor-pointer"
                >
                  {modal.currentAdoption ? 'Trocar adoção' : 'Adotar este pneu'}
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  className="px-3.5 py-2 min-h-[40px] rounded-xl text-xs font-semibold border border-[#3f7a2a]/25 dark:border-[#8fce6a]/30 hover:bg-black/5 dark:hover:bg-white/5 cursor-pointer"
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
        <div className="mt-3 space-y-4 text-sm leading-relaxed">
          <p>
            A torre guarda a água para regar a horta. Regar de manhã cedo ou no fim da tarde evita que a água evapore rapidamente.
          </p>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 min-h-[40px] rounded-xl text-xs font-semibold bg-[#3f7a2a] text-white dark:bg-[#8fce6a] dark:text-[#12200e] cursor-pointer"
          >
            Fechar
          </button>
        </div>
      )}

      {/* Tour Question */}
      {modal.type === 'tour_question' && (
        <div className="mt-3 space-y-3 text-sm">
          <p className="font-medium">{TOUR_STOPS[modal.stopIndex].q}</p>
          <div className="flex flex-col gap-2">
            {TOUR_STOPS[modal.stopIndex].o.map((opt, j) => (
              <button
                key={opt}
                type="button"
                onClick={() => onAnswerTour(modal.stopIndex, j)}
                className="w-full text-left px-4 py-2.5 min-h-[42px] rounded-xl text-xs sm:text-sm font-semibold bg-[#e6eedb]/80 dark:bg-[#24361f] hover:bg-[#3f7a2a] hover:text-white dark:hover:bg-[#8fce6a] dark:hover:text-[#12200e] transition-colors cursor-pointer"
              >
                {opt}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Tour Feedback */}
      {modal.type === 'tour_feedback' && (
        <div className="mt-3 space-y-3 text-sm leading-relaxed">
          <p>{modal.explanation}</p>
          <p className="text-xs opacity-75 tabular-nums">
            Pontos no tour: {modal.tourPoints}
          </p>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => onNextTourStop(modal.stopIndex + 1)}
              className="px-4 py-2 min-h-[40px] rounded-xl text-xs font-semibold bg-[#3f7a2a] text-white dark:bg-[#8fce6a] dark:text-[#12200e] cursor-pointer"
            >
              {modal.stopIndex + 1 < TOUR_STOPS.length ? 'Próxima parada' : 'Terminar'}
            </button>
          </div>
        </div>
      )}

      {/* Tour Done */}
      {modal.type === 'tour_done' && (
        <div className="mt-3 space-y-4 text-sm leading-relaxed">
          <p className="tabular-nums">
            Você fez <strong>{modal.tourPoints}</strong> de{' '}
            <strong>{TOUR_STOPS.length * 10}</strong> pontos possíveis no tour.
          </p>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 min-h-[40px] rounded-xl text-xs font-semibold bg-[#3f7a2a] text-white dark:bg-[#8fce6a] dark:text-[#12200e] cursor-pointer"
          >
            Fechar
          </button>
        </div>
      )}

      {/* Explorer Complete */}
      {modal.type === 'explorer_done' && (
        <div className="mt-3 space-y-4 text-sm leading-relaxed">
          <p>
            Você visitou todos os 9 lugares da escola, da horta e da quadra. Agora é só explorar, regar os canteiros e jogar bola!
          </p>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 min-h-[40px] rounded-xl text-xs font-semibold bg-[#3f7a2a] text-white dark:bg-[#8fce6a] dark:text-[#12200e] cursor-pointer"
          >
            Continuar
          </button>
        </div>
      )}
    </div>
  );
}
