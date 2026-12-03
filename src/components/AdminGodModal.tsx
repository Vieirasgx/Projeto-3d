import { useState } from 'react';
import {
  CloudRain,
  Crown,
  DoorOpen,
  Eraser,
  Feather,
  Flame,
  Gauge,
  Ghost,
  Lock,
  Megaphone,
  Moon,
  PauseCircle,
  PlayCircle,
  RotateCcw,
  Sparkles,
  Sprout,
  Sun,
  Sunrise,
  Trash2,
  UserCheck,
  UserX,
  Users,
  X,
} from 'lucide-react';
import { AdminWorldState, MultiplayerPlayer, SkyPreset } from '../scene/data';
import { EngineHudState } from '../scene/HortaEngine';

type AdminTab = 'poderes' | 'mundo' | 'turma';

interface AdminGodModalProps {
  open: boolean;
  onClose: () => void;
  hud: EngineHudState;
  adminWorld: AdminWorldState;
  players: MultiplayerPlayer[];
  selfId: string | null;
  onToggleFly: () => void;
  onToggleNoclip: () => void;
  onSetSpeed: (speed: number) => void;
  onAction: (action: string, payload?: Record<string, unknown>) => void;
  onTeleportTo: (x: number, z: number) => void;
}

export function AdminGodModal({
  open,
  onClose,
  hud,
  adminWorld,
  players,
  selfId,
  onToggleFly,
  onToggleNoclip,
  onSetSpeed,
  onAction,
  onTeleportTo,
}: AdminGodModalProps) {
  const [tab, setTab] = useState<AdminTab>('poderes');
  const [announceInput, setAnnounceInput] = useState('');
  const [chalkInput, setChalkInput] = useState(adminWorld.chalkboardText || '');

  if (!open || !hud.isAdmin) return null;

  const skyOptions: { id: SkyPreset; label: string; icon: typeof Sun }[] = [
    { id: 'dia', label: 'Dia', icon: Sun },
    { id: 'por-do-sol', label: 'Pôr do Sol', icon: Sunrise },
    { id: 'noite', label: 'Noite', icon: Moon },
    { id: 'chuva', label: 'Chuva', icon: CloudRain },
  ];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Painel God Mode do Administrador"
      className="fixed inset-x-3 top-14 sm:top-16 mx-auto max-w-2xl max-h-[calc(100dvh-5rem)] flex flex-col z-50 bg-[#fafcf6] dark:bg-[#141d12] text-[#1f2e18] dark:text-[#e6eedb] border-2 border-[#d4a017]/60 rounded-2xl shadow-2xl overflow-hidden"
    >
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 bg-[#f6ecd2] dark:bg-[#232012] border-b border-[#d4a017]/35">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-8 h-8 rounded-lg bg-[#d4a017] text-[#141d12] flex items-center justify-center shrink-0">
            <Crown className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <h2 className="font-[var(--font-display)] font-bold text-sm sm:text-base truncate">
              Painel Administrador
            </h2>
            <p className="text-[11px] opacity-80 truncate">
              Controle total em tempo real sobre a escola e visitantes
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Fechar painel administrador"
          className="w-8 h-8 rounded-lg flex items-center justify-center hover:bg-black/10 dark:hover:bg-white/10 cursor-pointer shrink-0"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Tabs */}
      <div className="px-4 pt-3">
        <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-[#e6eedb] dark:bg-[#212e1d] text-xs font-semibold">
          <button
            type="button"
            onClick={() => setTab('poderes')}
            className={`flex items-center justify-center gap-1.5 py-2 rounded-lg cursor-pointer transition-colors ${
              tab === 'poderes'
                ? 'bg-[#d4a017] text-[#141d12]'
                : 'hover:bg-black/5 dark:hover:bg-white/5'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>Poderes</span>
          </button>
          <button
            type="button"
            onClick={() => setTab('mundo')}
            className={`flex items-center justify-center gap-1.5 py-2 rounded-lg cursor-pointer transition-colors ${
              tab === 'mundo'
                ? 'bg-[#d4a017] text-[#141d12]'
                : 'hover:bg-black/5 dark:hover:bg-white/5'
            }`}
          >
            <Sun className="w-3.5 h-3.5" />
            <span>Mundo & Lousa</span>
          </button>
          <button
            type="button"
            onClick={() => setTab('turma')}
            className={`flex items-center justify-center gap-1.5 py-2 rounded-lg cursor-pointer transition-colors ${
              tab === 'turma'
                ? 'bg-[#d4a017] text-[#141d12]'
                : 'hover:bg-black/5 dark:hover:bg-white/5'
            }`}
          >
            <Users className="w-3.5 h-3.5" />
            <span>Turma ({players.length})</span>
          </button>
        </div>
      </div>

      {/* Body */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4 text-xs">
        {tab === 'poderes' && (
          <>
            <section className="space-y-2">
              <h3 className="font-semibold uppercase tracking-wider opacity-70 text-[11px]">
                Movimento especial (somente você)
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={onToggleFly}
                  className={`flex items-center justify-between px-3.5 py-2.5 rounded-xl font-semibold border cursor-pointer transition-colors ${
                    hud.adminFly
                      ? 'bg-[#3f7a2a] text-white border-[#3f7a2a] dark:bg-[#8fce6a] dark:text-[#12200e]'
                      : 'border-[#3f7a2a]/25 dark:border-[#8fce6a]/25 hover:bg-[#e6eedb] dark:hover:bg-[#212e1d]'
                  }`}
                >
                  <span className="flex items-center gap-2">
                    <Feather className="w-4 h-4" />
                    <span>Voo livre (Espaço / C)</span>
                  </span>
                  <span>{hud.adminFly ? 'Ativo' : 'Desligado'}</span>
                </button>

                <button
                  type="button"
                  onClick={onToggleNoclip}
                  className={`flex items-center justify-between px-3.5 py-2.5 rounded-xl font-semibold border cursor-pointer transition-colors ${
                    hud.adminNoclip
                      ? 'bg-[#3f7a2a] text-white border-[#3f7a2a] dark:bg-[#8fce6a] dark:text-[#12200e]'
                      : 'border-[#3f7a2a]/25 dark:border-[#8fce6a]/25 hover:bg-[#e6eedb] dark:hover:bg-[#212e1d]'
                  }`}
                >
                  <span className="flex items-center gap-2">
                    <Ghost className="w-4 h-4" />
                    <span>Atravessar paredes</span>
                  </span>
                  <span>{hud.adminNoclip ? 'Ativo' : 'Desligado'}</span>
                </button>
              </div>

              <div className="flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl bg-[#e6eedb]/70 dark:bg-[#212e1d]">
                <span className="flex items-center gap-2 font-semibold">
                  <Gauge className="w-4 h-4 text-[#3f7a2a] dark:text-[#8fce6a]" />
                  <span>Velocidade de caminhada</span>
                </span>
                <div className="flex items-center gap-1">
                  {[1, 2, 3.5].map((sp) => (
                    <button
                      key={sp}
                      type="button"
                      onClick={() => onSetSpeed(sp)}
                      className={`px-2.5 py-1 rounded-lg font-[var(--font-mono)] font-bold cursor-pointer ${
                        hud.adminSpeed === sp
                          ? 'bg-[#3f7a2a] text-white dark:bg-[#8fce6a] dark:text-[#12200e]'
                          : 'bg-black/5 dark:bg-white/10 hover:opacity-80'
                      }`}
                    >
                      {sp}x
                    </button>
                  ))}
                </div>
              </div>
            </section>

            <section className="space-y-2 pt-3 border-t border-[#3f7a2a]/15 dark:border-[#8fce6a]/20">
              <h3 className="font-semibold uppercase tracking-wider opacity-70 text-[11px]">
                Ações instantâneas no mapa
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => onAction('summon_all')}
                  className="flex items-center gap-2 px-3.5 py-2.5 rounded-xl font-semibold bg-[#e6eedb] dark:bg-[#212e1d] hover:opacity-90 cursor-pointer text-left"
                >
                  <UserCheck className="w-4 h-4 text-[#3f7a2a] dark:text-[#8fce6a]" />
                  <span>Puxar toda a turma até mim</span>
                </button>

                <button
                  type="button"
                  onClick={() => onAction('clear_spray')}
                  className="flex items-center gap-2 px-3.5 py-2.5 rounded-xl font-semibold bg-[#e6eedb] dark:bg-[#212e1d] hover:opacity-90 cursor-pointer text-left"
                >
                  <Eraser className="w-4 h-4 text-[#3f7a2a] dark:text-[#8fce6a]" />
                  <span>Limpar todo o spray dos muros ({hud.sprayCount})</span>
                </button>

                <button
                  type="button"
                  onClick={() => onAction('fill_garden')}
                  className="flex items-center gap-2 px-3.5 py-2.5 rounded-xl font-semibold bg-[#e6eedb] dark:bg-[#212e1d] hover:opacity-90 cursor-pointer text-left"
                >
                  <Sprout className="w-4 h-4 text-[#3f7a2a] dark:text-[#8fce6a]" />
                  <span>Encher horta e composteira 100%</span>
                </button>

                <button
                  type="button"
                  onClick={() => onAction('reset_balls')}
                  className="flex items-center gap-2 px-3.5 py-2.5 rounded-xl font-semibold bg-[#e6eedb] dark:bg-[#212e1d] hover:opacity-90 cursor-pointer text-left"
                >
                  <RotateCcw className="w-4 h-4 text-[#3f7a2a] dark:text-[#8fce6a]" />
                  <span>Resetar bolas no centro</span>
                </button>

                <button
                  type="button"
                  onClick={() => onAction('doors', { open: true })}
                  className="flex items-center gap-2 px-3.5 py-2.5 rounded-xl font-semibold bg-[#e6eedb] dark:bg-[#212e1d] hover:opacity-90 cursor-pointer text-left"
                >
                  <DoorOpen className="w-4 h-4 text-[#3f7a2a] dark:text-[#8fce6a]" />
                  <span>Abrir todos os portões</span>
                </button>

                <button
                  type="button"
                  onClick={() => onAction('doors', { open: false })}
                  className="flex items-center gap-2 px-3.5 py-2.5 rounded-xl font-semibold bg-[#e6eedb] dark:bg-[#212e1d] hover:opacity-90 cursor-pointer text-left"
                >
                  <Lock className="w-4 h-4 text-[#3f7a2a] dark:text-[#8fce6a]" />
                  <span>Fechar todos os portões</span>
                </button>
              </div>
            </section>
          </>
        )}

        {tab === 'mundo' && (
          <>
            <section className="space-y-2">
              <h3 className="font-semibold uppercase tracking-wider opacity-70 text-[11px]">
                Céu, iluminação e clima global
              </h3>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {skyOptions.map((opt) => {
                  const Icon = opt.icon;
                  const active = adminWorld.skyPreset === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => onAction('sky', { skyPreset: opt.id })}
                      className={`flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl font-semibold border cursor-pointer transition-colors ${
                        active
                          ? 'bg-[#3f7a2a] text-white border-[#3f7a2a] dark:bg-[#8fce6a] dark:text-[#12200e]'
                          : 'border-[#3f7a2a]/25 dark:border-[#8fce6a]/25 hover:bg-[#e6eedb] dark:hover:bg-[#212e1d]'
                      }`}
                    >
                      <Icon className="w-4 h-4" />
                      <span>{opt.label}</span>
                    </button>
                  );
                })}
              </div>
            </section>

            <section className="space-y-2 pt-3 border-t border-[#3f7a2a]/15 dark:border-[#8fce6a]/20">
              <h3 className="font-semibold uppercase tracking-wider opacity-70 text-[11px]">
                Física das bolas e atenção dos visitantes
              </h3>
              <div className="flex flex-wrap items-center gap-2">
                {(
                  [
                    { id: 'normal', label: 'Normal' },
                    { id: 'lua', label: 'Baixa (Lua)' },
                    { id: 'turbo', label: 'Turbo' },
                  ] as const
                ).map((g) => (
                  <button
                    key={g.id}
                    type="button"
                    onClick={() => onAction('gravity', { ballGravity: g.id })}
                    className={`flex items-center gap-1.5 px-3 py-2 rounded-xl font-semibold border cursor-pointer ${
                      adminWorld.ballGravity === g.id
                        ? 'bg-[#3f7a2a] text-white border-[#3f7a2a] dark:bg-[#8fce6a] dark:text-[#12200e]'
                        : 'border-[#3f7a2a]/25 dark:border-[#8fce6a]/25 hover:bg-[#e6eedb] dark:hover:bg-[#212e1d]'
                    }`}
                  >
                    <Flame className="w-3.5 h-3.5" />
                    <span>Bola: {g.label}</span>
                  </button>
                ))}

                <button
                  type="button"
                  onClick={() => onAction('freeze', { frozen: !adminWorld.frozen })}
                  className={`flex items-center gap-1.5 px-3 py-2 rounded-xl font-semibold border cursor-pointer ml-auto ${
                    adminWorld.frozen
                      ? 'bg-[#b91c1c] text-white border-[#b91c1c]'
                      : 'border-[#3f7a2a]/25 dark:border-[#8fce6a]/25 hover:bg-[#e6eedb] dark:hover:bg-[#212e1d]'
                  }`}
                >
                  {adminWorld.frozen ? (
                    <>
                      <PlayCircle className="w-4 h-4" />
                      <span>Liberar alunos</span>
                    </>
                  ) : (
                    <>
                      <PauseCircle className="w-4 h-4" />
                      <span>Congelar visitantes</span>
                    </>
                  )}
                </button>
              </div>
            </section>

            <section className="space-y-2 pt-3 border-t border-[#3f7a2a]/15 dark:border-[#8fce6a]/20">
              <h3 className="font-semibold uppercase tracking-wider opacity-70 text-[11px]">
                Anúncio global na tela de todos
              </h3>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  onAction('announce', { text: announceInput.trim() });
                  setAnnounceInput('');
                }}
                className="flex items-center gap-2"
              >
                <input
                  type="text"
                  maxLength={100}
                  value={announceInput}
                  onChange={(e) => setAnnounceInput(e.target.value)}
                  placeholder="Ex: Atenção turma! Vamos para a quadra..."
                  className="flex-1 min-w-0 px-3 py-2 rounded-xl bg-transparent border border-[#3f7a2a]/35 dark:border-[#8fce6a]/35 focus:outline-none"
                />
                <button
                  type="submit"
                  className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl font-bold bg-[#d4a017] text-[#141d12] cursor-pointer whitespace-nowrap"
                >
                  <Megaphone className="w-3.5 h-3.5" />
                  <span>Anunciar</span>
                </button>
                {adminWorld.announcement && (
                  <button
                    type="button"
                    onClick={() => onAction('announce', { text: '' })}
                    className="px-2.5 py-2 rounded-xl border border-[#3f7a2a]/25 hover:bg-black/5 cursor-pointer"
                  >
                    Limpar
                  </button>
                )}
              </form>
            </section>

            <section className="space-y-2 pt-3 border-t border-[#3f7a2a]/15 dark:border-[#8fce6a]/20">
              <h3 className="font-semibold uppercase tracking-wider opacity-70 text-[11px]">
                Texto da lousa das Salas 1 e 2
              </h3>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  onAction('chalkboard', { text: chalkInput });
                }}
                className="space-y-2"
              >
                <textarea
                  rows={2}
                  maxLength={120}
                  value={chalkInput}
                  onChange={(e) => setChalkInput(e.target.value)}
                  placeholder="Escreva no quadro da escola..."
                  className="w-full px-3 py-2 rounded-xl bg-transparent border border-[#3f7a2a]/35 dark:border-[#8fce6a]/35 focus:outline-none"
                />
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl font-bold bg-[#3f7a2a] text-white dark:bg-[#8fce6a] dark:text-[#12200e] cursor-pointer"
                >
                  Atualizar Lousa 3D
                </button>
              </form>
            </section>
          </>
        )}

        {tab === 'turma' && (
          <>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-semibold opacity-80">
                Gerenciar pontuação e posição de todos os participantes
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => onAction('give_score', { targetId: 'all', amount: 20 })}
                  className="px-3 py-1.5 rounded-lg font-bold bg-[#3f7a2a] text-white dark:bg-[#8fce6a] dark:text-[#12200e] cursor-pointer"
                >
                  +20 pts para todos
                </button>
                <button
                  type="button"
                  onClick={() => onAction('reset_scores')}
                  className="flex items-center gap-1 px-3 py-1.5 rounded-lg font-semibold border border-[#b91c1c]/40 text-[#b91c1c] dark:text-[#fca5a5] cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Zerar placar</span>
                </button>
              </div>
            </div>

            <div className="space-y-2">
              {players.map((p) => {
                const isSelf = p.id === selfId;
                return (
                  <div
                    key={p.id}
                    className="flex flex-wrap items-center justify-between gap-2 px-3 py-2.5 rounded-xl bg-[#e6eedb]/70 dark:bg-[#212e1d]"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className="w-3 h-3 rounded-full shrink-0"
                        style={{ backgroundColor: p.color }}
                      />
                      <span className="font-semibold truncate">
                        {p.name}
                        {isSelf ? ' (Você · ADM)' : p.isAdmin ? ' (ADM)' : ''}
                      </span>
                      <span className="font-[var(--font-mono)] opacity-75 tabular-nums">
                        {p.score} pts · {p.goals} gols
                      </span>
                    </div>

                    {!isSelf && (
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <button
                          type="button"
                          onClick={() => {
                            onTeleportTo(p.x, p.z);
                            onClose();
                          }}
                          className="px-2.5 py-1 rounded-lg font-semibold bg-white/80 dark:bg-black/25 hover:opacity-85 cursor-pointer"
                        >
                          Ir até
                        </button>
                        <button
                          type="button"
                          onClick={() => onAction('teleport_player', { targetId: p.id })}
                          className="px-2.5 py-1 rounded-lg font-semibold bg-white/80 dark:bg-black/25 hover:opacity-85 cursor-pointer"
                        >
                          Puxar
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            onAction('give_score', { targetId: p.id, amount: 10 })
                          }
                          className="px-2.5 py-1 rounded-lg font-semibold bg-[#3f7a2a] text-white dark:bg-[#8fce6a] dark:text-[#12200e] cursor-pointer"
                        >
                          +10 pts
                        </button>
                        <button
                          type="button"
                          onClick={() => onAction('kick_player', { targetId: p.id })}
                          title="Remover da sala"
                          aria-label={`Remover ${p.name}`}
                          className="p-1.5 rounded-lg text-[#b91c1c] dark:text-[#fca5a5] hover:bg-[#b91c1c]/15 cursor-pointer"
                        >
                          <UserX className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
