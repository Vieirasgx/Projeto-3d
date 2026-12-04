import { useState } from 'react';
import {
  Award,
  BookOpen,
  Camera,
  CheckCircle2,
  Circle,
  CircleDot,
  Cloud,
  CloudRain,
  Compass,
  Cpu,
  Crosshair,
  Droplets,
  Footprints,
  GraduationCap,
  Link2,
  LogIn,
  LogOut,
  Maximize2,
  Moon,
  Music,
  Paintbrush,
  Presentation,
  Recycle,
  RotateCw,
  Send,
  Shield,
  Sparkles,
  Sprout,
  Sun,
  Trophy,
  UserRoundPlus,
  Users,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import {
  CloudPodiumEntry,
  mergePodiumRankings,
} from '../scene/cloudSync';
import {
  AVATAR_COLORS,
  AvatarGender,
  AvatarPose,
  MISSIONS_LIST,
  NavMode,
  POIS,
  QUICK_GESTURES,
  QualityMode,
  RoleMode,
  SOUNDTRACKS,
  SoundTrackId,
} from '../scene/data';
import { EngineHudState } from '../scene/HortaEngine';
import { MultiplayerSnapshot } from '../scene/MultiplayerClient';

type DrawerTab = 'jogos' | 'turma' | 'ambiente';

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
  onChangeQualityMode: (mode: QualityMode) => void;
  onChangeMouseSensitivity: (value: number) => void;
  onTogglePointerLockAuto: (enabled: boolean) => void;
  playerName: string;
  playerColor: string;
  playerGender: AvatarGender;
  onUpdateProfile: (name: string, color: string, gender: AvatarGender) => void;
  onSwitchVisitor: () => void;
  onSendChat: (text: string) => void;
  onSendPose: (pose: AvatarPose, bubble: string) => void;
  rainOn: boolean;
  onToggleRain: () => void;
  soundTrack: SoundTrackId;
  soundMuted: boolean;
  onSelectSoundTrack: (track: SoundTrackId) => void;
  onToggleSoundMute: () => void;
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
  onChangeQualityMode,
  onChangeMouseSensitivity,
  onTogglePointerLockAuto,
  playerName,
  playerColor,
  playerGender,
  onUpdateProfile,
  onSwitchVisitor,
  onSendChat,
  onSendPose,
  rainOn,
  onToggleRain,
  soundTrack,
  soundMuted,
  onSelectSoundTrack,
  onToggleSoundMute,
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
  isMobileTouch,
  isLandscape,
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
  const [chatText, setChatText] = useState('');

  if (!open) return null;

  const sortedPlayers = [...mp.players].sort((a, b) => b.score - a.score || b.goals - a.goals);
  const mergedPodium = mergePodiumRankings(cloudPodiumEntries || [], mp.players);
  const top3 = mergedPodium.slice(0, 3);
  const allMissionsDone = hud.missions.length >= MISSIONS_LIST.length;

  return (
    <aside
      aria-label="Menu da escola"
      className="fixed right-3 top-[calc(3.75rem+env(safe-area-inset-top))] bottom-[calc(0.75rem+env(safe-area-inset-bottom))] z-30 w-[min(410px,calc(100vw-24px))] bg-[#fafcf6]/98 dark:bg-[#182215]/98 text-[#1f2e18] dark:text-[#e6eedb] border border-[#3f7a2a]/30 dark:border-[#8fce6a]/30 rounded-2xl shadow-2xl flex flex-col overflow-hidden"
    >
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-[#3f7a2a]/15 dark:border-[#8fce6a]/20">
        <div>
          <h2 className="font-[var(--font-display)] font-bold text-base">
            Menu da Escola
          </h2>
          <p className="text-[11px] opacity-75 tabular-nums">
            Sala {mp.roomId} · {mp.players.length} na turma · {hud.score} pts
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Fechar menu"
          className="w-9 h-9 rounded-lg flex items-center justify-center hover:bg-black/5 dark:hover:bg-white/10 transition-colors cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Segmented Tabs */}
      <div className="px-4 pt-3">
        <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-[#e6eedb] dark:bg-[#23321f] text-xs font-semibold">
          <button
            type="button"
            onClick={() => setTab('jogos')}
            className={`flex items-center justify-center gap-1.5 py-2 rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
              tab === 'jogos'
                ? 'bg-[#3f7a2a] text-white dark:bg-[#8fce6a] dark:text-[#12200e]'
                : 'hover:bg-black/5 dark:hover:bg-white/5'
            }`}
          >
            <Trophy className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Pódio & Missões</span>
          </button>
          <button
            type="button"
            onClick={() => setTab('turma')}
            className={`flex items-center justify-center gap-1.5 py-2 rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
              tab === 'turma'
                ? 'bg-[#3f7a2a] text-white dark:bg-[#8fce6a] dark:text-[#12200e]'
                : 'hover:bg-black/5 dark:hover:bg-white/5'
            }`}
          >
            <Users className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Turma & Chat</span>
          </button>
          <button
            type="button"
            onClick={() => setTab('ambiente')}
            className={`flex items-center justify-center gap-1.5 py-2 rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
              tab === 'ambiente'
                ? 'bg-[#3f7a2a] text-white dark:bg-[#8fce6a] dark:text-[#12200e]'
                : 'hover:bg-black/5 dark:hover:bg-white/5'
            }`}
          >
            <Music className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Mapa & Tela</span>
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
                <h3 className="font-semibold text-xs uppercase tracking-wider opacity-75">
                  Pódio do Muro (Top 3)
                </h3>
                <button
                  type="button"
                  onClick={() => {
                    onTeleport(14.5, 44.5);
                    onClose();
                  }}
                  className="text-xs font-semibold text-[#3f7a2a] dark:text-[#8fce6a] hover:underline cursor-pointer"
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
                      className={`rounded-xl p-2 border ${
                        rankIdx === 0
                          ? 'bg-[#fef3c7]/70 dark:bg-[#3f3112]/70 border-[#f59e0b]/50'
                          : 'bg-black/[0.03] dark:bg-white/[0.04] border-transparent'
                      }`}
                    >
                      <div className="font-[var(--font-mono)] font-bold text-xs opacity-75">
                        {medalLabel}
                      </div>
                      {p ? (
                        <>
                          <div className="font-bold truncate mt-0.5">{p.name}</div>
                          <div className="font-[var(--font-mono)] text-[11px] opacity-80">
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
            </section>

            {/* Golden Seeds + Saúde Coletiva */}
            <section className="space-y-3 pt-3 border-t border-[#3f7a2a]/15 dark:border-[#8fce6a]/20">
              <div className="flex items-center justify-between text-xs bg-[#e6eedb]/80 dark:bg-[#23321f] px-3 py-2 rounded-xl">
                <span className="font-semibold flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-[#d97706] dark:text-[#facc15]" />
                  Sementes douradas pela escola
                </span>
                <span className="font-[var(--font-mono)] font-bold tabular-nums">
                  {hud.seedsCollected}/{hud.totalSeeds}
                </span>
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold flex items-center gap-1.5">
                    <Droplets className="w-3.5 h-3.5 text-[#2f6fa8]" aria-hidden="true" />
                    Hidratação da horta
                  </span>
                  <span className="font-[var(--font-mono)] font-bold tabular-nums">
                    {mp.gardenHealth}%
                  </span>
                </div>
                <div className="h-2 w-full rounded-full bg-[#e6eedb] dark:bg-[#23321f] overflow-hidden">
                  <div
                    className="h-full bg-[#3f7a2a] dark:bg-[#8fce6a] transition-all duration-300"
                    style={{ width: `${mp.gardenHealth}%` }}
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold flex items-center gap-1.5">
                    <Recycle className="w-3.5 h-3.5 text-[#8a5a2b]" aria-hidden="true" />
                    Nível da composteira
                  </span>
                  <span className="font-[var(--font-mono)] font-bold tabular-nums">
                    {mp.compostLevel}%
                  </span>
                </div>
                <div className="h-2 w-full rounded-full bg-[#e6eedb] dark:bg-[#23321f] overflow-hidden">
                  <div
                    className="h-full bg-[#8a5a2b] dark:bg-[#d9a441] transition-all duration-300"
                    style={{ width: `${mp.compostLevel}%` }}
                  />
                </div>
              </div>
            </section>

            {/* As 4 Missões */}
            <section className="space-y-2 pt-3 border-t border-[#3f7a2a]/15 dark:border-[#8fce6a]/20">
              <div className="flex items-center justify-between">
                <h3 className="font-semibold text-xs uppercase tracking-wider opacity-75">
                  Missões da escola
                </h3>
                <span className="text-xs font-[var(--font-mono)] tabular-nums">
                  {hud.missions.length}/{MISSIONS_LIST.length}
                </span>
              </div>

              <div className="space-y-1.5">
                {MISSIONS_LIST.map((m) => {
                  const done = hud.missions.includes(m.id);
                  return (
                    <div
                      key={m.id}
                      className={`flex items-start gap-2.5 p-2.5 rounded-xl text-xs ${
                        done
                          ? 'bg-[#e6eedb] dark:bg-[#24361f]'
                          : 'bg-black/[0.03] dark:bg-white/[0.04]'
                      }`}
                    >
                      {done ? (
                        <CheckCircle2 className="w-4 h-4 text-[#3f7a2a] dark:text-[#8fce6a] shrink-0 mt-0.5" />
                      ) : (
                        <Circle className="w-4 h-4 opacity-40 shrink-0 mt-0.5" />
                      )}
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-bold">{m.title}</span>
                          <span className="font-[var(--font-mono)] text-[11px] opacity-75">
                            +{m.reward} pts
                          </span>
                        </div>
                        <p className="opacity-75 mt-0.5 leading-snug">{m.description}</p>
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
                  className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl text-xs font-bold bg-[#d4a017] text-[#141d12] hover:opacity-95 cursor-pointer"
                >
                  <Award className="w-4 h-4" />
                  <span>Ver Certificado de Visitante</span>
                </button>
              )}
            </section>

            {/* Futebol & Atalhos */}
            <section className="space-y-2 pt-3 border-t border-[#3f7a2a]/15 dark:border-[#8fce6a]/20">
              <div className="flex items-center justify-between">
                <h3 className="font-semibold text-xs uppercase tracking-wider opacity-75">
                  Atalhos rápidos
                </h3>
                {onOpenFootballModal && (
                  <button
                    type="button"
                    onClick={() => {
                      onOpenFootballModal(hud.activeCourt ?? 0);
                      onClose();
                    }}
                    className="flex items-center gap-1 text-xs font-semibold text-[#3f7a2a] dark:text-[#8fce6a] hover:underline cursor-pointer"
                  >
                    <Shield className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Time/Posição</span>
                  </button>
                )}
              </div>
              <div className="grid grid-cols-1 gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    onTeleport(-6, -32);
                    onClose();
                  }}
                  className="flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-semibold bg-[#e6eedb]/80 dark:bg-[#23321f] hover:opacity-90 cursor-pointer text-left"
                >
                  <span className="flex items-center gap-2">
                    <CircleDot className="w-4 h-4 text-[#3f7a2a] dark:text-[#8fce6a]" />
                    <span>Futebol · Quadra Coberta ({hud.footballScores.quadra[0]}x{hud.footballScores.quadra[1]})</span>
                  </span>
                  <span className="opacity-70">Ir</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    onTeleport(10.5, 4.2);
                    onClose();
                  }}
                  className="flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-semibold bg-[#e6eedb]/80 dark:bg-[#23321f] hover:opacity-90 cursor-pointer text-left"
                >
                  <span className="flex items-center gap-2">
                    <Recycle className="w-4 h-4 text-[#8a5a2b] dark:text-[#d9a441]" />
                    <span>Horta & Desafio da Composteira</span>
                  </span>
                  <span className="opacity-70">Ir</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    onTeleport(-21.5, -5.0);
                    onClose();
                  }}
                  className="flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-semibold bg-[#e6eedb]/80 dark:bg-[#23321f] hover:opacity-90 cursor-pointer text-left"
                >
                  <span className="flex items-center gap-2">
                    <BookOpen className="w-4 h-4 text-[#3f7a2a] dark:text-[#8fce6a]" />
                    <span>Salas Ampliadas & Exposição</span>
                  </span>
                  <span className="opacity-70">Ir</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    onTeleport(-19.2, -13.5);
                    onClose();
                  }}
                  className="flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-semibold bg-[#e6eedb]/80 dark:bg-[#23321f] hover:opacity-90 cursor-pointer text-left"
                >
                  <span className="flex items-center gap-2">
                    <Sprout className="w-4 h-4 text-[#3f7a2a] dark:text-[#8fce6a]" />
                    <span>Adotar Pneus da Horta</span>
                  </span>
                  <span className="opacity-70">Ir</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    onTeleport(-20.7, 12.5);
                    onClose();
                  }}
                  className="flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-semibold bg-[#e6eedb]/80 dark:bg-[#23321f] hover:opacity-90 cursor-pointer text-left"
                >
                  <span className="flex items-center gap-2">
                    <Paintbrush className="w-4 h-4 text-[#3f7a2a] dark:text-[#8fce6a]" />
                    <span>Pegar Spray e Pintar Muros</span>
                  </span>
                  <span className="opacity-70">Ir</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    onOpenPhotoMode();
                    onClose();
                  }}
                  className="flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-semibold bg-[#e6eedb]/80 dark:bg-[#23321f] hover:opacity-90 cursor-pointer text-left"
                >
                  <span className="flex items-center gap-2">
                    <Camera className="w-4 h-4 text-[#3f7a2a] dark:text-[#8fce6a]" />
                    <span>Foto em 3ª Pessoa</span>
                  </span>
                  <span className="opacity-70">Abrir</span>
                </button>

                <button
                  type="button"
                  onClick={onStartTour}
                  className="flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-semibold bg-[#3f7a2a] text-white dark:bg-[#8fce6a] dark:text-[#12200e] hover:opacity-95 cursor-pointer text-left"
                >
                  <span className="flex items-center gap-2">
                    <GraduationCap className="w-4 h-4" />
                    <span>Quiz Educativo (+50 pts)</span>
                  </span>
                  <span>Iniciar</span>
                </button>
              </div>
            </section>

            {/* Passaporte dos 9 Espaços */}
            <section className="space-y-2 pt-3 border-t border-[#3f7a2a]/15 dark:border-[#8fce6a]/20">
              <div className="flex items-center justify-between">
                <h3 className="font-semibold text-xs uppercase tracking-wider opacity-75">
                  Passaporte da escola
                </h3>
                <span className="text-xs font-[var(--font-mono)] tabular-nums">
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
                      className="flex items-center justify-between px-2.5 py-2 rounded-lg text-xs hover:bg-[#e6eedb] dark:hover:bg-[#23321f] transition-colors text-left cursor-pointer"
                    >
                      <span className={found ? 'font-semibold' : 'opacity-75'}>{poi.name}</span>
                      <span className="flex items-center gap-1 text-[11px]">
                        {found ? (
                          <>
                            <CheckCircle2 className="w-3.5 h-3.5 text-[#3f7a2a] dark:text-[#8fce6a]" />
                            <span className="text-[#3f7a2a] dark:text-[#8fce6a] font-semibold">
                              Visitado
                            </span>
                          </>
                        ) : (
                          <span className="opacity-65">Ir</span>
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
              <section className="space-y-2 p-3 rounded-xl bg-[#e6eedb]/75 dark:bg-[#23321f] border border-[#3f7a2a]/20 dark:border-[#8fce6a]/20">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-semibold text-xs uppercase tracking-wider flex items-center gap-1.5">
                    <Cloud className="w-3.5 h-3.5 text-[#3f7a2a] dark:text-[#8fce6a]" aria-hidden="true" />
                    <span>Nuvem & Conta Google</span>
                  </h3>
                  {cloudUserEmail && onSignOutGoogle && (
                    <button
                      type="button"
                      onClick={onSignOutGoogle}
                      className="flex items-center gap-1 text-[11px] font-semibold opacity-80 hover:opacity-100 cursor-pointer"
                    >
                      <LogOut className="w-3 h-3" aria-hidden="true" />
                      <span>Sair</span>
                    </button>
                  )}
                </div>

                {cloudUserEmail ? (
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs truncate opacity-85">{cloudUserEmail}</span>
                    {onSaveCloudNow && (
                      <button
                        type="button"
                        disabled={cloudSaving}
                        onClick={onSaveCloudNow}
                        className="shrink-0 px-3 py-1.5 rounded-lg text-xs font-bold bg-[#3f7a2a] text-white dark:bg-[#8fce6a] dark:text-[#12200e] hover:opacity-95 disabled:opacity-50 cursor-pointer"
                      >
                        {cloudSaving ? 'Salvando...' : 'Salvar mapa'}
                      </button>
                    )}
                  </div>
                ) : (
                  <div className="space-y-2">
                    <p className="text-[11px] opacity-80 leading-snug">
                      Entre com Google para salvar spray dos muros, pneus adotados, pontos e o pódio na nuvem.
                    </p>
                    {onSignInGoogle && (
                      <button
                        type="button"
                        onClick={onSignInGoogle}
                        className="w-full flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-bold bg-[#3f7a2a] text-white dark:bg-[#8fce6a] dark:text-[#12200e] hover:opacity-95 cursor-pointer"
                      >
                        <LogIn className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Entrar com Google</span>
                      </button>
                    )}
                  </div>
                )}
              </section>
            )}

            {/* Seu Perfil */}
            <section className="space-y-2.5 pt-1">
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-semibold text-xs uppercase tracking-wider opacity-75">
                  Seu avatar 3D
                </h3>
                <div className="flex items-center gap-3">
                  {role === 'apresentador' && onOpenShareStudent && (
                    <button
                      type="button"
                      onClick={() => {
                        onOpenShareStudent();
                        onClose();
                      }}
                      className="flex items-center gap-1 text-xs font-semibold text-[#3f7a2a] dark:text-[#8fce6a] hover:underline cursor-pointer whitespace-nowrap"
                    >
                      <Link2 className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Link Alunos</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={onSwitchVisitor}
                    className="flex items-center gap-1 text-xs font-semibold text-[#3f7a2a] dark:text-[#8fce6a] hover:underline cursor-pointer whitespace-nowrap"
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
                onChange={(e) => onUpdateProfile(e.target.value, playerColor, playerGender)}
                placeholder="Seu nome ou apelido"
                className="w-full px-3 py-2 rounded-lg text-xs bg-transparent border border-[#3f7a2a]/30 dark:border-[#8fce6a]/30 focus:outline-none focus:border-[#3f7a2a] dark:focus:border-[#8fce6a]"
              />
              <div className="grid grid-cols-2 gap-1.5 p-1 rounded-lg bg-[#e6eedb] dark:bg-[#23321f] text-xs font-semibold">
                <button
                  type="button"
                  onClick={() => onUpdateProfile(playerName, playerColor, 'masculino')}
                  className={`py-1.5 rounded-md transition-colors cursor-pointer ${
                    playerGender === 'masculino'
                      ? 'bg-[#3f7a2a] text-white dark:bg-[#8fce6a] dark:text-[#12200e]'
                      : 'hover:bg-black/5 dark:hover:bg-white/5'
                  }`}
                >
                  Masculino
                </button>
                <button
                  type="button"
                  onClick={() => onUpdateProfile(playerName, playerColor, 'feminino')}
                  className={`py-1.5 rounded-md transition-colors cursor-pointer ${
                    playerGender === 'feminino'
                      ? 'bg-[#3f7a2a] text-white dark:bg-[#8fce6a] dark:text-[#12200e]'
                      : 'hover:bg-black/5 dark:hover:bg-white/5'
                  }`}
                >
                  Feminino
                </button>
              </div>
              <div className="flex items-center gap-2 flex-wrap">
                {AVATAR_COLORS.map((c) => (
                  <button
                    key={c}
                    type="button"
                    aria-label={`Cor ${c}`}
                    onClick={() => onUpdateProfile(playerName, c, playerGender)}
                    style={{ backgroundColor: c }}
                    className={`w-7 h-7 rounded-full cursor-pointer transition-transform ${
                      playerColor.toLowerCase() === c.toLowerCase()
                        ? 'ring-2 ring-offset-2 ring-[#3f7a2a] dark:ring-[#8fce6a] scale-110'
                        : 'opacity-80 hover:opacity-100'
                    }`}
                  />
                ))}
              </div>
            </section>

            {/* Placar da Turma */}
            <section className="space-y-2 pt-3 border-t border-[#3f7a2a]/15 dark:border-[#8fce6a]/20">
              <div className="flex items-center justify-between">
                <h3 className="font-semibold text-xs uppercase tracking-wider opacity-75">
                  Placar ao vivo
                </h3>
                <span className="text-xs opacity-70 tabular-nums">{sortedPlayers.length} na sala</span>
              </div>
              <ol className="space-y-1.5 text-xs">
                {sortedPlayers.map((p, idx) => (
                  <li
                    key={p.id}
                    className={`flex items-center justify-between px-2.5 py-2 rounded-lg ${
                      p.id === mp.selfId
                        ? 'bg-[#e6eedb] dark:bg-[#24361f] font-semibold'
                        : 'bg-black/[0.03] dark:bg-white/[0.04]'
                    }`}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="font-[var(--font-mono)] opacity-60 w-4">{idx + 1}.</span>
                      <span
                        className="w-2.5 h-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: p.color }}
                      />
                      <span className="truncate">
                        {p.name}
                        {p.isAdmin ? ' [ADM]' : ''}
                        {p.id === mp.selfId ? ' (você)' : ''}
                      </span>
                    </div>
                    <div className="flex items-center gap-2 font-[var(--font-mono)] tabular-nums shrink-0 text-[11px]">
                      {p.goals > 0 && <span>{p.goals} gol</span>}
                      <span>{p.score} pts</span>
                    </div>
                  </li>
                ))}
              </ol>
            </section>

            {/* Chat da Turma (centralizado aqui para zero spam na tela) */}
            <section className="space-y-2.5 pt-3 border-t border-[#3f7a2a]/15 dark:border-[#8fce6a]/20">
              <h3 className="font-semibold text-xs uppercase tracking-wider opacity-75">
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
                    className="px-2.5 py-1.5 rounded-lg bg-[#e6eedb] dark:bg-[#23321f] hover:opacity-85 text-xs font-semibold cursor-pointer"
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
                  className="flex-1 min-w-0 px-3 py-2 rounded-lg text-xs bg-transparent border border-[#3f7a2a]/30 dark:border-[#8fce6a]/30 focus:outline-none focus:border-[#3f7a2a] dark:focus:border-[#8fce6a]"
                />
                <button
                  type="submit"
                  aria-label="Enviar mensagem"
                  className="px-3 py-2 min-h-[36px] rounded-lg bg-[#3f7a2a] text-white dark:bg-[#8fce6a] dark:text-[#12200e] cursor-pointer"
                >
                  <Send className="w-3.5 h-3.5" />
                </button>
              </form>

              <div className="space-y-1.5 max-h-44 overflow-y-auto text-xs">
                {mp.chat.length === 0 ? (
                  <p className="opacity-60 text-xs">Nenhuma mensagem ainda.</p>
                ) : (
                  [...mp.chat].reverse().map((m) => (
                    <div
                      key={m.id}
                      className="px-2.5 py-1.5 rounded-lg bg-black/[0.03] dark:bg-white/[0.04]"
                    >
                      <span className="font-semibold" style={{ color: m.color }}>
                        {m.author}:
                      </span>{' '}
                      <span>{m.text}</span>
                    </div>
                  ))
                )}
              </div>
            </section>
          </>
        )}

        {tab === 'ambiente' && (
          <section className="space-y-4">
            {/* Modo Mapa 3D vs Andar + Slides */}
            <div className="space-y-2">
              <h3 className="font-semibold text-xs uppercase tracking-wider opacity-75">
                Navegação e slides
              </h3>
              <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-[#e6eedb] dark:bg-[#23321f] text-xs font-semibold">
                <button
                  type="button"
                  onClick={() => {
                    onModeChange('e');
                    onClose();
                  }}
                  className={`flex items-center justify-center gap-1.5 py-2 rounded-lg transition-colors cursor-pointer ${
                    hud.mode === 'e'
                      ? 'bg-[#3f7a2a] text-white dark:bg-[#8fce6a] dark:text-[#12200e]'
                      : 'hover:bg-black/5 dark:hover:bg-white/5'
                  }`}
                >
                  <Footprints className="w-3.5 h-3.5" />
                  <span>Andar</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onModeChange('o');
                    onClose();
                  }}
                  className={`flex items-center justify-center gap-1.5 py-2 rounded-lg transition-colors cursor-pointer ${
                    hud.mode === 'o'
                      ? 'bg-[#3f7a2a] text-white dark:bg-[#8fce6a] dark:text-[#12200e]'
                      : 'hover:bg-black/5 dark:hover:bg-white/5'
                  }`}
                >
                  <Compass className="w-3.5 h-3.5" />
                  <span>Mapa 3D</span>
                </button>
              </div>

              <button
                type="button"
                onClick={() => {
                  onOpenPresentation();
                  onClose();
                }}
                className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl text-xs font-bold bg-[#e6eedb] dark:bg-[#23321f] hover:opacity-90 cursor-pointer"
              >
                <Presentation className="w-4 h-4 text-[#3f7a2a] dark:text-[#8fce6a]" />
                <span>Abrir apresentação em slides</span>
              </button>
            </div>

            {/* Desempenho para Chromebook */}
            <div className="space-y-2 pt-3 border-t border-[#3f7a2a]/15 dark:border-[#8fce6a]/20">
              <div className="flex items-center justify-between">
                <h3 className="font-semibold text-xs uppercase tracking-wider opacity-75 flex items-center gap-1.5">
                  <Cpu className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Desempenho (Chromebook)</span>
                </h3>
                <span className="text-[11px] font-semibold text-[#3f7a2a] dark:text-[#8fce6a]">
                  Ativo: {hud.effectiveQuality === 'leve' ? 'Modo Leve' : 'Modo Bonito'}
                </span>
              </div>
              <div className="grid grid-cols-3 gap-1.5 p-1 rounded-xl bg-[#e6eedb] dark:bg-[#23321f] text-xs font-semibold">
                {([
                  { id: 'auto', label: 'Auto' },
                  { id: 'leve', label: 'Leve (FPS)' },
                  { id: 'alto', label: 'Bonito' },
                ] as { id: QualityMode; label: string }[]).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => onChangeQualityMode(opt.id)}
                    className={`py-2 rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                      hud.qualityMode === opt.id
                        ? 'bg-[#3f7a2a] text-white dark:bg-[#8fce6a] dark:text-[#12200e]'
                        : 'hover:bg-black/5 dark:hover:bg-white/5'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Câmera, Mouse e Mira Travada */}
            <div className="space-y-2.5 pt-3 border-t border-[#3f7a2a]/15 dark:border-[#8fce6a]/20">
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-semibold text-xs uppercase tracking-wider opacity-75 flex items-center gap-1.5">
                  <Crosshair className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Sensibilidade da câmera</span>
                </h3>
                <div className="flex items-center gap-2">
                  <span className="font-[var(--font-mono)] text-xs font-bold tabular-nums text-[#3f7a2a] dark:text-[#8fce6a]">
                    {Math.round(hud.mouseSensitivity * 100)}%
                  </span>
                  {Math.abs(hud.mouseSensitivity - 1) > 0.01 && (
                    <button
                      type="button"
                      onClick={() => onChangeMouseSensitivity(1.0)}
                      className="text-[11px] font-semibold underline opacity-75 hover:opacity-100 cursor-pointer"
                    >
                      Padrão
                    </button>
                  )}
                </div>
              </div>
              <input
                type="range"
                min={0.25}
                max={2.5}
                step={0.05}
                value={hud.mouseSensitivity}
                aria-label="Sensibilidade do mouse e toque"
                onChange={(e) => onChangeMouseSensitivity(Number(e.target.value))}
                className="w-full accent-[#3f7a2a] dark:accent-[#8fce6a] cursor-pointer"
              />
              <div className="flex items-center justify-between text-[10px] opacity-60 font-medium">
                <span>Lenta (25%)</span>
                <span>Equilibrada (100%)</span>
                <span>Rápida (250%)</span>
              </div>

              {!isMobileTouch && (
                <div className="flex items-center justify-between gap-2 pt-1">
                  <div className="min-w-0">
                    <div className="text-xs font-semibold">Mira travada ao clicar</div>
                    <p className="text-[11px] opacity-70 leading-snug">
                      Vire sem segurar o botão esquerdo. Esc solta o mouse.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onTogglePointerLockAuto(!hud.pointerLockAuto)}
                    className={`shrink-0 px-3 py-1.5 min-h-[34px] rounded-lg text-xs font-bold cursor-pointer transition-colors ${
                      hud.pointerLockAuto
                        ? 'bg-[#3f7a2a] text-white dark:bg-[#8fce6a] dark:text-[#12200e]'
                        : 'bg-[#e6eedb] dark:bg-[#23321f]'
                    }`}
                  >
                    {hud.pointerLockAuto ? 'Ligada' : 'Desligada'}
                  </button>
                </div>
              )}
            </div>

            {/* Trilha Sonora */}
            <div className="space-y-2 pt-3 border-t border-[#3f7a2a]/15 dark:border-[#8fce6a]/20">
              <div className="flex items-center justify-between">
                <h3 className="font-semibold text-xs uppercase tracking-wider opacity-75">
                  Trilha sonora e efeitos
                </h3>
                <button
                  type="button"
                  onClick={onToggleSoundMute}
                  className="flex items-center gap-1 text-xs font-semibold text-[#3f7a2a] dark:text-[#8fce6a] cursor-pointer"
                >
                  {soundMuted ? (
                    <>
                      <VolumeX className="w-3.5 h-3.5" />
                      <span>Silenciado</span>
                    </>
                  ) : (
                    <>
                      <Volume2 className="w-3.5 h-3.5" />
                      <span>Som ativo</span>
                    </>
                  )}
                </button>
              </div>
              <div className="space-y-1.5">
                {SOUNDTRACKS.map((tr) => {
                  const active = soundTrack === tr.id && !soundMuted;
                  return (
                    <button
                      key={tr.id}
                      type="button"
                      onClick={() => onSelectSoundTrack(tr.id)}
                      className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-xs border transition-colors cursor-pointer text-left ${
                        active
                          ? 'bg-[#3f7a2a] text-white border-[#3f7a2a] dark:bg-[#8fce6a] dark:text-[#12200e]'
                          : 'border-[#3f7a2a]/20 dark:border-[#8fce6a]/20 hover:bg-[#e6eedb] dark:hover:bg-[#23321f]'
                      }`}
                    >
                      <div>
                        <div className="font-bold">{tr.label}</div>
                        <div className="text-[11px] opacity-80">{tr.description}</div>
                      </div>
                      <Music className="w-4 h-4 shrink-0" />
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex flex-wrap gap-2 pt-3 border-t border-[#3f7a2a]/15 dark:border-[#8fce6a]/20">
              <button
                type="button"
                onClick={onToggleRain}
                className={`flex items-center gap-1.5 px-3 py-2 min-h-[38px] rounded-lg text-xs font-semibold border transition-colors whitespace-nowrap cursor-pointer ${
                  rainOn
                    ? 'bg-[#2f6fa8] text-white border-[#2f6fa8]'
                    : 'border-[#3f7a2a]/25 dark:border-[#8fce6a]/30 hover:bg-[#e6eedb] dark:hover:bg-[#23321f]'
                }`}
              >
                <CloudRain className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Chuva: {rainOn ? 'ligada' : 'desligada'}</span>
              </button>

              <button
                type="button"
                onClick={onToggleDark}
                className="flex items-center gap-1.5 px-3 py-2 min-h-[38px] rounded-lg text-xs font-semibold border border-[#3f7a2a]/25 dark:border-[#8fce6a]/30 hover:bg-[#e6eedb] dark:hover:bg-[#23321f] whitespace-nowrap cursor-pointer"
              >
                {dark ? (
                  <Sun className="w-3.5 h-3.5" aria-hidden="true" />
                ) : (
                  <Moon className="w-3.5 h-3.5" aria-hidden="true" />
                )}
                <span>Tema: {dark ? 'Escuro' : 'Claro'}</span>
              </button>

              <button
                type="button"
                onClick={onFullscreen}
                className="flex items-center gap-1.5 px-3 py-2 min-h-[38px] rounded-lg text-xs font-semibold border border-[#3f7a2a]/25 dark:border-[#8fce6a]/30 hover:bg-[#e6eedb] dark:hover:bg-[#23321f] whitespace-nowrap cursor-pointer"
              >
                <Maximize2 className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Tela cheia</span>
              </button>

              {isMobileTouch && onRotateScreen && (
                <button
                  type="button"
                  onClick={onRotateScreen}
                  className="flex items-center gap-1.5 px-3 py-2 min-h-[38px] rounded-lg text-xs font-semibold border border-[#3f7a2a]/25 dark:border-[#8fce6a]/30 hover:bg-[#e6eedb] dark:hover:bg-[#23321f] whitespace-nowrap cursor-pointer"
                >
                  <RotateCw className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{isLandscape ? 'Tela em pé' : 'Virar tela'}</span>
                </button>
              )}
            </div>

            {role === 'apresentador' &&
              onToggleSombrite &&
              onToggleTelhado &&
              onToggleLabels && (
                <div className="space-y-2 pt-3 border-t border-[#3f7a2a]/15 dark:border-[#8fce6a]/20">
                  <h3 className="font-semibold text-xs uppercase tracking-wider opacity-75">
                    Camadas da maquete
                  </h3>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={onToggleSombrite}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer ${
                        sombriteVisible
                          ? 'bg-[#3f7a2a] text-white border-[#3f7a2a] dark:bg-[#8fce6a] dark:text-[#12200e]'
                          : 'border-[#3f7a2a]/25 dark:border-[#8fce6a]/30'
                      }`}
                    >
                      Sombrite
                    </button>
                    <button
                      type="button"
                      onClick={onToggleTelhado}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer ${
                        telhadoVisible
                          ? 'bg-[#3f7a2a] text-white border-[#3f7a2a] dark:bg-[#8fce6a] dark:text-[#12200e]'
                          : 'border-[#3f7a2a]/25 dark:border-[#8fce6a]/30'
                      }`}
                    >
                      Telhado
                    </button>
                    <button
                      type="button"
                      onClick={onToggleLabels}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer ${
                        labelsVisible
                          ? 'bg-[#3f7a2a] text-white border-[#3f7a2a] dark:bg-[#8fce6a] dark:text-[#12200e]'
                          : 'border-[#3f7a2a]/25 dark:border-[#8fce6a]/30'
                      }`}
                    >
                      Placas
                    </button>
                  </div>
                </div>
              )}
          </section>
        )}
      </div>
    </aside>
  );
}
