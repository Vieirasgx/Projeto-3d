import { Crosshair, HelpCircle, RotateCcw } from 'lucide-react';
import {
  CameraSettings,
  isDefaultCameraSettings,
} from '../scene/cameraSettings';

interface CameraSettingsPanelProps {
  settings: CameraSettings;
  isMobileTouch?: boolean;
  pointerLockSupported?: boolean;
  pointerLockFailed?: boolean;
  compact?: boolean;
  onChange: (patch: Partial<CameraSettings>) => void;
  onReset: () => void;
  onShowControlsGuide?: () => void;
}

interface SliderRowProps {
  id: string;
  label: string;
  valueText: string;
  min: number;
  max: number;
  step: number;
  value: number;
  leftHint: string;
  rightHint: string;
  onChange: (value: number) => void;
}

function SliderRow({
  id,
  label,
  valueText,
  min,
  max,
  step,
  value,
  leftHint,
  rightHint,
  onChange,
}: SliderRowProps) {
  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between gap-2 text-xs">
        <label htmlFor={id} className="font-semibold text-[#e6e0d0] cursor-pointer">
          {label}
        </label>
        <span className="font-[var(--font-mono)] text-[11px] font-bold tabular-nums text-[#86efac]">
          {valueText}
        </span>
      </div>
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="w-full h-2 accent-[#4ade80] cursor-pointer"
      />
      <div className="flex items-center justify-between text-[10px] text-[#9aa89e]">
        <span>{leftHint}</span>
        <span>{rightHint}</span>
      </div>
    </div>
  );
}

interface ToggleRowProps {
  label: string;
  description: string;
  checked: boolean;
  onToggle: () => void;
}

function ToggleRow({ label, description, checked, onToggle }: ToggleRowProps) {
  return (
    <div className="flex items-center justify-between gap-3 py-2 border-t border-[#d6ccb4]/14">
      <div className="min-w-0">
        <div className="text-xs font-semibold text-[#f5efe2] leading-tight">{label}</div>
        <p className="text-[11px] text-[#9aa89e] leading-snug mt-0.5">{description}</p>
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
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
    </div>
  );
}

export function CameraSettingsPanel({
  settings,
  isMobileTouch = false,
  pointerLockSupported = true,
  pointerLockFailed = false,
  compact = false,
  onChange,
  onReset,
  onShowControlsGuide,
}: CameraSettingsPanelProps) {
  const isDefault = isDefaultCameraSettings(settings);
  const smoothPct = Math.round((settings.smoothing / 0.85) * 100);
  const smoothLabel =
    settings.smoothing <= 0.02
      ? 'Direta (0%)'
      : settings.smoothing < 0.28
        ? `Ágil (${smoothPct}%)`
        : settings.smoothing < 0.56
          ? `Suave (${smoothPct}%)`
          : `Muito suave (${smoothPct}%)`;

  return (
    <div className={`space-y-3 ${compact ? 'p-3' : 'p-3.5'} rounded-xl bg-[#0d1f16] border border-[#d6ccb4]/22`}>
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 text-xs font-bold text-[#f5efe2]">
          <Crosshair className="w-3.5 h-3.5 text-[#86efac]" aria-hidden="true" />
          <span>{isMobileTouch ? 'Câmera por toque' : 'Câmera e Touchpad'}</span>
        </div>
        <button
          type="button"
          onClick={onReset}
          disabled={isDefault}
          title="Restaurar valores padrão"
          className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-semibold border transition-colors ${
            isDefault
              ? 'opacity-45 cursor-default border-[#d6ccb4]/15 text-[#9aa89e]'
              : 'cursor-pointer border-[#86efac]/35 bg-[#153124] text-[#d1fae5] hover:bg-[#1c3f2f]'
          }`}
        >
          <RotateCcw className="w-3 h-3" aria-hidden="true" />
          <span>Restaurar padrão</span>
        </button>
      </div>

      <div className="space-y-3">
        <SliderRow
          id="cam-sens-x"
          label="Sensibilidade horizontal"
          valueText={`${settings.sensitivityX.toFixed(1)}×`}
          min={0.2}
          max={3.0}
          step={0.1}
          value={settings.sensitivityX}
          leftHint="Mais lenta"
          rightHint="Mais rápida"
          onChange={(v) => onChange({ sensitivityX: v })}
        />

        <SliderRow
          id="cam-sens-y"
          label="Sensibilidade vertical"
          valueText={`${settings.sensitivityY.toFixed(1)}×`}
          min={0.2}
          max={3.0}
          step={0.1}
          value={settings.sensitivityY}
          leftHint="Mais lenta"
          rightHint="Mais rápida"
          onChange={(v) => onChange({ sensitivityY: v })}
        />

        <SliderRow
          id="cam-rot-speed"
          label="Velocidade de rotação"
          valueText={`${settings.rotationSpeed.toFixed(2)}×`}
          min={0.5}
          max={2.0}
          step={0.05}
          value={settings.rotationSpeed}
          leftHint="Precisa"
          rightHint="Ágil"
          onChange={(v) => onChange({ rotationSpeed: v })}
        />

        <SliderRow
          id="cam-smoothing"
          label="Suavização da visão"
          valueText={smoothLabel}
          min={0}
          max={0.85}
          step={0.05}
          value={settings.smoothing}
          leftHint="Instantânea"
          rightHint="Ultra suave"
          onChange={(v) => onChange({ smoothing: v })}
        />
      </div>

      <div className="pt-1">
        <ToggleRow
          label="Inverter eixo vertical (Y)"
          description="Deslizar para cima olha para baixo e vice-versa."
          checked={settings.invertY}
          onToggle={() => onChange({ invertY: !settings.invertY })}
        />

        {!isMobileTouch && (
          <>
            <ToggleRow
              label="Travar ponteiro ao clicar (Pointer Lock)"
              description={
                !pointerLockSupported || pointerLockFailed
                  ? 'Bloqueado neste navegador — o deslize livre assume automaticamente.'
                  : 'Gira a visão deslizando no touchpad sem segurar botões. ESC libera.'
              }
              checked={settings.pointerLockAuto}
              onToggle={() => onChange({ pointerLockAuto: !settings.pointerLockAuto })}
            />

            <ToggleRow
              label="Deslize livre alternativo"
              description="Move a câmera sem segurar clique quando Pointer Lock não estiver disponível."
              checked={settings.touchpadGlideFallback}
              onToggle={() =>
                onChange({ touchpadGlideFallback: !settings.touchpadGlideFallback })
              }
            />
          </>
        )}
      </div>

      {onShowControlsGuide && !isMobileTouch && (
        <button
          type="button"
          onClick={onShowControlsGuide}
          className="w-full flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold border border-[#86efac]/35 bg-[#153124] text-[#f5efe2] hover:bg-[#1c3f2f] transition-colors cursor-pointer"
        >
          <HelpCircle className="w-3.5 h-3.5 text-[#86efac]" aria-hidden="true" />
          <span>Ver guia de controles (WASD + Touchpad)</span>
        </button>
      )}
    </div>
  );
}
