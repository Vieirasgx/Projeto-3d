import { useEffect, useState } from 'react';
import {
  ArrowUpFromLine,
  Bell,
  CloudRain,
  Compass,
  Crown,
  Disc3,
  DoorOpen,
  Droplets,
  Eraser,
  EyeOff,
  Feather,
  Flame,
  FlaskConical,
  Gauge,
  Ghost,
  Link2,
  Loader2,
  Lock,
  Megaphone,
  MonitorPlay,
  Moon,
  Music,
  Paintbrush,
  PauseCircle,
  Play,
  PlayCircle,
  Radio,
  RotateCcw,
  Search,
  Shield,
  Sparkles,
  Sprout,
  Square,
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
  RoomMusicState,
  SkyPreset,
} from '../scene/data';
import { EngineHudState } from '../scene/HortaEngine';
import { RadioStateSnapshot } from '../shared/radioCatalog';
import type { DirectRadioPlayerStatusInfo } from '../scene/directRadioPlayer';
import { RadioAdminTab } from './RadioAdminTab';

export type AdminTab = 'poderes' | 'mundo' | 'musica' | 'eventos' | 'testes' | 'turma';

export type AdminMusicDraft = Omit<RoomMusicState, 'id' | 'setBy' | 'setAt'>;

interface AdminGodModalProps {
  open: boolean;
  initialTab?: AdminTab;
  onClose: () => void;
  hud: EngineHudState;
  adminWorld: AdminWorldState;
  radio: RadioStateSnapshot;
  playerStatus: DirectRadioPlayerStatusInfo;
  players: MultiplayerPlayer[];
  selfId: string | null;
  getAdminToken: () => string | null;
  onRadioAction: (action: string, payload?: Record<string, unknown>) => void;
  onNotify?: (msg: string) => void;
  onToggleFly: () => void;
  onToggleNoclip: () => void;
  onToggleSuperJump: () => void;
  onToggleInvisible: () => void;
  onSetSpeed: (speed: number) => void;
  onSummonBall: (ballIndex: 0 | 1) => void;
  onAction: (action: string, payload?: Record<string, unknown>) => void;
  onRunTest: (testId: AdminTestId) => void;
  onTeleportTo: (x: number, z: number) => void;
  onOpenParentsShowcase?: () => void;
}

const DM_TELEPORT_SPOTS: { id: string; label: string; x: number; z: number }[] = [
  { id: 'entrada', label: 'Entrada Principal', x: 14.5, z: 57.5 },
  { id: 'proerd', label: 'Espaço PROERD (Leão Daren)', x: -8.2, z: 25.0 },
  { id: 'nicho', label: 'Nicho 2 Portas (Corredor)', x: -46.8, z: 0.4 },
  { id: 'coordenacao', label: 'Coordenação de Pátio', x: -50.8, z: 7.4 },
  { id: 'fundos_salas', label: 'Janelas Fundos (Oeste)', x: -62.4, z: 0.4 },
  { id: 'horta', label: 'Horta', x: 5.2, z: 0.4 },
  { id: 'sala1', label: 'Sala 1 (Ampliada)', x: -20.5, z: -5.5 },
  { id: 'quadra', label: 'Quadra Coberta', x: -6.0, z: -32.0 },
  { id: 'mini', label: 'Mini Campo', x: -36.5, z: -33.0 },
  { id: 'professores', label: 'Homenagem aos Professores', x: 10.6, z: 29.8 },
  { id: 'podium', label: 'Pódio dos Campeões', x: 14.2, z: 44.5 },
  { id: 'torre', label: "Caixa d'Água", x: 8.8, z: 6.2 },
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
  initialTab,
  onClose,
  hud,
  adminWorld,
  radio,
  playerStatus,
  players,
  selfId,
  getAdminToken,
  onRadioAction,
  onNotify,
  onToggleFly,
  onToggleNoclip,
  onToggleSuperJump,
  onToggleInvisible,
  onSetSpeed,
  onSummonBall,
  onAction,
  onRunTest,
  onTeleportTo,
  onOpenParentsShowcase,
}: AdminGodModalProps) {
  const [tab, setTab] = useState<AdminTab>('poderes');
  const [announceInput, setAnnounceInput] = useState('');
  const [chalkInput, setChalkInput] = useState(adminWorld.chalkboardText || '');

  useEffect(() => {
    if (open && initialTab) {
      setTab(initialTab);
    }
  }, [open, initialTab]);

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
      onPointerDown={(e) => e.stopPropagation()}
      className="fixed inset-x-3 top-14 sm:top-16 mx-auto max-w-2xl max-h-[calc(100dvh-5rem)] flex flex-col z-50 bg-[#0a1526]/96 text-[#f1f5f9] border-2 border-[#facc15]/65 rounded-3xl shadow-[0_20px_54px_rgba(2,8,20,0.82),inset_0_1px_0_rgba(254,240,138,0.2)] overflow-hidden"
    >
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 bg-[#131d31] border-b border-[#facc15]/30">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-9 h-9 rounded-full bg-gradient-to-b from-[#facc15] to-[#ca8a04] text-[#090d14] flex items-center justify-center shrink-0 shadow-[0_0_14px_rgba(250,204,21,0.4)]">
            <Crown className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <h2 className="font-[var(--font-display)] font-extrabold text-sm sm:text-base truncate text-white">
              Painel DM · God Mode
            </h2>
            <p className="text-[11px] text-[#bae6fd]/80 truncate">
              Poderes avançados e DJ exclusivo do administrador
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          {onOpenParentsShowcase && (
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenParentsShowcase();
              }}
              className="h-9 px-3 rounded-full inline-flex items-center gap-1.5 bg-[#2d6a4f] hover:bg-[#388060] text-[#f5efe2] border border-[#86efac]/60 text-[11px] font-extrabold cursor-pointer transition-colors whitespace-nowrap"
            >
              <MonitorPlay className="w-3.5 h-3.5 text-[#e9c46a]" aria-hidden="true" />
              <span className="hidden sm:inline">Telão Pais</span>
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar painel DM"
            className="w-9 h-9 rounded-full flex items-center justify-center bg-[#0f213b] border border-[#7dd3fc]/35 text-[#e0f2fe] hover:border-[#facc15] cursor-pointer shrink-0 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="px-3 sm:px-4 pt-3">
        <div className="grid grid-cols-3 sm:grid-cols-6 gap-1 p-1 rounded-2xl sm:rounded-full bg-[#060f1d] border border-[#7dd3fc]/25 text-[10px] sm:text-xs font-bold">
          <button
            type="button"
            onClick={() => setTab('poderes')}
            className={`flex items-center justify-center gap-1 py-2 px-1.5 rounded-xl sm:rounded-full cursor-pointer transition-all whitespace-nowrap ${
              tab === 'poderes'
                ? 'bg-[#facc15] text-[#0a0f18]'
                : 'text-[#cbd5e1] hover:text-white hover:bg-white/5'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5 shrink-0" />
            <span>Poderes</span>
          </button>
          <button
            type="button"
            onClick={() => setTab('mundo')}
            className={`flex items-center justify-center gap-1 py-2 px-1.5 rounded-xl sm:rounded-full cursor-pointer transition-all whitespace-nowrap ${
              tab === 'mundo'
                ? 'bg-[#facc15] text-[#0a0f18]'
                : 'text-[#cbd5e1] hover:text-white hover:bg-white/5'
            }`}
          >
            <Sun className="w-3.5 h-3.5 shrink-0" />
            <span>Mundo</span>
          </button>
          <button
            type="button"
            onClick={() => setTab('musica')}
            className={`flex items-center justify-center gap-1 py-2 px-1.5 rounded-xl sm:rounded-full cursor-pointer transition-all whitespace-nowrap ${
              tab === 'musica'
                ? 'bg-[#1db954] text-[#04160b] shadow-[0_0_12px_rgba(29,185,84,0.4)]'
                : 'text-[#cbd5e1] hover:text-white hover:bg-white/5'
            }`}
          >
            <Radio className="w-3.5 h-3.5 shrink-0" />
            <span>Rádio</span>
          </button>
          <button
            type="button"
            onClick={() => setTab('eventos')}
            className={`flex items-center justify-center gap-1 py-2 px-1.5 rounded-xl sm:rounded-full cursor-pointer transition-all whitespace-nowrap ${
              tab === 'eventos'
                ? 'bg-[#facc15] text-[#0a0f18]'
                : 'text-[#cbd5e1] hover:text-white hover:bg-white/5'
            }`}
          >
            <Trophy className="w-3.5 h-3.5 shrink-0" />
            <span>Eventos</span>
          </button>
          <button
            type="button"
            onClick={() => setTab('testes')}
            className={`flex items-center justify-center gap-1 py-2 px-1.5 rounded-xl sm:rounded-full cursor-pointer transition-all whitespace-nowrap ${
              tab === 'testes'
                ? 'bg-[#facc15] text-[#0a0f18]'
                : 'text-[#cbd5e1] hover:text-white hover:bg-white/5'
            }`}
          >
            <FlaskConical className="w-3.5 h-3.5 shrink-0" />
            <span>Testes</span>
          </button>
          <button
            type="button"
            onClick={() => setTab('turma')}
            className={`flex items-center justify-center gap-1 py-2 px-1.5 rounded-xl sm:rounded-full cursor-pointer transition-all whitespace-nowrap ${
              tab === 'turma'
                ? 'bg-[#facc15] text-[#0a0f18]'
                : 'text-[#cbd5e1] hover:text-white hover:bg-white/5'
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
            {onOpenParentsShowcase && (
              <section className="rounded-2xl bg-[#0d2217] border border-[#86efac]/45 p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="text-[11px] font-extrabold uppercase tracking-wider text-[#e9c46a] flex items-center gap-1.5">
                    <MonitorPlay className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <span>Exclusivo Administrador · Tela Principal</span>
                  </div>
                  <p className="font-[var(--font-display)] font-extrabold text-sm text-[#f5efe2] mt-0.5">
                    Apresentação Inicial em Loop (Telão Pais)
                  </p>
                  <p className="text-[11px] text-[#cfe0d4] mt-0.5 leading-snug">
                    Reproduz continuamente a apresentação animada do início com todas as cenas, imagens, textos animados e câmera 3D da maquete.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenParentsShowcase();
                  }}
                  className="shrink-0 inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#e9c46a] hover:bg-[#f2d27c] text-[#102117] font-extrabold text-xs cursor-pointer transition-colors whitespace-nowrap"
                >
                  <MonitorPlay className="w-4 h-4" aria-hidden="true" />
                  <span>Abrir Telão</span>
                </button>
              </section>
            )}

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
                      : 'border-[#7dd3fc]/28 bg-[#0f213b]/70 hover:bg-[#173157] text-[#e2e8f0]'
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
                      : 'border-[#7dd3fc]/28 bg-[#0f213b]/70 hover:bg-[#173157] text-[#e2e8f0]'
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
                      : 'border-[#7dd3fc]/28 bg-[#0f213b]/70 hover:bg-[#173157] text-[#e2e8f0]'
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
                      : 'border-[#7dd3fc]/28 bg-[#0f213b]/70 hover:bg-[#173157] text-[#e2e8f0]'
                  }`}
                >
                  <span className="flex items-center gap-2">
                    <EyeOff className="w-4 h-4" />
                    <span>Modo fantasma invisível</span>
                  </span>
                  <span>{hud.adminInvisible ? 'Ativo' : 'Off'}</span>
                </button>
              </div>

              <div className="flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl bg-[#0f213b]/80 border border-[#7dd3fc]/20 text-[#f1f5f9]">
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
                    className="px-2.5 py-2 rounded-lg font-semibold bg-[#0f213b]/80 border border-[#7dd3fc]/20 text-[#f1f5f9] hover:bg-[#d4a017] hover:text-[#141d12] transition-colors cursor-pointer text-left truncate"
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
                  className="flex items-center gap-2 px-3.5 py-2.5 rounded-xl font-semibold bg-[#0f213b]/85 border border-[#7dd3fc]/20 text-[#f1f5f9] hover:opacity-90 cursor-pointer text-left"
                >
                  <UserCheck className="w-4 h-4 text-[#3f7a2a] dark:text-[#8fce6a]" />
                  <span>Puxar toda a turma até mim</span>
                </button>

                <button
                  type="button"
                  onClick={() => onAction('doors', { open: true })}
                  className="flex items-center gap-2 px-3.5 py-2.5 rounded-xl font-semibold bg-[#0f213b]/85 border border-[#7dd3fc]/20 text-[#f1f5f9] hover:opacity-90 cursor-pointer text-left"
                >
                  <DoorOpen className="w-4 h-4 text-[#3f7a2a] dark:text-[#8fce6a]" />
                  <span>Abrir todos os portões e portas</span>
                </button>

                <button
                  type="button"
                  onClick={() => onAction('doors', { open: false })}
                  className="flex items-center gap-2 px-3.5 py-2.5 rounded-xl font-semibold bg-[#0f213b]/85 border border-[#7dd3fc]/20 text-[#f1f5f9] hover:opacity-90 cursor-pointer text-left"
                >
                  <Lock className="w-4 h-4 text-[#3f7a2a] dark:text-[#8fce6a]" />
                  <span>Trancar todos os portões e portas</span>
                </button>

                <button
                  type="button"
                  onClick={() => onAction('clear_spray')}
                  className="flex items-center gap-2 px-3.5 py-2.5 rounded-xl font-semibold bg-[#0f213b]/85 border border-[#7dd3fc]/20 text-[#f1f5f9] hover:opacity-90 cursor-pointer text-left"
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
                      : 'border-[#7dd3fc]/28 bg-[#0f213b]/70 hover:bg-[#173157] text-[#e2e8f0]'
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
                          : 'border-[#7dd3fc]/28 bg-[#0f213b]/70 hover:bg-[#173157] text-[#e2e8f0]'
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
                        : 'border-[#7dd3fc]/28 bg-[#0f213b]/70 hover:bg-[#173157] text-[#e2e8f0]'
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
                      : 'border-[#7dd3fc]/28 bg-[#0f213b]/70 hover:bg-[#173157] text-[#e2e8f0]'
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

        {tab === 'musica' && (
          <RadioAdminTab
            radio={radio}
            playerStatus={playerStatus}
            getAdminToken={getAdminToken}
            onRadioAction={onRadioAction}
            onNotify={onNotify}
          />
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
                  className="flex items-center gap-2 px-3.5 py-2.5 rounded-xl font-semibold bg-[#0f213b]/85 border border-[#7dd3fc]/20 text-[#f1f5f9] hover:opacity-90 cursor-pointer text-left"
                >
                  <Bell className="w-4 h-4 text-[#d4a017]" />
                  <span>Tocar sino escolar para todos</span>
                </button>

                <button
                  type="button"
                  onClick={() => onAction('grant_spray_all')}
                  className="flex items-center gap-2 px-3.5 py-2.5 rounded-xl font-semibold bg-[#0f213b]/85 border border-[#7dd3fc]/20 text-[#f1f5f9] hover:opacity-90 cursor-pointer text-left"
                >
                  <Paintbrush className="w-4 h-4 text-[#3f7a2a] dark:text-[#8fce6a]" />
                  <span>Dar Spray de pintura para todos</span>
                </button>

                <button
                  type="button"
                  onClick={() => onAction('reset_seeds')}
                  className="flex items-center gap-2 px-3.5 py-2.5 rounded-xl font-semibold bg-[#0f213b]/85 border border-[#7dd3fc]/20 text-[#f1f5f9] hover:opacity-90 cursor-pointer text-left"
                >
                  <Sparkles className="w-4 h-4 text-[#b8860b] dark:text-[#facc15]" />
                  <span>Reativar Sementes Douradas no mapa</span>
                </button>

                <button
                  type="button"
                  onClick={() => onAction('fill_garden')}
                  className="flex items-center gap-2 px-3.5 py-2.5 rounded-xl font-semibold bg-[#0f213b]/85 border border-[#7dd3fc]/20 text-[#f1f5f9] hover:opacity-90 cursor-pointer text-left sm:col-span-2"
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
                    className="px-3 py-1.5 rounded-lg font-semibold bg-[#0f213b]/85 border border-[#7dd3fc]/20 text-[#f1f5f9] hover:bg-[#3f7a2a] hover:text-white transition-colors cursor-pointer"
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
                <div className="p-3 rounded-xl bg-[#0f213b]/80 border border-[#7dd3fc]/20 text-[#f1f5f9] space-y-2">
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

                <div className="p-3 rounded-xl bg-[#0f213b]/80 border border-[#7dd3fc]/20 text-[#f1f5f9] space-y-2">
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
                  className="flex items-center gap-1.5 px-3 py-2 rounded-xl font-semibold bg-[#0f213b]/85 border border-[#7dd3fc]/20 text-[#f1f5f9] cursor-pointer"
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
                  className="flex items-center gap-2 px-3 py-2.5 rounded-xl font-semibold bg-[#0f213b]/85 border border-[#7dd3fc]/20 text-[#f1f5f9] hover:bg-[#3f7a2a] hover:text-white cursor-pointer text-left"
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
                  className="flex items-center gap-2 px-3 py-2 rounded-xl font-semibold bg-[#0f213b]/85 border border-[#7dd3fc]/20 text-[#f1f5f9] hover:bg-[#0284c7] hover:text-white cursor-pointer text-left"
                >
                  <PlayCircle className="w-4 h-4 shrink-0" />
                  <span>Cenário Ao Vivo: Defender Chute</span>
                </button>
                <button
                  type="button"
                  onClick={() => triggerTest('spawn_ball_shot')}
                  className="flex items-center gap-2 px-3 py-2 rounded-xl font-semibold bg-[#0f213b]/85 border border-[#7dd3fc]/20 text-[#f1f5f9] hover:bg-[#0284c7] hover:text-white cursor-pointer text-left"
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
                    className="px-2.5 py-2 rounded-xl font-semibold bg-[#0f213b]/85 border border-[#7dd3fc]/20 text-[#f1f5f9] hover:bg-[#d4a017] hover:text-[#141d12] transition-colors cursor-pointer"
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
                  className="px-2.5 py-2 rounded-xl font-semibold bg-[#0f213b]/85 border border-[#7dd3fc]/20 text-[#f1f5f9] hover:bg-[#3f7a2a] hover:text-white cursor-pointer"
                >
                  Tour Aéreo
                </button>
                <button
                  type="button"
                  onClick={() => triggerTest('cutscene_gate')}
                  className="px-2.5 py-2 rounded-xl font-semibold bg-[#0f213b]/85 border border-[#7dd3fc]/20 text-[#f1f5f9] hover:bg-[#3f7a2a] hover:text-white cursor-pointer"
                >
                  Cutscene Portão
                </button>
                <button
                  type="button"
                  onClick={() => triggerTest('fx_sparks')}
                  className="px-2.5 py-2 rounded-xl font-semibold bg-[#0f213b]/85 border border-[#7dd3fc]/20 text-[#f1f5f9] hover:bg-[#ca8a04] hover:text-[#141d12] cursor-pointer"
                >
                  Chuva Faíscas
                </button>
                <button
                  type="button"
                  onClick={() => triggerTest('fx_shockwave')}
                  className="px-2.5 py-2 rounded-xl font-semibold bg-[#0f213b]/85 border border-[#7dd3fc]/20 text-[#f1f5f9] hover:bg-[#0284c7] hover:text-white cursor-pointer"
                >
                  Onda de Choque
                </button>
                <button
                  type="button"
                  onClick={() => triggerTest('fx_water')}
                  className="flex items-center justify-center gap-1 px-2.5 py-2 rounded-xl font-semibold bg-[#0f213b]/85 border border-[#7dd3fc]/20 text-[#f1f5f9] hover:bg-[#0284c7] hover:text-white cursor-pointer"
                >
                  <Droplets className="w-3.5 h-3.5" />
                  <span>Gotas Água</span>
                </button>
                <button
                  type="button"
                  onClick={() => triggerTest('fx_bell')}
                  className="flex items-center justify-center gap-1 px-2.5 py-2 rounded-xl font-semibold bg-[#0f213b]/85 border border-[#7dd3fc]/20 text-[#f1f5f9] hover:bg-[#d4a017] hover:text-[#141d12] cursor-pointer"
                >
                  <Bell className="w-3.5 h-3.5" />
                  <span>Sino 3D</span>
                </button>
                <button
                  type="button"
                  onClick={() => triggerTest('fx_whistle', true)}
                  className="flex items-center justify-center gap-1 px-2.5 py-2 rounded-xl font-semibold bg-[#0f213b]/85 border border-[#7dd3fc]/20 text-[#f1f5f9] hover:bg-[#3f7a2a] hover:text-white cursor-pointer"
                >
                  <Volume2 className="w-3.5 h-3.5" />
                  <span>Apito + Gol</span>
                </button>
                <button
                  type="button"
                  onClick={() => triggerTest('fx_all_sfx', true)}
                  className="flex items-center justify-center gap-1 px-2.5 py-2 rounded-xl font-semibold bg-[#0f213b]/85 border border-[#7dd3fc]/20 text-[#f1f5f9] hover:bg-[#3f7a2a] hover:text-white cursor-pointer"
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
                  className="flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-xl font-semibold bg-[#0f213b]/85 border border-[#7dd3fc]/20 text-[#f1f5f9] hover:bg-[#3f7a2a] hover:text-white cursor-pointer"
                >
                  <DoorOpen className="w-3.5 h-3.5" />
                  <span>Ver Nicho 2 Portas</span>
                </button>
                <button
                  type="button"
                  onClick={() => triggerTest('tp_fundos_salas')}
                  className="flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-xl font-semibold bg-[#0f213b]/85 border border-[#7dd3fc]/20 text-[#f1f5f9] hover:bg-[#3f7a2a] hover:text-white cursor-pointer"
                >
                  <Compass className="w-3.5 h-3.5" />
                  <span>Ver Janelas Fundos</span>
                </button>
                <button
                  type="button"
                  onClick={() => triggerTest('tp_coordenacao')}
                  className="flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-xl font-semibold bg-[#0f213b]/85 border border-[#7dd3fc]/20 text-[#f1f5f9] hover:bg-[#3f7a2a] hover:text-white cursor-pointer"
                >
                  <Compass className="w-3.5 h-3.5" />
                  <span>Dentro Coordenação</span>
                </button>
                <button
                  type="button"
                  onClick={() => triggerTest('tp_professores')}
                  className="flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-xl font-semibold bg-[#1c2b17] border border-[#e9c46a]/55 text-[#fde68a] hover:bg-[#d4a017] hover:text-[#141d12] cursor-pointer sm:col-span-3"
                >
                  <Users className="w-3.5 h-3.5" />
                  <span>Close-up · Homenagem aos Professores</span>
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
                  className="flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-xl font-semibold bg-[#0f213b]/85 border border-[#7dd3fc]/20 text-[#f1f5f9] hover:bg-[#ca8a04] hover:text-[#141d12] cursor-pointer"
                >
                  <Sprout className="w-3.5 h-3.5" />
                  <span>Coletar 6 Sementes</span>
                </button>
                <button
                  type="button"
                  onClick={() => triggerTest('grant_spray', true)}
                  className="flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-xl font-semibold bg-[#0f213b]/85 border border-[#7dd3fc]/20 text-[#f1f5f9] hover:bg-[#2563eb] hover:text-white cursor-pointer"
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
                    className="flex flex-wrap items-center justify-between gap-2 px-3 py-2.5 rounded-xl bg-[#0f213b]/80 border border-[#7dd3fc]/20 text-[#f1f5f9]"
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
                          className="px-2 py-1 rounded-lg font-semibold bg-[#163056] text-[#e0f2fe] border border-[#7dd3fc]/25 hover:border-[#38bdf8] cursor-pointer"
                        >
                          Ir até
                        </button>
                        <button
                          type="button"
                          onClick={() => onAction('teleport_player', { targetId: p.id })}
                          className="px-2 py-1 rounded-lg font-semibold bg-[#163056] text-[#e0f2fe] border border-[#7dd3fc]/25 hover:border-[#38bdf8] cursor-pointer"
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
