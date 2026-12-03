import { useEffect, useState } from 'react';
import { Footprints, Play, X } from 'lucide-react';
import { AVATAR_COLORS, AvatarGender, RoleMode } from '../scene/data';

interface StudentJoinModalProps {
  open: boolean;
  canCancel: boolean;
  role: RoleMode;
  roomId: string;
  initialColor: string;
  initialGender: AvatarGender;
  onJoin: (opts: {
    name: string;
    color: string;
    gender: AvatarGender;
    startTour: boolean;
  }) => void;
  onCancel?: () => void;
}

function makeVisitorName(): string {
  return `Visitante ${Math.floor(Math.random() * 90 + 10)}`;
}

export function StudentJoinModal({
  open,
  canCancel,
  role,
  roomId,
  initialColor,
  initialGender,
  onJoin,
  onCancel,
}: StudentJoinModalProps) {
  const [name, setName] = useState('');
  const [gender, setGender] = useState<AvatarGender>(initialGender);
  const [color, setColor] = useState(initialColor);

  useEffect(() => {
    if (open) {
      setName('');
      setGender(initialGender);
      setColor(initialColor);
    }
  }, [open, initialGender, initialColor]);

  if (!open) return null;

  const submitEntry = (startTour: boolean) => {
    const clean = name.trim();
    const finalName = clean || makeVisitorName();
    onJoin({
      name: finalName,
      color,
      gender,
      startTour,
    });
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="join-modal-title"
      className="fixed inset-0 z-50 bg-black/55 flex items-center justify-center p-3 sm:p-4"
    >
      <form
        onSubmit={(e) => {
          e.preventDefault();
          submitEntry(true);
        }}
        className="w-full max-w-md max-h-[92dvh] overflow-y-auto bg-[#fafcf6] dark:bg-[#182215] text-[#1f2e18] dark:text-[#e6eedb] border border-[#3f7a2a]/35 dark:border-[#8fce6a]/35 rounded-2xl p-4 sm:p-6 shadow-2xl space-y-4"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="space-y-1">
            <p className="text-xs font-semibold text-[#3f7a2a] dark:text-[#8fce6a]">
              Sala {roomId} · {role === 'aluno' ? 'Modo Aluno' : 'Apresentação'}
            </p>
            <h2 id="join-modal-title" className="font-[var(--font-display)] font-bold text-xl">
              {canCancel ? 'Trocar visitante' : 'Monte seu personagem'}
            </h2>
          </div>
          {onCancel && (
            <button
              type="button"
              onClick={onCancel}
              aria-label="Voltar"
              className="w-9 h-9 rounded-lg flex items-center justify-center hover:bg-black/5 dark:hover:bg-white/10 shrink-0 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        <label className="block space-y-1.5">
          <span className="text-xs font-semibold">Seu nome</span>
          <input
            type="text"
            maxLength={18}
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Ex: Ana Clara 7ºB (opcional)"
            className="w-full px-3.5 py-2.5 rounded-xl text-sm bg-transparent border border-[#3f7a2a]/40 dark:border-[#8fce6a]/40 focus:outline-none focus:border-[#3f7a2a] dark:focus:border-[#8fce6a]"
          />
        </label>

        <div className="space-y-1.5">
          <span className="text-xs font-semibold block">Estilo</span>
          <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-[#e6eedb] dark:bg-[#23321f]">
            <button
              type="button"
              onClick={() => setGender('masculino')}
              className={`py-2.5 px-3 rounded-lg text-xs sm:text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                gender === 'masculino'
                  ? 'bg-[#3f7a2a] text-white dark:bg-[#8fce6a] dark:text-[#12200e]'
                  : 'hover:bg-black/5 dark:hover:bg-white/5'
              }`}
            >
              Masculino
            </button>
            <button
              type="button"
              onClick={() => setGender('feminino')}
              className={`py-2.5 px-3 rounded-lg text-xs sm:text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                gender === 'feminino'
                  ? 'bg-[#3f7a2a] text-white dark:bg-[#8fce6a] dark:text-[#12200e]'
                  : 'hover:bg-black/5 dark:hover:bg-white/5'
              }`}
            >
              Feminino
            </button>
          </div>
        </div>

        <div className="space-y-1.5">
          <span className="text-xs font-semibold block">Cor da camiseta</span>
          <div className="flex items-center gap-2.5 flex-wrap">
            {AVATAR_COLORS.map((c) => (
              <button
                key={c}
                type="button"
                aria-label={`Selecionar cor ${c}`}
                onClick={() => setColor(c)}
                style={{ backgroundColor: c }}
                className={`w-9 h-9 rounded-full cursor-pointer transition-transform ${
                  color.toLowerCase() === c.toLowerCase()
                    ? 'ring-2 ring-offset-2 ring-[#3f7a2a] dark:ring-[#8fce6a] scale-110'
                    : 'opacity-80 hover:opacity-100'
                }`}
              />
            ))}
          </div>
        </div>

        <div className="space-y-2 pt-1">
          <button
            type="submit"
            className="w-full min-h-[48px] flex items-center justify-center gap-2 py-3 rounded-xl text-sm font-bold bg-[#3f7a2a] text-white dark:bg-[#8fce6a] dark:text-[#12200e] hover:opacity-95 transition-opacity cursor-pointer"
          >
            <Play className="w-4 h-4 fill-current" aria-hidden="true" />
            <span>Começar Apresentação</span>
          </button>

          <button
            type="button"
            onClick={() => submitEntry(false)}
            className="w-full min-h-[42px] flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl text-xs font-semibold border border-[#3f7a2a]/30 dark:border-[#8fce6a]/30 hover:bg-[#e6eedb] dark:hover:bg-[#23321f] transition-colors cursor-pointer"
          >
            <Footprints className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Entrar direto pelo portão</span>
          </button>
        </div>
      </form>
    </div>
  );
}
