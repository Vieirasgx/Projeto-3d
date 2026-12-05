import { useEffect, useRef, useState } from 'react';
import { MessageSquare, Send, X } from 'lucide-react';
import { ChatMessage } from '../scene/data';

interface LiveChatOverlayProps {
  visible: boolean;
  messages: ChatMessage[];
  playersCount: number;
  onSendChat: (text: string) => void;
}

export function LiveChatOverlay({
  visible,
  messages,
  playersCount,
  onSendChat,
}: LiveChatOverlayProps) {
  const [open, setOpen] = useState(false);
  const [text, setText] = useState('');
  const listRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (open && listRef.current) {
      listRef.current.scrollTop = listRef.current.scrollHeight;
    }
  }, [open, messages.length]);

  if (!visible) return null;

  const recentFeed = messages.slice(-4);
  const expandedList = messages.slice(-16);

  return (
    <div className="fixed top-[max(0.65rem,env(safe-area-inset-top))] left-[max(0.75rem,env(safe-area-inset-left))] z-25 w-[min(280px,54vw)] sm:w-[310px] pointer-events-none flex flex-col items-start gap-1.5">
      {!open ? (
        <>
          <button
            type="button"
            onClick={() => setOpen(true)}
            aria-label="Abrir chat"
            className="pointer-events-auto min-h-[42px] px-3.5 py-1.5 rounded-xl flex items-center gap-2 bg-[#0b1b13]/92 text-[#f5efe2] border border-[#d6ccb4]/30 shadow-[0_4px_16px_rgba(6,16,11,0.45)] text-xs font-bold hover:border-[#86efac]/60 hover:bg-[#11281d] active:scale-95 transition-all cursor-pointer"
          >
            <MessageSquare className="w-4 h-4 text-[#86efac]" aria-hidden="true" />
            <span>Chat</span>
            {messages.length > 0 && (
              <span className="font-[var(--font-mono)] text-[10px] text-[#e9c46a] tabular-nums">
                {messages.length}
              </span>
            )}
          </button>

          {recentFeed.length > 0 && (
            <div className="w-full space-y-1">
              {recentFeed.map((m) => (
                <div
                  key={m.id}
                  className="inline-flex max-w-full items-start gap-1.5 bg-[#0b1b13]/84 text-[#f5efe2] border border-[#d6ccb4]/20 rounded-xl px-2.5 py-1 text-[11px] sm:text-xs leading-snug shadow-sm"
                >
                  <span
                    className="w-2 h-2 rounded-full shrink-0 mt-1 border border-white/25"
                    style={{ backgroundColor: m.color }}
                  />
                  <div className="min-w-0 break-words">
                    <span className="font-bold text-[#86efac]">{m.author}: </span>
                    <span>{m.text}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </>
      ) : (
        <div
          onPointerDown={(e) => e.stopPropagation()}
          className="pointer-events-auto w-full bg-[#0b1b13]/96 text-[#f5efe2] border border-[#d6ccb4]/32 rounded-2xl p-3 shadow-[0_12px_32px_rgba(5,14,9,0.62)] space-y-2"
        >
          <div className="flex items-center justify-between gap-2 pb-1.5 border-b border-[#d6ccb4]/16">
            <span className="font-[var(--font-display)] text-xs font-bold text-[#86efac] tabular-nums">
              Chat da turma · {playersCount}
            </span>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Fechar chat"
              className="flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-semibold text-[#c5d1c8] hover:text-[#f5efe2] hover:bg-white/10 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Fechar</span>
            </button>
          </div>

          <div
            ref={listRef}
            className="max-h-36 overflow-y-auto space-y-1 pr-0.5 text-[11px] sm:text-xs"
          >
            {expandedList.length === 0 ? (
              <p className="text-[#9aa89e] py-1">Nenhuma mensagem ainda.</p>
            ) : (
              expandedList.map((m) => (
                <div
                  key={m.id}
                  className="flex items-start gap-1.5 px-2 py-1 rounded-lg bg-[#08130d]/85 border border-[#d6ccb4]/12"
                >
                  <span
                    className="w-2 h-2 rounded-full shrink-0 mt-1 border border-white/20"
                    style={{ backgroundColor: m.color }}
                  />
                  <div className="min-w-0 break-words">
                    <span className="font-bold text-[#86efac]">{m.author}: </span>
                    <span className="text-[#f5efe2]">{m.text}</span>
                  </div>
                </div>
              ))
            )}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (text.trim()) {
                onSendChat(text.trim());
                setText('');
              }
            }}
            className="flex items-center gap-1.5"
          >
            <input
              type="text"
              value={text}
              maxLength={80}
              autoFocus
              onChange={(e) => setText(e.target.value)}
              placeholder="Escrever mensagem..."
              className="flex-1 min-w-0 px-2.5 py-1.5 rounded-xl text-xs bg-[#08130d] text-[#f5efe2] placeholder:text-[#8ea094] border border-[#d6ccb4]/28 focus:outline-none focus:border-[#86efac]"
            />
            <button
              type="submit"
              aria-label="Enviar mensagem"
              className="px-2.5 py-1.5 min-h-[32px] rounded-xl bg-[#2d6a4f] hover:bg-[#388060] text-[#f5efe2] border border-[#86efac]/45 cursor-pointer shrink-0 transition-colors"
            >
              <Send className="w-3.5 h-3.5" />
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
