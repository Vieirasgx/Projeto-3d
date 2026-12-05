import { useState } from 'react';
import {
  ChevronDown,
  CloudRain,
  Crosshair,
  Film,
  Gauge,
  Layers,
  Maximize2,
  Moon,
  Presentation,
  RotateCw,
  SlidersHorizontal,
  Sparkles,
  Sun,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { QualityMode, RoleMode } from '../scene/data';
import { CameraSettings } from '../scene/cameraSettings';
import { AudioSettings } from '../scene/soundEngine';
import { CameraSettingsPanel } from './CameraSettingsPanel';

export type SettingsCategory = 'audio' | 'camera' | 'graficos';

interface SettingsCategoriesPanelProps {
  initialCategory?: SettingsCategory;
  // Audio
  audioSettings: AudioSettings;
  onChangeAudioSettings: (patch: Partial<AudioSettings>) => void;
  onTestSfx?: () => void;
  // Camera & Controls
  cameraSettings: CameraSettings;
  isMobileTouch: boolean;
  pointerLockSupported: boolean;
  pointerLockFailed: boolean;
  onChangeCameraSettings: (patch: Partial<CameraSettings>) => void;
  onResetCameraSettings: () => void;
  onShowControlsGuide?: () => void;
  // Graphics & Performance
  qualityMode: QualityMode;
  effectiveQuality: 'leve' | 'alto';
  shadowsEnabled: boolean;
  onChangeQualityMode: (mode: QualityMode) => void;
  onToggleShadows: (enabled: boolean) => void;
  dark: boolean;
  onToggleDark: () => void;
  // Optional in-game / advanced items
  rainOn?: boolean;
  onToggleRain?: () => void;
  isLandscape?: boolean;
  onRotateScreen?: () => void;
  onFullscreen?: () => void;
  onReplayIntro?: () => void;
  onOpenPresentation?: () => void;
  role?: RoleMode;
  sombriteVisible?: boolean;
  telhadoVisible?: boolean;
  labelsVisible?: boolean;
  onToggleSombrite?: () => void;
  onToggleTelhado?: () => void;
  onToggleLabels?: () => void;
  compact?: boolean;
}

function BotSwitch({
  checked,
  onToggle,
  ariaLabel,
}: {
  checked: boolean;
  onToggle: () => void;
  ariaLabel: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={ariaLabel}
      onClick={onToggle}
      className={`relative shrink-0 w-11 h-6 rounded-full border transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#4ade80] ${
        checked
          ? 'bg-[#2d6a4f] border-[#86efac]'
          : 'bg-[#08130d] border-[#d6ccb4]/30'
      }`}
    >
      <span
        className={`block w-4 h-4 rounded-full transition-transform ${
          checked
            ? 'translate-x-5.5 bg-[#f5efe2]'
            : 'translate-x-0.5 bg-[#a7b5ab]'
        }`}
      />
    </button>
  );
}

/**
 * Unified categorized settings panel shared by the Start Screen gear modal
 * and the in-game Menu drawer. Displays only one category at a time to keep
 * controls calm, readable, and easy to adjust on Chromebooks and phones.
 */
export function SettingsCategoriesPanel({
  initialCategory = 'audio',
  audioSettings,
  onChangeAudioSettings,
  onTestSfx,
  cameraSettings,
  isMobileTouch,
  pointerLockSupported,
  pointerLockFailed,
  onChangeCameraSettings,
  onResetCameraSettings,
  onShowControlsGuide,
  qualityMode,
  effectiveQuality,
  shadowsEnabled,
  onChangeQualityMode,
  onToggleShadows,
  dark,
  onToggleDark,
  rainOn,
  onToggleRain,
  isLandscape = false,
  onRotateScreen,
  onFullscreen,
  onReplayIntro,
  onOpenPresentation,
  role,
  sombriteVisible,
  telhadoVisible,
  labelsVisible,
  onToggleSombrite,
  onToggleTelhado,
  onToggleLabels,
  compact = false,
}: SettingsCategoriesPanelProps) {
  const [category, setCategory] = useState<SettingsCategory>(initialCategory);
  const [advancedOpen, setAdvancedOpen] = useState(false);

  const hasAdvanced = Boolean(
    onFullscreen ||
      (isMobileTouch && onRotateScreen) ||
      onReplayIntro ||
      onOpenPresentation ||
      (role === 'apresentador' && (onToggleSombrite || onToggleTelhado || onToggleLabels))
  );

  const tabs: { id: SettingsCategory; label: string; icon: typeof Volume2 }[] = [
    { id: 'audio', label: 'Áudio', icon: audioSettings.muted ? VolumeX : Volume2 },
    { id: 'camera', label: 'Câmera', icon: Crosshair },
    { id: 'graficos', label: 'Gráficos', icon: Gauge },
  ];

  return (
    <div className={compact ? 'space-y-3' : 'space-y-4'}>
      {/* Category tabs */}
      <div
        role="tablist"
        aria-label="Categorias de configurações"
        className="grid grid-cols-3 gap-1.5 p-1 rounded-xl bg-[#08130d] border border-[#d6ccb4]/22"
      >
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const active = category === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setCategory(tab.id)}
              className={`flex items-center justify-center gap-1.5 py-2 px-2 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                active
                  ? 'bg-[#2d6a4f] text-[#f5efe2] border border-[#86efac]/45 shadow-sm'
                  : 'text-[#b7c4ba] hover:text-[#f5efe2] hover:bg-white/5 border border-transparent'
              }`}
            >
              <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span className="truncate">{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* ---- ÁUDIO ---- */}
      {category === 'audio' && (
        <div
          role="tabpanel"
          aria-label="Configurações de áudio"
          className="rounded-xl bg-[#0d1f16] border border-[#d6ccb4]/22 p-3.5 space-y-3.5"
        >
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="text-xs font-bold text-[#f5efe2]">Som do jogo</div>
              <p className="text-[11px] text-[#a7b5ab] mt-0.5">
                {audioSettings.muted ? 'Todos os sons estão silenciados.' : 'Efeitos sonoros ativos.'}
              </p>
            </div>
            <BotSwitch
              checked={!audioSettings.muted}
              onToggle={() => onChangeAudioSettings({ muted: !audioSettings.muted })}
              ariaLabel={audioSettings.muted ? 'Ativar som do jogo' : 'Silenciar som do jogo'}
            />
          </div>

          <div className="pt-3 border-t border-[#d6ccb4]/14 space-y-3">
            {/* Volume geral */}
            <div className="space-y-1">
              <div className="flex items-center justify-between text-xs">
                <label htmlFor="cfg-master-vol" className="font-semibold text-[#e6e0d0] cursor-pointer">
                  Volume geral
                </label>
                <span className="font-[var(--font-mono)] text-[11px] font-bold tabular-nums text-[#86efac]">
                  {audioSettings.muted ? '0%' : `${Math.round(audioSettings.masterVolume * 100)}%`}
                </span>
              </div>
              <input
                id="cfg-master-vol"
                type="range"
                min={0}
                max={1}
                step={0.05}
                disabled={audioSettings.muted}
                value={audioSettings.masterVolume}
                onChange={(e) => onChangeAudioSettings({ masterVolume: Number(e.target.value) })}
                className="w-full h-2 accent-[#4ade80] cursor-pointer disabled:opacity-40"
              />
            </div>

            {/* Volume dos efeitos sonoros */}
            <div className="space-y-1">
              <div className="flex items-center justify-between text-xs">
                <label htmlFor="cfg-sfx-vol" className="font-semibold text-[#e6e0d0] cursor-pointer">
                  Efeitos sonoros (SFX)
                </label>
                <span className="font-[var(--font-mono)] text-[11px] font-bold tabular-nums text-[#86efac]">
                  {audioSettings.muted ? '0%' : `${Math.round(audioSettings.sfxVolume * 100)}%`}
                </span>
              </div>
              <input
                id="cfg-sfx-vol"
                type="range"
                min={0}
                max={1}
                step={0.05}
                disabled={audioSettings.muted}
                value={audioSettings.sfxVolume}
                onChange={(e) => onChangeAudioSettings({ sfxVolume: Number(e.target.value) })}
                className="w-full h-2 accent-[#4ade80] cursor-pointer disabled:opacity-40"
              />
              <p className="text-[10px] text-[#9aa89e]">
                Passos, portas, rega, composteira, sino, spray, futebol e botões.
              </p>
            </div>
          </div>

          {onTestSfx && (
            <button
              type="button"
              onClick={onTestSfx}
              disabled={audioSettings.muted}
              className="w-full flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold border border-[#86efac]/35 bg-[#153124] text-[#e6e0d0] hover:bg-[#1c3f2f] transition-colors cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
            >
              <Volume2 className="w-3.5 h-3.5 text-[#86efac]" aria-hidden="true" />
              <span>Testar efeito sonoro</span>
            </button>
          )}

          <div className="pt-2.5 border-t border-[#d6ccb4]/14 text-[11px] text-[#9aa89e] leading-relaxed">
            As músicas sintetizadas foram removidas. O áudio está organizado com efeitos sonoros independentes, pronto para receber trilhas por link futuramente.
          </div>
        </div>
      )}

      {/* ---- CÂMERA E CONTROLES ---- */}
      {category === 'camera' && (
        <div role="tabpanel" aria-label="Configurações de câmera e controles">
          <CameraSettingsPanel
            settings={cameraSettings}
            isMobileTouch={isMobileTouch}
            pointerLockSupported={pointerLockSupported}
            pointerLockFailed={pointerLockFailed}
            compact={compact}
            onChange={onChangeCameraSettings}
            onReset={onResetCameraSettings}
            onShowControlsGuide={onShowControlsGuide}
          />
        </div>
      )}

      {/* ---- GRÁFICOS E DESEMPENHO ---- */}
      {category === 'graficos' && (
        <div
          role="tabpanel"
          aria-label="Configurações de gráficos e desempenho"
          className="space-y-3"
        >
          <div className="rounded-xl bg-[#0d1f16] border border-[#d6ccb4]/22 p-3.5 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 text-xs font-bold text-[#f5efe2]">
                <Gauge className="w-3.5 h-3.5 text-[#86efac]" aria-hidden="true" />
                <span>Qualidade gráfica</span>
              </div>
              <span className="text-[11px] font-medium text-[#b7c4ba]">
                Ativo: {effectiveQuality === 'leve' ? 'Leve' : 'Bonito'}
              </span>
            </div>

            <div className="grid grid-cols-3 gap-1.5">
              {(
                [
                  { id: 'auto', label: 'Automático', hint: 'Ideal' },
                  { id: 'leve', label: 'Leve', hint: 'Mais FPS' },
                  { id: 'alto', label: 'Bonito', hint: 'Nítido' },
                ] as const
              ).map((opt) => {
                const active = qualityMode === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => onChangeQualityMode(opt.id)}
                    className={`py-2 px-2 rounded-lg border text-center transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#2d6a4f] border-[#86efac]/60 text-[#f5efe2]'
                        : 'bg-[#08130d] border-[#d6ccb4]/20 text-[#b7c4ba] hover:border-[#86efac]/35 hover:text-[#f5efe2]'
                    }`}
                  >
                    <div className="text-[11px] font-bold leading-tight">{opt.label}</div>
                    <div className="text-[10px] opacity-75 mt-0.5">{opt.hint}</div>
                  </button>
                );
              })}
            </div>

            {/* Sombras reais */}
            <div className="flex items-center justify-between gap-3 pt-2.5 border-t border-[#d6ccb4]/14">
              <div className="min-w-0">
                <div className="text-xs font-semibold text-[#f5efe2]">Sombras 3D</div>
                <p className="text-[11px] text-[#9aa89e] mt-0.5">
                  Desative para ganhar fluidez em Chromebooks ou celulares mais simples.
                </p>
              </div>
              <BotSwitch
                checked={shadowsEnabled}
                onToggle={() => onToggleShadows(!shadowsEnabled)}
                ariaLabel={shadowsEnabled ? 'Desativar sombras 3D' : 'Ativar sombras 3D'}
              />
            </div>

            {/* Tema */}
            <div className="flex items-center justify-between gap-3 pt-2.5 border-t border-[#d6ccb4]/14">
              <div className="flex items-center gap-2 min-w-0">
                {dark ? (
                  <Moon className="w-3.5 h-3.5 text-[#e9c46a] shrink-0" aria-hidden="true" />
                ) : (
                  <Sun className="w-3.5 h-3.5 text-[#e9c46a] shrink-0" aria-hidden="true" />
                )}
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-[#f5efe2]">Aparência dos painéis</div>
                  <p className="text-[11px] text-[#9aa89e] mt-0.5">
                    {dark ? 'Modo escuro botânico' : 'Modo claro natural'}
                  </p>
                </div>
              </div>
              <BotSwitch
                checked={dark}
                onToggle={onToggleDark}
                ariaLabel="Alternar tema claro ou escuro"
              />
            </div>

            {/* Efeito de chuva (quando no jogo) */}
            {typeof rainOn === 'boolean' && onToggleRain && (
              <div className="flex items-center justify-between gap-3 pt-2.5 border-t border-[#d6ccb4]/14">
                <div className="flex items-center gap-2 min-w-0">
                  <CloudRain className="w-3.5 h-3.5 text-[#86efac] shrink-0" aria-hidden="true" />
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-[#f5efe2]">Efeito de chuva</div>
                    <p className="text-[11px] text-[#9aa89e] mt-0.5">
                      Partículas climáticas sobre o pátio e as hortas.
                    </p>
                  </div>
                </div>
                <BotSwitch
                  checked={rainOn}
                  onToggle={onToggleRain}
                  ariaLabel="Alternar efeito de chuva"
                />
              </div>
            )}
          </div>

          {/* Opções avançadas recolhíveis */}
          {hasAdvanced && (
            <div className="rounded-xl bg-[#0b1912] border border-[#d6ccb4]/20 overflow-hidden">
              <button
                type="button"
                aria-expanded={advancedOpen}
                onClick={() => setAdvancedOpen((v) => !v)}
                className="w-full flex items-center justify-between gap-2 px-3.5 py-2.5 text-xs font-bold text-[#e6e0d0] hover:bg-white/5 transition-colors cursor-pointer"
              >
                <span className="flex items-center gap-1.5">
                  <SlidersHorizontal className="w-3.5 h-3.5 text-[#e9c46a]" aria-hidden="true" />
                  Opções avançadas
                </span>
                <ChevronDown
                  className={`w-4 h-4 text-[#a7b5ab] transition-transform ${
                    advancedOpen ? 'rotate-180' : ''
                  }`}
                  aria-hidden="true"
                />
              </button>

              {advancedOpen && (
                <div className="px-3.5 pb-3.5 pt-2 border-t border-[#d6ccb4]/14 space-y-2">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {onFullscreen && (
                      <button
                        type="button"
                        onClick={onFullscreen}
                        className="flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold bg-[#13291e] border border-[#d6ccb4]/22 text-[#f5efe2] hover:bg-[#193527] cursor-pointer"
                      >
                        <Maximize2 className="w-3.5 h-3.5 text-[#86efac]" aria-hidden="true" />
                        <span>Tela cheia</span>
                      </button>
                    )}
                    {isMobileTouch && onRotateScreen && (
                      <button
                        type="button"
                        onClick={onRotateScreen}
                        className="flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold bg-[#13291e] border border-[#d6ccb4]/22 text-[#f5efe2] hover:bg-[#193527] cursor-pointer"
                      >
                        <RotateCw className="w-3.5 h-3.5 text-[#e9c46a]" aria-hidden="true" />
                        <span>{isLandscape ? 'Modo em pé' : 'Girar tela'}</span>
                      </button>
                    )}
                    {onReplayIntro && (
                      <button
                        type="button"
                        onClick={onReplayIntro}
                        className="flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold bg-[#13291e] border border-[#d6ccb4]/22 text-[#f5efe2] hover:bg-[#193527] cursor-pointer"
                      >
                        <Film className="w-3.5 h-3.5 text-[#e9c46a]" aria-hidden="true" />
                        <span>Rever abertura</span>
                      </button>
                    )}
                    {onOpenPresentation && (
                      <button
                        type="button"
                        onClick={onOpenPresentation}
                        className="flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold bg-[#13291e] border border-[#d6ccb4]/22 text-[#f5efe2] hover:bg-[#193527] cursor-pointer"
                      >
                        <Presentation className="w-3.5 h-3.5 text-[#86efac]" aria-hidden="true" />
                        <span>Slides dos espaços</span>
                      </button>
                    )}
                  </div>

                  {role === 'apresentador' &&
                    (onToggleSombrite || onToggleTelhado || onToggleLabels) && (
                      <div className="pt-2 border-t border-[#d6ccb4]/14 space-y-1.5">
                        <div className="flex items-center gap-1.5 text-[11px] font-bold text-[#b7c4ba]">
                          <Layers className="w-3.5 h-3.5 text-[#86efac]" aria-hidden="true" />
                          <span>Camadas da maquete</span>
                        </div>
                        <div className="grid grid-cols-3 gap-1.5">
                          {onToggleSombrite && (
                            <button
                              type="button"
                              onClick={onToggleSombrite}
                              className={`py-1.5 px-2 rounded-lg text-[11px] font-semibold border cursor-pointer ${
                                sombriteVisible
                                  ? 'bg-[#2d6a4f] border-[#86efac]/50 text-[#f5efe2]'
                                  : 'bg-[#08130d] border-[#d6ccb4]/20 text-[#9aa89e]'
                              }`}
                            >
                              Sombrite
                            </button>
                          )}
                          {onToggleTelhado && (
                            <button
                              type="button"
                              onClick={onToggleTelhado}
                              className={`py-1.5 px-2 rounded-lg text-[11px] font-semibold border cursor-pointer ${
                                telhadoVisible
                                  ? 'bg-[#2d6a4f] border-[#86efac]/50 text-[#f5efe2]'
                                  : 'bg-[#08130d] border-[#d6ccb4]/20 text-[#9aa89e]'
                              }`}
                            >
                              Telhado
                            </button>
                          )}
                          {onToggleLabels && (
                            <button
                              type="button"
                              onClick={onToggleLabels}
                              className={`py-1.5 px-2 rounded-lg text-[11px] font-semibold border cursor-pointer ${
                                labelsVisible
                                  ? 'bg-[#2d6a4f] border-[#86efac]/50 text-[#f5efe2]'
                                  : 'bg-[#08130d] border-[#d6ccb4]/20 text-[#9aa89e]'
                              }`}
                            >
                              Placas
                            </button>
                          )}
                        </div>
                      </div>
                    )}

                  <div className="flex items-center gap-1.5 text-[10px] text-[#8ea094] pt-1">
                    <Sparkles className="w-3 h-3 text-[#e9c46a] shrink-0" aria-hidden="true" />
                    <span>As preferências são salvas automaticamente neste dispositivo.</span>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
