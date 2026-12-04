import { useState } from 'react';
import {
  ArrowUpFromLine,
  Bell,
  CloudRain,
  Compass,
  Crown,
  DoorOpen,
  Droplets,
  Eraser,
  EyeOff,
  Feather,
  Flame,
  FlaskConical,
  Gauge,
  Ghost,
  Lock,
  Megaphone,
  Moon,
  Paintbrush,
  PauseCircle,
  PlayCircle,
  RotateCcw,
  Shield,
  Sparkles,
  Sprout,
  Sun,
  Sunrise,
  Trash2,
  Trophy,
  UserCheck,
  UserX,
  Users,
  Video,
  Volume2,
  X,
  Zap,
} from 'lucide-react';
import {
  AdminTestId,
  AdminWorldState,
  AvatarPose,
  MultiplayerPlayer,
  SkyPreset,
} from '../scene/data';
import { EngineHudState } from '../scene/HortaEngine';

type AdminTab = 'poderes' | 'mundo' | 'eventos' | 'testes' | 'turma';

interface AdminGodModalProps {
  open: boolean;
  onClose: () => void;
  hud: EngineHudState;
  adminWorld: AdminWorldState;
  players: MultiplayerPlayer[];
  selfId: string | null;
  onToggleFly: () => void;
  onToggleNoclip: () => void;
  onToggleSuperJump: () => void;
  onToggleInvisible: () => void;
  onSetSpeed: (speed: number) => void;
  onSummonBall: (ballIndex: 0 | 1) => void;
  onAction: (action: string, payload?: Record<string, unknown>) => void;
  onRunTest: (testId: AdminTestId) => void;
  onTeleportTo: (x: number, z: number) => void;
}

const DM_TELEPORT_SPOTS: { id: string; label: string; x: number; z: number }[] = [
  { id: 'entrada', label: 'Entrada Principal', x: 14.5, z: 57.5 },
  { id: 'nicho', label: 'Nicho 2 Portas (Corredor)', x: -46.8, z: 0.4 },
  { id: 'coordenacao', label: 'Coordenação de Pátio', x: -50.8, z: 7.4 },
  { id: 'fundos_salas', label: 'Janelas Fundos (Oeste)', x: -62.4, z: 0.4 },
  { id: 'horta', label: 'Horta Principal', x: 5.2, z: 0.4 },
  { id: 'sala1', label: 'Sala 1 (Ampliada)', x: -20.5, z: -5.5 },
  { id: 'quadra', label: 'Quadra Coberta', x: -6.0, z: -32.0 },
  { id: 'mini', label: 'Mini Campo', x: -36.5, z: -33.0 },
  { id: 'podium', label: 'Pódio dos Campeões', x: 14.2, z: 44.5 },
  { id: 'torre', label: 'Torre de Água', x: 8.8, z: 6.2 },
];

const MASS_POSES: { pose: AvatarPose; label: string }[] = [
  { pose: 'cheer', label: 'Comemorar' },
  { pose: 'jump', label: 'Pular' },
  { pose: 'wave', label: 'Acenar' },
  { pose: 'clap', label: 'Palmas' },
  { pose: 'thumbsup', label: 'Joinha' },
];

export function AdminGodModal({
  open,
  onClose,
  hud,
  adminWorld,
  players,
  selfId,
  onToggleFly,
  onToggleNoclip,
  onToggleSuperJump,
  onToggleInvisible,
  onSetSpeed,
  onSummonBall,
  onAction,
  onRunTest,
  onTeleportTo,
}: AdminGodModalProps) {
  const [tab, setTab] = useState<AdminTab>('poderes');
  const [announceInput, setAnnounceInput] = useState('');
  const [chalkInput, setChalkInput] = useState(adminWorld.chalkboardText || '');

  if (!open || !hud.isAdmin) return null;

  const triggerTest = (id: AdminTestId, keepOpen = false) => {
    onRunTest(id);
    if (!keepOpen) onClose();
  };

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
      aria-label="Painel DM e God Mode do Administrador"
      className="fixed inset-x-3 top-14 sm:top-16 mx-auto max-w-2xl max-h-[calc(100dvh-5rem)] flex flex-col z-50 bg-[#fafcf6] dark:bg-[#141d12] text-[#1f2e18] dark:text-[#e6eedb] border-2 border-[#d4a017]/65 rounded-2xl shadow-2xl overflow-hidden"
    >
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 bg-[#f6ecd2] dark:bg-[#232012] border-b border-[#d4a017]/35">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-8 h-8 rounded-lg bg-[#d4a017] text-[#141d12] flex items-center justify-center shrink-0">
            <Crown className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <h2 className="font-[var(--font-display)] font-bold text-sm sm:text-base truncate">
              Painel DM · God Mode
            </h2>
            <p className="text-[11px] opacity-80 truncate">
              Poderes avançados de mestre da sala em tempo real
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Fechar painel DM"
          className="w-8 h-8 rounded-lg flex items-center justify-center hover:bg-black/10 dark:hover:bg-white/10 cursor-pointer shrink-0"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Tabs */}
      <div className="px-4 pt-3">
        <div className="grid grid-cols-5 gap-1 p-1 rounded-xl bg-[#e6eedb] dark:bg-[#212e1d] text-[10px] sm:text-xs font-semibold">
          <button
            type="button"
            onClick={() => setTab('poderes')}
            className={`flex items-center justify-center gap-1 py-2 rounded-lg cursor-pointer transition-colors ${
              tab === 'poderes'
                ? 'bg-[#d4a017] text-[#141d12]'
                : 'hover:bg-black/5 dark:hover:bg-white/5'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5 shrink-0" />
            <span>Poderes</span>
          </button>
          <button
            type="button"
            onClick={() => setTab('mundo')}
            className={`flex items-center justify-center gap-1 py-2 rounded-lg cursor-pointer transition-colors ${
              tab === 'mundo'
                ? 'bg-[#d4a017] text-[#141d12]'
                : 'hover:bg-black/5 dark:hover:bg-white/5'
            }`}
          >
            <Sun className="w-3.5 h-3.5 shrink-0" />
            <span>Mundo</span>
          </button>
          <button
            type="button"
            onClick={() => setTab('eventos')}
            className={`flex items-center justify-center gap-1 py-2 rounded-lg cursor-pointer transition-colors ${
              tab === 'eventos'
                ? 'bg-[#d4a017] text-[#141d12]'
                : 'hover:bg-black/5 dark:hover:bg-white/5'
            }`}
          >
            <Trophy className="w-3.5 h-3.5 shrink-0" />
            <span>Eventos</span>
          </button>
          <button
            type="button"
            onClick={() => setTab('testes')}
            className={`flex items-center justify-center gap-1 py-2 rounded-lg cursor-pointer transition-colors ${
              tab === 'testes'
                ? 'bg-[#d4a017] text-[#141d12]'
                : 'hover:bg-black/5 dark:hover:bg-white/5'
            }`}
          >
            <FlaskConical className="w-3.5 h-3.5 shrink-0" />
            <span>Testes</span>
          </button>
          <button
            type="button"
            onClick={() => setTab('turma')}
            className={`flex items-center justify-center gap-1 py-2 rounded-lg cursor-pointer transition-colors ${
              tab === 'turma'
                ? 'bg-[#d4a017] text-[#141d12]'
                : 'hover:bg-black/5 dark:hover:bg-white/5'
            }`}
          >
            <Users className="w-3.5 h-3.5 shrink-0" />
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
                Habilidades de movimentação DM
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
                  <span>{hud.adminFly ? 'Ativo' : 'Off'}</span>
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
                  <span>{hud.adminNoclip ? 'Ativo' : 'Off'}</span>
                </button>

                <button
                  type="button"
                  onClick={onToggleSuperJump}
                  className={`flex items-center justify-between px-3.5 py-2.5 rounded-xl font-semibold border cursor-pointer transition-colors ${
                    hud.adminSuperJump
                      ? 'bg-[#3f7a2a] text-white border-[#3f7a2a] dark:bg-[#8fce6a] dark:text-[#12200e]'
                      : 'border-[#3f7a2a]/25 dark:border-[#8fce6a]/25 hover:bg-[#e6eedb] dark:hover:bg-[#212e1d]'
                  }`}
                >
                  <span className="flex items-center gap-2">
                    <ArrowUpFromLine className="w-4 h-4" />
                    <span>Super pulo (2x altura)</span>
                  </span>
                  <span>{hud.adminSuperJump ? 'Ativo' : 'Off'}</span>
                </button>

                <button
                  type="button"
                  onClick={onToggleInvisible}
                  className={`flex items-center justify-between px-3.5 py-2.5 rounded-xl font-semibold border cursor-pointer transition-colors ${
                    hud.adminInvisible
                      ? 'bg-[#1d4ed8] text-white border-[#1d4ed8]'
                      : 'border-[#3f7a2a]/25 dark:border-[#8fce6a]/25 hover:bg-[#e6eedb] dark:hover:bg-[#212e1d]'
                  }`}
                >
                  <span className="flex items-center gap-2">
                    <EyeOff className="w-4 h-4" />
                    <span>Modo fantasma invisível</span>
                  </span>
                  <span>{hud.adminInvisible ? 'Ativo' : 'Off'}</span>
                </button>
              </div>

              <div className="flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl bg-[#e6eedb]/70 dark:bg-[#212e1d]">
                <span className="flex items-center gap-2 font-semibold">
                  <Gauge className="w-4 h-4 text-[#3f7a2a] dark:text-[#8fce6a]" />
                  <span>Velocidade DM</span>
                </span>
                <div className="flex items-center gap-1">
                  {[1, 2, 3.5, 5].map((sp) => (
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
              <h3 className="flex items-center gap-1.5 font-semibold uppercase tracking-wider opacity-70 text-[11px]">
                <Compass className="w-3.5 h-3.5" />
                <span>Teleporte rápido DM pelo mapa</span>
              </h3>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                {DM_TELEPORT_SPOTS.map((spot) => (
                  <button
                    key={spot.id}
                    type="button"
                    onClick={() => {
                      onTeleportTo(spot.x, spot.z);
                      onClose();
                    }}
                    className="px-2.5 py-2 rounded-lg font-semibold bg-[#e6eedb]/80 dark:bg-[#212e1d] hover:bg-[#d4a017] hover:text-[#141d12] transition-colors cursor-pointer text-left truncate"
                  >
                    {spot.label}
                  </button>
                ))}
              </div>
            </section>

            <section className="space-y-2 pt-3 border-t border-[#3f7a2a]/15 dark:border-[#8fce6a]/20">
              <h3 className="font-semibold uppercase tracking-wider opacity-70 text-[11px]">
                Comandos instantâneos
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
                  onClick={() => onAction('doors', { open: true })}
                  className="flex items-center gap-2 px-3.5 py-2.5 rounded-xl font-semibold bg-[#e6eedb] dark:bg-[#212e1d] hover:opacity-90 cursor-pointer text-left"
                >
                  <DoorOpen className="w-4 h-4 text-[#3f7a2a] dark:text-[#8fce6a]" />
                  <span>Abrir todos os portões e portas</span>
                </button>

                <button
                  type="button"
                  onClick={() => onAction('doors', { open: false })}
                  className="flex items-center gap-2 px-3.5 py-2.5 rounded-xl font-semibold bg-[#e6eedb] dark:bg-[#212e1d] hover:opacity-90 cursor-pointer text-left"
                >
                  <Lock className="w-4 h-4 text-[#3f7a2a] dark:text-[#8fce6a]" />
                  <span>Trancar todos os portões e portas</span>
                </button>

                <button
                  type="button"
                  onClick={() => onAction('clear_spray')}
                  className="flex items-center gap-2 px-3.5 py-2.5 rounded-xl font-semibold bg-[#e6eedb] dark:bg-[#212e1d] hover:opacity-90 cursor-pointer text-left"
                >
                  <Eraser className="w-4 h-4 text-[#3f7a2a] dark:text-[#8fce6a]" />
                  <span>Limpar todo o spray ({hud.sprayCount})</span>
                </button>
              </div>
            </section>
          </>
        )}

        {tab === 'mundo' && (
          <>
            <section className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-semibold uppercase tracking-wider opacity-70 text-[11px]">
                  Céu, iluminação e clima global
                </h3>
                <button
                  type="button"
                  onClick={() => onAction('rain', { rain: !adminWorld.rain })}
                  className={`flex items-center gap-1.5 px-3 py-1 rounded-lg font-semibold border cursor-pointer transition-colors ${
                    adminWorld.rain
                      ? 'bg-[#1d4ed8] text-white border-[#1d4ed8]'
                      : 'border-[#3f7a2a]/25 dark:border-[#8fce6a]/25 hover:bg-[#e6eedb] dark:hover:bg-[#212e1d]'
                  }`}
                >
                  <CloudRain className="w-3.5 h-3.5" />
                  <span>Chuva global: {adminWorld.rain ? 'Ativa' : 'Off'}</span>
                </button>
              </div>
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

        {tab === 'eventos' && (
          <>
            <section className="space-y-2">
              <h3 className="font-semibold uppercase tracking-wider opacity-70 text-[11px]">
                Eventos especiais DM para toda a escola
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => onAction('fireworks')}
                  className="flex items-center gap-2 px-3.5 py-2.5 rounded-xl font-bold bg-[#d4a017] text-[#141d12] hover:opacity-95 cursor-pointer text-left"
                >
                  <Sparkles className="w-4 h-4" />
                  <span>Soltar fogos e faíscas aqui</span>
                </button>

                <button
                  type="button"
                  onClick={() => onAction('ring_bell')}
                  className="flex items-center gap-2 px-3.5 py-2.5 rounded-xl font-semibold bg-[#e6eedb] dark:bg-[#212e1d] hover:opacity-90 cursor-pointer text-left"
                >
                  <Bell className="w-4 h-4 text-[#d4a017]" />
                  <span>Tocar sino escolar para todos</span>
                </button>

                <button
                  type="button"
                  onClick={() => onAction('grant_spray_all')}
                  className="flex items-center gap-2 px-3.5 py-2.5 rounded-xl font-semibold bg-[#e6eedb] dark:bg-[#212e1d] hover:opacity-90 cursor-pointer text-left"
                >
                  <Paintbrush className="w-4 h-4 text-[#3f7a2a] dark:text-[#8fce6a]" />
                  <span>Dar Spray de pintura para todos</span>
                </button>

                <button
                  type="button"
                  onClick={() => onAction('reset_seeds')}
                  className="flex items-center gap-2 px-3.5 py-2.5 rounded-xl font-semibold bg-[#e6eedb] dark:bg-[#212e1d] hover:opacity-90 cursor-pointer text-left"
                >
                  <Sparkles className="w-4 h-4 text-[#b8860b] dark:text-[#facc15]" />
                  <span>Reativar Sementes Douradas no mapa</span>
                </button>

                <button
                  type="button"
                  onClick={() => onAction('fill_garden')}
                  className="flex items-center gap-2 px-3.5 py-2.5 rounded-xl font-semibold bg-[#e6eedb] dark:bg-[#212e1d] hover:opacity-90 cursor-pointer text-left sm:col-span-2"
                >
                  <Sprout className="w-4 h-4 text-[#3f7a2a] dark:text-[#8fce6a]" />
                  <span>Encher horta e composteira 100%</span>
                </button>
              </div>
            </section>

            <section className="space-y-2 pt-3 border-t border-[#3f7a2a]/15 dark:border-[#8fce6a]/20">
              <h3 className="font-semibold uppercase tracking-wider opacity-70 text-[11px]">
                Coreografia em massa (todos os avatares)
              </h3>
              <div className="flex flex-wrap gap-1.5">
                {MASS_POSES.map((item) => (
                  <button
                    key={item.pose}
                    type="button"
                    onClick={() => onAction('mass_pose', { pose: item.pose })}
                    className="px-3 py-1.5 rounded-lg font-semibold bg-[#e6eedb] dark:bg-[#212e1d] hover:bg-[#3f7a2a] hover:text-white transition-colors cursor-pointer"
                  >
                    Todos: {item.label}
                  </button>
                ))}
              </div>
            </section>

            <section className="space-y-2.5 pt-3 border-t border-[#3f7a2a]/15 dark:border-[#8fce6a]/20">
              <h3 className="font-semibold uppercase tracking-wider opacity-70 text-[11px]">
                Controle DM de Futebol & Bolas
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <div className="p-3 rounded-xl bg-[#e6eedb]/70 dark:bg-[#212e1d] space-y-2">
                  <div className="flex items-center justify-between font-bold">
                    <span>Quadra Coberta</span>
                    <span className="font-[var(--font-mono)] tabular-nums">
                      Verde {hud.footballScores.quadra[0]} × {hud.footballScores.quadra[1]} Amarelo
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <button
                      type="button"
                      onClick={() =>
                        onAction('football_score', { courtKey: 'quadra', team: 'verde', delta: 1 })
                      }
                      className="px-2.5 py-1 rounded-lg font-bold bg-[#15803d] text-white cursor-pointer"
                    >
                      +1 Verde
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        onAction('football_score', { courtKey: 'quadra', team: 'amarelo', delta: 1 })
                      }
                      className="px-2.5 py-1 rounded-lg font-bold bg-[#ca8a04] text-[#141d12] cursor-pointer"
                    >
                      +1 Amarelo
                    </button>
                    <button
                      type="button"
                      onClick={() => onSummonBall(0)}
                      className="px-2.5 py-1 rounded-lg font-semibold bg-black/10 dark:bg-white/10 cursor-pointer ml-auto"
                    >
                      Puxar bola
                    </button>
                  </div>
                </div>

                <div className="p-3 rounded-xl bg-[#e6eedb]/70 dark:bg-[#212e1d] space-y-2">
                  <div className="flex items-center justify-between font-bold">
                    <span>Mini Campo</span>
                    <span className="font-[var(--font-mono)] tabular-nums">
                      Verde {hud.footballScores.mini[0]} × {hud.footballScores.mini[1]} Amarelo
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <button
                      type="button"
                      onClick={() =>
                        onAction('football_score', { courtKey: 'mini', team: 'verde', delta: 1 })
                      }
                      className="px-2.5 py-1 rounded-lg font-bold bg-[#15803d] text-white cursor-pointer"
                    >
                      +1 Verde
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        onAction('football_score', { courtKey: 'mini', team: 'amarelo', delta: 1 })
                      }
                      className="px-2.5 py-1 rounded-lg font-bold bg-[#ca8a04] text-[#141d12] cursor-pointer"
                    >
                      +1 Amarelo
                    </button>
                    <button
                      type="button"
                      onClick={() => onSummonBall(1)}
                      className="px-2.5 py-1 rounded-lg font-semibold bg-black/10 dark:bg-white/10 cursor-pointer ml-auto"
                    >
                      Puxar bola
                    </button>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2 flex-wrap">
                <button
                  type="button"
                  onClick={() => onAction('reset_balls')}
                  className="flex items-center gap-1.5 px-3 py-2 rounded-xl font-semibold bg-[#e6eedb] dark:bg-[#212e1d] cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Resetar bolas no centro</span>
                </button>
                <button
                  type="button"
                  onClick={() => onAction('football_score', { reset: true })}
                  className="flex items-center gap-1.5 px-3 py-2 rounded-xl font-semibold border border-[#b91c1c]/40 text-[#b91c1c] dark:text-[#fca5a5] cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Zerar placares do futebol</span>
                </button>
              </div>
            </section>
          </>
        )}

        {tab === 'testes' && (
          <div className="space-y-4">
            <p className="text-[11px] opacity-80">
              Dispare animações, cutscenes, efeitos e cenários de futebol instantaneamente para inspeção e testes.
            </p>

            {/* Cutscenes & Telas de Gol */}
            <section className="space-y-2">
              <h3 className="font-semibold uppercase tracking-wider opacity-70 text-[11px] flex items-center gap-1.5">
                <Flame className="w-3.5 h-3.5 text-[#ea580c]" />
                <span>Animações de Gol & Chute Indefensável</span>
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => triggerTest('goal_supremo_3d')}
                  className="flex items-center gap-2 px-3 py-2.5 rounded-xl font-bold bg-[#ca8a04] text-[#141d12] hover:opacity-90 cursor-pointer text-left"
                >
                  <Video className="w-4 h-4 shrink-0" />
                  <span>Cutscene 3D: Gol Supremo (Lento)</span>
                </button>
                <button
                  type="button"
                  onClick={() => triggerTest('setup_sure_goal_zone')}
                  className="flex items-center gap-2 px-3 py-2.5 rounded-xl font-semibold bg-[#e6eedb] dark:bg-[#212e1d] hover:bg-[#3f7a2a] hover:text-white cursor-pointer text-left"
                >
                  <Compass className="w-4 h-4 shrink-0" />
                  <span>Posicionar na Zona Indefensável</span>
                </button>
                <button
                  type="button"
                  onClick={() => triggerTest('goal_overlay_supremo')}
                  className="px-3 py-2 rounded-xl font-bold bg-[#fef08a] text-[#422006] hover:opacity-90 cursor-pointer text-left"
                >
                  Tela: GOL SUPREMO
                </button>
                <button
                  type="button"
                  onClick={() => triggerTest('goal_overlay_normal')}
                  className="px-3 py-2 rounded-xl font-bold bg-[#bbf7d0] text-[#052e16] hover:opacity-90 cursor-pointer text-left"
                >
                  Tela: GOL Normal
                </button>
                <button
                  type="button"
                  onClick={() => triggerTest('goal_overlay_equipe')}
                  className="px-3 py-2 rounded-xl font-bold bg-[#bae6fd] text-[#0c4a6e] hover:opacity-90 cursor-pointer text-left"
                >
                  Tela: GOL de Equipe
                </button>
                <button
                  type="button"
                  onClick={() => triggerTest('goal_overlay_contra')}
                  className="px-3 py-2 rounded-xl font-bold bg-[#fecaca] text-[#7f1d1d] hover:opacity-90 cursor-pointer text-left"
                >
                  Tela: GOL Contra
                </button>
              </div>
            </section>

            {/* Defesas de Goleiro */}
            <section className="space-y-2 pt-3 border-t border-[#3f7a2a]/15 dark:border-[#8fce6a]/20">
              <h3 className="font-semibold uppercase tracking-wider opacity-70 text-[11px] flex items-center gap-1.5">
                <Shield className="w-3.5 h-3.5 text-[#0284c7]" />
                <span>Defesas de Goleiro & Simulação Ao Vivo</span>
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => triggerTest('save_milagre')}
                  className="flex items-center gap-2 px-3 py-2.5 rounded-xl font-bold bg-[#0284c7] text-white hover:opacity-90 cursor-pointer text-left"
                >
                  <Shield className="w-4 h-4 shrink-0" />
                  <span>Animação: Defesa Milagrosa</span>
                </button>
                <button
                  type="button"
                  onClick={() => triggerTest('save_defesaca')}
                  className="flex items-center gap-2 px-3 py-2.5 rounded-xl font-bold bg-[#0369a1] text-white hover:opacity-90 cursor-pointer text-left"
                >
                  <Shield className="w-4 h-4 shrink-0" />
                  <span>Animação: Defesaça</span>
                </button>
                <button
                  type="button"
                  onClick={() => triggerTest('setup_gk_save_live')}
                  className="flex items-center gap-2 px-3 py-2 rounded-xl font-semibold bg-[#e6eedb] dark:bg-[#212e1d] hover:bg-[#0284c7] hover:text-white cursor-pointer text-left"
                >
                  <PlayCircle className="w-4 h-4 shrink-0" />
                  <span>Cenário Ao Vivo: Defender Chute</span>
                </button>
                <button
                  type="button"
                  onClick={() => triggerTest('spawn_ball_shot')}
                  className="flex items-center gap-2 px-3 py-2 rounded-xl font-semibold bg-[#e6eedb] dark:bg-[#212e1d] hover:bg-[#0284c7] hover:text-white cursor-pointer text-left"
                >
                  <Zap className="w-4 h-4 shrink-0" />
                  <span>Disparar Bola no Gol Oeste</span>
                </button>
              </div>
            </section>

            {/* Poses 3D do Avatar */}
            <section className="space-y-2 pt-3 border-t border-[#3f7a2a]/15 dark:border-[#8fce6a]/20">
              <h3 className="font-semibold uppercase tracking-wider opacity-70 text-[11px]">
                Poses 3D do Avatar (Câmera 3ª Pessoa)
              </h3>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                {[
                  { id: 'pose_save' as AdminTestId, label: 'Mergulho Goleiro' },
                  { id: 'pose_kick' as AdminTestId, label: 'Chute' },
                  { id: 'pose_cheer' as AdminTestId, label: 'Comemorar' },
                  { id: 'pose_jump' as AdminTestId, label: 'Pular' },
                  { id: 'pose_clap' as AdminTestId, label: 'Palmas' },
                  { id: 'pose_wave' as AdminTestId, label: 'Acenar' },
                  { id: 'pose_thumbsup' as AdminTestId, label: 'Joinha' },
                  { id: 'pose_sit' as AdminTestId, label: 'Sentado' },
                ].map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => triggerTest(item.id)}
                    className="px-2.5 py-2 rounded-xl font-semibold bg-[#e6eedb] dark:bg-[#212e1d] hover:bg-[#d4a017] hover:text-[#141d12] transition-colors cursor-pointer"
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </section>

            {/* Cutscenes, FX 3D & Sons */}
            <section className="space-y-2 pt-3 border-t border-[#3f7a2a]/15 dark:border-[#8fce6a]/20">
              <h3 className="font-semibold uppercase tracking-wider opacity-70 text-[11px] flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-[#d4a017]" />
                <span>Cutscenes da Escola, Partículas & Sons</span>
              </h3>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                <button
                  type="button"
                  onClick={() => triggerTest('cutscene_tour')}
                  className="px-2.5 py-2 rounded-xl font-semibold bg-[#e6eedb] dark:bg-[#212e1d] hover:bg-[#3f7a2a] hover:text-white cursor-pointer"
                >
                  Tour Aéreo
                </button>
                <button
                  type="button"
                  onClick={() => triggerTest('cutscene_gate')}
                  className="px-2.5 py-2 rounded-xl font-semibold bg-[#e6eedb] dark:bg-[#212e1d] hover:bg-[#3f7a2a] hover:text-white cursor-pointer"
                >
                  Cutscene Portão
                </button>
                <button
                  type="button"
                  onClick={() => triggerTest('fx_sparks')}
                  className="px-2.5 py-2 rounded-xl font-semibold bg-[#e6eedb] dark:bg-[#212e1d] hover:bg-[#ca8a04] hover:text-[#141d12] cursor-pointer"
                >
                  Chuva Faíscas
                </button>
                <button
                  type="button"
                  onClick={() => triggerTest('fx_shockwave')}
                  className="px-2.5 py-2 rounded-xl font-semibold bg-[#e6eedb] dark:bg-[#212e1d] hover:bg-[#0284c7] hover:text-white cursor-pointer"
                >
                  Onda de Choque
                </button>
                <button
                  type="button"
                  onClick={() => triggerTest('fx_water')}
                  className="flex items-center justify-center gap-1 px-2.5 py-2 rounded-xl font-semibold bg-[#e6eedb] dark:bg-[#212e1d] hover:bg-[#0284c7] hover:text-white cursor-pointer"
                >
                  <Droplets className="w-3.5 h-3.5" />
                  <span>Gotas Água</span>
                </button>
                <button
                  type="button"
                  onClick={() => triggerTest('fx_bell')}
                  className="flex items-center justify-center gap-1 px-2.5 py-2 rounded-xl font-semibold bg-[#e6eedb] dark:bg-[#212e1d] hover:bg-[#d4a017] hover:text-[#141d12] cursor-pointer"
                >
                  <Bell className="w-3.5 h-3.5" />
                  <span>Sino 3D</span>
                </button>
                <button
                  type="button"
                  onClick={() => triggerTest('fx_whistle', true)}
                  className="flex items-center justify-center gap-1 px-2.5 py-2 rounded-xl font-semibold bg-[#e6eedb] dark:bg-[#212e1d] hover:bg-[#3f7a2a] hover:text-white cursor-pointer"
                >
                  <Volume2 className="w-3.5 h-3.5" />
                  <span>Apito + Gol</span>
                </button>
                <button
                  type="button"
                  onClick={() => triggerTest('fx_all_sfx', true)}
                  className="flex items-center justify-center gap-1 px-2.5 py-2 rounded-xl font-semibold bg-[#e6eedb] dark:bg-[#212e1d] hover:bg-[#3f7a2a] hover:text-white cursor-pointer"
                >
                  <Volume2 className="w-3.5 h-3.5" />
                  <span>Combo Sons</span>
                </button>
              </div>
            </section>

            {/* Inspeção & Progresso Rápido */}
            <section className="space-y-2 pt-3 border-t border-[#3f7a2a]/15 dark:border-[#8fce6a]/20">
              <h3 className="font-semibold uppercase tracking-wider opacity-70 text-[11px]">
                Inspeção de Áreas & Progresso de Teste
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-1.5">
                <button
                  type="button"
                  onClick={() => triggerTest('tp_nicho_corredor')}
                  className="flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-xl font-semibold bg-[#e6eedb] dark:bg-[#212e1d] hover:bg-[#3f7a2a] hover:text-white cursor-pointer"
                >
                  <DoorOpen className="w-3.5 h-3.5" />
                  <span>Ver Nicho 2 Portas</span>
                </button>
                <button
                  type="button"
                  onClick={() => triggerTest('tp_fundos_salas')}
                  className="flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-xl font-semibold bg-[#e6eedb] dark:bg-[#212e1d] hover:bg-[#3f7a2a] hover:text-white cursor-pointer"
                >
                  <Compass className="w-3.5 h-3.5" />
                  <span>Ver Janelas Fundos</span>
                </button>
                <button
                  type="button"
                  onClick={() => triggerTest('tp_coordenacao')}
                  className="flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-xl font-semibold bg-[#e6eedb] dark:bg-[#212e1d] hover:bg-[#3f7a2a] hover:text-white cursor-pointer"
                >
                  <Compass className="w-3.5 h-3.5" />
                  <span>Dentro Coordenação</span>
                </button>
                <button
                  type="button"
                  onClick={() => triggerTest('add_points_50', true)}
                  className="flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-xl font-bold bg-[#3f7a2a] text-white dark:bg-[#8fce6a] dark:text-[#12200e] cursor-pointer"
                >
                  <Trophy className="w-3.5 h-3.5" />
                  <span>+50 Pts Teste</span>
                </button>
                <button
                  type="button"
                  onClick={() => triggerTest('collect_all_seeds', true)}
                  className="flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-xl font-semibold bg-[#e6eedb] dark:bg-[#212e1d] hover:bg-[#ca8a04] hover:text-[#141d12] cursor-pointer"
                >
                  <Sprout className="w-3.5 h-3.5" />
                  <span>Coletar 6 Sementes</span>
                </button>
                <button
                  type="button"
                  onClick={() => triggerTest('grant_spray', true)}
                  className="flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-xl font-semibold bg-[#e6eedb] dark:bg-[#212e1d] hover:bg-[#2563eb] hover:text-white cursor-pointer"
                >
                  <Paintbrush className="w-3.5 h-3.5" />
                  <span>Pegar Spray ADM</span>
                </button>
              </div>
            </section>
          </div>
        )}

        {tab === 'turma' && (
          <>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-semibold opacity-80">
                Gerenciar pontos, gols, times e posição da turma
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
                        {isSelf ? ' (Você · DM)' : p.isAdmin ? ' (ADM)' : ''}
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
                          className="px-2 py-1 rounded-lg font-semibold bg-white/80 dark:bg-black/25 hover:opacity-85 cursor-pointer"
                        >
                          Ir até
                        </button>
                        <button
                          type="button"
                          onClick={() => onAction('teleport_player', { targetId: p.id })}
                          className="px-2 py-1 rounded-lg font-semibold bg-white/80 dark:bg-black/25 hover:opacity-85 cursor-pointer"
                        >
                          Puxar
                        </button>
                        <button
                          type="button"
                          onClick={() => onAction('give_score', { targetId: p.id, amount: 10 })}
                          className="px-2 py-1 rounded-lg font-semibold bg-[#3f7a2a] text-white dark:bg-[#8fce6a] dark:text-[#12200e] cursor-pointer"
                        >
                          +10 pts
                        </button>
                        <button
                          type="button"
                          onClick={() => onAction('give_score', { targetId: p.id, amount: -10 })}
                          className="px-2 py-1 rounded-lg font-semibold bg-black/10 dark:bg-white/10 cursor-pointer"
                        >
                          -10
                        </button>
                        <button
                          type="button"
                          onClick={() => onAction('give_goal', { targetId: p.id, amount: 1 })}
                          className="px-2 py-1 rounded-lg font-semibold bg-[#d4a017] text-[#141d12] cursor-pointer"
                        >
                          +1 Gol
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            onAction('set_team', {
                              targetId: p.id,
                              team: p.team === 'amarelo' ? 'verde' : 'amarelo',
                            })
                          }
                          className={`px-2 py-1 rounded-lg font-semibold cursor-pointer ${
                            p.team === 'amarelo'
                              ? 'bg-[#ca8a04] text-[#141d12]'
                              : 'bg-[#15803d] text-white'
                          }`}
                        >
                          {p.team === 'amarelo' ? 'Time Amarelo' : 'Time Verde'}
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
