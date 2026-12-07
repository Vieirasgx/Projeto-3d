import { useEffect, useState } from 'react';
import {
  Award,
  BookOpen,
  Camera,
  CheckCircle2,
  Circle,
  CircleDot,
  Cloud,
  Compass,
  Crosshair,
  Crown,
  Droplets,
  Footprints,
  GraduationCap,
  Link2,
  LogIn,
  LogOut,
  MonitorPlay,
  Paintbrush,
  Palette,
  Radio,
  Recycle,
  Send,
  Shield,
  SlidersHorizontal,
  Sparkles,
  Sprout,
  Square,
  Trophy,
  UserRoundPlus,
  Users,
  X,
} from 'lucide-react';
import {
  CloudPodiumEntry,
  mergePodiumRankings,
} from '../scene/cloudSync';
import {
  AVATAR_COLORS,
  AVATAR_SKIN_TONES,
  AvatarGender,
  AvatarPose,
  DEFAULT_SKIN_COLOR,
  MISSIONS_LIST,
  NavMode,
  POIS,
  QUICK_GESTURES,
  QualityMode,
  RoleMode,
  RoomMusicState,
} from '../scene/data';
import { EngineHudState } from '../scene/HortaEngine';
import { CameraSettings } from '../scene/cameraSettings';
import { AudioSettings } from '../scene/soundEngine';
import { MultiplayerSnapshot } from '../scene/MultiplayerClient';
import { SettingsCategoriesPanel, SettingsCategory } from './SettingsCategoriesPanel';

export type DrawerTab = 'jogos' | 'turma' | 'ambiente';

interface ActivitiesDrawerProps {
  open: boolean;
  onClose: () => void;
  role: RoleMode;
  hud: EngineHudState;
  mp: MultiplayerSnapshot;
  dark: boolean;
  onToggleDark: () => void;
  onModeChange: (mode: NavMode) => void;
  onOpenPresentation: () => void;
  onReplayIntro?: () => void;
  onChangeQualityMode: (mode: QualityMode) => void;
  onToggleShadows: (enabled: boolean) => void;
  onChangeCameraSettings: (patch: Partial<CameraSettings>) => void;
  onResetCameraSettings: () => void;
  onShowControlsGuide?: () => void;
  onResumeWithCamera?: () => void;
  audioSettings: AudioSettings;
  onChangeAudioSettings: (patch: Partial<AudioSettings>) => void;
  onTestSfx?: () => void;
  playerName: string;
  playerColor: string;
  playerSkinColor?: string;
  playerGender: AvatarGender;
  onUpdateProfile: (
    name: string,
    color: string,
    gender: AvatarGender,
    skinColor: string
  ) => void;
  onSwitchVisitor: () => void;
  onSendChat: (text: string) => void;
  onSendPose: (pose: AvatarPose, bubble: string) => void;
  rainOn: boolean;
  onToggleRain: () => void;
  activeRoomMusic?: RoomMusicState | null;
  onStopRoomMusic?: () => void;
  onExpandRoomMusic?: () => void;
  onOpenAdminMusic?: () => void;
  onOpenParentsShowcase?: () => void;
  onEndSession?: () => void;
  requestedTab?: DrawerTab | null;
  requestedSettingsCategory?: SettingsCategory | null;
  onClearRequestedTab?: () => void;
  onStartTour: () => void;
  onOpenPhotoMode: () => void;
  onOpenCertificate: () => void;
  onOpenShareStudent?: () => void;
  onOpenFootballModal?: (courtIndex: 0 | 1) => void;
  sombriteVisible?: boolean;
  telhadoVisible?: boolean;
  labelsVisible?: boolean;
  onToggleSombrite?: () => void;
  onToggleTelhado?: () => void;
  onToggleLabels?: () => void;
  isMobileTouch?: boolean;
  isLandscape?: boolean;
  onRotateScreen?: () => void;
  onFullscreen: () => void;
  onTeleport: (x: number, z: number) => void;
  cloudUserEmail?: string | null;
  cloudSaving?: boolean;
  cloudPodiumEntries?: CloudPodiumEntry[];
  onSignInGoogle?: () => void;
  onSignOutGoogle?: () => void;
  onSaveCloudNow?: () => void;
}

export function ActivitiesDrawer({
  open,
  onClose,
  role,
  hud,
  mp,
  dark,
  onToggleDark,
  onModeChange,
  onOpenPresentation,
  onReplayIntro,
  onChangeQualityMode,
  onToggleShadows,
  onChangeCameraSettings,
  onResetCameraSettings,
  onShowControlsGuide,
  onResumeWithCamera,
  audioSettings,
  onChangeAudioSettings,
  onTestSfx,
  playerName,
  playerColor,
  playerSkinColor = DEFAULT_SKIN_COLOR,
  playerGender,
  onUpdateProfile,
  onSwitchVisitor,
  onSendChat,
  onSendPose,
  rainOn,
  onToggleRain,
  activeRoomMusic,
  onStopRoomMusic,
  onExpandRoomMusic,
  onOpenAdminMusic,
  onOpenParentsShowcase,
  onEndSession,
  requestedTab,
  requestedSettingsCategory,
  onClearRequestedTab,
  onStartTour,
  onOpenPhotoMode,
  onOpenCertificate,
  onOpenShareStudent,
  onOpenFootballModal,
  sombriteVisible,
  telhadoVisible,
  labelsVisible,
  onToggleSombrite,
  onToggleTelhado,
  onToggleLabels,
  isMobileTouch = false,
  isLandscape = false,
  onRotateScreen,
  onFullscreen,
  onTeleport,
  cloudUserEmail,
  cloudSaving,
  cloudPodiumEntries,
  onSignInGoogle,
  onSignOutGoogle,
  onSaveCloudNow,
}: ActivitiesDrawerProps) {
  const [tab, setTab] = useState<DrawerTab>('jogos');
  const [settingsCat, setSettingsCat] = useState<SettingsCategory>('audio');
  const [chatText, setChatText] = useState('');
  const [confirmEndSession, setConfirmEndSession] = useState(false);

  useEffect(() => {
    if (!open) {
      setConfirmEndSession(false);
    }
    if (open && (requestedTab || requestedSettingsCategory)) {
      if (requestedTab) setTab(requestedTab);
      if (requestedSettingsCategory) setSettingsCat(requestedSettingsCategory);
      onClearRequestedTab?.();
    }
  }, [open, requestedTab, requestedSettingsCategory, onClearRequestedTab]);

  if (!open) return null;

  const sortedPlayers = [...mp.players].sort((a, b) => b.score - a.score || b.goals - a.goals);
  const mergedPodium = mergePodiumRankings(cloudPodiumEntries || [], mp.players);
  const top3 = mergedPodium.slice(0, 3);
  const from4th = mergedPodium.slice(3);
  const allMissionsDone = hud.missions.length >= MISSIONS_LIST.length;
  const isCustomColor = !AVATAR_COLORS.some(
    (c) => c.toLowerCase() === playerColor.toLowerCase()
  );

  return (
    <aside
      aria-label="Menu Cultivando o Futuro"
      onPointerDown={(e) => e.stopPropagation()}
      className="fixed right-3 top-[calc(3.75rem+env(safe-area-inset-top))] bottom-[calc(0.75rem+env(safe-area-inset-bottom))] z-30 w-[min(410px,calc(100vw-24px))] bg-[#0b1b13] text-[#f5efe2] border border-[#d6ccb4]/35 rounded-2xl shadow-[0_18px_50px_rgba(3,10,6,0.78)] flex flex-col overflow-hidden"
    >
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-[#d6ccb4]/18 bg-[#0f2419]">
        <div className="min-w-0">
          <h2 className="font-[var(--font-display)] font-extrabold text-base text-[#f5efe2] tracking-tight truncate">
            Cultivando o Futuro
          </h2>
          <p className="text-[11px] text-[#86efac] font-medium tabular-nums truncate">
            Sala {mp.roomId} · {mp.players.length} na turma · {hud.score} pts
          </p>
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          {!isMobileTouch && onResumeWithCamera && hud.mode === 'e' && !hud.photoMode && (
            <button
              type="button"
              onClick={onResumeWithCamera}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[36px] rounded-xl text-xs font-extrabold bg-[#2d6a4f] hover:bg-[#388060] text-[#f5efe2] border border-[#86efac]/50 transition-colors cursor-pointer whitespace-nowrap"
            >
              <Crosshair className="w-3.5 h-3.5 text-[#86efac]" aria-hidden="true" />
              <span>Continuar</span>
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar menu"
            className="w-9 h-9 rounded-xl flex items-center justify-center bg-[#142e21] border border-[#d6ccb4]/28 text-[#f5efe2] hover:border-[#86efac]/60 hover:bg-[#1a3a2a] transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* 3 Clean Segmented Tabs */}
      <div className="px-3 pt-3">
        <div
          role="tablist"
          aria-label="Seções do menu"
          className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-[#08130d] border border-[#d6ccb4]/22 text-xs font-bold"
        >
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'jogos'}
            onClick={() => setTab('jogos')}
            className={`flex items-center justify-center gap-1.5 py-2 px-2 rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
              tab === 'jogos'
                ? 'bg-[#2d6a4f] text-[#f5efe2] border border-[#86efac]/45'
                : 'text-[#b7c4ba] hover:text-[#f5efe2] hover:bg-white/5 border border-transparent'
            }`}
          >
            <Trophy className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>Pódio</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'turma'}
            onClick={() => setTab('turma')}
            className={`flex items-center justify-center gap-1.5 py-2 px-2 rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
              tab === 'turma'
                ? 'bg-[#2d6a4f] text-[#f5efe2] border border-[#86efac]/45'
                : 'text-[#b7c4ba] hover:text-[#f5efe2] hover:bg-white/5 border border-transparent'
            }`}
          >
            <Users className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>Turma</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'ambiente'}
            onClick={() => setTab('ambiente')}
            className={`flex items-center justify-center gap-1.5 py-2 px-2 rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
              tab === 'ambiente'
                ? 'bg-[#2d6a4f] text-[#f5efe2] border border-[#86efac]/45'
                : 'text-[#b7c4ba] hover:text-[#f5efe2] hover:bg-white/5 border border-transparent'
            }`}
          >
            <SlidersHorizontal className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>Config</span>
          </button>
        </div>
      </div>

      {/* Body */}
      <div className="flex-1 overflow-y-auto p-4 space-y-5 text-sm">
        {tab === 'jogos' && (
          <>
            {/* Live Podium Top 3 */}
            <section className="space-y-2">
              <div className="flex items-center justify-between">
                <h3 className="font-bold text-[11px] uppercase tracking-wider text-[#e9c46a]">
                  Pódio do Muro (Top 3)
                </h3>
                <button
                  type="button"
                  onClick={() => {
                    onTeleport(14.5, 44.5);
                    onClose();
                  }}
                  className="text-xs font-bold text-[#86efac] hover:underline cursor-pointer"
                >
                  Ver pódio 3D
                </button>
              </div>
              <div className="grid grid-cols-3 gap-2 text-center text-xs">
                {[1, 0, 2].map((rankIdx) => {
                  const p = top3[rankIdx];
                  const medalLabel = rankIdx === 0 ? '1º' : rankIdx === 1 ? '2º' : '3º';
                  return (
                    <div
                      key={rankIdx}
                      className={`rounded-xl p-2.5 border ${
                        rankIdx === 0
                          ? 'bg-[#241e0d] border-[#e9c46a]/65 text-[#f5efe2]'
                          : 'bg-[#0d1f16] border-[#d6ccb4]/22 text-[#e6e0d0]'
                      }`}
                    >
                      <div
                        className={`font-[var(--font-mono)] font-bold text-xs ${
                          rankIdx === 0 ? 'text-[#e9c46a]' : 'text-[#a7b5ab]'
                        }`}
                      >
                        {medalLabel}
                      </div>
                      {p ? (
                        <>
                          <div className="font-bold truncate mt-0.5 text-[#f5efe2]">{p.name}</div>
                          <div className="font-[var(--font-mono)] text-[11px] text-[#b7c4ba]">
                            {p.score} pts
                          </div>
                        </>
                      ) : (
                        <div className="opacity-45 mt-1">Vazio</div>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* Classificação geral rolável (4º lugar em diante) — dados reais */}
              <div className="rounded-xl bg-[#0d1f16] border border-[#d6ccb4]/20 p-2.5 space-y-1.5">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="font-bold uppercase tracking-wider text-[#b7c4ba]">
                    Classificação geral (4º em diante)
                  </span>
                  <span className="font-[var(--font-mono)] text-[10px] text-[#86efac] tabular-nums">
                    {mergedPodium.length} total
                  </span>
                </div>
                {from4th.length === 0 ? (
                  <p className="text-[11px] text-[#8ba193] py-1">
                    Nenhum participante a partir do 4º lugar ainda. Novos jogadores aparecem aqui automaticamente.
                  </p>
                ) : (
                  <div className="max-h-40 overflow-y-auto pr-1 space-y-1">
                    {from4th.map((p, idx) => {
                      const rank = idx + 4;
                      const isMe =
                        p.name.trim().toLowerCase() === playerName.trim().toLowerCase();
                      return (
                        <div
                          key={`${p.key || p.name}-${rank}`}
                          className={`flex items-center justify-between gap-2 rounded-lg px-2 py-1.5 text-xs ${
                            isMe
                              ? 'bg-[#2d6a4f]/35 border border-[#86efac]/45 text-[#f5efe2]'
                              : 'bg-[#08130d]/70 text-[#e6e0d0]'
                          }`}
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <span className="w-7 shrink-0 font-[var(--font-mono)] font-bold text-[#e9c46a] tabular-nums">
                              {rank}º
                            </span>
                            <span
                              className="h-2.5 w-2.5 shrink-0 rounded-full border border-white/25"
                              style={{ backgroundColor: p.color || '#3b82f6' }}
                              aria-hidden="true"
                            />
                            <span className="truncate font-semibold">
                              {p.name}
                              {isMe ? ' (você)' : ''}
                            </span>
                          </div>
                          <span className="shrink-0 font-[var(--font-mono)] font-bold text-[#86efac] tabular-nums">
                            {p.score} pts
                          </span>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              <div className="flex items-center justify-end pt-0.5">
                <button
                  type="button"
                  onClick={() => {
                    onTeleport(13.2, 29.8);
                    onClose();
                  }}
                  className="text-xs font-bold text-[#e9c46a] hover:underline cursor-pointer"
                >
                  Ir para a Homenagem aos Professores →
                </button>
              </div>
            </section>

            {/* Golden Seeds + Saúde Coletiva */}
            <section className="space-y-3 pt-3 border-t border-[#d6ccb4]/16">
              <div className="flex items-center justify-between text-xs bg-[#0d1f16] border border-[#d6ccb4]/22 px-3 py-2.5 rounded-xl">
                <span className="font-semibold flex items-center gap-1.5 text-[#f5efe2]">
                  <Sparkles className="w-3.5 h-3.5 text-[#e9c46a]" />
                  Sementes douradas pela escola
                </span>
                <span className="font-[var(--font-mono)] font-bold tabular-nums text-[#e9c46a]">
                  {hud.seedsCollected}/{hud.totalSeeds}
                </span>
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold flex items-center gap-1.5 text-[#e6e0d0]">
                    <Droplets className="w-3.5 h-3.5 text-[#86efac]" aria-hidden="true" />
                    Hidratação da horta
                  </span>
                  <span className="font-[var(--font-mono)] font-bold tabular-nums text-[#86efac]">
                    {mp.gardenHealth}%
                  </span>
                </div>
                <div className="h-2 w-full rounded-full bg-[#08130d] border border-[#d6ccb4]/18 overflow-hidden">
                  <div
                    className="h-full bg-[#4ade80] transition-all duration-300"
                    style={{ width: `${mp.gardenHealth}%` }}
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold flex items-center gap-1.5 text-[#e6e0d0]">
                    <Recycle className="w-3.5 h-3.5 text-[#e9c46a]" aria-hidden="true" />
                    Nível da composteira
                  </span>
                  <span className="font-[var(--font-mono)] font-bold tabular-nums text-[#e9c46a]">
                    {mp.compostLevel}%
                  </span>
                </div>
                <div className="h-2 w-full rounded-full bg-[#08130d] border border-[#d6ccb4]/18 overflow-hidden">
                  <div
                    className="h-full bg-[#e9c46a] transition-all duration-300"
                    style={{ width: `${mp.compostLevel}%` }}
                  />
                </div>
              </div>
            </section>

            {/* As Missões */}
            <section className="space-y-2 pt-3 border-t border-[#d6ccb4]/16">
              <div className="flex items-center justify-between">
                <h3 className="font-bold text-[11px] uppercase tracking-wider text-[#e9c46a]">
                  Missões da escola
                </h3>
                <span className="text-xs font-[var(--font-mono)] font-bold text-[#86efac] tabular-nums">
                  {hud.missions.length}/{MISSIONS_LIST.length}
                </span>
              </div>

              <div className="space-y-1.5">
                {MISSIONS_LIST.map((m) => {
                  const done = hud.missions.includes(m.id);
                  return (
                    <div
                      key={m.id}
                      className={`flex items-start gap-2.5 p-2.5 rounded-xl text-xs border ${
                        done
                          ? 'bg-[#123123] border-[#4ade80]/45'
                          : 'bg-[#0d1f16] border-[#d6ccb4]/18'
                      }`}
                    >
                      {done ? (
                        <CheckCircle2 className="w-4 h-4 text-[#4ade80] shrink-0 mt-0.5" />
                      ) : (
                        <Circle className="w-4 h-4 text-[#a7b5ab]/45 shrink-0 mt-0.5" />
                      )}
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-bold text-[#f5efe2]">{m.title}</span>
                          <span className="font-[var(--font-mono)] text-[11px] text-[#e9c46a]">
                            +{m.reward} pts
                          </span>
                        </div>
                        <p className="text-[#a7b5ab] mt-0.5 leading-snug">{m.description}</p>
                      </div>
                    </div>
                  );
                })}
              </div>

              {allMissionsDone && (
                <button
                  type="button"
                  onClick={() => {
                    onOpenCertificate();
                    onClose();
                  }}
                  className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl text-xs font-extrabold bg-[#e9c46a] text-[#102117] hover:bg-[#f1d17f] cursor-pointer"
                >
                  <Award className="w-4 h-4" />
                  <span>Ver Certificado de Visitante</span>
                </button>
              )}
            </section>

            {/* Atalhos Rápidos */}
            <section className="space-y-2 pt-3 border-t border-[#d6ccb4]/16">
              <div className="flex items-center justify-between">
                <h3 className="font-bold text-[11px] uppercase tracking-wider text-[#e9c46a]">
                  Atalhos rápidos
                </h3>
                {onOpenFootballModal && (
                  <button
                    type="button"
                    onClick={() => {
                      onOpenFootballModal(hud.activeCourt ?? 0);
                      onClose();
                    }}
                    className="flex items-center gap-1 text-xs font-bold text-[#86efac] hover:underline cursor-pointer"
                  >
                    <Shield className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Time/Posição</span>
                  </button>
                )}
              </div>
              <div className="grid grid-cols-1 gap-1.5">
                {[
                  {
                    label: 'Espaço PROERD · Leão Daren',
                    action: 'Ir',
                    icon: Shield,
                    iconColor: 'text-[#e9c46a]',
                    onClick: () => {
                      onTeleport(-8.2, 25.0);
                      onClose();
                    },
                  },
                  {
                    label: 'Horta & Desafio da Composteira',
                    action: 'Ir',
                    icon: Recycle,
                    iconColor: 'text-[#4ade80]',
                    onClick: () => {
                      onTeleport(10.5, 4.2);
                      onClose();
                    },
                  },
                  {
                    label: `Futebol · Quadra Coberta (${hud.footballScores.quadra[0]}x${hud.footballScores.quadra[1]})`,
                    action: 'Ir',
                    icon: CircleDot,
                    iconColor: 'text-[#86efac]',
                    onClick: () => {
                      onTeleport(-6, -32);
                      onClose();
                    },
                  },
                  {
                    label: 'Salas Ampliadas & Exposição',
                    action: 'Ir',
                    icon: BookOpen,
                    iconColor: 'text-[#86efac]',
                    onClick: () => {
                      onTeleport(-21.5, -5.0);
                      onClose();
                    },
                  },
                  {
                    label: 'Adotar Pneus da Horta',
                    action: 'Ir',
                    icon: Sprout,
                    iconColor: 'text-[#4ade80]',
                    onClick: () => {
                      onTeleport(-19.2, -13.5);
                      onClose();
                    },
                  },
                  {
                    label: 'Pegar Spray e Pintar Muros',
                    action: 'Ir',
                    icon: Paintbrush,
                    iconColor: 'text-[#e9c46a]',
                    onClick: () => {
                      onTeleport(-20.7, 12.5);
                      onClose();
                    },
                  },
                  {
                    label: 'Foto em 3ª Pessoa',
                    action: 'Abrir',
                    icon: Camera,
                    iconColor: 'text-[#86efac]',
                    onClick: () => {
                      onOpenPhotoMode();
                      onClose();
                    },
                  },
                ].map((item) => {
                  const Icon = item.icon;
                  return (
                    <button
                      key={item.label}
                      type="button"
                      onClick={item.onClick}
                      className="flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-semibold bg-[#0d1f16] border border-[#d6ccb4]/18 hover:border-[#86efac]/50 hover:bg-[#132c1f] cursor-pointer text-left transition-colors"
                    >
                      <span className="flex items-center gap-2 text-[#f5efe2] min-w-0">
                        <Icon className={`w-4 h-4 shrink-0 ${item.iconColor}`} />
                        <span className="truncate">{item.label}</span>
                      </span>
                      <span className="text-[#86efac] font-bold shrink-0 ml-2">{item.action}</span>
                    </button>
                  );
                })}

                <button
                  type="button"
                  onClick={onStartTour}
                  className="flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-extrabold bg-[#2d6a4f] hover:bg-[#388060] text-[#f5efe2] border border-[#86efac]/55 cursor-pointer text-left mt-1 transition-colors"
                >
                  <span className="flex items-center gap-2">
                    <GraduationCap className="w-4 h-4 text-[#e9c46a]" />
                    <span>Quiz Educativo (+50 pts)</span>
                  </span>
                  <span>Iniciar</span>
                </button>
              </div>
            </section>

            {/* Passaporte dos Espaços */}
            <section className="space-y-2 pt-3 border-t border-[#d6ccb4]/16">
              <div className="flex items-center justify-between">
                <h3 className="font-bold text-[11px] uppercase tracking-wider text-[#e9c46a]">
                  Passaporte da escola
                </h3>
                <span className="text-xs font-[var(--font-mono)] font-bold text-[#86efac] tabular-nums">
                  {hud.stamps.length}/{POIS.length}
                </span>
              </div>
              <div className="grid grid-cols-1 gap-1">
                {POIS.map((poi, idx) => {
                  const found = hud.stamps.includes(idx);
                  return (
                    <button
                      key={poi.name}
                      type="button"
                      onClick={() => {
                        onTeleport(poi.x, poi.z);
                        onClose();
                      }}
                      className="flex items-center justify-between px-2.5 py-2 rounded-lg text-xs hover:bg-[#122b1e] transition-colors text-left cursor-pointer"
                    >
                      <span className={found ? 'font-bold text-[#f5efe2]' : 'text-[#c5d1c8]'}>
                        {poi.name}
                      </span>
                      <span className="flex items-center gap-1 text-[11px]">
                        {found ? (
                          <>
                            <CheckCircle2 className="w-3.5 h-3.5 text-[#4ade80]" />
                            <span className="text-[#4ade80] font-bold">Visitado</span>
                          </>
                        ) : (
                          <span className="text-[#86efac]">Ir</span>
                        )}
                      </span>
                    </button>
                  );
                })}
              </div>
            </section>
          </>
        )}

        {tab === 'turma' && (
          <>
            {/* Nuvem & Conta Google */}
            {(onSignInGoogle || onSignOutGoogle) && (
              <section className="space-y-2 p-3 rounded-xl bg-[#0d1f16] border border-[#d6ccb4]/24">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-bold text-[11px] uppercase tracking-wider text-[#e9c46a] flex items-center gap-1.5">
                    <Cloud className="w-3.5 h-3.5 text-[#86efac]" aria-hidden="true" />
                    <span>Nuvem e conta Google</span>
                  </h3>
                  {cloudUserEmail && onSignOutGoogle && (
                    <button
                      type="button"
                      onClick={onSignOutGoogle}
                      className="flex items-center gap-1 text-[11px] font-bold text-[#a7b5ab] hover:text-[#f5efe2] cursor-pointer"
                    >
                      <LogOut className="w-3 h-3" aria-hidden="true" />
                      <span>Sair</span>
                    </button>
                  )}
                </div>

                {cloudUserEmail ? (
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs truncate text-[#e6e0d0]">{cloudUserEmail}</span>
                    {onSaveCloudNow && (
                      <button
                        type="button"
                        disabled={cloudSaving}
                        onClick={onSaveCloudNow}
                        className="shrink-0 px-3 py-1.5 rounded-lg text-xs font-extrabold bg-[#2d6a4f] hover:bg-[#388060] text-[#f5efe2] border border-[#86efac]/45 disabled:opacity-50 cursor-pointer"
                      >
                        {cloudSaving ? 'Salvando...' : 'Salvar mapa'}
                      </button>
                    )}
                  </div>
                ) : (
                  <div className="space-y-2">
                    <p className="text-[11px] text-[#a7b5ab] leading-snug">
                      Entre com Google para salvar spray dos muros, pneus adotados, pontos e o pódio na nuvem.
                    </p>
                    {onSignInGoogle && (
                      <button
                        type="button"
                        onClick={onSignInGoogle}
                        className="w-full flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-extrabold bg-[#2d6a4f] hover:bg-[#388060] text-[#f5efe2] border border-[#86efac]/45 cursor-pointer"
                      >
                        <LogIn className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Entrar com Google</span>
                      </button>
                    )}
                  </div>
                )}
              </section>
            )}

            {/* Seu Perfil & Personalização do Avatar */}
            <section className="space-y-3 pt-1">
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-bold text-[11px] uppercase tracking-wider text-[#e9c46a]">
                  Seu personagem 3D
                </h3>
                <div className="flex items-center gap-3">
                  {role === 'apresentador' && onOpenShareStudent && (
                    <button
                      type="button"
                      onClick={() => {
                        onOpenShareStudent();
                        onClose();
                      }}
                      className="flex items-center gap-1 text-xs font-bold text-[#86efac] hover:underline cursor-pointer whitespace-nowrap"
                    >
                      <Link2 className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Link alunos</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={onSwitchVisitor}
                    className="flex items-center gap-1 text-xs font-bold text-[#86efac] hover:underline cursor-pointer whitespace-nowrap"
                  >
                    <UserRoundPlus className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Trocar pessoa</span>
                  </button>
                </div>
              </div>

              <input
                type="text"
                value={playerName}
                maxLength={18}
                onChange={(e) =>
                  onUpdateProfile(e.target.value, playerColor, playerGender, playerSkinColor)
                }
                placeholder="Seu nome ou apelido"
                className="w-full px-3 py-2 rounded-xl text-xs text-[#f5efe2] placeholder:text-[#8ea094] bg-[#08130d] border border-[#d6ccb4]/28 focus:outline-none focus:border-[#86efac]"
              />

              <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-[#08130d] border border-[#d6ccb4]/22 text-xs font-bold">
                <button
                  type="button"
                  onClick={() =>
                    onUpdateProfile(playerName, playerColor, 'masculino', playerSkinColor)
                  }
                  className={`py-1.5 rounded-lg transition-colors cursor-pointer ${
                    playerGender === 'masculino'
                      ? 'bg-[#2d6a4f] text-[#f5efe2] border border-[#86efac]/45'
                      : 'text-[#b7c4ba] hover:text-[#f5efe2] border border-transparent'
                  }`}
                >
                  Masculino
                </button>
                <button
                  type="button"
                  onClick={() =>
                    onUpdateProfile(playerName, playerColor, 'feminino', playerSkinColor)
                  }
                  className={`py-1.5 rounded-lg transition-colors cursor-pointer ${
                    playerGender === 'feminino'
                      ? 'bg-[#2d6a4f] text-[#f5efe2] border border-[#86efac]/45'
                      : 'text-[#b7c4ba] hover:text-[#f5efe2] border border-transparent'
                  }`}
                >
                  Feminino
                </button>
              </div>

              {/* Tom de pele */}
              <div className="space-y-1.5">
                <span className="text-[11px] font-semibold text-[#b7c4ba] block">
                  Tom de pele
                </span>
                <div className="flex items-center gap-2 flex-wrap">
                  {AVATAR_SKIN_TONES.map((tone) => (
                    <button
                      key={tone.hex}
                      type="button"
                      title={tone.label}
                      aria-label={`Tom de pele ${tone.label}`}
                      onClick={() =>
                        onUpdateProfile(playerName, playerColor, playerGender, tone.hex)
                      }
                      style={{ backgroundColor: tone.hex }}
                      className={`w-7 h-7 rounded-full cursor-pointer border border-white/25 transition-transform ${
                        playerSkinColor.toLowerCase() === tone.hex.toLowerCase()
                          ? 'ring-2 ring-offset-2 ring-offset-[#0b1b13] ring-[#86efac] scale-110'
                          : 'opacity-85 hover:opacity-100'
                      }`}
                    />
                  ))}
                </div>
              </div>

              {/* Cor da camiseta */}
              <div className="space-y-1.5">
                <span className="text-[11px] font-semibold text-[#b7c4ba] block">
                  Cor da camiseta
                </span>
                <div className="flex items-center gap-2 flex-wrap">
                  {AVATAR_COLORS.map((c) => (
                    <button
                      key={c}
                      type="button"
                      aria-label={`Cor ${c}`}
                      onClick={() =>
                        onUpdateProfile(playerName, c, playerGender, playerSkinColor)
                      }
                      style={{ backgroundColor: c }}
                      className={`w-7 h-7 rounded-full cursor-pointer border border-white/25 transition-transform ${
                        playerColor.toLowerCase() === c.toLowerCase()
                          ? 'ring-2 ring-offset-2 ring-offset-[#0b1b13] ring-[#86efac] scale-110'
                          : 'opacity-85 hover:opacity-100'
                      }`}
                    />
                  ))}
                  <label
                    title="Cor personalizada"
                    className={`relative w-7 h-7 rounded-full flex items-center justify-center cursor-pointer border border-[#d6ccb4]/55 bg-[#142e21] hover:scale-105 transition-transform ${
                      isCustomColor
                        ? 'ring-2 ring-offset-2 ring-offset-[#0b1b13] ring-[#86efac] scale-110'
                        : ''
                    }`}
                    style={isCustomColor ? { backgroundColor: playerColor } : undefined}
                  >
                    <Palette className="w-3.5 h-3.5 text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.85)]" />
                    <input
                      type="color"
                      aria-label="Cor personalizada"
                      value={/^#[0-9a-fA-F]{6}$/.test(playerColor) ? playerColor : '#2d6a4f'}
                      onChange={(e) =>
                        onUpdateProfile(playerName, e.target.value, playerGender, playerSkinColor)
                      }
                      className="sr-only"
                    />
                  </label>
                </div>
              </div>
            </section>

            {/* Placar da Turma */}
            <section className="space-y-2 pt-3 border-t border-[#d6ccb4]/16">
              <div className="flex items-center justify-between">
                <h3 className="font-bold text-[11px] uppercase tracking-wider text-[#e9c46a]">
                  Placar ao vivo
                </h3>
                <span className="text-xs text-[#86efac] tabular-nums">
                  {sortedPlayers.length} na sala
                </span>
              </div>
              <ol className="space-y-1.5 text-xs">
                {sortedPlayers.map((p, idx) => (
                  <li
                    key={p.id}
                    className={`flex items-center justify-between px-3 py-2 rounded-xl border ${
                      p.id === mp.selfId
                        ? 'bg-[#143123] border-[#86efac]/55 font-bold text-[#f5efe2]'
                        : 'bg-[#0d1f16] border-[#d6ccb4]/16 text-[#e6e0d0]'
                    }`}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="font-[var(--font-mono)] text-[#e9c46a] w-4">
                        {idx + 1}.
                      </span>
                      <span
                        className="w-2.5 h-2.5 rounded-full shrink-0 border border-white/30"
                        style={{ backgroundColor: p.color }}
                      />
                      <span className="truncate">
                        {p.name}
                        {p.isAdmin ? ' [ADM]' : ''}
                        {p.id === mp.selfId ? ' (você)' : ''}
                      </span>
                    </div>
                    <div className="flex items-center gap-2 font-[var(--font-mono)] tabular-nums shrink-0 text-[11px] text-[#86efac]">
                      {p.goals > 0 && <span>{p.goals} gol</span>}
                      <span>{p.score} pts</span>
                    </div>
                  </li>
                ))}
              </ol>
            </section>

            {/* Chat da Turma */}
            <section className="space-y-2.5 pt-3 border-t border-[#d6ccb4]/16">
              <h3 className="font-bold text-[11px] uppercase tracking-wider text-[#e9c46a]">
                Gestos e chat da turma
              </h3>
              <div className="flex flex-wrap items-center gap-1.5">
                {QUICK_GESTURES.map((g) => (
                  <button
                    key={g.label}
                    type="button"
                    onClick={() => {
                      onSendPose(g.pose, '');
                      onClose();
                    }}
                    className="px-2.5 py-1.5 rounded-lg bg-[#0d1f16] border border-[#d6ccb4]/24 hover:border-[#86efac] text-[#f5efe2] text-xs font-bold cursor-pointer transition-colors"
                  >
                    {g.label}
                  </button>
                ))}
              </div>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (chatText.trim()) {
                    onSendChat(chatText.trim());
                    setChatText('');
                  }
                }}
                className="flex items-center gap-2"
              >
                <input
                  type="text"
                  value={chatText}
                  maxLength={80}
                  onChange={(e) => setChatText(e.target.value)}
                  placeholder="Enviar mensagem para a turma..."
                  className="flex-1 min-w-0 px-3 py-2 rounded-xl text-xs text-[#f5efe2] placeholder:text-[#8ea094] bg-[#08130d] border border-[#d6ccb4]/28 focus:outline-none focus:border-[#86efac]"
                />
                <button
                  type="submit"
                  aria-label="Enviar mensagem"
                  className="w-9 h-9 rounded-xl flex items-center justify-center bg-[#2d6a4f] hover:bg-[#388060] text-[#f5efe2] border border-[#86efac]/45 cursor-pointer shrink-0"
                >
                  <Send className="w-3.5 h-3.5" />
                </button>
              </form>

              <div className="space-y-1.5 max-h-44 overflow-y-auto text-xs">
                {mp.chat.length === 0 ? (
                  <p className="text-[#9aa89e] text-xs">Nenhuma mensagem ainda.</p>
                ) : (
                  [...mp.chat].reverse().map((m) => (
                    <div
                      key={m.id}
                      className="px-3 py-1.5 rounded-xl bg-[#08130d] border border-[#d6ccb4]/14"
                    >
                      <span
                        className="font-bold"
                        style={{ color: m.color === '#181a1f' ? '#86efac' : m.color }}
                      >
                        {m.author}:
                      </span>{' '}
                      <span className="text-[#f5efe2]">{m.text}</span>
                    </div>
                  ))
                )}
              </div>
            </section>
          </>
        )}

        {tab === 'ambiente' && (
          <section className="space-y-4">
            {/* Modo de Navegação (Andar vs Mapa 3D) */}
            <div className="space-y-2">
              <h3 className="font-bold text-[11px] uppercase tracking-wider text-[#e9c46a]">
                Modo de visualização
              </h3>
              <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-[#08130d] border border-[#d6ccb4]/22 text-xs font-bold">
                <button
                  type="button"
                  onClick={() => {
                    onModeChange('e');
                    onClose();
                  }}
                  className={`flex items-center justify-center gap-1.5 py-2 rounded-lg transition-colors cursor-pointer ${
                    hud.mode === 'e'
                      ? 'bg-[#2d6a4f] text-[#f5efe2] border border-[#86efac]/45'
                      : 'text-[#b7c4ba] hover:text-[#f5efe2] border border-transparent'
                  }`}
                >
                  <Footprints className="w-3.5 h-3.5" />
                  <span>Andar (1ª pessoa)</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onModeChange('o');
                    onClose();
                  }}
                  className={`flex items-center justify-center gap-1.5 py-2 rounded-lg transition-colors cursor-pointer ${
                    hud.mode === 'o'
                      ? 'bg-[#2d6a4f] text-[#f5efe2] border border-[#86efac]/45'
                      : 'text-[#b7c4ba] hover:text-[#f5efe2] border border-transparent'
                  }`}
                >
                  <Compass className="w-3.5 h-3.5" />
                  <span>Mapa 3D</span>
                </button>
              </div>
            </div>

            {/* Painel Unificado e Categorizado de Configurações (Áudio / Câmera / Gráficos + Avançado) */}
            <SettingsCategoriesPanel
              key={settingsCat}
              initialCategory={settingsCat}
              audioSettings={audioSettings}
              onChangeAudioSettings={onChangeAudioSettings}
              onTestSfx={onTestSfx}
              cameraSettings={hud.cameraSettings}
              isMobileTouch={isMobileTouch}
              pointerLockSupported={hud.pointerLockSupported}
              pointerLockFailed={hud.pointerLockFailed}
              onChangeCameraSettings={onChangeCameraSettings}
              onResetCameraSettings={onResetCameraSettings}
              onShowControlsGuide={
                onShowControlsGuide
                  ? () => {
                      onClose();
                      onShowControlsGuide();
                    }
                  : undefined
              }
              qualityMode={hud.qualityMode}
              effectiveQuality={hud.effectiveQuality}
              shadowsEnabled={hud.shadowsEnabled}
              onChangeQualityMode={onChangeQualityMode}
              onToggleShadows={onToggleShadows}
              dark={dark}
              onToggleDark={onToggleDark}
              rainOn={rainOn}
              onToggleRain={onToggleRain}
              isLandscape={isLandscape}
              onRotateScreen={onRotateScreen}
              onFullscreen={onFullscreen}
              onReplayIntro={
                onReplayIntro
                  ? () => {
                      onClose();
                      onReplayIntro();
                    }
                  : undefined
              }
              onOpenPresentation={() => {
                onClose();
                onOpenPresentation();
              }}
              role={role}
              sombriteVisible={sombriteVisible}
              telhadoVisible={telhadoVisible}
              labelsVisible={labelsVisible}
              onToggleSombrite={onToggleSombrite}
              onToggleTelhado={onToggleTelhado}
              onToggleLabels={onToggleLabels}
              compact
            />

            {/* Status opcional de música por link enviada pelo Administrador (DJ da sala) */}
            {activeRoomMusic && (
              <div className="rounded-xl bg-[#0d1f16] border border-[#86efac]/35 p-3 flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <span className="text-[10px] uppercase tracking-wider text-[#86efac] font-bold flex items-center gap-1">
                    <Radio className="w-3 h-3" />
                    Link da sala ({activeRoomMusic.setBy})
                  </span>
                  <span className="text-xs font-bold truncate block text-[#f5efe2]">
                    {activeRoomMusic.title}
                  </span>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  {onExpandRoomMusic && (
                    <button
                      type="button"
                      onClick={onExpandRoomMusic}
                      className="px-2.5 py-1.5 rounded-lg bg-[#2d6a4f] text-[#f5efe2] text-[11px] font-bold cursor-pointer hover:bg-[#388060]"
                    >
                      Mostrar
                    </button>
                  )}
                  {onStopRoomMusic && (
                    <button
                      type="button"
                      onClick={onStopRoomMusic}
                      aria-label="Parar música da sala"
                      className="px-2 py-1.5 rounded-lg bg-white/10 hover:bg-red-500/25 text-[#f5efe2] text-[11px] font-semibold cursor-pointer inline-flex items-center gap-1"
                    >
                      <Square className="w-3 h-3" />
                    </button>
                  )}
                </div>
              </div>
            )}

            {/* Atalho exclusivo de administrador para abrir o Telão de Apresentação dos Pais */}
            {hud.isAdmin && onOpenParentsShowcase && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenParentsShowcase();
                }}
                className="w-full flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl text-xs font-extrabold bg-[#1c2b17] text-[#f5efe2] border border-[#e9c46a]/65 hover:bg-[#24381e] transition-colors cursor-pointer text-left"
              >
                <span className="flex items-center gap-2 min-w-0">
                  <MonitorPlay className="w-4 h-4 text-[#e9c46a] shrink-0" />
                  <span className="truncate">Apresentação em loop (Telão Pais)</span>
                </span>
                <span className="text-[10px] uppercase tracking-wider px-2 py-0.5 rounded-md bg-[#e9c46a] text-[#102117] shrink-0">
                  ADM
                </span>
              </button>
            )}

            {/* Atalho exclusivo de administrador para colocar música por link */}
            {hud.isAdmin && onOpenAdminMusic && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenAdminMusic();
                }}
                className="w-full flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl text-xs font-extrabold bg-[#241e0d] text-[#f5efe2] border border-[#e9c46a]/55 hover:bg-[#2f2610] transition-colors cursor-pointer text-left"
              >
                <span className="flex items-center gap-2 min-w-0">
                  <Crown className="w-4 h-4 text-[#e9c46a] shrink-0" />
                  <span className="truncate">Admin: colocar música por link</span>
                </span>
                <span className="text-[10px] uppercase tracking-wider px-2 py-0.5 rounded-md bg-[#e9c46a] text-[#102117] shrink-0">
                  ADM
                </span>
              </button>
            )}
          </section>
        )}
      </div>

      {/* Persistent Footer: End Session & Return to Start Screen */}
      {onEndSession && (
        <div className="px-4 py-3 border-t border-[#d6ccb4]/18 bg-[#09160f]">
          {confirmEndSession ? (
            <div className="space-y-2">
              <p className="text-[11px] font-semibold text-[#f5efe2] leading-snug">
                Encerrar atividade e voltar para a tela inicial?
              </p>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setConfirmEndSession(false);
                    onEndSession();
                  }}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl text-xs font-extrabold bg-[#991b1b] hover:bg-[#b91c1c] text-[#fef2f2] border border-[#fca5a5]/45 cursor-pointer transition-colors"
                >
                  <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Confirmar saída</span>
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmEndSession(false)}
                  className="py-2 px-3 rounded-xl text-xs font-semibold bg-[#13291e] hover:bg-[#1a3728] text-[#d9e5dc] border border-[#d6ccb4]/24 cursor-pointer transition-colors"
                >
                  Cancelar
                </button>
              </div>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmEndSession(true)}
              className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-3.5 rounded-xl text-xs font-extrabold bg-[#19231d] hover:bg-[#3f1616] text-[#fecaca] border border-[#fca5a5]/35 hover:border-[#fca5a5]/65 transition-colors cursor-pointer"
            >
              <LogOut className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Terminar Sessão</span>
            </button>
          )}
        </div>
      )}
    </aside>
  );
}
