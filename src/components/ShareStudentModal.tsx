import { useState } from 'react';
import { Check, Copy, ExternalLink, X } from 'lucide-react';

interface ShareStudentModalProps {
  open: boolean;
  roomId: string;
  onChangeRoomId: (roomId: string) => void;
  onClose: () => void;
}

export function ShareStudentModal({
  open,
  roomId,
  onChangeRoomId,
  onClose,
}: ShareStudentModalProps) {
  const [copied, setCopied] = useState(false);

  if (!open) return null;

  const cleanRoom = roomId.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 24) || 'escola';
  const origin = window.location.origin;
  const studentUrl = `${origin}/aluno?sala=${encodeURIComponent(cleanRoom)}`;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(studentUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    } catch {
      // Clipboard fallback ignored
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
    >
      <div className="w-full max-w-lg bg-[#fafcf6] dark:bg-[#182215] text-[#1f2e18] dark:text-[#e6eedb] border border-[#3f7a2a]/35 dark:border-[#8fce6a]/35 rounded-2xl p-6 shadow-2xl space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="font-[var(--font-display)] font-bold text-xl">
              Link exclusivo para os alunos
            </h2>
            <p className="text-xs sm:text-sm opacity-80 mt-0.5">
              Os alunos entram direto no modo Explorar, escolhem nome e cor e aparecem em tempo real na maquete da apresentação.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar"
            className="w-8 h-8 rounded-lg flex items-center justify-center hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <label className="block space-y-1.5">
          <span className="text-xs font-semibold">Código da sala (turma ou evento)</span>
          <input
            type="text"
            maxLength={24}
            value={roomId}
            onChange={(e) => onChangeRoomId(e.target.value.replace(/[^a-zA-Z0-9_-]/g, ''))}
            placeholder="escola"
            className="w-full px-3.5 py-2 rounded-xl text-sm font-[var(--font-mono)] bg-transparent border border-[#3f7a2a]/35 dark:border-[#8fce6a]/35 focus:outline-none focus:border-[#3f7a2a] dark:focus:border-[#8fce6a]"
          />
        </label>

        <div className="space-y-1.5">
          <span className="text-xs font-semibold block">Endereço para enviar aos alunos</span>
          <div className="flex items-center gap-2">
            <input
              type="text"
              readOnly
              value={studentUrl}
              onClick={(e) => e.currentTarget.select()}
              className="flex-1 min-w-0 px-3 py-2.5 rounded-xl text-xs font-[var(--font-mono)] bg-[#e6eedb]/70 dark:bg-[#23321f] border border-[#3f7a2a]/20 dark:border-[#8fce6a]/20"
            />
            <button
              type="button"
              onClick={handleCopy}
              className="flex items-center gap-1.5 px-4 py-2.5 min-h-[40px] rounded-xl text-xs font-bold bg-[#3f7a2a] text-white dark:bg-[#8fce6a] dark:text-[#12200e] hover:opacity-95 cursor-pointer whitespace-nowrap shrink-0"
            >
              {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
              <span>{copied ? 'Copiado!' : 'Copiar'}</span>
            </button>
          </div>
        </div>

        <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#3f7a2a]/15 dark:border-[#8fce6a]/20 text-xs">
          <span className="opacity-75">
            Dica: você pode testar abrindo o link em outra aba do navegador.
          </span>
          <a
            href={studentUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-1 font-semibold text-[#3f7a2a] dark:text-[#8fce6a] hover:underline whitespace-nowrap shrink-0"
          >
            <span>Abrir link</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
        </div>
      </div>
    </div>
  );
}
