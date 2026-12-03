import { useEffect, useRef, useState } from 'react';
import { MessageCircle, Send, X } from 'lucide-react';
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
          {recentFeed.length > 0 && (
            <div className="w-full space-y-1">
              {recentFeed.map((m) => (
                <div
                  key={m.id}
                  className="inline-flex max-w-full items-start gap-1.5 bg-[#121c10]/60 text-[#f5faef] rounded-lg px-2 py-1 text-[11px] sm:text-xs leading-snug shadow-sm"
                >
                  <span
                    className="w-2 h-2 rounded-full shrink-0 mt-1"
                    style={{ backgroundColor: m.color }}
                  />
                  <div className="min-w-0 break-words">
                    <span className="font-bold text-[#d8f3c6]">{m.author}: </span>
                    <span>{m.text}</span>
                  </div>
                </div>
              ))}
            </div>
          )}

          <button
            type="button"
            onClick={() => setOpen(true)}
            aria-label="Abrir chat"
            className="pointer-events-auto min-h-[36px] px-2.5 py-1.5 rounded-xl flex items-center gap-1.5 bg-[#fafcf6]/90 dark:bg-[#182215]/90 text-[#1f2e18] dark:text-[#e6eedb] border border-[#3f7a2a]/30 dark:border-[#8fce6a]/30 shadow-md text-xs font-semibold hover:bg-[#eef4e7] dark:hover:bg-[#23321f] active:scale-95 transition-transform cursor-pointer"
          >
            <MessageCircle className="w-3.5 h-3.5 text-[#3f7a2a] dark:text-[#8fce6a]" aria-hidden="true" />
            <span>Chat</span>
            {messages.length > 0 && (
              <span className="font-[var(--font-mono)] text-[10px] opacity-70 tabular-nums">
                ({messages.length})
              </span>
            )}
          </button>
        </>
      ) : (
        <div className="pointer-events-auto w-full bg-[#fafcf6]/96 dark:bg-[#182215]/96 text-[#1f2e18] dark:text-[#e6eedb] border border-[#3f7a2a]/35 dark:border-[#8fce6a]/35 rounded-xl p-2.5 shadow-xl space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-bold uppercase tracking-wider opacity-75">
              Chat ({playersCount})
            </span>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Fechar chat"
              className="flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-semibold hover:bg-black/5 dark:hover:bg-white/10 cursor-pointer"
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
              <p className="opacity-60 py-1">Nenhuma mensagem ainda.</p>
            ) : (
              expandedList.map((m) => (
                <div
                  key={m.id}
                  className="flex items-start gap-1.5 px-2 py-1 rounded-lg bg-black/[0.04] dark:bg-white/[0.05]"
                >
                  <span
                    className="w-2 h-2 rounded-full shrink-0 mt-1"
                    style={{ backgroundColor: m.color }}
                  />
                  <div className="min-w-0 break-words">
                    <span className="font-bold">{m.author}: </span>
                    <span>{m.text}</span>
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
              className="flex-1 min-w-0 px-2.5 py-1.5 rounded-lg text-xs bg-transparent border border-[#3f7a2a]/30 dark:border-[#8fce6a]/30 focus:outline-none focus:border-[#3f7a2a] dark:focus:border-[#8fce6a]"
            />
            <button
              type="submit"
              aria-label="Enviar mensagem"
              className="px-2.5 py-1.5 min-h-[32px] rounded-lg bg-[#3f7a2a] text-white dark:bg-[#8fce6a] dark:text-[#12200e] cursor-pointer shrink-0"
            >
              <Send className="w-3.5 h-3.5" />
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
